/* Bel Gian, candidato: pose pixel art 480p-sourced a posa distinta, set base e argento, ritaglio e allineamento al suolo. */
(function(root){"use strict";
const stats={forza:5,resistenza:5,velocita:7,agilita:7}; // REV03: budget 24; portata Havana separata dallo spostamento del lottatore
const preset={base:"IL BEL GIAN",kind:"suit",suit:"#20365b",legs:"#b7a177",top:"#f4f1ea",tie:"#f4f1ea",accent:"#72b5d6",shoes:"#382a20",skin:"#e5b28a",hair:"#302418",glasses:true,size:1.08,spriteKey:"belgian",proj:"kiss",special:"Placcaggio",superName:"Havana - bulldog travolgente",bio:"Eleganza, rugby e motori. Prima sorride, poi parte in placcaggio."};
const moves={ranged:"kiss",sp:"sfonda",rName:"Bacio volante",sName:"Placcaggio",uName:"Sorriso ammaliante",supName:"Havana - bulldog travolgente"};
const img=n=>"img/belgian/"+n+".png";
const basePoses={
 "guardia-rev02":"guardia guardia2 entrata caricapugno caricacalcio",
 "base-walk":"camminata1 camminata2",
 "base-punch":"pugno montante presa",
 "base-kick":"calcio sgambetto",
 "base-charge":"sfondamento",
 "base-block":"parata",
 "base-crouch":"accovacciato paratabassa rialzo",
 "base-jump":"salto",
 "base-kiss":"bacio bacio2 lancio sguardo placcaggio provocazione",
 "base-down":"aterra ko",
 "base-win":"vittoria",
 "base-hit":"colpito stordito sconfitta"
};
const silverPoses={
 "silver-guard":"guardia guardia2 caricapugno caricacalcio entrata",
 "silver-hover":"salto camminata1 camminata2 vittoria provocazione",
 "silver-punch":"pugno montante presa sfondamento bacio bacio2 lancio sguardo placcaggio",
 "silver-block":"parata paratabassa accovacciato rialzo colpito stordito sconfitta",
 "silver-kick":"calcio sgambetto",
 "silver-down":"aterra ko"
};
const axByFrame={"base-charge":.485,"silver-punch":.47};
function pack(e){
 const z={},ax={};
 for(const [file,keys] of Object.entries(e?silverPoses:basePoses)) for(const key of keys.split(' ')){z[key]=img(file);ax[key]=axByFrame[file]??.5;}
 z.ciaovittoria=img("base-ciao");ax.ciaovittoria=.5;
 if(!e)z.ritratto=img("ritratto-rev02");
 z.__ax=ax;return z;
}
function setupForms(){(root.FORME_IMG||={}).belgian_argento=pack(true);(root.__formeLoaded||={}).belgian_argento=1;}
function travel(a){const t=a.atk;if(!t||t.type!=="sup")return null;const n=t.f-t.m.s;if(n<1||n>Math.min(28,t.m.a))return null;return{x:a.x+a.facing*(30+n*9),n};}
function superHit(a,d,hit,blocking,floatText){const p=travel(a);if(!p||a.atk.hit||d.state==="ko"||d.state==="down"||d.vanish||d.spettro||d.wrapT>0||d.motoGhost||d.motoSwallowed)return false;
 if((d.x-a.x)*a.facing<8||Math.abs(d.x-p.x)>43||Math.abs(d.y-a.y)>52)return false;
 a.atk.hit=true;const o={sup:true,heavy:true,launch:true,y:d.y-55,dirx:a.facing};const blocked=blocking(d,o);hit(a,d,24,12,35,o);if(!blocked&&d.state==="hit")floatText("HAVANA!",d.x,d.y-185,"#ffc879",27,50);return true;}
function dog(g,frame,e){const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},fur=e?"#b7c6d5":"#a77752",dark="#3c302d",light=e?"#e8f4ff":"#e7c7a2";r(-30,-25,54,23,dark);r(-27,-22,46,16,fur);r(9,-36,25,30,dark);r(12,-32,19,23,light);r(25,-20,13,9,dark);r(24,-19,11,6,fur);r(26,-29,4,4,"#151721");r(13,-39,8,11,dark);r(8,-18,5,12,"#d24939");for(let j=0;j<4;j++){const k=(frame+j)%2;r(-25+j*13+(k?4:-3),-5,8,12,dark);}r(-35,-24,8,5,dark);}
function drawAssist(g,f,ox,oy,sc){const p=travel(f);if(p){g.save();g.translate(ox+(p.x-f.x)*sc,oy-20*sc);g.scale(f.facing*sc,sc);dog(g,Math.floor(p.n/3),f.def.lv>=2);g.restore();}if(f.def.lv>=2&&f.atk&&f.atk.type==="sfonda"){g.save();g.fillStyle="#77e9ff";g.fillRect(ox-18*sc,oy-6*sc,8*sc,8*sc);g.fillRect(ox+8*sc,oy-6*sc,8*sc,8*sc);g.restore();}}
function victory(){return "img/finali/belgian.png";}
root.BelGian={stats,preset,moves,pack,setupForms,travel,superHit,drawAssist,victory};
})(typeof window!=="undefined"?window:globalThis);