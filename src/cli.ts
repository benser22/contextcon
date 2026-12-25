import { MekoMemory } from './meko.js'

const [action, ...args] = process.argv.slice(2)
const input = args.join(' ').trim()
if ((action !== 'add' && action !== 'search') || !input) {
  console.error('Uso: npm run memory -- add|search "texto sintético"')
  process.exitCode = 2
} else {
  try {
    const response = await new MekoMemory()[action](input)
    console.log(JSON.stringify({ action, at: new Date().toISOString(),
      agent: process.env.MEKO_AGENT_ID, datapack: process.env.MEKO_DATAPACK_ID, response }))
  } catch {
    console.error('Meko sin confirmar. Revisá MEKO_URL, MEKO_TOKEN, MEKO_AGENT_ID, MEKO_DATAPACK_ID, servicio y formato MCP. Antes de repetir add, buscá la decisión.')
    process.exitCode = 1
  }
}
