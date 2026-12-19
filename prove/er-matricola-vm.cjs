'use strict';
// Fallback QA motore: VM Node + DOM minimale e immagini/canvas N-API.
// Non equivale a prova browser/mobile/Android.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),{createCanvas,Image:NativeImage,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const root=path.resolve(process.env.QA_REPO||'sviluppo/engine');
const out=path.resolve(process.env.QA_OUT||'collaudo/vm-results');
fs.mkdirSync(out,{recursive:true});
const key=process.env.QA_KEY||'ermatricola';
const raw=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const harness=fs.readFileSync(path.join(__dirname,'er-matricola-smoke.cjs'),'utf8');
const injection=harness.split('const injection=String.raw\x60')[1].split('\x60;\nconst mime=')[0];
const marker='requestAnimationFrame(loop);\n})();\n</script>';if(raw.split(marker).length!==2)throw Error('engine marker');
const balanceInjection=String.raw`
qaEr.fight=(key,opp,side,diff,evolved,seed,stage)=>{
 setQaSeed(seed);const t=qaEr.choose(key),o=ROSTER.find(r=>r.spriteKey===opp);if(!t||!o)throw Error('Missing '+opp);
 const defs=side?[o,t]:[t,o];muted=true;sel.mode='cpu';sel.diff=diff;scr='fight';
 G={mode:'cpu',qaCpu:true,diff,stage:stage||'aula',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
 resetRound();G.f1.cpu=G.f2.cpu=true;G.phase='fight';
 const fs=[G.f1,G.f2];if(evolved)for(const f of fs){if(formeCan(f))formeUp(f);if(f.def.lv)f.def.lvVite=Infinity}
 const levels=fs.map(f=>f.def.lv||0);if(evolved&&!levels[side])throw Error('Missing target evolution');
 G.hitstop=G.superFreeze=G.slow=G.shake=0;let ticks=0;
 const orig=formeCan,perdi=formePerdi;formeCan=()=>false;formePerdi=()=>{}; // freeze starting forms, only balance
 try{while(G.phase==='fight'&&ticks<15000){ticks++;step()}}finally{formeCan=orig;formePerdi=perdi}
 return {opp,side,diff,evolved,seed,stage,score:G.winner===-1?.5:Number(G.winner===side),winner:G.winner,ticks,health:fs.map(f=>f.hp),levels,timeout:G.phase==='fight'}
};
qaEr.capture=(key,side,evolved,scenario)=>{
 qaEr.setup(key,side,evolved);
 const f=side?G.f2:G.f1,t=side?G.f1:G.f2;
 const d=ROSTER.find(r=>r.spriteKey==='gianconi');
 const gg=new Fighter(d,side?0:1,false);
 if(side)G.f1=gg;else G.f2=gg;
 f.x=side?660:300;gg.x=side?300:660;f.facing=side?-1:1;gg.facing=-f.facing;
 f.t=gg.t=0;f._evoT=-999;f.meter=scenario==='super'?100:0;gg.meter=0;G.frame=80;
 if(scenario==='rage'){for(let i=0;i<5;i++){f.state='idle';f.stun=0;hit(gg,f,1,0,1,{drawnImpact:true});}f.state='idle';f.atk=null;f.flash=0;f.stun=0;}
 if(scenario==='super'){
  press[side]={x:true};step();held[side]={};press[side]={};
  for(let i=0;i<250;i++){step();if(evolved?P.some(p=>p.kind==='sphere'&&p.age>=11):(f.atk&&f.atk.f>=f.atk.m.s+20))break;}
 }
 G.shake=0;G.hitstop=G.superFreeze=0;
 const bb=(a)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const sp=rosaSP(a);drawSprite(g,a,a.x,a.y,1,sp);const z=g.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=0,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(z[(y*W+x)*4+3]>16){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}return {x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,hurt:hurt(a),source:sp.guardia.src.slice(0,150)};};
 let bbs=null,err=null;try{bbs=[bb(f),bb(gg)];}catch(e){err=String(e)}
 render();
 return {canvas:cv,bbs,err,stage:G.stage,projectiles:P.map(p=>({kind:p.kind,age:p.age,x:p.x,y:p.y})),rage:f.matRage,attack:f.atk?.f,frame:G.frame};
};
qaEr.assetCheck=(key)=>{
 qaEr.setup(key,0,false);const base=rosaSP(G.f1),e=qaEr.setup(key,0,true),ev=rosaSP(G.f1);
 return [base,ev].map(sp=>Object.entries(sp).filter(([k,v])=>v?.src&&v.src.includes('ermatricola')).map(([k,v])=>({pose:k,src:v.src,width:v.width,height:v.height,complete:v.complete})));
};`;
const html=raw.replace("i1=readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);","i1=G.qaCpu?aiInput(G.f1,G.f2):readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);").replace(marker,injection+balanceInjection+'\n})();\n</script>');
const checks=[], errors=[], missing=new Set(), calls=[],elements=new Map(),decodes=[];let ctx;
function check(name,ok,details){checks.push({name,ok:!!ok,details})}
function readUrl(s){if(typeof s!=='string')return null;if(s.startsWith('data:'))return Buffer.from(s.split(',')[1]||'',s.includes(';base64,')?'base64':'utf8');const fp=path.resolve(root,s.replace(/^https?:\/\/[^/]+\//,'').split('?')[0].replace(/^\//,'')); if(!fp.startsWith(root+path.sep))return null;if(!fs.existsSync(fp)){missing.add(s);return null}return fs.readFileSync(fp);}
class LocalImage extends NativeImage {
 constructor(){super();this._src='';this._done=false;this._listeners={}}
 set src(s){this._src=String(s);try{const b=readUrl(this._src);if(b){super.src=b;decodes.push(NativeImage.prototype.decode.call(this));this._done=true;this.onload?.();this.fire('load')}else{this._done=false;this.onerror?.();this.fire('error')}}catch(e){this._done=false;}}
 get src(){return this._src}
 get complete(){return this._done}
 get naturalWidth(){return this.width}
 get naturalHeight(){return this.height}
 addEventListener(k,f){(this._listeners[k]||=[]).push(f);if(k==='load'&&this._done)f.call(this)}
 removeEventListener(){}
 fire(k){for(const f of this._listeners[k]||[])try{f.call(this)}catch(_){}}
 decode(){return this._done?Promise.resolve():Promise.reject(Error('not decoded'))}
}
const noop=()=>{};
function fake(name='div'){
  const el=name.toLowerCase()==='canvas'?createCanvas(960,540):{};
  const data={};const attrs={},children=[],handlers={},classSet=new Set();
  Object.assign(el,{tagName:name.toUpperCase(),id:'',textContent:'',innerText:'',innerHTML:'',hidden:false,disabled:false,checked:false,value:'',dataset:data,attributes:attrs,children,childNodes:children,
  style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]},getPropertyValue(k){return this[k]||''}},
  classList:{add(...ks){ks.forEach(k=>classSet.add(k))},remove(...ks){ks.forEach(k=>classSet.delete(k))},contains(k){return classSet.has(k)},toggle(k,v){v=v??!classSet.has(k);v?classSet.add(k):classSet.delete(k);return v}},
  getAttribute(k){return attrs[k]??null},setAttribute(k,v){attrs[k]=String(v);if(k==='id')this.id=v},hasAttribute(k){return k in attrs},removeAttribute(k){delete attrs[k]},toggleAttribute(k,v){v=v??!(k in attrs);v?attrs[k]='':delete attrs[k];return v},
  addEventListener(k,f){(handlers[k]||=[]).push(f)},removeEventListener(){},dispatchEvent(e){for(const fn of handlers[e.type]||[])fn.call(this,e);return true},
  click(){this.dispatchEvent({type:'click',target:this,stopPropagation:noop,preventDefault:noop})},focus:noop,blur:noop,scrollIntoView:noop,setPointerCapture:noop,releasePointerCapture:noop,
  appendChild(ch){children.push(ch);ch.parentNode=this;if(ch.tagName==='SCRIPT'&&ch.src){const b=readUrl(ch.src);if(b){try{vm.runInContext(b.toString(),ctx,{filename:ch.src});ch.onload?.();ch.dispatchEvent({type:'load'})}catch(e){errors.push({file:ch.src,error:String(e)});ch.onerror?.()}}}return ch},
  insertAdjacentHTML(pos,markup){this.innerHTML+=markup},append(...c){c.forEach(x=>this.appendChild(x))},prepend(...c){children.unshift(...c)},replaceChildren(...c){children.splice(0,children.length,...c)},removeChild(ch){let i=children.indexOf(ch);if(i>=0)children.splice(i,1);return ch},remove(){this.parentNode?.removeChild(this)},insertBefore(ch,b){return this.appendChild(ch)},
  querySelector(sel){return lookup(name+' '+sel)},querySelectorAll(sel){return []},matches(){return false},closest(){return null},getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:960,bottom:540,width:960,height:540,toJSON(){return {width:960,height:540}}}},
  get clientWidth(){return 960},get clientHeight(){return 540},get offsetWidth(){return 960},get offsetHeight(){return 540},get offsetLeft(){return 0},get offsetTop(){return 0}});
  if(name==='audio'){el.play=()=>Promise.resolve();el.pause=noop;}
  if(name==='video'){el.play=()=>Promise.resolve();el.pause=noop;}
  return el;
}
function lookup(sel){
 if(elements.has(sel))return elements.get(sel);
 const id=sel.match(/#([\w-]+)/)?.[1];
 if(id&&elements.has('#'+id)&&/^#[\w-]+$/.test(sel))return elements.get('#'+id);
 let tag=id&&html.match(new RegExp('<(\\w+)[^>]*\\bid=["\']'+id+'["\']','i'))?.[1]||sel.includes('canvas')?'canvas':'div';
 // ensure only true canvas elements get genuine canvas
 let m=id&&html.match(new RegExp('<(\\w+)[^>]*\\bid=["\']'+id+'["\']','i'));if(m)tag=m[1];
 const el=fake(tag);el.id=id||'';el.parentNode=body;elements.set(sel,el);return el;
}
const body=fake('body'),head=fake('head'),docEl=fake('html');
const document={body,head,documentElement:docEl,title:'',URL:'http://localhost/index.html',referrer:'',readyState:'complete',
 getElementById(id){return lookup('#'+id)},querySelector:lookup,querySelectorAll(sel){return []},createElement(tag){return fake(tag)},createElementNS(ns,tag){return fake(tag)},createTextNode(text){return {textContent:text}},addEventListener:noop,removeEventListener:noop,getElementsByTagName(k){return k==='script'?[]:[lookup(k)]},fonts:{ready:Promise.resolve()}};
const storage=new Map(),storageObj={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k),clear:()=>storage.clear()};
const location={href:'http://localhost/index.html',origin:'http://localhost',pathname:'/index.html',hash:'#debug',search:'',reload:noop};
let randState=0x5eed;
const vmMath=Object.create(Math);vmMath.random=()=>{randState=(randState+0x6D2B79F5)>>>0;let n=Math.imul(randState^randState>>>15,randState|1);n^=n+Math.imul(n^n>>>7,n|61);return((n^n>>>14)>>>0)/4294967296};
const zeroTimers=[];const sandbox={console,document,Path2D,DOMMatrix,ImageData,Image:LocalImage,HTMLImageElement:NativeImage,HTMLCanvasElement:createCanvas(1,1).constructor,URL,URLSearchParams,Math:vmMath,setQaSeed:n=>{randState=n>>>0},Date,JSON,Number,Array,Object,Map,Set,WeakMap,WeakSet,Promise,Uint8ClampedArray,Uint8Array,Int32Array,Float32Array,TextEncoder,TextDecoder,Buffer,performance:{now:()=>0},location,localStorage:storageObj,sessionStorage:storageObj,
 navigator:{userAgent:'QA_VM',platform:'Linux',onLine:true,maxTouchPoints:0,vibrate:noop,getGamepads:()=>[]},
 innerWidth:960,innerHeight:540,devicePixelRatio:1,screen:{width:960,height:540,orientation:{type:'landscape-primary',lock:()=>Promise.resolve()}},
 addEventListener:noop,removeEventListener:noop,dispatchEvent:noop,requestAnimationFrame:()=>0,cancelAnimationFrame:noop,scrollBy:noop,scrollTo:noop,alert:noop,confirm:()=>false,matchMedia:()=>({matches:false,addEventListener:noop,removeEventListener:noop,addListener:noop,removeListener:noop}),
 setTimeout:(fn,delay)=>{if(!delay&&typeof fn==='function')zeroTimers.push(fn);return zeroTimers.length},clearTimeout:noop,setInterval:()=>0,clearInterval:noop,getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),AudioContext:undefined,webkitAudioContext:undefined,
 fetch:async(s)=>{let b=readUrl(s);return{ok:!!b,status:b?200:404,json:async()=>JSON.parse(b),text:async()=>b.toString(),arrayBuffer:async()=>b.buffer}},
 btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),history:{replaceState:noop},Event:class{constructor(type){this.type=type}}};
sandbox.window=sandbox;sandbox.self=sandbox;sandbox.globalThis=sandbox;ctx=vm.createContext(sandbox);
function run(code,file='qa-eval'){return vm.runInContext(code,ctx,{filename:file,timeout:30000})}
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let fatal=null;
for(let i=0;i<scripts.length;i++){
 const [,attr,inline]=scripts[i],src=attr.match(/\bsrc=["']([^"']+)/)?.[1];const file=src||('inline-'+i+'.js');
 try{const b=src?readUrl(src):inline;if(b)run(String(b),file);else errors.push({file,error:'missing script'});}
 catch(e){errors.push({file,error:String(e),stack:String(e.stack).split('\n').slice(-5).join('\n')});if(file.startsWith('inline-')&&inline.includes('window.qaEr')){console.error(e);fatal=String(e);break;}}
}
for(let i=0;i<Math.min(zeroTimers.length,100);i++)try{zeroTimers[i]()}catch(e){errors.push({file:'timer',error:String(e)})};
const ev=(js)=>run(js);
async function test(){await Promise.allSettled(decodes);
try{
 if(!sandbox.qaEr)throw Error('Engine did not initialize QA hook');
 if(process.env.QA_VISUAL==='1'){
 ev('qaEr.assetCheck('+JSON.stringify(key)+')');await Promise.allSettled(decodes);
 const shots=[];for(const [e,scenario] of [[false,'guard'],[true,'guard'],[false,'rage'],[false,'super'],[true,'super']])for(const side of [0,1]){
 const name=(e?'evo':'base')+'-'+scenario+'-'+side;
 try{const res=ev('qaEr.capture('+[key,side,e,scenario].map(JSON.stringify).join(',')+')');const {canvas,...meta}=res;fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'));shots.push({name,...meta})}catch(err){shots.push({name,error:String(err),stack:String(err.stack).slice(0,2500)})}
 }
 const assets=ev('qaEr.assetCheck('+JSON.stringify(key)+')');
 const report={shots,assets,missingNew:[...missing].filter(p=>p.includes('ermatricola'))};
 fs.writeFileSync(path.join(out,'vm-visual.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({shots,assets:assets.map(a=>[a.length,a.filter(x=>x.complete&&x.width>0).length]),missingNew:report.missingNew},null,2));process.exit(shots.some(s=>s.error)?1:0);
 }
 if(process.env.QA_BALANCE==='1'){
  const opponents=(process.env.QA_OPPONENTS||'max,stefano,frisbee,gianconi,marouges,cugi').split(',');
  const diffs=(process.env.QA_DIFFS||'normal').split(','),repeats=Number(process.env.QA_REPEATS||3), results=[];
  for(const diff of diffs)for(const evolved of [false,true])for(const opp of opponents)for(const side of [0,1])for(let n=0;n<repeats;n++){
   const seed=(0x4D4F544F+Math.imul(n+1,0x9E3779B9))>>>0;
   try{const stages=(process.env.QA_STAGES||'aula,viterbo,spiaggia,padana').split(',');const stage=stages[n%stages.length];const arg=[key,opp,side,diff,evolved,seed,stage].map(x=>JSON.stringify(x)).join(',');results.push(ev('qaEr.fight('+arg+')'))}catch(err){results.push({error:String(err),opp,side,diff,evolved,seed});}
  }
  const groups={};for(const r of results){if(r.error||r.timeout)continue;const k=r.diff+':'+(r.evolved?'evolved':'base'),g=groups[k]||={n:0,score:0,side:[{n:0,score:0},{n:0,score:0}]};g.n++;g.score+=r.score;g.side[r.side].n++;g.side[r.side].score+=r.score}
  for(const g of Object.values(groups)){g.rate=g.score/g.n;for(const x of g.side)x.rate=x.score/x.n;}
  const report={candidate:root,mode:'CPU vs CPU VM; fixed start forms; sample not full registry',results,groups,fail:results.filter(x=>x.error||x.timeout)};
  fs.writeFileSync(path.join(out,'vm-balance.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({groups,fail:report.fail,total:results.length},null,2));process.exit(report.fail.length?1:0);
 }
 check('vm-engine-start',!fatal,{errors:errors.length});
 const r=ev('qaEr.roster('+JSON.stringify(key)+')');
 check('roster-once',r.count===1,r);if(!r.target)throw Error('target missing');
 check('height-reference',r.target.size===r.gianconi?.size,[r.target.size,r.gianconi?.size]);
 for(const e of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
  let got;try{got=ev('qaEr.setup('+JSON.stringify(key)+','+side+','+e+');qaEr.move('+side+','+JSON.stringify(type)+')')}catch(err){got={error:String(err)}}
  check([e?'evolved':'base',side,type].join('/'),got.damage>0&&got.recovered,got);
  if(type==='sup'&&!e)check('blasfemia/cloud-opposite/'+side,!!got.projectiles?.cuss&&!!got.cloudPositions?.length&&got.cloudPositions.every(p=>side?p.x<480:p.x>480),got.cloudPositions);
  if(type==='sup'&&e)check('super/energy-projectile/'+side,got.projectiles?.sphere>0,got.projectiles);
 }
 for(const side of [0,1]){
  const t=ev('qaEr.setup('+JSON.stringify(key)+','+side+',false);qaEr.transition('+side+')');
  check('evolution-regression/'+side,t.evolved>=2&&t.rejectsThird&&t.reverted&&t.nameStable,t);
  const a=ev('qaEr.setup('+JSON.stringify(key)+','+side+',false);qaEr.rage('+side+')');
  check('rage/'+side,Object.entries(a.before).some(([k,n])=>n>=5&&(!a.after[k]||a.after[k]<n)),a);
 }
}catch(e){console.error(e);fatal=String(e);check('complete',false,{fatal})}
const report={candidate:root,sha256:crypto.createHash('sha256').update(raw).digest('hex'),mode:'VM Node; original script + DOM/canvas NAPI limited stubs; not browser, not device',count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing].sort(),fatal};
fs.writeFileSync(path.join(out,'vm-smoke.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({candidate:root,count:report.count,passed:report.passed,fail:checks.filter(c=>!c.ok).map(c=>({name:c.name,details:c.details})),errors:errors.slice(0,15),missingCount:missing.size,fatal},null,2));
if(fatal||checks.some(c=>!c.ok))process.exitCode=1;

}
test().catch(e=>{console.error(e);process.exitCode=1});
