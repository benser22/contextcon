import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const here=path.dirname(fileURLToPath(import.meta.url)),args=process.argv.slice(2);
const record=JSON.parse(fs.readFileSync(path.join(here,'evidence/recorded.json')));
const lesson=fs.readFileSync(path.join(here,'evidence/lesson.txt'),'utf8');
const hash=x=>createHash('sha256').update(x).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const container=args.includes('--container')?args[args.indexOf('--container')+1]:process.env.CONTEXTCON_CONTAINER;
const start=performance.now(),say=(s)=>console.log(s);
say('CONTEXTCON / One memory, every coding agent');
say('LIVE EVIDENCE REPLAY - frozen agent outputs, fresh test execution');
check(hash(lesson)===record.lessonSha256,'Lesson hash mismatch');
say('\n1. Problem: a report failed flat HTTP header classification (7/8).');
say('2. Reviewer identified the cause and generated a reusable lesson.');
say('   SHA-256: '+record.lessonSha256.slice(0,16));
say('3. Separate coding session chose its own MCP queries:');
for(const [i,c] of record.calls.entries())say('   '+(i+1)+'. '+c.query+' => '+(c.lessonRetrieved?'EXACT LESSON':'NO EXACT LESSON'));
say('4. Re-run the original evaluator on both first submissions:');
const replay=execFileSync(process.execPath,[path.join(here,'replay.mjs')],{encoding:'utf8',windowsHide:true,timeout:30000});
say(replay.trim());
if(container){
 check(/^[a-zA-Z0-9_.-]+$/.test(container),'Invalid local container');
 const token=execFileSync('docker',['exec',container,'meko','token'],{encoding:'utf8',windowsHide:true,timeout:15000}).trim();
 const t=new StreamableHTTPClientTransport(new URL('http://127.0.0.1:7777/mcp'),{requestInit:{redirect:'error',headers:{Authorization:'Bearer '+token}}});
 const c=new Client({name:'contextcon-live-evidence-demo',version:'1'});await c.connect(t);
 async function call(name,a){const r=await c.callTool({name,arguments:a});check(!r.isError,'Meko error: '+name);let x=r.structuredContent;if(x&&typeof x.result==='string')x=JSON.parse(x.result);if(!x&&r.content?.length===1&&r.content[0].type==='text')x=JSON.parse(r.content[0].text);check(x&&!x.error&&!x.detail,'Invalid response');return x}
 try{
  say('\n5. LIVE: put the exact recorded lesson into a fresh synthetic datapack.');
  const id=randomUUID(),p=JSON.parse(execFileSync('docker',['exec',container,'meko-cli','create_datapack','ContextCon-DEMO-'+id,'--json'],{encoding:'utf8',windowsHide:true,timeout:30000}).trim());
  const pack=p.id??p.datapack_id??p.datapack?.id;check(typeof pack==='string','Fresh datapack not confirmed');
  const writer={datapack_id:pack,agent_id:'contextcon-demo-reviewer'},reader={datapack_id:pack,agent_id:'contextcon-demo-reader'};
  const w=await call('conversation_create',{...writer,session_id:id+'-w',title:'Live recorded lesson demo'});
  const r=await call('conversation_create',{...reader,session_id:id+'-r',title:'Live recorded query demo'});
  check(w.id&&r.id&&w.id!==r.id,'Separate conversations required');
  await call('memory_add',{...writer,conversation_id:w.id,text:lesson});
  const query=record.calls.find(x=>x.lessonRetrieved).query;
  const got=await call('context_search',{...reader,conversation_id:r.id,query,limit:8});
  check((got.results?.memory??[]).some(x=>x.memory===lesson),'Exact lesson was not retrieved');
  say('   LIVE MCP: exact review lesson retrieved from another conversation.');
  say('   Hash matches: '+hash(lesson).slice(0,16)+'...');
 }finally{if(t.sessionId)await t.terminateSession().catch(()=>{});await c.close()}
}else say('\n5. Offline today: no new Meko calls. Add --container to test live.');
say('\nRESULT: 7/8 -> 8/8 regenerated from actual frozen agent source.');
say('Manual prompt submission in the recorded run. No new model inference or general causal claim.');
say('Completed in '+((performance.now()-start)/1000).toFixed(2)+' seconds.');

