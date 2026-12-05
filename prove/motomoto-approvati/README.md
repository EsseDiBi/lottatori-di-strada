# MOTO MOTO — asset approvati

MOTO MOTO è già stato integrato dalla PR #1. Questa PR applica i **tre fogli approvati allegati alla chat** e le nuove scritte alla main aggiornata `74dfebd`, conservando le successive correzioni di combattimento e moonwalk. Nessun push diretto su main.

## File e grafica

- `img/motomoto.js`: guardie, camminate, salto, pugno, calcio, parate, reazioni, KO/rialzo, vittoria e ritratti estratti dai PNG forniti; verde e frange rimossi, emblema della guardia in verde, bottoni della seconda guardia MIB neri. Ancore per posa e guardie normalizzate a 122 px, come SDB. Le pose mancanti (montante, sgambetto, parata bassa e presa) restano quelle aggiunte su main il 1° dicembre, senza introdurre nuovi fotogrammi inventati.
- Bocca MIB con le quattro pose approvate ingrandite del 35%, ciclo grido/risucchio/masticazione/sputo già presente e avversario reale. `img/motomoto-combat.js` cambia soltanto la resa: sette frame di interpolazione e dissolvenza per ogni passaggio. Danni, tempi, portata, rilascio, IA, statistiche e fattori di forza della main attuale sono conservati.
- Otto nuove scritte arcade. Le etichette già introdotte su main restano disponibili.
- `img/arene/varese.png`: arena originale di Cugi con le due bandiere grandi rosse/bianche e strisce blu; resto del fondale preservato. Posizione Varese già presente su main.
- `img/finali/motomoto.png`: trittico estratto dal secondo foglio approvato.
- `index.html`: collegamenti delle scritte, senza refactoring. `sw.js`: VERSIONE **lds-232 → lds-233**, incremento di uno.

## Chrome headless 844×390

Zero eccezioni JavaScript, zero errori console e nessuna risorsa locale mancante nei controlli finali. Scelta e scheda renderizzate. Speciale, distanza e super a segno in entrambe le forme; evoluzione riuscita; MIB cattura e rilascia l’avversario. Danno misurato della super MIB nel caso mirato: 23.900 PV.

Quattro incontri completi, con rendering periodico e trasformazioni originali attive; avversario casuale selezionato con seed 705:

- stefano, forma iniziale base, seed 701: 2–0, 2837 tick, completato.
- stefano, forma iniziale MIB, seed 702: 2–1, 6445 tick, completato.
- ciarli, forma iniziale base, seed 703: 1–2, 5249 tick, completato.
- ciarli, forma iniziale MIB, seed 704: 0–2, 2961 tick, completato.

Video della sequenza: [bocca-mib.webm](bocca-mib.webm). [Scelta](scelta.png), [scheda](scheda.png) e i quattro screenshot richiesti:

| Guardia | Calcio |
|---|---|
| ![Guardia](guardia.png) | ![Calcio](calcio.png) |

| Speciale | Super MIB |
|---|---|
| ![Speciale](speciale.png) | ![Super MIB](super.png) |

## CPU contro CPU: risultati attuali e limiti

Ripetuto il banco di prova della PR #1 sul codice di questa PR, con l’unica correzione di portabilità del percorso del server per Windows. Roster sbloccato: **49 avversari**, due seed (offset 32), entrambi i lati, tre difficoltà, entrambe le forme mantenute fisse per ogni round. Motore originale `step` e `aiInput`, fino al KO o al tempo regolamentare; niente disegno o audio durante le simulazioni.

**1176 round: 617 vittorie, 559 sconfitte, 0 pareggi, 52.47% complessivo.**

| Difficoltà:forma | Round | Punteggio % |
|---|---:|---:|
| easy:base | 196 | 48.47% |
| easy:evolved | 196 | 58.16% |
| normal:base | 196 | 49.49% |
| normal:evolved | 196 | 48.98% |
| hard:base | 196 | 56.63% |
| hard:evolved | 196 | 53.06% |

**Il 48–52% non è raggiunto in tutte le combinazioni.** In particolare Facile/evoluta e Difficile/base risultano sopra la fascia. Il rapporto storico da 7.056 round riguarda il codice precedente alle modifiche del 2 dicembre e non dimostra il bilanciamento di questa revisione. Questa PR non cambia nuovamente la taratura della main aggiornata; mantiene e dichiara il limite. Due seed costituiscono un campione ristretto (circa ±7 punti per gruppo), non una garanzia sulla percentuale reale. Risultati, seed e impronte dei sorgenti in [risultati-cpu.json](risultati-cpu.json).

## Riproduzione e limiti

Installare Playwright nella cartella di queste prove; per i controlli grafici impostare `CHROME_PATH` e usare `node browser.cjs checks`, `node browser.cjs matches`, `node browser.cjs motion`. Il video richiede `npx playwright install ffmpeg`. Per la simulazione usare `balance.cjs` con `BALANCE_REPO`, `BALANCE_CHROMIUM`, `BALANCE_REPEATS=2`, `BALANCE_SEED_OFFSET=32`, `BALANCE_WORKERS=1` e `BALANCE_OUT`.

Il ponte di prova viene inserito solo nella copia locale servita dal banco, non nel gioco pubblicato. Non è stato svolto un intero Mondiale/Arcade fino al termine, né test multiplayer o su dispositivi fisici. Le pose sono quelle disponibili nei tre fogli, con proporzioni armonizzate; le quattro pose autonome mancanti restano le grafiche già presenti su main. Non dichiaro prove non eseguite.
