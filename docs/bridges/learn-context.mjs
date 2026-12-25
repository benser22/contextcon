import { connect } from 'node:net';
import { createHash } from 'node:crypto';

const socket = connect(process.env.CONTEXTCON_PIPE);
let data = Buffer.alloc(0);
let sent = false;
let done = false;
socket.setTimeout(15000, () => socket.destroy());
socket.on('error', () => socket.destroy());
socket.on('connect', () => socket.write('READ\n'));
socket.on('data', chunk => {
  data = Buffer.concat([data, chunk]);
  if (!sent && data.length === 512 && data[511] === 10) {
    const frame = data;
    data = Buffer.alloc(0);
    sent = true;
    process.stdout.write(frame, () => {
      socket.write(createHash('sha256').update(frame).digest('hex') + '\n');
    });
  } else if (sent && data.toString() === 'OK\n') {
    done = true;
    socket.end();
  } else if (data.length > (sent ? 3 : 512)) socket.destroy();
});
socket.on('close', () => {
  if (!done) {
    console.error('Consulta no disponible');
    process.exitCode = 1;
  }
});
