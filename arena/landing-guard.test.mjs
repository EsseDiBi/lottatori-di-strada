// P6-LANDING-GUARD: invalid external state recovery, not an ordinary movement ability.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,layer} from './engine.mjs';
import {createTerrain,hitsTerrain,resolveLanding} from './terrain.mjs';
const idle={dx:0,dy:0},dt=1/60;
function fixture(who,z,able=false,full=false){
  const cells=[];
  for(let y=0;y<15;y++)for(let x=0;x<25;x++){
    if(full||(x>=3&&x<12&&y>=3&&y<12))cells.push([x,y]);
  }
  // No roster abilities: since P6-GRILLOTALPA the default Moto Moto can burrow.
  const s=newGame({terrain:true,abilities:{p:{},b:{}}});
  s.terrain=createTerrain(25,15,cells);
  const f=s[who];f.x=240;f.y=240;f.z=z;f.targetZ=0;
  if(able)f.can[z>0?'fly':'burrow']=true;
  // Suppress unrelated attacks, without changing collision or altitude.
  s.p.cd=s.b.cd=100;
  return {s,f,cells:s.terrain.cells.slice()};
}
for(const who of ['p','b'])for(const z of [-13,13]){
  test('unauthorized '+who+' z='+z+' recovers beyond ordinary landing radius',()=>{
    const a=fixture(who,z),b=fixture(who,z);
    assert.equal(resolveLanding(a.s.terrain,a.f.x,a.f.y,15,{margin:18,maxShift:64}),null);
    const expected=resolveLanding(a.s.terrain,a.f.x,a.f.y,15,{margin:18,maxShift:Math.hypot(800,480)});
    assert.ok(expected);
    assert.ok(Math.hypot(expected.x-a.f.x,expected.y-a.f.y)>64);
    tick(a.s,idle,dt);tick(b.s,idle,dt);
    assert.equal(layer(a.f),0);
    assert.equal(a.f.targetZ,0);
    assert.equal(hitsTerrain(a.s.terrain,a.f.x,a.f.y,15),false);
    assert.ok(a.f.x>=18&&a.f.x<=782&&a.f.y>=18&&a.f.y<=462);
    assert.deepEqual(a.s.terrain.cells,a.cells);
    assert.equal(a.s.terrainVersion,0);
    assert.deepEqual(a.s,b.s);
  });
  test('authorized '+who+' z='+z+' keeps bounded landing rule',()=>{
    const {s,f,cells}=fixture(who,z,true);
    tick(s,idle,dt);
    assert.equal(layer(f),Math.sign(z));
    assert.deepEqual(s.terrain.cells,cells);
  });
}
for(const z of [-13,13])test('no legal ground candidate never forces overlap z='+z,()=>{
  const {s,f,cells}=fixture('p',z,false,true);
  tick(s,idle,dt);
  assert.equal(layer(f),Math.sign(z));
  assert.equal(f.targetZ,0);
  assert.deepEqual(s.terrain.cells,cells);
});
for(const z of [-13,13])test('local legal landing remains unchanged z='+z,()=>{
  const s=newGame({terrain:true}),f=s.p;
  f.z=z;f.targetZ=0;
  const x=f.x,y=f.y;
  tick(s,idle,dt);
  assert.equal(layer(f),0);
  assert.equal(f.x,x);assert.equal(f.y,y);
});
// Vera P6-LANDING-GUARD-INT: rilievi 6 e 7 della revisione ostile.
// Unico spazio libero all'angolo opposto (oltre 400 px): la ricerca deve coprire tutta l'arena.
function sparse(free,z){
  const cells=[];
  for(let y=0;y<15;y++)for(let x=0;x<25;x++)if(!free(x,y))cells.push([x,y]);
  // No roster abilities: since P6-GRILLOTALPA the default Moto Moto can burrow.
  const s=newGame({terrain:true,abilities:{p:{},b:{}}});
  s.terrain=createTerrain(25,15,cells);
  const f=s.p;f.x=240;f.y=240;f.z=z;f.targetZ=0;
  s.p.cd=s.b.cd=100;
  return {s,f,cells:s.terrain.cells.slice()};
}
for(const z of [-13,13])test('unauthorized recovery reaches the far corner z='+z,()=>{
  const {s,f,cells}=sparse((x,y)=>x>=22&&y>=12,z);
  tick(s,idle,dt);
  assert.equal(layer(f),0);
  assert.ok(Math.hypot(f.x-240,f.y-240)>400);
  assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),false);
  assert.ok(f.x>=18&&f.x<=782&&f.y>=18&&f.y<=462);
  assert.deepEqual(s.terrain.cells,cells);
});
for(const z of [-13,13])test('unauthorized recovery respects the arena margin on a free border ring z='+z,()=>{
  const {s,f,cells}=sparse((x,y)=>x===0||y===0||x===24||y===14,z);
  tick(s,idle,dt);
  assert.equal(layer(f),0);
  assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),false);
  assert.ok(f.x>=18&&f.x<=782&&f.y>=18&&f.y<=462);
  assert.deepEqual(s.terrain.cells,cells);
});
