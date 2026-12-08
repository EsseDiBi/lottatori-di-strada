/* Independent BUDDY acceptance checks. Engine hooks exist only in served HTML. */
'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {createHash}=require('node:crypto');
let playwright;
try{playwright=require('playwright');}catch{playwright=require('C:/Users/ssoar/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
const repo=path.resolve(__dirname,'..'), out=path.join(repo,'prove/buddy');
const mode=process.argv.includes('--offline')?'offline':'smoke';
const injection=String.raw`
  ac=()=>null; muted=true;
  window.buddyTest={
    info:()=>({roster:ROSTER.map((d,i)=>({i,key:d.spriteKey,name:d.name,size:d.size,group:d.group})),home:TOR.home.buddy,arena:STAGES.bustoarsizio,saved:localStorage.getItem(KEY),form:FORME_T.buddy}),
    setup:(side=0,gold=false,opponent='max',mode='local')=>{
      const buddy=ROSTER.find(d=>d.spriteKey==='buddy'),other=ROSTER.find(d=>d.spriteKey===opponent);
      if(!buddy||!other)throw Error('Missing fighters');
      const defs=side?[other,buddy]:[buddy,other];
      showScreen('fight');scr='fight';sel.mode=mode==='local'?'2p':'cpu';sel.stage='bustoarsizio';sel.diff='normal';buildBg('bustoarsizio');
      G={mode:mode==='local'?'2p':'cpu',diff:'normal',stage:'bustoarsizio',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[0,0],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};
      resetRound();G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;G.phaseT=0;
      const f=side?G.f2:G.f1,o=side?G.f1:G.f2;
      f.cpu=o.cpu=false;if(gold&&!formeUp(f))throw Error('Evolution failed');
      G.hitstop=G.superFreeze=G.slow=0;f.meter=100;
      SPK.length=0;FX.length=0;TX.length=0;
      f.x=side?600:360;o.x=side?520:440;f.facing=side?-1:1;o.facing=-f.facing;
      for(const h of held)for(const key of BTN)h[key]=false;press=[{},{}];
      return this;
    },
    state:()=>({phase:G.phase,winner:G.winner,tick:G.tick,frames:G.frame,projectiles:P.map(p=>({kind:p.kind,life:p.life,x:p.x,y:p.y,noHit:p.noHit})),fighters:[G.f1,G.f2].map(f=>({key:f.def.spriteKey,hp:f.hp,state:f.state,level:f.def.lv||0,form:f.def.lvSP,meter:f.meter,x:f.x,y:f.y,onGround:f.onGround,attack:f.atk&&{type:f.atk.type,f:f.atk.f,m:f.atk.m},cooldown:specialStatus(f)}))}),
    command:(side,type)=>{
      const f=side?G.f2:G.f1,o=side?G.f1:G.f2,dir=f.facing===1?'right':'left',back=f.facing===1?'left':'right';
      o.x=f.x+f.facing*(type==='throw'?65:type==='ranged'?210:type==='sup'?180:75);
      held[side]={};const h=held[side],p=press[side]={};
      if(type==='punch')p.p=true;
      else if(type==='kick')p.k=true;
      else if(type==='cpunch'){h.down=true;h[back]=true;p.p=true;}
      else if(type==='sweep'){h.down=true;p.k=true;}
      else if(type==='rise'){h.down=true;p.p=true;}
      else if(type==='throw'){h[dir]=true;p.p=true;}
      else if(type==='ranged')p.z=true;
      else if(type==='special')p.s=true;
      else if(type==='sup'){f.meter=100;p.x=true;}
      else if(type==='evo'){f.meter=100;p.evo=true;}
      else if(type==='air'){
        h.up=true;step();held[side]={};press[side]={p:true};
      }
      step();held[side]={};press[side]={};
      return f.atk&&f.atk.type;
    },
    move:(side,type)=>{
      const f=side?G.f2:G.f1,o=side?G.f1:G.f2,before=o.hp;
      const initial=buddyTest.command(side,type),trace=[];
      let recoveredAt=null,minHP=o.hp,buried=false;
      for(let i=0;i<260;i++){
        step();minHP=Math.min(minHP,o.hp);buried ||= !!(o.buddyBuried||o.buddyBuriedT||o.buddyRoot||o.buddyBurial);
        if(i%8===0)trace.push({frame:i,hp:o.hp,state:o.state,attack:f.atk&&f.atk.type,kinds:P.filter(p=>p.o===f).map(p=>p.kind)});
        if(recoveredAt===null&&!f.atk&&f.onGround&&!['hit','down','ko'].includes(f.state))recoveredAt=i;
        if(G.phase==='end')break;
      }
      return {initial,before,damage:before-minHP,recoveredAt,buried,trace,state:buddyTest.state()};
    },
    ticks:n=>{for(let i=0;i<n;i++)step();return buddyTest.state();},
    setHP:(side,hp)=>{(side?G.f2:G.f1).hp=hp;},
    evolve:side=>{const f=side?G.f2:G.f1;f.meter=100;return buddyTest.command(side,'evo');},
    devolve:side=>{const f=side?G.f2:G.f1;formeDown(f);return buddyTest.state();},
    downRecover:side=>{const f=side?G.f2:G.f1;G.hitstop=G.superFreeze=G.slow=0;f.atk=null;f.state='down';f.downT=2;f.y=GROUND;f.onGround=true;step();step();step();return buddyTest.state();},
    guardedMove:(gold,type,low)=>{
      buddyTest.setup(0,gold);const o=G.f2,before=o.hp;
      held[1]={right:true,down:low};
      buddyTest.command(0,type);buddyTest.ticks(220);
      return {damage:before-o.hp,state:buddyTest.state()};
    },
    missedSuper:gold=>{
      buddyTest.setup(0,gold);const o=G.f2,before=o.hp;buddyTest.command(0,'sup');o.x=850;
      buddyTest.ticks(240);return {damage:before-o.hp,recovered:!G.f1.atk};
    },
    realFalls:side=>{
      buddyTest.setup(side,true);const f=side?G.f2:G.f1,o=side?G.f1:G.f2;
      for(let n=0;n<3;n++){hit(o,f,1,0,20,{knock:true,heavy:true});buddyTest.ticks(180);}
      return buddyTest.state();
    },
    touchDirection:direction=>{held[0]=direction?{[direction]:true}:{};press[0]={};},
    superVisual:gold=>{
      buddyTest.setup(0,gold);buddyTest.command(0,'sup');
      for(let i=0;i<200;i++){step();if(P.some(p=>p.kind===(gold?'buddyLotus':'buddyBall')&&p.spent))break;}
      if(gold)buddyTest.ticks(14);TX.length=0;SPK.length=0;render();return buddyTest.state();
    },
    ko:side=>{const f=side?G.f2:G.f1;f.hp=0;step();return buddyTest.state();},
    visuals:(gold,state='guard')=>{
      buddyTest.setup(0,gold);const f=G.f1;f.x=360;G.f2.x=600;
      f.atk=null;f.gp=null;f.state=state==='guard'?'idle':state==='down'?'ko':state;f.onGround=true;f.y=GROUND;f.koT=80;
      if(state==='punch'){startAtk(f,'punch');f.atk.f=f.atk.m.s+1;}
      render();return buddyTest.state();
    },
    render:()=>{render();return buddyTest.state();},
    cpu:(side,gold,opponent,diff)=>{
      buddyTest.setup(side,gold,opponent,'cpu');G.cpuVsCpu=true;G.diff=diff;sel.diff=diff;
      G.f1.cpu=G.f2.cpu=true;G.f1.meter=G.f2.meter=0;
      const originalCan=formeCan;formeCan=()=>false;
      let ticks=0;try{while(G.phase==='fight'&&ticks<15000){ticks++;step();}}finally{formeCan=originalCan;}
      return {side,gold,opponent,diff,ticks,winner:G.winner,phase:G.phase,hp:[G.f1.hp,G.f2.hp]};
    },
    select:()=>{const i=ROSTER.findIndex(d=>d.spriteKey==='buddy'),m=ROSTER.findIndex(d=>d.spriteKey==='max');sel.picks=[i,m];sel.mode='2p';sel.stage='bustoarsizio';sel.diff='normal';startMatch();return buddyTest.state();},
  };
`;
function instrument(raw){
  const marker='requestAnimationFrame(loop);\n})();\n</script>';
  if(raw.split(marker).length!==2)throw Error('Unrecognized bootstrap');
  return raw.replace("i1=readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);","i1=G.cpuVsCpu?aiInput(G.f1,G.f2):readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);").replace(marker,injection+'\n})();\n</script>');
}
async function main(){
  await fs.mkdir(out,{recursive:true});
  const raw=await fs.readFile(path.join(repo,'index.html'),'utf8'),html=mode==='offline'?raw:instrument(raw.replace(/\r\n/g,'\n'));
  const errors=[],failed=[],checks=[],results={timestamp:new Date().toISOString(),mode,environment:mode==='offline'?'Windows Chrome headless, temporary persistent disk profile, local HTTP; original HTML/service worker, cold offline reload':'Windows Chrome headless, local HTTP; engine injection only in test response',fingerprints:{},checks,moves:[],cpu:[],errors,failed};
  for(const name of ['index.html','img/buddy.js','offline-assets.js'])results.fingerprints[name]=createHash('sha256').update(await fs.readFile(path.join(repo,name))).digest('hex');
  const server=http.createServer(async(req,res)=>{try{
    const url=new URL(req.url,'http://127.0.0.1'),file=path.resolve(repo,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(repo+path.sep)){res.writeHead(403).end();return;}
    const body=file===path.join(repo,'index.html')?html:await fs.readFile(file);
    const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.webmanifest':'application/manifest+json'};
    res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');res.end(body);
  }catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const launch={executablePath:process.env.BUDDY_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-dev-shm-usage']};
  const profile=mode==='offline'?await fs.mkdtemp(path.join(require('node:os').tmpdir(),'buddy-browser-')):null;
  const browser=mode==='smoke'?await playwright.chromium.launch(launch):null;
  const context=profile?await playwright.chromium.launchPersistentContext(profile,{...launch,viewport:{width:1280,height:800}}):await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'}),page=await context.newPage();
  const check=(name,ok,details)=>checks.push({name,ok:!!ok,details});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)failed.push({status:r.status(),url:r.url()});});
  try{
    await page.addInitScript(()=>{Math.random=(()=>{let seed=0xBADD1E;return()=>{seed=(seed+0x6D2B79F5)>>>0;let n=Math.imul(seed^seed>>>15,seed|1);n^=n+Math.imul(n^n>>>7,n|61);return((n^n>>>14)>>>0)/4294967296;};})();});
    const url='http://127.0.0.1:'+server.address().port+'/index.html';
    console.log('Loading '+mode+' browser');
    await page.goto(url,{waitUntil:'load',timeout:90000});
    if(mode==='offline'){
      // The unmodified page owns registration; avoid racing a second registration job.
      await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
      await page.waitForFunction(async()=>{const keys=await caches.keys();for(const key of keys){const c=await caches.open(key);if(await c.match(new URL('__lds_snapshot_ready__',location.href)))return !!navigator.serviceWorker.controller;}return false;},null,{timeout:120000,polling:100});
      const inventory=await page.evaluate(async()=>{const keys=await caches.keys();const urls=(await Promise.all(keys.map(async k=>(await(await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat();return {keys,total:urls.length,sample:urls.slice(0,8),last:urls.slice(-12),index:!!await caches.match(new URL('index.html',location.href)),ready:!!await caches.match(new URL('__lds_snapshot_ready__',location.href)),quota:await navigator.storage.estimate(),buddy:urls.filter(x=>x.includes('buddy'))};});
      check('offline-cache-buddy',inventory.buddy.length>=39,inventory);
      results.worker=await context.serviceWorkers()[0].evaluate(async()=>({files:FILES.size,cache:CACHE,missing:await Promise.all([...FILES.keys()].slice(0,20).map(async url=>({url,present:!!await(await caches.open(CACHE)).match(url)})))}));
      console.log('Offline snapshot: '+inventory.total+' entries, '+inventory.buddy.length+' BUDDY files');
      await context.setOffline(true);await page.reload({waitUntil:'load',timeout:90000});
      const offlineReady=await page.evaluate(()=>!!window.Buddy&&typeof window.Buddy.pack==='function');check('offline-cold-reload',offlineReady);
      const offlineArt=await page.evaluate(async()=>Promise.all(['base-guard','gold-guard','lotus','ball','root'].map(name=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve({name,ok:im.naturalWidth>0});im.onerror=()=>resolve({name,ok:false});im.src='img/buddy/'+name+'.png';}))));
      check('offline-cold-art',offlineArt.every(x=>x.ok),offlineArt);
    }else{
      await page.waitForFunction(()=>window.buddyTest,null,{timeout:15000,polling:50});
      console.log('Engine loaded');
      const info=await page.evaluate(()=>buddyTest.info());results.info=info;
      const buddy=info.roster.filter(r=>r.key==='buddy'),max=info.roster.find(r=>r.key==='max');
      check('roster-once',buddy.length===1,buddy);check('compact-below-max',buddy[0]?.size<max?.size,{buddy:buddy[0]?.size,max:max?.size});check('baracus-arena',info.home==='bustoarsizio',info.home);
      check('saved-roster',JSON.parse(info.saved||'[]').some(r=>r.spriteKey==='buddy'));
      await page.reload({waitUntil:'load'});check('reload-once',(await page.evaluate(()=>buddyTest.info())).roster.filter(r=>r.key==='buddy').length===1);
      const selection=await page.evaluate(()=>buddyTest.select());check('selection-start',selection.fighters[0].key==='buddy'&&selection.fighters[1].key==='max',selection);
      for(const gold of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','special','sup']){
        const result=await page.evaluate(({side,gold,type})=>{buddyTest.setup(side,gold);return buddyTest.move(side,type);},{side,gold,type});
        results.moves.push({gold,side,type,...result});
        check('move-'+(gold?'gold':'base')+'-'+side+'-'+type,result.damage>0&&result.recoveredAt!==null,{damage:result.damage,initial:result.initial,recoveredAt:result.recoveredAt});
      }
      console.log('40 moves checked');
      await fs.writeFile(path.join(out,'test-'+mode+'.json'),JSON.stringify(results,null,2)+'\n');
      for(const side of [0,1]){
        await page.evaluate(s=>buddyTest.setup(s,false),side);await page.evaluate(s=>buddyTest.evolve(s),side);
        const evolved=await page.evaluate(()=>buddyTest.state());check('evolution-command-'+side,evolved.fighters[side].level>=2,evolved.fighters[side]);
        const down=await page.evaluate(s=>buddyTest.downRecover(s),side);check('down-recovery-'+side,down.fighters[side].state!=='down');
        const reverted=await page.evaluate(s=>buddyTest.devolve(s),side);check('return-base-'+side,reverted.fighters[side].level===0,reverted.fighters[side]);
        for(const gold of [false,true]){
          const win=await page.evaluate(({side,gold})=>{buddyTest.setup(side,gold);buddyTest.setHP(1-side,1);buddyTest.command(side,'sup');return buddyTest.ticks(180);},{side,gold});check('can-win-'+side+'-'+gold,win.winner===side,win);
        }
        const ko=await page.evaluate(s=>{buddyTest.setup(s,true);return buddyTest.ko(s);},side);check('ko-'+side,ko.fighters[side].state==='ko'&&ko.winner===1-side,ko);
      }
      for(const gold of [false,true])for(const state of ['guard','punch','hit','down']){
        console.log('Screenshot '+gold+' '+state);
        await page.evaluate(({gold,state})=>buddyTest.visuals(gold,state),{gold,state});
        await page.waitForFunction(()=>[...document.images].every(im=>im.complete),null,{polling:50,timeout:30000});
        await page.evaluate(()=>buddyTest.render());
        await page.screenshot({path:path.join(out,'test-'+(gold?'gold':'base')+'-'+state+'.png')});
      }
      for(const gold of [false,true]){
        await page.evaluate(g=>buddyTest.superVisual(g),gold);
        await page.screenshot({path:path.join(out,'test-'+(gold?'gold-lotus':'base-ball')+'.png')});
      }
      for(const gold of [false,true]){
        for(const [type,low] of [['punch',false],['cpunch',true],['ranged',false],['throw',false]]){
          const r=await page.evaluate(x=>buddyTest.guardedMove(x.gold,x.type,x.low),{gold,type,low});
          check('guard-'+gold+'-'+type,type==='ranged'?r.damage===0:type==='throw'?r.damage>10:r.damage>0&&r.damage<3,r.damage);
        }
        const miss=await page.evaluate(g=>buddyTest.missedSuper(g),gold);check('missed-super-recovers-'+gold,miss.damage===0&&miss.recovered,miss);
      }
      for(const side of [0,1]){
        const falls=await page.evaluate(s=>buddyTest.realFalls(s),side);check('three-falls-return-base-'+side,falls.fighters[side].level===0,falls.fighters[side]);
      }
      await page.evaluate(()=>buddyTest.setup(0,false));await page.keyboard.press('f');
      const keyPunch=await page.evaluate(()=>buddyTest.ticks(1));check('keyboard-punch',keyPunch.fighters[0].attack?.type==='punch',keyPunch.fighters[0]);
      for(const [direction,expected] of [[null,'sbuff'],['down','evolution'],['right','sup']]){
        await page.evaluate(d=>{buddyTest.setup(0,false);buddyTest.touchDirection(d);document.getElementById('pad').hidden=false;},direction);
        await page.dispatchEvent('#pad .bs','pointerdown',{pointerId:17,pointerType:'touch',bubbles:true});
        const touch=await page.evaluate(()=>buddyTest.ticks(1));
        await page.dispatchEvent('#pad .bs','pointerup',{pointerId:17,pointerType:'touch',bubbles:true});
        check('touch-'+expected,expected==='evolution'?touch.fighters[0].level>=2:touch.fighters[0].attack?.type===expected,touch.fighters[0]);
      }
      console.log('Transitions and screenshots checked');
      await fs.writeFile(path.join(out,'test-'+mode+'.json'),JSON.stringify(results,null,2)+'\n');
      for(const side of [0,1])for(const gold of [false,true])for(const opponent of ['max','baracus','pappy']){
        console.log('CPU '+side+' '+gold+' '+opponent);
        const result=await page.evaluate(opts=>buddyTest.cpu(opts.side,opts.gold,opts.opponent,'normal'),{side,gold,opponent});results.cpu.push(result);check('cpu-finishes-'+side+'-'+gold+'-'+opponent,result.phase==='end',result);
      }
      const assets=await page.evaluate(async()=>{const sources=[...new Set([...Object.values(Buddy.pack(false)),...Object.values(Buddy.pack(true))].filter(x=>typeof x==='string'))];return Promise.all(sources.map(src=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve({src,ok:im.naturalWidth>0,w:im.naturalWidth,h:im.naturalHeight});im.onerror=()=>resolve({src,ok:false});im.src=src;})));});results.assets=assets;check('all-pose-assets',assets.every(x=>x.ok),assets.length);
    }
    check('no-page-errors',errors.length===0,errors);check('no-buddy-404',!failed.some(x=>x.url.includes('buddy')),failed.filter(x=>x.url.includes('buddy')));
  }finally{
    await fs.writeFile(path.join(out,'test-'+mode+'.json'),JSON.stringify(results,null,2)+'\n');
    await context.close();if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
    if(profile&&path.dirname(profile)===require('node:os').tmpdir()&&path.basename(profile).startsWith('buddy-browser-'))await fs.rm(profile,{recursive:true,force:true});
  }
  const failures=checks.filter(x=>!x.ok);console.log(JSON.stringify({mode,total:checks.length,passed:checks.length-failures.length,failures,errors,failed},null,2));if(failures.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
