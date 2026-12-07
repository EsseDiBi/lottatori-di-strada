# P2 - Benchmark documentale, 6 dicembre 2026

Autore ChatGPT, autocontrollo. Fonti dichiarate aperte e consultate il 6/12/2026, ma nella stessa scheda il browser locale risulta bloccato (ERR_BLOCKED_BY_ADMINISTRATOR): come siano state lette non è documentato. Nessuna partita effettivamente giocata in questa sessione. Non confondere ricerca con playtest. Non copiare codice, marchi, sprite o altri asset di terzi. Revisione Vera P2-REV del 7/12/2026: accesso bloccato; successiva rilettura web ChatGPT P2-SOURCES del 7/12/2026: sette URL aperti, sei con contenuto sostanziale, uno con sola schermata testuale. Nessun playtest.

## Poke2D Arena
- [Sito e descrizione tecnica del gestore](https://poke2darena.com/about/): il gestore dichiara indipendenza, lancio pubblico 21/10/2026, TypeScript e Phaser 4, simulazione separata a 60 tick/s, salvataggi nel browser, stanze a due con tentativo P2P e fallback sul server, brawl a tre sempre su server. Dichiarazioni del gestore, non audit del codice.
- [Pagina di gioco](https://poke2darena.com/play-online/): il testo accessibile richiede JavaScript per giocare; non dimostra i controlli. La [guida indipendente](https://pokemonarena2d.app/games/poke2d-arena) descrive un attivo per lato, trio configurabile, storia 1v1, movimento WASD e mira mouse, attacco base, abilità e mobilità; su touch indica joystick e ventaglio di mira. Il sito del gestore distingue esplicitamente il proprio progetto da Big Kid Nation / Fabled Apps. Nessun playtest.
- Lezione: step fisso (AGENTS.md) e rendering disaccoppiato (già in game.mjs), scelte nostre non ricavate da Poke2D; prima di estendere il roster, costruire un tutorial di schivata e un duello ripetibile, poi selezione mosse e squadra. Non replicare i suoi contenuti.

## Battlerite
- [Scheda del gioco su Steam](https://store.steampowered.com/app/504370/Battlerite/): la descrizione del produttore conferma duelli a squadre 2v2 e 3v3, visuale top-down, movimento WASD, mira con cursore, schivata di proiettili e personalizzazione delle abilità. Nessun playtest.
- Lezione: mantenere mira separata dal movimento anche su mobile; telegraph per gli attacchi, finestre di reazione e hitbox leggibili. Prima test con due combattenti, poi gioco di squadra.

## Brawl Stars
- [Note di rilascio Supercell, febbraio 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-february-2026/): nella sezione Maps, Game Modes & Rotation Changes / New Seasonal Games Modes / Loaded Showdown, la descrizione della palla da bowling specifica che distrugge muri e si rompe dopo aver distrutto un certo numero di celle di muro. È evidenza documentale esplicita di distruzione per celle in quella modalità, non prova dell'implementazione interna, della distruttibilità universale o di scavo/volo. Le note di agosto, da sole, non dimostrano la granularità a celle. Per il nostro P5 resta necessario verificare in gioco collisioni, persistenza e reset, indipendentemente da questo riferimento.
- [Note di rilascio Supercell, agosto 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-august-2026/), pubblicate 1/9/2026: Ghost Train permette a Chuck di attraversare muri durante la Super; il modificatore Loaded Walls prevede oggetti generati alla rottura dei muri. Non prova che ogni parete sia distruttibile o che il gioco usi i nostri layer.
- [Guida indipendente comandi](https://brawlguide.com/beginners/best-settings/), aggiornata 25/11/2026: descrive joystick di movimento e attacco, anteprima della traiettoria trascinando e annullamento tornando al centro. Indicazioni di terzi, non verifica del comportamento in gioco.
- Lezione: P4 dual-stick con pointer ID distinti e annullamento su pointercancel; P5 ostacoli distruttibili con feedback visivo, collisione aggiornata alla distruzione e test del reset. Differenziare terreno solido e strati verticali, non inferire che questi titoli implementino scavo/volo identici al nostro.

## Esperimenti verificabili - stato al 7/12/2026
Stato da arena/HANDOFF.md: P1 bot, P3 grafica e P4 mobile chiusi e integrati nel ramo arena-due-turbo-plus; P5 terreno distruttibile a griglia in corso su rami separati, non integrato. Nessun risultato nuovo registrato qui.
1. Tutorial: CPU inattiva fino all'inizio esplicito, prova di movimento e mira indipendente, schivata con esito visualizzato. Stato: non risulta avviato.
2. Mobile: due tocchi contemporanei, mira indipendente, rilascio/annullamento, rotazione schermo. Stato: parzialmente coperto da P4 (chiuso): rotazione solo simulata col viewport, pointercancel senza test dedicato; restano telefono vero e Safari/iOS (HANDOFF, checkpoint Vera 18:50).
3. Terreno: cella distrutta cessa di bloccare, visuale coerente, reset ripristina la mappa. Attacchi con layer esplicito; verifica nessun danno a layer incompatibile. Stato: P5 in corso, nessun esito da riportare finché non è integrato e provato.
4. Rete solo dopo motore stabile: input serializzati, stato autoritativo e snapshot, replay deterministico; test 2 dispositivi, latenza e riconnessione, non assumere che P2P puro sia sufficiente. Stato: rete non avviata (gate 3 in AGENTS.md); replay deterministico nella stessa runtime già provato da ChatGPT in P5-REPLAY-QA, ramo separato non integrato.

## Skill candidate / istruzioni locali
Fonte indicata: [OpenAI game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md). Il file pubblico descrive avvio, input, screenshot di stati rappresentativi, controllo HUD distinto dal rendering, Playwright e segnalazioni per gravità con riproduzione. Per canvas raccomanda prove visive oltre alle asserzioni DOM. Candidata documentale: non installata né eseguita; nessuna dipendenza aggiunta.
- Motore: simulazione pura, test Node deterministici, step fisso, confrontare hash del codice testato.
- Gameplay: una meccanica per commit, test positivo e negativo, bilanciamento misurato e valori provvisori.
- Grafica: usare asset autorizzati del progetto, silhouette distinguibili e ombre coerenti per layer, screenshot reali.
- Mobile: testare multitouch, cancellazione e perdita focus, separare input dal rendering.
- Rete: definire contratti prima del trasporto, testare 2 client senza pubblicare.
- QA: avvio, input, KO/reset, errori console, screenshot desktop/mobile; nessun PASS senza prova. Registrare errori ambientali separati.
- Coordinamento: seguire AGENTS/HANDOFF, prenotazione, branch distinti, registro append-only; nessun agente separato simulato.

P2 consegna documentale, non certificazione di game feel o di playtest. Stato al 7/12/2026: P1, P3 e P4 chiusi; P5 in corso su rami separati, non integrato. Nessuna modifica al codice in P2 né in P2-REV.

## Revisione P2-REV - 7 dicembre 2026
Metodo: Vera P2-REV aveva tentato l'apertura con WebFetch, bloccato prima dell'invio per permesso non concesso; tutte e sette le fonti erano allora non verificate. ChatGPT P2-SOURCES, 7/12/2026, ha aperto i sette URL esatti tramite lettura web testuale e consultato i passaggi pertinenti. Il testo delle pagine è evidenza documentale, non esecuzione JavaScript o audit del codice. Esiti aggiornati sotto; nessun gioco avviato.

| fonte | esito verifica | nota breve |
|---|---|---|
| [poke2darena.com/about](https://poke2darena.com/about/) | confermata | letta il 7/12/2026, sezioni Timeline e How the game is built: data, tick e rete dichiarati dal gestore. |
| [poke2darena.com/play-online](https://poke2darena.com/play-online/) | parziale | letta il 7/12/2026: solo una riga di fallback HTML con richiesta JavaScript; non conferma comandi o giocabilità. |
| [pokemonarena2d.app](https://pokemonarena2d.app/games/poke2d-arena) | confermata | letta il 7/12/2026, sezioni What is Poke2D Arena e Controls at a glance: modalità, squadra e controlli descritti da terzi. |
| [store.steampowered.com Battlerite](https://store.steampowered.com/app/504370/Battlerite/) | confermata | letta il 7/12/2026, About This Game e Precise Gameplay Movement: squadre, mira, schivata e abilità. |
| [supercell.com note febbraio 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-february-2026/) | confermata | letta il 7/12/2026, New Seasonal Games Modes / Loaded Showdown / Carryables: la palla da bowling si rompe dopo aver distrutto un numero di celle di muro. Evidenza documentale, non misura o playtest. |
| [supercell.com note agosto 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-august-2026/) | confermata | letta il 7/12/2026, sezioni Chuck e Loaded Walls: attraversamento e rottura muri. |
| [brawlguide.com best settings](https://brawlguide.com/beginners/best-settings/) | confermata | letta il 7/12/2026, Controls e Aim Settings: guida di terzi. |
| [github.com openai/plugins game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md) | confermata | letta il 7/12/2026, Preferred Workflow, Tooling Guidance e Common Checks: browser, HUD, screenshot. |

Le affermazioni specifiche accantonate da Vera (21/10/2026, 60 tick/s e P2P a due con fallback) trovano riscontro nelle dichiarazioni del gestore. Non sono state verificate empiricamente. La lettura non supporta l'esistenza di scavo/volo identici al nostro.

Proposte non vincolanti per le fasi future, senza anticipare i gate: tutorial con esercizio di schivata e mira; match CPU con seed e setup ripetibili; indicatore della direzione e cancellazione prima del rilascio delle abilità da valutare nel playtest; regole di attraversamento/rottura esplicite per mossa e layer; network con autorità e test di latenza, senza imporre P2P. La skill suggerisce di integrare evidenze visive con i risultati automatici già previsti da P5. P2-SOURCES consegnato per revisione Vera; P5 resta aperto. Integrazione P2-REV-FEB del 7/12/2026: una fonte primaria aggiunta alle sette già esaminate; sette confermate e una parziale in totale. Il dettaglio Poke2D era già recepito e non è duplicato: 60 tick/s e rete diretta tentata con fallback a due, modalità a tre su server sono dichiarazioni dell'operatore, non misure. Prova su telefono reale ancora aperta; nessun cambio di proprietà P5. Nessuna installazione, nessun playtest, nessun cambio gioco.
