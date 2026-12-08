/* Frenchie — sprite originali, rugby e forma elastica. */
(function (root) {
  'use strict';
  const key = 'frenchie';
  const form = 'frenchie_uniforme';
  const arena = 'parigi-cartapesta';
  const background = 'img/arene/parigi-cartapesta.png';
  const fist = new Image();
  fist.src = 'img/frenchie/pugno-hydra.png';
  const poses = {
    guardia:.50, ritratto:.50, camminata1:.50, camminata2:.50, accovacciato:.48,
    parata:.48, pugno:.39, calcio:.33, montante:.45, sgambetto:.32, salto:.50,
    colpito:.51, aterra:.52, presa:.43, caricapugno:.52, lancio:.37,
    vittoria:.49, sconfitta:.50, super:.42, 'terzo-tempo':.50
  };
  const aliases = {
    caricacalcio:'caricapugno', ko:'colpito', provocazione:'guardia', rialzo:'accovacciato',
    stordito:'sconfitta', stordita:'sconfitta', rovescio:'lancio', paratabassa:'accovacciato',
    colpitobasso:'colpito', entrata:'camminata1', caricamentoLancio:'caricapugno',
    speciale:'terzo-tempo', super1:'caricapugno', super2:'super', tifo:'vittoria'
  };
  const rugby = root.GioJJ.rugbyMoves;
  const stats = root.GioJJ.stats;
  const preset = {
    ...root.GioJJ.preset, base:'FRENCHIE', spriteKey:key, size:1.13, suit:'#203356',
    accent:'#d74860', proj:rugby.proj, special:rugby.spName, superName:rugby.superName,
    bio:'Ex rugbista francese di Gallarate. Porta il terzo tempo in una Parigi costruita con cartone e cartapesta.'
  };
  const moves = {ranged:rugby.rangedKind, sp:rugby.spType, rName:rugby.rangedName,
    sName:rugby.spName, uName:rugby.upName, supName:rugby.superName};

  function pack(evolved) {
    const prefix = evolved ? 'uniforme' : 'rugby';
    const sprites = {}, anchors = {};
    for (const [pose, file] of Object.entries({...Object.fromEntries(Object.keys(poses).map(p=>[p,p])), ...aliases})) {
      sprites[pose] = 'img/frenchie/' + prefix + '-' + file + '.png';
      anchors[pose] = poses[file];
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
    if (fist.naturalWidth) {
      g.imageSmoothingEnabled=false;
      g.drawImage(fist,-20,-20,47,40);
    }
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
