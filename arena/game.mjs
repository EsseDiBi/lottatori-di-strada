import {newGame,tick,toggle} from './engine.mjs';
import {createTouch} from './touch.mjs';
import {drawArena} from './render.mjs';
const c=document.querySelector('canvas'),g=c.getContext('2d'),status=document.querySelector('#status');let s=newGame({terrain:true}),keys=new Set(),aim=null,mouseId=null,fire=false,attackUntil=0,mouseFresh=null,keyFresh=null,tap=null,aimFresh=false,touchTap=null;
const touch=createTouch();

// Hook di collaudo (arena/tools/smoke_browser.py): stato in lettura e input sintetico opzionale.
// restart(opts) serve solo ai collaudi: nuova partita con abilità esplicite (es. {abilities:{p:{burrow:true,fly:true},b:{...}}}).
const T=globalThis.__arena={get state(){return s},input:null,restart:opts=>restart(opts)};
const pos=e=>{let r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}};
// Canvas is mouse-only. Touch pads own independent pointer IDs.
c.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0||mouseId!==null)return;mouseId=e.pointerId;try{c.setPointerCapture(e.pointerId)}catch(_){}aim=pos(e);fire=true;mouseFresh=aim};
c.onpointermove=e=>{if(e.pointerType==='mouse')aim=pos(e)};
// A release before any simulation tick is a tap; cancellation is not a release.
const endMouse=(e,release)=>{if(e.pointerId===mouseId){if(release&&mouseFresh)tap={aim:mouseFresh};mouseFresh=null;mouseId=null;fire=false}};
c.onpointerup=e=>endMouse(e,true);
c.onpointercancel=c.onlostpointercapture=e=>endMouse(e,false);
function renderPads(){for(const side of ['move','aim']){const p=touch.state(side),knob=document.querySelector('#pad-'+side+' .knob');knob.style.transform='translate(calc(-50% + '+(p.x*24)+'px),calc(-50% + '+(p.y*24)+'px))'}}
function clearInput(){keys.clear();touch.clear();aim=null;mouseId=null;fire=false;attackUntil=0;mouseFresh=keyFresh=tap=touchTap=null;aimFresh=false;renderPads()}
for(const side of ['move','aim']){
  const pad=document.querySelector('#pad-'+side);
  const local=e=>{const r=pad.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)/2]};
  pad.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(!touch.start(side,e.pointerId,...local(e)))return;aim=null;if(side==='aim'){touchTap=null;aimFresh=touch.input(s.p).attack}try{pad.setPointerCapture(e.pointerId)}catch(_){}renderPads()};
  pad.onpointermove=e=>{const owned=touch.state('aim').id===e.pointerId,was=owned&&touch.input(s.p).attack;if(touch.move(e.pointerId,...local(e))){if(owned){const active=touch.input(s.p).attack;if(!active)aimFresh=false;else if(!was)aimFresh=true}renderPads()}};
  const endPad=(e,release)=>{if(touch.state('aim').id===e.pointerId){const t=touch.input(s.p);if(release&&aimFresh&&t.attack)touchTap=t.aim;aimFresh=false}if(touch.end(e.pointerId))renderPads()};
  pad.onpointerup=e=>endPad(e,true);
  pad.onpointercancel=pad.onlostpointercapture=e=>endPad(e,false);
}
window.addEventListener('blur',clearInput);
// Offline match pauses while hidden; discard elapsed time on both transitions.
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();last=null;acc=0});
// Rotating moves the pads away from a held finger: its old vector would stay stuck. Clear it;
// the old pointer is then ignored until a new touch (see touch.test.mjs).
matchMedia('(orientation: portrait)').addEventListener('change',clearInput);
function togglePlayer(z){if(!s.winner)toggle(s.p,z)}
// Scava/Vola follow the fighter's moves (engine f.can); the engine refuses anyway.
function syncAbilities(){for(const [id,ok] of [['#burrow',!!s.p.can?.burrow],['#fly',!!s.p.can?.fly]]){const b=document.querySelector(id);b.disabled=!ok;b.setAttribute('aria-disabled',String(!ok));b.title=ok?'':'Mossa non disponibile per questo lottatore'}}
function restart(opts){s=newGame({terrain:true,...opts});clearInput();syncAbilities();last=performance.now();acc=0}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(k===' '&&e.target?.closest?.('button'))return;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k===' '&&!e.repeat&&!keys.has(k))keyFresh={aim};keys.add(k);if(!e.repeat&&k==='q')togglePlayer(-38);if(!e.repeat&&k==='e')togglePlayer(65)});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k===' '&&keys.has(k)&&keyFresh){tap=keyFresh;keyFresh=null}keys.delete(k)});
// Buttons act on pointerdown: with another finger held on a pad, Chromium sends no click.
// onclick only serves keyboard/programmatic activation (detail 0), so a real click acts once.
// After keyboard activation drop focus: otherwise each later Space re-activates the button instead of attacking.
function button(id,act){const b=document.querySelector(id);b.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();act()};b.onclick=e=>{if(e.detail===0){act();b.blur()}}}
// Buffer a short button press in simulation time so a delayed frame still consumes it.
button('#attack',()=>{attackUntil=.12});
button('#burrow',()=>togglePlayer(-38));button('#fly',()=>togglePlayer(65));button('#reset',()=>restart());syncAbilities();
function draw(now){drawArena(g,s,now);status.textContent=s.winner?'Vince '+s.winner:'Moto Moto '+s.p.hp+' PV — Il Pro '+s.b.hp+' PV';}
let last=performance.now(),acc=0;function frame(now){if(document.hidden){last=null;acc=0;requestAnimationFrame(frame);return}if(last===null)last=now;acc+=Math.min(.1,(now-last)/1000);last=now;let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));while(acc>=1/60){const t=touch.input(s.p),moving=touch.state('move').id!==null;// Only bridge taps wholly between ticks. Held inputs keep their existing repeat/cooldown semantics.
const input={dx:moving?t.dx:dx,dy:moving?t.dy:dy,aim:t.aim||touchTap||(tap?tap.aim:aim),attack:t.attack||fire||attackUntil>0||keys.has(' ')||!!tap||!!touchTap};tick(s,T.input||input,1/60);mouseFresh=keyFresh=tap=touchTap=null;aimFresh=false;attackUntil=Math.max(0,attackUntil-1/60);acc-=1/60}draw(now);requestAnimationFrame(frame)}requestAnimationFrame(frame);
