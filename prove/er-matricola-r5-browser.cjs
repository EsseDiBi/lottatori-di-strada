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

/* R5 independent draw-call + alpha-bounds probes. */
window.qaR5={};
qaR5.alpha=new Map();
qaR5.hairAnchors={"accovacciato":{"x":45,"y":0,"w":26},"arringa":{"x":47,"y":0,"w":27},"arringa2":{"x":40,"y":0,"w":24},"aterra":{"x":14,"y":2,"w":25,"skip":true},"blasfemia":{"x":48,"y":0,"w":28},"blasfemia2":{"x":78,"y":0,"w":28},"calcio":{"x":28,"y":0,"w":28},"calcio2":{"x":21,"y":0,"w":27},"camminata1":{"x":41,"y":0,"w":27},"camminata2":{"x":43,"y":0,"w":27},"caricacalcio":{"x":23,"y":0,"w":26},"caricalancio":{"x":39,"y":24,"w":25,"note":"book above scalp; behind body overlay and avoid false attachment to book"},"caricapugno":{"x":49,"y":0,"w":25},"colpito":{"x":13,"y":1,"w":24},"entrata":{"x":20,"y":0,"w":26},"guardia":{"x":40,"y":0,"w":28},"guardia2":{"x":38,"y":0,"w":26},"ko":{"x":14,"y":1,"w":25,"skip":true},"lancio":{"x":52,"y":0,"w":27},"lancio2":{"x":61,"y":0,"w":28},"montante":{"x":43,"y":9,"w":26},"parata":{"x":45,"y":0,"w":27},"paratabassa":{"x":40,"y":0,"w":26},"presa":{"x":57,"y":0,"w":28},"provocazione":{"x":26,"y":0,"w":27},"pugno":{"x":51,"y":0,"w":27},"pugno2":{"x":61,"y":0,"w":28},"pugnobasso":{"x":49,"y":0,"w":29},"rabbia":{"x":40,"y":12,"w":27,"skip":true,"note":"fire baked in approved sprite"},"rialzo":{"x":64,"y":0,"w":28},"rovescio":{"x":44,"y":0,"w":27},"salto":{"x":39,"y":0,"w":28},"sconfitta":{"x":40,"y":0,"w":26,"skip":true},"sgambetto":{"x":40,"y":0,"w":28},"stordito":{"x":52,"y":11,"w":28},"stordito2":{"x":49,"y":17,"w":26},"tifo":{"x":31,"y":10,"w":25},"urlo":{"x":54,"y":0,"w":28},"vittoria":{"x":34,"y":11,"w":25,"skip":true},"vittoria2":{"x":31,"y":0,"w":26,"skip":true}};
qaR5.alignedHair=function(body,hair){if(!body)return false;const key=body.src.split("/").pop().replace(/\.png$/,""),a=this.hairAnchors[key];if(!a||!body.affine)return false;const [mA,mB,mC,mD,mE,mF,dx,dy,dw,dh,nw,nh]=body.affine;const u=dx+a.x*dw/nw,v=dy+a.y*dh/nh, cx=mA*u+mC*v+mE,cy=mB*u+mD*v+mF, sw=a.w*dw/nw*Math.hypot(mA,mB);return hair.some(h=>Math.abs((h.x0+h.x1)/2-cx)<=sw*.48&&h.y0<cy-8&&h.y1>=cy-9&&h.y1<=cy+sw*.72);};
qaR5.bounds=function(im){const src=String(im?.src||'');if(this.alpha.has(src))return this.alpha.get(src);const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(!w||!h)return null;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);const z=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(z[(y*w+x)*4+3]>24){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}const a=x1>=x0?{x0,y0,x1:x1+1,y1:y1+1,w,h}:null;this.alpha.set(src,a);return a;};
qaR5.draws=function(g,fn){const list=[],orig=g.drawImage,qa=this;g.drawImage=function(im,...args){const s=String(im?.src||'');if(/ermatricola\//.test(s)&&args.length===4){const a=qa.bounds(im),[x,y,w,h]=args,M=g.getTransform();if(a&&M){const u=x+w*a.x0/a.w,v=y+h*a.y0/a.h,U=x+w*a.x1/a.w,V=y+h*a.y1/a.h;const pts=[[u,v],[u,V],[U,v],[U,V]].map(([X,Y])=>[M.a*X+M.c*Y+M.e,M.b*X+M.d*Y+M.f]);const xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]);const x0=Math.min(...xx),x1=Math.max(...xx),y0=Math.min(...yy),y1=Math.max(...yy);list.push({src:s.split('ermatricola/')[1],x0,y0,x1,y1,w:x1-x0,h:y1-y0,alpha:g.globalAlpha,affine:[M.a,M.b,M.c,M.d,M.e,M.f,x,y,w,h,a.w,a.h]});}}return orig.call(this,im,...args);};try{fn();}finally{g.drawImage=orig;}return list;};
qaR5.union=function(rows){if(!rows.length)return null;const x0=Math.min(...rows.map(q=>q.x0)),x1=Math.max(...rows.map(q=>q.x1)),y0=Math.min(...rows.map(q=>q.y0)),y1=Math.max(...rows.map(q=>q.y1));return{x0,x1,y0,y1,w:x1-x0,h:y1-y0,diam:Math.min(x1-x0,y1-y0)};};
qaR5.setup=function(side,evolved){qaEr.setup('ermatricola',side,evolved);const f=side?G.f2:G.f1,o=side?G.f1:G.f2;o.def=Object.assign(Object.create(o.def),{hot:false,temper:false});f.x=side?760:200;o.x=side?120:840;f._evoT=-999;G.frame=80;G.shake=0;f.t=o.t=0;return{f,o};};
qaR5.snap=function(){const old=G.shake;G.shake=0;render();G.shake=old;return cv.toDataURL('image/png');};
qaR5.read=function(f){const g=qaHot.context().getContext('2d');const body=this.draws(g,()=>drawFighter(g,f,f.x,f.y,1));const projs=[];for(const p of P.filter(p=>p.o===f)){const d=this.draws(ctx,()=>drawProj(p));projs.push({kind:p.kind,art:p.art,age:p.age,life:p.life,x:p.x,y:p.y,noHit:p.noHit,draws:d,box:this.union(d.filter(q=>q.alpha>=.1))});}return{body,projs};};
qaR5.effectRows=function(q){return [...q.body.map(x=>({...x,origin:'body'})),...q.projs.flatMap(p=>p.draws.map(x=>({...x,origin:p.kind})))].filter(x=>x.alpha>=.1&&x.src.startsWith('fx/')&&!/\/(ombra|evo_aura|capelli_fuoco[^/]*)\.png$/.test(x.src));};
qaR5.sphere=function(side,distance,guarded=false,miss=false,shots=true){const {f,o}=this.setup(side,true);o.x=f.x+f.facing*distance;if(guarded){held[1-side]={[o.facing===1?'left':'right']:true};o.guard=true;}const before=o.hp;const rows=[],events=[],snap={},seen=new Set();let hitFrame=-1,recovered=false,prevHp=o.hp;press[side]={x:true};let chargePeak=0,maxDiameter=0,first=null,impactPeak=0,peakRow=null,impactNames=new Set(),flightCnt=0,afterCnt=0;
 for(let t=0;t<270;t++){if(miss){o.x=f.facing===1?950:10;o.y=GROUND-420;o.onGround=false;o.vy=-4;}step();press[side]={};if(guarded){o.x=f.x+f.facing*distance;held[1-side]={[o.facing===1?'left':'right']:true};}const a=f.atk,p0=P.find(p=>p.o===f&&p.kind==='sphere'),q=this.read(f);const proj=q.projs.find(p=>p.kind==='sphere');const charge=q.body.filter(z=>z.src.startsWith('fx/')&&/sfera|sfer|carica|charge|orb|sphere/i.test(z.src));const cbox=this.union(charge.filter(z=>z.alpha>=.1));if(cbox&&cbox.diam>chargePeak){chargePeak=cbox.diam;if(a?.type==='sup'&&shots&&a.f>=a.m.s-2&&!snap.charge)snap.charge=this.snap();}
   if(proj){flightCnt++;const box=proj.box;const core=this.union(proj.draws.filter(z=>/sfera|sphere|orb/i.test(z.src)&&!/scia|aura|halo|alone|wave|trail/i.test(z.src)));const d={frame:G.frame,age:proj.age,life:proj.life,x:proj.x,y:proj.y,box,core,draws:proj.draws};if(!first){first=d;if(shots)snap.launch=this.snap();}rows.push(d);if(box?.diam>maxDiameter){maxDiameter=box.diam;peakRow=d;if(shots&&proj.age>=8&&!snap.flight)snap.flight=this.snap();}}
   if(o.hp!==prevHp){events.push({frame:G.frame,damage:prevHp-o.hp,state:o.state});if(hitFrame<0){hitFrame=G.frame;if(shots)snap.hit=this.snap();}prevHp=o.hp;}
   const impactCues=q.projs.filter(p=>p.kind==='cue'&&/impatt|burst|explos|deton|impat|boom|esplos|parata|impact/i.test(p.art||''));if(hitFrame<0&&guarded&&impactCues.length)hitFrame=G.frame; if(hitFrame>=0&&G.frame-hitFrame<=70){const imps=impactCues.flatMap(p=>p.draws);const ib=this.union(imps.filter(z=>z.alpha>=.1));if(ib){afterCnt++;if(ib.diam>impactPeak){impactPeak=ib.diam;if(shots&&!snap.burst)snap.burst=this.snap();}for(const d of imps)impactNames.add(d.src);}}
   if(!a&&t>40)recovered=true;if(recovered&&!P.some(p=>p.o===f)&&t>60)break;
 }
 return {side,distance,guarded,miss,arena:{w:W,h:H},anatomical:167.06,first,maxDiameter,peakRow,flightCnt,chargePeak,impactPeak,afterCnt,impactNames:[...impactNames],events,damage:before-o.hp,recovered,rows,snap};};
qaR5.moves=function(side,evolved,type,miss=false,shots=false){const {f,o}=this.setup(side,evolved);o.x=f.x+f.facing*(type==='throw'?60:type==='ranged'?230:type==='sup'?(evolved?370:140):75);const before=o.hp;const h=held[side]={},p=press[side]={};const dir=f.facing===1?'right':'left',back=f.facing===1?'left':'right';if(type==='punch')p.p=true;else if(type==='kick')p.k=true;else if(type==='cpunch'){h.down=true;h[back]=true;p.p=true;}else if(type==='sweep'){h.down=true;p.k=true;}else if(type==='rise'){h.down=true;p.p=true;}else if(type==='throw'){h[dir]=true;p.p=true;}else if(type==='ranged')p.z=true;else if(type==='special')p.s=true;else if(type==='sup')p.x=true;else if(type==='air'){h.up=true;step();held[side]={};press[side]={p:true};}
 const fx=new Set(),activeFx=new Set(),sources={},snap={};let maxW=0,maxH=0,activeFrames=0,attackFrames=0,peak=0,actual=null,recovered=false;for(let t=0;t<230;t++){if(miss&&t>0){o.x=f.facing===1?940:20;o.y=GROUND-420;o.onGround=false;o.vy=-4;}step();held[side]={};press[side]={};const a=f.atk,q=this.read(f),d=this.effectRows(q);if(a){actual=actual||a.type;attackFrames++;const live=a.f>a.m.s&&a.f<=a.m.s+a.m.a;const active=d.filter(x=>x.origin!=='cue'&&!/parata|atterraggio|stordimento|ombra/.test(x.src));if(live&&active.length)activeFrames++;for(const x of active){if(live)activeFx.add(x.src);maxW=Math.max(maxW,x.w);maxH=Math.max(maxH,x.h);}for(const x of d)fx.add(x.src);const score=active.reduce((n,x)=>n+x.w*x.h*x.alpha,0);if(shots&&side===0&&score>peak*1.1){peak=score;snap.peak=this.snap();}}
 for(const x of q.body)if(/^(base|evo)\//.test(x.src))sources[x.src]=(sources[x.src]||0)+1;
 if(!a&&t>40)recovered=true;if(recovered&&!P.some(p=>p.o===f)&&t>60)break;}
 return {side,evolved,type,miss,actual,damage:before-o.hp,recovered,fx:[...fx],activeFx:[...activeFx],activeFrames,attackFrames,maxW,maxH,sources,snap};};
qaR5.hair=function(side,shots=true){const {f,o}=this.setup(side,false);const chronological=[],states=[],snap={},trace=(label)=>{const q=this.read(f),body=q.body.find(x=>x.src.startsWith('base/')),hair=q.body.filter(x=>/capelli|fiamm|fire|rabbia/i.test(x.src)&&!x.src.startsWith('base/'));return{label,state:f.state,frame:G.frame,rage:!!f.matRage,hits:f.matHits||0,body,hair,embedded:/rabbia/.test(body?.src||''),flameAboveHead:this.alignedHair(body,hair)};};
 for(let t=0;t<5;t++){f.state='idle';f.stun=0;G.frame+=12;hit(o,f,1,0,1,{drawnImpact:true});chronological.push(trace('hit-'+(t+1)));}
 f.flash=0;f.stun=0;f.hp=100;const scen=['idle','walk','walkb','crouch','block','cblock','jump','hit','dizzy','down','rise','ko','win'];for(const st of scen){f.state=st==='dizzy'?'hit':st==='rise'?'down':st;f.atk=null;f.t=0;f.stun=st==='hit'?15:st==='dizzy'?50:0;f.dizzy=st==='dizzy';f.onGround=st!=='jump';f.y=f.onGround?GROUND:GROUND-90;f.low=st==='crouch'||st==='cblock';f.guard=st==='block'||st==='cblock';f.downT=st==='rise'?4:25;f.koT=st==='ko'?25:0;f.vx=st==='walk'?3:st==='walkb'?-3:0;const r=trace(st);states.push(r);if(shots&&['idle','hit','crouch','dizzy','rise','ko'].includes(st))snap[st]=this.snap();}
 // Attack poses, including charge/active/recovery, observed from actual controls after a new five-hit trigger.
 const attacks=[];for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){const {f:F,o:O}=this.setup(side,false);for(let n=0;n<5;n++){F.state='idle';F.stun=0;G.frame+=12;hit(O,F,1,0,1,{drawnImpact:true});}G.hitstop=G.superFreeze=G.slow=0;F.atk=null;F.state='idle';F.stun=0;F.flash=0;F.dizzy=false;F.guard=false;F.onGround=true;F.hp=100;F.meter=100;const traces=[];window.qaHotTick=()=>{if(!F.atk)return;const q=this.read(F),b=q.body.find(x=>x.src.startsWith('base/')),hair=q.body.filter(x=>/capelli|fiamm|fire/i.test(x.src)&&!x.src.startsWith('base/'));if(shots&&['sweep','ranged','kick','rise'].includes(type)&&F.atk.f===F.atk.m.s+2&&!snap['atk-'+type])snap['atk-'+type]=this.snap();traces.push({f:F.atk.f,src:b?.src,hair:hair.map(x=>x.src),flameTop:this.alignedHair(b,hair),rage:F.matRage});};let r;try{r=qaEr.move(side,type)}finally{delete window.qaHotTick;}attacks.push({type,actual:r.actual,n:traces.length,raged:traces.filter(x=>x.rage).length,missing:traces.filter(x=>x.rage&&!x.hair.length&&!/rabbia/.test(x.src||'')),misplaced:traces.filter(x=>x.rage&&x.hair.length&&!x.flameTop),sources:[...new Set(traces.flatMap(x=>x.hair))]});}
 // Timer: derive expiry from actual stepping (not a manually toggled state).
 const {f:T,o:O}=this.setup(side,false);function taps(){for(let n=0;n<5;n++){T.state='idle';T.stun=0;T.guard=false;G.frame+=10;hit(O,T,1,0,1,{drawnImpact:true});}}
 taps();const start=G.frame,time=[];T.state='idle';T.stun=0;T.flash=0;for(let n=0;n<=900;n++){if(n===0||n%30===0)time.push({n,frame:G.frame,rage:!!T.matRage,hits:T.matHits,timer:Object.fromEntries(Object.entries(T).filter(([k,v])=>/mat.*(rag|hit|until|time)/i.test(k)&&typeof v!=='object'))});step();if(G.phase!=='fight')break;}
 const end=!!T.matRage;T.atk=null;T.state='idle';T.stun=0;T.onGround=true;T.meter=100;const evolved=formeUp(T),evoClear=!T.matRage&&!T.matHits;formeDown(T);const downClear=!T.matRage&&!T.matHits;T.state='idle';T.stun=0;T.hp=100;G.hitstop=G.superFreeze=G.slow=0;taps();const retrigger=!!T.matRage;T.hp=1;T.state='idle';T.stun=0;T.guard=false;hit(O,T,9,0,1,{drawnImpact:true});for(let i=0;i<20;i++)step();const koClear=!T.matRage&&T.hp<=0;
 const {f:J,o:K}=this.setup(side,false);for(let n=0;n<4;n++){J.state='idle';J.stun=0;G.frame+=12;hit(K,J,1,0,1,{drawnImpact:true});}G.frame+=181;J.state='idle';J.stun=0;hit(K,J,1,0,1,{drawnImpact:true});const gapCleared=!J.matRage&&J.matHits===1;for(let i=0;i<4;i++){G.frame+=10;J.state='idle';J.stun=0;hit(K,J,1,0,1,{drawnImpact:true});}const sequenceAgain=J.matRage===true;
 return{side,chronological,states,attacks,timer:{start,time,end,retrigger,evolved,evoClear,downClear,koClear,gapCleared,sequenceAgain},snap};};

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
function checkR5(kind,r){
 if(!r||r.error)return false;
 if(kind==='sphere'){if(r.miss)return r.damage<.001&&r.recovered&&r.first?.box?.diam>=230&&r.maxDiameter>=285;const visibleLaunch=r.distance<200?((r.first?.box?.diam||0)>=230||r.impactPeak>=280):(r.first?.box?.diam||0)>=230;return visibleLaunch&&(r.distance<200||r.maxDiameter>=285)&&r.chargePeak>=170&&r.impactPeak>=260&&r.afterCnt>=10&&r.events.length===1&&r.damage>0&&r.recovered;}
 if(kind==='guardedSphere')return r.first?.box?.diam>=230&&r.events.length===0&&r.damage<.001&&r.impactPeak>0&&r.recovered;
 if(kind==='move'){return r.recovered&&r.attackFrames>0&&r.actual===(r.type==='special'?'sbuff':r.type)&&r.activeFx.length>0&&r.activeFrames>0&&(r.miss?r.damage<.01:r.damage>0);}
 if(kind==='hair'){const alive=r.states.filter(x=>!['down','ko','win'].includes(x.label));return r.chronological.slice(0,4).every(x=>!x.rage)&&r.chronological[4]?.rage&&alive.every(x=>x.embedded||(x.hair.length&&x.flameAboveHead))&&r.attacks.every(x=>x.n>0&&x.raged>0&&!x.missing.length&&!x.misplaced.length)&&new Set(r.attacks.flatMap(x=>x.sources)).size>=2&&r.timer.end&&r.timer.retrigger&&r.timer.evolved&&r.timer.evoClear&&r.timer.downClear&&r.timer.koClear&&r.timer.gapCleared&&r.timer.sequenceAgain;}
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
  const dump=async(name,r)=>{if(r.snap){for(const [k,v] of Object.entries(r.snap)){await fs.writeFile(path.join(out,name.replace(/\//g,'-')+'-'+k+'.png'),Buffer.from(v.split(',')[1],'base64'));}delete r.snap;}return r;};
  for(const side of [0,1]){
   for(const distance of [120,560]){const r=await dump('sphere-'+side+'-'+distance,await page.evaluate(({side,distance})=>qaR5.sphere(side,distance,false,false,true),{side,distance}));check('r5/sphere/'+side+'/'+distance,checkR5('sphere',r),r);}
   for(const guarded of [true,false]){const r=await dump('sphere-'+side+'-'+(guarded?'guard':'miss'),await page.evaluate(({side,guarded})=>qaR5.sphere(side,560,guarded,!guarded,false),{side,guarded}));check('r5/sphere/'+side+'/'+(guarded?'guard':'miss'),checkR5(guarded?'guardedSphere':'sphere',r),r);}
   const hair=await dump('hair-'+side,await page.evaluate(side=>qaR5.hair(side,true),side));check('r5/hair/'+side,checkR5('hair',hair),hair);
   for(const evolved of [false,true])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup'])for(const miss of [false,true]){const name='r5/move/'+side+'/'+(evolved?'evo':'base')+'/'+type+'/'+(miss?'miss':'hit');const r=await dump(name,await page.evaluate(({side,evolved,type,miss})=>qaR5.moves(side,evolved,type,miss,false),{side,evolved,type,miss}));check(name,checkR5('move',r),r);}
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
