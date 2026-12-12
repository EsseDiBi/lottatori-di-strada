// Diagnostic only: native Node, real engine and input handlers, synthetic DOM/clock, no WebGL/browser.
// Run from the isolated 3D checkout: node arena/3d/flick-probe.mjs
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createTouch} from '../touch.mjs';
import {VIEW,ground,groundVector} from './scene.mjs';
import {newGame,tick,toggle} from '../engine.mjs';
import assert from 'node:assert/strict';
function fixture(three){
 const inputs=[],els=new Map();let frame,now=0,s;
 const get=id=>{if(!els.has(id))els.set(id,{style:{},width:800,height:400,getContext:()=>({}),getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),addEventListener(){},setPointerCapture(){},setAttribute(){},blur(){}});return els.get(id)};
 const src=readFileSync(new URL(three?'./app.mjs':'../game.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
 runInNewContext(src,{document:{getElementById:get,querySelector:get,addEventListener(){},hidden:false},window:{addEventListener(){}},matchMedia:()=>({addEventListener(){}}),performance:{now:()=>now},requestAnimationFrame:f=>frame=f,createTouch,VIEW,ground,groundVector,createRenderer:()=>()=>{},drawArena(){},newGame:opts=>{s=newGame(opts);s.p.x=150;s.p.y=100;s.b.x=150;s.b.y=150;s.b.cd=1000;return s},tick:(s,i,dt)=>{inputs.push(JSON.parse(JSON.stringify(i)));tick(s,i,dt)},toggle});
 function step(){now+=20;frame(now)}
 function event(side,type,id,x,y){get(three?side:'#pad-'+side)['onpointer'+type]({pointerType:'touch',pointerId:id,clientX:x,clientY:y,preventDefault(){}})}
 step();step();inputs.length=0;return {step,event,inputs,state:()=>s};
}
for(const three of [false,true]){
 const f=fixture(three);f.event('move','down',1,80,50);f.step();f.inputs.length=0;const start=f.state().p.x;
 f.event('aim','down',2,50,80);f.event('aim','up',2,50,80);for(let n=0;n<3;n++)f.step();
 const a=f.inputs,s=f.state(),attacks=a.filter(i=>i.attack).length;assert.equal(a.length,4);assert.ok(a.every(i=>i.dx===1&&i.dy===0));assert.equal(attacks,three?1:0);assert.equal(s.b.hp,three?88:100);
 console.log(JSON.stringify({version:three?'3D':'2D',ticks:a.length,attackRequests:attacks,movementTicks:a.filter(i=>i.dx===1).length,movementPx:s.p.x-start,damage:100-s.b.hp,aim:a.filter(i=>i.attack).map(i=>i.aim)}));
}
