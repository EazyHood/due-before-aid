import test from 'node:test'
import assert from 'node:assert/strict'
import {blank,bill,income,plus,LIMITS,last,PlanError} from '../src/model.js'
import {example} from '../src/examples.js'
import {reviewOffer} from '../src/offer.js'
import {refundWindows,tryRefund,refundDays} from '../src/refund-test.js'

const charge=(date,amount)=>({date,amount})
const sample=()=>({id:'r2',parts:[charge('2027-09-01',58000),charge('2027-09-09',16000),charge('2027-09-22',16000)],fee:charge('2027-09-01',2500)})
const windows=(p,q)=>refundWindows(p,reviewOffer(p,q))

test('A later deadline buys two days, but costs $25 in usable funds',()=>{
  const p=example(),q=sample()
  const untouched=JSON.stringify([p,q])
  const {dates,original,offer}=windows(p,q)
  assert.equal(dates.length,9)
  assert.deepEqual([original.need,original.until,original.first],[44000,'2027-08-31','2027-09-01'])
  assert.deepEqual([offer.need,offer.until,offer.first],[46500,'2027-09-02','2027-09-03'])
  assert.deepEqual(tryRefund(original,0,44000),{gap:0,peak:null,close:0,earlyGap:0,fitDays:1})
  assert.equal(tryRefund(offer,0,44000).gap,2500)
  assert.equal(tryRefund(offer,2,46500).gap,0)
  assert.equal(tryRefund(offer,2,46499).gap,1)
  assert.equal(tryRefund(original,2,46500).gap,22000)
  assert.deepEqual(tryRefund(offer,3,140000),{gap:500,peak:'2027-09-03',close:93500,earlyGap:500,fitDays:3})
  assert.equal(tryRefund(offer,8,LIMITS.money).gap,500)
  assert.equal(tryRefund(original,8,140000).gap,30000)
  assert.equal(JSON.stringify([p,q]),untouched)
  q.fee.amount=2000
  let w=windows(p,q)
  assert.deepEqual([w.offer.need,w.offer.until],[46000,p.refund.late])
  q.fee=charge('2027-09-09',2500)
  w=windows(p,q)
  assert.deepEqual([w.offer.need,w.offer.until],[46500,p.refund.late])
})

test('A single possible day, a zero refund and a reserve the opening cannot cover',()=>{
  const p=example(),q=sample()
  p.refund.early=p.refund.late
  const w=windows(p,q)
  assert.equal(w.dates.length,1)
  assert.equal(w.offer.until,null)
  assert.deepEqual(tryRefund(w.offer,0,46500),{gap:500,peak:'2027-09-03',close:0,earlyGap:500,fitDays:0})
  p.opening=200000
  assert.equal(windows(p,q).offer.need,0)
  assert.equal(tryRefund(windows(p,q).offer,0,0).gap,0)
  p.opening=500
  p.reserve=1000
  assert.equal(windows(p,q).original.first,p.start)
  p.refund.amount=0
  assert.equal(windows(p,q),null)
})

test('A refund never precedes a same-day debit, even on leap day or after a credit on the same day',()=>{
  const p=blank('First rent','2028-02-28','COP')
  p.opening=12
  p.reserve=2
  p.refund={early:p.start,late:'2028-03-01',amount:6}
  p.items=[bill(1,'Rent','2028-02-29',15),income(2,'Pay','2028-02-29',10)]
  const q={id:'r1',parts:[charge('2028-02-29',9),charge('2028-03-01',6)],fee:charge('2028-02-29',2)}
  const w=windows(p,q)
  assert.deepEqual(tryRefund(w.original,1,6),{gap:5,peak:'2028-02-29',close:13,earlyGap:5,fitDays:1})
  assert.deepEqual(tryRefund(w.offer,1,6),{gap:1,peak:'2028-02-29',close:11,earlyGap:1,fitDays:1})
  assert.equal(tryRefund(w.offer,0,1).gap,0)
})

test('Even the largest allowed refund cannot cover every plan. Date and amount inputs are bounded',()=>{
  const p=blank('All days','2099-12-31','JPY'),max=LIMITS.money
  p.items=Array.from({length:32},(_,i)=>bill(i+1,'Bill',last(p),max))
  p.refund={amount:max,early:p.start,late:last(p)}
  const q={id:'r1',parts:[charge(last(p),1),charge(last(p),max-1)],fee:charge(last(p),max)}
  const w=windows(p,q)
  assert.equal(w.dates.length,366)
  assert.equal(w.offer.need,max*33)
  assert.equal(tryRefund(w.offer,364,max).gap,max*32)
  assert.equal(tryRefund(w.offer,365,max).gap,max*33)
  for(const d of [-1,366,'0',0.1,NaN])assert.throws(()=>tryRefund(w.offer,d,0),PlanError)
  for(const a of [-1,.1,'0',max+1,Infinity,null])assert.throws(()=>tryRefund(w.original,0,a),PlanError)
})

// Independent event walk. Replace the debit without using the production
// ledger. Events are sorted chronologically with every debit before credits.
function walk(p,q,date,cash) {
  const events=p.items.filter(e=>e.id!==q?.id).map(e=>[e.date,e.kind==='bill'?-e.amount:e.amount])
  if(q)for(const x of [...q.parts,q.fee])events.push([x.date,-x.amount])
  events.push([date,cash])
  events.sort(([a,m],[b,n])=>a===b?m-n:a<b?-1:1)
  let close=p.opening,gap=Math.max(0,p.reserve-close),peak=gap?p.start:null
  for(const [d,change] of events) {
    close+=change
    if(p.reserve-close>gap){gap=p.reserve-close;peak=d}
  }
  return {gap,peak,close}
}

test('Every cent and every day in 2,048 small calendars agree with the independent event walk',()=>{
  let seed=293110,checks=0
  const pick=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>8)%n
  for(let run=0;run<2048;run++){
    const days=Array.from({length:12},(_,i)=>plus(run%2?'2027-12-26':'2028-02-23',i))
    const when=()=>days[pick(12)]
    const p=blank('Walk',days[0],run%3?'USD':'JPY')
    p.opening=pick(21)
    p.reserve=pick(6)
    const lo=pick(8),hi=lo+pick(12-lo)
    p.refund={early:days[lo],late:days[hi],amount:1+pick(12)}
    p.items=[bill(1,'Original',when(),8),income(2,'Earned',when(),1+pick(25)),
      bill(3,'Other',when(),1+pick(10)),income(4,'Wages',when(),1+pick(5))]
    const a=1+pick(7)
    const q={id:'r1',parts:[charge(when(),a),charge(when(),8-a)],fee:charge(when(),pick(12))}
    if(q.parts[0].date>q.parts[1].date)q.parts.reverse()
    const review=reviewOffer(p,q)
    const w=refundWindows(p,review)
    const dates=days.slice(lo,hi+1)
    // On every possible date, check every displayed low and close with
    // independently grouped events, including same-day income and fees.
    for(const date of dates){
      const amount=run%36
      const rows=refundDays(p,review,date,amount)
      assert.equal(rows.reduce((n,r)=>n+r.refund,0),amount)
      for(const [k,terms] of [['original',null],['offer',q]]){
        const events=p.items.filter(x=>x.id!==terms?.id).map(x=>[x.date,x.kind==='bill'?-x.amount:x.amount])
        if(terms)for(const x of [...q.parts,q.fee])events.push([x.date,-x.amount])
        events.push([date,amount])
        for(const r of rows){
          const low=events.reduce((b,[d,v])=>b+(d<r.date||d===r.date&&v<0?v:0),p.opening)
          const close=events.reduce((b,[d,v])=>b+(d<=r.date?v:0),p.opening)
          assert.deepEqual(r[k],{low,close,need:Math.max(0,p.reserve-low)})
        }
        const expected=walk(p,terms,date,amount)
        assert.equal(rows.at(-1)[k].close,expected.close)
        assert.equal(Math.max(...rows.map(r=>r[k].need)),expected.gap)
      }
    }
    assert.deepEqual(w.dates,dates)
    for(const [series,terms]of[[w.original,null],[w.offer,q]]){
      // Opening + non-refund income can never increase the maximum
      // possible need above reserve + 8 + 10 + 11 = 34 in these cases.
      let firstAmount=null,lastDay=null
      for(let cash=0;cash<=35;cash++){
        const ref=dates.map(d=>walk(p,terms,d,cash))
        const fits=ref.filter(r=>!r.gap).length
        if(fits){firstAmount??=cash;lastDay=dates[fits-1]}
        for(const [j,r]of ref.entries()){
          const got=tryRefund(series,j,cash)
          assert.equal(got.gap,r.gap)
          assert.equal(got.peak,r.peak)
          assert.equal(got.close,r.close)
          assert.equal(got.fitDays,fits)
          assert.equal(got.earlyGap,walk(p,terms,dates[j],35).gap)
          checks++
        }
      }
      assert.equal(series.until,lastDay)
      if(lastDay)assert.equal(series.need,firstAmount)
    }
  }
  assert.equal(checks,704232)
  console.log('Independently checked refund scenarios',checks)
})

test('A selected refund has its own trace without disturbing the base fee calculation',()=>{
  const p=example(),v=reviewOffer(p,sample())
  const before=JSON.stringify([p,v])
  const trial=refundDays(p,v,'2027-09-02',46500)
  assert.deepEqual(trial.at(-1).offer,{low:0,close:0,need:0})
  assert.equal(trial.at(-1).original.close,2500)
  assert.equal(trial.find(d=>d.date==='2027-09-01').original.need,22000)
  assert.equal(trial.find(d=>d.date==='2027-09-02').offer.close,54000)
  assert.ok(!trial.some(d=>d.date==='2027-09-08'))
  assert.equal(refundDays(p,v,'2027-09-02',46499).at(-1).offer.need,1)
  for(const r of refundDays(p,v,p.refund.late,p.refund.amount)){
    const base=v.rows.find(d=>d.date===r.date)
    assert.deepEqual(r.offer,{low:base.low,need:base.need,close:base.close})
    assert.equal(r.original.low,base.original)
  }
  for(const d of ['2027-08-30','2027-09-09','2027-09-31','2 Sep',null])assert.throws(()=>refundDays(p,v,d,0),PlanError)
  for(const cash of [-1,null,'100',.05,Infinity,LIMITS.money+1])assert.throws(()=>refundDays(p,v,p.refund.late,cash),PlanError)
  assert.equal(JSON.stringify([p,v]),before)
})
