import {build} from 'esbuild'
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {brand} from '../src/marks.js'
import {classroom,workshopScript} from '../src/workshop.js'

const base=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=(name)=>fs.readFile(resolve(base,name),'utf8')
const bytes=async(name)=>(await fs.readFile(resolve(base,name))).toString('base64')
const token=txt=>"'sha256-"+createHash('sha256').update(txt,'utf8').digest('base64')+"'"
const fonts=[
  ['Bricolage','@fontsource-variable/bricolage-grotesque','bricolage-grotesque-latin-wght-normal','200 800'],
  ['Public','@fontsource-variable/public-sans','public-sans-latin-wght-normal','100 900'],
  ['Plex','@fontsource/ibm-plex-mono','ibm-plex-mono-latin-500-normal','500']
]
const sheets=[],licenses=[]
for(const [face,dir,name,weight] of fonts){
  const pkg='node_modules/'+dir
  const font=await bytes(pkg+'/files/'+name+'.woff2')
  sheets.push(`@font-face{font-family:${face};font-weight:${weight};font-display:swap;font-style:normal;src:url("data:font/woff2;base64,${font}") format("woff2")}`)
  licenses.push(dir+'\n'+(await read(pkg+'/LICENSE')).replaceAll('\r\n','\n').replaceAll('--','–'))
}
const icon=Buffer.from(brand.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')).toString('base64')
const result=await build({
  absWorkingDir:base,entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',
  target:['chrome112','safari16.4','firefox115'],minify:true,legalComments:'none',charset:'utf8'
})
const script=result.outputFiles[0].text.trimEnd().replace(/<\/script/gi,'<\\/script')
const css=(sheets.join('\n')+'\n'+(await read('src/style.css')).replaceAll('@PROP@','data:image/webp;base64,'+await bytes('src/box.webp'))+'\n'+await read('src/offer.css')).replaceAll('\r\n','\n').trimEnd()
const policy=[
  "default-src 'none'","base-uri 'none'","object-src 'none'","form-action 'none'",
  'script-src '+token(script),'style-src '+token(css),
  'connect-src https://plan.gradbuddy.io/v1/plan',
  'img-src data:','font-src data:'
].join('; ')
const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#faf8f1">
<meta name="referrer" content="no-referrer">
<title>Due Before Aid · Student cash calendar</title>
<meta name="description" content="Check whether rent is due before your student aid arrives. Try a later deposit, find a possible split and test a counteroffer on your own device.">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}">
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<dialog id="dialog" aria-labelledby="heading" aria-modal="true">
  <div class="topline"><h2 id="heading" tabindex="-1"></h2><button type="button" id="close" data-do="dismiss" class="square" aria-label="Close"></button></div>
  <div id="scroll"><div id="content"></div></div>
</dialog>
<input id="import" type="file" accept=".json,application/json" hidden>
<div id="status" role="status"></div>
<div id="announcement" class="offscreen" role="status"></div>
<div id="sheet"></div>
<noscript>Enable JavaScript to calculate the plan on your device. Activa JavaScript para hacer los cálculos en tu dispositivo.</noscript>
<script>${script}</script>
<!-- Original software
${(await read('LICENSE')).replaceAll('\r\n','\n').trimEnd()}
-->
<!-- Font licenses
${licenses.join('\n\n')}
-->
</body>
</html>
`
await fs.mkdir(resolve(base,'docs'),{recursive:true})
await fs.writeFile(resolve(base,'docs/index.html'),html)
console.log('Offline page built,',Buffer.byteLength(html),'bytes')

const sheetCSS=[...sheets,await read('src/workshop.css')].join('\n').replaceAll('\r\n','\n').trimEnd()
const code=workshopScript.replaceAll('\r\n','\n')
const sheetPolicy=policy.replace(token(script),token(code)).replace(token(css),token(sheetCSS))
  .replace('connect-src https://plan.gradbuddy.io/v1/plan',"connect-src 'none'")
const worksheet=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${sheetPolicy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#faf8f1">
<meta name="referrer" content="no-referrer">
<title>Due Before Aid · Class exercise</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}">
<style>${sheetCSS}</style>
</head>
<body>
${classroom().replaceAll('\r\n','\n')}
<script>${code}</script>
${html.slice(html.indexOf('<!-- Original software'))}`
await fs.writeFile(resolve(base,'docs/workshop.html'),worksheet)
console.log('Class exercise built,',Buffer.byteLength(worksheet),'bytes')
