import {day,stamp,PlanError} from './model.js'
import {forecast} from './calendar.js'

// Range maxima over inclusive calendar days [i, j). A bill delayed from
// day i to day j raises the projected low only on that half-open interval.
function maximumNeed(values) {
  const levels=[values]
  for(let n=1;n*2<=values.length;n*=2) {
    const prev=levels.at(-1), next=[]
    for(let i=0;i+2*n<=values.length;i++)next.push(Math.max(prev[i],prev[i+n]))
    levels.push(next)
  }
  return (i,j)=>{
    if(i>=j)return 0
    const k=31-Math.clz32(j-i),values=levels[k]
    return Math.max(values[i],values[j-(1<<k)])
  }
}

function slice(row,until,amount) {
  return {id:row.id,later:amount,wait:until-row.at}
}
function normalize(changes) {
  return changes.sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)))
}

export function cost(changes) {
  return [changes.length, changes.reduce((s,x)=>s+x.later,0),
    changes.reduce((s,x)=>s+x.later*x.wait,0),
    changes.reduce((s,x)=>s+x.wait,0),
    ...changes.flatMap(x=>[Number(x.id.slice(1)),x.wait,x.later])]
}
function cheaper(a,b) {
  if(!b)return true
  const ca=cost(a),cb=cost(b)
  for(let i=0;i<ca.length;i++)if(ca[i]!==cb[i])return ca[i]<cb[i]
  return false
}
function compare(a,b) {
  return cheaper(a,b)?-1:cheaper(b,a)?1:0
}

// Exact search over a fee-free change to at most two different listed bills.
// Priority: fewer requests, smallest combined amount, fewest amount-days,
// then total delay and stable row order. See guide/method.md.
export function solve(f) {
  if(f.changes.length)throw new PlanError('terms','original schedule required')
  const {p,first,final,deficits,gap}=f
  const answer=(reason,choices=[])=>({reason,choices,best:choices[0]??null})
  if(!gap)return answer('clear')
  if(f.startingGap)return answer('opening')
  if(f.netGap)return answer('end')
  const rows=f.rows.filter(r=>r.kind==='bill' && r.days>0).map(r=>{
    const at=day(r.date)-f.start
    return {...r,at,until:at+r.days,cap:r.amount-r.minimum}
  })
  if(!rows.length)return answer('fixed')
  const end=final+1
  // At least one move must cover the last low. No optimal move ends later:
  // paying it on the next day after that low can only improve the cost.
  const ends=rows.filter(v=>v.at<=final&&v.until>=end)
  const single=ends.filter(v=>v.at<=first && v.cap>=gap).map(v=>[slice(v,end,gap)]).sort(compare)
  if(single.length)return answer('one',single)
  if(!ends.length)return answer('limit')

  const peak=maximumNeed(deficits)
  const byPair=new Map()
  for(const a of ends)for(const b of rows) {
    if(a.id===b.id||b.at>final||Math.min(a.at,b.at)>first||a.cap+b.cap<gap)continue
    for(let j=b.at+1;j<=Math.min(b.until,end);j++) {
      if(j<a.at && peak(j,a.at))continue
      // Only a is active before b starts (if a starts first) and after b
      // ends. Only b can be active before a starts. All other deficits need
      // either no help, or the sum. Both amounts must be positive.
      const needA=Math.max(1,peak(a.at,b.at),peak(Math.max(j,a.at),end))
      const needB=Math.max(1,peak(b.at,Math.min(j,a.at)))
      const total=Math.max(gap,needA+needB)
      const floorA=Math.max(needA,total-b.cap), ceilingA=Math.min(a.cap,total-needB)
      if(floorA>ceilingA)continue
      const lenA=end-a.at, lenB=j-b.at
      // With the sum fixed the cost is linear. Assign extra to the shorter
      // wait first. At equal waits put fewer units on the lower numbered row.
      const extraA=lenA<lenB || (lenA===lenB && Number(a.id.slice(1))>Number(b.id.slice(1)))
      const x=extraA?ceilingA:floorA
      const pair=normalize([slice(a,end,x),slice(b,j,total-x)])
      const k=pair[0].id+'/'+pair[1].id
      if(cheaper(pair,byPair.get(k)))byPair.set(k,pair)
    }
  }
  const choices=[...byPair.values()].sort(compare)
  return choices.length?answer('two',choices):answer('limit')
}

// Short certificates the user can check. Keep the unmodified schedule in
// memory. Dates and amounts in a request are proposals, not new obligations.
export function describe(f,changes) {
  if(f.changes.length)throw new PlanError('terms','original schedule required')
  const adjusted=forecast(f.p,f.arrival,changes)
  const slots=changes.map(x=>{
    const row=f.rows.find(v=>v.id===x.id)
    return {...x,row,now:row.amount-x.later,date:stamp(day(row.date)+x.wait)}
  })
  const tryLess=(x,field)=>{
    const test=changes.map(y=>y.id===x.id?{...y,[field]:y[field]-1}:y).filter(y=>y.later&&y.wait)
    const result=forecast(f.p,f.arrival,test)
    return {gap:result.gap,when:result.days[result.first]?.date,first:result.days[result.first]?.need||0}
  }
  const tests=changes.map(x=>({less:tryLess(x,'later'),sooner:tryLess(x,'wait')}))
  return {slots,adjusted,tests}
}

// Diagnostic for an impossible request. This is a lower bound achieved by
// at least one choice of up to two bills. More money delayed for longer
// cannot make any day's low worse in this fee-free model. It suffices to
// check the largest interval and amount for each row and pair. This reports
// the residue only. A partial fix is never presented as a usable agreement.
export function remainder(f) {
  if(f.changes.length)throw new PlanError('terms','original schedule required')
  const candidates=f.rows.filter(r=>r.days>0).map(r=>{
    const i=day(r.date)-f.start
    return {start:i,stop:i+r.days,cap:r.amount-r.minimum}
  })
  const floor=Math.max(f.startingGap,f.netGap)
  const contribution=(r,i)=>r&&i>=r.start&&i<r.stop?r.cap:0
  let best=f.gap
  const days=f.days.filter(d=>d.need)
  // Bills are different. Include a single bill even when no pair is legal.
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<=candidates.length;j++){
    let left=floor
    for(const d of days){
      left=Math.max(left,d.need-contribution(candidates[i],d.index)-contribution(candidates[j],d.index))
      if(left>=best)break
    }
    best=Math.min(best,left)
  }
  // An individual day may rule out all choices. If not, it may be that
  // different days require incompatible pairs, so do not claim a unique date.
  let witness=null
  if(best>0&&best>floor)for(const d of days){
    let high=0,next=0
    for(const r of candidates){
      const v=contribution(r,d.index)
      if(v>high){next=high;high=v}
      else if(v>next)next=v
    }
    if(d.need-high-next===best){
      witness={date:d.date,need:d.need,maximum:high+next}
      break
    }
  }
  return {best,witness}
}
