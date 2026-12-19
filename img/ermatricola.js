/* ER MATRICOLA — motore di combattimento, illustrazioni raster originali. */
(function(root){
'use strict';
const key='ermatricola', form='ermatricola_dorato', arena='viterbo', baseSize=.95;
const dir='img/ermatricola/';
const stats={forza:6,resistenza:6,velocita:7,agilita:5};
const moves={ranged:'matricolaTrattato',sp:'sbuff',rName:'Lancio del Trattato',sName:"Procedura d'infrazione",uName:'Montante di Lussemburgo',supName:'CODDISSE',rage:1};
const evolvedMoves={rangedKind:'matricolaImpulso',proj:'matricolaImpulso',rangedName:'Impulso azzurro',spType:'sbuff',spName:'Scatto sovrano',special:'Scatto sovrano',upName:'Ascesa dorata',superName:'CIUCCIAME LE PALLE'};
const story=['A lezione tutti ascoltano. Perfino i trattati dell’Unione tremano quando qualcuno disturba.', 'Basta una raffica di colpi: la pazienza finisce, i capelli prendono fuoco.', 'Il professore ritorna a Viterbo con la coppa e un’energia dorata. L’esame? Rimandato.'];
const preset={base:'ER MATRICOLA',kind:'suit',group:'Giuristi',size:baseSize,spriteKey:key,suit:'#262438',legs:'#242333',skin:'#e6ab83',hair:'#392824',top:'#a6cfe7',tie:'#bd2522',shoes:'#17161b',accent:'#eaa52e',proj:moves.ranged,special:moves.sName,superName:moves.supName,bio:'Il professore di diritto UE e internazionale è apparentemente mite. Quando gli studenti lo fanno arrabbiare, la lezione diventa un duello. CODDISSE! Nella forma dorata tira fuori un carattere terribile.'};
const is=d=>d?.spriteKey===key;
const evo=f=>f?.def?.lv>=2;
const common={guardia:'guardia',guardia2:'guardia2',entrata:'entrata',camminata:'camminata1',camminata1:'camminata1',camminata2:'camminata2',pugno:'pugno',rovescio:'pugno',calcio:'calcio',sgambetto:'sgambetto',salto:'salto',presa:'presa',montante:'montante',parata:'parata',paratabassa:'paratabassa',accovacciato:'accovacciato',colpito:'colpito',colpitobasso:'colpito',ko:'ko',rialzo:'rialzo',vittoria:'vittoria',lancio:'lancio'};
const baseMap={...common,pugnobasso:'pugnobasso',attaccoaereo:'salto',caricapugno:'caricapugno',caricacalcio:'caricacalcio',stordito:'stordito',stordita:'stordito',stordito2:'stordito2',sconfitta:'sconfitta',rovescio:'rovescio',pugno2:'pugno2',calcio2:'calcio2',arringa2:'arringa2',aterra:'aterra',vittoria2:'vittoria2',tifo:'tifo',provocazione:'provocazione',caricamentoLancio:'caricalancio',caricamentoSpeciale:'arringa',speciale:'arringa',sfondamento:'arringa',super1:'urlo',super2:'blasfemia',blasfemia:'blasfemia',blasfemia2:'blasfemia2',rabbia:'rabbia',lancio2:'lancio2'};
const evoMap={...common,pugnobasso:'pugno_basso',attaccoaereo:'attacco_aereo',caricapugno:'caricapugno',caricacalcio:'caricacalcio',stordito:'stordito',stordita:'stordito',stordito2:'stordito2',sconfitta:'sconfitta',aterra:'aterra',vittoria2:'vittoria2',tifo:'tifo',provocazione:'provocazione',rovescio:'rovescio',pugno2:'pugno2',calcio2:'calcio2',colpitobasso:'colpitobasso',rialzo2:'rialzo2',caricamentoLancio:'caricalancio',lancio2:'lancio2',caricamentoSpeciale:'caricaspeciale',speciale:'special1',special2:'special2',sfondamento:'special1',super1:'caricasuper',super2:'super1',super3:'super2',trasformazione:'trasformazione'};
const anchors={base:{pugno:.35,rovescio:.35,calcio:.37,pugnobasso:.37,sgambetto:.28,presa:.38,lancio:.35,lancio2:.38,speciale:.37,sfondamento:.37,caricamentoLancio:.48,attaccoaereo:.43,super2:.48,blasfemia:.48,blasfemia2:.36},evo:{pugno:.34,rovescio:.34,calcio:.34,pugnobasso:.35,sgambetto:.28,presa:.35,attaccoaereo:.38,lancio:.34,speciale:.34,sfondamento:.34,caricamentoLancio:.43,super2:.38}};
function pack(e){const tag=e?'evo':'base',out={},ax={};for(const [pose,file] of Object.entries(e?evoMap:baseMap)){out[pose]=dir+tag+'/'+file+'.png';ax[pose]=anchors[tag][pose]??.5;}out.ritratto=dir+tag+'-portrait.png';ax.ritratto=.5;out.__ax=ax;return out;}
function evolve(d,f){Object.assign(d,evolvedMoves,{superRage:false,temper:false,hot:false,size:baseSize,lvCol:'#ffc833',accent:'#ffc833'}); resetRage(f);}
const RAGE_GAP=180,RAGE_HITS=5;
function resetRage(f){if(f){f.matHits=0;f.matRage=false;f.matLastHit=-999;f.matRageBursts=0;}}
function updateRage(f,frame){
 if(!f)return false;
 if(evo(f)||f.hp<=0||f.state==='ko'){resetRage(f);return false;}
 return !!f.matRage;
}
function formTransition(f,P){
 resetRage(f);f.matSpeech=null;
 for(let i=P.length-1;i>=0;i--)if(P[i].mat&&P[i].o===f&&P[i].kind==='cue'&&P[i].art?.startsWith('quote-'))P.splice(i,1);
}
function received(f,frame,P,SFX){if(evo(f)||f.hp<=0)return;const now=Number.isFinite(frame)?frame:f.t||0;
 updateRage(f,now);
 if(!f.matRage&&now-(f.matLastHit??-999)>RAGE_GAP)f.matHits=0;
 f.matLastHit=now;f.matHits=(f.matHits||0)+1;
 if(!f.matRage&&f.matHits>=RAGE_HITS){f.matRage=true;f.matRageBursts=(f.matRageBursts||0)+1;
   if(P)cue(P,f,'quote-ccitua',Math.max(150,Math.min(810,f.x)),f.y-243,48,237,108);
   SFX?.rage?.();SFX?.matVoice?.("'CCI TUA!");}
}
const active=a=>a.f>a.m.s&&a.f<=a.m.s+a.m.a;
// The trophy room uses baseSize directly; the world renderer also compensates hair/trim.
function renderScale(f){return (.99/baseSize)*(evo(f)?1.09:.925);}
function tune(f,type,m){const e=evo(f);const timings={punch:[5,4,9,7,90],cpunch:[5,4,10,6,85],kick:[7,4,12,9,105],sweep:[7,5,14,8,105],air:[6,5,12,9,105],rise:[6,7,13,10,101],throw:[7,3,20,11,82],ranged:[11,1,18,8,0],sbuff:[11,12,23,11,113],sup:e?[30,1,35,29,0]:[18,44,16,24,0]};
const p=timings[type];if(!p)return;const [s,a,r,dmg,reach]=p;Object.assign(m,{s,a,r,dmg,reach});
if(type==='sbuff')Object.assign(m,{hy:-101,hh:133,kb:8,stun:25,heavy:1,knock:0});
if(type==='rise')Object.assign(m,{hy:-126,hh:139,kb:8,stun:26,heavy:1});}
function pose(f,sp){const a=f.atk;if(!a)return null;const t=a.f-a.m.s;
 if(a.type==='sup'){if(t<=0)return sp.super1;if(evo(f))return t<=6?sp.super2:t<=16?sp.super3:sp.guardia2;return t<=a.m.a?((a.f/5|0)%2?sp.blasfemia2:sp.blasfemia)||sp.super2:sp.guardia2;}
 if(a.type==='ranged')return t<=0?sp.caricamentoLancio:t<=7?((t/3|0)%2?sp.lancio2||sp.lancio:sp.lancio):sp.guardia2;
 if(a.type==='sbuff')return t<=0?sp.caricamentoSpeciale:t<=a.m.a?((t%10)<5?sp.speciale:sp.special2||sp.arringa2||sp.speciale):sp.guardia2;
 if(t<=0)return a.type==='punch'?sp.caricapugno:a.type==='kick'?sp.caricacalcio:a.type==='cpunch'||a.type==='sweep'?sp.accovacciato:a.type==='air'||a.type==='rise'?sp.salto:sp.guardia2;
 if(t>a.m.a){if(a.type==='air'||a.type==='rise')return f.onGround?sp.guardia2:sp.salto;if(a.type==='throw'&&t<=a.m.a+4)return sp.rovescio||sp.presa;return ['cpunch','sweep'].includes(a.type)?sp.accovacciato:sp.guardia2;}
 return ({punch:t>2?sp.pugno2||sp.pugno:sp.pugno,cpunch:sp.pugnobasso,kick:t>2?sp.calcio2||sp.calcio:sp.calcio,sweep:sp.sgambetto,air:sp.attaccoaereo,rise:sp.montante,throw:sp.presa})[a.type]||sp.guardia;}
function motion(f,a,o,P,G,SFX){if(a.type==='sup'){f.vx=0;const e=evo(f);if(a.f===2){cue(P,f,e?'quote-palle':'quote-coddisse',Math.max(155,Math.min(805,f.x)),f.y-252,54,300,120);SFX?.matVoice?.(e?'CIUCCIAME LE PALLE!':'CODDISSE!');}
if(!e&&a.f>a.m.s&&a.f<=a.m.s+a.m.a&&(a.f-a.m.s)%7===1&&a.n<6){cuss(f,P,a.n++);SFX?.bla?.();G.shake=Math.max(G.shake||0,5);if(a.n===1){SFX?.rage?.();cue(P,f,'quote-scroto',Math.max(155,Math.min(805,f.x+f.facing*85)),f.y-186,31,255,109);}}return true;}
if(a.type==='sbuff'){f.vx=active(a)?(evo(f)?8.4:5.5)*f.facing:0;return true;}return false;}
function superMove(f,o,P,G,SFX){if(!evo(f))return; if(P.some(p=>p.mat&&p.kind==='sphere'&&p.o===f&&!p.noHit))return;
  P.push({mat:true,kind:'sphere',formEvo:true,o:f,x:f.x+f.facing*72,y:f.y-107,vx:f.facing*10.8,dir:f.facing,life:100,age:0,dmg:29});G.shake=Math.max(G.shake||0,15);G.excite=1;SFX?.heavy?.();}
function ranged(f,P,SFX){if(P.some(p=>p.mat&&p.o===f&&['book','energy'].includes(p.kind)))return;
const e=evo(f);P.push({mat:true,kind:e?'energy':'book',formEvo:e,o:f,x:f.x+f.facing*53,y:f.y-113,vx:f.facing*(e?11.2:9.6),dir:f.facing,age:0,life:100,dmg:e?9:8});
SFX?.proj?.();}
function cue(P,f,art,x,y,life,w,h,opts={}){if(art.startsWith('quote-')){f.matSpeech=null;for(let i=P.length-1;i>=0;i--){if(P[i].mat&&P[i].o===f&&P[i].kind==='cue'&&P[i].art?.startsWith('quote-'))P.splice(i,1);}}P.push({mat:true,kind:'cue',o:f,art,x,y,life,maxLife:life,age:0,w,h,dir:1,noHit:true,...opts});}
function cuss(f,P,i){P.push({mat:true,kind:'cuss',formEvo:false,o:f,x:f.x+f.facing*64,y:f.y-135+[0,-22,15,-9,10,-4][i],vx:f.facing*(i===5?9:8),dir:f.facing,age:0,life:80,dmg:i===5?6.5:3.3,big:i===5});}
function impact(P,f,x,y,giant=false,blocked=false,launchEvo=evo(f)){
 const e=launchEvo;
 if(giant){cue(P,f,'evo_super_impatto1',x,y,28,320,320,{frames:['evo_super_impatto1','evo_super_impatto2'],period:5});if(blocked)cue(P,f,'evo_parata',x,y,16,136,135);return;}
 cue(P,f,blocked?(e?'evo_parata':'parata'):(e?'evo_impatto':'giuridico_impatto'),x,y,18,124,120);
}
function landing(P,f){cue(P,f,evo(f)?'evo_atterraggio':'atterraggio',f.x,f.y-14,17,110,66);}
function melee(f,o,{hit,hurt,ov,P,blocking}){const a=f.atk;if(!a)return false;if(['ranged','sup'].includes(a.type)||a.hit||!active(a)||['ko','down'].includes(o.state))return true;
const m=a.m;if(a.type==='throw'){if(Math.abs(o.x-f.x)>m.reach+12||!o.onGround||o.state==='hit')return true;a.hit=true;hit(f,o,m.dmg,8,30,{low:true,air:true,heavy:true,launch:true,drawnImpact:true,dirx:f.facing,y:o.y-100});impact(P,f,o.x,o.y-100);return true;}
const box={x0:f.facing>0?f.x-5:f.x-m.reach,x1:f.facing>0?f.x+m.reach:f.x+5,y0:f.y+(m.hy??-100)-(m.hh??115)/2,y1:f.y+(m.hy??-100)+(m.hh??115)/2};if(!ov(box,hurt(o)))return true;
a.hit=true;const opts={low:!!m.low,air:a.type==='air',heavy:!!m.heavy||a.chain===3,knock:!!m.knock||(a.type==='air'&&!o.onGround),launch:a.chain===3,drawnImpact:true,dirx:f.facing,y:f.y+(m.hy??-100)};
const guarded=blocking(o,opts);hit(f,o,m.dmg,m.kb||5,m.stun||18,opts);a.landed=!guarded&&o.state==='hit';impact(P,f,o.x,opts.y,false,guarded);return true;}
function radius(p){return p.kind==='sphere'?Math.min(91,44+p.age*3.25):p.kind==='cuss'?(p.big?33:22):p.kind==='energy'?27:24;}
function stepProjectile(p,o,{hit,hurt,ov,underground,W,P,G,blocking}){if(!p.mat)return false;p.age++;if(--p.life<=0){p.dead=true;return true;}if(p.kind==='cue'||p.hitVisual)return true;
const last=p.x;p.x+=p.vx;const r=radius(p);if(p.x<-(r+80)||p.x>W+r+80){p.dead=true;return true;}
if(!o||['ko','down'].includes(o.state)||o.motoSwallowed||o.motoGhost||(underground&&underground(o)))return true;
const box={x0:Math.min(last,p.x)-r,x1:Math.max(last,p.x)+r,y0:p.y-r*.87,y1:p.y+r*.87};
if(!ov(box,hurt(o)))return true;
const big=p.kind==='sphere',cuss=p.kind==='cuss';
const opts={proj:true,sup:big||cuss,breath:cuss,heavy:big||p.big,knock:big,launch:big||p.big,drawnImpact:true,dirx:p.dir,y:p.y};
const guarded=blocking?.(o,opts);hit(p.o,o,p.dmg,big?11:p.big?8:4,big?40:p.big?31:20,opts);impact(P,p.o,o.x,p.y,big,guarded,p.formEvo??evo(p.o));if(big){p.noHit=true;p.hitVisual=true;p.life=8;p.vx=0;}else p.dead=true;G.shake=Math.max(G.shake||0,big?15:4);return true;}
const art={};if(root.Image)for(const name of ['libro1','libro2','libro3','impatto','onda','capelli_fuoco','fogli','urlo_onda','evo_sfera','evo_scia','evo_aura','evo_impatto','atterraggio','parata','stordimento','ombra','evo_atterraggio','evo_parata','evo_stordimento','evo_burst','giuridico_trattato','giuridico_infrazione','giuridico_montante','giuridico_impatto','urlo_onda2','scia_pugno','scia_calcio','scia_sgambetto','capelli_fuoco1','capelli_fuoco2','capelli_fuoco3','capelli_fuoco4','evo_scattoscia','evo_montante','evo_scia_pugno','evo_scia_calcio','evo_super_carica1','evo_super_carica2','evo_super_sfera1','evo_super_sfera2','evo_super_scia','evo_super_impatto1','evo_super_impatto2','evo_impulso','quote-scroto','quote-ccitua','quote-coddisse','quote-palle','story-1','story-2','story-3']){const im=new root.Image();im.src=dir+(/^(quote-|story-)/.test(name)?'':'fx/')+name+'.png';art[name]=im;}
function image(g,name,x,y,w,h,dir=1,opacity=1){const im=art[name];if(!im?.complete||!im.naturalWidth||opacity<=0)return;const k=Math.min(w/im.naturalWidth,h/im.naturalHeight);w=k*im.naturalWidth;h=k*im.naturalHeight;g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=Math.min(1,opacity);g.translate(x,y);g.scale(dir,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
// The collision radius is deliberately untouched. Visual aura/trail can extend beyond the core.
function visualDiameter(p){return Math.min(320,270+(p.age||0)*2.8);}
function drawProjectile(g,p){if(!p.mat)return false;if(p.kind==='cue'){
 const name=p.frames?.length?p.frames[Math.floor(p.age/(p.period||5))%p.frames.length]:p.art;
 const fade=p.life<8?p.life/8:1;image(g,name,p.x,p.y,p.w,p.h,p.dir,fade);return true;}
 if(p.kind==='sphere'){
   const d=visualDiameter(p),alpha=p.hitVisual?Math.min(1,p.life/4):1;
   image(g,'evo_super_scia',p.x-p.dir*d*.64,p.y,d*1.04,d*.75,p.dir,.8*alpha);
   image(g,((p.age/4|0)%2)?'evo_super_sfera2':'evo_super_sfera1',p.x,p.y,d,d,p.dir,alpha);
 }else if(p.kind==='energy'){
   image(g,'evo_scia',p.x-p.dir*48,p.y,142,89,p.dir,.74);
   image(g,'evo_impulso',p.x,p.y,105,105,p.dir);
 }else if(p.kind==='cuss'){
   image(g,'onda',p.x-p.dir*34,p.y,p.big?145:107,p.big?92:72,p.dir,.53);
   image(g,((p.age/4|0)%2)?'urlo_onda2':'urlo_onda',p.x,p.y,p.big?145:113,p.big?130:100,p.dir);
 }else{
   image(g,'giuridico_trattato',p.x-p.dir*31,p.y,148,104,p.dir,.73);
   image(g,'libro'+(1+((p.age/4|0)%3)),p.x,p.y,91,91,p.dir);
 }return true;}
const crowns={"accovacciato":[45,0,26,false],"arringa":[47,0,27,false],"arringa2":[40,0,24,false],"aterra":[14,2,25,true],"blasfemia":[48,0,28,false],"blasfemia2":[78,0,28,false],"calcio":[28,0,28,false],"calcio2":[21,0,27,false],"camminata1":[41,0,27,false],"camminata2":[43,0,27,false],"caricacalcio":[23,0,26,false],"caricalancio":[39,24,25,false],"caricapugno":[49,0,25,false],"colpito":[13,1,24,false],"entrata":[20,0,26,false],"guardia":[40,0,28,false],"guardia2":[38,0,26,false],"ko":[14,1,25,true],"lancio":[52,0,27,false],"lancio2":[61,0,28,false],"montante":[43,9,26,false],"parata":[45,0,27,false],"paratabassa":[40,0,26,false],"presa":[57,0,28,false],"provocazione":[26,0,27,false],"pugno":[51,0,27,false],"pugno2":[61,0,28,false],"pugnobasso":[49,0,29,false],"rabbia":[40,12,27,true],"rialzo":[64,0,28,false],"rovescio":[44,0,27,false],"salto":[39,0,28,false],"sconfitta":[40,0,26,true],"sgambetto":[40,0,28,false],"stordito":[52,11,28,false],"stordito2":[49,17,26,false],"tifo":[31,10,25,false],"urlo":[54,0,28,false],"vittoria":[34,11,25,true],"vittoria2":[31,0,26,true]};
function drawHair(g,f,im,x0,y0,S){
 if(!f.matRage||evo(f)||['ko','win'].includes(f.state))return;
 const pose=/(?:^|\/)base\/([^/?#]+)\.png(?:[?#].*)?$/.exec(im.src||'')?.[1],a=crowns[pose];
 if(!a||a[3])return;
 const frame=[1,2,3,4,3,2][Math.floor((f.t||0)/4)%6],flame=art['capelli_fuoco'+frame];
 if(!flame?.complete||!flame.naturalWidth)return;
 const w=(pose==='caricalancio'?58:a[2]*1.54)*S,h=w*flame.naturalHeight/flame.naturalWidth,bottom=y0+(a[1]+11)*S;
 g.save();g.imageSmoothingEnabled=false;g.drawImage(flame,x0+a[0]*S-w/2,bottom-h,w,h);g.restore();
}
function drawAssist(g,f,x,y,sc,frame){const alive=!['ko','down'].includes(f.state),e=evo(f),a=f.atk;
 if(e&&alive){const since=frame-(f._evoT??-999),pulse=.95+.05*Math.sin((frame||0)*.19),big=since>=0&&since<48;const size=big?1.35-.35*Math.max(0,since)/48:1;image(g,'evo_aura',x,y-104*sc,260*sc*pulse*size,266*sc*size,1,big?.87:.60);if(big&&since<20)image(g,'evo_burst',x,y-100*sc,190*sc,220*sc,1,.65*(1-since/20));}
 if(f.dizzy&&f.stun>0)image(g,e?'evo_stordimento':'stordimento',x,y-(e?220:190)*sc,94*sc,58*sc,1,.9);
 if(!a)return;
 const dir=f.facing||1,t=a.f-a.m.s,q=Math.max(0,Math.min(1,a.f/a.m.s)),on=t>0&&t<=a.m.a;
 const fx=(name,dx,dy,w,h,alpha=1)=>image(g,name,x+dir*dx*sc,y+dy*sc,w*sc,h*sc,dir,alpha);
 if(a.type==='sup'){
    if(e&&t<=0){
      const size=55+130*q,sel=((a.f/5|0)%2)?'evo_super_carica2':'evo_super_carica1';
      fx(sel,88,-112,size,size,1);
      fx('evo_burst',52,-98,140+100*q,160+90*q,.40+.22*q);
    }else if(e&&t>0&&t<=9){fx('evo_super_scia',84,-107,266,180,.55*(1-t/10));}
    else if(!e&&t<=a.m.a&&t>=-5){fx((a.f/4|0)%2?'urlo_onda2':'urlo_onda',72,-134,146,122,.8);}
    return;
 }
 if(a.type==='ranged'){
    if(t<=0&&q>.38)fx(e?'evo_impulso':'giuridico_trattato',60,-121,82+24*q,82+18*q,.82);
    else if(t>0&&t<=5)fx(e?'evo_scia':'giuridico_trattato',62,-110,150,106,.8*(1-t/7));
    return;
 }
 if(a.type==='sbuff'){
    if(on)fx(e?'evo_scattoscia':'giuridico_infrazione',e?-34:55,-100,e?292:220,e?165:145,.95);
    else if(t<=0&&q>.46)fx(e?'evo_burst':'fogli',35,-110,108,116,.58*q);
    return;
 }
 if(a.type==='rise'&&t>=0&&t<=a.m.a+5){fx(e?'evo_montante':'giuridico_montante',26,-117,170,230,t>a.m.a?.65:.93);return;}
 if(!on)return;
 const map={punch:[e?'evo_scia_pugno':'scia_pugno',55,-124,112,92],cpunch:[e?'evo_scia_pugno':'scia_pugno',50,-74,110,83],kick:[e?'evo_scia_calcio':'scia_calcio',55,-72,150,118],sweep:[e?'evo_scia_calcio':'scia_sgambetto',55,-20,145,85],air:[e?'evo_scia_calcio':'scia_calcio',55,-48,137,112],throw:[e?'evo_burst':'giuridico_impatto',42,-112,132,132]};
 const spec=map[a.type];if(spec)fx(...spec,.92);
}
function bodyPose(f,sp,meta={}){
 const st=f.state,a=f.atk,e=evo(f),t=f.t||0,loser=!!meta.loser;
 if(st==='ko')return f.onGround&&(f.koT||0)>6?(sp.aterra||sp.ko):sp.colpito;
 if(st==='down')return f.downT<12?(f.downT<6?sp.rialzo2||sp.rialzo:sp.rialzo):(sp.aterra||sp.ko);
 if(st==='hit')return f.dizzy||f.stun>24?((t/8|0)%2?sp.stordito2||sp.stordito:sp.stordito):(f.low?sp.colpitobasso||sp.colpito:sp.colpito);
 if(meta.phase==='intro'&&meta.phaseT<84)return sp.entrata;
 if(a)return pose(f,sp);
 if(st==='win')return (t/20|0)%3===1?sp.vittoria2||sp.vittoria:sp.vittoria;
 if(loser)return sp.sconfitta;
 if(e&&st==='idle'&&f._evoT!=null&&meta.frame-f._evoT>=0&&meta.frame-f._evoT<26)return sp.trasformazione;
 if(st==='cblock'||f.guard&&st==='crouch')return sp.paratabassa;
 if(st==='block'||f.guard)return sp.parata;
 if(st==='crouch')return sp.accovacciato;
 if(st==='jump'||(!f.onGround&&f.onGround!=null))return sp.salto;
 if(st==='walk'||st==='walkb')return (t/9|0)%2?sp.camminata2:sp.camminata1;
 if(f.tifoT>0)return sp.tifo;
 if(!e&&f.matRage&&st==='idle')return sp.rabbia;
 return (t/30|0)%2?sp.guardia2:sp.guardia;
}
function drawBody(g,f,ox,oy,sc,sp,meta={}){
 if(!sp?.guardia?.complete||!sp.guardia.width)return false;
 const e=evo(f),tag=dir+(e?'evo/':'base/'),guard=sp.guardia;
 // A stale or foreign pack must never show the professor in the evolved form.
 const source=im=>typeof im?.src==='string'&&im.src.includes(tag);
 if(!source(guard))return false;
 let im=bodyPose(f,sp,meta);
 if(!source(im)||!im.complete||!im.width)im=guard;
 if(!source(im)||!im.complete||!im.width)return false;
 const S=196/guard.height*sc*(f.def.size||baseSize)*renderScale(f);
 const x0=-im.width*S*(im.ax??.5),y0=-im.height*S;
 g.save();g.translate(ox,oy);g.scale(f.facing||1,1);g.imageSmoothingEnabled=false;
 drawHair(g,f,im,x0,y0,S);
 g.drawImage(im,x0,y0,im.width*S,im.height*S);
 g.restore();return true;
}
function drawShadow(g,f,x,y,scale=1,opacity=.56){image(g,'ombra',x,y,89*scale,16*scale,1,opacity);}
function quote(g,f,x,y,sc,frame){const q=f.matSpeech;if(q&&frame<=q.until)image(g,q.art,x,y-238*sc,245*sc,115*sc,1,Math.min(1,(q.until-frame)/10));}
function dialogue(f,text,frame){const u=String(text||'').toUpperCase().replace(/[^A-Z ]+/g,'').trim();const art=({'CIUCCIAME LO SCROTO':'quote-scroto','CCI TUA':'quote-ccitua','CODDISSE':'quote-coddisse','CIUCCIAME LE PALLE':'quote-palle'})[u];if(art)f.matSpeech={art,until:frame+72};}
function drawStory(g,n,x,y,w,h,opacity=1){image(g,'story-'+(n+1),x,y,w,h,1,opacity);}
root.ErMatricola={key,form,arena,baseSize,stats,moves,story,preset,is,evo,pack,evolve,resetRage,updateRage,formTransition,received,renderScale,tune,pose,motion,superMove,ranged,cue,melee,stepProjectile,drawProjectile,visualDiameter,drawHair,drawAssist,drawBody,bodyPose,drawShadow,impact,landing,dialogue,quote,drawStory};
})(typeof window==='undefined'?globalThis:window);
