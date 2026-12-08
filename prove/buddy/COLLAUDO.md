# BUDDY — collaudo della build locale buddy-r01

Esito: **89/89 controlli browser e 5/5 controlli offline superati**, senza errori JavaScript o risorse mancanti. Rapporti riproducibili: `test-smoke.json` e `test-offline.json`, con hash dei sorgenti verificati.

## Gioco

- 40 combinazioni: dieci categorie, due forme, entrambi i lati. Ogni mossa produce danno e termina il recupero; i danni sono uguali fra sinistra e destra.
- Verificati comandi di evoluzione, ritorno alla base, rialzo, tre cadute con perdita della forma e KO. Vittoria possibile con entrambe le forme su entrambi i lati.
- Parate alte e basse, blocco dei proiettili, presa contro la guardia, super mancata con recupero regolare.
- Eventi reali della tastiera per il pugno e handler pointer touch per speciale, evoluzione e super, oltre ai comandi del motore per tutte le categorie.
- Dodici partite CPU a difficoltà normale contro Max, Baracus e Pappy, nelle due forme e sui due lati: tutte concluse con KO. Il campione non costituisce una statistica di bilanciamento.
- Selezione, salvataggio e ricaricamento senza duplicazione del personaggio.

## Grafica

30 pose e 8 effetti disegnati. Le catture `test-base-*` e `test-gold-*` mostrano guardia, attacco, incassato e KO nel pub di Baracus insieme a Max. La direzione artistica e il collaudo hanno verificato statura minuta della base, massa muscolare, occhi chiusi e levitazione della forma dorata. Ancoraggi corretti per attacchi, prese e pose estese.

`test-base-ball.png` documenta lo schiacciamento con il pallone gigante; `test-gold-lotus.png` mostra la pianta e il bersaglio sepolto fra le radici. Le scritte vengono nascoste soltanto nella cattura tecnica dei super per rendere leggibili gli asset. Nel gioco resta il titolo della super; rimossa la seconda scritta che si sovrapponeva al loto.

## Offline

Manifesto rigenerato e verificato con:

```text
python tools/update-offline-manifest.py
python tools/update-offline-manifest.py --check
```

Il test usa HTML e service worker originali, profilo Chrome temporaneo su disco. Cache completa: 1.072 risorse del gioco più il marcatore di completamento, incluse tutte le 39 risorse di BUDDY (modulo e 38 PNG). Dopo disconnessione simulata, ricaricamento a freddo e decodifica di guardie, pallone, loto e radici riusciti.

La prima diagnosi offline usava un contesto incognito in memoria: durante il riempimento venivano espulse risorse già salvate. Il profilo su disco conserva l'intero snapshot. Nessuna modifica al service worker è stata necessaria.

## Riproduzione e limiti

```text
node tools/buddy-smoke.cjs
node tools/buddy-smoke.cjs --offline
```

Ambiente verificato: Chrome headless su Windows, HTTP locale. Il test di combattimento aggiunge soltanto accessi di prova all'HTML servito; non introduce hook nel gioco salvato. Il test offline usa la pagina originale. Verifiche di sintassi e `git diff --check` superate.

I quattro ruoli hanno contribuito con direzione artistica, generazione/estrazione grafica, integrazione e revisione indipendente del collaudo. Non eseguiti test su Android fisico, controller fisico o multiplayer remoto. La pipeline Android esistente copia `index.html` e l'intera cartella `img`, che ora includono BUDDY. Questa attività prepara la build locale; non ha pubblicato sito o APK.
