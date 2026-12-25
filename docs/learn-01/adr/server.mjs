import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

function isEventStream(value) {
  if (Array.isArray(value)) {
    if (value.length !== 1) return false;
    value = value[0];
  }
  if (value === undefined || value === null) return false;
  const mediaType = String(value).split(';', 1)[0].trim().toLowerCase();
  return mediaType === 'text/event-stream';
}

function trackResponse(res, counters) {
  const headers = new Map();
  let settled = false;

  const remember = (name, value) => {
    headers.set(String(name).toLowerCase(), value);
  };

  const originalSetHeader = res.setHeader;
  const originalAppendHeader = res.appendHeader;
  const originalRemoveHeader = res.removeHeader;
  const originalWriteHead = res.writeHead;

  res.setHeader = function setHeader(name, value) {
    const result = originalSetHeader.call(this, name, value);
    remember(name, value);
    return result;
  };

  if (typeof originalAppendHeader === 'function') {
    res.appendHeader = function appendHeader(name, value) {
      const result = originalAppendHeader.call(this, name, value);
      remember(name, this.getHeader(name));
      return result;
    };
  }

  res.removeHeader = function removeHeader(name) {
    const result = originalRemoveHeader.call(this, name);
    headers.delete(String(name).toLowerCase());
    return result;
  };

  res.writeHead = function writeHead(statusCode, statusMessage, maybeHeaders) {
    let suppliedHeaders;
    if (typeof statusMessage === 'string') {
      suppliedHeaders = maybeHeaders;
    } else if (statusMessage !== undefined) {
      suppliedHeaders = statusMessage;
    } else {
      suppliedHeaders = maybeHeaders;
    }

    const result = originalWriteHead.apply(this, arguments);

    if (Array.isArray(suppliedHeaders)) {
      for (let index = 0; index + 1 < suppliedHeaders.length; index += 2) {
        const name = suppliedHeaders[index];
        const value = suppliedHeaders[index + 1];
        if (name && value !== undefined) remember(name, value);
      }
    } else if (suppliedHeaders && typeof suppliedHeaders === 'object') {
      for (const name of Object.keys(suppliedHeaders)) {
        const value = suppliedHeaders[name];
        if (name && value !== undefined) remember(name, value);
      }
    }

    return result;
  };

  const complete = () => {
    if (settled) return;
    settled = true;
    if (isEventStream(headers.get('content-type'))) {
      counters.eventStream += 1;
    } else {
      counters.other += 1;
    }
  };

  res.once('finish', complete);
  res.once('close', () => {
    if (settled) return;
    if (res.writableFinished) {
      complete();
    } else {
      settled = true;
      counters.cancelled += 1;
    }
  });
}

// Contrato de entrega: editar solo server.mjs, sin dependencias.
// Conservar createApp(handle), el paso de las demás solicitudes a handle
// y el arranque directo. El estado pertenece a cada servidor por separado.
export function createApp(handle = (_req, res) => res.end('ok')) {
  const counters = { eventStream: 0, other: 0, cancelled: 0 };

  return createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/response-types') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(counters));
      return;
    }
    trackResponse(res, counters);
    handle(req, res);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createApp();
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log(server.address().port);
  });
}
