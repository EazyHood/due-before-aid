import {mountRefund} from './refund-view.js'
import {fromText,moneyText,ordered,last,places,PlanError,isDay,LIMITS} from './model.js'
import {reviewOffer,MAX_PARTS} from './offer.js'
import {safe,shortName,reserveGap} from './lang.js'
import {act,icon} from './marks.js'

const blankRow=()=>({date:'',amount:''})
export const sampleOffer=()=>({
  id:'r2',fee:{amount:'25',date:'2027-09-01'},
  parts:[{amount:'580',date:'2027-09-01'},{amount:'160',date:'2027-09-09'},{amount:'160',date:'2027-09-22'}]
})
const cleanOffer=id=>({id,fee:blankRow(),parts:[blankRow(),blankRow()]})
const bills=p=>ordered(p).filter(x=>x.kind==='bill'&&x.amount>=2)
const byId=id=>document.getElementById(id)
const control=k=>byId('offerForm').elements.namedItem(k)
const fieldId=name=>'offer-'+name

export function readOffer(p,draft){
  const parse=row=>({date:row.date,amount:fromText(row.amount,p.currency)})
  return reviewOffer(p,{id:draft.id,parts:draft.parts.map(parse),fee:parse(draft.fee)})
}

function hint(u,p,err,draft,bill){
  const {money,t,fmt}=u
  if(err.code==='date')return t('Use a date from ','Elige una fecha del ')+fmt(p.start,true)+t(' through ',' al ')+fmt(last(p),true)+'.'
  if(err.code==='order')return t('Keep installments in date order.','Ordena las cuotas por fecha.')
  if(err.code==='sum'){
    const diff=bill.amount-draft.parts.reduce((n,r)=>n+fromText(r.amount,p.currency),0)
    return (diff>0?t('Left to allocate ','Falta repartir '):t('Over the bill by ','Excedes el pago en '))+
      money(Math.abs(diff))+t('. Leave the fee out of each installment.','. Deja el cargo por fuera de las cuotas.')
  }
  const precision=places(p.currency)?t(' At most two decimals.',' Hasta dos decimales.'):t(' Whole units only.',' Solo enteros.')
  const rule=t(' No grouping. Max ',' Sin separar miles. Máx. ')+moneyText(LIMITS.money,p.currency)+'.'
  return (err.code==='fee'?t('Enter the fee, or 0 if waived.','Escribe el cargo, o 0 si lo exoneran.'):
    t('Use an amount above 0.','Usa una cuota mayor que 0.'))+precision+rule
}

function inputPair(s,term,i=null){
  const {p,u:{t}}=s
  const fee=i===null
  const a=fee?'fee':'cash'+i,d=fee?'charge':'when'+i
  const n=fee?'':String(i+1)
  const title=fee?t('One-time fee','Cargo único'):t('Installment ','Cuota ')+n
  const date=fee?t('Charge date','Fecha del cargo'):t('Due date ','Vence la cuota ')+n
  return `<div class="qo-pair">
    <div class="field"><label for="${fieldId(a)}">${title}</label>
      <input id="${fieldId(a)}" name="${a}" inputmode="${places(p.currency)?'decimal':'numeric'}" autocomplete="off" value="${safe(term.amount)}" aria-describedby="offer-format" required></div>
    <div class="field"><label for="${fieldId(d)}"><span class="offscreen">${date}</span><span id="${fieldId(d)}-label" aria-hidden="true">${date}</span></label>
      <input id="${fieldId(d)}" type="date" name="${d}" value="${safe(term.date)}" min="${p.start}" max="${last(p)}"${fee?' aria-describedby="offer-cost-note"':' required'}></div>
  </div>`
}

function form(s,draft,bill){
  const {p,u:{t,fmt,money}}=s
  const options=bills(p).map((b,i)=>`<option value="${b.id}"${b.id===bill.id?' selected':''}>${i+1}. ${safe(b.name)} · ${fmt(b.date,true)} · ${money(b.amount)}</option>`)
  const size=draft.parts.length
  const practice=s.exampleId==='keys'&&bill.id==='r2'
  return `<form id="offerForm" autocomplete="off" novalidate>
    <div class="field">
      <label for="offer-bill">${t('Bill to replace in this test','Pago que vas a sustituir en la prueba')}</label>
      <select id="offer-bill" name="bill">${options.join('')}</select>
    </div>
    <div class="qo-due">${shortName(bill.name)}<span>${money(bill.amount,'code')} · ${fmt(bill.date,true)}</span></div>
    <p id="offer-format">${t('Divide this bill into 2–6 installments. Keep any fee separate.','Reparte este pago en 2 a 6 cuotas. Separa el cargo adicional.')}
      ${places(p.currency)?t('Up to two decimals.','Hasta dos decimales.'):t('Whole units only.','Solo números enteros.')}</p>
    ${draft.parts.map((r,i)=>inputPair(s,r,i)).join('')}
    <div class="qo-buttons">
      ${size<MAX_PARTS?act('offer-more',t('Add','Agregar'),'text','plus','','aria-label="'+t('Add installment','Agregar cuota')+'"'):''}
      ${size>2?act('offer-less',t('Remove last','Quitar última'),'text','cross'):''}
      ${act('offer-rest',t('Fill last amount','Completar última'),'text')}
    </div>
    <div class="qo-charge">
      ${inputPair(s,draft.fee)}
      <p id="offer-cost-note">${t('Enter 0 for no fee. Give a date for any positive fee.','Pon 0 si no hay cargo. Si lo hay, indica la fecha.')}</p>
    </div>
    <div class="qo-buttons qo-submit">
      <button class="mainbtn" type="submit">${t('See comparison','Ver comparación')}${icon('arrow')}</button>
      ${act('offer-clear',t('Clear','Vaciar'),'text')}
      ${practice?act('offer-demo',t('Reset example','Ver ejemplo'),'text','undo'):''}
    </div>
    <p class="qo-error" role="alert" id="offer-error" hidden></p>
  </form>`
}

const payments=(u,v)=>v.parts.map((x,i)=>`<li><span>${u.t('Installment ','Cuota ')}${i+1} · ${u.fmt(x.date,true)}</span><strong>${u.money(x.amount)}</strong></li>`).join('')+
  `<li class="qo-feeline"><span>${u.t('One-time fee','Cargo único')}${v.fee?' · '+u.fmt(v.feeDate,true):''}</span><strong>${u.money(v.fee)}</strong></li>`

// The print path takes terms only. The bill title, personal cash, refund,
// other bills, private comparison and earlier drafts never enter the slip.
export function offerSlip(u,terms,fiction=false){
  const {t,money,fmt}=u
  const {principal,parts,fee,feeDate,total}=terms
  return `<article class="qo-slip">
    <span>Due Before Aid · ${fiction?t('Class exercise','Ejercicio de clase'):t('Draft for discussion','Borrador para consultar')}</span>
    <h1>${t('Could you confirm these terms?','¿Me confirman estas condiciones?')}</h1>
    <p>${t('My original bill is ','El pago original es de ')}<strong>${money(principal,'code')}</strong> ${t('due ','y vence el ')}${fmt(terms.bill.date,true)}.
    ${t('Would the following schedule replace that bill in full?','¿Estas cuotas sustituirían ese pago por completo?')}</p>
    <ul class="qo-list">${payments(u,{parts,fee,feeDate})}</ul>
    <p class="qo-sum">${t('Total including the listed fee','Total con el cargo indicado')} <b>${money(total,'code')}</b></p>
    <h2>${t('Before I make a change','Antes de cambiar los pagos')}</h2>
    <p>${t('Please confirm the final amount, collection dates and cutoffs in writing. Are there other charges, automatic withdrawals or penalties? Could the amounts change if my enrollment or funding changes?','Por favor, confirmen por escrito el total, las fechas y las horas de cobro. ¿Hay otros cargos, débitos automáticos o penalizaciones? ¿Cambiarían las cuotas si cambia mi matrícula o mi financiación?')}</p>
    <p>${t('I understand that the original deadline stands until I have written approval.','Entiendo que el vencimiento original sigue vigente hasta tener aprobación por escrito.')}</p>
  </article>`
}

function explainDay(s,v){
  const {u:{t,money,fmt},p}=s
  const day=v.gap?v.rows.find(x=>x.date===v.peak):
    v.rows.reduce((low,x)=>x.low<low.low?x:low)
  const debit=day.bills+day.part+day.fee
  const line=(label,amt)=>`<li><span>${label}</span><b>${money(amt)}</b></li>`
  const other=p.items.filter(x=>x.kind==='bill'&&x.id!==v.bill.id&&x.date===day.date)
  const end=day.need?t('Gap to reserve','Falta para la reserva'):t('Above reserve','Margen sobre la reserva')
  return `<details class="qo-reckon"><summary>${v.gap?t('Where is the gap?','¿De dónde sale el faltante?'):t('Check the tightest day','Revisar el día más ajustado')}</summary>
    <strong>${fmt(day.date,true,true)}</strong>
    <ul class="qo-list">
      ${line(t('Start of day','Inicio del día'),day.low+debit)}
      ${other.map(x=>line(shortName(x.name),-x.amount)).join('')}
      ${day.part?line(t('Installments','Cuotas'),-day.part):''}${day.fee?line(t('One-time fee','Cargo único'),-day.fee):''}
      ${line(t('Before credits','Antes de ingresos'),day.low)}
      ${line(end,Math.abs(day.low-p.reserve))}
      ${day.credits?line(t('Credits after bills','Ingresos al final'),day.credits)+line(t('Close','Cierre'),day.close):''}
    </ul>
    ${t('A negative balance shows what is uncovered. Actual payments may be declined.','Un saldo negativo indica lo que queda sin cubrir. Pueden rechazar los pagos.')}
  </details>`
}

function compare(s,v){
  const {u:{t,money,fmt},p}=s
  const danger=!!v.gap
  const headline=danger?t('Short by ','Faltan ')+money(v.gap)+(p.reserve?t(' to keep the reserve',' para la reserva'):''):
    t('All listed bills covered','Se cubren los pagos')
  const timing=danger?t('First gap on ','Primer faltante el ')+fmt(v.first,true)+
    (v.first!==v.peak?t('. Largest on ','. Máximo el ')+fmt(v.peak,true):'')+'.':
    t('The reserve holds through ','Se conserva la reserva hasta el ')+fmt(v.rows.at(-1).date,true)+'.'
  const protectedAmount=reserveGap(s.u,v.gap,p.reserve)||t('Reserve of ','Reserva de ')+money(p.reserve)+'.'
  const funding=p.refund.amount?(v.lastArrival?
    (v.lastArrival===p.refund.late?t('Every refund date in your range works.','Todas las fechas del intervalo funcionan.'):
    t('Within your range, the refund has to clear by ','Dentro del intervalo, el reembolso debe estar disponible a más tardar el ')+fmt(v.lastArrival,true)+'.'):
    (p.reserve?
      t('No refund date in your range protects the reserve.','Ninguna fecha del intervalo de reembolso permite conservar toda la reserva.'):
      t('No refund date in your range covers this schedule.','Ninguna fecha del intervalo de reembolso cubre estas cuotas.'))):
    t('No refund is counted.','El cálculo no incluye reembolso.')
  function row(title,a,b){
    return `<tr><th scope="row">${title}</th><td>${money(a)}</td><td>${money(b)}</td></tr>`
  }
  const wide=[v.principal,v.total,v.originalGap,v.gap,v.originalClose,v.close].some(x=>money(x).length>10)
  return `<div class="qo-card ${danger?'qo-gap':'qo-ok'} ${wide?'qo-wide':''}">
    <div>${p.refund.amount?t('If ','Si llegan ')+money(p.refund.amount)+t(' clears on ',' el ')+fmt(p.refund.late,true):t('On this calendar','En este calendario')}</div>
    <div class="qo-headline">${headline}</div>
    <div>${timing} ${protectedAmount}</div>
    <div class="qo-stitch" aria-hidden="true"></div>
    <table aria-label="${t('Compare schedules in ','Compara los pagos en ')}${p.currency}">
      <thead><tr><th scope="col">${p.currency}</th><th scope="col">${t('Original','Original')}</th><th scope="col">${t('Offer','Cuotas')}</th></tr></thead>
      <tbody>${row(t('Bill incl. fee','Pago con cargo'),v.principal,v.total)}
        ${row(p.reserve?t('Gap to reserve','Para la reserva'):t('Peak gap','Faltante máx.'),v.originalGap,v.gap)}
        ${row(t('End balance','Saldo final'),v.originalClose,v.close)}</tbody>
    </table>
    <div class="qo-caption">${funding}</div>
    ${explainDay(s,v)}
  </div>`
}

function alternatives(s,v,canUndo){
  const {u:{t,money,fmt}}=s
  const limit=s.p.reserve?t('To keep a reserve of ','Para conservar una reserva de ')+money(s.p.reserve)+t(', a fee on ',', el cargo del '):t('A one-time fee on ','Un cargo único el ')
  const undo=canUndo?act('offer-undo',t('Restore previous terms','Recuperar condiciones anteriores'),'text','undo'):''
  if(v.without){
    return `<div class="qo-probe"><h3>${t('Even with no fee','Aun sin el cargo')}</h3>
      <p>${t('These installments still leave a gap of ','Estas cuotas dejan un faltante de ')}<b>${money(v.without)}</b>. ${reserveGap(s.u,v.without,s.p.reserve)}
      ${t('Changing just the fee or its date cannot cover it. Recheck the installments and other payments.','Cambiar solo el cargo o su fecha no lo cubre. Revisa las cuotas y los demás pagos.')}</p>${undo}</div>`
  }
  const msg=(v.fee?'':t('With no fee, we use the first installment as a reference. ','Si no hay cargo, tomamos la primera cuota como referencia. '))+limit+fmt(v.feeDate,true)+t(' can be at most ',' puede ser de hasta ')+
    `<b>${money(v.room)}</b>`+t(' on this calendar. The low on ',' en este calendario. El saldo mínimo del ')+fmt(v.binding,true)+t(' sets that limit.',' determina ese límite.')+
    (v.room>LIMITS.money?t(' The form accepts up to ',' El formulario acepta hasta ')+money(LIMITS.money)+'.':'')
  const later=v.later?`<p>${t('The earliest later date that fits the full fee is ','La primera fecha posterior en que cabe el cargo completo es el ')}<b>${fmt(v.later,true)}</b>.</p>`:''
  const price=v.gap?act('offer-cut',t('Try a fee of ','Probar cargo de ')+money(v.room),'sub'):''
  const move=v.later?act('offer-delay',t('Try ','Probar el ')+fmt(v.later,true),'sub'):''
  return `<div class="qo-probe"><h3>${t('What could change?','¿Qué podría cambiar?')}</h3>
    <p>${msg}</p>${later}
    ${price||move?`<p class="qo-wise">${t('Test one change at a time. Ask first.','Prueba un cambio a la vez. Pide autorización.')}</p>`:''}
    <div class="qo-buttons">${price}${move}${undo}</div>
  </div>`
}

function ledger(s,v,expanded){
  const {u:{t,money,fmt},p}=s
  const dated=v.rows.filter((d,i)=>!i||i===v.rows.length-1||d.bills||d.credits||d.part||d.fee||d.date===v.bill.date)
  const deposit=p.refund.amount?money(p.refund.amount)+t(' on ',' el ')+fmt(p.refund.late,true):t('No refund','Sin reembolso')
  return `<details class="qo-days"${expanded?' open':''}>
    <summary>${t('Installment lows','Mínimos con cuotas')} · ${deposit}</summary>
    <p>${t('Payments and credits, plus the start, end and original due date. The low comes before any credit that day.','Se muestran los movimientos, el inicio, el cierre y el vencimiento original. El saldo mínimo se calcula antes de sumar los ingresos del día.')}</p>
    <table><caption>${t('Installments','Cuotas')} · ${deposit} · ${p.currency}</caption>
      <thead><tr><th scope="col">${t('Date','Fecha')}</th><th scope="col">${t('Low','Mínimo')}</th>
      <th scope="col">${t('Close','Cierre')}</th><th scope="col">${t('Gap','Falta')}</th></tr></thead>
      <tbody>${dated.map(d=>`<tr>
        <th scope="row">${fmt(d.date,true)}${d.part?`<small>${t('Installments ','Cuotas ')}${money(d.part)}</small>`:''}${d.fee?`<small>${t('Fee ','Cargo ')}${money(d.fee)}</small>`:''}${d.refund?`<small>${t('Refund ','Reembolso ')}${money(d.refund)}</small>`:''}</th>
        <td>${money(d.low)}</td><td>${money(d.close)}</td><td class="${d.need?'qo-missing':''}">${money(d.need)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </details>`
}

function supportingDetails(s,v,expanded){
  const {u:{t}}=s
  return ledger(s,v,expanded)+
    `<details class="qo-paper">
      <summary>${t('Preview a question for the payee','Ver la consulta para quien cobra')}</summary>
      <p>${t('Print only this question and its amounts and dates. Check browser headers for local file paths. Nothing is sent.','Imprime solo la consulta, sus valores y fechas. Verifica si el navegador añade la ruta del archivo en el encabezado. No se envía nada.')}</p>
      ${offerSlip(s.u,v,!!s.exampleId)}
      ${act('offer-print',t('Print this question','Imprimir consulta'),'sub','print')}
    </details>`
}

function shell(s,draft,bill){
  const {p,u:{t,fmt}}=s
  const when=p.refund.amount?t('The main comparison uses the latest refund date, ','La comparación principal usa la fecha más tardía del reembolso, ')+fmt(p.refund.late,true)+'. ':''
  return `<div class="qo">
    <p class="qo-context">${s.exampleId?`<b>${t('Fictional example.','Ejemplo ficticio.')}</b> `:''}${when}${t('Bills come before credits each day.','Cada día se pagan las cuentas antes de sumar los ingresos.')}</p>
    <div class="qo-layout">
      ${form(s,draft,bill)}
      <div>
        <h3 id="qo-heading" tabindex="-1">${t('With these installments','Con estas cuotas')}</h3>
        <div id="offer-output" role="region" aria-labelledby="qo-heading"></div>
        <div class="offscreen" id="offer-live" role="status" aria-atomic="true"></div>
      </div>
    </div>
    <div id="offer-extra"></div>
    <div class="qo-note">
      <p>${t('This test replaces one entire bill, even if fixed, and skips the fee-free solver’s limits. Keep the original due date until you have written approval. Verify all fees, restrictions and any missing payments through the last date. No interest or penalties are calculated.','La prueba sustituye un pago completo, aunque sea fijo. No usa los límites del cálculo sin cargo. Mantén el vencimiento original hasta tener aprobación por escrito. Confirma cargos, restricciones y pagos que falten hasta la última fecha. No se calculan intereses ni penalizaciones.')}</p>
      <p>${t('Each bill keeps its own draft and its last quick change. Editing those terms clears that undo. Editing or replacing the plan or reloading clears all drafts. The comparison leaves the plan and its file unchanged.','Cada pago conserva su borrador y el último cambio rápido. Editar las cuotas o el cargo borra esa opción de deshacer. Los borradores se borran al editar o reemplazar el plan o al recargar. La prueba deja intactos el plan y su archivo.')}</p>
    </div>
  </div>`
}

export function offers(s,show,printNow){
  const drafts=new Map()
  const previous=new Map()
  const probes=new Map()
  let current='',value=null
  const t=(a,b)=>s.u.t(a,b)
  const bill=()=>bills(s.p).find(x=>x.id===current)
  const draft=()=>drafts.get(current)
  const jump=el=>{
    el.focus({preventScroll:true})
    const scroll=byId('scroll'),box=scroll.getBoundingClientRect()
    const at=(el.closest('.field')||el).getBoundingClientRect()
    if(el.hasAttribute('aria-invalid')){
      const spare=box.height-(byId('offer-error').getBoundingClientRect().bottom-at.top)
      scroll.scrollTop+=at.top-box.top-Math.min(16,Math.max(0,spare/2))
    }else if(el.id==='qo-heading'||at.top<box.top+14)scroll.scrollTop+=at.top-box.top-16
    else if(at.bottom>box.bottom-14)scroll.scrollTop+=at.bottom-box.bottom+16
  }
  function invalid(node,msg){
    const err=byId('offer-error')
    node.closest('.qo-pair').append(err)
    node.setAttribute('aria-invalid','true')
    node.setAttribute('aria-errormessage','offer-error')
    err.hidden=false
    err.textContent=msg
    jump(node)
  }
  function capture(){
    const field=k=>control(k).value
    const parts=draft().parts.map((_,i)=>({amount:field('cash'+i),date:field('when'+i)}))
    drafts.set(current,{id:current,parts,fee:{amount:field('fee'),date:field('charge')}})
  }
  function dateLabels(){
    const data=draft(),{fmt}=s.u
    const free=fromText(data.fee.amount,s.p.currency)===0
    control('charge').disabled=free
    control('charge').required=!free
    const label=(id,r,title)=>{
      byId(fieldId(id)+'-label').textContent=isDay(r.date)?title+' · '+fmt(r.date,true):title
    }
    data.parts.forEach((r,i)=>label('when'+i,r,t('Due','Vence')))
    if(free)byId('offer-charge-label').textContent=t('No charge','Sin cargo')
    else label('charge',data.fee,t('Fee date','Cobro'))
  }
  function refresh(announce=true,force=false){
    dateLabels()
    const panel=byId('offer-output')
    const err=byId('offer-error')
    const extra=byId('offer-extra')
    const expanded=!!extra.querySelector('.qo-days[open]')
    const slipOpen=!!extra.querySelector('.qo-paper[open]')
    const form=byId('offerForm')
    const live=byId('offer-live')
    for(const control of form.querySelectorAll('[aria-invalid]')){
      control.removeAttribute('aria-invalid')
      control.removeAttribute('aria-errormessage')
    }
    err.hidden=true
    value=null
    try{
      value=readOffer(s.p,draft())
    }catch(e){
      if(!(e instanceof PlanError))throw e
      const node=control(e.field)
      const msg=hint(s.u,s.p,e,draft(),bill())
      extra.replaceChildren()
      panel.innerHTML=`<div class="qo-empty">${icon('bill',26)}<p>${safe(msg)}</p></div>`
      live.textContent=announce&&!force?msg:''
      if(force)invalid(node,msg)
      return
    }
    panel.innerHTML=compare(s,value)+alternatives(s,value,previous.has(current))
    extra.innerHTML=supportingDetails(s,value,expanded)
    if(slipOpen)extra.querySelector('.qo-paper').open=true
    if(!probes.has(current))probes.set(current,{})
    mountRefund(s,value,extra.querySelector('.qo-paper'),probes.get(current))
    live.textContent=announce?panel.querySelector('.qo-headline').textContent+'. '+reserveGap(s.u,value.gap,s.p.reserve)+' '+panel.querySelector('.qo-caption').textContent:''
    if(force)jump(byId('qo-heading'))
  }
  function draw(target=''){
    if(!bill())return
    if(!draft())drafts.set(current,s.exampleId==='keys'&&current==='r2'?sampleOffer():cleanOffer(current))
    show('offer',t('Compare installments','Comparar cuotas'),shell(s,draft(),bill()),'widepanel offerpanel')
    refresh(false)
    if(target)jump(byId(target))
  }
  function open(){
    if(!bill()){
      const eligible=bills(s.p)
      current=(s.exampleId==='keys'?eligible.find(x=>x.id==='r2'):null)?.id??eligible[0]?.id
      if(!current)return
    }
    draw()
  }
  function select(){
    if(control('bill').value===current)return
    const next=control('bill').value
    capture()
    current=next
    draw('offer-bill')
  }
  function edit(){
    capture()
    previous.delete(current)
    refresh()
  }
  function submit(){
    capture()
    refresh(false,true)
  }
  function clear(){
    drafts.clear()
    probes.clear()
    current=''
    value=null
    previous.clear()
  }
  function print(){
    try{
      const v=readOffer(s.p,draft())
      return offerSlip(s.u,v,!!s.exampleId)
    }catch(e){
      if(!(e instanceof PlanError))throw e
      return `<p>${t('Finish the installment fields before printing.','Completa las cuotas antes de imprimir.')}</p>`
    }
  }
  function action(name){
    if(name==='offer')return open()
    if(!byId('offerForm'))return
    capture()
    const data=draft(),size=data.parts.length,lastName='cash'+(size-1)
    const format=x=>moneyText(x,s.p.currency,s.lang)
    if(name==='offer-print'){
      if(value)printNow('offer')
      return
    }
    if(name==='offer-undo'&&previous.has(current)){
      drafts.set(current,previous.get(current))
      previous.delete(current)
      return draw('qo-heading')
    }
    if(value&&(name==='offer-cut'||name==='offer-delay')){
      previous.set(current,structuredClone(data))
      if(name==='offer-cut'&&value.room!==null&&value.gap)data.fee.amount=format(value.room)
      if(name==='offer-delay'&&value.later)data.fee.date=value.later
      return draw('qo-heading')
    }
    previous.delete(current)
    if(name==='offer-clear'||name==='offer-demo'){
      probes.delete(current)
      drafts.set(current,name==='offer-demo'?sampleOffer():cleanOffer(current))
      return draw('offer-cash0')
    }
    if(name==='offer-more'&&size<MAX_PARTS){
      data.parts.push(blankRow())
      return draw('offer-cash'+size)
    }
    if(name==='offer-less'&&size>2){
      data.parts.pop()
      return draw('offer-cash'+(size-2))
    }
    if(name==='offer-rest'){
      let left=bill().amount
      for(let i=0;i<size-1;i++){
        const v=fromText(data.parts[i].amount,s.p.currency)
        if(!v||v>=left){
          refresh(false)
          return invalid(control('cash'+i),t('Enter positive amounts that leave something for the last installment.','Pon importes positivos y deja una parte para la última cuota.'))
        }
        left-=v
      }
      control(lastName).value=format(left)
      edit()
      jump(control(lastName))
    }
  }
  return {action,select,edit,submit,clear,print}
}
