// P5 diagnostic: engine tick and path timings, not browser FPS or a timing gate.
import {newGame,tick,layer} from '../engine.mjs';
// Layer scenarios: explicit abilities, the default roster neither digs nor flies (P6-ROSTER-ABILITA).
const LAYERS={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};
import {createTerrain,hitsTerrain} from '../terrain.mjs';
import {findGroundPath} from '../terrain-path.mjs';
const now=globalThis.performance?.now?()=>globalThis.performance.now():()=>Date.now();
let seed=602615;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function map(density){
  const cells=[];
  for(let y=1;y<14;y++)for(let x=1;x<24;x++){
    if(Math.hypot((x+.5)*32-180,(y+.5)*32-240)<80||
       Math.hypot((x+.5)*32-620,(y+.5)*32-240)<80)continue;
    if(random()<density)cells.push([x,y]);
  }
  return createTerrain(25,15,cells);
}
function summary(a){
  const b=a.slice().sort((x,y)=>x-y),q=p=>b[Math.ceil(p*b.length)-1];
  return {n:b.length,totalMs:+b.reduce((x,y)=>x+y,0).toFixed(3),
    p50Ms:+q(.5).toFixed(3),p95Ms:+q(.95).toFixed(3),p99Ms:+q(.99).toFixed(3),
    maxMs:+b.at(-1).toFixed(3),over16_7ms:b.filter(x=>x>1000/60).length};
}
const output=[];
for(const density of [0,.3,.55,.75]){
  const ticks=[],paths=[];let ko=0,routeTicks=0,pathsFound=0,solid=0,damage=0;
  for(let m=0;m<12;m++){
    const t=map(density),s=newGame({terrain:true,abilities:LAYERS});
    s.terrain=t;s.terrainInitial=t.cells.slice();solid+=t.cells.filter(x=>x>0).length;
    // A fixed query on each fresh map, then 480 ticks maximum of actual combat.
    for(let i=0;i<8;i++){
      const start={x:180,y:240},goal={x:620,y:240};
      const before=now(),route=findGroundPath(t,start,goal,15,{margin:18});paths.push(now()-before);
      if(route)pathsFound++;
    }
    for(let k=0;k<480&&!s.winner;k++){
      if(k%91===0)s.p.targetZ=[0,65,-38][Math.floor(random()*3)];
      const a=random()*Math.PI*2,input={dx:Math.cos(a),dy:Math.sin(a),aim:{x:s.b.x,y:s.b.y},attack:true};
      const before=now();tick(s,input,1/60);ticks.push(now()-before);
      if(s.b.route?.points.length)routeTicks++;
      for(const f of [s.p,s.b]){
        if(![f.x,f.y,f.z,f.hp].every(Number.isFinite)||f.x<18-1e-8||f.x>782+1e-8||f.y<18-1e-8||f.y>462+1e-8||
           (layer(f)===0&&hitsTerrain(t,f.x,f.y,15)))throw Error('invalid state density='+density+' map='+m+' tick='+k);
      }
    }
    if(s.winner)ko++;
    damage+=s.terrainVersion;
  }
  output.push({density,maps:12,solid,ko,routeTicks,pathsFound,damage,tick:summary(ticks),path:summary(paths)});
}
console.log(JSON.stringify({clock:globalThis.performance?.now?'performance.now':'Date.now',seed:602615,results:output}));
