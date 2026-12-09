// Blocked crossing between two dedicated layers must cancel, not tunnel or hover.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,layer,toggle} from './engine.mjs';
import {createTerrain,hitsTerrain} from './terrain.mjs';
const idle={dx:0,dy:0},dt=1/60;
function setup(who,z,blocked,terrain=true){
  const abilities={burrow:true,fly:true};
  const s=newGame({terrain,abilities:{p:abilities,b:abilities}});
  const cells=[];if(blocked)for(let y=3;y<12;y++)for(let x=3;x<12;x++)cells.push([x,y]);
  if(terrain)s.terrain=createTerrain(25,15,cells);
  const f=s[who];
  Object.assign(f,{x:240,y:240,z,targetZ:z});
  // Freeze CPU layer choice during the fixture; keep it within attack range
  // for bot-focused tests so horizontal chase cannot remove the obstruction.
  s.b.layerCd=100;s.p.cd=s.b.cd=100;
  if(who==='b')Object.assign(s.p,{x:240,y:240,z,targetZ:z});
  return {s,f,cells:s.terrain?.cells.slice()};
}
for(const who of ['p','b'])for(const z of [65,-38]){
  const opposite=z>0?-38:65;
  test('blocked '+who+' crossing '+z+' cancels to original layer',()=>{
    const {s,f,cells}=setup(who,z,true);
    assert.equal(toggle(f,opposite),true);
    for(let i=0;i<120;i++){tick(s,idle,dt);assert.equal(layer(f),Math.sign(z));}
    assert.equal(f.targetZ,z);assert.equal(f.z,z);
    assert.deepEqual(s.terrain.cells,cells);assert.equal(s.terrainVersion,0);
    assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),true);
  });
  test('clear '+who+' crossing '+z+' reaches other layer via ground',()=>{
    const {s,f,cells}=setup(who,z,false);
    assert.equal(toggle(f,opposite),true);let touchedGround=false;
    for(let i=0;i<120;i++){tick(s,idle,dt);if(layer(f)===0)touchedGround=true;}
    assert.ok(touchedGround);assert.equal(f.z,opposite);
    assert.equal(f.targetZ,opposite);assert.deepEqual(s.terrain.cells,cells);
  });
}
for(const z of [65,-38]){
  test('ordinary blocked landing remains pending '+z,()=>{
    const {s,f}=setup('p',z,true);assert.equal(toggle(f,z),true);
    for(let i=0;i<120;i++)tick(s,idle,dt);
    assert.equal(f.targetZ,0);assert.equal(f.z,Math.sign(z)*13);
  });
  test('move out of obstruction and retry crossing '+z,()=>{
    const {s,f,cells}=setup('p',z,true);const opposite=z>0?-38:65;
    toggle(f,opposite);for(let i=0;i<120;i++)tick(s,idle,dt);
    assert.equal(f.z,z);assert.equal(f.targetZ,z);
    for(let i=0;i<150;i++)tick(s,{dx:1,dy:0},dt);
    assert.ok(!hitsTerrain(s.terrain,f.x,f.y,15));
    toggle(f,opposite);for(let i=0;i<120;i++)tick(s,idle,dt);
    assert.equal(f.z,opposite);assert.deepEqual(s.terrain.cells,cells);
  });
  test('legacy no-terrain crossing unchanged '+z,()=>{
    const {s,f}=setup('p',z,false,false);const opposite=z>0?-38:65;
    toggle(f,opposite);for(let i=0;i<120;i++)tick(s,idle,dt);
    assert.equal(f.z,opposite);
  });
}
