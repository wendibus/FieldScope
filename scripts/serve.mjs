import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, stat } from 'node:fs/promises';
import { UpdateManager, command, revisionValid } from './update-manager.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.PORT??5173);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
let active=path.join(root,'dist'),revision;
try{
 const saved=JSON.parse(await readFile(path.join(root,'.fieldscope/current.json'),'utf8'));
 const expected=path.join(root,'.fieldscope/releases',saved.revision,'dist');
 if(!revisionValid(saved.revision)||saved.active!==expected)throw Error();
 const metadata=JSON.parse(await readFile(path.join(expected,'version.json'),'utf8'));
 if(metadata.revision!==saved.revision)throw Error();
 await stat(path.join(expected,'index.html'));active=expected;revision=saved.revision;
}catch{
 await command('npm',['run','build'],root);
 revision=JSON.parse(await readFile(path.join(active,'version.json'),'utf8')).revision;
}
const manager=new UpdateManager({root,active,revision});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 const host=`127.0.0.1:${port}`;
 // Only same-origin requests to the loopback host can reach update controls.
 if(req.headers.host!==host){res.writeHead(403);res.end();return;}
 const url=new URL(req.url??'/',`http://${host}`);
 if(url.pathname==='/__fieldscope/status'){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(manager.status));return;
 }
 if(url.pathname==='/__fieldscope/check'){
  if(req.method!=='POST'||req.headers.origin!==`http://${host}`||req.headers['x-fieldscope-update']!=='1'){res.writeHead(403);res.end();return;}
  void manager.check();res.writeHead(202,{'Cache-Control':'no-store'});res.end();return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
 let relative;
 try{relative=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'index.html';}catch{res.writeHead(400);res.end();return;}
 if(relative.split('/').some(part=>part==='..'||part.startsWith('.'))||relative.includes('\\')){res.writeHead(403);res.end();return;}
 for(const folder of [manager.active,...manager.history]){
  try{
   const file=path.join(folder,relative);if(!(await stat(file)).isFile())continue;
   const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':relative.startsWith('assets/')?'public, max-age=31536000, immutable':'no-store'});res.end(req.method==='HEAD'?undefined:bytes);return;
  }catch{/* Try a retained previous release for old hashed assets. */}
 }
 res.writeHead(404,{'Cache-Control':'no-store'});res.end('Not found');
});
server.listen(port,'127.0.0.1',()=>{
 console.log(`FieldScope: http://127.0.0.1:${port}/ (automatic updates every 5 minutes)`);
 void manager.check();
});
server.on('error',error=>{console.error(error.message);process.exit(1);});
const interval=setInterval(()=>void manager.check(),5*60*1000);interval.unref();
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{clearInterval(interval);server.close(()=>process.exit(0));});
