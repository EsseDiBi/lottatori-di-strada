/* Le mosse di MOTO MOTO usano gli stessi colpi, parate e barre del roster.
   MOTOMOSSE2 (02.12.2026): moonwalk all'indietro che ipnotizza, onda di nigiri,
   Meta piu' corta e mirata, Mischia piu' decisa, Bocca gigante rifatta (grido, risucchio, guance, sputo). */
window.createMotoCombat = function ({getGame, W, H, GROUND, FX, rnd, tone, blocking, floatText, metaBoom, hit, spark, playFlash, drawFighter, sprites}) {
  const BOCCA = {grido:12, bocca:20, guance:40, sputo:20, raggio:390, danno:27};
  const MW = {vel:9, durata:26, portata:92, danno:10, stordito:26};

  function motoAgent(def) {
    return def.spriteKey === 'motomoto' && def.lv >= 2;
  }

  function motoEvolvedMoves(def) {
    def.rangedKind = 'flashMoto';
    def.rangedName = 'Flash';
    def.spName = 'Moonwalk';
    def.superName = 'Bocca gigante';
  }

  function sfx(a, b, c, d, e, f) { try { tone(a, b, c, d, e, f); } catch (err) {} }

  function motoAttackMotion(f, attack) {
    const G = getGame();
    const { f: frame, m: move, type } = attack;
    const active = frame > move.s && frame <= move.s + move.a;
    const agent = motoAgent(f.def);
    if (type === 'sfonda' && agent) {
      /* Moonwalk (MOONWALK3): si gira di spalle, scivola all'indietro verso l'avversario e lo colpisce di schiena */
      const o = f === G.f1 ? G.f2 : G.f1;
      f.motoFlip = true;
      if (attack.mwHit === undefined) attack.mwHit = 0;
      const slide = frame > move.s && frame <= move.s + MW.durata && !attack.mwHit;
      f.vx = slide ? f.facing * MW.vel : f.vx * 0.5;
      f.motoGhost = slide && frame <= move.s + 4;
      if (slide && frame % 3 === 0) FX.push({x:f.x-f.facing*18,y:GROUND-4,vx:-f.facing*2,vy:-0.6,life:14,c:'#d9f1ff'});
      if (frame === move.s + 1) sfx('triangle', 520, 880, 0.22, 0.05);
      if (slide && o && !attack.mwHit && !o.motoSwallowed && o.state !== 'ko' && o.state !== 'down' && Math.abs(o.y - f.y) < 90) {
        const fwd = (o.x - f.x) * f.facing;
        if (fwd > -10 && fwd < MW.portata) {
          attack.mwHit = frame;
          const parata = blocking(o, {heavy:true});
          hit(f, o, MW.danno, 8, MW.stordito, {heavy:true, y:o.y-110, dirx:f.facing});
          f.vx = -f.facing * 2;
          if (!parata && o.state === 'hit') {
            o.stun = Math.max(o.stun || 0, MW.stordito);
            floatText('IPNOTIZZATO!', o.x, o.y-230, '#9fe7ff', 30, 60);
            for (let i = 0; i < 6; i++) FX.push({x:o.x+(rnd()-0.5)*40,y:o.y-200,vx:(rnd()-0.5)*2,vy:-1-rnd(),life:24,c:'#ffffff'});
            sfx('sine', 900, 1400, 0.25, 0.05);
          }
        }
      }
      const fine = attack.mwHit ? attack.mwHit + 16 : move.s + MW.durata + 14;
      if (frame >= fine) { f.atk = null; f.state = 'idle'; f.motoGhost = false; f.motoFlip = false; }
      return true;
    }
    if (type === 'rise' && !agent) {
      /* Mischia: spinta in avanti piu' decisa, resta a terra */
      f.vx = active ? f.facing * 7 : f.vx * 0.55;
      if (active && frame % 3 === 0) FX.push({x:f.x-f.facing*26,y:GROUND-6,vx:-f.facing*2,vy:-1-rnd(),life:14,c:'#9b8a6a'});
      if (frame >= move.s + move.a + move.r) { f.atk = null; f.state = 'idle'; }
      return true;
    }
    if (type !== 'sup') return false;
    if (agent) {
      f.vx = 0;
      if (frame === move.s && !f.mbocca) motoBoccaStart(f);
      return true;
    }
    /* Meta: carica corta e veloce, si ferma dove trova l'avversario */
    const charge = frame > move.s && frame <= move.s + 22 && !attack.hit;
    f.vx = charge ? 12.5 * f.facing : f.vx * 0.5;
    if (charge && frame % 2 === 0) FX.push({x:f.x-f.facing*30,y:GROUND-8,vx:-f.facing*(2+rnd()*2),vy:-1-rnd()*2,life:16,c:'#9b8a6a'});
    return true;
  }

  function motoSuperHits(a, d, attack) {
    const G = getGame();
    const { f: frame, m: move } = attack;
    if (motoAgent(a.def)) return; /* la Bocca gigante lavora da sola (motoBoccaStep) */
    if (G.phase !== 'fight' || attack.hit || d.state === 'down' || frame <= move.s) return;
    if (d.vanish || d.spettro || d.wrapT > 0) return;
    const forward = (d.x - a.x) * a.facing;
    if (frame > move.s + 24 || forward < -10 || forward > 125) return;
    if (Math.abs(d.y - a.y) > 95) return;
    attack.hit = true;
    const impact = {sup:true, heavy:true, y:a.y-100};
    if (!blocking(d, impact)) {
      floatText('META!', d.x, d.y-225, '#ffc21a', 30, 65);
      metaBoom(d.x);
    }
    hit(a, d, 25, 12, 42, {...impact, launch:true});
  }

  /* ---- Bocca gigante (forma agente) ---- */
  function motoBoccaStart(f) {
    const G = getGame();
    const o = f === G.f1 ? G.f2 : G.f1;
    f.atk = null; f.state = 'idle'; f.vx = 0;
    f.mbocca = {t:0, o, preso:false, dir:f.facing || 1};
    G.excite = 1;
    sfx('sawtooth', 120, 420, 0.35, 0.08);
  }

  function boccaFine(f, rilascia) {
    const M = f.mbocca; if (!M) return;
    const o = M.o;
    if (o && o.motoSwallowed && o.motoSwallowed.owner === f) {
      o.motoSwallowed = null;
      if (rilascia) { o.stun = 0; o.state = 'idle'; }
    }
    f.mbocca = null;
    f.gp = null;
  }

  function mouthOf(f) {
    return {x: Math.max(40, Math.min(W-40, f.x + f.facing*70)), y: f.y - 150};
  }

  function motoBoccaStep(f) {
    const G = getGame();
    const M = f.mbocca; if (!M) return false;
    const o = M.o;
    if (G.phase !== 'fight' || f.state === 'hit' || f.state === 'ko' || !o || o.state === 'ko') { boccaFine(f, true); return false; }
    M.t++;
    f.vx = 0; f.vy = 0;
    const T1 = BOCCA.grido, T2 = T1 + BOCCA.bocca, T3 = T2 + BOCCA.guance, T4 = T3 + BOCCA.sputo;
    const mouth = mouthOf(f);
    if (M.t === T1) { G.shake = Math.max(G.shake, 6); sfx('sawtooth', 300, 60, 0.5, 0.09); }
    if (M.t > T1 && M.t <= T2) {
      /* risucchio: l'avversario viene tirato dentro e rimpicciolisce */
      if (M.t % 2 === 0) FX.push({x:mouth.x+M.dir*(60+rnd()*160),y:mouth.y+(rnd()-0.5)*120,vx:-M.dir*(6+rnd()*4),vy:0,life:12,c:'#e8f8ff'});
      const fwd = (o.x - f.x) * M.dir;
      if (!M.preso && !o.motoSwallowed && fwd > -20 && fwd < BOCCA.raggio && Math.abs(o.y - f.y) < 170 && o.state !== 'down' && !o.wrapT && !o.vanish && !o.spettro) {
        M.preso = true;
        o.motoSwallowed = {owner:f, k:0, x0:o.x, y0:o.y};
        o.atk = null; o.state = 'hit'; o.stun = 99; o.vx = o.vy = 0; o.dizzy = o.knock = false;
        floatText('SLURP!', mouth.x, mouth.y-60, '#ffdf9a', 26, 45);
      }
      if (M.preso) {
        const S = o.motoSwallowed;
        S.k = Math.min(1, S.k + 1/12);
        const e = S.k * S.k * (3 - 2*S.k);
        o.x = S.x0 + (mouth.x - S.x0) * e;
        o.y = GROUND;
        if (S.k >= 1 && !S.dentro) { S.dentro = true; G.shake = Math.max(G.shake, 10); sfx('square', 160, 70, 0.2, 0.12); }
      }
      if (M.t === T2 && !M.preso) {
        floatText('BUCATA!', f.x, f.y-250, '#3fd0ff', 20, 50);
        M.t = T4 - 8; /* niente da mangiare: chiude la bocca e si riprende in fretta */
        M.vuoto = true;
      }
      return true;
    }
    if (M.t > T2 && M.t <= T3) {
      /* guance gonfie: l'avversario e' dentro */
      const S = o.motoSwallowed;
      if (S) { S.k = 1; S.dentro = true; o.x = mouth.x; o.y = GROUND; o.stun = 99; }
      if (M.t % 11 === 0) { sfx('square', 140, 100, 0.08, 0.07); G.shake = Math.max(G.shake, 3); }
      return true;
    }
    if (M.t === T3 + 1 && !M.vuoto && o.motoSwallowed) {
      o.motoSwallowed = null;
      o.x = mouth.x; o.y = GROUND; o.stun = 0; o.state = 'idle';
      o.back = o.low = false;
      floatText('PTÙ!', mouth.x+M.dir*30, mouth.y-40, '#ffdf9a', 34, 55);
      hit(f, o, BOCCA.danno, 15, 46, {sup:true, heavy:true, launch:true, dirx:M.dir, y:o.y-100});
      o.vy = -12; o.vx = M.dir * 9;
      G.hitstop = Math.max(G.hitstop || 0, 6);
      for (let i = 0; i < 16; i++) FX.push({x:mouth.x,y:mouth.y,vx:M.dir*(3+rnd()*7),vy:(rnd()-0.5)*8,life:20,c:i%2?'#ffffff':'#b9eaff'});
      sfx('sawtooth', 600, 90, 0.35, 0.09);
    }
    if (M.t >= T4) { boccaFine(f, false); return false; }
    return true;
  }

  function motoSwallowStep(d) {
    const S = d.motoSwallowed;
    if (!S) return false;
    const a = S.owner;
    if (!a || !a.mbocca || a.mbocca.o !== d) { d.motoSwallowed = null; return false; }
    d.vx = d.vy = 0; d.onGround = true;
    return true;
  }

  /* disegno dell'avversario risucchiato: rimpicciolisce e sale verso la bocca, poi sparisce */
  function motoDrawSwallowed(g, F, ox, oy, sc) {
    const S = F.motoSwallowed;
    if (!S) return false;
    if (S.dentro || S.k >= 1) return true;
    if (S.disegno) return false;
    const e = S.k * S.k * (3 - 2*S.k);
    S.disegno = true;
    try {
      g.save();
      g.translate(ox, oy - e*130*sc);
      g.rotate(e * 2.4 * (S.owner.facing || 1));
      drawFighter(g, F, 0, 0, sc * (1 - 0.85*e));
      g.restore();
    } finally { S.disegno = false; }
    return true;
  }

  function motoBeer(f) {
    if (f.def.lv >= 2) return false;
    return f.state === 'win' || (f.state === 'idle' && !f.atk && f.motoIdle >= 150);
  }

  // Solo resa grafica: transizioni morbide fra le pose approvate, senza cambiare tempi o danni.
  const mouthBlendCache = new WeakMap();
  function mouthBlend(S, a, b, t) {
    const A=S[a], B=S[b]; if(!A||!B||!A.complete||!B.complete||!A.width||!B.width) return B||A;
    const n=Math.max(0,Math.min(7,t|0)); if(n===7)return B; let C=mouthBlendCache.get(S);if(!C){C={};mouthBlendCache.set(S,C);}const key=a+':'+b+':'+n;if(C[key])return C[key];
    const u=n/7,k=u*u*(3-2*u),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(A.width+(B.width-A.width)*k));cv.height=Math.max(1,Math.round(A.height+(B.height-A.height)*k));cv.ax=(A.ax||.5)+((B.ax||.5)-(A.ax||.5))*k;cv.complete=true;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.globalAlpha=1-k;g.drawImage(A,0,0,cv.width,cv.height);g.globalAlpha=k;g.drawImage(B,0,0,cv.width,cv.height);return C[key]=cv;
  }

  function motoPose(f, sprites) {
    const agent = motoAgent(f.def);
    if (f.mbocca) {
      const t = f.mbocca.t, T1 = BOCCA.grido, T2 = T1 + BOCCA.bocca, T3 = T2 + BOCCA.guance;
      if (t <= T1) return sprites.bocca_grido || sprites.bocca;
      if (t <= T2) return mouthBlend(sprites,'bocca_grido','bocca_aperta',t-T1);
      if (t <= T3) return mouthBlend(sprites,'bocca_aperta','bocca_guance',t-T2);
      return mouthBlend(sprites,'bocca_guance','bocca_sputo',t-T3);
    }
    const attack = f.atk;
    if (!attack) return motoBeer(f) ? sprites.birra : null;
    switch (attack.type) {
      case 'sup':
        if (agent) return sprites.bocca_grido || sprites.bocca;
        return attack.hit || attack.f > attack.m.s + 22 ? sprites.meta : sprites.placcaggio;
      case 'sfonda':
        if (!agent) return sprites.placcaggio;
        return (Math.floor(attack.f / 5) % 2 && sprites.moonwalk2) ? sprites.moonwalk2 : sprites.moonwalk;
      case 'rise': return agent ? null : sprites.mischia;
      case 'ranged':
        if (agent) return sprites.flash;
        return (attack.f <= attack.m.s ? sprites.onda_carica : sprites.onda_spinta) || sprites.sushi;
      default: return null;
    }
  }

  function motoProjEffect(f, projectile) {
    if (projectile.kind === 'sushiMoto') {
      projectile.x = f.x + f.facing*80;
      projectile.y = f.y - 118;
      projectile.bk = 1.8;
      projectile.vx = 8.5 * f.facing;
      for (let i = 0; i < 10; i++) FX.push({x:projectile.x,y:projectile.y,vx:f.facing*(2+rnd()*4),vy:(rnd()-0.5)*5,life:14,c:i%2?'#ffffff':'#ffb08a'});
      return;
    }
    if (!motoAgent(f.def)) return;
    projectile.x = f.x + f.facing*74;
    projectile.y = f.y-143;
    spark(projectile.x, projectile.y, '#def5ff', 8);
    playFlash();
  }

  function drawMotoProj(ctx, p) {
    const S = (sprites && sprites()) || {};
    ctx.save();
    if (p.kind === 'flashMoto' && p.r < 1.2) {
      ctx.globalAlpha = 0.26 * (1 - p.r / 1.2);
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(0,0,W,H);
      ctx.globalAlpha = 1;
    }
    ctx.translate(p.x, p.y);
    if (p.kind === 'sushiMoto') {
      const im = (Math.floor(p.r * 2) % 2 ? S.onda2 : S.onda1) || S.onda1;
      if (im && im.complete && im.width) {
        const h = 92, w = im.width * h / im.height;
        ctx.scale(Math.sign(p.vx) || 1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(im, -w*0.72, -h/2 + Math.sin(p.r*1.3)*3, w, h);
      } else {
        ctx.fillStyle = '#f4ecd5'; ctx.fillRect(-15,-9,30,18);
        ctx.fillStyle = '#e86d58'; ctx.fillRect(-13,-13,26,8);
      }
    } else {
      ctx.scale(Math.sign(p.vx), 1);
      ctx.fillStyle = '#7adfff';
      ctx.fillRect(-30,-5,36,10);
      ctx.fillRect(-2,-15,8,30);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-17,-2,31,4);
      ctx.fillRect(0,-10,4,20);
    }
    ctx.restore();
  }
  function motoBoccaStop(f) { boccaFine(f, true); }
  return {motoBoccaStop, motoAgent, motoEvolvedMoves, motoAttackMotion, motoSuperHits, motoSwallowStep, motoBoccaStep, motoDrawSwallowed, motoPose, motoProjEffect, drawMotoProj};
};
