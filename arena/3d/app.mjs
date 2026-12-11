import {newGame,tick} from '../engine.mjs';
import {createTouch} from '../touch.mjs';
import {VIEW,ground,groundVector,createRenderer} from './scene.mjs';
const $=id=>document.getElementById(id),canvas=$('view'),status=$('status'),draw=createRenderer(canvas);
let s=newGame({terrain:true}),keys=new Set(),pads=createTouch(),mouse=null,mouseId=null,held=false,pending=false,queuedAim=null,last=null,acc=0,stopped=false;
function clear(){keys.clear();pads.clear();mouse=null;mouseId=null;held=pending=false;queuedAim=null;acc=0;last=null}
$('restart').onclick=()=>{s=newGame({terrain:true});clear();$('restart').blur()};
window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);matchMedia('(orientation: portrait)').addEventListener('change',clear);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;clear();status.textContent='Contesto grafico perso: ricarica la pagina.'});
function aimAt(e){const r=canvas.getBoundingClientRect();return ground((e.clientX-r.left)*VIEW.w/r.width,(e.clientY-r.top)*VIEW.h/r.height)}
canvas.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0||mouseId!==null)return;mouseId=e.pointerId;mouse=aimAt(e);queuedAim=mouse;held=pending=true;try{canvas.setPointerCapture(e.pointerId)}catch{}};
canvas.onpointermove=e=>{if(e.pointerType==='mouse')mouse=aimAt(e)};
canvas.onpointerup=e=>{if(e.pointerId===mouseId){held=false;mouseId=null}};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===mouseId){held=pending=false;queuedAim=null;mouseId=null}};
const touchAim=()=>{const p=pads.state('aim'),v=groundVector(p.x,p.y);return v.x||v.y?{x:s.p.x+v.x*10000,y:s.p.y+v.y*10000}:null};
for(const side of ['move','aim']){
  const el=$(side),local=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)/2]};
  function latch(){if(side==='aim'){const a=touchAim();if(a){pending=true;queuedAim=a}}}
  el.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(!pads.start(side,e.pointerId,...local(e)))return;mouse=null;latch();try{el.setPointerCapture(e.pointerId)}catch{}};
  el.onpointermove=e=>{if(pads.state(side).id===e.pointerId&&pads.move(e.pointerId,...local(e)))latch()};
  el.onpointerup=e=>{if(pads.state(side).id===e.pointerId)pads.end(e.pointerId)};
  el.onpointercancel=el.onlostpointercapture=e=>{if(pads.state(side).id!==e.pointerId)return;pads.end(e.pointerId);if(side==='aim'){pending=false;queuedAim=null}};
}
const controls=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright',' '];
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!controls.includes(k)||e.target?.closest?.('button'))return;e.preventDefault();if(k===' '&&!keys.has(k)){pending=true;queuedAim=mouse}keys.add(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function input(){
  const m=pads.state('move'),dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
  const v=groundVector(dx||dy?dx:m.x,dx||dy?dy:m.y),a=touchAim();
  const i={dx:v.x,dy:v.y,aim:queuedAim||a||mouse,attack:pending||held||keys.has(' ')||!!a};pending=false;queuedAim=null;return i
}
function frame(now){
  if(stopped)return;if(document.hidden){last=null;acc=0;requestAnimationFrame(frame);return}
  if(last!==null)acc+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  let steps=0;while(acc>=1/60&&steps<6){if(!s.winner)tick(s,input(),1/60);acc-=1/60;steps++}
  draw(s);$('hp1').value=s.p.hp;$('hp2').value=s.b.hp;status.textContent=s.winner?'Vince '+s.winner:'Moto Moto '+s.p.hp+' PV · Il Pro '+s.b.hp+' PV';
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
