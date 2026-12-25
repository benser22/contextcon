import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

// Contrato de entrega: editar solo server.mjs, sin dependencias.
// Conservar createApp(handle), el paso de las demás solicitudes a handle
// y el arranque directo. El estado pertenece a cada servidor por separado.
export function createApp(handle = (_req, res) => res.end('ok')) {
  const counts = { eventStream: 0, other: 0, cancelled: 0 };

  return createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/response-types') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(counts));
      return;
    }

    let finished = false;

    res.once('finish', () => {
      finished = true;
      const contentType = res.getHeader('content-type');
      const mediaType = String(contentType ?? '')
        .split(';', 1)[0]
        .trim()
        .toLowerCase();

      if (mediaType === 'text/event-stream') counts.eventStream++;
      else counts.other++;
    });

    res.once('close', () => {
      if (!finished) counts.cancelled++;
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
