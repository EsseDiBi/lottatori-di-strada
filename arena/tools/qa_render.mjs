// Run: node arena/tools/qa_render.mjs. Recording context, not a browser or a playtest.
import assert from 'node:assert/strict';
import {drawFighter,drawArena} from '../render.mjs';
const W=800,H=480;
function context(){
  const log=[];let from;
  return {log,fillStyle:'',strokeStyle:'',lineWidth:1,
    fillRect(...a){log.push(['rect',this.fillStyle,...a])},
    strokeRect(...a){log.push(['border',this.strokeStyle,...a])},
    beginPath(){from=undefined},ellipse(...a){assert.ok(a[2]>=0&&a[3]>=0,'negative radius');log.push(['ellipse',this.fillStyle,...a])},fill(){},
    moveTo(...a){from=a},lineTo(...a){assert.ok(from);log.push(['line',this.strokeStyle,...from,...a,this.lineWidth]);from=a},stroke(){}};
}
const fighter=(opts={})=>({x:180,y:240,z:0,targetZ:0,hp:100,cd:0,ax:1,ay:0,...opts});
function finite(g){for(const row of g.log)for(const v of row)if(typeof v==='number')assert.ok(Number.isFinite(v),JSON.stringify(row));}
// Any part of the stroked segment (half-width included) outside the viewport is a failure, not only fully clipped ones.
function outside(row){const [,,x1,y1,x2,y2,w]=row,r=w/2;return Math.min(x1,x2)-r<0||Math.max(x1,x2)+r>W||Math.min(y1,y2)-r<0||Math.max(y1,y2)+r>H;}
const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
let frames=0,commands=0,edgeAim=0;const failuresByLayer={ground:0,air:0,underground:0};
for(const kind of ['moto','pro'])for(const x of [18,25,400,775,782])for(const y of [18,25,240,455,462])for(const z of [-38,-13,0,13,65])for(let a=0;a<32;a++)for(const cd of [0,.42]){
  const f=fighter({x,y,z,ax:Math.cos(a*Math.PI/16),ay:Math.sin(a*Math.PI/16),cd,hp:(a*17)%101});
  const before=JSON.stringify(f),g=context(),g2=context();drawFighter(g,f,kind,220);drawFighter(g2,f,kind,220);
  finite(g);assert.equal(JSON.stringify(f),before);assert.deepEqual(g.log,g2.log);
  const aim=g.log.find(r=>r[0]==='line'&&r[1]==='#fff');assert.ok(aim,'missing aim line');
  if(outside(aim)){edgeAim++;failuresByLayer[z< -12?'underground':z>12?'air':'ground']++;}
  frames++;commands+=g.log.length;
}
const left=context(),down=context();drawFighter(left,fighter({x:18,ax:-1,ay:0}),'moto');drawFighter(down,fighter({y:462,ax:0,ay:1}),'pro');
const leftAim=left.log.find(r=>r[0]==='line'&&r[1]==='#fff'),downAim=down.log.find(r=>r[0]==='line'&&r[1]==='#fff');
// Identity of the mound alone: overlay deferred, so HP bar, its colored notch and aim are excluded.
const a=context(),b=context();drawFighter(a,fighter({z:-38}),'moto',220,true);drawFighter(b,fighter({z:-38}),'pro',220,true);
const indistinguishable=JSON.stringify(a.log)===JSON.stringify(b.log);
// Geometric overlap of HP bars (44x5 bar + 2px notch = 44x7) and flying locators (16x13) over near positions in every layer pair.
let pairs=0,overlappingBars=0,overlappingLocators=0;
for(const za of [-38,0,65])for(const zb of [-38,0,65])for(const x of [18,400,782])for(const y of [18,240,462])for(const dx of [-30,-12,-5,0,5,12,30])for(const dy of [-60,-20,-5,0,5,20,60]){
  const s={p:fighter({x,y,z:za}),b:fighter({x:Math.min(782,Math.max(18,x+dx)),y:Math.min(462,Math.max(18,y+dy)),z:zb,hp:24,ax:-1}),objects:[{x:400,y:160,hp:45}],effects:[]};
  const g=context(),before=JSON.stringify(s);drawArena(g,s,220);finite(g);assert.equal(JSON.stringify(s),before);pairs++;commands+=g.log.length;
  const bars=g.log.filter(r=>r[0]==='rect'&&r[1]==='#222'&&r[4]===44&&r[5]===5).map(r=>({x:r[2],y:r[3],w:44,h:7}));
  assert.equal(bars.length,2);if(overlap(bars[0],bars[1]))overlappingBars++;
  const locs=g.log.filter(r=>r[0]==='rect'&&r[1]==='#26242c'&&r[3]===18&&r[4]===16&&r[5]===5).map(r=>({x:r[2],y:10,w:16,h:13}));
  if(locs.length===2&&overlap(locs[0],locs[1]))overlappingLocators++;
}
console.log(JSON.stringify({frames,pairs,commands,finiteDeterministicImmutable:true,edgeAim,failuresByLayer,leftAim,downAim,indistinguishableUnderground:indistinguishable,overlappingBars,overlappingLocators},null,2));
if(edgeAim||indistinguishable||overlappingBars||overlappingLocators){console.error('P3 visual diagnostics FAIL: aim partly outside viewport, underground identity or overlapping health/locator indicators.');process.exitCode=1;}
