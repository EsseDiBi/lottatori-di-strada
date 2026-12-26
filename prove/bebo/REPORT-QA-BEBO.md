# Collaudo indipendente — BEBO

## Metodo e ambito

Motore JavaScript originale in VM Node, Canvas reale N-API, fixture isolate, RNG riproducibile, entrambi i lati. Non si tratta di un test fisico su telefonino. Il vecchio snapshot locale ha immagini legacy segnaposto; per verificare l'arena e i missili sono stati ripristinati esclusivamente nel banco di prova gli asset legacy originali `gale.js`, `mecha2.js` e `maxbiondo.js` con hash GitHub verificato. Il browser Chromium e simulazione touch/PWA vengono eseguiti separatamente sulla candidate GitHub dall'agente coordinatore.

## Esito gameplay

- 127/127 verifiche VM passate, comprese 40 prove dei dieci input di attacco in due forme e due direzioni, recupero, assenza di proiettili sopravvissuti, stati e coordinate numeriche valide.
- Altezza visiva della guardia BEBO: 198 px, identica a BISCIO (198 px) con piedi a y=467, in entrambi i lati. Arena `laguna`, condivisa con Marghera.
- Tsunami Spritz: artwork copre 532/540 px (margine di quattro pixel per dissolvenza); collisione alta tutto lo schermo, anche in salto, esattamente un impatto, parabile alto/basso, nessun colpo alle spalle; wave-vs-wave annulla l'offesa di entrambi, wave-vs-proiettile compatibile (pacchetto BEBO/cactus MAX) consuma il proiettile e prosegue. L'errore iniziale di collisione all'indietro è stato corretto.
- Mecha: stessa routine `mmiLaunch` e 36 missili del Mecha Gatto, startup/active/recovery 40/46/40, 5 impatti massimi e 18 danni nominali prima dei modificatori. La pulizia delle liste proiettili/fumo a cambio round è verificata dopo una raffica interrotta. Acquisiti frame con missili originali 107x34 e fumo/impatti in entrambe le direzioni.
- Evoluzione e regressione di livello, nome persistente, rifiuto della terza forma. Speciale riutilizzabile solo dopo 6 secondi di cooldown; massimo un proiettile ranged simultaneo; una super con 100 punti di meter.
- Profilo vecchio: conserva nomi personalizzati e personaggi, aggiunge BEBO una sola volta.
- Audit artistico PNG: 73 immagini distinte, nessuna anomalia di clipping/canvas/baseline/alpha secondo audit dell'agente artistico; revisione visiva separata sul Canvas reale, schermate `results-laguna/` e `mecha-real-visual/`.
- Regressione legacy: dieci personaggi (`max`, `biscio`, `marouges`, `marghera`, `nicozago`, `carolluz`, `frisbee`, `stefano`, `ermatricola`, `mecha`), 360 attacchi completi esattamente uguali prima/dopo su danni, timing, hit, missili, stati, meter; 20 tentativi di evoluzione indisponibile Biscio con identico esito; 0 differenze. L'intervento intenzionale globale è la pulizia delle raffiche stale al cambio round.

## Bilanciamento

Duelli CPU vs CPU, entrambe le posizioni, otto avversari (`biscio`, `marouges`, `marghera`, `nicozago`, `carolluz`, `max`, `frisbee`, `stefano`), quattro difficoltà, otto semi complessivi, forme fissate per isolare il confronto. Valore indicato = quota round vinti, un pareggio vale mezzo punto. Nessun errore, timeout o stato numerico non valido sui 1024 round finali (512 calibrazione + 512 holdout con semi nuovi).

| Difficoltà | Moltiplicatore base/mecha | Calibrazione base/mecha | Holdout base/mecha | Combinato base/mecha |
|---|---:|---:|---:|---:|
| Facile | 1.08 / 1.40 | 48.44% / 51.56% | 39.06% / 50.00% | 43.75% / 50.78% |
| Normale | 1.18 / 1.40 | 53.13% / 46.88% | 53.13% / 48.44% | 53.13% / 47.66% |
| Difficile | 1.18 / 1.72 | 50.00% / 46.88% | 54.69% / 54.69% | 52.34% / 50.78% |
| Molto difficile | 1.18 / 1.65 | 46.88% / 48.44% | 50.00% / 43.75% | 48.44% / 46.09% |

**Aggregato:** base 49.41%, mecha 48.83%, complessivamente 49.12%. Sette celle su otto rientrano nella fascia orientativa 45–55%; Facile base leggermente sotto al limite. Nel campione la forma base in Facile mostra 42.2% dal lato 0 e 45.3% dal lato 1: la grande differenza lato riscontrata in calibrazione non si riproduce. Ciò indica buona parità aggregata, non garantisce identica forza in ogni matchup o in ogni stile umano.

Dati riproducibili: `tune-full2/balance.json` (tranne hard), `hard-1.72/balance.json` (hard), `final-holdout/balance.json`; `legacy-compare.json`; `results-final/smoke.json`. Browser/PWA test source `browser.cjs`, `pwa.cjs`, `probe.js`.
