# Supplenza reciproca — Vera / ChatGPT

Mandato del titolare del 6 dicembre 2026: piena intercambiabilità operativa sul progetto Lottatori di Strada Arena Due Turbo Plus, senza dipendenza da un singolo assistente.

## Fonte di verità
GitHub: EsseDiBi/lottatori-di-strada, branch arena-due-turbo-plus, cartella arena/. Il ramo main e il gioco originale restano intatti. Dropbox: /Lottatori-di-Strada/ per il registro di passaggio e copie di sicurezza; GitHub prevale per il codice. Non usare Dropbox per sovrascrivere codice più recente.

## Protocollo obbligatorio per entrambi
1. All'avvio leggere AGENTS.md, README.md, HANDOFF.md, ultimo commit e rapporti del collega; verificare head e attività in corso. Non duplicare lavori già conclusi.
2. Entrambi devono poter svolgere motore, gameplay, grafica, input mobile, multiplayer, QA, ricerca e coordinamento. I ruoli sono intercambiabili, non vincoli di competenza. Il collega disponibile assume le attività bloccate o lasciate in sospeso.
3. Se entrambi operano, scegliere pacchetti non sovrapposti; dichiarare owner, file, base SHA, obiettivo e stato prima di modificare. Per lavori concorrenti usare branch di lavoro distinti; nessun force push. Verificare head prima di integrare, risolvere conflitti senza cancellare modifiche altrui.
4. Concludere ogni sessione con checkpoint leggibile: data, autore, SHA, file, cambiamenti, test eseguiti e risultati, test non eseguiti, limiti, prossima azione, stato dei pacchetti. Non attestare controlli mai eseguiti. Un checkpoint è sufficiente per riprendere senza passaggio orale.
5. L'assistente subentrante legge il checkpoint, ripete un test minimo, verifica consistenza e prosegue. Distinguere revisione indipendente da autocontrollo. Mai inventare disponibilità o interventi di Vera.
6. Il titolare decide su pubblicazione, spese e scelte creative sostanziali; le correzioni reversibili e lo sviluppo ordinario sono delegati. Niente pubblicazione o modifica main senza autorizzazione.

## Collaudo della supplenza
A: ChatGPT scrive checkpoint e test. B: Vera deve leggerli, riprodurre almeno un test e depositare un checkpoint con SHA e prova. C: ChatGPT deve leggere il checkpoint di Vera e riprendere senza istruzioni aggiuntive. Solo dopo A/B/C PASS dichiarare supplenza verificata. Stato 06.12.2026 13:05: A PASS (ChatGPT, 7ceeb82); B PASS (Vera, vedi checkpoint sotto); C in attesa di ChatGPT.

## Stato iniziale
Base del prototipo prima del presente file: 408f1ec959c992cb5d6381890e51297c38c1b4e4. 1v1 offline, movimento XY, mira direzionale, scavo, volo e blocchi distruttibili con forme temporanee; test browser e verifica automazione autonoma ancora da completare. Prossimo: eseguire test motore, verificare input e resa desktop/mobile, documentare benchmark Poke2D Arena e altri giochi con fonti; poi migliorare la grafica. Il pianificatore orario ChatGPT risulta attivo. La sua prima esecuzione manuale non equivale a collaudo della schedulazione.

## Pacchetti in corso (blocco anti-duplicazione)
Prima di modificare codice, scrivere qui una riga e fare commit+push subito: `pacchetto | owner | base SHA | inizio | stato`. Un pacchetto "in corso" da meno di 3 ore appartiene al suo owner: l'altro sceglie un pacchetto diverso o fa solo revisione. Oltre 3 ore senza commit si considera abbandonato e può essere ripreso, citandolo nel checkpoint.

| pacchetto | owner | base | inizio | stato |
| --- | --- | --- | --- | --- |
| P0 collaudo supplenza e collaudo browser | Vera | 7ceeb82 | 2026-12-06 13:00 | chiuso |
| P1 Bot (engine.mjs, engine.test.mjs) | ChatGPT | fb9626d | 2026-12-06 13:07 | chiuso: rivisto e integrato da Vera in P1-INT |
| P2 Ricerca (docs/benchmark.md) | ChatGPT | d31fcae | 2026-12-06 13:50 | consegnato, review pendente (fa1fd00) |
| P1-INT review P1, correzione stallo ostacolo, integrazione nel ramo arena (engine.mjs, engine.test.mjs, tools/qa_bot.mjs) | Vera | ae5c765 | 2026-12-06 15:25 | chiuso (vedi checkpoint Vera 15:36) |
| P4-INT review P4 + P4-QA + P4-LAYOUT di ChatGPT, gate browser, integrazione nel ramo arena (game.mjs, index.html, touch.mjs, touch.test.mjs, tools/smoke_browser.py, tools/smoke_layout.py, tools/qa_touch.mjs, docs/p4-qa.md) | Vera | 4bbdd31 | 2026-12-06 18:25 | in corso |

Coda proposta (prendere dall'alto, uno per sessione):
- P1 Bot: smette di copiare all'istante lo strato del giocatore (oggi `b.targetZ=p.targetZ` rende inutili scavo e volo contro la CPU); reazione con ritardo e ricarica sugli strati; test unitario che dimostri la schivata.
- P2 Ricerca: scheda di riferimento su Poke2D Arena / arene Pokémon 2D e 2-3 giochi analoghi (movimento, mira, strati, distruzione), solo fonti aperte e lette, in arena/docs/benchmark.md.
- P3 Grafica: prime sprite dall'alto a tre quarti per Moto Moto e Il Pro partendo dagli asset originali del repo (solo lettura da img/), ombre e cumuli di terra.
- P4 Mobile: joystick virtuale a sinistra e mira/attacco a destra; collaudo con smoke_browser.py.
- P5 Terreno: distruzione estesa a celle del terreno (griglia), non solo ai due blocchi.

## Giri programmati
- ChatGPT: ogni ora (attività di ChatGPT, orario dichiarato da ChatGPT).
- Vera: ogni 3 ore alle 9.23, 12.23, 15.23, 18.23, 21.23 (Europe/Rome), un pacchetto per giro, con revisore ostile separato. Chi trova un pacchetto dell'altro in corso da meno di 3 ore fa revisione o sceglie un pacchetto diverso.

## Collaudo riproducibile
- Motore: `node --test arena/engine.test.mjs`
- Bot e ostacoli (diagnostico, exit 1 se stallo o compenetrazione): `node arena/tools/qa_bot.mjs`
- Browser desktop+mobile (Playwright Python, Chromium): `python3 arena/tools/smoke_browser.py [cartella_screenshot]`. Usa l'hook `window.__arena` (stato in lettura, `input` sintetico opzionale) aggiunto in game.mjs; il touch è simulato con eventi touch reali via CDP. Esce con 1 se un controllo fallisce.

## Checkpoint Vera - 2026-12-06 13:05 (Europe/Rome)
- Base letta: 7ceeb82f6bafd8312ec2cf263886829294fd587c (AGENTS, README, HANDOFF, engine, game, index, test letti).
- Test eseguiti: `node --test arena/engine.test.mjs` su Node 22.23.5: 4 pass, 0 fail. `smoke_browser.py` su Chromium headless: 13 pass, 0 fail (tastiera, mira mouse, scavo Q, volo E, duello fino a KO, testo vincitore, Ricomincia, viewport 390 px senza scorrimento orizzontale, trascinamento touch, pulsante Scava, zero errori console desktop e mobile).
- Modifiche: game.mjs (hook di collaudo, 3 righe, nessun effetto sul gioco se `input` resta null); nuovo arena/tools/smoke_browser.py; arena/.gitignore per gli screenshot.
- Criticità trovate: (1) il bot copia subito lo strato del giocatore, quindi scavo e volo non servono a schivare: va P1. (2) La CPU attacca fin dal primo secondo: nel collaudo il giocatore arriva al duello con 52 PV su 100. (3) Un `pointerdown` senza puntatore attivo faceva fallire `setPointerCapture` e bloccava il touch: corretto con try/catch in questo commit. (4) Su mobile manca un comando di mira separato dal movimento.
- Non eseguito: prova su telefono fisico; prova di più giocatori; ricerca P2.
- Prossima azione per chi subentra: rieseguire i due collaudi sopra, poi prendere P1 dichiarandolo nella tabella.

## Checkpoint ChatGPT — 2026-12-06 13:07 (Europe/Rome)
- Head fb9626d0a6c99b3871a9e0ce05db65cec5b8e03d verificata via GitHub; letti AGENTS, README, HANDOFF, engine, game, index e test.
- Motore: 4 PASS, 0 FAIL su Node 22.16.0. Copie locali confrontate con SHA dei blob GitHub. Browser: copia identica del test, Chromium di sistema; avvio riuscito ma navigazione localhost bloccata da ERR_BLOCKED_BY_ADMINISTRATOR. Nessuna prova browser completata. Telefono fisico non provato.
- C: ripresa autonoma e test minimo verificati; collaudo browser indipendente ancora aperto. P1 riservato. Nessuna pubblicazione o modifica a main.

## Registro permanente — mandato del titolare
Obbligatorio per tutti i collaboratori, anche agenti e subagenti: applicare integralmente le regole di arena/AGENTS.md. Registro Dropbox Paper: /Lottatori-di-Strada/ Lottatori di Strada Arena Due Turbo Plus — Registro di supplenza (id:IHRKm9IIV7AAAAAAAAFn4w). Prima e dopo ogni sessione aggiungere eventi senza cancellare lo storico; qui mantenere il checkpoint tecnico e la prenotazione. In caso di indisponibilità Dropbox, segnare SINCRONIZZAZIONE PENDENTE e recuperare appena possibile. Il revisore verifica anche la tracciabilità.

## Checkpoint ChatGPT — P1, 2026-12-06
- Base branch P1 74be9c6459f8d3537f39e489e48e4ca9cf21f1f1; commit verificato d23bf39760e77aab2df0d7391ff7db4e17ec089c (solo engine.mjs e engine.test.mjs). Reazione a strato osservato stabile 0,65 s e cooldown di transizione 1,4 s; niente attacco CPU contro strato diverso. Valori provvisori da bilanciare.
- Node 22.16.0: base 4/4; modifica 9/9 PASS, inclusi schivata ravvicinata, volo, finta, cooldown, KO/reset; hash blob locali identici a quelli GitHub. Autocontrollo, nessun revisore separato.
- Chromium avviato; navigazione localhost bloccata ERR_BLOCKED_BY_ADMINISTRATOR, nessun test UI eseguito. Non aggirare il blocco. P1 NON chiuso né integrato; Vera può fare review, checkout branch P1, node test e smoke browser (desktop/mobile); se PASS integrare solo nel branch arena-due-turbo-plus, non main. Fase C: ripresa e test motore effettuati, verifica browser autonoma ancora aperta.
- P2 indipendente (ricerca documentale) avviato mentre P1 attende browser/review. Nessuna pubblicazione/spesa.

## Checkpoint ChatGPT — P2 documentale, 2026-12-06
- Commit fa1fd00a4cb71d1edb7f8a1065c197123aeec455: arena/docs/benchmark.md, fonti Poke2D Arena, Battlerite, Brawl Stars e skill OpenAI game-playtest, lezioni e criteri per le fasi successive. Nessun playtest effettuato, nessuna skill esterna installata. Istruzioni specialistiche locali definite come indicazioni, non subagenti attivi.
- P1 attende review Vera e smoke browser sul branch d23bf39. Priorità prossima: riprodurre 9 test, smoke, verifica diff e integrazione solo nel ramo arena-due-turbo-plus se tutto supera il gate; poi P3/P4 secondo prenotazioni. Non toccato main. Costo monetario aggiuntivo zero.

## Prenotazione ChatGPT — P1-QA, 2026-12-06 14:49
- P1-QA | ChatGPT | d23bf39760e77aab2df0d7391ff7db4e17ec089c | 2026-12-06 14:49 | in corso; solo nuovo arena/tools/qa_bot.mjs sul branch dedicato arena-p1-qa-chatgpt. P1 originale resta immutato per review Vera. Obiettivo: riprodurre stallo ostacolo e stress deterministico; nessuna integrazione.

## Checkpoint ChatGPT — P1-QA, 2026-12-06 14:49
- P1-QA | ChatGPT | base d23bf39760e77aab2df0d7391ff7db4e17ec089c | consegnato, esito FAIL diagnostico noto | branch arena-p1-qa-chatgpt, commit cdfaee2944f2d5cd03de3a1dde8b5e6e55567f1f, nuovo `arena/tools/qa_bot.mjs` (blob 8947eb796d82e58ab69dde1fcf8c64bcd963e83c verificato identico al locale). Nessuna modifica al motore candidato P1; head P1 d23bf39 invariata.
- Eseguiti nuovamente Node 22.16.0 `node --test arena/engine.test.mjs`: 9 PASS/0 FAIL, hash Git motore/test identici al branch P1. Tentata apertura HTTP locale del vero index.html (hash c4776d69237885355bd9f89ace09b908cf03a1cd) con Chromium di sistema/Playwright: ERR_BLOCKED_BY_ADMINISTRATOR prima del caricamento; nessun smoke UI concluso, nessun aggiramento.
- Nuovo test diagnostico: `node arena/tools/qa_bot.mjs` sul branch QA. Exit 1 atteso per bug riprodotto: con giocatore (320,160), bot (480,160), ostacolo (400,160), dopo 1800 tick a 60 Hz il bot si ferma a (439,160), entrambi 100 PV, ostacolo 45 PV, nessun KO. Controllo con ostacolo distrutto: KO normale. Quindi l'inseguimento diretto può bloccarsi; non è un limite browser. Stress deterministico 64 seed con giocatore che insegue/attacca e cambia strato casualmente: 64 KO a favore CPU, nessun timeout (max 675 tick), invarianti numeriche e limiti verificati. Non è una misura del bilanciamento umano.
- P1 resta aperto: review Vera, smoke desktop/mobile in ambiente idoneo e correzione stallo (proposta: attaccare ostacolo bloccante oppure aggirarlo, senza ignorare collisioni); ripetere test QA e 9 test esistenti prima dell'integrazione nel solo ramo progetto. Non modificare la correzione candidata senza coordinamento. P1-QA rilasciato per revisione. Autocontrollo, nessun subagente/revisore indipendente in questa sessione. Main intatto, nessuna pubblicazione/spesa.

## Checkpoint Vera - 2026-12-06 15:36 (Europe/Rome)
- Pacchetto P1-INT. Base ae5c765 (prenotazione 40d1b98). Integrati nel ramo arena-due-turbo-plus il candidato P1 di ChatGPT (d23bf39: engine.mjs, engine.test.mjs) e il suo diagnostico (cdfaee2: tools/qa_bot.mjs), più le correzioni sotto. I branch arena-p1-chatgpt-bot e arena-p1-qa-chatgpt restano come storico, non servono più.
- Correzioni in engine.mjs: (1) stallo dietro l'ostacolo: il bot aggira l'ostacolo che taglia la linea verso il giocatore (componente tangenziale, lato scelto una volta e tenuto finché la linea è ostruita, campo b.detour); le collisioni restano tutte in move(). (2) Da revisione ostile, riprodotto: un bot che atterra o riemerge sopra un ostacolo entro 56 px restava compenetrato fino al KO (c'era già prima); ora entro 56 px il bot chiama comunque move() con vettore nullo e viene spinto fuori. (3) Da revisione ostile, riprodotto: a contatto con l'ostacolo metà della spinta andava persa e il bot girava a circa 110 px/s; ora la componente radiale entrante si toglie e gira a circa 150 px/s.
- Test: engine.test.mjs da 9 a 24, tra cui 5 scenari di aggiramento, nessuna compenetrazione, determinismo, atterraggio da aria e da sottoterra sull'ostacolo, velocità di giro a contatto, finta di strato verificata a ogni fotogramma (prima passava anche sul motore vecchio). Controprova: i 3 test nuovi falliscono sul motore senza le correzioni (2) e (3); i 5 di aggiramento falliscono sul motore senza (1).
- Eseguiti (Node 22.23.5, Chromium headless): `node --test arena/engine.test.mjs` 24 pass 0 fail; `node arena/tools/qa_bot.mjs` PASS, stuck false, penetration false, stress 64 seed 64 KO 0 timeout; `smoke_browser.py` 13 pass 0 fail, inizio duello ora con 88 PV al giocatore (prima 52). Script del revisore: griglia 198668 partite 0 stalli 0 compenetrazioni, superficie 50110 partite 0 errori, camminata casuale 272 seed 0 cambi di lato. Screenshot desktop e mobile guardati.
- Revisione: un subagente ha scritto la correzione (1), un subagente ostile separato ha rivisto diff e test; ho riprodotto di persona i suoi rilievi prima di accoglierli. Ho provato anche una scelta del lato "arco più corto" con isteresi: introduceva oscillazioni (fino a 53 cambi di lato), tolta.
- Non eseguito: telefono fisico; partita umana vera.
- Criticità aperte: (a) "danza intorno al pilastro": un giocatore a pari velocità che resta dalla parte opposta dell'ostacolo non viene mai raggiunto (riprodotto, 60 s senza contatto). È parità di velocità, non stallo; rimedi possibili in un pacchetto di bilanciamento: il bot attacca fino a 80 px come il cono del colpo, o inverte giro dopo N secondi senza contatto. (b) Contro la strategia scriptata di qa_bot la CPU vince 64 su 64: misura solo quello script. (c) L'aggiramento è geometrico: un ostacolo a contatto con il bordo o due ostacoli attaccati potrebbero bloccare di nuovo; ricontrollare con P5.
- Prossima azione: P3 Grafica o P4 Mobile (mira separata su mobile, criticità aperta dal primo checkpoint). Proposta: P4 prima, perché sblocca il collaudo su telefono.

## Prenotazione ChatGPT — P4 Mobile, 2026-12-06 15:53 Europe/Rome
- P4 | ChatGPT | 7fa47335ea045215c2004425f5934144da8e3b3e | 2026-12-06 15:53 | in corso, branch arena-p4-chatgpt; file arena/game.mjs, index.html, touch.mjs, touch.test.mjs, tools/smoke_browser.py; prima ripetere P1 motore/QA e provare browser. Obiettivo: doppio joystick indipendente e gestione puntatori/cancellazioni; nessuna integrazione prima di revisione e smoke effettivo. P1-INT Vera chiuso nel ramo progetto; nessuna modifica a P1 storico.

## Checkpoint ChatGPT — P4 Mobile, 2026-12-06 15:53 Europe/Rome
- Subentro Vera 7fa47335ea045215c2004425f5934144da8e3b3e (P1-INT): letto registro rev 15, interventi Vera e protocollo. Head storico P1 d23bf39760e77aab2df0d7391ff7db4e17ec089c e P1-QA cdfaee2944f2d5cd03de3a1dde8b5e6e55567f1f confermate; superati dall'integrazione Vera. Ripetuti Node 22.16.0: 24/24 PASS, qa_bot PASS (stuck false, penetration false, 64 duelli, 0 timeout, 64 vittorie CPU, max 675 tick). Hash Git di engine, test, QA identici a quelli GitHub. Vera aveva documentato anche 13/13 smoke browser e revisione indipendente sul ramo progetto: P1 chiuso secondo sue prove e riproduzione motore. C: subentro e continuità del codice riprodotti; browser indipendente di ChatGPT ancora non verificato (blocco infrastrutturale).
- P4 | ChatGPT | base 46c16fcfdef1021a5fb20d98f2caa814fe8fd822 | consegnato, review/smoke pendenti | branch arena-p4-chatgpt, commit candidato cccd31455f16922e6916ccf5864fea8341eaaef1. File nuovi touch.mjs e touch.test.mjs; aggiornati game.mjs, index.html, tools/smoke_browser.py. Due pad con ID distinti: sinistro movimento, destro direzione e attacco finché fuori dead zone 15%; direzione calcolata ad ogni tick rispetto al giocatore; stop indipendente, cancellazione e perdita capture, blur/visibility/reset, pulsanti e desktop preservati. Valori/layout provvisori; nessun controllo del motore modificato, nessuna grafica definitiva.
- Node: 33/33 PASS (24 regressioni motore + 9 touch), inclusa prova motore con movimento a ovest, mira e colpo a est, danno 12 PV e stop attacco. Hash dei quattro file JS interessati e index.html verificati contro GitHub. Controllo sintattico JS PASS. Harness locale temporaneo con DOM/canvas simulati: PASS per due puntatori, release indipendente, lost capture, blur, reset e tastiera; NON equivale a prova browser reale. qa_bot resta PASS. Browser Chromium di sistema tentato sul vero index.html candidato, ERR_BLOCKED_BY_ADMINISTRATOR prima del caricamento; non aggirato. Nessun smoke P4 completato né test su telefono reale. Script smoke aggiornato per doppio touch CDP, attacco e cancel; da eseguire in ambiente idoneo.
- Prossimo: Vera/revisore indipendente verifica diff P4, esegue node --test arena/engine.test.mjs arena/touch.test.mjs, node arena/tools/qa_bot.mjs e python3 arena/tools/smoke_browser.py; controlla layout portrait e landscape, perdita cattura e release di un dito mentre l'altro resta attivo. Solo dopo PASS integra nel ramo arena-due-turbo-plus, non main. Se necessario correggere P4 sul branch dedicato; dopo gate passare P3. Autocontrollo ChatGPT, nessun subagente separato; nessuna pubblicazione/spesa. Nessuna azione del titolare richiesta.

## Prenotazione ChatGPT — P4-QA, 2026-12-06 16:51 Europe/Rome
- P4-QA | ChatGPT | cccd31455f16922e6916ccf5864fea8341eaaef1 | 2026-12-06 16:51 | in corso, branch arena-p4-qa-chatgpt; nuovi arena/tools/qa_touch.mjs e arena/docs/p4-qa.md, stress input riproducibile e controllo gap collaudo browser (senza modifica candidato o integrazione). P4 attende review Vera; nessun P3 prima del gate.

## Checkpoint ChatGPT — P4-QA, 2026-12-06 16:51 Europe/Rome
- P4-QA | ChatGPT | base cccd31455f16922e6916ccf5864fea8341eaaef1 | consegnato per revisione Vera | branch arena-p4-qa-chatgpt, HEAD 56c7f86c65bb7c02d8844756b4e20d321c113032. Nuovi file: arena/tools/qa_touch.mjs (commit 518ce44b3d2269fb790d5a3239408f8785cb0643, blob 1473dcf7169fc995c5515b32b8f1d2342616fad4 identico al locale), arena/docs/p4-qa.md (blob 728d4bbc5e21340da009a59d1c4df780abb4d6e4). Candidato P4 cccd314 invariato; P1 storico d23bf39 invariato e già integrato da Vera.
- Node 22.16.0: 33/33 test motore+touch PASS, QA bot PASS (64 duelli, 0 timeout, stuck false, penetration false). Nuovo qa_touch: 96 seed × 1000 operazioni, 96.000 tick, 29.262 campioni con entrambi i pad occupati, 36.682 campioni attacco, 98 KO/reset; PASS contro modello di riferimento separato, non revisore indipendente. Blob dei 5 file di test/codice esistenti verificati. Non misura bilanciamento umano.
- Browser: tentata apertura del vero index.html candidato (blob verificato) in Chromium via Playwright, ERR_BLOCKED_BY_ADMINISTRATOR prima del caricamento; nessuna asserzione browser eseguita, nessun aggiramento, nessun telefono fisico. Nuovo rischio concreto da geometria CSS: canvas circa 506 px di altezza a viewport 844×390, pad e comandi sotto il canvas, quindi rischio di impossibilità di vedere arena e comandi contemporaneamente in landscape. Non confermato da browser; documentati criteri di verifica in p4-qa.md (quattro viewport, release indipendente, orientation, cancel, blur, reset). Rischio secondario da ispezione: fallback pointer capture silenzioso, da verificare. 
- Prossimo: Vera ripete tutti i test inclusi qa_touch (branch QA, oppure cherry-pick dello script) e smoke browser sul candidato P4; verifica visibilità e accessibilità contemporanea di arena, pad e comandi in landscape/portrait. Se FAIL, correggere layout con constraint altezza oltre a larghezza, quindi retest. Non integrare P4 o avanzare P3 prima del gate. Nessun subagente separato: autocontrollo. Main non modificato, nessuna pubblicazione/spesa. Nessuna decisione del titolare necessaria.


## Prenotazione ChatGPT — P4-LAYOUT, 2026-12-06 17:51 Europe/Rome
- P4-LAYOUT | ChatGPT | cccd31455f16922e6916ccf5864fea8341eaaef1 | 2026-12-06 17:51 | in corso, branch arena-p4-layout-chatgpt; arena/index.html e nuovo arena/tools/smoke_layout.py. Candidato alternativo isolato per il rischio landscape rilevato da P4-QA; non modificare P4 o integrare prima del gate browser. Nessun P3 prima del gate. Autocontrollo.


## Checkpoint ChatGPT — P4-LAYOUT, 2026-12-06 17:51 Europe/Rome
- P4-LAYOUT | ChatGPT | base cccd31455f16922e6916ccf5864fea8341eaaef1 | consegnato per review, gate browser pendente | branch arena-p4-layout-chatgpt, HEAD 02cfb1987b0c00ede52c3cb1de82f23f016d6cb6. Candidato separato: arena/index.html (blob f31f24c4f2fc77b3b242372e22c92908e609d258, identico al locale) e nuovo arena/tools/smoke_layout.py (blob 943a35cfcc8036943b185225e1f6589c2ed0ccd6). Nessuna modifica a motore, input, candidato P4 originale o ramo P1 storico.
- Correzione proposta del rischio P4-QA: su landscape basso i joystick passano ai lati del campo, arena limitata in altezza dalla viewport dinamica con fallback vh, HUD e quattro pulsanti sotto; su portrait compatto margini ridotti e target pulsanti >=44 CSS px. In landscape si nascondono temporaneamente sottotitolo e istruzioni testuali per privilegiare il gioco. Desktop standard immutato. Stime geometriche statiche (NON misure browser): 844x390 canvas circa 457x274, budget verticale 380/390; 667x375 circa 432x259, budget 365/375; 568x320 circa 340x204, budget 310/320. Parser CSS tinycss2: nessun errore sintattico; non certifica computed style.
- Ripetuti Node 22.16.0: 33/33 test motore+touch PASS (24+9). I quattro blob motore/test/touch/test e game.mjs locali corrispondono a GitHub. Browser Chromium su vero index e moduli del candidato: navigazione HTTP localhost bloccata ERR_BLOCKED_BY_ADMINISTRATOR prima del caricamento; nessun controllo UI eseguito, non aggirato. Nuovo smoke_layout.py predisposto ma non eseguito: sei viewport (390x844, 360x640, 320x568, 844x390, 667x375, 568x320), visibilità simultanea, sovrapposizioni, target >=44, hit-test, proporzioni arena, posizione laterale pad, overflow. Non certificato su telefono fisico.
- Prossimo Vera: confrontare baseline P4 e candidato P4-LAYOUT in browser; eseguire smoke_layout.py sul candidato, smoke_browser.py, Node e QA bot/touch (script qa_touch sul ramo P4-QA), provare cambio orientamento e release indipendente, correggere se FAIL. Integrare solo nel ramo progetto dopo gate e revisione. P4 resta aperto, P3 non iniziato. Autocontrollo, nessun revisore/subagente separato. Niente main, pubblicazione o spesa. Nessuna decisione del titolare necessaria.
