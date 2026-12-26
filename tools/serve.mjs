// Convenience server for the built artifact. Never expose source files, plan
// files, folders or uploads. A normal file browser can open the HTML too.
import http from 'node:http'
import {readFile} from 'node:fs/promises'
const port=Number(process.argv[2]||4879)
const server=http.createServer(async (req,res)=>{
  const pathname=req.url.split('?')[0]
  const exercise=pathname==='/workshop.html'||pathname==='/due-before-aid/workshop.html'
  if((!exercise&&!['/','/index.html','/due-before-aid/','/due-before-aid/index.html'].includes(pathname))||
      !['HEAD','GET'].includes(req.method)){
    res.writeHead(404)
    return res.end()
  }
  try {
    const data=await readFile(new URL(exercise?'../docs/workshop.html':'../docs/index.html',import.meta.url))
    res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Length':data.byteLength})
    res.end(req.method==='GET'?data:undefined)
  }catch{
    res.writeHead(503,{'Content-Type':'text/plain'})
    res.end('Run npm run build first.')
  }
})
server.listen(port,'127.0.0.1',()=>console.log('Due Before Aid at http://127.0.0.1:'+port+'/'))
