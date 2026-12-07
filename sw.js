// Lottatori di Strada - funziona anche senza rete e si aggiorna da solo.
const VERSIONE='lds-234-belgian';
const FILE=['./','./index.html','./manifest.webmanifest','./icona-192.png','./icona-512.png','./img/belgian-combat.js','./img/belgian-garage.js','./img/arene/gallarate.png','./img/belgian/base-block.png','./img/belgian/base-charge.png','./img/belgian/base-ciao.png','./img/belgian/base-crouch.png','./img/belgian/base-down.png','./img/belgian/base-hit.png','./img/belgian/base-jump.png','./img/belgian/base-kick.png','./img/belgian/base-kiss.png','./img/belgian/base-punch.png','./img/belgian/base-walk.png','./img/belgian/base-win.png','./img/belgian/guardia-rev02.png','./img/belgian/ritratto-rev02.png','./img/belgian/silver-block.png','./img/belgian/silver-down.png','./img/belgian/silver-guard.png','./img/belgian/silver-hover.png','./img/belgian/silver-kick.png','./img/belgian/silver-punch.png','./img/finali/belgian.png','./img/motomoto.js','./img/motomoto-combat.js','./img/arene/varese.png','./img/finali/motomoto.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(VERSIONE).then(c=>c.addAll(FILE))); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSIONE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url);
  if(u.origin===location.origin){ // prima la rete (cosi' arrivano gli aggiornamenti), poi la copia salvata
    e.respondWith(fetch(r.url,{cache:'no-cache'}).then(res=>{ /*FUGA2: sempre la versione fresca*/ const c=res.clone(); caches.open(VERSIONE).then(x=>x.put(r,c)); return res; }).catch(()=>caches.match(r).then(x=>x||caches.match('./index.html'))));
  } else if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){ // caratteri: copia salvata
    e.respondWith(caches.match(r).then(x=>x||fetch(r).then(res=>{ const c=res.clone(); caches.open(VERSIONE).then(y=>y.put(r,c)); return res; })));
  }
});
