import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const assets={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/demo.js':'demo.js','/datos.json':'datos.json','/followups.json':'followups.json'};
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8'};
createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const name=Object.hasOwn(assets,u.pathname)?assets[u.pathname]:null;
 if(!name||req.method!=='GET'){res.writeHead(404);res.end();return;}
 try{const body=readFileSync(new URL(name,import.meta.url));res.writeHead(200,{'content-type':mime[name.split('.').at(-1)],'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(body);}
 catch{res.writeHead(404);res.end();}
}).listen(4186,'127.0.0.1',()=>console.log('Evidence replay: http://127.0.0.1:4186/'));
