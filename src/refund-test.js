import {day,isDay,LIMITS,PlanError} from './model.js'

// A review contains two complete calendars. The refund in both is booked
// on the last day of the entered window, AFTER the debits for that day.
// Remove that single credit only from subsequent lows. Keep other income.
export function refundWindows(p,review) {
  const {early,late,amount}=p.refund
  if(!amount)return null
  const dates=review.rows.filter(row=>row.date>=early&&row.date<=late).map(row=>row.date)
  if(dates.length!==day(late)-day(early)+1)throw new PlanError('date','arrival')
  function series(key,end) {
    let need=0,peak=null,first=null,seen=0
    const through=[]
    for(const row of review.rows){
      const gap=p.reserve-(row[key]-seen)
      if(gap>need){
        need=gap
        peak=row.date
        first??=row.date
      }
      if(row.date>=early&&row.date<=late)through.push({need,peak})
      seen+=row.refund
    }
    // Days that work at the minimum amount form a prefix. An empty
    // prefix means no sum clearing inside this window is early enough.
    const count=through.filter(d=>d.need===0).length
    return {need,first,peak,through,count,until:dates[count-1]??null,net:end-amount}
  }
  return {dates,original:series('original',review.originalClose),offer:series('low',review.close)}
}

// For day d the largest deficit through d is unchanged, including d.
// Later deficits fall by exactly the usable amount. If the overall peak
// was already on or before d, the first term below wins, including ties.
export function tryRefund(series,index,cash) {
  if(!Number.isInteger(index)||index<0||index>=series.through.length)throw new PlanError('date','arrival')
  if(!Number.isSafeInteger(cash)||cash<0||cash>LIMITS.money)throw new PlanError('amount','cash')
  const before=series.through[index]
  const gap=Math.max(before.need,series.need-cash)
  const peak=gap?(gap===before.need?before.peak:series.peak):null
  return {gap,peak,close:series.net+cash,earlyGap:before.need,fitDays:cash>=series.need?series.count:0}
}

// Walk the selected scenario independently of the window summary. Rebuild
// both balances from the opening cash: remove the scheduled refund from
// credits, add the test deposit once, then carry each closing balance forward.
export function refundDays(p,review,date,cash) {
  if(!p.refund.amount||!isDay(date)||date<p.refund.early||date>p.refund.late)throw new PlanError('date','arrival')
  if(!Number.isSafeInteger(cash)||cash<0||cash>LIMITS.money)throw new PlanError('amount','cash')
  let original=p.opening,offer=p.opening
  const rows=[]
  for(const d of review.rows){
    const selected=d.date===date
    const originalBill=d.date===review.bill.date?review.principal:0
    const refund=selected?cash:0
    const credits=d.credits-d.refund+refund
    const apply=(start,charge)=>{
      const low=start-d.bills-charge
      return {low,need:Math.max(0,p.reserve-low),close:low+credits}
    }
    const a=apply(original,originalBill),b=apply(offer,d.part+d.fee)
    if(!rows.length||selected||d.date===review.rows.at(-1).date||originalBill||d.part||d.fee||d.bills||credits){
      rows.push({date:d.date,original:a,offer:b,refund,credits})
    }
    original=a.close
    offer=b.close
  }
  return rows
}
