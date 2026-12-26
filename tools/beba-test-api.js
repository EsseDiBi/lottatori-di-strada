/* Local review bridge. This file is inserted inside the game closure by build-preview.mjs. */
if (new URLSearchParams(location.search).has('bebaPreview') || new URLSearchParams(location.search).has('bebaTest')) {
  const bebaQuery = new URLSearchParams(location.search);
  let bebaReviewSide = 0;
  const bebaFighter = () => bebaReviewSide ? G.f2 : G.f1;
  const bebaOpponent = () => bebaReviewSide ? G.f1 : G.f2;
  const bebaSnapshot = () => ({
    frame: G?.frame, tick: G?.tick, phase: G?.phase, paused: G?.paused, side: bebaReviewSide,
    fighters: G ? [G.f1, G.f2].map(f => ({key: f.def.spriteKey, name: f.def.name, form: f.def.lv || 1,
      size: f.def.size, speed: f.def.speed, dmgMul: f.def.dmgMul, defMul: f.def.defMul, hurt: hurt(f),
      x: f.x, y: f.y, vx: f.vx, vy: f.vy, onGround: f.onGround, facing: f.facing,
      hp: f.hp, meter: f.meter, state: f.state, stun: f.stun, pose: f.def.spriteKey === 'beba' ? Beba.pose(f) : f.state,
      specialReadyTick: f.specialReadyTick || 0, specialStatus: specialStatus(f),
      attack: f.atk ? {type: f.atk.type, frame: f.atk.f, hit: f.atk.hit, timings: {...f.atk.m}} : null,
      rolled: !!f.bebaRolled})) : [],
    projectiles: P.filter(p => p.beba).map(p => ({kind: p.kind, slot: p.slot, x: p.x, y: p.y, age: p.age,
      life: p.life, dir: p.dir, spent: !!p.spent, diameter: p.diameter, rotation: p.r, delay: p.delay || 0})),
    events: Beba.events.slice(), art: Beba.artStatus(), roster: ROSTER.map(r => ({key: r.spriteKey, name: r.name}))
  });
  function bebaDirections(side, input) {
    for (const k of BTN) held[side][k] = false;
    const f = side ? G.f2 : G.f1, dir = f.facing;
    if (input.forward) held[side][dir > 0 ? 'right' : 'left'] = true;
    if (input.back) held[side][dir > 0 ? 'left' : 'right'] = true;
    for (const k of ['left', 'right', 'up', 'down']) if (input[k]) held[side][k] = true;
    const map = {pP: 'p', pK: 'k', pS: 's', pX: 'x', pZ: 'z', pE: 'evo', pSup: 'sup'};
    for (const [k, button] of Object.entries(map)) if (input[k]) press[side][button] = true;
  }
  function bebaAdvance(frames = 1, input = {}, opponentInput = {}) {
    if (!G) throw new Error('Start a BEBA review match first');
    G.paused = false;
    bebaDirections(bebaReviewSide, input);
    bebaDirections(1 - bebaReviewSide, opponentInput);
    for (let i = 0; i < frames; i++) step();
    held.forEach(h => BTN.forEach(k => h[k] = false));
    press = [{}, {}];
    G.paused = true;
    render();
    return bebaSnapshot();
  }
  async function bebaStart(options = {}) {
    await Beba.ready;
    const me = ROSTER.findIndex(r => r.spriteKey === 'beba');
    const other = ROSTER.findIndex(r => r.spriteKey === (options.opponent || 'carolluz'));
    if (me < 0 || other < 0) throw new Error('Requested fighter is absent from the source snapshot');
    bebaReviewSide = options.side === 1 ? 1 : 0;
    sel.mode = options.cpu ? 'cpu' : '2p'; sel.diff = options.difficulty || 'normal'; sel.stage = options.stage || Beba.arena;
    sel.picks = bebaReviewSide ? [other, me] : [me, other];
    startMatch(); showScreen('fight');
    G.stage = options.stage || Beba.arena; buildBg(G.stage);
    G.phase = 'fight'; G.phaseT = 0; G.paused = true; G.banner = null; G.hitstop = G.superFreeze = G.shake = 0;
    G.mode = options.cpu ? 'cpu' : '2p';
    const f = bebaFighter(), opponent = bebaOpponent();
    f.x = options.x ?? (bebaReviewSide ? 660 : 300); opponent.x = options.opponentX ?? (bebaReviewSide ? 580 : 380);
    f.facing = opponent.x >= f.x ? 1 : -1; opponent.facing = -f.facing;
    if (options.evolved) { f.meter = 100; formeUp(f); }
    if (options.opponentEvolved) { opponent.meter = 100; formeUp(opponent); }
    f.meter = options.meter ?? 100; opponent.meter = 0;
    G.hitstop = G.superFreeze = 0;
    P.length = FX.length = TX.length = 0;
    Beba.clearEvents();
    stopMusic(); render();
    return bebaSnapshot();
  }
  function bebaAction(type, options = {}) {
    const f = bebaFighter();
    f.bebaPoseOverride = null;
    if (options.ready) { f.stun = 0; f.atk = null; f.state = 'idle'; f.dirs = []; f.specialReadyTick = 0; f.specialAttack = null; }
    if (options.fullMeter) f.meter = 100;
    const input = {
      punch: {pP: true}, kick: {pK: true}, cpunch: {down: true, back: true, pP: true},
      sweep: {down: true, pK: true}, throw: {forward: true, pP: true}, rise: {down: true, pP: true},
      ranged: {pZ: true}, sbuff: {pS: true}, sup: {pX: true}, evolve: {down: true, pX: true}
    }[type];
    if (type === 'air') { bebaAdvance(4, {up: true}); return bebaAdvance(options.frames || 1, {pP: true}); }
    if (!input) throw new Error('Unknown BEBA action: ' + type);
    return bebaAdvance(options.frames || 1, input);
  }
  window.__bebaTest = {
    start: bebaStart, action: bebaAction, advance: bebaAdvance, snapshot: bebaSnapshot,
    setPose(name) { bebaFighter().bebaPoseOverride = name || null; render(); return bebaSnapshot(); },
    setMeter(value) { bebaFighter().meter = value; return bebaSnapshot(); },
    setState(state, options = {}) { const f = bebaFighter(); f.state = state; Object.assign(f, options); render(); return bebaSnapshot(); },
    place(x, otherX) { const f = bebaFighter(), o = bebaOpponent(); f.x = x; o.x = otherX; f.facing = o.x >= f.x ? 1 : -1; o.facing = -f.facing; render(); return bebaSnapshot(); },
    play() { bebaFighter().bebaPoseOverride = null; G.paused = false; return bebaSnapshot(); },
    pause() { G.paused = true; return bebaSnapshot(); },
    reset() { resetRound(); G.phase = 'fight'; G.paused = true; G.banner = null; render(); return bebaSnapshot(); },
    saveRoster() { save(); return bebaSnapshot(); },
    seedExistingProfile() { save(); const stored=JSON.parse(localStorage.getItem(KEY)); localStorage.setItem(KEY,JSON.stringify(stored.filter(r=>r.spriteKey!=='beba')));localStorage.setItem('beba-profile-sentinel','keep');return stored.length-1; },
    selection() {const i=ROSTER.findIndex(r=>r.spriteKey==='beba');sel.mode='2p';sel.picks=[i,0];showScreen('select');buildCards();setStep(1);refreshPicks();drawCards();const card=cards[i]?.el,grid=$('#roster');if(card&&grid){const pages=[...grid.querySelectorAll('.ppage')],p=pages.indexOf(card.parentElement);if(p>=0)grid.scrollLeft=p*grid.clientWidth;}Beba.paintNames();return bebaSnapshot();},
    profile() {const i=ROSTER.findIndex(r=>r.spriteKey==='beba');this.selection();schedaShow(i,{img:portraitOf('beba')});Beba.paintNames();return bebaSnapshot();},
    versus() {G.phase='vs';G.phaseT=65;G.paused=true;render();return bebaSnapshot();},
    get raw() { return {G, P, held, press, ROSTER, SPRITES, Beba, startAtk, formeUp, formeDown}; }
  };
  addEventListener('load', async () => {
    if (!bebaQuery.has('bebaPreview')) return;
    await bebaStart({evolved: bebaQuery.get('forma') === 'evoluta', opponent: bebaQuery.get('avversario') || 'carolluz', side: Number(bebaQuery.get('lato') || 0)});
    if (bebaQuery.get('play') === '1') G.paused = false;
  }, {once: true});
}
