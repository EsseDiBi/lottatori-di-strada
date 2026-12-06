import test from 'node:test';
import assert from 'node:assert/strict';
import {CELL,createTerrain,damageCell,hitsTerrain} from './terrain.mjs';
import {clearGroundSegment,findGroundPath} from './terrain-path.mjs';
const p=(x,y)=>({x,y});
const wall=()=>createTerrain(8,6,[[3,1],[3,2],[3,3],[3,4]]);
function verify(t,start,goal,route,r=15,margin=18){
  assert.ok(route);assert.deepEqual(route.at(-1),goal);
  let a=start;
  for(const b of route){
    assert.ok(clearGroundSegment(t,a,b,r,margin));
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*2));
    for(let i=0;i<=steps;i++){
      const x=a.x+(b.x-a.x)*i/steps,y=a.y+(b.y-a.y)*i/steps;
      assert.ok(x>=margin-1e-8&&x<=t.cols*CELL-margin+1e-8&&y>=margin-1e-8&&y<=t.rows*CELL-margin+1e-8);
      assert.equal(hitsTerrain(t,x,y,r-1e-7),false);
    }
    a=b;
  }
}
test('direct route preserves exact goal and terrain',()=>{const t=createTerrain(8,6),a=p(23,37),b=p(211,153),before=JSON.stringify(t);assert.deepEqual(findGroundPath(t,a,b,15,{margin:18}),[b]);assert.equal(JSON.stringify(t),before)});
test('continuous segment rejects tunneling with free endpoints',()=>{assert.equal(clearGroundSegment(wall(),p(50,80),p(210,80),15,18),false)});
test('rounded corner clearance',()=>{const t=createTerrain(6,6,[[2,2]]);assert.equal(clearGroundSegment(t,p(39,70),p(70,39),12),true);assert.equal(clearGroundSegment(t,p(39,78),p(78,39),12),false)});
test('tangency allowed, penetration rejected',()=>{const t=createTerrain(6,6,[[2,2]]);assert.equal(clearGroundSegment(t,p(35,49),p(130,49),15),true);assert.equal(clearGroundSegment(t,p(35,49.01),p(130,49.01),15),false)});
test('route around contiguous wall with two-cell end gap',()=>{const t=createTerrain(8,6,[[3,2],[3,3],[3,4]]),a=p(50,80),b=p(210,80),before=JSON.stringify(t),route=findGroundPath(t,a,b,15,{margin:18});verify(t,a,b,route);assert.ok(route.length>1);assert.deepEqual(route,findGroundPath(t,a,b,15,{margin:18}));assert.equal(JSON.stringify(t),before)});
test('one-cell edge gap blocked by engine margin',()=>{assert.equal(findGroundPath(wall(),p(50,80),p(210,80),15,{margin:18}),null)});
test('sealed boundary-to-boundary wall returns null',()=>{const t=createTerrain(8,6,Array.from({length:6},(_,y)=>[3,y]));assert.equal(findGroundPath(t,p(50,80),p(210,80),15,{margin:18}),null)});
test('destruction opens a previously sealed route',()=>{const t=createTerrain(8,6,Array.from({length:6},(_,y)=>[3,y]));const a=p(50,80),b=p(210,80);damageCell(t,3,2,30);assert.deepEqual(findGroundPath(t,a,b,15,{margin:18}),[b]);verify(t,a,b,[b])});
test('radius greater than half tile cannot pass one-cell gap',()=>{const t=createTerrain(8,6,Array.from({length:6},(_,y)=>[3,y]).filter(([,y])=>y!==2));assert.equal(findGroundPath(t,p(50,80),p(210,80),17,{margin:18}),null)});
test('invalid starts, goals and margins return null',()=>{const t=wall();for(const [a,b,r,m] of [[p(112,80),p(210,80),15,18],[p(50,80),p(112,80),15,18],[p(1,80),p(210,80),15,18],[p(50,80),p(NaN,80),15,18],[p(50,80),p(210,80),15,14]])assert.equal(findGroundPath(t,a,b,r,{margin:m}),null)});
test('L shaped barrier touches edge',()=>{const t=createTerrain(10,8,[[4,0],[4,1],[4,2],[4,3],[4,4],[5,4],[6,4]]);const a=p(65,65),b=p(205,65);verify(t,a,b,findGroundPath(t,a,b,15,{margin:18}))});
test('seeded path stress: accepted routes independently sampled',()=>{let seed=602611,accepted=0,rejected=0;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(let m=0;m<40;m++){const solid=[];for(let y=0;y<10;y++)for(let x=0;x<14;x++)if(rand()<.25)solid.push([x,y]);const t=createTerrain(14,10,solid),before=JSON.stringify(t);const free=[];for(let y=1;y<9;y++)for(let x=1;x<13;x++)if(!hitsTerrain(t,(x+.5)*CELL,(y+.5)*CELL,15))free.push(p((x+.5)*CELL,(y+.5)*CELL));for(let i=0;i<20;i++){const a=free[Math.floor(rand()*free.length)],b=free[Math.floor(rand()*free.length)],route=findGroundPath(t,a,b,15,{margin:18});assert.deepEqual(route,findGroundPath(t,a,b,15,{margin:18}));if(route){verify(t,a,b,route);accepted++}else rejected++}assert.equal(JSON.stringify(t),before)}assert.ok(accepted>0&&rejected>0);console.log('path stress accepted=%d rejected=%d',accepted,rejected)});
