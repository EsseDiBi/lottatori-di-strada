(() => {
  'use strict';
  const key = 'ape', form = 'ape_mutante', arena = 'bustoarsizio';
  const stats = {forza: 6, resistenza: 7, velocita: 5, agilita: 5};
  const moves = {ranged:'apeNigiri', rName:'Onda di nigiri', sp:'sbuff',
    sName:'Lancio dell’hamburger', uName:'Montante del terzo tempo', supName:'Giropizza'};
  const bio = 'Simpatico rugbista con un appetito da terzo tempo.';
  const origin = 'Al SuperMegaSushi, un all you can eat di Rescaldina, APE ingoia un’ape mutante insieme a un nigiri. La puntura lo trasforma in un’ape umanoide.';
  const preset = {base:'APE', spriteKey:key, group:'Rugby', division:'Golosi', kind:'hoodie', size:1.08, glasses:true,
    suit:'#f5efea', top:'#ffffff', legs:'#365688', shoes:'#dcd4c9', skin:'#db9a6f',
    hair:'#564d49', accent:'#eab84d', proj:moves.ranged, special:moves.sName,
    superName:moves.supName, bio};
  const poses = {
    guard:'guardia guardia2 entrata',
    walk1:'camminata camminata1', walk2:'camminata2', jump:'salto',
    block:'parata paratabassa accovacciato rialzo',
    punch:'pugno rovescio presa', kick:'calcio sgambetto',
    lunge:'sfondamento montante', hit:'colpito colpitobasso stordito sconfitta',
    down:'aterra ko', win:'vittoria vittoria2 provocazione', portrait:'ritratto',
    windup:'caricapugno caricacalcio caricamentoLancio super1',
    launch:'lancio speciale super2'
  };
  const assets = ['nigiri','pizza','miele','pungiglione','hamburger',
    'miele-impatto','hamburger-impatto','miele-residuo','miele-scia'];
  const art = {};
  for (const asset of assets) {
    art[asset] = new Image();
    art[asset].src = 'img/ape/' + asset + '.png';
  }
  function pack(evolved) {
    const sprites = {}, anchors = {};
    for (const [file, names] of Object.entries(poses)) {
      for (const name of names.split(' ')) {
        sprites[name] = 'img/ape/' + (evolved ? 'evolved-' : 'base-') + file + '.png';
        anchors[name] = name === 'sfondamento' ? 0.44 : 0.5;
      }
    }
    if(evolved){
      sprites.mieleCarica='img/ape/evolved-miele-carica.png';
      sprites.mieleLancio='img/ape/evolved-miele-lancio.png';
      anchors.mieleLancio=0.45;
      sprites.sciameLancio='img/ape/evolved-sciame-lancio.png';
      anchors.sciameLancio=0.56;
    } else {
      sprites.burgerCarica='img/ape/base-burger-carica.png';
      sprites.burgerLancio='img/ape/base-burger-lancio.png';
      anchors.burgerLancio=0.43;
      sprites.pizzaLancio='img/ape/base-pizza-lancio.png';
    }
    sprites.__ax = anchors;
    return sprites;
  }
  function evolve(def) {
    Object.assign(def,{rangedKind:'apeHoney', proj:'apeHoney', rangedName:'Getto di miele',
      spType:'sfonda', spName:'Affondo di pungiglione', special:'Affondo di pungiglione',
      upName:'Ronzio ascendente', superName:'Sciame di pungiglioni', jumpV:-12.5});
  }
  function floor(f, ground) {
    return f.def.spriteKey === key && f.def.lvSP === form ? ground - 46 : ground;
  }
  function burger(f, projectiles) {
    projectiles.push({o:f, kind:'apeBurger', x:f.x+f.facing*66, y:f.y-105,
      vx:f.facing*12, vy:-2.3, g:0.11, dmg:13, life:42, bk:1.22, r:0});
  }
  function impact(p, blocked) {
    if (p.kind !== 'apeHoney' && p.kind !== 'apeBurger') return null;
    const honey = p.kind === 'apeHoney';
    return {x:p.x,y:p.y,vx:0,vy:0,life:blocked?15:24,
      apeImpact:{honey,blocked,dir:Math.sign(p.vx)||1}};
  }
  function attackPose(f, sprites, early) {
    const type = f.atk.type;
    const evolved = f.def.lvSP === form;
    if(type==='sbuff') return early?sprites.burgerCarica:sprites.burgerLancio;
    if(type==='ranged'&&evolved) return early?sprites.mieleCarica:sprites.mieleLancio;
    if(type==='sup') return evolved
      ? (early?sprites.mieleCarica:sprites.sciameLancio)
      : (early?sprites.guardia:sprites.pizzaLancio);
    return early?sprites.guardia:sprites.lancio;
  }
  function drawImpact(ctx, p) {
    const {honey,blocked,dir} = p.apeImpact;
    const im = art[honey?'miele-impatto':'hamburger-impatto'];
    if (!im.complete || !im.naturalWidth) return;
    const duration = blocked?15:24;
    const t = 1-p.life/duration;
    const w = (blocked?105:158)*(0.72+t*0.52);
    const h = w*im.height/im.width;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(Math.round(p.x),Math.round(p.y+t*12));
    ctx.scale(dir,1);
    ctx.globalAlpha = Math.min(1,p.life/8);
    ctx.drawImage(im,-w/2,-h/2,w,h);
    ctx.restore();
  }
  function drawSticky(ctx, f) {
    const im=art['miele-residuo'];
    if (!f.apeHoney || !im.complete || !im.naturalWidth) return;
    const w=66, h=w*im.height/im.width;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha *= Math.min(0.9,f.apeHoney/12);
    ctx.drawImage(im,Math.round(f.x-w/2),Math.round(f.y-142+(72-f.apeHoney)*0.43),w,h);
    ctx.restore();
  }
  function superMove(f, a, P) {
    const wave = a.f - a.m.s;
    if (wave < 0 || wave > 20 || wave % 4) return;
    const evolved = f.def.lvSP === form;
    for (let lane = -1; lane <= 1; lane++) {
      P.push({o:f, kind:evolved?'apeSting':'apePizza', x:f.x+f.facing*66,
        y:f.y-110+lane*26, vx:f.facing*(12+wave/4), vy:lane*0.9,
        dmg:evolved?1.9:1.7, life:64, r:0, sup:true});
    }
  }
  const projectileAssets = {apeNigiri:'nigiri',apePizza:'pizza',apeHoney:'miele',apeSting:'pungiglione',apeBurger:'hamburger'};
  function drawProjectile(ctx, p) {
    const asset = projectileAssets[p.kind];
    if (!asset) return false;
    const im = art[asset];
    if (!im.complete || !im.naturalWidth) return false;
    const dir = Math.sign(p.vx) || 1;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(p.x,p.y);
    ctx.scale(dir,1);
    if (asset === 'pizza') ctx.rotate(p.r*1.7);
    if (asset === 'nigiri') {
      for (let i=4; i>=0; i--) ctx.drawImage(im,-15-i*17,-9+Math.round(Math.sin(p.r-i)*12),32,18);
    } else if (asset === 'miele') {
      const trail=art['miele-scia'];
      if(trail.complete&&trail.naturalWidth){
        ctx.globalAlpha *= 0.74;
        ctx.drawImage(trail,-98,-16,81,31);
        ctx.globalAlpha /= 0.74;
      }
      ctx.drawImage(im,-35,-23,70,46);
    } else if (asset === 'hamburger') {
      ctx.rotate(Math.sin(p.r*2.7)*0.38);
      ctx.drawImage(im,-35,-26,70,52);
    } else {
      ctx.drawImage(im,-21,-14,42,28);
    }
    ctx.restore();
    return true;
  }
  window.Ape = {key,form,arena,bio,origin,stats,moves,preset,pack,evolve,floor,superMove,burger,attackPose,impact,drawImpact,drawSticky,drawProjectile};
})();
