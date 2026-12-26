import {encode,parseDocument,check,PlanError,isDay,FORMAT} from './model.js'
import {allCases,example} from './examples.js'

const wrap='due-before-aid/lesson-1'
const fields=['date','version','tuition','housing','other','grants','contribution']
// Object member order is insignificant in JSON. Compare only validated
// ledgers and preserve array order so changing an entry cannot pass as a sample.
const canonical=p=>JSON.stringify(p,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])) : v)
function projection(q){
  if(!q)return null
  const n=k=>Number.isSafeInteger(q[k])&&q[k]>=0&&q[k]<=1000000000
  if(!isDay(q.date)||typeof q.version!=='string'||!/^[-a-zA-Z0-9._]{1,42}$/.test(q.version)||
    !fields.slice(2).every(n) || q.contribution!==250000)
    throw new PlanError('shape','case')
  return Object.fromEntries(fields.map(k=>[k,q[k]]))
}

// Save only the original entries and the facts needed to identify a classroom
// example. A proposed change, live link and message never become plan data.
export function archive(s) {
  if(!s.exampleId)return encode(s.p)
  return JSON.stringify({format:wrap,example:s.exampleId,case:s.exampleId==='campus'?projection(s.campusQuote):null,plan:check(s.p)},null,2)+'\n'
}
export function restore(text){
  const data=parseDocument(text)
  if(data?.format===FORMAT)return {p:check(data),exampleId:null,campusQuote:null}
  if(!data||data.format!==wrap||Object.keys(data).sort().join(',')!=='case,example,format,plan')throw new PlanError('version','format')
  const p=check(data.plan)
  const id=data.example
  const q=data.case===null?null:projection(data.case)
  if(data.case!==null&&(!q||Object.keys(data.case).length!==fields.length||p.currency!=='USD'))throw new PlanError('shape','case')
  const ledger=canonical(p)
  if(!allCases.includes(id)||!!q!==(id==='campus')||!['en','es'].some(l=>canonical(example(id,l,q))===ledger))throw new PlanError('shape','example')
  if(q)q.imported=true
  return {p,exampleId:id,campusQuote:q}
}
