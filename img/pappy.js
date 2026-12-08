/* Pappy — operaio ed ex uomo di linea dei Rugbysti. */
const Pappy = (() => {
  const arena = 'fabbrica-busto';
  const form = 'pappy_42';
  const stats = {forza:7, resistenza:7, velocita:5, agilita:5};
  const filettatura='filettatura';
  const moves = {ranged:'scatacrunch', sp:filettatura, rName:'SCATACRUNCH',
    sName:'Fuori filettatura', uName:'Montante a cricchetto', supName:'Turno di notte'};
  const preset = {base:'PAPPY', spriteKey:'pappy', kind:'suit', size:1.12, suit:'#294c79',
    legs:'#254270', top:'#e69268', accent:'#edb851', proj:moves.ranged,
    special:moves.sName, superName:moves.supName,
    bio:'Operaio dal cuore d’oro ed ex giocatore di football americano. Per i Rugbysti rimette la maglia 42.'};
  const effects = {};
  for (const name of ['crack','dust','rupture','glint','impact','debris']) {
    const image=new Image();
    image.src='img/pappy/fx-'+name+'.png';
    effects[name]=image;
  }
  const poses = {
    guardia:'guard', ritratto:'portrait', entrata:'walk1', camminata:'walk1', camminata1:'walk1',
    camminata2:'walk2', accovacciato:'crouch', parata:'block', paratabassa:'crouch',
    pugno:'punch', rovescio:'kick', calcio:'kick', montante:'rise', sgambetto:'sweep',
    salto:'jump', colpito:'hit', colpitobasso:'hit', stordito:'hit', sconfitta:'hit',
    aterra:'down', ko:'down', rialzo:'crouch', presa:'grab', caricapugno:'windup',
    caricacalcio:'windup', lancio:'throw', vittoria:'win', provocazione:'win',
    tifo:'win', padella1:'windup', padella2:'kick', sfondamento:'dash', super1:'charge',
    super2:'dash', scavo:'dig', emersione:'burst'
  };

  const wrenchFrames = {innesto:.40, sforzo:.48, tensione:.44, scatto:.38, rinculo:.63, ripresa:.40};

  function pack(evolved) {
    const prefix = evolved ? '42' : 'base';
    const sprites = {}, anchors = {};
    for (const [pose, file] of Object.entries(poses)) {
      sprites[pose] = 'img/pappy/' + prefix + '-' + file + '.png';
      anchors[pose] = .5;
    }
    if (!evolved) {
      for (const [phase, anchor] of Object.entries(wrenchFrames)) {
        const pose='filettatura_'+phase;
        sprites[pose]='img/pappy/base-'+pose+'.png';
        anchors[pose]=anchor;
      }
    }
    return {...sprites, __ax:anchors};
  }

  function evolve(d) {
    Object.assign(d, {spType:'sfonda', spName:'Blocco di linea', special:'Blocco di linea',
      upName:'Slancio del 42', superName:'Carica del 42', accent:'#e04f68'});
  }

  function underground(f) {
    const a = f.atk;
    return f.def.spriteKey === 'pappy' && a?.type === 'ranged' && a.f >= 13 && a.f < a.m.s;
  }

  function tune(f, type, m) {
    const base = !f.def.lvSP;
    if (type === 'ranged') Object.assign(m,{s:39,a:6,r:24});
    if (type === 'sup') Object.assign(m,base ? {s:19,a:9,r:24} : {s:24,a:17,r:26});
    if (base && type === 'punch') Object.assign(m,{s:5,dmg:6,reach:94});
    if (!base && type === 'sfonda') Object.assign(m,{s:11,r:22,dmg:10});
  }

  function drawEffect(g,name,x,y,width,height,opacity=1,dir=1) {
    const sprite=effects[name];
    if (!sprite.complete || !sprite.naturalWidth) return;
    g.save();
    g.translate(x,y);
    g.scale(dir,1);
    g.globalAlpha*=opacity;
    g.imageSmoothingEnabled=false;
    g.drawImage(sprite,-width/2,-height,width,height);
    g.restore();
  }

  function motion(f, o, a, env) {
    const {W,GROUND,G,tone,floatText} = env;
    if (a.type === 'ranged') {
      f.vx = 0;
      if (a.f === 13) {
        a.entry = f.x;
        a.exit = Math.max(55,Math.min(W-55,f.x+Math.max(-395,Math.min(395,o.x-f.x))));
        a.digDir = Math.sign(a.exit-a.entry) || f.facing;
        tone('triangle',100,48,.15,.07);
      }
      if (underground(f)) {
        const progress = (a.f-13)/(a.m.s-13);
        f.x = a.entry + (a.exit-a.entry)*progress;
      }
      if (a.f === a.m.s) {
        f.x = a.exit;
        tone('sawtooth',144,45,.29,.12);
        floatText('SCATACRUNCH!',f.x,GROUND-212,'#ffc34a',29,44);
        G.shake = Math.max(G.shake,8);
      }
      return true;
    }
    if (a.type === filettatura) {
      const {s,a:active}=a.m, recovery=a.f-s-active;
      if (!a.dir) a.dir=f.facing;
      f.vx=!a.hit && recovery>0 && recovery<=8 ? -2.4*a.dir : 0;
      if (a.f===8) {
        floatText('GNÈÈÈK…',f.x+a.dir*35,f.y-205,'#ffe19b',21,15);
        tone('sawtooth',86,134,.22,.07);
      }
      if (a.f===s) tone('triangle',420,120,.16,.13);
      if (recovery===1 && !a.hit) {
        a.m.r+=6;
        floatText('SDENG!',f.x+a.dir*62,f.y-174,'#ffc34a',22,21);
      }
      if (recovery===14) floatText('Era solo un po’ duro.',f.x,f.y-228,'#ffe19b',16,38,'balloon');
      return true;
    }
    if (a.type !== 'sup') return false;
    const evolved = !!f.def.lvSP;
    if (!a.dir) a.dir=f.facing;
    f.vx = evolved && a.f>a.m.s && a.f<=a.m.s+a.m.a && !a.hit ? a.dir*17 : 0;
    if (evolved && a.f===a.m.s-5) tone('triangle',540,970,.11,.07);
    return true;
  }

  function specialHit(f,o,a,{G,GROUND,hit,hurt,ov,floatText,tone}) {
    const m=a.m;
    if (a.hit || ['ko','down'].includes(o.state) || underground(o)) return;
    if (a.type==='ranged') {
      if (a.f<m.s || a.f>=m.s+m.a || !o.onGround || Math.abs(o.x-a.exit)>59) return;
      a.hit=true;
      a.impact={x:o.x,y:o.y-49,frame:a.f};
      hit(f,o,f.def.lvSP?12:11,5,24,{proj:true,heavy:true,launch:true,drawnImpact:true,y:GROUND-65,dirx:a.digDir});
      if (o.state==='hit') o.vy=Math.min(o.vy,-13);
      return;
    }
    if (a.type===filettatura) {
      if (a.f<=m.s || a.f>m.s+m.a) return;
      const start=f.x+a.dir*18, end=f.x+a.dir*132;
      if (!ov({x0:Math.min(start,end),x1:Math.max(start,end),y0:f.y-157,y1:f.y-67},hurt(o))) return;
      a.hit=true;
      a.impact={x:o.x,y:o.y-106,frame:a.f};
      hit(f,o,12,10,26,{heavy:true,launch:true,drawnImpact:true,y:f.y-106,dirx:a.dir});
      if (o.state==='hit') floatText('SDENG–SBAM!',o.x,o.y-216,'#ffc34a',28,40);
      return;
    }
    const evolved=!!f.def.lvSP;
    if (a.f<=m.s || a.f>m.s+m.a) return;
    const reach=evolved?103:154;
    const end=f.x+a.dir*reach;
    if (!ov({x0:Math.min(f.x,end),x1:Math.max(f.x,end),y0:f.y-153,y1:f.y-45},hurt(o))) return;
    a.hit=true;
    f.vx=0;
    a.impact={x:o.x,y:o.y-92,frame:a.f};
    hit(f,o,evolved?20:21,evolved?16:12,36,{sup:true,heavy:true,launch:true,drawnImpact:true,y:f.y-105,dirx:a.dir});
    if (o.state==='hit') {
      floatText(evolved?'KABOOOM!':'SBAM SDENG!',o.x,o.y-223,'#ffc34a',34,55);
      tone('sawtooth',100,25,.45,.17);
      G.shake=Math.max(G.shake,17);
    }
  }

  function drawGround(g,f,x,y) {
    const a=f.atk;
    if (a?.type!=='ranged') {
      if (a?.type==='sup' && f.def.lvSP && f.vx) {
        drawEffect(g,'dust',x-a.dir*40,y+3,75,31,.7,a.dir);
      }
      return false;
    }
    const hidden=underground(f);
    if (a.entry===undefined) return false;
    const end=hidden?x:a.exit;
    const distance=Math.abs(end-a.entry);
    const age=a.f-a.m.s;
    const fade=age<6?1:Math.max(0,1-(age-6)/17);
    if (distance>3 && fade) drawEffect(g,'crack',(end+a.entry)/2,y+7,distance,17,fade,a.digDir);
    const entryAge=a.f-13;
    if (entryAge<20) {
      const progress=entryAge/20;
      const lift=Math.sin(Math.PI*progress);
      const opacity=1-progress*progress;
      drawEffect(g,'rupture',a.entry,y+7,155+48*lift,62+74*lift,opacity,a.digDir);
      drawEffect(g,'debris',a.entry+a.digDir*18,y-12-54*lift,112+56*lift,56+25*lift,opacity,a.digDir);
    }
    if (hidden) drawEffect(g,'dust',x,y+3,54+5*(a.f%6),27,.82,a.digDir);
    if (age>=0 && age<16) drawEffect(g,'rupture',a.exit,y+6,150+age*3,90+age*.8,1-age/16,a.digDir);
    return hidden;
  }

  function pose(f,sp) {
    const a=f.atk;
    if (a?.type==='ranged') {
      if (a.f<a.m.s) return sp.scavo;
      if (a.f<a.m.s+11) return sp.emersione;
      return sp.accovacciato;
    }
    if (a?.type===filettatura) {
      const active=a.f-a.m.s;
      if (a.f<7) return sp.filettatura_innesto;
      if (a.f<13) return sp.filettatura_sforzo;
      if (active<=0) return sp.filettatura_tensione;
      if (active<=a.m.a) return sp.filettatura_scatto;
      if (active<=a.m.a+9) return sp.filettatura_rinculo;
      return sp.filettatura_ripresa;
    }
    if (a?.type==='sup') return a.f<=a.m.s
      ? (f.def.lvSP?sp.super1:sp.caricapugno)
      : (f.def.lvSP?sp.super2:sp.padella2);
    return null;
  }

  function drawFront(g,f,x,y,sc) {
    const a=f.atk;
    const charge=f.def.lvSP && a?.type==='sup' && a.f>=a.m.s-5 && a.f<=a.m.s+2;
    const idle=f.def.lvSP && f.state==='idle' && f.t%110<7;
    const burst=f.def.lvSP && a?.type==='ranged' && a.f>=a.m.s && a.f<a.m.s+7;
    if (charge || idle || burst) {
      const px=x+f.facing*(charge?46:20)*sc;
      const py=y-(charge?106:burst?121:188)*sc;
      drawEffect(g,'glint',px,py,36*sc,36*sc);
    }
    if (a?.impact) {
      const {x:ix,y:iy,frame}=a.impact, age=a.f-frame;
      if (age<8) drawEffect(g,'impact',ix,iy+20,80+age*6,80+age*6,1-age/8);
      if (age<14 && a.type==='ranged') drawEffect(g,'debris',ix,iy+40,140+age*4,88,1-age/14);
    }
  }

  function registerArena({STAGES,PAINT,BGDATA,BGIMG,THEMES,refresh}) {
    STAGES[arena]='Fabbrica di Busto Arsizio';
    PAINT[arena]=PAINT.rugby;
    THEMES[arena]={...THEMES.rugby,bpm:102,seed:142};
    const background='img/arene/fabbrica-busto.png';
    BGDATA[arena]=background;
    const image=new Image();
    BGIMG[arena]=image;
    image.onload=()=>refresh(arena);
    image.src=background;
  }

  return {arena,form,stats,moves,preset,pack,evolve,underground,tune,motion,
    specialHit,drawGround,pose,drawFront,registerArena};
})();
