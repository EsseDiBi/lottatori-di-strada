# BEBA — figura intera nella selezione, 27 dicembre 2026

## Correzione

Nell'anteprima grande sul piedistallo BEBA veniva disegnata con il ritaglio del ritratto, tagliato alla vita. Ora usa il renderer comune del lottatore: figura intera, scala del personaggio, piedi sul piedistallo e orientamento verso l'avversario sui due lati. Le caselle della selezione conservano il ritratto a mezzobusto.

File di produzione: `index.html` (renderer dell'anteprima e marcatore `beba-r02`) e `offline-assets.js` rigenerato. Si riutilizzano le guardie complete approvate. Direzione artistica, grafica e sviluppo hanno confermato separatamente la causa e il percorso di correzione.

## Verifiche prima della pubblicazione

- Collaudo indipendente della selezione: 19/19 controlli superati tramite UI pubblica senza bridge; desktop 1280×900 e mobile 844×390, profili nuovo e precedente, BEBA a figura intera su G1/G2 con orientamento corretto, caselle a mezzobusto e progressi conservati. Test ripetibile `node tools/beba-selection-smoke.cjs`; report e otto schermate in `prove/beba-selection/`.
- Smoke BEBA completo: 40/40 casi delle mosse, due forme e due lati, 65 controlli superati, nessun errore JavaScript; selezione, nomi, trofei, profilo precedente e touch inclusi.
- Bootstrap Android: 16/16 test superati.
- Manifesto offline rigenerato e verificato con `python tools/update-offline-manifest.py --check`.
- PWA su Chrome con telefono emulato in orizzontale: 12/12 controlli superati; avvio e ricarica senza rete, tutti i 13 file BEBA disponibili offline, selezione e trofei, profilo nuovo e precedente, progressi conservati.
- La prima esecuzione PWA nella sandbox non recuperava gli atlas annidati dalla cache. Ripetizione fuori sandbox completamente positiva; nessuna modifica al service worker.

La pubblicazione aggiorna GitHub Pages e il pacchetto Android. La verifica dei file serviti dal sito e dell'HTML effettivo nell'APK pubblicato viene registrata negli artefatti locali del rilascio, dopo le due pipeline.

## Limiti

Collaudo su Chrome desktop e telefono emulato; nessun telefono fisico utilizzato. Questo intervento riguarda l'anteprima della selezione. Non sono state ripetute una campagna Arcade intera, una sessione online fra dispositivi o la calibrazione del bilanciamento.
