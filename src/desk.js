import {safe,shortName,provenance} from './lang.js'
import {icon,brand,pop,symbolButton,act} from './marks.js'
import {firstGap} from './reports.js'
import {LIMITS,ordered,unit} from './model.js'
import {chartShell} from './chart.js'

export function header(s){
  const {t,es}=s.u
  return `<a href="#main" class="skip">${t('Skip to the plan','Ir al plan')}</a>
    <div class="topbar">
      <div class="max brandrow">
        <a class="brand" href="#main">${brand}<span>Due Before Aid</span></a>
        <nav aria-label="${t('Main','Principal')}">
          <a href="#main" class="current" aria-current="page">${t('Planner','Planificador')}</a>
          ${pop('college',t('College costs','Costos de estudiar'),'link')}
          ${pop('method',t('How it works','Cómo funciona'),'link')}
        </nav>
        <div class="tools">
          <div class="languages" role="group" aria-label="${t('Language','Idioma')}">
            ${act('en','EN','lang','','',`lang="en" aria-label="English" aria-pressed="${!es}"`)}
            ${act('es','ES','lang','','',`lang="es" aria-label="Español" aria-pressed="${es}"`)}
          </div>
          ${pop('files',t('File','Archivo'),'filebtn sub','file','down')}
          ${pop('new',t('New plan','Nuevo plan'),'mainbtn','plus')}
          ${symbolButton('nav',t('Open menu','Abrir menú'),'menu','hamburger square','aria-haspopup="dialog"')}
        </div>
      </div>
    </div>`
}
const penline=`<svg class="pen" viewBox="0 0 214 21" fill="none" aria-hidden="true" preserveAspectRatio="none"><path d="M3 15C58 3 148 -2 210 10Q214 12 211 14C135 6 61 12 5 20Q-2 21 3 15Z" fill="currentColor"/><path d="M89 17C124 12 169 11 194 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`

export function focusSummary(s) {
  const {u,f,late,p,solution}=s,{t,money,fmt}=u
  const firstUse=!p.items.length&&!f.gap
  const selection=!!p.refund.amount&&f.arrival!==late.arrival
  const reason=solution.reason
  const when=p.refund.amount?t('If your refund arrives ','Si el reembolso llega el ')+fmt(f.arrival, f.arrival.slice(0,4)!==p.start.slice(0,4)):
    t('Based on your entries','Según tus movimientos')
  const key=f.gap?money(f.gap):firstUse?t('plan','plan'):t('covered','cubiertas')
  const long=key.length>11?'xxlong':key.length>7?'long':''
  const heading=f.gap?t('Short by','Faltan'):firstUse?t('Start a','Arma tu'):t('Bills','Cuentas')
  const modest=firstUse||!f.gap||key.length>5||u.es&&key.length>4
  let explanation=firstGap(u,f)
  if(s.exampleId==='keys'&&f.gap){
    const rent=f.days[f.first],books=f.days[f.deep]
    explanation=t('Rent leaves you ','Te faltan ')+money(rent.need)+
      t(' short on ',' para el alquiler el ')+fmt(rent.date)+'.'
    if(books.index>rent.index)explanation+=t(' Books bring the gap to ',' Con los libros te faltan ')+money(f.gap)+t(' on ',' el ')+fmt(books.date)+'.'
  }
  let call=solution.best?t('See a possible split','Ver una opción de pago'):reason==='clear'?
    t('Check the dates','Revisar las fechas'):t('Why a split falls short','Por qué no alcanza')
  if(selection)call=t('Check the latest date','Probar la fecha más tardía')
  let note=''
  if(selection)note=t('If it arrives ','Si llega el ')+fmt(late.arrival)+', '+(late.gap?t('you’re short by ','faltan ')+money(late.gap)+(p.reserve?t(' to protect the reserve',' para la reserva'):''):t('all bills are covered','se cubren los pagos'))+'.'
  else if(reason==='two')note=t('Both approvals would be needed.','Haría falta la aprobación de ambos cambios.')
  else if(reason==='one')note=t('Ask first. Keep the original due date until approved.','Pide autorización. El vencimiento sigue vigente hasta que se apruebe.')
  if(firstUse){
    call=t('Add an entry','Agregar movimiento')
    note=''
  }
  return `<div class="kicker">${icon(p.refund.amount?'calendar':'balance',18)}<span>${safe(when)}</span></div>
    <h1 class="${f.gap?'short':'clear'} ${long} ${modest?'wraptitle':''}">${heading} <span>${safe(key)}${penline}</span></h1>
    <p class="explainer">${safe(explanation)}</p>
    <div class="ctas">${pop(firstUse?'add':'split',call,'mainbtn tall','','arrow')}</div>
    ${p.items.some(x=>x.kind==='bill'&&x.amount>=2)?pop('offer',t('Compare installments','Comparar cuotas'),'text qo-open','bill','right'):''}
    ${note?`<div class="actionnote">${safe(note)}</div>`:''}`
}
function picFor(s,r){
  if(r.kind==='income')return 'income'
  if(s.exampleId && ['keys','insufficient','buffer','same','ready','campus','edge','penny'].includes(s.exampleId)){
    return {r1:'key',r2:'home',r3:'book',r4:'bag',r5:'home'}[r.id]||'bill'
  }
  if(s.exampleId==='pair')return {r2:'home',r4:'school',r5:'bag'}[r.id]||'bill'
  return 'bill'
}
function receipt(s){
  const {u,p,exampleId,f}=s,{t,money,span,fmt}=u
  const refund=p.refund
  const badge=exampleId?t('Example plan','Plan de ejemplo'):s.dirty?t('Unsaved plan','Plan sin guardar'):t('My plan','Mi plan')
  const field=(id,mark,title,sub,amount,cls='',label='')=>`<button type="button" class="entry ${cls}" data-do="${id}" aria-haspopup="dialog" ${label?'aria-label="'+safe(label)+'"':''}>
      <span class="stamp">${icon(mark,21)}</span>
      <span class="entryname"><bdi>${safe(title)}</bdi><small>${safe(sub)}</small></span>
      <span class="amount">${safe(amount)}</span>${icon('pencil',15)}
    </button>`
  const rows=ordered(p).map(r=>{
    const inout=r.kind==='income'
    return field('item-'+r.id,picFor(s,r),r.name,fmt(r.date,r.date.slice(0,4)!==p.start.slice(0,4))+
      (r.days?' · '+t('Can ask +','Pedir +')+u.days(r.days):''),
      money(inout?r.amount:-r.amount,'signed'),inout?'credit':'debit',
      t('Edit ','Editar ')+r.name+', '+fmt(r.date,true)+', '+u.kind(r.kind)+' '+money(r.amount,'code')+
      (r.days?', '+t('up to ','hasta ')+u.days(r.days):''))
  })
  const reserve=p.reserve?t('Reserve ','Reserva ')+money(p.reserve):t('No reserve','Sin reserva')
  return `<section class="paper" aria-labelledby="planName">
    <div class="paperhead">
      <div class="lineup"><span class="receipt-meta">${badge} · ${p.currency}</span>
        ${pop('samples',t('Examples','Ejemplos'),'text tiny','','down')}
      </div>
      <h2 id="planName"><button type="button" data-do="edit" aria-haspopup="dialog" title="${t('Edit plan','Editar plan')}">${shortName(p.name)}${icon('pencil',18)}</button></h2>
    </div>
    <div class="basics">
      ${field('edit','balance',t('Starting cash','Saldo inicial'),fmt(p.start,true)+' · '+reserve,money(p.opening),'funds')}
      ${field('refund','school',t('Aid refund','Reembolso de ayuda'),refund.amount?span(refund.early,refund.late,refund.late.slice(0,4)!==p.start.slice(0,4)):t('Add an expected amount','Añade el monto previsto'),refund.amount?money(refund.amount,'signed'):t('Add','Añadir'),'refund credit')}
    </div>
    <div class="perforation"></div>
    <div class="lineup listtitle">
      <h3>${t('Bills & income','Pagos e ingresos')}</h3>
      ${s.previous?act('undo',t('Undo','Deshacer'),'text tiny','undo'):''}
    </div>
    <div class="entries">
      ${rows.join('') || `<p class="blank">${t('List what you owe and when money actually becomes available.','Anota lo que debes y cuándo tendrás disponible cada ingreso.')}</p>`}
    </div>
    ${rows.length<LIMITS.bills?pop('add',t('Add entry','Agregar movimiento'),'addrow','plus'):`<p class="muted">${t('All 32 entries in use.','En uso los 32 movimientos.')}</p>`}
    <div class="perforation"></div>
    <div class="lineup closeout">
      <span>${t('Final balance','Saldo final')}<small>${fmt(f.days.at(-1).date,true)}</small></span>
      <strong class="${f.end<p.reserve?'debt':''}">${money(f.end)}</strong>
    </div>
    ${p.reserve?`<p class="minimum">${t('After reserve','Tras la reserva')} ${money(f.headroom)}</p>`:''}
    <div class="paperfoot">
      ${act('save',t('Save plan','Guardar plan'),'text','export')}
      ${pop('files',t('More options','Más opciones'),'text','','down')}
    </div>
  </section>
  <div class="private">${icon('lock',15)}<span>${t('Your plan stays on this device. Save a file before leaving.','Tu plan se queda en este dispositivo. Guarda el archivo antes de salir.')}</span></div>`
}
export function outer(s){
  const {u,p,exampleId,campusQuote}=s,{t}=u
  return `<main class="max" id="main" tabindex="-1">
    <div class="jump">
      ${pop('samples',t('Examples','Ejemplos'),'text','book')}
      ${act('jump',t('Edit plan','Editar plan'),'text','pencil')}
    </div>
    <div class="phoneplan"><span>${exampleId?t('Example','Ejemplo'):t('Plan','Plan')} · ${p.currency}</span>${shortName(p.name)}</div>
    <div class="columns">
      <div class="reading">
        <section class="hero">
          <div id="answer">${focusSummary(s)}</div>
          <div class="prop" aria-hidden="true"></div>
        </section>
        ${campusQuote?`<p class="provenance">${safe(provenance(campusQuote,u))} ${pop('math',t('See the math','Ver el cálculo'),'text')}</p>`:''}
        ${['edge','penny'].includes(exampleId)?`<p class="provenance">${t('Practice case. Compare spendable funds with the total needed.','Ejercicio. Compara el reembolso utilizable y el total necesario.')} ${pop('college',t('Compare amounts','Comparar montos'),'text')}</p>`:''}
        ${chartShell(u,s.f,s.curve)}
        <div class="methodline">
          ${pop('method',t('How we calculate this','Cómo hacemos el cálculo'),'text','info')}
          ${pop('college',t('Explore college costs','Explorar costos de estudiar'),'text','school','right')}
        </div>
      </div>
      <aside class="ledger" id="ledger" aria-label="${t('Edit the plan','Editar el plan')}">${receipt(s)}</aside>
    </div>
    <footer>
      <div>${t('For planning only. Verify dates, funds and terms with your school and the people you pay.','Solo para planificar. Confirma fechas, fondos y condiciones con tu institución y con cada destinatario.')}</div>
      ${pop('about',t('Privacy & sources','Privacidad y fuentes'),'text')}
    </footer>
  </main>`
}
