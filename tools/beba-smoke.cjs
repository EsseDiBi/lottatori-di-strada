'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const http = require('node:http');
const {spawn} = require('node:child_process');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('C:/Users/ssoar/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root = path.resolve(__dirname, '..'), out = path.join(root, 'prove', 'beba');
const baseURL = process.env.BEBA_URL || 'http://127.0.0.1:4190';
const browserPath = process.env.BEBA_CHROMIUM || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const moves = ['punch', 'kick', 'cpunch', 'sweep', 'air', 'throw', 'rise', 'ranged', 'sbuff', 'sup'];
const failures = [], errors = [], result = {moves: [], checks: [], screenshots: []};
let serverChild;
function health() { return new Promise(resolve => { const request = http.get(baseURL + '/__health', response => { let text=''; response.on('data', c => text+=c); response.on('end', () => resolve({status:response.statusCode,text})); }); request.setTimeout(800, () => request.destroy()); request.on('error', () => resolve(null)); }); }
async function ensureServer() {
  let state=await health();
  if(state?.status!==200) {
    serverChild=spawn(process.execPath,[path.join(root,'tools','beba-serve-test.mjs')],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});
    serverChild.stdout.on('data', c => process.stdout.write(c)); serverChild.stderr.on('data', c => process.stderr.write(c));
    for(let i=0;i<15;i++){await new Promise(r=>setTimeout(r,200));state=await health();if(state?.status===200)break;}
  }
  if(state?.status!==200)throw Error('Local server health did not return HTTP200 before browser startup');
  console.log('HTTP200 '+baseURL+'/__health');result.serverHealth=state;
}
function check(name, passed, details) { result.checks.push({name, passed: !!passed, details}); if (!passed) failures.push(name); }
async function shot(page, name) { const file = path.join(out, name + '.png'); await page.locator('#game').screenshot({path: file}); result.screenshots.push(file); }
async function tapPunch(page) { const b=await page.locator('#pad .acts button[data-k="p"]').boundingBox(); if(!b)throw Error('Touch punch has no screen bounds'); await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2); }
async function main() {
  await fs.mkdir(out, {recursive: true});
  await ensureServer();
  if(process.argv.includes('--serve')) {
    console.log('Persistent BEBA preview: '+baseURL+'/beba-review.html');
    await new Promise(resolve=>{const keep=setInterval(()=>{},1000);for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{clearInterval(keep);if(serverChild)serverChild.kill();resolve();});});
    return;
  }
  const browser = await playwright.chromium.launch({headless: true, executablePath: browserPath, args: ['--mute-audio', '--disable-gpu']});
  try {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1});
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e.message || e)));
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(baseURL) && !r.url().endsWith('favicon.ico')) errors.push('HTTP ' + r.status() + ' ' + r.url()); });
    await page.goto(baseURL + '/?bebaTest=1', {waitUntil: 'domcontentloaded', timeout: 60000});
    await page.waitForFunction(() => !!window.__bebaTest, {timeout: 45000});
    const art = await page.evaluate(async () => { await Beba.ready; return Beba.artStatus(); });
    check('All supplied atlas frames and PNGs loaded', art.ready, art);
    const start = opts => page.evaluate(o => window.__bebaTest.start(o), opts);
    for (const isEvolved of [false, true]) {
      const state = await start({evolved: isEvolved, x: 340, opponentX: 650});
      check((isEvolved ? 'Yeti' : 'Base') + ' height and movement', isEvolved
        ? state.fighters[0].size === 1.65 && state.fighters[0].speed < 5.15 / 2
        : state.fighters[0].size === .86 && state.fighters[0].speed === 5.15, state.fighters[0]);
      await shot(page, isEvolved ? 'yeti-guard-arena' : 'base-guard-arena');
    }
    console.log('Initial browser page loaded; atlas readiness='+art.ready);
    if(process.argv.includes('--layout')){
      for(const isEvolved of [false,true]){await start({evolved:isEvolved,x:260,opponentX:640});const rows=await page.evaluate(({isEvolved})=>{__bebaTest.action('sup');__bebaTest.advance(isEvolved?105:85);return __bebaTest.raw.P.filter(p=>p.kind==='bebaLettering').map(p=>{const f=Beba.resolveFrame('lettering',p.label),h=p.width*f.rect[3]/f.rect[2];return {label:p.label,height:h,top:p.y-h,width:p.width};});},{isEvolved});check('Super lettering fits below HUD '+isEvolved,rows.length===1&&rows.every(r=>r.height<=110.001&&r.top>=89.99),rows);await shot(page,isEvolved?'yeti-super-layout-fixed':'base-super-layout-fixed');}
      result.summary={passed:!failures.length,cases:2,checks:result.checks.length,failures};console.log(JSON.stringify(result.summary));if(failures.length)process.exitCode=1;await context.close();return;
    }
    if(process.argv.includes('--probe')){result.browserErrors=[...new Set(errors)];check('No initial runtime/media errors',errors.length===0,result.browserErrors);result.summary={passed:!failures.length,cases:0,checks:result.checks.length,failures};await context.close();return;}
    if(process.argv.includes('--fix-check')){
      for(const side of [0,1]){
        const row=await page.evaluate(async side=>{const a=__bebaTest;await a.start({side,evolved:true,x:side?740:220,opponentX:side?410:550});a.action('sbuff');let damage=0;for(let i=0;i<120;i++){const s=a.advance(1);damage=Math.max(damage,100-s.fighters[1-side].hp);}return {side,damage,state:a.snapshot()};},side);
        check('Ice ridge hits from side'+side,row.damage>0,{damage:row.damage});console.log('ridge side'+side+' damage='+row.damage.toFixed(2));
      }
      const mobile=await browser.newContext({viewport:{width:860,height:430},screen:{width:860,height:430},deviceScaleFactor:1,hasTouch:true,isMobile:true});
      const mp=await mobile.newPage();await mp.goto(baseURL+'/?bebaPreview=1',{waitUntil:'domcontentloaded'});await mp.waitForFunction(()=>window.__bebaTest?.snapshot().fighters.length===2);await mp.evaluate(()=>__bebaTest.play());await tapPunch(mp);await mp.waitForTimeout(120);const touch=await mp.evaluate(()=>{__bebaTest.pause();return __bebaTest.snapshot();});check('Landscape touch reaches real punch',touch.events.some(e=>e.type==='attack'&&e.move==='punch'),touch.events);await shot(mp,'mobile-landscape-fix');await mobile.close();
      result.summary={passed:!failures.length,cases:2,checks:result.checks.length,failures};console.log(JSON.stringify(result.summary));if(failures.length)process.exitCode=1;await context.close();return;
    }
    const cases = process.argv.includes('--quick') ? ['punch', 'ranged', 'sbuff', 'sup'] : moves;
    for (const side of [0, 1]) for (const isEvolved of [false, true]) for (const move of cases) {
      const row = await page.evaluate(async ({side, isEvolved, move}) => {
        const api = window.__bebaTest;
        const longRange = ['ranged', 'sbuff', 'sup'].includes(move);
        const x = side ? longRange ? 740 : 590 : longRange ? 220 : 370;
        const otherX = side ? longRange ? 410 : 515 : longRange ? 550 : 445;
        await api.start({evolved: isEvolved, side, x, opponentX: otherX});
        const initial = api.action(move);
        let minHP = 100, recoveredAt = null, maxCats = 0, maxDogs = 0, rolled = false, sphere = null;
        const trace = [];
        for (let frame = 0; frame < 300; frame++) {
          const s = api.advance(1), f = s.fighters[side], target = s.fighters[1 - side];
          minHP = Math.min(minHP, target.hp); rolled ||= target.rolled;
          maxCats = Math.max(maxCats, s.projectiles.filter(p => p.kind === 'bebaCat').length);
          maxDogs = Math.max(maxDogs, s.projectiles.filter(p => p.kind === 'bebaAmstaff').length);
          sphere ||= s.projectiles.find(p => p.kind === 'bebaSnowball');
          if (recoveredAt === null && !f.attack && f.onGround && !f.stun && ['idle', 'crouch'].includes(f.state)) recoveredAt = frame;
          if (frame % 25 === 0) trace.push({frame, hp: target.hp, state: target.state, attack: f.attack?.type, projectiles: s.projectiles.map(p => p.kind)});
          if (s.phase !== 'fight') break;
        }
        const final = api.snapshot();
        return {side, form: isEvolved ? 'evolved' : 'base', move, initial: initial.fighters[side].attack?.type,
          damage: 100 - minHP, recoveredAt, maxCats, maxDogs, rolled, sphere, events: final.events, trace,
          final: {actor: final.fighters[side], target: final.fighters[1 - side], phase: final.phase}};
      }, {side, isEvolved, move});
      result.moves.push(row);
      check(`${row.form} side${side} ${move}: starts, damages, recovers`, row.initial === move && row.damage > 0 && row.recoveredAt !== null, {initial: row.initial, damage: row.damage, recoveredAt: row.recoveredAt});
      if (!isEvolved && move === 'ranged') check('Exactly two cats side' + side, row.maxCats === 2 && row.events.some(e => e.type === 'summon' && e.animal === 'cat' && e.count === 2), {count: row.maxCats});
      if (!isEvolved && move === 'sbuff') check('Exactly two Amstaff side' + side, row.maxDogs === 2 && row.events.some(e => e.type === 'summon' && e.animal === 'amstaff' && e.count === 2), {count: row.maxDogs});
      if (isEvolved && move === 'sup') check('Rolling near-screen snowball side' + side, row.sphere?.diameter === 540 * .88 && row.rolled, {diameter: row.sphere?.diameter, rolled: row.rolled});
      console.log(`${row.form} side${side} ${move}: damage=${row.damage.toFixed(2)} recovery=${row.recoveredAt} initial=${row.initial}`);
    }
    if(cases.includes('air')) for(const side of [0,1]){
      const a=result.moves.find(r=>r.side===side&&r.form==='base'&&r.move==='air'),b=result.moves.find(r=>r.side===side&&r.form==='evolved'&&r.move==='air');
      check('Yeti air recovery is slower side'+side,b.recoveredAt>a.recoveredAt,{base:a.recoveredAt,yeti:b.recoveredAt});
    }
    const landing=await page.evaluate(async()=>{const a=__bebaTest;await a.start({evolved:true,x:300,opponentX:650});a.action('air');let state;for(let i=0;i<110;i++){state=a.advance(1);if(state.fighters[0].onGround&&state.fighters[0].stun>0)break;}const lag=state.fighters[0].stun;const blocked=a.action('punch');a.advance(lag+2);const allowed=a.action('punch');return {lag,blocked:blocked.fighters[0].attack,allowed:allowed.fighters[0].attack};});
    check('Heavy landing blocks inputs until real recovery ends',landing.lag===18&&!landing.blocked&&landing.allowed?.type==='punch',landing);
    const evolution = await page.evaluate(async () => {
      const api = window.__bebaTest;
      await api.start({x: 340, opponentX: 650, meter: 99});
      const blocked = api.action('evolve');
      api.setMeter(100);
      const evolved = api.action('evolve');
      api.advance(35);
      const reset = api.reset();
      return {blocked, evolved, reset};
    });
    check('Evolution requires full meter and remains distinct from super', evolution.blocked.fighters[0].form === 1 && evolution.evolved.fighters[0].form === 2 && evolution.evolved.fighters[0].meter === 0 && evolution.evolved.projectiles.length === 0, {blockedForm: evolution.blocked.fighters[0].form, evolvedForm: evolution.evolved.fighters[0].form, meter: evolution.evolved.fighters[0].meter});
    check('Round reset restores base form', evolution.reset.fighters[0].form === 1 && evolution.reset.fighters[0].size === .86, evolution.reset.fighters[0]);
    const cooldown = await page.evaluate(async () => {
      const api = window.__bebaTest;
      await api.start({x: 220, opponentX: 600});
      api.action('sbuff'); api.advance(135);
      const wait = api.snapshot();
      const blocked = api.action('sbuff');
      api.advance(370); api.action('sbuff');
      return {wait, blocked, after: api.snapshot()};
    });
    check('Special cooldown blocks reuse then recharges', cooldown.wait.fighters[0].specialStatus > 0 && !cooldown.blocked.fighters[0].attack && cooldown.after.fighters[0].attack?.type === 'sbuff', {waiting: cooldown.wait.fighters[0].specialStatus, blocked: cooldown.blocked.fighters[0].attack, after: cooldown.after.fighters[0].attack});
    const guard = await page.evaluate(async () => {
      const api = window.__bebaTest, rows = [];
      for (const side of [0, 1]) for (const low of [false, true]) {
        await api.start({side, x: side ? 590 : 370, opponentX: side ? 515 : 445});
        api.action('sweep');
        for (let i = 0; i < 80; i++) api.advance(1, {}, {back: true, down: low});
        rows.push({side, low, damage: 100 - api.snapshot().fighters[1 - side].hp});
      }
      return rows;
    });
    check('Mirrored crouching guard protects against sweep', guard.every(r => r.low ? r.damage < 2 : r.damage >= 7), guard);
    const saved = await page.evaluate(async () => { await __bebaTest.start({evolved: true}); __bebaTest.saveRoster(); return __bebaTest.snapshot(); });
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => !!window.__bebaTest);
    const restored = await start({x: 350, opponentX: 650});
    check('Saved roster survives reload with base stats and one BEBA', saved.roster.filter(r => r.key === 'beba').length === 1 && restored.roster.filter(r => r.key === 'beba').length === 1 && restored.fighters[0].form === 1 && restored.fighters[0].speed === 5.15, restored.fighters[0]);
    for (const isEvolved of [false, true]) for (const [move, frames] of [['ranged', 37], ['sbuff', 45], ['sup', isEvolved ? 118 : 76]]) {
      await start({evolved: isEvolved, x: 260, opponentX: 640});
      await page.evaluate(({move, frames}) => { __bebaTest.action(move); __bebaTest.advance(frames); }, {move, frames});
      await shot(page, `${isEvolved ? 'yeti' : 'base'}-${move}-arena`);
    }
    for (const isEvolved of [false, true]) {
      await start({evolved: isEvolved, x: 340, opponentX: 650});
      for (const pose of ['punch', 'hit', 'down', 'win']) { await page.evaluate(p => __bebaTest.setPose(p), pose); await shot(page, `${isEvolved ? 'yeti' : 'base'}-${pose}-arena`); }
    }
    const mobile = await browser.newContext({viewport: {width: 860, height: 430}, screen: {width: 860, height: 430}, deviceScaleFactor: 1, hasTouch: true, isMobile: true});
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(baseURL + '/?bebaPreview=1', {waitUntil: 'domcontentloaded'});
    await mobilePage.waitForFunction(() => window.__bebaTest?.snapshot().fighters.length === 2);
    await mobilePage.evaluate(() => { __bebaTest.play(); });
    const button = mobilePage.locator('#pad .acts button[data-k="p"]');
    check('Touch attack button is visible', await button.isVisible(), null);
    await tapPunch(mobilePage);
    await mobilePage.waitForTimeout(120);
    await mobilePage.evaluate(() => __bebaTest.pause());
    const touch = await mobilePage.evaluate(() => __bebaTest.snapshot());
    check('Touch tap reaches real BEBA attack path', touch.events.some(e => e.type === 'attack' && e.move === 'punch'), touch.events);
    await shot(mobilePage, 'mobile-base-arena');
    result.browserErrors = [...new Set(errors)];
    check('No runtime or local media errors', errors.length === 0, result.browserErrors);

    const currentSource=await fs.readFile(path.join(root,'index.html'),'utf8');
    check('Production has relative media and no debug bridge',!currentSource.includes('__bebaTest')&&!currentSource.includes('beba-review.html')&&currentSource.includes('img/beba.js'),null);
    await page.evaluate(()=>__bebaTest.seedExistingProfile());
    await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__bebaTest);const existing=await start({});
    check('Existing profile keeps BEBO Matricola Gianconi and adds one BEBA',existing.roster.filter(r=>r.key==='beba').length===1&&['bebo','ermatricola','gianconi'].every(k=>existing.roster.some(r=>r.key===k))&&await page.evaluate(()=>localStorage.getItem('beba-profile-sentinel')==='keep'),null);
    await page.evaluate(()=>__bebaTest.selection());await page.waitForTimeout(100);await page.screenshot({path:path.join(out,'selection-bust.png')});
    check('Selection has a painted name and framed bust',await page.evaluate(()=>{const b=document.querySelector('#roster button[aria-label="BEBA"]');return !!b?.querySelector('canvas.beba-name[data-painted="1"]')&&b?.querySelector('canvas.pbust')?.dataset.framed==='bust';}),null);
    await page.evaluate(()=>__bebaTest.profile());await page.waitForTimeout(100);await page.screenshot({path:path.join(out,'profile-lettering.png')});
    await page.evaluate(()=>{document.querySelector('#m-sala').click();});await page.locator('#salaPick button[aria-label="BEBA"]').click();await page.waitForTimeout(250);await page.screenshot({path:path.join(out,'trophy-fullbody.png')});
    check('Trophy heading uses supplied lettering',await page.locator('.salaInfo h3 canvas.beba-name[data-painted="1"]').count()===1,null);
    await page.locator('#salaX').click();await start({evolved:true,opponent:'gianconi',opponentEvolved:true,x:290,opponentX:680});await shot(page,'yeti-vs-gianconi');
    const comparison=await page.evaluate(()=>__bebaTest.snapshot());check('Yeti scale matches authentic Colosso Gianconi',Math.abs(comparison.fighters[0].size/comparison.fighters[1].size-1)<.03,comparison.fighters.map(f=>({key:f.key,size:f.size,speed:f.speed,hurt:f.hurt})));
    await start({x:300,opponentX:650});await page.evaluate(()=>__bebaTest.versus());await shot(page,'versus-lettering');

    result.summary = {passed: !failures.length, cases: result.moves.length, checks: result.checks.length, failures};
    await mobile.close(); await context.close();
  } catch (error) {
    result.fatal = String(error.stack || error); failures.push(result.fatal); result.summary = {passed: false, failures};
  } finally { await browser.close(); if(serverChild)serverChild.kill(); const report=process.argv.includes('--layout')?'layout-results.json':process.argv.includes('--fix-check')?'fix-check-results.json':process.argv.includes('--probe')?'probe-results.json':'smoke-results.json'; await fs.writeFile(path.join(out, report), JSON.stringify(result, null, 2)); }
  console.log(JSON.stringify(result.summary, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
