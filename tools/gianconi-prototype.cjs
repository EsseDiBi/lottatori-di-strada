'use strict';
// Prototipo isolato: non collegato al motore di gioco.
function createGianconi(){
 const kinds=['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup'];
 const make=(names,values)=>Object.fromEntries(kinds.map((k,i)=>[k,{name:names[i],damage:values[i][0],startup:values[i][1],active:values[i][2],recovery:values[i][3],range:values[i][4],guard:k==='throw'?'none':['cpunch','sweep'].includes(k)?'low':k==='air'?'high':'normal',projectile:k==='ranged',targeted:k==='sup'}]));
 const base=make(['Pugno iracondo','Mocassino volante','Pugno basso','Sgambetto dispettoso','Testata in volo','Presa del testardo','Montante furioso','Onda di rotoli','Carica dell’ariete','SUNNYDAY'],[[5,5,3,10,75],[7,7,3,13,91],[4,5,3,9,65],[6,8,4,15,85],[8,8,4,16,85],[9,7,2,20,60],[10,8,4,20,85],[9,14,24,24,330],[13,13,12,30,210],[26,36,6,45,440]]);
 const evolved=make(['Pugno marmoreo','Calcio di Carrara','Pugno di pietra','Spazzata monumentale','Caduta del colosso','Presa colossale','Montante scolpito','Rotoli monumentali','Schiacciata di marmo','SUNNYDAY'],[[8,11,4,16,100],[10,15,4,21,115],[6,10,4,15,90],[9,15,5,25,120],[12,16,5,28,110],[14,13,3,29,85],[15,17,5,29,115],[12,22,24,35,330],[19,27,6,40,130],[30,45,6,55,440]]);
 const forms={base:{stats:{forza:5,resistenza:4,velocita:8,agilita:7},moves:base,aura:false},evolved:{stats:{forza:8,resistenza:8,velocita:3,agilita:5},moves:evolved,aura:false}};
 function fighter(side=0){return {side,form:'base',hp:100,meter:0,rageHits:0,comboHits:0,falls:0,busy:0,attack:null};}
 function visuals(f){return {aura:false,hairFire:f.form==='base'&&(f.rageHits>=5||f.attack?.kind==='special'),ramHorns:f.form==='base'&&f.attack?.kind==='special'};}
 function evolve(f){if(f.form!=='base'||f.meter<100||f.hp<=0||f.busy)return false;f.form='evolved';f.meter=0;f.comboHits=0;f.falls=0;return true;}
 function revert(f){f.form='base';f.comboHits=0;f.falls=0;f.rageHits=0;f.attack=null;f.busy=0;}
 function receive(f,dmg,{combo=false,fall=false,superHit=false}={}){if(dmg<=0||f.hp<=0)return;f.hp=Math.max(0,f.hp-dmg);if(f.form==='base'){f.rageHits++;return;}f.comboHits=combo?f.comboHits+1:1;if(fall)f.falls++;if(f.comboHits>=3||f.falls>=3||superHit)revert(f);}
 function start(f,kind){const move=forms[f.form].moves[kind];if(!move||f.hp<=0||f.busy>0||(kind==='sup'&&f.meter<100))return false;if(kind==='sup')f.meter=0;f.attack={kind,move,frame:0,hit:false};f.busy=move.startup+move.active+move.recovery;return true;}
 function tick(f,o,{x=0,ox=50,guard='none',airborne=false}={}){const a=f.attack;if(!a)return 0;a.frame++;f.busy=Math.max(0,f.busy-1);let dmg=0;const m=a.move;const distance=(ox-x)*(f.side===0?1:-1);if(!a.hit&&a.frame>=m.startup&&a.frame<m.startup+m.active&&distance>=0&&distance<=m.range&&(!airborne||!['throw','sweep'].includes(a.kind))){const blocked=m.guard!=='none'&&(m.guard==='low'?guard==='low':m.guard==='high'?guard==='high':guard==='high'||guard==='low');dmg=blocked?(m.projectile?0:Math.floor(m.damage*0.15)):m.damage;a.hit=true;receive(o,dmg,{superHit:a.kind==='sup'&&!blocked,fall:['sweep','special','sup'].includes(a.kind)&&!blocked});}if(f.busy===0)f.attack=null;return dmg;}
 return {kinds,forms,fighter,visuals,evolve,revert,receive,start,tick,meta:{heightReference:'buddy',baseShoes:'mocassini da barca marroni senza calze',evolvedAura:false,artStatus:'concept; non atlante definitivo',arena:'cartiera (proposta)',superLettering:'SUNNYDAY'}};
}
function runChecks(g){
 let passed=0;const fail=[];function check(name,fn){try{if(!fn())throw Error('assertion false');passed++}catch(e){fail.push({name,error:String(e)})}}
 const {kinds,forms,fighter,visuals,evolve,receive,start,tick}=g;
 for(const form of ['base','evolved'])for(const side of [0,1])for(const kind of kinds)check(`${form}/${side}/${kind}`,()=>{let f=fighter(side),o=fighter(1-side);f.form=form;f.meter=100;const m=forms[form].moves[kind];if(!start(f,kind))return false;let total=0;for(let i=0;i<m.startup+m.active+m.recovery+2;i++)total+=tick(f,o,{x:400,ox:400+(side===0?50:-50)});return total===m.damage&&o.hp===100-m.damage&&f.busy===0&&f.attack===null});
 for(const form of ['base','evolved'])for(const side of [0,1])for(const kind of ['ranged','special','sup'])check(`miss/${form}/${side}/${kind}`,()=>{let f=fighter(side),o=fighter(1-side);f.form=form;f.meter=100;start(f,kind);for(let i=0;i<200;i++)tick(f,o,{x:400,ox:400+(side===0?-500:500)});return o.hp===100&&!f.attack&&f.busy===0});
 for(const form of ['base','evolved'])for(const side of [0,1])check(`blocked-projectile/${form}/${side}`,()=>{let f=fighter(side),o=fighter(1-side);f.form=form;start(f,'ranged');for(let i=0;i<150;i++)tick(f,o,{x:400,ox:400+(side===0?100:-100),guard:'high'});return o.hp===100&&!f.attack});
 for(const side of [0,1]){
 check(`rage/${side}`,()=>{let f=fighter(side);for(let i=0;i<4;i++)receive(f,1);if(visuals(f).hairFire)return false;receive(f,1);return visuals(f).hairFire&&!visuals(f).ramHorns});
 check(`ram/${side}`,()=>{let f=fighter(side);start(f,'special');return visuals(f).hairFire&&visuals(f).ramHorns&&!visuals(f).aura});
 check(`evolution/${side}`,()=>{let f=fighter(side);if(evolve(f))return false;f.meter=100;if(!evolve(f))return false;return f.form==='evolved'&&!visuals(f).aura&&!visuals(f).hairFire&&f.meter===0});
 check(`three-combo/${side}`,()=>{let f=fighter(side);f.meter=100;evolve(f);for(let i=0;i<3;i++)receive(f,1,{combo:true});return f.form==='base'});
 check(`three-falls/${side}`,()=>{let f=fighter(side);f.meter=100;evolve(f);for(let i=0;i<3;i++)receive(f,1,{fall:true});return f.form==='base'});
 check(`super-revert/${side}`,()=>{let f=fighter(side);f.meter=100;evolve(f);receive(f,1,{superHit:true});return f.form==='base'});
 check(`super-meter/${side}`,()=>{let f=fighter(side);return !start(f,'sup')&&(f.meter=100,start(f,'sup'))&&f.meter===0&&!start(f,'sup')});
 }
 check('equal-stat-budget',()=>Object.values(forms).every(f=>Object.values(f.stats).reduce((a,b)=>a+b,0)===24));
 check('evolved-slower-stronger',()=>kinds.every(k=>forms.evolved.moves[k].startup>forms.base.moves[k].startup&&forms.evolved.moves[k].damage>forms.base.moves[k].damage&&forms.evolved.moves[k].recovery>forms.base.moves[k].recovery));
 check('no-evolved-aura',()=>{let f=fighter();f.form='evolved';f.rageHits=10;start(f,'special');return !visuals(f).aura&&!visuals(f).hairFire&&!visuals(f).ramHorns});
 return {passed,failed:fail.length,fail,scope:'isolated prototype, not production engine'};
}
const g=createGianconi();
module.exports={...g,runChecks:()=>runChecks(g)};
if(require.main===module){const r=runChecks(g);console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;}
