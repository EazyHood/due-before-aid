import {safe} from './lang.js'
// A small hand-drawn icon set with matching rounded line ends.
const strokes={
  down:'M6 9l6 6 6-6',
  pencil:'M15 5l4 4M5 15 17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L9 19l-6 2Z',
  cross:'M6 6l12 12M6 18 18 6',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  right:'M9 5l7 7-7 7',
  left:'M15 5l-7 7 7 7',
  back:'M20 12H4m7 7-7-7 7-7',
  calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM8 3v4m8-4v4M3 10h18M8 15h2m4 0h2',
  key:'M12.5 8.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM11 12l9 9m-6-6 3-3m1 7 3-3',
  bill:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2ZM9 10h6m-6 4h4',
  income:'M4 6h16v12H4zm5 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM4 10q4 0 4-4m8 12q0-4 4-4',
  balance:'M20 8H5q-2 0-2-2t2-2h12v4M3 6v12q0 2 2 2h15V8m0 4h-5a2 2 0 0 0 0 4h5m-4-2h.1',
  school:'m2 9 10-5 10 5-10 5ZM6 12v5q6 5 12 0v-5m3-2v6',
  book:'M12 6v14Q8 17 3 18V4q5-1 9 2 4-3 9-2v14q-5-1-9 2Z',
  bag:'M5 8h14l2 13H3Zm4 2V6a3 3 0 1 1 6 0v4',
  home:'M2 11 12 3l10 8M5 10v10h5v-6h4v6h5V10',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  plus:'M12 4v16M4 12h16',
  check:'m4 12 5 5L20 6',
  share:'M9 5h10v10M19 5 6 18',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  open:'m4 19-2-14h7l3 3h8v3m-16 8 3-8h15l-3 8H4Z',
  print:'M7 9V3h10v6M7 17H3V9h18v8h-4M7 14v7h10v-7ZM17 11.5h.1',
  menu:'M4 6h16M4 12h16M4 18h16',
  undo:'M8 4l-5 5 5 5M4 9h10q7 0 7 6t-7 6h-4',
  file:'M5 3h9l5 5v13H5Zm9 0v6h5M9 13h6m-6 4h4',
  trash:'M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM11.9 7.8h.2M11 11h1v5m-1 0h2',
  ask:'M3 6q0-2 2-2h14q2 0 2 2v9q0 2-2 2h-9l-6 4v-4q-1 0-1-2ZM8 9h8m-8 4h5',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  split:'M3 12h2c6 0 5-7 11-7h5m-3-3 3 3-3 3M3 12h2c6 0 5 7 11 7h5m-3-3 3 3-3 3',
  save:'M4 3h13l4 4v14H3V3Zm4 0v6h8V3M7 21v-7h10v7',
  refresh:'M20 9a8.5 8.5 0 0 0-15-3l-2 3m0-5v5h5m-4 6a8.5 8.5 0 0 0 15 3l2-3m0 5v-5h-5',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6.5V12l4 2',
  flag:'M5 21V4q3-2 7 0t8 0v10q-4 2-8 0t-7 0'
}
export const icon=(k,sz=20)=>`<svg class="ic" aria-hidden="true" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[k]}"/></svg>`
export const brand=`<svg aria-hidden="true" width="42" height="42" viewBox="0 0 44 44" fill="none" stroke="#293de3" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="5.6" transform="rotate(-38 22 22)"><circle cx="13" cy="22" r="9"/><path d="M22 22h18v9M31 22v6"/></g><path stroke="#f85519" d="M35 26v8m-4-4h8" stroke-width="3"/></svg>`
export const act=(a,txt,cls='sub',before='',after='',extra='')=>`<button type="button" data-do="${a}" class="${cls}" ${extra}>${before?icon(before):''}${txt?'<span>'+safe(txt)+'</span>':''}${after?icon(after):''}</button>`
export const pop=(a,txt,cls='sub',before='',after='',extra='')=>act(a,txt,cls,before,after,'aria-haspopup="dialog" '+extra)
export const symbolButton=(a,label,key,cls='square',extra='')=>act(a,'',cls,key,'',`aria-label="${safe(label)}" title="${safe(label)}" ${extra}`)
export const link=(text,url)=>`<a class="extern" target="_blank" rel="noopener noreferrer" href="${safe(url)}">${safe(text)}${icon('share',15)}</a>`
