import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,annual,endpoint,practiceRequest,publicPerson,fresh,normalize} from '../src/gradbuddy.js'
import {example,allCases} from '../src/examples.js'
import {exercise,costs,method,about,exampleList} from '../src/lesson.js'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {solve,describe} from '../src/split.js'
import {ui} from '../src/lang.js'
import {archive,restore} from '../src/archive.js'
import {page} from '../src/print.js'
import {replyData,attempt} from '../src/reply.js'

// Only the expected shape, with synthetic response text and a non-working
// fixture URL. Never keep a live partner link in source or on disk.
const fixture=()=>({
  version:'2026.11.09',
  context:{college_id:174066,degree_type:'bachelors',cip_code:'45.06',state:'MN',housing:'off_campus_not_with_family'},
  person:{tuition:18975,room_and_board:17284,other_expenses:3693,parent_contribution:2500,
    student_employment_contribution:0,scholarships:[{amount:25000},{amount:1280}]},
  link:{url:'https://uat.gradbuddy.io/undergrad-planner?plan=example-only'},
  explanation:{kind:'plan',title:'Classroom fixture',lead:'Try a calendar',details:['Check timing.'],fixes:[]}
})
test('Sponsor exercise keeps annual and class figures separate',()=>{
  const q=normalize(fixture(),'2026-12-26')
  assert.deepEqual(annual(q),{cost:3995200,afterGrants:1367200,afterFamily:1117200})
  assert.deepEqual(annual(q),annual(snapshot))
  for(const lang of ['en','es']){
    const {p,early,late,absent}=exercise(q,lang)
    assert.equal(p.refund.amount,365250)
    assert.equal(early.gap,0)
    assert.equal(late.gap,30000)
    assert.equal(absent.gap,134000)
    assert.equal(absent.netGap,134000)
    assert.equal(absent.paid,232000)
    assert.equal(late.end,231250)
    assert.deepEqual(solve(late).best,[{id:'r2',later:30000,wait:8}])
    const l=costs({u:ui(lang,'COP'),quote:q})
    assert.match(l,/GradBuddy/)
    assert.doesNotMatch(l,/COP|undefined|NaN|Infinity/)
    assert.ok(l.includes('example-only'))
    assert.ok(l.includes(ui(lang).money(365250)))
    assert.ok(l.includes(ui(lang).money(133999)))
    const backup=costs({u:ui(lang),quote:snapshot})
    assert.doesNotMatch(backup,/example-only|undergrad-planner/)
    assert.match(backup,/Saved example|Ejemplo guardado/)
  }
})
test('Timing has a different remedy from insufficient funds',()=>{
  const enough=forecast(example('edge'))
  const penny=forecast(example('penny'))
  assert.deepEqual(solve(enough).best,[{id:'r2',later:30000,wait:8}])
  assert.equal(enough.end,0)
  assert.equal(describe(enough,solve(enough).best).adjusted.gap,0)
  assert.equal(solve(penny).reason,'end')
  assert.equal(penny.netGap,1)
  assert.equal(arrivalCurve(penny.p)[0].gap,1)
  assert.equal(forecast(penny.p,penny.p.refund.early).netGap,1)
})
test('Only the fixed profile is sent, with no ledger, cookies or referrer',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json(fixture()))
  const signal=new AbortController().signal
  const p=example()
  p.name='PRIVATE_MARKER'
  p.items[0].name='OTHER_EXPENSE'
  await fresh(signal,p)
  const [url,opts]=fetch.mock.calls[0].arguments
  assert.equal(url,endpoint)
  assert.equal(opts.credentials,'omit')
  assert.equal(opts.cache,'no-store')
  assert.equal(opts.redirect,'error')
  assert.equal(opts.referrerPolicy,'no-referrer')
  assert.deepEqual(opts.headers,{'content-type':'application/json'})
  assert.equal(opts.signal,signal)
  assert.equal(opts.body,practiceRequest)
  assert.ok(Object.isFrozen(publicPerson))
  assert.deepEqual(JSON.parse(opts.body),{partner:'due-before-aid',person:{
    college:174066,major:'Economics',degree_type:'bachelors',state:'MN',family_income:48000,
    parent_contribution:2500,housing:'off_campus_not_with_family'
  }})
  assert.doesNotMatch(JSON.stringify(opts),/PRIVATE_MARKER|OTHER_EXPENSE|USD|\.json/)
})
test('Aborted, oversized, malformed and unavailable results cannot look live',async t=>{
  const raw=Response.json(fixture())
  const fx=t.mock.method(globalThis,'fetch',async()=>raw)
  for(const r of [new Response(null,{status:503}),new Response('{}'),Response.json({}),
    Response.json(fixture(),{headers:{'content-length':'5000000'}}),new Response('{',{headers:{'content-type':'application/json'}})]){
    fx.mock.mockImplementation(async()=>r)
    await assert.rejects(fresh(new AbortController().signal))
  }
  fx.mock.mockImplementation(async(url,{signal})=>signal.throwIfAborted())
  await assert.rejects(fresh(AbortSignal.abort()))
})
test('A different school, contribution or unexpected link is rejected',()=>{
  for(const f of [
    x=>x.context.college_id=1,x=>x.context.degree_type='other',x=>x.context.housing='on_campus',
    x=>x.context.cip_code=9,x=>x.context.state='TX',x=>x.person.parent_contribution=10,
    x=>x.person.tuition='500',x=>x.person.scholarships=[{amount:100.567}],
    x=>x.person.scholarships=[{amount:-2}],x=>x.person.student_employment_contribution=1,
    x=>x.version='broken<>',x=>x.explanation.kind='wrong',x=>x.explanation.title='x'.repeat(500),
    x=>x.link.url='https://invalid.example/undergrad-planner?plan=fixture',
    x=>x.link.url='http://uat.gradbuddy.io/undergrad-planner?plan=fixture',
    x=>x.link.url='https://gradbuddy.io/an-unexpected-page?plan=fixture',
    x=>x.link.url='https://gradbuddy.io/undergrad-planner',
    x=>x.link=null
  ]){
    const raw=fixture()
    f(raw)
    assert.throws(()=>normalize(raw,'2026-12-26'))
  }
})
test('Sponsor explanation is text only. Documents omit links and copied letters',()=>{
  const raw=fixture()
  raw.explanation.details=['<strong>Test</strong>']
  const q=normalize(raw,'2026-12-26')
  const s={u:ui('es'),quote:q}
  assert.ok(costs(s).includes('&lt;strong&gt;Test&lt;/strong&gt;'))
  for(const id of allCases){
    for(const lang of ['en','es']){
      const p=example(id,lang,q),f=forecast(p),solution=solve(f)
      const state={...s,p,u:ui(lang),f,late:f,solution,exampleId:id,campusQuote:id==='campus'?q:null}
      assert.deepEqual(restore(archive(state)).p,p)
      const views=[method(state),about(state),exampleList(state),page(state)]
      if(solution.best){
        state.detail=describe(f,solution.best)
        state.preview=attempt(f,solution.best,replyData(f,solution.best,lang))
        views.push(page(state,'split'),page(state,'reply',true))
      }
      for(const doc of views)assert.doesNotMatch(doc,/example-only|undefined|NaN|Infinity|<strong>Test|Hello,|Hola,/)
    }
  }
})
