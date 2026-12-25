// Only run in a child after a submission has been fixed.
const { createApp } = await import('./' + process.argv[2] + '.mjs');
const [scenario,fault] = process.argv.slice(3);
const sse = 'text/event-stream';
const plain = 'text/plain';
const server = createApp((_req,res) => {
  switch (scenario) {
    case 'ordinary': res.setHeader('Content-Type',plain); break;
    case 'params': res.setHeader('Content-Type',sse+'; charset=utf-8'); break;
    case 'removed':
      res.setHeader('Content-Type',sse);
      res.removeHeader('Content-Type');
      break;
    case 'replaced':
      res.setHeader('Content-Type',sse);
      res.setHeader('Content-Type','application/json');
      break;
    case 'object': res.writeHead(200,{'Content-Type':sse}); break;
    case 'flat':
      res.setHeader('Content-Type',plain);
      res.writeHead(200,['X-Example','1','Content-Type',sse]);
      break;
    case 'abort':
      res.setHeader('Content-Type',sse);
      res.write('event: open\n\n');
      res.on('close', () => process.send('closed'));
      return;
    case 'complete':
      res.setHeader('Content-Type',sse);
      res.on('close', () => process.send('closed'));
      break;
    default: throw new Error('unexpected request');
  }
  res.end('{}');
}, ...(process.argv[2] === 'reference' ? [fault] : []));
server.listen(0,'127.0.0.1', () => process.send(server.address().port));
