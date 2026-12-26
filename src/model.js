// Plan files are data only. Keep dates independent of the computer's time zone.
// All monetary values in the model use integer minor units, including USD cents.
export const FORMAT = 'due-before-aid/1'
export const LIMITS = Object.freeze({days: 366, bills: 32, extension: 60, money: 100_000_000_000, upload: 64 * 1024, title: 48, label: 44})
export const currencies = Object.freeze(['USD', 'COP', 'CAD', 'EUR', 'GBP', 'MXN', 'INR', 'AUD', 'BRL', 'PEN', 'CLP', 'JPY'])
export const places = code => ['COP', 'CLP', 'JPY'].includes(code) ? 0 : 2
export const unit = code => places(code) === 0 ? 1 : 100
export const DAY = 86400000
export const day = iso => Date.parse(iso + 'T00:00:00Z') / DAY
export const stamp = d => new Date(d * DAY).toISOString().slice(0,10)
export const plus = (d,n) => stamp(day(d)+n)
export const isDay = d => typeof d === 'string' && /^(19|20|21)\d{2}-\d\d-\d\d$/.test(d) && Number.isInteger(day(d)) && stamp(day(d))===d
export const last = p => plus(p.start,LIMITS.days-1)

export class PlanError extends Error {
  constructor(code, field='') {
    super(code + (field ? ' · ' + field : ''))
    this.code=code
    this.field=field
  }
}
function requireValue(test, code, field) {
  if(!test) throw new PlanError(code,field)
}
function keys(object, names, field) {
  const shape=names.split(' ')
  requireValue(object && typeof object==='object' && !Array.isArray(object) &&
    Object.keys(object).length===shape.length && shape.every(k=>Object.hasOwn(object,k)), 'shape',field)
}
function validLabel(v,n,field) {
  requireValue(typeof v==='string' && v===v.trim() && v.length>=1 && v.length<=n &&
   !/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff\ud800-\udfff]/u.test(v)
   && /\S/u.test(v.replace(/[\u200c\u200d\ufe00-\ufe0f]/gu,'')), 'label',field)
}
function amount(v,min,field,cap=LIMITS.money) {
  requireValue(Number.isSafeInteger(v) && v>=min && v<=cap,'amount',field)
}
export function fromText(val,currency) {
  // No grouping characters and no rounding, even in a pasted value.
  const s=String(val).trim()
  const precision=places(currency)
  if(s.length>19 || !(precision ? /^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/ : /^\d+$/).test(s)) return null
  const [whole,cents='']=s.replace(',','.').split('.')
  const v=Number(whole)*unit(currency) + (precision?Number(cents.padEnd(2,'0')):0)
  return Number.isSafeInteger(v)&&v>=0&&v<=LIMITS.money?v:null
}
export function moneyText(v,c,lang='en') {
  if(!Number.isSafeInteger(v)||v<0) throw new PlanError('amount')
  const n=unit(c)
  return String(Math.floor(v/n))+(v%n?(lang==='es'?',':'.')+String(v%n).padStart(2,'0'):'')
}

export function check(plan) {
  keys(plan,'format name currency start opening reserve refund items','plan')
  requireValue(plan.format===FORMAT,'version','format')
  validLabel(plan.name,LIMITS.title,'name')
  requireValue(currencies.includes(plan.currency),'currency','currency')
  requireValue(isDay(plan.start) && plan.start>='2000-01-01' && plan.start<='2099-12-31','date','start')
  amount(plan.opening,0,'opening')
  amount(plan.reserve,0,'reserve')
  const end=last(plan)
  const dateOK=d=>isDay(d) && d>=plan.start && d<=end
  const r=plan.refund
  keys(r,'amount early late','refund')
  amount(r.amount,0,'refund.amount')
  requireValue(dateOK(r.early),'date','refund.early')
  requireValue(dateOK(r.late),'date','refund.late')
  requireValue(r.early<=r.late,'order','refund.late')
  requireValue(Array.isArray(plan.items) && plan.items.length<=LIMITS.bills,'count','items')
  const ids=new Set()
  for (const [i,row] of plan.items.entries()) {
    const field='items['+i+']'
    keys(row,'id kind name date amount days minimum',field)
    requireValue(typeof row.id==='string' && /^r[1-9]\d{0,6}$/.test(row.id) && !ids.has(row.id),'id',field)
    ids.add(row.id)
    requireValue(['bill','income'].includes(row.kind),'kind',field)
    validLabel(row.name,LIMITS.label,field+'.name')
    requireValue(dateOK(row.date),'date',field+'.date')
    amount(row.amount,1,field+'.amount')
    requireValue(Number.isInteger(row.days) && row.days>=0 && row.days<=LIMITS.extension &&
        (!row.days || row.kind==='bill'),'terms',field+'.days')
    amount(row.minimum,0,field+'.minimum',row.days ? row.amount-1 : 0)
  }
  return plan
}
// JSON.parse resolves duplicate keys and rounds numeric tokens before the
// schema sees them. Check the original tokens as well. Standard JSON syntax
// is validated by the native parser before this bounded, non-recursive pass.
export function parseDocument(s) {
  requireValue(typeof s==='string' && s.length<=LIMITS.upload,'size','file')
  let data
  try { data=JSON.parse(s.replace(/^\uFEFF/,'')) }
  catch { throw new PlanError('json','file') }
  const stack=[]
  const tokens=/("(?:\\.|[^"\\])*")(\s*:)?|[{}]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g
  for(const [raw,text,key] of s.matchAll(tokens)){
    if(raw==='{')stack.push(new Set())
    else if(raw==='}')stack.pop()
    else if(text){
      if(key){
        const label=JSON.parse(text)
        requireValue(!stack.at(-1).has(label),'duplicate','file')
        stack.at(-1).add(label)
      }
    }else requireValue(/^(0|[1-9]\d*)$/.test(raw)&&Number.isSafeInteger(Number(raw)),'integer','file')
  }
  return data
}
export const decode=s=>check(parseDocument(s))
export const encode=plan=> JSON.stringify(check(plan),null,2)+'\n'

export function nextId(p) {
  for(let n=1;n<=p.items.length+1;n++){
    if(!p.items.some(v=>v.id==='r'+n)) return 'r'+n
  }
  throw new PlanError('count','items')
}
export const item=(n,kind,name,date,value,days=0,minimum=0)=>({id:'r'+n,kind,name,date,amount:value,days,minimum})
export const bill=(...args)=>item(args[0],'bill',...args.slice(1))
export const income=(...args)=>item(args[0],'income',...args.slice(1))
export function blank(name,start,currency='USD') {
  return {format:FORMAT,name,currency,start,opening:0,reserve:0,refund:{amount:0,early:start,late:start},items:[]}
}
export const ordered = p=>p.items.slice().sort((a,b)=>a.date.localeCompare(b.date) || (a.kind===b.kind ? 0 : a.kind==='bill'?-1:1) || Number(a.id.slice(1))-Number(b.id.slice(1)))
