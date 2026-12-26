import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import {classroom,lessonNumbers,questions,workshopScript} from '../src/workshop.js'

test('The separate class problem still matches the planner to the cent',()=>{
  assert.deepEqual(lessonNumbers(),{
    balance:96000,first:22000,peak:30000,now:60000,later:30000,date:'2027-09-09',
    ifApproved:0,oneLess:1,dayBefore:30000,toOctober:232000,needed:134000,oneLessAtEnd:1
  })
  const answer=questions.map(q=>q.choices[q.answer])
  assert.deepEqual(answer[0],['$300','$300'])
  assert.match(answer[1][0],/\$600 on Sep 1, \$300 on Sep 9/)
  assert.match(answer[1][1],/\$600 el 1 de sep., \$300 el 9 de sep./)
  assert.match(answer[2][0],/One cent/)
  assert.match(answer[2][1],/un centavo/)
  const page=classroom()
  assert.equal((page.match(/<legend>/g)||[]).length,3)
  assert.equal((page.match(/<input required/g)||[]).length,9)
  assert.doesNotMatch(page,/undefined|NaN|https?:\/\//)
})

test('Exercise grades all 27 combinations and keeps feedback through language changes',()=>{
  const events={}
  const rows=questions.map(q=>{
    const explanation={hidden:true}
    const choice={value:'0'}
    return {dataset:{answer:String(q.answer)},explanation,choice,
      removeAttribute(){delete this.dataset.match},
      querySelector(sel){return sel===':checked'?choice:explanation}}
  })
  const hook=id=>({addEventListener(type,fn){events[id+type]=fn}})
  const form={...hook(''),querySelectorAll:()=>rows}
  const root={lang:'en'}
  const status={focus(){this.focused=true}}
  const anchor={}
  const document={documentElement:root,getElementById:id=>id==='result'?status:hook(id),
    querySelector:s=>s==='form'?form:anchor}
  vm.runInNewContext(workshopScript,{document,URL,location:{href:'file:///kit/workshop.html?lang=es'}})
  assert.equal(root.lang,'es')
  assert.equal(anchor.href,'index.html?lang=es')
  let wins=0
  for(let i=0;i<27;i++){
    events.change()
    assert.ok(rows.every(r=>r.explanation.hidden))
    for(const [k,r] of rows.entries())r.choice.value=String(Math.floor(i/(3**k))%3)
    const score=rows.reduce((n,r,k)=>n+Number(r.choice.value===String([1,2,0][k])),0)
    let prevented=false
    events.submit({preventDefault(){prevented=true}})
    assert.ok(prevented && status.focused)
    assert.ok(status.textContent.startsWith(score+' de 3'))
    if(status.textContent.startsWith('3 de 3'))wins++
    events.switchclick()
    assert.ok(status.textContent.startsWith(score+' of 3'))
    assert.ok(rows.every(r=>!r.explanation.hidden))
    assert.equal(anchor.href,'index.html')
    events.switchclick()
    events.reset()
    assert.equal(status.textContent,'')
  }
  assert.equal(wins,1)
})
