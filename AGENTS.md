# Lottatori di Strada

Quando il proprietario chiede «lancialo» o «caricalo», pubblica la modifica in entrambi i canali del gioco: il sito GitHub Pages e l’app Android. Verifica che il sito serva la modifica e che l’APK pubblicato la contenga.

Usa asset disegnati per tutte le mosse e le grafiche del gioco, inclusi pose, proiettili, scie, impatti e sovrapposizioni visive. Usa il codice per animare e comporre gli asset e per gestire le collisioni.

## Team a chiamata

Quando si lavora su Lottatori di Strada, il coordinatore attiva il team in `.codex/agents/`. Coinvolge tutti e quattro i ruoli, a turni se necessario, con un mandato proporzionato alla richiesta. Per una chiamata mirata del proprietario attiva il ruolo richiesto.

- `direzione_artistica` valuta la coerenza del gioco e indica i riferimenti di stile.
- `grafica` verifica gli asset in partita e realizza le modifiche grafiche assegnate.
- `sviluppo` segue motore, integrazione e modifiche al codice.
- `collaudo` riproduce difetti e verifica in modo indipendente il risultato delle modifiche.

Per un intervento visivo coinvolgi direzione artistica e grafica. Per una modifica al gioco coinvolgi il collaudo dopo l'implementazione. Le revisioni si svolgono in sola lettura salvo esplicita assegnazione. Assegna a un solo agente ogni file da modificare. Raccogli da ciascun ruolo le prove, le priorità e ciò che resta da verificare. Se la chat non offre i profili personalizzati, usa normali subagenti con il mandato corrispondente letto dal TOML.

Prima del collaudo offline e del rilascio, rigenera `offline-assets.js` con `python tools/update-offline-manifest.py` dopo le modifiche a HTML o agli asset. Verifica che il manifesto corrisponda ai file con `python tools/update-offline-manifest.py --check`.

Per gli sprite dei lottatori usa Gio JJ e Biscio base come riferimenti per contorni e ombre. Mantieni i colori identificativi e verifica in arena almeno guardia, attacco, incassato e KO nelle forme interessate. Il trattamento comune in `img/stile-lottatori.js` riguarda i corpi e i ritratti.

Ogni lottatore giocabile deve avere pugno, calcio, pugno basso, sgambetto, attacco aereo, presa, montante, mossa a distanza, speciale e super. L’evoluzione è distinta dalle mosse. Per colmare una categoria mancante, parti dalla storia del personaggio e dagli asset approvati. Se la storia non offre elementi sufficienti, usa una mossa standard come un’onda di energia, uno scavo o una picchiata, con pose ed effetti disegnati. Verifica danno o effetto previsto, recupero, comandi e possibilità di vittoria su entrambi i lati.
