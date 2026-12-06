// Independent pointer ownership for movement and aim. Vectors are digital magnitude,
// matching engine.move() normalization; the dead zone suppresses accidental input.
export function stickVector(x,y,r){
  const n=Math.hypot(x,y);
  return n>r*.15&&r>0?{x:x/n,y:y/n}:{x:0,y:0};
}
export function createTouch(){
  const pads={move:{id:null,x:0,y:0},aim:{id:null,x:0,y:0}};
  const slot=id=>Object.values(pads).find(p=>p.id===id);
  function update(p,x,y,r){Object.assign(p,stickVector(x,y,r))}
  function end(id){const p=slot(id);if(p)Object.assign(p,{id:null,x:0,y:0});return !!p}
  return {
    start(side,id,x,y,r){const p=pads[side];if(!p||id==null||p.id!==null||slot(id))return false;p.id=id;update(p,x,y,r);return true},
    move(id,x,y,r){const p=slot(id);if(!p)return false;update(p,x,y,r);return true},
    end,
    clear(){for(const p of Object.values(pads))Object.assign(p,{id:null,x:0,y:0})},
    state(side){return {...pads[side]}},
    input(player){const m=pads.move,a=pads.aim,active=a.x!==0||a.y!==0;return {dx:m.x,dy:m.y,aim:active?{x:player.x+a.x*10000,y:player.y+a.y*10000}:null,attack:active}}
  };
}
