import {fromText,places,moneyText,LIMITS} from './model.js'
import {reserveGap,safe} from './lang.js'
import {refundWindows,tryRefund,refundDays} from './refund-test.js'
import {icon} from './marks.js'

// Both bars represent exactly the same dates, with one cell per day.
// The solid part is the set of dates that work at this amount.
// Duplicate all information in words, including the selected day.
function ribbon(id,total,index,count) {
  if(total===1)return ''
  const left=1000*count/total
  const at=1000*(index+.5)/total
  const cuts=total<=32?Array.from({length:total-1},(_,i)=>{
    const x=1000*(i+1)/total
    return `<path d="M${x} 6v12" stroke="white" vector-effect="non-scaling-stroke"/>`
  }).join(''):''
  return `<svg viewBox="0 0 1000 24" width="100%" height="24" aria-hidden="true" preserveAspectRatio="none">
    <defs><pattern id="stripe-${id}" width="18" height="6" patternUnits="userSpaceOnUse">
      <path d="M-6 8L24 -2" stroke="#ae4d2a" stroke-width="2" fill="none"/>
    </pattern></defs>
    <rect y="6" width="1000" height="12" fill="#ffe3d4"/>
    <rect y="6" width="1000" height="12" fill="url(#stripe-${id})"/>
    <rect y="6" width="${left}" height="12" fill="#08725a"/>${cuts}
    <path d="M${at} 1v22" stroke="#fffefa" stroke-width="6" vector-effect="non-scaling-stroke"/>
    <path d="M${at} 1v22" stroke="#101636" stroke-width="3" vector-effect="non-scaling-stroke"/>
  </svg>`
}

function finding(u,reserve,label,id,series,total,at,amount,date) {
  const {money,fmt,t}=u
  const r=tryRefund(series,at,amount)
  const status=r.gap?
    (reserve?t('Reserve gap ','Falta para la reserva '):t('Short by ','Faltan '))+money(r.gap):
    (reserve?t('Reserve holds','Reserva cubierta'):t('Covered','Cubierto'))
  const note=r.gap?t('Largest gap on ','Faltante máximo el ')+fmt(r.peak,true)+'. ':''
  const problem=reserveGap(u,r.gap,reserve)
  const range=!series.need?t('No refund needed.','No hace falta el reembolso.'):
    !series.count?t('The first gap is on ','El primer faltante es el ')+fmt(series.first,true)+
      t('. Even the earliest date is too late.','. Incluso la primera fecha llega tarde.'):
    series.need>LIMITS.money?t('At least ','Se necesitarían al menos ')+money(series.need)+
      t(', above the input limit.',', por encima del máximo del campo.'):
    t('Minimum ','Mínimo ')+money(series.need)+
      (series.count===total?t(' on any date in this range.',' en cualquier fecha del intervalo.'):
      t(' by ',' a más tardar el ')+fmt(series.until,true)+'.')
  const active=r.fitDays===0&&series.count&&total>1?t('No date works at this amount. ','Ninguna fecha funciona con este monto. '):''
  const context=r.earlyGap&&series.count?t('Even more money on ','Incluso un monto mayor el ')+date+t(' would arrive too late.',' llegaría demasiado tarde.'):''
  return `<section class="rx-line ${r.gap?'rx-stop':'rx-pass'}">
    <div class="rx-top"><b>${label}</b><strong>${status}</strong></div>
    ${ribbon(id,total,at,r.fitDays)}
    <div class="rx-end">${t('End balance ','Saldo final ')}<b>${money(r.close)}</b></div>
    <div>${note}${problem}${problem?' ':''}${context}</div>
    <div class="rx-cause">${active}${range}</div>
  </section>`
}

function dayTrace(p,v,u,date,cash){
  const {t,fmt,money}=u
  const rows=refundDays(p,v,date,cash)
  const label=money(cash,'code')+' · '+fmt(date,true)
  const cell=x=>`<td>
      <b>${money(x.low)}</b>
      <small>${t('Close ','Cierre ')}${money(x.close)}</small>
      ${x.need?`<small class="qo-missing">${t('Short ','Faltan ')}${money(x.need)}</small>`:''}
    </td>`
  return `<p>${t('Bold amounts are daily lows, before credits. The gap includes a reserve of ','En negrita, el saldo mínimo antes de los ingresos. El faltante incluye una reserva de ')}${money(p.reserve)}. ${t('Only dates with activity, the selected date, the start and the end are shown.','Se muestran las fechas con movimientos, la elegida, el inicio y el cierre.')}</p>
    <table><caption>${t('Refund test','Prueba de reembolso')} · ${label}</caption>
      <thead><tr><th scope="col">${t('Date','Fecha')}</th><th scope="col">${t('Original','Original')}</th><th scope="col">${t('Offer','Cuotas')}</th></tr></thead>
      <tbody>${rows.map(d=>`<tr${d.date===date?' class="rx-deposit"':''}>
        <th scope="row">${fmt(d.date,true)}${d.date===date?`<small>${t('Refund ','Reembolso ')}${money(d.refund)}</small>`:''}</th>
        ${cell(d.original)}${cell(d.offer)}
      </tr>`).join('')}</tbody>
    </table>`
}

export function mountRefund(s,v,slot,probe) {
  const {p,u}=s,{t,fmt,money}=u
  const w=refundWindows(p,v)
  if(!w)return
  const total=w.dates.length
  const format=x=>moneyText(x,p.currency,u.lang)
  const plan=()=>({amount:format(p.refund.amount),index:total-1})
  if(probe.index===undefined)Object.assign(probe,plan())
  const load=fromText(probe.amount,p.currency)
  if(load!==null)probe.amount=format(load)
  const area=document.createElement('details')
  area.className='rx'
  area.open=!!probe.open
  function preset(key,name) {
    const a=w[key]
    if(!a.count||a.need>LIMITS.money)return ''
    const line=a.need?money(a.need)+t(' on ',' el ')+fmt(a.until,true):t('without a refund','sin reembolso')
    return `<button type="button" data-rx="${key}" class="sub"><span>${name} · ${line}</span></button>`
  }
  const pins=preset('original',t('Original','Original'))+preset('offer',t('Offer','Cuotas'))
  const mode=places(p.currency)?'decimal':'numeric'
  const help=(places(p.currency)?t('Up to two decimals. ','Hasta dos decimales. '):t('Whole units. ','Solo enteros. '))+
    t('No thousands separators.','Sin separar miles.')
  const bill=money(v.principal,'code')+t(' due ',' el ')+fmt(v.bill.date,true)
  const offer=t('Installments total ','Total en cuotas ')+money(v.total)+(v.fee?t(' including a fee of ',' con un cargo de ')+money(v.fee):t(' with no fee',' sin cargo'))
  area.innerHTML=`<summary>${t('What if the refund changes?','¿Y si cambia el reembolso?')}</summary>
    <div class="rx-recap">
      <div><b>${s.exampleId?t('Example · ','Ejemplo · '):''}${safe(v.bill.name)}</b> · ${bill}<br>${offer}</div>
      <button type="button" class="text" data-rx="terms">${t('Review installments','Revisar las cuotas')} ↑</button>
    </div>
    <div class="rx-grid">
    <div class="rx-inputs">
      <p>${t('Try one refund. Bills are paid before deposits each day. The calendar above stays the same.','Prueba un reembolso. Cada día se paga antes de sumar ingresos. El calendario de arriba sigue igual.')}</p>
    <div class="field">
      <label for="rx-amount">${t('Usable refund','Reembolso disponible')} (${p.currency})</label>
      <input id="rx-amount" inputmode="${mode}" autocomplete="off" spellcheck="false" aria-describedby="rx-hint rx-error" value="${safe(probe.amount)}">
      <small id="rx-hint">${help}</small>
      <small id="rx-error" role="alert"></small>
    </div>
    <div class="rx-when">${total>1?`<label for="rx-at">${t('Funds clear','Dinero disponible')}</label>`:t('Funds clear','Dinero disponible')} <b id="rx-date"></b></div>
    ${total>1?`<div class="rx-stepper">
        <button type="button" class="nudge" data-rx="prev" aria-label="${t('One day earlier','Un día antes')}">${icon('left',18)}</button>
        <input id="rx-at" type="range" min="0" max="${total-1}" value="${probe.index}" step="1">
        <button type="button" class="nudge" data-rx="next" aria-label="${t('One day later','Un día después')}">${icon('right',18)}</button>
      </div>
      <div class="rx-ends"><span>${fmt(p.refund.early,true)}</span><span>${fmt(p.refund.late,true)}</span></div>`:''}
    </div>
    <div class="rx-comparison">
      <div class="rx-wait" hidden>${t('Enter the amount you can use, or enter 0 if you expect no refund.','Escribe el reembolso disponible o indica 0 si no esperas recibirlo.')}</div>
      <div id="rx-results" role="group" tabindex="-1" aria-labelledby="rx-current"></div>
    <div id="rx-read" class="offscreen" role="status" aria-atomic="true"></div>
    ${total>1?`<div class="rx-key">${t('A solid bar covers the days that work. Stripes mean a gap. The black line marks your date.','La franja lisa indica fechas viables. Las rayas indican un faltante. La línea negra marca tu fecha.')}</div>`:''}
    </div>
    <div class="qo-buttons rx-pins">
      ${pins?`<b>${t('Test the minimum at the last possible date','Probar el mínimo en la última fecha viable')}</b>${pins}`:''}
      <button type="button" class="text" data-rx="plan">${t('Reset refund test','Restablecer la prueba')}</button>
    </div>
    </div>
    <details class="rx-daily">
      <summary></summary>
      <div class="rx-daily-table"></div>
    </details>`
  slot.before(area)
  const get=q=>area.querySelector(q)
  const field=get('#rx-amount'),slider=get('#rx-at'),result=get('#rx-results')
  const table=get('.rx-daily-table'),trace=get('.rx-daily')
  function showDays(){
    const amount=fromText(probe.amount,p.currency)
    if(trace.open&&amount!==null)table.innerHTML=dayTrace(p,v,u,w.dates[probe.index],amount)
    else table.replaceChildren()
  }
  trace.addEventListener('toggle',showDays)
  function paint(announce=true){
    const at=probe.index,date=fmt(w.dates[at],true)
    get('#rx-date').textContent=date
    if(slider){
      slider.setAttribute('aria-valuetext',date)
      get('[data-rx="prev"]').setAttribute('aria-disabled',String(at===0))
      get('[data-rx="next"]').setAttribute('aria-disabled',String(at===total-1))
    }
    const amount=fromText(probe.amount,p.currency)
    get('.rx-key')?.toggleAttribute('hidden',amount===null)
    get('.rx-wait').hidden=amount!==null
    trace.hidden=amount===null
    const title=get('.rx-daily summary')
    title.textContent=amount===null?'':t('Compare daily lows','Comparar saldos mínimos')+' · '+money(amount)+' · '+date
    showDays()
    if(amount===null){
      field.setAttribute('aria-invalid','true')
      get('#rx-error').textContent=t('Use 0 through ','Indica un monto entre 0 y ')+format(LIMITS.money)+'.'
      get('#rx-read').textContent=''
      result.removeAttribute('aria-labelledby')
      result.replaceChildren()
      return
    }
    field.removeAttribute('aria-invalid')
    get('#rx-error').textContent=''
    result.setAttribute('aria-labelledby','rx-current')
    result.innerHTML=`<div class="rx-title" id="rx-current">${money(amount,'code')} · ${date}</div>`+
      finding(u,p.reserve,t('Original','Original'),'orig',w.original,total,at,amount,date)+
      finding(u,p.reserve,t('Offer','Cuotas'),'plan',w.offer,total,at,amount,date)
    if(announce)get('#rx-read').textContent=money(amount,'code')+' · '+date+'. '+
      Array.from(result.querySelectorAll('.rx-top'),line=>[...line.children].map(x=>x.textContent).join(' ')).join('. ')
  }
  area.addEventListener('toggle',()=>{if(area.isConnected)probe.open=area.open})
  field.addEventListener('input',()=>{probe.amount=field.value;paint()})
  slider?.addEventListener('input',()=>{probe.index=Number(slider.value);paint()})
  area.addEventListener('click',e=>{
    const target=e.target.closest('button[data-rx]')
    if(!target)return
    const key=target.dataset.rx
    if(key==='prev'||key==='next'){
      if(!slider||target.getAttribute('aria-disabled')==='true')return
      probe.index+=key==='prev'?-1:1
      slider.value=String(probe.index)
      paint()
      return
    }
    if(key==='terms'){
      const billField=document.getElementById('offer-bill')
      billField.focus({preventScroll:true})
      document.getElementById('scroll').scrollTop=0
      return
    }
    if(key==='plan')Object.assign(probe,plan())
    else {
      const entry=w[key]
      probe.amount=format(entry.need)
      probe.index=entry.count-1
    }
    field.value=probe.amount
    if(slider)slider.value=String(probe.index)
    paint()
    result.focus({preventScroll:true})
    result.scrollIntoView({block:'nearest',behavior:'instant'})
  })
  paint(false)
}
