/* CAFONI candidate — isolated combat prototype, not yet registered in roster.
Art contract: use drawn, rotating oval rugby-ball sprites, dust, impact wave.
No soccer ball asset. Reuse existing oval projectile art if visually compatible.
Engine integration: map base special to this timeline, use existing hit/block
and animation functions; connect input, AI, meter and recovery. No release
until drawn poses, Colosseum arena, DAJE visuals, offline manifest and full QA.
Frame timing and radius are provisional. */
(function(root){
"use strict";
const config={
  "key": "cafoni",
  "name": "CAFONI",
  "group": "rugbysti",
  "arena": "colosseo",
  "heightReference": "SDB",
  "base": {
    "outfit": "trekking",
    "special": "Pallone ovale gigante",
    "projectile": "ovaleP",
    "moves": [
      "Spallata in salita",
      "Raffica di bastoncini",
      "Calcio acrobatico",
      "Pallone ovale gigante"
    ]
  },
  "evolved": {
    "outfit": "ultras della Roma",
    "hat": false,
    "glasses": false,
    "superName": "DAJE",
    "moves": [
      "Sciarpa rotante",
      "Coro a onde d'urto",
      "Fumogeni",
      "DAJE"
    ],
    "superConcept": "Curva Sud, fumogeni, lupa giallorossa"
  },
  "quote": "AÒ",
  "koQuote": "Ti ha preso il mal del cafone"
};
function startSpecial({x,targetX,floorY,width,facing=1}) {
  if(![x,targetX,floorY,width].every(Number.isFinite)||width<=0||floorY<=0) throw new RangeError("Invalid arena");
  const radius=Math.min(62,width/4);
  return {x,targetX:Math.max(radius,Math.min(width-radius,targetX)),floorY,width,radius,facing:facing<0?-1:1,hitApplied:false};
}
function sampleSpecial(s,frame) {
  const f=Math.max(0,Math.floor(frame)), kick=8, peak=23, impact=46, end=62;
  const phase=f<kick?"windup":f<peak?"rise":f<impact?"fall":f===impact?"impact":f<end?"recover":"done";
  if(phase==="windup"||phase==="recover"||phase==="done")return {phase,visible:false,impact:false,projectile:"ovaleP"};
  const u=Math.min(1,Math.max(0,(f-kick)/(peak-kick))),v=Math.min(1,Math.max(0,(f-peak)/(impact-peak)));
  return {phase,visible:true,projectile:"ovaleP",x:f<peak?s.x+(s.targetX-s.x)*u:s.targetX,y:f<peak?(s.floorY-45)*(1-u)-80*u:-80+(s.floorY-45+80)*v*v,scale:1+4*Math.min(1,(f-kick)/(impact-kick)),rotation:s.facing*(f-kick)*0.27,impact:f===impact};
}
function impactSpecial(s,frame,opponent) {
  if(frame!==46||s.hitApplied)return false;
  s.hitApplied=true;
  const halfWidth=Number.isFinite(opponent.halfWidth)?Math.max(0,opponent.halfWidth):18;
  return Math.abs(opponent.x-s.targetX)<=s.radius+halfWidth&&opponent.y>=s.floorY-120&&opponent.y<=s.floorY+10;
}
const api={config,startSpecial,sampleSpecial,impactSpecial};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.Cafoni=api;
})(typeof window!=="undefined"?window:globalThis);
