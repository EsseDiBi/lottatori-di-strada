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
// Conservative trivial rejection: segment and half-width entirely outside the viewport.
function clipped(row){const [,,x1,y1,x2,y2,w]=row,r=w/2;return Math.max(x1,x2)+r<=0||Math.min(x1,x2)-r>=W||Math.max(y1,y2)+r<=0||Math.min(y1,y2)-r>=H;}
let frames=0,commands=0,edgeAim=0;const failuresByLayer={ground:0,air:0,underground:0};
for(const kind of ['moto','pro'])for(const x of [18,25,400,775,782])for(const y of [18,25,240,455,462])for(const z of [-38,-13,0,13,65])for(let a=0;a<32;a++)for(const cd of [0,.42]){
  const f=fighter({x,y,z,ax:Math.cos(a*Math.PI/16),ay:Math.sin(a*Math.PI/16),cd,hp:(a*17)%101});
  const before=JSON.stringify(f),g=context(),g2=context();drawFighter(g,f,kind,220);drawFighter(g2,f,kind,220);
  finite(g);assert.equal(JSON.stringify(f),before);assert.deepEqual(g.log,g2.log);
  const aim=g.log.find(r=>r[0]==='line'&&r[1]==='#fff');assert.ok(aim,'missing aim line');
  if(clipped(aim)){edgeAim++;failuresByLayer[z< -12?'underground':z>12?'air':'ground']++;}
  frames++;commands+=g.log.length;
}
const left=context(),down=context();drawFighter(left,fighter({x:18,ax:-1,ay:0}),'moto');drawFighter(down,fighter({y:462,ax:0,ay:1}),'pro');
const leftAim=left.log.find(r=>r[0]==='line'&&r[1]==='#fff'),downAim=down.log.find(r=>r[0]==='line'&&r[1]==='#fff');
// Isolate character identity: same underground position, health, heading and time.
const a=context(),b=context();drawFighter(a,fighter({z:-38}),'moto',220);drawFighter(b,fighter({z:-38}),'pro',220);
const indistinguishable=JSON.stringify(a.log)===JSON.stringify(b.log);
// Both can occupy the same XY while in air; check whether both locators and HP bars have identical coordinates.
const s={p:fighter({x:400,y:18,z:65,hp:100}),b:fighter({x:400,y:18,z:65,hp:24,ax:-1}),objects:[{x:400,y:160,hp:45}],effects:[]};
const both=context(),before=JSON.stringify(s);drawArena(both,s,220);finite(both);assert.equal(JSON.stringify(s),before);
const bars=both.log.filter(r=>r[0]==='rect'&&r[1]==='#222'&&r[4]===44&&r[5]===5);
const overlappingBars=bars.length===2&&JSON.stringify(bars[0])===JSON.stringify(bars[1]);
console.log(JSON.stringify({frames,commands,finiteDeterministicImmutable:true,edgeAim,failuresByLayer,leftAim,downAim,indistinguishableUnderground:indistinguishable,overlappingAirborneBars:overlappingBars},null,2));
if(edgeAim||indistinguishable||overlappingBars){console.error('P3 visual diagnostics FAIL: aim clipping, underground identity or overlapping health indicators require review.');process.exitCode=1;}
