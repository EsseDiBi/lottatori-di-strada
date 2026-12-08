/* Frenchie — poses de Maurino, rugby de Gio JJ et forme élastique. */
(function (root) {
  'use strict';
  const key = 'frenchie';
  const form = 'frenchie_uniforme';
  const arena = 'parigi-cartapesta';
  const background = 'img/arene/parigi-cartapesta.png';
  const poses = ['accovacciato','aterra','calcio','camminata1','camminata2','caricacalcio',
    'colpito','guardia','ko','lancio','montante','parata','provocazione','pugno','rialzo',
    'ritratto','salto','sconfitta','sgambetto','stordito','super1','tifo','vittoria'];
  const aliases = {caricapugno:'guardia', rovescio:'pugno',
    paratabassa:'accovacciato', colpitobasso:'colpito', presa:'pugno', entrata:'provocazione',
    caricamentoLancio:'caricacalcio', speciale:'provocazione', super2:'pugno'};
  const rugby = root.GioJJ.rugbyMoves;
  const stats = root.GioJJ.stats;
  const preset = {
    ...root.GioJJ.preset, base:'FRENCHIE', spriteKey:key, size:1.13, suit:'#203356',
    accent:'#d74860', proj:rugby.proj, special:rugby.spName, superName:rugby.superName,
    bio:'Ex rugbista francese di Gallarate. Porta il terzo tempo in una Parigi costruita con cartone e cartapesta.'
  };
  const moves = {ranged:rugby.rangedKind, sp:rugby.spType, rName:rugby.rangedName,
    sName:rugby.spName, uName:rugby.upName, supName:rugby.superName};

  function pack(evolved, reference = {}) {
    const prefix = evolved ? 'uniforme' : 'rugby';
    const sprites = {}, anchors = {};
    for (const [pose, file] of Object.entries({...Object.fromEntries(poses.map(p=>[p,p])), ...aliases})) {
      sprites[pose] = 'img/frenchie/' + prefix + '-' + file + '.png';
      anchors[pose] = file==='guardia' ? .5 : reference[file] ?? .5;
    }
    return {...sprites, __ax:anchors};
  }

  function evolve(definition) {
    Object.assign(definition, {rangedKind:'frenchieFist', proj:'frenchieFist',
      rangedName:'Pugno a molla', projSpeed:18, projDmg:10, jumpV:-18,
      superName:'Hydra Fists'});
  }

  function tune(f, type, move) {
    if (type !== 'sup' || !f.def.lvSP) return;
    Object.assign(move, {s:13, a:40, r:25});
  }

  function hydra(f, attack, projectiles) {
    const tick = attack.f - attack.m.s;
    if (tick < 0 || tick > 40 || tick % 5) return;
    const lane = tick / 5;
    const y = f.y - 115 + [0,-27,29,-48,13,-15,43,-35,0][lane];
    projectiles.push({o:f, kind:'frenchieFist', x:f.x + f.facing*54, y,
      vx:f.facing*(16+lane%3*3), dir:f.facing, dmg:lane===8?6:3.2,
      life:64, r:0, sup:true, lane});
  }

  function arm(g, x0, y0, x1, y1, main, light, wave) {
    g.beginPath();
    g.moveTo(x0,y0);
    const bend = (x1-x0)*.35;
    g.bezierCurveTo(x0+bend,y0+wave,x1-bend,y1-wave,x1,y1);
    g.strokeStyle='#171528'; g.lineWidth=19; g.stroke();
    g.strokeStyle=main; g.lineWidth=14; g.stroke();
    g.strokeStyle=light; g.lineWidth=4; g.stroke();
  }

  function drawDrop(g, p) {
    const f=p.o, distance=Math.abs(p.x-f.x);
    if (distance>235 || p.vx*f.facing<=0) return;
    g.save();
    const reach=distance*(1-distance/300);
    arm(g,f.x+p.dir*12,f.y-63,f.x+p.dir*(40+reach),f.y-110,'#202c50','#c9bea4',26);
    g.restore();
  }

  function drawFist(g, p) {
    const f=p.o, dir=p.dir || Math.sign(p.vx);
    const colors=['#4569ba','#d9cdb2','#a93955'];
    const color=colors[(p.lane||0)%3];
    g.save();
    g.lineCap='round';
    const tail=p.sup?p.x-dir*(110+20*((p.lane||0)%4)):f.x+dir*27;
    arm(g,tail,p.sup?p.y+Math.sin(p.r)*29:f.y-119,p.x,p.y,color,'#fff0c1',26*Math.sin(p.r));
    g.translate(p.x,p.y);
    g.scale(dir,1);
    g.beginPath();
    g.moveTo(-20,-8); g.lineTo(-13,-17); g.lineTo(13,-18); g.lineTo(23,-10);
    g.lineTo(23,9); g.lineTo(14,17); g.lineTo(-9,17); g.lineTo(-20,8);
    g.closePath();
    g.fillStyle='#edb78b'; g.fill();
    g.strokeStyle='#1c162b'; g.lineWidth=4; g.stroke();
    g.fillStyle='#a46152'; g.fillRect(-8,8,22,6);
    g.fillStyle='#ffe2ad'; g.fillRect(6,-14,12,4);
    g.fillStyle=color; g.fillRect(-22,-7,8,15);
    g.restore();
  }

  function registerArena({STAGES,PAINT,BGDATA,BGIMG,THEMES,refresh}) {
    STAGES[arena]='Parigi di cartapesta';
    PAINT[arena]=PAINT.rugby;
    THEMES[arena]={...THEMES.rugby,bpm:111,seed:173};
    BGDATA[arena]=background;
    const image=new Image();
    BGIMG[arena]=image;
    image.onload=()=>refresh(arena);
    image.src=background;
  }

  root.Frenchie={key,form,arena,stats,preset,moves,pack,evolve,tune,hydra,drawDrop,drawFist,registerArena};
})(window);
