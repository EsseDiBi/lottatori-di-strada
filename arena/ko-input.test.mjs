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
// fixture(abilities): every newGame of game.mjs (start and reset) gets these abilities.
function fixture(abilities){
  const elements=new Map(), listeners=new Map(), context={};
  let focused=null; // fake document.activeElement: only buttons take focus here
  const select=id=>{
    if(!elements.has(id)){
      const el={
        style:{},width:800,height:480,getContext:()=>({}),setPointerCapture:()=>{},
        getBoundingClientRect:()=>({left:0,top:0,width:800,height:480}),
        focus(){focused=el},blur(){if(focused===el)focused=null},setAttribute(k,v){(el.attrs??={})[k]=v},
        closest:selector=>selector==='button'&&id.startsWith('#')&&!id.startsWith('#pad')?el:null
      };
      elements.set(id,el);
    }
    return elements.get(id);
  };
  let now=0,next;
  const addEventListener=(name,fn)=>listeners.set(name,fn);
  Object.assign(context,{
    document:{querySelector:select,addEventListener,hidden:false},
    window:{addEventListener},matchMedia:()=>({addEventListener}),
    performance:{now:()=>now},requestAnimationFrame:fn=>{next=fn},
    createTouch,newGame:abilities?o=>newGame({abilities,...o}):newGame,tick,toggle,drawArena:()=>{}
  });
  runInNewContext(source.slice(imports.length),context,{filename:'game.mjs (KO input harness)'});
  return {
    state:()=>context.__arena.state,el:select,arena:()=>context.__arena,
    down(key,target){let prevented=false;listeners.get('keydown')({key,target,repeat:false,preventDefault(){prevented=true}});return prevented},
    up(key){listeners.get('keyup')({key})},
    key(key){this.down(key);this.up(key)},
    pad(id,pointerId,type='pointerdown'){select(id)['on'+type]({pointerId,pointerType:'touch',button:0,clientX:700,clientY:240,preventDefault(){}})},
    mouse(id){select('canvas').onpointerdown({pointerId:id,pointerType:'mouse',button:0,clientX:700,clientY:240})},
    mouseEvent(type,id,x=700,y=240){select('canvas')['on'+type]({pointerId:id,pointerType:'mouse',button:0,clientX:x,clientY:y})},
    blur(){listeners.get('blur')()},
    hidden(value){context.document.hidden=value;listeners.get('visibilitychange')()},
    pointer(id){select(id).onpointerdown({pointerType:'touch',button:0,preventDefault(){}})},
    click(id){select(id).onclick({detail:0})},
    focus(id){select(id).focus()},
    focused:()=>focused,
    // Browser model: Space keydown targets the focused element (else body); on keyup a
    // focused button gets its native keyboard click (detail 0).
    space(){const target=focused||{closest:()=>null},button=focused;
      const prevented=this.down(' ',target);this.up(' ');if(button)button.onclick({detail:0});return prevented},
    elapse(ms){now+=ms},
    step(ms=20){now+=ms;next(now)}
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
// KO tests use abilities on purpose: with the default roster the engine already refuses Q/E
// and Scava/Vola, so only BOTH proves that togglePlayer blocks layer input after KO (review P6).
const BOTH={p:{burrow:true,fly:true},b:{burrow:true,fly:true}};
for(const winner of ['Moto Moto','Il Pro']){
  test(winner+': keyboard layer inputs cannot mutate KO state',()=>{
    const f=fixture(BOTH),before=knockOut(f,winner);
    for(const key of ['q','e','q','e',' ','d']){f.key(key);f.step();assert.equal(JSON.stringify(f.state()),before,key)}
  });
  test(winner+': touch and accessible buttons cannot mutate KO state',()=>{
    const f=fixture(BOTH),before=knockOut(f,winner);
    for(const id of ['#burrow','#fly','#attack']){
      f.pointer(id);f.step();assert.equal(JSON.stringify(f.state()),before,id+' pointer');
      f.click(id);f.step();assert.equal(JSON.stringify(f.state()),before,id+' click');
    }
  });
}
test('reset unlocks layer inputs and restores a fresh game',()=>{
  const f=fixture(BOTH);knockOut(f,'Il Pro');f.pointer('#reset');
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
// A keyboard-activated button must give focus back: otherwise every later Space
// re-activates it (reset wipes the match, burrow/fly toggle) and attack is lost.
for(const id of ['#reset','#burrow','#fly'])test('Space on focused '+id+' acts once, then Space attacks again',()=>{
  const f=fixture(BOTH);f.focus(id);
  assert.equal(f.space(),false,'native activation allowed');f.step();
  if(id!=='#reset')assert.equal(f.state().p.targetZ,id==='#burrow'?-38:65,'first Space toggles the layer');
  assert.equal(f.focused(),null,id+' keeps keyboard focus after activation');
  const p=f.state().p;assert.equal(p.cd,0,'button activation is not an attack');
  p.x=300;const z=p.targetZ; // a reset would restore x=180; a toggle would change targetZ
  assert.equal(f.space(),true,'second Space is gameplay');f.step();
  const q=f.state().p;
  assert.ok(q.cd>0,'second Space must attack');
  assert.ok(q.x>=299,'second Space must not reset the match');
  assert.equal(q.targetZ,z,'second Space must not toggle the layer');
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
  if(action==='hidden'){f.hidden(false);f.step()}
  f.pad('#pad-move',4);f.step();assert.ok(f.state().p.x>x,'new touch works');
});

// Delayed frames must not discard a short attack, and visibility must not accrue simulation debt.
for(const ms of [50,100,119,120,121,250,1000])test('attack survives a first frame delayed '+ms+' ms',()=>{
  const f=fixture();f.pointer('#attack');f.step(ms);
  assert.ok(f.state().p.cd>0,'buffered attack consumed by simulation');
});
test('attack buffer spans a short cooldown but does not fire again after expiry',()=>{
  const f=fixture();f.state().p.cd=.05;f.pointer('#attack');
  f.step(100);assert.ok(f.state().p.cd>.3);
  for(let i=0;i<30;i++)f.step();
  assert.equal(f.state().p.cd,0,'no second attack after short buffer');
});
for(const backgroundFrame of [false,true])test('hidden offline match accrues no debt; background RAF='+backgroundFrame,()=>{
  const f=fixture();f.step(100);const before=JSON.stringify(f.state());
  f.hidden(true);if(backgroundFrame)f.step(1000);
  assert.equal(JSON.stringify(f.state()),before);
  f.hidden(false);f.step(5000);
  assert.equal(JSON.stringify(f.state()),before,'first resumed frame must only anchor the clock');
  f.down('d');f.step();assert.ok(f.state().p.x>180,'subsequent frame resumes');
});
test('reset and visibility clear a queued attack before its first tick',()=>{
  for(const action of ['reset','hidden']){
    const f=fixture();f.pointer('#attack');
    if(action==='reset')f.pointer('#reset');else{f.hidden(true);f.step(1000);f.hidden(false);f.step(1000)}
    f.step(100);assert.equal(f.state().p.cd,0,action);
  }
});

// Short presses fully between two simulation ticks; no change to continuous aim joystick.
for(const ms of [17,33,100,250])for(const kind of ['keyboard','mouse'])test(kind+' tap survives '+ms+' ms frame',()=>{
  const f=fixture();if(kind==='keyboard')f.key(' ');else{f.mouse(1);f.mouseEvent('pointerup',1);f.mouseEvent('lostpointercapture',1)}
  f.step(ms);assert.ok(f.state().p.cd>0);
  f.state().p.cd=0;f.step();assert.equal(f.state().p.cd,0,'tap must not repeat');
});
for(const event of ['pointercancel','lostpointercapture'])test('mouse '+event+' is not a tap',()=>{
  const f=fixture();f.mouse(1);f.mouseEvent(event,1);f.step();assert.equal(f.state().p.cd,0);
});
test('short mouse tap retains original aim despite subsequent mouse motion',()=>{
  const f=fixture();f.mouse(1);f.mouseEvent('pointerup',1);f.mouseEvent('pointermove',1,0,240);
  f.step(17);assert.ok(f.state().p.cd>0);assert.ok(f.state().p.ax>.99);
});
test('short keyboard tap retains aim at keydown',()=>{
  const f=fixture();f.mouseEvent('pointermove',1,700,240);f.key(' ');f.mouseEvent('pointermove',1,0,240);
  f.step(17);assert.ok(f.state().p.cd>0);assert.ok(f.state().p.ax>.99);
});
for(const kind of ['keyboard','mouse'])for(const action of ['blur','reset','hidden'])test(action+' clears '+kind+' tap',()=>{
  const f=fixture();if(kind==='keyboard')f.key(' ');else{f.mouse(1);f.mouseEvent('pointerup',1)}
  if(action==='blur')f.blur();else if(action==='reset')f.pointer('#reset');else{f.hidden(true);f.step();f.hidden(false);f.step()}
  f.step();assert.equal(f.state().p.cd,0);
});
for(const kind of ['keyboard','mouse'])test(kind+' release after a held tick does not queue another attack',()=>{
  const f=fixture();if(kind==='keyboard')f.down(' ');else f.mouse(1);f.step();assert.ok(f.state().p.cd>0);
  if(kind==='keyboard')f.up(' ');else f.mouseEvent('pointerup',1);
  f.state().p.cd=0;f.step();assert.equal(f.state().p.cd,0);
});


// Reset must discard wall-clock time AND residual sub-tick debt from the old match.
for(const ms of [0,5,16,20,50,100,250,1000])test('reset isolates match clock after '+ms+' ms without RAF',()=>{
  const f=fixture();f.step(8);f.elapse(ms);f.pointer('#reset');
  const fresh=JSON.stringify(newGame({terrain:true}));
  f.step(0);assert.equal(JSON.stringify(f.state()),fresh,'old elapsed time must not reach new match');
  f.down('d');f.step(20);assert.ok(f.state().p.x>180,'new match accepts fresh movement');
});
test('accessible reset discards old clock debt',()=>{
  const f=fixture();f.step(8);f.elapse(250);f.click('#reset');
  f.step(0);assert.equal(JSON.stringify(f.state()),JSON.stringify(newGame({terrain:true})));
});
test('reset clears sub-tick remainder even without a long delay',()=>{
  const f=fixture();f.step(15);f.pointer('#reset');const fresh=JSON.stringify(f.state());
  f.step(2);assert.equal(JSON.stringify(f.state()),fresh);
  f.down('d');f.step(15);assert.ok(f.state().p.x>180);
});
test('reset while hidden stays fresh across resume',()=>{
  const f=fixture();f.step(8);f.hidden(true);f.elapse(1000);f.pointer('#reset');
  f.step(0);f.hidden(false);f.step(5000);
  assert.equal(JSON.stringify(f.state()),JSON.stringify(newGame({terrain:true})));
  f.down('d');f.step(20);assert.ok(f.state().p.x>180);
});
test('reset discards old held input and elapsed time',()=>{
  const f=fixture();f.down('d');f.down(' ');f.step(8);f.elapse(250);
  f.pointer('#reset');f.step(0);assert.equal(JSON.stringify(f.state()),JSON.stringify(newGame({terrain:true})));
  f.down('d');f.step(20);assert.ok(f.state().p.x>180);assert.equal(f.state().p.cd,0);
});

// P6-GRILLOTALPA (owner order 10.12.2026): default Moto Moto digs, never flies; reset keeps the roster.
test('default roster: Vola disabled and refused, Scava (Grillotalpa) enabled and working, also after reset',()=>{
  const f=fixture();
  for(const round of ['start','reset']){
    const fly=f.el('#fly');assert.equal(fly.disabled,true,round);assert.equal(fly.attrs['aria-disabled'],'true',round);assert.equal(fly.title,'Mossa non disponibile per questo lottatore',round);
    const dig=f.el('#burrow');assert.equal(dig.disabled,false,round);assert.equal(dig.attrs['aria-disabled'],'false',round);assert.ok(dig.title.startsWith('Grillotalpa: '),round+dig.title);
    f.key('e');f.pointer('#fly');f.click('#fly');
    for(let i=0;i<40;i++){f.step();assert.equal(f.state().p.targetZ,0,round);assert.equal(f.state().p.z,0,round)}
    f.key('q');for(let i=0;i<40;i++)f.step();
    assert.ok(f.state().p.z<-12,round+': Q did not dig');assert.equal(f.state().b.z,0,round);
    f.key('q');for(let i=0;i<40;i++)f.step();
    assert.equal(f.state().p.z,0,round+': Q did not return');
    f.pointer('#reset');
  }
});
test('abilities enable the buttons, and __arena.restart switches back and forth',()=>{
  const f=fixture(BOTH);
  for(const id of ['#burrow','#fly']){assert.equal(f.el(id).disabled,false,id);assert.equal(f.el(id).attrs['aria-disabled'],'false',id);assert.equal(f.el(id).title,'',id)}
  const h=f.arena();h.restart({abilities:{p:{burrow:false,fly:true}}});
  assert.equal(f.el('#burrow').disabled,true);assert.equal(f.el('#fly').disabled,false);
  f.key('q');assert.equal(f.state().p.targetZ,0);f.key('e');assert.equal(f.state().p.targetZ,65);
  assert.equal(f.state().terrain!==undefined,true,'restart keeps the terrain arena');
});
