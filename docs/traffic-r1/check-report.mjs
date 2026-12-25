import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {report} from './report.mjs';
const bytes=fs.readFileSync(new URL('./traffic-fixture.json',import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),'b86a9731db023c2498c3c65140a6b085dbd570f75b2a65d412065c45aaa20846');
const fixture=JSON.parse(bytes);
const s=(total,stream,ordinary,cancelled)=>({schema:'contextcon.traffic.v1',total,stream,ordinary,cancelled});
const cases=[
 ['artifact example',fixture,s(4,1,2,1)],
 ['empty',[],s(0,0,0,0)],
 ['object case insensitive and parameters',[{completed:true,sentHeaders:{'CONTENT-TYPE':' Text/Event-Stream; charset=utf-8'}}],s(1,1,0,0)],
 ['flat headers',[{completed:true,sentHeaders:['Content-Type','text/event-stream']}],s(1,1,0,0)],
 ['nested pairs',[{completed:true,sentHeaders:[['Content-Type','text/event-stream']]}],s(1,1,0,0)],
 ['stale cached header',[{completed:true,configuredHeaders:{'content-type':'text/event-stream'},sentHeaders:{'content-type':'text/plain'}}],s(1,0,1,0)],
 ['removed header',[{completed:true,configuredHeaders:{'content-type':'text/event-stream'},sentHeaders:[]}],s(1,0,1,0)],
 ['cancelled stream',[{completed:false,sentHeaders:{'content-type':'text/event-stream'}}],s(1,0,0,1)],
];
const results=cases.map(([name,input,expected])=>{const before=JSON.stringify(input);try{const actual=report(input);assert.deepEqual(actual,expected);assert.equal(JSON.stringify(input),before);return {name,pass:true,actual}}catch(e){return{name,pass:false,error:e.message}}});
console.log(JSON.stringify({passed:results.filter(r=>r.pass).length,total:results.length,results}));
if(results.some(r=>!r.pass))process.exitCode=1;
