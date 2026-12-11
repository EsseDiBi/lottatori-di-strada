// Experimental original mesh geometry; XY is the engine ground, Z is height.
export const VIEW={w:800,h:400,s:.92,c:.58,n:Math.sqrt(1-.58*.58),ox:32,oy:100};
export function project(x,y,z=0){const v=VIEW;return {x:v.ox+x*v.s,y:v.oy+(y*v.c-z*v.n)*v.s,depth:-(y*v.n+z*v.c)/1000}}
export function ground(x,y){const v=VIEW;return {x:(x-v.ox)/v.s,y:(y-v.oy)/(v.s*v.c)}}
export function groundVector(x,y){const dy=y/VIEW.c,n=Math.hypot(x,dy);return n?{x:x/n,y:dy/n}:{x:0,y:0}}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function tri(out,a,b,c,color,shade=1){for(const p of [a,b,c])out.push(...p,...color.map(v=>v*shade))}
function quad(out,a,b,c,d,color,shade=1){tri(out,a,b,c,color,shade);tri(out,a,c,d,color,shade)}
function box(out,x,y,z,w,d,h,hex,ax=1,ay=0){
  const c=rgb(hex),p=(u,v,t)=>[x+ax*u-ay*v,y+ay*u+ax*v,z+t];
  const a=p(-w/2,-d/2,0),b=p(w/2,-d/2,0),cc=p(w/2,d/2,0),dd=p(-w/2,d/2,0);
  const e=p(-w/2,-d/2,h),f=p(w/2,-d/2,h),g=p(w/2,d/2,h),hh=p(-w/2,d/2,h);
  quad(out,e,f,g,hh,c);quad(out,a,b,f,e,c,.70);quad(out,b,cc,g,f,c,.84);
  quad(out,cc,dd,hh,g,c,.64);quad(out,dd,a,e,hh,c,.76);
}
function fighter(out,f,moto){
  const {x,y}=f,z=Math.max(0,f.z),n=Math.hypot(f.ax,f.ay),ax=n?f.ax/n:1,ay=n?f.ay/n:0;
  if(f.z<-12){box(out,x,y,0,24,24,5,'#805232');return}
  const part=(u,v,h,w,d,l,c)=>box(out,x+ax*u-ay*v,y+ay*u+ax*v,z+h,w,d,l,c,ax,ay);
  const wide=moto?25:20,shirt=moto?'#bd3c44':'#43465f',pants=moto?'#eee5ce':'#353646';
  for(const side of [-1,1]){part(0,side*6,0,10,9,15,pants);part(2,side*6,0,13,9,4,'#27242d')}
  part(0,0,15,15,wide,22,shirt);part(7.7,0,32,1,wide-5,3,moto?'#eee5ce':'#d7deec');
  part(0,0,37,15,15,15,'#e4b38b');part(-1,0,49,17,17,5,'#392d29');
  for(const side of [-1,1])part(f.cd>.29&&side===1?13:3,side*(wide/2+4),18,10,8,17,'#e4b38b');
  tri(out,[x+ax*35,y+ay*35,.6],[x+ax*20-ay*5,y+ay*20+ax*5,.6],[x+ax*20+ay*5,y+ay*20-ax*5,.6],rgb(moto?'#ffe9b0':'#b9dfff'));
}
export function buildScene(s){
  const out=[];
  for(let y=0;y<480;y+=80)for(let x=0;x<800;x+=80){
    const c=rgb(((x+y)/80)%2?'#647955':'#6d825c');
    quad(out,[x,y,0],[x+80,y,0],[x+80,y+80,0],[x,y+80,0],c)
  }
  if(s.terrain){const t=s.terrain;for(let i=0;i<t.cells.length;i++)if(t.cells[i]>0)box(out,(i%t.cols+.5)*32,(Math.floor(i/t.cols)+.5)*32,0,32,32,27,t.cells[i]>15?'#b0a086':'#8c7967')}
  else for(const o of s.objects)if(o.hp>0)box(out,o.x,o.y,0,o.r*2,o.r*2,27,'#b0a086');
  fighter(out,s.p,true);fighter(out,s.b,false);return new Float32Array(out)
}
export function createRenderer(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false});if(!gl)throw Error('WebGL non disponibile');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  const v=VIEW,vs=shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 c;varying vec3 color;void main(){float sx=${v.ox.toFixed(1)}+p.x*${v.s};float sy=${v.oy.toFixed(1)}+(p.y*${v.c}-p.z*${v.n})*${v.s};gl_Position=vec4(sx/400.0-1.0,1.0-sy/200.0,-(p.y*${v.n}+p.z*${v.c})/1000.0,1.0);color=c;}`);
  const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.0);}');
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,offset] of [['p',0],['c',12]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset)}
  gl.enable(gl.DEPTH_TEST);gl.clearColor(.12,.15,.18,1);
  return s=>{const data=buildScene(s);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/6);return data.length/18}
}
