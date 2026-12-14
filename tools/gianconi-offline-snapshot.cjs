'use strict';
// Esegue il service worker reale in VM con API CacheStorage e rete simulate.
const fs=require('node:fs/promises'),p=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict');
const {webcrypto}=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=p.resolve(__dirname,'..'),scope='http://gioco.test/game/',names=new Map(),sw=execFileSync('git',['show','HEAD:sw.js'],{cwd:root,encoding:'utf8'});
const base=process.argv[2]||'242cdd69ac335933b1fb3cc9fae1049b9dc6cd55';
const old=p=>execFileSync('git',['show',base+':'+p],{cwd:root,maxBuffer:16000000});
class R{constructor(v){this.b=Buffer.isBuffer(v)?v:Buffer.from(v);this.ok=true;this.redirected=false;}clone(){return this;} async json(){return JSON.parse(this.b.toString('utf8'));} async text(){return this.b.toString('utf8');} async arrayBuffer(){return this.b.buffer.slice(this.b.byteOffset,this.b.byteOffset+this.b.byteLength);} static error(){return {ok:false};}}
const caches={open:async n=>{if(!names.has(n)){const m=new Map();names.set(n,{match:async u=>m.get(u),put:async(u,r)=>m.set(u,r),keys:async()=>[...m.keys()].map(url=>({url}))});}return names.get(n);},keys:async()=>[...names.keys()],has:async n=>names.has(n),delete:async n=>names.delete(n)};
async function boot(legacy,active=null){
 const h={},requests=[];let online=true,skip=false;
 const self={registration:{scope,active},addEventListener:(k,fn)=>h[k]=fn,skipWaiting:async()=>skip=true,clients:{claim:async()=>{},matchAll:async()=>[{id:'test',url:scope+'index.html'}]}};
 const ctx=vm.createContext({self,caches,URL,Response:R,crypto:webcrypto,Uint8Array,Map,Set,MessageChannel,setTimeout,clearTimeout,fetch:async u=>{
   if(!online)throw Error('offline');const rel=decodeURIComponent(new URL(u).pathname.slice('/game/'.length));requests.push(rel);
   const v=legacy&&['index.html','img/gianconi.js'].includes(rel)?old(rel):await fs.readFile(p.join(root,rel));return new R(v);}});
 ctx.importScripts=()=>vm.runInContext(legacy?old('offline-assets.js').toString('utf8'):manifest,ctx);
 vm.runInContext(sw,ctx);
 const event=async(k,opts={})=>{let ret;h[k]({...opts,waitUntil:x=>ret=x,respondWith:x=>ret=x});return ret;};
 const worker={postMessage:(data,ports)=>event('message',{data,ports})};
 return {event,worker,requests,goOffline:()=>online=false,skip:()=>skip};
}
let manifest;
(async()=>{
 manifest=await fs.readFile(p.join(root,'offline-assets.js'),'utf8');
 const oldWorker=await boot(true);await oldWorker.event('install');await oldWorker.event('activate');
 a(oldWorker.requests.length>1000);
 const fresh=await boot(false,oldWorker.worker);await fresh.event('install');
 a.deepEqual([...fresh.requests].sort(),['img/gianconi.js','index.html']);
 a.equal(fresh.skip(),false,'aggiornamento degli asset non interrompe la partita');
 let status;await fresh.event('message',{data:{type:'LDS_GET_OFFLINE_STATUS'},ports:[{postMessage:x=>status=x}]});a(status.ready);
 let answer;await fresh.event('message',{data:{type:'LDS_APPLY_OFFLINE_UPDATE'},ports:[{postMessage:x=>answer=x}],source:{id:'test'}});a.equal(answer.result,'accepted');
 await fresh.event('activate');fresh.goOffline();
 for(const f of ['index.html','img/gianconi.js','img/gianconi/fire-hair.png']){
  const r=await fresh.event('fetch',{request:{method:'GET',mode:f==='index.html'?'navigate':'same-origin',url:scope+f}});
  a.equal(Buffer.compare(r.b,await fs.readFile(p.join(root,f))),0);
 }
 console.log(JSON.stringify({versionePrecedente:oldWorker.requests.length,scaricatiSolo:fresh.requests,ready:status.ready,comandoAggiorna:answer.result,risorseOffline:3,ambiente:'VM con rete e cache simulate'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
