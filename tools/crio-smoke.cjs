'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http');
const { chromium, devices }=require('playwright'),assert=require('node:assert/strict');
const root=p.resolve(__dirname,'..'), out=p.join(root,'prove/crio');
const hook=String.raw`
ac=()=>null; muted=true;
window.crioTest={
 pair:side=>side?[G.f2,G.f1]:[G.f1,G.f2],
 setup:(side=0,e=false,key='baracus')=>{
  const c=ROSTER.find(r=>r.spriteKey==='crio'),d=ROSTER.find(r=>r.spriteKey===key);
  const defs=side?[d,c]:[c,d];showScreen('fight');scr='fight';sel.mode='2p';sel.stage='bustoarsizio'; sel.diff='normal';
  G={mode:'2p',diff:'normal',stage:'bustoarsizio',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
  resetRound(); G.phase='fight';G.phaseT=0;
  const [f,o]=crioTest.pair(side);
  if(e&&!formeUp(f))throw Error('evolution rejected');
  G.hitstop=G.superFreeze=G.slow=G.shake=0;f.meter=100;f.cpu=o.cpu=false;
  f.x=side?600:360;o.x=f.x+(side?-1:1)*75;f.facing=side?-1:1;o.facing=-f.facing;
  held[0]={};held[1]={};press=[{},{}];FX.length=TX.length=0;
 },
 info:()=>({entries:ROSTER.filter(x=>x.spriteKey==='crio').length,size:ROSTER.find(x=>x.spriteKey==='crio').size,gio:ROSTER.find(x=>x.spriteKey==='giojj').size,
 home:TOR.home.crio,baracus:TOR.home.baracus,group:ROSTER.find(x=>x.spriteKey==='crio').group,
 story:TOR.st.lottatori.crio,epica:EPICA.crio,fin:finImg('crio')?.src}),
 setupCommand:(s,t)=>{
  const [f,o]=crioTest.pair(s), fw=f.facing===1?'right':'left', bw=f.facing===1?'left':'right';
  const h=held[s]={}, pr=press[s]={};
  if(t==='punch')pr.p=true;
  if(t==='kick')pr.k=true;
  if(t==='sweep'){h.down=true;pr.k=true;}
  if(t==='cpunch'){h.down=true;h[bw]=true;pr.p=true;}
  if(t==='rise'){h.down=true;pr.p=true;}
  if(t==='throw'){h[fw]=true;pr.p=true;}
  if(t==='ranged')pr.z=true;
  if(t==='special')pr.s=true;
  if(t==='super'){f.meter=100;pr.x=true;}
  if(t==='evolution'){f.meter=100;pr.evo=true;}
  if(t==='air'){h.up=true;step();held[s]={};press[s]={p:true};}
  step();held[s]={};press[s]={};
  return f.atk?.type||f.def.lv||0;
 },
 ticks:n=>{for(let i=0;i<n;i++)step();},
 snap:s=>{const [f,o]=crioTest.pair(s);return {f:f.hp,o:o.hp,ff:f.def.lv||0,ft:f.atk?.type,of:o.def.lv||0,state:f.state,place:G.stage,win:G.winner,render:P.map(p=>p.art).filter(Boolean)};},
 move:(s,e,t,key)=>{
  crioTest.setup(s,e,key);const [f,o]=crioTest.pair(s),before=o.hp;
  if(t==='ranged') o.x=f.x+f.facing*202;
  if(t==='air')o.x=f.x+f.facing*61;
  if(t==='throw')o.x=f.x+f.facing*64;
  const initial=crioTest.setupCommand(s,t);let recoveredAt=null,render=new Set();
  for(let n=0;n<200;n++){step();for(const p of P)if(p.art)render.add(p.art);if(recoveredAt===null&&!f.atk&&f.onGround&&!f.stun)recoveredAt=n;}
  return {initial,damage:before-o.hp,recoveredAt,render:[...render],state:crioTest.snap(s)};
 },
 counter:(s,e,mode)=>{
  crioTest.setup(s,e);const [f,o]=crioTest.pair(s);
  o.x=f.x+f.facing*64;
  const fe=f.hp,oe=o.hp,initial=crioTest.setupCommand(s,'special');
  const seek=e?4:5;
  for(let n=0;n<(mode==='late'?20:seek);n++)step();
  const beforeIncoming=o.hp; // a late attack may arrive after the ordinary palm already landed
  if(mode==='throw'){
    startAtk(o,'throw'); o.atk.f=4;
  } else if(mode==='empty'){
    o.x=f.x+f.facing*180;startAtk(o,'punch');o.atk.f=3;
  } else if(mode==='projectile'){
    // Same hit() path as ranged contacts, inside counter's window.
    for(let n=0;n<3;n++)step();
    hit(o,f,9,3,16,{proj:true});
  } else {startAtk(o,'punch');o.atk.f=3;}
  let art=new Set();for(let n=0;n<88;n++){step();for(const p of P)if(p.art)art.add(p.art);}
  return {initial,fd:fe-f.hp,od:oe-o.hp,afterIncoming:beforeIncoming-o.hp,recovered:!f.atk,art:[...art]};
 },
 evade:(side,mode)=>{
  crioTest.setup(side,false);const [f,o]=crioTest.pair(side);o.x=f.x+f.facing*155;
  const hp=o.hp;crioTest.setupCommand(side,'ranged');crioTest.ticks(13);
  if(mode==='low'){const back=o.facing===1?'left':'right';held[1-side]={[back]:true,down:true};}
  if(mode==='jump'){o.onGround=false;o.y=GROUND-148;o.vy=-2;o.state='jump';}
  crioTest.ticks(28);return hp-o.hp;
 },
 visual:(s,e,t)=>{
  crioTest.setup(s,e); const [f,o]=crioTest.pair(s);
  if(t==='ko'||t==='hit'||t==='down'){f.state=t; if(t==='ko')f.hp=0;}
  if(t==='super'||t==='ranged'||t==='rise'){
    if(t==='ranged')o.x=f.x+f.facing*240;
    crioTest.setupCommand(s,t);
    for(let n=0;n<110;n++){step();if((t==='rise'&&f.atk?.f>=f.atk.m.s+2)||(t!=='rise'&&P.some(p=>p.crio)))break;}
  }
  G.shake=G.hitstop=G.superFreeze=G.slow=0;render();
 },
 render:()=>{if(scr==='select'){drawCards();drawBigSel();}else render();},
 raw:()=>G,
 testSuper:(s,e,dist,mode)=>{
   crioTest.setup(s,e);
   const [f,o]=crioTest.pair(s); f.x=s?860:100;o.x=f.x+f.facing*dist;
   const hp=o.hp;const initial=crioTest.setupCommand(s,'super'),afterStart=f.meter;
   const art=new Set();let damageFrames=0,last=hp;
   for(let i=0;i<145;i++){
     if(mode==='block'){held[1-s]={[o.facing===1?'left':'right']:true};}
     if(mode==='air'){o.state='jump';o.onGround=false;o.y=GROUND-230;o.vy=0;}
     step(); for(const p of P)if(p.art)art.add(p.art);
     if(o.hp<last-0.01){damageFrames++;last=o.hp;}
   }
   return {initial,afterStart,damage:hp-o.hp,damageFrames,art:[...art],recovered:!f.atk};
 },
 testGuard:(s,e)=>{
   crioTest.setup(s,e);
   const [f,o]=crioTest.pair(s), hp=o.hp;
   held[1-s]={[o.facing===1?'left':'right']:true};
   crioTest.setupCommand(s,'super');crioTest.ticks(95);return hp-o.hp;
 },
 testEvolution:s=>{
   crioTest.setup(s);const [f]=crioTest.pair(s);crioTest.setupCommand(s,'evolution');
   crioTest.ticks(35);const level=f.def.lv;formeDown(f);return {level,after:f.def.lv||0};
 },
 trophy:()=>{
   const r=ROSTER.find(x=>x.spriteKey==='crio'),sp=trofeoPose(r);
   return {art:sp.guardia.src,scale:r.size,complete:sp.guardia.complete,epica:EPICA.crio};
 }
};
`;
async function main(){
 await fs.mkdir(out,{recursive:true});
 const raw=(await fs.readFile(p.join(root,'index.html'),'utf8')).replace(/\r\n/g,'\n');
 const marker='requestAnimationFrame(loop);\n})();\n</script>';
 assert.equal(raw.split(marker).length,2);
 const html=raw.replace(marker,hook+'\n})();\n</script>');
 const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'), f=p.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(f===root||f===p.join(root,'index.html')){
   res.setHeader('content-type','text/html');res.end(u.searchParams.has('raw')?raw:html);return;
  }
  if(!f.startsWith(root+p.sep)){res.writeHead(404).end();return;}
  try{const b=await fs.readFile(f);res.setHeader('content-type',types[p.extname(f)]||'application/octet-stream');res.end(b);}
  catch{res.writeHead(404).end();}
 }).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const launch={executablePath:process.env.CRIO_CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']};
 const b=await chromium.launch(launch);
 const res={checks:[],errors:[],localResourceFailures:[]}; const check=(name,ok,details)=>res.checks.push({name,ok:!!ok,details});
 const url='http://127.0.0.1:'+server.address().port;
 const context=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'}),page=await context.newPage();
 await context.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 const observe=pg=>{
  pg.on('pageerror',e=>res.errors.push(e.message));
  pg.on('response',x=>{if(x.status()>=400&&x.url().startsWith(url))res.localResourceFailures.push(x.url().slice(url.length));});
 };
 observe(page);
 try{
  await page.goto(url,{waitUntil:'load',timeout:90000});await page.waitForFunction('window.crioTest');
  const info=await page.evaluate(()=>crioTest.info());check('one CRIO; shared BARACUS arena; Gio height; pub group and story',info.entries===1&&info.home===info.baracus&&info.size===info.gio&&info.group==='Rugbysti'&&info.fin,info);
  await page.reload({waitUntil:'load'});check('saved roster reload does not duplicate',(await page.evaluate(()=>crioTest.info())).entries===1);
  const trof=await page.evaluate(()=>crioTest.trophy());check('Trophy renderer gets matching guard and original story',trof.art.endsWith('base-guard.png')&&trof.complete&&trof.epica.length===2,trof);
  const png=(await fs.readdir(p.join(root,'img/crio'))).filter(x=>x.endsWith('.png')).map(x=>'img/crio/'+x).concat('img/finali/crio.png');
  const art=await page.evaluate(paths=>Promise.all(paths.map(src=>new Promise(r=>{const i=new Image();i.onload=()=>r([src,i.naturalWidth,i.naturalHeight]);i.onerror=()=>r([src,0,0]);i.src=src;}))),png);
  check('All authored images load ('+art.length+')',art.every(x=>x[1]&&x[2]),art);
  for(const s of [0,1])for(const e of [false,true]){
   for(const t of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','super']){
    const o=await page.evaluate(([s,e,t])=>crioTest.move(s,e,t,'baracus'),[s,e,t]);
    check('side '+s+' evolved '+e+' '+t,o.damage>0&&o.recoveredAt!==null,o);
   }
   for(const mode of ['ontime','late','empty','projectile','throw']){
    const o=await page.evaluate(([s,e,m])=>crioTest.counter(s,e,m),[s,e,mode]);
    const good=mode==='ontime'?o.fd===0&&o.od>0:mode==='empty'?o.fd===0&&o.od===0:mode==='late'?o.fd>0&&o.afterIncoming===0:o.fd>0&&o.od===0;
    check('side '+s+' evolved '+e+' counter '+mode,good&&o.recovered,o);
   }
   const ko=await page.evaluate(([s,e])=>{crioTest.setup(s,e); const [f,o]=crioTest.pair(s);o.hp=1;crioTest.setupCommand(s,'super');crioTest.ticks(100);return crioTest.snap(s);},[s,e]);
   check('side '+s+' evolved '+e+' KO via super',ko.win===s,ko);
   for(const [dist,mode] of [[75,'hit'],[176,'hit'],[420,'hit'],[700,'hit'],[720,'block'],[420,'air']]){
     const q=await page.evaluate(x=>crioTest.testSuper(...x),[s,e,dist,mode]);
     check('side '+s+' evolved '+e+' super '+dist+' '+mode,q.initial==='sup'&&q.afterStart===0&&q.recovered&&
       (mode==='hit'?q.damageFrames===1&&q.damage>0&&q.art.includes(e?'punto-fermo':'clac'):q.damageFrames===0&&q.damage===0),q);
   }
   const block=await page.evaluate(([s,e])=>crioTest.testGuard(s,e),[s,e]);
   check('side '+s+' evolved '+e+' guarded super only chips',block>0&&block<8,block);
  }
  for(const s of [0,1])for(const mode of ['hit','jump','low']){
   const o=await page.evaluate(([s,m])=>crioTest.evade(s,m),[s,mode]);check('Panca side '+s+' '+mode,mode==='hit'?o>0:o===0,o);
  }
  for(const s of [0,1]){
    const ev=await page.evaluate(s=>crioTest.testEvolution(s),s);
    check('side '+s+' player evolution and reversion',ev.level===2&&ev.after===0,ev);
  }
  for(const [e,t] of [[false,'guard'],[true,'guard'],[false,'super'],[true,'super'],[false,'ranged'],[true,'rise'],[true,'ko'],[false,'hit']]){
   const side=e?1:0;await page.evaluate(([s,e,t])=>crioTest.visual(s,e,t),[side,e,t]);await page.locator('#game').screenshot({path:p.join(out,'test-'+(e?'evolved':'base')+'-'+t+'.png')});
  }
  const mc=await b.newContext({...devices['Pixel 7'],viewport:{width:915,height:412},serviceWorkers:'block'});const m=await mc.newPage();observe(m);
  await mc.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
  await m.goto(url,{waitUntil:'load'});await m.waitForFunction('window.crioTest');
  await m.evaluate(()=>{crioTest.setup(0,false);document.querySelector('#pad').hidden=false;});
  await m.dispatchEvent('#pad .bs','pointerdown',{pointerId:17,pointerType:'touch',bubbles:true});await m.evaluate(()=>crioTest.ticks(1));await m.dispatchEvent('#pad .bs','pointerup',{pointerId:17,pointerType:'touch',bubbles:true});
  const mt=await m.evaluate(()=>crioTest.snap(0));check('emulated Android pointer triggers special',mt.ft==='sbuff',mt);
  await mc.close();
 } finally {
  await b.close(); await new Promise(r=>server.close(r));
  check('No JS page errors',res.errors.length===0,res.errors);
  check('No CRIO local resource failures',!res.localResourceFailures.some(s=>s.includes('crio')),res.localResourceFailures);
  await fs.writeFile(p.join(out,'smoke.json'),JSON.stringify(res,null,2)+'\n');
 }
 const bad=res.checks.filter(x=>!x.ok);console.log(JSON.stringify({passed:res.checks.length-bad.length,failed:bad},null,2));if(bad.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
