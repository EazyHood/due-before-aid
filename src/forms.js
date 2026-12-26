import {LIMITS,currencies,places,fromText,moneyText,isDay,day,last,check,blank,nextId,PlanError} from './model.js'
import {safe,shortName,errorMessage} from './lang.js'
import {icon,act} from './marks.js'

export function today(now=new Date()) {
  return String(now.getFullYear())+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')
}
export function precisionHint(u,code) {
  const {t}=u
  return (places(code)?t('Up to 2 decimals. Use 1200.50, without grouping.','Hasta 2 decimales. Escribe 1200,50 sin separar los miles.'):
    t('Whole units only. Use 1200, without grouping.','Solo unidades enteras. Escribe 1200 sin separar los miles.'))+
    t(' Maximum ',' Máximo ')+u.money(LIMITS.money,'code',code)+'.'
}
function fields(s){
  const {t,lang}=s.u,cur=s.p.currency
  const label=(id,txt,input,hint='')=>`<div class="field"><label for="f-${id}">${safe(txt)}</label>${input}${hint?`<small id="hint-${id}">${safe(hint)}</small>`:''}</div>`
  const field=(id,txt,value,extra='',hint='')=>label(id,txt,
    `<input id="f-${id}" name="${id}" value="${safe(value)}" ${extra} required ${hint?'aria-describedby="hint-'+id+'"':''} autocomplete="off">`,hint)
  const amount=(id,txt,v,hint='')=>field(id,txt,v==null?'':moneyText(v,cur,lang),
    'type="text" inputmode="decimal" data-cash maxlength="19" placeholder="0"',hint)
  const date=(id,txt,value,min=s.p.start,max=last(s.p))=>field(id,txt,value,`type="date" min="${min}" max="${max}"`)
  const title=(id,txt,val,cap=LIMITS.label,example='')=>field(id,txt,val,`type="text" maxlength="${cap}" dir="auto" placeholder="${safe(example)}"`)
  const choice=(id,text,on=false)=>`<label class="switchline"><input id="f-${id}" name="${id}" type="checkbox" ${on?'checked':''}><span>${safe(text)}</span></label>`
  const pair=(a,b)=>`<div class="pair">${a}${b}</div>`
  const help=`<p id="precision" class="tinyhelp">${precisionHint(s.u,cur)}</p>`
  return {label,field,amount,date,title,choice,pair,help}
}
const errorSlot=`<p class="problem" id="issue" role="alert" hidden></p>`
function wrapper(s,id,fields,verb,remove=false){
  const {t}=s.u
  return `<form id="planForm" novalidate autocomplete="off" data-edit="${id}">
    ${fields}
    ${errorSlot}
    <div class="footrow">
      ${remove?act('remove-'+id,t('Remove','Eliminar'),'danger text','trash'):'<span></span>'}
      <div>${act('dismiss',t('Cancel','Cancelar'))}<button type="submit" class="mainbtn">${safe(verb)}</button></div>
    </div>
  </form>`
}
export function planForm(s,create) {
  const {p,u}=s,{t}=u
  const {label,amount,date,title,pair,help,choice}=fields(s)
  const start=create?today():p.start
  const cur=create?label('currency',t('Currency','Moneda'),`<select id="f-currency" name="currency">${currencies.map(code=>`<option ${code===p.currency?'selected':''}>${code}</option>`).join('')}</select>`):
    `<div class="field"><span class="inputtitle">${t('Currency','Moneda')}</span><div class="readonly">${p.currency} ${icon('lock',15)}</div></div>`
  const dateRange=pair(date('early',t('Earliest date','Primera fecha'),start,'2000-01-01','2100-12-31'),
    date('late',t('Latest date','Última fecha'),start,'2000-01-01','2100-12-31'))
  return wrapper(s,create?'new':'edit',`
    <p>${create?t('Start with cash you can use, before any of the payments you’ll list.','Empieza con el dinero disponible antes de los pagos que vas a anotar.'):
      t('Your start date must come on or before every entry. To use another currency, start a new plan.','La fecha de inicio debe ser igual o anterior a cada movimiento. Para cambiar la moneda, crea otro plan.')}</p>
    ${title('name',t('Plan name','Nombre del plan'),create?t('My semester','Mi semestre'):p.name,LIMITS.title)}
    ${pair(date('start',t('Start date','Fecha de inicio'),start,'2000-01-01','2099-12-31'),cur)}
    ${pair(amount('opening',t('Starting cash','Saldo inicial'),create?0:p.opening),
      amount('reserve',t('Reserve','Reserva'),create?0:p.reserve,t('Keep this much unspent.','Deja esta cantidad sin gastar.')))}
    ${help}
    ${create?`<div class="choicecard">${choice('expected',t('I expect an aid refund','Espero un reembolso de ayuda'))}
      <div id="expectedFields" hidden>
        ${amount('amount',t('Amount you can spend','Monto que podrás usar'),null,t('After school charges. Check your terms.','Después de cobros. Verifica las condiciones.'))}
        ${dateRange}
        <p class="tinyhelp">${t('Use the date it reaches your account, even if your school credits it sooner.','Usa la fecha en que llega a tu cuenta, aunque aparezca antes en la institución.')}</p>
      </div></div>`:''}
    ${create&&!s.exampleId?`<p class="notice">${t('This replaces your current plan. ','Este plan remplazará el actual. ')} ${act('save',t('Save a copy first','Guardar una copia'),'text')}</p>`:''}
  `,create?t('Create plan','Crear plan'):t('Apply','Aplicar'))
}
export function refundForm(s) {
  const {p,u}=s,{t}=u,r=p.refund
  const {amount,date,help,pair}=fields(s)
  return wrapper(s,'refund',`
    <p>${t('Use only the money you expect to have available after school charges and restrictions. A school credit and a bank deposit can happen on different days.',
      'Incluye solo el dinero disponible tras los cobros y las restricciones de la institución. El abono académico y el depósito bancario pueden ocurrir en días distintos.')}</p>
    ${amount('amount',t('Spendable amount','Dinero disponible')+' · '+p.currency,r.amount||null)}
    ${help}
    ${pair(date('early',t('Earliest arrival','Primera fecha posible'),r.early),date('late',t('Latest arrival','Última fecha posible'),r.late))}
    <p class="tinyhelp">${t('Use the same date twice for a single arrival. The plan checks the last date first.','Usa la misma fecha dos veces para una llegada fija. El plan prueba primero la fecha más tardía.')}</p>
  `,t('Apply','Aplicar'),r.amount>0)
}
export function entryForm(s,id) {
  const {p,u}=s,{t}=u
  const item=p.items.find(v=>'item-'+v.id===id)
  const {amount,date,field,title,pair,choice,help}=fields(s)
  const type=item?.kind||'bill'
  const card=(k,i)=>`<label class="picktype"><input name="kind" type="radio" value="${k}" ${type===k?'checked':''}><span>${icon(i)}${u.kind(k)}</span></label>`
  const fallback=today()>=p.start&&today()<=last(p)?today():p.start
  return wrapper(s,id,`
    <div class="types" role="group" aria-label="${t('Entry type','Tipo de movimiento')}">${card('bill','bill')}${card('income','income')}</div>
    ${title('name',t('Label','Concepto'),item?.name||'',LIMITS.label,t('Rent, books, a shift…','Alquiler, libros, un turno…'))}
    ${pair(amount('amount',t('Amount','Monto')+' · '+p.currency,item?.amount??null),
      date('date',t('Date','Fecha'),item?.date||fallback))}
    ${help}
    <p id="incomeHelp" class="notice" ${type==='bill'?'hidden':''}>${t('Enter the day this income can actually be spent. Bills on that date still come first.','Indica la fecha en que puedes usar ese dinero. Los pagos de ese día van primero.')}</p>
    <div id="billFields" ${type==='income'?'hidden':''}>
      <div class="choicecard">
        ${choice('flex',t('I could ask about paying part or all later','Puedo preguntar si aceptan un aplazamiento'),!!item?.days)}
        <div id="flexFields" ${item?.days?'':'hidden'}>
          <p class="tinyhelp">${t('Test possible limits only. Check with the person you pay before changing anything.','Simula condiciones posibles. Confirma con quien recibe el pago antes de hacer cambios.')}</p>
          ${pair(field('days',t('Extra days allowed','Días adicionales'),item?.days||7,'type="text" inputmode="numeric" maxlength="2"',t('1 to 60 calendar days.','Entre 1 y 60 días calendario.')),
             amount('minimum',t('Minimum on due date','Mínimo al vencer'),item?.minimum??0,t('Less than the full bill.','Menor que el total.')))}
        </div>
      </div>
    </div>`,item?t('Apply','Aplicar'):t('Add entry','Agregar movimiento'),!!item)
}
export class FieldError extends Error {
  constructor(field,text){super(text);this.field=field}
}
// One validator is shared by every entry point, including keyboard submits.
export function submitted(s,edit,d){
  const {u}=s,{t}=u,create=edit==='new'
  const code=create?d.currency:s.p.currency
  const fail=(field,msg)=>{throw new FieldError(field,msg)}
  const cash=(field,positive=false)=>{
    const v=fromText(d[field],code)
    if(v===null)fail(field,precisionHint(u,code))
    if(positive&&!v)fail(field,t('Enter an amount greater than zero.','Escribe un valor mayor que cero.'))
    return v
  }
  const text=()=>{
    const n=d.name?.trim()
    if(!n)fail('name',t('Enter a short, visible name.','Escribe un nombre breve y visible.'))
    return n
  }
  const valid=(k,start='2000-01-01',end='2099-12-31')=>{
    const iso=d[k]
    if(!isDay(iso)||iso<start||iso>end)fail(k,t('Choose a date between ','Elige una fecha entre ')+u.span(start,end,true)+'.')
    return iso
  }
  const p=create?blank(text(),valid('start'),code):structuredClone(s.p)
  const qdate=k=>valid(k,p.start,last(p))
  if(create||edit==='edit'){
    p.name=text()
    p.start=valid('start')
    p.opening=cash('opening')
    p.reserve=cash('reserve')
    if(!p.refund.amount)p.refund={amount:0,early:p.start,late:p.start}
    const conflicts=[...p.items.map(v=>v.date),p.refund.early,p.refund.late].find(v=>v<p.start||v>last(p))
    if(conflicts)fail('start',t('The new 366-day period would exclude ','El nuevo período de 366 días dejaría fuera el ')+u.fmt(conflicts,true)+'.')
  }
  if(edit==='refund'||(create&&d.expected)){
    const amount=cash('amount',true),early=qdate('early'),late=qdate('late')
    if(early>late)fail('late',t('The latest date cannot be before the earliest date.','La última fecha no puede ser anterior a la primera.'))
    p.refund={amount,early,late}
  }else if(edit==='add'||edit.startsWith('item-')){
    const row={id:edit==='add'?nextId(p):edit.slice(5),kind:d.kind,name:text(),date:qdate('date'),amount:cash('amount',true),days:0,minimum:0}
    if(row.kind==='bill'&&d.flex){
      if(!/^\d{1,2}$/.test(d.days)||Number(d.days)<1||Number(d.days)>LIMITS.extension)fail('days',t('Use 1 to 60 calendar days.','Usa de 1 a 60 días calendario.'))
      row.days=Number(d.days)
      row.minimum=cash('minimum')
      if(row.minimum>=row.amount)fail('minimum',t('Use an amount smaller than the bill or turn the option off.','Usa un monto menor que el pago o desactiva la opción.'))
    }
    if(edit==='add')p.items.push(row)
    else{
      const i=p.items.findIndex(it=>it.id===row.id)
      if(i<0)throw new PlanError('id')
      p.items[i]=row
    }
  }
  try{return check(p)}
  catch(e){if(e?.code==='label')fail('name',errorMessage(e,u));throw e}
}
export function without(p,id) {
  const result=structuredClone(p)
  if(id==='refund')result.refund={amount:0,early:p.start,late:p.start}
  else result.items=result.items.filter(v=>'item-'+v.id!==id)
  return check(result)
}
