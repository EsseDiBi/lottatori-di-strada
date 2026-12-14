/* Biscio notturno: graphic assets are authored sprites. Gameplay remains in the engine. */
window.BiscioNotturno=(()=>{
  const files={lampo:[96,128],disco:[64,48],segnale:[120,62],impatto:[76,72],scia:[132,66]};
  const art=Object.fromEntries(Object.keys(files).map(name=>{
    const im=new Image();
    im.src='img/biscio-notturno/'+name+'.svg';
    return [name,im];
  }));
  const flashes=new WeakMap();
  const enabled=f=>f?.def?.spriteKey==='biscio'&&f.def.lvSP==='biscio_notturno';
  const unit=x=>Math.max(0,Math.min(1,x));
  function put(g,name,x,y,width,alpha=1,dir=1,angle=0){
    const im=art[name];
    if(!im?.complete||!im.naturalWidth||alpha<=0)return;
    const h=width*files[name][1]/files[name][0];
    g.save();
    g.translate(x,y);
    g.scale(dir,1);
    if(angle)g.rotate(angle);
    g.globalAlpha*=alpha;
    g.imageSmoothingEnabled=false;
    g.drawImage(im,-width/2,-h/2,width,h);
    g.restore();
  }
  // Lo speciale mostra una silhouette diversa nelle tre fasi; usa il
  // tempismo del motore, senza cambiare spostamento, danno o collisioni.
  function specialPose(f,sp){
    if(!enabled(f)||f.atk?.type!=='sfonda')return null;
    const {m,f:t}=f.atk;
    if(t<=m.s)return sp.mantelloCarica||sp.caricapugno||sp.guardia;
    if(t<=m.s+m.a)return (t-m.s<=4?sp.mantelloApre:sp.mantelloScatto)||sp.sfondamento||sp.guardia;
    return sp.guardia;
  }
  function drawAssist(g,f,x,y,sc){
    if(!enabled(f)||!f.atk)return;
    const {type,m,f:t}=f.atk,dir=f.facing||1,phase=t-m.s;
    if(type==='rise'&&phase>=-4&&phase<=m.a+7){
      const on=phase>0;
      put(g,'lampo',x+dir*sc*(on?41:22),y-sc*(on?145:83),sc*(on?153:61),on?unit((m.a+8-phase)/9):.62,dir);
    }
    // Il mantello è già dipinto nelle tre pose dello speciale.
    if(type==='sup'&&phase>0&&phase<=m.a){
      put(g,'scia',x-dir*sc*99,y-sc*100,sc*(263+Math.min(80,phase*9)),unit(phase/4),dir);
    }
  }
  function drawProjectile(g,p){
    if(p.kind!=='discoBiscio'||!enabled(p.o))return false;
    const dir=p.dir||Math.sign(p.vx)||1;
    put(g,'scia',p.x-dir*48,p.y,110,.78,dir);
    put(g,'disco',p.x,p.y,59,1,dir,(p.r||0)*6);
    return true;
  }
  function impact(game,f,d,{x,y,blocked=false,strong=false,projectile=false}){
    if(!game||!enabled(f))return false;
    let queue=flashes.get(game);
    if(!queue)flashes.set(game,queue=[]);
    if(queue.length>=12)queue.shift();
    queue.push({x,y,dir:d.x>=f.x?1:-1,start:game.frame,blocked,strong,projectile});
    return true;
  }
  function drawImpacts(g,game){
    const queue=flashes.get(game);
    if(!queue)return;
    for(let i=queue.length-1;i>=0;i--){
      const e=queue[i],age=game.frame-e.start;
      if(age<0||age>13){queue.splice(i,1);continue;}
      const width=(e.strong?117:e.projectile?82:75)*(e.blocked?.69:1)*(1+age/34);
      put(g,'impatto',e.x,e.y,width,(e.blocked?.6:.95)*unit((14-age)/7),e.dir,age*.024);
    }
  }
  function drawLogo(g,game,w,h){
    const f=[game.f1,game.f2].find(k=>enabled(k)&&k.atk?.type==='sup');
    if(!f||f.atk.f>f.atk.m.s)return;
    const fadeIn=unit((34-game.superFreeze)/8);
    const fadeOut=game.superFreeze>0?1:unit((f.atk.m.s-f.atk.f)/6);
    put(g,'segnale',w/2,h*.37,Math.min(w*.69,620)*(0.94+.06*fadeIn),.66*fadeIn*fadeOut);
  }
  return {enabled,specialPose,drawAssist,drawProjectile,impact,drawImpacts,drawLogo};
})();
