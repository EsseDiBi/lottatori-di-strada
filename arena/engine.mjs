export const W=800,H=480;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function unit(x,y){let n=Math.hypot(x,y);return n>0?[x/n,y/n]:[0,0]}
export function newGame(){return {p:{x:180,y:240,z:0,targetZ:0,hp:100,cd:0,ax:1,ay:0},b:{x:620,y:240,z:0,targetZ:0,hp:100,cd:0,ax:-1,ay:0,observedLayer:0,observeTime:0,layerCd:0,detour:0},objects:[{x:400,y:160,r:24,hp:45},{x:400,y:320,r:24,hp:45}],effects:[],winner:null}}
export const layer=f=>f.z>12?1:f.z< -12?-1:0;
export function toggle(f,z){f.targetZ=f.targetZ===z?0:z}
export function move(s,f,dx,dy,dt){const [ux,uy]=unit(dx,dy);let speed=layer(f)===-1?100:155;let x=clamp(f.x+ux*speed*dt,18,W-18),y=clamp(f.y+uy*speed*dt,18,H-18);if(layer(f)===0){for(const o of s.objects){if(o.hp<=0)continue;const d=Math.hypot(x-o.x,y-o.y);if(d<o.r+15){const [nx,ny]=unit(x-o.x,y-o.y);x=o.x+(nx||(!ny?1:0))*(o.r+15);y=o.y+ny*(o.r+15)}}}f.x=clamp(x,18,W-18);f.y=clamp(y,18,H-18)}
export function attack(s,f,t){if(s.winner||f.cd>0||f.hp<=0)return;f.cd=.42;const l=layer(f);const hit=o=>{const dx=o.x-f.x,dy=o.y-f.y,d=Math.hypot(dx,dy);return d<85 && (d<22||(dx*f.ax+dy*f.ay)/d>.42)};if(layer(t)===l&&hit(t))t.hp=Math.max(0,t.hp-12);if(l===0)for(const o of s.objects)if(o.hp>0&&hit(o)){o.hp=Math.max(0,o.hp-15);s.effects.push({x:o.x,y:o.y,t:.35,kind:'debris'})}s.effects.push({x:f.x+f.ax*48,y:f.y+f.ay*48,z:f.z,t:.18,kind:'attack'});if(t.hp===0)s.winner=f===s.p?'Moto Moto':'Il Pro'}
// The bot reacts to visible layer changes, not the player's input/intent.
// A stable observation and a separate transition cooldown create a dodge window.
export const BOT_REACTION=.65,BOT_LAYER_COOLDOWN=1.4;
function updateBotLayer(b,p,dt){
  b.layerCd=Math.max(0,b.layerCd-dt);
  const observed=layer(p);
  if(observed!==b.observedLayer){b.observedLayer=observed;b.observeTime=0}
  else b.observeTime+=dt;
  const target=observed===1?65:observed===-1?-38:0;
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
export function tick(s,input,dt){if(s.winner)return;for(const f of [s.p,s.b]){f.cd=Math.max(0,f.cd-dt);let dz=f.targetZ-f.z;f.z+=Math.sign(dz)*Math.min(Math.abs(dz),140*dt)}const p=s.p,b=s.b;move(s,p,input.dx,input.dy,dt);if(input.aim){const [x,y]=unit(input.aim.x-p.x,input.aim.y-p.y);if(x||y){p.ax=x;p.ay=y}}if(input.attack)attack(s,p,b);if(s.winner)return;const [x,y]=unit(p.x-b.x,p.y-b.y);b.ax=x;b.ay=y;updateBotLayer(b,p,dt);if(Math.hypot(p.x-b.x,p.y-b.y)>56)move(s,b,...botSteer(s,b,p),dt);else{b.detour=0;move(s,b,0,0,dt);if(layer(b)===layer(p))attack(s,b,p)}for(const e of s.effects)e.t-=dt;s.effects=s.effects.filter(e=>e.t>0)}
