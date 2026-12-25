import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

const assets = new Map(Object.entries({
  '/': ['index.html','text/html'],
  '/style.css':['style.css','text/css'],
  '/demo.js':['demo.js','text/javascript'],
  '/datos.json':['datos.json','application/json']
}).map(([url,[file,type]])=>[url,{type,body:readFileSync(new URL(file,import.meta.url))}]))

import {verify} from './live.mjs'
export function demoServer(check=null){
  let busy=false
  return createServer(async (req,res)=>{
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-store')
    if(req.url==='/verify'){
      const reply=(code,status,proof)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify({status,proof}))
      const host='127.0.0.1:'+req.socket.localPort
      if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||
         req.headers['x-demo']!=='verify'||req.headers['transfer-encoding']||req.headers['content-length']!=='0')
        return reply(403,'denied')
      if(!check||busy) return reply(503,'unavailable')
      busy=true
      try{
        const proof=await check()
        if(!proof || !/^[a-f0-9]{16}$/.test(proof.expected) || proof.expected!==proof.retrieved)
          return reply(409,'mismatch')
        return reply(200,'verified',{expected:proof.expected,retrieved:proof.retrieved})
      }catch{ return reply(503,'unavailable') }
      finally{ busy=false }
    }
    const file=assets.get(req.url)
    if(!file) return res.writeHead(404).end()
    if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end()
    res.writeHead(200,{'Content-Type':file.type+'; charset=utf-8'})
    res.end(file.body)
  })
}
import {pathToFileURL} from 'node:url'
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  demoServer(process.argv.includes('--live')?verify:null).listen(4185,'127.0.0.1',()=>console.log('ContextCon · http://127.0.0.1:4185/'))
}



