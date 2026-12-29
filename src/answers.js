import {plus,places,unit,moneyText} from './model.js'
import {safe,eventTitle,shortName} from './lang.js'
import {firstGap,requestText,evidenceLine,rejection,clearBy} from './reports.js'
import {pop,act,link,icon,symbolButton} from './marks.js'
import {graph,key} from './chart.js'
import {attempt,missingAid,replyData} from './reply.js'
import {describe} from './split.js'
import {precisionHint,today} from './forms.js'

export function datesTable(u,f,all=false) {
  const {t,money,fmt}=u
  const marked=f.days.some(d=>d.date.slice(0,4)!==f.p.start.slice(0,4))
  const lines=(all?f.days:f.dated).map(d=>{
    const events=d.events.map(e=>`<span class="event">${shortName(eventTitle(u,f,e))}${e.kind==='later'||e.kind==='now'?' · '+u.kind(e.kind):''} ${money(e.flow,'signed')}</span>`)
    return `<tr class="${d.need?'badrow':''}"><th scope="row">${fmt(d.date,marked)}${events.join('')}</th>
      <td>${money(d.open)}</td>
      <td>${d.bills?money(-d.bills):'—'}</td><td>${money(d.low)}</td>
      <td>${d.credits?money(d.credits,'signed'):'—'}</td>
      <td>${money(d.close)}</td>
      <td class="loss">${money(d.need)}</td></tr>`
  }).join('')
  return `<div class="wide" tabindex="0" role="region" aria-label="${t('Daily figures','Cifras diarias')}">
    <table class="dates">
      <caption>${u.span(f.p.start,f.days.at(-1).date,true)} · ${f.p.currency} · ${t('Reserve','Reserva')} ${money(f.p.reserve)}</caption>
      <thead><tr><th scope="col">${t('Date & entries','Fecha y detalle')}</th>
      <th scope="col">${t('Open','Inicio')}</th><th scope="col">${t('Bills','Pagos')}</th>
      <th scope="col">${t('Low','Mínimo')}</th><th scope="col">${t('Credits','Ingresos')}</th>
      <th scope="col">${t('Close','Cierre')}</th><th scope="col">${t('Gap','Faltante')}</th></tr></thead>
      <tbody>${lines}</tbody>
    </table></div>`
}

// Narrow screens keep the date, low, close and shortfall together. Detailed
// rows expand in place. The print and CSV paths use the same source array.
export function dayViews(u,f,all=false) {
  const {t,money,fmt}=u
  const dates=all?f.days:f.dated
  const cell=(title,v,highlight=false)=>`<span class="${highlight?'debt':''}"><small>${title}</small><b>${money(v)}</b></span>`
  const entry=d=>`<details class="day">
    <summary>
      <span class="daydate">${fmt(d.date,true)} ${icon('down',16)}</span>
      <span class="dailynumbers">
        ${cell(t('Low','Mínimo'),d.low)}
        ${cell(t('Close','Cierre'),d.close)}
        ${cell(t('Gap','Faltante'),d.need,d.need>0)}
      </span>
    </summary>
    <div class="band"><span>${t('Opening','Inicio')}</span><b>${money(d.open)}</b></div>
    ${d.events.map(e=>`<div class="band"><span>${shortName(eventTitle(u,f,e))} · ${u.kind(e.kind)}</span><b>${money(e.flow,'signed')}</b></div>`).join('')}
  </details>`
  return `<div class="daycards"><p class="tinyhelp">${f.p.currency} · ${t('Reserve','Reserva')} ${money(f.p.reserve)}</p>${dates.map(entry).join('')}</div>${datesTable(u,f,all)}`
}

export function stress(u,f) {
  const {t,money,fmt}=u,h=missingAid(f)
  if(!h)return ''
  return `<p class="stress">${icon('flag',18)}<span><b>${t('If no refund comes','Si el reembolso no llega')}</b> · ${h.gap?
    t('Peak gap of ','Faltante máximo de ')+money(h.gap)+t(' by ',' al ')+fmt(h.days[Math.max(0,h.deep)].date,true)+'.':
    t('All the listed bills still fit.','Aún puedes cubrir todos estos pagos.')}</span></p>`
}
function dailyInfo(u,f) {
  const {t,money}=u
  const same=f.creditFirstGap<f.gap
  return (same?`<p class="notice">${t('Order matters.','El orden importa.')} ${t('With credits first every day, the peak gap would be ','Si todos los ingresos entraran antes de los pagos, el faltante máximo sería de ')}${money(f.creditFirstGap)}. ${t('Confirm exact timing before relying on it.','Confirma los horarios antes de contar con ese dinero.')}</p>`:'')+stress(u,f)
}
export function dayPanel(s,scenario='original',all=false){
  const {u}=s,{t}=u
  const proposed=scenario!=='original'
  const f=scenario==='reply'?s.preview.next:proposed?s.detail.adjusted:s.f
  return `<div class="narrowlead">
    ${proposed?act('return',t('Back to the proposal','Volver a la propuesta'),'text','back'):''}
    <p>${t('Bills are paid before credits on each date. The low is what remains after bills. The gap is the amount missing to protect your reserve.','Cada día los pagos van antes de los ingresos. El mínimo es el saldo tras los pagos. El faltante es lo que hace falta para respetar la reserva.')}</p>
    ${proposed?`<p class="notice">${t('Preview only, if every change is approved.','Vista previa si se aprueban todos los cambios.')}</p>`:''}
  </div>
  <div class="lineup wrap spacebelow">
    ${f.days.length!==f.dated.length?`<label class="switchline"><input type="checkbox" id="allDays" ${all?'checked':''}><span>${t('Include quiet days','Incluir días sin movimientos')}</span></label>`:'<span></span>'}
    ${act('csv-'+scenario,t('Download CSV','Descargar CSV'),'text','export')}
  </div>
  <div id="dayTable">${dayViews(u,f,all)}</div>
  <p class="tinyhelp" id="scope">${all?t('Every calendar day.','Todos los días calendario.'):t('Start, finish and days with activity.','Inicio, cierre y días con movimientos.')}</p>
  ${dailyInfo(u,f)}
  <div class="endline">${act('print-'+scenario,t('Print or save PDF','Imprimir o guardar PDF'),'sub','print')}</div>`
}
function curveTable(s){
  const {u,curve}=s,{t,fmt,money}=u
  if(curve.length<2)return ''
  const groups=[]
  for(const k of curve){
    if(k.gap===groups.at(-1)?.gap)groups.at(-1).b=k.date
    else groups.push({a:k.date,b:k.date,gap:k.gap})
  }
  return `<div class="bands"><h3>${t('What if the refund comes sooner?','¿Y si llega antes?')}</h3>
    <p>${t('Original dates, before any agreement.','Fechas originales antes de cualquier acuerdo.')}</p>
    ${groups.map(g=>`<div class="band"><span>${u.span(g.a,g.b,true)}</span><b class="${g.gap?'debt':'positive'}">${g.gap?money(g.gap)+t(' short',' de faltante'):t('Covered','Cubierto')}</b></div>`).join('')}
  </div>`
}
function lateInfo(s){
  const {t,fmt,money}=s.u,r=s.p.refund
  const msg=!r.amount?t('Using listed income only.','Solo se incluyen los ingresos anotados.'):
    (r.early===r.late?t('Assuming ','Se supone que '):t('Testing the latest arrival. ','Prueba con la última fecha. '))+
    money(r.amount,'code')+t(' available on ',' disponibles el ')+fmt(s.late.arrival,true)+'.'
  return `<p class="basis">${icon('calendar',18)}<span>${msg} ${t('Bills go first.','Primero se hacen los pagos.')}</span></p>`
}
export function compare(u,f,a) {
  const {t,money}=u
  const values=[
    [t('Peak gap','Faltante máximo'),f.gap,a.gap],
    [t('Lowest balance','Saldo mínimo'),f.low,a.low],
    [t('Final balance','Saldo final'),f.end,a.end]]
  return `<div class="wide comparison"><table>
    <thead><tr><th scope="col">${f.p.currency}</th><th scope="col">${t('Original','Original')}</th><th scope="col">${t('If approved','Si se aprueba')}</th></tr></thead>
    <tbody>${values.map(([name,before,after],i)=>`<tr><th scope="row">${name}</th><td class="${!i&&before?'debt':''}">${money(before)}</td><td class="${!i?(after?'debt':'positive'):''}">${money(after)}</td></tr>`).join('')}</tbody>
  </table></div>`
}
export function proposed(u,slot) {
  const {row,now,later,date,wait}=slot
  const {t,money,fmt}=u
  const schedule=(cash,d,tag)=>`<div><small>${tag}</small><strong>${money(cash)}</strong><span>${fmt(d,true)}</span></div>`
  return `<section class="askcard">
    <div class="lineup wrap"><h3>${shortName(row.name)}</h3><b class="total">${money(row.amount,'code')}</b></div>
    <div class="timeline">
      ${schedule(now,row.date,t('On the due date','Al vencer'))}
      <span class="bridge">${icon('arrow',23)}<span>+${u.days(wait)}</span></span>
      ${schedule(later,date,t('If they agree','Si aceptan'))}
    </div>
    <small class="constraint">${t('Limits you set','Tus límites')} · ${t('at least ','mínimo ')}${money(row.minimum)} ${t('on the due date, up to ','al vencer y hasta ')}${u.days(row.days)} ${t('extra','más')}.</small></section>`
}
function bestOf(s){
  const {u,choice,solution,late}=s,{t,money}=u
  if(solution.choices.length<=1)return ''
  const options=solution.choices.map((c,i)=>{
    const name=c.map(x=>late.rows.find(r=>r.id===x.id).name).join(' + ')
    return `<option value="${i}" ${choice===i?'selected':''}>${i+1} · ${safe(name)} · ${money(c.reduce((sum,x)=>sum+x.later,0))}</option>`
  })
  return `<div class="field alternatives"><label for="choice">${t('Other eligible bills, best fit first','Otros pagos posibles, en orden de preferencia')}</label><select id="choice">${options.join('')}</select></div>`
}
function caveat(u,n) {
  const {t}=u
  return `<p class="notice">${n>1?'<b>'+t('Both approvals are needed.','Hacen falta ambas aprobaciones.')+'</b> ':''}${t('Ask before the due date. Check processing days, fees and restrictions. Keep the original schedule until you have written approval.',
    'Pregunta antes del vencimiento. Verifica días hábiles, comisiones y restricciones. Mantén las fechas originales hasta tener aprobación por escrito.')}</p>`
}
export function proof(u,d,interactive=true) {
  const {t}=u
  return `<section class="proof">
    <h3>${t('Why these exact terms?','¿Por qué estas condiciones?')}</h3>
    <p>${interactive?t('Each test changes one detail of the proposal and replaces its counteroffer.','Cada prueba cambia un detalle de la propuesta y reemplaza su contraoferta.'):t('Change just one detail. Keep the other payments the same.','Cambia un solo detalle. Mantén los demás pagos iguales.')}</p>
    ${d.slots.map((slot,i)=>{
      const line=k=>interactive?`<button data-do="test-${k}-${i}" type="button"><span>${safe(evidenceLine(u,slot,d.tests[i],k))}</span>${icon('right',17)}</button>`:`<p>${safe(evidenceLine(u,slot,d.tests[i],k))}</p>`
      return (d.slots.length>1?`<h4>${shortName(slot.row.name)}</h4>`:'')+line('less')+line('sooner')
    }).join('')}
  </section>`
}

export function nextSteps(u){
  const {t}=u
  return `<details class="readmore"><summary>${t('If the answer is no','Si la respuesta es negativa')}</summary>
    <p>${t('Keep the original bill. Ask your school to confirm the usable amount and bank date. Check whether there is a payment plan, book loan or student support fund and ask about its terms. Enter only confirmed changes.','Conserva el pago original. Confirma con tu institución el monto utilizable y la fecha de llegada al banco. Consulta si hay un plan de pagos, préstamo de libros o fondo de apoyo y pregunta por las condiciones. Registra solo cambios confirmados.')}</p>
    <p>${t('A positive ending balance cannot cover an earlier payment. If nothing changes, the gap on the original dates remains.','Un saldo final positivo no cubre un pago anterior. Si nada cambia, se mantiene el faltante en las fechas originales.')}</p>
  </details>`
}

export function solutionPanel(s) {
  const {u,late,solution,detail}=s,{t,money,fmt}=u
  const begin=lateInfo(s)
  if(!solution.best)return `${begin}
    <h3 class="largetype ${late.gap?'debt':'positive'}">${late.gap?money(late.gap)+t(' peak gap',' de faltante máximo'):t('All dates covered','Todas las fechas cubiertas')}</h3>
    <p>${safe(rejection(u,late,solution.reason))}</p>
    ${late.gap?`<p>${safe(firstGap(u,late))}</p>`:''}
    ${!late.startingGap&&solution.reason!=='end'?`<p>${safe(clearBy(u,late))}</p>`:''}
    ${curveTable(s)}
    ${dailyInfo(u,late)}
    ${late.gap?nextSteps(u):''}
    <div class="endline">${act('jump',t('Review entries','Revisar movimientos'),'mainbtn','pencil')}</div>`
  const v=detail
  return `${begin}${bestOf(s)}
    ${v.slots.map(slot=>proposed(u,slot)).join('')}
    <div class="endline actions">${pop('letter',t('Draft a request','Preparar solicitud'),'mainbtn','ask')}${pop('reply',t('Try a counteroffer','Probar contraoferta'),'sub','split')}</div>
    ${caveat(u,v.slots.length)}
    ${compare(u,late,v.adjusted)}
    <p>${late.p.refund.amount?t('The same total is paid. The change covers every arrival date you entered if the full amount arrives and there are no fees.','El total pagado es el mismo. El cambio cubre cada fecha prevista si llega el monto completo y no hay recargos.'):t('The same total is paid. The change works if income arrives as entered and there are no fees.','El total pagado es el mismo. El cambio funciona si los ingresos llegan según lo anotado y no hay recargos.')}</p>
    ${pop('assuming',t('See the revised daily table','Ver la tabla diaria ajustada'),'text','calendar','right')}
    ${proof(u,v)}
    ${stress(u,v.adjusted)}
    ${curveTable(s)}
    ${nextSteps(u)}
    <p class="tinyhelp">${t('We check one bill first, then two if needed. Smaller total deferrals win, then fewer amount-days. Each alternative uses its own best terms.',
      'Probamos un pago y después dos si hace falta. Se prioriza el menor total aplazado y después la menor suma de montos por días de espera. Cada alternativa usa sus mejores condiciones.')}</p>
    <div class="endline">${act('print-split',t('Print both schedules','Imprimir ambos calendarios'),'sub','print')}</div>`
}

export function replyPanel(s,initial) {
  const {late,detail,u}=s,{t,money,fmt}=u
  return `${act('splitBack',t('Back to proposal','Volver a la propuesta'),'text','back')}
    ${lateInfo(s)}
    <p>${t('Try their answer under your existing limits. Enter 0 if they decline. This assumes no added fees.','Prueba una respuesta dentro de tus límites. Escribe 0 si dicen que no. Se supone que no habrá costos adicionales.')}</p>
    <p class="tinyhelp">${t('Shortcuts start from the proposal for that bill. They leave other entries alone. Each proposal keeps a draft until you change the plan or reload.','Los atajos parten de la propuesta de ese pago. No modifican los demás. Cada propuesta conserva un borrador hasta que cambies el plan o recargues la página.')}</p>
    <form id="replyForm" autocomplete="off" novalidate>
      ${detail.slots.map(({row},i)=>{
        const cap=row.amount-row.minimum
        return `<fieldset class="offer"><legend>${shortName(row.name)} · ${money(row.amount)}</legend>
          <div class="pair">
            <div class="field"><label for="later-${row.id}">${t('Amount to delay','Monto a aplazar')}</label><input type="text" inputmode="decimal" autocomplete="off" id="later-${row.id}" name="later-${row.id}" maxlength="19" value="${safe(initial['later-'+row.id])}"><small>${t('Up to ','Hasta ')}${money(cap,'code')}</small></div>
            <div class="field"><label for="date-${row.id}">${t('Pay the rest on','Completar el pago el')}</label><input type="date" id="date-${row.id}" name="date-${row.id}" min="${plus(row.date,1)}" max="${plus(row.date,row.days)}" value="${safe(initial['date-'+row.id])}"><small>${t('By ','Hasta el ')}${fmt(plus(row.date,row.days),true)}</small></div>
          </div>
          <div class="presets">${act('pick-less-'+i,'−'+money(1),'chip')+act('pick-sooner-'+i,t('One day earlier','Un día antes'),'chip')+act('pick-decline-'+i,t('Declined','Rechazado'),'chip')}</div>
        </fieldset>`
      }).join('')}
      <div class="lineup wrap"><span></span>${act('pick-base-0',t('Reset all','Restablecer todo'),'text tiny','undo')}</div>
    </form>
    <div id="replyResult"></div>`
}
export function replyResult(s,width) {
  const {late,preview,u}=s,{t,money,fmt}=u
  if(!preview?.next){
    const row=late.rows.find(v=>v.id===preview?.field)
    const msg=preview?.code==='date'&&row?t('Choose a date in ','Elige una fecha entre ')+u.span(plus(row.date,1),plus(row.date,row.days),true)+'.':
      row?t('Enter 0 through ','Usa un valor entre 0 y ')+money(row.amount-row.minimum,'code')+'. '+(places(u.c)?t('Use at most 2 decimals and no grouping.','Usa máximo 2 decimales sin separar los miles.'):t('Use whole units without grouping.','Usa enteros sin separar los miles.')):precisionHint(u,u.c)
    return `<p class="problem" role="alert">${safe(msg)}</p>`
  }
  const {next,slots}=preview
  const line=next.gap?money(next.gap)+t(' still missing',' aún sin cubrir'):t('All listed dates work','Se cubren todas las fechas')
  return `<div class="counterresult">
    <div aria-live="polite"><h3 class="largetype ${next.gap?'debt':'positive'}">${line}</h3>
      <p>${safe(firstGap(u,next))}</p>
    </div>
    <div class="graph" id="replyGraph">${graph(u,next,width,'reply',true)}</div>
    ${key(u,next)}
    <div class="compactslots">${slots.map(a=>`<p><b>${shortName(a.row.name)}</b> · ${money(a.now)} ${t('on ','el ')}${fmt(a.row.date,true)} + ${money(a.later)} ${t('on ','el ')}${fmt(a.date,true)}</p>`).join('')}</div>
    <div class="endline actions">${next.gap?'':pop('letter-reply',t('Draft for these terms','Redactar con estos términos'),'mainbtn','ask')}
      ${pop('day-reply',t('Day by day','Día por día'),'sub','calendar')}
    </div>
    ${next.gap?'':caveat(u,slots.length)}
  </div>`
}
export function letterPanel(s,source,index=0){
  const {u}=s,{t,money,fmt}=u
  const slots=source==='reply'?s.preview.slots:s.detail.slots
  const target=slots[index],asOf=today()
  return `${act('return',t('Back to proposal','Volver a la propuesta'),'text','back')}
    <p>${t('Review the wording and dates. Copy or download only what you choose to share. Nothing is sent from this page.','Revisa el texto y las fechas. Copia o descarga solo lo que quieras compartir. Desde aquí no se envía nada.')}</p>
    ${slots.length===2?`<div class="dual">${slots.map(({row},i)=>act('switch-'+i,(i+1)+'. '+row.name,i===index?'active':'','','',`aria-pressed="${i===index}"`)).join('')}</div>`:''}
    <h3 class="subject">${shortName(target.row.name)} · ${money(target.row.amount,'code')}</h3>
    ${target.row.date<=asOf?`<p class="notice">${t('The due date is today or earlier. This draft asks about available options and excludes the proposed schedule.','El vencimiento es hoy o ya pasó. El borrador pregunta por las opciones vigentes y omite el calendario propuesto.')}</p>`:''}
    <label class="switchline"><input type="checkbox" id="withLabel"><span>${t('Include this bill label in the draft','Incluir el concepto en el borrador')}</span></label>
    <label for="message" class="inputtitle">${t('Editable message','Mensaje editable')}</label>
    <textarea autocorrect="off" spellcheck="false" id="message" autocomplete="off" rows="11">${safe(requestText(u,target,false,asOf))}</textarea>
    <p class="tinyhelp">${t('Edits stay in this window. Copy them before switching bills or closing.','Las ediciones quedan en esta ventana. Cópialas antes de cambiar de pago o cerrar.')}</p>
    <div class="endline actions">${act('copy',t('Copy text','Copiar texto'),'mainbtn','copy')}${act('txt',t('Download .txt','Descargar .txt'),'sub','export')}</div>
    <p role="status" id="outcome"></p>
    ${target.row.date>asOf?caveat(u,slots.length):''}`
}
