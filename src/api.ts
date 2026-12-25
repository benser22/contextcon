import { createServer, type RequestListener, type Server } from 'node:http'
import { performance } from 'node:perf_hooks'
import { Tasks, parseTitle } from './tasks.js'

type NowMs = () => number

const MAX_SAMPLES = 100

export function createInstrumentedServer(
  handler: RequestListener,
  nowMs: NowMs = () => performance.now(),
): Server {
  let requests = 0
  let errors = 0
  let cancelled = 0
  const samples: number[] = []

  function metricsSnapshot() {
    const n = samples.length
    let p50: number | null = null
    let p95: number | null = null
    if (n > 0) {
      const sorted = [...samples].sort((a, b) => a - b)
      p50 = sorted[Math.ceil(0.5 * n) - 1]
      p95 = sorted[Math.ceil(0.95 * n) - 1]
    }
    return { requests, errors, cancelled, samples: n, p50Ms: p50, p95Ms: p95 }
  }

  const server = createServer((req, res) => {
    const pathname = req.url?.split('?')[0]

    if (pathname === '/metrics') {
      if (req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify(metricsSnapshot()))
      } else {
        res.setHeader('Allow', 'GET')
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED' } }))
      }
      return
    }

    const start = nowMs()
    let counted = false
    let contentType: string | undefined

    // writeHead puede enviar cabeceras sin almacenarlas para getHeader.
    // Capturar al enviar respeta también removeHeader y valores sustituidos.
    const writeHead = res.writeHead
    res.writeHead = function (status: number, ...args: unknown[]) {
      const headers = typeof args[0] === 'string' ? args[1] : args[0] ?? args[1]
      const cached = res.getHeader('Content-Type')
      contentType = cached === undefined ? undefined : String(cached)
      if (Array.isArray(headers)) {
        if (Array.isArray(headers[0])) {
          // Node 22 also accepts arrays of header pairs at runtime.
          for (const pair of headers) {
            if (Array.isArray(pair) && String(pair[0]).toLowerCase() === 'content-type')
              contentType = String(pair[1])
          }
        } else {
          for (let i = 0; i < headers.length; i += 2) {
            if (String(headers[i]).toLowerCase() === 'content-type')
              contentType = String(headers[i + 1])
          }
        }
      } else if (headers && typeof headers === 'object') {
        for (const [name, value] of Object.entries(headers)) {
          if (name.toLowerCase() === 'content-type') contentType = String(value)
        }
      }
      return Reflect.apply(writeHead, res, [status, ...args])
    }
    res.once('finish', () => {
      if (counted) return
      counted = true
      requests += 1
      const status = res.statusCode
      if (status >= 400 && status <= 599) errors += 1
      let isSse = false
      if (contentType !== undefined) {
        isSse = contentType.split(';')[0].trim().toLowerCase() === 'text/event-stream'
      }
      if (!isSse) {
        const duration = Math.max(0, Math.floor(nowMs() - start))
        samples.push(duration)
        if (samples.length > MAX_SAMPLES) samples.shift()
      }
    })

    res.once('close', () => {
      if (counted) return
      counted = true
      requests += 1
      cancelled += 1
    })

    handler(req, res)
  })

  return server
}

export function createApi() {
  const tasks = new Tasks()
  const handler: RequestListener = async (req, res) => {
    function send(status: number, data: unknown) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    function fail(status: number, code: string) {
      send(status, { error: { code } })
    }

    if (req.url?.split('?')[0] !== '/tasks') return fail(404, 'NOT_FOUND')
    if (req.method === 'GET') return send(200, tasks.list())
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST')
      return fail(405, 'METHOD_NOT_ALLOWED')
    }
    const key = req.headers['idempotency-key']
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(key))
      return fail(400, 'INVALID_KEY')
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return fail(415, 'EXPECTED_JSON')

    const chunks: Buffer[] = []
    let bytes = 0
    try {
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length
        if (bytes > 4096) {
          req.resume()
          return fail(413, 'BODY_TOO_LARGE')
        }
        chunks.push(chunk)
      }
    } catch {
      return fail(400, 'BAD_REQUEST')
    }
    let body: unknown
    try {
      body = JSON.parse(Buffer.concat(chunks).toString())
    } catch {
      return fail(400, 'INVALID_JSON')
    }
    const title = parseTitle(body)
    if (!title) return fail(422, 'INVALID_TASK')
    const result = tasks.create(key, title)
    if (!result) return fail(409, 'KEY_CONFLICT')
    send(result.status, result.task)
  }

  return createInstrumentedServer(handler)
}
