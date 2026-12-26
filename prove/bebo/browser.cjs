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
  const r=await call('roster','bebo');check('roster one BEBO',r.count===1&&r.preset===1&&r.name==='BEBO',r);check('Biscio size and shared Venezia arena',r.size===r.biscio&&r.home===r.margheraHome,r);
  for(const evolved of [false,true]){
    // The form packs are eager, but Chromium may still be decoding PNGs.
    await call('setup','bebo',0,evolved);
    await page.waitForFunction(e=>qaBebo.assets('bebo',e).filter(x=>x.src.includes('/bebo/')).length>=18&&qaBebo.assets('bebo',e).filter(x=>x.src.includes('/bebo/')).every(x=>x.complete&&x.width>0),evolved,{timeout:20000,polling:150});
    const a=await call('assets','bebo',evolved);
    check((evolved?'mecha':'base')+' sprite pack all decoded',a.length>=18&&a.filter(x=>x.src.includes('/bebo/')).every(x=>x.complete&&x.width>0),{poses:a.length});
  }
  // Real Canvas rendering, same feet plane and exact base anatomical scale.
  const bodies=await page.evaluate(()=>{
    const ids=[['bebo',false],['biscio',false],['bebo',true]];
    return ids.map(([k,e])=>{const {canvas,...meta}=qaBebo.body(k,0,e);return {k,e,...meta}});
  });
  const a=bodies[0].bounds,b=bodies[1].bounds;
  check('actual base height equality vs Biscio (≤ 2px)',Math.abs(a.h-b.h)<=2&&Math.abs(a.y1-b.y1)<=2,bodies);
  check('mecha physically larger, not clipped',bodies[2].bounds.h>b.h&&bodies[2].bounds.n>0&&bodies[2].bounds.y0>0,bodies[2]);
  const moves=[];
  for(const evolved of [false,true])for(const side of [0,1])for(const kind of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
    let result;try{result=await call('attack','bebo',side,evolved,kind)}catch(e){result={error:String(e)}}
    moves.push({evolved,side,kind,result});
    check([evolved?'mecha':'base',side,kind].join('/'),result.damage>0&&result.recovered&&result.bad?.length===0&&result.remaining?.length===0&&result.remainingMissiles===0,{actual:result.actual,damage:result.damage,error:result.error});
    if(kind==='sup'&&!evolved){
      check('spritz single impact / height '+side,result.attacks?.length===1&&result.kinds?.spritzTsunami&&result.waveVisual?.y0<=5&&result.waveVisual?.y1>=534,{hits:result.attacks,wave:result.waveVisual});
    }
    if(kind==='sup'&&evolved)check('same 36-missile routine '+side,JSON.stringify(result.timing)==='[40,46,40]'&&result.launches?.length===36&&result.attacks?.length<=5,{timing:result.timing,launches:result.launches?.length,hits:result.attacks?.length});
  }
  fs.writeFileSync(path.join(out,'browser-moves.json'),JSON.stringify(moves,null,2));
  for(const side of [0,1]){
    for(const block of ['high','low']){const result=await call('attack','bebo',side,false,'sup',{block,dist:240});check('spritz block '+side+' '+block,result.attacks?.length===1&&result.attacks[0].blocked&&result.damage<=5,result.attacks)}
    const tr=await call('transition',side);check('transformation and regression '+side,tr.evolved>=2&&tr.rejectsThird&&tr.regressed&&tr.nameStable,tr);
    const reset=await call('attack','bebo',side,true,'sup',{stopAfterLaunch:true});check('mecha projectiles reset completely '+side,reset.reset?.cleared?.missile===0&&reset.reset?.postHp.every(x=>x===100),reset.reset);
    for(const evolved of [false,true])for(const scenario of (evolved?['guard','special','super','super-late','super-impact']:['guard','special','super'])){
      const m=await page.evaluate(({side,evolved,scenario})=>{const {canvas,...meta}=qaBebo.renderPose('bebo',side,evolved,scenario);return meta},{side,evolved,scenario});
      const name=[evolved?'mecha':'base',side,scenario].join('-');await page.screenshot({path:path.join(out,'desktop-'+name+'.png')});
      check('render snapshot '+name,m.stage===r.home&&(!scenario.startsWith('super')||(evolved?m.missiles>0&&m.missileFx?.w>1&&m.missileFx?.h>1&&(scenario!=='super-late'||m.missiles>=20)&&(scenario!=='super-impact'||m.smoke>=10):m.projectiles.includes('spritzTsunami'))),m);
    }
  }
  for(const side of [0,1]){
    for(const kind of ['mirror','code','cactus']){const r=await call('clash',kind,side);check('clash '+side+'/'+kind,r.ownEver&&r.otherEver&&r.remaining===0&&(kind==='mirror'?r.ownNoHit&&r.otherNoHit&&r.hp.every(x=>x===100):r.otherConsumedAway&&r.ownReached&&r.hp[0]===100&&r.hp[1]<100),r);}
    for(const evolved of [false,true])for(const kind of ['special','ranged','sup']){const r=await call('spam',kind,side,evolved);check('anti-spam '+side+'/'+(evolved?'mecha':'base')+'/'+kind,!r.invalid&&r.starts.length>0&&(kind==='special'?r.starts.slice(1).every((x,i)=>x.t-r.recoveries[i].t>=359):kind==='ranged'?r.live<=1:r.starts.length===1),r);}
  }
  await call('ui');const card=page.locator('#roster .pcard[aria-label="BEBO"]');await card.waitFor({state:'visible'});await card.scrollIntoViewIfNeeded();await card.click();
  const box=await card.boundingBox();check('desktop UI shows exact BEBO card',await card.count()===1&&!!box&&box.width>0&&box.height>0&&await card.evaluate(e=>e.classList.contains('s1')||e.classList.contains('s2')),box);await page.screenshot({path:path.join(out,'desktop-selection.png')});
  const migrated=await call('migration');check('legacy roster migration stable',migrated.a===1&&migrated.b===1&&migrated.kept&&migrated.customPreserved,migrated);
  check('BEBO all assets found',![...missing].some(p=>p.includes('bebo')),{missingNew:[...missing].filter(p=>p.includes('bebo'))});
  check('no page errors',errors.length===0,errors);
 }catch(e){failure=String(e);check('complete',false,{failure,stack:String(e.stack).slice(0,2000)})}
 finally{const report={mode:'actual Chromium desktop + local instrumentation only',sha256:crypto.createHash('sha256').update(raw).digest('hex'),count:checks.length,passed:checks.filter(c=>c.ok).length,checks,errors,missing:[...missing],failure};fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({count:report.count,passed:report.passed,fail:checks.filter(c=>!c.ok).map(c=>({name:c.name,details:c.details})),errors,failure},null,2));await browser.close();await new Promise(r=>server.close(r));if(failure||checks.some(c=>!c.ok))process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
