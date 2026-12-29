import test from 'node:test'
import assert from 'node:assert/strict'
import {example} from '../src/examples.js'
import {snapshot} from '../src/gradbuddy.js'
import {archive,restore} from '../src/archive.js'
import {dayViews,solutionPanel} from '../src/answers.js'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {solve,describe,remainder} from '../src/split.js'
import {attempt,replyData,tryPreset,counteroffers} from '../src/reply.js'
import {printView} from '../src/print.js'
import {costs} from '../src/lesson.js'
import {outer} from '../src/desk.js'
import {graph,dateSlider} from '../src/chart.js'
import {ui} from '../src/lang.js'
import {blank,bill,income} from '../src/model.js'

function app(p=example(),lang='en'){
  const late=forecast(p),solution=solve(late)
  const detail=solution.best?describe(late,solution.best):null
  return {p,u:ui(lang,p.currency),f:forecast(p,p.refund.early),late,solution,detail,choice:0,
    curve:arrivalCurve(p),quote:snapshot}
}
test('Two refusals and a manual change stay independent, in either order',()=>{
  const {late,solution:{best}}=app(example('pair'))
  for(const first of [0,1])for(const lang of ['en','es']){
    const one=tryPreset(late,best,lang,first,'decline')
    const both=tryPreset(late,best,lang,1-first,'decline',one)
    assert.equal(attempt(late,best,one).next.gap,24000)
    assert.equal(attempt(late,best,both).next.gap,48000)
    assert.deepEqual(attempt(late,best,both).next.changes,[])
    const reset=tryPreset(late,best,lang,0,'base',both)
    assert.deepEqual(reset,replyData(late,best,lang))
    const row=best[first].id
    const pinned={...one,['date-'+row]:'2027-09-10',['later-'+row]:'200.13'}
    const adjust=tryPreset(late,best,lang,1-first,'sooner',pinned)
    for(const key of ['date-','later-'])assert.equal(adjust[key+row],pinned[key+row])
  }
})
test('Native printing matches the visible dialog, including quiet days and late date',()=>{
  const s=app()
  assert.equal(s.f.gap,0)
  assert.equal(s.late.gap,30000)
  const context={modal:'byday',whichDay:'split',allDays:true}
  const out=printView(s,context)
  assert.equal(out,printView(s,{...context,mode:'split'}))
  assert.equal(out.split('<tr class=').length-1,38)
  assert.match(out,/Test date <b>Sep 8, 2027/)
  assert.match(out,/Peak gap <b>\$300/)
  assert.match(printView(s),/Test date <b>Aug 31, 2027/)
  assert.match(printView(s,{modal:'split'}),/Test date <b>Sep 8, 2027/)
  s.preview=attempt(s.late,s.solution.best,tryPreset(s.late,s.solution.best,'en',0,'less'))
  const check=printView(s,{modal:'reply'})
  assert.match(check,/Counteroffer test/)
  assert.match(check,/\$0\.01/)
  assert.match(check,/\$299\.99/)
  s.preview=null
  assert.doesNotMatch(printView(s,{modal:'reply'}),/September rent|Opening|980/)
})
test('When editing the message only that text can print, as escaped plain text',()=>{
  const s=app()
  const message='Hello <everyone>\\nEdited dates & no account data.'
  for(const mode of [null,'split','original']){
    const html=printView(s,{modal:'letter',message,mode})
    assert.equal(html,'<article class="printletter">Hello &lt;everyone&gt;\\nEdited dates &amp; no account data.</article>')
    assert.doesNotMatch(html,/980|rent|Groceries|Due Before Aid|<table/)
  }
  for(const modal of ['new','edit','math','method','college','confirm','about','samples','item-r6'])
    assert.doesNotMatch(printView(s,{modal}),/September rent|Opening|980/)
})
test('The visible exercise always has its own amounts after a file restore',()=>{
  const old={...snapshot,version:'test.case',grants:2097500}
  const input={p:example('campus','en',old),exampleId:'campus',campusQuote:old}
  const saved=restore(archive(input))
  const s={...app(saved.p),...saved}
  assert.equal(s.late.gap,34000)
  assert.equal(s.p.refund.amount,100000)
  const opened=costs(s,true)
  assert.match(outer(s),/data-do="math"/)
  assert.match(opened,/test.case/)
  assert.match(opened,/unverified/)
  assert.match(opened,/\$1,000/)
  assert.doesNotMatch(opened,/\$3,652|Refresh from GradBuddy|undergrad-planner/)
  assert.match(costs(s),/\$3,652.50/)
})
test('A payment on a new year solely funded by income names no hypothetical refund in the proposal',()=>{
  const v=blank('Independent','2027-12-31','EUR')
  v.items=[bill(1,'Rent',v.start,12345,1),income(2,'Income',v.start,12345)]
  const s=app(v)
  const report=printView(s,{modal:'split'})
  assert.doesNotMatch(report,/latest possible refund/)
  assert.match(report,/Only the listed income/)
  assert.match(report,/Jan 1, 2028/)
  assert.doesNotMatch(solutionPanel(s),/arrival date you entered/)
})
test('Mobile dates retain close, low, gap and all 19 days, and year crossing is explicit',()=>{
  const s=app()
  const cards=dayViews(s.u,s.late,true).split('<div class="wide"')[0]
  assert.equal(cards.split('<details class="day">').length-1,19)
  for(const text of ['Sep 8, 2027','−$300','$1,100','Low','Close','Gap','Course books'])assert.ok(cards.includes(text))
  s.p.refund.late='2028-01-03'
  const f=forecast(s.p)
  assert.match(outer({...s,late:f,f}),/Aug 31, 2027 – Jan 3, 2028/)
  assert.match(dateSlider(s.u,f),/Aug 31, 2027/)
  assert.match(dateSlider(s.u,f),/Jan 3, 2028/)
})
test('Diagnostics for a tight minimum state the exact residual',()=>{
  const p=example()
  p.items[1].minimum=60001
  const s=app(p)
  assert.equal(remainder(s.late).best,1)
  const result=solutionPanel(s)
  assert.match(result,/\$299\.99/)
  assert.match(result,/\$0\.01/)
})

test('A one-cent gap survives rebuilding the example in the other language',()=>{
  const book=counteroffers()
  const us=app(example('keys','en')),es=app(example('keys','es'),'es')
  const data=replyData(us.late,us.solution.best)
  data['later-r2']='299.99'
  book.remember(us.solution.best,data,'en')
  data['later-r2']='300'
  for(const lang of ['en','es']){
    const plan=lang==='es'?es:us
    const restored=book.read(plan.solution.best,lang,'USD')
    assert.equal(restored['later-r2'],lang==='es'?'299,99':'299.99')
    assert.equal(attempt(plan.late,plan.solution.best,restored).next.gap,1)
    restored['date-r2']=''
  }
  book.clear()
  assert.equal(book.read(us.solution.best,'en','USD'),null)
  assert.equal(book.read(undefined,'en','USD'),null)
})

test('Changing terms or bills never merges partial replies or silently validates invalid input',()=>{
  const book=counteroffers()
  const one=[{id:'r2',later:30000,wait:8}]
  const two=[{id:'r1',later:100,wait:2}]
  const more=[{...one[0],later:30001}]
  const sooner=[{...one[0],wait:7}]
  assert.equal(book.locate([two,one],structuredClone(one)),1)
  assert.equal(book.locate([two,one],sooner),0)
  assert.equal(book.locate([],undefined),0)
  const input={'later-r2':'299.','date-r2':''}
  book.remember(one,input,'en')
  book.remember(two,{'later-r1':'1','date-r1':'2027-09-04'},'en')
  assert.deepEqual(book.read(one,'es','USD'),input)
  for(const choice of [more,sooner,[...one,...two]])assert.equal(book.read(choice,'en','USD'),null)
  assert.equal(book.read(two,'es','COP')['later-r1'],'1')
  assert.equal(book.read(two,'es','COP')['date-r1'],'2027-09-04')
})
