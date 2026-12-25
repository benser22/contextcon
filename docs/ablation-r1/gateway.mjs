import {createServer} from 'node:http';
import {randomUUID,createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';

const [work,trace]=process.argv.slice(2).map(x=>path.resolve(x));
const here=path.dirname(fileURLToPath(import.meta.url));
const pack=process.env.MEKO_DATAPACK_ID,token=process.env.MEKO_TOKEN;
delete process.env.MEKO_TOKEN;
const check=(x,msg='Invalid request')=>{if(!x)throw Error(msg)};
const sha=x=>createHash('sha256').update(x).digest('hex');
check(pack&&token&&work&&trace&&work!==trace,'Own synthetic datapack and separate fresh directories required');
check(!fs.existsSync(work)&&!fs.existsSync(trace),'New directories required');
const relative=path.relative(work,trace);check(relative.startsWith('..'+path.sep)||path.isAbsolute(relative),'Trace must be outside work');
fs.mkdirSync(work);fs.mkdirSync(trace);
fs.copyFileSync(path.join(here,'../traffic-r1/baseline-report.mjs'),path.join(work,'report.mjs'));
const config=JSON.parse(fs.readFileSync(path.join(here,'../bridges/traffic-opencode.example.json')));
for(const p of [config.permission, config.agent.build.permission]){
  delete p.read['context.mjs'];delete p.bash;
  p.meko_context_search='ask';p.meko_artifact_get='ask';
}
const suffix='/mcp/'+randomUUID();
const agent='opencode:contextcon-ablation-r1';
const transport=new StreamableHTTPClientTransport(new URL('http://127.0.0.1:7777/mcp'),{requestInit:{redirect:'error',headers:{Authorization:'Bearer '+token}}});
const client=new Client({name:'contextcon-mcp-gateway',version:'1'});
await client.connect(transport);
async function call(name,args){
 const r=await client.callTool({name,arguments:{datapack_id:pack,agent_id:agent,...args}});
 check(!r.isError,'Meko rejected '+name);
 let x=r.structuredContent;
 if(x&&typeof x.result==='string')x=JSON.parse(x.result);
 if(!x&&r.content?.length===1&&r.content[0].type==='text')x=JSON.parse(r.content[0].text);
 check(x&&!x.error&&!x.detail,'Unexpected Meko response');
 return x;
}
const run=randomUUID();
const conv=await call('conversation_create',{session_id:run,title:'ContextCon ablation agent-chosen retrieval'});
check(typeof conv.id==='string','No native conversation');
const events=[],knownHashes=new Set();
let searches=0,artifacts=0,busy=false;
const initial=sha(fs.readFileSync(path.join(work,'report.mjs')));
const save=(name,v)=>fs.writeFileSync(path.join(trace,name),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
save('binding-private.json',{conversationId:conv.id,datapackId:pack,run});
const toolSchema=[
 {name:'context_search',description:'Search your team synthetic Meko memories and indexed knowledge. Choose your own natural-language query. Returns actual memory and knowledge excerpts, including artifact references when found.',inputSchema:{type:'object',properties:{query:{type:'string',minLength:3,maxLength:500}},required:['query'],additionalProperties:false}},
 {name:'artifact_get',description:'Read a Meko artifact by a SHA-256 hash referenced in an earlier search result. Returns verified artifact records, not a local file.',inputSchema:{type:'object',properties:{content_hash:{type:'string',pattern:'^[a-f0-9]{64}$'}},required:['content_hash'],additionalProperties:false}}
];
async function log(name,args,result){
 const output=JSON.stringify(result);
 const e={index:events.length+1,at:new Date().toISOString(),tool:name,arguments:args,responseSha256:sha(output),responseBytes:Buffer.byteLength(output),result};
 events.push(e);save('call-'+e.index+'.json',e);
 // Record observed tool calls as application-authored native Meko conversation messages, not model reasoning.
 await call('conversation_add_message',{conversation_id:conv.id,seed:run+'-'+e.index,input:JSON.stringify({tool:name,arguments:args}),output:JSON.stringify({responseSha256:e.responseSha256,responseBytes:e.responseBytes}),plan:[],metadata:JSON.stringify({kind:'observed_mcp_call',tool:name,index:e.index})});
 const native=await call('conversation_get',{conversation_id:conv.id,include_messages:true,limit:20});
 save('native-readback-'+e.index+'-private.json',native);
 console.log('VERIFIED CALL',name,e.index,e.responseSha256);
}
function makeServer(){
 const s=new Server({name:'ContextCon scoped Meko',version:'1'},{capabilities:{tools:{}}});
 s.setRequestHandler(ListToolsRequestSchema,async()=>({tools:toolSchema}));
 s.setRequestHandler(CallToolRequestSchema,async req=>{
  if(busy)return {isError:true,content:[{type:'text',text:'Concurrent tool calls are not allowed; retry serially.'}]};
  busy=true;
  try{
   check(sha(fs.readFileSync(path.join(work,'report.mjs')))===initial,'Retrieve context before editing');
   const a=req.params.arguments??{},name=req.params.name;
   let result;
   if(name==='context_search'){
    check(Object.keys(a).length===1&&typeof a.query==='string'&&a.query.length>=3&&a.query.length<=500&&searches<3,'Invalid query or search limit');searches++;
    const x=await call('context_search',{conversation_id:conv.id,query:a.query,limit:3});
    const memory=(x.results?.memory??[]).map(y=>({text:y.memory,score:y.score}));
    const knowledge=(x.results?.knowledge_base??[]).map(y=>({text:y.chunk_text,rank:y.rank,matchType:y.match_type}));
    for(const k of knowledge)for(const m of k.text.matchAll(/\b[a-f0-9]{64}\b/g))knownHashes.add(m[0]);
    result={memory,knowledge};
   }else if(name==='artifact_get'){
    check(Object.keys(a).length===1&&knownHashes.has(a.content_hash)&&artifacts<2,'Artifact must be referenced by retrieved knowledge; limit 2');artifacts++;
    const x=await call('artifact_get',{conversation_id:conv.id,content_hash:a.content_hash});
    const data=Buffer.from(x.content_base64,'base64');
    check(x.content_hash===a.content_hash&&sha(data)===a.content_hash&&data.length<=16384,'Artifact failed verification');
    result={filename:x.filename,sha256:a.content_hash,records:JSON.parse(data)};
   }else throw Error('Tool denied');
   await log(name,a,result);
   return {content:[{type:'text',text:JSON.stringify(result)}]};
  }catch(e){return {isError:true,content:[{type:'text',text:'Request stopped: '+e.message}]};}
  finally{busy=false;}
 });
 return s;
}
const http=createServer(async(req,res)=>{
 if(req.url!==suffix||req.method!=='POST'){res.writeHead(404);res.end();return;}
 const s=makeServer(), t=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 try{await s.connect(t);await t.handleRequest(req,res);}catch{if(!res.headersSent)res.writeHead(500);res.end();}
 finally{await t.close();await s.close();}
});
http.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+http.address().port+suffix;
 // OpenCode 1.3.3 uses the project-level direct mcp map.
 config.mcp={meko:{type:'remote',url,enabled:true,oauth:false}};
 fs.writeFileSync(path.join(work,'opencode.json'),JSON.stringify(config,null,2)+'\n',{flag:'wx'});
 console.log('READY',work);
});
async function stop(){http.close();if(transport.sessionId)await transport.terminateSession().catch(()=>{});await client.close();process.exit(0)}
setTimeout(stop,900000).unref();
process.on('SIGINT',stop);
