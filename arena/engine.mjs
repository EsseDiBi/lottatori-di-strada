import {CELL,createTerrain,damageCone,sweepTerrain,resolveLanding} from './terrain.mjs';
import {clearGroundSegment,findGroundPath} from './terrain-path.mjs';
export const W=800,H=480;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function unit(x,y){let n=Math.hypot(x,y);return n>0?[x/n,y/n]:[0,0]}
// Roster abilities: burrow and flight are not universal. Each one needs a dedicated move.
// Source: MOVESET in the original index.html (motomoto: Sushi/Placcaggio/Mischia/Meta;
// ilpro: Formula noiosa/Placcaggio/Teorema/Assolo di contrabbasso), neither digs nor flies.
// Owner directive 07.12.2026: change these flags only by the owner's decision.
export const ROSTER={motomoto:{name:'Moto Moto',burrow:false,fly:false},ilpro:{name:'Il Pro',burrow:false,fly:false}};
const abilitiesOf=a=>({burrow:!!a?.burrow,fly:!!a?.fly});
export function newGame({terrain=false,abilities}={}){const s={p:{x:180,y:240,z:0,targetZ:0,hp:100,cd:0,ax:1,ay:0,can:abilitiesOf(abilities?.p??ROSTER.motomoto)},b:{x:620,y:240,z:0,targetZ:0,hp:100,cd:0,ax:-1,ay:0,observedLayer:0,observeTime:0,layerCd:0,detour:0,can:abilitiesOf(abilities?.b??ROSTER.ilpro)},objects:[{x:400,y:160,r:24,hp:45},{x:400,y:320,r:24,hp:45}],effects:[],winner:null};if(terrain){s.objects=[];s.terrain=createTerrain(25,15,[[12,4],[13,4],[12,5],[13,5],[12,9],[13,9],[12,10],[13,10],[8,7],[16,7]]);s.terrainInitial=s.terrain.cells.slice();s.terrainVersion=0;}return s}
export const layer=f=>f.z>12?1:f.z< -12?-1:0;
// A fighter without f.can has no abilities: only the ground layer is reachable.
export function canReach(f,z){return z<0?!!f.can?.burrow:z>0?!!f.can?.fly:z===0}
export function toggle(f,z){if(!canReach(f,z))return false;f.targetZ=f.targetZ===z?0:z;return true}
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
  let target=observed===1?65:observed===-1?-38:0;if(!canReach(b,target))target=0;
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
    // Only ground entry must be clear of the other fighter. Normal movement
    // retains its contact rules; do not make fighters global obstacles.
    const other=f===s.p?s.b:s.p;
    const avoid=layer(other)===0?{x:other.x,y:other.y,r:15}:null;
    let landing=resolveLanding(s.terrain,f.x,f.y,15,{margin:18,maxShift:64,avoid});
    // An unauthorized layer can only come from invalid external state today.
    // Recover to a collision-free ground candidate anywhere in the arena, but
    // retain the bounded landing rule for fighters with the current ability.
    if(!landing&&!canReach(f,f.z)){
      landing=resolveLanding(s.terrain,f.x,f.y,15,{margin:18,maxShift:Math.hypot(s.terrain.cols*CELL,s.terrain.rows*CELL),avoid});
    }
    // A completely blocked map has no safe landing: never force an overlap.
    if(!landing){
      // A blocked air/underground crossover must not hover indefinitely at the
      // surface or pass through solid terrain. Cancel back to the authorized
      // starting layer; an ordinary landing request (target 0) stays pending.
      if(canReach(f,f.z)&&Math.sign(f.targetZ)===-Math.sign(f.z)&&canReach(f,f.targetZ)){
        f.targetZ=f.z>0?65:-38;
      }
      f.z=Math.sign(f.z)*13;return;
    }
    f.x=landing.x;f.y=landing.y;
  }
  f.z=next;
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
// Resolve departures before ground entries. For simultaneous entries, alternate
// priority after a successful entry; a fully blocked tick must not consume it.
// This is deterministic within a match and does not change ordinary XY contacts.
function advanceAltitudes(s,dt){
  const fighters=[s.p,s.b];
  for(const f of fighters){f.cd=Math.max(0,f.cd-dt);if(!canReach(f,f.targetZ))f.targetZ=0;}
  if(!s.terrain){for(const f of fighters)advanceAltitude(s,f,dt);return;}
  const entering=[],other=[];
  for(const f of fighters){
    const dz=f.targetZ-f.z,next=f.z+Math.sign(dz)*Math.min(Math.abs(dz),140*dt);
    (layer(f)!==0&&next>=-12&&next<=12?entering:other).push(f);
  }
  for(const f of other)advanceAltitude(s,f,dt);
  if(entering.length===2&&s.landingPriority==='b')entering.reverse();
  for(const f of entering)advanceAltitude(s,f,dt);
  if(entering.length===2&&entering.some(f=>layer(f)===0))s.landingPriority=entering[0]===s.p?'b':'p';
}
export function tick(s,input,dt){if(s.winner)return;advanceAltitudes(s,dt);const p=s.p,b=s.b;move(s,p,input.dx,input.dy,dt);if(input.aim){const [x,y]=unit(input.aim.x-p.x,input.aim.y-p.y);if(x||y){p.ax=x;p.ay=y}}if(input.attack)attack(s,p,b);if(s.winner)return;const [x,y]=unit(p.x-b.x,p.y-b.y);b.ax=x;b.ay=y;updateBotLayer(b,p,dt);if(s.terrain)gridBot(s,b,p,dt);else if(Math.hypot(p.x-b.x,p.y-b.y)>56)move(s,b,...botSteer(s,b,p),dt);else{b.detour=0;move(s,b,0,0,dt);if(layer(b)===layer(p))attack(s,b,p)}for(const e of s.effects)e.t-=dt;s.effects=s.effects.filter(e=>e.t>0)}
