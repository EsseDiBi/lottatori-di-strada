/* BEBO — original fighter module. Raster poses and effects; no remote assets. */
(function(root){
'use strict';
const key='bebo',form='bebo_mecha',arena='laguna',baseSize=1.01,evoSize=1.35;
const dir='img/bebo/';
const stats={forza:6,resistenza:5,velocita:7,agilita:6};
const moves={ranged:'beboCode',sp:'sfonda',rName:'Pacchetto dati',sName:'Overclock',uName:'Ctrl+Alt+Del',supName:'SPRITZ TSUNAMI'};
const evolvedMoves={rangedKind:'beboLaser',proj:'beboLaser',rangedName:'Raggio plasma',spType:'sfonda',spName:'Scatto a turbina',special:'Scatto a turbina',upName:'Montante a reazione',superName:'Pioggia di missili'};
const bio='Ingegnere informatico vicentino, appassionato di trekking e mecha. Amico di Marouges, Marghera, Nicozago e Carolluz. Con la Beba (SONICAID) fa coppia fuori dal ring. Quando il codice si rompe, lo ripara con uno Spritz; quando si arrabbia, pilota MECHA BEBO.';
const preset={base:'BEBO',group:'Amici veneti',kind:'tshirt',size:baseSize,spriteKey:key,suit:'#24212b',top:'#24212b',legs:'#cbb48d',shoes:'#27232e',skin:'#e6ab83',hair:'#392824',accent:'#ff8a28',proj:moves.ranged,special:moves.sName,superName:moves.supName,bio};
const quotes={intro:['Dai, ndémo!','Xe tutto un bug!','Ciapa qua!','Prima compilo, dopo spritz.'],win:['Fato. Adesso un spritz!','Build riuscita!','Desso ndémo in montagna.'],lose:['Ostrega, me toca rifar el codice.','Errore di sistema. Rivincita!','Beba, serve un caffè.']};
const friends={
 marouges:{intro:['Marouges, niente bug in sala parto.'],win:['Dopo il turno, giro de spritz.'],lose:['Va ben, te offro mi.']},
 marghera:{intro:['Marghera, a Venexia se gioca in casa!'],win:['Ciapa, un altro spritz!'],lose:['Ostrega, conosci ogni calle.']},
 nicozago:{intro:['Nico, el conto lo fa il mio algoritmo.'],win:['Saldo aggiornato, direttore.'],lose:['Dài, errore contabile.']},
 carolluz:{intro:['Carolluz, il regolamento l’ho compilato.'],win:['Tutto in regola: il log lo conferma.'],lose:['Va ben. Bug nel regolamento!']}
};
const replyFriends={
 marouges:{intro:['Bebo, per favore, niente aggiornamenti alle tre di notte.'],win:['Problema risolto, ingegnere.'],lose:['È colpa del tuo robot.']},
 marghera:{intro:['Bebo! Rrrespira, poi si brinda.'],win:['La laguna è mia, collega di spritz.'],lose:['Va bene, stavolta offro io.']},
 nicozago:{intro:['Bebo, mi spiega questo codice?'],win:['Il conto torna.'],lose:['Chiamo l’assistenza informatica.']},
 carolluz:{intro:['Bebo, hai letto il regolamento prima di compilare?'],win:['Tutto secondo protocollo.'],lose:['Mi aggiorni il protocollo, per favore.']}
};
const story=['Sui sentieri veneti BEBO studia ogni salita come un algoritmo. «Dai, ndémo!»','A tarda notte compila il suo progetto più nerd: MECHA BEBO. Nessun bug sopravvive.','A Venezia festeggia con Marouges, Marghera, Nicozago e Carolluz. Manda alla Beba una foto: «Fato!»'];
const is=d=>d?.spriteKey===key,evo=f=>!!(f?.def?.lvSP===form||f?.def?.lv>=2);
const poses=['guardia','avanti','indietro','accucciato','salto','caduta','pugno','forte','calcio','spazzata','parata','colpito','presa','dash','lancio','tastiera','super','carica','vittoria','vittoria2','ko','rialzo','taunt','trasformazione','pugnobasso','montante'];
const aliases={guardia2:'guardia',camminata:'avanti',camminata1:'avanti',camminata2:'indietro',accovacciato:'accucciato',paratabassa:'accucciato',rovescio:'forte',sgambetto:'spazzata',attaccoaereo:'calcio',caricapugno:'carica',caricacalcio:'guardia',caricamentoLancio:'tastiera',lancio2:'lancio',caricamentoSpeciale:'tastiera',speciale:'dash',sfondamento:'dash',turbo:'dash',super1:'carica',super2:'super',stordito:'colpito',stordita:'colpito',colpitobasso:'colpito',aterra:'ko',volo:'caduta',svenuto0:'ko',sconfitta:'colpito',provocazione:'taunt',entrata:'taunt',esulta1:'vittoria',esulta2:'vittoria2',tifo:'vittoria'};
/* METRICS: generated from verified raster bounds after atlas slicing. */
const metrics={base:{w:240,h:220,baseline:220,guardHeight:161},evo:{w:280,h:260,baseline:260,guardHeight:198}};
function pack(e){const tag=e?'evo':'base',out={},ax={};for(const p of poses){out[p]=dir+tag+'/'+p+'.png';ax[p]=.5;}for(const [p,n] of Object.entries(aliases)){out[p]=out[n];ax[p]=.5;}out.ritratto=dir+tag+'-portrait.png';out.__ax=ax;return out;}
const ready=sp=>!!sp&&poses.every(p=>sp[p]?.complete&&sp[p].naturalWidth>1);
function evolve(d){Object.assign(d,evolvedMoves,{size:evoSize,accent:'#ff8a28',lvCol:'#ff8a28',lvTint:0,hot:false,superRage:false,armor:false,speed:Math.max(3.55,d.speed*.89)});}
const active=a=>a.f>a.m.s&&a.f<=a.m.s+a.m.a;
function tune(f,type,m){
 const e=evo(f),t={punch:e?[7,4,12,8,105]:[4,4,9,6,80],kick:e?[11,5,16,10,122]:[7,5,13,8,102],cpunch:e?[6,4,10,6,90]:[4,4,8,5,77],sweep:e?[9,5,18,9,120]:[6,5,17,7,108],air:e?[6,10,8,8,108]:[4,12,5,7,90],rise:e?[6,11,8,11,102]:[4,12,4,10,85],throw:[5,1,22,10,75],ranged:e?[15,1,24,9,0]:[13,1,20,8,0],sfonda:e?[11,10,23,11,116]:[10,12,18,10,99],sup:e?[40,46,40,18,0]:[26,1,40,22,0]}[type];
 if(!t)return;
 const [s,a,r,dmg,reach]=t;Object.assign(m,{s,a,r,dmg,reach});
 if(e&&['punch','kick','cpunch','air','sweep','sfonda','rise'].includes(type)){m.hy*=1.24;m.hh*=1.12;}
 if(type==='sfonda')Object.assign(m,{hy:-101,hh:124,kb:8,stun:25,knock:1,heavy:1});
 if(type==='rise')Object.assign(m,{hy:-140,hh:136,kb:7,stun:27,heavy:1,knock:1});
}
function motion(f,a,o,P,G,SFX,{W,H,GROUND,floatText,mmiLaunch,MMI}){
 if(a.type==='sfonda'){
   f.vx=active(a)?(evo(f)?8.1:7.8)*f.facing:0;
   if(a.f===a.m.s)cue(P,f,evo(f)?'turbo':'overclock',Math.max(125,Math.min(W-125,f.x)),Math.max(88,f.y-240),38);
   return true;
 }
 if(a.type!=='sup')return false;
 f.vx=0;
 if(evo(f)){
   if(a.f===a.m.s){
     cue(P,f,'missili',W/2,120,50);
     G.shake=Math.max(G.shake||0,18);G.flashW=Math.max(G.flashW||0,6);
   }
   if(!a.ms)a.ms={hits:0,last:-99,n:0};
   if(a.f>a.m.s&&a.f<=a.m.s+MMI.fire&&(a.f-a.m.s)%MMI.every===0)mmiLaunch(f,a);
 }else if(a.f===a.m.s){
   if(!P.some(p=>p.bebo&&p.kind==='spritzTsunami'&&p.o===f&&!p.noHit)){
     P.push({bebo:true,kind:'spritzTsunami',o:f,x:f.x+f.facing*35,originX:f.x,y:H/2,vx:f.facing*12,dir:f.facing,age:0,life:110,dmg:22});
     cue(P,f,'spritz',W/2,120,55);
     G.shake=Math.max(G.shake||0,17);G.excite=1;SFX.proj();
   }
 }
 return true;
}
function ranged(f,P,SFX){if(P.some(p=>p.bebo&&p.o===f&&!p.noHit))return;
 const e=evo(f);P.push({bebo:true,kind:e?'beboLaser':'beboCode',o:f,x:f.x+f.facing*(e?69:48),y:f.y-(e?153:118),vx:f.facing*(e?12:10),dir:f.facing,dmg:e?9:8,age:0,life:100});SFX.proj();}
function stepProjectile(p,o,{hit,hurt,ov,underground,W,H,G,P,blocking,floatText}){
 if(!p.bebo)return false;
 if(p.dead||G.phase!=='fight'||(p.o!==G.f1&&p.o!==G.f2)){p.dead=true;return true;}
 p.age++;if(--p.life<=0){p.dead=true;return true;}if(p.noHit)return true;
 const previous=p.x;p.x+=p.vx;const giant=p.kind==='spritzTsunami',r=giant?120:p.kind==='beboLaser'?32:24;
 if(p.x<-r-120||p.x>W+r+120){p.dead=true;return true;}
 const box={x0:Math.min(previous,p.x)-r,x1:Math.max(previous,p.x)+r,y0:giant?0:p.y-18,y1:giant?H:p.y+18};
 if(giant&&Number.isFinite(p.originX)){if(p.dir>0)box.x0=Math.max(box.x0,p.originX);else box.x1=Math.min(box.x1,p.originX);}
 // Avoid mutating P inside its backwards iteration. A consumed bolt expires before any hit logic.
 for(const q of P){if(q===p||q.o===p.o||q.noHit||q.dead||q.trap||q.fan||q.returning||q.g||!Number.isFinite(q.vx)||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
   if(q.kind==='spritzTsunami'&&Math.abs(q.x-p.x)<240){if(giant){p.noHit=true;p.life=7;q.noHit=true;q.life=7;return true;}p.dead=true;return true;}
   if(q.x>box.x0-14&&q.x<box.x1+14&&q.y>box.y0-14&&q.y<box.y1+14){
      q.noHit=true;q.life=1;
      if(!giant){p.dead=true;return true;}
   }
 }
 if(!o||['ko','down'].includes(o.state)||o.motoSwallowed||o.motoGhost||(underground&&underground(o))||!ov(box,hurt(o)))return true;
 const opts={proj:true,sup:giant,breath:giant,heavy:giant,launch:giant,dirx:p.dir,y:giant?o.y-95:p.y};
 const guard=blocking(o,opts);hit(p.o,o,p.dmg,giant?12:4,giant?39:21,opts);
 G.shake=Math.max(G.shake||0,giant?(guard?7:15):4);
 if(giant){p.noHit=true;p.life=10;p.vx=0;p.hitVisual=true;if(!guard)cue(P,p.o,'splash',Math.max(110,Math.min(W-110,o.x)),Math.max(95,o.y-210),40);}
 else p.dead=true;
 return true;
}
const art={};
if(root.Image){
 for(const n of ['wave','wave2','code','laser','impact','block','trail','upper','slash','aura']){const im=new root.Image();im.src=dir+'fx/'+n+'.png';art[n]=im;}
 for(const n of ['spritz','overclock','turbo','missili','bug','ndemo','ciapa','splash']){const im=new root.Image();im.src=dir+'lettering/'+n+'.png';art[n]=im;}
 const im=new root.Image();im.src=dir+'lettering/name.png';art.name=im;
}
function cue(P,f,artName,x,y,life){P.push({bebo:true,kind:'beboCue',artName,noHit:true,o:f,x,y,age:0,life});}
function impact(P,f,x,y,guard=false){P.push({bebo:true,kind:'beboImpact',artName:guard?'block':'impact',noHit:true,o:f,x,y,age:0,life:12});}
function transition(f,P){for(const p of P)if(p.bebo&&p.o===f){p.dead=true;p.noHit=true;p.life=1;}}
function drawName(g,{x,baseline,height,right=false,center=false}){const im=art.name;if(!im?.complete||!im.naturalWidth)return 0;const w=height*im.naturalWidth/im.naturalHeight;g.save();g.imageSmoothingEnabled=false;g.drawImage(im,center?x-w/2:right?x-w:x,baseline-height,w,height);g.restore();return w;}
function drawAssist(g,f,x,y,sc,frame){const a=f.atk,e=evo(f),s=sc*(e?1.3:1),fw=f.facing||1,ev=e&&Number.isFinite(f._evoT)&&frame>=f._evoT&&frame-f._evoT<26;
 if(ev||a?.type==='sup'&&a.f<a.m.s)image(g,'aura',x,y-110*s,240*s,245*s,1,.75);
 if(!a||!active(a))return;
 if(a.type==='sfonda')image(g,'trail',x-fw*52*s,y-82*s,185*s,130*s,fw,.82);
 else if(a.type==='rise')image(g,'upper',x+fw*43*s,y-135*s,145*s,164*s,fw,.88);
 else if(['punch','cpunch','kick','sweep','air'].includes(a.type))image(g,'slash',x+fw*50*s,y+a.m.hy*s,116*s,90*s,fw,.7);
}

function image(g,name,x,y,w,h,mirror=1,opacity=1,stretch=false){const im=art[name];if(!im?.complete||!im.naturalWidth||opacity<=0)return false; if(!stretch){const k=Math.min(w/im.naturalWidth,h/im.naturalHeight);w=k*im.naturalWidth;h=k*im.naturalHeight;}
 g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=Math.min(1,opacity);g.translate(x,y);g.scale(mirror,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();return true;}
function drawProjectile(g,p,H){if(!p.bebo)return false;if(p.dead)return true;
 if(p.kind==='beboCue')image(g,p.artName,p.x,p.y,['spritz','missili'].includes(p.artName)?360:215,90,1,Math.min(1,p.life/8));
 else if(p.kind==='beboImpact')image(g,p.artName,p.x,p.y,110,105,1,Math.min(1,p.life/4));
 else if(p.kind==='spritzTsunami'){const h=p.hitVisual?H*.78:H;image(g,p.hitVisual?'wave2':'wave',p.x,p.hitVisual?H-h/2:H/2,p.hitVisual?330:300,h,p.dir,p.hitVisual?Math.min(1,p.life/7):1,true);}
 else image(g,p.kind==='beboLaser'?'laser':'code',p.x,p.y,p.kind==='beboLaser'?125:96,p.kind==='beboLaser'?44:58,p.dir);
 return true;
}
function pose(f,sp,frame,phase,phaseT,loser){const a=f.atk,st=f.state;
 if(a){const t=a.f-a.m.s,on=t>=0&&t<=a.m.a;if(a.type==='sup')return t<0?'carica':(evo(f)?(t<=a.m.a?'super':'guardia'):(t<18?'super':'guardia'));
 if(a.type==='ranged')return t<0?'tastiera':t<8?'lancio':'guardia';
 if(a.type==='sfonda')return t<0?'carica':on?'dash':'guardia';
 if(a.type==='punch')return t<0?'guardia':on?(a.chain===2?'forte':'pugno'):'guardia';
 if(a.type==='kick')return on?'calcio':'guardia';
 if(a.type==='cpunch')return on?'pugnobasso':'accucciato';
 if(a.type==='sweep')return on?'spazzata':'accucciato';
 if(a.type==='air')return on?'calcio':'salto';
 if(a.type==='rise')return on?'montante':f.onGround?'guardia':'salto';
 if(a.type==='throw')return t<0?'presa':t<8?'forte':'guardia';
 }
 if(st==='ko')return f.onGround?'ko':'caduta';
 if(st==='down')return f.downT<12?'rialzo':'ko';
 if(st==='hit')return 'colpito';
 if(st==='block'||st==='cblock'||f.guard)return st==='cblock'?'accucciato':'parata';
 if(st==='crouch')return 'accucciato';
 if(st==='jump'||f.onGround===false)return f.vy>1?'caduta':'salto';
 if(st==='walk'||st==='walkb')return Math.floor((f.t||0)/5)%2===0?'guardia':st==='walkb'?'indietro':'avanti';
 if(st==='win')return loser?'colpito':Math.floor((f.t||0)/24)%2?'vittoria2':'vittoria';
 if(loser)return 'colpito';
 if(evo(f)&&Number.isFinite(f._evoT)&&frame>=f._evoT&&frame-f._evoT<26)return 'trasformazione';
 if(phase==='intro'&&phaseT<68)return 'taunt';
 if(f.tifoT>0)return 'vittoria2';
 return 'guardia';
}
function drawBody(g,f,x,y,sc,sp,{frame=0,phase,phaseT,loser=false}={}){
 if(!sp)return false;
 const e=evo(f),k=pose(f,sp,frame,phase,phaseT,loser),im=sp[k]||sp.guardia,guard=sp.guardia;
 if(!im?.complete||!im.naturalWidth||!guard?.complete||!guard.naturalWidth)return false;
 const meta=metrics[e?'evo':'base'],S=196*(f.def.size||(e?evoSize:baseSize))*sc/meta.guardHeight;
 g.save();g.translate(x,y);g.scale(f.facing===-1?-1:1,1);g.imageSmoothingEnabled=false;
 if(f.flash>0)g.filter='brightness(1.7)';else if(f.def.dark)g.filter='brightness(.68) saturate(1.22)';
 g.drawImage(im,-im.width*S*(im.ax??.5),-meta.baseline*S,im.width*S,im.height*S);
 g.restore();return true;
}
root.Bebo={key,form,arena,baseSize,evoSize,stats,moves,evolvedMoves,bio,preset,quotes,friends,replyFriends,story,poses,metrics,is,evo,pack,ready,evolve,tune,motion,ranged,stepProjectile,drawProjectile,pose,drawBody,impact,cue,drawName,drawAssist,transition};
})(window);
