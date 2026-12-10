// P4 regression: execute actual game event handlers + touch module in Node.
// Fake DOM, clock, renderer and engine tick spy: NOT a browser or device test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createTouch} from './touch.mjs';

const source=readFileSync(new URL('./game.mjs',import.meta.url),'utf8');
const imports=[
  "import {newGame,tick,toggle} from './engine.mjs';",
  "import {createTouch} from './touch.mjs';",
  "import {drawArena} from './render.mjs';"
].join('\n')+'\n';
assert.ok(source.startsWith(imports),'game imports changed: review harness dependencies');

function fixture(cw=100,ch=100,rw=100,rh=100){
  const elements=new Map(), listeners=new Map(), inputs=[];
  const select=id=>{
    if(!elements.has(id))elements.set(id,{
      style:{},width:cw,height:ch,getContext:()=>({}),setPointerCapture:()=>{},setAttribute:()=>{},
      getBoundingClientRect:()=>(id==='canvas'?{left:0,top:0,width:rw,height:rh}:{left:0,top:0,width:100,height:100})
    });
    return elements.get(id);
  };
  let now=0, next;
  const addEventListener=(name,fn)=>listeners.set(name,fn);
  runInNewContext(source.slice(imports.length),{
    document:{querySelector:select,addEventListener,hidden:false},
    window:{addEventListener},matchMedia:()=>({addEventListener}),
    performance:{now:()=>now},requestAnimationFrame:fn=>{next=fn},
    createTouch,newGame:()=>({p:{x:180,y:240,hp:100},b:{hp:100}}),
    tick:(_state,input)=>inputs.push(input),toggle:()=>{},drawArena:()=>{}
  },{filename:'game.mjs (input harness)'});
  return {
    fire(name){listeners.get(name)()},
    event(target,type,id,x=80,y=50,pointerType='touch',button=0){
      const el=select(target),fn=el['on'+type];
      assert.equal(typeof fn,'function',`${target}: missing ${type} handler`);
      fn.call(el,{pointerId:id,clientX:x,clientY:y,pointerType,button,preventDefault(){}});
    },
    knob(side){return select('#pad-'+side+' .knob').style.transform},
    step(){const count=inputs.length;now+=20;next(now);assert.ok(inputs.length>count,'no simulation tick');return inputs.at(-1)}
  };
}
const move='#pad-move',aim='#pad-aim';
const neutral='translate(calc(-50% + 0px),calc(-50% + 0px))';
function both(f){f.event(move,'pointerdown',1);f.event(aim,'pointerdown',2,50,80);const i=f.step();assert.equal(i.dx,1);assert.equal(i.attack,true);assert.ok(i.aim.y>240)}

test('aim pointercancel stops attack, keeps movement and ignores stale moves',()=>{
  const f=fixture();both(f);f.event(aim,'pointercancel',2);f.event(aim,'pointermove',2,80,50);
  const i=f.step();assert.equal(i.attack,false);assert.equal(i.aim,null);assert.equal(i.dx,1);assert.equal(f.knob('aim'),neutral);
});
test('movement pointercancel stops movement while aim remains active',()=>{
  const f=fixture();both(f);f.event(move,'pointercancel',1);const i=f.step();
  assert.equal(i.dx,0);assert.equal(i.dy,0);assert.equal(i.attack,true);assert.equal(f.knob('move'),neutral);
});
test('lost capture and late duplicate cancel cannot release a new owner',()=>{
  const f=fixture();both(f);f.event(aim,'lostpointercapture',2);assert.equal(f.step().attack,false);
  f.event(aim,'pointerdown',3,20,50);f.event(aim,'pointercancel',2);f.event(aim,'lostpointercapture',2);
  const i=f.step();assert.equal(i.attack,true);assert.ok(i.aim.x<180);assert.equal(i.dx,1);
});
test('dead zone exact boundary is neutral; just outside activates and re-entry cancels',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,57.5,50);assert.equal(f.step().attack,false);
  f.event(aim,'pointermove',2,57.5001,50);assert.equal(f.step().attack,true);
  f.event(aim,'pointermove',2,57.4999,50);const i=f.step();assert.equal(i.attack,false);assert.equal(i.aim,null);assert.equal(f.knob('aim'),neutral);
});
test('mouse cancellation releases held attack and allows a new mouse pointer',()=>{
  const f=fixture();f.event('canvas','pointerdown',10,80,50,'mouse');assert.equal(f.step().attack,true);
  f.event('canvas','pointercancel',10,80,50,'mouse');assert.equal(f.step().attack,false);
  f.event('canvas','pointerdown',11,80,50,'mouse');assert.equal(f.step().attack,true);
  f.event('canvas','lostpointercapture',11,80,50,'mouse');assert.equal(f.step().attack,false);
});

test('stale mouse cancellation does not release the current mouse owner',()=>{
  const f=fixture();f.event('canvas','pointerdown',10,80,50,'mouse');assert.equal(f.step().attack,true);
  f.event('canvas','pointerup',10,80,50,'mouse');assert.equal(f.step().attack,false);
  f.event('canvas','pointerdown',11,80,50,'mouse');assert.equal(f.step().attack,true);
  f.event('canvas','pointercancel',10,80,50,'mouse');f.event('canvas','lostpointercapture',10,80,50,'mouse');
  assert.equal(f.step().attack,true);
  f.event('canvas','pointerup',11,80,50,'mouse');assert.equal(f.step().attack,false);
});
test('touch and pen on the canvas do not start a mouse attack or capture its owner',()=>{
  const f=fixture();for(const pointerType of ['touch','pen']){
    f.event('canvas','pointerdown',20,80,50,pointerType);const i=f.step();assert.equal(i.attack,false);assert.equal(i.aim,null);
    f.event('canvas','pointerup',20,80,50,pointerType);
  }
  f.event('canvas','pointerdown',21,80,50,'mouse');assert.equal(f.step().attack,true);
});
test('touch and pen moves on the canvas do not steer the mouse aim',()=>{
  const f=fixture();for(const pointerType of ['touch','pen']){
    f.event('canvas','pointermove',20,10,90,pointerType);assert.equal(f.step().aim,null);
  }
  f.event('canvas','pointermove',21,10,90,'mouse');const i=f.step();assert.equal(i.aim.x,10);assert.equal(i.aim.y,90);assert.equal(i.attack,false);
});

test('touch held on the canvas neither blocks the mouse nor ends its attack',()=>{const f=fixture();
  f.event('canvas','pointerdown',20,80,50,'touch');f.event('canvas','pointerdown',21,80,50,'mouse');assert.equal(f.step().attack,true);
  f.event('canvas','pointerup',20,80,50,'touch');f.event('canvas','lostpointercapture',20,80,50,'touch');assert.equal(f.step().attack,true)});
test('right mouse button on the canvas does not attack',()=>{const f=fixture();f.event('canvas','pointerdown',10,80,50,'mouse',2);assert.equal(f.step().attack,false)});
test('pointerup on the aim pad releases the attack',()=>{const f=fixture();both(f);f.event(aim,'pointerup',2);assert.equal(f.step().attack,false)});
test('aim knob leaves neutral while the finger is held',()=>{const f=fixture();both(f);assert.notEqual(f.knob('aim'),neutral)});
test('mouse aim is scaled from CSS size to the 800x480 canvas',()=>{const f=fixture(800,480,400,240);f.event('canvas','pointermove',21,10,90,'mouse');const i=f.step();assert.equal(i.aim.x,20);assert.equal(i.aim.y,180)});
test('window blur and orientation change release held pads',()=>{for(const ev of ['blur','change']){const f=fixture();both(f);f.fire(ev);const i=f.step();assert.equal(i.attack,false);assert.equal(i.dx,0)}});
test('touch on a pad clears a stale mouse aim',()=>{const f=fixture();f.event('canvas','pointermove',21,10,90,'mouse');f.event(aim,'pointerdown',2,50,50);assert.equal(f.step().aim,null)});

test('directional touch flick wholly between ticks attacks once in the released direction',()=>{
  const f=fixture();f.event(move,'pointerdown',1);f.event(aim,'pointerdown',2,50,80);f.event(aim,'pointerup',2);f.event(aim,'lostpointercapture',2);
  const i=f.step();assert.equal(i.attack,true);assert.ok(i.aim.y>240);assert.equal(i.dx,1);
  assert.equal(f.step().attack,false);
});
test('neutral to directional touch flick preserves the final vector',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,50,50);f.event(aim,'pointermove',2,20,50);f.event(aim,'pointerup',2);
  const i=f.step();assert.equal(i.attack,true);assert.ok(i.aim.x<180);assert.equal(f.step().attack,false);
});
for(const event of ['pointercancel','lostpointercapture'])test('unconsumed aim '+event+' does not attack',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);f.event(aim,event,2);assert.equal(f.step().attack,false);
});
test('neutral return before release does not attack',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);f.event(aim,'pointermove',2,50,50);f.event(aim,'pointerup',2);assert.equal(f.step().attack,false);
});
test('previously consumed aim moved and released before next tick does not attack again',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);assert.equal(f.step().attack,true);f.event(aim,'pointermove',2,20,50);f.event(aim,'pointerup',2);assert.equal(f.step().attack,false);
});
for(const event of ['blur','change'])test(event+' discards queued aim flick',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);f.event(aim,'pointerup',2);f.fire(event);assert.equal(f.step().attack,false);
});
test('new aim owner supersedes queued flick and stale cancellation cannot consume new owner',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);f.event(aim,'pointerup',2);f.event(aim,'pointerdown',3,20,50);f.event(aim,'pointercancel',2);
  const i=f.step();assert.equal(i.attack,true);assert.ok(i.aim.x<180);f.event(aim,'pointerup',3);assert.equal(f.step().attack,false);
});
test('center tap does not attack',()=>{const f=fixture();f.event(aim,'pointerdown',2,50,50);f.event(aim,'pointerup',2);assert.equal(f.step().attack,false)});
test('neutral then reactivation after a held tick buffers one new flick',()=>{
  const f=fixture();f.event(aim,'pointerdown',2,80,50);assert.equal(f.step().attack,true);f.event(aim,'pointermove',2,50,50);f.event(aim,'pointermove',2,20,50);f.event(aim,'pointerup',2);
  const i=f.step();assert.equal(i.attack,true);assert.ok(i.aim.x<180);assert.equal(f.step().attack,false);
});
