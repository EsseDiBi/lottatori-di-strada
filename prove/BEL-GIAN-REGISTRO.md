# IL BEL GIAN — Registro di sviluppo 2026-12-07
Progetto: picchiaduro 2D originale, non Arena Due Turbo Plus.
## Mandato e vincoli
- 1,80 m, scala SDB 1.08; magro e atletico, blazer blu senza logo rosso, camicia bianca, pantaloni cachi e occhiali da sole. Sprite guardia precedentemente approvato; migliorare la somiglianza del volto a partire dall'originale approvato, non da un sostituto.
- Base: seduzione/sorriso, bacio volante, placcaggio rugby, Havana bulldog travolgente. Evoluto: armatura volante argento e mosse analoghe. Vittoria sul Ciao rosso; gruppo rugbysti e famiglia.
- Arena Gallarate: enorme garage pieno di veicoli, Volkswagen minivan anni '70. Candidato T2 verde acqua/crema, auto e Ciao rosso; corsia frontale libera; veicoli scenografici. Scelta cromatica e nome arena provvisori.
## Esecuzione
- img/belgian-garage.js: renderer pixel art 320x180, registrazione arena e specifica personaggio.
- prove/belgian-gallarate.html: anteprima fondale standalone (aprire da server locale).
- prove/install-belgian-garage.py: patch reversibile mediante verifica di due ancore, senza cambiare il resto del file.
- Test eseguiti: renderer con contesto simulato (624 rettangoli, 60 poligoni); registrazione simulata; budget stat 24; patch su copia in memoria del vero index, sette script inline compilati senza errori. NON testato in browser o su smartphone.
- Tentativo di scrittura index (5,7 MB) fallito nel connettore con errore HTTP/2; lettura successiva conferma blob invariato. Eseguire il patcher da checkout locale, prima --check, poi senza opzione. main non modificato.
## Bilanciamento preliminare
Forza 5, resistenza 4, velocità 8, agilità 7 (24 punti come il motore). Non convalidato in duelli.
## Gate di rilascio
Recuperare file sprite approvato e foto di riferimento dalla sessione originale; preparare pose trasparenti e forma evoluta, implementare mosse distinte e finale, agganciare roster persistente/torneo/mappa. Poi collaudo umano e automatico, cache PWA e Android, controllo regressioni e livellamento. Non pubblicare prima dei gate. Nessun personaggio giocabile ancora installato.
