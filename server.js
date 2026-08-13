// LIVE THE MOMENT room server — run with: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, 'outputs');
const rooms = new Map();
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.jpg':'image/jpeg','.png':'image/png','.css':'text/css'};
function room(id){ if(!rooms.has(id)) rooms.set(id,{state:null,clients:new Set()}); return rooms.get(id); }
function broadcast(id, message){ const current=room(id); const payload=`data: ${JSON.stringify(message)}\n\n`; current.clients.forEach(client=>client.write(payload)); }
function presence(id){ broadcast(id,{type:'presence',count:room(id).clients.size}); }

http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const eventMatch=url.pathname.match(/^\/api\/room\/([A-Za-z0-9-]+)\/events$/);
  const syncMatch=url.pathname.match(/^\/api\/room\/([A-Za-z0-9-]+)\/sync$/);
  if(eventMatch && req.method==='GET'){
    const current=room(eventMatch[1]); res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','Access-Control-Allow-Origin':'*'}); res.write(': connected\n\n'); current.clients.add(res); if(current.state) res.write(`data: ${JSON.stringify({type:'sync',state:current.state})}\n\n`); presence(eventMatch[1]); req.on('close',()=>{current.clients.delete(res);presence(eventMatch[1]);}); return;
  }
  if(syncMatch && req.method==='POST'){
    let body=''; req.on('data',chunk=>body+=chunk); req.on('end',()=>{try{const state=JSON.parse(body);room(syncMatch[1]).state=state;broadcast(syncMatch[1],{type:'sync',state});res.writeHead(204);res.end();}catch{res.writeHead(400);res.end('Invalid room update');}}); return;
  }
  let filePath=path.normalize(path.join(publicDir,url.pathname==='/'?'index.html':url.pathname));
  if(!filePath.startsWith(publicDir)) {res.writeHead(403);return res.end('Forbidden');}
  fs.readFile(filePath,(error,data)=>{if(error){res.writeHead(error.code==='ENOENT'?404:500);return res.end('Not found');}res.writeHead(200,{'Content-Type':types[path.extname(filePath)]||'application/octet-stream'});res.end(data);});
}).listen(process.env.PORT||3000,()=>console.log(`LIVE THE MOMENT is running at http://localhost:${process.env.PORT||3000}`));
