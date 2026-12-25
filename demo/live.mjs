import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {author, cli, decision, receipt} from '../local/lab.mjs'

const digest=text=>createHash('sha256').update(text,'utf8').digest('hex').slice(0,16)

export function proof(rows,pack,id,adr){
  const row=Array.isArray(rows) && typeof adr==='string' && adr.startsWith('ADR-MET-01 v1.') && rows.find(r=>
    r && r.id===id && r.metadata?.meko_datapack_id===pack &&
    r.agent_id===author && r.memory===adr)
  return row ? {expected:digest(adr),retrieved:digest(row.memory)} : null
}

export async function verify(){
  const {pack,id}=JSON.parse(await readFile(receipt,'utf8'))
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]+$/.test(pack)||!id) return false
  const rows=(await cli('search','metrics','--source','memory','--datapack',pack)).results?.memory
  return proof(rows,pack,id,decision)
}
