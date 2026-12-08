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
  function special(f,target,{P,W}){
    if(evolved(f))return; // Sciarpa uses one melee collision, never a second projectile.
    P.push({o:f,kind:'cafoniMeteor',x:f.atk.cafoniTarget??Math.max(65,Math.min(W-65,target.x)),y:-65,vx:0,vy:5,g:.64,bk:3.1,dmg:17,dir:f.facing,sky:true,r:0,life:100});
  }
  function superMove(f,{P}){if(!evolved(f))return;
    const dir=f.atk.cafoniDir||f.facing;
    P.push({o:f,kind:'cafoniWolf',x:f.x+dir*72,y:f.y-108,vx:dir*14,bk:3.4,dmg:24,sup:true,dir,r:0,life:65});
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
  function pose(f,sp){
    if(!f.atk)return null;
    const a=f.atk, gold=evolved(f), t=a.f-a.m.s;
    if(t<=0){
      const prep={punch:sp.caricapugno,kick:sp.caricacalcio,cpunch:sp.accovacciato,sweep:sp.accovacciato,air:sp.salto,throw:sp.presa,rise:sp.accovacciato,ranged:sp.caricamentoLancio,sbuff:gold?sp.parata:(t>-5?sp.calcio:sp.caricamentoSpeciale),sup:gold?sp.parata:sp.accovacciato};
      return prep[a.type]||sp.guardia;
    }
    if(t>a.m.a+8&&a.type!=='air')return sp.guardia;
    return ({punch:sp.pugno,kick:sp.calcio,cpunch:sp.pugnobasso,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,rise:sp.montante,ranged:sp.lancio,sbuff:gold?sp.pugno:sp.calcio,sup:gold?sp.montante:sp.sfondamento})[a.type];
  }
  // Asset art: fixed atlas cells, composited here; no Canvas drawing primitives or lettering.
  const art={};
  if(root.Image){
    const files={ball:'ball.png',wolf:'wolf.png',smoke:'smoke.png',curve:'curve.png',impact:'impact.png',poles:'poles.png',scarf:'scarf.png',baseAtlas:'fx-base-atlas.svg',ultraAtlas:'fx-ultra-atlas.svg',meteorTitle:'titolo-meteorite.svg',dajeTitle:'titolo-daje.svg'};
    for(const [name,file] of Object.entries(files)){const im=new root.Image();im.src='img/cafoni/'+file;art[name]=im;}
  }
  function blit(g,name,x,y,w,h,dir,opacity,angle,cell){
    const im=art[name]; if(!im||!im.complete||!im.naturalWidth||!(opacity>0))return;
    g.save();
    try{
      g.imageSmoothingEnabled=false;g.globalAlpha*=Math.min(1,opacity);g.translate(x,y);
      if(angle)g.rotate(angle);if(dir<0)g.scale(-1,1);
      if(cell==null)g.drawImage(im,-w/2,-h/2,w,h);
      else g.drawImage(im,(cell%5)*96,Math.floor(cell/5)*96,96,96,-w/2,-h/2,w,h);
    }finally{g.restore();}
  }
  const image=(g,name,x,y,w,h,dir=1,opacity=1,angle=0)=>blit(g,name,x,y,w,h,dir,opacity,angle);
  const FX={punch:0,kick:1,cpunch:2,sweep:3,air:4,throw:5,aura:6,column:7,lightning:8,ranged:9,sbuff:10,sup:11,trail:12,crash:13,charge:14};
  const cell=(g,gold,fx,x,y,w,h,dir=1,opacity=1,angle=0)=>blit(g,gold?'ultraAtlas':'baseAtlas',x,y,w,h,dir,opacity,angle,FX[fx]);
  const sat=(x)=>Math.max(0,Math.min(1,x));
  const M={punch:[66,-108,113,80],kick:[79,-69,146,101],cpunch:[60,-49,121,63],sweep:[62,-12,159,61],air:[64,-83,145,140],throw:[55,-102,137,123],ranged:[61,-94,124,94]};
  function drawProjectile(g,p){
    const names={cafoniPoles:'poles',cafoniSmoke:'smoke',cafoniMeteor:'ball',cafoniWolf:'wolf'};
    const name=names[p.kind]; if(!name)return false;
    const dir=p.dir||Math.sign(p.vx)||1, tail=sat(p.life/13);
    if(p.kind==='cafoniMeteor'){
      if(!p.noHit){
        cell(g,false,'trail',p.x,p.y-94,188,102,1,.82,Math.PI/2);
        image(g,'ball',p.x,p.y,154,102,dir,1,.018*(p.vy||0)*dir);
      }else{
        cell(g,false,'crash',p.x,p.y+25,237,124,1,tail);
        image(g,'impact',p.x,p.y,140,126,1,tail);
      }
    }else if(p.kind==='cafoniWolf'){
      cell(g,true,'trail',p.x-dir*116,p.y+4,290,148,dir,.85*tail);
      image(g,'wolf',p.x,p.y,245,162,dir,p.noHit?tail:1);
      if(p.noHit)cell(g,true,'crash',p.x,p.y+35,170,114,dir,tail);
    }else{
      const gold=p.kind==='cafoniSmoke';
      cell(g,gold,'trail',p.x-dir*(gold?36:51),p.y+3,gold?139:163,gold?102:65,dir,.73*tail);
      image(g,name,p.x,p.y,gold?86:110,gold?90:55,dir,p.noHit?tail:1);
      if(p.noHit)cell(g,gold,'punch',p.x,p.y,108,95,dir,tail);
    }
    return true;
  }
  function drawAssist(g,f,ox,oy,sc){
    const a=f.atk;if(!a)return;
    const gold=evolved(f), kind=a.type, t=a.f-a.m.s, dir=a.cafoniDir||f.facing||1, z=Math.min(sc,1.3);
    const fx=(key,x,y,w,h,opacity=1,angle=0)=>cell(g,gold,key,ox+dir*x*z,oy+y*z,w*z,h*z,dir,opacity,angle);
    const stagger=t%2?7:-4;
    if(M[kind]){
      const [x,y,w,h]=M[kind];
      if(t>=-3&&t<12)fx(kind,x+(kind==='air'?t*2:0),y,w*(gold?1.12:1),h,sat((t+4)/4)*sat((12-t)/7));
    }else if(kind==='rise'){
      // Strong silhouette through windup, then a short vertical flash rather than a full-screen flash.
      if(t>=-11&&t<13)fx('aura',0,-93,160,197,sat((t+12)/6)*sat((13-t)/9));
      if(t>=-1&&t<9){fx('column',66,-151,112+(gold?24:0),279,.78*sat((9-t)/7));fx('lightning',76+stagger,-162,124+(gold?19:0),260,sat((9-t)/7),.12*dir);}
      if(t>=0&&t<12)fx('crash',43,-21,122,89,.83*sat((12-t)/9));
    }else if(kind==='sbuff'){
      if(!gold){
        if(t<=0){
          const c=sat(a.f/a.m.s);
          fx('charge',14,-65,117,127,.56*c);
          image(g,'ball',ox+dir*(35+42*c)*z,oy-(35+310*c)*z,44*z,29*z,dir,1,dir*c*.7);
        }else if(t<18)fx('sbuff',77,-105,147,150,.9*sat((18-t)/12));
      }else if(t>=-4&&t<17){
        const strength=sat((t+5)/5)*sat((17-t)/7);
        fx('sbuff',80,-109,189,145,strength,.1*dir);
        if(t>=0)image(g,'scarf',ox+dir*74*z,oy-113*z,182*z,131*z,dir,.9*strength,dir*t*.038);
      }
    }else if(kind==='sup'){
      if(t<0&&t>-16)fx('charge',10,-103,gold?183:160,183,sat((t+16)/9));
      if(gold){
        if(t>=-8&&t<28){
          const fade=sat((t+9)/8)*sat((28-t)/16);
          image(g,'curve',ox,oy-160*z,505*z,262*z,1,.54*fade);
          image(g,'smoke',ox-105*z,oy-88*z,171*z,174*z,1,.71*fade);
          image(g,'smoke',ox+105*z,oy-88*z,171*z,174*z,-1,.71*fade);
        }
        if(t>=0&&t<21){fx('sup',68,-122,212,190,sat((21-t)/15));fx('lightning',80+stagger,-143,159,224,.8*sat((11-t)/9),.17*dir);}
      }else if(t>=-2&&t<24){
        const fade=sat((t+3)/4)*sat((24-t)/12);
        fx('sup',76,-110,201,158,.95*fade);
        fx('trail',-72,-97,235,88,.78*fade);
        fx('crash',6,-21,150,90,.63*fade);
      }
    }
    if(a.hit&&t>0&&t<Math.min(12,a.m.a+4))fx('punch',88,kind==='cpunch'||kind==='sweep'?-52:-106,99,88,.68*sat((12-t)/7));
    // These are pre-drawn pixel glyph art. No game UI is asked to typeset the titles.
    if(t>=0&&t<34&&((kind==='sbuff'&&!gold)||(kind==='sup'&&gold))){
      const pop=t<5?.64+.085*t:1, alpha=sat((34-t)/9);
      const tx=Math.max(159,Math.min(801,ox)), ty=Math.max(73,oy-(gold?259:245)*z-t*.58);
      image(g,gold?'dajeTitle':'meteorTitle',tx,ty,(gold?226:284)*pop,(gold?98:111)*pop,1,alpha);
    }
  }
  function registerArena({STAGES,PAINT,BGDATA,BGIMG,THEMES,refresh}){STAGES[arena]='Roma — Dentro il Colosseo';PAINT[arena]=PAINT.rugby;THEMES[arena]={...THEMES.rugby,bpm:112,seed:753};BGDATA[arena]='img/cafoni/arena.png';const im=new root.Image();BGIMG[arena]=im;im.onload=()=>refresh(arena);im.src=BGDATA[arena];}
  root.Cafoni={key,form,arena,stats,moves,preset,pack,evolve,tune,begin,special,superMove,motion,meleeBox,specialHit,pose,drawProjectile,drawAssist,registerArena};
})(typeof window==='undefined'?globalThis:window);

