// Lottatori di Strada: cache valida per versione, senza mescolare HTML e immagini.
const VERSIONE='lds-252-filettatura';
const FILE=['./img/pappy/base-filettatura_innesto.png','./img/pappy/base-filettatura_sforzo.png','./img/pappy/base-filettatura_tensione.png','./img/pappy/base-filettatura_scatto.png','./img/pappy/base-filettatura_rinculo.png','./img/pappy/base-filettatura_ripresa.png',"./img/ape.js","./img/ape/base-block.png","./img/ape/base-down.png","./img/ape/base-guard.png","./img/ape/base-hit.png","./img/ape/base-jump.png","./img/ape/base-kick.png","./img/ape/base-launch.png","./img/ape/base-lunge.png","./img/ape/base-portrait.png","./img/ape/base-punch.png","./img/ape/base-walk1.png","./img/ape/base-walk2.png","./img/ape/base-win.png","./img/ape/base-windup.png","./img/ape/evolved-block.png","./img/ape/evolved-down.png","./img/ape/evolved-guard.png","./img/ape/evolved-hit.png","./img/ape/evolved-jump.png","./img/ape/evolved-kick.png","./img/ape/evolved-launch.png","./img/ape/evolved-lunge.png","./img/ape/evolved-portrait.png","./img/ape/evolved-punch.png","./img/ape/evolved-walk1.png","./img/ape/evolved-walk2.png","./img/ape/evolved-win.png","./img/ape/evolved-windup.png","./img/ape/miele.png","./img/ape/nigiri.png","./img/ape/pizza.png","./img/ape/pungiglione.png",'./img/pappy/fx-crack.png','./img/pappy/fx-dust.png','./img/pappy/fx-rupture.png','./img/pappy/fx-glint.png','./img/pappy/fx-impact.png','./img/pappy/fx-debris.png','./img/finali/pappy.png','./img/pappy.js','./img/arene/fabbrica-busto.png','./img/pappy/42-block.png','./img/pappy/42-burst.png','./img/pappy/42-charge.png','./img/pappy/42-crouch.png','./img/pappy/42-dash.png','./img/pappy/42-dig.png','./img/pappy/42-down.png','./img/pappy/42-grab.png','./img/pappy/42-guard.png','./img/pappy/42-hit.png','./img/pappy/42-jump.png','./img/pappy/42-kick.png','./img/pappy/42-portrait.png','./img/pappy/42-punch.png','./img/pappy/42-rise.png','./img/pappy/42-sweep.png','./img/pappy/42-throw.png','./img/pappy/42-walk1.png','./img/pappy/42-walk2.png','./img/pappy/42-win.png','./img/pappy/42-windup.png','./img/pappy/base-block.png','./img/pappy/base-burst.png','./img/pappy/base-charge.png','./img/pappy/base-crouch.png','./img/pappy/base-dash.png','./img/pappy/base-dig.png','./img/pappy/base-down.png','./img/pappy/base-grab.png','./img/pappy/base-guard.png','./img/pappy/base-hit.png','./img/pappy/base-jump.png','./img/pappy/base-kick.png','./img/pappy/base-portrait.png','./img/pappy/base-punch.png','./img/pappy/base-rise.png','./img/pappy/base-sweep.png','./img/pappy/base-throw.png','./img/pappy/base-walk1.png','./img/pappy/base-walk2.png','./img/pappy/base-win.png','./img/pappy/base-windup.png',"./img/frenchie/pugno-hydra.png","./img/frenchie/rugby-accovacciato.png","./img/frenchie/rugby-aterra.png","./img/frenchie/rugby-braccio.png","./img/frenchie/rugby-calcio.png","./img/frenchie/rugby-camminata1.png","./img/frenchie/rugby-camminata2.png","./img/frenchie/rugby-caricapugno.png","./img/frenchie/rugby-colpito.png","./img/frenchie/rugby-elastico.png","./img/frenchie/rugby-guardia.png","./img/frenchie/rugby-lancio.png","./img/frenchie/rugby-montante.png","./img/frenchie/rugby-parata.png","./img/frenchie/rugby-presa.png","./img/frenchie/rugby-pugno-elastico.png","./img/frenchie/rugby-pugno.png","./img/frenchie/rugby-ritratto.png","./img/frenchie/rugby-salto.png","./img/frenchie/rugby-sconfitta.png","./img/frenchie/rugby-sgambetto.png","./img/frenchie/rugby-super.png","./img/frenchie/rugby-terzo-tempo.png","./img/frenchie/rugby-vittoria.png","./img/frenchie/uniforme-accovacciato.png","./img/frenchie/uniforme-aterra.png","./img/frenchie/uniforme-braccio.png","./img/frenchie/uniforme-calcio.png","./img/frenchie/uniforme-camminata1.png","./img/frenchie/uniforme-camminata2.png","./img/frenchie/uniforme-caricapugno.png","./img/frenchie/uniforme-colpito.png","./img/frenchie/uniforme-elastico.png","./img/frenchie/uniforme-guardia.png","./img/frenchie/uniforme-lancio.png","./img/frenchie/uniforme-montante.png","./img/frenchie/uniforme-parata.png","./img/frenchie/uniforme-presa.png","./img/frenchie/uniforme-pugno-elastico.png","./img/frenchie/uniforme-pugno.png","./img/frenchie/uniforme-ritratto.png","./img/frenchie/uniforme-salto.png","./img/frenchie/uniforme-sconfitta.png","./img/frenchie/uniforme-sgambetto.png","./img/frenchie/uniforme-super.png","./img/frenchie/uniforme-terzo-tempo.png","./img/frenchie/uniforme-vittoria.png","./img/giojj-combat.js","./img/frenchie.js","./img/arene/parigi-cartapesta.png","./img/finali/frenchie.png","./img/baracus.js?v=6","./img/arene/bustoarsizio.jpg","./img/baracus/base-block.png","./img/baracus/base-down.png","./img/baracus/base-guard.png","./img/baracus/base-hit.png","./img/baracus/base-jump.png","./img/baracus/base-kick.png","./img/baracus/base-lunge.png","./img/baracus/base-portrait.png","./img/baracus/base-punch.png","./img/baracus/base-walk1.png","./img/baracus/base-walk2.png","./img/baracus/base-win.png","./img/baracus/base-windup.png","./img/baracus/basso-potente.png","./img/baracus/evolved-block.png","./img/baracus/evolved-down.png","./img/baracus/evolved-guard.png","./img/baracus/evolved-hit.png","./img/baracus/evolved-jump.png","./img/baracus/evolved-kick.png","./img/baracus/evolved-lunge.png","./img/baracus/evolved-portrait.png","./img/baracus/evolved-punch.png","./img/baracus/evolved-walk1.png","./img/baracus/evolved-walk2.png","./img/baracus/evolved-win.png","./img/baracus/evolved-windup.png","./img/baracus/pinta-di-busto.png","./img/baracus/rutto-titanico.png",'./','./index.html','./manifest.webmanifest','./icona-192.png','./icona-512.png','./img/belgian/fx-wave-0.png?v=07','./img/belgian/fx-wave-1.png?v=07','./img/belgian/fx-wave-2.png?v=07','./img/belgian/fx-wave-hit.png?v=07','./img/belgian/fx-ray-0.png?v=07','./img/belgian/fx-ray-1.png?v=07','./img/belgian/fx-havana-dust.png?v=07','./img/belgian-garage.js','./img/arene/gallarate.png','./img/belgian/silver-kick-return.png?v=07','./img/belgian/silver-kick-prep.png?v=07','./img/belgian/silver-hit-hard.png?v=07','./img/belgian/base-kick-return.png?v=07','./img/belgian/base-kick-prep.png?v=07','./img/belgian/base-hit-hard.png?v=07','./img/belgian/silver-rise-prep.png?v=07','./img/belgian/silver-rise-hit.png?v=07','./img/belgian/silver-punch-start.png?v=07','./img/belgian/silver-punch-prep.png?v=07','./img/belgian/silver-palm.png?v=07','./img/belgian/silver-core-fire.png?v=07','./img/belgian/silver-core-charge.png?v=07','./img/belgian/silver-boost.png?v=07','./img/belgian/havana-3.png?v=07','./img/belgian/havana-2.png?v=07','./img/belgian/havana-1.png?v=07','./img/belgian/havana-0.png?v=07','./img/belgian/fx-pulse.png?v=07','./img/belgian/fx-jet.png?v=07','./img/belgian/fx-core.png?v=07','./img/belgian/fx-beam.png?v=07','./img/belgian/base-rise-prep.png?v=07','./img/belgian/base-rise-hit.png?v=07','./img/belgian/base-punch-start.png?v=07','./img/belgian/base-punch-prep.png?v=07','./img/belgian/base-block.png?v=07','./img/belgian/base-charge.png?v=07','./img/belgian/base-ciao.png?v=07','./img/belgian/base-crouch.png?v=07','./img/belgian/base-down.png?v=07','./img/belgian/base-hit.png?v=07','./img/belgian/base-jump.png?v=07','./img/belgian/base-kick.png?v=07','./img/belgian/base-kiss.png?v=07','./img/belgian/base-punch.png?v=07','./img/belgian/base-walk.png?v=07','./img/belgian/base-win.png?v=07','./img/belgian/guardia-rev02.png?v=07','./img/belgian/ritratto-rev02.png?v=07','./img/belgian/silver-block.png?v=07','./img/belgian/silver-down.png?v=07','./img/belgian/silver-guard.png?v=07','./img/belgian/silver-hover.png?v=07','./img/belgian/silver-kick.png?v=07','./img/belgian/silver-punch.png?v=07','./img/finali/belgian.png','./img/forme.js?v=173','./img/forme_biscio_notturno.js?v=176','./img/motomoto.js','./img/motomoto-combat.js','./img/arene/varese.png','./img/finali/motomoto.png'];
const OPTIONAL=FILE.filter(p=>p!=='./'&&p!=='./index.html');
const LOCAL_PREFIX='lds-';
const SCOPE=new URL(self.registration.scope);
const html=req=>req.mode==='navigate'||req.destination==='document';
const critical=url=>/\/img\/(?:ape|belgian|motomoto|baracus|frenchie|pappy|arene\/parigi-cartapesta)/.test(url.pathname);
function usable(res,req){
 if(!res?.ok)return false;
 const mime=(res.headers.get('Content-Type')||'').toLowerCase();
 if(req.destination==='image')return mime.startsWith('image/');
 if(req.destination==='script')return /(?:javascript|ecmascript)/.test(mime);
 if(req.destination==='style')return mime.startsWith('text/css');
 return html(req)?mime.startsWith('text/html'):true;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(VERSIONE);
 await cache.addAll(['./','./index.html']);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(k=>k.startsWith(LOCAL_PREFIX)&&k!==VERSIONE).map(k=>caches.delete(k)));
 await self.clients.claim();
 const cache=await caches.open(VERSIONE);
 for(let i=0;i<OPTIONAL.length;i+=8){
  await Promise.allSettled(OPTIONAL.slice(i,i+8).map(p=>cache.add(new Request(p,{cache:'reload'}))));
 }
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
 e.respondWith((async()=>{
  const cache=await caches.open(VERSIONE);
  let live;
  try{
   live=await fetch(req,{cache:'no-cache'});
   if(!usable(live,req)&&critical(url))live=await fetch(req,{cache:'reload'});
   if(usable(live,req)){e.waitUntil(cache.put(req,live.clone()).catch(()=>{}));return live;}
  }catch(_){}
  const known=await cache.match(req);
  if(usable(known,req))return known;
  if(html(req)){
   const page=await cache.match(new URL('./index.html',SCOPE));
   if(usable(page,req))return page;
  }
  return live&&!live.ok?live:Response.error();
 })());
});
