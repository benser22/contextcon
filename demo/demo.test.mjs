import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {demoServer} from './server.mjs'

test('solo se sirven los cuatro recursos de la demo',async t=>{
 const server=demoServer().listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 for(const path of ['/','/datos.json','/style.css','/demo.js']){
   const res=await fetch(url+path)
   assert.equal(res.status,200)
   assert.doesNotMatch(await res.text(),/\b[a-f0-9]{8}-[a-f0-9-]{27}\b|[a-f0-9]{32}|MEKO_TOKEN|results\/|[A-Z]:\\/i)
 }
 for(const path of ['/results/','/.env','/server.mjs','/verificar.mjs','/..%2fresults','/src/api.ts']){
   assert.equal((await fetch(url+path)).status,404)
 }
 assert.equal((await fetch(url+'/',{method:'POST'})).status,405)
})
test('puntuaciones y p95 registrados',async()=>{
 const {default:d}=await import('./datos.json',{with:{type:'json'}})
 for(const [i,key] of ['base','memoria'].entries()){
   const x=d[key]
   assert.equal(x.series.length,9)
   assert.deepEqual([x.series[4][5],x.series[8][5]],i?[100,100]:[88,102000])
   assert.deepEqual(x.http,[i*8,8])
   assert.equal(x.health.filter(Boolean).length,i?4:2)
 }
 assert.deepEqual(d.integracion,{local:[15,15],http:[8,8],extra:[true,true,true]})
})
import {proof} from './live.mjs'
test('filtro exacto con datos sintéticos',()=>{
 const row={id:'example',metadata:{meko_datapack_id:'pack'},agent_id:'demo:contextcon',memory:'ADR-MET-01 v1. test'}
 const check=r=>!!proof([r],'pack','example',row.memory)
 assert.equal(check(row),true)
 for(const field of Object.keys(row))assert.equal(check({...row,[field]:null}),false)
})
test('estados simulados, sin acceso a Docker',async t=>{
 const sample={expected:'1234567890abcdef',retrieved:'1234567890abcdef'}
 for(const [check,status] of [[null,'unavailable'],[()=>({...sample,private:'secret'}),'verified'],[()=>false,'mismatch'],[()=>{throw Error('private')},'unavailable']]){
  const server=demoServer(check).listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const url=origin+'/verify'
  const opts={method:'POST',headers:{origin,'x-demo':'verify'}}
  assert.deepEqual(await (await fetch(url,opts)).json(),status==='verified'?{status,proof:sample}:{status})
  assert.equal((await fetch(url+'?query=x',opts)).status,404)
  assert.equal((await fetch(url,{...opts,body:'x'})).status,403)
  assert.equal((await fetch(url,{...opts,headers:{origin:'https://example.org','x-demo':'verify'}})).status,403)
  assert.equal((await fetch(url)).status,403)
 }
})
test('huellas SHA-256 sobre contenido sintético exacto',async()=>{
 const {createHash}=await import('node:crypto')
 const memory='ADR-MET-01 v1. Prueba sintética'
 const row={memory,id:'test',agent_id:'demo:contextcon',metadata:{meko_datapack_id:'demo'}}
 const expected=createHash('sha256').update(memory).digest('hex').slice(0,16)
 assert.deepEqual(proof([row],'demo','test',memory),{expected,retrieved:expected})
 assert.equal(proof([row],'demo','test',memory+'!'),null)
})
test('modo predeterminado sin consulta externa',async t=>{
 const server=demoServer().listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 const res=await fetch(origin+'/verify',{method:'POST',headers:{origin,'x-demo':'verify'}})
 assert.equal(res.status,503)
 assert.deepEqual(await res.json(),{status:'unavailable'})
 assert.equal((await fetch(origin+'/datos.json')).status,200)
})

