(function(root){
  'use strict';
  const key='cafoni', form='cafoni_sportivo', arena='colosseo';
  const stats={forza:7,resistenza:7,velocita:5,agilita:5};
  const moves={ranged:'cafoniSmoke',sp:'sbuff',rName:'Fumogeno giallorosso',sName:'Sciarpa rotante',uName:'Montante della curva',supName:'DAJE'};
  const sport={ranged:'cafoniPoles',sp:'sbuff',rName:'Raffica di bastoncini',sName:'Meteorite romano',uName:'Montante in salita',supName:'Spallata del raccordo'};
  const colors={suit:'#8c1f24',top:'#8c1f24',legs:'#eee3d2',shoes:'#40382b',accent:'#ffb629',glasses:false};
  const outdoor={suit:'#507c3c',top:'#507c3c',legs:'#303d31',shoes:'#40382b',accent:'#80b854',glasses:true};
  const preset={base:'CAFONI',spriteKey:key,group:'Rugbysti',kind:'sport',size:1.08,
    ...colors,skin:'#dba077',hair:'#33251f',proj:moves.ranged,special:moves.sName,superName:moves.supName,
    bio:'Tifoso della Roma, si presenta con la sciarpa giallorossa. Quando evolve mette lo zaino: il super sportivo fa piovere un ovale da rugby.'};
  // Fotogrammi ricavati dalle tavole di ChatGPT basate sulle foto autorizzate.
  const poses={guard:'guardia guardia2 entrata camminata camminata1 camminata2 caricapugno caricacalcio caricamentoLancio caricamentoSpeciale super1',
    portrait:'ritratto',punch:'pugno rovescio lancio speciale sfondamento super2',kick:'calcio',
    block:'parata paratabassa',hit:'colpito colpitobasso stordito sconfitta',grab:'presa',win:'vittoria provocazione',
    crouch:'accovacciato rialzo pugnobasso',sweep:'sgambetto',
    air:'salto attaccoaereo',rise:'montante',down:'aterra ko'};
  const anchors={base:{guard:.5,punch:.43711,kick:.27036,crouch:.47826,sweep:.27451,air:.28435,rise:.52790,down:.4975,block:.49627,hit:.46058,grab:.41463,win:.5},ultra:{guard:.5,punch:.44164,kick:.27687,crouch:.47664,sweep:.27684,air:.27974,rise:.50877,down:.50617,block:.50187,hit:.45306,grab:.40798,win:.49784}};
  function pack(upgraded){const out={},ax={},sheet=upgraded?'base':'ultra',map=anchors[sheet];for(const [file,names] of Object.entries(poses)) for(const name of names.split(' ')){out[name]='img/cafoni/'+sheet+'-'+file+'.png';ax[name]=map[file]??.5;}out.__ax=ax;return out;}
  const evolved=f=>f.def.lv>=2;
  const roman=f=>!evolved(f);
  function syncBase(d){Object.assign(d,colors,{proj:moves.ranged,special:moves.sName,superName:moves.supName,bio:preset.bio});}
  function evolve(d){Object.assign(d,outdoor,{proj:sport.ranged,rangedKind:sport.ranged,rangedName:sport.rName,projSpeed:10,projDmg:8,spType:sport.sp,spName:sport.sName,special:sport.sName,upName:sport.uName,superName:sport.supName,lvCol:'#80b854'});}
  function tune(f,type,m){
    if(type==='ranged')Object.assign(m,{s:15,a:1,r:25});
    if(type==='sbuff')Object.assign(m,roman(f)?{s:13,a:8,r:25}:{s:27,a:1,r:31});
    if(type==='sup')Object.assign(m,roman(f)?{s:27,a:20,r:34}:{s:15,a:17,r:29});
  }
  function begin(f,type,target,width){if(type==='sbuff'&&!roman(f))f.atk.cafoniTarget=Math.max(65,Math.min(width-65,target.x));if(type==='sup')f.atk.cafoniDir=f.facing;}
  function special(f,target,{P,W}){
    if(roman(f))return; // Sciarpa uses one melee collision, never a second projectile.
    P.push({o:f,kind:'cafoniMeteor',x:f.atk.cafoniTarget??Math.max(65,Math.min(W-65,target.x)),y:-65,vx:0,vy:5,g:.64,bk:3.1,dmg:17,dir:f.facing,sky:true,r:0,life:100});
  }
  function superMove(f,{P}){if(!roman(f))return;
    const dir=f.atk.cafoniDir||f.facing;
    P.push({o:f,kind:'cafoniWolf',x:f.x+dir*72,y:f.y-108,vx:dir*14,bk:3.4,dmg:24,sup:true,dir,r:0,life:65});
  }
  function active(a){return a.f>a.m.s&&a.f<=a.m.s+a.m.a;}
  function motion(f,a){if(a.type!=='sup')return false;f.vx=!roman(f)&&active(a)?10*(a.cafoniDir||f.facing):0;return true;}
  function meleeBox(f,a){
    const reach=a.type==='sbuff'?142:115,dir=a.cafoniDir||f.facing;
    return {x0:dir>0?f.x-10:f.x-reach,x1:dir>0?f.x+reach:f.x+10,y0:f.y-175,y1:f.y-25};
  }
  function specialHit(f,target,{hit,hurt,ov}){
    const a=f.atk;if(!a||!(a.type==='sup'||a.type==='sbuff'))return false;
    if((a.type==='sup'&&roman(f))||(a.type==='sbuff'&&!roman(f)))return true;
    if(!a.hit&&active(a)&&!['ko','down'].includes(target.state)&&ov(meleeBox(f,a),hurt(target))){a.hit=true;hit(f,target,a.type==='sup'?23:13,10,31,{sup:a.type==='sup',heavy:true,launch:true,drawnImpact:true,dirx:a.cafoniDir||f.facing,y:target.y-100});}
    return true;
  }
  const art={};
  if(root.Image){
    const files={ball:'ball.png',wolf:'wolf.png',smoke:'smoke.png',curve:'curve.png',impact:'impact.png',poles:'poles.png',scarf:'scarf.png',baseGuard:'base-guard.png',ultraGuard:'ultra-guard.png',meteorTitle:'titolo-meteorite-chatgpt.png',dajeTitle:'titolo-daje-chatgpt.png',spallataTitle:'titolo-spallata-chatgpt.png',arenaTitle:'cartello-colosseo-chatgpt.png'};
    const frames=['aura-0','aura-1','aura-2','stordito','upper-base-0','upper-base-1','upper-base-2','upper-ultra-0','upper-ultra-1','upper-ultra-2',
      'rise-base-0','rise-base-1','rise-base-2','rise-ultra-0','rise-ultra-1','rise-ultra-2',
      'meteor-0','meteor-1','meteor-2','wolf-0','wolf-1','wolf-2',
      'punch','kick','cpunch','sweep','air','throw','ranged','crash','scarfArc','superBurst','trail','embers'];
    for(const frame of frames)files[frame]='chatgpt/'+frame+'.webp';
    for(const [name,file] of Object.entries(files)){const im=new root.Image();im.src='img/cafoni/'+file;
      if(name.startsWith('rise-base-'))im.ax=[anchors.base.crouch,anchors.base.rise,anchors.base.guard][Number(name.slice(-1))];
      if(name.startsWith('rise-ultra-'))im.ax=[anchors.ultra.crouch,anchors.ultra.rise,anchors.ultra.guard][Number(name.slice(-1))];
      art[name]=im;}
  }
  const ready=im=>!!(im&&im.complete&&im.naturalWidth>0);
  const preferred=(name,fallback)=>ready(art[name])?art[name]:fallback;
  function pose(f,sp){
    if(!f.atk)return null;
    const a=f.atk, gold=roman(f), t=a.f-a.m.s;
    if(a.type==='rise'){
      const phase=t<=0?0:t<=Math.max(3,a.m.a)?1:t<=a.m.a+9?2:-1;
      if(phase<0)return sp.guardia;
      return preferred('rise-'+(gold?'ultra':'base')+'-'+phase,phase===0?sp.accovacciato:sp.montante)||sp.guardia;
    }
    if(t<=0){
      const prep={punch:sp.caricapugno,kick:sp.caricacalcio,cpunch:sp.accovacciato,sweep:sp.accovacciato,air:sp.salto,throw:sp.presa,ranged:sp.caricamentoLancio,sbuff:gold?sp.parata:(t>-5?sp.calcio:sp.caricamentoSpeciale),sup:gold?sp.parata:sp.accovacciato};
      return prep[a.type]||sp.guardia;
    }
    if(t>a.m.a+8&&a.type!=='air')return sp.guardia;
    return ({punch:sp.pugno,kick:sp.calcio,cpunch:sp.pugnobasso,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,ranged:sp.lancio,sbuff:gold?sp.pugno:sp.calcio,sup:gold?sp.montante:sp.sfondamento})[a.type];
  }
  // Raster compositing only. All newly visible drawing is in the ChatGPT stills.
  function blit(g,im,x,y,w,h,dir=1,opacity=1,angle=0){
    if(!ready(im)||!(opacity>0))return false;
    g.save();
    try{
      g.imageSmoothingEnabled=false;g.globalAlpha*=Math.min(1,opacity);g.translate(x,y);
      if(angle)g.rotate(angle);if(dir<0)g.scale(-1,1);
      g.drawImage(im,-w/2,-h/2,w,h);
    }finally{g.restore();}
    return true;
  }
  const image=(g,name,...dest)=>blit(g,art[name],...dest);
  const sat=x=>Math.max(0,Math.min(1,x));
  const M={punch:[66,-108,113,80],kick:[79,-69,146,101],cpunch:[60,-49,121,63],sweep:[62,-12,159,61],air:[64,-83,145,140],throw:[55,-102,137,123],ranged:[61,-94,124,94]};
  function markImpact(f,x,y,tick,guard){f.cafoniImpact={x,y,tick,guard};}
  function drawImpact(g,f,tick){
    const hit=f.cafoniImpact;if(!hit)return;
    const t=tick-hit.tick;
    if(t<0||t>=14)return;
    const name=hit.guard?'ranged':t<5?'punch':'embers';
    const width=(hit.guard?80:111)*(t<5?1:.85),opacity=sat((14-t)/8);
    image(g,name,hit.x,hit.y,width,width*.74,f.facing,opacity);
  }
  function drawFallback(g,f,x,y,sc){
    const im=preferred(roman(f)?'ultraGuard':'baseGuard',art.baseGuard);
    if(!ready(im))return;
    const h=196*sc*(f.def.size||1),w=h*im.naturalWidth/im.naturalHeight;
    blit(g,im,x,y-h/2,w,h,f.facing);
  }
  function drawProjectile(g,p){
    const names={cafoniPoles:'poles',cafoniSmoke:'smoke',cafoniMeteor:'ball',cafoniWolf:'wolf'};
    const name=names[p.kind]; if(!name)return false;
    const dir=p.dir||Math.sign(p.vx)||1, tail=sat(p.life/13);
    if(p.kind==='cafoniMeteor'){
      if(!p.noHit){
        const ph=(Math.floor(Math.max(0,100-p.life)/4)%3);
        blit(g,preferred('meteor-'+ph,art.ball),p.x,p.y-25,169,185,dir,1);
      }else image(g,'crash',p.x,p.y+23,241,129,1,tail);
    }else if(p.kind==='cafoniWolf'){
      const ph=(Math.floor(Math.max(0,65-p.life)/4)%3);
      if(p.noHit)image(g,'superBurst',p.x,p.y+10,187,145,dir,tail);
      else blit(g,preferred('wolf-'+ph,art.wolf),p.x,p.y,247,143,dir,1);
    }else{
      const gold=p.kind==='cafoniSmoke';
      image(g,gold?'embers':'trail',p.x-dir*(gold?36:51),p.y+3,gold?139:163,gold?102:65,dir,.70*tail);
      image(g,name,p.x,p.y,gold?86:110,gold?90:55,dir,p.noHit?tail:1);
      if(p.noHit)image(g,gold?'superBurst':'punch',p.x,p.y,108,95,dir,tail);
    }
    return true;
  }
  function drawAssist(g,f,ox,oy,sc){
    const a=f.atk;if(!a)return;
    const gold=roman(f), kind=a.type, t=a.f-a.m.s, dir=a.cafoniDir||f.facing||1, z=Math.min(sc,1.3);
    const fx=(key,x,y,w,h,opacity=1,angle=0)=>image(g,key,ox+dir*x*z,oy+y*z,w*z,h*z,dir,opacity,angle);
    if(M[kind]){
      const [x,y,w,h]=M[kind];
      if(t>=-3&&t<12)fx(kind,x+(kind==='air'?t*2:0),y,w*(gold?1.12:1),h,sat((t+4)/4)*sat((12-t)/7));
    }else if(kind==='rise'){
      if(t>=-11&&t<17){
        const phase=t<0?0:t<7?1:2, alpha=t<0?sat((t+12)/5):sat((17-t)/7);
        const w=phase===1?202:177,h=phase===1?296:213;
        fx('upper-'+(gold?'ultra':'base')+'-'+phase,phase===1?57:29,-h*.51,w,h,alpha);
      }
    }else if(kind==='sbuff'){
      if(!gold){
        if(t<=0){
          const c=sat(a.f/a.m.s);
          fx('embers',14,-65,114,127,.56*c);
          image(g,'ball',ox+dir*(35+42*c)*z,oy-(35+310*c)*z,44*z,29*z,dir,1,dir*c*.7);
        }else if(t<18)fx('crash',74,-92,145,140,.9*sat((18-t)/12));
      }else if(t>=-4&&t<17){
        const strength=sat((t+5)/5)*sat((17-t)/7);
        fx('scarfArc',80,-109,189,145,strength,.1*dir);
        if(t>=0)image(g,'scarf',ox+dir*74*z,oy-113*z,182*z,131*z,dir,.9*strength,dir*t*.038);
      }
    }else if(kind==='sup'){
      if(t<0&&t>-16)fx('embers',10,-103,gold?183:160,183,sat((t+16)/9));
      if(gold){
        if(t>=-8&&t<28){
          const fade=sat((t+9)/8)*sat((28-t)/16);
          image(g,'curve',ox,oy-160*z,505*z,262*z,1,.54*fade);
          image(g,'smoke',ox-105*z,oy-88*z,171*z,174*z,1,.71*fade);
          image(g,'smoke',ox+105*z,oy-88*z,171*z,174*z,-1,.71*fade);
        }
        if(t>=0&&t<21){fx('superBurst',68,-122,212,190,sat((21-t)/15));fx('embers',82,-149,159,224,.8*sat((11-t)/9),.17*dir);}
      }else if(t>=-2&&t<24){
        const fade=sat((t+3)/4)*sat((24-t)/12);
        fx('superBurst',76,-110,201,158,.95*fade);
        fx('trail',-72,-97,235,88,.78*fade);
        fx('crash',6,-21,150,90,.63*fade);
      }
    }
    if(a.hit&&t>0&&t<Math.min(12,a.m.a+4))fx('punch',88,kind==='cpunch'||kind==='sweep'?-52:-106,99,88,.68*sat((12-t)/7));
    if(t>=0&&t<34&&((kind==='sbuff'&&!gold)||kind==='sup')){
      const pop=t<5?.64+.085*t:1, alpha=sat((34-t)/9);
      const tx=Math.max(159,Math.min(801,ox)), ty=Math.max(73,oy-(gold?259:245)*z-t*.58);
      const tag=kind==='sbuff'?'meteorTitle':gold?'dajeTitle':'spallataTitle', w=(gold?226:284)*pop, im=art[tag];
      if(ready(im))blit(g,im,tx,ty,w,w*im.naturalHeight/im.naturalWidth,1,alpha);
    }
  }
  function drawEvolution(g,f,x,y,sc,tick){
    if(!evolved(f)||f.state==='ko'||f.wrapT>0)return;
    const age=tick-(f._evoT??-999), burst=age>=0&&age<52;
    if(!burst&&!f.def.lvTop)return;
    const factor=sc*(f.def.size||1)*(burst?1.18-.18*age/52:1);
    const w=183*factor,h=224*factor;
    image(g,'upper-base-'+(Math.floor(Math.max(0,tick)/8)%2?2:0),x,y-h/2,w,h,f.facing,burst?.52:.30);
  }
  function drawDizzy(g,x,y,sc,tick){
    const w=54*sc, h=24*sc;
    image(g,'stordito',x,y-13*sc+Math.sin(tick*.14)*3*sc,w,h,1,.95);
  }
  function drawArenaTitle(g,x,y){
    const im=art.arenaTitle,w=260;
    if(ready(im))blit(g,im,x,y,w,w*im.naturalHeight/im.naturalWidth);
  }
  function registerArena({STAGES,PAINT,BGDATA,BGIMG,THEMES,refresh}){STAGES[arena]='Roma — Dentro il Colosseo';PAINT[arena]=g=>{g.fillStyle='#120d22';g.fillRect(0,0,g.canvas.width,g.canvas.height);};THEMES[arena]={...THEMES.rugby,bpm:112,seed:753};BGDATA[arena]='img/cafoni/arena.png';const im=new root.Image();BGIMG[arena]=im;im.onload=()=>refresh(arena);im.src=BGDATA[arena];}
  root.Cafoni={key,form,arena,stats,moves,preset,pack,syncBase,evolve,tune,begin,special,superMove,motion,meleeBox,specialHit,pose,drawProjectile,drawAssist,markImpact,drawImpact,drawFallback,drawEvolution,drawDizzy,drawArenaTitle,registerArena};
})(typeof window==='undefined'?globalThis:window);

