import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewOffer} from '../src/offer.js'
import {blank,bill,income,plus,last,check,LIMITS,PlanError} from '../src/model.js'
import {example} from '../src/examples.js'
import {readOffer,offerSlip,sampleOffer} from '../src/quote.js'
import {ui,reserveGap} from '../src/lang.js'

const date='2027-09-01'
const row=(date,amount)=>({date,amount})
const sample=()=>({
  id:'r2',parts:[row(date,58000),row('2027-09-09',16000),row('2027-09-22',16000)],
  fee:row(date,2500)
})

test('An extra $25 leaves $935 at the end and a $5 hole on book day',()=>{
  const p=example(),terms=sample(),saved=JSON.stringify([p,terms])
  const v=reviewOffer(p,terms)
  assert.equal(JSON.stringify([p,terms]),saved)
  assert.equal(v.originalGap,30000)
  assert.equal(v.originalClose,96000)
  assert.equal(v.total,92500)
  assert.equal(v.close,93500)
  assert.equal(v.first,'2027-09-03')
  assert.equal(v.peak,v.first)
  assert.equal(v.gap,500)
  assert.equal(v.without,0)
  assert.equal(v.room,2000)
  assert.equal(v.binding,'2027-09-03')
  assert.equal(v.lastArrival,'2027-09-02')
  assert.equal(v.later,'2027-09-09')
  assert.equal(v.rows.find(x=>x.date==='2027-09-08').need,500)
  assert.equal(v.rows.at(-1).part,16000)
  assert.equal(v.rows.at(-1).original,96000)
  terms.fee.amount=v.room
  assert.equal(reviewOffer(p,terms).gap,0)
  terms.fee.amount++
  assert.equal(reviewOffer(p,terms).gap,1)
  terms.fee=row('2027-09-08',2500)
  assert.equal(reviewOffer(p,terms).gap,500)
  terms.fee.date=v.later
  const moved=reviewOffer(p,terms)
  assert.equal(moved.gap,0)
  assert.equal(moved.close,v.close)
  assert.equal(moved.lastArrival,p.refund.late)
})

test('Reserve, unknown aid, late fee and zero fee have distinct explanations',()=>{
  const p=example(),q=sample()
  p.reserve=2001
  q.fee.date='2027-09-11'
  let v=reviewOffer(p,q)
  assert.equal(v.without,1)
  assert.equal(v.gap,1)
  assert.equal(v.room,null)
  assert.equal(v.binding,null)
  assert.equal(v.later,null)
  p.reserve=2000
  q.fee={amount:0}
  v=reviewOffer(p,q)
  assert.equal(v.room,0)
  assert.equal(v.feeDate,date)
  assert.equal(v.gap,0)
  p.refund.amount=0
  v=reviewOffer(p,q)
  assert.equal(v.lastArrival,null)
  assert.equal(v.gap,46000)
  p.reserve=p.opening+1
  assert.equal(reviewOffer(p,q).first,p.start)
})

test('Six same-day parts and an upfront charge work with all 32 rows, even at maximum amounts',()=>{
  const start='2099-12-31',p=blank('Limit',start,'JPY'),max=LIMITS.money
  p.opening=max
  for(let i=1;i<32;i++)p.items.push(income(i,'Credit',start,max))
  p.items.push(bill(32,'Invoice',last(p),max))
  const q={id:'r32',parts:[1,2,3,4,5,max-15].map(v=>row(last(p),v)),fee:row(start,max)}
  const v=reviewOffer(p,q)
  assert.equal(v.room,max)
  assert.equal(v.rows.length,366)
  assert.equal(v.rows.at(-1).part,max)
  assert.equal(v.close,30*max)
  assert.equal(v.gap,0)
  assert.equal(p.items.length,32)
  assert.ok(v.rows.every(d=>[d.low,d.close,d.need,d.part,d.original].every(Number.isSafeInteger)))
})

test('A fee may need the day after the last event but cannot be pushed outside the 366-day plan',()=>{
  for(const n of [0,364,365]){
    const p=blank('Leap','2024-02-29','COP'),a=plus(p.start,n)
    p.opening=10
    p.items=[bill(1,'A',a,10),income(2,'B',a,2)]
    let q={id:'r1',parts:[row(a,2),row(a,8)],fee:row(a,2)}
    const v=reviewOffer(p,q)
    assert.equal(v.gap,2)
    assert.equal(v.room,0)
    assert.equal(v.later,n<365?plus(a,1):null)
    q.fee.amount++
    assert.equal(reviewOffer(p,q).later,null)
  }
})

test('Quoted schedules are independent from fee-free requests and reject incomplete terms',()=>{
  const p=example(),q=sample()
  assert.ok(reviewOffer(p,{...q,id:'r3',parts:[row(date,1),row(date,7999)]}))
  const invalid=(o,key)=>assert.throws(()=>reviewOffer(p,o),e=>e instanceof PlanError&&e.code===key)
  invalid(null,'bill')
  invalid({...q,id:'aid'},'bill')
  invalid({...q,parts:[q.parts[0]]},'parts')
  invalid({...q,parts:Array(7).fill(q.parts[0])},'parts')
  invalid({...q,parts:[null,q.parts[1]]},'date')
  invalid({...q,parts:q.parts.toReversed()},'order')
  invalid({...q,parts:[row(date,1),row(date,2)]},'sum')
  for(const amount of [NaN,null,.01,'90',-1,Infinity,undefined,LIMITS.money+1]){
    invalid({...q,fee:row(date,amount)},'fee')
    invalid({...q,parts:[row(date,amount),row(date,1)]},'amount')
  }
  invalid({...q,parts:[row(date,0),row(date,90000)]},'amount')
  for(const d of ['2027-02-29',plus(p.start,-1),plus(last(p),1),undefined,'2028-01-1']){
    invalid({...q,fee:row(d,1)},'date')
    invalid({...q,parts:[row(d,1),row(date,89999)]},'date')
  }
  p.items[1]=income(2,'Pay',date,90000)
  invalid(q,'bill')
})

// Rebuild a dated event list with the replacement bill, sort every debit
// before any credit, and walk it from scratch. No forecast, prefix minima,
// fee threshold or date search from the implementation is reused here.
function brute(p,q,charge,when,arrive){
  const events=p.items.filter(x=>x.id!==q.id).map(x=>[x.date,x.amount*(x.kind==='bill'?-1:1)])
  for(const x of q.parts)events.push([x.date,-x.amount])
  if(charge)events.push([when,-charge])
  if(p.refund.amount)events.push([arrive,p.refund.amount])
  events.sort((a,b)=>a[0]===b[0]?a[1]-b[1]:a[0]<b[0]?-1:1)
  let close=p.opening,gap=Math.max(0,p.reserve-close),first=gap?p.start:null,peak=first
  for(const [when,value] of events){
    close+=value
    if(close<p.reserve&&!first)first=when
    if(p.reserve-close>gap){gap=p.reserve-close;peak=when}
  }
  return {close,gap,first,peak}
}

test('Independent exhaustive price and date checks on 4,000 seeded calendars',()=>{
  let seed=953181
  const pick=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>8)%n
  const dates=Array.from({length:9},(_,i)=>plus('2027-12-28',i))
  const when=()=>dates[pick(8)]
  for(let i=0;i<4000;i++){
    const p=blank('Practice',dates[0],i%2?'USD':'COP')
    p.opening=pick(18)
    p.reserve=pick(7)
    p.items=[bill(1,'First',when(),7),income(2,'Second',when(),1+pick(9)),bill(3,'Third',when(),1+pick(9))]
    p.refund={amount:pick(11),early:dates[pick(4)],late:dates[4+pick(4)]}
    const amt=1+pick(6),parts=[row(when(),amt),row(when(),7-amt)]
    if(parts[0].date>parts[1].date)parts.reverse()
    const q={id:'r1',parts,fee:row(when(),pick(11))}
    const z=reviewOffer(check(p),q),price=q.fee.amount,d=price?q.fee.date:parts[0].date
    const calc=(cost=price,on=d,arrival=p.refund.late)=>brute(p,q,cost,on,arrival)
    const actual=calc()
    assert.deepEqual({gap:z.gap,first:z.first,peak:z.peak,close:z.close},actual)
    assert.equal(z.without,calc(0).gap)
    let room=null
    for(let fee=0;fee<=39;fee++)if(!calc(fee).gap)room=fee
    assert.equal(z.room,room)
    const later=actual.gap?dates.find(v=>v>d&&!calc(price,v).gap):null
    assert.equal(z.later,later??null)
    const early=p.refund.amount&&dates.filter(v=>v>=p.refund.early&&v<=p.refund.late&&!calc(price,d,v).gap).at(-1)
    assert.equal(z.lastArrival,early||null)
  }
})

test('The bilingual starter quote exercises the same calendar and decimal boundary',()=>{
  for(const lang of ['es','en']){
    const p=example('keys',lang),draft=sampleOffer()
    assert.deepEqual(readOffer(p,draft),reviewOffer(p,sample()))
    draft.fee.amount=lang==='es'?'20,01':'20.01'
    assert.equal(readOffer(p,draft).gap,1)
    draft.fee.amount='20.009'
    assert.throws(()=>readOffer(p,draft),e=>e.code==='fee')
    p.currency='COP'
    p.items[1].amount=900
    p.items[1].minimum=450
    draft.fee.amount='0.00'
    assert.throws(()=>readOffer(p,draft),e=>e.code==='fee')
    draft.fee.amount='0'
    draft.parts[1].amount='160.0'
    assert.throws(()=>readOffer(p,draft),e=>e.code==='amount')
  }
})

test('Printing a question discloses only the original due date and proposed terms',()=>{
  for(const lang of ['es','en']){
    const p=example('keys',lang)
    const u=ui(lang,p.currency)
    p.name='Never print this'
    p.opening=82817
    p.reserve=431
    p.items.forEach(b=>{b.name='<b>Other data</b>'})
    const offer=sample()
    const slip=()=>offerSlip(u,reviewOffer(p,offer))
    const first=slip()
    assert.doesNotMatch(first,/Never print|Other data|<script|href=|828|4[.,]31|1[.,]400|<[ai] /)
    for(const r of [...offer.parts,offer.fee]){
      assert.ok(first.includes(u.fmt(r.date,true)))
      assert.ok(first.includes(u.money(r.amount)))
    }
    assert.ok(first.includes(u.money(92500,'code')))
    assert.ok(first.includes(u.money(90000,'code')))
    p.opening=172000
    p.reserve=10000
    p.refund.amount=1
    p.items.push(income(12,'More private data','2027-09-06',89000))
    assert.equal(slip(),first)
    offer.fee.amount=0
    offer.fee.date='2027-09-26'
    assert.ok(!slip().includes(u.fmt(offer.fee.date,true)))
  }
})

test('A reserve gap need not mean an unpaid bill',()=>{
  const p=example(),q=sample()
  p.reserve=1000
  p.refund.early=p.refund.late
  q.fee.amount=1500
  let v=reviewOffer(p,q)
  assert.equal(v.gap,500)
  assert.equal(v.room,1000)
  assert.equal(v.lastArrival,null)
  assert.equal(v.rows.find(d=>d.date===v.peak).low,500)
  assert.match(reserveGap(ui('en'),v.gap,p.reserve),/Payments fit/)
  assert.match(reserveGap(ui('es'),v.gap,p.reserve),/pagos se cubren/)
  q.fee.amount=2000
  assert.match(reserveGap(ui('en'),reviewOffer(p,q).gap,p.reserve),/Payments fit/)
  q.fee.amount=2500
  v=reviewOffer(p,q)
  assert.equal(v.gap,1500)
  assert.match(reserveGap(ui('en'),v.gap,p.reserve),/\$5 for bills and \$10 for the reserve/)
  assert.match(reserveGap(ui('es'),v.gap,p.reserve),/\$5 para pagos y \$10 para la reserva/)
})
