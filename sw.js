// Lottatori di Strada: ogni cache attiva contiene un rilascio verificato.
importScripts('./offline-assets.js');

const {version, assets} = self.LDS_OFFLINE_MANIFEST;
const SCOPE = new URL(self.registration.scope);
const FULL_PREFIX = 'lds-snapshot-1:' + SCOPE.pathname + ':';
const PREFIX = 'lds-snapshot-2:' + SCOPE.pathname + ':';
const CACHE = PREFIX + version;
const INDEX = new URL('index.html', SCOPE).href;
const READY = new URL('__lds_snapshot_ready__', SCOPE).href;
const REFS = new URL('__lds_snapshot_refs_v1__', SCOPE).href;
const gameCache = name => name.startsWith(PREFIX) || name.startsWith(FULL_PREFIX) || /^lds-\d/.test(name);
const snapshotRefs = new Map();

// A committed entry points directly to the cache holding its verified bytes.
function readRefs(name, cache) {
  if (!snapshotRefs.has(name)) snapshotRefs.set(name, (async () => {
    const response = await cache.match(REFS);
    return response ? new Map(await response.json()) : new Map();
  })().catch(() => new Map()));
  return snapshotRefs.get(name);
}

async function locate(name, cache, url) {
  const match = await cache.match(url);
  if (match) return {name, response: match};
  const source = (await readRefs(name, cache)).get(url);
  if (!source || !gameCache(source) || source === name || !await caches.has(source)) return null;
  const response = await (await caches.open(source)).match(url);
  return response ? {name: source, response} : null;
}
const FILES = new Map(
  Object.entries(assets).map(([path, hash]) => [new URL(path, SCOPE).href, hash])
);

function normalizedBytes(bytes, url) {
  // Gli stessi sorgenti possono avere LF o CRLF tra il checkout e l'hosting.
  if (!/\.(?:css|html|js|json|svg|txt|webmanifest)$/i.test(url)) return bytes;
  let length = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 13 && bytes[i + 1] === 10) continue;
    bytes[length++] = bytes[i];
  }
  return bytes.subarray(0, length);
}

async function matches(response, expected, url) {
  if (!response?.ok || response.redirected) return false;
  const bytes = new Uint8Array(await response.clone().arrayBuffer());
  const digest = await crypto.subtle.digest('SHA-256', normalizedBytes(bytes, url));
  const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return actual === expected;
}

async function store(cache, previous, refs, url, hash) {
  // Riutilizza senza ricopiare soltanto byte di cui verifichiamo lo stesso hash.
  const known = previous && await locate(previous.name, previous.cache, url);
  if (known && await matches(known.response, hash, url)) {
    if (url === INDEX) await cache.put(url, known.response);
    else refs.set(url, known.name);
    return;
  }
  let response = await fetch(url);
  if (!await matches(response, hash, url)) {
    response = await fetch(url, {cache: 'reload'});
    if (!await matches(response, hash, url)) throw new Error('Risorsa offline non valida: ' + url);
  }
  await cache.put(url, response);
}

async function previousGameCache() {
  const names = await caches.keys();
  for (const name of names.reverse()) {
    if (name === CACHE || !gameCache(name)) continue;
    const cache = await caches.open(name);
    if (await cache.match(INDEX)) return {name, cache};
  }
}

async function installSnapshot() {
  const cache = await caches.open(CACHE);
  if (await cache.match(READY)) return;
  try {
    const previous = await previousGameCache();
    const refs = new Map();
    const entries = [[INDEX, FILES.get(INDEX)]];
    for (const entry of FILES) if (entry[0] !== INDEX) entries.push(entry);
    for (let i = 0; i < entries.length; i += 8) {
      const jobs = entries.slice(i, i + 8).map(([url, hash]) => store(cache, previous, refs, url, hash));
      const failed = (await Promise.allSettled(jobs)).find(job => job.status === 'rejected');
      if (failed) throw failed.reason;
    }
    if (refs.size) await cache.put(REFS, new Response(JSON.stringify([...refs])));
    await cache.put(READY, new Response(version));
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

async function compatibleWithActiveGame() {
  const active = self.registration.active;
  if (!active) return false;
  const activeVersion = await new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = value => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(value);
    };
    const timeout = setTimeout(() => finish(null), 1500);
    channel.port1.onmessage = ({data}) =>
      finish(data?.type === 'LDS_OFFLINE_STATUS' && data.ready ? data.version : null);
    active.postMessage({type:'LDS_GET_OFFLINE_STATUS'}, [channel.port2]);
  });
  if (!activeVersion) return false;
  if (activeVersion === version) return true;
  const activeName = await caches.has(PREFIX + activeVersion) ? PREFIX + activeVersion : FULL_PREFIX + activeVersion;
  if (!await caches.has(activeName)) return false;
  const activeCache = await caches.open(activeName);
  const entries = new Set((await activeCache.keys()).map(request => request.url)
    .filter(url => url !== READY && url !== REFS));
  for (const url of (await readRefs(activeName, activeCache)).keys()) entries.add(url);
  if (entries.size !== FILES.size || [...entries].some(url => !FILES.has(url))) return false;
  const resources = [...entries].filter(url => url !== INDEX);
  for (let i = 0; i < resources.length; i += 8) {
    const checked = await Promise.all(resources.slice(i, i + 8).map(async url =>
      matches((await locate(activeName, activeCache, url))?.response, FILES.get(url), url)
    ));
    if (checked.includes(false)) return false;
  }
  return true;
}

// Se cambia solo l'HTML, la partita aperta può continuare a usare gli stessi
// asset. La prossima apertura del gioco riceve subito i nuovi comandi.
self.addEventListener('install', event => event.waitUntil((async () => {
  await installSnapshot();
  // Se il worker attivo non può rispondere, conserva l'attivazione ordinaria.
  if (await compatibleWithActiveGame().catch(() => false)) await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const keep = new Set([CACHE, ...(await readRefs(CACHE, cache)).values()]);
  for (const name of await caches.keys()) {
    if (keep.has(name) || !gameCache(name)) continue;
    const candidate = await caches.open(name);
    if (await candidate.match(INDEX)) await caches.delete(name);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = request.mode === 'navigate' && url.href === SCOPE.href ? INDEX : url.href;
  if (!FILES.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await locate(CACHE, cache, key))?.response || Response.error();
  })());
});

self.addEventListener('message', event => {
  if (!event.ports[0]) return;
  const port = event.ports[0];
  if (event.data?.type === 'LDS_APPLY_OFFLINE_UPDATE') {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      if (!await cache.match(READY)) {
        port.postMessage({result:'not-ready'});
        return;
      }
      const game = (await self.clients.matchAll({type:'window', includeUncontrolled:true})).filter(client => {
        const url = new URL(client.url);
        return url.origin === SCOPE.origin && (url.pathname === SCOPE.pathname ||
          url.pathname === new URL(INDEX).pathname);
      });
      // Evita che un’altra partita aperta cambi asset sotto il giocatore.
      if (game.length !== 1 || game[0].id !== event.source?.id) {
        port.postMessage({result:'other-clients'});
        return;
      }
      port.postMessage({result:'accepted'});
      await self.skipWaiting();
    })());
    return;
  }
  if (event.data?.type !== 'LDS_GET_OFFLINE_STATUS') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    port.postMessage({
      type: 'LDS_OFFLINE_STATUS',
      ready: !!(await cache.match(READY)),
      version,
    });
  })());
});
