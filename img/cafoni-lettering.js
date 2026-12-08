/* CAFONI · battute: illustrazioni raster ChatGPT; qui solo compositing. */
(function(root){
  'use strict';
  const lines=[
    ['AÒ!','ao'],
    ['Daje, che c’ho da fa.','daje-che'],
    ['Ti ha preso il mal del cafone!','mal-cafone'],
    ['Manco er raccordo anulare è lento come te!','raccordo'],
    ['Te saluta tutta la Curva Sud.','curva'],
    ['Aò, ma che stai a fa’?','che-stai'],
    ['AÒ! Te sei allenato su Google Maps?','mappa'],
    ['Vediamo chi arriva in cima.','cima']
  ];
  const byLine=new Map(lines.map(([text,name])=>{
    const im=new Image(); im.src='img/cafoni/battuta-'+name+'.png';return [text,im];
  }));
  function has(text){return byLine.has(text);}
  function draw(g,text,x,y,age,alpha,maxW,arenaW){
    const im=byLine.get(text);
    if(!im?.complete||!im.naturalWidth)return false;
    const pop=Math.min(1,.65+age*.07);
    const w=Math.min(maxW,Math.max(108,im.naturalWidth*.82))*pop,h=w*im.naturalHeight/im.naturalWidth;
    const cx=Math.max(w/2+8,Math.min(arenaW-w/2-8,x));
    g.save();
    try{
      g.globalAlpha*=Math.min(1,Math.max(0,alpha));
      g.imageSmoothingEnabled=false;
      g.drawImage(im,cx-w/2,Math.max(8,y-h*.70),w,h);
    }finally{g.restore();}
    return true;
  }
  const nameAsset='img/cafoni/nome-chatgpt.png';
  const plates=[nameAsset,'img/cafoni/nome-cpu-chatgpt.png'].map(src=>{
    const im=new Image();im.src=src;return im;
  });
  function drawName(g,{cpu=false,right=false,center=false,x,baseline,height}){
    const im=plates[cpu?1:0];
    if(!im?.complete||!im.naturalWidth)return 0;
    const w=height*im.naturalWidth/im.naturalHeight;
    g.save();
    try{
      g.imageSmoothingEnabled=false;
      g.drawImage(im,center?x-w/2:right?x-w:x,baseline-height,w,height);
    }finally{g.restore();}
    return w;
  }
  root.CafoniLettering={has,draw,drawName,nameAsset};
})(window);
