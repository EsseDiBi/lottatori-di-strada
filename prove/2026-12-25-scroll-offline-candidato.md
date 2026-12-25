# Correzioni scorrimento/indicatore offline — candidato del 25 dicembre 2026

Base fcc5138f13b2ee5ed951e179ac8161de0d3a90d5 (APK 1.272). Nessun cambiamento a sprite, mosse, equilibrio, controlli mappati, salvataggi oppure meccanica online.

- Tastiera: nel solo incontro i tasti di scorrimento senza modificatori non spostano l'arena; restano i controlli nativi (Space su pulsanti/disclosure, campi, scorciatoie di sistema) e le funzioni del gioco.
- Offline: una verifica per controller, timeout esplicito, massimo tre tentativi, recupero su ritorno online/visibilità, risposte vecchie ignorate, stato pronto solo dopo conferma del controller corrente. Conservato messaggio di aggiornamento in attesa. Nessuna modifica al service worker o al bootstrap APK.
- Manifest rigenerato e verificato; cambia soltanto hash index.html e versione del manifest. Snapshot VM rete/cache simulata: 1409 risorse della base, scaricato soltanto index.html, attivazione compatibile e tre risorse lette esattamente offline.
- Test Node VM sugli snippet effettivi: 13/26 base, 26/26 candidato. Test bootstrap Android nativi 16/16. Otto script inline compilati, diff check PASS.
- Browser/telefono: Chromium di sistema non avviabile (binario assente), nessun playtest umano o fisico. Serve ripetere da browser reale prima del rilascio, con viewport 1280x720, tasti, due forme e due lati, selezione/trofei, salvataggi, nuova installazione, offline e aggiornamento. Il multiplayer reale non è stato collaudato. Candidato non promosso a main; Pages/APK pubblici invariati.

Comandi: `node tools/qa-scroll-offline-20261225.cjs`, `node tools/qa-offline-package-20261225.cjs` (richiede commit base), `node --test app-android/bootstrap.test.cjs`, `python tools/update-offline-manifest.py --check`.

Revisione separata sul primo candidato: 26/26 (16 tastiera, 10 offline) con mock V8 indipendente. Rilievo sul click Aggiorna durante la verifica di un controller cambiato: corretto con gate esplicito, non afferma versione corrente prima della conferma; test 26/26 e snapshot completo ripetuti. Tentata installazione della sola dipendenza Playwright Chromium Headless Shell in /tmp: CDN risponde 403, nessuna installazione completata. Non aggirare il blocco: browser effettivo ancora pendente.
