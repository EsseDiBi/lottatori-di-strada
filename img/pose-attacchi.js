/* Pose d'attacco composte dagli sprite originali della forma in uso. */
(function(root){
  'use strict';

  const lowCache=new WeakMap();
  const airCache=new WeakMap();
  const ready=art=>art&&art.complete!==false&&art.width&&art.height;
  const anchor=art=>art.ax??0.5;

  function surface(width,height){
    const art=document.createElement('canvas');
    art.width=width;
    art.height=height;
    art.complete=true;
    const ctx=art.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    return {art,ctx};
  }

  function low(sprites){
    if(ready(sprites.pugnobasso)) return sprites.pugnobasso;
    const source=ready(sprites.pugno)?sprites.pugno:sprites.montante;
    if(!ready(source)) return null;
    const crouch=sprites.accovacciato;
    const proportion=ready(crouch)?crouch.height/source.height:0.73;
    const height=Math.max(1,Math.round(source.height*Math.max(0.61,Math.min(0.78,proportion))));
    let variants=lowCache.get(source);
    if(!variants){
      variants=new Map();
      lowCache.set(source,variants);
    }
    if(variants.has(height)) return variants.get(height);
    const lean=Math.round(source.height*0.05);
    const {art,ctx}=surface(source.width+lean,height);
    art.ax=source.width*anchor(source)/art.width;
    art.poseSource=source;

    // Keep the head's proportions while bringing the shoulder and fist down.
    const head=Math.max(1,Math.floor(source.height*0.22));
    for(let y=0;y<height;y++){
      const srcY=y<head?y:head+Math.floor((y-head)*(source.height-head)/(height-head));
      const leanX=Math.round(lean*Math.min(1,(height-1-y)/(height*0.7)));
      ctx.drawImage(source,0,srcY,source.width,1,leanX,y,source.width,1);
    }
    variants.set(height,art);
    return art;
  }

  function crop(source,ctx,pivot){
    const rgba=ctx.getImageData(0,0,source.width,source.height).data;
    let left=source.width,top=source.height,right=-1,bottom=-1;
    for(let y=0;y<source.height;y++) for(let x=0;x<source.width;x++){
      if(!rgba[(y*source.width+x)*4+3]) continue;
      left=Math.min(left,x);
      right=Math.max(right,x);
      top=Math.min(top,y);
      bottom=Math.max(bottom,y);
    }
    if(bottom<top) return null;
    left=Math.floor(Math.min(left,pivot-1));
    right=Math.ceil(Math.max(right,pivot+1));
    const {art,ctx:target}=surface(right-left+1,bottom-top+1);
    art.ax=(pivot-left)/art.width;
    target.drawImage(source,-left,-top);
    return art;
  }

  function air(sprites){
    const dedicated=ready(sprites.calcioaereo)?sprites.calcioaereo:sprites.calcioAereo;
    if(ready(dedicated)) return dedicated;
    const source=ready(sprites.calcio)?sprites.calcio:sprites.salto;
    if(!ready(source)) return null;
    if(airCache.has(source)) return airCache.get(source);

    // Tilt the approved kick towards the jump arc and preserve its facing anchor.
    const pad=Math.ceil(Math.max(source.width,source.height)*0.3);
    const {art,ctx}=surface(source.width+2*pad,source.height+2*pad);
    const sourceAnchor=source.width*anchor(source), pivot=pad+sourceAnchor;
    ctx.translate(pivot,pad+source.height);
    ctx.rotate(-Math.PI/13);
    ctx.drawImage(source,-sourceAnchor,-source.height);
    const pose=crop(art,ctx,pivot);
    if(pose) pose.poseSource=source;
    airCache.set(source,pose);
    return pose;
  }

  root.PoseAttacchi={low,air};
})(window);
