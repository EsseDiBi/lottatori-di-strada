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

## Direttive permanenti: arte e aggiornamenti

- Tutte le scritte grafiche del gioco devono essere lettering disegnato con la generazione immagini di ChatGPT (tavole/sprite raster PNG/WebP), non SVG costruiti a mano nel codice, forme generate nel renderer o semplici caratteri Canvas. Anche logo, nomi delle mosse, titoli, onomatopee e pulsanti illustrati seguono il canone. Conserva testo semantico, nomi accessibili e contenuti letti dalle tecnologie assistive.
- Non usare codice per disegnare l'arte: generare con ChatGPT le tavole per pose, fotogrammi, proiettili, scie, impatti, aure e sovrapposizioni. Il codice li carica, ritaglia, posiziona, compone e anima; gestisce inoltre interfaccia, collisioni e logica. Mai promuovere una forma procedurale di prova a opera definitiva.
- Ogni mossa deve raccontare il personaggio oppure avere un effetto forte e leggibile. Dai al montante una firma visiva (es. aura, colonna o lampo). Non confondere impatto grafico con un aumento automatico di danno o portata.
- Nella scelta lottatore, mezzibusti con un'unica inquadratura. In Sala Trofei, figure intere ben ancorate al podio, con proporzioni relative leggibili; storie brevi e coerenti con il personaggio.
- Gli aggiornamenti del gioco devono poter essere applicati dalla schermata iniziale tramite «Aggiorna» senza un nuovo download APK per gli aggiornamenti di contenuto. Non interrompere un round, scartare salvataggi, attivare pacchetti parziali o spacciare per aggiornamento del binario un refresh del gioco. Documenta a parte quando serve un nuovo APK per funzioni native.
- Prima della pubblicazione: collauda le due forme e i due lati, la selezione e i trofei a schermo piccolo, un profilo esistente e uno nuovo, il percorso con e senza rete, e verifica sito e APK pubblicati. Distingui sempre emulazione da telefono reale.

## Regole di gioco e audit

- Le regole di gioco decise dal proprietario (equilibrio, evoluzione, modalità, scritte vietate, mappa) sono in `docs/REGOLE_DI_GIOCO.md`. Leggile prima di cambiare il gioco e annota lì ogni nuova decisione, con la data.
- Claude (Vera) è supplente e auditor del progetto. Per permetterle il controllo: commit chiari in italiano, una nota di rilascio in `prove/` per ogni rilascio (cosa cambia, file, prove fatte, cosa non è provato), una sola sessione alla volta che pubblica.
- Personaggi, consensi delle persone reali e stato dei lavori stanno su Dropbox, fuori dal repository, in `/Lottatori-di-Strada/00_Passaggio-a-ChatGPT/`.
