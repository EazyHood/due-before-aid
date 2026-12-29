import {practiceRequest,publicPerson,snapshot,annual} from './gradbuddy.js'
import {example,termExample,ids} from './examples.js'
import {ui,safe,shortName} from './lang.js'
import {act,icon,link,pop} from './marks.js'
import {forecast} from './calendar.js'
import {solve,describe} from './split.js'
import {missingAid} from './reply.js'
import {LIMITS} from './model.js'

export const sources=[
  ['Winthrop University','https://www.winthrop.edu/off-campus-transition/money-matters.aspx'],
  ['University of Minnesota','https://onestop.umn.edu/calendar/financial-aid-timeline'],
  ['Northeastern University','https://studentfinance.northeastern.edu/policies-procedures/student-refund-requests/'],
  ['GradBuddy Plan API','https://uat.gradbuddy.io/developers']
]
const sponsor='https://uat.gradbuddy.io/developers'
const code='https://github.com/EazyHood/due-before-aid'
export function exercise(q,lang){
  const p=example('campus',lang,q)
  const early=forecast(p,p.refund.early),late=forecast(p)
  const absent=missingAid(late)||late
  return {p,early,late,absent}
}
export function costs(s,activePlan=false){
  const {u}=s,{t,bucks,fmt}=u
  const q=activePlan?s.campusQuote:s.quote
  const totals=annual(q),part=termExample(q)
  const {p,early,late,absent}=exercise(q,u.lang)
  const current=q.imported?t('Opened from a file, unverified','Leído de un archivo, sin verificar'):q.live?t('Live result','Consulta en línea'):t('Saved example','Ejemplo guardado')
  const number=(key,v,highlight=false)=>`<div class="numberline ${highlight?'emph':''}"><span>${key}</span><b>${bucks(v)}</b></div>`
  const annualLesson=`<section class="numbers">
    <h3>${t('One year in USD','Un año en USD')}</h3>
    ${number(t('Tuition and fees','Matrícula y tasas'),q.tuition)}
    ${number(t('Room and board','Alojamiento y comida'),q.housing)}
    ${number(t('Other expenses','Otros gastos'),q.other)}
    ${number(t('Annual cost','Costo anual'),totals.cost,true)}
    ${number(t('Estimated grants','Ayudas estimadas'),-q.grants)}
    ${number(t('Family contribution','Aporte familiar'),-q.contribution)}
    ${number(t('Cost less grants and family','Costo menos ayudas y aporte'),totals.afterFamily,true)}
  </section>`
  const result=(label,v)=>`<div class="numberline"><span>${label}</span><b class="${v.gap?'debt':'positive'}">${v.gap?bucks(v.gap)+t(' short',' de faltante'):t('Covered','Cubierto')}</b></div>`
  const threshold=absent.netGap
  return `<p class="subhead">${t('Can a student have grant money left and still miss rent?','¿Se puede tener dinero de la beca por recibir y aun así no llegar al alquiler?')}</p>
    <p>${q.imported?t('This exercise uses the figures in the file. They have not been verified against the sponsor’s service.','Este ejercicio usa los valores del archivo. No se han verificado con el servicio del patrocinador.'):t('Try a fictional Economics student at the University of Minnesota Twin Cities. The annual estimate comes from GradBuddy. The calendar is our classroom exercise.',
      'Prueba el caso ficticio de un estudiante de Economía de la Universidad de Minnesota Twin Cities. GradBuddy calcula el costo anual. Las fechas son parte de nuestro ejercicio.')}</p>
    <div class="sponsorline"><strong>${q.imported?t('File data','Datos del archivo'):'GradBuddy'}</strong><span id="quoteTime">${current} · ${fmt(q.date,true)} UTC · v${safe(q.version)}</span></div>
    ${activePlan?'':`<div class="source-controls">
      <p>${t('Refresh sends only the fixed US example below to GradBuddy. Your plan stays here. The service receives normal network data such as your IP address.',
        'Actualizar envía a GradBuddy solo el ejemplo fijo de EE. UU. de abajo. Tu plan se queda aquí. El servicio recibe datos de red como la dirección IP.')}</p>
      <details><summary>${t('Review the fictional data','Ver los datos ficticios')}</summary>
        <p>${t('Minnesota resident, bachelor’s degree, off campus away from family. Family income $48,000. Contribution $2,500.',
          'Residente de Minnesota, pregrado, fuera del campus y sin convivir con su familia. Ingreso familiar de 48.000 USD. Aporte de 2.500 USD.')}</p>
        <pre>${safe(JSON.stringify(JSON.parse(practiceRequest),null,2))}</pre>
        ${link(t('API documentation','Documentación de la API'),sponsor)}
      </details>
      <div class="endline">${act('fresh',t('Refresh from GradBuddy','Actualizar con GradBuddy'),'sub','refresh')+ (q.live?act('offline',t('Use saved case','Ver caso guardado'),'text'):'')}</div>
      <div id="network" role="status">${s.quoteStatus?safe(s.quoteStatus):''}</div>
    </div>`}
    ${annualLesson}
    <p class="tinyhelp">${t('These estimates precede financing. The university’s own budget and actual bills may differ.','Estas estimaciones son previas a la financiación. El presupuesto oficial y la factura pueden variar.')} ${link(t('University cost of attendance','Presupuesto universitario'),'https://onestop.umn.edu/finances/costs/cost-attendance')}</p>
    <p class="tinyhelp">${t('A negative remainder would mean the two sources exceed this estimated cost. Funding eligibility, campus fees and restrictions may differ.','Un resto negativo indicaría que las dos fuentes superan el costo estimado. Pueden variar elegibilidad, cobros y restricciones.')}</p>
    ${q.live?`<details class="readmore"><summary>${t('Read GradBuddy’s explanation in English','Explicación en inglés de GradBuddy')}</summary>
      <div lang="en">${q.explanation.map(x=>`<p>${safe(x)}</p>`).join('')}</div>
      ${link(t('Open this example at GradBuddy','Abrir este ejemplo en GradBuddy'),q.link)}</details>`:''}
    <section class="lesson">
      <h3>${t('Now try just the first few weeks','Prueba ahora las primeras semanas')}</h3>
      <p>${t('Imagine two equal terms, unrestricted grants and no charges beyond tuition and fees before a refund. This is invented for practice. The API supplies no deposit date or confirmed refund.',
        'Imagina dos períodos iguales, ayudas sin restricciones y solo la matrícula y las tasas como cobros previos al reembolso. Es un ejercicio inventado. La API no confirma reembolsos ni fechas de depósito.')}</p>
      <div class="formula">${part?'('+bucks(q.grants)+' − '+bucks(q.tuition)+') ÷ 2 ≈ '+bucks(part):
        t('No excess over tuition in this case.','No queda un excedente tras la matrícula.')}</div>
      <p>${t('Cash at move-in is $980 after any family support. Pay a $300 deposit, $900 rent, $80 for books, $140 for groceries and $900 next month. Change only the arrival date.',
        'Al mudarte tienes 980 USD con todo apoyo familiar incluido. Pagas 300 de depósito, 900 de alquiler, 80 de libros, 140 de mercado y otros 900 al mes siguiente. Cambia solo la fecha de llegada.')}</p>
      ${part?result(t('Available ','Disponible el ')+fmt(p.refund.early,true),early)+result(t('Available ','Disponible el ')+fmt(p.refund.late,true),late):''}
      ${result(t('Nothing available','Sin reembolso disponible'),absent)}
      <p>${t('Ask the school which charges come out first, who receives the refund, what is unrestricted and when money reaches the bank. Verify those figures before using a personal calendar.',
        'Pregunta a la institución qué se descuenta primero, quién recibe el reembolso, qué puedes gastar y cuándo llega al banco. Confirma los datos antes de usarlos en tu calendario.')}</p>
      ${activePlan?act('dismiss',t('Return to this plan','Volver a este plan'),'mainbtn','back'):pop('use-college',t('Try this practice plan','Probar este ejercicio'),'mainbtn','','arrow')}
    </section>
    <section class="lesson-edge"><h3>${t('What if part of the award is restricted?','¿Y si parte de la beca tiene restricciones?')}</h3>
      <p>${t('Through October 1, bills add up to ','Hasta el 1 de octubre, los pagos suman ')}${bucks(absent.paid)}. ${t('After subtracting the opening cash, you need at least ','Al restar el saldo inicial, hacen falta al menos ')}<b>${bucks(threshold)}</b> ${t('in usable funds. Test the same dates with two different hypothetical amounts.','de fondos utilizables. Prueba las mismas fechas con dos reembolsos hipotéticos.')}</p>
      <div class="endline">${pop('use-edge',t('Test ','Probar ')+bucks(threshold),'sub','','arrow')}${pop('use-penny',t('Test ','Probar ')+bucks(threshold-1),'sub','','arrow')}</div>
    </section>`
}

export function method(s) {
  const {t}=s.u
  return `<p class="subhead">${t('Start with your bank balance, then test the dates.','Empieza con tu saldo y prueba las fechas.')}</p>
  <ol class="steps">
    <li><h3>${t('List the cash you can use','Anota el dinero que puedes usar')}</h3>
      <p>${t('Set the opening balance before the first bill. Add a reserve if you want to leave money untouched. Include only spendable funds. Keep restricted grants out of the refund.','Anota el saldo antes del primer pago. Fija una reserva si quieres dejar dinero sin gastar. Incluye solo fondos disponibles. Deja fuera las ayudas de uso restringido.')}</p>
      <p>${t('Use a single currency. COP, CLP and JPY use whole units here. Other currencies use two decimals. We do no conversions.',
        'Usa una sola moneda. Aquí COP, CLP y JPY se anotan en unidades enteras. Las demás monedas admiten dos decimales. No se hacen conversiones.')}</p>
    </li>
    <li><h3>${t('Check the lowest point','Comprueba el saldo mínimo')}</h3>
      <p>${t('We subtract every bill before adding any income on that day. Even if you finish the day above zero, an earlier payment can fail. The amount missing is the largest distance below the reserve, including your starting balance.',
        'Cada día restamos los pagos antes de sumar los ingresos. Un pago temprano puede fallar aunque termines el día en positivo. El faltante es la mayor diferencia por debajo de tu reserva, incluido el saldo inicial.')}</p>
      <p>${t('Move the date to see what changes. The latest possible deposit always gives the largest or an equal gap, with everything else held fixed. We test proposed changes against that date.',
        'Mueve la fecha y observa los cambios. Con las demás condiciones fijas, el depósito más tardío siempre produce un faltante igual o mayor. Esa es la fecha con la que probamos los cambios.')}</p>
    </li>
    <li><h3>${t('Choose where you can ask','Elige sobre qué pago preguntar')}</h3>
      <p>${t('Edit a bill and turn on the option to ask for a delay. Set the minimum due now and the most extra days you could ask about. These are limits for a conversation. A proposal never edits the bill.',
        'Edita un pago y activa la opción de consultar un aplazamiento. Define el mínimo al vencer y el máximo de días adicionales que podrías pedir. Son límites para conversar. Una propuesta nunca modifica el pago.')}</p>
      <p>${t('We try one bill first and then two if necessary. Each can move one portion once. We minimize the total delayed, then the sum of each delayed amount times its extra days, then total days. Entry ID, delay and amount break remaining ties.',
        'Probamos un pago y después dos si hace falta. De cada uno se aplaza una parte una sola vez. Minimizamos el total aplazado, luego la suma de cada monto por sus días extra y luego el total de días. Los empates se resuelven por identificador, plazo y monto.')}</p>
    </li>
    <li><h3>${t('Check before you act','Verifica antes de decidir')}</h3>
      <p>${t('The split search is fee-free. Compare installments tests one bill with an optional flat charge. Both use calendar days, including weekends and holidays. Check dates, bank holds, fees, penalties, written terms and payment methods. If a deposit is smaller or later, edit the plan and try again.',
        'La búsqueda de aplazamientos supone cero recargos. Comparar cuotas prueba un pago con un cargo único opcional. Ambos cálculos usan días calendario, incluidos fines de semana y festivos. Revisa fechas, retenciones bancarias, recargos, penalizaciones, condiciones escritas y medios de pago. Si el depósito cambia de monto o fecha, actualiza el plan.')}</p>
      <p>${t('Up to 32 entries across 366 days and one uncertain refund. Dates after a split may extend into the next two months. A covered plan is conditional and covers only the entries shown.',
        'Hasta 32 movimientos en 366 días y un reembolso de fecha incierta. Un aplazamiento puede extenderse hasta 60 días más. La cobertura es condicional y se limita a los datos incluidos.')}</p></li>
  </ol>
  ${link(t('Read the method and tests','Ver el método y las pruebas'),code+'/blob/main/guide/method.md')}`
}

function sharedDevice(t){
  return `<p class="tinyhelp">${t('Sharing this device? Undo can bring back your previous plan even after you open an example. Save any work you need, then reload before handing over.','¿Compartes el equipo? Deshacer puede recuperar el plan anterior incluso después de abrir un ejemplo. Guarda lo que necesites y recarga la página antes de ceder el equipo.')}</p>`
}

export function about(s){
  const {t}=s.u
  return `<h3>${t('Your plan stays in this tab','Tu plan se queda en esta pestaña')}</h3>
    <p>${t('There is no sign-in, analytics or automatic saving. Save the original plan as JSON to reopen it. Reloading clears edits and drafts. Printing the main calendar includes your private plan. Files are plain text. Keep them private, especially on a shared device. Avoid account numbers, real names or other identifiers.',
      'No hay registro, analítica ni guardado automático. Guarda el plan original en JSON para volver a abrirlo. Recargar borra los cambios y borradores. Imprimir desde el calendario principal incluye tu plan privado. Los archivos son texto sin cifrar. Protégelos sobre todo en equipos compartidos. Evita números de cuenta, nombres reales y otros identificadores.')}</p>
    ${sharedDevice(t)}
    <p>${t('The optional GradBuddy refresh sends only a fixed public example. The host sees normal page requests. Following a link, exporting a file, printing or copying text can move information outside the tab.',
      'Actualizar GradBuddy es opcional y envía solo un ejemplo fijo y público. El alojamiento recibe las solicitudes normales de página. Abrir enlaces, exportar, imprimir o copiar puede sacar información de la pestaña.')}</p>
    <h3>${t('Use your own school’s terms','Consulta las condiciones de tu institución')}</h3>
    <p>${t('Examples are fictional. This planning tool cannot determine eligibility, promise funds, approve payment changes or provide individualized financial or legal advice. These university pages explain why dates and conditions matter.',
      'Los ejemplos son ficticios. Esta herramienta no determina elegibilidad, garantiza fondos, aprueba aplazamientos ni brinda asesoría financiera o jurídica individual. Estas guías universitarias explican por qué importan fechas y condiciones.')}</p>
    <ul class="sources">${sources.map(([name,url])=>`<li>${link(name,url)}</li>`).join('')}</ul>
    <p>${link(t('Public project','Proyecto público'),code)} · ${t('Version','Versión')} 1.2.0</p>
    <p class="tinyhelp">${t('Built with AI assistance. Original Blender scene, Bricolage Grotesque, IBM Plex Mono and Public Sans.','Creado con asistencia de IA. Escena original de Blender, Bricolage Grotesque, IBM Plex Mono y Public Sans.')}</p>`
}

export function exampleList(s){
  const {u}=s,{t,lang}=u
  const details=[
    t('See why rent alone understates the gap.','El alquiler por sí solo subestima el faltante.'),
    t('Two bills need different agreements.','Dos pagos necesitan acuerdos distintos.'),
    t('A new date cannot change the total.','Cambiar una fecha no cambia el total.'),
    t('Check what happens if aid arrives earlier.','Comprueba qué pasa si la ayuda llega antes.'),
    t('Protect cash when a deadline is tight.','Conserva una reserva con poco margen.'),
    t('A positive closing balance can hide a missed bill.','Un cierre positivo puede ocultar un pago sin cubrir.'),
    t('Turn a GradBuddy estimate into a timing exercise.','Usa una estimación de GradBuddy para practicar con fechas.')
  ]
  return `<p>${t('Every example is fictional. Switch cases or edit one to test your own limits.','Todos los casos son ficticios. Cambia de ejemplo o edita uno para ensayar límites distintos.')}</p>
    <div class="choices">${ids.map((id,i)=>`<button type="button" data-do="${id==='campus'?'college':'use-'+id}"><div><b>${safe(example(id,lang,snapshot).name)}</b><small>${details[i]}</small></div>${icon(id===s.exampleId?'check':'right')}</button>`).join('')}</div>`
}
export function files(s,menu=false){
  const {u}=s,{t}=u
  return `<div class="filelist">
    ${menu?pop('new',t('New plan','Nuevo plan'),'link','plus')+pop('college',t('College costs','Costos de estudiar'),'link','school')+pop('method',t('How it works','Cómo funciona'),'link','info'):''}
    ${act('save',t('Save original plan · JSON','Guardar plan original · JSON'),'link','save')}
    ${act('open',t('Open a plan · JSON','Abrir un plan · JSON'),'link','open')}
    ${act('csv-original',t('Export visible dates · CSV','Exportar fechas visibles · CSV'),'link','calendar')}
    ${act('print-original',t('Print or save PDF','Imprimir o guardar PDF'),'link','print')}
    ${pop('samples',t('Practice examples','Ejemplos de práctica'),'link','book')}
    ${s.previous?act('undo',t('Undo last change','Deshacer último cambio'),'link','undo'):''}
    ${pop('about',t('Privacy & sources','Privacidad y fuentes'),'link','lock')}
  </div>
  <p class="tinyhelp">${t('Only JSON reopens as a plan. It stores the original entries. The slider, suggested splits and drafts stay out of the file. Downloads are unencrypted.','Solo el JSON vuelve a abrirse como plan. Guarda los movimientos originales. El selector de fecha, las propuestas y los borradores quedan fuera del archivo. Las descargas no están cifradas.')}</p>
  ${sharedDevice(t)}
  <div role="alert" id="fileNote"></div>`
}
