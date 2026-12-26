import {check,day,stamp,ordered,PlanError} from './model.js'

// All debits on a day precede spendable credits. A refund arriving on the
// rent date is therefore too late unless its order is separately confirmed.
// A transfer is a scenario, never an executed payment.
export function forecast(input, arrival=input.refund.late, changes=[]) {
  const p=check(input), start=day(p.start), r=p.refund
  if(typeof arrival!=='string'|| !/^\d{4}-\d\d-\d\d$/.test(arrival) || !Number.isInteger(day(arrival)) ||
     stamp(day(arrival))!==arrival || arrival<r.early || arrival>r.late) throw new PlanError('date','arrival')
  if(!Array.isArray(changes)||changes.length>2) throw new PlanError('terms','changes')
  const rows=ordered(p), offset=iso=>day(iso)-start
  const charge=new Map()
  let horizon=Math.max(0,...rows.map(v=>offset(v.date)),r.amount?offset(r.late):0)
  for(const x of changes) {
    const row=rows.find(v=>v.id===x?.id)
    if(!row || row.kind!=='bill' || charge.has(x.id) || !Number.isSafeInteger(x.later) ||
        x.later<1 || x.later>row.amount-row.minimum || !Number.isInteger(x.wait) ||
        x.wait<1 || x.wait>row.days) throw new PlanError('terms','changes')
    charge.set(x.id,x)
    horizon=Math.max(horizon,offset(row.date)+x.wait)
  }
  const days=Array.from({length:horizon+1},(_,i)=>({
    index:i,date:stamp(start+i),bills:0,credits:0,refund:0,events:[]
  }))
  const post=(i,id,flow,kind)=>{
    if(flow===0)return
    const node=days[i]
    node.events.push({id,flow,kind})
    if(flow<0)node.bills-=flow
    else node.credits+=flow
  }
  for(const v of rows) {
    let i=offset(v.date)
    const x=charge.get(v.id)
    if(v.kind==='income')post(i,v.id,v.amount,'income')
    else if(!x)post(i,v.id,-v.amount,'bill')
    else{
      post(i,v.id,x.later-v.amount,'now')
      post(i+x.wait,v.id,-x.later,'later')
    }
  }
  if(r.amount) {
    days[offset(arrival)].refund=r.amount
    post(offset(arrival),'aid',r.amount,'refund')
  }
  let balance=p.opening, low=balance, minClose=balance
  let first=-1,deep=-1,final=-1,deepBeforeRefund=balance
  let deadlineIndex=null,paid=0,received=0,crossed=false
  const dated=[],deficits=[]
  for(const d of days) {
    d.events.sort((a,b)=>(a.flow>0)-(b.flow>0))
    paid+=d.bills
    received+=d.credits
    d.open=balance
    d.low=balance-d.bills
    d.close=balance=d.low+d.credits
    d.need=Math.max(0,p.reserve-d.low)
    d.hold=d.low-p.reserve
    d.later=balance-p.reserve
    if(d.low<low){low=d.low;deep=d.index}
    if(d.close<minClose)minClose=d.close
    if(d.need){
      if(first<0)first=d.index
      final=d.index
    }
    const without=d.low-(crossed?r.amount:0)
    if(without<p.reserve && deadlineIndex===null)deadlineIndex=d.index
    deepBeforeRefund=Math.min(deepBeforeRefund,without)
    crossed=crossed||d.refund>0
    deficits.push(d.need)
    if(d.events.length || !d.index || d.index===days.length-1)dated.push(d)
  }
  const headroom=balance-p.reserve
  const gap=Math.max(0,p.reserve-low)
  const startingGap=Math.max(0,p.reserve-p.opening)
  const netGap=Math.max(0,-headroom)
  // Considering only the listed debits and non-refund credits, when would
  // the full transfer need to have cleared? There may be no sufficient day.
  const dueBy=startingGap>0 || deepBeforeRefund+r.amount<p.reserve ? 'insufficient'
    : deadlineIndex===null?'unneeded':stamp(start+deadlineIndex-1)
  return {p,start,arrival,days,dated,rows,changes,paid,received,deficits,gap,
    low,minClose,first,deep,final,opening:p.opening,startingGap,end:balance,netGap,
    headroom,dueBy,creditFirstGap:Math.max(0,p.reserve-minClose)}
}

// Return the exact amount needed for every possible date in a single pass.
// Before the deposit the day's low is unchanged. After it, every subsequent
// low is the no-refund low plus the refund. This needs no probabilities.
export function arrivalCurve(input) {
  const p=check(input)
  if(!p.refund.amount)return []
  const f=forecast(p,p.refund.late)
  const from=day(p.refund.early)-f.start, to=day(p.refund.late)-f.start
  const before=[f.opening]
  const after=new Array(f.days.length+1)
  after[f.days.length]=Infinity
  for(const d of f.days)before.push(Math.min(before.at(-1),d.low))
  for(let i=f.days.length-1;i>=0;i--){
    after[i]=Math.min(after[i+1],f.days[i].low+(i<=to?p.refund.amount:0))
  }
  return f.days.slice(from,to+1).map(d=>({
    date:d.date, gap:Math.max(0,p.reserve-Math.min(before[d.index+1],after[d.index+1]))
  }))
}
