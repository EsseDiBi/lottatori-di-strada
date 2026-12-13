/* Apply only after all drawn PNGs have passed independent art QA. No publication. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const repo=path.resolve(__dirname,'..'),file=path.join(repo,'index.html');
require('../img/gianconi.js');
const G=globalThis.Gianconi;
const needed=[...Object.values(G.pack(false)),...Object.values(G.pack(true)),...G.assets.map(x=>'img/gianconi/'+x+'.png')].filter(x=>typeof x==='string');
needed.push('img/vignette/inc_gianconi.jpg','img/finali/gianconi.png');
const absent=[...new Set(needed)].filter(p=>!fs.existsSync(path.join(repo,p)));
const swaps=[
["try{ if(location.hash==='#debug') window.__arc2={ARC,ARC2,arc2Go,mon:","/*GIANCONIARCADE2: colosso gia marmoreo, aura e bonus soltanto dopo la carica del miniboss Arcade. */\nARC2.mb.gianconi={base:'gianconi',home:'grecia',pos:TPOS.gianconi};\nif(!ARC2.ordine.includes('gianconi')) ARC2.ordine.push('gianconi');\nTPOS.mb_gianconi=TPOS.gianconi;\nARC2.mbTxt.gianconi='Grecia. Una statua si muove. Qualcuno ha rubato i mocassini del colosso e ha lasciato una firma falsa.';\nARC14FURTI.gianconi='i mocassini da barca';\n{const im=new Image();im.src='img/vignette/inc_gianconi.jpg';ARC14V2.inc_gianconi=im;}\n{const old=torSub;torSub=function(k){const d=old.apply(this,arguments);if(k==='mb_gianconi'){d.name='Colosso GIANCONI';}return d;};}\n{const old=formeAura;formeAura=function(g,F){if(F?.def?.spriteKey==='gianconi'&&!(G?.arc&&ARC.v2&&F===G.f2&&F.def.mbBase==='gianconi'&&F.mb&&F.mbAuraOn))return;return old.apply(this,arguments);};}\n{const old=resetRound;resetRound=function(){const r=old.apply(this,arguments);if(G?.arc&&G?.d2?.mbBase==='gianconi'&&G.f2){G.f2.mb=1;G.f2.mbAuraOn=0;G.f2.mbOst=0;G.f2._grT=null;}return r;};}\ntry{ if(location.hash==='#debug') window.__arc2={ARC,ARC2,arc2Go,mon:"],
["TOR.home.buddy=Buddy.arena; TOR.riv.buddy='baracus'; TPOS.buddy={it:[8.85,45.61,'Busto Arsizio']};","TOR.home.buddy=Buddy.arena; TOR.riv.buddy='baracus'; TPOS.buddy={it:[8.85,45.61,'Busto Arsizio']};\n TOR.home.gianconi='grecia'; TPOS.gianconi={w:[561,182],n:'Grecia'};\n TOR.st.lottatori.gianconi={arena:'grecia',rivale:'',motivo:'Un piccolo litigio in Grecia diventa una questione monumentale.',rivaleq:[],finale:['GIANCONI alza la coppa davanti alle colonne greche.','Il colosso torna immobile: i turisti lo scambiano per un monumento.','Finalmente torna piccolo. Rimette i mocassini e discute sul prezzo del biglietto.']};"],
['<script src="img/buddy.js?v=2"></script>','<script src="img/buddy.js?v=2"></script><script src="img/gianconi.js?v=1"></script>'],
['(window.__formeLoaded||={})[Buddy.form]=1;','(window.__formeLoaded||={})[Buddy.form]=1;\n const gianconiPack=Gianconi.pack(false),gianconiAnchors=gianconiPack.__ax;delete gianconiPack.__ax;SPRITE_DATA.gianconi=gianconiPack;(window.FORME_IMG||={})[Gianconi.form]=Gianconi.pack(true);(window.__formeLoaded||={})[Gianconi.form]=1;'],
['ANCHOR.buddy=buddyBaseAnchors;','ANCHOR.buddy=buddyBaseAnchors;ANCHOR.gianconi=gianconiAnchors;'],
["FORME_T.buddy='img:'+Buddy.form;","FORME_T.buddy='img:'+Buddy.form;FORME_T.gianconi='img:'+Gianconi.form;"],
["if(k==='buddy') Buddy.evolve(d);","if(k==='buddy') Buddy.evolve(d);if(k==='gianconi')Gianconi.evolve(d,f);"],
["return b.spriteKey==='buddy'||","return b.spriteKey==='gianconi'||b.spriteKey==='buddy'||"],
["STATS.buddy=Buddy.stats; STATS_BASE.BUDDY='buddy'; MOVESET.buddy=Buddy.moves;","STATS.buddy=Buddy.stats; STATS_BASE.BUDDY='buddy'; MOVESET.buddy=Buddy.moves;\n STATS.gianconi=Gianconi.stats;STATS_BASE.GIANCONI='gianconi';MOVESET.gianconi=Gianconi.moves;PROJ.gianconiRoll={l:'Onda di rotoli',v:9.5,d:9};PROJLBL.gianconiRoll=PROJ.gianconiRoll.l;"],
['PRESETS.push(Buddy.preset);','PRESETS.push(Buddy.preset);PRESETS.push(Gianconi.preset);'],
["if(!ROSTER.some(r=>r.spriteKey==='buddy')){ ROSTER.push(fromPreset(Buddy.preset)); save(); }","if(!ROSTER.some(r=>r.spriteKey==='buddy')){ ROSTER.push(fromPreset(Buddy.preset)); save(); }if(!ROSTER.some(r=>r.spriteKey==='gianconi')){ROSTER.push(fromPreset(Gianconi.preset));save();}"],
["if(f.def.spriteKey==='buddy') Buddy.tune(f,type,mv);","if(f.def.spriteKey==='buddy') Buddy.tune(f,type,mv);if(f.def.spriteKey==='gianconi')Gianconi.tune(f,type,mv);"],
["if(f.def.spriteKey==='buddy') Buddy.begin(f,type,f===G.f1?G.f2:G.f1,W);","if(f.def.spriteKey==='buddy') Buddy.begin(f,type,f===G.f1?G.f2:G.f1,W);if(f.def.spriteKey==='gianconi')Gianconi.begin(f,type,f===G.f1?G.f2:G.f1,W);"],
["f.def.spriteKey!=='buddy'&&f.def.spriteKey!=='crio'&&!BiscioNotturno.enabled(f)","f.def.spriteKey!=='buddy'&&f.def.spriteKey!=='gianconi'&&f.def.spriteKey!=='crio'&&!BiscioNotturno.enabled(f)"],
["else if(a.type==='sup'&&f.def.spriteKey==='buddy'&&a.f===m.s){ Buddy.superMove(f,o,{P,GROUND,floatText}); }","else if(a.type==='sup'&&f.def.spriteKey==='buddy'&&a.f===m.s){ Buddy.superMove(f,o,{P,GROUND,floatText}); }\n else if(a.type==='sup'&&f.def.spriteKey==='gianconi'&&a.f===m.s){Gianconi.superMove(f,o,{P,GROUND});}"],
["else if(a.type==='throw'&&a.f===m.s&&f.def.spriteKey!=='buddy') doThrow(f,o);","else if(a.type==='throw'&&a.f===m.s&&f.def.spriteKey!=='buddy'&&f.def.spriteKey!=='gianconi') doThrow(f,o);"],
["else if(f.def.spriteKey==='buddy'&&Buddy.motion(f,a)){}","else if(f.def.spriteKey==='buddy'&&Buddy.motion(f,a)){}\n else if(f.def.spriteKey==='gianconi'&&Gianconi.motion(f,a)){}"],
["if(a.def.spriteKey==='buddy'&&Buddy.specialHit(a,d,{hit,hurt,ov,P,blocking})) return;","if(a.def.spriteKey==='buddy'&&Buddy.specialHit(a,d,{hit,hurt,ov,P,blocking})) return;\n if(a.def.spriteKey==='gianconi'&&Gianconi.melee(a,d,{hit,hurt,ov,P,blocking}))return;"],
["a.combo=wasStun?a.combo+1:1;","a.combo=wasStun?a.combo+1:1;if(d.def.spriteKey==='gianconi')Gianconi.received(d);"],
["f.def=f._fd[f._fd.length-1]; f.gp=null;","f.def=f._fd[f._fd.length-1];if(f.def.spriteKey==='gianconi')Gianconi.resetRage(f); f.gp=null;"],
["function spawnProj(f){ if(f.def.spriteKey==='crio')","function spawnProj(f){if(f.def.spriteKey==='gianconi'){Gianconi.ranged(f,P);SFX.proj();return;} if(f.def.spriteKey==='crio')"],
["if(f.def.spriteKey==='buddy') return; // drawn melee, handled by Buddy.specialHit","if(f.def.spriteKey==='gianconi')return;\n if(f.def.spriteKey==='buddy') return; // drawn melee, handled by Buddy.specialHit"],
["const p=P[i]; if(p.crio){","const p=P[i];if(p.gian){const opp=p.o===G.f1?G.f2:G.f1;Gianconi.stepProjectile(p,opp,{hit,hurt,ov,underground,GROUND,W,P,G});if(p.dead)P.splice(i,1);continue;} if(p.crio){"],
["else if(a&&d.spriteKey==='buddy') im=Buddy.pose(F,SP)||im;","else if(a&&d.spriteKey==='buddy') im=Buddy.pose(F,SP)||im;\n else if(a&&d.spriteKey==='gianconi')im=Gianconi.pose(F,SP)||im;"],
["else if(F.def.spriteKey!=='crio') try{ formeAura(g,F,ox,oy,sc); }","else if(F.def.spriteKey!=='crio') try{ formeAura(g,F,ox,oy,sc); }"],
["if(F.def.spriteKey==='buddy') Buddy.drawAssist(g,F,ox,oy,sc);","if(F.def.spriteKey==='buddy') Buddy.drawAssist(g,F,ox,oy,sc);if(F.def.spriteKey==='gianconi')Gianconi.drawAssist(g,F,ox,oy,sc);"],
["if(F.def.spriteKey==='crio') return; // nessun corpo procedurale di ripiego","if(F.def.spriteKey==='gianconi')return;\n if(F.def.spriteKey==='crio') return; // nessun corpo procedurale di ripiego"],
["if(Buddy.drawProjectile(ctx,p)) return;","if(Buddy.drawProjectile(ctx,p)) return; if(Gianconi.drawProjectile(ctx,p))return;"]
];
let html=fs.readFileSync(file,'utf8');
for(const [from,to] of swaps){if(html.split(from).length!==2)throw Error('Hook missing or ambiguous: '+from);html=html.replace(from,to);}
if(process.argv.includes('--check')){console.log(JSON.stringify({hooks:swaps.length,missing:absent,ready:absent.length===0}));process.exitCode=absent.length?2:0;}
else{if(absent.length)throw Error('Asset mancanti: '+absent.join(', '));fs.writeFileSync(file,html);console.log('Patch applicata. Rigenerare manifest offline ed eseguire smoke e bilanciamento; nessuna pubblicazione automatica.');}
