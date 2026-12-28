import {check,day,stamp,last,isDay,LIMITS,PlanError} from './model.js'
import {forecast} from './calendar.js'

export const MAX_PARTS=6
const amount=(x,min)=>Number.isSafeInteger(x)&&x>=min&&x<=LIMITS.money
function requireTerm(ok,key,field){
  if(!ok)throw new PlanError(key,field)
}

// This is a separate hypothetical contract, never a modification to the
// original bill, an extra bill, or an input to the fee-free split solver.
export function reviewOffer(input,offer){
  const p=check(input)
  const bill=p.items.find(b=>b.kind==='bill'&&b.id===offer?.id)
  requireTerm(bill,'bill','bill')
  const {parts,fee}=offer,end=last(p)
  const within=d=>isDay(d)&&p.start<=d&&d<=end
  requireTerm(Array.isArray(parts)&&parts.length>=2&&parts.length<=MAX_PARTS,'parts','parts')
  let principal=0
  for(const [i,row] of parts.entries()){
    requireTerm(within(row?.date),'date','when'+i)
    requireTerm(!i||row.date>=parts[i-1].date,'order','when'+i)
    requireTerm(amount(row.amount,1),'amount','cash'+i)
    principal+=row.amount
  }
  requireTerm(principal===bill.amount,'sum','cash'+(parts.length-1))
  requireTerm(amount(fee?.amount,0),'fee','fee')
  // A waived charge has no date. Use the first installment for the optional
  // question about fee capacity, and label this reference date in the UI.
  const feeDate=fee.amount?fee.date:parts[0].date
  requireTerm(within(feeDate),'date','charge')

  const late=forecast(p),refund=p.refund.amount
  const at=d=>day(d)-late.start
  const size=Math.max(late.days.length,at(parts.at(-1).date)+1,at(feeDate)+1)
  const rows=Array.from({length:size},(_,i)=>{
    const d=late.days[i]
    return {date:d?.date??stamp(late.start+i),bills:d?.bills??0,credits:d?.credits??0,
      refund:d?.refund??0,original:d?.low??late.end,part:0,fee:0}
  })
  // Preserve every entry in a full 32-row plan. Remove the selected debit
  // exactly once. Same-day installments are additive and precede all credits.
  rows[at(bill.date)].bills-=principal
  for(const row of parts)rows[at(row.date)].part+=row.amount
  rows[at(feeDate)].fee=fee.amount
  let balance=p.opening,charged=0,without=0,room=Infinity,binding=null
  let gap=0,first=null,peak=null,lastTight=null,needBy=null,tooSmall=false
  let seenRefund=0
  for(const row of rows){
    charged+=row.fee
    row.low=balance-row.bills-row.part-row.fee
    row.close=balance=row.low+row.credits
    row.need=Math.max(0,p.reserve-row.low)
    if(row.need&&!first)first=row.date
    if(row.need>gap){gap=row.need;peak=row.date}
    const headroom=row.low+charged-p.reserve
    without=Math.max(without,-headroom)
    if(row.date>=feeDate&&headroom<room){room=headroom;binding=row.date}
    if(headroom<fee.amount)lastTight=row.date
    // A credit posted on a given date cannot help that morning. A date works
    // iff no shortage precedes or includes it and the full amount later suffices.
    const noRefund=row.low-seenRefund-p.reserve
    if(noRefund<0&&!needBy)needBy=row.date
    if(noRefund+refund<0)tooSmall=true
    seenRefund+=row.refund
  }
  // Days after the final event have no debits. A credit on the last day may
  // allow collection the following day, if that day still fits in the plan.
  let later=null
  if(gap&&!without&&lastTight&&lastTight<end&&balance>=p.reserve){
    later=stamp(day(lastTight)+1)
  }
  let lastArrival=null
  if(refund&&!tooSmall){
    if(!needBy||needBy>p.refund.late)lastArrival=p.refund.late
    else if(needBy>p.refund.early)lastArrival=stamp(day(needBy)-1)
  }
  return {bill,parts,principal,fee:fee.amount,feeDate,total:principal+fee.amount,
    first,peak,gap,close:balance,without,room:without?null:room,
    binding:without?null:binding,later,lastArrival,originalGap:late.gap,originalClose:late.end,rows}
}
