import {blank,bill,income,check} from './model.js'

export const ids=['keys','pair','insufficient','ready','buffer','same','campus']
export const lessonIds=['edge','penny']
export const allCases=[...ids,...lessonIds]
export function example(id='keys',lang='en',quote) {
  const t=(a,b)=>lang==='es'?b:a
  const p=blank(t('Move-in week','Semana de mudanza'),'2027-08-25')
  // Examples are invented teaching cases. Calendar values are not provided
  // by a university. The optional sponsor lab supplies annual numbers only.
  const rent=t('September rent','Alquiler de septiembre')
  const book=t('Course books','Libros del curso')
  const deposit=t('Security deposit','Depósito de garantía')
  const food=t('Groceries','Mercado')
  p.opening=98000
  p.refund={amount:140000,early:'2027-08-31',late:'2027-09-08'}
  p.items=[
    bill(1,deposit,'2027-08-28',30000),
    bill(2,rent,'2027-09-01',90000,10,45000),
    bill(3,book,'2027-09-03',8000),
    bill(4,food,'2027-09-12',14000)
  ]
  if(id==='pair'){
    p.name=t('Two due dates','Dos vencimientos')
    p.opening=72000
    p.items=[
      bill(1,t('Moving van','Camión de mudanza'),'2027-08-29',20000),
      bill(2,rent,'2027-09-01',75000,10,44000),
      income(3,t('Paycheck','Pago de trabajo'),'2027-09-02',15000),
      bill(4,t('Lab access','Acceso al laboratorio'),'2027-09-04',40000,10,16000),
      bill(5,food,'2027-09-10',11200)
    ]
    p.refund={amount:96000,early:'2027-09-03',late:'2027-09-08'}
  }else if(id==='insufficient'){
    p.name=t('Still short','El dinero no alcanza')
    p.refund.amount=25000
  }else if(id==='ready'){
    p.name=t('Early refund','Reembolso temprano')
    p.refund.early='2027-08-30'
    p.refund.late='2027-08-31'
  }else if(id==='buffer'){
    p.name=t('Keeping a reserve','Con dinero de reserva')
    p.opening=125000
    p.reserve=24000
    p.items[1].days=5
  }else if(id==='same'){
    p.name=t('Same-day deposit','Llegan el mismo día')
    p.opening=115000
    p.refund={amount:125000,early:'2027-09-01',late:'2027-09-01'}
  }else if(id==='campus'||lessonIds.includes(id)){
    p.name=id==='campus'?t('Annual aid exercise','Ejercicio de ayuda anual'):
      id==='edge'?t('Just enough','Alcanza justo'):t('One cent short','Falta un centavo')
    p.items.push(bill(5,t('October rent','Alquiler de octubre'),'2027-10-01',90000))
    const needed=p.items.reduce((sum,v)=>sum+v.amount,0)-p.opening
    p.refund.amount=id==='campus'?termExample(quote):needed-(id==='penny'?1:0)
  }else if(id!=='keys')throw new Error('Unknown example')
  return check(p)
}
// This intentionally invented case assumes two equal terms. The student
// receives half of annual grant aid remaining after tuition and fees, rounded down
// to the cent. No scholarship restrictions or other campus charges apply
// here. Never use this arithmetic to populate a private plan.
export function termExample(q) {
  if(!q||![q.grants,q.tuition].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Missing annual cost')
  return Math.max(0,Math.floor((q.grants-q.tuition)/2))
}
