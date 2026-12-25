import {once} from 'node:events'
import {get} from 'node:http'
import {createInstrumentedServer} from './dist/src/api.js'
let now=0,cb
const srv=createInstrumentedServer((req,res)=>cb(res),()=>now).listen(0,'127.0.0.1')
await once(srv,'listening')
const url='http://127.0.0.1:'+srv.address().port
const stream='text/event-stream'
const rows=[[10,200,'application/json'],[20,201,'text/plain'],[20,404,'application/json'],[40,500],[100,200,'application/json'],[60000,200,'Text/Event-Stream; charset=utf-8'],[120000,503,stream],[90000,200,stream],[7]]
try{
 for(const [i,[ms,status,type]] of rows.entries()){
 const started=new Promise(resolve=>cb=resolve)
 const client=get(url+'/fixture',{agent:false})
 client.on('error',()=>{})
 client.on('response',r=>{r.on('error',()=>{});r.resume()})
 const res=await started
 const close=once(res,'close')
 if(status){
 if(i===6){res.setHeader('Content-Type',type);res.writeHead(status)}
 else res.writeHead(status,type?{'Content-Type':type}:{})
 if(i>=5){
 const first=once(client,'response')
 res.write('data: demo\n\n')
 await first
 }
 }
 now+=ms
 if(i>=7)client.destroy()
 else res.end('1')
 await close
 const m=await (await fetch(url+'/metrics')).json()
 console.log(JSON.stringify({step:i+1,...m}))
 }
}finally{srv.close();srv.closeAllConnections()}
