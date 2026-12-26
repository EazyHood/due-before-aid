import test from 'node:test'
import assert from 'node:assert/strict'
import {example,ids} from '../src/examples.js'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {attempt,replyData,missingAid,tryPreset} from '../src/reply.js'
import {solve,describe} from '../src/split.js'
import {archive,restore} from '../src/archive.js'
import {submitted,without,FieldError,precisionHint} from '../src/forms.js'
import {check,PlanError,LIMITS,blank,bill,income,encode,plus,places} from '../src/model.js'
import {ui,safe} from '../src/lang.js'
import {requestText,tableText,clearBy,evidenceLine,firstGap} from '../src/reports.js'
import {snapshot,practiceRequest} from '../src/gradbuddy.js'
import {outer,header} from '../src/desk.js'
import {graph} from '../src/chart.js'
import {solutionPanel,dayPanel,replyPanel,replyResult,letterPanel} from '../src/answers.js'

function build(id,lang='en',p=example(id,lang,snapshot)){
  const late=forecast(p),solution=solve(late)
  return {p,lang,u:ui(lang,p.currency),f:late,late,solution,
    detail:solution.best?describe(late,solution.best):null,
    curve:arrivalCurve(p),exampleId:id,choice:0,campusQuote:id==='campus'?snapshot:null}
}
const base=build('keys'),pair=build('pair')
test('Reformatted examples can reorder keys but may not change the entries',()=>{
  for(const id of [...ids,'edge','penny'])for(const lang of ['en','es']){
    const state=build(id,lang)
    const a=JSON.parse(archive(state))
    const shuffled=JSON.stringify(a,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).reverse()) : v,4)
    const back=restore(shuffled)
    assert.deepEqual(back.p,state.p)
    assert.equal(back.exampleId,id)
    assert.deepEqual(restore(archive(back)).p,state.p)
    const changed=JSON.parse(shuffled)
    changed.plan.items[1].amount++
    assert.throws(()=>restore(JSON.stringify(changed)),PlanError)
    changed.plan.items[1].amount--
    changed.plan.items.reverse()
    assert.throws(()=>restore(JSON.stringify(changed)),PlanError)
  }
})
test('Manual exercise in whole pesos, fixed bill, and a missing refund',()=>{
  const es=build('keys','es')
  const data={currency:'COP',name:'Enero',start:'2027-01-20',opening:'750000',reserve:'50000',
    expected:'on',amount:'420000',early:'2027-01-21',late:'2027-01-28'}
  const p=submitted(es,'new',data)
  const row={kind:'bill',name:'Pago',amount:'875000',date:'2027-01-23',days:'10',minimum:'500000'}
  const state={p,u:ui('es','COP')}
  const entry=props=>submitted(state,'add',{...row,...props})
  assert.equal(solve(forecast(entry({}))).reason,'fixed')
  assert.throws(()=>entry({flex:'on',days:'0'}),FieldError)
  const late=forecast(entry({flex:'on'}))
  const {best}=solve(late)
  assert.deepEqual(best,[{id:'r1',later:175000,wait:6}])
  assert.equal(describe(late,best).tests[0].less.gap,1)
  assert.equal(describe(late,best).adjusted.low,50000)
  assert.throws(()=>submitted(es,'new',{...data,amount:'0'}),FieldError)
  assert.deepEqual(submitted(es,'new',{...data,expected:''}),without(p,'refund'))
  assert.equal(forecast(without(es.p,'refund')).gap,44000)
})
test('Asking for less or paying sooner fails in each slot as described',()=>{
  for(const lang of ['en','es'])for(const s of [base,pair,build('same')]){
    const {late,solution:{best},detail,u}=s
    const original=encode(late.p)
    assert.equal(attempt(late,best,replyData(late,best,lang)).next.gap,0)
    for(let i=0;i<best.length;i++){
      for(const kind of ['less','sooner','decline']){
        const r=attempt(late,best,tryPreset(late,best,lang,i,kind))
        assert.ok(r.next.gap>0)
        if(kind==='decline')assert.ok(!r.slots.some(v=>v.id===best[i].id))
        else {
          assert.equal(r.next.gap,detail.tests[i][kind].gap)
          assert.equal(r.next.days[r.next.first].date,detail.tests[i][kind].when)
          assert.match(evidenceLine(u,detail.slots[i],detail.tests[i],kind),/→/)
        }
      }
    }
    assert.equal(encode(late.p),original)
  }
})
test('A counteroffer with a later date or different amount stays within the given limits',()=>{
  const {late,solution:{best}}=base
  const run=(a,d)=>attempt(late,best,{'later-r2':a,'date-r2':d})
  assert.deepEqual(run('312.04','2027-09-10').next.gap,0)
  assert.deepEqual(run('299.99','2027-09-09').next.gap,1)
  assert.deepEqual(run('450','2027-09-11').next.gap,0)
  assert.deepEqual(run('450','2027-09-04').next.gap,30000)
  assert.deepEqual(run('0','').next.gap,30000)
  for(const d of ['2027-09-01','2027-09-12','2027-09-31',''])assert.throws(()=>run('350',d),PlanError)
  for(const a of ['-50','-0','0e3','1,000','1.222','450.01',''])assert.throws(()=>run(a,'2027-09-09'),PlanError)
  assert.throws(()=>attempt(late,[],{}),PlanError)
  assert.throws(()=>attempt(run('400','2027-09-09').next,best,{}),PlanError)
})
test('Missing aid stress test keeps the agreed date, changes no plan and invents no additional deposit',()=>{
  assert.equal(missingAid(base.f).gap,44000)
  const next=missingAid(base.detail.adjusted)
  assert.equal(next.received,0)
  assert.equal(next.end,-44000)
  assert.equal(next.gap,44000)
  assert.equal(missingAid(next),null)
  assert.equal(base.f.p.refund.amount,140000)
  assert.deepEqual(next.changes,base.detail.adjusted.changes)
})
test('The neutral message has only terms for this bill',()=>{
  for(const lang of ['en','es']){
    const {u,detail}=build('pair',lang)
    for(const slot of detail.slots){
      const message=requestText(u,slot)
      for(const v of [slot.now,slot.later,slot.row.amount])assert.ok(message.includes(u.money(v,'full')))
      for(const d of [slot.date,slot.row.date])assert.ok(message.includes(u.longDate(d)))
      assert.ok(!message.includes(slot.row.name))
      assert.ok(requestText(u,slot,true).includes(slot.row.name))
      assert.doesNotMatch(message,/campus|refund|reembolso|income|empleo|EazyHood|960|720|@/i)
      assert.match(message,/in writing|por escrito/)
      assert.match(message,/without fees|sin recargos/)
      assert.match(message,/until you approve|mientras no lo aprueben/)
    }
  }
})
test('File round trips keep original data and classroom status, never short-lived links or proposals',()=>{
  for(const id of ids)for(const lang of ['en','es']){
    const state=build(id,lang)
    if(state.campusQuote)state.campusQuote={...state.campusQuote,live:true,link:'forbidden-link',explanation:['sample-quote']}
    const f=archive(state)
    const a=restore(f)
    assert.deepEqual(a.p,state.p)
    assert.equal(a.exampleId,id)
    assert.doesNotMatch(f,/forbidden-link|sample-quote|later|approved|wait|example\.com/)
    assert.equal(archive(a),f)
  }
  const simple=archive({p:base.p})
  assert.deepEqual(restore(simple).p,base.p)
  const raw=archive(build('campus'))
  for(const x of [raw.replace('250000','300'),raw.replace('365250','1'),raw.replace('"campus"','"keys"'),
    raw.replace('2026.11.09','<fail>'),raw.replace('"case":','"unexpected":'),raw.replace('"case":','"x":4,"case":'),
    raw.replace('"grants":','"oops":true,"grants":'),'null','[]','{}','±',raw.repeat(70)])assert.throws(()=>restore(x),PlanError)
})
test('CSV escapes hostile labels and quotes while money stays decimal',()=>{
  for(const hostile of ['=1+2','@TEST','-5','+2','＋23','＝SUM("7")']){
    const p=example()
    p.items[0].name=hostile
    const raw=tableText(ui('es'),forecast(p))
    assert.ok(raw.includes("\"'"+hostile.replaceAll('"','""')))
    assert.ok(raw.includes(',-300,680,'))
    assert.ok(raw.startsWith('\uFEFF'))
    assert.ok(!raw.includes('formula'))
  }
})
test('COP, CLP and JPY values are whole units in the planner',()=>{
  for(const c of ['COP','CLP','JPY']){
    const u=ui('es',c)
    assert.equal(places(c),0)
    assert.equal(u.money(450001,'code'),c+' 450.001')
    assert.match(precisionHint(u,c),/enteras/)
    const newCase={name:'A',start:'2027-07-01',currency:c,opening:'450001',reserve:'1',expected:'on',amount:'65000',early:'2027-07-03',late:'2027-07-08'}
    assert.equal(submitted(base,'new',newCase).opening,450001)
    assert.throws(()=>submitted(base,'new',{...newCase,amount:'5,11'}),FieldError)
  }
})
test('Manual edits, validation, changing income type and deleting',()=>{
  const personal={name:'  My calendar ',start:'2028-02-29',currency:'USD',opening:'90,07',reserve:'8'}
  const p=submitted(base,'new',personal)
  assert.deepEqual(p,{...blank('My calendar','2028-02-29'),opening:9007,reserve:800})
  const r={kind:'bill',name:'Deposit',amount:'200',date:p.start,flex:'on',minimum:'50',days:'10'}
  const q=submitted({u:base.u,p},'add',r)
  assert.equal(q.items[0].minimum,5000)
  assert.equal(q.items[0].days,10)
  assert.equal(p.items.length,0)
  const edit=newData=>submitted({u:base.u,p:q},'item-r1',{...r,...newData})
  for(const bad of [{minimum:'200'},{amount:'0'},{amount:'1,000'},{name:'   '},{date:'2028-02-28'},{days:'2.0'},{days:'3e1'},{days:61},{minimum:'-12'}])
    assert.throws(()=>edit(bad),FieldError)
  assert.equal(edit({kind:'income'}).items[0].days,0)
  assert.equal(edit({kind:'income'}).items[0].minimum,0)
  assert.deepEqual(without(q,'item-r1'),p)
  const funded=submitted({u:base.u,p:q},'refund',{amount:'800',early:'2028-03-01',late:'2028-03-06'})
  assert.deepEqual(without(funded,'refund'),q)
  assert.throws(()=>submitted({u:base.u,p:q},'edit',{...personal,start:'2028-03-01'}),FieldError)
  assert.throws(()=>submitted(base,'new',{...personal,expected:'on',early:'2028-03-01',late:'2028-02-29',amount:'1'}),FieldError)
  assert.throws(()=>submitted(base,'new',{...personal,start:'2027-02-29'}),FieldError)
  assert.throws(()=>submitted(base,'new',{...personal,opening:'0.009'}),FieldError)
})
test('All sample views are finite, labelled, escaped, and available in both languages',()=>{
  for(const lang of ['es','en'])for(const id of ids){
    const s=build(id,lang)
    const views=[header(s),outer(s),solutionPanel(s),dayPanel(s),graph(s.u,s.f,266)]
    if(s.solution.best){
      const data=replyData(s.late,s.solution.best,lang)
      s.preview=attempt(s.late,s.solution.best,data)
      views.push(replyPanel(s,data),replyResult(s,279),letterPanel(s,'split'),dayPanel(s,'reply'))
    }
    for(const v of views){
      assert.doesNotMatch(v,/NaN|Infinity|\bundefined\b|(?:^|[">])null(?:[<"]|$)|<script/)
      assert.ok(v.length>50)
    }
  }
  const p=example()
  p.name=p.items[1].name='</bdi><img onerror=1> & "'
  const s=build(null,'es',p)
  for(const v of [outer(s),solutionPanel(s),dayPanel(s),letterPanel(s,'split')]){
    assert.ok(v.includes(safe(p.name)))
    assert.doesNotMatch(v,/<img onerror/i)
  }
})
test('Single-day no income, reserve and maximum values render without unbounded coordinates',()=>{
  for(const c of ['USD','CLP','COP']){
    const p=blank('Empty','2099-12-31',c)
    for(const v of [0,1,LIMITS.money]){
      p.reserve=v
      const s=build(null,'es',p)
      for(const w of [198,400,1600]){
        assert.doesNotMatch(graph(s.u,s.f,w),/NaN|Infinity|undefined/)
      }
    }
  }
})

test('Reject duplicate JSON names including escapes, exponent underflow and rounded fractions',()=>{
  const input=encode(base.p)
  for(const raw of ['0.99999999999999999','1e-500','0.0','0E9','98000,"opening":555','0,"\\u006fpening":800','0,"\\u006fpening" \n:55']){
    const changed=input.replace('"opening": 98000','"opening": '+raw)
    assert.throws(()=>restore(changed),PlanError)
  }
  const p=example()
  p.name='été 12.5E0 { \\ "" ] 2e-4 / } “v”'
  assert.deepEqual(restore(encode(p)).p,p)
  const wrapper=archive(build('campus'))
  assert.throws(()=>restore(wrapper.replace('"name":','"name":"x","name":')),PlanError)
})
test('The day toggle reaches the CSV and altered lessons do not inherit annual grants',()=>{
  const rows=full=>tableText(base.u,base.f,full).trimEnd().split('\r\n').length-1
  assert.equal(rows(true),19)
  assert.equal(rows(false),6)
  const custom=restore(archive({p:example(),campusQuote:snapshot}))
  assert.equal(custom.campusQuote,null)
  assert.equal(custom.p.refund.amount,140000)
  assert.throws(()=>restore(archive(build('campus')).replace('"campus"','null')),PlanError)
})
test('Requests about dates today or in the past do not propose a retrospective schedule',()=>{
  for(const lang of ['es','en']){
    const u=ui(lang,'USD'),slot=base.detail.slots[0]
    for(const date of [slot.row.date,slot.date,plus(slot.date,1)]){
      const msg=requestText(u,slot,false,date)
      assert.doesNotMatch(msg,/before the due date|antes del vencimiento|Could I pay|Sería posible/)
      assert.ok(!msg.includes(u.longDate(slot.date)))
      assert.match(msg,/pendiente|outstanding/)
    }
  }
})
