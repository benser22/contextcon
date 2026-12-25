import { createServer } from 'node:net';
import { execFileSync } from 'node:child_process';
import { check, read, sha, now, json } from './common.mjs';

export const container = process.env.CONTEXTCON_CONTAINER;
export const pipe = process.env.CONTEXTCON_PIPE;
const valid = v => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(v);
function select(obj,path) {
  check(Array.isArray(path) && path.length <= 8);
  for (const key of path) {
    check(valid(key) && Object.hasOwn(obj,key));
    obj = obj[key];
  }
  return obj;
}
// Raw CLI field paths are bound privately after inspecting the new lab's schema.
export function match(raw,binding,expectedHash) {
  const {paths,pack,author,id} = binding;
  check([pack,author,id].every(valid));
  const rows = select(raw,paths.rows);
  check(Array.isArray(rows));
  const matches = rows.filter(row => select(row,paths.id) === id);
  check(matches.length === 1);
  const row = matches[0];
  check(select(row,paths.pack) === pack && select(row,paths.author) === author);
  const retrieved = select(row,paths.text);
  check(typeof retrieved === 'string' && sha(retrieved) === expectedHash);
  return retrieved;
}
export function query(binding, term = 'Clasificar una respuesta según el Content-Type') {
  check(valid(binding.pack) && binding.container === container);
  const raw = execFileSync('docker',['exec',container,'meko-cli','search',
    term,'--source','memory',
    '--datapack',binding.pack,'--limit','8','--json'],
    {encoding:'utf8',timeout:10000,windowsHide:true,stdio:['ignore','pipe','ignore']});
  return JSON.parse(raw);
}
export function resolve(arm, adrFile, expectedHash, binding, search) {
  if (arm === 'control') return [];
  if (arm === 'adr') {
    const text = read(adrFile).toString();
    check(sha(text) === expectedHash);
    return [text];
  }
  check(arm === 'meko');
  return [match(search(binding),binding,expectedHash)];
}
export function frame(payload) {
  const body = Buffer.from(JSON.stringify(payload));
  check(body.length <= 511);
  return Buffer.concat([body,Buffer.alloc(511-body.length,32),Buffer.from('\n')]);
}
export function serve(provide, ready, ttl=300000) {
  return new Promise((ok,fail) => {
    let client, ended = false;
    const server = createServer(socket => {
      if (client) return socket.destroy();
      client = socket;
      server.close();
      socket.setTimeout(15000, () => stop());
      socket.on('error', () => stop());
      socket.on('close', () => stop());
      let buf = '', receipt;
      socket.on('data',chunk => {
        try {
          buf += chunk.toString();
          check(buf.length <= 65);
          if (!buf.includes('\n')) return;
          if (!receipt) {
            check(buf === 'READ\n');
            const requested = now();
            const payload = provide();
            const bytes = frame(payload);
            receipt = {requested,sent:now(),bytes:bytes.length,digest:sha(bytes),
              payloadHash:sha(JSON.stringify(payload)),count:payload.length};
            socket.write(bytes);
          } else {
            check(buf === receipt.digest + '\n');
            socket.end('OK\n');
            stop({...receipt,ack:now()});
          }
          buf = '';
        } catch { stop(); }
      });
    });
    function stop(result) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      if (server.listening) server.close();
      if (!result) client?.destroy();
      if (result) ok(result);
      else fail(new Error('Bridge stopped without verified acknowledgement'));
    }
    const timer = setTimeout(() => stop(),ttl);
    server.once('error', () => stop());
    server.listen(pipe, () => { try { ready(); } catch { stop(); } });
  });
}
