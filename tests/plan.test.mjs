import test from 'node:test'
import assert from 'node:assert/strict'
import {example,ids,termExample} from '../src/examples.js'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {solve,describe,cost} from '../src/split.js'
import {PlanError,LIMITS,encode,decode,fromText,moneyText,day,plus,stamp,isDay,check,nextId,blank,bill,income} from '../src/model.js'
import {batch,simulate} from './reference.mjs'
const p=example()
test('First lease. The final balance hides two deficits',()=>{
  const f=forecast(p)
  assert.equal(f.end,96000)
  assert.equal(f.gap,30000)
  assert.equal(f.days[f.first].date,'2027-09-01')
  assert.equal(f.days[f.first].need,22000)
  assert.equal(f.days[f.deep].date,'2027-09-03')
  assert.equal(f.days[f.final].date,'2027-09-08')
  assert.equal(f.dueBy,'2027-08-31')
  assert.deepEqual(arrivalCurve(p).map(x=>x.gap),[0,22000,22000,30000,30000,30000,30000,30000,30000])
})
test('The smallest single split starts at $600, not $680',()=>{
  const f=forecast(p), solution=solve(f)
  assert.deepEqual(solution.best,[{id:'r2',later:30000,wait:8}])
  const d=describe(f,solution.best)
  assert.equal(d.slots[0].now,60000)
  assert.equal(d.adjusted.low,0)
  assert.equal(d.adjusted.end,f.end)
  assert.equal(d.adjusted.gap,0)
  assert.equal(d.tests[0].less.gap,1)
  assert.equal(d.tests[0].less.when,'2027-09-03')
  assert.equal(d.tests[0].sooner.when,'2027-09-08')
  for(const a of arrivalCurve(p)){
    assert.equal(forecast(p,a.date,solution.best).gap,0)
  }
})
test('Late dates are inclusive. Same-day bills come first.',()=>{
  const f=forecast(example('same'))
  assert.equal(f.creditFirstGap,0)
  assert.equal(f.gap,5000)
  assert.equal(solve(f).best[0].wait,1)
  assert.ok(f.days.find(d=>d.refund).events[0].flow<0)
})
test('A later deadline cannot repair a permanent shortfall',()=>{
  const f=forecast(example('insufficient'))
  assert.equal(f.netGap,19000)
  assert.equal(f.dueBy,'insufficient')
  assert.equal(solve(f).reason,'end')
})
test('A stable plan produces no unnecessary request',()=>{
  const f=forecast(example('ready'))
  assert.equal(solve(f).reason,'clear')
  assert.equal(f.dueBy,'2027-08-31')
  assert.equal(solve(f).best,null)
})
test('No made-up terms when the user forbids a split',()=>{
  const v=example()
  v.items[1].days=0
  v.items[1].minimum=0
  assert.equal(solve(forecast(v)).reason,'fixed')
  v.items[1].days=7
  assert.equal(solve(forecast(v)).reason,'limit')
  v.items[1].days=8
  v.items[1].minimum=60001
  assert.equal(solve(forecast(v)).reason,'limit')
  v.items[1].minimum=60000
  assert.equal(solve(forecast(v)).reason,'one')
})
test('Reserve shortfalls and opening shortfalls stay separate',()=>{
  const v=example('buffer')
  assert.equal(forecast(v).gap,27000)
  assert.equal(solve(forecast(v)).reason,'limit')
  v.opening=v.reserve-1
  const f=forecast(v)
  assert.equal(f.startingGap,1)
  assert.equal(solve(f).reason,'opening')
})
test('A proposal cannot be solved again as if it were the original schedule',()=>{
  const preview=forecast(p,p.refund.late,[{id:'r2',later:10000,wait:8}])
  assert.equal(preview.gap,20000)
  assert.throws(()=>solve(preview),PlanError)
  assert.throws(()=>describe(preview,[{id:'r2',later:20000,wait:8}]),PlanError)
  assert.throws(()=>describe(forecast(p),[{id:'no',later:1,wait:8}]),PlanError)
})
test('Two requests are optimal when the lab minimum binds',()=>{
  const f=forecast(example('pair')),solution=solve(f)
  assert.equal(solution.reason,'two')
  assert.deepEqual(solution.best,[{id:'r2',later:24000,wait:8},{id:'r4',later:24000,wait:5}])
  const d=describe(f,solution.best)
  assert.equal(d.adjusted.end,36800)
  assert.equal(d.adjusted.low,0)
  for(const t of d.tests)assert.equal(t.less.gap,1)
})
test('Two disjoint low periods require more in total than the deepest deficit',()=>{
  const v=blank('Two gaps','2028-02-28')
  v.items=[bill(1,'Rent','2028-02-28',2,1),income(2,'First','2028-02-28',2),
    bill(3,'Lab','2028-03-05',3,2),income(4,'Second','2028-03-06',4)]
  const f=forecast(v),s=solve(f)
  assert.equal(f.gap,3)
  assert.deepEqual(cost(s.best).slice(0,4),[2,5,8,3])
  assert.equal(describe(f,s.best).adjusted.gap,0)
})
test('Last debit followed by deposit can require a new calendar day',()=>{
  const v=blank('Final','2027-12-31')
  v.items=[bill(1,'A','2027-12-31',2,2),income(2,'B','2027-12-31',3)]
  const f=forecast(v)
  assert.equal(describe(f,solve(f).best).adjusted.days.at(-1).date,'2028-01-01')
  assert.equal(solve(f).best[0].wait,1)
})
test('Ties resolve consistently and prefer the shorter exposure',()=>{
  const v=blank('Same','2027-08-01')
  v.opening=10
  v.items=[bill(1,'Test','2027-08-01',6,5),bill(3,'Test','2027-08-02',4,4),
    bill(2,'Test','2027-08-02',4,4),income(4,'Job','2027-08-03',20)]
  const r=solve(forecast(v))
  assert.equal(r.best[0].id,'r2')
  assert.equal(r.choices.length,3)
  v.items.reverse()
  assert.deepEqual(solve(forecast(v)),r)
})
test('Dates are civil, survive leap years and do not inherit DST',()=>{
  assert.equal(plus('2028-02-28',1),'2028-02-29')
  assert.equal(plus('2027-02-28',1),'2027-03-01')
  assert.equal(day('2027-03-15')-day('2027-03-13'),2)
  assert.equal(stamp(day('2027-10-10')),'2027-10-10')
  for(const d of ['','2027-02-29','2028-1-01','2028-04-31','2027-11-02T03:00Z'])assert.equal(isDay(d),false)
  for(const a of ['2027-09-09','2027-08-30','2027-09-00','x',null])assert.throws(()=>forecast(p,a),PlanError)
})
test('Plans and examples preserve amounts in both languages',()=>{
  for(const id of ids)for(const lang of ['en','es']){
    const v=example(id,lang,{grants:2628000,tuition:1897500})
    assert.deepEqual(decode(encode(v)),v)
    const f=forecast(v)
    assert.equal(simulate(v,v.refund.late,[]).gap,f.gap)
  }
  assert.equal(termExample({grants:2628000,tuition:1897500}),365250)
  assert.equal(termExample({grants:2,tuition:3}),0)
  assert.equal(termExample({grants:5,tuition:2}),1)
  assert.equal(nextId(p),'r5')
})
test('No hidden rounding of money or thousands separators',()=>{
  for(const s of ['-0','-1','1,200','1.200','1,200.00','1e2','Infinity','1 00','0.001','+1','0.',''])assert.equal(fromText(s,'USD'),null)
  assert.equal(fromText(' 0,07 ','EUR'),7)
  assert.equal(fromText('.99','USD'),99)
  assert.equal(fromText('123.50','USD'),12350)
  assert.equal(fromText('1.50','COP'),null)
  for(const lang of ['en','es'])for(const code of ['USD','COP','JPY','EUR'])
    for(const n of [0,1,2,10,101,110,10101,LIMITS.money])assert.equal(fromText(moneyText(n,code,lang),code),n)
})
test('Unknown data, broken IDs, control characters and unsafe values are rejected',()=>{
  for(const edit of [v=>v.name='X\nY',v=>v.name='X\u202eY',v=>v.refund.amount=Infinity,
    v=>v.items[1].minimum=v.items[1].amount,v=>v.items.push(v.items[0]),v=>v.items[0].days=61,
    v=>v.start='2027-08-30',v=>v.refund.late='2027-08-30',v=>v.refund.early='2028-09-01',
    v=>v.format='new',v=>v.currency='__proto__',v=>v.items[0].amount=1.5,v=>v.items[0].id='r0',
    v=>v.reserve=-1,v=>v.opening='3',v=>v.id='override',v=>v.items[1].kind='income',
    v=>v.items[2].name='\ud800',v=>v.start='1999-12-31',v=>v.items=Array(33).fill(v.items[0])]){
    const x=example();edit(x);assert.throws(()=>check(x),PlanError)
  }
  for(const s of ['null','{}','[]','{',' '.repeat(65537),encode(p).replace('{','{"__proto__":{},')])assert.throws(()=>decode(s),PlanError)
})
test('A proposal cannot move a locked payment, exceed terms or duplicate it',()=>{
  const valid={id:'r2',later:10,wait:1}
  for(const proposals of [[valid,valid],[{...valid,id:'r1'}],[{...valid,later:45001}],
    [{...valid,wait:11}],[{...valid,wait:1.5}],[{...valid,later:-1}],[{...valid,id:'no'}]])
    assert.throws(()=>forecast(p,p.refund.late,proposals),PlanError)
})
test('Limits and empty plans respect the horizon',()=>{
  const v=blank('Empty','2099-12-31','COP')
  const f=forecast(v)
  assert.equal(f.dueBy,'unneeded')
  assert.equal(f.days.length,1)
  assert.equal(arrivalCurve(v).length,0)
  v.items=Array.from({length:32},(_,i)=>bill(i+1,'Fee',plus(v.start,365),LIMITS.money,60))
  assert.equal(forecast(v).gap,32*LIMITS.money)
  assert.equal(nextId(v),'r33')
  v.items[0].date=plus(v.start,366)
  assert.throws(()=>forecast(v),PlanError)
})
test('Independent enumeration of all allowed cents and dates',()=>{
  const stats=batch(3500,112909)
  assert.ok(stats.tried>300000&&stats.types.two>22&&stats.proofs>650)
})

test('Explains a one-cent minimum and three incompatible windows',async()=>{
  const {remainder}=await import('../src/split.js')
  const p=example()
  p.items[1].minimum=60001
  assert.deepEqual(remainder(forecast(p)),{best:1,witness:{date:'2027-09-03',need:30000,maximum:29999}})
  const v=blank('Three','2027-01-01')
  for(let j=0;j<3;j++){
    const d=plus(v.start,j*2)
    v.items.push(bill(j*2+1,'Bill',d,1,1),income(2*j+2,'Income',d,1))
  }
  assert.equal(solve(forecast(v)).reason,'limit')
  assert.deepEqual(remainder(forecast(v)),{best:1,witness:null})
})
