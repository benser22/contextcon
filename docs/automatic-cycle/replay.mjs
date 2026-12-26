import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),e=path.join(here,'evidence');
const sha=b=>createHash('sha256').update(b).digest('hex');
const record=JSON.parse(fs.readFileSync(path.join(e,'recorded.json')));
for(const [name,digest] of Object.entries(record.files))assert.equal(sha(fs.readFileSync(path.join(e,name))),digest,name);
assert.equal(sha(fs.readFileSync(path.join(e,'lesson.txt'))),record.lessonSha256);
assert.deepEqual(record.calls.map(c=>c.lessonRetrieved),[false,true]);
assert.ok(Date.parse(record.lessonSavedAt)<Date.parse(record.calls[0].at));
assert.ok(Date.parse(record.calls[1].at)<Date.parse(record.agentEditedAt));
console.log('Recorded reviewer lesson SHA256: '+record.lessonSha256.slice(0,12));
console.log('MCP search 1: no exact lesson. Search 2: exact lesson retrieved.');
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
console.log('Recorded manual-invocation agent workflow verified. Replay is not a new model call or authentication of historic sessions.');

