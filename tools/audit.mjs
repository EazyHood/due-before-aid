// Release guard. Run after building. Never call the network from a test.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,readdir} from 'node:fs/promises'
import {restore} from '../src/archive.js'
import {example} from '../src/examples.js'
import {forecast,arrivalCurve} from '../src/calendar.js'
import {solve,describe,remainder} from '../src/split.js'
import {snapshot,endpoint} from '../src/gradbuddy.js'

const base=new URL('../',import.meta.url)
const read=file=>readFile(new URL(file,base),'utf8')
const digest=(data,encoding='hex')=>createHash('sha256').update(data).digest(encoding)
const html=await read('docs/index.html')
const block=(tag,doc=html)=>{
  const list=Array.from(doc.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`,'g')))
  assert.equal(list.length,1,tag)
  return list[0][1]
}
const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]?.split('; ')
assert.ok(policy)
for(const tag of ['style','script'])assert.ok(policy.includes(tag+"-src 'sha256-"+digest(block(tag),'base64')+"'"))
for(const directive of ["default-src 'none'",'connect-src '+endpoint,"form-action 'none'","base-uri 'none'","object-src 'none'","img-src data:","font-src data:"])assert.ok(policy.includes(directive),directive)
assert.equal(policy.length,9)
assert.equal((block('style').match(/data:font\/woff2;base64,/g)||[]).length,3)
assert.equal((block('style').match(/data:image\/webp;base64,/g)||[]).length,1)
assert.ok(!block('style').includes('@PROP@'))
assert.ok(!/(?:@import|url\(["']?https?:)/i.test(block('style')))
assert.ok(html.includes((await read('LICENSE')).trimEnd().replaceAll('\r\n','\n')))
assert.equal((html.match(/SIL OPEN FONT LICENSE/gi)||[]).length>=3,true)
assert.doesNotMatch(html,/<script[^>]+src=|<(iframe|embed|object)\b|<link [^>]+href="https?:|\/undergrad-planner\?plan=|127\.0\.0\.1|localhost/i)
assert.doesNotMatch(block('script'),/\b(?:localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|serviceWorker)\b/)
assert.equal((block('script').match(/\bfetch\(/g)||[]).length,1)
assert.ok(Buffer.byteLength(html)<700*1024)
const files=(await readdir(new URL('examples/',base))).filter(n=>n.endsWith('.json')).sort()
assert.deepEqual(files,['campus.json','mudanza.json','pair.json'])
for(const [id,file,lang] of [['campus','campus.json','en'],['keys','mudanza.json','es'],['pair','pair.json','en']]){
  const sample=restore(await read('examples/'+file))
  assert.equal(sample.exampleId,id)
  assert.deepEqual(sample.p,example(id,lang,snapshot))
  const f=forecast(sample.p)
  const {best}=solve(f)
  assert.ok(best)
  assert.equal(describe(f,best).adjusted.gap,0)
  assert.equal(remainder(f).best,0)
  for(const dot of arrivalCurve(sample.p))assert.equal(forecast(sample.p,dot.date,best).gap,0)
}
console.log('Verified inline hashes, embedded assets, allowed connection, release size and three portable examples.')
console.log('docs/index.html SHA-256',digest(html))
const sheet=await read('docs/workshop.html')
const sheetCSP=sheet.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]?.split('; ')
assert.ok(sheetCSP?.includes("connect-src 'none'"))
for(const tag of ['style','script'])assert.ok(sheetCSP.includes(tag+"-src 'sha256-"+digest(block(tag,sheet),'base64')+"'"))
assert.doesNotMatch(block('script',sheet),/\b(?:fetch|localStorage|sessionStorage|indexedDB|sendBeacon|WebSocket)\b/)
assert.equal(sheet.slice(sheet.indexOf('<!-- Original software')),html.slice(html.indexOf('<!-- Original software')))
assert.equal((sheet.match(/<fieldset/g)||[]).length,3)
assert.equal((sheet.match(/type="radio"/g)||[]).length,9)
assert.ok(Buffer.byteLength(sheet)<250*1024)
console.log('docs/workshop.html SHA-256',digest(sheet))
