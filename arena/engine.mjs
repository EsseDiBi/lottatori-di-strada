import {CELL,createTerrain,damageCone,sweepTerrain,resolveLanding} from './terrain.mjs';
import {clearGroundSegment,findGroundPath} from './terrain-path.mjs';
export const W=800,H=480;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function unit(x,y){let n=Math.hypot(x,y);return n>0?[x/n,y/n]:[0,0]}
// Roster abilities: burrow and flight are not universal. Each one needs a dedicated move.
// Source: owner order 10.12.2026 ("give Moto Moto a dig move, like Pazza Idea's Grillotalpa"):
// Moto Moto digs (burrowMove), neither fighter flies, Il Pro neither digs nor flies.
// Owner directive 07.12.2026: change these flags only by the owner's decision.
export const ROSTER={motomoto:{name:'Moto Moto',burrow:true,fly:false,burrowMove:'Grillotalpa'},ilpro:{name:'Il Pro',burrow:false,fly:false}};
// Grillotalpa: surfacing from underground erupts under a grounded opponent within radius.
// maxUnder (s) forces the surfacing, recharge (s) refuses a new dig after each surfacing.
export const GRILLOTALPA={damage:17,radius:60,maxUnder:2.5,recharge:3};
const abilitiesOf=a=>({burrow:!!a?.burrow,fly:!!a?.fly});
// The dig move name travels in the state (for the UI title); null when unnamed or unable.
const burrowMoveOf=a=>a?.burrow&&a.burrowMove?String(a.burrowMove):null;
export function newGame({terrain=false,abilities}={}){const s={p:{x:180,y:240,z:0,targetZ:0,hp:100,cd:0,digCd:0,underTime:0,ax:1,ay:0,can:abilitiesOf(abilities?.p??ROSTER.motomoto),burrowMove:burrowMoveOf(abilities?.p??ROSTER.motomoto)},b:{x:620,y:240,z:0,targetZ:0,hp:100,cd:0,digCd:0,underTime:0,ax:-1,ay:0,observedLayer:0,observeTime:0,layerCd:0,detour:0,fleeT:0,fleeX:0,fleeY:0,can:abilitiesOf(abilities?.b??ROSTER.ilpro),burrowMove:burrowMoveOf(abilities?.b??ROSTER.ilpro)},objects:[{x:400,y:160,r:24,hp:45},{x:400,y:320,r:24,hp:45}],effects:[],winner:null};if(terrain){s.objects=[];s.terrain=createTerrain(25,15,[[12,4],[13,4],[12,5],[13,5],[12,9],[13,9],[12,10],[13,10],[8,7],[16,7]]);s.terrainInitial=s.terrain.cells.slice();s.terrainVersion=0;}return s}
export const layer=f=>f.z>12?1:f.z< -12?-1:0;
// A fighter without f.can has no abilities: only the ground layer is reachable.
export function canReach(f,z){return z<0?!!f.can?.burrow:z>0?!!f.can?.fly:z===0}
// A new dig is refused while recharging or out of underground time; returning is always accepted.
const digLocked=f=>(f.digCd||0)>0||(f.underTime||0)>=GRILLOTALPA.maxUnder;
export function toggle(f,z){if(!canReach(f,z))return false;if(z<0&&f.targetZ!==z&&digLocked(f))return false;f.targetZ=f.targetZ===z?0:z;return true}
export function move(s,f,dx,dy,dt){const [ux,uy]=unit(dx,dy);let speed=layer(f)===-1?100:155;let x=clamp(f.x+ux*speed*dt,18,W-18),y=clamp(f.y+uy*speed*dt,18,H-18);if(s.terrain){const q=sweepTerrain(s.terrain,f.x,f.y,x-f.x,y-f.y,15,layer(f));f.x=q.x;f.y=q.y;return}if(layer(f)===0){for(const o of s.objects){if(o.hp<=0)continue;const d=Math.hypot(x-o.x,y-o.y);if(d<o.r+15){const [nx,ny]=unit(x-o.x,y-o.y);x=o.x+(nx||(!ny?1:0))*(o.r+15);y=o.y+ny*(o.r+15)}}}f.x=clamp(x,18,W-18);f.y=clamp(y,18,H-18)}
export function attack(s,f,t){if(s.winner||f.cd>0||f.hp<=0)return;f.cd=.42;const l=layer(f);const hit=o=>{const dx=o.x-f.x,dy=o.y-f.y,d=Math.hypot(dx,dy);return d<85 && (d<22||(dx*f.ax+dy*f.ay)/d>.42)};if(layer(t)===l&&hit(t)&&(!s.terrain||l!==0||clearGroundSegment(s.terrain,f,t,.01,18)))t.hp=Math.max(0,t.hp-12);if(l===0)for(const o of s.objects)if(o.hp>0&&hit(o)){o.hp=Math.max(0,o.hp-15);s.effects.push({x:o.x,y:o.y,t:.35,kind:'debris'})}if(s.terrain&&l===0){const changes=damageCone(s.terrain,f.x,f.y,f.ax,f.ay,85,15,l);if(changes.length){s.terrainVersion++;for(const c of changes)s.effects.push({x:(c.x+.5)*CELL,y:(c.y+.5)*CELL,t:.35,kind:'debris'})}}s.effects.push({x:f.x+f.ax*48,y:f.y+f.ay*48,z:f.z,t:.18,kind:'attack'});if(t.hp===0)s.winner=f===s.p?'Moto Moto':'Il Pro'}
// The bot reacts to visible layer changes, not the player's input/intent.
// A stable observation and a separate transition cooldown create a dodge window.
export const BOT_REACTION=.65,BOT_LAYER_COOLDOWN=1.4;
function updateBotLayer(b,p,dt){
  b.layerCd=Math.max(0,b.layerCd-dt);
  const observed=layer(p);
  if(observed!==b.observedLayer){b.observedLayer=observed;b.observeTime=0}
  else b.observeTime+=dt;
  // An unreachable layer is not followed: the bot stays on, or returns to, the ground.
  let target=observed===1?65:observed===-1?-38:0;if(!canReach(b,target)||(target<0&&digLocked(b)))target=0;
  if(b.observeTime>=BOT_REACTION&&b.layerCd===0&&b.targetZ!==target){
    b.targetZ=target;b.layerCd=BOT_LAYER_COOLDOWN;
  }
}
// Bot pathing: a straight chase into an obstacle stalls, because move() pushes the bot
// radially back by exactly its advance. If an intact obstacle cuts the straight line, add a
// tangential component and slide around it (move() still resolves every collision).
// The orbit side is chosen once (the bot's own side, exact ties -> +1) and kept while the
// path stays blocked, so the bot never flip-flops; it resets as soon as the line is clear.
function blockingObstacle(s,b,p){
  const dx=p.x-b.x,dy=p.y-b.y,len2=dx*dx+dy*dy;
  if(layer(b)!==0||len2===0)return null;
  let best=null,bestT=Infinity;
  for(const o of s.objects){
    if(o.hp<=0)continue;
    const t=clamp(((o.x-b.x)*dx+(o.y-b.y)*dy)/len2,0,1);
    if(t<=0)continue; // obstacle behind, or bot on its surface heading away/tangent
    if(Math.hypot(b.x+dx*t-o.x,b.y+dy*t-o.y)<o.r+14&&t<bestT){best=o;bestT=t}
  }
  return best;
}
function botSteer(s,b,p){
  const [ux,uy]=unit(p.x-b.x,p.y-b.y),o=blockingObstacle(s,b,p);
  if(!o){b.detour=0;return [ux,uy]}
  const [rx,ry]=unit(b.x-o.x,b.y-o.y);
  if(!b.detour)b.detour=(rx*uy-ry*ux)<0?-1:1;
  let sx=ux-ry*b.detour,sy=uy+rx*b.detour;
  // In contact, drop the inward radial part: move() would cancel it and the orbit would
  // slow to ~155/sqrt(2), letting a player circle the obstacle forever (review Vera P1-INT).
  if(Math.hypot(b.x-o.x,b.y-o.y)<=o.r+15+.5){const k=sx*rx+sy*ry;if(k<0){sx-=k*rx;sy-=k*ry}}
  return [sx,sy];
}
// Keep the previous non-ground layer until a safe landing is available.
function advanceAltitude(s,f,dt){
  const dz=f.targetZ-f.z,next=f.z+Math.sign(dz)*Math.min(Math.abs(dz),140*dt);
  if(s.terrain&&layer(f)!==0&&next>=-12&&next<=12){
    let landing=resolveLanding(s.terrain,f.x,f.y,15,{margin:18,maxShift:64});
    // An unauthorized layer can only come from invalid external state today.
    // Recover to a collision-free ground candidate anywhere in the arena, but
    // retain the bounded landing rule for fighters with the current ability.
    if(!landing&&!canReach(f,f.z)){
      landing=resolveLanding(s.terrain,f.x,f.y,15,{margin:18,maxShift:Math.hypot(s.terrain.cols*CELL,s.terrain.rows*CELL)});
    }
    // A completely blocked map has no safe landing: never force an overlap.
    if(!landing){f.z=Math.sign(f.z)*13;return;}
    f.x=landing.x;f.y=landing.y;
  }
  f.z=next;
}
// Timers, forced surfacing and the eruption once per surfacing (after any landing shift).
function grillotalpa(s,f,dt){
  f.digCd=Math.max(0,(f.digCd||0)-dt);const was=layer(f);
  if(was===-1){f.underTime=(f.underTime||0)+dt;if(f.underTime>=GRILLOTALPA.maxUnder)f.targetZ=0}
  else if(f.targetZ<0&&(f.digCd>0||(f.underTime||0)>=GRILLOTALPA.maxUnder))f.targetZ=0;
  advanceAltitude(s,f,dt);
  if(was!==-1||layer(f)!==0)return;
  f.underTime=0;if(!f.can?.burrow)return;
  f.digCd=GRILLOTALPA.recharge;s.effects.push({kind:'eruption',t:.4,x:f.x,y:f.y});
  const t=f===s.p?s.b:s.p;
  if(s.winner||t.hp<=0||layer(t)!==0||Math.hypot(t.x-f.x,t.y-f.y)>GRILLOTALPA.radius)return;
  t.hp=Math.max(0,t.hp-GRILLOTALPA.damage);if(t.hp===0)s.winner=f===s.p?'Moto Moto':'Il Pro';
}
// The CPU feels the ground shake: once it has seen the player underground for BOT_REACTION,
// a grounded CPU backs away below BOT_FLEE.radius, holds still up to BOT_FLEE.hold (hysteresis:
// no flip-flop on the border) and chases as before beyond it.
// Blocked (wall, corner, obstacle): it tries both perpendiculars of the flee direction, keeps the
// one that ends farther from the player (exact ties -> the first) and holds it for BOT_FLEE.slide s.
export const BOT_FLEE={radius:110,hold:140,slide:.5};
function botFlee(s,b,p,dt){
  if(layer(b)!==0||b.observedLayer!==-1||b.observeTime<BOT_REACTION||layer(p)!==-1){b.fleeT=0;return false}
  const d=Math.hypot(p.x-b.x,p.y-b.y);
  if(d>=BOT_FLEE.hold){b.fleeT=0;return false}
  b.route=null;b.detour=0;
  if(d>=BOT_FLEE.radius){b.fleeT=0;return true}
  const x0=b.x,y0=b.y,want=.5*155*dt,moved=()=>Math.hypot(b.x-x0,b.y-y0);
  if(b.fleeT>0){b.fleeT=Math.max(0,b.fleeT-dt);move(s,b,b.fleeX,b.fleeY,dt);if(moved()<want)b.fleeT=0;return true}
  let [ux,uy]=unit(x0-p.x,y0-p.y);if(!ux&&!uy)ux=1;
  move(s,b,ux,uy,dt);if(moved()>=want)return true;
  let best=null;
  for(const [dx,dy] of [[-uy,ux],[uy,-ux]]){b.x=x0;b.y=y0;move(s,b,dx,dy,dt);const n=Math.hypot(b.x-p.x,b.y-p.y);if(!best||n>best.n)best={n,x:b.x,y:b.y,dx,dy}}
  b.x=best.x;b.y=best.y;b.fleeX=best.dx;b.fleeY=best.dy;b.fleeT=BOT_FLEE.slide;return true;
}
function gridBot(s,b,p,dt){
  const t=s.terrain,d=Math.hypot(p.x-b.x,p.y-b.y);
  if(layer(b)!==0){b.route=null;if(d>56)move(s,b,p.x-b.x,p.y-b.y,dt);else if(layer(p)===layer(b))attack(s,b,p);return}
  const target=resolveLanding(t,p.x,p.y,15,{margin:18,maxShift:64});
  if(target&&clearGroundSegment(t,b,target,15,18)){
    b.route=null;
    if(d>56||!clearGroundSegment(t,b,p,.01,18)){
      const n=Math.hypot(target.x-b.x,target.y-b.y);if(n>1e-6)move(s,b,target.x-b.x,target.y-b.y,Math.min(dt,n/155));
    }else if(layer(p)===0)attack(s,b,p);
    return;
  }
  const route=b.route;
  if(!route||route.version!==s.terrainVersion||route.ttl<=0||!target||Math.hypot(target.x-route.goal.x,target.y-route.goal.y)>24||
     (route.points.length&&!clearGroundSegment(t,b,route.points[0],15,18))){
    b.route=target?{points:findGroundPath(t,b,target,15,{margin:18})||[],goal:target,version:s.terrainVersion,ttl:12}:null;
  }
  if(b.route){
    b.route.ttl--;
    while(b.route.points.length&&Math.hypot(b.route.points[0].x-b.x,b.route.points[0].y-b.y)<.01)b.route.points.shift();
    const q=b.route.points[0];if(q){const n=Math.hypot(q.x-b.x,q.y-b.y);move(s,b,q.x-b.x,q.y-b.y,Math.min(dt,n/155));return;}
  }
  // No graph route: approach the target, then attack a nearby solid cell.
  move(s,b,p.x-b.x,p.y-b.y,dt);
  let nearest=null,best=85;
  for(let i=0;i<t.cells.length;i++)if(t.cells[i]>0){
    const x=(i%t.cols+.5)*CELL,y=(Math.floor(i/t.cols)+.5)*CELL,n=Math.hypot(x-b.x,y-b.y);
    if(n<best){best=n;nearest={x,y};}
  }
  if(nearest){[b.ax,b.ay]=unit(nearest.x-b.x,nearest.y-b.y);attack(s,b,p);}
}
export function tick(s,input,dt){if(s.winner)return;for(const f of [s.p,s.b]){f.cd=Math.max(0,f.cd-dt);if(!canReach(f,f.targetZ))f.targetZ=0;grillotalpa(s,f,dt);if(s.winner)return}const p=s.p,b=s.b;move(s,p,input.dx,input.dy,dt);if(input.aim){const [x,y]=unit(input.aim.x-p.x,input.aim.y-p.y);if(x||y){p.ax=x;p.ay=y}}if(input.attack)attack(s,p,b);if(s.winner)return;const [x,y]=unit(p.x-b.x,p.y-b.y);b.ax=x;b.ay=y;updateBotLayer(b,p,dt);if(botFlee(s,b,p,dt));else if(s.terrain)gridBot(s,b,p,dt);else if(Math.hypot(p.x-b.x,p.y-b.y)>56)move(s,b,...botSteer(s,b,p),dt);else{b.detour=0;move(s,b,0,0,dt);if(layer(b)===layer(p))attack(s,b,p)}for(const e of s.effects)e.t-=dt;s.effects=s.effects.filter(e=>e.t>0)}
