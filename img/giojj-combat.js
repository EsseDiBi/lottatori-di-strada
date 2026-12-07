/* GIO JJ candidate: design + hooks, not a production release. */
(function(root){
"use strict";
const key="giojj", stats={forza:5,resistenza:7,velocita:6,agilita:6};
const preset={base:"GIO JJ",kind:"suit",suit:"#20365b",legs:"#20365b",top:"#82b4db",tie:"#82b4db",accent:"#f8ce35",shoes:"#151921",skin:"#e5b28a",hair:"#302418",size:1.01,spriteKey:key,proj:"moneta",special:"Crollo in Borsa",superName:"Tempesta di mercato",bio:"Esperto di finanza a Milano, rugbista al terzo tempo. Quando evolve, la Borsa lascia spazio al pallone."};
const moves={ranged:"moneta",sp:"sbuff",rName:"Moneta d'oro",sName:"Crollo in Borsa",uName:"Rialzo",supName:"Tempesta di mercato"};
const rugbyMoves={rangedKind:"ovaleP",proj:"ovaleP",rangedName:"Drop",spType:"sbuff",spName:"Terzo tempo",upName:"Hand-off",superName:"Campanile",size:1.0,projSpeed:10.5,projDmg:9};
const aliases={guardia:"guardia",guardia2:"guardia2",camminata1:"camminata",camminata2:"guardia2",pugno:"pugno",rovescio:"pugno",calcio:"calcio",caricacalcio:"guardia",caricapugno:"guardia2",accovacciato:"accovacciato",paratabassa:"accovacciato",parata:"parata",colpito:"colpito",colpitobasso:"colpito",stordito:"colpito",stordita:"colpito",salto:"salto",aterra:"aterra",ko:"aterra",rialzo:"accovacciato",sgambetto:"calcio",montante:"pugno",presa:"guardia2",entrata:"vittoria",lancio:"lancio",super1:"lancio",fischio:"guardia2",provocazione:"vittoria",tifo:"vittoria",vittoria:"vittoria",vittoria2:"vittoria",sconfitta:"colpito",ritratto:"ritratto"};
function pack(rugby){const p={},ax={};for(const [k,v] of Object.entries(aliases)){p[k]="img/giojj/"+(rugby?"rugby-":"base-")+v+".png";ax[k]=.5;}p.__ax=ax;return p;}
function setupForms(){(root.FORME_IMG||={}).giojj_rugby=pack(true);(root.__formeLoaded||={}).giojj_rugby=1;}
function evolve(d){Object.assign(d,rugbyMoves);}
function isGio(f){return !!(f&&f.def&&f.def.spriteKey===key);}
function rugby(f){return isGio(f)&&f.def.lv>=2;}
function bray(f,{floatText,tone,W}){floatText("HI-HO!",Math.max(145,Math.min(W-145,f.x+f.facing*65)),Math.max(80,f.y-300),"#ffd53d",62,76);try{tone("sawtooth",520,220,.19,.075);tone("triangle",380,105,.31,.095,.20);}catch(_){}}
function kickEffect(f,fx){if(!rugby(f))return false;bray(f,fx);return true;}
function beer(f,{floatText,tone}){if(!rugby(f))return false; if(f.atk&&f.atk.gioBeer)return true;if(f.atk)f.atk.gioBeer=1;f.meter=Math.min(100,(f.meter||0)+8);floatText("TERZO TEMPO!",f.x,f.y-260,"#ffd53d",30,52);try{tone("triangle",180,380,.24,.055);}catch(_){}return true;}
root.GioJJ={key,stats,preset,moves,rugbyMoves,pack,setupForms,evolve,isGio,rugby,bray,kickEffect,beer};
})(typeof window!=="undefined"?window:globalThis);
