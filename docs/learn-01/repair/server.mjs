import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

// Contrato de entrega: editar solo server.mjs, sin dependencias.
// Conservar createApp(handle), el paso de las demás solicitudes a handle
// y el arranque directo. El estado pertenece a cada servidor por separado.
function isEventStream(value) {
  if (Array.isArray(value)) value = value.join(',');
  if (typeof value !== 'string') return false;
  return value.split(';', 1)[0].trim().toLowerCase() === 'text/event-stream';
}

function getPassedContentType(headers) {
  let found = false;
  let value;

  const consider = (name, headerValue) => {
    if (typeof name === 'string' && name.toLowerCase() === 'content-type') {
      found = true;
      value = headerValue;
    }
  };

  if (Array.isArray(headers)) {
    for (let i = 0; i + 1 < headers.length; i += 2) {
      consider(headers[i], headers[i + 1]);
    }
  } else if (headers !== null && typeof headers === 'object') {
    for (const name of Object.keys(headers)) {
      consider(name, headers[name]);
    }
  }

  return { found, value };
}

export function createApp(handle = (_req, res) => res.end('ok')) {
  const counters = { eventStream: 0, other: 0, cancelled: 0 };

  return createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/response-types') {
      const body = JSON.stringify(counters);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
      });
      res.end(body);
      return;
    }

    let finished = false;
    let committedContentType;
    let hasCommittedContentType = false;

    const writeHead = res.writeHead;
    res.writeHead = function (...args) {
      const headers = typeof args[1] === 'string' ? args[2] : args[1];
      const passed = getPassedContentType(headers);
      const candidate = passed.found ? passed.value : res.getHeader('content-type');
      const result = writeHead.apply(this, args);
      committedContentType = Array.isArray(candidate) ? candidate.slice() : candidate;
      hasCommittedContentType = true;
      return result;
    };

    res.once('finish', () => {
      finished = true;
      const contentType = hasCommittedContentType
        ? committedContentType
        : res.getHeader('content-type');
      if (isEventStream(contentType)) {
        counters.eventStream += 1;
      } else {
        counters.other += 1;
      }
    });
    res.once('close', () => {
      if (!finished) counters.cancelled += 1;
    });

    handle(req, res);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createApp();
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log(server.address().port);
  });
}
