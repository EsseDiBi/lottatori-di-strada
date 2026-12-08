(function(root){
  'use strict';
  const key='cafoni', form='cafoni_ultras', arena='colosseo';
  const stats={forza:7,resistenza:7,velocita:5,agilita:5};
  const moves={ranged:'cafoniPoles',sp:'sbuff',rName:'Raffica di bastoncini',sName:'Meteorite romano',uName:'Montante in salita',supName:'Spallata del raccordo'};
  const preset={base:'CAFONI',spriteKey:key,group:'Rugbysti',kind:'sport',size:1.08,
    suit:'#507c3c',top:'#507c3c',legs:'#303d31',shoes:'#40382b',skin:'#dba077',hair:'#33251f',
    accent:'#80b854',glasses:true,proj:moves.ranged,special:moves.sName,superName:moves.supName,
    bio:'Romano, rugbista e sportivo all’aperto. Calcia in cielo un pallone da rugby che ricade gigantesco: AÒ! Quando evolve, la Curva Sud si veste di giallorosso.'};
  // Walk/portrait/startup temporarily alias guard; all attacks and reactions have drawn poses.
  const poses={guard:'guardia guardia2 entrata camminata camminata1 camminata2 ritratto caricapugno caricacalcio caricamentoLancio caricamentoSpeciale super1',
    punch:'pugno rovescio lancio speciale sfondamento super2',kick:'calcio',
    block:'parata paratabassa',hit:'colpito colpitobasso stordito sconfitta',grab:'presa',win:'vittoria provocazione',
    crouch:'accovacciato rialzo pugnobasso',sweep:'sgambetto',
    air:'salto attaccoaereo',rise:'montante',down:'aterra ko'};
  const anchors={base:{guard:.5,punch:.40842,kick:.32143,crouch:.34164,sweep:.20973,air:.11264,rise:.5,down:.5,block:.50855,hit:.51966,grab:.37019,win:.51541},ultra:{guard:.5,punch:.41209,kick:.3346,crouch:.3452,sweep:.2107,air:.20221,rise:.5,down:.5,block:.51282,hit:.51966,grab:.37019,win:.51525}};
  function pack(evolved){const out={},ax={},map=anchors[evolved?'ultra':'base'];for(const [file,names] of Object.entries(poses)) for(const name of names.split(' ')){out[name]='img/cafoni/'+(evolved?'ultra-':'base-')+file+'.png';ax[name]=map[file]??.5;}out.__ax=ax;return out;}
  const evolved=f=>f.def.lv>=2;
  function evolve(d){Object.assign(d,{rangedKind:'cafoniSmoke',rangedName:'Fumogeno giallorosso',spType:'sbuff',spName:'Sciarpa rotante',special:'Sciarpa rotante',upName:'Montante della curva',superName:'DAJE',glasses:false,lvCol:'#ffb629',accent:'#ffb629'});}
  function tune(f,type,m){
    if(type==='ranged')Object.assign(m,{s:15,a:1,r:25});
    if(type==='sbuff')Object.assign(m,evolved(f)?{s:13,a:8,r:25}:{s:27,a:1,r:31});
    if(type==='sup')Object.assign(m,evolved(f)?{s:27,a:20,r:34}:{s:15,a:17,r:29});
  }
  function begin(f,type,target,width){if(type==='sbuff'&&!evolved(f))f.atk.cafoniTarget=Math.max(65,Math.min(width-65,target.x));if(type==='sup')f.atk.cafoniDir=f.facing;}
  function special(f,target,{P,W,floatText}){
    if(evolved(f))return; // Sciarpa uses one melee collision, never a second projectile.
    P.push({o:f,kind:'cafoniMeteor',x:f.atk.cafoniTarget??Math.max(65,Math.min(W-65,target.x)),y:-65,vx:0,vy:5,g:.64,bk:3.1,dmg:17,dir:f.facing,sky:true,r:0,life:100});
    floatText('AÒ! METEORITE ROMANO!',f.x,f.y-244,'#b3dc76',22,45);
  }
  function superMove(f,{P,floatText}){if(!evolved(f))return;
    const dir=f.atk.cafoniDir||f.facing;
    P.push({o:f,kind:'cafoniWolf',x:f.x+dir*72,y:f.y-108,vx:dir*14,bk:3.4,dmg:24,sup:true,dir,r:0,life:65});
    floatText('AÒ! DAJE!',f.x,f.y-260,'#ffb629',32,55);
  }
  function active(a){return a.f>a.m.s&&a.f<=a.m.s+a.m.a;}
  function motion(f,a){if(a.type!=='sup')return false;f.vx=!evolved(f)&&active(a)?10*(a.cafoniDir||f.facing):0;return true;}
  function meleeBox(f,a){
    const reach=a.type==='sbuff'?142:115,dir=a.cafoniDir||f.facing;
    return {x0:dir>0?f.x-10:f.x-reach,x1:dir>0?f.x+reach:f.x+10,y0:f.y-175,y1:f.y-25};
  }
  function specialHit(f,target,{hit,hurt,ov}){
    const a=f.atk;if(!a||!(a.type==='sup'||a.type==='sbuff'))return false;
    if((a.type==='sup'&&evolved(f))||(a.type==='sbuff'&&!evolved(f)))return true;
    if(!a.hit&&active(a)&&!['ko','down'].includes(target.state)&&ov(meleeBox(f,a),hurt(target))){a.hit=true;hit(f,target,a.type==='sup'?23:13,10,31,{sup:a.type==='sup',heavy:true,launch:true,drawnImpact:true,dirx:a.cafoniDir||f.facing,y:target.y-100});}
    return true;
  }
  function pose(f,sp){if(!f.atk)return null;const a=f.atk;if(a.f<=a.m.s)return sp.guardia;
    return ({punch:sp.pugno,kick:sp.calcio,cpunch:sp.pugnobasso,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,rise:sp.montante,ranged:sp.lancio,sbuff:evolved(f)?sp.pugno:sp.calcio,sup:evolved(f)?sp.montante:sp.sfondamento})[a.type];}
  const art={};
  if(root.Image)for(const name of ['ball','wolf','smoke','curve','impact','poles','scarf']){const im=new root.Image();im.src='img/cafoni/'+name+'.png';art[name]=im;}
  function image(g,name,x,y,w,h,dir=1,opacity=1){const im=art[name];if(!im||!im.complete||!im.naturalWidth)return;g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=opacity;g.translate(x,y);g.scale(dir,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
  function drawProjectile(g,p){const names={cafoniPoles:'poles',cafoniSmoke:'smoke',cafoniMeteor:'ball',cafoniWolf:'wolf'};const name=names[p.kind];if(!name)return false;
    const size=p.kind==='cafoniMeteor'?[154,102]:p.kind==='cafoniWolf'?[228,150]:p.kind==='cafoniPoles'?[110,55]:[86,90];
    image(g,name,p.x,p.y,...size,p.dir||Math.sign(p.vx)||1,p.noHit?Math.min(1,p.life/12):1);
    if(p.noHit)image(g,'impact',p.x,p.y,110,110,1,Math.min(1,p.life/12));return true;}
  function drawAssist(g,f,ox,oy,sc){const a=f.atk;if(!a)return;
    if(a.type==='sbuff'&&!evolved(f)&&a.f<=a.m.s){const t=a.f/a.m.s;image(g,'ball',ox+f.facing*(35+42*t)*sc,oy-(35+310*t)*sc,44*sc,29*sc,f.facing);}
    if(a.type==='sup'&&evolved(f)){image(g,'curve',ox,oy-155*sc,510*sc,260*sc,1,.65);image(g,'smoke',ox-95*sc,oy-80*sc,170*sc,180*sc,1,.65);image(g,'smoke',ox+95*sc,oy-80*sc,170*sc,180*sc,-1,.65);}
    if(a.type==='sbuff'&&evolved(f)&&active(a))image(g,'scarf',ox+f.facing*65*sc,oy-110*sc,170*sc,125*sc,f.facing,.9);
    if(a.hit&&active(a))image(g,'impact',ox+f.facing*90*sc,oy-100*sc,100*sc,100*sc,f.facing);
  }
  function registerArena({STAGES,PAINT,BGDATA,BGIMG,THEMES,refresh}){STAGES[arena]='Roma — Dentro il Colosseo';PAINT[arena]=PAINT.rugby;THEMES[arena]={...THEMES.rugby,bpm:112,seed:753};BGDATA[arena]='img/cafoni/arena.png';const im=new root.Image();BGIMG[arena]=im;im.onload=()=>refresh(arena);im.src=BGDATA[arena];}
  root.Cafoni={key,form,arena,stats,moves,preset,pack,evolve,tune,begin,special,superMove,motion,meleeBox,specialHit,pose,drawProjectile,drawAssist,registerArena};
})(typeof window==='undefined'?globalThis:window);

