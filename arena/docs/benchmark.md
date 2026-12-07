# P2 - Benchmark documentale, 6 dicembre 2026

Autore ChatGPT, autocontrollo. Fonti dichiarate aperte e consultate il 6/12/2026, ma nella stessa scheda il browser locale risulta bloccato (ERR_BLOCKED_BY_ADMINISTRATOR): come siano state lette non è documentato. Nessuna partita effettivamente giocata in questa sessione. Non confondere ricerca con playtest. Non copiare codice, marchi, sprite o altri asset di terzi. Revisione P2-REV del 7/12/2026 in fondo: nessuna fonte è stata riletta, le affermazioni restano da riverificare.

## Poke2D Arena
- [Sito e descrizione tecnica del gestore](https://poke2darena.com/about/) (non riverificato il 7/12/2026: WebFetch bloccato, permesso non concesso): secondo la scheda del 6/12, fan game indipendente; il gestore dichiarerebbe simulazione separata dal rendering, salvataggi locali e rete con tentativo P2P. Tolti data di pubblicazione, frequenza di simulazione, numero di giocatori in rete e fallback server: non sostenuti da una lettura verificabile. Dati dichiarati, non auditati.
- [Pagina di gioco](https://poke2darena.com/play-online/) e [guida indipendente](https://pokemonarena2d.app/games/poke2d-arena) (entrambe non riverificate il 7/12/2026: WebFetch bloccato, permesso non concesso): secondo la scheda del 6/12, 1 attivo per squadra, team di tre, modalità CPU e storia 1v1, movimento WASD e mira mouse indipendenti, attacco base e abilità/mobilità. La guida non dimostra l'effettiva giocabilità qui. Secondo la scheda del 6/12 esiste un altro progetto commerciale omonimo, da non confondere.
- Lezione: step fisso (AGENTS.md) e rendering disaccoppiato (già in game.mjs), scelte nostre non ricavate da Poke2D; prima di estendere il roster, costruire un tutorial di schivata e un duello ripetibile, poi selezione mosse e squadra. Non replicare i suoi contenuti.

## Battlerite
- [Scheda del gioco su Steam](https://store.steampowered.com/app/504370/Battlerite/) (non riverificata il 7/12/2026: WebFetch bloccato, permesso non concesso): secondo la scheda del 6/12, combattimenti top-down a squadre, movimento WASD e mira con cursore, schivata dei colpi e abilità personalizzabili. Nessun playtest effettuato.
- Lezione: mantenere mira separata dal movimento anche su mobile; telegraph per gli attacchi, finestre di reazione e hitbox leggibili. Prima test con due combattenti, poi gioco di squadra.

## Brawl Stars
- [Note di rilascio Supercell, agosto 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-august-2026/) (non riverificate il 7/12/2026: WebFetch bloccato, permesso non concesso; l'URL compare nell'indice di ricerca con titolo "release notes august 2026", contenuto non letto). Pareti attraversabili o rompibili e modificatori degli ostacoli: affermazione della scheda del 6/12, non riverificata.
- [Guida indipendente comandi](https://brawlguide.com/beginners/best-settings/) (non riverificata il 7/12/2026: WebFetch bloccato, permesso non concesso; una ricerca limitata al dominio non restituisce l'URL): secondo la scheda del 6/12, joystick movimento e attacco, mira manuale con trascinamento e annullamento al centro. Nessun playtest effettuato.
- Lezione: P4 dual-stick con pointer ID distinti e annullamento su pointercancel; P5 ostacoli distruttibili con feedback visivo, collisione aggiornata alla distruzione e test del reset. Differenziare terreno solido e strati verticali, non inferire che questi titoli implementino scavo/volo identici al nostro.

## Esperimenti verificabili - stato al 7/12/2026
Stato da arena/HANDOFF.md: P1 bot, P3 grafica e P4 mobile chiusi e integrati nel ramo arena-due-turbo-plus; P5 terreno distruttibile a griglia in corso su rami separati, non integrato. Nessun risultato nuovo registrato qui.
1. Tutorial: CPU inattiva fino all'inizio esplicito, prova di movimento e mira indipendente, schivata con esito visualizzato. Stato: non risulta avviato.
2. Mobile: due tocchi contemporanei, mira indipendente, rilascio/annullamento, rotazione schermo. Stato: parzialmente coperto da P4 (chiuso): rotazione solo simulata col viewport, pointercancel senza test dedicato; restano telefono vero e Safari/iOS (HANDOFF, checkpoint Vera 18:50).
3. Terreno: cella distrutta cessa di bloccare, visuale coerente, reset ripristina la mappa. Attacchi con layer esplicito; verifica nessun danno a layer incompatibile. Stato: P5 in corso, nessun esito da riportare finché non è integrato e provato.
4. Rete solo dopo motore stabile: input serializzati, stato autoritativo e snapshot, replay deterministico; test 2 dispositivi, latenza e riconnessione, non assumere che P2P puro sia sufficiente. Stato: rete non avviata (gate 3 in AGENTS.md); replay deterministico nella stessa runtime già provato da ChatGPT in P5-REPLAY-QA, ramo separato non integrato.

## Skill candidate / istruzioni locali
Fonte indicata: [OpenAI game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md) (non riverificata il 7/12/2026: WebFetch bloccato, permesso non concesso; una ricerca su github.com non lo restituisce, restituisce solo altre skill della cartella game-studio; non dimostra che il file non esista). Secondo la scheda del 6/12 suggerisce QA browser con input, screenshot, HUD e riproduzione difetti. Candidata da revisionare, non installata né eseguita. Nessuno scaricamento di dipendenze necessario.
- Motore: simulazione pura, test Node deterministici, step fisso, confrontare hash del codice testato.
- Gameplay: una meccanica per commit, test positivo e negativo, bilanciamento misurato e valori provvisori.
- Grafica: usare asset autorizzati del progetto, silhouette distinguibili e ombre coerenti per layer, screenshot reali.
- Mobile: testare multitouch, cancellazione e perdita focus, separare input dal rendering.
- Rete: definire contratti prima del trasporto, testare 2 client senza pubblicare.
- QA: avvio, input, KO/reset, errori console, screenshot desktop/mobile; nessun PASS senza prova. Registrare errori ambientali separati.
- Coordinamento: seguire AGENTS/HANDOFF, prenotazione, branch distinti, registro append-only; nessun agente separato simulato.

P2 consegna documentale, non certificazione di game feel o di playtest. Stato al 7/12/2026: P1, P3 e P4 chiusi; P5 in corso su rami separati, non integrato. Nessuna modifica al codice in P2 né in P2-REV.

## Revisione P2-REV - 7 dicembre 2026
Metodo: tentata l'apertura di ogni link con WebFetch il 7/12/2026. Tutte e sette le richieste sono state bloccate prima dell'invio: permesso non concesso in tempo. Ripiego con WebSearch, che restituisce solo titoli e URL, non il testo delle pagine. Quindi nessuna fonte risulta "letta il 7/12/2026" e nessuna affermazione è confermata o smentita sul contenuto.

| fonte | esito verifica | nota breve |
|---|---|---|
| [poke2darena.com/about](https://poke2darena.com/about/) | non verificata | WebFetch bloccato. URL presente nell'indice di ricerca. Data, 60 tick/s, P2P per 2 giocatori e fallback server tolti dal testo. |
| [poke2darena.com/play-online](https://poke2darena.com/play-online/) | non verificata | WebFetch bloccato. URL presente nell'indice di ricerca. Meccaniche non riverificate. |
| [pokemonarena2d.app](https://pokemonarena2d.app/games/poke2d-arena) | non verificata | WebFetch bloccato. URL presente nell'indice di ricerca. Guida di terzi, non riverificata. |
| [store.steampowered.com Battlerite](https://store.steampowered.com/app/504370/Battlerite/) | non verificata | WebFetch bloccato. URL presente nell'indice di ricerca. Descrizione non riverificata. |
| [supercell.com note agosto 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-august-2026/) | non verificata | WebFetch bloccato. La pagina esiste nell'indice; pareti rompibili non riverificate. |
| [brawlguide.com best settings](https://brawlguide.com/beginners/best-settings/) | non verificata | WebFetch bloccato. Una ricerca sul dominio non restituisce l'URL. |
| [github.com openai/plugins game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md) | non verificata | WebFetch bloccato. Una ricerca su github.com non lo restituisce; contenuto non riverificato. |

Affermazioni della scheda del 6/12 tolte dal testo e da riverificare sulle fonti: data di pubblicazione di Poke2D Arena (21/10/2026), simulazione a 60 tick/s, rete P2P per 2 giocatori con fallback server (la ricerca mostra anche una pagina dello stesso sito su battaglie a 3 giocatori, non letta).

Le righe "secondo la scheda del 6/12" restano affermazioni non verificate, tenute solo come ipotesi di lavoro.

Prossimo passo: riaprire i sette link in una sessione con lettura web concessa e aggiornare la tabella con esiti reali (confermata, parziale, non sostenuta, non raggiungibile).
