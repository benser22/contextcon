import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));
const read=n=>fs.readFileSync(path.join(here,n));
const sha=b=>createHash('sha256').update(b).digest('hex');
const protocol=JSON.parse(read('protocol.json')), o=JSON.parse(read('observed.json'));
assert.equal(sha(read('prompt.txt')),protocol.taskSha256);
assert.equal(sha(read('baseline-report.mjs')),protocol.baselineSha256);
assert.equal(sha(read('check-report.mjs')),protocol.evaluatorSha256);
assert.equal(sha(read('traffic-fixture.json')),protocol.artifactSha256);
for(const k of protocol.knowledge)assert.equal(sha(read(k.name)),k.sha256);
assert.deepEqual(['lesson.txt','review.txt'].map(n=>sha(read(n))),protocol.memory);
for(const arm of ['A','B']){
 const a=o[arm], received=new Set();
 assert.equal(sha(read(arm+'/report.mjs')),a.capture.reportSha256);
 assert.equal(a.documents.length,5);assert(a.documents.every(d=>d.state==='completed'));
 assert.equal(a.calls.filter(c=>c.tool==='context_search').length,2);
 assert.equal(a.calls.filter(c=>c.tool==='artifact_get').length,1);
 assert.equal(a.nativeConversationReadback.length,a.calls.length);
 for(const [i,c] of a.calls.entries()){
  const text=JSON.stringify(c.result);
  assert.equal(sha(text),c.responseSha256);assert.equal(Buffer.byteLength(text),c.responseBytes);
  assert.deepEqual(JSON.parse(a.nativeConversationReadback[i].input),{tool:c.tool,arguments:c.arguments});
  assert.deepEqual(JSON.parse(a.nativeConversationReadback[i].output),{responseSha256:c.responseSha256,responseBytes:c.responseBytes});
  assert(Date.parse(a.capture.editedAt)>=Date.parse(c.at));
  if(c.tool==='context_search'){assert(c.result.knowledge.length<=3);for(const m of c.result.memory)received.add(sha(m.text));}
  else{assert.equal(c.arguments.content_hash,protocol.artifactSha256);assert.equal(c.result.sha256,protocol.artifactSha256);assert.deepEqual(c.result.records,JSON.parse(read('traffic-fixture.json')));}
 }
 assert.deepEqual([...received].sort(),arm==='A'?[]:protocol.memory.slice().sort());
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'contextcon-ablation-'));
 for(const file of ['traffic-fixture.json','check-report.mjs'])fs.copyFileSync(path.join(here,file),path.join(temp,file));
 fs.copyFileSync(path.join(here,arm,'report.mjs'),path.join(temp,'report.mjs'));
 const p=spawnSync(process.execPath,['check-report.mjs'],{cwd:temp,encoding:'utf8',timeout:10000});
 assert.deepEqual(JSON.parse(p.stdout),a.score);assert.equal(p.status,a.score.passed===a.score.total?0:1);
 console.log(arm+': '+a.score.passed+'/'+a.score.total+' exact results; retrieval and receipts verified');
}
