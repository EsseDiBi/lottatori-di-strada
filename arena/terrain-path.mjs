// P5: deterministic ground navigation, independent of engine.
import {CELL,solidAt,hitsTerrain} from './terrain.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
function pointRect2(p,l,t,r,b){
  return (p.x-clamp(p.x,l,r))**2+(p.y-clamp(p.y,t,b))**2;
}
function pointSegment2(x,y,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const u=len?clamp(((x-a.x)*dx+(y-a.y)*dy)/len,0,1):0;
  return (x-a.x-u*dx)**2+(y-a.y-u*dy)**2;
}
function intersectsRect(a,b,l,t,r,d){
  let lo=0,hi=1;
  for(const [p,v,min,max] of [[a.x,b.x-a.x,l,r],[a.y,b.y-a.y,t,d]]){
    if(v===0){if(p<min||p>max)return false;continue}
    const u=(min-p)/v,w=(max-p)/v;
    lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
    if(lo>hi)return false;
  }
  return true;
}
function clearance2(a,b,l,t,r,d){
  if(intersectsRect(a,b,l,t,r,d))return 0;
  return Math.min(pointRect2(a,l,t,r,d),pointRect2(b,l,t,r,d),
    pointSegment2(l,t,a,b),pointSegment2(r,t,a,b),
    pointSegment2(l,d,a,b),pointSegment2(r,d,a,b));
}
function valid(t,p,r,m){
  return finite(p)&&p.x>=m&&p.x<=t.cols*CELL-m&&p.y>=m&&p.y<=t.rows*CELL-m&&!hitsTerrain(t,p.x,p.y,r);
}
// Continuous circle clearance against solid AABBs (tangency allowed).
export function clearGroundSegment(t,a,b,r,margin=r){
  if(!Number.isFinite(r)||r<=0||!Number.isFinite(margin)||margin<r||
     !valid(t,a,r,margin)||!valid(t,b,r,margin))return false;
  const x0=Math.max(0,Math.floor((Math.min(a.x,b.x)-r)/CELL)),x1=Math.min(t.cols-1,Math.floor((Math.max(a.x,b.x)+r)/CELL));
  const y0=Math.max(0,Math.floor((Math.min(a.y,b.y)-r)/CELL)),y1=Math.min(t.rows-1,Math.floor((Math.max(a.y,b.y)+r)/CELL));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
    if(solidAt(t,x,y)&&clearance2(a,b,x*CELL,y*CELL,(x+1)*CELL,(y+1)*CELL)<r*r)return false;
  return true;
}
// Four-neighbor center graph, short off-center connectors and line-of-sight
// smoothing. Waypoints exclude start, include goal. null is graph failure,
// not proof of geometric impossibility. Replan on damage/goal movement.
export function findGroundPath(t,start,goal,r,{margin=r}={}){
  if(!Number.isFinite(r)||r<=0||!Number.isFinite(margin)||margin<r)return null;
  if(!valid(t,start,r,margin)||!valid(t,goal,r,margin))return null;
  const clear=(a,b)=>clearGroundSegment(t,a,b,r,margin);
  if(clear(start,goal))return [{x:goal.x,y:goal.y}];
  const n=t.cols*t.rows,points=Array.from({length:n},(_,id)=>({
    x:clamp((id%t.cols+.5)*CELL,margin,t.cols*CELL-margin),
    y:clamp((Math.floor(id/t.cols)+.5)*CELL,margin,t.rows*CELL-margin)}));
  const ok=points.map(p=>valid(t,p,r,margin));
  const prev=new Int32Array(n).fill(-2),queue=[];
  for(let i=0;i<n;i++)if(ok[i]&&dist(start,points[i])<=2*CELL&&clear(start,points[i])){
    prev[i]=-1;queue.push(i);
  }
  let end=-1;
  for(let head=0;head<queue.length;head++){
    const id=queue[head],p=points[id],x=id%t.cols,y=Math.floor(id/t.cols);
    if(dist(p,goal)<=2*CELL&&clear(p,goal)){end=id;break}
    for(const [nx,ny] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
      if(nx<0||ny<0||nx>=t.cols||ny>=t.rows)continue;
      const next=ny*t.cols+nx;
      if(prev[next]!==-2||!ok[next]||!clear(p,points[next]))continue;
      prev[next]=id;queue.push(next);
    }
  }
  if(end<0)return null;
  const raw=[];for(let i=end;i>=0;i=prev[i])raw.push(points[i]);
  raw.reverse();raw.push({x:goal.x,y:goal.y});
  const route=[];let from=start;
  for(let i=0;i<raw.length;){
    let j=raw.length-1;while(j>i&&!clear(from,raw[j]))j--;
    route.push(raw[j]);from=raw[j];i=j+1;
  }
  return route;
}
