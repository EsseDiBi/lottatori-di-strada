'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=p.resolve(__dirname,'..');
const marker='requestAnimationFrame(loop);\n})();\n</script>';
const hook=String.raw`
window.__gianUI={
  list:()=>ROSTER.filter(f=>f.spriteKey==='gianconi').length,
  key:KEY,
  asset:()=>({scene:(window.__gianScene||=Object.assign(new Image(),{src:'img/vignette/inc_gianconi.jpg'})).naturalWidth,finale:finImg('gianconi')?.naturalWidth,portrait:PORTC.mb_gianconi,guard:SPRITES.gianconi?.guardia?.naturalWidth}),
  play:(d,w,op='mb_gianconi')=>{
    const i=ROSTER.findIndex(f=>f.spriteKey==='max');if(i<0) throw Error('Max missing');
    sel.mode='arcade';sel.diff=d;sel.picks[0]=i;ARC.v2=1;ARC.diff=d;ARC._sb=[];ARC.i=5;
    ARC.list=[0,1,2,3,4,op,'mb_max','mb_yoghi',0,1,'mecha'];
    startMatch();
    const seen={model:G.f2.def.lv||0,home:G.stage,opp:G.d2.subKey,scene:G.pages?.map(x=>x.img)??[]};
    arcResult(w,w===0?G.f1:G.f2,w===0?G.f2:G.f1);
    const unlocked=window.__gianUI.list();goMenu();
    return {seen,unlocked,key:localStorage.getItem('lds-gianconi-arcade-hard')};
  },
  menu:goMenu, stage:()=>G?.stage,player:()=>G?.d1?.spriteKey
};
`;
(async()=>{
 const html=await fs.readFile(p.join(root,'index.html'),'utf8');
 assert.equal(html.split(marker).length,2);
 const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
 const server=http.createServer(async(req,res)=>{
  try{const u=new URL(req.url,'http://127.0.0.1'), f=p.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!f.startsWith(root+p.sep)){res.writeHead(403).end();return;}
  res.setHeader('content-type',types[p.extname(f)]||'application/octet-stream');
  res.end(f===p.join(root,'index.html')?html.replace(marker,hook+marker):await fs.readFile(f));
  }catch{res.writeHead(404).end();}
 }).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let b;
 try{
 b=await chromium.launch({executablePath:process.env.GIAN_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const touch of [false,true]){
  const cx=await b.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:800},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  const pg=await cx.newPage(), origin='http://127.0.0.1:'+server.address().port;
  await pg.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const errors=[];pg.on('pageerror',e=>errors.push(String(e)));
  const open=()=>pg.goto(origin+'/index.html',{waitUntil:'load',timeout:65000});
  await open();await pg.waitForFunction(()=>window.__gianUI);
  assert.equal(await pg.evaluate(()=>__gianUI.list()),0);
  if(touch){
    await pg.evaluate(()=>{localStorage.setItem('lds-maxbiondo','1');localStorage.setItem('gian-test-marker','keep');});
    await open();assert.equal(await pg.evaluate(()=>__gianUI.list()),0);
  }
  for(const [d,w] of [['normal',0],['hard',1]]){
    const x=await pg.evaluate(([a,b])=>__gianUI.play(a,b),[d,w]);
    assert.equal(x.unlocked,0);assert.equal(x.key,null);assert.equal(x.seen.model,2);
    assert.equal(x.seen.home,'grecia');assert(x.seen.scene.includes('inc_gianconi'));
  }
  const won=await pg.evaluate(()=>__gianUI.play('hard',0));assert.equal(won.key,'1');assert.equal(won.unlocked,1);
  await open();
  assert.equal(await pg.evaluate(()=>__gianUI.list()),1);
  if(touch)assert(await pg.evaluate(()=>localStorage.getItem('lds-maxbiondo')==='1'&&localStorage.getItem('gian-test-marker')==='keep'));
  await pg.evaluate(()=>__gianUI.menu());
  await pg.locator('#m-sala').click();
  await pg.locator('#salaPick').getByRole('button',{name:'GIANCONI',exact:true}).click();
  await pg.locator('.salaBio').filter({hasText:'mocassini'}).waitFor();
  await pg.locator('#salaCv').waitFor();
  if(touch)await pg.screenshot({path:p.join(root,'prove/gianconi/trophy-touch.png')});
  await pg.locator('#salaX').click();
  await pg.locator('#nextBtn').click();
  const card=pg.getByRole('button',{name:'GIANCONI',exact:true});
  if(touch)await card.tap();else await card.click();
  await pg.locator('#nextBtn').click();
  await pg.locator('#arenas [data-k="grecia"]').click();
  await pg.locator('#nextBtn').click();
  await pg.waitForFunction(()=>__gianUI.stage()==='grecia'&&__gianUI.player()==='gianconi');
  await pg.waitForFunction(()=>{const a=__gianUI.asset();return a.scene===640&&a.finale===480&&a.guard>0&&a.portrait.endsWith('marble-portrait.png');});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({touch,won,asset:await pg.evaluate(()=>__gianUI.asset()),errors}));
  await cx.close();
 }
 }finally{if(b)await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
