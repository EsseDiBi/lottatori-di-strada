(function () {
  'use strict';
  const key = 'baracus';
  const form = 'baracus_evoluto';
  const arena = 'bustoarsizio';
  const stats = { forza: 5, resistenza: 5, velocita: 7, agilita: 7 };
  const preset = {
    base: 'BARACUS', kind: 'suit', size: 1.08, spriteKey: key, glasses: true,
    suit: '#19375f', legs: '#19375f', top: '#8ec5ed', tie: '#1d4276',
    shoes: '#15151a', skin: '#bd8157', hair: '#241a18', accent: '#6cc8ff',
    proj: 'ovaleP', special: 'Placcaggio', superName: 'MOCCALCIO!',
    bio: 'Businessman dal cuore nero di cioccolato fondente. A Busto Arsizio, dopo il rugby, il terzo tempo è al pub.'
  };
  const moves = {
    ranged: 'ovaleP', sp: 'sfonda', rName: 'Drop di Busto',
    sName: 'Placcaggio', uName: 'Hand-off', supName: 'MOCCALCIO!'
  };
  const evolvedMoves = {
    rangedKind: 'baracusBeat', proj: 'baracusBeat', rangedName: 'Basso potente',
    spType: 'sbuff', spName: 'Pinta di Busto', special: 'Pinta di Busto',
    upName: 'Montante in levare', superName: 'Rutto titanico',
    accent: '#ffb737', size: 1.12, glasses: false
  };
  const poses = {
    guard: 'guardia guardia2 entrata caricapugno caricamentoLancio',
    punch: 'pugno rovescio presa speciale lancio',
    kick: 'calcio sgambetto super2',
    block: 'parata paratabassa accovacciato rialzo',
    win: 'vittoria vittoria2 provocazione',
    walk1: 'camminata1 camminata',
    walk2: 'camminata2',
    jump: 'salto',
    windup: 'caricacalcio caricamentoSpeciale super1',
    lunge: 'sfondamento montante',
    hit: 'colpito colpitobasso stordito sconfitta',
    down: 'aterra ko',
    portrait: 'ritratto'
  };

  const projectileArt = {};
  for (const [kind, file, height, anchor] of [
    ['baracusBeat','basso-potente',88,0.83],
    ['baracusPint','pinta-di-busto',59,0.79]
  ]) {
    const image = new Image();
    image.src = 'img/baracus/' + file + '.png';
    projectileArt[kind] = {image, height, anchor};
  }

  const belchArt = new Image();
  belchArt.src = 'img/baracus/rutto-titanico.png';

  function pack(evolved) {
    const sprites = {}, anchors = {};
    for (const [file, names] of Object.entries(poses)) {
      for (const name of names.split(' ')) {
        const pose = evolved && name === 'super2' ? 'lunge' :
          evolved && name === 'super1' ? 'guard' : file;
        sprites[name] = 'img/baracus/' + (evolved ? 'evolved-' : 'base-') + pose + '.png';
        anchors[name] = 0.5;
      }
    }
    sprites.__ax = anchors;
    return sprites;
  }

  function evolve(definition) {
    Object.assign(definition, evolvedMoves);
  }

  function tune(fighter, type, move) {
    const evolved = fighter.def.lv >= 2;
    if (type === 'sup') Object.assign(move, evolved ? {s: 20, a: 32, r: 23} : {s: 14, a: 20, r: 22});
    if (evolved && type === 'sbuff') Object.assign(move, {s: 13, r: 19});
  }

  function pint(fighter, {P, floatText, tone}) {
    const projectile = {o: fighter, kind: 'baracusPint', r: 0, x: fighter.x + fighter.facing * 58,
      y: fighter.y - 115, vx: fighter.facing * 9, dmg: 12, life: 37};
    P.push(projectile);
    floatText('TERZO TEMPO!', fighter.x, fighter.y - 250, '#ffcb52', 24, 42);
    tone('triangle', 190, 305, 0.2, 0.065);
  }

  function superMove(fighter, target, {P, W, H, floatText, tone}) {
    const evolved = fighter.def.lv >= 2;
    const dir = fighter.facing;
    if (evolved) {
      P.push({o: fighter, kind: 'baracusBelch', r: 0, x: fighter.x + dir * 43,
        y: H / 2, mouthY: fighter.y - 164, vx: dir * 25, dmg: 16, sup: true, life: 52});
      tone('sawtooth', 109, 39, 0.48, 0.09);
      tone('triangle', 75, 37, 0.39, 0.08);
    } else {
      const center = Math.max(65, Math.min(W - 65, target.x));
      P.push({o: fighter, kind: 'ovaleP', r: 0, x: center, y: -35, vx: 0,
        vy: 5.3, g: 0.68, dmg: 18, bk: 3.2, sup: true, sky: true, baracusBall: true, dir, life: 75});
      tone('triangle', 410, 120, 0.27, 0.08);
    }
    const x = Math.max(155, Math.min(W - 155, fighter.x));
    floatText(evolved ? 'RUTTO TITANICO!' : 'MOCCALCIO!', x, Math.max(90, fighter.y - 286),
      evolved ? '#ffba3d' : '#9fe9ff', 39, 58);
  }

  function rangedBurst(projectile, effects, impact, guard = false) {
    const dir = Math.sign(projectile.vx) || projectile.dir || 1;
    const count = impact ? 20 : 10;
    const palette = guard ? ['#dffaff','#78ddff'] : ['#ffffff','#64d8ff','#2c85ff'];
    for (let i = 0; i < count; i++) {
      const angle = impact ? i * Math.PI * 2 / count : Math.PI + (i / (count - 1) - 0.5);
      const speed = 3 + i % 6 * 1.4;
      effects.push({
        x: projectile.x, y: projectile.y, vx: dir * Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed, life: 15 + i % 8, c: palette[i % palette.length]
      });
    }
  }

  function drawDropTrail(g, frame) {
    const colors = ['#1246aa','#227cff','#58dcff','#edffff'];
    const pulse = 0.92 + 0.08 * Math.cos(frame * 2.4);
    g.save();
    g.scale(1,pulse);
    for (let i = 0; i < colors.length; i++) {
      const y = 31 - i * 7;
      const back = 107 - i * 15;
      g.fillStyle = colors[i];
      g.globalAlpha = [0.47, 0.77, 0.9, 0.94][i];
      g.beginPath();
      g.moveTo(-back,-y * 0.45);
      g.lineTo(-back * 0.69,-y * 0.72);
      g.lineTo(-back * 0.87,-y);
      g.quadraticCurveTo(8,-y * 1.36,35,0);
      g.quadraticCurveTo(1,y * 1.37,-back * 0.93,y);
      g.lineTo(-back * 0.63,y * 0.56);
      g.lineTo(-back,y * 0.21);
      g.lineTo(-back * 0.72,0);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 0.86;
    g.strokeStyle = colors[3];
    g.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const x = -26 - ((frame * 22 + i * 29) % 87);
      const y = i === 1 ? -23 : 21 + i * 3;
      g.beginPath();
      g.moveTo(x,y);
      g.lineTo(x + 24,y * 0.82);
      g.stroke();
    }
    g.restore();
  }

  function drawProjectile(g, p, H, pazzaSprite) {
    if (!p.baracusDrop && !p.baracusBall && !['baracusBeat', 'baracusPint', 'baracusBelch'].includes(p.kind)) return false;
    g.save();
    g.translate(p.x, p.y);
    g.imageSmoothingEnabled = false;
    if (p.baracusBall || p.baracusDrop) {
      const giant = p.baracusBall;
      const direction = Math.sign(p.vx) || p.dir || 1;
      if (!giant) {
        g.save();
        g.scale(direction,1);
        drawDropTrail(g,p.r);
        g.restore();
      }
      const ball = pazzaSprite(giant ? 'ovalone' : 'ovale');
      if (ball) {
        const scale = giant ? 1 : Math.max(0.9, 76 / ball.width);
        g.rotate(giant ? Math.sin(p.r) * 0.3 : p.r * 3 * direction);
        g.drawImage(ball,-ball.width*scale/2,-ball.height*scale/2,ball.width*scale,ball.height*scale);
      }
    } else if (projectileArt[p.kind]) {
      const {image, height, anchor} = projectileArt[p.kind];
      if (image.complete && image.naturalWidth) {
        const h = height * (1 + 0.045 * Math.sin(p.r * 3));
        const w = image.naturalWidth * h / image.naturalHeight;
        g.scale(Math.sign(p.vx) || 1,1);
        g.drawImage(image,-w*anchor,-h/2,w,h);
      }
    } else if (belchArt.complete && belchArt.naturalWidth) {
      const travel = Math.min(1, p.r / 1.65);
      const growth = p.noHit ? 1 : 0.32 + 0.68 * travel;
      const h = H * 0.96 * growth;
      const w = Math.min(770, belchArt.naturalWidth * h / belchArt.naturalHeight);
      const lift = p.noHit ? 0 : (p.mouthY - p.y) * (1 - travel);
      g.scale(Math.sign(p.vx) || 1,1);
      g.globalAlpha = p.noHit ? Math.min(1, p.life / 9) : 1;
      g.drawImage(belchArt,-w * 0.86,lift-h/2,w,h);
    }
    g.restore();
    return true;
  }

  function registerArena({STAGES, PAINT, BGDATA, BGIMG, THEMES, refresh}) {
    STAGES[arena] = 'Busto Arsizio - Il pub irlandese';
    PAINT[arena] = PAINT.rugby;
    THEMES[arena] = {...THEMES.rugby, bpm: 105, seed: 319};
    BGDATA[arena] = 'img/arene/bustoarsizio.jpg';
    const background = new Image();
    BGIMG[arena] = background;
    background.onload = () => refresh(arena);
    background.src = BGDATA[arena];
  }

  window.Baracus = {key, form, arena, stats, preset, moves, pack, evolve, tune, pint, superMove, rangedBurst, drawProjectile, registerArena};
})();
