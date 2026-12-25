import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'

test('CLI contra servidor MCP HTTP simulado, sin Meko', async t => {
  const calls: unknown[] = []
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST') return res.writeHead(405).end()
    if (req.headers.authorization !== 'Bearer fake' || !req.headers['user-agent'])
      return res.writeHead(401).end()
    let body = ''
    for await (const part of req) body += part
    const { method, id, params } = JSON.parse(body)
    if (id === undefined) return res.writeHead(202).end()
    let result
    if (method === 'initialize') {
      result = { protocolVersion: params.protocolVersion, capabilities: { tools: {} },
        serverInfo: { name: 'mock', version: '1' } }
    } else {
      assert.equal(method, 'tools/call')
      calls.push(params)
      const payload = params.name === 'conversation_create' ? { id: 'session' } :
        params.arguments.query === 'fail' ? { error: 'mock' } :
        params.name === 'memory_add' ? { receipt: 'fake' } : { results: [] }
      result = { content: [{ type: 'text', text: JSON.stringify(payload) }] }
      if (params.name === 'memory_search')
        Object.assign(result, { structuredContent: { result: JSON.stringify(payload) } })
    }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ jsonrpc: '2.0', id, result }))
  }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const run = (action: string, input: string, token = 'fake') =>
    promisify(execFile)(process.execPath, ['dist/src/cli.js', action, input], {
      env: { ...process.env, MEKO_URL: 'http://127.0.0.1:' + address.port + '/mcp',
        MEKO_TOKEN: token, MEKO_AGENT_ID: 'A', MEKO_DATAPACK_ID: 'demo' }
    })
  await assert.rejects(run('add', 'demo', ''))
  assert.equal(JSON.parse((await run('add', 'demo')).stdout).response.receipt, 'fake')
  assert.deepEqual(JSON.parse((await run('search', 'demo')).stdout).response.results, [])
  const common = { datapack_id: 'demo', agent_id: 'A' }
  assert.deepEqual(calls, [
    { name: 'conversation_create', arguments: common },
    { name: 'memory_add', arguments: { ...common, text: 'demo', conversation_id: 'session' } },
    { name: 'memory_search', arguments: { ...common, query: 'demo' } }
  ])
  await assert.rejects(run('search', 'fail'))
})
