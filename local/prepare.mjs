import {randomUUID} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {MekoMemory} from '../dist/src/meko.js'
import {author, cli, decision, lab, receipt} from './lab.mjs'

// One write attempt, followed by read-only confirmation. Never retry a write.
async function prepare() {
  if (process.argv.length !== 3 || process.argv[2] !== '--create-new') throw Error('No confirmation')
  const token = await lab('meko', 'token')
  if (!token || /\s/.test(token) || !(await cli('datapacks') instanceof Array)) throw Error('Unavailable')
  await mkdir(new URL('.', receipt), {recursive:true, mode:0o700})
  await writeFile(new URL('once.lock',receipt), 'Reserved', {flag:'wx',mode:0o600})
  const name = 'demo-' + randomUUID().slice(0,12)
  const pack = (await cli('create_datapack', name)).datapack_id
  if (!pack || !(await cli('datapacks')).some(p=>p.datapack_name===name && p.datapack_id===pack)) throw Error('Datapack')
  Object.assign(process.env, {MEKO_TOKEN:token, MEKO_AGENT_ID:author, MEKO_DATAPACK_ID:pack,
    MEKO_URL:'http://127.0.0.1:7777/mcp'})
  try {
    const memory = new MekoMemory()
    const before = await memory.search('metrics')
    if (before.results.length !== 0) throw Error('Datapack not empty')
    // Some Meko versions return different receipt envelopes. Even an error
    // after the write may mean the record exists. Check by reading, never retry.
    try { await memory.add(decision) } catch { console.warn('Write acknowledgement uncertain; checking by read only.') }
  } finally {
    delete process.env.MEKO_TOKEN
  }
  for (let attempt=0; attempt<10; attempt++) {
    let rows
    try { rows=(await cli('search','metrics','--source','memory','--datapack',pack)).results?.memory } catch {}
    if (Array.isArray(rows)) {
      const matches=rows.filter(r=>r && typeof r.id==='string' && r.id && r.metadata?.meko_datapack_id===pack && r.agent_id===author && r.memory===decision)
      if (matches.length>1) throw Error('Duplicate exact records')
      if(matches.length===1) {
        await writeFile(receipt, JSON.stringify({pack,id:matches[0].id}), {flag:'wx',mode:0o600})
        console.log('One new synthetic record confirmed by read-only search.')
        return
      }
    }
    if(attempt<9) await delay(3000)
  }
  throw Error('Record not confirmed')
}

prepare().catch(()=>{
  console.error('Setup not confirmed. Check prerequisites and local state. Do not retry an uncertain write.')
  process.exitCode=1
})
