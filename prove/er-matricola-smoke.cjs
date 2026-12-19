'use strict';
// Solo collaudo: non salva o modifica i file del gioco. Aggiunge probe alla
// risposta HTTP locale per osservare il motore originale dall'interno.
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),{chromium}=require('playwright');
const root=path.resolve(process.env.QA_REPO||'sviluppo/engine');
const out=path.resolve(process.env.QA_OUT||'collaudo/results');
const key=process.env.QA_KEY||'ermatricola';
const injection=String.raw`
ac=()=>null;muted=true;
window.qaEr={
 choose:(key)=>ROSTER.find(r=>r.spriteKey===key||String(r.name||r.base).toUpperCase().replace(/\W/g,'')==='ERMATRICOLA'),
 roster:(key)=>{
   const d=qaEr.choose(key),g=ROSTER.find(r=>r.spriteKey==='gianconi'),k=d?.spriteKey;
   return {count:ROSTER.filter(x=>x===d||x.spriteKey===d?.spriteKey).length, roster:ROSTER.length,
    target:d&&{key:k,name:d.name||d.base,size:d.size,stats:d.stats,move:d.spType,superRage:d.superRage,
    portrait:PORTC[k],basePack:!!SPRITES[k],form:FORME_T[k],home:TOR.home[k],stage:STAGES[TOR.home[k]],story:!!(EPICA[k]||SCHEDATXT[k]),map:TPOS[k]},
    gianconi:g&&{size:g.size,stats:g.stats,key:g.spriteKey},levelMax:FORME_MAX}
 },
 setup:(key,side,evolved,stage)=>{
   const d=qaEr.choose(key),o=ROSTER.find(r=>r.spriteKey==='max');if(!d||!o)throw Error('Missing target or MAX');
   const defs=side?[o,d]:[d,o];sel.mode='2p';sel.diff='normal';sel.stage=stage||TOR.home[d.spriteKey]||'aula';showScreen('fight');scr='fight';
   G={mode:'2p',diff:'normal',stage:sel.stage,d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
   resetRound();G.phase='fight';G.hitstop=G.superFreeze=G.slow=G.phaseT=0;
   const f=side?G.f2:G.f1,t=side?G.f1:G.f2;
   f.cpu=t.cpu=false;f.x=side?600:360;t.x=f.x+(side?-1:1)*75;f.facing=side?-1:1;t.facing=-f.facing;f.meter=100;
   for(const h of held)for(const k of BTN)h[k]=false;press=[{},{}];P.length=0;SPK.length=0;FX.length=0;TX.length=0;
   if(evolved){ if(!formeUp(f))throw Error('Evolution failed');G.hitstop=G.superFreeze=G.slow=0;f.meter=100; }
   return {level:f.def.lv||0,form:f.def.lvSP||null,stage:G.stage};
 },
 // Simulate documented game controls and record actual motor responses.
 move:(side,type,miss=false)=>{
   const f=side?G.f2:G.f1,o=side?G.f1:G.f2,dir=f.facing===1?'right':'left',back=f.facing===1?'left':'right';
   o.x=f.x+f.facing*(type==='throw'?60:type==='ranged'?200:type==='sup'?(f.def.lv>=2?330:150):75);
   const before=o.hp;held[side]={};const h=held[side],p=press[side]={};
   if(type==='punch')p.p=true;else if(type==='kick')p.k=true;else if(type==='cpunch'){h.down=true;h[back]=true;p.p=true;}else if(type==='sweep'){h.down=true;p.k=true;}else if(type==='rise'){h.down=true;p.p=true;}else if(type==='throw'){h[dir]=true;p.p=true;}else if(type==='ranged')p.z=true;else if(type==='special')p.s=true;else if(type==='sup')p.x=true;else if(type==='air'){h.up=true;step();held[side]={};press[side]={p:true};}
   step();const actual=f.atk?.type||null;held[side]={};press[side]={};
   let recovered=false,maxDamage=0,projectiles={},maxRadius=0,attackFrames=0,cloudPositions=[];
   const oldDraw=ctx.drawImage,oldTranslate=ctx.translate,oldSave=ctx.save,oldRestore=ctx.restore;let translations=[],stacks=[];
   ctx.save=function(){stacks.push(translations.slice());return oldSave.apply(this,arguments)};
   ctx.restore=function(){translations=stacks.pop()||[];return oldRestore.apply(this,arguments)};
   ctx.translate=function(x,y){translations.push([x,y]);return oldTranslate.apply(this,arguments)};
   ctx.drawImage=function(im,x,y,w,h){if(String(im?.src||'').includes('blas_vecchio')){
      const tr=translations.reduce((n,a)=>n+a[0],0);
      cloudPositions.push({x:x+tr,y,width:w,side});}return oldDraw.apply(this,arguments)};
   try{
    for(let n=0;n<360;n++){if(miss)o.x=side?20:940;step();maxDamage=Math.max(maxDamage,before-o.hp);if(f.atk)attackFrames++;
     for(const q of P.filter(q=>q.o===f)){const k=q.kind||'?';projectiles[k]=(projectiles[k]||0)+1;maxRadius=Math.max(maxRadius,q.radius||q.r||q.w||0);}
     if(type==='sup' && f.atk?.type==='sup' && f.def.superRage && f.atk.f%4===0)try{drawBlasGPT(false);}catch(_){}
     if(!f.atk&&f.onGround&&!['hit','down','ko'].includes(f.state))recovered=true;if(G.phase==='end')break;}
   } finally {ctx.drawImage=oldDraw;ctx.translate=oldTranslate;ctx.save=oldSave;ctx.restore=oldRestore;}
   return{actual,damage:maxDamage,recovered,level:f.def.lv||0,meter:f.meter,projectiles,maxRadius,attackFrames,
     cloudPositions:cloudPositions.slice(0,8),fighterX:f.x,battlePhase:G.phase};
 },
 transition:(side)=>{
   const f=side?G.f2:G.f1,o=side?G.f1:G.f2;
   const start=f.def.lv||0;f.meter=100;press[side]={evo:true};step();const evolved=f.def.lv||0;
   G.hitstop=G.superFreeze=G.slow=0;f.meter=100; const rejectsThird=!formeCan(f);
   const form=f.def.lvSP;const previous=f.def.name;
   const hp=f.hp;f._hpP=f.hp;f._cbP=2;o.combo=3;f.hp=hp-1;formeStep(f);
   return{start,evolved,form,rejectsThird,reverted:!f.def.lv||f.def.lv<2,nameStable:previous===f.def.name};
 },
 rage:(side)=>{
   const f=side?G.f2:G.f1,o=side?G.f1:G.f2;let first=[],all=[];
   const pick=()=>Object.fromEntries(Object.entries(f).filter(([k,v])=>typeof v==='number'&&/hits|burn|rage|heat|fur|ira/i.test(k)));
   for(let n=0;n<5;n++){f.state='idle';f.stun=0;f.back=false;hit(o,f,1,0,1,{drawnImpact:true});all.push(pick())}
   const before=pick();f.atk=null;f.state='idle';f.onGround=true;f.meter=100;formeUp(f);const after=pick();formeDown(f);const regressed=pick();
   return{all,before,after,regressed,level:f.def.lv||0}
 },
 assets:async(key)=>{
   const f=qaEr.choose(key),k=f.spriteKey;const packs=[{name:k,sp:SPRITES[k]}];
   const form=FORME_T[k];if(form?.startsWith('img:')){const name=form.slice(4);window.FORME_LOAD?.(name);for(let n=0;n<75&&!formePack(name,k)?.guardia;n++){await new Promise(r=>setTimeout(r,40));}packs.push({name,sp:formePack(name,k)});}
   return packs.map(({name,sp})=>({name,loaded:!!sp,poses:Object.entries(sp||{}).filter(([_,i])=>i&&typeof i==='object'&&'width'in i).map(([pose,i])=>({pose,width:i.naturalWidth||i.width,height:i.naturalHeight||i.height,src:String(i.src||'').slice(0,200),complete:i.complete!==false}))}))
 },
 render:()=>{render();return {phase:G.phase,stage:G.stage}},
 ui:()=>{showScreen('select');buildCards();return document.body.innerText.includes('ER MATRICOLA')||[...document.querySelectorAll('[title],[aria-label]')].some(x=>JSON.stringify([x.title,x.getAttribute('aria-label')]).includes('ER MATRICOLA'))},
 touchState:()=>Array.from(document.querySelectorAll('#pad button')).map(b=>({label:b.getAttribute('aria-label'),box:b.getBoundingClientRect().toJSON()}))
};
`;
const mime={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css'};
const checks=[], errors=[], missing=new Set();
function check(name,ok,details){checks.push({name,ok:!!ok,details});}
async function main(){
 await fs.mkdir(out,{recursive:true});
 const raw=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace(/\r\n/g,'\n');
 const marker='requestAnimationFrame(loop);\n})();\n</script>';assert.equal(raw.split(marker).length,2,'Engine marker');
 const html=raw.replace(marker,injection+'\n})();\n</script>');
 const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'), f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/ ' ? '/index.html' : u.pathname));
 if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 res.end(f===path.join(root,'index.html')?html:await fs.readFile(f));
 }catch(e){missing.add(req.url);res.writeHead(404).end();}}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 const port=server.address().port,origin='http://127.0.0.1:'+port, browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 let fatal=null;
 try{
  const c=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}});
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await c.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;requestAnimationFrame=()=>0;});
  await page.goto(origin+'/index.html',{waitUntil:'load',timeout:120000});
  await page.waitForFunction(()=>window.qaEr,null,{timeout:15000,polling:50});
  check('engine/startup',errors.length===0,{errors:errors.slice()});
  const r=await page.evaluate(k=>qaEr.roster(k),key);
  check('roster/once',r.count===1,r);if(!r.target)throw Error('Missing ER MATRICOLA');
  check('roster/height',r.target.size===r.gianconi?.size,{target:r.target.size,ref:r.gianconi?.size});
  check('roster/completeness',!!r.target.basePack&&!!r.target.form&&!!r.target.home&&!!r.target.stage&&!!r.target.story&&!!r.target.map,r.target);
  const a=await page.evaluate(k=>qaEr.assets(k),key);
  check('assets/two-form-packs',a.length===2&&a.every(x=>x.loaded),a);
  check('assets/load',a.every(p=>p.poses.length&&p.poses.every(x=>x.complete&&x.width>0&&x.height>0)),a.map(p=>({name:p.name,poses:p.poses.length,missing:p.poses.filter(x=>!x.complete||!x.width)})));
  for(const evolved of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
    let got;try{got=await page.evaluate(({key,side,evolved,type})=>{qaEr.setup(key,side,evolved);return qaEr.move(side,type);},{key,side,evolved,type});}catch(e){got={error:String(e)}}
    check([evolved?'evolved':'base',side,type].join('/'),got.damage>0&&got.recovered,got);
    if(type==='sup'&&!evolved)check('blasfemia/cloud-opposite/'+side,!!got.projectiles?.cuss&&!!got.cloudPositions?.length&&got.cloudPositions.every(p=>side?p.x<480:p.x>480),got.cloudPositions);
    if(type==='sup'&&evolved)check('super/energy-projectile/'+side,got.projectiles?.sphere>0,got.projectiles);
  }
  for(const side of [0,1]){
    const tr=await page.evaluate(({key,side})=>{qaEr.setup(key,side,false);return qaEr.transition(side);},{key,side});
    check('evolution-regression/'+side,tr.evolved>=2&&tr.rejectsThird&&tr.reverted&&tr.nameStable,tr);
    const rage=await page.evaluate(({key,side})=>{qaEr.setup(key,side,false);return qaEr.rage(side);},{key,side});
    const v=rage.before,after=rage.after;check('rage/'+side,Object.entries(v).some(([k,n])=>n>=5&&(!after[k]||after[k]<n)),rage);
  }
  await page.evaluate(k=>{qaEr.setup(k,0,false);qaEr.render()},key);await page.screenshot({path:path.join(out,'base.png')});
  await page.evaluate(k=>{qaEr.setup(k,1,true);qaEr.render()},key);await page.screenshot({path:path.join(out,'evolved.png')});
  check('ui/selection',await page.evaluate(()=>qaEr.ui()),{viewport:'1366x768'});
  check('page-errors',errors.length===0,errors);
 }catch(e){fatal=String(e);check('complete',false,{fatal})}finally{
  await browser.close();await new Promise(r=>server.close(r));
  const result={candidate:root,sha256:crypto.createHash('sha256').update(raw).digest('hex'),mode:'injected real engine local simulation with Playwright, no production file modifications',count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing].sort(),fatal};
  await fs.writeFile(path.join(out,'smoke.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify({candidate:root,count:result.count,passed:result.passed,fail:checks.filter(c=>!c.ok).map(c=>({name:c.name,details:c.details})),errors,missingCount:missing.size,fatal},null,2));
  if(fatal||checks.some(c=>!c.ok))process.exitCode=1;
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
