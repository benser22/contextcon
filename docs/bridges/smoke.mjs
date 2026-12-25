import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {sha} from './common.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'contextcon-bridge-smoke-'));
for(const mode of ['control','adr']){
 const work=join(dir,mode+'-work'),trace=join(dir,mode+'-trace');
 const p=spawn(process.execPath,[join(here,'run.mjs'),mode,work,trace],{stdio:['ignore','pipe','pipe'],windowsHide:true});
 let output='',errors='';
 p.stderr.on('data',s=>errors+=s);
 const closed=new Promise((resolve,reject)=>{p.on('error',reject);p.on('exit',resolve)});
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Bridge startup timeout')),10000);
   p.stdout.on('data',s=>{output+=s;if(output.includes('READY ')){clearTimeout(timer);resolve()}});
   closed.then(code=>{clearTimeout(timer);reject(Error('Bridge exited '+code+' '+errors))},reject);
  });
  const bytes=execFileSync(process.execPath,['context.mjs'],{cwd:work,timeout:30000,windowsHide:true});
  assert.equal(bytes.length,512);
  assert.deepEqual(JSON.parse(bytes),mode==='control'?[]:[readFileSync(join(here,'../learn-01/lesson.txt'),'utf8')]);
  assert.equal(await closed,0,errors);
  const receipt=JSON.parse(readFileSync(join(trace,'ack.json'),'utf8'));
  assert.equal(receipt.digest,sha(bytes));
  console.log(mode+': exact frame and receipt PASS');
 }finally{if(p.exitCode===null)p.kill()}
}
console.log('Offline smoke passed. Temporary workspace: '+dir);
