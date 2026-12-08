/* CAFONI: tavole illustrate ChatGPT. Il motore inquadra, sfuma e rivela i PNG. */
(function(root){
  'use strict';
  const lines=[
    ['Dal sentiero al Colosseo: oggi la salita è tutta dell’avversario.','motivo'],
    ['Romano e rugbista: sul sentiero avanza, al Colosseo placca.','romano'],
    ['Quando evolve arrivano sciarpa giallorossa, Curva Sud e un solo grido: DAJE!','curva']
  ];
  const byLine=new Map(lines.map(([text,name])=>{
    const im=new Image();
    im.src='img/cafoni/storia-'+name+'-chatgpt.png';
    return [text,{name,im}];
  }));
  function has(p){return p?.k==='cafoni'&&byLine.has(p.t);}
  function draw(g,p,base,ultra,t,a,W,H){
    const it=byLine.get(p.t);
    if(!it)return;
    const fighter=it.name==='curva'?ultra:base;
    g.save();
    try{
      g.globalAlpha*=Math.max(0,Math.min(1,a));
      g.imageSmoothingEnabled=false;
      if(fighter?.complete&&fighter.naturalWidth){
        const h=315*Math.min(1,0.86+t/110),w=h*fighter.naturalWidth/fighter.naturalHeight;
        g.drawImage(fighter,(W-w)/2,338-h,w,h);
      }
      const im=it.im;
      if(im.complete&&im.naturalWidth){
        const ar=im.naturalWidth/im.naturalHeight, w=Math.min(W-84,720,178*ar),h=w/ar;
        g.drawImage(im,(W-w)/2,H-103-h/2,w,h);
      }
    }finally{g.restore();}
  }
  function finale(g,im,page,t,W,H){
    if(!im?.complete||!im.naturalWidth)return;
    const sc=Math.min((W-24)/im.naturalWidth,(H-36)/im.naturalHeight);
    const w=im.naturalWidth*sc,h=im.naturalHeight*sc,x=(W-w)/2,y=(H-h)/2;
    const n=Math.max(1,Math.min(3,page))-1, cuts=[0,1/3,2/3,1];
    g.save();
    try{
      g.imageSmoothingEnabled=false;
      for(let j=0;j<=n;j++){
        const s0=Math.round(im.naturalWidth*cuts[j]),s1=Math.round(im.naturalWidth*cuts[j+1]),sw=s1-s0;
        g.globalAlpha=j===n?Math.min(1,t/12):1;
        g.drawImage(im,s0,0,sw,im.naturalHeight,x+s0*sc,y,sw*sc,h);
      }
    }finally{g.restore();}
  }
  root.CafoniStory={has,draw,finale};
})(window);
