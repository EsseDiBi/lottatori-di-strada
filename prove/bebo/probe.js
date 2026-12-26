ac=()=>null;muted=true;
const qaHitOriginal=hit;
let qaHitEvents=null;
hit=function(a,d,dmg,kb,stun,o){
  const before=d.hp, blocked=blocking(d,o||{});
  const result=qaHitOriginal.apply(this,arguments);
  if(qaHitEvents)qaHitEvents.push({frame:G?.frame,from:a.def.spriteKey,to:d.def.spriteKey,raw:dmg,damage:before-d.hp,blocked,proj:!!o?.proj,sup:!!o?.sup,x:d.x,y:d.y});
  return result;
};
let qaLaunchEvents=null;
const qaLaunchOriginal=mmiLaunch;
mmiLaunch=function(f,a){
  if(qaLaunchEvents)qaLaunchEvents.push({frame:G.frame,attackFrame:a.f,from:f.def.spriteKey,timing:[a.m.s,a.m.a,a.m.r]});
  return qaLaunchOriginal.apply(this,arguments);
};
const qaChoose=key=>ROSTER.find(r=>r.spriteKey===key)||(key==='mecha'?fromPreset(MECHAP):null);
const qaSetup=(key,side,evolved,stage,opp='max')=>{
  setQaSeed(0xBEB0);const d=qaChoose(key),o=qaChoose(opp);
  if(!d||!o)throw Error('Missing '+key+'/'+opp);
  const defs=side?[o,d]:[d,o];sel.mode='2p';sel.diff='normal';sel.stage=stage||TOR.home[d.spriteKey]||'laguna';showScreen('fight');scr='fight';
  G={mode:'2p',diff:'normal',stage:sel.stage,d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
  resetRound();G.phase='fight';G.hitstop=G.superFreeze=G.slow=G.phaseT=0;
  const f=side?G.f2:G.f1,t=side?G.f1:G.f2;
  f.cpu=t.cpu=false;f.x=side?600:360;t.x=f.x+(side?-1:1)*75;f.facing=side?-1:1;t.facing=-f.facing;f.meter=100;
  for(const h of held)for(const k of BTN)h[k]=false;press=[{},{}];P.length=0;SPK.length=0;FX.length=0;TX.length=0;
  if(evolved){ if(!formeUp(f))throw Error('Evolution failed');G.hitstop=G.superFreeze=G.slow=0;f.meter=100; }
  return {f,t,level:f.def.lv||0,form:f.def.lvSP||null,stage:G.stage};
};
const qaClear=()=>{held[0]={};held[1]={};press=[{},{}]};
function qaBbox(g){const z=g.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1,n=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(z[(y*W+x)*4+3]>16){n++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}
  return {x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,n};
}
function qaRenderBody(f,state){f.state=state||f.state;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const sp=rosaSP(f);const ret=drawSprite(g,f,Math.round(W/2),Math.round(GROUND),1,sp);return {canvas:c,bounds:qaBbox(g),ret,guard:sp.guardia?.src,anchor:sp.guardia?.ax}}
function qaSpriteAssets(key,evolved){
  const {f}=qaSetup(key,0,evolved);
  const sp=rosaSP(f);
  return Object.entries(sp).filter(([k,v])=>v?.src).map(([pose,v])=>({pose,src:v.src.slice(0,150),width:v.width,height:v.height,complete:v.complete,ax:v.ax}));
}
function qaAttack(key,side,evolved,type,option={}){
  const {f,t:o}=qaSetup(key,side,evolved,'laguna');
  const dir=f.facing===1?'right':'left',back=f.facing===1?'left':'right',oback=f.facing===1?'right':'left';
  const baseDistance={throw:60,ranged:240,sup:evolved||key==='mecha'?305:475,special:100,air:72}[type]||72,
    dist=option.dist??baseDistance;
  f.x=side?W-170:170;
  o.x=Math.max(40,Math.min(W-40,f.x+f.facing*dist));
  const before=o.hp;
  const h=held[side],p=press[side]={};
  if(type==='punch')p.p=true;else if(type==='kick')p.k=true;else if(type==='cpunch'){h.down=true;h[back]=true;p.p=true;}else if(type==='sweep'){h.down=true;p.k=true;}else if(type==='rise'){h.down=true;p.p=true;}else if(type==='throw'){h[dir]=true;p.p=true;}else if(type==='ranged')p.z=true;else if(type==='special')p.s=true;else if(type==='sup')p.x=true;else if(type==='air'){h.up=true;step();held[side]={};press[side]={p:true};}
  if(option.block){held[1-side]={[oback]:true,down:option.block==='low'};}
  qaHitEvents=[];qaLaunchEvents=[];
  step();const actual=f.atk?.type||null,timing=f.atk?.m&&[f.atk.m.s,f.atk.m.a,f.atk.m.r];
  held[side]={};press[side]={};
  let recovered=false,maxDamage=0,kinds={},maxMissiles=0,attackFrames=0,bad=[];
  let waveVisual=null,missilesSmoke=0,waveSeen=[],stunFrames=0,firstLaunch=null,firstHitAt=null,koCaptured=false;
  for(let n=0;n<500;n++){
    if(option.block)held[1-side]={[oback]:true,down:option.block==='low'};
    if(option.airTarget&&n<210){o.onGround=false;o.y=GROUND-210;o.vy=0;o.state='jump';}
    if(option.behind&&n>2){o.x=f.x-f.facing*95;}
    if(option.evade&&n>35){o.x=side?W-45:45;}
    if(option.ko&&n===20){f.state='ko';f.atk=null;f.hp=1;f.onGround=true;}
    step();
    if(f.atk)attackFrames++;
    if(o.stun>0)stunFrames++;
    if(!f.atk&&f.onGround&&!['hit','down','ko'].includes(f.state))recovered=true;
    maxDamage=Math.max(maxDamage,before-o.hp);
    if(before-o.hp>0&&firstHitAt===null)firstHitAt=n;
    for(const z of [f,o]) for(const k of ['x','y','vx','vy','hp','meter'])if(!Number.isFinite(z[k]))bad.push({frame:n,k,value:z[k]});
    for(const q of P.filter(q=>q.o===f)){
      kinds[q.kind||'?']=(kinds[q.kind||'?']||0)+1;
      if(q.kind==='spritzTsunami'){
        if(waveSeen.length<3)waveSeen.push({x:q.x,y:q.y,vx:q.vx,dir:q.dir});
        if(!waveVisual&&q.x>60&&q.x<W-60){
          ctx.save();ctx.clearRect(0,0,W,H);drawProj(q);const b=qaBbox(ctx);ctx.restore();waveVisual=b;
        }
      }
    }
    maxMissiles=Math.max(maxMissiles,MMS.length);
    missilesSmoke=Math.max(missilesSmoke,MSM.length);
    if(qaLaunchEvents.length&&!firstLaunch)firstLaunch=qaLaunchEvents[0];
    if(option.stopAfterLaunch&&MMS.length>=3)break;
    if(G.phase==='end')break;
  }
  const attacks=qaHitEvents;const launches=qaLaunchEvents;qaHitEvents=null;qaLaunchEvents=null;
  qaClear();
  const out={actual,timing,damage:maxDamage,recovered,kinds,attackFrames,attacks,launches,
    waveVisual,waveSeen,maxMissiles,missilesSmoke,bad,firstHitAt,stunFrames,remaining:P.filter(p=>p.o===f).map(p=>p.kind),remainingMissiles:MMS.length,remainingSmoke:MSM.length,state:f.state,meter:f.meter,x:f.x,level:f.def.lv||0,stage:G.stage};
  if(option.stopAfterLaunch){resetRound();const cleared={missile:MMS.length,smoke:MSM.length,projectiles:P.length};G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;for(let i=0;i<190;i++)step();out.reset={cleared,postHp:[G.f1.hp,G.f2.hp],postMissiles:MMS.length};}
  return out;
}
function qaClash(kind,side){
  const opp=kind==='mirror'||kind==='code'?'bebo':'max';const {f,t:o}=qaSetup('bebo',side,false,'laguna',opp);
  f.x=side?790:170;o.x=side?170:790;f.facing=side?-1:1;o.facing=-f.facing;f.meter=o.meter=100;qaClear();
  press[side]={x:true};if(kind==='mirror')press[1-side]={x:true};
  qaHitEvents=[];qaLaunchEvents=[];let ownEver=false,otherEver=false,otherNoHit=false,ownNoHit=false,otherSpawned=false,otherConsumedAway=false,ownReached=false,allKinds=new Set(),lastOther=null;
  for(let n=0;n<460;n++){
    if(kind!=='mirror'&&!otherSpawned&&P.some(q=>q.o===f&&q.kind==='spritzTsunami')){press[1-side]={z:true};otherSpawned=true;}
    step();
    const own=P.filter(q=>q.o===f&&q.kind==='spritzTsunami'),other=P.filter(q=>q.o===o&&!/Cue|Impact/.test(q.kind||''));
    ownEver||=own.length>0;otherEver||=other.length>0;ownNoHit||=own.some(q=>q.noHit&&!q.hitVisual);otherNoHit||=other.some(q=>q.noHit);
    ownReached||=own.some(q=>q.hitVisual);for(const q of other)allKinds.add(q.kind);
    if(other.length)lastOther={x:other[0].x,y:other[0].y,life:other[0].life,noHit:!!other[0].noHit};
    if(otherEver&&!other.length&&lastOther&&Math.abs(lastOther.x-f.x)>160&&Math.abs(lastOther.x-o.x)>160)otherConsumedAway=true;
  }
  const attacks=qaHitEvents;qaHitEvents=qaLaunchEvents=null;qaClear();
  return {kind,side,ownEver,otherEver,otherNoHit,ownNoHit,otherConsumedAway,ownReached,attacks,hp:[f.hp,o.hp],lastOther,otherKinds:[...allKinds],remaining:P.filter(q=>q.o===f||q.o===o).length};
}
function qaSpam(type,side,evolved){
  const {f,t:o}=qaSetup('bebo',side,evolved,'laguna');f.x=side?780:180;o.x=side?60:900;qaClear();
  let current=null,currentStarted=0,endedAt=-1,live=0,starts=[],recoveries=[],invalid=false;
  for(let n=0;n<1250;n++){
    press[side]={ [type==='special'?'s':type==='ranged'?'z':'x']:true };
    step();
    if(f.atk&&f.atk!==current){current=f.atk;currentStarted=G.tick;starts.push({t:G.tick,type:f.atk.type});}
    if(!f.atk&&current){endedAt=G.tick;recoveries.push({t:G.tick,started:currentStarted,specialReadyTick:f.specialReadyTick});current=null;}
    live=Math.max(live,P.filter(p=>p.o===f&&!p.noHit&&!p.dead).length);
    if(![f.hp,f.x,f.y,f.vx,f.vy,f.meter].every(Number.isFinite)){invalid=true;break;}
    if(G.phase==='end')break;
  }
  qaClear();return {type,side,evolved,starts,recoveries,live,invalid,meter:f.meter};
}
window.qaBebo={
 roster:key=>{const d=qaChoose(key),b=qaChoose('biscio'),m=qaChoose('marghera');return {count:ROSTER.filter(x=>x.spriteKey===key).length,roster:ROSTER.length,name:d?.name,base:d?.base,size:d?.size,biscio:b?.size,preset:PRESETS.filter(x=>x.spriteKey===key).length,stats:STATS[key],home:TOR.home[key],margheraHome:TOR.home.marghera,stage:STAGES[TOR.home[key]],form:FORME_T[key],pack:!!SPRITES[key],portrait:PORTC[key],quotes:QUOTES[key],story:EPICA[key]||d?.bio,storyObject:TOR.st?.lottatori?.[key],move:MOVESET[key],friends:COUPLE[key],futureBeba:ROSTER.some(r=>/sonicaid/i.test(r.name||r.base||'')),friendKeys:['marouges','marghera','nicozago','carolluz'].map(k=>!!qaChoose(k))};},
 setup:(...a)=>{const res=qaSetup(...a);return {level:res.level,form:res.form,stage:res.stage}},
 attack:qaAttack, clash:qaClash, spam:qaSpam, assets:qaSpriteAssets,
 transition:(side)=>{const {f,t}=qaSetup('bebo',side,false);f.meter=100;press[side]={evo:true};step();const evolved=f.def.lv||0,form=f.def.lvSP;G.hitstop=G.superFreeze=G.slow=0;f.meter=100;const rejectsThird=!formeCan(f);const name=f.def.name;const hp=f.hp;f._hpP=f.hp;f._cbP=2;t.combo=3;f.hp=hp-1;formeStep(f);const regressed=!f.def.lv||f.def.lv<2;qaClear();return {evolved,form,rejectsThird,regressed,nameStable:name===f.def.name};},
 migration:()=>{
   const before=localStorage.getItem(KEY);const old=ROSTER.filter(x=>x.spriteKey!=='bebo'&&!x.dark).map(x=>Object.fromEntries(FIELDS.map(k=>[k,x[k]===undefined?null:x[k]])));
   const oldKeys=old.map(x=>x.id),first=old[0];first.name='PRESERVED_TEST_NAME';
   localStorage.setItem(KEY,JSON.stringify(old));load();const a=ROSTER.filter(x=>x.spriteKey==='bebo').length,firstMatch=ROSTER.find(x=>x.id===first.id);
   save();load();const b=ROSTER.filter(x=>x.spriteKey==='bebo').length,kept=oldKeys.every(id=>ROSTER.some(x=>x.id===id));
   return {oldKey:KEY,oldCount:old.length,after:ROSTER.length,a,b,kept,customPreserved:firstMatch?.name==='PRESERVED_TEST_NAME'};
 },
 body:(key,side,evolved,state='idle')=>{const {f}=qaSetup(key,side,evolved);f.t=0;f._evoT=-999;return qaRenderBody(f,state)},
 renderPose:(key,side,evolved,scenario)=>{const {f,t:o}=qaSetup(key,side,evolved);f.x=side?660:300;o.x=side?300:660;f.t=o.t=0;f._evoT=-999;
   if(scenario.startsWith('super')){press[side]={x:true};step();qaClear();for(let i=0;i<220;i++){step();if(evolved?(scenario==='super-late'?MMS.length>=20:scenario==='super-impact'?MSM.length>=10:MMS.length>=8):P.some(q=>q.kind==='spritzTsunami'&&q.x>340&&q.x<620))break;}}
   if(scenario==='special'){press[side]={s:true};step();qaClear();for(let i=0;i<80;i++){step();if(f.atk&&f.atk.f>=f.atk.m.s+2)break;}}
   G.shake=0;G.hitstop=G.superFreeze=0;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.restore();render();return {canvas:cv,stage:G.stage,projectiles:P.filter(q=>q.o===f).map(q=>q.kind),missiles:MMS.length,missileCoords:MMS.slice(0,6).map(m=>[m.x,m.y,m.an]),smoke:MSM.length,missileFx:SPRITES.mecha?.fx_crocc&&{w:SPRITES.mecha.fx_crocc.width,h:SPRITES.mecha.fx_crocc.height,complete:SPRITES.mecha.fx_crocc.complete,src:SPRITES.mecha.fx_crocc.src.slice(0,80)},attack:f.atk?.type,frame:G.frame}; },
 fight:(key,opp,side,diff,evolved,seed,stage)=>{
   setQaSeed(seed);const t=qaChoose(key),o=qaChoose(opp);if(!t||!o)throw Error('Missing '+opp);
   const defs=side?[o,t]:[t,o];muted=true;sel.mode='cpu';sel.diff=diff;scr='fight';
   G={mode:'cpu',qaCpu:true,diff,stage:stage||'laguna',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
   resetRound();G.f1.cpu=G.f2.cpu=true;G.phase='fight';
   const fs=[G.f1,G.f2];if(evolved)for(const f of fs){if(formeCan(f))formeUp(f);if(f.def.lv)f.def.lvVite=Infinity}
   const levels=fs.map(f=>f.def.lv||0);if(evolved&&!levels[side])throw Error('Missing target evolution');
   G.hitstop=G.superFreeze=G.slow=G.shake=0;let ticks=0,invalid=false,maxP=0,maxMissiles=0;
   const orig=formeCan,perdi=formePerdi;formeCan=()=>false;formePerdi=()=>{};
   try{while(G.phase==='fight'&&ticks<15000){ticks++;step();maxP=Math.max(maxP,P.length);maxMissiles=Math.max(maxMissiles,MMS.length);if(fs.some(f=>![f.hp,f.x,f.y,f.vx,f.vy,f.meter].every(Number.isFinite))){invalid=true;break;}}}finally{formeCan=orig;formePerdi=perdi}
   return {opp,side,diff,evolved,seed,stage,score:G.winner===-1?.5:Number(G.winner===side),winner:G.winner,ticks,health:fs.map(f=>f.hp),levels,timeout:G.phase==='fight',invalid,maxP,maxMissiles};
 },
 calibrate:(key,table)=>{for(const t of ['b','e'])for(const [d,m] of Object.entries(table[t]||{}))(RIQ[t][d]||={})[key]=m;return ['b','e'].map(t=>Object.fromEntries(['easy','normal','hard','vhard'].map(d=>[d,RIQ[t][d]?.[key]||1]))); },
 ui:()=>{showScreen('select');buildCards();setStep(1);return document.body.innerText.includes('BEBO')||[...document.querySelectorAll('[title],[aria-label]')].some(x=>JSON.stringify([x.title,x.getAttribute('aria-label')]).includes('BEBO'))}
};
