(function (root) {
  'use strict';

  const key = 'beba', form = 'beba_yeti', arena = 'himalaya';
  const stats = {forza: 5, resistenza: 5, velocita: 8, agilita: 6};
  const moves = {ranged: 'bebaCats', sp: 'sbuff', rName: 'Gattuso e compagno',
    sName: 'Amstaff in coppia', uName: 'Cambio turno', supName: 'Respira e spingi!'};
  const preset = {base: 'BEBA', spriteKey: key, group: 'Vicenza', kind: 'hoodie', size: .86,
    suit: '#f5f1eb', top: '#f5f1eb', legs: '#bd3345', shoes: '#c6c7cb', skin: '#e8b391',
    hair: '#d3b975', accent: '#7fcbe4', longHair: true, lashes: true,
    proj: moves.ranged, special: moves.sName, superName: moves.supName,
    bio: 'Vicentina, ostetrica, viaggiatrice e amante della montagna e dei gatti. Amica di Nicozago, Carolluz, Marghera e Tonio, fidanzata di BEBO. Rapida sul sentiero e in reparto; da donna delle nevi diventa una yeti bionda, enorme, forte e lenta.'};
  const neutralNames = ['idle2', 'walk1', 'walk2', 'crouch', 'block', 'lowblock', 'jump', 'hit', 'stun', 'down', 'rise', 'win'];
  const combatNames = ['punch', 'kick', 'cpunch', 'sweep', 'air', 'grab', 'uppercut', 'ranged', 'special', 'super', 'charge', 'evolve'];
  const transitionNames = ['idle1', 'walkOpp', 'punchPrep', 'punchRecovery', 'kickPrep', 'kickRecovery', 'grabPrep', 'grabRecovery', 'rangedPrep', 'specialPrep', 'superPrep', 'landRecovery'];
  const companionNames = ['catTabby1', 'catTabby2', 'catCream1', 'catCream2', 'amstaffGrey1', 'amstaffGrey2', 'amstaffTan1', 'amstaffTan2'];
  const effectNames = ['breath-wave', 'pillow', 'snow-clod', 'ice-ridge', 'snowball', 'impact', 'snow-impact', 'speed-trail', 'snow-trail', 'evolve-aura', 'breath-rings', 'paw-flash'];
  const letteringNames = ['name', 'cats', 'amstaff', 'ice', 'breath', 'avalanche', 'upper-base', 'upper-yeti'];
  const attackPose = {punch: 'punch', kick: 'kick', cpunch: 'cpunch', sweep: 'sweep', air: 'air', throw: 'grab', rise: 'uppercut', ranged: 'ranged', sbuff: 'special', sup: 'super'};
  const titles = {
    base: {punch: 'Pugno di fine turno', kick: 'Passo sul sentiero', cpunch: 'Pugno basso', sweep: 'Cambio appoggio', air: 'Salto del rifugio', throw: 'Posizione guidata', rise: 'Cambio turno', ranged: 'Gattuso e compagno', sbuff: 'Amstaff in coppia', sup: 'Respira e spingi!'},
    evolved: {punch: 'Pugno del rifugio', kick: 'Scarpone della vetta', cpunch: 'Pugno del nevaio', sweep: 'Spazzata del ghiacciaio', air: 'Salto della cornice', throw: 'Ribaltone del crepaccio', rise: 'Cima innevata', ranged: 'Zolla di neve', sbuff: 'Cresta di ghiaccio', sup: 'Valanga vicentina'}
  };
  const art = new Map(), events = [];
  let manifest = null, loadError = null, sequence = 0;
  const evolved = f => (f.def || f).lv >= 2;
  const own = f => f && f.def && f.def.spriteKey === key;
  const active = a => a.f > a.m.s && a.f <= a.m.s + a.m.a;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const url = path => path.startsWith('/') ? path : 'img/beba/' + path;

  function image(path) {
    const source = url(path);
    if (!art.has(source)) {
      const im = new root.Image();
      im.src = source;
      art.set(source, im);
    }
    return art.get(source);
  }
  function defaultFrame(atlas, index, columns, rows, referenceHeight) {
    const a = manifest && manifest.atlases && manifest.atlases[atlas];
    if (!a) return null;
    const im = image(a.src || a.file || ('atlases/' + atlas + '.png'));
    const w = a.width || im.naturalWidth, h = a.height || im.naturalHeight;
    if (!w || !h) return null;
    const cw = w / columns, ch = h / rows;
    return {atlas, rect: [index % columns * cw, Math.floor(index / columns) * ch, cw, ch], pivot: [cw / 2, ch * .96], referenceHeight: referenceHeight || ch * .9};
  }
  function resolveFrame(section, name, which) {
    let record;
    if (section === 'forms') record = manifest?.forms?.[which]?.[name];
    else record = manifest?.[section]?.[name];
    if (!record && manifest?.frames) record = manifest.frames[(which ? which + '.' : section + '.') + name];
    if (record) return record;
    if (section === 'forms') {
      const i = neutralNames.indexOf(name), j = combatNames.indexOf(name), prefix = which === 'evolved' ? 'yeti-' : 'base-';
      if (i >= 0) return defaultFrame(prefix + 'neutral', i, 4, 3);
      if (j >= 0) return defaultFrame(prefix + 'combat', j, 4, 3);
    }
    if (section === 'companions') return defaultFrame('companions', companionNames.indexOf(name), 4, 2);
    if (section === 'effects') return defaultFrame('effects', effectNames.indexOf(name), 4, 3);
    return null;
  }
  function frameImage(record) {
    if (!record) return null;
    const a = manifest?.atlases?.[record.atlas];
    const path = record.src || record.file || a?.src || a?.file;
    if (!path) return null;
    const im = image(path);
    return im.complete && im.naturalWidth ? im : null;
  }
  function drawFrame(g, record, x, bottom, scale, facing = 1, opacity = 1, rotation = 0) {
    const im = frameImage(record);
    if (!im || !record.rect || record.rect.length !== 4) return false;
    const [sx, sy, sw, sh] = record.rect;
    const pivot = record.pivot || [sw / 2, sh];
    g.save();
    g.imageSmoothingEnabled = false;
    g.globalAlpha *= opacity;
    g.translate(x, bottom);
    g.scale(facing, 1);
    if (rotation) g.rotate(rotation);
    g.drawImage(im, sx, sy, sw, sh, -pivot[0] * scale, -pivot[1] * scale, sw * scale, sh * scale);
    g.restore();
    return true;
  }
  function effect(g, name, x, bottom, width, height, facing = 1, opacity = 1, rotation = 0) {
    const frame = resolveFrame('effects', name), im = frameImage(frame);
    if (!im) return false;
    const [sx, sy, sw, sh] = frame.rect;
    g.save();
    g.imageSmoothingEnabled = false;
    g.globalAlpha *= opacity;
    g.translate(x, bottom);
    g.scale(facing, 1);
    if (rotation) g.rotate(rotation);
    g.drawImage(im, sx, sy, sw, sh, -width / 2, -height, width, height);
    g.restore();
    return true;
  }
  function record(type, details) {
    events.push({seq: ++sequence, type, ...details});
    if (events.length > 300) events.splice(0, events.length - 300);
  }
  function drawLettering(g, name, x, baseline, width, opacity = 1) {
    const frame = resolveFrame('lettering', name), im = frameImage(frame);
    if (!im || !frame.rect) return 0;
    const [sx, sy, sw, sh] = frame.rect, height = width * sh / sw;
    g.save(); g.imageSmoothingEnabled = false; g.globalAlpha *= opacity;
    g.drawImage(im, sx, sy, sw, sh, x - width / 2, baseline - height, width, height);
    g.restore(); return width;
  }
  function drawName(g, {x, baseline, height, right = false, center = false}) {
    const frame = resolveFrame('lettering', 'name');
    if (!frame) return 0;
    const width = height * frame.rect[2] / frame.rect[3];
    return drawLettering(g, 'name', center ? x : right ? x - width / 2 : x + width / 2, baseline, width);
  }
  function paintNames() {
    if (!root.document) return;
    for (const canvas of root.document.querySelectorAll('canvas.beba-name')) {
      if (canvas.dataset.painted) continue;
      const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height);
      if (drawName(g, {x: canvas.width / 2, baseline: canvas.height * .95, height: canvas.height * .9, center: true})) canvas.dataset.painted = '1';
    }
  }
  function cue(P, f, label, y, width = 300) {
    const frame = resolveFrame('lettering', label), ratio = frame ? frame.rect[3] / frame.rect[2] : .5;
    width = Math.min(width, 110 / ratio);
    push(P, f, 'bebaLettering', {label, x: clamp(f.x, width / 2 + 8, 960 - width / 2 - 8), y: Math.max(y, 90 + width * ratio), width, noHit: true, life: 52});
  }
  function normalize(d) {
    if (d.lv >= 2) return evolve(d);
    Object.assign(d, {size: .86, speed: 5.15, jumpV: -17, quick: 1,
      rangedKind: 'bebaCats', proj: 'bebaCats', rangedName: moves.rName, spType: 'sbuff',
      spName: moves.sName, special: moves.sName, upName: moves.uName, superName: moves.supName});
    return d;
  }
  function evolve(d) {
    Object.assign(d, {size: 1.65, speed: 2.30, jumpV: -12.4, quick: -1,
      dmgMul: 1.38, defMul: .82, rangedKind: 'bebaSnow', proj: 'bebaSnow', rangedName: 'Zolla di neve',
      spType: 'sbuff', spName: 'Cresta di ghiaccio', special: 'Cresta di ghiaccio',
      upName: 'Cima innevata', superName: 'Valanga vicentina', accent: '#b8e3f0', lvCol: '#b8e3f0'});
    return d;
  }
  function pack(isEvolved) {
    const src = 'img/beba/' + (isEvolved ? 'evolved-guard-v2.png' : 'base-guard.png');
    // The engine uses these only for selection/portraits. Combat is rendered from atlas source rectangles.
    return {guardia: src, ritratto: src};
  }
  const timings = {
    base: {
      punch: {s: 3, a: 4, r: 10, dmg: 5, reach: 78, hy: -117, hh: 40, kb: 3, stun: 15},
      kick: {s: 6, a: 5, r: 16, dmg: 8, reach: 104, hy: -77, hh: 46, kb: 5, stun: 20, heavy: 1},
      cpunch: {s: 3, a: 4, r: 10, dmg: 4, reach: 77, hy: -69, hh: 36, kb: 2, stun: 14, low: 1},
      sweep: {s: 6, a: 6, r: 22, dmg: 8, reach: 115, hy: -19, hh: 34, kb: 4, stun: 24, low: 1, knock: 1},
      air: {s: 4, a: 15, r: 0, dmg: 8, reach: 95, hy: -50, hh: 60, kb: 5, stun: 21},
      throw: {s: 6, a: 3, r: 28, dmg: 12, reach: 88, hy: -88, hh: 120, kb: 7, stun: 37, knock: 1},
      rise: {s: 4, a: 16, r: 0, dmg: 11, reach: 84, hy: -119, hh: 144, kb: 5, stun: 31, knock: 1, heavy: 1},
      ranged: {s: 14, a: 1, r: 25}, sbuff: {s: 18, a: 1, r: 31}, sup: {s: 25, a: 32, r: 30}
    },
    evolved: {
      punch: {s: 10, a: 6, r: 20, dmg: 9, reach: 119, hy: -169, hh: 74, kb: 5, stun: 22, heavy: 1},
      kick: {s: 15, a: 7, r: 27, dmg: 13, reach: 147, hy: -87, hh: 76, kb: 8, stun: 28, heavy: 1},
      cpunch: {s: 9, a: 6, r: 19, dmg: 7, reach: 113, hy: -83, hh: 54, kb: 4, stun: 20, low: 1},
      sweep: {s: 16, a: 8, r: 31, dmg: 12, reach: 161, hy: -25, hh: 47, kb: 7, stun: 30, low: 1, knock: 1, heavy: 1},
      air: {s: 8, a: 17, r: 0, dmg: 12, reach: 132, hy: -84, hh: 87, kb: 8, stun: 29, heavy: 1},
      throw: {s: 12, a: 4, r: 36, dmg: 16, reach: 98, hy: -116, hh: 170, kb: 10, stun: 44, knock: 1, heavy: 1},
      rise: {s: 10, a: 21, r: 0, dmg: 15, reach: 119, hy: -159, hh: 181, kb: 9, stun: 37, knock: 1, heavy: 1},
      ranged: {s: 24, a: 1, r: 35}, sbuff: {s: 29, a: 1, r: 42}, sup: {s: 37, a: 38, r: 43}
    }
  };
  function tune(f, type, move) {
    const values = timings[evolved(f) ? 'evolved' : 'base'][type];
    if (values) Object.assign(move, values);
  }
  function begin(f, type, target, env) {
    if (!f.atk) return;
    f.atk.bebaDir = f.facing;
    f.atk.bebaGround = env.GROUND;
    f.atk.bebaTargetX = target.x;
    if (type === 'rise' && env.P) cue(env.P, f, evolved(f) ? 'upper-yeti' : 'upper-base', Math.max(140, f.y - 210), 240);
    record('attack', {side: f.side, form: evolved(f) ? 'evolved' : 'base', move: type, timings: {...f.atk.m}});
  }
  function push(P, f, kind, props) {
    const p = {beba: true, o: f, kind, x: f.x, y: f.y, dir: f.facing, vx: 0, age: 0, r: 0, life: 90, ...props};
    P.push(p);
    return p;
  }
  function removeOwned(P, f, kinds) {
    for (let i = P.length - 1; i >= 0; i--) if (P[i].o === f && P[i].beba && kinds.includes(P[i].kind)) P.splice(i, 1);
  }
  function pair(f, P, dog, GROUND) {
    const kind = dog ? 'bebaAmstaff' : 'bebaCat';
    removeOwned(P, f, [kind]);
    for (let i = 0; i < 2; i++) push(P, f, kind, {
      slot: i, x: f.x - f.facing * (dog ? 55 + i * 87 : 35 + i * 68), y: GROUND,
      vx: f.facing * (dog ? 9.1 + i * .3 : 10.4 + i * .35), dmg: dog ? 9 : 5.5,
      life: 126, phase: 'run', ground: GROUND, height: dog ? 86 : 50, leap: false
    });
    record('summon', {side: f.side, animal: dog ? 'amstaff' : 'cat', count: 2});
  }
  function ranged(f, P, GROUND) {
    if (!evolved(f)) { pair(f, P, false, GROUND); cue(P, f, 'cats', f.y - 205, 260); }
    else push(P, f, 'bebaSnow', {x: f.x + f.facing * 66, y: f.y - 168, vx: f.facing * 7.3, dmg: 13, life: 112});
  }
  function special(f, target, {P, GROUND, W, floatText}) {
    if (!evolved(f)) pair(f, P, true, GROUND);
    else push(P, f, 'bebaRidge', {x: clamp(f.x + f.facing * 177, 80, W - 80), y: GROUND, width: 280, height: 222, dmg: 20, life: 55});
    cue(P, f, evolved(f) ? 'ice' : 'amstaff', Math.max(145, f.y - 220), 300);
  }
  function superMove(f, target, {P, GROUND, W, H, floatText}) {
    if (evolved(f)) {
      removeOwned(P, f, ['bebaSnowball']);
      const diameter = H * .88, radius = diameter / 2, dir = f.atk?.bebaDir || f.facing;
      push(P, f, 'bebaSnowball', {x: dir > 0 ? -radius : W + radius, y: GROUND - radius, vx: dir * 8.7, dir,
        diameter, radius, ground: GROUND, dmg: 28, life: Math.ceil((W + diameter * 2) / 8.7) + 10});
      record('super', {side: f.side, form: 'evolved', count: 1, diameter, arenaHeight: H, ratio: diameter / H});
    } else {
      for (let i = 0; i < 3; i++) push(P, f, 'bebaBreath', {x: f.x + f.facing * 73, y: f.y - 96, vx: f.facing * 9.6,
        slot: i, delay: i * 11, dmg: i === 2 ? 8 : 6.5, width: 172, height: 148, life: 102 + i * 11});
      record('super', {side: f.side, form: 'base', count: 3});
    }
    cue(P, f, evolved(f) ? 'avalanche' : 'breath', 157, 340);
  }
  function motion(f, a) {
    if (['sup', 'sbuff', 'ranged', 'throw'].includes(a.type)) { f.vx = 0; return true; }
    return false;
  }
  function hurt(f) {
    const h = 196 * (f.def.size || .86), low = ['crouch', 'cblock', 'cpunch', 'sweep'].includes(f.state);
    return {x0: f.x - (evolved(f) ? 54 : 27), x1: f.x + (evolved(f) ? 54 : 27), y0: f.y - h * (low ? .66 : .96), y1: f.y};
  }
  function meleeBox(f, a) {
    const m = a.m;
    return {x0: f.facing > 0 ? f.x - 6 : f.x - m.reach, x1: f.facing > 0 ? f.x + m.reach : f.x + 6,
      y0: f.y + m.hy - m.hh / 2, y1: f.y + m.hy + m.hh / 2};
  }
  function impact(P, f, x, y, snow = false, pillow = false) {
    push(P, f, pillow ? 'bebaPillow' : snow ? 'bebaSnowImpact' : 'bebaImpact', {x, y, noHit: true, life: pillow ? 22 : 14});
  }
  function specialHit(f, target, {hit, hurt: hurtBox, ov, P, blocking}) {
    const a = f.atk;
    if (!a || ['ranged', 'sbuff', 'sup'].includes(a.type)) return true;
    if (!active(a) || a.hit || ['ko', 'down'].includes(target.state)) return true;
    if (a.type === 'throw') {
      if (Math.abs(target.x - f.x) > a.m.reach || !target.onGround || target.state === 'hit') return true;
      a.hit = true;
      hit(f, target, a.m.dmg, a.m.kb, a.m.stun, {low: true, air: true, heavy: true, knock: true, launch: true, drawnImpact: true, dirx: f.facing, y: target.y - 90});
      if (target.state === 'hit') { target.vy = evolved(f) ? -12 : -9.5; target.vx = f.facing * a.m.kb; }
      impact(P, f, (target.x + f.x) / 2, target.y - 70, evolved(f), !evolved(f));
      record('melee-hit', {side: f.side, move: a.type, damage: a.m.dmg});
      return true;
    }
    if (!ov(meleeBox(f, a), hurtBox(target))) return true;
    a.hit = true;
    const m = a.m, options = {low: !!m.low, air: a.type === 'air', heavy: !!m.heavy || a.chain === 3,
      knock: !!m.knock, launch: a.chain === 3, drawnImpact: true, dirx: f.facing, y: f.y + m.hy};
    const guarded = blocking(target, options), before = target.hp;
    hit(f, target, m.dmg, m.kb, m.stun, options);
    a.landed = !guarded && target.state === 'hit';
    impact(P, f, target.x, clamp(options.y, target.y - 190, target.y - 20), evolved(f));
    record('melee-hit', {side: f.side, move: a.type, guarded, damage: before - target.hp});
    return true;
  }
  function stepFighter(f, target, {GROUND, W}) {
    if (own(f)) {
      const isEvolved = evolved(f);
      if (f.bebaSeenForm !== undefined && f.bebaSeenForm !== isEvolved) f.bebaEvolveUntil = f.t + 40;
      f.bebaSeenForm = isEvolved;
    }
    const roll = f.bebaRolled;
    if (!roll) return false;
    if (--roll.remaining <= 0 || !roll.projectile || roll.projectile.dead || f.hp <= 0) {
      f.bebaRolled = null;
      f.state = f.hp <= 0 ? 'ko' : 'hit'; f.knock = true; f.stun = 20; f.onGround = false; f.vy = -9; f.vx = roll.dir * 7;
      return false;
    }
    f.t++; f.atk = null; f.state = 'hit'; f.stun = 20; f.onGround = false; f.vx = f.vy = 0;
    f.x = clamp(roll.projectile.x + roll.dir * roll.projectile.radius * .58, 42, W - 42);
    f.y = GROUND - 10 - Math.abs(Math.sin(roll.remaining * .3)) * 12;
    return true;
  }
  function afterPhysics(f, wasAirborne) {
    if (!own(f) || !wasAirborne || !f.onGround || ['hit', 'ko', 'down'].includes(f.state) || f.knock || f.bebaRolled) return;
    const lag = evolved(f) ? 18 : 6;
    f.bebaLandUntil = f.t + lag;
    f.stun = Math.max(f.stun || 0, lag);
    f.vx = 0;
    f.state = 'crouch';
  }
  function projectileBox(p) {
    if (p.kind === 'bebaSnowball') return {x0: p.x - p.radius * .88, x1: p.x + p.radius * .88, y0: p.y - p.radius * .9, y1: p.ground};
    if (p.kind === 'bebaRidge') return {x0: p.x - p.width / 2, x1: p.x + p.width / 2, y0: p.y - 192, y1: p.y};
    if (p.kind === 'bebaBreath') return {x0: p.x - 58, x1: p.x + 58, y0: p.y - 62, y1: p.y + 55};
    if (p.kind === 'bebaCat' || p.kind === 'bebaAmstaff') return {x0: p.x - 29, x1: p.x + 29, y0: p.y - p.height * .85, y1: p.y - 5};
    return {x0: p.x - 29, x1: p.x + 29, y0: p.y - 25, y1: p.y + 25};
  }
  function stepProjectile(p, target, {hit, hurt: hurtBox, ov, underground, GROUND, W, G, P}) {
    if (!p.beba) return false;
    p.age++; p.life--;
    if (p.life <= 0) { p.dead = true; return true; }
    if (p.noHit && !p.spent) return true;
    if (p.delay > 0) { p.delay--; return true; }
    if (p.kind === 'bebaCat' || p.kind === 'bebaAmstaff') {
      p.x += p.vx;
      if (!p.leap && !p.spent && Math.abs(target.x - p.x) < 126 + p.slot * 12) { p.leap = true; p.vy = p.kind === 'bebaCat' ? -7.9 : -6.8; }
      if (p.leap) { p.vy += .51; p.y += p.vy; if (p.y > p.ground) { p.y = p.ground; p.leap = false; if (p.age > 50) p.spent = true; } }
    } else if (p.kind !== 'bebaRidge') p.x += p.vx;
    if (p.kind === 'bebaSnowball') p.r += p.vx / p.radius;
    else p.r += .16;
    const margin = p.radius ? p.radius + 55 : 165;
    if (p.x < -margin || p.x > W + margin) { p.dead = true; return true; }
    if (p.spent || (p.kind === 'bebaRidge' && p.age < 11)) return true;
    if (['ko', 'down'].includes(target.state) || target.motoSwallowed || target.motoGhost || underground(target)) return true;
    if (!ov(projectileBox(p), hurtBox(target))) return true;
    const snowball = p.kind === 'bebaSnowball', ridge = p.kind === 'bebaRidge', dog = p.kind === 'bebaAmstaff';
    const breath = p.kind === 'bebaBreath', lastBreath = breath && p.slot === 2, before = target.hp;
    hit(p.o, target, p.dmg, snowball ? 11 : ridge ? 8 : dog ? 5 : lastBreath ? 9 : 3.5, snowball ? 40 : ridge ? 35 : 22,
      {proj: true, sup: snowball || breath, heavy: snowball || ridge || dog || lastBreath, knock: snowball || ridge || lastBreath,
        launch: lastBreath, breath, drawnImpact: true, dirx: p.dir, y: snowball ? target.y - 100 : ridge ? target.y - 85 : p.y - (dog ? 35 : 0)});
    const landed = before > target.hp && target.state === 'hit';
    if (snowball && landed && target.hp > 0) target.bebaRolled = {projectile: p, remaining: 27, dir: p.dir};
    p.spent = true;
    if (!snowball) p.life = (dog || p.kind === 'bebaCat') ? 28 : ridge ? 20 : 13;
    impact(P, p.o, target.x, target.y - 90, snowball || ridge || p.kind === 'bebaSnow');
    G.shake = Math.max(G.shake || 0, snowball ? 16 : ridge ? 11 : 4);
    record('projectile-hit', {side: p.o.side, kind: p.kind, slot: p.slot, guarded: !landed, damage: before - target.hp});
    return true;
  }
  function pose(f) {
    if (f.bebaPoseOverride) return f.bebaPoseOverride;
    const which = evolved(f) ? 'evolved' : 'base';
    const use = (preferred, fallback) => manifest?.forms?.[which]?.[preferred] ? preferred : fallback;
    if (f.bebaEvolveUntil > f.t) return 'evolve';
    if (f.state === 'down' && f.downT <= 10) return 'rise';
    if (f.bebaRolled || f.state === 'ko' || f.state === 'down') return 'down';
    if (f.state === 'hit') return f.dizzy ? 'stun' : 'hit';
    if (f.state === 'win') return 'win';
    if (f.atk) {
      const a = f.atk;
      const preparing = a.f <= a.m.s, recovering = a.f > a.m.s + a.m.a;
      const prep = {punch: 'punchPrep', kick: 'kickPrep', throw: 'grabPrep', ranged: 'rangedPrep', sbuff: 'specialPrep', sup: 'superPrep'}[a.type];
      if (preparing) {
        if (['cpunch', 'sweep', 'rise'].includes(a.type)) return 'crouch';
        if (a.type === 'air') return 'jump';
        return use(prep, ['ranged', 'sbuff', 'sup'].includes(a.type) ? 'charge' : 'guard');
      }
      if (recovering) {
        if (['cpunch', 'sweep'].includes(a.type)) return 'crouch';
        if (['air', 'rise'].includes(a.type)) return f.onGround ? use('landRecovery', 'crouch') : 'jump';
        const recovery = {punch: 'punchRecovery', kick: 'kickRecovery', throw: 'grabRecovery'}[a.type];
        if (recovery) return use(recovery, 'guard');
        // Summoning and breathing return through their drawn preparation, then settle into idle.
        if (a.f < a.m.s + a.m.a + Math.max(4, a.m.r * .6)) return use(prep, 'charge');
        return use('idle1', 'guard');
      }
      return attackPose[a.type] || 'guard';
    }
    if (f.state === 'cblock') return 'lowblock';
    if (f.state === 'block' || f.guard) return f.low ? 'lowblock' : 'block';
    if (!f.onGround && f.onGround !== undefined) return 'jump';
    if (f.bebaLandUntil > f.t) return use('landRecovery', 'crouch');
    if (f.state === 'crouch' || f.low) return 'crouch';
    if (['walk', 'walkb'].includes(f.state)) {
      const cycle = f.state === 'walkb' ? ['walkOpp', 'kickRecovery', 'walk2', 'walk1'] : ['walk1', 'kickRecovery', 'walk2', 'walkOpp'];
      const frame = cycle[Math.floor(f.t / (evolved(f) ? 11 : 5)) % cycle.length];
      return use(frame, Math.floor(f.t / 6) % 2 ? 'walk1' : 'walk2');
    }
    return Math.floor(f.t / (evolved(f) ? 25 : 14)) % 2 ? 'idle2' : use('idle1', 'guard');
  }
  function guardFrame(which) {
    const record = resolveFrame('forms', 'guard', which);
    if (record) return record;
    const source = which === 'evolved' ? 'evolved-guard-v2.png' : 'base-guard.png', im = image(source);
    if (!im.complete || !im.naturalWidth) return null;
    return {src: source, rect: [0, 0, im.naturalWidth, im.naturalHeight], pivot: [im.naturalWidth / 2, im.naturalHeight], referenceHeight: im.naturalHeight};
  }
  function drawFighter(g, f, x, bottom, sc) {
    if (!own(f)) return false;
    const which = evolved(f) ? 'evolved' : 'base', name = f.onGround === undefined && !f.bebaPoseOverride ? 'guard' : pose(f);
    const record = name === 'guard' ? guardFrame(which) : resolveFrame('forms', name, which);
    const frame = record || guardFrame(which);
    if (frame) {
      const referenceHeight = frame.referenceHeight || manifest?.forms?.[which]?.referenceHeight || frame.rect[3];
      const scale = 196 * (f.def.size || .86) * sc / referenceHeight;
      drawFrame(g, frame, x, bottom, scale, f.facing || 1, 1, f.bebaRolled ? Math.sin(f.t * .35) * .28 : 0);
    }
    // Every BEBA-specific overlay is painted art; code only positions and animates it.
    if (f.bebaEvolveUntil > f.t) effect(g, 'evolve-aura', x, bottom + 7 * sc, 290 * sc, 340 * sc, 1, Math.min(1, (f.bebaEvolveUntil - f.t) / 12));
    if (f.atk && active(f.atk) && ['air', 'rise'].includes(f.atk.type)) effect(g, evolved(f) ? 'snow-trail' : 'speed-trail', x - (f.facing || 1) * 35 * sc, bottom, 120 * sc, 170 * sc, f.facing || 1, .7);
    return true;
  }
  function drawProjectile(g, p) {
    if (!p.beba) return false;
    if (p.delay > 0) return true;
    if (p.kind === 'bebaLettering') { const pop = Math.min(1, .72 + p.age * .055); drawLettering(g, p.label, p.x, p.y, p.width * pop, Math.min(1, p.life / 10)); return true; }
    const fade = p.spent && p.kind !== 'bebaSnowball' ? Math.min(1, p.life / 16) : 1;
    if (p.kind === 'bebaCat' || p.kind === 'bebaAmstaff') {
      const prefix = p.kind === 'bebaCat' ? (p.slot === 0 ? 'catTabby' : 'catCream') : (p.slot === 0 ? 'amstaffGrey' : 'amstaffTan');
      const frame = resolveFrame('companions', prefix + (Math.floor(p.age / 5) % 2 + 1));
      if (frame) drawFrame(g, frame, p.x, p.y, p.height / (frame.referenceHeight || frame.rect[3]), p.dir, fade);
    } else if (p.kind === 'bebaSnowball') {
      effect(g, 'snow-trail', p.x - p.dir * p.radius * .62, p.ground + 3, p.diameter * .88, p.diameter * .36, p.dir, .7);
      // Rotation pivots at the sphere centre; the bottom remains tangent to the arena floor.
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      effect(g, 'snowball', 0, p.diameter / 2, p.diameter, p.diameter); g.restore();
    } else if (p.kind === 'bebaRidge') {
      const growth = Math.min(1, Math.max(.08, (p.age - 2) / 10));
      effect(g, 'ice-ridge', p.x, p.y, p.width, p.height * growth, p.dir, fade);
    } else if (p.kind === 'bebaBreath') {
      effect(g, 'breath-wave', p.x, p.y + p.height / 2, p.width, p.height, p.dir, fade);
    } else if (p.kind === 'bebaSnow') effect(g, 'snow-clod', p.x, p.y + 32, 70, 65, p.dir, fade);
    else if (p.kind === 'bebaPillow') effect(g, 'pillow', p.x, p.y + 33, 115, 77, p.dir, Math.min(1, p.life / 8));
    else effect(g, p.kind === 'bebaSnowImpact' ? 'snow-impact' : 'impact', p.x, p.y + 55, 112, 112, 1, Math.min(1, p.life / 8));
    return true;
  }
  function validateManifest(data) {
    const missing = [];
    for (const which of ['base', 'evolved']) for (const name of ['guard', ...neutralNames, ...combatNames]) {
      if (!data.forms?.[which]?.[name]) missing.push(which + '.' + name);
    }
    for (const name of companionNames) if (!data.companions?.[name]) missing.push('companions.' + name);
    for (const name of effectNames) if (!data.effects?.[name]) missing.push('effects.' + name);
    if (data.lettering) for (const name of letteringNames) if (!data.lettering[name]) missing.push('lettering.' + name);
    return missing;
  }
  async function loadArt() {
    image('base-guard.png'); image('evolved-guard-v2.png');
    try {
      const response = await root.fetch('img/beba/frames.json', {cache: 'no-store'});
      if (!response.ok) throw new Error('frames.json HTTP ' + response.status);
      manifest = await response.json();
      const all = [];
      for (const a of Object.values(manifest.atlases || {})) all.push(image(a.src || a.file));
      for (const which of ['base', 'evolved']) for (const f of Object.values(manifest.forms?.[which] || {})) if (f && (f.src || f.file)) all.push(image(f.src || f.file));
      await Promise.all(all.map(im => im.decode ? im.decode().catch(() => undefined) : Promise.resolve()));
      paintNames();
      record('art-loaded', {missing: validateManifest(manifest)});
    } catch (e) { loadError = String(e.message || e); }
    return {manifest: !!manifest, missing: manifest ? validateManifest(manifest) : ['manifest'], error: loadError};
  }
  function artStatus() {
    return {ready: !!manifest && validateManifest(manifest).length === 0 && [...art.values()].every(im => im.complete && im.naturalWidth),
      manifest: !!manifest, missing: manifest ? validateManifest(manifest) : ['manifest'], error: loadError,
      images: [...art.entries()].map(([src, im]) => ({src, complete: im.complete, width: im.naturalWidth, height: im.naturalHeight}))};
  }
  const ready = root.Image && root.fetch ? loadArt() : Promise.resolve(null);
  if (root.document && root.MutationObserver) { const observer = new root.MutationObserver(paintNames); observer.observe(root.document.documentElement, {subtree: true, childList: true}); }
  root.Beba = {key, form, arena, stats, moves, preset, titles, neutralNames, combatNames, transitionNames, companionNames, effectNames,
    normalize, evolve, pack, tune, begin, ranged, special, superMove, motion, hurt, meleeBox, specialHit, stepProjectile,
    stepFighter, afterPhysics, pose, drawFighter, drawProjectile, drawFrame, resolveFrame, effect, drawLettering, drawName, paintNames, timings, ready, artStatus,
    get events() { return events; }, clearEvents() { events.length = 0; }, reloadArt: loadArt};
})(typeof window === 'undefined' ? globalThis : window);
