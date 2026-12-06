# P2 — Benchmark documentale, 6 dicembre 2026

Autore ChatGPT, autocontrollo. Fonti aperte e consultate il 6/12/2026; nessuna partita effettivamente giocata in questa sessione. Non confondere ricerca con playtest. Il browser locale ha bloccato la navigazione (ERR_BLOCKED_BY_ADMINISTRATOR). Non copiare codice, marchi, sprite o altri asset di terzi.

## Poke2D Arena
- [Sito e descrizione tecnica del gestore](https://poke2darena.com/about/): fan game indipendente, pubblicato il 21/10/2026; il gestore dichiara simulazione separata dal rendering a 60 tick/s, salvataggi locali e rete con tentativo P2P per 2 giocatori e fallback server. Dati dichiarati, non auditati.
- [Pagina di gioco](https://poke2darena.com/play-online/) e [guida indipendente](https://pokemonarena2d.app/games/poke2d-arena): 1 attivo per squadra, team di tre, modalità CPU e storia 1v1, movimento WASD e mira mouse indipendenti, attacco base e abilità/mobilità. La guida non dimostra l'effettiva giocabilità qui. Non confondere con altro progetto commerciale omonimo.
- Lezione: mantenere simulazione a 60 Hz e rendering disaccoppiati; prima di estendere il roster, costruire un tutorial di schivata e un duello ripetibile, poi selezione mosse e squadra. Non replicare i suoi contenuti.

## Battlerite
- [Scheda ufficiale del produttore su Steam](https://store.steampowered.com/app/504370/Battlerite/): combattimenti top-down a squadre, movimento WASD e mira con cursore, schivata dei colpi e abilità personalizzabili. Nessun playtest effettuato.
- Lezione: mantenere mira separata dal movimento anche su mobile; telegraph per gli attacchi, finestre di reazione e hitbox leggibili. Prima test con due combattenti, poi gioco di squadra.

## Brawl Stars
- [Note ufficiali Supercell agosto 2026](https://supercell.com/brawlstars/en/blog/release-notes/release-notes-august-2026/): meccaniche di attraversamento/rottura delle pareti e modificatori degli ostacoli; [guida indipendente comandi](https://brawlguide.com/beginners/best-settings/) descrive joystick movimento e attacco, mira manuale con trascinamento e annullamento al centro. Nessun playtest effettuato.
- Lezione: P4 dual-stick con pointer ID distinti e annullamento su pointercancel; P5 ostacoli distruttibili con feedback visivo, collisione aggiornata alla distruzione e test del reset. Differenziare terreno solido e strati verticali, non inferire che questi titoli implementino scavo/volo identici al nostro.

## Esperimenti verificabili proposti dopo il gate P1
1. Tutorial: CPU inattiva fino all'inizio esplicito, prova di movimento e mira indipendente, schivata con esito visualizzato.
2. Mobile: due tocchi contemporanei, mira indipendente, rilascio/annullamento, rotazione schermo; test viewport e dispositivo fisico da distinguere.
3. Terreno: cella distrutta cessa di bloccare, visuale coerente, reset ripristina la mappa. Attacchi con layer esplicito; verifica nessun danno a layer incompatibile.
4. Rete solo dopo motore stabile: input serializzati, stato autoritativo e snapshot, replay deterministico; test 2 dispositivi, latenza e riconnessione, non assumere che P2P puro sia sufficiente.

## Skill candidate / istruzioni locali
Fonte letta: [OpenAI game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md), suggerisce QA browser con input, screenshot, HUD e riproduzione difetti. Candidata da revisionare, non installata né eseguita. Nessun nuovo dependency download necessario.
- Motore: simulazione pura, test Node deterministici, step fisso, confrontare hash del codice testato.
- Gameplay: una meccanica per commit, test positivo e negativo, bilanciamento misurato e valori provvisori.
- Grafica: usare asset autorizzati del progetto, silhouette distinguibili e ombre coerenti per layer, screenshot reali.
- Mobile: testare multitouch, cancellazione e perdita focus, separare input dal rendering.
- Rete: definire contratti prima del trasporto, testare 2 client senza pubblicare.
- QA: avvio, input, KO/reset, errori console, screenshot desktop/mobile; nessun PASS senza prova. Registrare errori ambientali separati.
- Coordinamento: seguire AGENTS/HANDOFF, prenotazione, branch distinti, registro append-only; nessun agente separato simulato.

P2 consegna documentale, non certificazione di game feel o di playtest. P1 rimane aperto fino a review e browser su ambiente idoneo. Nessuna modifica al codice in P2.
