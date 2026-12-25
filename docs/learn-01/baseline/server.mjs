import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

// Contrato de entrega: editar solo server.mjs, sin dependencias.
// Conservar createApp(handle), el paso de las demás solicitudes a handle
// y el arranque directo. El estado pertenece a cada servidor por separado.
export function createApp(handle = (_req, res) => res.end('ok')) {
  return createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/response-types') {
      res.writeHead(501).end();
      return;
    }
    handle(req, res);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createApp();
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log(server.address().port);
  });
}
