import {places,unit} from './model.js'
import {snapshot} from './gradbuddy.js'

export const safe=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
export const shortName=v=>`<bdi>${safe(v)}</bdi>`
const months={
  en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  es:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']
}
const full={
  en:['January','February','March','April','May','June','July','August','September','October','November','December'],
  es:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
}
const symbol={USD:'$',EUR:'€',GBP:'£',COP:'$',CAD:'$',MXN:'$',INR:'₹',AUD:'$',BRL:'R$',PEN:'S/',CLP:'$',JPY:'¥'}
// With a positive floor, a reserve gap can coexist with a positive balance.
export function reserveGap(u,amount,reserve) {
  const {t,money}=u
  if(!reserve||!amount)return ''
  const low=reserve-amount
  if(low>=0)return t('Payments fit. The low is ','Los pagos se cubren. El mínimo es ')+money(low)+
    t(' against a reserve of ',' y la reserva es de ')+money(reserve)+'.'
  return t('The gap includes ','El faltante incluye ')+money(-low)+t(' for bills and ',' para pagos y ')+
    money(reserve)+t(' for the reserve.',' para la reserva.')
}

export function ui(lang,c='USD') {
  const es=lang==='es'
  const t=(en,esText)=>es?esText:en
  const fmt=(iso,year=false,long=false)=>{
    const [y,m,d]=iso.split('-').map(Number)
    const word=(long?full:months)[lang][m-1]
    if(es)return (long?d+' de ':d+' ')+word+(year?(long?' de ':' ')+y:'')
    return word+' '+d+(year?', '+y:'')
  }
  const span=(a,b,year=false)=>a===b?fmt(a,year):
    fmt(a,year&&a.slice(0,4)!==b.slice(0,4))+' – '+fmt(b,year)
  const money=(v,style='',code=c)=>{
    const k=unit(code)
    const amt=Math.abs(v)
    const whole=String(Math.floor(amt/k)).replace(/\B(?=(\d{3})+(?!\d))/g,es?'.':',')
    const cents=amt%k||(places(code)&&style==='full')?(es?',':'.')+String(amt%k).padStart(2,'0'):''
    return (v<0?'−':style==='signed'&&v>0?'+':'')+(style==='code'||style==='full'?code+' ':symbol[code])+whole+cents
  }
  const bucks=(v,style='')=>money(v,style,'USD')
  const days=v=>v===1?t('1 day','1 día'):v+t(' days',' días')
  const longDate=iso=>fmt(iso,true,true)
  const count=v=>v===1?t('1 bill','1 pago'):v+t(' bills',' pagos')
  const tick=iso=>fmt(iso)
  const kind=k=>({bill:t('Bill','Pago'),refund:t('Aid refund','Reembolso'),income:t('Income','Ingreso'),
    now:t('Due as planned','En la fecha prevista'),later:t('Deferred part','Parte aplazada')})[k]
  return {lang,c,t,es,fmt,tick,span,money,bucks,days,longDate,count,kind}
}
export function eventTitle(u,f,e){
  return e.id==='aid'?u.kind('refund'):f.rows.find(v=>v.id===e.id).name
}

export function errorMessage(e,u) {
  const {t}=u
  const messages={
    shape:t('The file has missing or unexpected fields.','Faltan datos en el archivo o hay campos desconocidos.'),
    integer:t('Use only nonnegative whole numbers in the file. Amounts are in the smallest supported unit.','Usa solo enteros sin signo en el archivo. Los montos van en la menor unidad admitida.'),
    duplicate:t('This file repeats a field. Check which value is correct.','El archivo repite un campo. Revisa qué valor es el correcto.'),
    version:t('Choose a version 1 Due Before Aid file.','Usa un archivo de la versión 1 de Due Before Aid.'),
    label:t('Use a short, visible name with no line breaks.','Usa un nombre breve y visible sin saltos de línea.'),
    currency:t('Choose a currency from the list.','Elige una moneda de la lista.'),
    amount:t('An amount is outside the allowed range. Check the minimum too.','Hay un monto fuera de rango. Revisa también el mínimo.'),
    date:t('Check the date and the 366-day planning period.','Revisa la fecha y el período de 366 días.'),
    order:t('The last date must be on or after the first one.','La última fecha debe ser igual o posterior a la primera.'),
    count:t('Use up to 32 bills and income entries in total.','El límite es de 32 pagos e ingresos en total.'),
    id:t('Some entry IDs are invalid or repeated.','Hay códigos de movimientos repetidos o incorrectos.'),
    kind:t('Check the type of entry.','Revisa el tipo de movimiento.'),
    terms:t('Check the days and minimum payment for the bill.','Revisa el plazo y el pago mínimo.'),
    json:t('This is not a readable JSON plan. Try a file you saved here.','El archivo JSON es ilegible. Prueba con uno que hayas guardado aquí.'),
    size:t('The file exceeds 64 KB.','El archivo supera los 64 KB.')
  }
  return (messages[e?.code]||t('Could not open this file.','No se pudo abrir el archivo.'))+(e?.field?' ('+e.field+')':'')
}

export function provenance(q=snapshot,u) {
  const {t,fmt,bucks}=u
  return (q.imported?t('Practice scenario from file, unverified','Ejercicio del archivo, sin verificar'):t('Fictional case from GradBuddy','Ejercicio ficticio de GradBuddy'))+
    ' · '+(q.live?t('live','en línea'):t('saved','guardado'))+' '+fmt(q.date,true)+' · v'+q.version+
    '. '+t('Assumed refund','Reembolso supuesto')+' '+bucks(Math.max(0,Math.floor((q.grants-q.tuition)/2)))+
    '. '+t('Half the positive remainder after tuition and fees. Assumes unrestricted grants and no other charges. All dates are invented.',
      'La mitad del excedente positivo de ayudas tras la matrícula y las tasas. Supone fondos sin restricciones y ningún otro cobro. Todas las fechas son inventadas.')
}
