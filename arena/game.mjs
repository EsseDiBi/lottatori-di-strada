import {newGame,tick,toggle} from './engine.mjs';
import {createTouch} from './touch.mjs';
const c=document.querySelector('canvas'),g=c.getContext('2d'),status=document.querySelector('#status');let s=newGame(),keys=new Set(),aim=null,mouseId=null,fire=false,attackUntil=0;
const touch=createTouch();

// Hook di collaudo (arena/tools/smoke_browser.py): stato in lettura e input sintetico opzionale.
const T=globalThis.__arena={get state(){return s},input:null};
const pos=e=>{let r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}};
// Canvas is mouse-only. Touch pads own independent pointer IDs.
c.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0||mouseId!==null)return;mouseId=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch(_){}aim=pos(e);fire=true};
c.onpointermove=e=>{if(e.pointerType==='mouse')aim=pos(e)};
const endMouse=e=>{if(e.pointerId===mouseId){mouseId=null;fire=false}};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=endMouse;
function renderPads(){for(const side of ['move','aim']){const p=touch.state(side),knob=document.querySelector('#pad-'+side+' .knob');knob.style.transform='translate(calc(-50% + '+(p.x*24)+'px),calc(-50% + '+(p.y*24)+'px))'}}
function clearInput(){keys.clear();touch.clear();aim=null;mouseId=null;fire=false;attackUntil=0;renderPads()}
for(const side of ['move','aim']){
  const pad=document.querySelector('#pad-'+side);
  const local=e=>{const r=pad.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)/2]};
  pad.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(!touch.start(side,e.pointerId,...local(e)))return;aim=null;try{pad.setPointerCapture(e.pointerId)}catch(_){}renderPads()};
  pad.onpointermove=e=>{if(touch.move(e.pointerId,...local(e)))renderPads()};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(touch.end(e.pointerId))renderPads()};
}
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
// Rotating moves the pads away from a held finger: its old vector would stay stuck. Clear it;
// the old pointer is then ignored until a new touch (see touch.test.mjs).
matchMedia('(orientation: portrait)').addEventListener('change',clearInput);
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(!e.repeat&&k==='q')toggle(s.p,-38);if(!e.repeat&&k==='e')toggle(s.p,65)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
// Buttons act on pointerdown: with another finger held on a pad, Chromium sends no click.
// onclick only serves keyboard/programmatic activation (detail 0), so a real click acts once.
function button(id,act){const b=document.querySelector(id);b.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();act()};b.onclick=e=>{if(e.detail===0)act()}}
button('#attack',()=>{attackUntil=performance.now()+120});
button('#burrow',()=>toggle(s.p,-38));button('#fly',()=>toggle(s.p,65));button('#reset',()=>{s=newGame();clearInput()});
function ellipse(x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function draw(){g.fillStyle='#527d46';g.fillRect(0,0,800,480);g.strokeStyle='#d6dec1';g.lineWidth=2;g.strokeRect(25,25,750,430);g.beginPath();g.moveTo(400,25);g.lineTo(400,455);g.stroke();
for(const o of s.objects){ellipse(o.x,o.y,26,15,'#344c31');if(o.hp>0){g.fillStyle=o.hp<30?'#997e63':'#a7a096';g.fillRect(o.x-20,o.y-23,40,28)}else{for(let i=0;i<5;i++)ellipse(o.x+(i-2)*9,o.y+((i%2)*8),5,3,'#81705b')}}
for(const [f,col,name] of [[s.p,'#bd3c44','Moto Moto'],[s.b,'#43465f','Il Pro']].sort((a,b)=>a[0].y-b[0].y)){ellipse(f.x,f.y,17,8,'#273b2b88');if(f.z< -12){ellipse(f.x,f.y,18,10,'#805232');ellipse(f.x+3,f.y-5,10,5,'#b38a57')}else{let y=f.y-Math.max(0,f.z);ellipse(f.x,y,15,18,col);ellipse(f.x,y-16,8,8,'#e4b38b');g.strokeStyle='#fff';g.beginPath();g.moveTo(f.x,y);g.lineTo(f.x+f.ax*22,y+f.ay*22);g.stroke();g.fillStyle='#222';g.fillRect(f.x-22,y-33,44,5);g.fillStyle='#9ad56e';g.fillRect(f.x-22,y-33,44*f.hp/100,5)}}
for(const e of s.effects)ellipse(e.x,e.y-Math.max(0,e.z||0),e.kind==='attack'?22:12,9,e.kind==='attack'?'#ffe98c99':'#c5a277');status.textContent=s.winner?'Vince '+s.winner:'Moto Moto '+s.p.hp+' PV — Il Pro '+s.b.hp+' PV';}
let last=performance.now(),acc=0;function frame(now){acc+=Math.min(.1,(now-last)/1000);last=now;let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));while(acc>=1/60){const t=touch.input(s.p),moving=touch.state('move').id!==null;tick(s,T.input||{dx:moving?t.dx:dx,dy:moving?t.dy:dy,aim:t.aim||aim,attack:t.attack||fire||now<attackUntil||keys.has(' ')},1/60);acc-=1/60}draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
