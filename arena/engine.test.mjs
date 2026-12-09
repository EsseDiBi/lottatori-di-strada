import test from 'node:test';import assert from 'node:assert/strict';import {newGame,unit,attack,toggle,tick,layer} from './engine.mjs';
// Layer scenarios need explicit abilities: the default roster neither digs nor flies (see roster-abilities.test.mjs).
const BOTH={burrow:true,fly:true},layered=()=>newGame({abilities:{p:BOTH,b:BOTH}});
test('diagonal normalized',()=>assert.ok(Math.abs(Math.hypot(...unit(1,1))-1)<1e-9));
test('attack direction and destructible object',()=>{const s=newGame();s.p.x=350;s.p.y=160;for(let i=0;i<3;i++){s.p.cd=0;attack(s,s.p,s.b)}assert.equal(s.objects[0].hp,0)});
test('different layers prevent melee damage',()=>{const s=newGame();s.b.x=210;s.b.y=240;s.b.z=60;attack(s,s.p,s.b);assert.equal(s.b.hp,100)});
test('burrow transitions',()=>{const s=layered();toggle(s.p,-38);for(let i=0;i<30;i++)tick(s,{dx:0,dy:0},1/60);assert.equal(layer(s.p),-1)});
const step=(s,n)=>{for(let i=0;i<n;i++)tick(s,{dx:0,dy:0},1/60)};
test('burrow creates an actual dodge window against close bot',()=>{const s=layered();s.b.x=s.p.x+55;s.b.cd=.2;toggle(s.p,-38);step(s,30);assert.equal(layer(s.p),-1);assert.equal(layer(s.b),0);assert.equal(s.b.targetZ,0);assert.equal(s.p.hp,100);step(s,40);assert.equal(layer(s.b),-1);assert.ok(s.p.hp<100)});
test('air transition is observed rather than copied instantly',()=>{const s=layered();toggle(s.p,65);step(s,30);assert.equal(layer(s.p),1);assert.equal(layer(s.b),0);step(s,50);assert.equal(layer(s.b),1)});
test('brief layer feint does not trigger bot transition',()=>{const s=layered();toggle(s.p,-38);for(let i=0;i<15;i++){step(s,1);assert.equal(s.b.targetZ,0,`frame ${i}`)}toggle(s.p,-38);for(let i=0;i<45;i++){step(s,1);assert.equal(s.b.targetZ,0,`frame ${15+i}`)}assert.equal(layer(s.b),0)});
test('bot cannot reverse layer during cooldown and eventually returns',()=>{const s=layered();toggle(s.p,-38);step(s,60);assert.equal(layer(s.b),-1);toggle(s.p,-38);step(s,50);assert.equal(layer(s.p),0);assert.equal(s.b.targetZ,-38);step(s,70);assert.equal(layer(s.b),0)});
test('KO and reset remain possible',()=>{const s=newGame();for(let i=0;i<1800&&!s.winner;i++)tick(s,{dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:{x:s.b.x,y:s.b.y},attack:true},1/60);assert.ok(s.winner);assert.equal(newGame().p.hp,100);assert.equal(newGame().b.observeTime,0)});
// Bot pathing around intact obstacles (player idle, everyone on the ground layer).
const clearOf=s=>layer(s.b)!==0||s.objects.every(o=>o.hp<=0||Math.hypot(s.b.x-o.x,s.b.y-o.y)>=o.r+15-.001);
function chase(px,py,bx,by,untilHit=true,n=600){const s=newGame();s.p.x=px;s.p.y=py;s.b.x=bx;s.b.y=by;let inside=false,flips=0,side=0,i=0;for(;i<n&&!s.winner&&!(untilHit&&s.p.hp<100);i++){step(s,1);if(!clearOf(s))inside=true;if(s.b.detour&&side&&s.b.detour!==side)flips++;if(s.b.detour)side=s.b.detour}return {s,inside,flips,frames:i}}
for(const [name,px,py,bx,by,k] of [['upper obstacle, horizontal',320,160,480,160,0],['upper obstacle, vertical',400,100,400,220,0],['lower obstacle, horizontal',320,320,480,320,1],['lower obstacle, vertical',400,380,400,260,1],['upper obstacle, bot on the left',480,160,320,160,0]]){
  test(`bot gets around ${name} within 600 ticks`,()=>{const r=chase(px,py,bx,by);assert.ok(r.s.p.hp<100,`player still at full HP after ${r.frames} ticks`);assert.equal(r.s.objects[k].hp,45,'went around, obstacle untouched')});
  test(`bot never enters ${name}`,()=>{const r=chase(px,py,bx,by,false);assert.equal(r.s.winner,'Il Pro','whole fight checked');assert.equal(r.inside,false);assert.equal(r.flips,0,'orbit side never flips')});
}
test('obstacle pathing is deterministic',()=>{const a=chase(320,160,480,160).s,b=chase(320,160,480,160).s;assert.deepEqual(a,b)});
test('detour state starts clear and resets once the line is free',()=>{assert.equal(newGame().b.detour,0);const s=newGame();s.p.x=320;s.p.y=160;s.b.x=480;s.b.y=160;step(s,1);assert.notEqual(s.b.detour,0);s.objects[0].hp=0;step(s,1);assert.equal(s.b.detour,0)});
// Review Vera P1-INT: a bot that lands (from air or underground) on top of an obstacle while
// already within reach must be pushed out, and in contact it must orbit at near full speed.
for(const z of [65,-38])test(`bot landing from z=${z} onto an obstacle is pushed out`,()=>{const s=layered();s.p.x=380;s.p.y=160;s.b.x=397;s.b.y=187;s.b.z=s.b.targetZ=z;s.b.observedLayer=layer(s.b);s.b.layerCd=0;let landed=false;for(let i=0;i<240&&!s.winner;i++){step(s,1);if(layer(s.b)===0){landed=true;assert.ok(clearOf(s),`inside obstacle at frame ${i}`)}}assert.ok(landed)});
test('bot orbits an obstacle at near full speed while in contact',()=>{const s=newGame(),o=s.objects[0];s.p.x=400-70;s.p.y=160;s.b.x=400+39;s.b.y=160;const a0=Math.atan2(s.b.y-o.y,s.b.x-o.x);step(s,10);const d=Math.hypot(s.b.x-o.x,s.b.y-o.y);let da=Math.abs(Math.atan2(s.b.y-o.y,s.b.x-o.x)-a0);assert.ok(d<o.r+15+1,'still in contact');assert.ok(da*39/(10/60)>140,`orbit speed ${(da*39*6).toFixed(0)} px/s`)});
