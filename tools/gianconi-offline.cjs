'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=p.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'), f=p.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!f.startsWith(root+p.sep)){res.writeHead(404).end();return;}
  try{const b=await fs.readFile(f);res.setHeader('content-type',types[p.extname(f)]||'application/octet-stream');res.end(b);}
  catch{res.writeHead(404).end();}
 }).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const launch={executablePath:process.env.GIAN_CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']};
 const b=await chromium.launch(launch);
 try{
  const c=await b.newContext({serviceWorkers:'allow'}),pg=await c.newPage();const origin='http://127.0.0.1:'+server.address().port;
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await pg.goto(origin+'/index.html',{waitUntil:'load',timeout:90000});
  const until=Date.now()+150000;
  let ready=false;
  while(Date.now()<until){
    ready=await pg.evaluate(async()=>!!navigator.serviceWorker.controller&&!!(await caches.match(new URL('__lds_snapshot_ready__',location.href))));
    if(ready)break;
    await new Promise(r=>setTimeout(r,350));
  }
  assert(ready,'Worker must activate and verified snapshot must be ready');
  const inventory=await pg.evaluate(async()=>{
    const names=await caches.keys(), sources=[];for(const k of names)for(const r of await (await caches.open(k)).keys())sources.push(new URL(r.url).pathname);
    return {snapshot:names.find(n=>n.includes('lds-snapshot-')),files:sources.length, sample:sources.slice(0,8),crio:sources.filter(s=>s.startsWith('/img/gianconi/')||s==='/img/gianconi.js'||s==='/img/finali/gianconi.png')};
  });
  const expected=(await fs.readdir(p.join(root,'img/gianconi'))).length+2;
  console.log(JSON.stringify({inventory,expected}));
  assert.equal(inventory.crio.length,expected);
  await c.setOffline(true);await pg.reload({waitUntil:'load',timeout:90000});
  const offline=await pg.evaluate(async()=>{
    const models=[...new Set([...Object.values(Gianconi.pack(false)),...Object.values(Gianconi.pack(true))].filter(x=>typeof x==='string'))];
    models.push('img/gianconi/roll.png','img/gianconi/giant-roll.png','img/gianconi/sunnyday.png','img/finali/gianconi.png','img/vignette/inc_gianconi.jpg','img/vignette/inc_buddy.jpg','img/finali/buddhabuddy.png','img/finali/gianconi_colosso.png','img/buddy/gold-guard.png');
    return await Promise.all(models.map(src=>new Promise(r=>{const i=new Image();i.onload=()=>r([src,i.naturalWidth]);i.onerror=()=>r([src,0]);i.src=src;})));
  });
  assert(offline.every(x=>x[1]));const result={inventory,offline,success:true};
  console.log(JSON.stringify({files:inventory.files,crio:inventory.crio.length,offline:offline.length,success:result.success}));
  await fs.writeFile(p.join(root,'prove/gianconi/offline.json'),JSON.stringify(result,null,2)+'\n');
 } finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
