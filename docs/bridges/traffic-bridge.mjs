import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';

const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
const {StreamableHTTPClientTransport}=await import('@modelcontextprotocol/sdk/client/streamableHttp.js');
const binding={pack:process.env.MEKO_DATAPACK_ID};
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(p);const json=p=>JSON.parse(read(p));
const save=(f,v)=>fs.writeFileSync(path.join(process.env.CONTEXTCON_TRACE_DIR,f),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const assert=(x,m='invalid')=>{if(!x)throw Error(m)};
const pipe=process.env.CONTEXTCON_PIPE;
const work=process.env.CONTEXTCON_WORK_DIR;
const files=['context.mjs','opencode.json','report.mjs'];
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha(read(path.join(work,f)))]));
const initial=hashes();
const standard=read('../traffic-r1/TRAFFIC-R1.md').toString().trim();
const memory1=read('../learn-01/lesson.txt').toString();
const memory2=read('../learn-01/review.txt').toString();
const hash=sha(read('../traffic-r1/traffic-fixture.json'));
const query='ContextCon TRAFFIC-R1 offline response reporting convention, Content-Type classification at writeHead committed headers and traffic-fixture artifact';
save('live-start.json',{at:new Date().toISOString(),query,model:'OpenCode Desktop, DeepSeek V4.1 Flash Free',initial,artifactSha256:hash,standardSha256:sha(standard),memorySha256:[sha(memory1),sha(memory2)],scope:'one manual implementation, no causal comparison'});
let acknowledged=false;
process.on('beforeExit',()=>{if(!acknowledged)process.exitCode=1});
const server=createServer(async sock=>{
 server.close();let stage=0,frame,timer=setTimeout(()=>sock.destroy(),45000);
 sock.on('error',()=>sock.destroy());sock.on('close',()=>clearTimeout(timer));
 sock.on('data',async chunk=>{
  try{
   if(stage===0){
    stage=1;assert(chunk.toString()==='READ\n');assert(JSON.stringify(hashes())===JSON.stringify(initial));
    const token=process.env.MEKO_TOKEN;
    const t=new StreamableHTTPClientTransport(new URL('http://127.0.0.1:7777/mcp'),{requestInit:{redirect:'error',headers:{Authorization:'Bearer '+token}}});
    const c=new Client({name:'contextcon-agent-bridge',version:'1'});
    await c.connect(t);
    async function call(name,args){const res=await c.callTool({name,arguments:{datapack_id:binding.pack,agent_id:'opencode-lifecycle',...args}});if(res.isError)throw Error(name+' MCP error');let x=res.structuredContent;if(x&&typeof x.result==='string')x=JSON.parse(x.result);if(!x&&res.content?.length===1&&res.content[0].type==='text')x=JSON.parse(res.content[0].text);assert(x&&!x.error&&!x.detail,name+' incompatible');return x;}
    try{
     const started=Date.now();
     const reader=await call('conversation_create',{title:'ContextCon actual agent report context retrieval'});
     assert(typeof reader.id==='string');
     const ctx=await call('context_search',{conversation_id:reader.id,query,limit:8});
     save('live-context-private.json',ctx);
     const memories=ctx.results.memory.filter(x=>x.memory===memory1||x.memory===memory2);
     assert(memories.length===2&&new Set(memories.map(x=>x.memory)).size===2,'missing memory');
     const knowledge=ctx.results.knowledge_base.filter(x=>x.chunk_text.trim()===standard||x.chunk_text.trim()===('Document: contextcon-TRAFFIC-R1'+String.fromCharCode(10,10)+standard));
     assert(knowledge.length===1,'missing exact standard');
     const selectedHash=knowledge[0].chunk_text.match(/SHA-256 ([a-f0-9]{64})/)?.[1];
     assert(selectedHash===hash,'no linked artifact');
     const art=await call('artifact_get',{conversation_id:reader.id,content_hash:selectedHash});
     save('live-artifact-private.json',art);
     const bytes=Buffer.from(art.content_base64,'base64');assert(art.content_hash===selectedHash&&sha(bytes)===selectedHash,'bad artifact');
     const payload={memory:memories.map(x=>x.memory),knowledge:knowledge[0].chunk_text,artifact:{filename:art.filename,sha256:selectedHash,records:JSON.parse(bytes)}};
     frame=Buffer.from(JSON.stringify(payload)+'\n');assert(frame.length<=16384);
     save('live-trace.json',{at:new Date().toISOString(),agentLabel:'OpenCode lifecycle',operations:['conversation_create','context_search','artifact_get'],memory:memories.map(x=>({sha256:sha(x.memory),score:x.score})),knowledge:{sha256:sha(standard),rawChunkSha256:sha(knowledge[0].chunk_text.trim()),rank:knowledge[0].rank,matchType:knowledge[0].match_type},artifact:{sha256:selectedHash,bytes:bytes.length,verified:true},receivedBytes:frame.length,responseDigest:sha(frame),elapsedMs:Date.now()-started,sourceCounts:{memory:ctx.results.memory.length,knowledge:ctx.results.knowledge_base.length,conversation:ctx.results.conversation.hits?.length??null},traceType:'application-observed sanitized MCP receipts, not a native trace export'});
    }finally{if(t.sessionId)await t.terminateSession().catch(()=>{});await c.close();}
    stage=2;sock.write(frame);
   }else if(stage===2){
    stage=3;assert(chunk.toString()===sha(frame)+'\n');assert(JSON.stringify(hashes())===JSON.stringify(initial));save('live-ack.json',{at:new Date().toISOString(),sha256:sha(frame)});acknowledged=true;sock.end('OK\n');console.log('ACK: three sources verified');
   }else throw Error('unexpected');
  }catch(e){console.error('STOP',e.message);sock.destroy();}
 });
});
setTimeout(()=>{if(server.listening)server.close()},600000).unref();
server.listen(pipe,()=>console.log('READY',work));
