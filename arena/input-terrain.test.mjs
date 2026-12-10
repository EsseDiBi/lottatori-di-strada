// P4/P5 cross-layer regression: real handlers, engine and renderer; synthetic DOM/clock/canvas.
// Node: node --test arena/input-terrain.test.mjs. No browser or physical device claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newGame,tick,toggle} from './engine.mjs';
import {createTouch} from './touch.mjs';
import {drawArena} from './render.mjs';
import {damageCell} from './terrain.mjs';

const source=readFileSync(new URL('./game.mjs',import.meta.url),'utf8');
const imports=[
  "import {newGame,tick,toggle} from './engine.mjs';",
  "import {createTouch} from './touch.mjs';",
  "import {drawArena} from './render.mjs';"
].join('\n')+'\n';
assert.ok(source.startsWith(imports),'game imports changed: review harness dependencies');
function fixture(){
  const elements=new Map(), listeners=new Map(), rects=[], context={};
  const g={fillStyle:'',strokeStyle:'',fillRect(...a){rects.push([this.fillStyle,...a])},strokeRect(){},beginPath(){},ellipse(){},fill(){},moveTo(){},lineTo(){},stroke(){}};
  const select=id=>{
    if(!elements.has(id))elements.set(id,{style:{},width:800,height:480,getContext:()=>g,setPointerCapture(){},setAttribute(k,v){(this.attrs??={})[k]=v},
      getBoundingClientRect:()=>({left:0,top:0,width:800,height:480})});
    return elements.get(id);
  };
  let now=0,next;
  const addEventListener=(n,f)=>listeners.set(n,f);
  Object.assign(context,{document:{querySelector:select,addEventListener,hidden:false},
    window:{addEventListener},matchMedia:()=>({addEventListener}),
    performance:{now:()=>now},requestAnimationFrame:fn=>{next=fn},
    newGame,tick,toggle,createTouch,drawArena});
  runInNewContext(source.slice(imports.length),context,{filename:'game.mjs (input-terrain harness)'});
  return {state:()=>context.__arena.state,
    key(k){listeners.get('keydown')({key:k,repeat:false,preventDefault(){}});listeners.get('keyup')({key:k})},
    mouse(type,x=700,y=240){select('canvas')['on'+type]({pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:y})},
    pointer(id){select(id).onpointerdown({pointerType:'touch',button:0,preventDefault(){}})},
    hidden(v){context.document.hidden=v;listeners.get('visibilitychange')()},el:select,
    step(ms=20){now+=ms;rects.length=0;next(now)},elapse(ms){now+=ms},rects};
}
const id=7*25+8;
const near=f=>{f.state().p.x=195;f.state().p.y=240};
const tap=f=>{f.mouse('pointermove');f.key(' ');f.mouse('pointermove',0);f.step(20)};
const cell=f=>f.state().terrain.cells[id];
const rect=(f,color,x,y,w,h)=>f.rects.some(r=>JSON.stringify(r)===JSON.stringify([color,x,y,w,h]));
test('short keyboard tap cracks intended wall and renderer draws crack',()=>{
  const f=fixture();near(f);tap(f);
  assert.equal(cell(f),15);assert.ok(rect(f,'#55483f',269,228,3,13),'crack not drawn');
  assert.equal(f.state().terrainVersion,1);
});
test('mouse tap retains wall direction and destroys on second strike',()=>{
  const f=fixture();near(f);tap(f);for(let i=0;i<30;i++)f.step();
  f.mouse('pointerdown');f.mouse('pointerup');f.mouse('pointermove',0);f.step();
  assert.equal(cell(f),0);assert.ok(rect(f,'#625749',259,245,9,5),'rubble not drawn');
  assert.ok(!rect(f,'#504f48',256,224,32,32),'destroyed wall still solid art');
  assert.equal(f.state().terrainVersion,2);
});
test('delayed reset restores wall and clears queued attack and old tick',()=>{
  const f=fixture();near(f);damageCell(f.state().terrain,8,7,30);f.step(8);f.key(' ');
  f.elapse(250);f.pointer('#reset');f.step(0);
  assert.equal(JSON.stringify(f.state()),JSON.stringify(newGame({terrain:true})),'reset state advanced');
  assert.ok(rect(f,'#504f48',256,224,32,32),'wall not restored');
});
test('hidden frame leaves damaged terrain and CPU unchanged',()=>{
  const f=fixture();near(f);damageCell(f.state().terrain,8,7,15);f.step();
  const before=JSON.stringify(f.state());f.hidden(true);f.step(1000);
  assert.equal(JSON.stringify(f.state()),before,'hidden tick advanced');
  f.hidden(false);f.step(1000);assert.equal(JSON.stringify(f.state()),before,'resume tick advanced');
});
for(const z of [-38,65])test('short tap at layer '+z+' attacks without damaging wall',()=>{
  // Layer scenario: explicit abilities, the default roster neither digs nor flies.
  const f=fixture();near(f);Object.assign(f.state().p.can,{burrow:true,fly:true});f.state().p.z=f.state().p.targetZ=z;tap(f);
  assert.equal(f.state().p.targetZ,z,'layer kept');
  assert.ok(f.state().p.cd>0,'attack not delivered');assert.equal(cell(f),30);
  assert.equal(f.state().terrainVersion,0);
});

test('repeated hidden frames never advance damaged terrain or CPU',()=>{
  const f=fixture();near(f);damageCell(f.state().terrain,8,7,15);f.step();
  const before=JSON.stringify(f.state());f.hidden(true);
  for(const ms of [20,100,1000]){f.step(ms);assert.equal(JSON.stringify(f.state()),before,'hidden tick advanced after first frame')}
  f.hidden(false);f.step(1000);assert.equal(JSON.stringify(f.state()),before,'resume tick advanced');
  f.step(20);assert.ok(JSON.stringify(f.state())!==before,'simulation did not resume');
});
test('hidden and visible transitions without RAF discard elapsed time',()=>{
  const f=fixture();near(f);f.step(8);const before=JSON.stringify(f.state());
  f.hidden(true);f.elapse(1000);f.hidden(false);f.step(0);
  assert.equal(JSON.stringify(f.state()),before,'elapsed hidden time advanced simulation');
  f.step(20);assert.ok(JSON.stringify(f.state())!==before,'simulation did not resume');
});

// P6-GRILLOTALPA (owner order 10.12.2026): default Moto Moto digs (Grillotalpa), never flies; Il Pro neither.
test('default roster: E/Vola refused and disabled; Q digs (Grillotalpa) and returns; Il Pro stays on the ground',()=>{
  const f=fixture();
  const fly=f.el('#fly');assert.equal(fly.disabled,true);assert.equal(fly.attrs['aria-disabled'],'true');assert.equal(fly.title,'Mossa non disponibile per questo lottatore');
  const dig=f.el('#burrow');assert.equal(dig.disabled,false);assert.equal(dig.attrs['aria-disabled'],'false');assert.ok(dig.title.startsWith('Grillotalpa: '),dig.title);
  f.key('e');f.pointer('#fly');
  for(let i=0;i<40;i++){f.step();assert.equal(f.state().p.targetZ,0);assert.equal(f.state().p.z,0);assert.equal(f.state().b.z,0)}
  f.key('q');assert.equal(f.state().p.targetZ,-38);
  for(let i=0;i<40;i++){f.step();assert.equal(f.state().b.z,0)}
  assert.ok(f.state().p.z<-12,'Q did not dig');
  f.key('q');assert.equal(f.state().p.targetZ,0);
  for(let i=0;i<40;i++){f.step();assert.equal(f.state().b.z,0)}
  assert.equal(f.state().p.z,0,'second Q did not return to the ground');
});
