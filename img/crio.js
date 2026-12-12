/* CRIO: dati, collisioni e composizione di tavole raster; nessun disegno procedurale. */
(function(root){
  'use strict';
  const key='crio', form='crio_karateka', arena='bustoarsizio';
  const stats={forza:5,resistenza:6,velocita:7,agilita:6};
  const moves={ranged:'crioPanca',sp:'sbuff',rName:'Panca del terzo tempo',sName:'In asse',uName:'Rialzo in asse',supName:'Ti sento storto'};
  const bio='CRIO entra al pub con la cravatta ancora dritta. Si siede con i rugbisti e, prima ancora di ordinare, guarda la panca: «Questa sì che è fuori asse». Quando indossa il karategi cambia registro: niente prediche, un colpo solo. Gli occhiali restano.';
  const preset={base:'CRIO',kind:'suit',group:'Rugbysti',size:1.01,spriteKey:key,glasses:true,
    suit:'#f5f2ea',top:'#f5f2ea',legs:'#5c6070',tie:'#292735',shoes:'#1b1824',skin:'#d79974',hair:'#4b2c25',accent:'#89e7ef',
    proj:moves.ranged,special:moves.sName,superName:moves.supName,bio};
  const poses={guard:'guardia guardia2 entrata caricapugno caricacalcio', prep:'caricamentoLancio caricamentoSpeciale super1',
    walk:'camminata camminata1',walk2:'camminata2',jump:'salto attaccoaereo',crouch:'accovacciato rialzo',
    block:'parata paratabassa',hit:'colpito colpitobasso stordito sconfitta',
    down:'aterra ko',win:'vittoria vittoria2 provocazione',punch:'pugno rovescio pugnobasso presa',
    kick:'calcio sgambetto',counter:'montante contrattacco',special:'lancio speciale sfondamento',super:'super2',portrait:'ritratto'};
  function pack(evo){
    const paths={},anchors={},tag=evo?'evolved-':'base-';
    for(const [pose,keys] of Object.entries(poses)) for(const name of keys.split(' ')){
      paths[name]='img/crio/'+tag+pose+'.png';
      anchors[name]=.5;
    }
    for(const [pose,file] of Object.entries({
      pugnobasso:'cpunch',presa:'grab',attaccoaereo:'air',
      ...(evo?{sgambetto:'sweep'}:{montante:'upper'})
    })){
      paths[pose]='img/crio/'+tag+file+'.png';anchors[pose]=.5;
    }
    paths.__ax=anchors; return paths;
  }
  const evolved=f=>f.def.lv>=2;
  const evolve=d=>Object.assign(d,{rangedKind:'crioFalce',proj:'crioFalce',rangedName:'Falce corta',spType:'sbuff',spName:'Mai una piega',special:'Mai una piega',upName:'Mezzaluna nera',superName:'Punto fermo',accent:'#efebee',size:1.01});
  const art={};
  if(root.Image) for(const name of ['in-asse','panca','xray','clac','mai-una-piega','mezzaluna','punto-fermo','punto-lettering','name','rise','title-in-asse','title-panca','title-ti-sento-storto','title-mai-una-piega','title-mezzaluna','title-falce']){
    const im=new root.Image(); im.src='img/crio/'+name+'.png'; art[name]=im;
  }
  function draw(g,name,x,y,width,height,dir=1,opacity=1){
    const im=art[name]; if(!im?.complete||!im.naturalWidth||opacity<=0)return;
    const k=Math.min(width/im.naturalWidth,height/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;
    g.save();g.translate(x,y);g.scale(dir,1);g.globalAlpha*=opacity;g.imageSmoothingEnabled=false;
    g.drawImage(im,-w/2,-h/2,w,h);g.restore();
  }
  function drawName(g,{x,baseline,height,right=false,center=false}){
    const im=art.name;if(!im?.complete||!im.naturalWidth)return 0;
    const w=im.naturalWidth*height/im.naturalHeight;
    g.save();g.imageSmoothingEnabled=false;g.drawImage(im,x-(right?w:center?w/2:0),baseline-height,w,height);g.restore();return w;
  }
  function title(P,f,name,x,y,w=182){
    fx(P,f,name,Math.max(104,Math.min(856,x)),Math.max(100,y),25,w,60,false);
  }
  function tune(f,t,m){
    const e=evolved(f);
    if(t==='ranged')Object.assign(m,{s:e?13:14,a:1,r:e?20:23});
    if(t==='sbuff')Object.assign(m,{s:3,a:12,r:e?25:26,dmg:e?8:7,reach:e?106:99,hy:-104,hh:68,kb:4,stun:15});
    if(t==='rise')Object.assign(m,e?{s:6,a:13,r:4,dmg:10,reach:94,hy:-163,hh:124}:{s:4,a:14,r:2,dmg:10,reach:74});
    if(t==='sup')Object.assign(m,{s:e?19:17,a:e?5:7,r:e?27:26,dmg:e?24:23,reach:e?129:124,hy:-92,hh:e?126:138,kb:11,stun:39,heavy:1,knock:1});
  }
  const active=a=>a.f>a.m.s&&a.f<=a.m.s+a.m.a;
  const counters=new Set(['punch','kick','cpunch','sweep','air','rise','sfonda','padella','sbuff','filettatura','obiezione']);
  function counterWindow(f,a,dist){
    const t=a.atk;
    if(!f.onGround||!t||!counters.has(t.type)||dist>(evolved(f)?113:94)||t.f>t.m.s||t.hit)return false;
    const remaining=t.m.s+1-t.f, start=3;
    return remaining>=start&&remaining<=start+5;
  }
  function parry(f,a,o,P,hit,SFX){
    const t=f.atk;
    if(o.proj||o.sup||o.counter||!f.onGround||!t||t.type!=='sbuff'||t.countered||t.hit||!active(t)||
       !counters.has(a.atk?.type)||Math.abs(a.x-f.x)>(evolved(f)?113:94)||
       (a.x-f.x)*f.facing<=0)return false;
    t.countered=true;t.hit=true;f.vx=0;
    fx(P,f,evolved(f)?'mai-una-piega':'in-asse',a.x,a.y-107,evolved(f)?13:12,112,118);
    title(P,f,evolved(f)?'title-mai-una-piega':'title-in-asse',f.x,f.y-219);
    hit(f,a,evolved(f)?13:11,8,evolved(f)?27:24,{counter:true,heavy:true,drawnImpact:true,dirx:f.facing,y:a.y-100});
    SFX.block();
    return true;
  }
  function fx(P,f,art,x,y,life,w,h,mirror=true){
    P.push({o:f,crio:true,noHit:true,art,life,maxLife:life,age:0,x,y,w,h,dir:mirror?f.facing:1});
  }
  function motion(f,a,o,P){
    if(a.type!=='sbuff'&&a.type!=='sup')return false;
    f.vx=0;
    const e=evolved(f), sup=a.type==='sup', ahead=(o.x-f.x)*f.facing;
    if(a.f===2)title(P,f,sup?(e?'punto-lettering':'title-ti-sento-storto'):(e?'title-mai-una-piega':'title-in-asse'),f.x,f.y-(sup?237:208),sup?171:130);
    if(f.onGround&&!a.countered&&!a.hit&&(!sup||a.f<=a.m.s+1)){
      const range=sup?190:130, target=sup?105:82;
      const start=sup?Math.max(4,a.m.s-8):a.m.s+6, end=sup?a.m.s:a.m.s+a.m.a-2;
      if(a.f>=start&&a.f<=end&&ahead>target&&ahead<=range)f.vx=f.facing*Math.min(sup?7:4,ahead-target);
    }
    return true;
  }
  function ranged(f,P){
    if(P.some(p=>p.crioShot&&!p.dead&&p.o===f))return;
    const e=evolved(f);
    P.push({o:f,crio:true,crioShot:true,art:e?'mezzaluna':'panca',age:0,life:e?30:48,maxLife:e?30:48,
      x:f.x+f.facing*50,y:f.y-(e?101:25),vx:f.facing*(e?9.2:8.6),vy:e?-.22:0,
      dir:f.facing,dmg:9,w:e?130:124,h:e?127:51,low:!e});
    title(P,f,e?'title-falce':'title-panca',f.x,f.y-218);
  }
  function superWave(f,P,e){
    if(P.some(p=>p.crioSuper&&!p.dead&&p.o===f))return;
    const dir=f.facing;
    P.push({o:f,crio:true,crioShot:true,crioSuper:true,e,art:e?'punto-fermo':'xray',
      age:0,life:46,maxLife:46,x:f.x+dir*56,y:f.y-99,vx:dir*(e?29:25),vy:0,
      dir,dmg:e?17:15,w:e?182:136,h:e?152:148,low:false});
  }
  function superImpact(P,f,d,e){
    if(e)fx(P,f,'punto-fermo',d.x,d.y-110,20,225,199);
    else{
      fx(P,f,'xray',d.x,d.y-112,23,186,230,false);
      fx(P,f,'clac',d.x,d.y-185,28,165,83,false);
    }
  }
  function stepProjectile(p,d,{hit,hurt,ov,underground,W,P,blocking}){
    p.age++;
    if(--p.life<=0){p.dead=true;return;}
    if(!p.crioShot)return;
    p.x+=p.vx;p.y+=p.vy;
    if(p.x<-100||p.x>W+100){p.dead=true;return;}
    if(!d||['ko','down'].includes(d.state)||d.motoSwallowed||d.motoGhost||underground(d))return;
    if(p.crioSuper){
      const prev=p.x-p.vx;
      if(!ov({x0:Math.min(prev,p.x)-35,x1:Math.max(prev,p.x)+35,y0:p.y-55,y1:p.y+55},hurt(d)))return;
      const opts={proj:true,sup:true,heavy:true,knock:true,drawnImpact:true,dirx:p.dir,y:p.y};
      const guard=blocking(d,opts),hp=d.hp;
      p.dead=true;
      hit(p.o,d,p.dmg,9,30,opts);
      if(!guard&&d.hp<hp)superImpact(P,p.o,d,p.e);
      else if(guard)fx(P,p.o,p.e?'mai-una-piega':'in-asse',d.x,p.y,11,91,92);
      return;
    }
    const box=p.low?{x0:p.x-30,x1:p.x+30,y0:p.y-20,y1:p.y+20}:{x0:p.x-30,x1:p.x+30,y0:p.y-22,y1:p.y+22};
    if(!ov(box,hurt(d)))return;
    hit(p.o,d,p.dmg,5,21,{proj:true,low:p.low,drawnImpact:true,dirx:p.dir,y:p.y});
    p.dead=true;
  }
  function moveBox(f,m){return {x0:f.facing>0?f.x-3:f.x-m.reach,x1:f.facing>0?f.x+m.reach:f.x+3,y0:f.y+m.hy-m.hh/2,y1:f.y+m.hy+m.hh/2};}
  function specialHit(f,d,{hit,hurt,ov,P,blocking}){
    const a=f.atk;
    if(['ranged','throw'].includes(a.type))return true;
    if(a.hit||!active(a)||['ko','down'].includes(d.state))return true;
    if(a.type==='sbuff'&&a.f<a.m.s+a.m.a-3)return true; // prima la parata, poi il colpo breve
    const m=a.m;
    const e=evolved(f),sup=a.type==='sup';
    if(!ov(moveBox(f,m),hurt(d))){
      if(sup&&a.f===m.s+1){a.hit=true;superWave(f,P,e);}
      return true;
    }
    a.hit=true;
    const opts={sup,low:!!m.low,air:a.type==='air',heavy:!!m.heavy||a.chain===3,knock:!!m.knock||(a.type==='air'&&!d.onGround),launch:a.chain===3,drawnImpact:true,dirx:f.facing,y:f.y+m.hy};
    const guarded=blocking(d,opts);
    const dmg=a.type==='rise'&&e?(d.onGround?8:12):m.dmg;
    hit(f,d,dmg,m.kb,m.stun,opts);
    a.landed=!guarded&&d.state==='hit';
    if(sup&&a.landed){
      superImpact(P,f,d,e);
    }else if(a.type==='rise'&&e&&a.landed){
      title(P,f,'title-mezzaluna',f.x,f.y-232);
    }else if(a.type!=='rise'){
      fx(P,f,e?'mai-una-piega':'in-asse',d.x,Math.min(d.y-16,Math.max(d.y-165,opts.y)),11,72,81);
    }
    return true;
  }
  function throwImpact(f,d,hit,P){
    if(Math.abs(f.x-d.x)>84||!d.onGround||['hit','ko','down'].includes(d.state)||(d.x-f.x)*f.facing<=0)return;
    f.atk.hit=true;hit(f,d,12,8,31,{low:true,air:true,heavy:true,launch:true,drawnImpact:true,dirx:f.facing,y:d.y-100});
    fx(P,f,evolved(f)?'mai-una-piega':'in-asse',d.x,d.y-105,12,99,102);
  }
  function pose(f,sp){
    const a=f.atk;
    if(!a)return null;
    if(a.type==='sbuff')return a.countered?sp.contrattacco:a.f>=a.m.s+a.m.a-3?(evolved(f)?sp.pugno:sp.speciale):sp.parata;
    if(a.f<=a.m.s)return a.type==='sup'?sp.super1:a.type==='ranged'?sp.caricamentoLancio:sp.guardia;
    if(a.type==='rise'&&evolved(f))return sp.calcio;
    return ({punch:sp.pugno,cpunch:sp.pugnobasso,kick:sp.calcio,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,rise:sp.montante,ranged:sp.lancio,sup:sp.super2})[a.type];
  }
  function drawAssist(g,f,x,y,sc,frame){
    const a=f.atk,e=evolved(f),since=frame-(f._evoT??-999);
    if(e&&f.state!=='ko'){
      if(since>=0&&since<48)draw(g,'rise',x,y-104*sc,260*sc,270*sc,1,(1-since/54)*.82);
      else draw(g,'rise',x,y-92*sc,182*sc,210*sc,1,.12);
    }
    if(!a)return;
    if(a.type==='rise'&&a.f>=a.m.s&&a.f<=a.m.s+a.m.a)
      draw(g,e?'mezzaluna':'rise',x+f.facing*47*sc,y-101*sc,129*sc,172*sc,f.facing,1-(a.f-a.m.s)/(a.m.a+6));
    if(a.type==='sbuff'&&active(a)&&!a.countered)
      draw(g,e?'mai-una-piega':'in-asse',x+f.facing*43*sc,y-103*sc,66*sc,94*sc,f.facing,.62);
    if(a.type==='sup'&&a.f>2&&a.f<=a.m.s)
      draw(g,e?'punto-fermo':'xray',x+f.facing*51*sc,y-96*sc,105*sc,139*sc,f.facing,.25+.35*a.f/a.m.s);
  }
  function drawProjectile(g,p){
    if(!p.crio)return false;
    draw(g,p.art,p.x,p.y,p.w,p.h,p.dir,p.crioShot?1:Math.min(1,p.life/8));
    return true;
  }
  root.Crio={key,form,arena,stats,moves,preset,bio,pack,evolve,tune,parry,ranged,motion,stepProjectile,specialHit,throwImpact,pose,drawAssist,drawProjectile,drawName,counterWindow};
})(typeof window==='undefined'?globalThis:window);
