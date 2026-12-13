/* Test on real engine. Fixture mode uses pre-existing drawn sprites only for collision/logic tests, never a release. */
'use strict';
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const injection=String.raw`
ac=()=>null;muted=true;
window.gianTest={
 roster:()=>ROSTER.map(d=>({key:d.spriteKey,name:d.name,size:d.size})),
 setup:(side,evolved)=>{
  const d=ROSTER.find(r=>r.spriteKey==='gianconi'),o=ROSTER.find(r=>r.spriteKey==='max');if(!d||!o)throw Error('Missing fighter');
  const defs=side?[o,d]:[d,o];sel.mode='2p';sel.diff='normal';sel.stage='aula';showScreen('fight');scr='fight';
  G={mode:'2p',diff:'normal',stage:'aula',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
  resetRound();G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;G.phaseT=0;
  const f=side?G.f2:G.f1,t=side?G.f1:G.f2;f.cpu=t.cpu=false;
  if(evolved&&!formeUp(f))throw Error('Evolution failed');G.hitstop=G.superFreeze=G.slow=0;
  f.x=side?600:360;t.x=f.x+(side?-1:1)*75;f.facing=side?-1:1;t.facing=-f.facing;f.meter=100;
  for(const h of held)for(const k of BTN)h[k]=false;press=[{},{}];P.length=0;SPK.length=0;FX.length=0;TX.length=0;
 },
 move:(side,type,miss=false)=>{
  const f=side?G.f2:G.f1,o=side?G.f1:G.f2,dir=f.facing===1?'right':'left',back=f.facing===1?'left':'right';
  o.x=f.x+f.facing*(type==='throw'?60:type==='ranged'?200:type==='sup'?150:75);
  const before=o.hp;held[side]={};const h=held[side],p=press[side]={};
  if(type==='punch')p.p=true;else if(type==='kick')p.k=true;else if(type==='cpunch'){h.down=true;h[back]=true;p.p=true;}else if(type==='sweep'){h.down=true;p.k=true;}else if(type==='rise'){h.down=true;p.p=true;}else if(type==='throw'){h[dir]=true;p.p=true;}else if(type==='ranged')p.z=true;else if(type==='special')p.s=true;else if(type==='sup')p.x=true;else if(type==='air'){h.up=true;step();held[side]={};press[side]={p:true};}
  step();const actual=f.atk?.type;held[side]={};press[side]={};let recovered=false,maxDamage=0;
  for(let n=0;n<320;n++){if(miss)o.x=side?20:940;step();maxDamage=Math.max(maxDamage,before-o.hp);if(!f.atk&&f.onGround&&!['hit','down','ko'].includes(f.state))recovered=true;if(G.phase==='end')break;}
  return {actual,damage:maxDamage,recovered,level:f.def.lv||0,meter:f.meter};
 },
 rules:side=>{const f=side?G.f2:G.f1;const a=side?G.f1:G.f2;let out={};for(let n=0;n<5;n++){f.state='idle';f.stun=0;f.back=false;hit(a,f,1,0,1,{drawnImpact:true});}out.hits=f.gianHits;f.atk=null;f.state='idle';f.onGround=true;f.meter=100;out.evolved=formeUp(f);out.auraSuppressed=aurNo(f);out.rageReset=f.gianHits===0&&!f.burn;formeDown(f);out.reverted=!f.def.lv;return out;}
};
`;
async function main(){
 const raw=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace(/\r\n/g,'\n');
 const marker='requestAnimationFrame(loop);\n})();\n</script>';assert.equal(raw.split(marker).length,2);
 const html=raw.replace(marker,injection+'\n})();\n</script>');
 const mime={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
 const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');res.end(f===path.join(root,'index.html')?html:await fs.readFile(f));}catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});const page=await browser.newPage({serviceWorkers:'block'});const errors=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));
 const check=(name,ok,details)=>checks.push({name,ok:!!ok,details});
 try{
  await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;requestAnimationFrame=()=>0;});
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html',{waitUntil:'load',timeout:120000});
  await page.waitForFunction(()=>window.gianTest,null,{timeout:20000,polling:50});
  const roster=await page.evaluate(()=>gianTest.roster());check('roster-once',roster.filter(x=>x.key==='gianconi').length===1,roster.filter(x=>['gianconi','buddy'].includes(x.key)));
  check('height-reference',roster.find(x=>x.key==='gianconi')?.size===roster.find(x=>x.key==='buddy')?.size);
  for(const e of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
   const got=await page.evaluate(({side,e,type})=>{gianTest.setup(side,e);return gianTest.move(side,type);},{side,e,type});check([e?'marble':'base',side,type].join('/'),got.damage>0&&got.recovered,got);
  }
  for(const side of [0,1]){const r=await page.evaluate(side=>{gianTest.setup(side,false);return gianTest.rules(side);},side);check('rules/'+side,r.hits===5&&r.evolved&&r.auraSuppressed&&r.rageReset&&r.reverted,r);}
 }finally{await browser.close();server.close();await fs.mkdir(path.join(root,'prove/gianconi'),{recursive:true});await fs.writeFile(path.join(root,'prove/gianconi/smoke.json'),JSON.stringify({fixture:process.env.GIAN_FIXTURE==='1',checks,errors},null,2));}
 console.log(JSON.stringify({passed:checks.filter(c=>c.ok).length,failed:checks.filter(c=>!c.ok),errors},null,2));if(errors.length||checks.some(c=>!c.ok))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
