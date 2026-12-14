'use strict';
const fs=require('node:fs/promises'),p=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=p.resolve(__dirname,'..'), orig='a79243aafa635475649cf5c02b23ceb5ff6539d6';
const override=['index.html','img/forme.js','img/forme_biscio_notturno.js','img/biscio-notturno.js'];
const hook=String.raw`
const bs={
 async setup(side,evo,gap=130){
  const i=ROSTER.findIndex(r=>r.spriteKey==='biscio'),o=ROSTER.findIndex(r=>r.spriteKey==='max');
  sel.picks=side?[o,i]:[i,o];sel.mode='2p';sel.diff='normal';sel.stage='grecia';startMatch();
  G.phase='fight';G.hitstop=G.superFreeze=G.slow=G.phaseT=0;
  let f=side?G.f2:G.f1,t=side?G.f1:G.f2;
  for(const z of [f,t]){z.state='idle';z.onGround=true;z.y=GROUND;z.vy=z.vx=0;z.stun=0;z.cpu=false;}
  f.facing=side?-1:1;t.facing=-f.facing;f.x=side?675:285;t.x=f.x+f.facing*gap;
  for(let i=0;i<2;i++){held[i]={};press[i]={}}
  if(evo){
   FORME_LOAD('biscio_notturno');
   for(let j=0;j<160&&!formePack('biscio_notturno','biscio')?.guardia;j++)await new Promise(r=>setTimeout(r,25));
   f.meter=100;press[side].evo=true;step();
   if(f.def.lvSP!=='biscio_notturno')throw Error('Evoluzione non attivata dal comando');
   G.hitstop=G.superFreeze=G.slow=G.phaseT=0;f._evoT=-1000;G.shake=0;
  }
  return {f,t};
 },
 selPose(f){
   const sp=rosaSP(f), images=[], flips=[];
   const c={save(){},restore(){},translate(){},scale(x){flips.push(x)},rotate(){},drawImage(img){images.push(img)}};
   // Lo stile comune può restituire un canvas senza src: annota
   // il fotogramma effettivo passato dal renderer al trattamento grafico.
   let selected;const paint=spriteLottatore;
   spriteLottatore=(im,key)=>{selected=im;return paint(im,key)};
   try{drawSprite(c,f,0,GROUND,1,sp);}finally{spriteLottatore=paint;}
   const img=selected||images[0];
   return {src:img?.src??'',flip:flips[0]};
 },
 async special(side,evo,which,shoot=false){
  const {f,t}=await bs.setup(side,evo,which==='miss'?480:120);
  if(which==='block')held[t.side]={[t.facing===1?'left':'right']:true};
  const trace=[], actions=[], hits=[];
  const x=f.x, hp=t.hp;press[side].s=true;step();const a=f.atk;
  if(!a)throw Error('Comando speciale non riconosciuto');
  const limits=[a.m.s,a.m.s+1,a.m.s+5,a.m.s+a.m.a+1];
  while(a.f<limits[3]&&trace.length<4){
   let limit=limits[trace.length];let max=200;
   while(a.f<limit&&--max){const before=t.hp;step();if(t.hp!==before)hits.push({f:a.f,state:t.state});}
   if(!max)throw Error('Attacco interrotto');
   const frame=bs.selPose(f);
   trace.push({frame:a.f,src:frame.src.includes('data:')?'embedded':frame.src.split('/').pop(),flip:frame.flip});
   if(shoot){G.shake=0;render();actions.push(document.querySelector('#game').toDataURL());}
  }
  for(let j=0;j<65&&f.atk===a;j++){const before=t.hp;step();if(t.hp!==before)hits.push({f:a.f,state:t.state});}
  return {type:a.type,s:a.m.s,a:a.m.a,r:a.m.r,dmg:a.m.dmg,reach:a.m.reach,dx:f.x-x,y:f.y,loss:hp-t.hp,hits,trace,actions,ended:!f.atk,form:f.def.lvSP};
 },
 async scaling(side){
   const {f,t}=await bs.setup(side,true,250);
   const coefficients={};G.mode='cpu';
   for(const diff of ['easy','normal','hard']){G.diff=diff;coefficients[diff]=riqTara(f);}
   G.mode='2p';coefficients.duel=riqTara(f);
   const hp=t.hp;f.meter=100;press[side].sup=true;step();
   G.hitstop=G.superFreeze=G.slow=0;
   for(let j=0;j<90;j++)step();
   return {coefficients,superDamage:hp-t.hp};
 },
 async moves(side){
   const out=[];
   for(const kind of ['punch','kick','cpunch','sweep','air','throw','rise','ranged']){
    const {f,t}=await bs.setup(side,true,kind==='ranged'?270:65);
    if(kind==='air'){f.state='jump';f.y=GROUND-38;f.vy=-2;f.onGround=false;}
    startAtk(f,kind);
    const m=f.atk?.m;
    const steps=kind==='ranged'?100:65;
    let projectile=null;
    for(let i=0;i<steps;i++){
     step();
     if(!projectile&&P.some(z=>z.o===f))projectile=P.find(z=>z.o===f).kind;
    }
    out.push({kind,created:Boolean(m),damage:100-t.hp,projectile});
   }
   return out;
 },
 async grabs(side){
   const {f}=await bs.setup(side,true,300);
   const sp=rosaSP(f), poses=Object.fromEntries(['guardia','pugno','calcio','camminata1','camminata2','montante','colpito','ko','esodo_carica','esodo_planata1'].map(k=>[k,[sp[k]?.naturalWidth??0,sp[k]?.src?.includes('data:')?'embedded':sp[k]?.src?.split('/').pop()]]));
   const switches=[];
   for(const action of ['guardia','pugno','calcio','incassato','KO']){
     f.atk=null;f.gp=null;f.state='idle';f.stun=0;f.flash=0;f.koT=0;
     if(action==='pugno'||action==='calcio'){
      startAtk(f,action==='pugno'?'punch':'kick');f.atk.f=f.atk.m.s+2;
     }
     if(action==='incassato'){f.state='hit';f.stun=4;}
     if(action==='KO'){f.state='ko';f.koT=15;}
     G.shake=0;render();switches.push(document.querySelector('#game').toDataURL());
   }
   f.atk=null;f.state='idle';f.onGround=true;f.koT=0;f.stun=0;f.meter=100;
   press[side].sup=true;step();
   const sup={type:f.atk?.type,charge:f.gp};G.hitstop=G.superFreeze=G.slow=0;
   for(let j=0;j<18;j++)step();
   sup.active=f.gp;sup.sprite=bs.selPose(f).src.startsWith('data:');
   formeDown(f);const base=!f.def.lvSP&&!BiscioNotturno.enabled(f)&&rosaSP(f)===SPRITES.biscio;
   return {poses,switches,sup,base};
 }
};window.biscioSmoke=bs;
`;
(async()=>{
 const baseline=new Map(override.map(f=>[f,execFileSync('git',['show',orig+':'+f],{cwd:root,maxBuffer:16000000})]));
 const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
 const marker='requestAnimationFrame(loop);\n})();\n</script>';
 let old=false;
 const server=http.createServer(async(req,res)=>{try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname,n=decodeURIComponent(pathname.slice(1)),f=p.resolve(root,n);
  if(!f.startsWith(root+p.sep)){res.writeHead(403).end();return;}
  res.setHeader('content-type',types[p.extname(f)]||'application/octet-stream');
  res.setHeader('cache-control','no-store');
  const b=(old&&baseline.get(n))||await fs.readFile(f);
  res.end(n==='index.html'?b.toString().replace(marker,()=>hook+marker):b);
 }catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BALANCE_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  const runs=[];
  for(old of [true,false]){
   let context=await browser.newContext({viewport:{width:720,height:360},hasTouch:!old,isMobile:!old,serviceWorkers:'block'});
   let pg=await context.newPage(), origin='http://127.0.0.1:'+server.address().port;
   await pg.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const errors=[];pg.on('pageerror',e=>errors.push(String(e)));
   await pg.addInitScript(()=>{window.requestAnimationFrame=()=>0});
   await pg.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:65000});
   await pg.waitForFunction(()=>window.biscioSmoke&&document.querySelector('#game'),null,{timeout:15000});
   const actions=[];
   for(const side of [0,1])for(const evo of [false,true])for(const which of ['hit','block','miss']){
    const x=await pg.evaluate(([a,b,c,ss])=>biscioSmoke.special(a,b,c,ss),[side,evo,which,!old&&side===0&&evo&&which==='hit']);
    if(evo){assert.equal(x.type,'sfonda');assert.equal(x.hits.length,which==='miss'?0:1);assert.equal(x.ended,true);assert(x.trace.every(t=>t.flip===(side?-1:1)));
     if(which==='block')assert.equal(x.hits[0].state,'block');
     if(which==='hit')assert.equal(x.hits[0].state,'hit');
     if(!old)assert.deepEqual(x.trace.map(t=>t.src),['carica.png','ali-1.png','ali-2.png','guardia.png']);
    }else if(!old){assert(x.trace.every(t=>!['carica.png','ali-1.png','ali-2.png'].includes(t.src)));}
    if(x.actions.length&&process.env.BISCIO_PROVE){
     await fs.mkdir(process.env.BISCIO_PROVE,{recursive:true});
     for(let i=0;i<x.actions.length;i++)await fs.writeFile(p.join(process.env.BISCIO_PROVE,['carica','ali-1','ali-2','recupero'][i]+'.png'),Buffer.from(x.actions[i].split(',')[1],'base64'));
    }
    const {trace,actions:images,...gameplay}=x;actions.push({side,evo,which,...gameplay});
   }
   for(const side of [0,1]){
    const results=await pg.evaluate(side=>biscioSmoke.moves(side),side);
    assert(results.every(x=>x.created&&x.damage>0),JSON.stringify(results));
    assert.equal(results.at(-1).projectile,'discoBiscio');
    actions.push({moveSuite:side,results,...await pg.evaluate(side=>biscioSmoke.scaling(side),side)});
   }
   if(!old)for(const side of [0,1]){
    const x=await pg.evaluate(side=>biscioSmoke.grabs(side),side);
    assert(x.base);
    assert.deepEqual(Object.values(x.poses).map(v=>v[1]),['guardia.png','pugno.png','calcio.png','passo-1.png','passo-2.png','montante.png','incassato.png','ko.png','basso.png','embedded']);
    assert.equal(x.sup.type,'sup');assert.equal(x.sup.charge,'esodo_carica');assert.match(x.sup.active,/esodo_planata[12]/);assert(x.sup.sprite);
    if(side===0&&process.env.BISCIO_PROVE)for(let i=0;i<x.switches.length;i++)await fs.writeFile(p.join(process.env.BISCIO_PROVE,['guardia','pugno','calcio','incassato','ko'][i]+'.png'),Buffer.from(x.switches[i].split(',')[1],'base64'));
   }
   assert.deepEqual(errors,[]);
   runs.push(actions);await context.close();
  }
  for(let i=0;i<runs[0].length;i++){
    const a=runs[0][i],b=runs[1][i];
    if(a.results){
      assert(a.superDamage>0);
      assert(Math.abs(b.superDamage-a.superDamage*1.17)<1e-8);
      for(const d of ['easy','normal','hard','duel']){
        assert(Math.abs(b.coefficients[d]-a.coefficients[d]*(['normal','duel'].includes(d)?1.17:1))<1e-8);
      }
      for(let j=0;j<a.results.length;j++){
        const {damage:d0,...x}=a.results[j],{damage:d1,...y}=b.results[j];
        assert.deepEqual(x,y);
        const ratio=x.kind==='throw'?1:1.17; // la presa usa il suo calcolo dedicato
        assert(Math.abs(d1-d0*ratio)<1e-8,JSON.stringify({x,d0,d1,ratio}));
      }
    }else{
      const {loss:d0,...x}=a,{loss:d1,...y}=b;
      assert.deepEqual(x,y,'stessi tempi, portata, traiettoria e esito');
      const ratio=x.evo?1.17:1;
      assert(Math.abs(d1-d0*ratio)<1e-8,JSON.stringify({x,d0,d1,ratio}));
    }
  }
  console.log(JSON.stringify({scenariSpeciale:12,proveAltreMosse:16,forme:2,lati:2,esiti:['colpo','parata','mancato'],command:'input engine',super:'independent',gameplay:'tempi e portata identici a 1.268; danni evoluto Normale/2P +17%, salvo presa',errors:0}));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
