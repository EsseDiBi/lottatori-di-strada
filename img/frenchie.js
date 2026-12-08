/* Frenchie — sprite originali, rugby e forma elastica. */
(function (root) {
  'use strict';
  const key = 'frenchie';
  const form = 'frenchie_uniforme';
  const arena = 'parigi-cartapesta';
  const background = 'img/arene/parigi-cartapesta.png';
  // Shared colour ramps for both outfits, the stretch sprites and the Hydra fist.
  const palette = [
    // Outlines and dark textiles.
    0x121019,0x211c2b,0x30293b,0x453951,0x594965,0x745f7e,0x947d94,
    0x1d2138,0x292d4b,0x373d61,0x4b547e,0x636e98,0x818bb1,
    0x32304e,0x493866,0x654e8a,0x866cac,0xa18ab9,
    // Skin, leather and gold details.
    0x38211b,0x553022,0x754028,0x955331,0xb7693c,0xcf8250,
    0xe59a60,0xf5af73,0xf6c48c,0xf7d7a6,0xf8e2bc,
    0x6a462a,0x926237,0xb78549,0xd4a45f,0xecc17a,0xf2d295,
    // Scarlet trim, cool whites and cream fabric.
    0x3c1628,0x622136,0x8e2832,0xb93b39,0xd34d41,0xe66a58,0xf0927c,
    0x645c71,0x837a8d,0xa698a5,0xc0adba,0xdacabf,0xece0d4,0xf7ede1,
    0x83705b,0xa58c6d,0xc5a783,0xdfc19a,0xf1d5ae,0xf7e5c4
  ].map(colour=>[colour>>16,(colour>>8)&255,colour&255]);
  const paletteIndex = new Int16Array(32*32*32).fill(-1);

  function paletteColour(r,g,b) {
    // All poses use the same lookup, including pixels on separately drawn arms.
    const key=((r>>3)<<10)|((g>>3)<<5)|(b>>3);
    if(paletteIndex[key]===-1){
      const red=((key>>10)<<3)+4, green=(((key>>5)&31)<<3)+4, blue=((key&31)<<3)+4;
      let best=Infinity;
      for(let i=0;i<palette.length;i++){
        const [pr,pg,pb]=palette[i];
        const distance=2*(red-pr)**2+4*(green-pg)**2+3*(blue-pb)**2;
        if(distance<best){ best=distance; paletteIndex[key]=i; }
      }
    }
    return palette[paletteIndex[key]];
  }

  function paintSprites(ctx,width,height) {
    const pixels=ctx.getImageData(0,0,width,height);
    const out=pixels.data, source=new Uint8ClampedArray(out);
    const row=width*4, neighbors=[-row-4,-row,-row+4,-4,4,row-4,row,row+4];
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const i=(y*width+x)*4;
      if(!source[i+3]) continue;
      const r=source[i],g=source[i+1],b=source[i+2];
      let red=r*2,green=g*2,blue=b*2,count=2;
      if(x>0&&x<width-1&&y>0&&y<height-1){
        // Fold small texture variations into the local colour, preserving hard edges.
        for(const offset of neighbors){
          const n=i+offset;
          if(source[n+3]!==source[i+3]) continue;
          if(Math.max(Math.abs(r-source[n]),Math.abs(g-source[n+1]),Math.abs(b-source[n+2]))>38) continue;
          red+=source[n]; green+=source[n+1]; blue+=source[n+2]; count++;
        }
      }
      const [pr,pg,pb]=paletteColour(red/count,green/count,blue/count);
      out[i]=pr; out[i+1]=pg; out[i+2]=pb;
    }
    ctx.putImageData(pixels,0,0);
  }

  function loadArt(name) {
    const image = new Image(), source = new Image();
    source.onload=()=>{
      try{
        const canvas=document.createElement('canvas');
        canvas.width=source.naturalWidth;
        canvas.height=source.naturalHeight;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(source,0,0);
        paintSprites(ctx,canvas.width,canvas.height);
        image.src=canvas.toDataURL();
      }catch(error){
        console.warn('Palette Frenchie',error);
        image.src=source.src;
      }
    };
    source.src='img/frenchie/'+name+'.png';
    return image;
  }
  const fist = loadArt('pugno-hydra');
  const arms = {
    rugby: {left:75, y:25, width:117, height:130, strip:loadArt('rugby-braccio'), hand:loadArt('rugby-pugno-elastico')},
    uniforme: {left:75, y:36.5, width:103, height:130, strip:loadArt('uniforme-braccio'), hand:loadArt('uniforme-pugno-elastico')}
  };
  const poses = {
    guardia:.50, ritratto:.50, camminata1:.50, camminata2:.50, accovacciato:.48,
    parata:.48, pugno:.39, calcio:.33, montante:.45, sgambetto:.32, salto:.50,
    colpito:.51, aterra:.52, presa:.43, caricapugno:.52, lancio:.37,
    vittoria:.49, sconfitta:.50, super:.42, 'terzo-tempo':.50, elastico:.39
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
    accent:'#d74860', proj:'frenchieFist', special:rugby.spName, superName:rugby.superName,
    bio:'Ex rugbista francese di Gallarate. Porta il terzo tempo in una Parigi costruita con cartone e cartapesta.'
  };
  const moves = {ranged:'frenchieFist', sp:rugby.spType, rName:'Jab elastico',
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
    definition.defMul*=.93;
    Object.assign(definition, {rangedKind:'frenchieFist', proj:'frenchieFist',
      rangedName:'Pugno a molla', projSpeed:34, projDmg:10, jumpV:-18,
      superName:'Hydra Fists'});
  }

  function tune(f, type, move) {
    if (type === 'ranged') Object.assign(move,{s:f.def.lvSP?9:11,a:18,r:16});
    if (type === 'sup' && f.def.lvSP) Object.assign(move,{s:13,a:40,r:25});
  }

  function shoulder(f, dir) {
    const art = f.def.lvSP ? arms.uniforme : arms.rugby;
    const scale = 196/131 * f.def.size;
    return {
      art, scale,
      x:f.x + dir*(art.left-art.width*poses.elastico)*scale,
      y:f.y + (art.y-art.height)*scale
    };
  }

  function startFist(f, projectiles) {
    const dir=f.facing, evolved=!!f.def.lvSP;
    const origin=shoulder(f,dir);
    projectiles.push({o:f,kind:'frenchieFist',dir,x:origin.x+dir*27,y:origin.y,
      vx:dir*(evolved?34:29),r:0,dmg:evolved?10:9,reach:evolved?420:325,elastic:true});
  }

  function stepFist(p,w) {
    const f=p.o;
    if (f.atk?.type!=='ranged' || ['hit','ko','down'].includes(f.state)) return true;
    const origin=shoulder(f,p.dir);
    p.y=origin.y+Math.min(29,Math.max(0,(p.x-origin.x)*p.dir)*.09);
    if (p.returning) return (p.x-origin.x)*p.dir<19;
    const limit=Math.min(p.reach,p.dir>0?w-14-origin.x:origin.x-14);
    if ((p.x-origin.x)*p.dir>=limit) {
      p.x=origin.x+p.dir*limit;
      retract(p);
    }
    return false;
  }

  function retract(p) {
    p.returning=true;
    p.vx=-p.dir*(p.o.def.lvSP?40:34);
  }

  function hydra(f, attack, projectiles) {
    const tick=attack.f-attack.m.s;
    if (tick<0 || tick>40 || tick%5) return;
    const lane=tick/5;
    const y=f.y-115+[0,-27,29,-48,13,-15,43,-35,0][lane];
    projectiles.push({o:f,kind:'frenchieFist',x:f.x+f.facing*54,y,
      vx:f.facing*(16+lane%3*3),dir:f.facing,dmg:lane===8?5:2.6,
      life:64,r:0,sup:true,lane});
  }

  // Draw the sleeve/arm texture in short overlapping slices so it deforms while staying attached.
  function drawStrip(g,image,length,startY,endY,thickness,wave,phase) {
    if (!image.naturalWidth || length<1) return;
    const step=8, column=Math.floor(image.width/2);
    const center=x=>{
      const t=x/length;
      return startY+(endY-startY)*t+Math.sin(Math.PI*t)*wave*Math.sin(t*7+phase);
    };
    for (let x=0;x<length;x+=step) {
      const width=Math.min(step,length-x);
      const y=center(x), slope=(center(x+width)-y)/width;
      g.save();
      g.transform(1,slope,0,1,x,y);
      g.drawImage(image,column,0,1,image.height,0,-thickness/2,width+.5,thickness);
      g.restore();
    }
  }

  function drawFist(g,p) {
    const {dir}=p, origin=shoulder(p.o,dir);
    const length=(p.x-origin.x)*dir;
    if (length<0) return;
    const {art,scale}=origin, h=art.strip.height*scale;
    const wrist=p.sup?23:art.hand.width*scale*.43;
    const wave=p.sup?26+(p.lane%3)*10:p.o.def.lvSP?13:7;
    g.save();
    g.translate(origin.x,0);
    g.scale(dir,1);
    g.imageSmoothingEnabled=false;
    const sleeve=p.sup?arms.rugby.strip:art.strip;
    drawStrip(g,sleeve,length-wrist+4,origin.y,p.y,h,wave,p.r*2.7+(p.lane||0));
    if (p.sup && fist.naturalWidth) {
      g.shadowColor=p.lane%2?'#ff9b48':'#fbd287';
      g.shadowBlur=7;
      g.drawImage(fist,length-23,p.y-20,47,40);
    } else if (art.hand.naturalWidth) {
      g.drawImage(art.hand,length-wrist,p.y-h/2,art.hand.width*scale,h);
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

  root.Frenchie={key,form,arena,stats,preset,moves,pack,evolve,tune,paintSprites,startFist,stepFist,retract,hydra,drawFist,registerArena};
})(window);
