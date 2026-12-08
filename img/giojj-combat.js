/* Combat definitions and sprite manifests for GIO JJ. */
(function(root){
"use strict";
const key="giojj", stats={forza:5,resistenza:7,velocita:6,agilita:6};
const preset={base:"GIO JJ",kind:"suit",suit:"#20365b",legs:"#20365b",top:"#82b4db",tie:"#82b4db",accent:"#f8ce35",shoes:"#151921",skin:"#e5b28a",hair:"#302418",size:1.01,spriteKey:key,proj:"moneta",special:"Crollo in Borsa",superName:"Tempesta di mercato",bio:"Esperto di finanza a Milano, rugbista al terzo tempo. Quando evolve, la Borsa lascia spazio al pallone."};
const moves={ranged:"moneta",sp:"sbuff",rName:"Moneta d'oro",sName:"Crollo in Borsa",uName:"Rialzo",supName:"Tempesta di mercato"};
const rugbyMoves={rangedKind:"ovaleP",proj:"ovaleP",rangedName:"Drop",spType:"sbuff",spName:"Terzo tempo",special:"Terzo tempo",upName:"Hand-off",superName:"Campanile",size:1.0,projSpeed:10.5,projDmg:9};
const poses = [
  'guardia','guardia2','camminata','camminata2','pugno','rovescio','calcio','caricacalcio',
  'caricapugno','accovacciato','paratabassa','parata','colpito','salto','aterra','vittoria',
  'lancio','ritratto','sgambetto','montante','presa','super1','super2','provocazione',
  'speciale','caricamentoLancio','caricamentoSpeciale','vittoria2','entrata','sconfitta'
];
const aliases = Object.fromEntries(poses.map(pose=>[pose,pose]));
Object.assign(aliases,{
  camminata1:'camminata',colpitobasso:'colpito',stordito:'colpito',stordita:'colpito',
  ko:'aterra',rialzo:'accovacciato',fischio:'guardia2',tifo:'vittoria'
});
function pack(isRugby){
  const prefix=isRugby?'rugby':'base';
  const sprites={}, anchors={};
  for(const [pose,file] of Object.entries(aliases)){
    sprites[pose]='img/giojj/'+prefix+'-'+file+'.png';
    anchors[pose]=0.5;
  }
  sprites.__ax=anchors;
  return sprites;
}
function setupForms(){
  (root.FORME_IMG||={}).giojj_rugby=pack(true);
  (root.__formeLoaded||={}).giojj_rugby=1;
}
function evolve(definition){
  Object.assign(definition,rugbyMoves);
}
function isGio(fighter){
  return fighter?.def?.spriteKey===key;
}
function rugby(fighter){
  return isGio(fighter)&&fighter.def.lv>=2;
}
function bray(fighter,{floatText,tone,W}){
  const x=Math.max(145,Math.min(W-145,fighter.x+fighter.facing*65));
  floatText('HI-HO!',x,Math.max(80,fighter.y-300),'#ffd53d',62,76);
  tone('sawtooth',520,220,.19,.075);
  tone('triangle',380,105,.31,.095,.20);
}
function kickEffect(fighter,effects){
  if(!rugby(fighter)) return false;
  bray(fighter,effects);
  return true;
}
function beer(fighter,{floatText,tone}){
  if(!rugby(fighter)&&fighter.def.spriteKey!=='frenchie') return false;
  if(fighter.atk?.gioBeer) return true;
  if(fighter.atk) fighter.atk.gioBeer=true;
  const meter=fighter.meter||0;
  fighter.meter=Math.min(100,meter+8);
  const gain=Math.round(fighter.meter-meter);
  const text=gain?'TERZO TEMPO! +'+gain+' SUPER':'TERZO TEMPO! BARRA PIENA';
  floatText(text,fighter.x,fighter.y-260,'#ffd53d',22,52);
  tone('triangle',180,380,.24,.055);
  return true;
}
function marketStorm(f,target,{P,W,floatText,tone}){
  const center=Math.max(70,Math.min(W-70,target.x));
  for(const [index,offset] of [-44,-18,0,18,44].entries()){
    P.push({
      o:f,kind:'moneta',x:center+offset,y:-20-index*44,
      vx:0,vy:1,g:.40,r:0,dir:f.facing,dmg:index===4?8:4,
      big:index===4,sup:true,sky:true,life:110
    });
  }
  floatText('TEMPESTA DI MERCATO!',center,110,'#ffd53d',30,58);
  tone('triangle',660,220,.25,.06);
}
root.GioJJ={key,stats,preset,moves,rugbyMoves,pack,setupForms,evolve,isGio,rugby,bray,kickEffect,beer,marketStorm};
})(typeof window!=="undefined"?window:globalThis);
