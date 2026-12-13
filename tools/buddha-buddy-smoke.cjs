/* Private Arcade entry regression, no production hooks added. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.BUDDY_GAME_ROOT||path.join(__dirname,'..'));
const marker='requestAnimationFrame(loop);\n})();\n</script>';
const harness=String.raw`
const stateBB=()=>({
  phase:G.phase,arcade:!!G.arc,stage:G.stage,
  fight:{name:G.f2.def.name,key:G.f2.def.spriteKey,form:G.f2.def.lvSP,lv:G.f2.def.lv,mb:G.f2.mb,hud:document.querySelector('#pn2')?.textContent},
  versus:G.vs?.F?.[1]?.def?.lvSP,
  roster:ROSTER.filter(f=>f.spriteKey==='buddy').map(f=>[f.name,f.lvSP||null]),
  vignette:G.pages?.find(p=>p.img==='inc_buddy')?.t||null,
  sprite:formePack('buddy_dorato','buddy')?.guardia?.naturalWidth??null,
});
window.buddhaBuddyTest={state:stateBB,
  config:()=>({order:window.__arc2.ARC2.ordine.filter(k=>k==='buddy').length,base:window.__arc2.ARC2.mb.buddy.base,home:window.__arc2.ARC2.mb.buddy.home,marker:TPOS.mb_buddy.w,sameAsMax:window.__arc2.ARC2.mb.buddy.home===window.__arc2.ARC2.mb.max.home}),
  testRun:(seed, fighter='max')=>{
    localStorage.setItem('lds-arcade','1');localStorage.setItem('lds-arcade-me',fighter);
    const save=Math.random;
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
    try {window.__arcTutti.goK(fighter,'normal');} finally {Math.random=save;}
    return ARC.list.slice().map(it=>typeof it==='number'?'normal:'+ROSTER[it].spriteKey:it);
  },
  playBoss:()=>{ ARC.i=ARC.list.indexOf('mb_buddy'); if(ARC.i<0) throw Error('not drawn');
    startMatch();return stateBB(); },
  aura:(charge=false)=>{
    const f=G.f2, colors=[];
    if(charge){G.phase='fight';G.hitstop=G.superFreeze=G.slow=0;f.cpu=G.f1.cpu=false;f.meter=100;
      for(let n=0;n<600&&!f.mbAuraOn;n++){f.state='idle';f.atk=null;step();}
    }
    const original=formeAuraImg;
    formeAuraImg=color=>{colors.push(color);return null;};
    try{formeAura(ctx,f,480,GROUND,1);} finally{formeAuraImg=original;}
    return {on:!!f.mbAuraOn,colors,form:f.def.lvSP};
  },
  reset:()=>{resetRound();return stateBB();},
  regular:()=>{const i=ROSTER.findIndex(f=>f.spriteKey==='buddy'),j=ROSTER.findIndex(f=>f.spriteKey==='max');sel.picks=[j,i];sel.mode='2p';sel.stage='bustoarsizio';startMatch();return stateBB();},
};
`;
(async()=>{
  const html=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace(/\r\n/g,'\n');
  assert.equal(html.split(marker).length,2);
  const served=html.replace(marker,harness+'\n})();\n</script>');
  const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
  const server=http.createServer(async(req,res)=>{try{
    const u=new URL(req.url,'http://127.0.0.1'), f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');
    res.end(f===path.join(root,'index.html')?served:await fs.readFile(f));
  }catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');
  await new Promise(r=>server.once('listening',r));
  let browser; const error=[];
  try{
    browser=await chromium.launch({executablePath:process.env.BALANCE_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
    const page=await browser.newPage({serviceWorkers:'block'});page.on('pageerror',e=>error.push(String(e)));
    await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;window.requestAnimationFrame=()=>0;});
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html#debug',{waitUntil:'load',timeout:120000});
    const cfg=await page.evaluate(()=>buddhaBuddyTest.config());
    assert.deepEqual(cfg,{order:1,base:'buddy',home:'himalaya',marker:[709,202],sameAsMax:true});
    let drew=0, seed=null;
    for(let i=1;i<=16;i++){
      const list=await page.evaluate(i=>buddhaBuddyTest.testRun(i),i);
      assert.equal(list.filter(x=>x.startsWith('mb_')).length,3);
      if(list.includes('mb_buddy')){drew++;seed=i;assert.ok(!list.includes('normal:buddy'));assert.ok(!list.includes('dk_buddy'));}
      const own=await page.evaluate(i=>buddhaBuddyTest.testRun(i,'buddy'),i);
      assert.equal(own.filter(x=>x.startsWith('mb_')).length,3);
      assert.ok(!own.includes('mb_buddy')&&!own.includes('normal:buddy')&&!own.includes('dk_buddy'));
    }
    assert.ok(seed!==null,'the draw never included BUDDHA BUDDY');
    await page.evaluate(seed=>buddhaBuddyTest.testRun(seed),seed);
    const boss=await page.evaluate(()=>buddhaBuddyTest.playBoss());
    assert.equal(boss.stage,'himalaya');assert.equal(boss.fight.name,'BUDDHA BUDDY');assert.equal(boss.fight.key,'buddy');
    assert.equal(boss.fight.form,'buddy_dorato');assert.equal(boss.fight.lv,2);assert.ok(boss.fight.mb);assert.equal(boss.versus,'buddy_dorato');
    assert.ok(boss.sprite>0);assert.ok(boss.vignette?.includes('il cuscino del loto'));assert.deepEqual(boss.roster,[['BUDDY',null]]);
    const early=await page.evaluate(()=>buddhaBuddyTest.aura());
    assert.deepEqual(early,{on:false,colors:[],form:'buddy_dorato'});
    const boosted=await page.evaluate(()=>buddhaBuddyTest.aura(true));
    assert.deepEqual(boosted,{on:true,colors:['#ffd05a'],form:'buddy_dorato'});
    const reset=await page.evaluate(()=>buddhaBuddyTest.reset());assert.equal(reset.fight.form,'buddy_dorato');assert.equal(reset.fight.name,'BUDDHA BUDDY');
    const vignette=await page.evaluate(async()=>{const im=new Image();im.src='img/vignette/inc_buddy.jpg';await im.decode();return [im.naturalWidth,im.naturalHeight];});assert.deepEqual(vignette,[960,540]);
    const regular=await page.evaluate(()=>buddhaBuddyTest.regular());assert.equal(regular.arcade,false);assert.equal(regular.fight.name,'BUDDY');assert.equal(regular.fight.form,undefined);
    assert.deepEqual(error,[]);
    console.log(JSON.stringify({draws:16,withBuddha:drew,mirrorExclusions:16,boss,early,boosted,regular,errors:error},null,2));
  }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
