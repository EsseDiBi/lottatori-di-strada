/* Local test server: production bytes are untouched; only explicit test queries inject the bridge. */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.BEBA_PORT||4190);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const bridge=await fs.readFile(path.join(root,'tools','beba-test-api.js'),'utf8');
http.createServer(async(req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/__health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,productionRoot:root,externalFallback:false}));return;}
 const name=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).replace(/^\/+/,''),file=path.resolve(root,name);
 if(!(file===root||file.startsWith(root+path.sep))){res.writeHead(403);res.end();return;}
 let bytes;try{bytes=await fs.readFile(file);}catch{res.writeHead(404);res.end('Not found');return;}
 if(name==='index.html'&&(u.searchParams.has('bebaTest')||u.searchParams.has('bebaPreview'))){
  let html=bytes.toString('utf8');const anchor='requestAnimationFrame(loop);\n})();\n</script>';
  if(html.split(anchor).length-1!==1)throw Error('Test injection anchor changed');
  html=html.replace(anchor,'ac=()=>null;muted=true;\n'+bridge+'\n'+anchor);
  if(!u.searchParams.has('pwa'))html=html.replace("if('serviceWorker' in navigator&&window.isSecureContext","if(false&&'serviceWorker' in navigator&&window.isSecureContext");
  bytes=Buffer.from(html);
 }
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
 }catch(e){res.writeHead(500,{'Content-Type':'text/plain'});res.end(String(e.stack||e));}}).listen(port,'127.0.0.1',()=>console.log('BEBA production test http://127.0.0.1:'+port));
