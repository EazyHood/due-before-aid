import {day,stamp,plus,fromText,PlanError,isDay,moneyText} from './model.js'
import {forecast} from './calendar.js'
import {describe} from './split.js'

export function attempt(original,base,values) {
  if(!Array.isArray(base)||base.length<1||base.length>2||original.changes.length)throw new PlanError('terms')
  const {p,arrival}=original
  const edits=[]
  for(const part of base){
    const row=p.items.find(r=>r.id===part.id)
    if(!row)throw new PlanError('id')
    const later=fromText(values['later-'+row.id],p.currency)
    if(later===null||later>row.amount-row.minimum)throw new PlanError('amount',row.id)
    if(!later)continue
    const when=values['date-'+row.id]
    if(!isDay(when)||when<=row.date||when>plus(row.date,row.days))throw new PlanError('date',row.id)
    edits.push({id:row.id,later,wait:day(when)-day(row.date)})
  }
  const next=forecast(p,arrival,edits)
  return {next,slots:describe(original,edits).slots}
}
export function replyData(original,base,lang='en'){
  const result={}
  for(const edit of base){
    const row=original.rows.find(r=>r.id===edit.id)
    result['later-'+edit.id]=moneyText(edit.later,original.p.currency,lang)
    result['date-'+edit.id]=plus(row.date,edit.wait)
  }
  return result
}
export function tryPreset(original,base,lang,index,kind,current=null) {
  const result=replyData(original,base,lang)
  if(kind==='base')return result
  const v=base[index]
  if(!v)throw new PlanError('id')
  const amt='later-'+v.id,when='date-'+v.id
  if(kind==='less')result[amt]=moneyText(v.later-1,original.p.currency,lang)
  else if(kind==='decline'||kind==='sooner'&&v.wait===1)result[amt]='0'
  else if(kind==='sooner')result[when]=plus(result[when],-1)
  else throw new PlanError('terms')
  // A shortcut is local to this bill. A refusal or a custom counteroffer
  // on a different bill must survive (including an edit in progress).
  if(current)for(const key of Object.keys(result)){
    if(key!==amt&&key!==when&&Object.hasOwn(current,key))result[key]=current[key]
  }
  return result
}

export function missingAid(f) {
  if(!f.p.refund.amount)return null
  const p={...f.p,refund:{...f.p.refund,amount:0}}
  return forecast(p,f.arrival,f.changes)
}

// Keep a separate draft for each proposed set of terms. A locale switch
// rebuilds the example, so use the bill ids and terms, never their labels.
export function counteroffers(){
  const drafts=new Map()
  const key=parts=>JSON.stringify(parts?.map(({id,later,wait})=>[id,later,wait]))
  function remember(base,values,lang){
    drafts.set(key(base),{lang,values:{...values}})
  }
  function read(base,lang,currency){
    const found=drafts.get(key(base))
    if(!found)return null
    const data={...found.values}
    if(found.lang!==lang){
      for(const {id} of base){
        const field='later-'+id
        const amount=fromText(data[field],currency)
        if(amount!==null)data[field]=moneyText(amount,currency,lang)
      }
    }
    return data
  }
  function locate(choices,base){
    const current=key(base)
    return Math.max(0,choices.findIndex(parts=>key(parts)===current))
  }
  return {remember,read,locate,clear:()=>drafts.clear()}
}
