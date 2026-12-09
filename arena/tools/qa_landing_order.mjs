// Diagnostic only: quantify ground-entry ordering with no movement/attacks.
// Run from the landing-overlap candidate: node arena/tools/qa_landing_order.mjs
// A reported bias is not a failed safety invariant, nor a multiplayer policy.
import {newGame,tick,layer} from '../engine.mjs';
import {createTerrain,hitsTerrain} from '../terrain.mjs';
const dt=1/60,idle={dx:0,dy:0},both={fly:true,burrow:true};
const positions=[[2,2],[7,7],[12,7],[22,12]];
const stats={contested:{cases:0,pFirst:0,bFirst:0,both:0,neither:0},open:{cases:0,pAtOrigin:0,bAtOrigin:0,overlap:0},depart:{cases:0,pImmediate:0,bImmediate:0,pNext:0,bNext:0},unsafeGround:0};
function fixture(cx,cy,single){
  const s=newGame({terrain:true,abilities:{p:both,b:both}}),solids=[];
  if(single)for(let y=0;y<15;y++)for(let x=0;x<25;x++)if(x!==cx||y!==cy)solids.push([x,y]);
  s.terrain=createTerrain(25,15,solids);
  for(const f of [s.p,s.b])Object.assign(f,{x:cx*32+16,y:cy*32+16,cd:100,targetZ:0});
  s.b.layerCd=100;return s;
}
function step(s){tick(s,idle,dt);for(const f of [s.p,s.b])if(layer(f)===0&&hitsTerrain(s.terrain,f.x,f.y,15))stats.unsafeGround++}
for(const [cx,cy] of positions)for(const zp of [13,-13])for(const zb of [13,-13]){
  for(const single of [true,false]){
    const s=fixture(cx,cy,single);s.p.z=zp;s.b.z=zb;step(s);
    const pg=layer(s.p)===0,bg=layer(s.b)===0;
    if(single){const t=stats.contested;t.cases++;t[pg?(bg?'both':'pFirst'):(bg?'bFirst':'neither')]++}
    else{const t=stats.open;t.cases++;if(s.p.x===cx*32+16&&s.p.y===cy*32+16)t.pAtOrigin++;if(s.b.x===cx*32+16&&s.b.y===cy*32+16)t.bAtOrigin++;if(pg&&bg&&Math.hypot(s.p.x-s.b.x,s.p.y-s.b.y)<30-1e-9)t.overlap++}
  }
}
for(const [cx,cy] of positions)for(const incoming of ['p','b'])for(const z of [13,-13])for(const sign of [1,-1]){
  const s=fixture(cx,cy,true),f=s[incoming],g=s[incoming==='p'?'b':'p'];
  f.z=z;g.z=sign*11;g.targetZ=sign>0?65:-38;
  step(s);stats.depart.cases++;if(layer(f)===0)stats.depart[incoming+'Immediate']++;
  step(s);if(layer(f)===0)stats.depart[incoming+'Next']++;
}
console.log(JSON.stringify(stats,null,2));
if(stats.unsafeGround)throw new Error('ground fighter intersects terrain');
