# ER MATRICOLA — nota del candidato tecnico

## Base di integrazione

- Repository di riferimento: `EsseDiBi/lottatori-di-strada`, `main` al commit `52a3741745e223b875cddc9b4d20688e35fc6008`.
- Blob Git originale di `index.html`: `2fda82244a9fd92a08c7e4589a8100a15564bfae` verificato sul contenuto acquisito.
- Identificatore di gioco: `ermatricola`; forma evoluta: `ermatricola_dorato`; arena: `viterbo`.
- Modulo isolato `img/ermatricola.js` + integrazione tramite `apply-ermatricola.py`: sostituzioni con ancore univoche, senza riscrivere il motore nel suo complesso. Nessuna modifica alle statistiche di altri personaggi.
- Applicare al checkout reale, dove tutte le dipendenze legacy sono presenti. Il checkout locale di collaudo ha esclusivamente stub di alcuni asset legacy, non parte del rilascio, per consentire esecuzione del motore originale in VM. Non distribuirlo come gioco completo standalone.

## Funzionalità

- 40 pose base, 32 evolute, 12 FX raster originali. 10 ulteriori PNG: aula di Viterbo, due ritratti, quattro scritte delle frasi originali, tre vignette. Totale 94 file PNG asset+modulo JavaScript separato.
- Roster, scheda, storia torneo, rivale, arena, sfondo, tema derivato dal tema aula e pubblico animato legacy; alto/basso, movimento, blocchi, presa, montante, sconfitta/KO/rialzo, vittoria, evoluzione.
- Forma base: Lancio del Trattato (libro animato a tre pose), Procedura d'infrazione (scatto), Montante di Lussemburgo e CODDISSE; sei onde d'urlo con danno effettivo, luce e vecchio sulla nuvola della Blasfemia già presente nel gioco, sul lato opposto. Quando riceve almeno cinque colpi ravvicinati, passa all'animazione con capelli infuocati.
- Evoluzione originale dorata: volto stilizzato, barba e baffi biondi, espressione truce, tuta blu e armatura bianca senza elementi dorati, braccia incrociate in guardia, aura gialla raster separata. Impulso azzurro, Scatto sovrano, Ascesa dorata e CIUCCIAME LE PALLE: carica e vera sfera energetica giallo-azzurra con collisione swept, proiettile rimosso dopo l'impatto. Entrambe le direzioni di lancio.
- Effetti a schermo delle quattro battute sempre disponibili; sintesi vocale italiana del browser opzionale e non clonata, rispetta audio muto. SFX chiptune del gioco; la sintesi dipende dalla voce e dal browser.
- Scala dei colpi e dimensione logica = .99 (Gianconi); correzioni solo grafiche .74 base, .87 evoluta, per compensare trasparenze e capelli. Controllo QC grafica indipendente: altezza anatomica stimata circa 139–141 px in entrambe le forme, contro la fascia 135–141 di Gianconi.
- Valori base forza 6, resistenza 6, velocità 7, agilità 5 (somma 24). Taratura RIQ del motore per forma e livello (base/evoluta): Facile 1.25/1.20, Normale 1.15/1.08, Difficile 1.00/1.10. Il gioco a 2 giocatori usa Normale. Difficilissimo: fallback 1 come per il resto della rosa, verificato senza necessità di coefficiente dedicato. Nessun coefficiente globale agli altri personaggi.

## Collaudo e limiti

- Sintassi Node del modulo/otto script inline verificata. 98/98 riferimenti pose e sprite pack caricati nel collaudo grafico, nessun asset ER mancante.
- Smoke VM del motore inline: 51 verifiche superate su 51; 40 prove dei colpi nelle due forme e due direzioni, nuvola in alto sul lato opposto, condizione rabbia, ramo evoluzione, sfere, registrazioni. La VM utilizza il codice originale del motore e simula DOM/Canvas; alcuni vecchi asset non acclusi e errore dello stub legacy `pose-ko.js` già presente nel test baseline non incidono sullo smoke. Verifica visiva reale dei raster con Canvas NAPI in dieci screenshot di guardia, fiamme e super su entrambi i lati: base 144 px (contro Gianconi 152 px, includendo differenze anatomiche e ritaglio), evoluta 164 px con la cresta dorata; hitbox logiche identiche 56×186. Corretti orientamenti, capelli infuocati, battute, nuvola opposta, sfera brillante. La VM non è un browser completo; il primo candidato ha superato la pipeline Chromium reale su checkout integrale (run GitHub 50484149307). La build definitiva viene ricollaudata tramite il ramo candidato.
- Primo campione bilanciamento: 48 match CPU-vs-CPU Normale, 24 per forma; 8/24 base, 10/24 evoluta, simmetria lato sinistro/destra; zero fail. Coefficienti RIQ ritoccati e ricampionati: 96/96 match CPU-vs-CPU Normale senza errore o timeout (base 21/48, 43,75%; evoluta 20/48, 41,67%; lato sinistro/destra comparabili). Entrambe entro ±10 punti percentuali dal 50%; è ancora campione indicativo di sei avversari, non di tutta la rosa. Sul candidato definitivo è stato esteso il ricampionamento a 288 incontri (48 per combinazione forma/difficoltà), zero errori e zero timeout: Facile 43,75%/43,75%, Normale 43,75%/41,67%, Difficile 50,00%/51,04% (base/evoluta, i pareggi valgono mezzo punto). Tutte le sei combinazioni rientrano nella fascia 40–60% del campione; Difficilissimo: altri 96 scontri (41,67% base, 43,75% evoluta), quindi 384 incontri finali senza errori o timeout; anche qui entrambi entro la fascia. L’intera rosa non è stata provata. Il super evoluto infligge 38,2104 danni (condizioni smoke) anche a distanza ravvicinata: la sfera può colpire e sparire nello stesso aggiornamento, mentre a 330–360 px il suo viaggio è misurabile.
- L'aggiornamento del manifest cache/offline deve preservare gli hash legacy e aggiungere i nuovi file; verificare nel checkout completo con il generatore del repository.
- Il collaudo CPU è simulato, non prova una campagna completa, rete multiplayer, dispositivo mobile o APK installato; non dichiarare queste modalità certificate.

## Identità di build congelata

- SHA-256 index.html: `c0a681f478542d1e7f670baf34b93caae5e6de6e3754200f94830d80c927be35`.
- SHA-256 img/ermatricola.js: `4e9b5e84f2b95b528857ada2edab7a25f691259deabdfd1593bbaa8b65c1d347`.
