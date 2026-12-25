'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):fs.readFileSync('index.html','utf8');
const scripts=Array.from(source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi),x=>x[1]);
const offline=scripts.find(s=>s.includes('const showReady=')&&s.includes('LDS_GET_OFFLINE_STATUS'));
assert(offline);const key=source.match(/addEventListener\('keydown',e=>\{ if\(scr==='title'\)[\s\S]*?held\[t\[0\]\]\[t\[1\]\]=true; ac\(\); \}\);/)[0];
let pass=0,fail=0;async function test(n,fn){try{await fn();pass++; console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message)}}
function keyboard(){const scope={scr:'fight',G:{mode:'cpu'},target:c=>c==='KeyF'?[0,'p']:c==='ArrowDown'?[0,'down']:null,held:[{},{}],press:[{},{}],ac:()=>scope.acCount++,acCount:0,titlePress:()=>scope.titleCount++,titleCount:0,togglePause:()=>{},addEventListener:(_,fn)=>scope.fn=fn};vm.runInNewContext(key,scope);function fire(code,extra={}){let prevented=false;scope.fn({code,target:{closest:()=>null},preventDefault:()=>{prevented=true},...extra});return prevented;}return {scope,fire};}
function offlineHarness(){
 let now=0,id=0;const timers=new Map, listeners={},docListeners={},ports=[]; const label={textContent:'',hidden:true};const update={hidden:true,disabled:false,dataset:{},addEventListener:(k,fn)=>update[k]=fn},status={textContent:''};
 const controller=()=>({posts:[],postMessage(data,p){this.posts.push({data,port:p[0]});if(this.throwNext){this.throwNext=false;throw Error('transport');}}});
 const a=controller(),b=controller(), reg={waiting:null,installing:null,addEventListener(){},update:async()=>{}};
 const workers={controller:a,register:async()=>reg,addEventListener:(k,fn)=>listeners[k]=fn};
 class Channel{constructor(){const p1=this.port1={closed:false,close(){this.closed=true}},p2=this.port2={peer:p1};ports.push(p1)}}
 const doc={getElementById:x=>x==='ldsOfflineStatus'?label:x==='ldsUpdate'?update:status,querySelector:()=>null,visibilityState:'visible',addEventListener:(k,fn)=>docListeners[k]=fn};
 const scope={document:doc,navigator:{serviceWorker:workers,onLine:true},window:{isSecureContext:true,ldsTitleCanUpdate:()=>true},location:{protocol:'http:',reload(){scope.reloads++}},reloads:0,MessageChannel:Channel,addEventListener:(k,fn)=>listeners[k]=fn,setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id},clearTimeout(i){timers.delete(i)}};
 vm.runInNewContext(offline,scope);
 const start=()=>listeners.load();const tick=ms=>{const target=now+ms;while(1){const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>target)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=target;};
 const reply=(worker,n,data)=>worker.posts[n]?.port.peer.onmessage?.({data});const change=w=>{workers.controller=w;listeners.controllerchange();};return {a,b,reg,workers,start,tick,reply,change,label,ports,timers,listeners,docListeners,scope,update};
}
const ready={type:'LDS_OFFLINE_STATUS',ready:true};
(async()=>{
 for(const c of ['Space','PageDown','PageUp','Home','End'])await test('fight prevents '+c,()=>assert(keyboard().fire(c)));
 await test('gameplay keys unchanged',()=>{const {scope,fire}=keyboard();assert(fire('KeyF'));assert(fire('ArrowDown'));assert(scope.press[0].p&&scope.held[0].down&&scope.acCount===2)});
 await test('menus preserve native scroll',()=>{const {scope,fire}=keyboard();scope.scr='select';assert(!fire('Space'));assert(!fire('PageDown'))});
 await test('title still starts',()=>{const {scope,fire}=keyboard();scope.scr='title';assert(fire('Space'));assert.equal(scope.titleCount,1)});
 for(const m of ['ctrlKey','metaKey','altKey','isComposing'])await test('preserve '+m,()=>assert(!keyboard().fire('Home',{[m]:true})));
 await test('preserve editables',()=>assert(!keyboard().fire('Space',{target:{isContentEditable:true}})));
 await test('native Space on button',()=>assert(!keyboard().fire('Space',{target:{closest:s=>s==='button,summary'?{}:null}})));
 await test('native Space on summary',()=>assert(!keyboard().fire('Space',{target:{closest:s=>s==='button,summary'?{}:null}})));
 await test('timeout retries, max 3, then honest',async()=>{let h=offlineHarness();await h.start();h.tick(18000);assert.equal(h.a.posts.length,3);assert.match(h.label.textContent,/non confermata/);assert(h.ports.every(p=>p.closed));assert.equal(h.timers.size,0)});
 await test('timeout recovery',async()=>{let h=offlineHarness();await h.start();h.tick(6000);h.reply(h.a,1,ready);assert.equal(h.label.textContent,'Pronto offline');assert.equal(h.a.posts.length,2)});
 await test('ready false retry',async()=>{let h=offlineHarness();await h.start();h.reply(h.a,0,{...ready,ready:false});assert.match(h.label.textContent,/non confermata/);h.tick(1000);h.reply(h.a,1,ready);assert.equal(h.label.textContent,'Pronto offline')});
 await test('malformed reply retry',async()=>{let h=offlineHarness();await h.start();h.reply(h.a,0,{type:'wrong',ready:true});assert.match(h.label.textContent,/non confermata/);h.tick(1000);assert.equal(h.a.posts.length,2)});
 await test('transport exception closes and retries',async()=>{let h=offlineHarness();h.a.throwNext=true;await h.start();assert(h.ports[0].closed);h.tick(1000);h.reply(h.a,1,ready);assert.equal(h.label.textContent,'Pronto offline')});
 await test('controller change invalidates prior verification',async()=>{let h=offlineHarness();await h.start();h.reply(h.a,0,ready);h.change(h.b);assert.notEqual(h.label.textContent,'Pronto offline');h.reply(h.b,0,ready);assert.equal(h.label.textContent,'Pronto offline')});
 await test('late reply/timeout cannot overwrite new controller',async()=>{let h=offlineHarness();await h.start();h.tick(1000);h.change(h.b);h.reply(h.a,0,ready);assert.notEqual(h.label.textContent,'Pronto offline');h.reply(h.b,0,ready);h.tick(6000);assert.equal(h.label.textContent,'Pronto offline');assert.equal(h.b.posts.length,1)});
 await test('duplicate triggers do not spam pending probe',async()=>{let h=offlineHarness();await h.start();h.listeners.online?.();h.docListeners.visibilitychange?.();assert.equal(h.a.posts.length,1)});
 await test('fresh reconnect after exhaustion',async()=>{let h=offlineHarness();await h.start();h.tick(18000);h.listeners.online?.();assert.equal(h.a.posts.length,4);h.reply(h.a,3,ready);assert.equal(h.label.textContent,'Pronto offline')});
 await test('waiting update message remains priority',async()=>{let h=offlineHarness();await h.start();h.reg.waiting={};h.reply(h.a,0,ready);assert.match(h.label.textContent,/Aggiornamento pronto/)});
 await test('explicit reload requires current verified controller',async()=>{let h=offlineHarness();await h.start();h.reply(h.a,0,ready);h.change(h.b);await h.update.click();assert.equal(h.scope.reloads,0);assert.equal(h.update.dataset.state,'checking');h.reply(h.b,0,ready);assert.equal(h.update.dataset.state,'ready');await h.update.click();assert.equal(h.scope.reloads,1)});
 console.log(JSON.stringify({pass,fail,mode:'Native Node VM, exact production snippets, simulated DOM/serviceWorker/timers'}));if(fail)process.exitCode=1;
})()
