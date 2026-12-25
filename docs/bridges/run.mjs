import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sha, check } from './common.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [mode, target, traceTarget, bindingFile] = process.argv.slice(2);
check(['control','adr','meko','repair','traffic'].includes(mode) && target && traceTarget,
  'Usage: node run.mjs control|adr|meko|repair|traffic NEW_WORK_DIR NEW_PRIVATE_TRACE_DIR [PRIVATE_BINDING_JSON]');
const work = path.resolve(target), traces = path.resolve(traceTarget);
const contains = (a,b) => { const r=path.relative(a,b); return r==='' || (!r.startsWith('..'+path.sep) && r!=='..' && !path.isAbsolute(r)); };
check(!contains(work,traces) && !contains(traces,work), 'Trace and agent directories must be separate');
check(!fs.existsSync(work) && !fs.existsSync(traces), 'Use two new directories; refusing to overwrite');
if(mode==='meko'||mode==='repair') check(bindingFile && process.env.CONTEXTCON_CONTAINER,'Private binding JSON and CONTEXTCON_CONTAINER required');
if(mode==='traffic') check(process.env.MEKO_TOKEN && process.env.MEKO_DATAPACK_ID,'Local MEKO_TOKEN and MEKO_DATAPACK_ID required');
const traffic = mode==='traffic';
const pipe = process.platform==='win32' ? '\\\\.\\pipe\\contextcon-'+randomUUID() : path.join(os.tmpdir(),'contextcon-'+randomUUID()+'.sock');
process.env.CONTEXTCON_PIPE=pipe;
const task = traffic?'report.mjs':'server.mjs';
const base = traffic?'../traffic-r1/baseline-report.mjs':mode==='repair'?'../learn-01/meko/server.mjs':'../learn-01/baseline/server.mjs';
const config = traffic?'traffic-opencode.example.json':'learn-opencode.example.json';
const client = traffic?'traffic-context.mjs':'learn-context.mjs';
fs.mkdirSync(work);fs.mkdirSync(traces);
fs.copyFileSync(path.join(here,base),path.join(work,task));
fs.copyFileSync(path.join(here,config),path.join(work,'opencode.json'));
fs.writeFileSync(path.join(work,'context.mjs'),
  'process.env.CONTEXTCON_PIPE = '+JSON.stringify(pipe)+';\n'+fs.readFileSync(path.join(here,client),'utf8'));
const files = ['context.mjs','opencode.json',task];
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(work,f)))]));
const before=hashes();
const record=(name,value)=>fs.writeFileSync(path.join(traces,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const prompt=path.join(here,traffic?'../traffic-r1/prompt.txt':mode==='repair'?'../learn-01/repair-prompt.txt':'../learn-01/prompt.txt');
const ready=()=>{console.log('READY',work);console.log('Open a NEW OpenCode session on this folder; use the prompt below. Run one query only.');console.log(fs.readFileSync(prompt,'utf8'));};
record('run-start.json',{mode,at:new Date().toISOString(),initial:before,promptSha256:sha(fs.readFileSync(prompt)),scope:'fresh run; not historical evidence'});
if(traffic){
  const child=spawn(process.execPath,[path.join(here,'traffic-bridge.mjs')],{
    cwd:here,env:{...process.env,CONTEXTCON_WORK_DIR:work,CONTEXTCON_TRACE_DIR:traces},stdio:['ignore','pipe','inherit'],windowsHide:true
  });
  child.stdout.setEncoding('utf8');
  let output='',offered=false;
  child.stdout.on('data',data=>{output+=data;process.stdout.write(data);if(!offered&&output.includes('READY ')){offered=true;ready();}});
  const code=await new Promise((ok,fail)=>{child.on('error',fail);child.on('exit',ok);});
  check(code===0 && fs.existsSync(path.join(traces,'live-ack.json')),'Traffic bridge stopped without verified acknowledgement');
}else{
  const {resolve,serve,query}=await import('./learn-bridge.mjs');
  const lesson=mode==='repair'?'../learn-01/review.txt':'../learn-01/lesson.txt';
  const digest=sha(fs.readFileSync(path.join(here,lesson)));
  const binding=bindingFile?JSON.parse(fs.readFileSync(path.resolve(bindingFile),'utf8')):null;
  const arm=mode==='repair'?'meko':mode;
  const receipt=await serve(()=>{check(JSON.stringify(hashes())===JSON.stringify(before),'Workspace changed before retrieval');return resolve(arm,lesson,digest,binding,mode==='repair'?(b=>query(b,'LEARN-01 review R1 Node getHeader writeHead')):query);},ready,600000);
  record('ack.json',receipt);
}
console.log('Verified client acknowledgement. Allow the agent to finish its first implementation; keep the trace private.');
