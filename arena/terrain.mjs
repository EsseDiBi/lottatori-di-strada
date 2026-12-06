// P5 candidate: sparse, serializable grid. No dependency on the current engine.
export const CELL=32, CELL_HP=30;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createTerrain(cols,rows,solid=[]){
  if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1)throw new RangeError('grid dimensions');
  const cells=Array(cols*rows).fill(0);
  for(const [x,y] of solid){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=cols||y>=rows)throw new RangeError('cell coordinates');
    cells[y*cols+x]=CELL_HP;
  }
  return {cols,rows,cells};
}
export function solidAt(t,x,y){return x>=0&&y>=0&&x<t.cols&&y<t.rows&&t.cells[y*t.cols+x]>0;}
export function damageCell(t,x,y,damage){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isFinite(damage)||damage<=0||!solidAt(t,x,y))return null;
  const id=y*t.cols+x,before=t.cells[id];
  const hp=t.cells[id]=Math.max(0,before-damage);
  return {id,x,y,hp,destroyed:hp===0};
}
export function hitsTerrain(t,x,y,r){
  for(let j=Math.max(0,Math.floor((y-r)/CELL));j<=Math.min(t.rows-1,Math.floor((y+r)/CELL));j++){
    for(let i=Math.max(0,Math.floor((x-r)/CELL));i<=Math.min(t.cols-1,Math.floor((x+r)/CELL));i++){
      if(!solidAt(t,i,j))continue;
      const dx=x-clamp(x,i*CELL,(i+1)*CELL),dy=y-clamp(y,j*CELL,(j+1)*CELL);
      if(dx*dx+dy*dy<r*r)return true;
    }
  }
  return false;
}
// Axis-separated sweep with bounded steps; starts must already be collision-free.
// Bounds constrain every layer. Ground alone collides with cells.
export function sweepTerrain(t,x,y,dx,dy,r,layer=0){
  const w=t.cols*CELL,h=t.rows*CELL;
  if(![x,y,dx,dy,r].every(Number.isFinite)||r<=0||r*2>Math.min(w,h))throw new RangeError('invalid sweep');
  const tx=clamp(x+dx,r,w-r),ty=clamp(y+dy,r,h-r);
  if(layer!==0)return {x:tx,y:ty};
  if(hitsTerrain(t,x,y,r))return {x,y}; // integration must resolve landing first
  const vx=tx-x,vy=ty-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(vx),Math.abs(vy))/Math.min(CELL/4,r/2)));
  for(let k=0;k<n;k++){
    const nx=clamp(x+vx/n,r,w-r),ny=clamp(y+vy/n,r,h-r);
    if(!hitsTerrain(t,nx,y,r))x=nx;
    if(!hitsTerrain(t,x,ny,r))y=ny;
  }
  return {x,y};
}
// Ground attacks damage cell centers in the forward cone, once per cell.
// No occlusion yet; renderer and combat integration must agree on this rule.
export function damageCone(t,x,y,ax,ay,range,damage,layer=0){
  if(layer!==0||![x,y,ax,ay,range,damage].every(Number.isFinite)||range<=0||damage<=0)return [];
  const len=Math.hypot(ax,ay);if(!len)return [];
  const changes=[];
  for(let j=Math.max(0,Math.floor((y-range)/CELL));j<=Math.min(t.rows-1,Math.floor((y+range)/CELL));j++){
    for(let i=Math.max(0,Math.floor((x-range)/CELL));i<=Math.min(t.cols-1,Math.floor((x+range)/CELL));i++){
      if(!solidAt(t,i,j))continue;
      const dx=(i+.5)*CELL-x,dy=(j+.5)*CELL-y,d=Math.hypot(dx,dy);
      if(d<range&&(d<22||(dx*ax+dy*ay)/(d*len)>.42))changes.push(damageCell(t,i,j,damage));
    }
  }
  return changes;
}

// Conservative, bounded landing search. Preserve a legal position; otherwise
// choose the closest legal candidate (row-major tie break). Return null if
// none is found: caller must remain in the previous air/underground layer.
// This is not a continuous nearest-point solver and never damages terrain.
export function resolveLanding(t,x,y,r,{margin=r,maxShift=2*CELL}={}){
  const w=t.cols*CELL,h=t.rows*CELL;
  if(![x,y,r,margin,maxShift].every(Number.isFinite)||r<=0||margin<r||maxShift<0||2*margin>Math.min(w,h))throw new RangeError('invalid landing');
  const valid=(a,b)=>a>=margin&&a<=w-margin&&b>=margin&&b<=h-margin&&!hitsTerrain(t,a,b,r);
  if(valid(x,y))return {x,y};
  let best=null,bestD=Infinity;
  function consider(a,b){
    const d=Math.hypot(a-x,b-y);
    if(d<=maxShift&&d<bestD&&valid(a,b)){best={x:a,y:b};bestD=d;}
  }
  consider(clamp(x,margin,w-margin),clamp(y,margin,h-margin));
  for(let j=0;j<t.rows;j++)for(let i=0;i<t.cols;i++){
    if(solidAt(t,i,j))continue;
    const loX=Math.max(margin,i*CELL+r),hiX=Math.min(w-margin,(i+1)*CELL-r);
    const loY=Math.max(margin,j*CELL+r),hiY=Math.min(h-margin,(j+1)*CELL-r);
    if(loX<=hiX&&loY<=hiY)consider(clamp(x,loX,hiX),clamp(y,loY,hiY));
    consider(clamp((i+.5)*CELL,margin,w-margin),clamp((j+.5)*CELL,margin,h-margin));
  }
  return best;
}
