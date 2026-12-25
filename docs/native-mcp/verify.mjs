import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=n=>fs.readFileSync(new URL(n,import.meta.url));
const sha=v=>createHash('sha256').update(v).digest('hex');
const e=JSON.parse(read('observed.json'));
assert.deepEqual(e.calls.map(x=>x.tool),['context_search','artifact_get']);
assert.equal(e.nativeConversationReadback.length,2);
for(const [i,c] of e.calls.entries()){
 const bytes=JSON.stringify(c.result);
 assert.equal(sha(bytes),c.responseSha256);
 assert.equal(Buffer.byteLength(bytes),c.responseBytes);
 assert.deepEqual(JSON.parse(e.nativeConversationReadback[i].input),{tool:c.tool,arguments:c.arguments});
 assert.deepEqual(JSON.parse(e.nativeConversationReadback[i].output),{responseSha256:c.responseSha256,responseBytes:c.responseBytes});
 assert(Date.parse(e.reportEditedAt)>=Date.parse(c.at));
}
assert.equal(sha(read('report.mjs')),e.reportSha256);
const [search,art]=e.calls;
assert.equal(search.result.memory.length,2);assert.equal(search.result.knowledge.length,1);
assert(search.result.knowledge[0].text.includes(art.arguments.content_hash));
assert.equal(art.result.sha256,sha(read('traffic-fixture.json')));
assert.deepEqual(art.result.records,JSON.parse(read('traffic-fixture.json')));
console.log('Agent-chosen query, artifact, native conversation readback and source hashes match.');
