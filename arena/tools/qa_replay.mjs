// P5 replay/restore QA. Node: node arena/tools/qa_replay.mjs
// Tests engine state only: no networking, UI, or human playtest.
import {newGame,tick,toggle,layer} from '../engine.mjs';
import {createTerrain,hitsTerrain} from '../terrain.mjs';
// Layer scenarios: explicit abilities, the default roster neither digs nor flies (P6-ROSTER-ABILITA).
const LAYERS={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};
const dt=1/60;
let rng=602614;
const rnd=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
const copy=s=>JSON.parse(JSON.stringify(s));
function check(ok,msg){if(!ok)throw new Error(msg)}
let ticks=0,restores=0,routeRestores=0,airRestores=0,burrowRestores=0,effectRestores=0,damageEvents=0,kos=0;
function replay(s,frames,label,script){
  const initial=s.terrainInitial.join(',');
  let peer=copy(s),lastRestoreVersion=-1;
  for(const f of [s.p,s.b])check(!hitsTerrain(s.terrain,f.x,f.y,15),'invalid fixture '+label);
  for(let i=0;i<frames;i++){
    const input=script(s,i);
    if(i%17===0||s.terrainVersion!==lastRestoreVersion){
      peer=copy(s);restores++;lastRestoreVersion=s.terrainVersion;
      if(s.b.route?.points.length)routeRestores++;
      if(layer(s.p)===1||layer(s.b)===1)airRestores++;
      if(layer(s.p)===-1||layer(s.b)===-1)burrowRestores++;
      if(s.effects.length)effectRestores++;
    }
    const before=s.terrainVersion;
    if(input.toggle!==undefined){toggle(s.p,input.toggle);toggle(peer.p,input.toggle)}
    tick(s,input,dt);tick(peer,copy(input),dt);ticks++;
    const where=label+' tick '+i;
    check(JSON.stringify(s)===JSON.stringify(peer),'replay divergence '+where);
    check(s.terrainInitial.join(',')===initial,'initial map mutated '+where);
    check(s.terrainVersion>=before,'terrain version decreased '+where);
    damageEvents+=s.terrainVersion-before;
    for(const f of [s.p,s.b]){
      check([f.x,f.y,f.z,f.hp,f.cd].every(Number.isFinite),'nonfinite '+where);
      check(f.x>=18-1e-8&&f.x<=782+1e-8&&f.y>=18-1e-8&&f.y<=462+1e-8,'bounds '+where);
      if(layer(f)===0)check(!hitsTerrain(s.terrain,f.x,f.y,15),'penetration '+where);
    }
    for(let j=0;j<s.terrain.cells.length;j++)check(s.terrain.cells[j]>=0&&s.terrain.cells[j]<=s.terrainInitial[j],'cell HP '+where);
    if(s.winner){
      kos++;const frozen=JSON.stringify(s);tick(s,{dx:1,dy:1,attack:true},dt);
      check(JSON.stringify(s)===frozen,'KO state not frozen '+where);break;
    }
  }
}
function map(solids){const s=newGame({terrain:true,abilities:LAYERS});s.terrain=createTerrain(25,15,solids);s.terrainInitial=s.terrain.cells.slice();return s}
const chase=s=>({dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:{x:s.b.x,y:s.b.y},attack:true});
for(let n=0;n<40;n++){
  const cells=[];
  for(let x=7;x<18;x++)for(let y=1;y<14;y++)if(rnd()<(n<20?.30:.55))cells.push([x,y]);
  const s=map(cells);
  replay(s,900,'seed '+n,(s,i)=>{
    const a=2*Math.PI*rnd(),p=chase(s);
    if(n%2===0&&i%120<60){p.dx=Math.cos(a);p.dy=Math.sin(a)}
    if(i%113===0)p.toggle=i%226===0?65:-38;
    p.attack=rnd()<.65;
    return p;
  });
}
const wall=map(Array.from({length:7},(_,i)=>[12,i+4]));wall.p.x=300;wall.b.x=500;
replay(wall,900,'detour',()=>({dx:0,dy:0}));
const sealed=map(Array.from({length:15},(_,i)=>[12,i]));sealed.p.x=300;sealed.b.x=500;
replay(sealed,1200,'sealed wall',()=>({dx:0,dy:0}));
check(routeRestores>0&&airRestores>0&&burrowRestores>0&&effectRestores>0&&damageEvents>0&&kos>0,'missing state coverage');
console.log(JSON.stringify({scenarios:42,ticks,restores,routeRestores,airRestores,burrowRestores,effectRestores,damageEvents,kos},null,2));
