// Ground-entry scheduling: deterministic alternation, not a global collision rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,layer} from './engine.mjs';
import {createTerrain,hitsTerrain} from './terrain.mjs';
const dt=1/60,idle={dx:0,dy:0},both={fly:true,burrow:true};
const positions=[[2,2],[7,7],[12,7],[22,12]];
function fixture(cx,cy,mode='single'){
  const s=newGame({terrain:true,abilities:{p:both,b:both}}),solids=[];
  for(let y=0;y<15;y++)for(let x=0;x<25;x++)if(mode==='full'||(mode==='single'&&(x!==cx||y!==cy)))solids.push([x,y]);
  s.terrain=createTerrain(25,15,solids);
  return s;
}
function reset(s,cx,cy,zp,zb){
  for(const [f,z] of [[s.p,zp],[s.b,zb]])Object.assign(f,{x:cx*32+16,y:cy*32+16,cd:100,z,targetZ:0});
  s.b.layerCd=100;
}
function safe(s){for(const f of [s.p,s.b])if(layer(f)===0)assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),false);}
for(const [cx,cy] of positions)for(const zp of [13,-13])for(const zb of [13,-13]){
  test('alternating contention '+[cx,cy,zp,zb],()=>{
    const s=fixture(cx,cy),before=s.terrain.cells.slice(),wins={p:0,b:0};
    for(let i=0;i<8;i++){reset(s,cx,cy,zp,zb);tick(s,idle,dt);safe(s);
      const pg=layer(s.p)===0,bg=layer(s.b)===0;assert.ok(pg!==bg);
      wins[pg?'p':'b']++;
    }
    assert.deepEqual(wins,{p:4,b:4});assert.deepEqual(s.terrain.cells,before);
  });
  test('alternating open entry '+[cx,cy,zp,zb],()=>{
    const s=fixture(cx,cy,'open'),x=cx*32+16,y=cy*32+16;
    for(let i=0;i<4;i++){reset(s,cx,cy,zp,zb);tick(s,idle,dt);safe(s);
      assert.equal(layer(s.p),0);assert.equal(layer(s.b),0);
      assert.ok(Math.hypot(s.p.x-s.b.x,s.p.y-s.b.y)>=30-1e-9);
      const first=i%2?s.b:s.p;assert.equal(first.x,x);assert.equal(first.y,y);
    }
  });
}
for(const [cx,cy] of positions)for(const who of ['p','b'])for(const z of [13,-13])for(const sign of [1,-1]){
  test('departure before incoming '+[cx,cy,who,z,sign],()=>{
    const s=fixture(cx,cy);reset(s,cx,cy,0,0);
    const f=s[who],g=s[who==='p'?'b':'p'];f.z=z;g.z=sign*11;g.targetZ=sign>0?65:-38;
    tick(s,idle,dt);safe(s);assert.equal(layer(f),0);assert.equal(layer(g),sign);
  });
}
test('fully blocked simultaneous tick does not consume priority',()=>{
  const s=fixture(7,7,'full');s.landingPriority='b';
  reset(s,7,7,13,-13);for(let i=0;i<5;i++){tick(s,idle,dt);assert.equal(s.landingPriority,'b');assert.equal(layer(s.p),1);assert.equal(layer(s.b),-1);}
  s.terrain=createTerrain(25,15,Array.from({length:375},(_,i)=>[i%25,Math.floor(i/25)]).filter(([x,y])=>x!==7||y!==7));
  tick(s,idle,dt);safe(s);assert.equal(layer(s.b),0);assert.equal(layer(s.p),1);assert.equal(s.landingPriority,'p');
});
test('single entry does not consume priority',()=>{
  const s=fixture(7,7,'open');s.landingPriority='b';reset(s,7,7,13,65);s.b.targetZ=65;
  tick(s,idle,dt);assert.equal(layer(s.p),0);assert.equal(s.landingPriority,'b');
});
test('new match starts with default priority independently',()=>{
  const a=fixture(7,7),b=fixture(7,7);reset(a,7,7,13,-13);tick(a,idle,dt);
  reset(b,7,7,13,-13);tick(b,idle,dt);assert.equal(layer(b.p),0);assert.equal(layer(b.b),-1);
});
