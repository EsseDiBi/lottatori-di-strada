/* L'APK avvia sempre la copia interna. Aggiorna apre il gioco online su richiesta. */
(() => {
  'use strict';
  function bind() {
    const button = document.getElementById('ldsUpdate');
    if (!button || location.hostname !== 'localhost') return;
    button.hidden = false;
    const inputEvents = ['pointerdown', 'touchstart', 'keydown', 'click', 'gamepadconnected'];
    const preference = 'lds-app-open-online';
    const check = async(isAutomatic) => {
      if (button.disabled || !window.ldsTitleCanUpdate?.()) return;
      const status = document.getElementById('ldsUpdateStatus');
      const setState = (state, description) => {
        button.dataset.state = state;
        status.textContent = description;
      };
      if (navigator.onLine === false) {
        setState('offline', 'Connessione assente. Resta disponibile il gioco interno.');
        return;
      }
      const target = new URL('https://essedibi.github.io/lottatori-di-strada/index.html');
      target.searchParams.set('apk', String(Date.now()));
      const abort = new AbortController();
      const timeoutMs = isAutomatic ? 2200 : 5000;
      const deadline = performance.now() + timeoutMs;
      const stop = () => abort.abort();
      const timer = setTimeout(stop, timeoutMs);
      if (isAutomatic) for (const type of inputEvents) addEventListener(type, stop, true);
      button.disabled = true;
      setState('busy', 'Controllo disponibilità del gioco online.');
      try {
        if (isAutomatic && Array.from(navigator.getGamepads?.() || []).some(Boolean)) return;
        const response = await fetch(target.href, {
          method: 'HEAD', mode: 'cors', redirect: 'error', credentials: 'omit',
          cache: 'no-store', signal: abort.signal
        });
        if (!abort.signal.aborted && performance.now() < deadline && !document.hidden &&
            window.ldsTitleCanUpdate?.() && response.ok &&
            /^text\/html(?:;|$)/i.test(response.headers.get('content-type') || '')) {
          try { localStorage.setItem(preference, '1'); } catch (_) {}
          location.replace(target.href);
          return;
        }
        setState('error', 'Gioco online non caricato. Resta disponibile il gioco interno.');
      } catch (_) {
        setState('error', 'Connessione al gioco online non riuscita. Riprova.');
      } finally {
        clearTimeout(timer);
        if (isAutomatic) for (const type of inputEvents) removeEventListener(type, stop, true);
        button.disabled = false;
        if (button.dataset.state === 'busy') delete button.dataset.state;
      }
    };
    button.addEventListener('click', () => check(false));
    try { if (localStorage.getItem(preference) === '1') check(true); } catch (_) {}
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind, {once:true});
  else bind();
})();
