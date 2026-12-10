// P7-HUD-HYST: deterministic geometry diagnostic, not a browser or playtest.
// Run: node arena/tools/qa_hud_jitter.mjs
import {drawArena} from '../render.mjs';
function measure(drawArena){
  function bars(p,b,now){
    const out=[];
    const g={fillStyle:'',strokeStyle:'',lineWidth:1,
      fillRect(x,y,w,h){if(this.fillStyle==='#222'&&w===44&&h===5)out.push(y)},
      strokeRect(){},beginPath(){},ellipse(){},fill(){},moveTo(){},lineTo(){},stroke(){}};
    drawArena(g,{p,b,objects:[],effects:[]},now);
    if(out.length!==2||out.some(y=>!Number.isFinite(y)||y<2||y>473))throw new Error('invalid HP bars '+out);
    return out;
  }
  const f=(x,y,z,a)=>({x,y,z,hp:100,cd:0,ax:Math.cos(a),ay:Math.sin(a)});
  const delta=.6*Math.PI/180;
  let cases=0,affected=0,large=0,maxJump=0,worst=null;
  // Stationary bodies; only P aim changes by +/-0.6 degrees.
  for(const x of [18,400,782])for(const y of [48,78,240])
  for(const dx of [-10,0,10])for(const dy of [-20,0,20])
  for(const zp of [-38,0,65])for(const zb of [-38,0,65])
  for(let deg=0;deg<360;deg+=10){
    const a=deg*Math.PI/180,b=f(Math.max(18,Math.min(782,x+dx)),Math.max(18,Math.min(462,y+dy)),zb,a+Math.PI/2);
    const p0=f(x,y,zp,a-delta),p1=f(x,y,zp,a+delta);
    const lo=bars(p0,b,0),hi=bars(p1,b,16.67);
    const jump=Math.max(...lo.map((v,i)=>Math.abs(v-hi[i])));
    cases++;if(jump>12)affected++;if(jump>=40)large++;
    if(jump>maxJump){maxJump=jump;worst={p0,p1,b,lo,hi};}
  }
  if(!worst)return {cases,affected,large,maxJump,worst:null};
  // Repeat actual frame sequence, not merely multiplying the two-frame difference.
  let previous=null,sequenceMax=0,sequenceJumps=0;
  for(let i=0;i<60;i++){
    const ys=bars(i%2?worst.p1:worst.p0,worst.b,i*1000/60);
    if(previous){const d=Math.max(...ys.map((v,j)=>Math.abs(v-previous[j])));sequenceMax=Math.max(sequenceMax,d);if(d>12)sequenceJumps++;}
    previous=ys;
  }
  return {cases,affected,large,maxJump,worst,sequenceMax,sequenceJumps};
}
console.log(JSON.stringify(measure(drawArena),null,2));
