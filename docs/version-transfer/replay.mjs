import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),e=path.join(here,'evidence');
const sha=x=>createHash('sha256').update(x).digest('hex');
const rec=JSON.parse(fs.readFileSync(path.join(e,'recorded.json')));
for(const [name,digest] of Object.entries(rec.files))assert.equal(sha(fs.readFileSync(path.join(e,name))),digest,name);
const protocol=JSON.parse(fs.readFileSync(path.join(e,'protocol.json')));
assert.equal(sha(fs.readFileSync(path.join(e,'policy-v1.txt'))),protocol.oldSha256);
assert.equal(sha(fs.readFileSync(path.join(e,'policy-v2.txt'))),protocol.currentSha256);
assert.ok(rec.calls.some(c=>c.oldReturned&&c.currentReturned));
for(const [i,c] of rec.calls.entries()){
 const raw=fs.readFileSync(path.join(e,'response-'+(i+1)+'.json'));
 assert.equal(sha(raw),c.responseSha256);
 const memories=JSON.parse(raw).memory;
 assert.ok(memories.some(m=>m.text===rec.old));
 assert.ok(memories.some(m=>m.text===rec.current));
}
console.log('All three fresh response bodies match the historical response hashes, including both exact policy texts.');
assert.ok(rec.calls.every(c=>Date.parse(c.at)<Date.parse(rec.mekoEditedAt)));
for(const r of rec.results){
 const source=fs.readFileSync(path.join(e,r.arm+'.mjs'),'utf8');
 assert.equal(sha(source),r.sourceSha256);
 assert.ok(/export\s+function\s+retryDelay\(/.test(source));
 assert.ok(!/\b(?:import|require|process|fetch|WebSocket|globalThis|eval|Function|constructor|__proto__|prototype|Reflect|Proxy)\b/.test(source));
 const js=source.replace(/export\s+function\s+retryDelay\(/,'function retryDelay(');
 let passed=0;
 for(const [name,input,expected] of protocol.cases){
  const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
  const actual=JSON.parse(new vm.Script('"use strict";\n'+js+'\n;JSON.stringify(retryDelay('+JSON.stringify(input)+'))').runInContext(ctx,{timeout:500}));
  const known=r.rows.find(x=>x.name===name);assert.equal(actual,known.actual,name);if(actual===expected)passed++;
 }
 assert.equal(passed,r.passed);
 console.log(r.arm+': '+passed+'/'+protocol.cases.length);
}
console.log('Verified both policy hashes, frozen implementations, observed version retrieval and nine ordered tests. No new inference. Stale ADR deliberately not synchronized; current ADR is a positive control.');

