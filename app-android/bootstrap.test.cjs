const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, 'bootstrap.js'), 'utf8');
const ok = {ok: true, headers: new Headers({'Content-Type': 'text/html; charset=utf-8'})};

function setup({hostname = 'localhost', online = true, preference, gamepads = [], hidden = false} = {}) {
  const events = new EventTarget();
  const button = Object.assign(new EventTarget(), {hidden:true, disabled:false, dataset:{}});
  const status = {textContent:''};
  const document = {hidden, readyState:'complete', getElementById: id => id === 'ldsUpdate' ? button : status};
  let time = 0, canUpdate = true;
  let expire, finish, reject;
  const urls = [], probes = [], prefs = new Map(preference ? [['lds-app-open-online','1']] : []);
  vm.runInNewContext(source, {
    URL, AbortController, Date, Array, document,
    window: {ldsTitleCanUpdate: () => canUpdate},
    localStorage: {getItem: key => prefs.get(key), setItem: (key, value) => prefs.set(key,value)},
    navigator: {onLine: online, getGamepads: () => gamepads},
    location: {hostname, replace: url => urls.push(url)},
    performance: {now: () => time},
    setTimeout: f => { expire = f; return 1; },
    clearTimeout: () => {},
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    fetch: (url, opts) => {
      probes.push({url, opts});
      return new Promise((resolve, fail) => { finish = resolve; reject = fail; });
    },
  });
  return {events, document, button, status, prefs, urls, probes, click:()=>button.dispatchEvent(new Event('click')),
    resolve: value => finish(value), reject: () => reject(new TypeError('Network')), expire: () => expire(),
    delay: t => {time = t;}, startPlaying: () => {canUpdate=false;}};
}

test('al primo avvio propone Aggiorna senza rete attiva in background', () => {
  const h = setup();
  assert.equal(h.button.hidden, false);
  assert.deepEqual(h.probes, []);
});
test('click online: HEAD CORS sulla destinazione esatta e ricorda la preferenza', async () => {
  const h = setup();
  h.click();
  assert.equal(h.probes[0].opts.method, 'HEAD');
  assert.equal(h.probes[0].opts.mode, 'cors');
  assert.equal(h.probes[0].opts.redirect, 'error');
  assert.match(h.probes[0].url, /^https:\/\/essedibi\.github\.io\/lottatori-di-strada\/index\.html\?apk=\d+$/);
  h.resolve(ok);
  await new Promise(setImmediate);
  assert.deepEqual(h.urls, [h.probes[0].url]);
  assert.equal(h.prefs.get('lds-app-open-online'),'1');
});
test('riapertura dopo scelta online tenta lo stesso WebView', async () => {
  const h = setup({preference:true});
  assert.equal(h.probes.length,1);
  h.resolve(ok);
  await new Promise(setImmediate);
  assert.equal(h.urls.length,1);
});
test('offline: controllo disponibile e nessun salto al click', () => {
  const h = setup({online:false});
  h.click();
  assert.equal(h.button.hidden, false);
  assert.equal(h.button.dataset.state, 'offline');
  assert.deepEqual(h.probes, []);
});
test('pagina web: il bootstrap nativo non prende controllo', () => {
  const h = setup({hostname:'essedibi.github.io',preference:true});
  h.click();
  assert.equal(h.button.hidden, true);
  assert.deepEqual(h.probes, []);
});
test('gamepad già collegato: non interrompe avvio locale automatico', () => {
  const h = setup({gamepads:[{}], preference:true});
  assert.deepEqual(h.probes, []);
});
for (const [label, response] of [['HTTP 404',{...ok,ok:false,status:404}], ['HTTP 503',{...ok,ok:false,status:503}], ['risposta non HTML',{...ok,headers:new Headers({'Content-Type':'text/plain'})}]]) {
  test(label + ': resta sul gioco locale', async () => {
    const h = setup();
    h.click();
    h.resolve(response);
    await new Promise(setImmediate);
    assert.deepEqual(h.urls, []);
    assert.equal(h.button.dataset.state, 'error');
  });
}
for (const type of ['pointerdown', 'keydown', 'gamepadconnected']) {
  test(type + ': non interrompe la sessione locale al riavvio', async () => {
    const h = setup({preference:true});
    h.events.dispatchEvent(new Event(type));
    assert.equal(h.probes[0].opts.signal.aborted, true);
    h.resolve(ok);
    await new Promise(setImmediate);
    assert.deepEqual(h.urls, []);
  });
}
test('rete non disponibile o CORS rifiutato', async () => {
  const h = setup();
  h.click();
  h.reject();
  await new Promise(setImmediate);
  assert.deepEqual(h.urls, []);
});
test('timeout, anche se la risposta riesce in ritardo', async () => {
  const h = setup();
  h.click();
  h.expire();
  h.resolve(ok);
  await new Promise(setImmediate);
  assert.deepEqual(h.urls, []);
});
test('risposta oltre il termine con timer ritardato', async () => {
  const h = setup();
  h.click();
  h.delay(5400);
  h.resolve(ok);
  await new Promise(setImmediate);
  assert.deepEqual(h.urls, []);
});
test('non naviga se il giocatore ha già iniziato o ha lasciato la finestra', async () => {
  for (const stop of [h=>h.startPlaying(),h=>{h.document.hidden = true;}]) {
    const h = setup();
    h.click();
    stop(h);
    h.resolve(ok);
    await new Promise(setImmediate);
    assert.deepEqual(h.urls, []);
  }
});
