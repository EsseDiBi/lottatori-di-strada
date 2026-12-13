'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=p.resolve(__dirname,'..');
const marker='requestAnimationFrame(loop);\n})();\n</script>';
const hook=String.raw`
window.__gianUI={
  list:()=>ROSTER.filter(f=>f.spriteKey===Gianconi.colKey).length,
  base:()=>ROSTER.filter(f=>f.spriteKey==='gianconi').length,
  activate:({arc,base,boost})=>{
    const f=G.f1; G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;f.cpu=false;G.f2.cpu=false;f.onGround=true;f.state='idle';f.atk=null;f.meter=100;
    const before={level:f.def.lv||0,form:f.def.lvSP||null,speed:f.def.speed,damage:f.def.dmgMul||1,defense:f.def.defMul||1};
    const color=[];const paint=formeAuraImg;formeAuraImg=c=>{color.push(c);return null;};
    if(boost){
      press[0]={evo:true}; step();
      const boostedDef=f.def;
      G.hitstop=G.superFreeze=G.slow=0;f.atk=null;f.onGround=true;f.state='idle';f.meter=100;
      if(!base){const repeat=formeCan(f);if(repeat)formeUp(f);if(f.def!==boostedDef)throw Error('stacked boost');}
    }
    try{formeAura(ctx,f,480,GROUND,1);} finally{formeAuraImg=paint;}
    return {before,color,level:f.def.lv||0,form:f.def.lvSP||null,boost:!!f.gianPower,speed:f.def.speed,damage:f.def.dmgMul||1,defense:f.def.defMul||1,reset:(()=>{
      resetRound();return {level:G.f1.def.lv,boost:!!G.f1.gianPower};
    })()};
  },
  colArc:()=>{
    const i=ROSTER.findIndex(x=>x.spriteKey===Gianconi.colKey);
    localStorage.setItem('lds-arcade','1');localStorage.setItem('lds-arcade-me','max');sel.picks[0]=i;
    let found=false;for(let j=0;j<20;j++){window.__arcTutti.goK(Gianconi.colKey,'hard');if(ARC.list.includes('mb_gianconi'))found=true;}
    return {me:G.d1.spriteKey,found,arc:!!G.arc,story:G.pages?.[0]?.img};
  },
  baseCouldFace:()=>{
    localStorage.setItem('lds-arcade','1');localStorage.setItem('lds-arcade-me','gianconi');
    for(let i=0;i<50;i++){window.__arcTutti.goK('gianconi','hard');if(ARC.list.includes('mb_gianconi'))return true;}
    return false;
  },
  colEnding:()=>{
    ARC.i=ARC.list.length;startMatch();G.wins=[2,0];G.winner=0;torWin();
    return {phase:G.phase,source:finImg(G.d1.spriteKey)?.src,character:G.d1.spriteKey,story:TOR.st.lottatori[G.d1.spriteKey]?.finale};
  },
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
  const errors=[];pg.on('pageerror',e=>{errors.push(String(e));console.error(e)});
  const open=()=>pg.goto(origin+'/index.html#debug',{waitUntil:'load',timeout:65000});
  await open();await pg.waitForFunction(()=>!!window.__gianUI,null,{timeout:6000});
  assert.equal(await pg.evaluate(()=>__gianUI.list()),0);
  assert.equal(await pg.evaluate(()=>__gianUI.base()),1);
  await pg.evaluate(()=>__gianUI.menu());
  await pg.locator('#m-mon').click();
  const worldBase=pg.locator('#monSet button[data-k="gianconi"]');
  assert.equal(await pg.locator('#monSet button[data-k="gianconi_colosso"]').count(),0);
  await worldBase.click();await worldBase.click();
  await pg.locator('#monBar').getByRole('button',{name:'Sorteggia e inizia'}).waitFor({timeout:3000});
  await pg.locator('#monBar').getByRole('button',{name:'Esci',exact:true}).click();
  await pg.evaluate(()=>__gianUI.menu());
  await pg.locator('#nextBtn').click();
  await pg.getByRole('button',{name:'GIANCONI',exact:true}).click();
  await pg.locator('#nextBtn').click();
  await pg.locator('#arenas [data-k="grecia"]').click();
  await pg.locator('#nextBtn').click();
  await pg.waitForFunction(()=>__gianUI.player()==='gianconi');
  const normal=await pg.evaluate(()=>__gianUI.activate({arc:false,base:true,boost:true}));
  assert.equal(normal.before.level,0);assert.equal(normal.level,2);assert.equal(normal.form,'gianconi_marmo');assert.deepEqual(normal.color,[]);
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
  await pg.locator('#salaPick').getByRole('button',{name:'COLOSSO GIANCONI',exact:true}).click();
  await pg.locator('.salaBio').filter({hasText:'mocassini'}).waitFor();
  await pg.locator('#salaCv').waitFor();
  assert.match(await pg.locator('#salaBody').innerText(),/Vinci l’Arcade con COLOSSO GIANCONI/);
  if(touch)await pg.screenshot({path:p.join(root,'prove/gianconi/trophy-touch.png')});
  await pg.locator('#salaX').click();
  const chance=await pg.evaluate(()=>__gianUI.baseCouldFace());assert(chance);
  const arc=await pg.evaluate(()=>__gianUI.colArc());assert.deepEqual(arc,{me:'gianconi_colosso',found:false,arc:true,story:'inc_gianconi'});
  const boost=await pg.evaluate(()=>__gianUI.activate({arc:true,base:false,boost:true}));
  assert.equal(boost.before.level,2);assert.equal(boost.level,2);assert.equal(boost.form,boost.before.form);assert.equal(boost.speed,boost.before.speed);
  assert(boost.boost&&boost.damage>boost.before.damage&&boost.defense<boost.before.defense);
  assert.deepEqual(boost.color,['#ffffff']);assert.deepEqual(boost.reset,{level:2,boost:false});
  const end=await pg.evaluate(()=>__gianUI.colEnding());assert.equal(end.phase,'finale');assert(end.source.endsWith('/img/finali/gianconi_colosso.png'));assert(end.story[0].includes('Colosso'));
  await pg.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();if(im.naturalWidth!==960)throw Error('wrong Colosso finale');},end.source);
  await pg.waitForFunction(()=>{const a=__gianUI.asset();return a.scene===640&&a.finale===480&&a.guard>0&&a.portrait.endsWith('marble-portrait.png');});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({touch,won,asset:await pg.evaluate(()=>__gianUI.asset()),errors}));
  await cx.close();
 }
 }finally{if(b)await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
