export function filed(name,txt,type){
  const file=new Blob([txt],{type:type+';charset=utf-8'})
  const url=URL.createObjectURL(file),a=document.createElement('a')
  a.href=url
  a.download=name
  a.hidden=true
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
}
export function scrollToTop(){
  window.scrollTo({top:0,left:0,behavior:'instant'})
}
