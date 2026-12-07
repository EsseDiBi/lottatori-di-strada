import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrain,solidAt,damageCell,hitsTerrain,sweepTerrain,damageCone,CELL_HP,CELL} from './terrain.mjs';
import {clearGroundSegment} from './terrain-path.mjs';
const wall=()=>createTerrain(8,6,[[3,1],[3,2],[3,3],[3,4]]);
test('stable grid ids and independent instances',()=>{const a=wall(),b=wall();assert.equal(a.cells[11],CELL_HP);damageCell(a,3,1,15);assert.equal(b.cells[11],CELL_HP);assert.equal(a.cells[11],15)});
test('damage clamps and destruction is permanent',()=>{const t=wall();assert.deepEqual(damageCell(t,3,2,15),{id:19,x:3,y:2,hp:15,destroyed:false});assert.equal(damageCell(t,3,2,99).destroyed,true);assert.equal(damageCell(t,3,2,5),null);assert.equal(solidAt(t,3,2),false)});
test('invalid damage leaves grid intact',()=>{const t=wall(),before=JSON.stringify(t);for(const d of [0,-5,Infinity,NaN])assert.equal(damageCell(t,3,2,d),null);assert.equal(damageCell(t,3.2,2,15),null);assert.equal(JSON.stringify(t),before)});
test('circle collision handles face and corner',()=>{const t=wall();assert.equal(hitsTerrain(t,85,80,12),true);assert.equal(hitsTerrain(t,84,80,12),false);assert.equal(hitsTerrain(t,88,24,10),false);assert.equal(hitsTerrain(t,90,26,10),true)});
test('large ground movement cannot tunnel through contiguous wall',()=>{const t=wall(),p=sweepTerrain(t,50,80,180,0,12);assert.ok(p.x<=84);assert.equal(hitsTerrain(t,p.x,p.y,12),false)});
test('diagonal collision slides without overlap',()=>{const t=wall(),p=sweepTerrain(t,70,70,60,55,12);assert.ok(p.x<=84);assert.ok(p.y>110);assert.equal(hitsTerrain(t,p.x,p.y,12),false)});
test('destroying one tile opens a passage for a radius 12 fighter',()=>{const t=wall();damageCell(t,3,2,30);const p=sweepTerrain(t,50,80,180,0,12);assert.ok(p.x>128);assert.equal(hitsTerrain(t,p.x,p.y,12),false);assert.equal(solidAt(t,3,1),true)});
test('air and underground ignore terrain but respect bounds',()=>{for(const l of [-1,1])assert.deepEqual(sweepTerrain(wall(),50,80,999,-999,12,l),{x:244,y:12})});
test('overlapping ground start is explicitly left for landing resolution',()=>{assert.deepEqual(sweepTerrain(wall(),112,80,100,0,12),{x:112,y:80})});
test('cone damage is directional, normalized and stable',()=>{const t=createTerrain(8,6,[[1,2],[3,2],[4,2],[2,4]]);const changed=damageCone(t,80,80,9,0,85,15);assert.deepEqual(changed.map(c=>c.id),[19]);assert.equal(t.cells[20],30);assert.equal(t.cells[17],30);assert.equal(t.cells[34],30);assert.equal(t.cells[19],15)});
test('off-layer attacks do not damage tiles',()=>{const t=wall();for(const l of [-1,1])assert.deepEqual(damageCone(t,50,80,1,0,85,15,l),[]);assert.equal(t.cells[19],30)});
test('same movement and attacks reproduce same serialized state',()=>{const run=()=>{const t=wall();let p={x:50,y:80};for(let k=0;k<200;k++){if(k%30===0)damageCone(t,p.x,p.y,1,0,85,15);p=sweepTerrain(t,p.x,p.y,2,Math.sin(k),12);assert.equal(hitsTerrain(t,p.x,p.y,12),false)}return {t,p}};assert.deepEqual(run(),run())});

import {resolveLanding} from './terrain.mjs';
test('landing preserves legal position exactly and does not mutate terrain',()=>{const t=wall(),before=JSON.stringify(t);assert.deepEqual(resolveLanding(t,50,80,15),{x:50,y:80});assert.equal(JSON.stringify(t),before)});
test('landing inside an intact wall picks a legal nearby point deterministically',()=>{const t=wall(),before=JSON.stringify(t);const p=resolveLanding(t,112,80,15);assert.deepEqual(p,{x:81,y:80});assert.equal(hitsTerrain(t,p.x,p.y,15),false);assert.equal(JSON.stringify(t),before);assert.deepEqual(resolveLanding(t,112,80,15),p)});
test('landing in destroyed tile needs no displacement',()=>{const t=wall();damageCell(t,3,2,30);assert.deepEqual(resolveLanding(t,112,80,15),{x:112,y:80})});
test('landing near boundaries respects engine margin',()=>{const t=createTerrain(8,6,[[0,0],[1,0]]);const p=resolveLanding(t,16,16,15,{margin:18});assert.ok(p.x>=18&&p.y>=18);assert.equal(hitsTerrain(t,p.x,p.y,15),false)});
test('fully blocked and bounded no-space cases return null, not an unsafe position',()=>{const t=createTerrain(3,3,Array.from({length:9},(_,i)=>[i%3,Math.floor(i/3)]));assert.equal(resolveLanding(t,48,48,15),null);assert.equal(resolveLanding(wall(),112,80,15,{maxShift:30}),null)});
test('landing search respects exact displacement limit',()=>{assert.deepEqual(resolveLanding(wall(),112,80,15,{maxShift:31}),{x:81,y:80});assert.equal(resolveLanding(wall(),112,80,15,{maxShift:30.99}),null)});
test('invalid landing parameters rejected',()=>{for(const opts of [{margin:14},{maxShift:-1},{maxShift:Infinity},{margin:999}])assert.throws(()=>resolveLanding(wall(),112,80,15,opts),RangeError);assert.throws(()=>resolveLanding(wall(),NaN,80,15),RangeError)});
test('seeded landing stress: bounded, deterministic, collision-free, immutable',()=>{let seed=602610;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let accepted=0,rejected=0;for(let m=0;m<80;m++){const solid=[];for(let j=0;j<15;j++)for(let i=0;i<25;i++)if(rand()<.65)solid.push([i,j]);const t=createTerrain(25,15,solid),before=JSON.stringify(t);for(let n=0;n<100;n++){const x=18+rand()*764,y=18+rand()*444,maxShift=n%2?64:12;const p=resolveLanding(t,x,y,15,{margin:18,maxShift});assert.deepEqual(resolveLanding(t,x,y,15,{margin:18,maxShift}),p);if(p){accepted++;assert.ok(p.x>=18&&p.x<=782&&p.y>=18&&p.y<=462);assert.ok(Math.hypot(p.x-x,p.y-y)<=maxShift);assert.equal(hitsTerrain(t,p.x,p.y,15),false)}else rejected++;}assert.equal(JSON.stringify(t),before)}assert.ok(accepted>0&&rejected>0);console.log('landing stress accepted=%d rejected=%d',accepted,rejected)});

test('two-cell wall shields rear until the next strike, from both sides',()=>{
  for(const [x,ax,front,rear] of [[170,1,6,7],[278,-1,7,6]]){
    const t=createTerrain(25,15,[[6,7],[7,7]]);
    for(const [target,expected] of [[front,15],[front,0],[rear,15],[rear,0]]){
      const changed=damageCone(t,x,240,ax,0,85,15);
      assert.deepEqual(changed.map(c=>c.x),[target]);
      assert.equal(t.cells[7*25+target],expected);
      if(target===front)assert.equal(t.cells[7*25+rear],30);
    }
  }
});
test('side-by-side visible cells take damage in stable row-major order',()=>{
  const t=createTerrain(8,6,[[3,1],[3,2]]);
  assert.deepEqual(damageCone(t,65,64,1,0,85,15).map(c=>c.id),[11,19]);
});
test('diagonal corner contact shields a farther cell',()=>{
  const t=createTerrain(8,6,[[3,2],[3,3]]);
  const changed=damageCone(t,80,80,1,1,85,30);
  assert.deepEqual(changed.map(c=>c.id),[19]);
  assert.equal(t.cells[27],30);
  assert.deepEqual(damageCone(t,80,80,1,1,85,30).map(c=>c.id),[27]);
});
test('blocker outside the attack cone still occludes the target ray',()=>{
  const t=createTerrain(8,6,[[2,1],[3,1]]);
  // The nearer center is outside the cone aimed down and right,
  // but its cell lies across the ray toward the farther center.
  assert.deepEqual(damageCone(t,60,65,1,1,85,15).map(c=>c.id),[]);
  assert.equal(t.cells[11],30);
});
// P5-FIX-INT (Vera): a fighter standing on a cell center is never shielded less
// than the cell itself. If ground melee would reach it, a strike aimed at that
// cell must damage it. Seeded random maps, legal attacker positions only.
test('cell occlusion is never stricter than fighter line of sight',()=>{
  let seed=777,checked=0;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let m=0;m<80;m++){
    const solid=[];for(let j=0;j<15;j++)for(let i=0;i<25;i++)if(rnd()<.5)solid.push([i,j]);
    const t=createTerrain(25,15,solid);
    for(let n=0;n<40;n++){
      const x=18+rnd()*764,y=18+rnd()*444;if(hitsTerrain(t,x,y,15))continue;
      for(let k=0;k<t.cells.length;k++){
        if(!t.cells[k])continue;const i=k%25,j=Math.floor(k/25),cx=(i+.5)*CELL,cy=(j+.5)*CELL,d=Math.hypot(cx-x,cy-y);
        if(d>=85)continue;
        const open={...t,cells:t.cells.slice()};open.cells[k]=0;
        if(!clearGroundSegment(open,{x,y},{x:cx,y:cy},.01,18))continue;
        const hit={...t,cells:t.cells.slice()};checked++;
        assert.ok(damageCone(hit,x,y,cx-x,cy-y,85,15).some(c=>c.id===k),`cell ${k} from ${x},${y}`);
      }
    }
  }
  assert.ok(checked>1000,`checked ${checked}`);
});
