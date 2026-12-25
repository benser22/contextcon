import test from 'node:test'
import assert from 'node:assert/strict'
import {get} from 'node:http'
import {once} from 'node:events'
import {createInstrumentedServer as factory} from '../dist/src/api.js'
const keys=['requests','errors','cancelled','samples','p50Ms','p95Ms']
async function read(url,query=''){
 const r=await fetch(url+'/metrics'+query,{signal:AbortSignal.timeout(2000)})
 assert.equal(r.status,200)
 assert.equal(r.headers.get('content-type')?.split(';')[0],'application/json')
 const data=await r.json()
 assert.deepEqual(Object.keys(data).sort(),[...keys].sort())
 return keys.map(k=>data[k])
}
const sse='text/event-stream'
async function setup(t){
 let now=0, pending
 const srv=factory((req,res)=>pending(res),()=>now)
 srv.listen(0,'127.0.0.1')
 await once(srv,'listening')
 t.after(()=>{srv.close();srv.closeAllConnections()})
 const url='http://127.0.0.1:'+srv.address().port
 async function begin(status=200,type='application/json',mode='direct',path='/item'){
   let release
   const started=new Promise(resolve=>release=resolve)
   pending=res=>release(res)
   const client=get(url+path,{agent:false,headers:{Accept:sse}})
   client.on('error',()=>{})
   client.on('response',r=>{r.on('error',()=>{});r.resume()})
   t.after(()=>client.destroy())
   const res=await started
   const closed=once(res,'close')
   if(mode!=='early'){
     if(mode==='set'&&type)res.setHeader('Content-Type',type)
     res.writeHead(status,type&&mode!=='set'?{'Content-Type':type}:{})
     if(type?.toLowerCase().startsWith(sse)){
       const first=once(client,'response')
       res.write('data: demo\n\n')
       await first
     }
   }
   return async ms=>{
     now+=ms
     if(mode==='cut'||mode==='early')client.destroy()
     else res.end('1')
     await closed
   }
 }
 return {begin,run:async(ms,...args)=>await (await begin(...args))(ms),check:async(...a)=>assert.deepEqual(await read(url),a)}
}
const group=(n,fn)=>test('G'+n,{timeout:10000},fn)
group(1,async()=>{

 const u='http://127.0.0.1:3000'
 const zero=[0,0,0,0,null,null]
 assert.deepEqual(await read(u),zero)
 for(let i=0;i<2;i++)assert.deepEqual(await read(u,'?q=1'),zero)
 const r=await fetch(u+'/metrics',{method:'POST'})
 assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'GET')
 assert.deepEqual(await read(u),zero)
 assert.equal((await fetch(u+'/tasks')).status,200)
 assert.equal((await fetch(u+'/unknown')).status,404)
 assert.deepEqual((await read(u)).slice(0,4),[2,1,0,2])
})
async function normal(x){
 for(const args of [[10],[20,201,'text/plain'],[20,404],[40,500,null],[100]])await x.run(...args)
}
async function streams(x){
 await x.run(60000,200,'Text/Event-Stream; charset=utf-8')
 await x.run(120000,503,sse,'set')
}
group(2,async t=>{
 const x=await setup(t);await normal(x);await x.check(5,2,0,5,20,100)
 const y=await setup(t);await y.run(2,399);await y.run(5,400);await y.check(2,1,0,2,2,5)
})
group(3,async t=>{
 const x=await setup(t);await normal(x);await streams(x);await x.check(7,3,0,5,20,100)
 const y=await setup(t);await streams(y);await y.check(2,1,0,0,null,null)
})
group(4,async t=>{
 const x=await setup(t);await normal(x);await streams(x)
 await x.run(90000,200,sse,'cut');await x.run(7,200,null,'early')
 await x.check(9,3,2,5,20,100)
 await x.run(9,503,sse,'cut');await x.check(10,3,3,5,20,100)
})
group(5,async t=>{
 const x=await setup(t)
 await x.run(1,200,sse);await x.run(60000,200,'application/json','direct','/events')
 await x.run(2,200,sse+'-extra');await x.run(3,200,null)
 await x.run(4,200,' TEXT/EVENT-STREAM ; charset=utf-8','set')
 await x.check(5,0,0,3,3,60000)
})
group(6,async t=>{
 const x=await setup(t);await x.run(0.9);await x.check(1,0,0,1,0,0)
 const y=await setup(t);await y.check(0,0,0,0,null,null)
 for(let i=1;i<=20;i++)await y.run(i)
 await y.check(20,0,0,20,10,19)
 const z=await setup(t);for(const n of [2,2,2,9])await z.run(n)
 await z.check(4,0,0,4,2,9)
})
group(7,async t=>{
 for(const up of [true,false]){
 const x=await setup(t)
 for(let i=1;i<=101;i++){
   await x.run(up?i:102-i)
   if(i===100)await x.check(100,0,0,100,up?50:51,up?95:96)
 }
 const p=up?[51,96]:[50,95]
 await x.check(101,0,0,100,...p)
 await x.run(20,200,sse);await x.run(20,200,sse,'cut')
 await x.check(103,0,1,100,...p)
 }
})
group(8,async t=>{
 const x=await setup(t),y=await setup(t)
 const finish=await x.begin(200,sse);await x.run(12)
 await x.check(1,0,0,1,12,12);await finish(90);await x.check(2,0,0,1,12,12)
 await y.check(0,0,0,0,null,null)
 const one=await y.begin();await y.run(4);await one(6);await y.check(2,0,0,2,4,10)
 await x.check(2,0,0,1,12,12)
})

