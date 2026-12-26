// Deliberately independent, slow oracle for small integer examples. Try
// all cents and all allowed replacement dates. Do not copy the optimum's
// interval arithmetic, horizon, or sort key.
import assert from 'node:assert/strict'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {solve,describe,remainder} from '../src/split.js'
const index = s=>Math.round(Date.parse(s)/86400000)

export function simulate(p,date,choices) {
  const transfers=[]
  for(const entry of p.items){
    const alt=choices.find(v=>entry.id===v.id)
    const amount=alt?entry.amount-alt.later:entry.amount
    transfers.push([index(entry.date),entry.kind==='income'?amount:-amount])
    if(alt)transfers.push([index(entry.date)+alt.wait,-alt.later])
  }
  if(p.refund.amount)transfers.push([index(date),p.refund.amount])
  transfers.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  let minimum=p.opening, n=p.opening
  for(const [,value] of transfers){
    n+=value
    minimum=Math.min(n,minimum)
  }
  return {low:minimum,end:n,gap:Math.max(p.reserve-minimum,0)}
}

export function oracle(p,arrival) {
  const options=[]
  let tried=0
  for(const entry of p.items){
    for(let i=1;i<=entry.days;i++)
      for(let j=entry.amount-entry.minimum;j>0;j--)
        options.push({id:entry.id,wait:i,later:j})
  }
  let best=null, feasible=0, leastGap=Infinity
  const better=(x,y)=>{
    if(!y)return true
    if(x.length!==y.length)return x.length<y.length
    const sum=(ch,fn)=>ch.map(fn).reduce((a,b)=>a+b,0)
    for(const fn of [z=>z.later,z=>z.later*z.wait,z=>z.wait]){
      if(sum(x,fn)!==sum(y,fn))return sum(x,fn)<sum(y,fn)
    }
    for(let i=0;i<x.length;i++){
      const a=x[i], b=y[i]
      if(a.id!==b.id)return parseInt(a.id.slice(1))<parseInt(b.id.slice(1))
      if(a.wait!==b.wait)return a.wait<b.wait
      if(a.later!==b.later)return a.later<b.later
    }
    return false
  }
  function test(set){
    tried++
    const gap=simulate(p,arrival,set).gap
    leastGap=Math.min(leastGap,gap)
    if(gap===0){
      feasible++
      if(better(set,best))best=set
    }
  }
  test([])
  for(const a of options){
    test([a])
    for(const b of options)if(Number(b.id.substring(1))>Number(a.id.substring(1)))test([a,b])
  }
  return {best,tried,feasible,leastGap}
}
export function batch(n,seed) {
  const rand=top=>{
    seed=Math.imul(seed,1664525)+1013904223>>>0
    return Math.floor((seed/4294967296)*top)
  }
  const date=d=>'2028-02-'+String(d+10).padStart(2,'0')
  const stats={cases:n,tried:0,feasible:0,dates:0,proofs:0,types:{}}
  for(let i=0;i<n;i++){
    const p={format:'due-before-aid/1',name:'A',currency:'USD',start:date(0),
      opening:rand(13),reserve:rand(4),refund:{amount:rand(13),early:date(rand(3)),late:date(3+rand(4))},items:[]}
    const size=2+rand(4)
    for(let j=0;j<size;j++){
      const amount=1+rand(6)
      const kind=rand(8)<2?'income':'bill'
      const days=kind==='bill'?rand(6):0
      p.items.push({id:'r'+(size-j+8),name:'item',kind,date:date(rand(7)),amount,days,minimum:days?rand(amount):0})
    }
    const curve=arrivalCurve(p)
    for(const dot of curve){
      const truth=simulate(p,dot.date,[])
      assert.equal(dot.gap,truth.gap)
      stats.dates++
    }
    const a=rand(4)===1?p.refund.early:p.refund.late
    const truth=simulate(p,a,[]), view=forecast(p,a)
    assert.equal(view.low,truth.low)
    assert.equal(view.end,truth.end)
    assert.equal(view.gap,truth.gap)
    const guess=solve(view), actual=oracle(p,a)
    const residue=remainder(view)
    assert.equal(residue.best,actual.leastGap)
    if(residue.witness)assert.equal(residue.witness.need-residue.witness.maximum,actual.leastGap)
    stats.tried+=actual.tried
    stats.feasible+=actual.feasible
    stats.types[guess.reason]=(stats.types[guess.reason]||0)+1
    assert.deepEqual(guess.reason==='clear'?[]:guess.best,actual.best,JSON.stringify(p)+' '+a)
    for(const changes of guess.choices){
      const {adjusted,tests}=describe(view,changes)
      assert.equal(adjusted.gap,0)
      assert.equal(adjusted.end,truth.end)
      for(const check of tests){
        // For each pair, the best solution for those two particular bills
        // is minimal, even if a different pair would use fewer units.
        assert.ok(check.less.gap>0 && check.sooner.gap>0)
        stats.proofs+=2
      }
      if(a===p.refund.late)for(const d of curve)assert.equal(simulate(p,d.date,changes).gap,0)
    }
  }
  return stats
}
