/* Coerenza delle campiture negli sprite dei lottatori, a partire dai PNG originali. */
(function(root){
  'use strict';

  const references = new Set(['biscio','giojj','giojj_rugby','frenchie','frenchie_uniforme']);
  const nonFighters = new Set(['gatti']);
  const nonFighterPath = /(?:^|\/)(?:fx|proj|arene|finali|vignette)\//i;
  const transformed = new Map();
  const unchanged = new WeakSet();
  const portraits = new WeakMap();
  const pixelBudget = 2_500_000;
  let cachedPixels = 0;

  function alreadyFlat(data){
    const shades = new Set();
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]<92) continue;
      shades.add((data[i]<<16)|(data[i+1]<<8)|data[i+2]);
      if(shades.size>150) return false;
    }
    return true;
  }

  function paint(ctx,width,height){
    const pixels = ctx.getImageData(0,0,width,height);
    const out = pixels.data;
    if(alreadyFlat(out)) return false;
    const source = new Uint8ClampedArray(out);
    const row = width*4;
    const neighbors = [-row-4,-row,-row+4,-4,4,row-4,row,row+4];
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const i = y*row+x*4;
      const a = source[i+3];
      if(a<24) continue;
      const r=source[i],g=source[i+1],b=source[i+2];
      if(Math.max(r,g,b)<25) continue;
      let red=r*2,green=g*2,blue=b*2,count=2;
      if(x>0&&x<width-1&&y>0&&y<height-1){
        for(const offset of neighbors){
          const n=i+offset;
          if(Math.abs(source[n+3]-a)>8) continue;
          if(Math.max(Math.abs(r-source[n]),Math.abs(g-source[n+1]),Math.abs(b-source[n+2]))>34) continue;
          red+=source[n]; green+=source[n+1]; blue+=source[n+2]; count++;
        }
      }
      // Gradini di luce comuni. Le due componenti cromatiche mantengono le tinte locali.
      const mid = (red+blue)/2;
      const light = 16*Math.round((mid+green)/(32*count));
      const redBlue = 16*Math.round((red-blue)/(16*count));
      const greenTint = 12*Math.round((green-mid)/(12*count));
      out[i]=light+(redBlue-greenTint)/2;
      out[i+1]=light+greenTint/2;
      out[i+2]=light-(redBlue+greenTint)/2;
    }
    ctx.putImageData(pixels,0,0);
    return true;
  }

  function sprite(image,key){
    if(!image||image.complete===false||!image.width||!image.height) return image;
    if(references.has(key)||nonFighters.has(key)||unchanged.has(image)) return image;
    const source=image.currentSrc||image.src;
    if(source&&!source.startsWith('data:')&&nonFighterPath.test(source)) return image;
    const saved=transformed.get(image);
    if(saved) return saved;
    const area=image.width*image.height;
    if(area>pixelBudget) return image;
    try{
      const canvas=document.createElement('canvas');
      canvas.width=image.width;
      canvas.height=image.height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0);
      if(!paint(ctx,canvas.width,canvas.height)){
        unchanged.add(image);
        return image;
      }
      while(cachedPixels+area>pixelBudget){
        const [old,oldCanvas]=transformed.entries().next().value;
        cachedPixels-=oldCanvas.width*oldCanvas.height;
        transformed.delete(old);
      }
      transformed.set(image,canvas);
      cachedPixels+=area;
      return canvas;
    }catch(error){
      unchanged.add(image);
      console.warn('Stile dei lottatori',error);
      return image;
    }
  }

  function portrait(image,key){
    if(!image||image.complete===false||!image.width||!image.height) return null;
    const art=sprite(image,key);
    if(!art) return null;
    if(art===image&&image.src) return image.src;
    if(!art.toDataURL) return null;
    let url=portraits.get(art);
    if(!url){
      url=art.toDataURL();
      portraits.set(art,url);
    }
    return url;
  }

  root.StileLottatori={sprite,portrait};
})(window);
