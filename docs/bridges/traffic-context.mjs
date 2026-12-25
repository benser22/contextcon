import {connect} from 'node:net';
import {createHash} from 'node:crypto';
const socket=connect(process.env.CONTEXTCON_PIPE);
let data=Buffer.alloc(0),received=false,ok=false;
socket.setTimeout(30000,()=>socket.destroy());
socket.on('error',()=>socket.destroy());
socket.on('connect',()=>socket.write('READ\n'));
socket.on('data',chunk=>{
 data=Buffer.concat([data,chunk]);
 if(data.length>16384)return socket.destroy();
 if(!received&&data.at(-1)===10){
  const frame=data;data=Buffer.alloc(0);received=true;
  process.stdout.write(frame,()=>socket.write(createHash('sha256').update(frame).digest('hex')+'\n'));
 }else if(received&&data.toString()==='OK\n'){ok=true;socket.end();}
});
socket.on('close',()=>{if(!ok){console.error('Consulta no disponible');process.exitCode=1}});