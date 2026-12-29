import {header,outer,focusSummary} from './desk.js'
import {check,day,plus,LIMITS,PlanError,stamp} from './model.js'
import {archive,restore} from './archive.js'
import {forecast,arrivalCurve} from './calendar.js'
import {solve,describe} from './split.js'
import {example,allCases} from './examples.js'
import {snapshot,fresh} from './gradbuddy.js'
import {ui,safe,shortName,errorMessage} from './lang.js'
import {act,icon,pop,symbolButton} from './marks.js'
import {chartFoot,dayBubble,graph} from './chart.js'
import {filed,scrollToTop} from './save.js'
import {planForm,entryForm,refundForm,precisionHint,submitted,without,FieldError,today} from './forms.js'
import {tableText,requestText} from './reports.js'
import {attempt,replyData,tryPreset,counteroffers} from './reply.js'
import {solutionPanel,dayPanel,dayViews,replyPanel,replyResult,letterPanel} from './answers.js'
import {files,about,method,costs,exampleList} from './lesson.js'
import {printView} from './print.js'
import {offers} from './quote.js'

const get=id=>document.getElementById(id)
const q=(sel,root=document)=>root.querySelector(sel)
const panel=get('dialog'),content=get('content')
const lang=new URL(location.href).searchParams.get('lang')==='es'?'es':'en'
let modal='',returnFocus=null,previousId='',pending=null,allDays=false,whichDay='original'
let letterOrigin='split',letterIndex=0,replyDraft=null
let reading=false,activeRequest=null,toastTimer,chartObserver,chartRAF,printMode=null
const s={
  lang,p:example('keys',lang),exampleId:'keys',dirty:false,campusQuote:null,
  previous:null,quote:snapshot,quoteStatus:'',choice:0,preview:null
}
const offer=offers(s,show,printNow)
const replies=counteroffers()
function stateCopy(){
  const {p,exampleId,campusQuote,dirty}=s
  return {p,exampleId,campusQuote,dirty,arrival:s.f.arrival}
}
function compute(arrival,selected){
  const {p}=s
  s.u=ui(s.lang,p.currency)
  s.late=forecast(p)
  s.curve=arrivalCurve(p)
  s.f=arrival&&arrival!==p.refund.late?forecast(p,arrival):s.late
  s.solution=solve(s.late)
  choose(replies.locate(s.solution.choices,selected))
}
function choose(i) {
  s.choice=i
  const request=s.solution.choices[i]
  s.detail=request?describe(s.late,request):null
  s.preview=null
  replyDraft=replies.read(request,s.lang,s.p.currency)
}
const t=(a,b)=>s.u.t(a,b)
const action=id=>q('[data-do="'+id+'"]',get('app'))
function flash(msg){
  clearTimeout(toastTimer)
  const target=get('status')
  target.textContent=msg
  target.classList.add('show')
  toastTimer=setTimeout(()=>{target.classList.remove('show');target.textContent=''},4250)
}
function focus(id,scroll=false) {
  const el=action(id)||get(id)
  if(el){
    el.focus({preventScroll:true})
    if(scroll)el.scrollIntoView({block:'nearest'})
  }
}
function draw(w){
  if(!get('ink'))return
  const width=Math.floor(w||get('ink').clientWidth)
  if(width>0)get('ink').innerHTML=graph(s.u,s.f,width)
  const tip=q('.tip')
  if(tip)tip.hidden=true
}
function redraw(pass){
  cancelAnimationFrame(chartRAF)
  chartRAF=requestAnimationFrame(()=>{
    draw()
    if(modal==='reply'&&s.preview?.next&&get('replyGraph')){
      get('replyGraph').innerHTML=graph(s.u,s.preview.next,get('replyGraph').clientWidth,'reply',true)
    }
  })
}
function positionSlider(){
  const el=get('dates')
  if(!el)return
  const v=day(s.f.arrival)-day(s.p.refund.early),last=Number(el.max)
  el.value=String(v)
  el.style.setProperty('--progress',(100*v/last)+'%')
  const desc=s.u.fmt(s.f.arrival,true)+', '+(s.f.gap?t('short by ','faltan ')+s.u.money(s.f.gap)+(s.p.reserve?t(' to protect the reserve',' para la reserva'):''):t('no gap','sin faltante'))
  el.setAttribute('aria-valuetext',desc)
  get('pick').textContent=s.u.fmt(s.f.arrival,true)
  action('earlier').setAttribute('aria-disabled',String(v===0))
  action('later').setAttribute('aria-disabled',String(v===last))
}
function shift(v,announce=false){
  if(!Number.isInteger(v)||v<0||v>=s.curve.length)return
  const date=s.curve[v].date
  if(date===s.f.arrival)return
  s.f=date===s.late.arrival?s.late:forecast(s.p,date)
  positionSlider()
  get('answer').innerHTML=focusSummary(s)
  get('undergraph').innerHTML=chartFoot(s.u,s.f)
  if(announce)get('announcement').textContent=get('dates').getAttribute('aria-valuetext')
  draw()
}
function mount(){
  chartObserver?.disconnect()
  document.documentElement.lang=s.lang
  document.title=t('Due Before Aid · Student cash calendar','Due Before Aid · Calendario de dinero para estudiantes')
  get('app').innerHTML=header(s)+outer(s)
  positionSlider()
  draw()
  chartObserver=new ResizeObserver(redraw)
  chartObserver.observe(get('ink'))
  q('.graph').addEventListener('pointermove',hover)
  q('.graph').addEventListener('pointerdown',hover)
  q('.graph').addEventListener('pointerleave',hideBubble)
  q('.graph').addEventListener('pointercancel',hideBubble)
  document.fonts?.ready.then(redraw)
}
function hover(event){
  const el=q('[data-chart="cash"]')
  if(!el||panel.open)return
  const zone=el.getBoundingClientRect()
  const scale=Number(el.dataset.width)/zone.width
  const left=Number(el.dataset.margin),right=Number(el.dataset.end)
  const x=(event.clientX-zone.left)*scale
  if(x<left-5||x>right+5)return hideBubble()
  const part=(right-left)/s.f.days.length
  const i=Math.min(s.f.days.length-1,Math.max(0,Math.floor((x-left)/part)))
  const anchor=(i+.42)*part+left
  const cross=q('.trace',el)
  cross.setAttribute('transform','translate('+anchor+' 0)')
  cross.setAttribute('visibility','visible')
  const tip=q('.tip')
  tip.innerHTML=dayBubble(s.u,s.f,i)
  tip.hidden=false
  const size=tip.offsetWidth
  const ideal=anchor/scale+size+20>zone.width?anchor/scale-size-12:anchor/scale+12
  tip.style.left=Math.max(0,Math.min(ideal,zone.width-size))+'px'
}
function hideBubble(){
  q('.trace')?.setAttribute('visibility','hidden')
  const tip=q('.tip')
  if(tip)tip.hidden=true
}
function stopRequest(){
  if(activeRequest){
    activeRequest.abort()
    activeRequest=null
    s.quoteStatus=''
  }
}
function show(id,title,html,width='normal',focusId='heading') {
  hideBubble()
  if(id!=='college')stopRequest()
  if(!panel.open){
    returnFocus=document.activeElement
    previousId=returnFocus?.closest?.('[data-do]')?.dataset.do||''
  }
  modal=id
  panel.className=width
  get('heading').textContent=title
  content.innerHTML=html
  get('close').innerHTML=icon('cross',22)
  get('close').setAttribute('aria-label',t('Close','Cerrar'))
  if(!panel.open){
    panel.showModal()
    document.body.classList.add('has-dialog')
  }
  get('scroll').scrollTop=0
  const el=get(focusId)||get('heading')
  el.focus({preventScroll:true})
  if(focusId==='f-name')el.select()
}
function dismiss(noRestore=false){
  if(!panel.open)return
  stopRequest()
  modal=''
  panel.close()
  document.body.classList.remove('has-dialog')
  content.replaceChildren()
  pending=null
  if(!noRestore){
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
    else if(previousId)focus(previousId)
  }
}
function replacePlan(next,undoable=true,target='main'){
  const prior=stateCopy()
  if(panel.open)dismiss(true)
  s.previous=undoable?prior:null
  s.exampleId=next.exampleId||null
  s.campusQuote=s.exampleId==='campus'?next.campusQuote:null
  // Rebuild only verified classroom examples. A user's labels are their own.
  s.p=s.exampleId?example(s.exampleId,s.lang,s.campusQuote):check(next.p)
  offer.clear()
  replies.clear()
  s.dirty=!!next.dirty
  compute(next.arrival)
  mount()
  if(target==='main'){
    scrollToTop()
    focus('main')
  }else focus(action(target)?target:'add',true)
}
function replaceAsk(next) {
  if(s.exampleId&&!s.dirty){
    replacePlan(next)
    return
  }
  pending=next
  show('confirm',t('Replace your plan?','¿Reemplazar el plan?'),`<p>${t('You’re about to open ','Vas a abrir ')}<b>${shortName(next.p.name)}</b> ${t('in place of ','en lugar de ')}<b>${shortName(s.p.name)}</b>. ${t('Save the current one first if you need a copy.','Guarda el plan actual si necesitas una copia.')}</p>
    <p>${act('save',t('Save current plan','Guardar plan actual'),'text','save')}</p><p role="status" id="saveNote"></p>
    <div class="endline">${act('dismiss',t('Cancel','Cancelar'))}${act('replace',t('Replace plan','Reemplazar plan'),'mainbtn')}</div>`,'small')
}
function edit(next,target){
  replacePlan({p:next,dirty:true},true,target)
  flash(t('Updated. The calendar now tests the latest date.','Cambios aplicados. El calendario prueba la fecha más tardía.'))
}
function setLanguage(lang){
  if(s.lang===lang)return
  const saved=s.f.arrival
  s.lang=lang
  if(s.exampleId)s.p=example(s.exampleId,lang,s.campusQuote)
  s.quoteStatus=''
  const url=new URL(location.href)
  url.searchParams.set('lang',lang)
  try{history.replaceState(null,'',url)}catch{}
  compute(saved,s.solution.choices[s.choice])
  mount()
  focus(lang)
}
function handleRefreshForm(){
  const form=get('planForm')
  if(!form)return
  const hide=(id,flag)=>{
    const part=get(id)
    if(!part)return
    part.hidden=flag
    part.querySelectorAll('input').forEach(v=>{v.disabled=flag})
  }
  const credit=form.elements.kind?.value==='income'
  hide('billFields',credit)
  hide('incomeHelp',!credit)
  hide('flexFields',credit||!get('f-flex')?.checked)
  hide('expectedFields',!get('f-expected')?.checked)
  const start=get('f-start')?.value,code=get('f-currency')?.value||s.p.currency
  if(start&&get('expectedFields')){
    for(const key of ['f-early','f-late']){
      const el=get(key)
      if(!el.dataset.changed&&(!el.value||el.value===el.dataset.start||el.value===today()))el.value=start
      el.dataset.start=start
      el.min=start
      el.max=plus(start,365)
    }
  }
  get('precision').textContent=precisionHint(s.u,code)
}
function formSubmit(e){
  e.preventDefault()
  const form=e.target
  if(form.id==='offerForm')return offer.submit()
  if(form.id==='replyForm')return preview()
  if(form.id!=='planForm')return
  const key=form.dataset.edit
  try{
    const next=submitted(s,key,Object.fromEntries(new FormData(form)))
    if(key==='new'){
      replacePlan({p:next,dirty:true})
      flash(t('Add a bill or income to start testing.','Agrega un pago o ingreso para probar el plan.'))
    }else edit(next,key==='add'?'item-'+next.items.at(-1).id:key)
  }catch(err){
    const field=get('f-'+err.field)
    const msg=err instanceof FieldError?err.message:errorMessage(err,s.u)
    const issue=get('issue')
    issue.hidden=false
    issue.textContent=msg
    form.querySelectorAll('[aria-invalid]').forEach(v=>{v.removeAttribute('aria-invalid');v.removeAttribute('aria-errormessage')})
    if(field){
      field.setAttribute('aria-invalid','true')
      field.setAttribute('aria-errormessage','issue')
      field.closest('.field')?.append(issue)
      field.focus({preventScroll:true})
      field.closest('.field')?.scrollIntoView({block:'center'})
    }else{
      form.querySelector('.footrow').before(issue)
      issue.scrollIntoView({block:'nearest'})
    }
  }
}
function showSolution(preserve=false) {
  const title=s.solution.reason==='clear'?t('Date check','Comprobar fechas'):!s.solution.best?t('Why a split falls short','Por qué no alcanza'):
    s.detail.slots.length===1?t('One payment to discuss','Un pago para consultar'):t('Two payments to discuss','Dos pagos para consultar')
  show('split',title,solutionPanel(s),'normal',preserve&&s.solution.choices.length>1?'choice':'heading')
}
function showDay(scenario='original'){
  whichDay=scenario
  allDays=false
  show('byday',t('Day by day','Día por día'),dayPanel(s,scenario),'widepanel')
}
function setDayScope(checked) {
  allDays=checked
  const f=whichDay==='reply'?s.preview.next:whichDay==='split'?s.detail.adjusted:s.f
  get('dayTable').innerHTML=dayViews(s.u,f,allDays)
  get('scope').textContent=allDays?t('Every calendar day.','Todos los días calendario.'):t('Start, finish and days with activity.','Inicio, cierre y días con movimientos.')
}
function preview(){
  if(modal!=='reply')return
  replyDraft=Object.fromEntries(new FormData(get('replyForm')))
  replies.remember(s.solution.choices[s.choice],replyDraft,s.lang)
  const input=get('replyForm')
  input.querySelectorAll('[aria-invalid]').forEach(v=>v.removeAttribute('aria-invalid'))
  try{s.preview=attempt(s.late,s.solution.choices[s.choice],replyDraft)}
  catch(e){
    s.preview={code:e.code,field:e.field}
    get((e.code==='date'?'date-':'later-')+e.field)?.setAttribute('aria-invalid','true')
  }
  get('replyResult').innerHTML=replyResult(s,get('replyResult').clientWidth)
}
function showReply(preset=null){
  const initial=preset||replyDraft||replyData(s.late,s.solution.choices[s.choice],s.lang)
  show('reply',t('Try a counteroffer','Probar contraoferta'),replyPanel(s,initial))
  preview()
}
function showLetter(origin,index=0){
  letterOrigin=origin
  letterIndex=index
  show('letter',t('Request draft','Borrador de solicitud'),letterPanel(s,origin,index))
}
function updateText() {
  const field=get('message')
  if(!field)return
  const slot=(letterOrigin==='reply'?s.preview.slots:s.detail.slots)[letterIndex]
  field.value=requestText(s.u,slot,get('withLabel').checked,today())
}
async function copyText(){
  const field=get('message'),result=get('outcome')
  try{
    if(!field.value.trim())throw Error()
    await navigator.clipboard.writeText(field.value)
    result.textContent=t('Copied. Review before sharing.','Texto copiado. Revísalo antes de compartir.')
  }catch{
    field.focus()
    field.select()
    result.textContent=t('Select Copy on your device or press Ctrl/Cmd + C.','Usa Copiar en tu dispositivo o pulsa Ctrl/Cmd + C.')
  }
}

async function loadRecord(input){
  const file=input.files?.[0]
  input.value=''
  if(!file||reading)return
  reading=true
  const generation=returnFocus
  try{
    if(file.size>LIMITS.upload)throw new PlanError('size','file')
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
    const next=restore(raw)
    if(generation===returnFocus&&get('fileNote'))replaceAsk(next)
  }catch(err){
    const note=get('fileNote')
    if(note){
      note.className='problem'
      note.textContent=errorMessage(err,s.u)
    }
  }finally{reading=false}
}
function save(){
  filed('due-before-aid-'+s.p.start+'.json',archive(s),'application/json')
  s.dirty=false
  const msg=t('JSON download requested. Check your downloads before leaving.','Se solicitó la descarga del JSON. Revísala antes de salir.')
  if(modal==='confirm'||modal==='new'){
    const note=get('saveNote')||get('issue')
    note.hidden=false
    note.textContent=msg
  }else{
    const restoreFocus=panel.open&&previousId?previousId:'save'
    dismiss()
    mount()
    focus(action(restoreFocus)?restoreFocus:'save',true)
    flash(msg)
  }
}
function sheet(){
  get('sheet').innerHTML=modal==='offer'?offer.print():printView(s,{
    mode:printMode,modal,whichDay,allDays,message:get('message')?.value
  })
}
function printNow(mode){
  printMode=mode
  sheet()
  try{window.print()}finally{printMode=null}
}
function resetPrint(){
  printMode=null
  get('sheet').replaceChildren()
}
function showCollege() {
  show('college',t('College costs','Costos de estudiar'),costs(s),'normal')
}
async function connect(){
  if(activeRequest)return
  const request=activeRequest=new AbortController()
  const timer=setTimeout(()=>request.abort(),13500)
  get('network').textContent=t('Checking the public example…','Consultando el ejemplo público…')
  q('[data-do="fresh"]').disabled=true
  try{
    const data=await fresh(request.signal)
    if(activeRequest!==request)return
    s.quote=data
    s.quoteStatus=t('Updated with a live result. Your plan is unchanged.','Consulta en línea completada. Tu plan sigue intacto.')
  }catch{
    if(activeRequest!==request)return
    s.quote=snapshot
    s.quoteStatus=t('Live data unavailable. Showing the saved example from December 26, 2026.','Consulta en línea no disponible. Se muestra el ejemplo guardado del 26 de diciembre de 2026.')
  }finally{
    clearTimeout(timer)
    if(activeRequest===request){
      activeRequest=null
      if(modal==='college'){
        content.innerHTML=costs(s)
        const msg=get('network')
        msg.tabIndex=-1
        msg.focus({preventScroll:true})
        msg.scrollIntoView({block:'nearest'})
      }
    }
  }
}
function click(e) {
  const target=e.target.closest('button[data-do]')
  if(!target||target.disabled||target.getAttribute('aria-disabled')==='true')return
  const action=target.dataset.do
  if(action==='offer'||action.startsWith('offer-'))return offer.action(action)
  switch(action) {
    case 'en':case 'es':return setLanguage(action)
    case 'dismiss':return dismiss()
    case 'jump':
      dismiss(true)
      get('ledger').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      return focus('edit')
    case 'save':return save()
    case 'open':return get('import').click()
    case 'replace':if(pending)replacePlan(pending);return
    case 'undo':
      if(s.previous){
        replacePlan(s.previous,false)
        flash(t('Restored the previous plan.','Se recuperó el plan anterior.'))
      }
      return
    case 'nav':case 'files':return show(action,t('Plan options','Opciones del plan'),files(s,action==='nav'),'small')
    case 'college':return showCollege()
    case 'math':return show('math',t('How this case was built','Cálculo de este ejercicio'),costs(s,true))
    case 'fresh':return connect()
    case 'offline':
      stopRequest()
      s.quote=snapshot
      s.quoteStatus=''
      return showCollege()
    case 'method':return show(action,t('How it works','Cómo funciona'),method(s))
    case 'about':return show(action,t('Privacy & sources','Privacidad y fuentes'),about(s))
    case 'samples':return show(action,t('Practice examples','Ejemplos de práctica'),exampleList(s))
    case 'new':case 'edit':
      show(action,action==='new'?t('New plan','Nuevo plan'):t('Plan settings','Datos del plan'),planForm(s,action==='new'),'normal','f-name')
      return handleRefreshForm()
    case 'refund':
      show(action,t('Aid refund','Reembolso de ayuda'),refundForm(s),'normal','f-amount')
      return handleRefreshForm()
    case 'earlier':case 'later':return shift(Number(get('dates').value)+(action==='later'?1:-1),true)
    case 'daily':return showDay()
    case 'assuming':return showDay('split')
    case 'day-reply':return showDay('reply')
    case 'split':return showSolution()
    case 'splitBack':return showSolution(true)
    case 'letter':return showLetter('split')
    case 'letter-reply':return showLetter('reply')
    case 'reply':return showReply()
    case 'return':return (modal==='letter'?letterOrigin:whichDay)==='reply'?showReply():showSolution(true)
    case 'copy':return copyText()
    case 'txt':
      if(get('message').value.trim()){
        filed('due-before-aid-'+(letterIndex+1)+'.txt',get('message').value+'\n','text/plain')
        get('outcome').textContent=t('Download requested.','Se solicitó la descarga.')
      }
      return
  }
  if(action==='add'||action.startsWith('item-')){
    show(action,action==='add'?t('Add entry','Agregar movimiento'):t('Edit entry','Editar movimiento'),entryForm(s,action),'normal','f-name')
    return handleRefreshForm()
  }
  if(action.startsWith('remove-')){
    const id=action.slice(7)
    const next=without(s.p,id)
    replacePlan({p:next,dirty:true},true,id==='refund'?'refund':'add')
    flash(t('Removed. Select Undo to put it back.','Eliminado. Usa Deshacer para recuperarlo.'))
    return
  }
  if(action.startsWith('use-')){
    const id=action==='use-college'?'campus':action.slice(4)
    const campusQuote=id==='campus'?s.quote:null
    if(allCases.includes(id))replaceAsk({p:example(id,s.lang,campusQuote),exampleId:id,campusQuote})
    return
  }
  if(action.startsWith('csv-')){
    const which=action.slice(4),f=which==='original'?s.f:which==='reply'?s.preview.next:s.detail.adjusted
    filed('due-before-aid-'+which+'-'+f.arrival+'.csv',tableText(s.u,f,modal==='byday'&&allDays),'text/csv')
    return
  }
  if(action.startsWith('print-'))return printNow(action.slice(6))
  if(action.startsWith('switch-'))return showLetter(letterOrigin,Number(action.slice(7)))
  if(action.startsWith('test-')||action.startsWith('pick-')){
    const [from,kind,i]=action.split('-')
    const preset=tryPreset(s.late,s.solution.choices[s.choice],s.lang,Number(i),kind,from==='pick'?replyDraft:null)
    if(from==='test')return showReply(preset)
    for(const [k,v] of Object.entries(preset))get(k).value=v
    return preview()
  }
}
function inputs(e){
  const el=e.target
  if(el.id==='dates')return shift(Number(el.value))
  if(el.form?.id==='offerForm')return el.id==='offer-bill'?offer.select():offer.edit()
  if(el.form?.id==='replyForm')return preview()
  if(el.form?.id==='planForm'){
    if(el.id==='f-early'||el.id==='f-late')el.dataset.changed='true'
    if(['checkbox','radio','select-one','date'].includes(el.type))handleRefreshForm()
    if(el.hasAttribute('aria-invalid')){
      el.removeAttribute('aria-invalid')
      el.removeAttribute('aria-errormessage')
      get('issue').hidden=true
    }
  }
  if(el.id==='message'){
    get('withLabel').disabled=true
    get('outcome').textContent=''
  }
}
function change(e){
  const el=e.target
  if(el.id==='offer-bill')return offer.select()
  switch(el.id){
    case 'choice':choose(Number(el.value));return showSolution(true)
    case 'withLabel':return updateText()
    case 'allDays':return setDayScope(el.checked)
    case 'import':return loadRecord(el)
  }
}
document.addEventListener('click',click)
document.addEventListener('input',inputs)
document.addEventListener('change',change)
document.addEventListener('submit',formSubmit)
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
window.addEventListener('resize',redraw)
window.addEventListener('beforeprint',sheet)
window.addEventListener('afterprint',resetPrint)
window.addEventListener('beforeunload',e=>{
  if(s.dirty){e.preventDefault();e.returnValue=true}
})
compute()
mount()

// The classroom link can only open the built-in example. It cannot
// import amounts, prefill personal fields or request a remote estimate.
if(new URL(location.href).searchParams.get('exercise')==='offer'){
  focus('offer')
  offer.action('offer')
  const demo=q('.rx')
  if(demo){
    demo.open=true
    const label=q('summary',demo)
    label.focus({preventScroll:true})
    const align=()=>{
      if(demo.isConnected&&document.activeElement===label&&demo.open){
        const pane=get('scroll')
        pane.scrollTop+=demo.getBoundingClientRect().top-pane.getBoundingClientRect().top
      }
    }
    align()
    document.fonts?.ready.then(align)
  }
}
