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
    res.once('finish', () => {
      finished = true;
      if (isEventStream(res.getHeader('content-type'))) {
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
