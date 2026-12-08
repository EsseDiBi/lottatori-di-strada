/* Technical extraction of drawn BUDDY atlases; this script does not draw art. */
'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const {PNG} = require('pngjs');
const POSES = ['guard','punch','kick','crouch','sweep','air','rise','grab','block','hit','down','win','ranged','special','super'];
const EFFECTS = ['ball','beer','dharma','lotus','impact','aura','trail','root'];
const ALPHA = 24;
// For floating/crossed-leg poses the bottom silhouette is not a planted foot.
// Axes are visually estimated at the torso/pelvis and must be checked in arena.
const MANUAL_ANCHORS = {
  base:{air:.44,special:.40},
  gold:{guard:.50,punch:.43,kick:.37,crouch:.44,sweep:.38,air:.47,rise:.48,grab:.40,block:.52,hit:.50,down:.50,win:.50,ranged:.40,special:.42,super:.50}
};

function parseArgs(args) {
  const result = {source:args.shift(), out:'img/buddy', proofs:'prove/buddy', form:'base', height:140, tolerance:30};
  while(args.length) { const key=args.shift(); if(!key.startsWith('--')) throw Error('Unexpected argument '+key); result[key.slice(2)]=args.shift(); }
  if(!result.source) throw Error('Usage: node tools/buddy-cut-atlas.cjs atlas.png --form base|gold|fx [--out img/buddy] [--height 140] [--background RRGGBB] [--tolerance 30] [--cells cells.json]');
  if(!['base','gold','fx'].includes(result.form)) throw Error('Unknown form '+result.form);
  result.height=Number(result.height); result.tolerance=Number(result.tolerance);
  return result;
}

// Flood only edge-connected background: dark ink enclosed inside a figure stays intact.
function clearBackground(png, hex, tolerance) {
  const bg=hex.replace('#','').match(/../g).map(x=>parseInt(x,16));
  if(bg.length!==3||bg.some(Number.isNaN)) throw Error('Invalid background RGB');
  const {width:w,height:h,data}=png, seen=new Uint8Array(w*h), queue=new Int32Array(w*h);
  let head=0,tail=0;
  function enqueue(x,y) {const n=y*w+x;if(seen[n])return;seen[n]=1;const i=n*4;
    if(data[i+3]<=ALPHA||Math.max(Math.abs(data[i]-bg[0]),Math.abs(data[i+1]-bg[1]),Math.abs(data[i+2]-bg[2]))<=tolerance)queue[tail++]=n;}
  for(let x=0;x<w;x++){enqueue(x,0);enqueue(x,h-1);}for(let y=0;y<h;y++){enqueue(0,y);enqueue(w-1,y);}
  while(head<tail){const n=queue[head++],x=n%w,y=Math.floor(n/w);data[n*4+3]=0;if(x)enqueue(x-1,y);if(x<w-1)enqueue(x+1,y);if(y)enqueue(x,y-1);if(y<h-1)enqueue(x,y+1);}
}

function boundingBox(png) {
  let x0=png.width,y0=png.height,x1=-1,y1=-1;
  for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++)if(png.data[(y*png.width+x)*4+3]>ALPHA){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  if(x1<0)throw Error('Empty atlas cell');return {left:x0,top:y0,width:x1-x0+1,height:y1-y0+1};
}
function footAnchor(png,b) {
  let left=b.width,right=-1;const band=Math.max(2,Math.round(b.height*.06));
  for(let y=b.top+b.height-band;y<b.top+b.height;y++)for(let x=b.left;x<b.left+b.width;x++)if(png.data[(y*png.width+x)*4+3]>ALPHA){left=Math.min(left,x-b.left);right=Math.max(right,x-b.left);}
  return right<left?.5:(left+right+1)/(2*b.width);
}

async function cutAtlas(options) {
  const input=PNG.sync.read(await fs.readFile(options.source));
  const effects=options.form==='fx',cols=effects?4:5,rows=effects?2:3,names=effects?EFFECTS:POSES;
  const custom=options.cells?JSON.parse(await fs.readFile(options.cells,'utf8')):null;
  const frames=[];
  for(let i=0;i<names.length;i++) {
    const col=i%cols,row=Math.floor(i/cols);
    const cell=custom?.[names[i]]||{left:Math.round(col*input.width/cols),top:Math.round(row*input.height/rows),width:Math.round((col+1)*input.width/cols)-Math.round(col*input.width/cols),height:Math.round((row+1)*input.height/rows)-Math.round(row*input.height/rows)};
    const buffer=await sharp(options.source).extract(cell).png().toBuffer(),png=PNG.sync.read(buffer);
    // Generated transparent atlases retain low-alpha RGB noise in their empty
    // areas. Removing invisible alpha residue prevents false bounds/halos.
    for(let n=3;n<png.data.length;n+=4)if(png.data[n]<=ALPHA)png.data[n]=0;
    if(options.background)clearBackground(png,options.background,options.tolerance);
    const box=boundingBox(png),anchor=MANUAL_ANCHORS[options.form]?.[names[i]]??(names[i]==='down'?.5:footAnchor(png,box));
    const edgeTouch=box.left===0||box.top===0||box.left+box.width===cell.width||box.top+box.height===cell.height;
    frames.push({name:names[i],cell,box,anchor,edgeTouch,png});
  }
  const scale=effects?1:options.height/frames[0].box.height;
  await fs.mkdir(options.out,{recursive:true});
  await fs.mkdir(options.proofs||options.out,{recursive:true});
  const output={source:path.resolve(options.source),grid:[cols,rows],form:options.form,scale,guardHeight:effects?null:options.height,anchorMethod:'bottom-six-percent midpoint, overridden by visual torso/pelvis axes for base air/special and all gold; review in arena',frames:{},__ax:{}};
  const thumbs=[];
  for(const f of frames) {
    const file=effects?f.name+'.png':options.form+'-'+f.name+'.png';
    const width=Math.max(1,Math.round(f.box.width*scale)),height=Math.max(1,Math.round(f.box.height*scale));
    const buffer=await sharp(PNG.sync.write(f.png)).extract(f.box).resize(width,height,{kernel:'nearest'}).png().toBuffer();
    await fs.writeFile(path.join(options.out,file),buffer);
    output.__ax[f.name]=Number(f.anchor.toFixed(5));
    output.frames[file]={width,height,cell:f.cell,sourceBox:{left:f.cell.left+f.box.left,top:f.cell.top+f.box.top,width:f.box.width,height:f.box.height},anchor:output.__ax[f.name],edgeTouch:f.edgeTouch};
    if(f.edgeTouch)console.warn('REVIEW: '+file+' touches cell border; inspect for clipping');
    const thumb=await sharp(buffer).resize({width:200,height:200,fit:'inside',kernel:'nearest'}).png().toBuffer();
    const meta=await sharp(thumb).metadata();thumbs.push({input:thumb,left:(frames.indexOf(f)%cols)*220+Math.round((220-meta.width)/2),top:Math.floor(frames.indexOf(f)/cols)*220+Math.round((220-meta.height)/2)});
  }
  await fs.writeFile(path.join(options.proofs||options.out,options.form+'-anchors.json'),JSON.stringify(output,null,2)+'\n');
  await sharp({create:{width:cols*220,height:rows*220,channels:4,background:'#78888e'}}).composite(thumbs).png().toFile(path.join(options.proofs||options.out,options.form+'-contact.png'));
  console.log(JSON.stringify({form:options.form,scale,guardHeight:output.guardHeight,anchors:output.__ax,edgeTouch:Object.entries(output.frames).filter(([,f])=>f.edgeTouch).map(([name])=>name)},null,2));
  return output;
}
if(require.main===module)cutAtlas(parseArgs(process.argv.slice(2))).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={cutAtlas,clearBackground,boundingBox,footAnchor,POSES,EFFECTS};
