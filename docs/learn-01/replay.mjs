import {isDeepStrictEqual} from 'node:util';
import {evaluate} from './private/evaluator/http.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL(p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const {variants}=JSON.parse(read('recorded.json'));
for(const [name,entry] of Object.entries(variants)) {
 if(sha(read(name+'/server.mjs'))!==entry.sha256)throw Error('Source integrity mismatch: '+name);
 const measured=await evaluate(name);
 if(!isDeepStrictEqual(measured,entry.result)) throw Error('Recorded output mismatch: '+name);
 console.log(name+': '+measured.passed+'/8; exact recorded results verified');
}
