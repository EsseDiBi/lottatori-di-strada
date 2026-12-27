'use strict';
// Exercise the public selection UI and inspect the image actually painted on each podium.
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
let chromium;
try { ({chromium} = require('playwright')); }
catch { ({chromium} = require('C:/Users/ssoar/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')); }
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'prove', 'beba-selection');
let baseURL = process.env.BEBA_URL;
const report = {environment: 'Chrome desktop and mobile landscape emulation; no physical phone', checks: [], errors: [], screenshots: []};
let server, browser;
function check(name, ok, details) {
  report.checks.push({name, ok: !!ok, details});
  assert(ok, name + ': ' + JSON.stringify(details));
}
async function main() {
  await fs.mkdir(out, {recursive: true});
  if (!baseURL) {
    const mime = {'.html':'text/html;charset=utf-8','.js':'application/javascript','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.css':'text/css'};
    server = http.createServer(async (req, res) => {
      try {
        const u = new URL(req.url, 'http://127.0.0.1');
        const file = path.resolve(root, '.' + decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        const data = await fs.readFile(file);
        res.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Content-Length': data.length}); res.end(data);
      } catch { res.writeHead(404).end(); }
    }).listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    baseURL = 'http://127.0.0.1:' + server.address().port;
  }
  browser = await chromium.launch({headless: true, executablePath: process.env.BEBA_CHROMIUM || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--mute-audio', '--disable-gpu']});
  for (const mobile of [false, true]) {
    const context = await browser.newContext({viewport: mobile ? {width: 844, height: 390} : {width: 1280, height: 900}, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile, serviceWorkers: 'block'});
    await context.addInitScript(() => {
      window.__bebaPodiumDraws = [];
      const original = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
        if (this.canvas.classList?.contains('bigsel') && source instanceof HTMLImageElement && source.src.includes('/img/beba/base-guard.png') && args.length === 8) {
          const [sx, sy, sw, sh, dx, dy, dw, dh] = args, m = this.getTransform();
          const corners = [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]].map(([x,y]) => ({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}));
          window.__bebaPodiumDraws.push({side: [...document.querySelectorAll('canvas.bigsel')].indexOf(this.canvas), src: source.src, rect: [sx,sy,sw,sh], facing: Math.sign(m.a), top: Math.min(...corners.map(p=>p.y)), bottom: Math.max(...corners.map(p=>p.y)), left: Math.min(...corners.map(p=>p.x)), right: Math.max(...corners.map(p=>p.x))});
          if (window.__bebaPodiumDraws.length > 100) window.__bebaPodiumDraws.shift();
        }
        return original.call(this, source, ...args);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(String(error)));
    page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(baseURL) && !response.url().endsWith('favicon.ico')) report.errors.push('HTTP ' + response.status() + ' ' + response.url()); });
    for (const legacy of [false, true]) {
      const label = (mobile ? 'mobile' : 'desktop') + '-' + (legacy ? 'existing' : 'new');
      await page.goto(baseURL + '/', {waitUntil: 'load', timeout: 90000});
      await page.waitForSelector('#scrTitle:not([hidden])');
      check(label + ' public HTML has no debug bridge', await page.evaluate(() => !window.__bebaTest));
      if (legacy) {
        await page.evaluate(() => {
          const roster = JSON.parse(localStorage.getItem('rissa-in-aula-v10'));
          localStorage.setItem('rissa-in-aula-v10', JSON.stringify(roster.filter(row => row.spriteKey !== 'beba')));
          localStorage.setItem('beba-selection-existing-progress', 'retain');
          localStorage.setItem('lds-stat', JSON.stringify({v:1,f:{max:{m:7,w:4,l:3,rw:5,rl:4,ko:4,perf:0,sec:100,tr:30,sf:0,best:0,tor:0,torN:0,torH:0,pul:0,strip:0,vs:{}}},extra:0}));
        });
        await page.reload({waitUntil: 'load', timeout: 90000});
        await page.waitForSelector('#scrTitle:not([hidden])');
        const progress = await page.evaluate(() => ({sentinel: localStorage.getItem('beba-selection-existing-progress'), matches: JSON.parse(localStorage.getItem('lds-stat')).f.max.m, beba: JSON.parse(localStorage.getItem('rissa-in-aula-v10')).filter(row => row.spriteKey === 'beba').length}));
        check(label + ' migration keeps progress and adds one BEBA', progress.sentinel === 'retain' && progress.matches === 7 && progress.beba === 1, progress);
      }
      await page.locator('#titleStage').click();
      await page.locator('label[for="m-2p"]').click();
      await page.locator('#nextBtn').click();
      const beba = page.locator('#roster button[aria-label="BEBA"]');
      await beba.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#roster button[aria-label="BEBA"] canvas.pbust')?.dataset.framed === 'bust');
      await page.evaluate(() => { window.__bebaPodiumDraws = []; });
      await beba.click();
      await page.waitForFunction(() => window.__bebaPodiumDraws.some(row => row.side === 0));
      await verifyPodium(page, label, 0);
      // Selecting again uses the normal G2 turn, so both facing directions are exercised.
      await page.evaluate(() => { window.__bebaPodiumDraws = []; });
      await beba.click();
      await page.waitForFunction(() => window.__bebaPodiumDraws.some(row => row.side === 1));
      await verifyPodium(page, label, 1);
      const bust = await beba.locator('canvas.pbust').evaluate(canvas => ({framed: canvas.dataset.framed, width: canvas.width, height: canvas.height, opaque: [...canvas.getContext('2d').getImageData(0,0,96,96).data].filter((v,i)=>i%4===3&&v>40).length}));
      check(label + ' card remains a painted bust', bust.framed === 'bust' && bust.width === 96 && bust.height === 96 && bust.opaque > 1500, bust);
      console.log(label + ': both podiums full body; card remains bust');
    }
    await context.close();
  }
  check('No runtime or missing-media errors', report.errors.length === 0, report.errors);
}
async function verifyPodium(page, label, side) {
  const row = await page.evaluate(side => window.__bebaPodiumDraws.filter(row => row.side === side).at(-1), side);
  check(label + ' G' + (side + 1) + ' complete guard with feet on podium', row.rect[2] > 750 && row.rect[3] > 1400 && row.rect[3]/row.rect[2] > 1.7 && row.top > 75 && row.bottom > 274 && row.bottom < 300 && row.left > 0 && row.right < 260 && row.facing === (side ? -1 : 1), row);
  const file = path.join(out, label + '-g' + (side + 1) + '.png');
  await page.screenshot({path: file}); report.screenshots.push(path.relative(root, file).replaceAll('\\', '/'));
}
main().catch(error => {report.failure = String(error.stack || error); process.exitCode = 1;})
  .finally(async () => {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    report.ok = !report.failure && report.checks.every(row => row.ok);
    await fs.writeFile(path.join(out, 'selection.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ok: report.ok, checks: report.checks.length, errors: report.errors, failure: report.failure}));
  });
