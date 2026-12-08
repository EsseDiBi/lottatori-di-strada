# CAFONI — asset della prima versione giocabile

Generati con lo strumento integrato imagegen il 2026-12-08. Destinazione runtime: `img/cafoni/`. Nessuna fotografia originaria disponibile in questa sessione: il volto è un'interpretazione del brief, da confrontare con i riferimenti del proprietario.

## Set di prompt e sorgenti

Tutti i prompt richiedono pixel art arcade anni Novanta, contorni scuri, ombre in tre toni, sagome intere e sfondo trasparente salvo arena.

- Atlante 4×4: uomo italiano molto muscoloso, capelli corti castani e barba corta, rivolto a destra. Prime due righe con maglia verde, gilet trekking, pantaloncini kaki, scarponi, cappellino contrario e occhiali sportivi; ultime due con maglia rosso scuro e collo giallo, sciarpa giallorossa, pantaloncini bianchi, calzettoni rossi, senza cappello/occhiali. Pose in ordine: guardia, pugno, calcio alto, pugno basso, sgambetto, attacco aereo, montante, KO. Sorgente: `exec-18a2ddb9-248e-4476-943c-7c3a63ea891c.png`.
- Atlante extra 4×2: stesso personaggio e due tenute; colonne parata, colpito al torace, presa, vittoria con braccia alte. Sorgente: `exec-db6a70e2-9375-4de3-a536-b689222af6e7.png`.
- Effetti separati: lupa di energia giallorossa verso destra, fumogeno, curva con bandiere, esplosione, bastoncini trekking con scia verde. Il pallone da calcio del primo atlante è stato scartato su correzione del proprietario. Sorgente: `exec-1bcc0ade-f6f6-4e5e-b49c-f928edcb8feb.png`.
- Sciarpa rosso scuro/gialla a strisce, frange e arco ellittico di rotazione, senza persona. Sorgente: `exec-ff93f849-9611-4913-8deb-7fe21a5c11ce.png`.
- Meteorite definitivo: **un pallone da rugby ovale**, cuoio marrone, cuciture e lacci, fasce crema, inclinato in discesa verso destra, scia di fuoco gialla. Nessun motivo a pentagoni da calcio. Sorgente: `exec-38261008-3bdf-4748-b88a-a3b15acfd930.png`.
- Arena: interno Colosseo, archi in travertino, cielo al crepuscolo, piccoli stendardi rossi/gialli, quarto inferiore sabbioso libero per il combattimento, nessun lottatore o testo. Sorgente: `exec-f887bf26-eb01-47da-89a8-0b6fb198294d.png`.

I sorgenti sono conservati nel percorso imagegen della sessione: `C:/Users/ssoar/.codex/generated_images/01a25763-4209-7331-840d-bda7c45ab116/`. Tutti i PNG consumati dal gioco sono salvati nel repository. I tool `tools/cafoni-cut-atlas.cjs` e `tools/cafoni-effects.cjs` eseguono ritaglio e riduzione, senza generare disegni. L'arena è ridotta a 480×270, la sciarpa a 240px e il pallone a 200px di larghezza.

## Limiti artistici

24 pose disegnate, due forme. Camminata, avvio mosse e ritratto riusano la guardia; rialzo riusa la posa bassa. Rimangono piccoli bordi rossi originari e i pugni della vittoria base arrivano al bordo superiore del sorgente. La maglia è una rappresentazione giallorossa generica, senza sponsor Barilla verificato. Il confronto con le fotografie e un successivo passaggio animazione restano aperti.
