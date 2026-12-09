import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,move,attack,tick,layer} from './engine.mjs';
import {createTerrain,hitsTerrain,damageCell} from './terrain.mjs';
import {drawArena} from './render.mjs';
const idle={dx:0,dy:0},dt=1/60;
function custom(solids){const s=newGame({terrain:true});s.terrain=createTerrain(25,15,solids);s.terrainInitial=s.terrain.cells.slice();return s}
function check(s){for(const [who,f] of [['p',s.p],['b',s.b]]){assert.ok(f.x>=18-1e-8&&f.x<=782+1e-8&&f.y>=18-1e-8&&f.y<=462+1e-8);if(layer(f)===0)assert.equal(hitsTerrain(s.terrain,f.x,f.y,15),false,who+' '+JSON.stringify(f))}}
test('grid starts with legal spawns and fresh reset',()=>{const s=newGame({terrain:true});check(s);assert.equal(s.objects.length,0);assert.equal(s.terrain.cells.filter(Boolean).length,10);damageCell(s.terrain,12,4,30);assert.equal(newGame({terrain:true}).terrain.cells[4*25+12],30)});
test('ground movement blocked until two strikes destroy a cell',()=>{const s=custom([[6,7]]);s.p.x=170;s.p.y=240;move(s,s.p,1,0,1);assert.ok(s.p.x<=177);check(s);s.p.ax=1;s.p.ay=0;attack(s,s.p,s.b);assert.equal(s.terrain.cells[7*25+6],15);s.p.cd=0;attack(s,s.p,s.b);assert.equal(s.terrain.cells[7*25+6],0);move(s,s.p,1,0,1);assert.ok(s.p.x>224);check(s);assert.equal(s.terrainVersion,2)});
test('air and underground cross solid cells and attack in range without damaging terrain',()=>{
  for(const z of [65,-38]){
    const s=custom([[6,7]]);s.p.x=170;s.p.y=240;s.p.z=z;
    s.p.ax=1;s.p.ay=0;
    // Strike while the cell is still ahead and inside the ground attack cone.
    s.b.x=230;s.b.y=240;s.b.z=z;
    attack(s,s.p,s.b);
    assert.equal(s.b.hp,88,'same-layer attack actually hit');
    assert.equal(s.terrain.cells[7*25+6],30,'in-range cell must not be damaged');
    assert.equal(s.terrainVersion,0);
    move(s,s.p,1,0,1);assert.ok(s.p.x>224);
  }
});
test('landing and emergence resolve occupied cells for both fighters',()=>{for(const z of [65,-38])for(const who of ['p','b']){const s=custom([[6,7]]),f=s[who];s.p.x=150;f.x=208;f.y=240;f.z=z;f.targetZ=0;for(let i=0;i<60;i++){tick(s,idle,dt);check(s)}assert.equal(layer(f),0)}});
test('no safe landing keeps fighter outside ground layer',()=>{const cells=[];for(let x=3;x<12;x++)for(let y=3;y<12;y++)cells.push([x,y]);const s=custom(cells);s.p.can.fly=true;s.p.x=240;s.p.y=240;s.p.z=65;s.p.targetZ=0;for(let i=0;i<60;i++){tick(s,idle,dt);check(s)}assert.equal(layer(s.p),1)});
test('bot detours contiguous wall and reaches idle player',()=>{const s=custom(Array.from({length:7},(_,i)=>[12,i+4]));s.p.x=300;s.p.y=240;s.b.x=500;s.b.y=240;for(let i=0;i<900&&s.p.hp===100;i++){tick(s,idle,dt);check(s)}assert.ok(s.p.hp<100);assert.equal(s.terrain.cells.filter(Boolean).length,7)});
test('sealed wall fallback destroys cells and resumes chase',()=>{const s=custom(Array.from({length:15},(_,i)=>[12,i]));s.p.x=300;s.p.y=240;s.b.x=500;s.b.y=240;for(let i=0;i<1200&&s.p.hp===100;i++){tick(s,idle,dt);check(s)}assert.ok(s.terrain.cells.filter(Boolean).length<15);assert.ok(s.p.hp<100)});
test('solid wall blocks ground melee through cell',()=>{const s=custom([[12,7]]);s.p.x=368;s.p.y=240;s.b.x=432;s.b.y=240;s.p.ax=1;s.p.ay=0;attack(s,s.p,s.b);assert.equal(s.b.hp,100);assert.equal(s.terrain.cells[7*25+12],15)});
test('grid match replay deterministic through KO',()=>{function run(){const s=newGame({terrain:true});for(let i=0;i<1800&&!s.winner;i++){tick(s,{dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:s.b,attack:true},dt);check(s)}assert.ok(s.winner);return s}assert.deepEqual(run(),run())});
test('renderer draws solid, damaged and destroyed cell without changing state',()=>{const s=custom([[6,7]]);let log=[];const g=new Proxy({}, {get:(o,k)=>k in o?o[k]:(...args)=>{if(k==='fillRect')log.push([o.fillStyle,...args])}});for(const hp of [30,15,0]){s.terrain.cells[7*25+6]=hp;log=[];const before=JSON.stringify(s);drawArena(g,s);assert.equal(JSON.stringify(s),before);assert.ok(log.some(r=>r[0]===(hp===30?'#a7a096':hp===15?'#997e63':'#625749')&&r[1]>=192&&r[1]<224&&r[2]>=224&&r[2]<256))}});

test('64 seeded grid duels finish without invalid ground positions',()=>{
  let rng=602612;const rnd=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
  for(let seed=0;seed<64;seed++){
    const solids=[];for(let x=8;x<=16;x++)for(let y=2;y<=12;y++)if(rnd()<.18)solids.push([x,y]);
    const s=custom(solids);
    for(let i=0;i<1800&&!s.winner;i++){
      tick(s,{dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:{x:s.b.x,y:s.b.y},attack:true},dt);
      check(s);for(const q of [s.p,s.b])assert.ok([q.x,q.y,q.z,q.hp].every(Number.isFinite));
    }
    assert.ok(s.winner,'timeout seed '+seed);
  }
});

/* P5-TEST: explicit preconditions and counterexamples from Vera P5-INT. */
function routeFixture(extra=[]){
  const s=custom([...Array.from({length:7},(_,i)=>[12,i+4]),...extra]);
  s.p.x=300;s.p.y=240;s.b.x=500;s.b.y=240;
  tick(s,idle,dt);check(s);
  assert.ok(s.b.route&&s.b.route.points.length,'blocked direct chase must create a route');
  assert.ok(s.b.route.ttl>1,'route must not expire on next tick');
  return s;
}
test('damage invalidates a still-live route even when the direct path stays blocked',()=>{
  const s=routeFixture([[7,7]]),previous=s.b.route;
  tick(s,{...idle,aim:{x:240,y:240},attack:true},dt);check(s);
  assert.equal(s.terrain.cells[7*25+7],15,'actual terrain damage');
  assert.equal(s.terrainVersion,1);
  assert.ok(s.b.route&&s.b.route.points.length,'wall remains in the way');
  assert.ok(s.b.route!==previous,'do not wait for TTL');
  assert.equal(s.b.route.version,s.terrainVersion);
});
/* Vera P5-TEST-INT: negative controls, a route recomputed every tick or a version bumped on a miss must fail. */
test('unchanged terrain and goal keep the cached route',()=>{
  const s=routeFixture(),previous=s.b.route;
  tick(s,idle,dt);check(s);
  assert.equal(s.terrainVersion,0);
  assert.equal(s.b.route,previous,'route must stay cached while nothing changes');
});
test('a ground attack that hits no cell leaves terrain version and route untouched',()=>{
  const s=routeFixture(),previous=s.b.route,cells=s.terrain.cells.slice();
  tick(s,{...idle,aim:{x:s.p.x-100,y:s.p.y},attack:true},dt);check(s);
  assert.ok(s.p.cd>0,'the attack really fired');
  assert.deepEqual(s.terrain.cells,cells);
  assert.equal(s.terrainVersion,0);
  assert.equal(s.b.route,previous);
});
test('goal movement invalidates a still-live route before TTL expiry',()=>{
  const s=routeFixture(),previous=s.b.route;
  s.p.y+=35;
  tick(s,idle,dt);check(s);
  assert.equal(s.terrainVersion,previous.version,'no damage');
  assert.ok(s.b.route&&s.b.route.points.length,'wall remains in the way');
  assert.ok(s.b.route!==previous,'must replan for displaced goal');
  assert.deepEqual(s.b.route.goal,{x:s.p.x,y:s.p.y});
});
test('landing beside a border cell respects the engine 18px margin',()=>{
  for(const z of [13,-13]){
    const s=custom([[1,7]]);
    s.p.x=18;s.p.y=240;s.p.z=z;s.p.targetZ=0;
    assert.equal(hitsTerrain(s.terrain,s.p.x,s.p.y,15),true,'landing requires relocation');
    tick(s,idle,dt);
    assert.equal(layer(s.p),0,'safe relocation should permit landing');
    check(s);
    assert.ok(s.p.x>=18,'15px collision radius alone is not the arena margin');
  }
});
test('new grid match resets damage, terrain version and state independently',()=>{
  const s=newGame({terrain:true}),pristine=s.terrain.cells.slice(),id=7*25+8;
  s.p.x=220;s.p.y=240;s.p.ax=1;s.p.ay=0;
  attack(s,s.p,s.b);s.p.cd=0;attack(s,s.p,s.b);
  assert.equal(s.terrain.cells[id],0);
  assert.equal(s.terrainVersion,2);
  assert.deepEqual(s.terrainInitial,pristine);
  const fresh=newGame({terrain:true});
  assert.deepEqual(fresh.terrain.cells,pristine);
  assert.deepEqual(fresh.terrainInitial,pristine);
  assert.equal(fresh.terrainVersion,0);
  assert.equal(fresh.p.hp,100);assert.equal(fresh.b.hp,100);
  assert.equal(fresh.winner,null);assert.equal(fresh.effects.length,0);
  assert.ok(fresh.terrain.cells!==fresh.terrainInitial&&fresh.terrain.cells!==s.terrain.cells);
  assert.equal(s.terrain.cells[id],0,'reset must not mutate previous match');
});
test('grid mode retains P1 burrow dodge and delayed bot reaction',()=>{
  // Layer scenario: explicit abilities, the default roster neither digs nor flies.
  const s=newGame({terrain:true,abilities:{p:{burrow:true,fly:true},b:{burrow:true,fly:true}}});
  // cd=.2 is load-bearing: without it the bot strikes before the burrow completes (player at 88 HP after 30 ticks).
  s.b.x=s.p.x+55;s.b.y=s.p.y;s.b.cd=.2;s.p.targetZ=-38;
  for(let i=0;i<30;i++){tick(s,idle,dt);check(s)}
  assert.equal(layer(s.p),-1);assert.equal(layer(s.b),0);
  assert.equal(s.b.targetZ,0);assert.equal(s.p.hp,100);
  for(let i=0;i<40;i++){tick(s,idle,dt);check(s)}
  assert.equal(layer(s.b),-1);assert.ok(s.p.hp<100);
});
