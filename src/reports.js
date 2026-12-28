import {moneyText,stamp,day} from './model.js'
import {eventTitle,reserveGap} from './lang.js'
import {remainder} from './split.js'

// The draft is a planning aid for review. It contains no personal name, balance,
// other expenses, school, reason or household details. The bill label is opt-in.
export function requestText(u,slot,includeLabel=false,asOf=''){
  const {row,now,later,date}=slot
  const {es,money,longDate}=u
  const cash=v=>money(v,'full')
  const when=iso=>longDate(iso)
  if(row.date<=asOf){
    const part=includeLabel?' ('+row.name+')':''
    return es?'Hola,\n\nLes escribo sobre el pago'+part+' de '+cash(row.amount)+' con vencimiento el '+when(row.date)+'. ¿Podrían confirmar por escrito el saldo pendiente, los posibles recargos y las opciones que aún estén disponibles?\n\nGracias.':
      'Hello,\n\nI’m writing about the '+cash(row.amount)+' payment'+part+' due on '+when(row.date)+'. Could you confirm in writing any outstanding balance, fees and options still available?\n\nThank you.'
  }
  if(es){
    const about=includeLabel?' de «'+row.name+'»':''
    const ask=now?'¿Sería posible pagar '+cash(now)+' el '+when(row.date)+' y los '+cash(later)+' restantes el '+when(date)+'?'
      :'¿Sería posible hacer el pago completo el '+when(date)+'?'
    return [
      'Hola,',
      'Les escribo sobre el pago'+about+' de '+cash(row.amount)+' con vencimiento el '+when(row.date)+'. '+ask,
      '¿Podrían confirmar por escrito antes del vencimiento si autorizan este cambio sin recargos ni penalizaciones y si esas fechas y el método de pago son válidos? Entiendo que la fecha original sigue vigente mientras no lo aprueben.',
      'Gracias por considerarlo.'
    ].join('\n\n')
  }
  const about=includeLabel?' for “'+row.name+'”':''
  const ask=now?'Could I pay '+cash(now)+' on '+when(row.date)+' and the remaining '+cash(later)+' on '+when(date)+'?'
    :'Could I pay the full amount on '+when(date)+'?'
  return [
    'Hello,',
    'I’m writing about the '+cash(row.amount)+' payment'+about+' due on '+when(row.date)+'. '+ask,
    'Could you confirm in writing before the due date whether you can approve this without fees or penalties and whether these dates and the payment method work? I understand the original due date still applies until you approve the change.',
    'Thank you for considering it.'
  ].join('\n\n')
}

// A comma-separated file has one row for each date that changes the balance,
// plus the first and last date. Put labels in separate, safe text cells.
function cell(value) {
  const s=String(value)
  const prefix=typeof value==='string'&&/^[=+@\-\u0000-\u001f]/.test(s.normalize('NFKC').trimStart())?"'":''
  return '"'+prefix+s.replaceAll('"','""')+'"'
}
function decimal(v,c){
  return (v<0?'-':'')+moneyText(Math.abs(v),c)
}
export function tableText(u,f,all=false){
  const {p}=f
  const {t}=u
  const columns=[
    t('Calendar','Calendario'),t('Currency','Moneda'),t('Date','Fecha'),t('Open','Inicio'),
    t('Bills','Pagos'),t('Before credits','Antes de ingresos'),t('Income','Ingresos'),
    t('Aid refund','Reembolso'),t('Close','Cierre'),t('Reserve','Reserva'),
    t('Shortfall','Faltante'),t('Entry labels','Conceptos')
  ]
  const name=f.changes.length?t('If approved','Con aprobación'):t('Original','Original')
  const row=values=>values.join(',')
  return '\uFEFF'+[row(columns.map(cell)),...(all?f.days:f.dated).map(d=>row([
    cell(name),cell(p.currency),cell(d.date),
    ...[d.open,-d.bills,d.low,d.credits-d.refund,d.refund,d.close,p.reserve,d.need].map(v=>decimal(v,p.currency)),
    cell(d.events.map(e=>eventTitle(u,f,e)+' ('+u.kind(e.kind)+')').join(' | '))
  ]))].join('\r\n')+'\r\n'
}

export function clearBy(u,f) {
  if(!f.p.refund.amount)return u.t('No refund included.','Sin reembolso previsto.')
  const {t,fmt}=u
  if(f.dueBy==='unneeded')return t('The bills shown fit even without this refund.','Puedes cubrir estos pagos incluso sin el reembolso.')
  if(f.dueBy==='insufficient')return f.startingGap?
    t('Your starting balance is already below the reserve.','El saldo inicial ya está por debajo de la reserva.'):
    t('Even the full refund before the first bill would leave a gap.','Quedaría un faltante aunque tuvieras el reembolso completo antes del primer pago.')
  if(f.dueBy<f.p.start)return t('The funds would already have to be in your opening balance.','El dinero ya tendría que estar disponible al empezar.')
  return t('To keep the dates as listed, the money needs to be available by ','Para mantener estas fechas, el dinero debe estar disponible a más tardar el ')+fmt(f.dueBy,true)+'.'
}

export function firstGap(u,f) {
  const {t,money,fmt}=u
  if(f.gap&&f.p.reserve){
    const when=fmt(f.days[Math.max(0,f.deep)].date,true)
    return t('Largest gap to reserve on ','Mayor faltante para la reserva el ')+when+'. '+reserveGap(u,f.gap,f.p.reserve)
  }
  if(!f.gap)return f.rows.length?t('Every listed payment clears with the reserve intact.','Todos los pagos dejan la reserva intacta.'):
    t('Add your first bill or paycheck to test your dates.','Agrega tu primer gasto o ingreso para probar las fechas.')
  const first=f.days[f.first],deep=f.days[f.deep]
  const one=first.events.filter(e=>e.flow<0)
  const name=one.length===1?eventTitle(u,f,one[0]):null
  const dateLabel=iso=>fmt(iso,iso.slice(0,4)!==f.p.start.slice(0,4))
  const which=name&&name.length<=26?' ('+name+')':''
  const line=t('You need ','Te faltan ')+money(first.need)+t(' more on ',' el ')+dateLabel(first.date)+which+'.'
  if(deep.index===first.index)return line
  return line+t(' The gap grows to ',' El faltante sube a ')+money(f.gap)+t(' on ',' el ')+dateLabel(deep.date)+'.'
}

export function rejection(u,f,reason) {
  const {t,money}=u
  switch(reason){
    case 'clear':return t('All the listed dates work within this window, assuming the full amounts arrive as entered.','Las fechas funcionan en este intervalo si llegan los montos completos registrados.')
    case 'opening':return t('You are already ','Al empezar ya faltan ')+money(f.startingGap)+t(' below the reserve at the start. Moving a later bill cannot change that.',' para la reserva. Mover un pago posterior no cambia ese saldo.')
    case 'end':return t('After all the listed income and expenses you’re still ','Con todos los ingresos y gastos previstos aún faltan ')+money(f.netGap)+t(' short of the required closing balance. A new date cannot add money.',' para el saldo final requerido. Cambiar fechas no añade dinero.')
    case 'fixed':return t('Every bill is fixed. If a provider lets you request a later payment, edit that bill and enter the limits you can ask about.','Todos los pagos tienen fecha fija. Si puedes pedir otra fecha, edita ese pago e indica los límites que puedes consultar.')
    case 'limit':{
      const {best,witness:w}=remainder(f)
      const small=t('The best possible change to one or two bills still leaves a gap of ','Incluso con el mejor cambio en uno o dos pagos faltan ')+money(best)+'.'
      if(!w)return small+t(' Different dates cannot all be covered by the same two bills.',' Los mismos dos pagos no alcanzan para cubrir todas las fechas.')
      return t('On ','El ')+u.fmt(w.date,true)+t(' you need ',' hacen falta ')+money(w.need)+
        t(' more. Under the limits you set, moving up to two bills can free at most ','. Con tus límites, aplazar hasta dos pagos libera como máximo ')+
        money(w.maximum)+t(' that day. That leaves ',' ese día. Todavía faltan ')+money(best)+t(' uncovered.','.')
    }
    default:throw Error('Unexpected scenario')
  }
}

export function evidenceLine(u,slot,test,kind) {
  const {t,fmt,money}=u
  const trial=kind==='less'?test.less:test.sooner
  const change=kind==='less'
    ? (slot.later===1?t('Leave this payment unchanged','Dejar este pago intacto'):
      t('Delay only ','Aplazar solo ')+money(slot.later-1))
    : t('Pay the rest on ','Completar el pago el ')+fmt(stamp(day(slot.date)-1))
  return change+t(' → short ',' → faltan ')+money(trial.first)+t(' on ',' el ')+fmt(trial.when,true)+'.'
}
