'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sandbox={Image:class {constructor(){this.complete=true;this.naturalWidth=262;}}};
vm.runInNewContext(read('img/gianconi.js'),sandbox);
const g=sandbox.Gianconi, html=read('index.html');
for(const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
const seq=[], c={globalAlpha:1,save(){},restore(){},translate(...v){seq.push(['translate',...v]);},scale(){},drawImage(im,...v){seq.push([im.src,...v]);}};
const frame=(name,f)=>{seq.length=0;g.drawHair(c,{def:{spriteKey:g.key,lv:1},gianHits:5,state:'idle',t:0,...f},{src:'https://example.test/img/gianconi/base-'+name+'.png?v=5'},-74,-142,1);return seq.slice()};
const poses=['guard','block','crouch','air','grab','hit','kick','punch','ranged','rise','super','sweep','walk-1','walk-2','walk-3','walk-4'];
for(const name of poses){
 a(fs.existsSync(path.join(root,'img/gianconi/base-'+name+'.png')));
 const draw=frame(name,{})[0];
 a.equal(draw[0],'img/gianconi/fire-hair.png');
 a.equal(draw[4],120); // non disegna l'intera parrucca
 const beat=frame(name,{t:10})[0];
 a.equal(draw[6]+draw[8],beat[6]+beat[8]); // il piede della fiamma non salta
 a(draw[7]<=41);
}
for(const [pose,f] of [['guard',{gianHits:4}],['guard',{hp:0}],['guard',{hp:-1}],['guard',{def:{spriteKey:g.key,lv:2}}],['guard',{def:{spriteKey:g.colKey,lv:2}}],['guard',{state:'ko'}],['guard',{state:'down'}],['win',{state:'win'}],['special',{}]])
 a.equal(frame(pose,f).length,0);
a(frame('crouch',{})[0][6]>frame('guard',{})[0][6]);
a(frame('hit',{})[0][5]<frame('guard',{})[0][5]);
a.notDeepEqual(frame('guard',{t:0}),frame('guard',{t:10}));
const calm={complete:true,naturalWidth:148}, charged={};
const sp={speciale:charged,specialeCalmo:calm,salto:{}};
const charge={def:{spriteKey:g.key,lv:1},hp:100,state:'atk',atk:{type:'sbuff',f:11,m:{s:10,a:14}}};
a.equal(g.pose({...charge,gianHits:4},sp),calm);
a.equal(g.pose({...charge,gianHits:5},sp),charged);
a.equal(g.pose({...charge,gianHits:4},{...sp,specialeCalmo:null}),sp.salto);
a.equal(g.pose({...charge,def:{spriteKey:g.colKey,lv:2}},sp),charged);
seq.length=0;g.drawAssist(c,{...charge,gianHits:4},100,142,1);a.equal(seq.length,0);
seq.length=0;g.drawAssist(c,{...charge,gianHits:5},100,142,1);a(seq.some(x=>x[0]==='img/gianconi/fire-trail.png'));
a.match(html,/G\.phaseT>=112\)\{ G\.phase='fight'; G\.phaseT=0; banner\('FIGHT!'/);
a.match(html,/if\(G\.round===1\)padHint\(\)/);
a.match(html,/aria-label="Pugno">PUGNO/);a.match(html,/aria-label="Calcio">CALCIO/);
a(html.indexOf("Gianconi.drawHair(g,F,im,x0,y0,S)")<html.indexOf("const corpo=spriteLottatore"));
const f={hp:100,def:{spriteKey:g.key,lv:1},gianHits:0};for(let n=0;n<5;n++)g.received(f);
a.equal(f.gianHits,5);g.resetRage(f);a.equal(f.gianHits,0);
console.log('16 pose, 9 stati esclusi, ancoraggio durante animazione, carica senza fuoco fino al quinto colpo, reset e guida touch: OK');
