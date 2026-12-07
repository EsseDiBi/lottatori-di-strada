/* Bel Gian, candidato: pose pixel art 480p-sourced a posa distinta, set base e argento, ritaglio e allineamento al suolo. */
(function(root){"use strict";
const stats={forza:5,resistenza:5,velocita:7,agilita:7}; // REV03: budget 24; portata Havana separata dallo spostamento del lottatore
const preset={base:"IL BEL GIAN",kind:"suit",suit:"#20365b",legs:"#b7a177",top:"#f4f1ea",tie:"#f4f1ea",accent:"#72b5d6",shoes:"#382a20",skin:"#e5b28a",hair:"#302418",glasses:true,size:1.08,spriteKey:"belgian",proj:"kiss",special:"Placcaggio",superName:"Havana - bulldog travolgente",bio:"Eleganza, rugby e motori. Prima sorride, poi parte in placcaggio."};
const moves={ranged:"kiss",sp:"sfonda",rName:"Bacio volante",sName:"Placcaggio",uName:"Sorriso ammaliante",supName:"Havana - bulldog travolgente"};
const img=n=>"img/belgian/"+n+".png";
const basePoses={
 "guardia-rev02":"guardia guardia2 entrata caricapugno caricacalcio",
 "base-walk":"camminata1 camminata2",
 "base-punch":"pugno montante presa",
 "base-kick":"calcio sgambetto",
 "base-charge":"sfondamento",
 "base-block":"parata",
 "base-crouch":"accovacciato paratabassa rialzo",
 "base-jump":"salto",
 "base-kiss":"bacio bacio2 lancio sguardo placcaggio provocazione",
 "base-down":"aterra ko",
 "base-win":"vittoria",
 "base-hit":"colpito stordito sconfitta"
};
const silverPoses={
 "silver-guard":"guardia guardia2 caricapugno caricacalcio entrata",
 "silver-hover":"salto camminata1 camminata2 vittoria provocazione",
 "silver-punch":"pugno montante presa sfondamento bacio bacio2 lancio sguardo placcaggio",
 "silver-block":"parata paratabassa accovacciato rialzo colpito stordito sconfitta",
 "silver-kick":"calcio sgambetto",
 "silver-down":"aterra ko"
};
const axByFrame={"base-charge":.485,"silver-punch":.47};
function pack(e){
 const z={},ax={};
 for(const [file,keys] of Object.entries(e?silverPoses:basePoses)) for(const key of keys.split(' ')){z[key]=img(file);ax[key]=axByFrame[file]??.5;}
 z.ciaovittoria=img("base-ciao");ax.ciaovittoria=.5;
 const frames=e?{
  punchprep:"silver-punch-prep",punchstart:"silver-punch-start",punchhit:"silver-punch",riseprep:"silver-rise-prep",risehit:"silver-rise-hit",
  palm:"silver-palm",boost:"silver-boost",corecharge:"silver-core-charge",corefire:"silver-core-fire",
  kickprep:"silver-kick-prep",kickreturn:"silver-kick-return",hithard:"silver-hit-hard"
 }:{
  punchprep:"base-punch-prep",punchstart:"base-punch-start",punchhit:"base-punch",riseprep:"base-rise-prep",risehit:"base-rise-hit",
  kickprep:"base-kick-prep",kickreturn:"base-kick-return",hithard:"base-hit-hard"
 };
 for(const [key,file] of Object.entries(frames)){z[key]=img(file);ax[key]=.5;}
 if(!e)z.ritratto=img("ritratto-rev02");
 z.__ax=ax;return z;
}
function setupForms(){(root.FORME_IMG||={}).belgian_argento=pack(true);(root.__formeLoaded||={}).belgian_argento=1;}
function evolve(d){
 d.rangedKind="belgianPulse";d.projSpeed=12;d.projDmg=8;
 d.rangedName="Impulso al palmo";d.spName="Scatto a razzo";
 d.upName="Montante a reazione";d.superName="Nucleo al massimo";
}
const ARENA_W=960;
function tune(f,type,m){
 if(!armored(f)){if(type==="sup")Object.assign(m,{a:43,r:20});return;}
 if(type==="ranged")Object.assign(m,{s:11,a:1,r:22});
 if(type==="sfonda")Object.assign(m,{s:9,a:9,r:25,dmg:10,reach:92,hy:-110,hh:110,kb:9,stun:27});
 if(type==="rise")Object.assign(m,{s:5,a:14,dmg:10,reach:82,hh:144,kb:5,stun:29});
 if(type==="sup")Object.assign(m,{s:28,a:18,r:33});
}
const armored=f=>f.def.lv>=2;
const active=(a)=>a.f>a.m.s&&a.f<=a.m.s+a.m.a;
function travel(f){
 const a=f.atk;if(!a||a.type!=="sup"||armored(f))return null;
 const n=a.f-a.m.s;if(n<1||n>a.m.a)return null;
 const distance=t=>t<=0?24:24+12*t+Math.min(8,t)*t*.55+Math.max(0,t-8)*6;
 const dir=a.belDir||f.facing,x=f.x+dir*distance(n),prev=f.x+dir*distance(n-1);
 if((dir>0&&prev>ARENA_W+56)||(dir<0&&prev< -56))return null;
 return {x,prev,n,dir};
}
function beam(f){
 const a=f.atk;if(!a||a.type!=="sup"||!armored(f)||!active(a))return null;
 const n=a.f-a.m.s;
 const dir=a.belDir||f.facing,x=f.x+dir*32;
 const edge=dir>0?ARENA_W+24:-24;
 return {x,y:f.y-135,n,dir,len:Math.max(0,Math.abs(edge-x))};
}
function motion(f,a,g,fx){
 if(a.type==="sup"){
  f.vx=0;
  if(!a.belDir)a.belDir=f.facing;
  if(armored(f)&&a.f===a.m.s+1){g.shake=Math.max(g.shake,13);g.excite=1;fx.sound();fx.floatText("NUCLEO AL MASSIMO!",f.x,f.y-244,"#9cf6ff",24,47);}
  return true;
 }
 if(armored(f)&&a.type==="sfonda"){
  f.vx=active(a)?13*f.facing:f.vx*.48;
  return true;
 }
 return false;
}
function superHit(a,d,hit,blocking,floatText,hurt,ov){
 if(a.atk.hit||d.state==="ko"||d.state==="down"||d.vanish||d.spettro||d.wrapT>0||d.motoGhost||d.motoSwallowed)return false;
 if(armored(a)){
  const p=beam(a);if(!p)return false;
  const tip=p.x+p.dir*p.len;
  if(!ov({x0:Math.min(tip,p.x),x1:Math.max(tip,p.x),y0:p.y-30,y1:p.y+30},hurt(d)))return false;
  a.atk.hit=true;hit(a,d,26,14,39,{sup:true,heavy:true,launch:true,y:p.y,dirx:p.dir});return true;
 }
 const p=travel(a);
 if(!p||(d.x-a.x)*p.dir<8||d.x<Math.min(p.prev,p.x)-39||d.x>Math.max(p.prev,p.x)+39||Math.abs(d.y-a.y)>52)return false;
 a.atk.hit=true;const o={sup:true,heavy:true,launch:true,y:d.y-55,dirx:p.dir};
 const blocked=blocking(d,o);hit(a,d,24,12,35,o);
 if(!blocked&&d.state==="hit")floatText("HAVANA!",d.x,d.y-185,"#ffc879",27,50);
 return true;
}
function attackPose(f,SP){
 if(!SP)return null; if(f.state==="hit"&&f.flash>3)return SP.hithard;
 const a=f.atk;if(!a)return null;const t=a.f,m=a.m,e=armored(f);
 if(a.type==="kick")return t<=m.s?SP.kickprep:t<=m.s+m.a?SP.calcio:SP.kickreturn;
 if(a.type==="punch")return t<=Math.max(1,m.s-2)?SP.punchprep:t<=m.s+1?SP.punchstart:t<=m.s+m.a?SP.punchhit:t<=m.s+m.a+4?SP.punchstart:SP.punchprep;
 if(a.type==="rise")return t<=m.s?SP.riseprep:t<=m.s+m.a?SP.risehit:SP.riseprep;
 if(!e)return null;
 if(a.type==="ranged")return SP.palm;
 if(a.type==="sfonda")return t<=m.s?SP.riseprep:active(a)?SP.boost:SP.silverGuard||SP.guardia;
 if(a.type==="sup")return t<=m.s?SP.corecharge:active(a)?SP.corefire:SP.corecharge;
 return null;
}
const art={};
const effectNames=["havana-0","havana-1","havana-2","havana-3","fx-pulse","fx-jet","fx-core","fx-beam","fx-wave-0","fx-wave-1","fx-wave-2","fx-wave-hit","fx-ray-0","fx-ray-1","fx-havana-dust"];
if(root.Image)for(const n of effectNames){const im=new root.Image();im.src=img(n);art[n]=im;}
function sprite(g,name,x,y,w,h,dir){
 const im=art[name];if(!im||!im.complete||!im.naturalWidth)return false;
 g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));g.scale(dir,1);
 g.drawImage(im,0,-h/2,w,h);g.restore();return true;
}
function drawPulse(g,p){
 const dir=Math.sign(p.vx)||p.dir||1;
 if(p.noHit){const sz=40+(12-p.life)*3;g.save();g.globalAlpha*=Math.min(1,p.life/7);sprite(g,"fx-wave-hit",p.x-dir*sz/2,p.y,sz,sz,dir);g.restore();return;}
 const n=Math.floor(Math.abs(p.x-(p.ox??=p.x))/24)%3;
 sprite(g,"fx-wave-"+n,p.x-dir*60,p.y,86,44,dir);
}
function muzzle(g,ox,y,sc,dir,n){
 const sz=(26+Math.min(10,n)*3)*sc;
 sprite(g,"fx-core",ox+dir*(47*sc-sz/2),y,sz,sz,dir);
}
function drawAssist(g,f,ox,oy,sc){
 const p=travel(f);
 if(p){
  const n=Math.floor((p.n-1)/3)%4,x=ox+(p.x-f.x)*sc,sign=p.dir;
  for(let i=1;i<=3;i++){const j=p.n-i*3;if(j<1)continue;
   g.save();g.globalAlpha*=1-i*.24;
   sprite(g,"fx-havana-dust",x-sign*(48+i*23)*sc,oy-(10+i*2)*sc,(52+i*12)*sc,(18+i*5)*sc,sign);
   g.restore();
  }
  sprite(g,"havana-"+n,x-54*sc*sign,oy-36*sc,108*sc,72*sc,sign);return;
 }
 const a=f.atk;if(!a||!armored(f))return;
 const b=beam(f),sign=a.belDir||f.facing;
 if(b){
  const x=ox+(b.x-f.x)*sc, y=oy-135*sc;
  const thickness=(b.n<3?48:b.n>14?52:69+(b.n%3)*3)*sc;
  sprite(g,"fx-ray-"+(Math.floor(b.n/2)%2),x,y,b.len*sc,thickness,sign);
  const flare=(55+Math.min(b.n,7)*5)*sc;
  sprite(g,"fx-core",x-sign*flare/2,y,flare,flare,sign);
 }else if(a.type==="sup"&&a.f<=a.m.s){
  const d=(28+Math.min(1,a.f/a.m.s)*30)*sc;sprite(g,"fx-core",ox+sign*(34*sc-d/2),oy-138*sc,d,d,sign);
 }else if(a.type==="ranged"&&a.f>=5&&a.f<=a.m.s+4){
  muzzle(g,ox,oy-131*sc,sc,sign,a.f-4);
 }else if((a.type==="sfonda"&&active(a))||(a.type==="rise"&&active(a))){
  const n=a.f-a.m.s;
  if(a.type==="sfonda"&&n<=6)sprite(g,"fx-core",ox-sign*30*sc,oy-24*sc,48*sc,47*sc,-sign);
  if(a.type==="rise"){g.save();g.translate(ox,oy+6*sc);g.rotate(-Math.PI/2);sprite(g,"fx-jet",0,0,57*sc,29*sc,-1);g.restore();}
  else sprite(g,"fx-jet",ox-sign*24*sc,oy-22*sc,96*sc,37*sc,-sign);
 }
}
function victory(){return "img/finali/belgian.png";}
root.BelGian={stats,preset,moves,pack,setupForms,evolve,tune,attackPose,motion,travel,beam,superHit,drawAssist,drawPulse,effectNames,victory};
})(typeof window!=="undefined"?window:globalThis);