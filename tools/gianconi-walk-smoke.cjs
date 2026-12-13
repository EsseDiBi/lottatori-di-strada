'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=p.resolve(__dirname,'..'), marker='requestAnimationFrame(loop);\n})();\n</script>';
const hook=String.raw`
const bs={
 setup:(who,variant,side)=>{
  const i=ROSTER.findIndex(r=>r.spriteKey===who),o=ROSTER.findIndex(r=>r.spriteKey==='max');
  sel.picks=side?[o,i]:[i,o];sel.mode='2p';sel.diff='normal';sel.stage='himalaya';
  if(variant==='miniboss'){
   sel.mode='arcade';sel.diff='hard';sel.picks[0]=o;ARC.v2=1;ARC.diff='hard';ARC.i=5;ARC.list=[0,1,2,3,4,'mb_gianconi',0,1,2,3,'mecha'];
  }
  startMatch();if(variant==='miniboss')G.mode='2p';G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;G.phaseT=0;
  let f=side?G.f2:G.f1,t=side?G.f1:G.f2;
  f.state='idle';f.y=GROUND;f.onGround=true;f.atk=null;f.cpu=t.cpu=false;
  f.x=side?650:310;t.x=side?130:830;f.facing=side?-1:1;
  if(variant==='evolved'){f.meter=100;formeUp(f);G.hitstop=G.superFreeze=G.slow=0;}
  held[0]={};held[1]={};press[0]={};press[1]={};
  return {sprite:f.def.spriteKey,name:f.def.name,size:f.def.size,level:f.def.lv||0,form:f.def.lvSP||null};
 },
 ready:async side=>{
  const f=side?G.f2:G.f1, prefix=Gianconi.marble(f)?'marbleWalk':'baseWalk';
  for(let n=0;n<100;n++){const sp=rosaSP(f);if(sp&&[1,2,3,4].every(i=>sp[prefix+i]?.complete&&sp[prefix+i]?.naturalWidth))return;await new Promise(r=>setTimeout(r,25));}
  throw Error('Marble walk sprites did not load from equipped pack');
 },
 take:(side,mode)=>{
  const f=side?G.f2:G.f1;
  const n=mode==='forward'?1:-1, absolute=n*f.facing, key=absolute>0?'right':'left';
  const start=f.x, frames=[], grounded=[], flip=[];
  held[side]={[key]:true};f.t=0;
  for(let i=0;i<54;i++){
   step();
   const sp=rosaSP(f);const im=Gianconi.drawnWalk(f,sp); const out=[];
   const c={save(){},restore(){},translate(){},scale(x){flip.push(x)},rotate(){},drawImage(img,x,y,w,h){out.push({src:img.src||im?.src||'',y,h})}};
   try{drawSprite(c,f,0,GROUND,1,sp)}catch(e){if(!out.length)throw e;}
   if(im&&out.length){const at=[1,2,3,4].find(i=>im===sp[(Gianconi.marble(f)?'marbleWalk':'baseWalk')+i]);if(at)frames.push(at);grounded.push(f.onGround&&f.state===(mode==='forward'?'walk':'walkb')&&Math.abs(out[0].y+out[0].h)<0.001);}
  }
  held[side]={};
  return {dx:f.x-start,frames:frames.filter((v,i)=>!i||v!==frames[i-1]),grounded:grounded.every(Boolean),flip:flip[0],x:f.x};
 }
};window.gianconiWalkSmoke=bs;
`;
(async()=>{
 const html=await fs.readFile(p.join(root,'index.html'),'utf8');assert.equal(html.split(marker).length,2);
 const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
 const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'),f=p.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!f.startsWith(root+p.sep)){res.writeHead(403).end();return;}
 res.setHeader('content-type',types[p.extname(f)]||'application/octet-stream');
 res.end(f===p.join(root,'index.html')?html.replace(marker,hook+marker):await fs.readFile(f));}catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.BALANCE_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const touch of [false,true]){
  const cx=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:800},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  const pg=await cx.newPage(), origin='http://127.0.0.1:'+server.address().port;
  await pg.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await pg.addInitScript(()=>{window.requestAnimationFrame=()=>0;localStorage.setItem('lds-gianconi-arcade-hard','1');});const errors=[];
  pg.on('pageerror',e=>errors.push(String(e)));await pg.goto(origin+'/index.html',{waitUntil:'load',timeout:65000});await pg.waitForFunction(()=>!!window.gianconiWalkSmoke);
  await pg.evaluate(async()=>{for(const n of [1,2,3,4]){const i=new Image();i.src='img/gianconi/marble-walk-'+n+'.png';await i.decode();}});
  const samples=[];
  for(const [who,variant,side] of [['gianconi','base',0],['gianconi','base',1],['gianconi','evolved',0],['gianconi_colosso','marble',0],['gianconi_colosso','marble',1],['gianconi','miniboss',1]]){
   for(const mode of ['forward','reverse']){
    const get=await pg.evaluate(async ([a,b,c,mode])=>{ const state=gianconiWalkSmoke.setup(a,b,c); await gianconiWalkSmoke.ready(c); return {state,move:gianconiWalkSmoke.take(c,mode)};},[who,variant,side,mode]);
    assert.equal(get.state.size,variant==='base'?.99:1.62); assert.equal(Math.sign(get.move.dx),(side?-1:1)*(mode==='forward'?1:-1));
    if(variant==='base'){assert.equal(new Set(get.move.frames).size,4);assert(get.move.grounded);assert.equal(get.move.flip,side?-1:1);assert(Math.abs(Math.abs(get.move.dx)-(mode==='forward'?246.78:185.085))<.05);}
    else{assert.equal(get.state.form,'gianconi_marmo');assert.equal(new Set(get.move.frames).size,4);assert(get.move.grounded);assert.equal(get.move.flip,side?-1:1);assert(Math.abs(get.move.dx)>40&&Math.abs(get.move.dx)<140);}
    samples.push({who,variant,side,mode,...get});
   }
  }
  assert.deepEqual(errors,[]); console.log(JSON.stringify({touch,samples,errors}));await cx.close();
 }
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
