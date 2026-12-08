process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'prove/cafoni');
const injection=`
ac=()=>null; readInput=()=>EMPTY();
window.cafoniTest={
 roster:()=>ROSTER.filter(x=>x.spriteKey==='cafoni').map(x=>({name:x.name,group:x.group})),
 ready:()=>{formePack(Cafoni.form,'cafoni');return !!SPRITES.cafoni?.guardia?.width},
 setup:(side=0,evolved=false,distance=65)=>{
  const c=ROSTER.find(x=>x.spriteKey==='cafoni'),o=ROSTER.find(x=>x.spriteKey==='stefano');
  const defs=side?[o,c]:[c,o];showScreen('fight');sel.mode='versus';muted=true;
  G={mode:'versus',diff:'normal',stage:'colosseo',d1:defs[0],d2:defs[1],round:1,wins:[0,0],meters:[100,100],hitstop:0,superFreeze:0,slow:0,shake:0,excite:0,banner:null,paused:false,phase:'fight',phaseT:0,frame:0};resetRound();G.phase='fight';G.phaseT=0;
  const f=side?G.f2:G.f1,t=side?G.f1:G.f2;f.x=side?550:410;t.x=f.x+(side?-distance:distance);f.facing=side?-1:1;t.facing=-f.facing;f.meter=100;
  if(evolved){if(!formeUp(f))throw Error('evolution failed');f.def.lvVite=3;f._evoT=-1000;G.hitstop=G.shake=0;}window._testSide=side;return {level:f.def.lv||0,superName:f.def.superName,glasses:f.def.glasses};
 },
 run:(type,ticks=200)=>{const f=_testSide?G.f2:G.f1,t=_testSide?G.f1:G.f2;if(type==='air'){f.y=GROUND-45;f.vy=-2;f.onGround=false;}startAtk(f,type);const timings={...f.atk.m},hp=t.hp,damages=[];for(let i=0;i<ticks;i++){const before=t.hp;step();if(t.hp<before)damages.push({tick:i,damage:before-t.hp});}return{type,timings,damage:hp-t.hp,damages,state:f.state,attacking:!!f.atk,target:t.state,phase:G.phase,projectiles:P.map(p=>p.kind)};},
 snapshot:(state,attack)=>{for(let i=0;i<120;i++){step();render();}const f=_testSide?G.f2:G.f1,t=_testSide?G.f1:G.f2;f.state=state;f.atk=null;if(attack){startAtk(f,attack);f.atk.f=f.atk.m.s+2;}if(state==='ko'){f.hp=0;f.koT=80;f.y=GROUND;f.onGround=true;}render();return {size:f.def.size,level:f.def.lv||0};},
 view:()=>{document.querySelectorAll('body > *').forEach(e=>{if(e.contains(canvas))e.style.display='';});render();},
 win:()=>{const f=_testSide?G.f2:G.f1,t=_testSide?G.f1:G.f2;t.hp=0;endRound(_testSide,'ko');for(let i=0;i<85;i++)step();render();return {winner:G.winner,phase:G.phase};}
};
`;
async function main(){await fs.mkdir(out,{recursive:true});let raw=await fs.readFile('index.html','utf8');raw=raw.replace(/\r\n/g,'\n');const marker='requestAnimationFrame(loop);\n})();\n</script>';assert.equal(raw.split(marker).length,2);raw=raw.replace(marker,injection+'\n})();\n</script>');
 const server=http.createServer(async(req,res)=>{try{const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';if(rel==='sw.js'){res.writeHead(404).end();return;}const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep))throw Error();res.setHeader('content-type',rel.endsWith('.html')?'text/html':rel.endsWith('.js')?'application/javascript':rel.endsWith('.png')?'image/png':'application/octet-stream');res.end(rel==='index.html'?raw:await fs.readFile(file));}catch(e){res.writeHead(404).end();}}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 let browser;try{browser=await chromium.launch({executablePath:process.env.CAFONI_CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1100,height:800},serviceWorkers:'block'});await page.route('https://**',r=>r.abort()); const errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/cafoni'))missing.push(r.url());});await page.addInitScript(()=>{requestAnimationFrame=()=>0;window.AudioContext=window.webkitAudioContext=undefined;});await page.goto('http://127.0.0.1:'+server.address().port+'/index.html',{waitUntil:'load',timeout:90000});await page.waitForFunction(()=>window.cafoniTest?.ready(),null,{timeout:15000});
 const roster=await page.evaluate(()=>cafoniTest.roster());assert.equal(roster.length,1);
 const results=[];for(const evolved of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','air','throw','rise','ranged','sbuff','sup']){const setup=await page.evaluate(({side,evolved,type})=>cafoniTest.setup(side,evolved,type==='ranged'?200:65),{side,evolved,type});const result=await page.evaluate(type=>cafoniTest.run(type),type);results.push({side,evolved,setup,...result});}
 const misses=[];for(const evolved of [false,true])for(const side of [0,1])for(const type of ['punch','kick','cpunch','sweep','throw','rise','sbuff']){if(type==='sbuff'&&!evolved)continue;await page.evaluate(({side,evolved})=>cafoniTest.setup(side,evolved,500),{side,evolved});misses.push({side,evolved,...await page.evaluate(type=>cafoniTest.run(type),type)});}
 for(const evolved of [false,true])for(const state of ['idle','hit','ko']){await page.evaluate(evolved=>cafoniTest.setup(0,evolved,220),evolved);await page.evaluate(state=>cafoniTest.snapshot(state),state);await page.screenshot({path:path.join(out,(evolved?'ultra':'base')+'-'+state+'.png')});}
 for(const evolved of [false,true]){await page.evaluate(evolved=>cafoniTest.setup(0,evolved,180),evolved);await page.evaluate(()=>cafoniTest.snapshot('sup','sup'));await page.screenshot({path:path.join(out,(evolved?'ultra':'base')+'-attack.png')});}
 const wins=[];for(const side of [0,1]){await page.evaluate(side=>cafoniTest.setup(side,true,200),side);wins.push(await page.evaluate(()=>cafoniTest.win()));}
 await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.cafoniTest?.ready());const afterReload=await page.evaluate(()=>cafoniTest.roster());
 const report={date:new Date().toISOString(),environment:await browser.version(),roster,afterReload,results,misses,wins,errors,missing,failures:results.filter(x=>!(x.damage>0)||x.attacking).map(x=>({side:x.side,evolved:x.evolved,type:x.type,damage:x.damage,attacking:x.attacking}))};await fs.writeFile(path.join(out,'smoke-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({cases:results.length,failures:report.failures,errors,missing,missDamage:misses.filter(x=>x.damage>0)},null,2));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}}
main().catch(e=>{console.error(e);process.exitCode=1;});






