import {brand} from './marks.js'
import {example} from './examples.js'
import {forecast} from './calendar.js'
import {solve,describe} from './split.js'

// The offline classroom activity uses only the built-in, fictional case.
// Never read the student's own plan or feed it into this exercise.
export function lessonNumbers(){
  const p=example('keys')
  const original=forecast(p)
  const split=solve(original)
  const {slots:[rent],tests:[check],adjusted}=describe(original,split.best)
  const enough=forecast(example('edge'))
  const short=forecast(example('penny'))
  return {
    balance:original.end,first:original.days[original.first].need,peak:original.gap,
    now:rent.now,later:rent.later,date:rent.date,ifApproved:adjusted.gap,
    oneLess:check.less.gap,dayBefore:check.sooner.gap,
    toOctober:enough.paid,needed:enough.paid-p.opening,oneLessAtEnd:short.netGap
  }
}
export const questions=[
  {
    ask:['How much is missing at the lowest point?','¿Cuánto falta en el peor momento?'],
    choices:[['$220','$220'],['$300','$300'],['$0','$0']],
    answer:1,
    why:[
      'After the deposit, $680 remains. Rent takes it to −$220. Books take it to −$300. The September 8 deposit comes too late for either bill.',
      'Tras el depósito quedan $680. El alquiler deja el saldo en −$220. Los libros lo bajan a −$300. El abono del 8 de septiembre llega tarde para ambos pagos.'
    ]
  },
  {
    ask:['Which rent split protects every date if approved without fees?','¿Qué acuerdo cubre todas las fechas si lo aceptan sin recargo?'],
    choices:[
      ['$600 on Sep 1, $300 on Sep 8','$600 el 1 de sep., $300 el 8 de sep.'],
      ['$600.01 on Sep 1, $299.99 on Sep 9','$600,01 el 1 de sep., $299,99 el 9 de sep.'],
      ['$600 on Sep 1, $300 on Sep 9','$600 el 1 de sep., $300 el 9 de sep.']
    ],
    answer:2,
    why:[
      'Paying $600 leaves exactly $80 for books. One cent more would leave the books short. The last $300 can be paid on September 9, after the refund clears.',
      'Con $600 quedan los $80 justos para los libros. Con un centavo más, faltarían fondos para comprarlos. Los últimos $300 se pagarían el 9 de septiembre, tras el abono.'
    ]
  },
  {
    ask:['Add $900 rent on October 1. If only $1,339.99 of the refund is usable, can a change of dates alone cover everything?',
      'Suma $900 de alquiler el 1 de octubre. Si solo puedes usar $1.339,99 del reembolso, ¿alcanza con cambiar fechas?'],
    choices:[
      ['No. One cent is missing at the end.','No. Al final falta un centavo.'],
      ['Yes, if it arrives a day earlier.','Sí, si llega un día antes.'],
      ['Yes, with a longer extension.','Sí, con un plazo más largo.']
    ],
    answer:0,
    why:[
      'The five bills now total $2,320. Less $980 at the start, that takes $1,340 in usable funds. Moving a payment can change the low, but the total stays the same.',
      'Los cinco pagos suman $2.320. Al restar los $980 iniciales, hacen falta $1.340 disponibles. Cambiar una fecha puede elevar el mínimo y deja el total igual.'
    ]
  }
]
const pair=([en,es])=>`<span lang="en">${en}</span><span lang="es">${es}</span>`
const tr=(en,es)=>pair([en,es])
const cell=(d,e,n)=>`<li><span>${pair(d)}</span><strong>${pair(e)}</strong><b>${pair(n)}</b></li>`
const headCount=questions.length
export function classroom(){
  return `<header>
    <a class="word" href="index.html">${brand}Due Before Aid</a>
    <nav><button id="switch" type="button">${tr('Español','English')}</button><button id="print" type="button">${tr('Print worksheet','Imprimir hoja')}</button></nav>
  </header>
  <main>
    <section>
      <p class="edition">${tr('Move-in week','Semana de mudanza')} &nbsp; / &nbsp; 2027 · USD</p>
      <h1>${tr('You finish with $960. Can you pay rent?','Te quedan $960 al final. ¿Alcanza para el alquiler?')}</h1>
      <p>${tr('You start with $980 on August 25. Rent is due before your refund reaches the bank. Assume bills come out before deposits on the same day. Keep a zero reserve.',
        'Empiezas con $980 el 25 de agosto. El alquiler vence antes del reembolso. Supón que los pagos se descuentan antes de los abonos de ese día. La reserva es cero.')}</p>
      <ul>
        ${cell(['Aug 28','28 ago'],['Security deposit','Depósito de garantía'],['−$300','−$300'])}
        ${cell(['Sep 1','1 sep'],['Rent','Alquiler'],['−$900','−$900'])}
        ${cell(['Sep 3','3 sep'],['Course books','Libros del curso'],['−$80','−$80'])}
        ${cell(['Sep 8','8 sep'],['Usable refund','Reembolso disponible'],['+$1,400','+$1.400'])}
        ${cell(['Sep 12','12 sep'],['Groceries','Mercado'],['−$140','−$140'])}
      </ul>
      <p class="terms">${tr('Only rent can move. You could ask to pay at least $450 on September 1 and the rest up to ten days later. Keep the original dates unless you receive written approval.',
        'Solo puedes negociar el alquiler. Podrías pedir pagar al menos $450 el 1 de septiembre y el resto hasta diez días después. Mantén las fechas originales salvo aprobación por escrito.')}</p>
    </section>
    <section>
      <h2>${tr('Try it on paper first','Prueba primero en papel')}</h2>
      <form autocomplete="off">
        ${questions.map(({ask,choices,answer,why},i)=>`<fieldset data-answer="${answer}">
        <legend>${i+1}. ${pair(ask)}</legend>
        <div class="options">
          ${choices.map((v,j)=>`<label><input required type="radio" name="q${i}" value="${j}"><span>${pair(v)}</span></label>`).join('')}
        </div>
        <div hidden class="answer"><b class="correct">${tr('Correct.','Correcto.')}</b>
        <b class="retry">${tr('Check this step.','Revisa este paso.')}</b> ${pair(why)}</div>
        </fieldset>`).join('')}
        <div class="controls"><button class="go">${tr('Check all three','Comprobar respuestas')}</button><button type="reset">${tr('Start again','Reiniciar')}</button></div>
        <p id="result" class="result" tabindex="-1" role="status"></p>
      </form>
    </section>
  </main>
  <aside class="extra">
    <h2>${tr('Would you pay $25 for two more days?','¿Pagarías $25 por dos días más?')}</h2>
    <p>${tr('Return to the four original bills. Suppose the payee declines the free split. Compare paying all $900 on September 1 with three installments plus $25. Which works if $440 clears on August 31? What if $465 clears on September 2?',
      'Vuelve a los cuatro pagos originales. Supón que rechazan el aplazamiento sin cargo. Compara pagar los $900 el 1 de septiembre con tres cuotas más $25. ¿Qué opción funciona si recibes $440 el 31 de agosto? ¿Y si recibes $465 el 2 de septiembre?')}</p>
    <a lang="en" href="index.html?exercise=offer">Try the installment offer →</a>
    <a lang="es" href="index.html?lang=es&amp;exercise=offer">Probar las cuotas →</a>
  </aside>
  <footer><b>${tr('Fictional classroom exercise','Ejercicio de clase ficticio')}</b>
    <a lang="en" href="index.html">Check each day in the planner →</a>
    <a lang="es" href="index.html?lang=es">Revisar los días en el planificador →</a>
  </footer>
  <noscript>Use paper to answer the questions or enable JavaScript for feedback.</noscript>`
}
export const workshopScript=`(()=>{
const root=document.documentElement, form=document.querySelector('form')
const list=Array.from(form.querySelectorAll('fieldset'))
const status=document.getElementById('result')
let score=null
function refresh(){
  const es=root.lang==='es'
  document.title=es?'Due Before Aid · Ejercicio de clase':'Due Before Aid · Class exercise'
  document.querySelector('.word').href=es?'index.html?lang=es':'index.html'
  status.textContent=score===null?'':es?score+' de ${headCount} correctas. Revisa los cálculos junto a cada respuesta.':score+' of ${headCount} correct. Review the calculation below each answer.'
}
function clear(){
  score=null
  for(const row of list){
    row.removeAttribute('data-match')
    row.querySelector('.answer').hidden=true
  }
  refresh()
}
document.getElementById('switch').addEventListener('click',()=>{
  root.lang=root.lang==='en'?'es':'en'
  refresh()
})
document.getElementById('print').addEventListener('click',()=>window.print())
form.addEventListener('reset',clear)
form.addEventListener('change',clear)
form.addEventListener('submit',e=>{
  e.preventDefault()
  score=0
  for(const row of list){
    const match=row.querySelector(':checked')?.value===row.dataset.answer
    if(match) score++
    row.dataset.match=String(match)
    row.querySelector('.answer').hidden=false
  }
  refresh()
  status.focus()
})
if(new URL(location.href).searchParams.get('lang')==='es')root.lang='es'
refresh()
})()`
