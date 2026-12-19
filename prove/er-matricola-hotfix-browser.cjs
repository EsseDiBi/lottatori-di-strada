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
    for(let n=0;n<360;n++){if(miss)o.x=side?20:940;step();window.qaHotTick?.();maxDamage=Math.max(maxDamage,before-o.hp);if(f.atk)attackFrames++;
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
/* Independent hotfix trace: observations, not production behavior. */
window.qaHot={};
qaHot.trace=function(f,canvas,label){
 const p=[],images=[],err=[],was=window.__qaHotPose;
 window.__qaHotPose=(q,im,S)=>{if(q===f)p.push({level:q.def.lv||0,src:String(im.src||'').slice(0,200),w:im.width,h:im.height,scale:S,state:q.state,atk:q.atk?.type||'',af:q.atk?.f||0,frame:G.frame,label})};
 const g=canvas.getContext('2d'),names=['fill','stroke','fillRect','strokeRect','fillText','strokeText','createRadialGradient','createLinearGradient','arc','ellipse','roundRect','lineTo','quadraticCurveTo','bezierCurveTo','drawImage'];
 const raw={};for(const k of names)if(typeof g[k]==='function'){raw[k]=g[k];g[k]=function(...args){if(k==='drawImage'){const im=args[0],src=String(im?.src||'styled-raster').slice(0,180);images.push(src);if(!p.length&&ErMatricola.is(f.def)&&/ermatricola\/(base|evo)\//.test(src)&&args.length===5&&im.width){p.push({level:f.def.lv||0,src,w:im.width,h:im.height,scale:args[3]/im.width,state:f.state,atk:f.atk?.type||'',af:f.atk?.f||0,frame:G.frame,label});}}else err.push(k+(k.includes('Text')?':'+args[0]:''));return raw[k].apply(this,args)}}
 try{drawFighter(g,f,f.x,f.y,1)}finally{for(const k in raw)g[k]=raw[k];window.__qaHotPose=was}
 return{p,images,procedural:err};
};
qaHot.globalProc=[];
window.__qaHotProc=(label,f)=>{if(ErMatricola.is(f.def))qaHot.globalProc.push({label,frame:G.frame,level:f.def.lv||0})};
qaHot.context=function(){const c=document.createElement('canvas');c.width=2;c.height=2;return c};
qaHot.packAudit=function(){const b=SPRITES.ermatricola,e=formePack(ErMatricola.form,'ermatricola');const rows=(s)=>Object.entries(s||{}).filter(([k,v])=>v?.src&&typeof v.src==='string').map(([k,v])=>({k,src:v.src.slice(0,180),w:v.width,h:v.height}));return {base:rows(b),evo:rows(e)}};
qaHot.height=function(side){
 const c=qaHot.context(),rows=[];
 for(const evo of [false,true]){qaEr.setup('ermatricola',side,evo);G.frame=100;const f=side?G.f2:G.f1,o=side?G.f1:G.f2;
 for(const q of [f,o]){q.state='idle';q.atk=null;q.t=0;q._evoT=-999;q.flash=0;q.matRage=false;const r=qaHot.trace(q,c,'height');const a=r.p[0]; if(!a)throw Error('Missing height sprite '+q.def.spriteKey);const er=ErMatricola.is(q.def); const lm=er?(evo?[26,135]:[7,114]):[13,127];const [crown,foot]=lm;rows.push({...a,key:q.def.spriteKey,anatomical:Math.round((foot-crown)*a.scale*100)/100,landmarks:lm});}
 }
 return rows;
};
qaHot.voice=function(side){
 const asked=[],spoken=[];const original=SFX.matVoice;
 const synth=Object.getOwnPropertyDescriptor(window,'speechSynthesis'),utter=Object.getOwnPropertyDescriptor(window,'SpeechSynthesisUtterance');
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'it-IT'}],speak:u=>spoken.push(String(u.text)),cancel:()=>{}}});
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:function(t){this.text=String(t)}});
 SFX.matVoice=function(txt){asked.push(String(txt));const m=muted;muted=false;try{return original(txt)}finally{muted=m}};
 try{qaEr.setup('ermatricola',side,false);qaEr.move(side,'sup');qaEr.setup('ermatricola',side,false);qaEr.rage(side);qaEr.setup('ermatricola',side,true);qaEr.move(side,'sup')}
 finally{SFX.matVoice=original;if(synth)Object.defineProperty(window,'speechSynthesis',synth);else delete window.speechSynthesis;if(utter)Object.defineProperty(window,'SpeechSynthesisUtterance',utter);else delete window.SpeechSynthesisUtterance;}
 return {asked,spoken};
};
qaHot.moves=function(side,evolved,type){
 qaEr.setup('ermatricola',side,evolved);
 const f=side?G.f2:G.f1,o=side?G.f1:G.f2,c=qaHot.context();o.def=Object.assign(Object.create(o.def),{hot:false,temper:false});let samples=[],procedural=[],sourceCounts={},images={},texts={},fx={},projDraw=[],fullRenders=0;
 qaHot.globalProc=[];
 const visit=(label)=>{const a=qaHot.trace(f,c,label);samples.push(...a.p);for(const q of a.p)sourceCounts[q.src]=(sourceCounts[q.src]||0)+1;for(const im of a.images)images[im]=(images[im]||0)+1;if(a.procedural.length)procedural.push({label,state:f.state,frame:G.frame,ops:a.procedural});};
 window.qaHotTick=()=>{
   visit(type);
   for(const t of TX){if(t.style!=='combo')texts[t.style+':'+t.text]=(texts[t.style+':'+t.text]||0)+1;}
   for(const p of FX){const k=p.heart?'heart':p.flash?'flash':p.ring?'ring':p.apeImpact?'apeImpact':'particles';fx[k]=(fx[k]||0)+1;}
   // Instrument projectile renderer itself for the target owner's effects.
   for(const p of P.filter(p=>p.o===f)){const raw={},ops=[];for(const k of ['fill','stroke','fillRect','strokeRect','fillText','strokeText','createRadialGradient','createLinearGradient','arc','ellipse','roundRect','lineTo','quadraticCurveTo','bezierCurveTo'])if(typeof ctx[k]==='function'){raw[k]=ctx[k];ctx[k]=function(...args){ops.push(k+(k.includes('Text')?':'+args[0]:''));return raw[k].apply(this,args)}}try{drawProj(p)}finally{for(const k in raw)ctx[k]=raw[k]}if(ops.length)projDraw.push({kind:p.kind,ops,frame:G.frame});}
   if(type==='sup'&&f.atk?.type==='sup'&&fullRenders<3&&f.atk.f>0&&[2,f.atk.m.s+2,f.atk.m.s+10].includes(f.atk.f)){fullRenders++;render();}
 };
 try{visit('before');const got=qaEr.move(side,type);visit('recovery');return {got,frames:samples.length,srcs:sourceCounts,samples,procedural,globalProc:qaHot.globalProc,texts,fx,projDraw,images,fullRenders};}
 finally{delete window.qaHotTick;}
};
qaHot.states=function(side){
 qaEr.setup('ermatricola',side,false);const f=side?G.f2:G.f1,o=side?G.f1:G.f2,c=qaHot.context();const cases=[];
 const record=(label)=>{const r=qaHot.trace(f,c,label);cases.push({label,...r});};
 f.meter=100;press[side]={evo:true};step();
 for(let n=0;n<40;n++){record('transform-'+n);if(n<39)step();}
 G.hitstop=G.superFreeze=G.slow=0;f._evoT=-999;
 const states=['idle','walk','walkb','crouch','block','cblock','jump','hit','down','ko','win'];
 for(const st of states){for(const t of [0,11,30,61,97]){f.state=st;f.t=t;f.gp=null;f.atk=null;f.flash=st==='hit'?Math.max(0,7-t):0;f.onGround=st!=='jump';f.y=f.onGround?GROUND:GROUND-90;f.low=st==='crouch'||st==='cblock';f.back=st==='block'||st==='cblock';f.vx=st==='walk'?3:st==='walkb'?-3:0;f.koT=st==='ko'?t:0;f.dizzy=false;f.stun=st==='hit'?20:0;record(st+'-'+t);}}
 f.state='hit';f.t=80;f.dizzy=true;f.stun=60;f.onGround=true;f.y=GROUND;record('stordito');
 return cases;
};

`;
const mime={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css'};
const checks=[], errors=[], missing=new Set();
function check(name,ok,details){checks.push({name,ok:!!ok,details});}
function instrument(raw){
 let n=0,m=0;
 const r=raw.replace(/(const S=\(196\/[^\n]*?im\.height[^\n]*?;)/g,(a)=>{n++;return a+' window.__qaHotPose?.(F,im,S);'})
 .replace(/const gr=ctx\.createRadialGradient\(f\.x,f\.y-100,/g,(a)=>{m++;return "window.__qaHotProc?.('super-background',f); "+a;});
 assert(n===1,'Missing or ambiguous sprite observation point');
 // A corrected renderer can remove the procedural block entirely. Otherwise trace its actual execution.
 assert(m<=1,'Ambiguous super background observation point');
 return r;
}
function checkHot(kind,value){
 if(kind==='height'){const [a,b,c,d]=value;return !!(a&&b&&c&&d&&[a,c].every(x=>x.key==='ermatricola')&&[b,d].every(x=>x.key==='max')&&a.anatomical<b.anatomical&&a.anatomical>=b.anatomical*.94&&c.anatomical<d.anatomical&&c.anatomical>=d.anatomical*.94&&Math.abs(a.anatomical-c.anatomical)<=6);}
 if(kind==='voice'){return value.asked.length>=3&&value.spoken.length>=3&&value.asked.every(x=>!String(x).toLowerCase().includes('scroto'))&&value.spoken.every(x=>!String(x).toLowerCase().includes('scroto'))&&value.spoken.some(x=>/coddisse/i.test(x))&&value.spoken.some(x=>/palle/i.test(x));}
 if(kind==='moves'){const form=value.samples?.[0]?.level>=2?'evo':'base';return value.got?.damage>0&&value.got?.recovered&&value.frames>0&&value.samples.every(x=>x.src.includes('/ermatricola/'+form+'/'))&&!value.procedural.length&&!value.globalProc.length&&!value.projDraw.length&&Object.keys(value.texts).length===0&&Object.keys(value.fx).length===0;}
 if(kind==='states'){return value.length>0&&value.every(k=>k.p.length>0&&k.p.every(x=>x.level>=2&&x.src.includes('/ermatricola/evo/'))&&!k.procedural.length);}
 if(kind==='pack'){return value.evo.length>20&&value.evo.every(x=>x.src.includes('/ermatricola/evo/')||x.src.includes('/ermatricola/evo-portrait.png'));}
 return false;
}
async function main(){
 await fs.mkdir(out,{recursive:true});
 const raw=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace(/\r\n/g,'\n');
 const marker='requestAnimationFrame(loop);\n})();\n</script>';assert.equal(raw.split(marker).length,2,'Engine marker');
 const html=instrument(raw).replace(marker,injection+'\n})();\n</script>');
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
  check('roster/height-scale-defined',Number.isFinite(r.target.size)&&r.target.size>0,{target:r.target.size});
  check('roster/completeness',!!r.target.basePack&&!!r.target.form&&!!r.target.home&&!!r.target.stage&&!!r.target.story&&!!r.target.map,r.target);
  const a=await page.evaluate(k=>qaEr.assets(k),key);
  check('assets/two-form-packs',a.length===2&&a.every(x=>x.loaded),a);
  check('assets/load',a.every(p=>p.poses.length&&p.poses.every(x=>x.complete&&x.width>0&&x.height>0)),a.map(p=>({name:p.name,poses:p.poses.length,missing:p.poses.filter(x=>!x.complete||!x.width)})));
  for(const evolved of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
    let got;try{got=await page.evaluate(({key,side,evolved,type})=>{qaEr.setup(key,side,evolved);return qaEr.move(side,type);},{key,side,evolved,type});}catch(e){got={error:String(e)}}
    check([evolved?'evolved':'base',side,type].join('/'),got.damage>0&&got.recovered,got);
    if(type==='sup'&&!evolved)check('blasfemia/cloud-opposite/'+side,!!got.cloudPositions?.length&&got.cloudPositions.every(p=>side?p.x<480:p.x>480),got.cloudPositions);
    if(type==='sup'&&evolved)check('super/energy-projectile/'+side,(got.projectiles?.sphere||0)>0,got.projectiles);
  }
  for(const side of [0,1]){
    const tr=await page.evaluate(({key,side})=>{qaEr.setup(key,side,false);return qaEr.transition(side);},{key,side});
    check('evolution-regression/'+side,tr.evolved>=2&&tr.rejectsThird&&tr.reverted&&tr.nameStable,tr);
    const rage=await page.evaluate(({key,side})=>{qaEr.setup(key,side,false);return qaEr.rage(side);},{key,side});
    const v=rage.before,after=rage.after;check('rage/'+side,Object.entries(v).some(([k,n])=>n>=5&&(!after[k]||after[k]<n)),rage);
  }
  const pack=await page.evaluate(()=>qaHot.packAudit());check('evo-pack-exclusively-evo',checkHot('pack',pack),pack);
  for(const side of [0,1]){
    for(const kind of ['height','voice','states']){const result=await page.evaluate(({kind,side})=>qaHot[kind](side),{kind,side});check('hotfix/'+kind+'/'+side,checkHot(kind,result),result);}
    for(const evolved of [false,true])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
      const result=await page.evaluate(({side,evolved,type})=>qaHot.moves(side,evolved,type),{side,evolved,type});check('hotfix/art/'+(evolved?'evo':'base')+'/'+side+'/'+type,checkHot('moves',result),result);}
  }
  await page.evaluate(k=>{qaEr.setup(k,0,false);qaEr.render()},key);await page.screenshot({path:path.join(out,'base.png')});
  await page.evaluate(k=>{qaEr.setup(k,1,true);qaEr.render()},key);await page.screenshot({path:path.join(out,'evolved.png')});
  check('ui/selection',await page.evaluate(()=>qaEr.ui()),{viewport:'1366x768'});
  check('page-errors',errors.length===0,errors);
 }catch(e){fatal=String(e);check('complete',false,{fatal})}finally{
  await browser.close();await new Promise(r=>server.close(r));
  const result={candidate:root,sha256:crypto.createHash('sha256').update(raw).digest('hex'),mode:'injected real engine local simulation with Playwright, no production file modifications',count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing].sort(),fatal};
  await fs.writeFile(path.join(out,'smoke.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify({candidate:root,count:result.count,passed:result.passed,fail:checks.filter(c=>!c.ok).map(c=>({name:c.name,details:c.name.startsWith('hotfix/art/')?{got:c.details.got,srcs:c.details.srcs,procedural:c.details.procedural?.slice(0,4),globalProc:c.details.globalProc?.slice(0,4),projDraw:c.details.projDraw?.slice(0,4),texts:c.details.texts,fx:c.details.fx}:c.details})),errors,missingCount:missing.size,fatal},null,2));
  if(fatal||checks.some(c=>!c.ok))process.exitCode=1;
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
