// Ground-entry occupancy, not a global movement collider.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,layer,move} from './engine.mjs';
import {createTerrain,hitsTerrain,resolveLanding} from './terrain.mjs';
const idle={dx:0,dy:0},dt=1/60,BOTH={fly:true,burrow:true};
function fixture(solids=[]){
  const s=newGame({terrain:true,abilities:{p:BOTH,b:BOTH}});
  s.terrain=createTerrain(25,15,solids);
  Object.assign(s.p,{x:240,y:240,cd:100});
  Object.assign(s.b,{x:240,y:240,cd:100,layerCd:100});
  return s;
}
const dist=s=>Math.hypot(s.p.x-s.b.x,s.p.y-s.b.y);
function safe(s,f){assert.equal(layer(f),0);assert.ok(dist(s)>=30-1e-9);assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),false);assert.ok(f.x>=18&&f.x<=782&&f.y>=18&&f.y<=462)}
for(const who of ['p','b'])for(const z of [13,-13]){
  test(who+' landing beside grounded opponent '+z,()=>{
    const s=fixture(),f=s[who],other=who==='p'?s.b:s.p;
    f.z=z;f.targetZ=0;
    const before=s.terrain.cells.slice();
    tick(s,idle,dt);safe(s,f);assert.equal(other.x,240);assert.equal(other.y,240);
    assert.ok(Math.hypot(f.x-240,f.y-240)<=64);
    assert.deepEqual(s.terrain.cells,before);assert.equal(s.terrainVersion,0);
  });
}
for(const [a,b] of [[13,13],[-13,-13],[13,-13],[-13,13]])test('simultaneous entry '+a+' '+b,()=>{
  const run=()=>{const s=fixture();s.p.z=a;s.b.z=b;tick(s,idle,dt);return s};
  const s=run();safe(s,s.p);safe(s,s.b);assert.equal(s.p.x,240);assert.equal(s.p.y,240);assert.deepEqual(s,run());
});
for(const z of [13,-13])test('off-layer opponent does not occupy ground '+z,()=>{
  const s=fixture();s.p.z=z;s.b.z=s.b.targetZ=z>0?65:-38;
  tick(s,idle,dt);assert.equal(layer(s.p),0);assert.equal(s.p.x,240);assert.equal(s.p.y,240);assert.equal(dist(s),0);
});
test('tangent landing preserves original coordinates',()=>{
  const s=fixture();s.p.z=13;s.b.x=270;tick(s,idle,dt);safe(s,s.p);assert.equal(s.p.x,240);assert.equal(s.p.y,240);
});
for(const z of [13,-13])test('single free cell occupied: wait, then land when released '+z,()=>{
  const solids=[];for(let y=0;y<15;y++)for(let x=0;x<25;x++)if(x!==7||y!==7)solids.push([x,y]);
  const s=fixture(solids),before=s.terrain.cells.slice();s.p.z=z;
  for(let i=0;i<60;i++)tick(s,idle,dt);
  assert.equal(layer(s.p),Math.sign(z));assert.equal(s.p.targetZ,0);assert.equal(s.p.x,240);assert.equal(s.p.y,240);
  s.b.z=s.b.targetZ=65;tick(s,idle,dt);assert.equal(layer(s.p),0);
  assert.equal(s.p.x,240);assert.equal(s.p.y,240);assert.deepEqual(s.terrain.cells,before);
});
test('unauthorized recovery also avoids ground opponent',()=>{
  const s=fixture();s.p.z=13;s.p.can.fly=false;tick(s,idle,dt);safe(s,s.p);
});
test('ground movement contact unchanged (no global fighter collider)',()=>{
  const s=fixture();s.p.x=210;move(s,s.p,1,0,30/155);assert.equal(dist(s),0);
});
test('legacy non-grid mode unchanged',()=>{
  const s=newGame({abilities:{p:BOTH,b:BOTH}});s.objects=[];Object.assign(s.p,{x:240,y:240,z:13,cd:100});Object.assign(s.b,{x:240,y:240,cd:100,layerCd:100});tick(s,idle,dt);assert.equal(layer(s.p),0);assert.equal(dist(s),0);
});
test('landing resolver filter respects bounded radius and terrain',()=>{
  const t=createTerrain(25,15,[[8,7]]),avoid={x:240,y:240,r:15};
  assert.equal(resolveLanding(t,240,240,15,{margin:18,maxShift:29,avoid}),null);
  const q=resolveLanding(t,240,240,15,{margin:18,maxShift:64,avoid});
  assert.ok(q);assert.ok(Math.hypot(q.x-240,q.y-240)>=30);assert.ok(!hitsTerrain(t,q.x,q.y,15));
  assert.deepEqual(resolveLanding(t,240,240,15,{margin:18,maxShift:64}),{x:240,y:240});
});
