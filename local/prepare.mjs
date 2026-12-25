import {randomUUID} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import {MekoMemory} from '../dist/src/meko.js'
import {author, cli, decision, lab, receipt} from './lab.mjs'

// Explicit, one-time provisioning for a NEW local synthetic fixture only.
async function prepare() {
  if (process.argv.length !== 3 || process.argv[2] !== '--create-new') {
    throw Error('No confirmation')
  }
  const token = await lab('meko', 'token')
  if (!token || /\s/.test(token) || !(await cli('datapacks') instanceof Array)) throw Error('Unavailable')
  await mkdir(new URL('.', receipt), {recursive:true, mode:0o700})
  await writeFile(new URL('once.lock',receipt), 'Reserved', {flag:'wx',mode:0o600})
  const name = 'demo-' + randomUUID().slice(0,12)
  const pack = (await cli('create_datapack', name)).datapack_id
  if (!pack || !(await cli('datapacks')).some(p=>p.datapack_name===name && p.datapack_id===pack)) throw Error('Datapack')
  Object.assign(process.env, {MEKO_TOKEN:token, MEKO_AGENT_ID:author, MEKO_DATAPACK_ID:pack,
    MEKO_URL:'http://127.0.0.1:17778/mcp'})
  try {
    const item = (await new MekoMemory().add(decision)).results
    if (item?.event !== 'ADD' || !item.id) throw Error('Receipt')
    await writeFile(receipt, JSON.stringify({pack,id:item.id}), {flag:'wx',mode:0o600})
    console.log('New synthetic record added. Use the read-only check after indexing.')
  } finally {
    delete process.env.MEKO_TOKEN
  }
}

prepare().catch(()=>{
  console.error('Setup not confirmed. Check prerequisites and local state. Do not retry an uncertain write.')
  process.exitCode=1
})
