/* Gallarate - arena candidate, 320x180, ground y=156.
 * Production art at 480x270; procedural fallback only. Vehicles are scenery, not collision. */
(function(root){
"use strict";
function paint(g){
 const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const p=(a,c)=>{g.fillStyle=c;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 const wheel=(x,y)=>{r(x-6,y-5,12,10,"#14171e");r(x-4,y-6,8,12,"#14171e");r(x-3,y-3,6,6,"#666b73");r(x-1,y-1,2,2,"#b5b3a5")};
 // Deep industrial hall, steel frame and skylights.
 r(0,0,320,180,"#171c27");r(0,18,320,111,"#303a43");
 for(let i=0;i<5;i++){const x=i*76-8;p([[x,0],[x+15,0],[x+75,23],[x+65,23]],"#384551");}
 for(let x=14;x<320;x+=76){r(x,0,4,126,"#202a33");r(x+4,18,3,111,"#53616a");r(x-8,20,20,3,"#171c27");}
 r(0,22,320,5,"#202a33");r(0,27,320,2,"#66717a");
 for(let x=30;x<320;x+=78){r(x,9,38,5,"#10151d");r(x+3,10,32,2,"#f1deb4");p([[x+2,14],[x+36,14],[x+49,105],[x-11,105]],"rgba(238,213,167,0.07)");}
 // Rear wall, roller doors and high industrial windows.
 for(let x=0;x<320;x+=4)r(x,46,2,76,"#34404a");
 for(const x of [22,166,244]){r(x,41,62,81,"#131b24");r(x+3,44,56,74,"#4b5760");for(let y=47;y<118;y+=5)r(x+3,y,56,1,"#303b46");r(x+3,44,56,2,"#82909a");}
 for(const x of [92,224]){r(x,34,32,18,"#18222b");r(x+2,36,28,14,"#7c9095");for(let u=0;u<3;u++)r(x+10+u*7,36,1,14,"#303b46");r(x+2,43,28,1,"#303b46");}
 r(0,121,320,8,"#1d252c");r(0,128,320,52,"#474951");r(0,129,320,2,"#77737a");r(0,153,320,2,"#32353e");r(0,173,320,7,"#393b45");
 // Concrete perspective, quiet fight lane.
 for(let i=-2;i<=5;i++)p([[160+i*24,130],[160+i*24+1,130],[160+i*96+2,180],[160+i*96,180]],"#383c45");
 for(let x=0;x<320;x+=31){r(x,155,15,1,"#77716a");r(x+5,171,11,1,"#55515a");}
 // Lift, stacked tires and cabinets.
 r(6,61,5,62,"#a16a38");r(7,62,1,61,"#d69a58");r(47,61,5,62,"#a16a38");r(6,66,46,3,"#80502d");
 r(274,65,21,49,"#672f35");for(let y=69;y<111;y+=7){r(276,y,17,5,"#98494c");r(282,y+1,6,1,"#d9b8a0");}
 for(let y=99;y<=119;y+=6){r(299,y,15,7,"#11151b");r(301,y,11,1,"#4d5158");}
 // Small vehicles in far bays.
 function car(x,y,c,hi){r(x,y+15,52,5,"#252932");p([[x,y+8],[x+9,y+6],[x+18,y],[x+35,y],[x+43,y+7],[x+51,y+9],[x+51,y+16],[x,y+16]],c);p([[x+18,y+2],[x+26,y+2],[x+26,y+7],[x+12,y+7]],"#7d9ca3");p([[x+28,y+2],[x+34,y+2],[x+40,y+7],[x+28,y+7]],"#46606c");r(x+4,y+9,43,1,hi);r(x+47,y+11,4,2,"#f7d8a1");wheel(x+10,y+16);wheel(x+42,y+16);}
 car(10,78,"#a74039","#e2876c");car(182,87,"#324f6b","#7990ae");car(243,96,"#7b734d","#b5a476");
 // Volkswagen T2-inspired seventies minivan, two-tone, broad windshield and round lamps.
 const x=74,y=78;
 r(x-4,y+42,94,5,"#272a32");
 p([[x,y+9],[x+5,y+2],[x+12,y],[x+72,y],[x+82,y+6],[x+86,y+12],[x+86,y+38],[x+81,y+42],[x+5,y+42],[x,y+36]],"#141c25");
 p([[x+2,y+10],[x+7,y+3],[x+12,y+2],[x+70,y+2],[x+80,y+8],[x+83,y+12],[x+83,y+22],[x+2,y+22]],"#e8dbc1");
 r(x+2,y+22,81,15,"#41877f");r(x+4,y+37,76,3,"#285450");r(x+5,y+23,77,2,"#83b4a1");
 p([[x+7,y+7],[x+20,y+5],[x+20,y+19],[x+5,y+19]],"#3d616d");
 for(let n=0;n<3;n++){let a=x+24+n*14;r(a,y+6,11,12,"#263944");r(a+1,y+7,9,10,"#678893");r(a+1,y+7,8,1,"#b6c8c0");}
 r(x+66,y+6,12,13,"#263944");r(x+67,y+7,10,11,"#7d9b9e");r(x+72,y+7,1,11,"#ded2ba");
 r(x+20,y+21,1,15,"#284f50");r(x+51,y+21,1,15,"#284f50");r(x+24,y+25,4,1,"#d3d0be");r(x+54,y+25,4,1,"#d3d0be");
 r(x+2,y+29,4,4,"#fff0c1");r(x+3,y+28,2,6,"#fff0c1");r(x+79,y+29,3,4,"#d46546");r(x+1,y+37,8,2,"#bcbdb3");r(x+76,y+37,8,2,"#bcbdb3");wheel(x+17,y+40);wheel(x+69,y+40);
 // Red Ciao-inspired moped, parked against toolbox.
 r(229,115,22,2,"#262a32");wheel(232,113);wheel(250,113);p([[232,111],[240,102],[246,111],[244,113],[238,107],[234,113]],"#b94338");r(236,100,8,2,"#1b2028");r(247,99,1,10,"#d5d0bd");r(246,98,5,1,"#d5d0bd");
 // Floor markings on the back of the lane only.
 for(let i=0;i<9;i++)r(5+i*35,137,19,1,"#a39264");
}
function register(t,doc,ImageClass){
 const k="gallarate";
 const url="img/arene/gallarate.png";
 t.STAGES[k]="Gallarate - Il Garage";t.PAINT[k]=paint;t.BGDATA[k]=url;
 const im=new ImageClass();t.BGIMG[k]=im;im.onload=()=>t.refresh(k);im.src=url;
 t.THEMES[k]={...t.THEMES.aeroporto,bpm:126,seed:217,drums:"rock"};
 t.TIFLAY[k]=[367,["tri","fulvo","tigrato","bianco"]];
 t.TIFSPOT[k]=[["tri",34,367,0,"L"],["fulvo",118,367,0,"L"],["tigrato",842,367,1,"R"],["bianco",926,367,1,"R"]];
 t.FANSPOT[k]=[];t.FANK[k]=0.66;
 t.CROWDR[k]={L:[0,265,90,350],R:[870,265,960,350]};
 t.CROWDM[k]={L:[0,265,90,350],R:[870,265,960,350]};
 return k;
}
const spec=Object.freeze({key:"belgian",name:"IL BEL GIAN",height:1.80,size:1.08,arena:"gallarate",stats:{forza:5,resistenza:4,velocita:8,agilita:7},base:{suit:"#20365b",legs:"#b7a177",top:"#f4f1ea",glasses:true},moves:["Sorriso ammaliante","Bacio volante","Placcaggio","Havana - bulldog travolgente"],evolved:"Armatura volante argento",victory:"Ciao rosso",status:"sprite approvato da recuperare; mosse personalizzate ed evoluzione non ancora implementate"});
root.BelGianGarage={paint,register,spec};
})(typeof window!=="undefined"?window:globalThis);
