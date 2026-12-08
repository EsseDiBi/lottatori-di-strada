(function(root){
  'use strict';
  const key='buddy', form='buddy_dorato', arena='bustoarsizio';
  const stats={forza:7,resistenza:7,velocita:5,agilita:5};
  const moves={ranged:'buddyBeer',sp:'sbuff',rName:'Birra del terzo tempo',sName:'Placcaggio del cuore',uName:'Hand-off',supName:'Ovale gigante'};
  const preset={base:'BUDDY',spriteKey:key,group:'Rugbysti',kind:'sport',size:.95,
    suit:'#b72d35',top:'#20385c',legs:'#f5f0e5',shoes:'#181b23',skin:'#d79a72',hair:'#443832',accent:'#e33b44',
    proj:moves.ranged,special:moves.sName,superName:moves.supName,
    bio:'Minuto di statura, enorme di cuore e di muscoli. Rugbysta in rosso e blu: placca, offre una birra e calcia un ovale gigantesco. Quando evolve diventa dorato, chiude gli occhi e trova la calma sopra un loto.'};
  const poses={guard:'guardia guardia2 entrata camminata camminata1 camminata2 ritratto caricapugno caricacalcio caricamentoLancio caricamentoSpeciale super1',
    punch:'pugno rovescio',kick:'calcio',crouch:'accovacciato rialzo pugnobasso',sweep:'sgambetto',air:'salto attaccoaereo',rise:'montante',
    grab:'presa',block:'parata paratabassa',hit:'colpito colpitobasso stordito sconfitta',down:'aterra ko',win:'vittoria vittoria2 provocazione',
    ranged:'lancio',special:'speciale sfondamento',super:'super2'};
  const anchors={base:{guard:.46122,punch:.38908,kick:.20504,crouch:.51004,sweep:.20388,air:.44,rise:.5,grab:.40323,block:.5,hit:.4594,down:.5,win:.51896,ranged:.3795,special:.40,super:.24552},gold:{guard:.50,punch:.43,kick:.37,crouch:.44,sweep:.38,air:.47,rise:.48,grab:.40,block:.52,hit:.50,down:.50,win:.50,ranged:.40,special:.42,super:.50}};
  function pack(gold){const out={},ax={},map=anchors[gold?'gold':'base'];for(const [file,names] of Object.entries(poses))for(const name of names.split(' ')){out[name]='img/buddy/'+(gold?'gold-':'base-')+file+'.png';ax[name]=map[file]??.5;}out.__ax=ax;return out;}
  const evolved=f=>f.def.lv>=2;
  function evolve(d){Object.assign(d,{rangedKind:'buddyDharma',proj:'buddyDharma',rangedName:'Ruota del Dharma',spType:'sbuff',spName:'Palmo della quiete',special:'Palmo della quiete',upName:'Ascesa del loto',superName:'Loto della rinascita',accent:'#ffd05a',size:.68});}
  function tune(f,type,m){
    if(type==='ranged')Object.assign(m,{s:evolved(f)?17:13,a:1,r:23});
    if(type==='sbuff')Object.assign(m,evolved(f)?{s:17,a:9,r:25,dmg:14,reach:158,hy:-110,hh:150,kb:9,stun:30,heavy:1,knock:1}:{s:12,a:15,r:25,dmg:14,reach:108,hy:-95,hh:150,kb:10,stun:31,heavy:1,knock:1});
    if(type==='sup')Object.assign(m,{s:25,a:54,r:30});
    if(type==='throw')Object.assign(m,{s:6,a:3,r:25});
    if(type==='rise')Object.assign(m,{reach:84,dmg:11});
  }
  function begin(f,type,target,width){if(type==='sup'){f.atk.buddyTarget=Math.max(70,Math.min(width-70,target.x));f.atk.buddyDir=f.facing;}}
  function ranged(f,P){P.push({o:f,kind:evolved(f)?'buddyDharma':'buddyBeer',x:f.x+f.facing*61,y:f.y-111,vx:f.facing*(evolved(f)?8.7:9.5),dmg:evolved(f)?10:9,dir:f.facing,buddy:true,age:0,r:0,life:80});}
  function superMove(f,target,{P,GROUND,floatText}){const gold=evolved(f),a=f.atk;
    P.push({o:f,kind:gold?'buddyLotus':'buddyBall',x:a.buddyTarget,y:gold?GROUND:-60,vx:0,vy:gold?0:4.5,dir:a.buddyDir,buddy:true,age:0,r:0,life:gold?105:100,dmg:gold?27:25});
    floatText(gold?'LOTO DELLA RINASCITA!':'OVALE GIGANTE!',f.x,Math.max(90,f.y-250),gold?'#ffd05a':'#ffb16b',27,55);
  }
  function motion(f,a){if(a.type==='sbuff'){f.vx=!evolved(f)&&active(a)?9.2*f.facing:0;return true;}if(a.type==='sup'){f.vx=0;return true;}return false;}
  function active(a){return a.f>a.m.s&&a.f<=a.m.s+a.m.a;}
  function impact(P,f,x,y){P.push({o:f,kind:'buddyImpact',buddy:true,noHit:true,x,y,vx:0,age:0,r:0,life:12});}
  function meleeBox(f,a){const m=a.m,reach=m.reach||85;return {x0:f.facing>0?f.x-8:f.x-reach,x1:f.facing>0?f.x+reach:f.x+8,y0:f.y+(m.hy||-100)-(m.hh||120)/2,y1:f.y+(m.hy||-100)+(m.hh||120)/2};}
  function specialHit(f,target,{hit,hurt,ov,P,blocking}){
    const a=f.atk;if(!a)return false;
    if(['ranged','sup'].includes(a.type))return true;
    if(a.hit||!active(a)||['ko','down'].includes(target.state))return true;
    if(a.type==='throw'){
      if(Math.abs(target.x-f.x)>88||!target.onGround||target.state==='hit')return true;
      a.hit=true;
      // low + air bypass both standing and crouching guard, as a close throw must.
      hit(f,target,12,8,35,{low:true,air:true,heavy:true,launch:true,drawnImpact:true,dirx:f.facing,y:target.y-100});
      if(target.state==='hit'){target.vy=-10;target.vx=f.facing*7;}
      impact(P,f,target.x,target.y-100);return true;
    }
    if(!ov(meleeBox(f,a),hurt(target)))return true;
    a.hit=true;const m=a.m,opts={low:!!m.low,air:a.type==='air',heavy:!!m.heavy||a.chain===3,knock:!!m.knock,launch:a.chain===3,drawnImpact:true,dirx:f.facing,y:f.y+(m.hy||-100)};
    const guarded=blocking(target,opts);
    hit(f,target,m.dmg||7,m.kb||4,m.stun||20,opts);a.landed=!guarded&&target.state==='hit';
    impact(P,f,target.x,Math.max(target.y-165,Math.min(target.y-22,opts.y)));return true;
  }
  function stepProjectile(p,target,{hit,hurt,ov,underground,GROUND,W,G,floatText}){
    if(!p.buddy)return false;p.age++;p.r+=.2;p.life--;if(p.life<=0){p.dead=true;return true;}
    if(p.kind==='buddyImpact')return true;
    if(p.spent){p.impactAge=(p.impactAge||0)+1;return true;}
    if(p.kind==='buddyBall'){p.vy+=.56;p.y+=p.vy;}else if(p.kind!=='buddyLotus'){p.x+=p.vx;}
    if(p.x<-150||p.x>W+150){p.dead=true;return true;}
    const lotus=p.kind==='buddyLotus',ball=p.kind==='buddyBall';
    if(lotus&&p.age<15)return true;
    const ballGrowth=Math.min(1,.26+p.age/29);
    const box=lotus?{x0:p.x-94,x1:p.x+94,y0:GROUND-260,y1:GROUND}:ball?{x0:p.x-105*ballGrowth,x1:p.x+105*ballGrowth,y0:p.y-70*ballGrowth,y1:p.y+70*ballGrowth}:{x0:p.x-28,x1:p.x+28,y0:p.y-27,y1:p.y+27};
    if(!['ko','down'].includes(target.state)&&!target.motoSwallowed&&!target.motoGhost&&!(underground&&underground(target))&&ov(box,hurt(target))){
      const previousHP=target.hp;
      hit(p.o,target,p.dmg,lotus?0:ball?8:4,lotus?42:ball?35:23,{proj:true,sup:lotus||ball,heavy:lotus||ball,knock:ball,air:ball,drawnImpact:true,dirx:p.dir,y:lotus?GROUND-100:p.y});
      const landed=target.hp<previousHP&&target.state==='hit';
      impactTarget(p,target);G.shake=Math.max(G.shake,lotus||ball?14:5);
      if(lotus&&landed&&target.hp>0){target.buddyBuried=42;target.atk=null;target.vx=0;target.vy=0;target.y=GROUND;target.onGround=true;target.state='down';target.downT=52;target.stun=0;target.knock=false;}
      p.spent=true;p.noHit=true;p.life=lotus?58:13;
    }
    if(ball&&p.y>GROUND-25){p.spent=true;p.noHit=true;p.life=13;p.y=GROUND-32;}
    return true;
  }
  function impactTarget(p,t){p.impactAge=0;p.impactX=t.x;p.impactY=p.kind==='buddyLotus'?t.y-95:p.y;}
  function pose(f,sp){if(!f.atk)return null;const a=f.atk;if(a.f<=a.m.s)return sp.guardia;return ({punch:sp.pugno,kick:sp.calcio,cpunch:sp.pugnobasso,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,rise:sp.montante,ranged:sp.lancio,sbuff:sp.speciale,sup:sp.super2})[a.type];}
  const art={};if(root.Image)for(const name of ['ball','beer','dharma','lotus','root','impact','aura','trail']){const im=new root.Image();im.src='img/buddy/'+name+'.png';art[name]=im;}
  function image(g,name,x,y,w,h,dir=1,opacity=1,rotation=0){const im=art[name];if(!im||!im.complete||!im.naturalWidth)return;g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=opacity;g.translate(x,y);g.scale(dir,1);if(rotation)g.rotate(rotation);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
  function drawProjectile(g,p){if(!p.buddy)return false;
    if(p.kind==='buddyImpact'){image(g,'impact',p.x,p.y,85,85,1,p.life/12);return true;}
    if(p.kind==='buddyLotus'){
      const growth=Math.min(1,p.age/24),fade=Math.min(1,p.life/18);
      image(g,'lotus',p.x,p.y-175*growth,300*growth,350*growth,1,fade);
      // Drawn roots and soil cover the sinking opponent; no procedural burial overlay.
      image(g,'root',p.impactX??p.x,p.y-29*growth,290*growth,112*growth,1,fade);
    }
    else if(p.kind==='buddyBall'){const growth=Math.min(1,.26+p.age/29);image(g,'trail',p.x,p.y-120*growth,140*growth,250*growth,1,p.spent?0:.8,Math.PI/2);image(g,'ball',p.x,p.y,240*growth,170*growth,p.dir,p.spent?p.life/13:1,p.age*.055);}
    else {const dharma=p.kind==='buddyDharma';image(g,dharma?'dharma':'beer',p.x,p.y,dharma?74:55,dharma?74:66,p.dir,p.spent?p.life/13:1,dharma?p.age*.09:Math.sin(p.age*.15)*.12);}
    if(p.spent&&p.impactX!==undefined)image(g,'impact',p.impactX,p.impactY,125,125,1,Math.max(0,1-(p.impactAge||0)/13));return true;
  }
  function drawAssist(g,f,ox,oy,sc){
    const gold=evolved(f),a=f.atk,alive=!['ko','down'].includes(f.state);
    if(gold&&alive)image(g,'aura',ox,oy-130*sc,215*sc,240*sc,1,.28+.06*Math.sin(f.t*.04));
    if(!a)return;
    if(a.type==='sbuff'&&active(a))image(g,gold?'dharma':'trail',ox+f.facing*(gold?105:-36)*sc,oy-107*sc,(gold?144:150)*sc,(gold?144:95)*sc,f.facing,.9);
    if(a.type==='sup'&&!gold&&a.f<=a.m.s){const t=a.f/a.m.s;image(g,'ball',ox+f.facing*(50+30*t)*sc,oy-(36+270*t)*sc,(40+25*t)*sc,(27+17*t)*sc,f.facing);}
    if(a.type==='rise')image(g,gold?'aura':'trail',ox,oy-95*sc,110*sc,155*sc,f.facing,.75,-Math.PI/2);
  }
  // Drawn pose is lifted independently of physics: ground commands and low guard stay usable.
  function lift(f){return evolved(f)&&!['ko','down'].includes(f.state)?34+Math.sin(f.t*.045)*3:0;}
  root.Buddy={key,form,arena,stats,moves,preset,poses,pack,evolve,tune,begin,ranged,superMove,motion,meleeBox,specialHit,stepProjectile,pose,drawProjectile,drawAssist,lift};
})(typeof window==='undefined'?globalThis:window);
