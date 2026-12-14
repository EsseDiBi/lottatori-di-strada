(function(root){
'use strict';
const key='gianconi',colKey='gianconi_colosso',form='gianconi_marmo';
const baseSize=.99, marbleSize=1.62;
const stats={forza:6,resistenza:6,velocita:8,agilita:4};
const moves={ranged:'gianconiRoll',sp:'sbuff',rName:'Onda di rotoli',sName:"Carica dell'ariete",uName:'Montante furioso',supName:'SUNNYDAY'};
const preset={base:'GIANCONI',spriteKey:key,kind:'sport',size:baseSize,suit:'#f4f1ed',top:'#f4f1ed',legs:'#29344b',shoes:'#6a402b',skin:'#d79a72',hair:'#392822',accent:'#e65328',proj:moves.ranged,special:moves.sName,superName:moves.supName,bio:'GIANCONI discute anche con le statue. In Grecia gli nascondono i mocassini da barca e parte a testa bassa come un ariete. Da colosso di marmo non si sbriga più: ha tutto il tempo per farti cadere addosso un rotolo grande come un tempio.'};
const colPreset={...preset,base:'COLOSSO GIANCONI',spriteKey:colKey,
 bio:"I turisti in Grecia giurano che il colosso non si muove. In effetti ha solo aspettato l'orario di chiusura. Adesso rivuole i suoi mocassini; con il marmo non si discute e la sua calma dura fino alla prima campana."};
const is=d=>d?.spriteKey===key||d?.spriteKey===colKey;
function finishColosso(r,mul){
 r.speed=(r.speed||4)*mul[2];r.dmgMul=(r.dmgMul||1)*mul[0];r.defMul=(r.defMul||1)*mul[1];
 evolve(r,{});r.lv=2;r.lvSP=form;r.lvTint=0;r.lvTop=false;r.evManual=true;
 r.name=colPreset.base;r.base=colPreset.base;r.bio=colPreset.bio;
}
const poses={guard:'guardia guardia2 entrata camminata camminata1 camminata2 caricapugno caricacalcio caricamentoLancio caricamentoSpeciale super1',portrait:'ritratto',punch:'pugno rovescio',kick:'calcio',crouch:'accovacciato rialzo pugnobasso',sweep:'sgambetto',air:'salto attaccoaereo',rise:'montante',grab:'presa',block:'parata paratabassa',hit:'colpito colpitobasso stordito sconfitta',down:'aterra ko',win:'vittoria vittoria2 provocazione',ranged:'lancio',special:'speciale sfondamento',super:'super2'};
function pack(e){const out={},ax={};for(const [file,names] of Object.entries(poses))for(const name of names.split(' ')){out[name]='img/gianconi/'+(e?'marble-':'base-')+file+'.png';ax[name]=.5;}
 for(let i=1;i<=4;i++){const k=(e?'marbleWalk':'baseWalk')+i;out[k]='img/gianconi/'+(e?'marble':'base')+'-walk-'+i+'.png';ax[k]=.5;}
 if(!e){out.specialeCalmo='img/gianconi/base-special-calm.png';ax.specialeCalmo=.5;}
 out.__ax=ax;return out;}
const marble=f=>f.def.lv>=2;
const footPhase=f=>Math.floor((f.t||0)/14)%4;
function groundStride(f){return is(f.def)&&marble(f)?[.83,.56,.83,.56][footPhase(f)]:1;}
function drawnWalk(f,sp){
 if(!is(f.def)||!f.onGround||f.guard||Math.abs(f.vx)<.05)return null;
 const stone=marble(f), phase=stone?footPhase(f):Math.floor((f.t||0)/8)%4;
 const seq=f.state==='walkb'?[4,3,2,1]:[1,2,3,4], im=sp[(stone?'marbleWalk':'baseWalk')+seq[phase]];
 return im?.complete&&im.naturalWidth?im:null;
}
const active=a=>a.f>a.m.s&&a.f<=a.m.s+a.m.a;
function evolve(d,f){Object.assign(d,{speed:(d.speed||4)*.67,jumpV:-12.5,quick:0,size:marbleSize,defMul:(d.defMul||1)*.79,dmgMul:(d.dmgMul||1)*1.12,hot:false,spName:'Schiacciata di marmo',special:'Schiacciata di marmo',rangedName:'Rotoli monumentali',upName:'Montante scolpito',lvCol:'transparent'});f.gianHits=0;f.burn=0;}
const timing={
 base:{punch:[4,4,9,8,100],kick:[6,4,11,10,116],cpunch:[4,4,8,7,90],sweep:[7,5,12,9,110],air:[6,5,13,11,110],throw:[6,3,18,12,80],rise:[6,5,15,13,110],ranged:[11,1,17,12,0],sbuff:[10,14,23,17,128],sup:[28,1,36,32,0]},
 marble:{punch:[8,5,14,13,139],kick:[11,5,17,16,155],cpunch:[8,5,13,11,130],sweep:[12,6,20,15,150],air:[12,6,22,17,150],throw:[10,4,24,19,108],rise:[13,6,23,20,150],ranged:[16,1,25,17,0],sbuff:[20,8,31,24,175],sup:[36,1,45,40,0]}};
function tune(f,type,m){const v=timing[marble(f)?'marble':'base'][type];if(!v)return;const [s,a,r,dmg,reach]=v;Object.assign(m,{s,a,r,dmg:marble(f)?dmg:Math.max(1,dmg-1),reach});if(type==='sbuff')Object.assign(m,{hy:-100,hh:145,kb:10,stun:30,heavy:1,knock:1});}
function begin(f,type,target,W){if(type==='sup')f.atk.gianTarget=Math.max(95,Math.min(W-95,target.x));}
function motion(f,a){if(a.type==='sbuff'){f.vx=marble(f)?0:active(a)?9.5*f.facing:0;return true;}if(a.type==='sup'){f.vx=0;return true;}return false;}
function received(f){if(!marble(f)&&f.hp>0)f.gianHits=(f.gianHits||0)+1;}
function resetRage(f){f.gianHits=0;f.burn=0;}
function melee(f,o,{hit,hurt,ov,P,blocking}){const a=f.atk;if(!a||['ranged','sup'].includes(a.type)||a.hit||!active(a)||['ko','down'].includes(o.state))return true;
const m=a.m;if(a.type==='throw'){if(Math.abs(o.x-f.x)>m.reach+16||!o.onGround||o.state==='hit')return true;a.hit=true;hit(f,o,m.dmg,8,30,{low:true,air:true,heavy:true,launch:true,drawnImpact:true,dirx:f.facing,y:o.y-100});impact(P,f,o.x,o.y-100);return true;}
const box={x0:f.facing>0?f.x-8:f.x-m.reach,x1:f.facing>0?f.x+m.reach:f.x+8,y0:f.y+(m.hy??-100)-(m.hh??120)/2,y1:f.y+(m.hy??-100)+(m.hh??120)/2};if(!ov(box,hurt(o)))return true;
a.hit=true;const opts={low:!!m.low,air:a.type==='air',heavy:!!m.heavy||a.chain===3,knock:!!m.knock,launch:a.chain===3,drawnImpact:true,dirx:f.facing,y:f.y+(m.hy??-100)};const guard=blocking(o,opts);hit(f,o,m.dmg,m.kb||4,m.stun||20,opts);a.landed=!guard&&o.state==='hit';impact(P,f,o.x,opts.y);return true;}
function ranged(f,P){const salvo={hit:false};const evolved=marble(f);for(let n=0;n<3;n++)P.push({gian:true,kind:'gianRoll',o:f,dir:f.facing,x:f.x+f.facing*(52-n*36),y:f.y-110+(n%2)*12,vx:f.facing*(evolved?7.5:9.5),age:0,delay:n*3,life:80,dmg:evolved?17:12,salvo});}
function superMove(f,o,{P,GROUND}){P.push({gian:true,kind:'gianSuper',o:f,dir:f.facing,x:f.atk.gianTarget,y:GROUND-520,ground:GROUND,age:0,life:110,dmg:marble(f)?40:32,vy:0,marble:marble(f)});}
function impact(P,f,x,y){P.push({gian:true,kind:'gianImpact',o:f,x,y,age:0,life:14,marble:marble(f)});}
function stepProjectile(p,o,{hit,hurt,ov,underground,GROUND,W,P,G}){if(!p.gian)return false;p.age++;if(--p.life<=0){p.dead=true;return true;}if(p.kind==='gianImpact'||p.spent)return true;if(p.kind==='gianRoll'){if(p.age<=p.delay)return true;p.x+=p.vx;if(p.x<-100||p.x>W+100){p.dead=true;return true;}if(p.salvo.hit){p.dead=true;return true;}}else if(p.age>20){p.vy+=.72;p.y+=p.vy;}
const giant=p.kind==='gianSuper';const box=giant?{x0:p.x-100,x1:p.x+100,y0:p.y-90,y1:p.y+90}:{x0:p.x-23,x1:p.x+23,y0:p.y-22,y1:p.y+22};const landed=giant&&p.y>=GROUND-85;
if(!['ko','down'].includes(o.state)&&!o.motoSwallowed&&!o.motoGhost&&!underground(o)&&ov(box,hurt(o))&&(!giant||p.age>20)){hit(p.o,o,p.dmg,giant?12:4,giant?38:20,{proj:true,sup:giant,heavy:giant,knock:giant,drawnImpact:true,dirx:p.dir,y:p.y});if(p.salvo)p.salvo.hit=true;p.spent=true;p.life=13;impact(P,p.o,o.x,p.y);if(giant)G.shake=Math.max(G.shake||0,15);}
if(landed&&!p.spent){p.y=GROUND-85;p.spent=true;p.life=13;impact(P,p.o,p.x,GROUND-30);}return true;}
const assets=['roll','giant-roll','fire-hair','fire-trail','stone-impact','impact','sunnyday','target'];const art={};if(root.Image)for(const name of assets){let im=new root.Image();im.src='img/gianconi/'+name+'.png';art[name]=im;}
function image(g,name,x,y,w,h,dir=1,opacity=1){const im=art[name];if(!im?.complete||!im.naturalWidth)return;g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=opacity;g.translate(x,y);g.scale(dir,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
function drawProjectile(g,p){if(!p.gian)return false;if(p.kind==='gianImpact'){image(g,p.marble?'stone-impact':'impact',p.x,p.y,95,95,1,p.life/14);return true;}if(p.kind==='gianRoll'){if(p.age>p.delay)image(g,'roll',p.x,p.y,52,48,p.dir,p.spent?p.life/13:1);return true;}if(p.age<=20)image(g,'target',p.x,p.ground-8,205,20);image(g,'giant-roll',p.x,p.y,240,190,1,p.spent?p.life/13:1);if(p.age<50)image(g,'sunnyday',p.x,100,285,70);return true;}
// Coordinate della sommità dei ricci sulle singole pose base (pixel dello sprite).
const crowns={
 guard:[81,32],block:[74,36],crouch:[84,54],air:[87,48],grab:[72,33],
 hit:[48,32],kick:[60,29],punch:[72,32],ranged:[75,39],rise:[64,35],
 super:[77,46],sweep:[55,54],
 'walk-1':[78,32],'walk-2':[75,34],'walk-3':[77,32],'walk-4':[77,34]
};
function hairRage(f){return f.def.spriteKey===key&&!marble(f)&&(f.gianHits||0)>=5&&(f.hp??1)>0&&!['ko','down','win'].includes(f.state);}
function drawHair(g,f,im,x0,y0,S){
 if(!hairRage(f))return;
 const pose=/(?:^|\/)gianconi\/base-([\w-]+)\.png(?:[?#].*)?$/.exec(im.src||'')?.[1];
 // Carica dell'ariete: l'effetto già disegnato nella posa è separato dalla rabbia.
 const crown=crowns[pose], flame=art['fire-hair'];
 if(!crown||!flame?.complete||!flame.naturalWidth)return;
 const beat=[0,1,3,1][Math.floor((f.t||0)/5)%4];
 const w=38+beat,h=31+beat,foot=crown[1]+12;
 // Usa solo le lingue alte della tavola disegnata, non la sagoma intera dei
 // capelli. La base resta fissa sui ricci mentre cambia solo la punta.
 g.save();g.filter='none';g.imageSmoothingEnabled=false;
 const left=crown[0]-w/2-2;
 g.drawImage(flame,0,0,flame.naturalWidth,120,x0+left*S,y0+(foot-h)*S,w*S,h*S);
 g.restore();
}
function drawAssist(g,f,x,y,sc){if(marble(f)||['ko','down'].includes(f.state))return;const charging=f.atk?.type==='sbuff';if(charging&&hairRage(f)&&active(f.atk))image(g,'fire-trail',x-f.facing*55*sc,y-108*sc,120*sc,80*sc,f.facing);}
function pose(f,sp){const a=f.atk;if(!a)return null;if(a.f<=a.m.s)return sp.guardia;
 if(a.type==='sbuff'&&!marble(f)&&!hairRage(f))return sp.specialeCalmo?.complete&&sp.specialeCalmo.naturalWidth?sp.specialeCalmo:(sp.salto||sp.guardia);
 return ({punch:sp.pugno,kick:sp.calcio,cpunch:sp.pugnobasso,sweep:sp.sgambetto,air:sp.attaccoaereo,throw:sp.presa,rise:sp.montante,ranged:sp.lancio,sbuff:sp.speciale,sup:sp.super2})[a.type];}
root.Gianconi={key,colKey,colPreset,is,finishColosso,baseSize,marbleSize,groundStride,drawnWalk,form,stats,moves,preset,poses,assets,pack,marble,evolve,tune,begin,motion,received,resetRage,melee,ranged,superMove,stepProjectile,drawProjectile,drawHair,drawAssist,pose};
})(typeof window==='undefined'?globalThis:window);
