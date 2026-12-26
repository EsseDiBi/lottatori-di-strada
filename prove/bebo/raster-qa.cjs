'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(process.env.QA_ART_ROOT||'art/img/bebo'),manifest=JSON.parse(fs.readFileSync(process.env.QA_MANIFEST||'art/asset-manifest.json','utf8')),results=[];
async function inspect(file,rel){
 const bytes=fs.readFileSync(file),im=await loadImage(bytes),w=im.width,h=im.height,c=createCanvas(w,h),g=c.getContext('2d');g.drawImage(im,0,0);
 const d=g.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h),sha=crypto.createHash('sha256').update(bytes).digest('hex');
 let x0=w,y0=h,x1=-1,y1=-1,opaque=0,trans=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=d[(y*w+x)*4+3];if(!a)trans++;if(a>16){opaque++;mask[y*w+x]=1;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}}
 const corners=[0,w-1,(h-1)*w,w*h-1].map(i=>d[i*4+3]);
 const comps=[];
 for(let i=0;i<mask.length;i++) if(mask[i]){const stack=[i];mask[i]=0;let n=0;while(stack.length){const j=stack.pop(),x=j%w,y=Math.floor(j/w);n++;for(const q of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1])if(q>=0&&mask[q]){mask[q]=0;stack.push(q)}}comps.push(n)}
 comps.sort((a,b)=>b-a);const bbox=[x0,y0,x1-x0+1,y1-y0+1];
 return {rel,w,h,bbox,opaque,transparentFraction:trans/(w*h),corners,largestFraction:comps[0]/opaque,componentsLarger20:comps.filter(n=>n>20),sha,manifest:manifest.poses?.[rel]?.bodyBounds||null};
}
(async()=>{
 for(const form of ['base','evo','fx'])for(const n of fs.readdirSync(path.join(root,form)).filter(n=>n.endsWith('.png'))){const rel=form+'/'+n;results.push(await inspect(path.join(root,rel),rel))}
 const issues=[];const pose=results.filter(r=>/^(base|evo)\//.test(r.rel));
 for(const x of pose){
   if(x.w!==manifest.forms[x.rel.split('/')[0]].width||x.h!==manifest.forms[x.rel.split('/')[0]].height)issues.push([x.rel,'canvas size']);
   if(x.opaque<3500||x.transparentFraction<.25)issues.push([x.rel,'alpha or sparse']);
   if(x.corners.some(v=>v>16))issues.push([x.rel,'opaque corner']);
   if(x.bbox[0]<=0||x.bbox[1]<=0||x.bbox[0]+x.bbox[2]>=x.w)issues.push([x.rel,'edge clipping']);
   if(x.bbox[1]+x.bbox[3]!==x.h)issues.push([x.rel,'misaligned floor']);
   if(x.manifest&&x.manifest.some((v,i)=>Math.abs(v-x.bbox[i])>1))issues.push([x.rel,'manifest bbox mismatch']);
   if(!/super|trasformazione|tastiera/.test(x.rel)&&x.largestFraction<.97)issues.push([x.rel,'disconnected component',x.largestFraction,x.componentsLarger20]);
 }
 const dup=pose.filter((x,i)=>pose.findIndex(y=>y.sha===x.sha)!==i);
 if(dup.length)issues.push(['duplicate pose SHA',dup.map(x=>x.rel)]);
 const fx=results.filter(r=>r.rel.startsWith('fx/'));for(const x of fx)if(x.opaque<500||x.transparentFraction<.1)issues.push([x.rel,'missing/opaque effects']);
 const report={root,poses:pose.length,fx:fx.length,issues,results};fs.writeFileSync('qa/raster-qa.json',JSON.stringify(report,null,2));console.log(JSON.stringify({poses:pose.length,fx:fx.length,issues,guards:pose.filter(x=>x.rel.includes('guardia'))},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
