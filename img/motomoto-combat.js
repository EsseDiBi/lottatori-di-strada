/* Le mosse di MOTO MOTO usano gli stessi colpi, parate e barre del roster. */
window.createMotoCombat = function ({getGame, W, H, GROUND, FX, rnd, tone, blocking, floatText, metaBoom, hit, spark, playFlash}) {
  function motoAgent(def) {
    return def.spriteKey === 'motomoto' && def.lv >= 2;
  }

  function motoEvolvedMoves(def) {
    def.rangedKind = 'flashMoto';
    def.rangedName = 'Flash';
    def.spName = 'Moonwalk';
    def.superName = 'Bocca gigante';
  }

  function motoAttackMotion(f, attack) {
    const { f: frame, m: move, type } = attack;
    const active = frame > move.s && frame <= move.s + move.a;
    if (type === 'sfonda' && motoAgent(f.def)) {
      const retreat = frame > move.s + move.a && frame <= move.s + move.a + 8;
      if (active) f.vx = f.facing * 8.5;
      else if (retreat) f.vx = -f.facing * 4;
      else f.vx *= 0.6;
      if ((active || retreat) && frame % 4 === 0) {
        FX.push({x:f.x-f.facing*23,y:f.y-15,vx:-Math.sign(f.vx)*4,vy:-1,life:18,c:'#b9eaff'});
      }
      return true;
    }
    if (type === 'rise' && !motoAgent(f.def)) {
      f.vx = active ? f.facing * 4.5 : f.vx * 0.6;
      if (frame >= move.s + move.a + move.r) {
        f.atk = null;
        f.state = 'idle';
      }
      return true;
    }
    if (type !== 'sup') return false;
    f.vx = active && !attack.hit && !motoAgent(f.def) ? 10 * f.facing : 0;
    if (frame === move.s + 1 && motoAgent(f.def)) {
      tone('sawtooth', 150, 45, 0.24, 0.08);
    }
    return true;
  }

  function motoSuperHits(a, d, attack) {
    const G = getGame();
    const { f: frame, m: move } = attack;
    if (G.phase !== 'fight' || attack.hit || d.state === 'down' || frame <= move.s) return;
    if (d.vanish || d.spettro || d.wrapT > 0) return;
    const agent = motoAgent(a.def);
    const reach = agent ? 138 : 105;
    const forward = (d.x - a.x) * a.facing;
    if (frame > move.s + (agent ? 13 : move.a) || forward < 16 || forward > reach) return;
    if (Math.abs(d.y - a.y) > 85) return;
    attack.hit = true;
    const impact = {sup:true, heavy:true, y:a.y-100};
    if (!agent) {
      if (!blocking(d, impact)) {
        floatText('META!', d.x, d.y-225, '#ffc21a', 30, 65);
        metaBoom(d.x);
      }
      hit(a, d, 25, 12, 42, {...impact, launch:true});
      return;
    }
    if (blocking(d, impact)) {
      hit(a, d, 24, 8, 24, impact);
      return;
    }
    const swallow = { owner:a, attack, start:frame, x:d.x };
    d.motoSwallowed = swallow;
    d.atk = null;
    d.state = 'hit';
    d.stun = 20;
    d.dizzy = d.knock = false;
    G.shake = Math.max(G.shake, 8);
  }

  function motoSwallowStep(d) {
    const G = getGame();
    const swallow = d.motoSwallowed;
    if (!swallow) return false;
    const { owner:a, attack, start, x } = swallow;
    if (G.phase !== 'fight' || a.atk !== attack || a.state === 'ko') {
      d.motoSwallowed = null;
      return false;
    }
    const elapsed = attack.f - start;
    const mouthX = Math.max(40, Math.min(W-40, a.x + a.facing*63));
    d.vx = d.vy = 0;
    d.y = GROUND;
    d.onGround = true;
    if (elapsed < 6) {
      d.x = x + (mouthX - x) * elapsed / 6;
      return true;
    }
    d.x = mouthX;
    if (elapsed < 24) return true;
    d.motoSwallowed = null;
    d.back = d.low = false;
    floatText('PTÙ!', d.x, d.y-200, '#ffdf9a', 28, 50);
    hit(a, d, 24, 15, 44, {sup:true, heavy:true, launch:true, dirx:a.facing, y:d.y-100});
    d.vy = -11;
    for (let i=0; i<10; i++) {
      FX.push({x:mouthX,y:d.y-100,vx:a.facing*(3+rnd()*5),vy:(rnd()-0.5)*7,life:18,c:'#b9eaff'});
    }
    return true;
  }

  function motoBeer(f) {
    if (f.def.lv >= 2) return false;
    return f.state === 'win' || (f.state === 'idle' && !f.atk && f.motoIdle >= 150);
  }

  function motoPose(f, sprites) {
    const attack = f.atk;
    const agent = motoAgent(f.def);
    if (!attack) return motoBeer(f) ? sprites.birra : null;
    switch (attack.type) {
      case 'sup':
        if (agent) return sprites.bocca;
        return attack.hit || attack.f > attack.m.s + attack.m.a ? sprites.meta : sprites.placcaggio;
      case 'sfonda': return agent ? sprites.moonwalk : sprites.placcaggio;
      case 'rise': return agent ? null : sprites.mischia;
      case 'ranged': return agent ? sprites.flash : sprites.sushi;
      default: return null;
    }
  }

  function motoProjEffect(f, projectile) {
    if (!motoAgent(f.def)) return;
    projectile.x = f.x + f.facing*74;
    projectile.y = f.y-143;
    spark(projectile.x, projectile.y, '#def5ff', 8);
    playFlash();
  }

  function drawMotoProj(ctx, p) {
    ctx.save();
    if (p.kind === 'flashMoto' && p.r < 1.2) {
      ctx.globalAlpha = 0.26 * (1 - p.r / 1.2);
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(0,0,W,H);
      ctx.globalAlpha = 1;
    }
    ctx.translate(p.x, p.y);
    if (p.kind === 'sushiMoto') {
      ctx.rotate(p.r);
      ctx.fillStyle = '#1b342a';
      ctx.fillRect(-15,-12,30,24);
      ctx.fillStyle = '#f4ecd5';
      ctx.fillRect(-11,-9,22,18);
      ctx.fillStyle = '#e86d58';
      ctx.fillRect(-5,-5,10,10);
      ctx.fillStyle = '#71a655';
      ctx.fillRect(-1,-3,4,6);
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
  return {motoAgent, motoEvolvedMoves, motoAttackMotion, motoSuperHits, motoSwallowStep, motoPose, motoProjEffect, drawMotoProj};
};
