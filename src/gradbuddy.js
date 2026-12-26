// Sponsor API is a guided, public example, kept separate from editable plans.
// No variable on the user's ledger can enter this request. The only parameter
// for a live update is an AbortSignal. No names, cookies, or student records.
export const endpoint='https://plan.gradbuddy.io/v1/plan'
export const publicPerson=Object.freeze({
  college:174066, major:'Economics', degree_type:'bachelors', state:'MN',
  family_income:48000, parent_contribution:2500, housing:'off_campus_not_with_family'
})
export const practiceRequest=JSON.stringify({partner:'due-before-aid',person:publicPerson})
// Annual amounts observed with this fictional profile, in US cents. This
// is an educational example, not a financial aid award or an aid quote.
export const snapshot=Object.freeze({
  version:'2026.11.09',date:'2026-12-26',live:false,grants:2628000,
  tuition:1897500,housing:1728400,other:369300,contribution:250000
})
export function annual(q) {
  const cost=q.tuition+q.housing+q.other
  return {cost,afterGrants:cost-q.grants,afterFamily:cost-q.grants-q.contribution}
}
const reject=()=>{throw new Error('Unrecognized response from the example service')}
const asCents=v=>{
  if(!Number.isFinite(v) || v<0 || v>10_000_000 || Math.abs(v*100-Math.round(v*100))>1e-5)reject()
  return Math.round(v*100)
}
export function normalize(raw,date) {
  const p=raw?.person,c=raw?.context,exp=raw?.explanation
  if(!p||!c||String(c.college_id)!=='174066'||c.degree_type!=='bachelors'||c.housing!==publicPerson.housing||
    c.state!=='MN'||String(c.cip_code)!=='45.06'||p.parent_contribution!==publicPerson.parent_contribution||
    p.student_employment_contribution!==0||!Array.isArray(p.scholarships)||p.scholarships.length>20||
    typeof raw.version!=='string'||!/^[-a-zA-Z0-9._]{1,42}$/.test(raw.version))reject()
  const grants=p.scholarships.reduce((sum,row)=>sum+asCents(row?.amount),0)
  const tuition=asCents(p.tuition),housing=asCents(p.room_and_board),other=asCents(p.other_expenses)
  if(grants>1000000000||tuition+housing+other===0)reject()
  // Only the sponsor's own HTTPS planner may be opened. Keep its temporary
  // signed URL in RAM, not in saved data, the offline file or diagnostics.
  const link=new URL(raw.link?.url)
  if(!['https://uat.gradbuddy.io','https://gradbuddy.io','https://www.gradbuddy.io'].includes(link.origin)
      ||link.username||link.password||link.pathname!=='/undergrad-planner'
      ||!link.searchParams.get('plan')||link.href.length>37000)reject()
  if(exp?.kind!=='plan'||typeof exp.title!=='string'||!exp.title.length||exp.title.length>480)reject()
  const plain=[exp.title,exp.lead,...(exp.details||[]),...(exp.fixes||[])].filter(Boolean)
  if(plain.length>24||plain.some(v=>typeof v!=='string'||v.length>1500))reject()
  return {live:true,date,version:raw.version,grants,tuition,housing,other,
    contribution:asCents(p.parent_contribution),link:link.href,explanation:plain}
}
export async function fresh(signal) {
  const r=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'content-type':'application/json'},referrerPolicy:'no-referrer',signal,body:practiceRequest})
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))reject()
  if(Number(r.headers.get('content-length'))>4_000_000)reject()
  const text=await r.text()
  if(text.length>4_000_000)reject()
  return normalize(JSON.parse(text),new Date().toISOString().slice(0,10))
}
