import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),codex=process.argv.includes('--codex'),e=path.join(here,codex?'codex-evidence':'evidence');
const sha=b=>createHash('sha256').update(b).digest('hex');
const record=JSON.parse(fs.readFileSync(path.join(e,'recorded.json')));
for(const [name,digest] of Object.entries(record.files))assert.equal(sha(fs.readFileSync(path.join(e,name))),digest,name);
assert.equal(sha(fs.readFileSync(path.join(e,'lesson.txt'))),record.lessonSha256??record.reviewLessonSha256);
if(codex){
 const raw=fs.readFileSync(path.join(e,'response-1.json'));
 assert.equal(sha(raw),record.calls[0].responseSha256);
 assert.equal(sha(fs.readFileSync(path.join(e,'lesson.txt'))),record.reviewLessonSha256);
 assert.ok(JSON.parse(raw).memories.some(m=>m.text===fs.readFileSync(path.join(e,'lesson.txt'),'utf8')));
 assert.equal(record.mode,'codex-unattended-chatgpt-account');
 assert.ok(Date.parse(record.lessonSavedAt)<Date.parse(record.calls[0].at));
 assert.ok(Date.parse(record.calls[0].at)<Date.parse(record.checkoutWrittenAt));
 console.log('Exact original Codex MCP response matches recorded digest and contains reviewer lesson.');
}else{
assert.deepEqual(record.calls.map(c=>c.lessonRetrieved),[false,true]);
const first=fs.readFileSync(path.join(e,'response-1.json'));
assert.equal(sha(first),record.calls[0].responseSha256);
assert.deepEqual(JSON.parse(first).memories,[]);
const fresh=fs.readFileSync(path.join(e,'response-2-fresh.json'));
const audit=JSON.parse(fs.readFileSync(path.join(e,'response-2-fresh-audit.json')));
assert.equal(sha(fresh),audit.freshSha256);
assert.equal(audit.historicalObservedSha256,record.calls[1].responseSha256);
assert.notEqual(sha(fresh),record.calls[1].responseSha256);
assert.ok(JSON.parse(fresh).memories.some(m=>m.text===fs.readFileSync(path.join(e,'lesson.txt'),'utf8')));
console.log('First response matches historical empty list. Fresh second response contains exact lesson; historical full response was not retained.');
assert.ok(Date.parse(record.lessonSavedAt)<Date.parse(record.calls[0].at));
assert.ok(Date.parse(record.calls[1].at)<Date.parse(record.agentEditedAt));
}
console.log('Recorded reviewer lesson SHA256: '+(record.lessonSha256??record.reviewLessonSha256).slice(0,12));
console.log(codex?'MCP search 1: exact lesson retrieved.':'MCP search 1: no exact lesson. Search 2: exact lesson retrieved.');
const fixture=path.join(here,'../ablation-r1/traffic-fixture.json');
const checkFile=path.join(here,'../traffic-r1/check-report.mjs');
for(const [file,expected] of [['before.mjs',7],['after.mjs',8]]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'contextcon-auto-replay-'));
 fs.copyFileSync(path.join(e,file),path.join(dir,'report.mjs'));
 fs.copyFileSync(fixture,path.join(dir,'traffic-fixture.json'));
 fs.copyFileSync(checkFile,path.join(dir,'check-report.mjs'));
 let result;
 try{result=execFileSync(process.execPath,['--permission','--allow-fs-read='+dir,path.join(dir,'check-report.mjs')],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe']})}
 catch(err){assert.ok(err.stdout,err.message);result=err.stdout}
 const score=JSON.parse(result.trim());
 assert.equal(score.passed,expected);assert.equal(score.total,8);
 console.log(file+': '+score.passed+'/'+score.total+' (fresh evaluator)');
}
console.log(codex?'Recorded unattended Codex workflow verified. Replay is not a new model call or authentication of historic sessions.':'Recorded manual-invocation agent workflow verified. Replay is not a new model call or authentication of historic sessions.');

