import {newGame,tick,layer} from '../engine.mjs';
import {createTerrain,hitsTerrain,CELL} from '../terrain.mjs';
// Layer scenarios: explicit abilities, the default roster neither digs nor flies (P6-ROSTER-ABILITA).
const LAYERS={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};

// P5 integrated bot acceptance against an idle player in dense maps.
// Not a measure of human skill or balance. Fixed timestep and seed.
let rng=602613;
const rnd=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
const cases=[];
let totalTicks=0,invalid=0,versions=0,maxTicks=0;
for(let seed=0;seed<150;seed++){
  const s=newGame({terrain:true,abilities:LAYERS});
  // First 100 at default spawn, then random positions incl. near edges.
  if(seed>=100){
    for(const f of [s.p,s.b]){
      f.x=18+Math.floor(rnd()*765);f.y=18+Math.floor(rnd()*445);
    }
    if(Math.hypot(s.p.x-s.b.x,s.p.y-s.b.y)<120){s.p.x=180;s.p.y=240;s.b.x=620;s.b.y=240}
    s.p.z=s.p.targetZ=[0,65,-38][seed%3];
  }
  const density=seed<100?.42:.65,solids=[];
  for(let x=0;x<25;x++)for(let y=0;y<15;y++){
    if(seed<100&&(x<3||x>=22||y<1||y>=14))continue;
    if(rnd()<density && [s.p,s.b].every(f=>Math.hypot((x+.5)*CELL-f.x,(y+.5)*CELL-f.y)>55))solids.push([x,y]);
  }
  s.terrain=createTerrain(25,15,solids);s.terrainInitial=s.terrain.cells.slice();
  let i=0,bad=0;
  for(;i<1800&&s.p.hp===100;i++){
    tick(s,{dx:0,dy:0},1/60);
    for(const f of [s.p,s.b]){
      if(![f.x,f.y,f.z,f.hp,f.cd].every(Number.isFinite)||f.x<18-1e-8||f.x>782+1e-8||f.y<18-1e-8||f.y>462+1e-8|| (layer(f)===0&&hitsTerrain(s.terrain,f.x,f.y,15)))bad++;
    }
  }
  totalTicks+=i;invalid+=bad;versions+=s.terrainVersion;maxTicks=Math.max(maxTicks,i);
  cases.push({seed,ticks:i,hit:s.p.hp<100,invalid:bad,solids:solids.length,removed:solids.length-s.terrain.cells.filter(Boolean).length,playerLayer:layer(s.p),b:[s.b.x,s.b.y]});
}
const failures=cases.filter(x=>!x.hit||x.invalid);
console.log(JSON.stringify({cases:cases.length,hit:cases.filter(x=>x.hit).length,totalTicks,invalid,versions,maxTicks,failures},null,2));
if(failures.length)process.exitCode=1;
