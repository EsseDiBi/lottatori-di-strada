// P6-ROSTER-ABILITA: burrow and flight belong only to fighters with a dedicated move.
// Node: node --test arena/roster-abilities.test.mjs. Engine only, no browser claim.
// Namespace import: against an engine without the new exports each test fails on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.mjs';

const dt=1/60,idle={dx:0,dy:0};
const step=(s,n)=>{for(let i=0;i<n;i++)E.tick(s,idle,dt)};
const NONE={burrow:false,fly:false},DIG={burrow:true,fly:false},FLY={burrow:false,fly:true},BOTH={burrow:true,fly:true};
const KINDS={NONE,DIG,FLY,BOTH};
const game=(p,b=NONE,terrain=false)=>E.newGame({terrain,abilities:{p,b}});

// Owner order 10.12.2026: Moto Moto digs with the Grillotalpa (see grillotalpa.test.mjs).
test('ROSTER: Moto Moto digs (Grillotalpa) but does not fly, Il Pro neither digs nor flies',()=>{
  assert.deepEqual(E.ROSTER.motomoto,{name:'Moto Moto',burrow:true,fly:false,burrowMove:'Grillotalpa'});
  assert.deepEqual(E.ROSTER.ilpro,{name:'Il Pro',burrow:false,fly:false});
});
for(const terrain of [false,true])test(`newGame() uses the roster (terrain=${terrain})`,()=>{
  const s=E.newGame({terrain});
  // can keeps the {burrow,fly} schema: the move name stays in ROSTER.
  assert.deepEqual(s.p.can,DIG);assert.deepEqual(s.b.can,NONE);
});
test('canReach: ground always, underground needs burrow, air needs fly, missing can means none',()=>{
  for(const [name,can] of Object.entries(KINDS)){
    const f={can:{...can}};
    assert.equal(E.canReach(f,0),true,name);
    assert.equal(E.canReach(f,-38),can.burrow,name+' burrow');
    assert.equal(E.canReach(f,65),can.fly,name+' fly');
  }
  assert.equal(E.canReach({},0),true);assert.equal(E.canReach({},-38),false);assert.equal(E.canReach({},65),false);
});

// Player matrix: toggle accepted or refused, then z after the transition time.
for(const [name,can] of Object.entries(KINDS))for(const [z,flag,want] of [[-38,'burrow',-1],[65,'fly',1]]){
  test(`player ${name}: toggle to ${z} ${can[flag]?'accepted':'refused'}`,()=>{
    const s=game(can);
    assert.equal(E.toggle(s.p,z),can[flag]);
    assert.equal(s.p.targetZ,can[flag]?z:0);
    step(s,40);
    assert.equal(E.layer(s.p),can[flag]?want:0);
    if(!can[flag])assert.equal(s.p.z,0);
    // A second toggle returns to the ground only when the first one was accepted.
    assert.equal(E.toggle(s.p,z),can[flag]);assert.equal(s.p.targetZ,0);
    step(s,40);assert.equal(s.p.z,0);
  });
}
test('toggle to the ground is always accepted and harmless',()=>{
  const s=game(NONE);assert.equal(E.toggle(s.p,0),true);assert.equal(s.p.targetZ,0);
});

// Engine guard: a direct, unauthorized write of targetZ is corrected on the next tick.
for(const terrain of [false,true])for(const [name,can] of Object.entries(KINDS))for(const z of [-38,65]){
  const allowed=z<0?can.burrow:can.fly;
  test(`guard (terrain=${terrain}) player ${name}: written targetZ=${z} ${allowed?'kept':'reset to 0'}`,()=>{
    const s=game(can,NONE,terrain);s.p.targetZ=z;
    E.tick(s,idle,dt);assert.equal(s.p.targetZ,allowed?z:0);
    step(s,40);assert.equal(E.layer(s.p),allowed?Math.sign(z):0);
    if(!allowed)assert.equal(s.p.z,0);
  });
}
test('guard brings an unauthorized fighter already off the ground back to it',()=>{
  for(const z of [-38,65]){
    const s=game(NONE);s.p.z=s.p.targetZ=z;s.b.z=s.b.targetZ=z;
    step(s,60);assert.equal(s.p.z,0,'player '+z);assert.equal(s.b.z,0,'bot '+z);
  }
});

// CPU: the player can do both; the bot follows only the layers it can reach.
function follow(bot,terrain){
  const s=game(BOTH,bot,terrain),seen=new Set();
  // Hold the bot far away and harmless so only the layer logic is observed.
  const hold=()=>{s.p.x=120;s.p.y=60;s.b.x=680;s.b.y=420;s.p.hp=s.b.hp=100};
  const phase=(z,n)=>{if(z!==s.p.targetZ)E.toggle(s.p,z===0?s.p.targetZ:z);for(let i=0;i<n;i++){hold();E.tick(s,idle,dt);seen.add(E.layer(s.b));
    assert.ok(bot.burrow||s.b.z>=0,'bot dug without burrow');assert.ok(bot.fly||s.b.z<=0,'bot flew without fly');
    assert.ok(E.canReach(s.b,s.b.targetZ),'CPU chose an unreachable layer: '+s.b.targetZ);}
    return E.layer(s.b)};
  return {under:phase(-38,180),ground1:phase(0,180),air:phase(65,180),ground2:phase(0,180),seen};
}
for(const terrain of [false,true])for(const [name,bot] of Object.entries(KINDS))test(`CPU ${name} (terrain=${terrain}) follows only reachable layers`,()=>{
  const r=follow(bot,terrain);
  assert.equal(r.under,bot.burrow?-1:0,'underground phase');
  assert.equal(r.air,bot.fly?1:0,'air phase');
  assert.equal(r.ground1,0);assert.equal(r.ground2,0);
  if(name==='NONE')assert.deepEqual([...r.seen],[0],'bot never left the ground');
});
test('CPU without abilities never leaves the ground in a long random match',()=>{
  const s=game(BOTH,NONE,true);let seed=7;const rand=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let i=0;i<3600&&!s.winner;i++){
    if(i%45===0)E.toggle(s.p,rand()<.5?-38:65);
    E.tick(s,{dx:rand()-.5,dy:rand()-.5,aim:s.b,attack:rand()<.3},dt);
    assert.equal(s.b.z,0,'frame '+i);assert.equal(s.b.targetZ,0,'frame '+i);
  }
});
test('CPU reaction delay and cooldown are unchanged for an able bot',()=>{
  const s=game(BOTH,BOTH);E.toggle(s.p,-38);
  // The player is visibly underground from tick 5 (z<-12 at 140 px/s); then BOT_REACTION=.65 s, i.e. ~39 ticks.
  let first=-1;for(let i=0;i<120&&first<0;i++){E.tick(s,idle,dt);if(s.b.targetZ===-38)first=i}
  assert.ok(first>=43&&first<=46,'first reaction at tick '+first);
  assert.equal(s.b.layerCd,E.BOT_LAYER_COOLDOWN);
});

test('abilities given to newGame are copied, not referenced',()=>{
  const p={burrow:false,fly:false},b={burrow:false,fly:false},s=E.newGame({abilities:{p,b}});
  p.burrow=p.fly=b.burrow=b.fly=true;
  assert.deepEqual(s.p.can,NONE);assert.deepEqual(s.b.can,NONE);
  assert.equal(E.toggle(s.p,-38),false);assert.equal(E.toggle(s.p,65),false);
  // The roster objects themselves are never shared with a match either.
  const t=E.newGame();assert.notEqual(t.p.can,E.ROSTER.motomoto);assert.notEqual(t.b.can,E.ROSTER.ilpro);
  assert.notEqual(E.newGame().p.can,t.p.can);
});
