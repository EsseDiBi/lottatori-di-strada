// P4: exercise actual game handlers and real engine; fake DOM/clock/render only.
// Node: node --test arena/ko-input.test.mjs. Not a browser/device playtest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newGame,tick,toggle,attack} from './engine.mjs';
import {createTouch} from './touch.mjs';

const source=readFileSync(new URL('./game.mjs',import.meta.url),'utf8');
const imports=[
  "import {newGame,tick,toggle} from './engine.mjs';",
  "import {createTouch} from './touch.mjs';",
  "import {drawArena} from './render.mjs';"
].join('\n')+'\n';
assert.ok(source.startsWith(imports),'game imports changed: review harness dependencies');
function fixture(){
  const elements=new Map(), listeners=new Map(), context={};
  const select=id=>{
    if(!elements.has(id))elements.set(id,{
      style:{},width:800,height:480,getContext:()=>({}),setPointerCapture:()=>{},
      getBoundingClientRect:()=>({left:0,top:0,width:800,height:480})
    });
    return elements.get(id);
  };
  let now=0,next;
  const addEventListener=(name,fn)=>listeners.set(name,fn);
  Object.assign(context,{
    document:{querySelector:select,addEventListener,hidden:false},
    window:{addEventListener},matchMedia:()=>({addEventListener}),
    performance:{now:()=>now},requestAnimationFrame:fn=>{next=fn},
    createTouch,newGame,tick,toggle,drawArena:()=>{}
  });
  runInNewContext(source.slice(imports.length),context,{filename:'game.mjs (KO input harness)'});
  return {
    state:()=>context.__arena.state,
    down(key,target){let prevented=false;listeners.get('keydown')({key,target,repeat:false,preventDefault(){prevented=true}});return prevented},
    up(key){listeners.get('keyup')({key})},
    key(key){this.down(key);this.up(key)},
    pad(id,pointerId,type='pointerdown'){select(id)['on'+type]({pointerId,pointerType:'touch',button:0,clientX:700,clientY:240,preventDefault(){}})},
    mouse(id){select('canvas').onpointerdown({pointerId:id,pointerType:'mouse',button:0,clientX:700,clientY:240})},
    hidden(value){context.document.hidden=value;listeners.get('visibilitychange')()},
    pointer(id){select(id).onpointerdown({pointerType:'touch',button:0,preventDefault(){}})},
    click(id){select(id).onclick({detail:0})},
    step(){now+=20;next(now)}
  };
}
function knockOut(f,winner){
  const s=f.state();
  s.p.x=180;s.p.y=240;s.b.x=210;s.b.y=240;
  s.p.ax=1;s.p.ay=0;s.b.ax=-1;s.b.ay=0;
  const a=winner==='Moto Moto'?s.p:s.b,b=a===s.p?s.b:s.p;
  for(let i=0;i<9;i++){a.cd=0;attack(s,a,b)}
  assert.equal(s.winner,winner,'fixture must reach actual KO');
  return JSON.stringify(s);
}
for(const winner of ['Moto Moto','Il Pro']){
  test(winner+': keyboard layer inputs cannot mutate KO state',()=>{
    const f=fixture(),before=knockOut(f,winner);
    for(const key of ['q','e','q','e',' ','d']){f.key(key);f.step();assert.equal(JSON.stringify(f.state()),before,key)}
  });
  test(winner+': touch and accessible buttons cannot mutate KO state',()=>{
    const f=fixture(),before=knockOut(f,winner);
    for(const id of ['#burrow','#fly','#attack']){
      f.pointer(id);f.step();assert.equal(JSON.stringify(f.state()),before,id+' pointer');
      f.click(id);f.step();assert.equal(JSON.stringify(f.state()),before,id+' click');
    }
  });
}
test('reset unlocks layer inputs and restores a fresh game',()=>{
  const f=fixture();knockOut(f,'Il Pro');f.pointer('#reset');
  assert.equal(f.state().winner,null);assert.equal(f.state().p.hp,100);
  f.key('q');assert.equal(f.state().p.targetZ,-38);
  f.pointer('#fly');assert.equal(f.state().p.targetZ,65);
  f.click('#fly');assert.equal(f.state().p.targetZ,0);
  f.step();
});

// Actual handlers + engine: the native button's Space default must not be canceled.
// This tests event routing, not the browser-generated click itself.
test('Space on a focused button is not consumed as a gameplay attack',()=>{
  const f=fixture(),target={closest:selector=>selector==='button'?{}:null};
  assert.equal(f.down(' ',target),false,'allow native keyboard activation');
  f.step();assert.equal(f.state().p.cd,0,'no gameplay attack while operating button');
  f.up(' ');f.click('#reset');assert.equal(f.state().p.hp,100);
});
test('Space outside a button still attacks without scrolling',()=>{
  const f=fixture();assert.equal(f.down(' ',{closest:()=>null}),true);
  f.step();assert.ok(f.state().p.cd>0);f.up(' ');
});
for(const action of ['reset','hidden'])test(action+' clears held keyboard, touch and mouse input',()=>{
  const f=fixture();f.down('d');f.down(' ');f.pad('#pad-move',1);f.pad('#pad-aim',2);f.mouse(3);f.pointer('#attack');
  f.step();assert.ok(f.state().p.x>180);assert.ok(f.state().p.cd>0);
  if(action==='reset')f.pointer('#reset');else f.hidden(true);
  const x=f.state().p.x,y=f.state().p.y;
  f.state().p.cd=0; // make a stale attack observable immediately
  f.pad('#pad-move',1,'pointermove');f.pad('#pad-aim',2,'pointermove');
  f.step();assert.equal(f.state().p.x,x);assert.equal(f.state().p.y,y);assert.equal(f.state().p.cd,0);
  f.pad('#pad-move',4);f.step();assert.ok(f.state().p.x>x,'new touch works');
});
