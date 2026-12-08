// Offline 1v1 diagnostic on the production grid. Run: node arena/tools/qa_duel_baseline.mjs
// Scripted opponents, not human playtest, roster balance, or a release gate.
// No tuning: snapshot of current combat; outcomes (except idle control) are not acceptance thresholds.
import {newGame,tick,layer,W,H} from '../engine.mjs';
import {hitsTerrain} from '../terrain.mjs';
const DT=1/60,LIMIT=3600;
const check=(condition,message)=>{if(!condition)throw Error(message);};
const strategies={
  idle:()=>({dx:0,dy:0}),
  hold:()=>({dx:0,dy:0,attack:true}),
  rush:s=>({dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,attack:true}),
  retreat:s=>({dx:s.p.x-s.b.x,dy:s.p.y-s.b.y,attack:true}),
  range:s=>{
    const dx=s.b.x-s.p.x,dy=s.b.y-s.p.y,d=Math.hypot(dx,dy);
    const v=d>78?1:d<65?-1:0;
    return {dx:dx*v,dy:dy*v,attack:true};
  },
  orbit:s=>{
    const dx=s.b.x-s.p.x,dy=s.b.y-s.p.y,d=Math.hypot(dx,dy);
    const v=d>78?1:d<65?-1:0;
    return {dx:dx*v-dy*.5,dy:dy*v+dx*.5,attack:true};
  }
};
const fixtures=[['default',180,240,620,240],['mirror',620,240,180,240]];
// Four symmetric diagonal starts; the cardinal starts at this radius are inside terrain.
for(const i of [1,3,5,7]){
  const a=Math.PI*i/4,x=Math.cos(a)*110,y=Math.sin(a)*110;
  fixtures.push(['angle'+i,400+x,240+y,400-x,240-y]);
}
function duel(name,strategy,[label,px,py,bx,by]){
  const s=newGame({terrain:true});
  Object.assign(s.p,{x:px,y:py});Object.assign(s.b,{x:bx,y:by});
  check([s.p,s.b].every(f=>!hitsTerrain(s.terrain,f.x,f.y,15)),'invalid fixture '+label);
  let frames=0,first=null;
  for(;frames<LIMIT&&!s.winner;frames++){
    const prevP=s.p.hp,prevB=s.b.hp;
    const input={...strategy(s),aim:{x:s.b.x,y:s.b.y}};
    tick(s,input,DT);
    if(!first&&(s.p.hp<prevP||s.b.hp<prevB))
      first={frame:frames+1,to:s.p.hp<prevP?(s.b.hp<prevB?'both':'p'):'b'};
    for(const f of [s.p,s.b]){
      check([f.x,f.y,f.z,f.hp,f.cd].every(Number.isFinite),'nonfinite '+name+'/'+label);
      check(f.x>=18-1e-8&&f.x<=W-18+1e-8&&f.y>=18-1e-8&&f.y<=H-18+1e-8,'bounds '+name+'/'+label);
      check(f.hp>=0&&f.hp<=100&&f.cd>=0,'health or cooldown '+name+'/'+label);
      check(layer(f)!==0||!hitsTerrain(s.terrain,f.x,f.y,15),'terrain collision '+name+'/'+label);
    }
  }
  if(s.winner){
    check((s.winner==='Moto Moto'&&s.b.hp===0)||(s.winner==='Il Pro'&&s.p.hp===0),'winner mismatch');
    const before=JSON.stringify(s);
    tick(s,{dx:1,dy:1,attack:true},DT);
    check(JSON.stringify(s)===before,'KO tick mutated state');
  }
  if(name==='idle')check(s.winner==='Il Pro'&&s.b.hp===100,'idle control did not reach expected KO');
  return {label,frames,winner:s.winner??'timeout',p:s.p.hp,b:s.b.hp,first,damage:s.terrainVersion};
}
function run(){return Object.entries(strategies).map(([name,strategy])=>({name,rows:fixtures.map(f=>duel(name,strategy,f))}));}
const results=run(),repeat=run();
check(JSON.stringify(results)===JSON.stringify(repeat),'baseline is not reproducible');
const summary=results.map(({name,rows})=>({name,matches:rows.length,playerWins:rows.filter(r=>r.winner==='Moto Moto').length,
  botWins:rows.filter(r=>r.winner==='Il Pro').length,timeouts:rows.filter(r=>r.winner==='timeout').length,
  firstPlayerHit:rows.filter(r=>r.first?.to==='b').length,
  playerWinningHP:rows.filter(r=>r.winner==='Moto Moto').map(r=>r.p),
  minFrames:Math.min(...rows.map(r=>r.frames)),maxFrames:Math.max(...rows.map(r=>r.frames))}));
console.log(JSON.stringify({dt:DT,limit:LIMIT,fixtures:fixtures.length,matches:fixtures.length*Object.keys(strategies).length,repeatIdentical:true,summary,results},null,2));
