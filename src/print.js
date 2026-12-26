import {safe,shortName,provenance} from './lang.js'
import {brand} from './marks.js'
import {compare,datesTable,proposed,proof,stress} from './answers.js'
import {firstGap,clearBy,rejection} from './reports.js'
import {graph,key} from './chart.js'
import {today} from './forms.js'

// Both the native print shortcut and page controls use this decision. Never
// include a private ledger in a printed letter or an unrelated help screen.
export function printView(s,{mode=null,modal='',whichDay='original',allDays=false,message=''}={}){
  const {t}=s.u
  if(modal==='letter')return `<article class="printletter">${safe(message)}</article>`
  const selected=mode??(modal==='byday'?whichDay:modal==='reply'||modal==='split'?modal:
    modal===''||modal==='files'||modal==='nav'?'original':null)
  if(!selected||selected==='reply'&&!s.preview?.next){
    return `<p>${t('Close the dialog or finish editing before printing a plan.','Cierra el diálogo o termina de editar antes de imprimir el plan.')}</p>`
  }
  return page(s,selected,modal==='byday'&&allDays)
}
export function page(s,mode='original',all=false) {
  const {p,u}=s,{t,money,fmt}=u
  const alternative=mode==='reply'?s.preview:mode==='split'?s.detail:null
  const f=mode==='original'?s.f:s.late
  const adjusted=alternative?.adjusted||alternative?.next
  const note=s.exampleId?t('Fictional example','Ejemplo ficticio'):t('Personal plan','Plan personal')
  return `<header class="sheetrow"><div class="brand">${brand} Due Before Aid</div><div>${note} · ${p.currency} · ${fmt(today(),true)}</div></header>
    <h1>${shortName(p.name)}</h1>
    ${s.campusQuote?`<p>${safe(provenance(s.campusQuote,u))}</p>`:''}
    <h2>${t('Original dates','Fechas originales')}</h2>
    <div class="sheetrow"><div>${t('Starting cash','Saldo inicial')} <b>${money(p.opening)}</b></div>
      <div>${t('Reserve','Reserva')} <b>${money(p.reserve)}</b></div>
      <div>${t('Peak gap','Faltante máximo')} <b>${money(f.gap)}</b></div>
      <div>${t('Final balance','Saldo final')} <b>${money(f.end)}</b></div>
    </div>
    ${p.refund.amount?`<p>${t('Refund of ','Reembolso de ')}${money(p.refund.amount)} · ${u.span(p.refund.early,p.refund.late,true)} · ${t('Test date','Fecha probada')} <b>${fmt(f.arrival,true)}</b></p>`:''}
    <p>${safe(firstGap(u,f))} ${safe(clearBy(u,f))}</p>
    <div class="plotprint">${graph(u,f,654,'originalPrint',true)}${key(u,f)}</div>
    <p>${t('On each date, subtract all bills before adding spendable credits. A gap is a shortfall below the reserve at any point.',
      'En cada fecha se restan los pagos antes de sumar los ingresos disponibles. El faltante es la diferencia por debajo de la reserva en cualquier momento.')}</p>
    ${datesTable(u,f,all)}
    <p>${all?t('Includes every day.','Incluye todos los días.'):t('Start, end and days with activity.','Inicio, cierre y días con movimientos.')}</p>
    ${stress(u,f)}
    ${!s.solution.best&&f.arrival===s.late.arrival?`<p>${safe(rejection(u,f,s.solution.reason))}</p>`:''}
    ${adjusted?`<div class="sheetpart">
      <h2>${mode==='reply'?t('Counteroffer test','Prueba de contraoferta'):t('If approved in writing','Con aprobación escrita')}</h2>
      <p><b>${t('Keep original dates without written permission.','Conserva las fechas originales sin autorización escrita.')}</b> ${p.refund.amount?t('The comparison uses the latest possible refund.','La comparación usa el reembolso más tardío.'):t('Only the listed income is included.','Solo se incluyen los ingresos anotados.')} ${t('Assumes all changes, no fees and calendar days.','Supone todos los cambios, cero recargos y días calendario.')}</p>
      ${alternative.slots.map(x=>proposed(u,x)).join('')}
      ${compare(u,f,adjusted)}
      ${mode==='split'?proof(u,alternative,false):''}
      <h3>${t('Test schedule','Calendario de prueba')}</h3>
      ${datesTable(u,adjusted,all)}
      ${stress(u,adjusted)}
    </div>`:''}
    <p class="printnotice">${t('For planning only. Confirm dates, actual funds, processing time, fees and terms with your school and payees before acting. No payment or request is sent. Keep this sheet private.','Solo para planificar. Confirma fechas, fondos disponibles, tiempos de trámite, cargos y condiciones con tu institución y las personas que reciben pagos antes de actuar. No se envían pagos ni solicitudes. Protege este documento.')}</p>`
}
