'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),{createCanvas,Image:NativeImage,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const root=path.resolve(process.env.QA_REPO||'engine');
const out=path.resolve(process.env.QA_OUT||'qa/results');fs.mkdirSync(out,{recursive:true});
const key=process.env.QA_KEY||'bebo';
const raw=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const injection=fs.readFileSync(path.join(__dirname,'probe.js'),'utf8');
const marker='requestAnimationFrame(loop);\n})();\n</script>';if(raw.split(marker).length!==2)throw Error('engine marker');
const html=raw.replace("i1=readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);","i1=G.qaCpu?aiInput(G.f1,G.f2):readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);").replace(marker,injection+'\n})();\n</script>');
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
 try{document.currentScript={src:src?'http://localhost/'+src:'',text:inline};const b=src?readUrl(src):inline;if(b)run(String(b),file);else errors.push({file,error:'missing script'});}
 catch(e){errors.push({file,error:String(e),stack:String(e.stack).split('\n').slice(-5).join('\n')});if(file.startsWith('inline-')&&inline.includes('window.qaBebo')){console.error(e);fatal=String(e);break;}}
}
for(let i=0;i<Math.min(zeroTimers.length,100);i++)try{zeroTimers[i]()}catch(e){errors.push({file:'timer',error:String(e)})};
const ev=(js)=>run(js);
const arg=(...a)=>a.map(JSON.stringify).join(',');
const call=(name,...a)=>ev('qaBebo.'+name+'('+arg(...a)+')');
function dump(name,data){fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2))}
function testCheck(n,fn){try{const result=fn();check(n,result.ok,result.details)}catch(e){check(n,false,{error:String(e),stack:String(e.stack).slice(0,800)})}}
async function test(){
 await Promise.allSettled(decodes);
 if(!sandbox.qaBebo)throw Error('Engine did not initialize QA hook: '+fatal);
 if(process.env.QA_INIT_ONLY==='1'){console.log(JSON.stringify({fatal,errors,missing:[...missing].filter(p=>p.includes('bebo')),roster:call('roster',key)},null,2));return;}
 if(process.env.QA_BODY_ONLY==='1'){const {canvas,...meta}=call('body',key,0,false,'idle');fs.writeFileSync(path.join(out,'body-'+key+'.png'),canvas.toBuffer('image/png'));console.log(JSON.stringify(meta,null,2));return;}
 if(process.env.QA_LEGACY==='1'){
  const results=[];for(const k of ['max','biscio','marouges','marghera','nicozago','carolluz','frisbee','stefano','ermatricola','mecha'])for(const evo of (k==='mecha'?[false]:[false,true]))for(const side of [0,1])for(const kind of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
    try{const r=call('attack',k,side,evo,kind);const {actual,timing,damage,recovered,attacks,launches,meter,state,remaining,remainingMissiles}=r;results.push({k,evo,side,kind,actual,timing,damage,recovered,attacks,launches,meter,state,remaining,remainingMissiles})}catch(e){results.push({k,evo,side,kind,error:String(e)})}
  }dump('legacy.json',results);console.log(JSON.stringify({total:results.length,errors:results.filter(x=>x.error)},null,2));return;
 }
 if(process.env.QA_MECHA_VISUAL==='1'){
  const results=[];for(const side of [0,1])for(const scenario of ['super','super-late','super-impact']){const {canvas,...meta}=call('renderPose',key,side,true,scenario);const name=['mecha',side,scenario].join('-');fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'));results.push({name,...meta})}dump('mecha-visual.json',results);console.log(JSON.stringify(results,null,2));return;
 }
 if(process.env.QA_BALANCE==='1'){
   const factors=call('calibrate',key,JSON.parse(process.env.QA_FACTORS||'{}'));
   const opponents=(process.env.QA_OPPONENTS||'biscio,marouges,marghera,nicozago,carolluz,max,frisbee,stefano').split(',');
   const diffs=(process.env.QA_DIFFS||'normal').split(','),repeats=Number(process.env.QA_REPEATS||3), results=[];
   for(const diff of diffs)for(const evolved of [false,true])for(const opp of opponents)for(const side of [0,1])for(let n=0;n<repeats;n++){
     const seed=(0x4245424F+Math.imul(n+1+Number(process.env.QA_SEED_OFFSET||0),0x9E3779B9))>>>0;
     try{results.push(call('fight',key,opp,side,diff,evolved,seed,'laguna'))}catch(err){results.push({error:String(err),opp,side,diff,evolved,seed});}
   }
   const groups={},byOpp={};for(const r of results){if(r.error||r.timeout||r.invalid)continue;const k=r.diff+':'+(r.evolved?'evolved':'base'),g=groups[k]||={n:0,score:0,side:[{n:0,score:0},{n:0,score:0}]};g.n++;g.score+=r.score;g.side[r.side].n++;g.side[r.side].score+=r.score;const p=byOpp[k+':'+r.opp]||={n:0,score:0};p.n++;p.score+=r.score}
   for(const g of Object.values(groups)){g.rate=g.score/g.n;for(const x of g.side)x.rate=x.score/x.n;}for(const g of Object.values(byOpp))g.rate=g.score/g.n;
   const report={candidate:root,mode:'CPU vs CPU VM; fixed start forms, seeded; sample not full registry',factors,results,groups,byOpp,fail:results.filter(x=>x.error||x.timeout||x.invalid)};
   dump('balance.json',report);console.log(JSON.stringify({factors,groups,fail:report.fail,total:results.length},null,2));process.exit(report.fail.length?1:0);
 }
 const r=call('roster',key);
 check('engine startup',!fatal&&errors.length===0,{errors});
 check('roster once + name exact',r.count===1&&r.preset===1&&r.name==='BEBO',r);
 check('roster height',r.size===r.biscio,{size:r.size,reference:r.biscio});
 check('arena shares Marghera',r.home===r.margheraHome&&r.home==='laguna',r);
 check('roster integration',r.pack&&r.form&&r.portrait&&r.story&&r.friendKeys.every(Boolean)&&!r.futureBeba,r);
 check('friends dialogue',r.friends&&['marouges','marghera','nicozago','carolluz'].every(k=>r.friends[k]),r.friends);
 const assets=[];
 for(const evolved of [false,true]){
   const a=call('assets',key,evolved);assets.push({evolved,poses:a});await Promise.allSettled(decodes);
   const invalid=a.filter(x=>!x.complete||!(x.width>0&&x.height>0)||(!x.src.includes('/bebo/')&&x.pose!=='ritratto'));
   check('assets '+(evolved?'evolved':'base'),a.length>=18&&invalid.length===0,{num:a.length,invalid});
 }
 dump('assets.json',assets);
 const refBody=call('body','biscio',0,false,'idle').bounds;
 for(const side of [0,1]){const a=call('body',key,side,false,'idle').bounds;check('actual guard height vs Biscio '+side,Math.abs(a.h-refBody.h)<=2&&Math.abs(a.y1-refBody.y1)<=2,{bebo:a,biscio:refBody});}

 if(process.env.QA_NOVISUAL!=='1'){
   for(const evolved of [false,true])for(const side of [0,1])for(const state of ['idle','walk','crouch','jump','block','hit','win','ko']){
     try{const res=call('body',key,side,evolved,state);const {canvas,...meta}=res;const name=[evolved?'evo':'base',side,state].join('-');fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'));check('render-body '+name,res.bounds.n>150&&res.bounds.x0>0&&res.bounds.x1<W&&res.bounds.y0>0&&res.bounds.y1< H,meta)}catch(e){check('render-body '+state,false,{error:String(e)})}
   }
   for(const evolved of [false,true])for(const side of [0,1]){
     try{const res=call('renderPose',key,side,evolved,'super');const {canvas,...meta}=res;const name=[evolved?'evo':'base',side,'super'].join('-');fs.writeFileSync(path.join(out,name+'.png'),canvas.toBuffer('image/png'));check('render super '+name,evolved?res.missiles>0:res.projectiles.includes('spritzTsunami'),meta)}catch(e){check('render super',false,{error:String(e)})}
   }
 }
 const moves=[];
 for(const evolved of [false,true])for(const side of [0,1])for(const kind of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
   let res;try{res=call('attack',key,side,evolved,kind)}catch(e){res={error:String(e)}}
   moves.push({evolved,side,kind,res});
   check(['attack',evolved?'evo':'base',side,kind].join('/'),res.damage>0&&res.recovered&&res.bad?.length===0&&res.remaining?.length===0&&res.remainingMissiles===0,{actual:res.actual,damage:res.damage,recovered:res.recovered,kinds:res.kinds,remaining:res.remaining,error:res.error,timing:res.timing});
   if(kind==='sup'&&!evolved){
     const hits=res.attacks?.filter(a=>a.from===key);
     check('wave single hit '+side,hits?.length===1&&res.kinds?.spritzTsunami>0&&res.waveSeen?.every(q=>Math.sign(q.vx)===(side?-1:1)),{hits,visual:res.waveVisual,waveSeen:res.waveSeen});
     check('wave artwork full height '+side,res.waveVisual?.y0<=5&&res.waveVisual?.y1>=H-6,res.waveVisual);
   }
   if(kind==='sup'&&evolved){
     const expected=Array.from({length:36},(_,i)=>41+i);
     const timing=res.timing;
     check('missile routine exact '+side,JSON.stringify(timing)==='[40,46,40]'&&res.launches?.length===36&&JSON.stringify(res.launches.map(x=>x.attackFrame))===JSON.stringify(expected)&&res.attacks?.length<=5&&res.attacks?.reduce((a,x)=>a+x.raw,0)<=18,{timing,launches:res.launches?.length,maxMissiles:res.maxMissiles,attacks:res.attacks});
   }
 }
 dump('moves.json',moves);
 for(const side of [0,1]){
  for(const block of ['high','low'])testCheck('wave can be blocked '+side+' '+block,()=>{const res=call('attack',key,side,false,'sup',{block,dist:240});return{ok:res.attacks.length===1&&res.attacks[0].blocked&&res.damage<=5,details:{damage:res.damage,hits:res.attacks,dist:240}}});
  testCheck('wave attacks jumping target '+side,()=>{const res=call('attack',key,side,false,'sup',{airTarget:true});return{ok:res.attacks.length===1&&res.damage>0,details:{damage:res.damage,hits:res.attacks}}});
  testCheck('wave misses target behind '+side,()=>{const res=call('attack',key,side,false,'sup',{behind:true});return{ok:res.damage===0&&res.attacks.length===0,details:{damage:res.damage,hits:res.attacks}}});
  testCheck('evolution and regression '+side,()=>{const tr=call('transition',side);return {ok:tr.evolved>=2&&tr.rejectsThird&&tr.regressed&&tr.nameStable,details:tr}});
  testCheck('mecha missile round reset '+side,()=>{const r=call('attack',key,side,true,'sup',{stopAfterLaunch:true});return{ok:r.launches?.length>=3&&r.reset?.cleared?.missile===0&&r.reset?.postHp.every(x=>x===100),details:{launches:r.launches?.length,reset:r.reset}}});
  testCheck('reference Mecha Gatto same super '+side,()=>{const r=call('attack','mecha',side,false,'sup');return{ok:JSON.stringify(r.timing)==='[40,46,40]'&&r.launches?.length===36,details:{timing:r.timing,launches:r.launches?.length,hits:r.attacks?.length,maxMissiles:r.maxMissiles}}});
 }
 for(const side of [0,1]){
  for(const kind of ['mirror','code','cactus'])testCheck('projectile clash '+side+'/'+kind,()=>{const r=call('clash',kind,side);const ok=r.ownEver&&r.otherEver&&r.remaining===0&&(kind==='mirror'?r.ownNoHit&&r.otherNoHit&&r.hp.every(x=>x===100):r.otherConsumedAway&&r.ownReached&&r.hp[0]===100&&r.hp[1]<100);return{ok,details:r}});
  for(const evolved of [false,true])for(const kind of ['special','ranged','sup'])testCheck('anti-spam '+side+'/'+(evolved?'mecha':'base')+'/'+kind,()=>{const r=call('spam',kind,side,evolved);const ok=!r.invalid&&r.starts.length>0&&(kind==='special'?r.starts.slice(1).every((x,i)=>x.t-r.recoveries[i].t>=359):kind==='ranged'?r.live<=1:r.starts.length===1);return{ok,details:r}});
}
testCheck('migration and persisted old IDs',()=>{const m=call('migration');return{ok:m.a===1&&m.b===1&&m.kept&&m.customPreserved,details:m}});
 check('no missing BEBO assets',![...missing].some(p=>p.includes('bebo')),{missingNew:[...missing].filter(p=>p.includes('bebo')),missingLegacy:[...missing].filter(p=>!p.includes('bebo')).length});
 check('no runtime errors',errors.length===0,errors);
 const report={candidate:root,sha256:crypto.createHash('sha256').update(raw).digest('hex'),mode:'VM Node; original script + minimal DOM and real Canvas N-API; not browser/device',count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing].sort()};
 dump('smoke.json',report);console.log(JSON.stringify({candidate:root,count:report.count,passed:report.passed,fail:checks.filter(c=>!c.ok),errors:errors.slice(0,15),missingNew:[...missing].filter(p=>p.includes('bebo'))},null,2));if(checks.some(c=>!c.ok))process.exitCode=1;
}
const W=960,H=540;
test().catch(e=>{console.error(e);process.exitCode=1});
