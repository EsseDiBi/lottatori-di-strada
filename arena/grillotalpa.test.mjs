// P6-GRILLOTALPA: owner order 10.12.2026, Moto Moto digs and erupts under the opponent.
// Node: node --test arena/grillotalpa.test.mjs. Engine only, no browser claim.
// Namespace import: against an engine without the new exports each test fails on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.mjs';

const dt=1/60,idle={dx:0,dy:0};
const FLY={burrow:false,fly:true},DIG={burrow:true,fly:false};
// Row 3 (y=100) is free in the terrain arena too.
function setup(terrain,{b,bx=190,by=100}={}){
  const s=b?E.newGame({terrain,abilities:{p:E.ROSTER.motomoto,b}}):E.newGame({terrain});
  s.p.x=150;s.p.y=100;s.b.x=bx;s.b.y=by;return s;
}
// Pin the CPU: fixed position, no attacks, optional fixed altitude.
const pinB=(s,x,y,z)=>()=>{s.b.x=x;s.b.y=y;s.b.cd=1e3;if(z!==undefined)s.b.z=s.b.targetZ=z};
function steps(s,n,{pin,input=idle}={}){for(let i=0;i<n&&!s.winner;i++){pin?.();E.tick(s,input,dt)}}
function digDown(s,o){assert.equal(E.toggle(s.p,-38),true,'dig accepted');let n=0;while(E.layer(s.p)!==-1){steps(s,1,o);assert.ok(++n<30,'never went under')}return n}
function surface(s,o){assert.equal(E.toggle(s.p,0),true,'return accepted');let n=0;while(E.layer(s.p)!==0){steps(s,1,o);assert.ok(++n<30,'never surfaced')}return n}
const eruptions=s=>s.effects.filter(e=>e.kind==='eruption');
const dist=s=>Math.hypot(s.p.x-s.b.x,s.p.y-s.b.y);

test('roster: Moto Moto has the Grillotalpa, Il Pro can neither dig nor fly',()=>{
  assert.equal(E.ROSTER.motomoto.burrowMove,'Grillotalpa');
  assert.deepEqual(E.ROSTER.ilpro,{name:'Il Pro',burrow:false,fly:false});
  for(const terrain of [false,true]){
    const s=E.newGame({terrain});
    assert.equal(E.toggle(s.b,-38),false);assert.equal(E.toggle(s.b,65),false);
    assert.equal(E.toggle(s.p,65),false,'Moto Moto does not fly');
    assert.equal(E.toggle(s.p,-38),true,'Moto Moto digs');
    for(let i=0;i<600&&!s.winner;i++){if(i%60===0)E.toggle(s.p,-38);E.tick(s,idle,dt);assert.equal(s.b.z,0,'Il Pro left the ground')}
  }
});
test('GRILLOTALPA constants',()=>{
  assert.deepEqual(E.GRILLOTALPA,{damage:17,radius:60,maxUnder:2.5,recharge:3});
});

for(const terrain of [false,true]){
  test(`eruption: 17 damage once to a grounded opponent within radius (terrain=${terrain})`,()=>{
    const s=setup(terrain),pin=pinB(s,190,100);
    digDown(s,{pin});steps(s,20,{pin});assert.equal(s.b.hp,100,'no damage while underground');
    assert.equal(eruptions(s).length,0);
    surface(s,{pin});
    assert.equal(s.b.hp,83);
    const e=eruptions(s);assert.equal(e.length,1);
    assert.ok(Math.abs(e[0].x-s.p.x)<1e-9&&Math.abs(e[0].y-s.p.y)<1e-9&&e[0].t>.38,JSON.stringify(e[0]));
    steps(s,120,{pin});assert.equal(s.b.hp,83,'one hit per surfacing');assert.equal(s.winner,null);
  });
  test(`eruption: no damage outside the radius (terrain=${terrain})`,()=>{
    const bx=150+E.GRILLOTALPA.radius+5,s=setup(terrain,{bx}),pin=pinB(s,bx,100);
    digDown(s,{pin});steps(s,10,{pin});surface(s,{pin});steps(s,30,{pin});
    assert.equal(s.b.hp,100);assert.ok(dist(s)>E.GRILLOTALPA.radius);
  });
  test(`eruption: no damage to an opponent in the air or underground (terrain=${terrain})`,()=>{
    for(const [b,z] of [[FLY,65],[DIG,-38]]){
      const s=setup(terrain,{b}),pin=pinB(s,170,100,z);
      digDown(s,{pin});steps(s,10,{pin});surface(s,{pin});steps(s,30,{pin});
      assert.equal(s.b.hp,100,'opponent at z='+z);assert.equal(eruptions(s).length>0||s.p.digCd>0,true);
    }
  });
  test(`eruption KO sets the winner (terrain=${terrain})`,()=>{
    const s=setup(terrain),pin=pinB(s,180,100);s.b.hp=10;
    digDown(s,{pin});surface(s,{pin});
    assert.equal(s.b.hp,0);assert.equal(s.winner,'Moto Moto');
  });
  test(`forced surfacing after maxUnder, and its eruption still hits (terrain=${terrain})`,()=>{
    const s=setup(terrain),pin=pinB(s,190,100);
    digDown(s,{pin});let under=0,forcedAt=-1;
    while(E.layer(s.p)===-1){
      steps(s,1,{pin});under++;
      if(forcedAt<0&&s.p.targetZ===0){forcedAt=under;assert.equal(E.toggle(s.p,-38),false,'no re-dig while forced up');assert.equal(s.p.targetZ,0)}
      assert.ok(under<300,'still underground after 5 s');
    }
    assert.ok(Math.abs(forcedAt*dt-E.GRILLOTALPA.maxUnder)<=2*dt,'forced at '+forcedAt*dt);
    assert.ok(under*dt<E.GRILLOTALPA.maxUnder+.4,'surfaced at '+under*dt);
    assert.equal(s.b.hp,83);assert.equal(s.p.underTime,0);
  });
  test(`recharge refuses a new dig, then accepts it (terrain=${terrain})`,()=>{
    const s=setup(terrain,{bx:600,by:100}),pin=pinB(s,600,100);
    digDown(s,{pin});surface(s,{pin});
    assert.equal(s.p.digCd,E.GRILLOTALPA.recharge);
    assert.equal(E.toggle(s.p,-38),false);assert.equal(s.p.targetZ,0);
    assert.equal(E.toggle(s.p,0),true,'return during recharge');
    steps(s,Math.round(E.GRILLOTALPA.recharge/dt)-5,{pin});
    assert.equal(E.toggle(s.p,-38),false,'still recharging');
    // A direct write of targetZ is corrected too.
    s.p.targetZ=-38;steps(s,1,{pin});assert.equal(s.p.targetZ,0);assert.equal(s.p.z,0);
    steps(s,10,{pin});
    assert.equal(s.p.digCd,0);assert.equal(E.toggle(s.p,-38),true);assert.equal(s.p.targetZ,-38);
  });
}

test('returning to the ground is always accepted',()=>{
  const s=setup(true,{bx:600}),pin=pinB(s,600,100);
  assert.equal(E.toggle(s.p,-38),true);steps(s,2,{pin});
  assert.equal(E.toggle(s.p,0),true,'during the descent');assert.equal(s.p.targetZ,0);
  steps(s,10,{pin});digDown(s,{pin});steps(s,140,{pin});
  assert.ok(s.p.underTime>2.3&&E.layer(s.p)===-1);
  assert.equal(E.toggle(s.p,-38),true,'second toggle of the same layer returns');assert.equal(s.p.targetZ,0);
  steps(s,40,{pin});assert.equal(E.layer(s.p),0);
  assert.equal(E.toggle(s.p,0),true,'during recharge');assert.equal(s.p.targetZ,0);
});

for(const terrain of [false,true]){
  test(`CPU backs away after BOT_REACTION, not before (terrain=${terrain})`,()=>{
    const s=setup(terrain,{bx:220});s.b.cd=1e3;
    digDown(s);const d0=dist(s);let before=0,after=[];
    for(let i=0;i<130&&E.layer(s.p)===-1;i++){
      steps(s,1);
      if(s.b.observedLayer===-1&&s.b.observeTime>=E.BOT_REACTION)after.push(dist(s));else before=Math.max(before,dist(s));
    }
    assert.ok(before<=d0+1e-9,`moved away before reacting: ${before} > ${d0}`);
    assert.ok(after.length>60,'reaction window '+after.length);
    assert.ok(after.at(-1)>=100,'final distance '+after.at(-1));
    assert.ok(Math.max(...after)>d0+25,'never backed away');
    assert.equal(E.layer(s.b),0);
  });
  test(`quick surfacing under the CPU hits, a long wait does not (terrain=${terrain})`,()=>{
    const s=setup(terrain,{bx:200});s.b.cd=1e3;
    assert.equal(E.toggle(s.p,-38),true);let under=0;
    for(let i=0;i<60&&!(E.layer(s.p)===-1&&dist(s)<40);i++){
      const [dx,dy]=E.unit(s.b.x-s.p.x,s.b.y-s.p.y);steps(s,1,{input:{dx,dy}});if(E.layer(s.p)===-1)under++;
    }
    under+=surface(s);
    assert.ok(under*dt<E.BOT_REACTION,'underground for '+under*dt);
    assert.equal(s.b.hp,83,'quick surfacing');
    const t=setup(terrain);t.b.cd=1e3;
    digDown(t);steps(t,90);surface(t);
    assert.equal(t.b.hp,100,'the CPU felt the ground shake');assert.ok(dist(t)>E.GRILLOTALPA.radius);
  });
}

test('determinism: same inputs give identical JSON state, with eruptions',()=>{
  function play(){
    const s=E.newGame({terrain:true});let seed=11,erupt=0;
    const rand=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
    for(let i=0;i<2400&&!s.winner;i++){
      if(i%25===0)E.toggle(s.p,-38);
      const [dx,dy]=E.unit(s.b.x-s.p.x,s.b.y-s.p.y);
      E.tick(s,{dx:dx+rand()-.5,dy:dy+rand()-.5,aim:{x:s.b.x,y:s.b.y},attack:rand()<.2},dt);
      if(s.p.digCd===E.GRILLOTALPA.recharge)erupt++;
      assert.ok(Number.isFinite(s.p.digCd)&&Number.isFinite(s.p.underTime));
    }
    return {json:JSON.stringify(s),erupt};
  }
  const a=play(),b=play();
  assert.ok(a.erupt>0,'no surfacing happened');
  assert.equal(a.json,b.json);
  assert.equal(JSON.stringify(JSON.parse(a.json)),a.json);
});

// Review P6-GRILLOTALPA: blocked flee, flip-flop on the flee border, surviving mutants.
// Player digs and stays until the forced surfacing; CPU unpinned, no attacks.
function underRun(s,max=400){
  assert.equal(E.toggle(s.p,-38),true);
  let wasU=false,t=0,inv=0,last=0,pd=dist(s),still=0,maxStill=0,exit=-1;
  while(t<max){
    const ox=s.b.x,oy=s.b.y;E.tick(s,idle,dt);t++;
    const d=dist(s),sg=Math.abs(d-pd)<1e-9?0:Math.sign(d-pd);pd=d;
    if(sg&&last&&sg!==last)inv++;if(sg)last=sg;
    const reacted=s.b.observedLayer===-1&&s.b.observeTime>=E.BOT_REACTION;
    if(reacted&&d<E.BOT_FLEE.radius&&Math.hypot(s.b.x-ox,s.b.y-oy)<.01)still++;else still=0;
    maxStill=Math.max(maxStill,still);
    if(exit<0&&reacted&&d>E.GRILLOTALPA.radius)exit=t;
    if(E.layer(s.p)===-1)wasU=true;else if(wasU)break;
  }
  return {t,inv,maxStill,exit};
}
const place=(terrain,px,py,bx,by,abilities)=>{const s=E.newGame({terrain,abilities});s.p.x=px;s.p.y=py;s.b.x=bx;s.b.y=by;s.b.cd=1e3;return s};
// (416,208) touches block (12-13,5) from below; (416,200) would overlap it, an invalid position.
for(const [terrain,px,py,bx,by] of [[true,416,240,416,208],[false,60,60,40,40],[false,740,420,770,450],[true,60,60,40,40],[true,740,420,770,450]])
  test(`blocked CPU slides out of the eruption radius (terrain=${terrain}, player ${px},${py}, CPU ${bx},${by})`,()=>{
    const s=place(terrain,px,py,bx,by),r=underRun(s);
    assert.ok(r.exit>0&&r.exit*dt<E.GRILLOTALPA.maxUnder,'left the radius at tick '+r.exit);
    assert.ok(r.maxStill<10,'stuck for '+r.maxStill+' ticks');
    assert.equal(s.b.hp,100,'hit by the forced eruption');
  });
for(const terrain of [false,true])test(`flee border: no flip-flop, the CPU holds between radius and hold (terrain=${terrain})`,()=>{
  const y=terrain?100:240,s=place(terrain,400,y,450,y),r=underRun(s,150);
  assert.ok(r.inv<=2,'direction reversals '+r.inv);
  const d=dist(s);assert.ok(d>=E.BOT_FLEE.radius&&d<=E.BOT_FLEE.hold,'distance '+d);
});
for(const terrain of [false,true])test(`mutant: a CPU 200 px from an underground player keeps approaching (terrain=${terrain})`,()=>{
  // 320 px at the dig: about 200 px when the CPU reacts (it chases during BOT_REACTION).
  const s=place(terrain,150,100,470,100);assert.equal(E.toggle(s.p,-38),true);
  let pd=dist(s),atReaction=-1;
  for(let i=0;i<150;i++){E.tick(s,idle,dt);const d=dist(s);assert.ok(d<=pd+1e-9,`moved away at tick ${i}: ${pd} -> ${d}`);pd=d;
    if(atReaction<0&&s.b.observedLayer===-1&&s.b.observeTime>=E.BOT_REACTION)atReaction=d}
  assert.ok(atReaction>180,'distance at reaction '+atReaction);
  assert.ok(pd<=E.BOT_FLEE.hold&&pd>=E.BOT_FLEE.hold-5,'final distance '+pd);
});
for(const terrain of [false,true])test(`mutant: a fighter without dig written at z=-13 surfaces without eruption (terrain=${terrain})`,()=>{
  for(const who of ['p','b']){
    const s=place(terrain,150,100,175,100,{p:{},b:{}}),f=s[who],o=who==='p'?s.b:s.p;s.p.cd=1e3;
    f.z=-13;f.targetZ=0;
    for(let i=0;i<5;i++)E.tick(s,idle,dt);
    assert.equal(E.layer(f),0,who);assert.equal(o.hp,100,who+' erupted without dig');
    assert.equal(eruptions(s).length,0,who);assert.equal(f.digCd,0,who);
  }
});
for(const terrain of [false,true])test(`mutant: a dig-able CPU in recharge does not follow the player underground (terrain=${terrain})`,()=>{
  const s=place(terrain,150,100,600,100,{p:DIG,b:DIG});s.b.digCd=E.GRILLOTALPA.recharge;
  assert.equal(E.toggle(s.p,-38),true);
  for(let i=0;i<120;i++){E.tick(s,idle,dt);assert.equal(s.b.targetZ,0,'tick '+i);assert.equal(s.b.z,0,'tick '+i)}
  assert.ok(s.b.observedLayer===-1&&s.b.observeTime>=E.BOT_REACTION,'the CPU saw the player underground');
});

// QA: a lethal eruption ends the tick before any further movement or aiming.
for(const terrain of [false,true])for(const who of ['p','b'])
  test(`lethal eruption freezes movement and aim in the same tick (terrain=${terrain}, fighter=${who})`,()=>{
    const s=place(terrain,150,100,180,100,{p:E.ROSTER.motomoto,b:DIG});
    const f=s[who],victim=who==='p'?s.b:s.p;
    assert.equal(E.toggle(f,-38),true);
    for(let i=0;i<6;i++)E.tick(s,idle,dt);
    assert.equal(E.layer(f),-1);
    // Keep the CPU at a valid, nearby point while arranging the lethal return.
    s.p.x=150;s.p.y=100;s.b.x=180;s.b.y=100;s.b.cd=1e3;
    victim.hp=10;
    assert.equal(E.toggle(f,0),true);
    let lethal=false;
    for(let i=0;i<30;i++){
      s.p.x=150;s.p.y=100;s.b.x=180;s.b.y=100;
      const before={x:s.p.x,y:s.p.y,ax:s.p.ax,ay:s.p.ay};
      E.tick(s,{dx:1,dy:0,aim:{x:150,y:0},attack:false},dt);
      if(!s.winner)continue;
      assert.equal(s.winner,who==='p'?'Moto Moto':'Il Pro');
      assert.equal(victim.hp,0);
      assert.deepEqual({x:s.p.x,y:s.p.y,ax:s.p.ax,ay:s.p.ay},before);
      const frozen=JSON.stringify(s);
      E.tick(s,{dx:1,dy:1,attack:true},dt);
      assert.equal(JSON.stringify(s),frozen);
      lethal=true;break;
    }
    assert.ok(lethal,'no lethal surfacing');
  });
