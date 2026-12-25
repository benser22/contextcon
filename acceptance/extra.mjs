import {once} from 'node:events'
import {createInstrumentedServer} from '../dist/src/api.js'
const sse='text/event-stream'
for(const kind of ['remove','array','override']){
 const srv=createInstrumentedServer((q,r)=>{
 if(kind==='remove'){r.setHeader('Content-Type',sse);r.removeHeader('Content-Type')}
 if(kind==='array')r.writeHead(200,['Content-Type',sse])
 if(kind==='override'){r.setHeader('Content-Type',sse);r.writeHead(200,{'Content-Type':'text/plain'})}
 r.end('data: demo\n\n')
 }).listen(0,'127.0.0.1')
 await once(srv,'listening')
 try{
 const url='http://127.0.0.1:'+srv.address().port
 const res=await fetch(url+'/demo')
 await res.text()
 const wire=res.headers.get('content-type'),expected=wire===sse?0:1
 const {samples}=await (await fetch(url+'/metrics')).json()
 console.log(JSON.stringify({kind,wire,expected,samples,ok:expected===samples}))
 if(samples!==expected)process.exitCode=1
 }finally{srv.close();srv.closeAllConnections()}
}

