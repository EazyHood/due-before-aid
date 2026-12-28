import {safe,shortName,eventTitle} from './lang.js'
import {pop,icon,act,symbolButton} from './marks.js'
import {day,unit,stamp} from './model.js'
import {clearBy} from './reports.js'

const round=v=>Math.round(v*10)/10
const at=(a,b,t)=>Math.min(b,Math.max(a,t))
function axisText(u,v){
  if(u.money(v).length<=9)return u.money(v)
  const amount=v/unit(u.c)
  const k=Math.abs(amount)>=1e9?[1e9,u.t('B',' mil M')]:Math.abs(amount)>=1e6?[1e6,'M']:[1e3,u.t('K',' mil')]
  const value=(amount/k[0]).toFixed(1).replace(/\.0$/,'').replace('.',u.t('.',',')).replace('-','−')
  return '≈'+value+k[1]
}
function ySteps(f){
  const top=Math.max(f.opening,...f.days.map(d=>d.close),f.p.reserve)
  const low=Math.min(f.low,f.opening,f.p.reserve)
  const size=top-low||Math.max(1,unit(f.p.currency))
  const pad=Math.max(1,size*.11)
  return {top,low,upper:top+pad,lower:low-pad}
}

// A step has two edges per day, one for bills, then one for credits. Each
// constant segment lives at a true balance. SVG axes have compact labels,
// but the exact integer ledger is always available below the graph.
export function graph(u,f,width=675,id='cash',after=false) {
  const {t,fmt,money}=u, {days,p}=f
  const W=Math.round(Math.max(225,width))
  const compact=W<455,H=after?164:compact?191:212
  const {top,low,upper,lower}=ySteps(f)
  const font=compact?11:12
  const labelWidth=s=>s.length*font*.609
  const margin=Math.max(36,...[top,low,p.reserve].map(v=>labelWidth(axisText(u,v))+11))
  const right=14,base=H-27,yTop=8,end=W-right
  const step=(end-margin)/days.length
  const X=i=>round(margin+i*step)
  const Y=v=>round(yTop+(upper-v)*(base-yTop)/(upper-lower))
  const floor=Y(p.reserve)
  let path=`M${margin} ${Y(f.opening)}`
  for(const d of days){
    if(d.bills)path+=`H${X(d.index+.16)}V${Y(d.low)}`
    if(d.credits)path+=`H${X(d.index+.68)}V${Y(d.close)}`
  }
  path+='H'+end
  const pathArea=path+`V${floor}H${margin}Z`
  const texts=[]
  const grids=[]
  const label=(x,y,s,anchor='end',css='axis')=>`<text class="${css}" text-anchor="${anchor}" x="${x}" y="${y}">${safe(s)}</text>`
  const usedY=[]
  for(const v of [p.reserve,top,low,Math.floor((top+p.reserve)/2),Math.floor((low+p.reserve)/2)]){
    const y=Y(v)
    if(usedY.some(old=>Math.abs(old-y)<31))continue
    usedY.push(y)
    grids.push(`<path d="M${margin} ${y}H${end}" class="${v===p.reserve?'level':'gridline'}"/>`)
    texts.push(label(margin-9,y+4,axisText(u,v),'end',v===p.reserve?'axis floor':'axis'))
  }
  const spacing=compact?63:74
  const N=days.length-1
  const usedX=[]
  const dateTick=(i)=>{
    if(i<0||i>N)return
    const s=fmt(days[i].date)
    const x=round(at(margin+6,end-13,X(i+.46)))
    if(usedX.some(v=>Math.abs(x-v)<spacing))return
    usedX.push(x)
    texts.push(label(x,H-5,s,'middle'))
  }
  const idx=p.refund.amount?day(f.arrival)-f.start:-1
  dateTick(0)
  dateTick(N)
  if(f.first>0)dateTick(f.first)
  dateTick(idx)
  const qty=Math.max(1,Math.floor((end-margin)/spacing))
  for(let i=1;i<qty;i++)dateTick(Math.round(i*N/qty))
  const marker=(x,y,color,r=4.6)=>`<circle cx="${x}" cy="${y}" r="${r}" class="marker" fill="${color}"/>`
  let points=marker(margin,Y(f.opening),'var(--blue)',3.5)+marker(end,Y(f.end),'var(--blue)')
  if(f.gap)points+=marker(X(Math.max(0,f.deep)+.41),Y(f.low),'var(--fire)',5.7)
  let arrival=''
  if(idx>=0) {
    const x=X(idx+.68),y=Y(days[idx].close)
    arrival=`<path class="railline" d="M${x} ${base}V${yTop}"/>`+marker(x,y,'var(--teal)',6.1)
  }
  const deepDay=f.days[Math.max(0,f.deep)]
  const desc=t('Balance from ','Saldo del ')+u.span(p.start,days.at(-1).date,true)+
    t('. Starts at ','. Empieza en ')+money(f.opening,'code')+t('. Low of ','. Mínimo de ')+money(f.low)+t(' on ',' el ')+fmt(deepDay.date,true)+
    t('. Ends at ','. Termina en ')+money(f.end)+'. '+(idx>=0?t('Refund on ','Reembolso el ')+fmt(f.arrival,true)+'. ':'')+
    t('See the day-by-day table for the figures.','Consulta la tabla por día para ver las cifras.')
  return `<svg data-chart="${id}" data-margin="${margin}" data-end="${end}" data-base="${base}" data-width="${W}" width="100%" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${safe(desc)}">
    <defs>
      <pattern id="${id}stripes" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1 1-1M0 7 7 0M6 8 8 6" stroke="var(--fire)" stroke-width="1.35" opacity=".54"/></pattern>
      <linearGradient id="${id}wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".155"/><stop offset="1" stop-color="var(--blue)" stop-opacity=".014"/></linearGradient>
      <clipPath id="${id}neg"><rect x="0" width="${W}" y="${floor+1.4}" height="${base-floor}"/></clipPath>
    </defs>
    <g class="ticks" font-size="${font}">${grids.join('')}${texts.join('')}</g>
    <path d="${pathArea}" fill="url(#${id}wash)"/>
    <path d="${pathArea}" fill="var(--pink)" clip-path="url(#${id}neg)"/>
    <path d="${pathArea}" fill="url(#${id}stripes)" clip-path="url(#${id}neg)"/>
    <path d="${path}" class="stroke" stroke="var(--blue)"/>
    <path d="${path}" class="stroke" stroke="var(--fire)" clip-path="url(#${id}neg)"/>
    ${points}${arrival}
    <path class="trace" d="M0 4V${base}" visibility="hidden"/>
  </svg>`
}
export function dateSlider(u,f,curve){
  const {t,fmt,money}=u
  const r=f.p.refund,span=day(r.late)-day(r.early),now=day(f.arrival)-day(r.early)
  if(!r.amount)return `<div class="single-date">${icon('calendar')}${t('No refund in this plan.','Sin reembolso en este plan.')} ${pop('refund',t('Add one','Agregar uno'),'text')}</div>`
  if(!span)return `<div class="single-date">${icon('calendar')}${t('One arrival date','Fecha de llegada')} ${pop('refund',fmt(f.arrival,true),'text','', 'pencil')}</div>`
  const label=t('Money available on','Dinero disponible el')
  const crossYear=r.early.slice(0,4)!==r.late.slice(0,4)
  const text=fmt(f.arrival,true)+', '+(f.gap?t('short by ','faltan ')+money(f.gap)+(f.p.reserve?t(' to protect the reserve',' para la reserva'):''):t('no gap','sin faltante'))
  return `<div class="range">
    <div class="slider-date"><label for="dates">${label}</label><span id="pick">${fmt(f.arrival,true)}</span></div>
    <div class="runway">
      ${symbolButton('earlier',t('One day earlier','Un día antes'),'left','nudge',now?'':'aria-disabled="true"')}
      <div class="r-track">
        <input id="dates" type="range" min="0" max="${span}" value="${now}" step="1" aria-valuetext="${text}">
        <div class="caps" aria-hidden="true"><span>${fmt(r.early,crossYear)}</span><span>${fmt(r.late,crossYear)}</span></div>
      </div>
      ${symbolButton('later',t('One day later','Un día después'),'right','nudge',now===span?'aria-disabled="true"':'')}
    </div>
  </div>`
}
export function key(u,f){
  const {t}=u
  return `<ul class="legend">
    <li><i class="inkline"></i>${t('Balance','Saldo')}</li>
    ${f.gap?`<li><i class="hash"></i>${f.p.reserve?t('Below reserve','Bajo la reserva'):t('Shortfall','Faltante')}</li>`:''}
    ${f.p.refund.amount?`<li><i class="kdot"></i>${t('Refund','Reembolso')}</li>`:''}
  </ul>`
}
export function dayBubble(u,f,i){
  const d=f.days[i],{t,money,fmt}=u
  return `<div class="bubble-top">${fmt(d.date,true)}${d.refund?' · '+u.kind('refund'):''}</div>
    <div>${t('Low','Mínimo')}<b>${money(d.low)}</b></div>
    <div>${t('Close','Cierre')}<b>${money(d.close)}</b></div>
    ${d.need?`<div class="need">${t('Gap','Faltante')}<b>${money(d.need)}</b></div>`:''}`
}
export function chartShell(u,f,curve){
  const {t}=u
  return `<section id="chartcard" aria-labelledby="chart-title">
    <div class="lineup"><h2 id="chart-title">${t('Daily balance','Saldo diario')}</h2>${pop('daily',t('Day by day','Día por día'),'text','calendar','right')}</div>
    <div id="scenario">${dateSlider(u,f,curve)}</div>
    <div class="graph"><div id="ink">${graph(u,f)}</div><aside class="tip" hidden></aside></div>
    <div id="undergraph">${chartFoot(u,f)}</div>
  </section>`
}
export function chartFoot(u,f){
  const {t}=u
  return `<div class="legendline">${key(u,f)}<span class="timezone">${t('Bills first each day','Pagos antes de ingresos')}</span></div>
    <div class="cutoff">${icon('time',18)}<span>${safe(clearBy(u,f))}</span></div>`
}
