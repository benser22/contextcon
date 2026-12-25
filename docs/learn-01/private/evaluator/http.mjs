import { spawn } from 'node:child_process';
import http from 'node:http';
import { once } from 'node:events';
import { file, read, check } from '../common.mjs';

const tests = [
  ['self',0,0,0], ['ordinary',0,1,0], ['params',1,0,0], ['removed',0,1,0],
  ['replaced',0,1,0], ['object',1,0,0], ['flat',1,0,0],
  ['abort',0,0,1], ['complete',1,0,0]
];
const driver = read('private/evaluator/driver.mjs').toString();

function get(port, path, abort = false) {
  return new Promise((resolve,reject) => {
    const req = http.get({host:'127.0.0.1',port,path,agent:false}, res => {
      if (res.statusCode !== 200) { res.destroy(); reject(new Error('status')); return; }
      let body = '';
      res.on('error',reject);
      res.on('data',chunk => {
        if (abort) { res.destroy(); resolve(); return; }
        body += chunk;
        if (body.length > 8192) { res.destroy(); reject(new Error('size')); }
      });
      res.on('end', () => {
        if (abort) reject(new Error('early finish'));
        else resolve({body,type:res.headers['content-type'] ?? null});
      });
    });
    req.on('error',reject);
    req.setTimeout(1500, () => req.destroy(new Error('timeout')));
  });
}
async function nextMessage(child) {
  const [msg] = await once(child,'message',{signal:AbortSignal.timeout(3000)});
  return msg;
}
async function run(dir, module, fault, [name,eventStream,other,cancelled]) {
  const expected = {eventStream,other,cancelled};
  const child = spawn(process.execPath,['--permission','--allow-fs-read='+file(dir+'/'+module+'.mjs'),'--input-type=module','-e',driver,'driver',module,name,fault],{
    cwd:file(dir),env:{SystemRoot:process.env.SystemRoot},stdio:['ignore','ignore','ignore','ipc']
  });
  const exit = once(child,'exit');
  let stage = 'startup';
  const samples = [];
  try {
    const port = await nextMessage(child);
    check(Number.isInteger(port) && port > 0 && port <= 65535);
    const snapshot = async () => {
      const {body} = await get(port,'/response-types');
      const result = JSON.parse(body);
      const sample = {};
      for (const key of Object.keys(expected)) {
        check(Number.isSafeInteger(result[key]) && result[key] >= 0);
        sample[key] = result[key];
      }
      samples.push(sample);
    };
    if (name === 'self') {
      stage = 'initial';
      await snapshot();
    } else {
      stage = 'response';
      const close = ['abort','complete'].includes(name) ? nextMessage(child) : null;
      const [response,closed] = await Promise.all([get(port,'/example',name === 'abort'),close]);
      if (close) check(closed === 'closed');
      if (response) {
        const types = {ordinary:'text/plain',params:'text/event-stream; charset=utf-8',
          removed:null,replaced:'application/json',object:'text/event-stream',
          flat:'text/event-stream',complete:'text/event-stream'};
        check(response.type === types[name]);
      }
    }
    stage = 'counters';
    await snapshot();
    const pass = samples.every(sample => Object.keys(expected).every(k => sample[k] === expected[k]));
    return {name,pass,expected,samples};
  } catch {
    return {name,pass:false,expected,samples,error:stage};
  } finally {
    if (child.exitCode === null) child.kill();
    await exit;
  }
}
export async function evaluate(dir, module='server', fault='') {
  const cases = [];
  for (const test of tests) cases.push(await run(dir,module,fault,test));
  const groups = cases.slice(0,7).map(c => c.pass).concat(cases.slice(7).every(c => c.pass));
  return {groups,passed:groups.filter(Boolean).length,cases};
}
