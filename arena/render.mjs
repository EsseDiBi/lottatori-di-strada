// Original provisional pixel sprites; drawing only, never modifies simulation state.
// Local sprite coordinates: 16x22 logical pixels, 2 canvas pixels per logical pixel.
export const PALETTES = {
  moto: {shirt:'#bd3c44',light:'#e65c61',dark:'#852b39',pants:'#eee5ce',sock:'#bd3c44',hair:'#392d29',skin:'#e4b38b',skinDark:'#aa7455'},
  pro: {shirt:'#43465f',light:'#68748e',dark:'#292c43',pants:'#353646',sock:'#292c43',hair:'#352a28',skin:'#e4b38b',skinDark:'#aa7455'}
};
const outline='#26242c';
const rect=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
export function direction(ax,ay){return (Math.round(Math.atan2(ay,ax)/(Math.PI/4))+8)%8}
export function drawFighter(g,f,kind,now=0,deferOverlay=false){
  const p=PALETTES[kind],x=Math.round(f.x),ground=Math.round(f.y),z=Math.max(0,f.z);
  ellipse(g,x,ground,Math.max(0,18-z*.06),Math.max(0,7-z*.035),'#26392b88');
  if(f.z< -12){
    // Scava: no body silhouette, only ground disturbance, plus HP and aim indicator.
    rect(g,x-18,ground-3,36,9,'#533d2e');rect(g,x-14,ground-8,28,12,'#805232');
    rect(g,x-8,ground-12,16,8,'#b38a57');rect(g,x-4,ground-14,8,4,'#c9a477');
    // A small original team-colored pennant identifies the burrow without revealing the body.
    rect(g,x-4,ground-14,8,2,p.light);
    if(kind==='moto')rect(g,x-4,ground-18,4,4,p.light);
    else rect(g,x,ground-18,4,4,p.light);
    for(let i=0;i<3;i++){const dx=((Math.floor(now/110)+i*5)%13-6)*3;rect(g,x+dx,ground+3+(i%2)*4,4,3,'#9b7952')}
  }else{
    const y=Math.round(ground-z),d=direction(f.ax,f.ay),back=d>=5&&d<=7,side=d===0||d===4;
    const hx=d===0||d===1||d===7?2:d===3||d===4||d===5?-2:0;
    const r=(a,b,w,h,c)=>rect(g,x-16+a*2,y-36+b*2,w*2,h*2,c);
    // Sturdy rugby player vs narrow-waisted formal fighter. All pixel edges integral.
    const wide=kind==='moto';
    r(3,14,5,7,outline);r(9,14,4,7,outline);
    r(4,14,3,4,p.pants);r(10,14,2,4,p.pants);r(4,18,3,2,p.sock);r(10,18,2,2,p.sock);
    r(wide?1:2,7,wide?14:12,9,outline);r(wide?2:3,8,wide?12:10,7,p.shirt);
    r(wide?2:3,9,2,5,p.light);r(11,10,2,5,p.dark);
    if(wide){r(4,8,8,1,'#eee5ce');r(6,9,2,2,'#eee5ce');r(11,9,2,2,'#eee5ce')}
    else{r(2,8,2,6,'#eee5ce');r(12,8,2,6,'#eee5ce');r(4,8,8,7,p.shirt);if(!back){r(7,8,2,3,'#eee5ce');r(6,9,4,1,outline)}}
    // Hands shift toward the attack direction during the first part of the cooldown.
    const reach=f.cd>.29?2:0;
    r(0+(hx>0?reach:0),10,3,5,outline);r(1+(hx>0?reach:0),11,2,3,p.skinDark);
    r(13-(hx<0?reach:0),10,3,5,outline);r(13-(hx<0?reach:0),11,2,3,p.skin);
    r(4+hx,0,8,9,outline);r(5+hx,1,6,7,p.skin);r(5+hx,1,6,2,p.hair);
    if(back){r(5+hx,3,6,4,p.hair)}else{
      r(5+hx,4,1,1,outline);r(10+hx,4,1,1,outline);
      if(side){r(7+hx,4,2,2,p.skinDark)}
      if(wide){r(5+hx,6,6,2,p.hair);r(7+hx,6,2,1,p.skinDark)}
      else{r(6+hx,6,4,1,p.hair)}
    }
  }
  if(!deferOverlay)drawOverlay(g,f,kind,overlayPosition(f));
}
const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
function overlayPosition(f){
  const x=Math.round(f.x),ground=Math.round(f.y),y=Math.round(ground-Math.max(0,f.z));
  return {x,y,ground,aimY:f.z< -12?ground:y-13,barX:bound(x-22,0,756),barY:bound(f.z< -12?ground-25:y-44,2,473),
    locator:f.z>12&&y<36,locatorX:bound(x,8,792)};
}
function drawOverlay(g,f,kind,o){
  const p=PALETTES[kind];
  // Translate the anchor, never the heading. At edges, all of the 9px ray remains visible.
  // Burrowed: anchored on the mound. Otherwise: torso centre (y-13) of the sprite, lifted in flight.
  const ax=bound(o.x,30,770),ay=bound(o.aimY,30,450);
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();
  g.moveTo(ax+f.ax*19,ay+f.ay*19);g.lineTo(ax+f.ax*28,ay+f.ay*28);g.stroke();
  if(o.locator){
    const x=o.locatorX;
    rect(g,x-2,10,4,4,'#fff');rect(g,x-5,14,10,4,'#fff');rect(g,x-8,18,16,5,outline);rect(g,x-6,19,12,3,p.shirt);
  }
  rect(g,o.barX,o.barY,44,5,'#222');rect(g,o.barX,o.barY,44*Math.min(100,Math.max(0,f.hp))/100,5,'#9ad56e');
  // Identity survives low health and overlap; the colored notch is outside the health fill.
  rect(g,o.barX,o.barY+5,4,2,p.light);
}
function separateOverlays(a,b){
  // Resolve the locator positions first. Their complete footprint is y=10..23.
  if(a.locator&&b.locator&&Math.abs(a.locatorX-b.locatorX)<18){
    b.locatorX=a.locatorX+18<=792?a.locatorX+18:a.locatorX-18;
  }
  // HP bars (including their identity notch) must not obscure either locator.
  for(const bar of [a,b])for(const loc of [a,b]){
    if(loc.locator&&bar.barX<loc.locatorX+8&&bar.barX+44>loc.locatorX-8&&
       bar.barY<23&&bar.barY+7>10)bar.barY=26;
  }
  // Same or near XY is legal in flight/underground. Keep separate HP readouts.
  if(Math.abs(a.barX-b.barX)<44&&Math.abs(a.barY-b.barY)<7){
    const below=a.barY<26&&(a.locator||b.locator)?26:a.barY+7;
    b.barY=below<=473?below:a.barY-7;
  }
}
// Keep locator/bar separation and repair HUD collisions with heads and aim rays.
// Bars move vertically; locators move horizontally only when obstructing aim.
function avoidHudOcclusion(a,b,p,q,previous){
  const overlays=[a,b],fighters=[p,q];
  const overlaps=(u,v)=>u.x<v.x+v.w&&u.x+u.w>v.x&&u.y<v.y+v.h&&u.y+u.h>v.y;
  const barRect=o=>({x:o.barX,y:o.barY,w:44,h:7});
  const heads=[],bodies=[],rays=[],locators=[];
  for(let i=0;i<2;i++){
    const o=overlays[i],f=fighters[i];
    if(f.z>=-12){
      // Head outline spans 16x18; horizontal facing shifts it by at most 4px.
      heads.push({x:o.x-12,y:o.y-36,w:24,h:18});
      bodies.push({x:o.x-16,y:o.y-36,w:32,h:42});
    }else{
      bodies.push({x:o.x-18,y:o.ground-18,w:36,h:28});
    }
    const ax=bound(o.x,30,770),ay=bound(o.aimY,30,450);
    const x1=ax+f.ax*19,x2=ax+f.ax*28,y1=ay+f.ay*19,y2=ay+f.ay*28;
    rays.push({x:Math.min(x1,x2)-1,y:Math.min(y1,y2)-1,w:Math.abs(x2-x1)+2,h:Math.abs(y2-y1)+2});
    if(o.locator)locators.push({x:o.locatorX-8,y:10,w:16,h:13});
  }
  // Shift only obstructing locators horizontally, before resolving bars.
  // Keep the 2px clearance between locators, and avoid existing HP bars.
  const locatorRect=o=>({x:o.locatorX-8,y:10,w:16,h:13});
  for(const o of overlays){
    if(!o.locator||!rays.some(r=>overlaps(locatorRect(o),r)))continue;
    const other=o===a?b:a;
    const blockers=[...rays,...heads,barRect(a),barRect(b)];
    if(other.locator)blockers.push({x:other.locatorX-10,y:10,w:20,h:13});
    const origin=o.locatorX,candidates=[8,792];
    for(const k of blockers)candidates.push(bound(Math.floor(k.x-8),8,792),bound(Math.ceil(k.x+k.w+8),8,792));
    candidates.sort((u,v)=>Math.abs(u-origin)-Math.abs(v-origin)||u-v);
    const safe=candidates.find(x=>!blockers.some(k=>overlaps({x:x-8,y:10,w:16,h:13},k)));
    if(safe!==undefined)o.locatorX=safe;
  }
  locators.length=0;
  for(const o of overlays)if(o.locator)locators.push(locatorRect(o));
  for(let i=0;i<2;i++){
    const o=overlays[i],original=barRect(o);
    if(![...heads,...rays].some(h=>overlaps(original,h)))continue;
    const blockers=[...heads,...bodies,...rays,...locators,barRect(o===a?b:a)];
    // The bar stays in its own fighter's zone: from 14px above a bar resting on the
    // body top to 14px below the body bottom. If nothing there is free, keep the original.
    // A flyer above the top edge is shown by its locator (y=10..23): the zone extends 14px below it.
    const own=bodies[i],mid=own.y+own.h/2;
    const lo=bound(own.y-7-14,2,473),hi=bound(Math.max(own.y+own.h,o.locator?23:-Infinity)+14,2,473);
    // A nearest free interval begins at an obstacle boundary or at the zone edge.
    const candidates=[lo,hi];
    for(const k of blockers)candidates.push(Math.floor(k.y-7),Math.ceil(k.y+k.h));
    const inZone=candidates.filter(y=>y>=lo&&y<=hi);
    inZone.sort((u,v)=>Math.abs(u-original.y)-Math.abs(v-original.y)||Math.abs(u+3.5-mid)-Math.abs(v+3.5-mid)||u-v);
    // Prefer a slot clear of bodies too; otherwise only heads, rays, locators and the other bar must stay clear.
    const free=list=>inZone.find(y=>!list.some(k=>overlaps({...original,y},k)));
    const safe=free(blockers)??free(blockers.filter(k=>!bodies.includes(k)));
    if(safe!==undefined)o.barY=safe;
  }
  // A prior slot may be kept during tiny aim changes, but never at the expense
  // of current visibility or the own-fighter zone. Compare with the fully
  // resolved current frame; do not make a blocked prior slot a fallback.
  if(previous)for(let i=0;i<2;i++){
    const o=overlays[i],y=previous[i],current=barRect(o),prior={...current,y};
    if(Math.abs(y-current.y)<=12)continue;
    const own=bodies[i],lo=bound(own.y-21,2,473),
      hi=bound(Math.max(own.y+own.h,o.locator?23:-Infinity)+14,2,473);
    if(y<lo||y>hi)continue;
    if([...heads,...rays,...locators,barRect(overlays[1-i])].some(k=>overlaps(prior,k)))continue;
    if(bodies.some(k=>overlaps(prior,k)&&!overlaps(current,k)))continue;
    o.barY=y;
  }
}
function drawObject(g,o){
  const x=Math.round(o.x),y=Math.round(o.y);
  ellipse(g,x,y,26,15,'#344c31');
  if(o.hp<=0){for(let i=0;i<5;i++){rect(g,x+(i-2)*9-3,y+(i%2)*8-2,7,5,'#625749');rect(g,x+(i-2)*9-2,y+(i%2)*8-2,4,2,'#a7a096')}return}
  rect(g,x-22,y-24,44,30,'#504f48');rect(g,x-20,y-22,40,18,o.hp<30?'#997e63':'#a7a096');
  rect(g,x-20,y-4,40,8,'#716c5f');rect(g,x-18,y-20,36,3,'#d0c8b7');
  if(o.hp<45){rect(g,x-3,y-20,3,9,'#55483f');rect(g,x-3,y-13,9,3,'#55483f')}
  if(o.hp<30){rect(g,x+3,y-13,3,12,'#55483f');rect(g,x-10,y-2,16,3,'#55483f')}
}
// Cell footprint matches the collision grid; rubble remains after destruction.
function drawCell(g,x,y,hp){
  if(hp<=0){rect(g,x+3,y+21,9,5,'#625749');rect(g,x+18,y+12,10,6,'#a7a096');return}
  rect(g,x,y,32,32,'#504f48');rect(g,x+2,y+2,28,21,hp<30?'#997e63':'#a7a096');rect(g,x+2,y+24,28,6,'#716c5f');rect(g,x+3,y+3,26,2,'#d0c8b7');
  if(hp<30){rect(g,x+13,y+4,3,13,'#55483f');rect(g,x+7,y+15,12,3,'#55483f')}
}
// Presentation-only history per match state. A restart creates a new state;
// unrelated states and snapshots never share slots, and no engine fields change.
const hudHistory=new WeakMap();
function hudAnchor(p,b){
  return [p,b].map(f=>[Math.round(f.x),Math.round(f.y),f.z,f.ax,f.ay]);
}
function sameHudAnchor(a,b,previous){
  return a.every((f,i)=>f[2]===previous[i][2]&&
    Math.hypot(f[0]-previous[i][0],f[1]-previous[i][1])<=8&&
    Math.hypot(f[3]-b[i][3],f[4]-b[i][4])<=2*Math.sin(Math.PI/180));
}
export function drawArena(g,s,now=0){
  g.fillStyle='#527d46';g.fillRect(0,0,800,480);g.strokeStyle='#d6dec1';g.lineWidth=2;g.strokeRect(25,25,750,430);g.beginPath();g.moveTo(400,25);g.lineTo(400,455);g.stroke();
  // Depth-sort scenery and fighters by ground contact, not sprite height.
  const items=s.objects.map(o=>({y:o.y,draw:()=>drawObject(g,o)}));
  if(s.terrain)for(let i=0;i<s.terrain.cells.length;i++){
    const hp=s.terrain.cells[i],x=(i%s.terrain.cols)*32,y=Math.floor(i/s.terrain.cols)*32;
    if(hp>0)items.push({y:y+32,draw:()=>drawCell(g,x,y,hp)});
    else if(s.terrainInitial[i]>0)drawCell(g,x,y,0);
  }
  items.push({y:s.p.y,draw:()=>drawFighter(g,s.p,'moto',now,true)},{y:s.b.y,draw:()=>drawFighter(g,s.b,'pro',now,true)});
  items.sort((a,b)=>a.y-b.y).forEach(item=>item.draw());
  for(const e of s.effects)ellipse(g,e.x,e.y-Math.max(0,e.z||0),e.kind==='attack'?22:12,9,e.kind==='attack'?'#ffe98c99':'#c5a277');
  // HUD after scenery/effects, so later depth-sorted objects cannot erase earlier HP.
  const a=overlayPosition(s.p),b=overlayPosition(s.b);separateOverlays(a,b);
  const anchor=hudAnchor(s.p,s.b),last=hudHistory.get(s);
  const stable=last&&sameHudAnchor(anchor,last.anchor,last.frame);
  // Translate prior slots with their own fighter's ground movement. The current
  // frame still validates every retained slot against the current blockers.
  const previous=stable?last.bars.map((y,i)=>y+anchor[i][1]-last.frame[i][1]):null;
  avoidHudOcclusion(a,b,s.p,s.b,previous);
  hudHistory.set(s,{anchor:stable?last.anchor:anchor,frame:anchor,bars:[a.barY,b.barY]});
  drawOverlay(g,s.p,'moto',a);drawOverlay(g,s.b,'pro',b);
}
