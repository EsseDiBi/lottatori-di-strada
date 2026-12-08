// Lottatori di Strada: ogni cache attiva contiene un rilascio verificato.
importScripts('./offline-assets.js');

const {version, assets} = self.LDS_OFFLINE_MANIFEST;
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'lds-snapshot-1:' + SCOPE.pathname + ':';
const CACHE = PREFIX + version;
const INDEX = new URL('index.html', SCOPE).href;
const READY = new URL('__lds_snapshot_ready__', SCOPE).href;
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

async function store(cache, previous, url, hash) {
  // Riutilizza la risorsa dalla cache precedente solo se ha gli stessi byte.
  const known = previous && await previous.match(url, {ignoreSearch: true});
  if (await matches(known, hash, url)) {
    await cache.put(url, known);
    return true;
  }
  let response = await fetch(url);
  if (!await matches(response, hash, url)) {
    response = await fetch(url, {cache: 'reload'});
    if (!await matches(response, hash, url)) throw new Error('Risorsa offline non valida: ' + url);
  }
  await cache.put(url, response);
  return false;
}

async function previousGameCache() {
  const names = await caches.keys();
  for (const name of names.reverse()) {
    if (name === CACHE || !(name.startsWith(PREFIX) || /^lds-\d/.test(name))) continue;
    const cache = await caches.open(name);
    if (await cache.match(INDEX)) return cache;
  }
}

async function installSnapshot() {
  const cache = await caches.open(CACHE);
  if (await cache.match(READY)) return;
  try {
    const previous = await previousGameCache();
    const previousFiles = previous ? (await previous.keys()).filter(request => request.url !== READY) : [];
    let compatible = previousFiles.length === FILES.size &&
      previousFiles.every(request => FILES.has(request.url));
    const entries = [[INDEX, FILES.get(INDEX)]];
    for (const entry of FILES) if (entry[0] !== INDEX) entries.push(entry);
    for (let i = 0; i < entries.length; i += 8) {
      const jobs = entries.slice(i, i + 8).map(([url, hash]) => store(cache, previous, url, hash));
      const results = await Promise.allSettled(jobs);
      const failed = results.find(job => job.status === 'rejected');
      if (failed) throw failed.reason;
      if (compatible) {
        compatible = results.every((result, offset) => result.value || entries[i + offset][0] === INDEX);
      }
    }
    await cache.put(READY, new Response(version));
    return compatible;
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

// Se cambia solo l'HTML, la partita aperta può continuare a usare gli stessi
// asset. La prossima apertura del gioco riceve subito i nuovi comandi.
self.addEventListener('install', event => event.waitUntil((async () => {
  if (await installSnapshot()) await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name === CACHE) continue;
    if (name.startsWith(PREFIX) || /^lds-\d/.test(name)) {
      const cache = await caches.open(name);
      if (await cache.match(INDEX)) await caches.delete(name);
    }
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
    return await cache.match(key) || Response.error();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'LDS_GET_OFFLINE_STATUS' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    event.ports[0].postMessage({
      type: 'LDS_OFFLINE_STATUS',
      ready: !!(await cache.match(READY)),
      version,
    });
  })());
});
