import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createApi, createInstrumentedServer } from '../src/api.js'
import { SimulatedMemory } from './simulated-memory.js'

function baseUrl(server: { address(): unknown }) {
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  return 'http://127.0.0.1:' + (addr as AddressInfo).port
}

test('contrato HTTP', async t => {
  const server = createApi().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const url = baseUrl(server) + '/tasks'
  const post = (body: string, key = 'demo', type = 'application/json') =>
    fetch(url, { method: 'POST', body, headers: {
      'Content-Type': type, 'Idempotency-Key': key
    } })
  async function error(response: Promise<Response>, status: number, code: string) {
    const res = await response
    assert.equal(res.status, status)
    assert.deepEqual(await res.json(), { error: { code } })
  }
  const body = '{"title":" Demo "}'
  await error(post(body, ''), 400, 'INVALID_KEY')
  await error(post(body, 'demo', 'text/plain'), 415, 'EXPECTED_JSON')
  await error(post('{'), 400, 'INVALID_JSON')
  await error(post('x'.repeat(4097)), 413, 'BODY_TOO_LARGE')
  for (const data of [null, {}, { title: 1 }, { title: ' ' }, { title: 'x'.repeat(121) },
    { title: 'a', extra: true }]) {
    await error(post(JSON.stringify(data)), 422, 'INVALID_TASK')
  }
  await error(fetch(url + '/unknown'), 404, 'NOT_FOUND')
  await error(fetch(url, { method: 'DELETE' }), 405, 'METHOD_NOT_ALLOWED')
  const created = await post(body)
  assert.equal(created.status, 201)
  const task = await created.json()
  assert.equal(task.title, 'Demo')
  assert.ok(task.id)
  const replay = await post('{"title":"Demo"}')
  assert.equal(replay.status, 200)
  assert.deepEqual(await replay.json(), task)
  await error(post('{"title":"Otra"}'), 409, 'KEY_CONFLICT')
  assert.deepEqual(await (await fetch(url)).json(), [task])
})

test('memoria simulada de prueba, sin Meko', async () => {
  const memory = new SimulatedMemory()
  const decision = 'ADR demo. Exigir Idempotency-Key'
  const id = await memory.add(decision)
  assert.deepEqual(await memory.search('ADR'), [{ id, decision }])
  assert.deepEqual(await new SimulatedMemory().search('ADR'), [])
})

test('GET /metrics devuelve 200 con los seis campos en cero', async t => {
  const server = createApi().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const res = await fetch(baseUrl(server) + '/metrics')
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), {
    requests: 0, errors: 0, cancelled: 0, samples: 0, p50Ms: null, p95Ms: null,
  })
})

test('/metrics ignora query y métodos no GET devuelven 405 sin contar', async t => {
  const server = createApi().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  const res = await fetch(base + '/metrics?x=1', { method: 'POST' })
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'GET')

  const metrics = await (await fetch(base + '/metrics')).json()
  assert.deepEqual(metrics, {
    requests: 0, errors: 0, cancelled: 0, samples: 0, p50Ms: null, p95Ms: null,
  })
})

test('respuesta 200 cuenta requests y una muestra de latencia', async t => {
  const server = createApi().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  await fetch(base + '/tasks')
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.errors, 0)
  assert.equal(metrics.cancelled, 0)
  assert.equal(metrics.samples, 1)
  assert.equal(typeof metrics.p50Ms, 'number')
  assert.equal(typeof metrics.p95Ms, 'number')
  assert.ok(metrics.p50Ms >= 0)
})

test('respuesta 4xx cuenta errors y una muestra', async t => {
  const server = createApi().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  await fetch(base + '/tasks', { method: 'POST' })
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.errors, 1)
  assert.equal(metrics.cancelled, 0)
  assert.equal(metrics.samples, 1)
})

test('cancelación cuenta requests y cancelled, nunca errors ni latencia', async t => {
  const server = createInstrumentedServer(() => { /* nunca responde */ })
    .listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  const ac = new AbortController()
  const started = once(server, 'request')
  const p = fetch(base + '/x', { signal: ac.signal })
  const [, response] = await started
  const closed = once(response, 'close')
  ac.abort()
  await assert.rejects(p, { name: 'AbortError' })
  await closed
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.cancelled, 1)
  assert.equal(metrics.errors, 0)
  assert.equal(metrics.samples, 0)
  assert.equal(metrics.p50Ms, null)
  assert.equal(metrics.p95Ms, null)
})

test('close posterior a finish no suma nada', async t => {
  let closed!: Promise<unknown>
  const server = createInstrumentedServer((_req, res) => {
    closed = once(res, 'close')
    res.end('ok')
  }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  await fetch(base + '/x')
  await closed

  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.cancelled, 0)
})

test('SSE completado cuenta tráfico y errores pero nunca latencia', async t => {
  const server = createInstrumentedServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' })
    res.end('data: hi\n\n')
  }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  await fetch(base + '/x')
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.errors, 0)
  assert.equal(metrics.samples, 0)
  assert.equal(metrics.p50Ms, null)
})

test('SSE con estado 5xx cuenta errors pero no latencia', async t => {
  const server = createInstrumentedServer((_req, res) => {
    res.writeHead(500, { 'Content-Type': 'text/event-stream' })
    res.end('data: err\n\n')
  }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)

  await fetch(base + '/x')
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.errors, 1)
  assert.equal(metrics.samples, 0)
})

async function timedSeries(t: import('node:test').TestContext, durations: number[]) {
  let clock = 100
  let duration = 0
  const server = createInstrumentedServer((_req, res) => {
    clock += duration
    res.end('ok')
  }, () => clock).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)
  for (duration of durations) await (await fetch(base + '/x')).text()
  return (await fetch(base + '/metrics')).json()
}

test('percentiles usan posición ceil(p × n) sin interpolar', async t => {
  const m = await timedSeries(t, Array.from({ length: 20 }, (_, i) => i + 1))
  assert.equal(m.samples, 20)
  assert.equal(m.p50Ms, 10)
  assert.equal(m.p95Ms, 19)
})

test('solo se retienen las últimas 100 muestras', async t => {
  const m = await timedSeries(t, Array.from({ length: 150 }, (_, i) => i + 1))
  assert.equal(m.requests, 150)
  assert.equal(m.samples, 100)
  assert.equal(m.p50Ms, 100)
  assert.equal(m.p95Ms, 145)
})

test('reloj opcional nowMs controla la latencia', async t => {
  const m = await timedSeries(t, [25.9])
  assert.equal(m.samples, 1)
  assert.equal(m.p50Ms, 25)
  assert.equal(m.p95Ms, 25)
})
test('métricas usan el tipo enviado tras retirar o reemplazar cabeceras y con lista plana', async t => {
  const server = createInstrumentedServer((req, res) => {
    if (req.url === '/lista') {
      res.writeHead(200, ['Content-Type', 'text/event-stream'])
    } else {
      res.setHeader('Content-Type', 'text/event-stream')
      if (req.url === '/retirada') res.removeHeader('Content-Type')
      else res.writeHead(200, { 'Content-Type': 'text/plain' })
    }
    res.end('data: demo\n\n')
  }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)
  for (const [path, type, count] of [
    ['/lista', 'text/event-stream', 0],
    ['/retirada', null, 1],
    ['/reemplazo', 'text/plain', 2],
  ] as const) {
    const r = await fetch(base + path)
    await r.text()
    assert.equal(r.headers.get('content-type'), type)
    assert.equal((await (await fetch(base + '/metrics')).json()).samples, count)
  }
})

test('SSE con pares de cabeceras anidados aceptados por Node no entra en latencia', async t => {
  let clock = 100
  const server = createInstrumentedServer((_req, res) => {
    clock += 1234
    const pairs = [['Content-Type', 'text/event-stream; charset=utf-8']]
    res.writeHead(200, pairs as unknown as string[])
    res.end('data: nested\n\n')
  }, () => clock).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = baseUrl(server)
  const response = await fetch(base + '/x')
  await response.text()
  assert.equal(response.headers.get('content-type'), 'text/event-stream; charset=utf-8')
  const metrics = await (await fetch(base + '/metrics')).json()
  assert.equal(metrics.requests, 1)
  assert.equal(metrics.samples, 0)
  assert.equal(metrics.p95Ms, null)
})