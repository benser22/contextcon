import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type { DecisionMemory } from './memory.js'

function required(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(name)
  return value
}

type Payload = Record<string, unknown>

// Conservar el recibo sin asumir nombres de campos de ID o de texto.
export class MekoMemory implements DecisionMemory<Payload, Payload> {
  async add(text: string) {
    const { id } = await this.call('conversation_create', {})
    if (typeof id !== 'string' || !id) throw new Error('Falta ID de conversación')
    return this.call('memory_add', { text, conversation_id: id })
  }
  search(query: string) { return this.call('memory_search', { query }) }

  private async call(name: string, args: Payload): Promise<Payload> {
    const url = new URL(required('MEKO_URL'))
    if (url.username || url.password || url.search || url.hash ||
      !(url.href === 'https://mcp.mekodata.ai/mcp' ||
        (url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.pathname === '/mcp')))
      throw new Error('MEKO_URL')
    const datapack_id = required('MEKO_DATAPACK_ID')
    const agent_id = required('MEKO_AGENT_ID')
    const transport = new StreamableHTTPClientTransport(url, {
      requestInit: { redirect: 'error', headers: {
        Authorization: 'Bearer ' + required('MEKO_TOKEN'),
        'User-Agent': 'contextcon/1.0'
      }}
    })
    const client = new Client({ name: 'contextcon', version: '1.0.0' })
    try {
      await client.connect(transport)
      const result = await client.callTool({ name, arguments: { datapack_id, agent_id, ...args } })
      if (result.isError) throw new Error('MCP')
      let data: unknown = result.structuredContent
      // Meko local también entrega el JSON como cadena en structuredContent.result.
      if (data && typeof data === 'object' && Object.keys(data).length === 1 &&
          'result' in data && typeof data.result === 'string') data = JSON.parse(data.result)
      if (!data && Array.isArray(result.content) && result.content.length === 1 &&
        result.content[0].type === 'text') data = JSON.parse(result.content[0].text)
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          !Object.keys(data).length || 'error' in data || 'detail' in data ||
          (name === 'memory_search' && !('results' in data && Array.isArray(data.results))))
        throw new Error('Respuesta incompatible')
      return data as Payload
    } finally {
      if (transport.sessionId) await transport.terminateSession().catch(() => {})
      await client.close()
    }
  }
}
