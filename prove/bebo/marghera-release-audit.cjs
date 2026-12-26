'use strict';
// Independent QA: actual application scripts and browser rendering. Test hooks
// injected only into the local HTTP response, never modify index.html on disk.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),{chromium}=require('playwright');
const root=path.resolve(process.env.QA_REPO||'.'),out=path.resolve(process.env.QA_OUT||'qa-results');fs.mkdirSync(out,{recursive:true});
const raw=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const injection=fs.readFileSync(path.join(__dirname,'probe.js'),'utf8');
const marker='requestAnimationFrame(loop);\n})();\n</script>';if(raw.split(marker).length!==2)throw Error('engine marker');
const html=raw.replace(marker,injection+'\n})();\n</script>');
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.css':'text/css'};
const checks=[], errors=[], missing=new Set();
function check(name,ok,details){checks.push({name,ok:!!ok,details})}
const server=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'), f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(!f.startsWith(root+path.sep))return res.writeHead(403).end(); const st=fs.statSync(f);if(!st.isFile())return res.writeHead(404).end();
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');if(f===path.join(root,'index.html'))return res.end(html);res.setHeader('content-length',st.size);fs.createReadStream(f).pipe(res);
 }catch(e){missing.add(req.url);res.writeHead(404).end()}}).listen(0,'127.0.0.1');
(async()=>{
 await new Promise(r=>server.once('listening',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 let failure=null;
 try{
  const c=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}});
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await c.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;requestAnimationFrame=()=>0;
    let state=0x5eed;window.setQaSeed=n=>{state=n>>>0};Math.random=()=>{state=(state+0x6D2B79F5)>>>0;let n=Math.imul(state^state>>>15,state|1);n^=n+Math.imul(n^n>>>7,n|61);return((n^n>>>14)>>>0)/4294967296};
  });
  await page.goto(origin+'/index.html',{waitUntil:'load',timeout:120000});
  await page.waitForFunction(()=>window.qaBebo,null,{timeout:15000,polling:50});
  const call=(name,...args)=>page.evaluate(([n,a])=>qaBebo[n](...a),[name,args]);
  check('engine startup',errors.length===0,{errors:errors.slice()});

  const key='marghera';
  const r=await call('roster',key);
  check('Marghera unique roster card',r.count===1&&r.preset===1&&r.pack&&r.form==='img:marghera_ostetrica',r);
  await page.evaluate(()=>window.FORME_LOAD('marghera_ostetrica'));
  await page.waitForFunction(()=>window.MARGHERA_IMG&&window.FORME_IMG?.marghera_ostetrica,null,{timeout:25000,polling:100});
  const direct=await page.evaluate(async()=>{
    const entries=[['base',window.MARGHERA_IMG],['evo',window.FORME_IMG.marghera_ostetrica]];
    const result=[];
    for(const [form,pack] of entries)for(const [pose,src] of Object.entries(pack)){
      if(typeof src!=='string'||!src.startsWith('data:image/'))continue;
      try{const im=new Image();im.src=src;await im.decode();result.push({form,pose,w:im.naturalWidth,h:im.naturalHeight,ok:im.naturalWidth>1&&im.naturalHeight>1});}
      catch(e){result.push({form,pose,ok:false,error:String(e)})}
    }
    return result;
  });
  const errorsDirect=direct.filter(x=>!x.ok);check('complete image packs decode',direct.length>=65&&errorsDirect.length===0&&direct.filter(x=>x.pose==='ritratto'&&x.ok).length===2,{count:direct.length,errorsDirect});
  for(const evolved of [false,true]){
    await call('setup',key,0,evolved);
    await page.waitForFunction(e=>qaBebo.assets('marghera',e).every(x=>x.complete&&x.width>0&&x.height>0),evolved,{timeout:20000,polling:150});
    const a=await call('assets',key,evolved);check('motor pack '+evolved,a.length>=20&&a.every(x=>x.complete&&x.width>0&&x.height>0),{poses:a.length});
    for(const side of [0,1]){
      for(const state of ['idle','walk','crouch','jump','block','hit','win','ko']){
        const m=await page.evaluate(({key,side,evolved,state})=>{const {canvas,...meta}=qaBebo.body(key,side,evolved,state);return {bounds:meta.bounds,ret:meta.ret}},{key,side,evolved,state});
        check('render '+evolved+'/'+side+'/'+state,m.bounds.n>150&&m.bounds.x0>=0&&m.bounds.y0>=0&&m.bounds.x1<960&&m.bounds.y1<540,m.bounds);
      }
      for(const kind of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
        const m=await call('attack',key,side,evolved,kind);
        check('move '+evolved+'/'+side+'/'+kind,m.damage>0&&m.recovered&&m.bad.length===0&&m.remaining.length===0&&m.remainingMissiles===0,{damage:m.damage,actual:m.actual,recovered:m.recovered,bad:m.bad,remaining:m.remaining});
      }
    }
  }
  await call('ui');const card=page.locator('#roster .pcard[aria-label="MARGHERA"]');
  await card.waitFor({state:'visible',timeout:12000});await card.scrollIntoViewIfNeeded();await card.click();
  check('selection card visible and selected',await card.count()===1&&await card.evaluate(e=>e.classList.contains('s1')||e.classList.contains('s2')));
  check('no missing Marghera assets',![...missing].some(p=>p.toLowerCase().includes('marghera')));
  check('no page errors',errors.length===0,errors);
 }catch(e){failure=String(e);check('complete',false,{failure,stack:String(e.stack).slice(0,2000)})}
 finally{const report={mode:'actual Chromium desktop + local instrumentation only',sha256:crypto.createHash('sha256').update(raw).digest('hex'),count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing],failure};fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({count:report.count,passed:report.passed,fail:checks.filter(c=>!c.ok).map(c=>({name:c.name,details:c.details})),errors,failure},null,2));await browser.close();await new Promise(r=>server.close(r));if(failure||checks.some(c=>!c.ok))process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
