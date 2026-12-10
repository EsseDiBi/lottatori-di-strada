// Diagnostic QA for the P1 candidate; run: node arena/tools/qa_bot.mjs
// No browser, no random external state. A blocked pursuit exits 1.
import assert from 'node:assert/strict';
import {newGame,tick,toggle,layer,W,H} from '../engine.mjs';
// Layer scenarios: explicit abilities. Default roster (P6-GRILLOTALPA, owner order 10.12.2026): Moto Moto digs (Grillotalpa), nobody flies.
const LAYERS={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};
const DT=1/60;
const idle={dx:0,dy:0};
function validate(s){
  for(const f of [s.p,s.b]){
    assert.ok([f.x,f.y,f.z,f.hp,f.cd].every(Number.isFinite),'finite fighter state');
    assert.ok(f.x>=18&&f.x<=W-18&&f.y>=18&&f.y<=H-18,'arena bounds');
    assert.ok(f.hp>=0&&f.hp<=100&&f.cd>=0,'health/cooldown bounds');
  }
  for(const o of s.objects)assert.ok(Number.isFinite(o.hp)&&o.hp>=0&&o.hp<=45,'object health bounds');
}
function obstacleScenario(blocked){
  const s=newGame();s.p.x=320;s.p.y=160;s.b.x=480;s.b.y=160;
  if(!blocked)s.objects[0].hp=0;
  for(let i=0;i<1800&&!s.winner;i++){tick(s,idle,DT);validate(s)}
  return {playerHP:s.p.hp,botHP:s.b.hp,botX:s.b.x,botY:s.b.y,obstacleHP:s.objects[0].hp,winner:s.winner};
}
const clear=obstacleScenario(false),blocked=obstacleScenario(true);
// Extra blocked layouts (vertical approach, lower obstacle, mirrored); same stall definition,
// plus the bot must never be inside an intact obstacle while on the ground.
function blockedAt(px,py,bx,by,k){
  const s=newGame();s.p.x=px;s.p.y=py;s.b.x=bx;s.b.y=by;let minClearance=Infinity;
  for(let i=0;i<1800&&!s.winner;i++){
    tick(s,idle,DT);validate(s);
    if(layer(s.b)===0)for(const o of s.objects)if(o.hp>0)minClearance=Math.min(minClearance,Math.hypot(s.b.x-o.x,s.b.y-o.y)-(o.r+15));
  }
  return {from:[bx,by],to:[px,py],playerHP:s.p.hp,obstacleHP:s.objects[k].hp,winner:s.winner,minClearance};
}
const extra=[blockedAt(400,100,400,220,0),blockedAt(320,320,480,320,1),blockedAt(400,380,400,260,1),blockedAt(480,160,320,160,0)];
const extraStuck=extra.some(r=>r.playerHP===100&&r.obstacleHP===45&&!r.winner),penetration=extra.some(r=>r.minClearance< -.001);
assert.equal(clear.winner,'Il Pro','control: unobstructed pursuit reaches KO');
const stuck=(blocked.playerHP===100&&blocked.obstacleHP===45&&!blocked.winner)||extraStuck;
const outcomes={};let longestFrames=0;
for(let seed=1;seed<=64;seed++){
  let rng=seed;
  const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  const s=newGame({abilities:LAYERS});let frames=0;
  for(;frames<3600&&!s.winner;frames++){
    if(frames%60===0&&rand()<.4)toggle(s.p,rand()<.5?-38:65);
    tick(s,{dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:{x:s.b.x,y:s.b.y},attack:true},DT);
    validate(s);
  }
  const outcome=s.winner??'timeout';outcomes[outcome]=(outcomes[outcome]??0)+1;
  longestFrames=Math.max(longestFrames,frames);
}
console.log(JSON.stringify({clear,blocked,extra,stuck,penetration,stress:{seeds:64,outcomes,longestFrames}},null,2));
// Win rate describes this scripted strategy only, not human balance.
if(stuck||outcomes.timeout){console.error('FAIL: pursuit stall or stress timeout');process.exitCode=1;}
else if(penetration){console.error('FAIL: bot entered an intact obstacle');process.exitCode=1;}
else console.log('PASS: no pursuit stall or stress timeout');
