const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');

const repo = path.resolve(process.env.BALANCE_REPO || process.cwd());
const key = process.env.BALANCE_KEY || 'cafoni';
const repeats = Number(process.env.BALANCE_REPEATS || 4);
const seedOffset = Number(process.env.BALANCE_SEED_OFFSET || 0);
const factorByGroup = JSON.parse(process.env.BALANCE_FACTORS || '{}');
const workers = Number(process.env.BALANCE_WORKERS || 4);
const unlock = process.env.BALANCE_UNLOCK !== '0';
const formMode = process.env.BALANCE_FORM_MODE || 'same';
const multMode = process.env.BALANCE_MULT_MODE || 'tara';
const selectedGroups = process.env.BALANCE_GROUPS?.split(',');
const resultPath = process.env.BALANCE_OUT || path.resolve('prove/cafoni/balance.json');

const runner = raw => {
  const match = 'requestAnimationFrame(loop);\n})();\n</script>';
  assert.equal(raw.split(match).length, 2, 'Expected one game bootstrap');
  const patched = raw.replace(
    "i1=readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);",
    "i1=G.cpuVsCpu?aiInput(G.f1,G.f2):readInput(0); i2=G.mode==='cpu'?aiInput(G.f2,G.f1):readInput(1);"
  );
  assert.notEqual(patched, raw, 'Expected recognizable engine input line');
  return patched.replace(match, `
  // Audio and background painting do not feed gameplay.
  ac = () => null;
  buildBg = () => {};
  window.balanceTest = {
    preload: () => {
      const names = Object.values(FORME_T).filter(v => v.startsWith('img:')).map(v => v.slice(4));
      for (const name of names) if (window.FORME_LOAD && name !== 'motomoto_agente') window.FORME_LOAD(name);
      return names;
    },
    ready: () => {
      for (const [key, value] of Object.entries(FORME_T)) {
        if (value.startsWith('img:')) formePack(value.slice(4),key);
      }
    },
    roster: () => ROSTER.map((r, index) => ({ index, name: r.name, key: r.mk || r.spriteKey, spriteKey: r.spriteKey })),
    factors: key => ({
      tara: TARA[key] || 1,
      RIQ: Object.fromEntries(['easy','normal','hard'].flatMap(diff => [
        [diff + ':base', RIQ.b[diff][key] || 1],
        [diff + ':evolved', RIQ.e[diff][key] || 1],
      ])),
    }),
    fight: ({target, opponent, side, diff, evolved, factor, seed, formMode, multMode}) => {
      window.setBalanceSeed(seed);
      muted = true;
      scr = 'fight';
      sel.mode = 'cpu';
      sel.diff = diff;
      const defs = side === 0 ? [ROSTER[target],ROSTER[opponent]] : [ROSTER[opponent],ROSTER[target]];
      if (multMode === 'tara') {
        defs[side] = Object.assign(Object.create(defs[side]), {dmgMul: (defs[side].dmgMul || 1) * factor});
      }
      const targetKey = defs[side].spriteKey;
      const scale = (evolved ? RIQ.e : RIQ.b)[diff];
      const savedScale = scale[targetKey];
      if (multMode === 'riq') scale[targetKey] = (savedScale || 1) * factor;
      G = {
        mode: 'cpu', diff, cpuVsCpu: true, stage: 'aula', d1: defs[0], d2: defs[1],
        round: 1, wins: [0,0], meters: [0,0], hitstop: 0, superFreeze: 0, slow: 0,
        shake: 0, excite: 0, banner: null, paused: false, phase: 'fight', phaseT: 0, frame: 0,
      };
      resetRound();
      G.f1.cpu = G.f2.cpu = true;
      const participants = [G.f1, G.f2];
      if (evolved) {
        for (const [i, f] of participants.entries()) {
          if (i !== side && formMode === 'target') continue;
          if (!formeCan(f)) continue;
          if (!formeUp(f)) throw Error('Could not evolve ' + f.def.name);
        }
        if (!participants[side].def.lv) throw Error('Target missing evolution');
      }
      // Freeze the tested starting forms. Evolution mechanics are exercised
      // separately by the interactive smoke check.
      for (const f of participants) if (f.def.lv) f.def.lvVite = Infinity;
      G.hitstop = G.shake = 0;
      G.phase = 'fight';
      const originalCanEvolve = formeCan;
      formeCan = () => false;
      let ticks = 0;
      try {
        while (G.phase === 'fight' && ticks < 15000) {
          ticks++;
          step();
        }
      } finally {
        formeCan = originalCanEvolve;
        if (multMode === 'riq') {
          if (savedScale === undefined) delete scale[targetKey];
          else scale[targetKey] = savedScale;
        }
      }
      if (G.phase === 'fight') throw Error('Fight exceeded 15000 engine ticks');
      return {
        score: G.winner === -1 ? 0.5 : Number(G.winner === side),
        side, diff, evolved, seed, opponent: ROSTER[opponent].name, ticks,
        result: G.timer > 0 ? 'ko' : 'time',
        health: [G.f1.hp, G.f2.hp], levels: participants.map(f => f.def.lv || 0),
      };
    },
  };
})();
</script>`);
};

async function main() {
  const browser = await chromium.launch({executablePath: process.env.BALANCE_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage']});
  const htmlSource = await fs.readFile(path.join(repo,'index.html'),'utf8');
  const html = runner(htmlSource.replace(/\r\n/g,'\n'));
  const fingerprint = { 'index.html': createHash('sha256').update(htmlSource).digest('hex') };
  for (const file of ['img/cafoni.js']) {
    fingerprint[file] = createHash('sha256').update(await fs.readFile(path.join(repo,file))).digest('hex');
  }
  const cache = new Map();
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.join(repo, decodeURIComponent(new URL(req.url,'http://localhost').pathname));
      if(file === path.join(repo,'index.html')) {
        res.setHeader('content-type','text/html');
        res.setHeader('content-security-policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' data:; style-src 'self' 'unsafe-inline' data:");
        res.end(html);
      } else if (file.startsWith(repo + path.sep)) {
        const types = {'.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css'};
        res.setHeader('content-type',types[path.extname(file)] || 'application/octet-stream');
        if (!cache.has(file)) cache.set(file, fs.readFile(file));
        res.end(await cache.get(file));
      } else {
        res.writeHead(204).end();
      }
    } catch { res.writeHead(404).end(); }
  }).listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const port = server.address().port;
  const pages = [];
  try {
    await Promise.all(Array.from({length: workers}, async () => {
      const ctx = await browser.newContext({serviceWorkers:'block'});
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(unlock => {
        if (unlock) {
          const keys = ['lds-marougesost','lds-maxbiondo','lds-mecha','lds-evil','lds-poseidone','lds-criceto','lds-drste','lds-dracula','lds-frankenstein','lds-uomopesce','lds-zetascheletro','lds-mummia','lds-fantasma'];
          keys.forEach(key => localStorage.setItem(key,'1'));
        }
        window.AudioContext = window.webkitAudioContext = undefined;
        let state = 0x5EED;
        window.setBalanceSeed = x => {state = x >>> 0;};
        Math.random = () => {
          state = (state + 0x6D2B79F5) >>> 0;
          let n = Math.imul(state ^ state >>> 15,state | 1);
          n ^= n + Math.imul(n ^ n >>> 7,n | 61);
          return ((n ^ n >>> 14) >>> 0) / 4294967296;
        };
        requestAnimationFrame = () => 0;
      }, unlock);
      await page.goto(`http://127.0.0.1:${port}/index.html`, {waitUntil:'load',timeout:90000});
      if (errors.length) throw Error(errors.join('\n'));
      await page.waitForFunction('window.balanceTest',null,{timeout:10000,polling:50});
      await page.evaluate(async () => {
        const names = balanceTest.preload();
        await Promise.all([...document.scripts].filter(s => names.some(n => s.src.includes('forme_' + n + '.js'))).map(s =>
          new Promise(resolve => {
            if (window.FORME_IMG && names.some(n => window.FORME_IMG[n] && s.src.includes('forme_' + n + '.js'))) return resolve();
            s.addEventListener('load',resolve,{once:true});
            s.addEventListener('error',resolve,{once:true});
            setTimeout(resolve,3000);
          })
        ));
        balanceTest.ready();
      });
      pages.push(page);
    }));
    const roster = await pages[0].evaluate(() => balanceTest.roster());
    const target = roster.find(r => r.key === key);
    assert(target, 'Missing roster key ' + key);
    const opponents = roster.filter(r => r.key && r.key !== 'pm' && r.key !== key);
    const factors = await pages[0].evaluate(k => balanceTest.factors(k), key);
    const seeds = Array.from({length:repeats}, (_, i) => (0x4D4F544F + Math.imul(i+1+seedOffset,0x9E3779B9)) >>> 0);
    const tasks = [];
    for (const diff of ['easy','normal','hard']) for (const evolved of [false,true]) {
      const group = diff + ':' + (evolved ? 'evolved' : 'base');
      if (selectedGroups && !selectedGroups.includes(group)) continue;
      const factor = factorByGroup[group] ?? factorByGroup.all ?? 1;
      for (const opponent of opponents) for (const seed of seeds) for(const side of [0,1]) {
        tasks.push({
          target:target.index, opponent:opponent.index, side, diff, evolved, factor,
          seed: (seed + Math.imul(opponent.index + 1,0x1000193)) >>> 0, formMode, multMode,
        });
      }
    }
    const results = [];
    await Promise.all(pages.map(async page => {
      for (let count = 0; ; count += 1) {
          const batch = tasks.splice(0, 20);
          if (!batch.length) return;
          const got = await page.evaluate(batch => batch.map(opts => balanceTest.fight(opts)), batch);
          results.push(...got);
          if (count % 3 === 0) {
            const estimates = {};
            for (const r of results) {
              const group = r.diff + ':' + (r.evolved ? 'evolved' : 'base');
              const estimate = estimates[group] ||= {n:0, score:0};
              estimate.n++;
              estimate.score += r.score;
            }
            console.error(`${results.length} fights, ${tasks.length} pending`,
              Object.entries(estimates).map(([k,g]) => `${k}=${(100*g.score/g.n).toFixed(2)}%(${g.n})`).join(' '));
          }
      }
    }));
    const groups = {};
    for (const r of results) {
      const group = r.diff + ':' + (r.evolved ? 'evolved' : 'base');
      const g = groups[group] ||= {n:0, wins:0, draws:0, losses:0, timeouts:0, score:0, sides:[{n:0,score:0},{n:0,score:0}]};
      g.n++;
      g.wins += Number(r.score === 1);
      g.draws += Number(r.score === 0.5);
      g.losses += Number(r.score === 0);
      g.timeouts += Number(r.result === 'time');
      g.score += r.score;
      g.sides[r.side].n++;
      g.sides[r.side].score += r.score;
    }
    const n = results.length;
    const overall = {
      n,
      wins: results.filter(r => r.score === 1).length,
      losses: results.filter(r => r.score === 0).length,
      draws: results.filter(r => r.score === 0.5).length,
      rate: results.reduce((sum,r) => sum + r.score,0) / n,
    };
    for (const g of Object.values(groups)) {
      g.rate = g.score / g.n;
      for (const s of g.sides) s.rate = s.score / s.n;
    }
    const summary = {target, opponents, repeats, seedOffset, seeds, formMode, multMode, unlock, fingerprint, factors, factorByGroup, overall, groups};
    console.log(JSON.stringify({...summary, opponents:opponents.map(r=>r.key)},null,2));
    await fs.writeFile(resultPath, JSON.stringify({...summary, results},null,2) + '\n');
  } finally { server.close(); await browser.close(); }
}

main().catch(e => { console.error(e); process.exitCode = 1; });


