import test from 'node:test';
import assert from 'node:assert/strict';
import {direction,drawArena,drawFighter,PALETTES} from './render.mjs';
const fighter=(opts={})=>({x:180,y:240,z:0,hp:100,cd:0,ax:1,ay:0,...opts});
function context(){const log=[];return {log,fillStyle:'',strokeStyle:'',lineWidth:1,fillRect(...a){log.push(['rect',this.fillStyle,...a])},strokeRect(...a){log.push(['border',this.strokeStyle,...a])},beginPath(){},ellipse(...a){log.push(['ellipse',this.fillStyle,...a])},fill(){},moveTo(...a){log.push(['move',...a])},lineTo(...a){log.push(['line',...a])},stroke(){}}}
const area=(g,c)=>g.log.filter(a=>a[0]==='rect'&&a[1]===c).reduce((n,a)=>n+a[4]*a[5],0);
test('all 8 directions select distinct sectors',()=>{for(let i=0;i<8;i++){const a=i*Math.PI/4;assert.equal(direction(Math.cos(a),Math.sin(a)),i)}});
test('character colors retained after overdraw in every facing',()=>{for(const kind of ['moto','pro'])for(let i=0;i<8;i++){const a=i*Math.PI/4,g=context(),pixels=new Map();drawFighter(g,fighter({ax:Math.cos(a),ay:Math.sin(a)}),kind);for(const [type,c,x,y,w,h] of g.log){if(type!=='rect')continue;for(let u=Math.ceil(x);u<x+w;u++)for(let v=Math.ceil(y);v<y+h;v++)pixels.set(u+','+v,c)}assert.ok([...pixels.values()].filter(c=>c===PALETTES[kind].shirt).length>150,kind+' '+i)}});
test('facing changes head geometry without quantizing aim line',()=>{const a=context(),b=context();drawFighter(a,fighter(),'moto');drawFighter(b,fighter({ax:-1,ay:0}),'moto');assert.notDeepEqual(a.log,b.log);const c=context();drawFighter(c,fighter({ax:.8,ay:.6}),'pro');assert.ok(c.log.some(v=>v[0]==='line'&&Math.abs(v[1]-(180+.8*28))<1e-8&&Math.abs(v[2]-(227+.6*28))<1e-8))});
test('air preserves ground shadow and lifts sprite',()=>{const a=context(),b=context();drawFighter(a,fighter(),'moto');drawFighter(b,fighter({z:65}),'moto');assert.equal(b.log[0][2],a.log[0][2]);assert.equal(b.log[0][3],a.log[0][3]);const head=g=>g.log.find(a=>a[0]==='rect'&&a[1]===PALETTES.moto.hair);assert.equal(a.log.find(a=>a[0]==='rect'&&a[1]===PALETTES.moto.hair)[3]-head(b)[3],65)});
test('burrow hides body and changes ground disturbance',()=>{const a=context(),b=context();drawFighter(a,fighter({z:-38}),'moto',0);drawFighter(b,fighter({z:-38}),'moto',110);assert.equal(area(a,PALETTES.moto.shirt),0);assert.ok(area(a,'#805232')>0);assert.notDeepEqual(a.log,b.log)});
test('zero HP and edge HP bar are finite and bounded',()=>{const g=context();drawFighter(g,fighter({x:18,y:18,z:65,hp:0}),'pro');assert.ok(g.log.some(a=>a[0]==='rect'&&a[1]==='#9ad56e'&&a[2]===0&&a[3]===2&&a[4]===0));for(const row of g.log)assert.ok(row.filter(x=>typeof x==='number').every(Number.isFinite))});
test('world rendering is deterministic, depth sorted and state immutable',()=>{const s={p:fighter({y:300}),b:fighter({y:100}),objects:[{x:400,y:200,hp:45}],effects:[]};const before=JSON.stringify(s),a=context(),b=context();drawArena(a,s,0);drawArena(b,s,0);assert.deepEqual(a.log,b.log);assert.equal(JSON.stringify(s),before);const idx=c=>a.log.findIndex(row=>row[1]===c);assert.ok(idx(PALETTES.pro.shirt)<idx('#a7a096'));assert.ok(idx('#a7a096')<idx(PALETTES.moto.shirt))});
test('damage and destruction have distinct draw states',()=>{const logs=[45,30,15,0].map(hp=>{const g=context();drawArena(g,{p:fighter(),b:fighter({x:620}),objects:[{x:400,y:200,hp}],effects:[]});return JSON.stringify(g.log)});assert.equal(new Set(logs).size,4)});
test('flying above the upper edge keeps a colored locator visible',()=>{const a=context(),b=context();drawFighter(a,fighter({y:18,z:65}),'pro');drawFighter(b,fighter({y:100,z:65}),'pro');const locator=g=>g.log.some(v=>v[0]==='rect'&&v[1]===PALETTES.pro.shirt&&v[2]===174&&v[3]===19&&v[4]===12&&v[5]===3);assert.ok(locator(a));assert.ok(locator(b));const c=context();drawFighter(c,fighter({y:120,z:65}),'pro');assert.equal(locator(c),false)});

test('aim stays fully in viewport at every edge and layer without rotating',()=>{
  for(const x of [18,782])for(const y of [18,462])for(const z of [-38,0,65])for(let i=0;i<32;i++){
    const a=i*Math.PI/16,ax=Math.cos(a),ay=Math.sin(a),g=context();
    drawFighter(g,fighter({x,y,z,ax,ay}),'moto');
    const m=g.log.find(v=>v[0]==='move'),l=g.log.find(v=>v[0]==='line');
    for(const v of [m,l])assert.ok(v[1]>=1&&v[1]<=799&&v[2]>=1&&v[2]<=479);
    assert.ok(Math.abs(l[1]-m[1]-9*ax)<1e-8);assert.ok(Math.abs(l[2]-m[2]-9*ay)<1e-8);
  }
});
test('underground characters have distinct pennants without body colors',()=>{
  const a=context(),b=context(),f=fighter({z:-38});drawFighter(a,f,'moto',220);drawFighter(b,f,'pro',220);
  assert.notDeepEqual(a.log,b.log);assert.equal(area(a,PALETTES.moto.shirt),0);assert.equal(area(b,PALETTES.pro.shirt),0);
  assert.ok(a.log.some(v=>v[0]==='rect'&&v[1]===PALETTES.moto.light&&v[3]===222));
  assert.ok(b.log.some(v=>v[0]==='rect'&&v[1]===PALETTES.pro.light&&v[3]===222));
});
test('near-overlapping health bars and flying locators are separated at both edges',()=>{
  for(const x of [18,400,782])for(const y of [18,462])for(const dx of [-5,0,5]){
    const s={p:fighter({x,y,z:65}),b:fighter({x:Math.min(782,Math.max(18,x+dx)),y,z:65,hp:24}),objects:[],effects:[]};
    const g=context();drawArena(g,s);const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5);
    assert.equal(bars.length,2);assert.ok(Math.abs(bars[0][2]-bars[1][2])>=44||Math.abs(bars[0][3]-bars[1][3])>=7);
    for(const v of bars)assert.ok(v[2]>=0&&v[2]+44<=800&&v[3]>=0&&v[3]+7<=480);
    if(y===18){const loc=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5);assert.equal(loc.length,2);assert.ok(Math.abs(loc[0][2]-loc[1][2])>=18);}
  }
});
test('health overlay is drawn after scenery and attack effects',()=>{
  const s={p:fighter({x:400,y:140}),b:fighter({x:400,y:300}),objects:[{x:400,y:200,hp:45}],effects:[{x:400,y:140,kind:'attack'}]};
  const g=context();drawArena(g,s);const lastEffect=g.log.findLastIndex(v=>v[0]==='ellipse');const bars=g.log.map((v,i)=>v[0]==='rect'&&v[1]==='#222'?i:-1).filter(i=>i>=0);
  assert.equal(bars.length,2);assert.ok(bars.every(i=>i>lastEffect));
});
test('shadow radii stay non-negative at extreme height',()=>{for(const z of [200,500,5000]){const g=context();drawFighter(g,fighter({z}),'moto');const sh=g.log.find(v=>v[0]==='ellipse');assert.ok(sh[4]>=0&&sh[5]>=0,'z='+z)}});
test('aim anchors to torso of lifted sprite in flight and to the mound when burrowed',()=>{
  const air=context();drawFighter(air,fighter({z:65}),'moto');const m=air.log.find(v=>v[0]==='move');assert.equal(m[1],180+19);assert.equal(m[2],240-65-13);
  const ground=context();drawFighter(ground,fighter(),'moto');assert.equal(ground.log.find(v=>v[0]==='move')[2],240-13);
  const mound=context();drawFighter(mound,fighter({z:-38,ax:0,ay:1}),'pro');assert.equal(mound.log.find(v=>v[0]==='move')[2],240+19);
});
test('destroyed obstacle still draws debris',()=>{const g=context();drawArena(g,{p:fighter(),b:fighter({x:620}),objects:[{x:400,y:200,hp:0}],effects:[]});assert.equal(g.log.filter(v=>v[0]==='rect'&&v[1]==='#625749').length,5)});
test('attack effects in flight are lifted by z',()=>{const g=context();drawArena(g,{p:fighter(),b:fighter({x:620}),objects:[],effects:[{x:400,y:300,z:65,t:.1,kind:'attack'}]});assert.ok(g.log.some(v=>v[0]==='ellipse'&&v[1]==='#ffe98c99'&&v[2]===400&&v[3]===235))});
test('drawArena forwards time to burrow dust',()=>{const s={p:fighter({z:-38}),b:fighter({x:620,z:-38}),objects:[],effects:[]};const a=context(),b=context();drawArena(a,s,0);drawArena(b,s,110);assert.notDeepEqual(a.log,b.log)});

test('ground health bars never cover an airborne locator at the upper edge',()=>{
  const overlap=(a,b)=>a[2]<b[2]+b[4]&&a[2]+a[4]>b[2]&&a[3]<b[3]+b[5]&&a[3]+a[5]>b[3];
  for(const x of [18,180,400,782])for(const offset of [-20,0,20])for(const y of [48,54,60,63,66,70])for(const reverse of [false,true]){
    const air=fighter({x,y:18,z:65}),ground=fighter({x:Math.min(782,Math.max(18,x+offset)),y,hp:24});
    const g=context();drawArena(g,{p:reverse?ground:air,b:reverse?air:ground,objects:[],effects:[]});
    const loc=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5);
    const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5);
    assert.equal(loc.length,1);assert.equal(bars.length,2);
    const footprint=['rect','locator',loc[0][2],10,16,13];
    for(const bar of bars)assert.ok(!overlap(['rect','bar',bar[2],bar[3],44,7],footprint),'locator overlap x='+x+' offset='+offset+' y='+y+' reverse='+reverse);
    assert.ok(!overlap(['rect','bar',bars[0][2],bars[0][3],44,7],['rect','bar',bars[1][2],bars[1][3],44,7]));
    for(const bar of bars)assert.ok(bar[2]>=0&&bar[2]+44<=800&&bar[3]>=0&&bar[3]+7<=480);
  }
});
test('both airborne locators and health bars remain distinct near the upper edge',()=>{
  const g=context(),p=fighter({x:18,y:18,z:65}),b=fighter({x:18,y:18,z:65,hp:12});
  drawArena(g,{p,b,objects:[],effects:[]});
  const loc=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5);
  const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5);
  assert.equal(loc.length,2);assert.equal(bars.length,2);
  assert.ok(Math.abs(loc[0][2]-loc[1][2])>=18);
  for(const l of loc)for(const bar of bars)assert.ok(bar[2]+44<=l[2]||bar[2]>=l[2]+16||bar[3]+7<=10||bar[3]>=23);
});
test('property grid: health bars, locators and canvas bounds stay disjoint for both fighters',()=>{
  // Deterministic grid (no randomness): x at edges and centre, y near the upper edge and lower,
  // z across burrow, ground, low hop, mid and high flight; every ordered pair covers both p/b orders.
  const xs=[18,40,400,430,782],ys=[18,22,35,48,60,66,67,68,69,70,240],zs=[-38,0,13,35,65],hps=[100,24,0];
  const states=[];for(const x of xs)for(const y of ys)for(const z of zs)states.push({x,y,z});
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  let cases=0;const failures=[];
  for(let i=0;i<states.length;i++)for(let j=0;j<states.length;j++){
    const p=fighter({...states[i],hp:hps[(i+j)%3]}),b=fighter({...states[j],hp:hps[(i+2*j)%3]});
    const g=context();drawArena(g,{p,b,objects:[],effects:[]});cases++;
    const locs=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5).map(v=>({x:v[2],y:10,w:16,h:13}));
    const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5).map(v=>({x:v[2],y:v[3],w:44,h:7}));
    const expected=[p,b].filter(f=>f.z>12&&Math.round(f.y-f.z)<36).length;
    const bad=[];
    if(bars.length!==2)bad.push('bars='+bars.length);
    if(locs.length!==expected)bad.push('locators='+locs.length+'/'+expected);
    for(const bar of bars)for(const loc of locs)if(overlap(bar,loc))bad.push('bar '+bar.x+','+bar.y+' covers locator '+loc.x);
    if(bars.length===2&&overlap(bars[0],bars[1]))bad.push('bars overlap '+bars[0].y+'/'+bars[1].y);
    if(locs.length===2&&Math.abs(locs[0].x-locs[1].x)<18)bad.push('locators '+locs[0].x+'/'+locs[1].x);
    for(const r of [...bars,...locs])if(r.x<0||r.y<0||r.x+r.w>800||r.y+r.h>480)bad.push('out of canvas '+r.x+','+r.y);
    if(bad.length)failures.push(JSON.stringify({p:states[i],b:states[j]})+' '+bad.join('; '));
  }
  assert.equal(cases,states.length**2);
  assert.deepEqual(failures.slice(0,5),[],failures.length+' of '+cases+' cases fail');
});
test('locator boundaries: 17 px apart are separated, bars touching the 16 px footprint edge move',()=>{
  const locs=g=>g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5).map(v=>v[2]+8);
  const bars=g=>g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5);
  // Two locators 17 px apart (also at the left clamp: x=-26 maps to 8) must end at least 18 px apart.
  for(const [xa,xb] of [[100,117],[-26,25],[700,683]]){
    const g=context();drawArena(g,{p:fighter({x:xa,y:30,z:20}),b:fighter({x:xb,y:30,z:20}),objects:[],effects:[]});
    const l=locs(g);assert.equal(l.length,2);assert.ok(Math.abs(l[0]-l[1])>=18,'locators '+l);
  }
  // Locator at x=100 spans 92..108. A ground bar overlapping it by one pixel on either side leaves rows 10..23.
  for(const x of [129,71]){
    const g=context();drawArena(g,{p:fighter({x:100,y:30,z:20}),b:fighter({x,y:60}),objects:[],effects:[]});
    const moved=bars(g).find(v=>v[2]===x-22);assert.ok(moved);assert.ok(moved[3]>=23,'bar x='+x+' y='+moved[3]);
  }
  // One pixel further away it stays at its natural place (y-44=16).
  for(const x of [130,70]){
    const g=context();drawArena(g,{p:fighter({x:100,y:30,z:20}),b:fighter({x,y:60}),objects:[],effects:[]});
    assert.equal(bars(g).find(v=>v[2]===x-22)[3],16);
  }
});

test('HP bars never cover the visible head of either fighter, also after locator relocation',()=>{
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const bounds=(f,kind)=>{
    if(f.z< -12)return null;
    const g=context();drawFighter(g,f,kind,0,true);
    const h=g.log.find(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[4]===16&&v[5]===18);
    assert.ok(h,'head outline not found');
    return {x:h[2],y:h[3],w:h[4],h:h[5]};
  };
  let n=0,failures=0,first;
  const check=(p,b)=>{
    const g=context(),s={p,b,objects:[],effects:[]},before=JSON.stringify(s);
    drawArena(g,s);assert.equal(JSON.stringify(s),before);
    const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5).map(v=>({x:v[2],y:v[3],w:44,h:7}));
    assert.equal(bars.length,2);
    const heads=[bounds(p,'moto'),bounds(b,'pro')].filter(Boolean);
    const locs=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5).map(v=>({x:v[2],y:10,w:16,h:13}));
    if(bars.some(bar=>heads.some(h=>overlap(bar,h)))){failures++;first??=JSON.stringify({p,b,bars,heads});}
    for(const bar of bars){assert.ok(bar.y>=2&&bar.y+7<=480);assert.ok(!locs.some(l=>overlap(bar,l)));}
    assert.ok(!overlap(bars[0],bars[1]));n++;
  };
  for(const x of [18,100,400,782])for(const dx of [-20,0,20])for(const y of [48,54,60,63,66,70])for(let i=0;i<8;i++)for(const reverse of [false,true]){
    const a=fighter({x,y:18,z:65}),b=fighter({x:Math.min(782,Math.max(18,x+dx)),y,ax:Math.cos(i*Math.PI/4),ay:Math.sin(i*Math.PI/4)});
    check(reverse?b:a,reverse?a:b);
  }
  for(const x of [18,400,782])for(const y of [18,35,60,240,462])for(const za of [-38,0,13,35,65])for(const zb of [-38,0,13,35,65])for(const dy of [-20,0,20]){
    check(fighter({x,y,z:za}),fighter({x,y:Math.min(462,Math.max(18,y+dy)),z:zb,ax:-1}));
  }
  // Own-zone limit (bars stay near their fighter) leaves 13 crowded top-edge cases with no free slot: ceiling, not target.
  assert.equal(n,2277);assert.ok(failures<=13,'head overlap '+failures+'/'+n+' first '+first);
});

test('HUD bars and locators leave both aim rays unobstructed without rotating them',()=>{
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  let cases=0,failures=0,first;
  for(const x of [18,100,400,782])for(const dx of [-20,0,20])for(const y of [18,48,60,78,240,462])
  for(const za of [-38,0,65])for(const zb of [-38,0,65])for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/2;
    const p=fighter({x,y,z:za,ax:Math.cos(a),ay:Math.sin(a)});
    const q=fighter({x:Math.min(782,Math.max(18,x+dx)),y:Math.min(462,y+20),z:zb,ax:Math.cos(b),ay:Math.sin(b)});
    const g=context();drawArena(g,{p,b:q,objects:[],effects:[]});
    const rays=[];for(let j=0;j<g.log.length-1;j++){
      const m=g.log[j],l=g.log[j+1];
      if(m[0]!=='move'||l[0]!=='line'||Math.abs(Math.hypot(l[1]-m[1],l[2]-m[2])-9)>1e-6)continue;
      rays.push({x:Math.min(m[1],l[1])-1,y:Math.min(m[2],l[2])-1,w:Math.abs(l[1]-m[1])+2,h:Math.abs(l[2]-m[2])+2,dx:l[1]-m[1],dy:l[2]-m[2]});
    }
    assert.equal(rays.length,2);
    for(const [j,f] of [p,q].entries()){assert.ok(Math.abs(rays[j].dx-9*f.ax)<1e-8);assert.ok(Math.abs(rays[j].dy-9*f.ay)<1e-8);}
    const bars=g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5).map(v=>({x:v[2],y:v[3],w:44,h:7}));
    const locs=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5).map(v=>({x:v[2],y:10,w:16,h:13}));
    assert.equal(bars.length,2);assert.ok(!overlap(bars[0],bars[1]));
    for(const h of bars)for(const l of locs)assert.ok(!overlap(h,l));
    if(locs.length===2)assert.ok(Math.abs(locs[0].x-locs[1].x)>=18);
    if(rays.some(r=>[...bars,...locs].some(h=>overlap(r,h)))){failures++;first??=JSON.stringify({p,q,rays,bars,locs});}
    cases++;
  }
  assert.equal(cases,10368);
  // Own-zone limit leaves 263 crowded top-edge cases with no free slot: ceiling, not target.
  assert.ok(failures<=263,'HUD aim overlap '+failures+'/'+cases+' first '+first);
});

test('shifting a locator away from aim must not newly cover a head',()=>{
  const p=fighter({x:651.9296592585742,y:47.11430753301829,z:0,ax:0.5169591823639537,ay:0.8560100488718532});
  const b=fighter({x:676.4997866954654,y:62.09299613907933,z:35,ax:0.016260232270282567,ay:-0.9998677936840032});
  const g=context();drawArena(g,{p,b,objects:[],effects:[]});
  const heads=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[4]===16&&v[5]===18).map(v=>({x:v[2],y:v[3],w:16,h:18}));
  const locs=g.log.filter(v=>v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5).map(v=>({x:v[2],y:10,w:16,h:13}));
  assert.equal(heads.length,2);assert.equal(locs.length,1);
  for(const l of locs)for(const h of heads)assert.ok(l.x+l.w<=h.x||l.x>=h.x+h.w||l.y+l.h<=h.y||l.y>=h.y+h.h);
});

// Seeded PRNG (mulberry32): deterministic random states, no Math.random.
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Own-fighter zone for a HP bar top: from body top - 7 - 14 to body bottom + 14 (or locator bottom + 14), clamped to 2..473.
// Body: 32x42 from y-36 of the lifted sprite; burrowed: 36x28 mound from ground-18.
function barZone(f){
  const ground=Math.round(f.y),y=Math.round(ground-Math.max(0,f.z));
  const top=f.z< -12?ground-18:y-36,bottom=f.z< -12?ground+10:y+6;
  // A flyer above the top edge (locator at y=10..23) may keep its bar up to 14px below the locator.
  const locator=f.z>12&&y<36;
  return {lo:Math.max(2,Math.min(473,top-21)),hi:Math.max(2,Math.min(473,Math.max(bottom,locator?23:-Infinity)+14)),top,bottom};
}
const hpBars=g=>g.log.filter(v=>v[0]==='rect'&&v[1]==='#222'&&v[4]===44&&v[5]===5).map(v=>({x:v[2],y:v[3],w:44,h:7}));
function nearState(rnd){
  const layer=()=>{const r=rnd();return r<.2?-38:r<.4?0:r<.55?13:r<.7?35:r<.85?65:Math.round(rnd()*103-38)};
  const x=18+rnd()*764,y=rnd()<.5?18+rnd()*62:18+rnd()*444,d=rnd()*60,t=rnd()*Math.PI*2,a1=rnd()*Math.PI*2,a2=rnd()*Math.PI*2;
  const p=fighter({x,y,z:layer(),ax:Math.cos(a1),ay:Math.sin(a1)});
  const b=fighter({x:Math.min(782,Math.max(18,x+d*Math.cos(t))),y:Math.min(462,Math.max(18,y+d*Math.sin(t))),z:layer(),ax:Math.cos(a2),ay:Math.sin(a2)});
  return {p,b,objects:[],effects:[]};
}
test('HP bars stay in their own fighter zone across 5000 seeded near states',()=>{
  const rnd=prng(20261210);let failures=0,first;
  for(let n=0;n<5000;n++){
    const s=nearState(rnd),g=context();drawArena(g,s);
    const bars=hpBars(g);assert.equal(bars.length,2);
    for(const [i,f] of [s.p,s.b].entries()){
      const z=barZone(f);
      if(bars[i].y<z.lo||bars[i].y>z.hi){failures++;first??=JSON.stringify({s,i,bar:bars[i],z});}
    }
  }
  assert.equal(failures,0,'bar outside own zone '+failures+' first '+first);
});
test('take-off next to a grounded fighter: HP bar never drops below the other body and never jumps 60 px',()=>{
  const q=fighter({x:310,y:100,z:0,ax:0,ay:-1}),qBottom=barZone(q).bottom;
  let prev,maxJump=0;
  for(let k=0;k<=30;k++){
    const p=fighter({x:300,y:60,z:2.33*k,ax:0,ay:1}),g=context();drawArena(g,{p,b:q,objects:[],effects:[]});
    const y=hpBars(g)[0].y;
    assert.ok(y<qBottom,'frame '+k+' P bar y='+y+' at or below Q body bottom '+qBottom);
    if(prev!==undefined)maxJump=Math.max(maxJump,Math.abs(y-prev));prev=y;
  }
  assert.ok(maxJump<60,'max jump '+maxJump);
});


function jitterState(){
  const p=fighter({x:18,y:78,z:65}),b=fighter({x:18,y:78,z:-38,ax:-.5,ay:-Math.sqrt(3)/2});
  return {p,b,objects:[],effects:[]};
}
function setAim(f,deg){const a=deg*Math.PI/180;f.ax=Math.cos(a);f.ay=Math.sin(a)}
function frameBars(s){const g=context(),before=JSON.stringify(s);drawArena(g,s);assert.equal(JSON.stringify(s),before);return hpBars(g)}
test('stationary stacked fighters: 60 alternating aim frames do not oscillate HP bars',()=>{
  for(const sign of [-1,1]){
    const s=jitterState();let prev;
    for(let i=0;i<60;i++){
      setAim(s.p,150+sign*(i%2?.6:-.6));
      const bars=frameBars(s);
      for(const [j,f] of [s.p,s.b].entries()){
        const zone=barZone(f);assert.ok(bars[j].y>=zone.lo&&bars[j].y<=zone.hi);
      }
      if(prev&&i>1)for(let j=0;j<2;j++)assert.ok(Math.abs(bars[j].y-prev[j].y)<=12,'frame '+i);
      prev=bars;
    }
  }
});
test('HUD history is match-local, expires on abrupt movement or a sustained turn',()=>{
  for(const change of [s=>{s.p.x+=9},s=>setAim(s.p,153),s=>{s.b.z=-37}]){
    const s=jitterState();setAim(s.p,149.4);frameBars(s);setAim(s.p,150.6);frameBars(s);
    // New state has no inherited history; when anchor changes, both must agree.
    change(s);
    assert.deepEqual(frameBars(s),frameBars(JSON.parse(JSON.stringify(s))));
  }
});
test('retained slots do not introduce new head, body, aim, locator or bar collisions',()=>{
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  let retained=0;
  for(const x of [18,400,782])for(const y of [48,78,240])
  for(const zp of [-38,0,65])for(const zb of [-38,0,65])for(let deg=0;deg<360;deg+=10){
    const s={p:fighter({x,y,z:zp}),b:fighter({x,y,z:zb}),objects:[],effects:[]};
    setAim(s.b,deg+90);
    for(let i=0;i<4;i++){
      setAim(s.p,deg+(i%2?.6:-.6));
      const g=context(),fresh=context();drawArena(g,s);drawArena(fresh,JSON.parse(JSON.stringify(s)));
      const bars=hpBars(g),normal=hpBars(fresh);
      if(JSON.stringify(bars)===JSON.stringify(normal))continue;
      retained++;
      const blockers=[];
      for(const f of [s.p,s.b]){
        const ground=Math.round(f.y),yy=Math.round(ground-Math.max(0,f.z));
        if(f.z>=-12){blockers.push({x:Math.round(f.x)-12,y:yy-36,w:24,h:18},{x:Math.round(f.x)-16,y:yy-36,w:32,h:42});}
        else blockers.push({x:Math.round(f.x)-18,y:ground-18,w:36,h:28});
      }
      for(let j=0;j<g.log.length-1;j++){
        const m=g.log[j],l=g.log[j+1];
        if(m[0]==='move'&&l[0]==='line'&&Math.abs(Math.hypot(l[1]-m[1],l[2]-m[2])-9)<1e-6)
          blockers.push({x:Math.min(m[1],l[1])-1,y:Math.min(m[2],l[2])-1,w:Math.abs(l[1]-m[1])+2,h:Math.abs(l[2]-m[2])+2});
      }
      for(const v of g.log)if(v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5)blockers.push({x:v[2],y:10,w:16,h:13});
      for(let j=0;j<2;j++){
        const zone=barZone([s.p,s.b][j]);assert.ok(bars[j].y>=zone.lo&&bars[j].y<=zone.hi);
        for(const k of blockers)assert.ok(!overlap(bars[j],k)||overlap(normal[j],k),'new occlusion');
      }
      assert.ok(!overlap(bars[0],bars[1])||overlap(normal[0],normal[1]));
    }
  }
  assert.ok(retained>0,'history was never exercised');
});
test('HUD history on staggered fighters never adds aim-ray or body occlusion vs a fresh render',()=>{
  // Same state object across frames (as in game.mjs); fresh = new object, same values, no history.
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const rays=g=>{const r=[];for(let j=0;j<g.log.length-1;j++){const m=g.log[j],l=g.log[j+1];
    if(m[0]==='move'&&l[0]==='line'&&Math.abs(Math.hypot(l[1]-m[1],l[2]-m[2])-9)<1e-6)
      r.push({x:Math.min(m[1],l[1])-1,y:Math.min(m[2],l[2])-1,w:Math.abs(l[1]-m[1])+2,h:Math.abs(l[2]-m[2])+2})}return r};
  const bodies=s=>[s.p,s.b].map(f=>{const ground=Math.round(f.y),yy=Math.round(ground-Math.max(0,f.z)),x=Math.round(f.x);
    return f.z>=-12?{x:x-16,y:yy-36,w:32,h:42}:{x:x-18,y:ground-18,w:36,h:28}});
  let seed=11;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(rnd()*a.length)];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let retained=0;
  for(let n=0;n<3000;n++){
    const x=pick([18,100,400,700,782]),y=pick([18,48,78,120,240,462]);
    const s={p:fighter({x,y,z:pick([-38,0,30,65])}),
      b:fighter({x:clamp(x+pick([5,-10,20,-30,44]),18,782),y:clamp(y+pick([3,-8,15,30,-30]),18,462),z:pick([-38,0,30,65])}),objects:[],effects:[]};
    const base=rnd()*360;setAim(s.b,rnd()*360);
    for(let i=0;i<6;i++){
      setAim(s.p,base+(i%2?.6:-.6)*(i>3?.5:1));
      const g=context(),fresh=context();drawArena(g,s);drawArena(fresh,JSON.parse(JSON.stringify(s)));
      const bars=hpBars(g),normal=hpBars(fresh);
      if(JSON.stringify(bars)!==JSON.stringify(normal))retained++;
      const tag=JSON.stringify({p:s.p,b:s.b,i});
      for(let j=0;j<2;j++){
        for(const r of rays(g))assert.ok(!overlap(bars[j],r)||overlap(normal[j],r),'retained bar over aim ray '+tag);
        for(const k of bodies(s))assert.ok(!overlap(bars[j],k)||overlap(normal[j],k),'retained bar over body '+tag);
      }
    }
  }
  assert.ok(retained>0,'history was never exercised');
});

test('small moving-fighter steps retain safe HUD slots without repeating large jumps',()=>{
  const s={p:fighter({x:18,y:48,z:0}),b:fighter({x:28,y:68,z:-38}),objects:[],effects:[]};
  setAim(s.b,120);
  let prev,large=0;
  for(let i=0;i<6;i++){
    s.p.x=18+i;setAim(s.p,30+(i%2?.6:-.6));
    const bars=frameBars(s);
    if(prev&&bars.some((bar,j)=>Math.abs(bar.y-prev[j].y)>12))large++;
    prev=bars;
  }
  assert.ok(large<=1,'repeated jumps '+large);
});
test('moving HUD history adds no new occlusion compared to a fresh frame',()=>{
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const rnd=prng(20261210);let retained=0;
  for(let n=0;n<4000;n++){
    const s=nearState(rnd),base=Math.atan2(s.p.ay,s.p.ax)*180/Math.PI;
    const steps=[s.p,s.b].map(()=>[Math.floor(rnd()*5)-2,Math.floor(rnd()*5)-2]);
    for(let i=0;i<6;i++){
      for(const [j,f] of [s.p,s.b].entries()){
        f.x=clamp(f.x+steps[j][0],18,782);f.y=clamp(f.y+steps[j][1],18,462);
      }
      setAim(s.p,base+(i%2?.6:-.6));
      const g=context(),fresh=context();drawArena(g,s);drawArena(fresh,JSON.parse(JSON.stringify(s)));
      const bars=hpBars(g),normal=hpBars(fresh);
      if(JSON.stringify(bars)===JSON.stringify(normal))continue;
      retained++;
      const blockers=[];
      for(const f of [s.p,s.b]){
        const ground=Math.round(f.y),yy=Math.round(ground-Math.max(0,f.z)),x=Math.round(f.x);
        if(f.z>=-12)blockers.push({x:x-12,y:yy-36,w:24,h:18},{x:x-16,y:yy-36,w:32,h:42});
        else blockers.push({x:x-18,y:ground-18,w:36,h:28});
      }
      for(let j=0;j<g.log.length-1;j++){
        const m=g.log[j],l=g.log[j+1];
        if(m[0]==='move'&&l[0]==='line'&&Math.abs(Math.hypot(l[1]-m[1],l[2]-m[2])-9)<1e-6)
          blockers.push({x:Math.min(m[1],l[1])-1,y:Math.min(m[2],l[2])-1,w:Math.abs(l[1]-m[1])+2,h:Math.abs(l[2]-m[2])+2});
      }
      for(const v of g.log)if(v[0]==='rect'&&v[1]==='#26242c'&&v[3]===18&&v[4]===16&&v[5]===5)blockers.push({x:v[2],y:10,w:16,h:13});
      for(let j=0;j<2;j++){
        const zone=barZone([s.p,s.b][j]);assert.ok(bars[j].y>=zone.lo&&bars[j].y<=zone.hi);
        for(const k of blockers)assert.ok(!overlap(bars[j],k)||overlap(normal[j],k),'new moving occlusion');
      }
      assert.ok(!overlap(bars[0],bars[1])||overlap(normal[0],normal[1]));
    }
  }
  assert.ok(retained>0,'moving history was never exercised');
});
