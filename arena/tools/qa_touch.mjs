// P4-QA: deterministic touch lifecycle stress against an independent reference model.
// Run: node arena/tools/qa_touch.mjs. This is not a DOM/browser or human playtest.
import assert from 'node:assert/strict';
import {createTouch} from '../touch.mjs';
import {newGame,tick,toggle,W,H} from '../engine.mjs';
// Layer scenarios: explicit abilities, the default roster neither digs nor flies (P6-ROSTER-ABILITA).
const LAYERS={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};
const seeds=96,steps=1000,sides=['move','aim'];
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8,`${a} != ${b}`);
const counts={start:0,accepted:0,move:0,end:0,clear:0,both:0,attacking:0,deadZone:0,engineTicks:0,KO:0};
for(let seed=1;seed<=seeds;seed++){
  let rng=seed;
  const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296};
  const t=createTouch(),m=new Map();let s=newGame({abilities:LAYERS});
  const vector=(x,y,r)=>{
    const len=Math.sqrt(x*x+y*y);
    if(r<=0||len<=.15*r)return [0,0];
    const a=Math.atan2(y,x);return [Math.cos(a),Math.sin(a)];
  };
  for(let i=0;i<steps;i++){
    const id=Math.floor(rand()*6),side=sides[Math.floor(rand()*2)],op=Math.floor(rand()*10);
    const r=[0,24,48,96][Math.floor(rand()*4)],x=Math.floor(rand()*161)-80,y=Math.floor(rand()*161)-80;
    try{
      if(op<3){
        counts.start++;
        const allowed=!m.has(side)&&![...m.values()].some(p=>p.id===id);
        assert.equal(t.start(side,id,x,y,r),allowed);
        if(allowed){m.set(side,{id,v:vector(x,y,r)});counts.accepted++}
      }else if(op<7){
        counts.move++;
        const p=[...m.values()].find(p=>p.id===id);
        assert.equal(t.move(id,x,y,r),!!p);if(p)p.v=vector(x,y,r);
      }else if(op<9){
        counts.end++;
        const owner=[...m.entries()].find(([,p])=>p.id===id);
        assert.equal(t.end(id),!!owner);if(owner)m.delete(owner[0]);
      }else{counts.clear++;t.clear();m.clear()}
      for(const side of sides){
        const actual=t.state(side),p=m.get(side),v=p?.v??[0,0];
        assert.equal(actual.id,p?.id??null);near(actual.x,v[0]);near(actual.y,v[1]);
        // Returned state must be a copy, not a way to mutate live input.
        actual.id=999;actual.x=999;assert.equal(t.state(side).id,p?.id??null);
      }
      if(m.size===2)counts.both++;
      const a=m.get('aim')?.v??[0,0],v=m.get('move')?.v??[0,0],active=a[0]!==0||a[1]!==0;
      const input=t.input(s.p);near(input.dx,v[0]);near(input.dy,v[1]);assert.equal(input.attack,active);
      if(active){counts.attacking++;near(input.aim.x,s.p.x+a[0]*10000);near(input.aim.y,s.p.y+a[1]*10000)}
      else{assert.equal(input.aim,null);if(m.has('aim'))counts.deadZone++}
      if(i%97===0)toggle(s.p,rand()<.5?-38:65);
      tick(s,input,1/60);counts.engineTicks++;
      for(const f of [s.p,s.b]){
        assert.ok([f.x,f.y,f.z,f.hp,f.cd,f.ax,f.ay].every(Number.isFinite));
        assert.ok(f.x>=18&&f.x<=W-18&&f.y>=18&&f.y<=H-18&&f.hp>=0&&f.hp<=100&&f.cd>=0);
      }
      if(s.winner){counts.KO++;s=newGame({abilities:LAYERS});t.clear();m.clear()}
    }catch(error){throw new Error(`seed=${seed} step=${i} op=${op} id=${id} side=${side} x=${x} y=${y} r=${r}: ${error.message}`,{cause:error})}
  }
  t.clear();assert.deepEqual(t.input(s.p),{dx:0,dy:0,aim:null,attack:false});
}
assert.ok(counts.both>0&&counts.attacking>0&&counts.deadZone>0&&counts.KO>0,'coverage check');
console.log(JSON.stringify({seeds,stepsPerSeed:steps,...counts,result:'PASS'},null,2));
