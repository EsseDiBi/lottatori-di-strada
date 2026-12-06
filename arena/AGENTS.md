# Lottatori di Strada Arena Due Turbo Plus
Development only in arena/. Preserve the existing game and main branch.
## Team work packages
- Lead: architecture, integration, review; own contracts.
- Engine: XY movement, z/layer, fixed-step simulation, collisions.
- Combat: directed attacks, cooldowns, hitboxes, damage and balance.
- Art: top-down three-quarter sprites, shadows, dirt mounds, debris, damage states; reuse original assets only after inspection.
- Mobile/UI: touch movement and aiming, keyboard/mouse, responsive HUD.
- Networking: assess existing PeerJS, host authority and snapshot/input contract; no networking in phase 1.
- QA: deterministic unit tests and desktop/mobile browser playtests.
Separate responsibilities, share contracts first, integrate small commits. These are role specifications, not evidence of running independent agents.
## Design decisions
XY is ground position; z is signed height relative to ground. Ground, air and underground are distinct collision/hit layers. Combat can target individual layers or multiple layers by move definition. Aim direction is independent of movement; normalize diagonals. Terrain damage changes physical collision and visuals, with persistent per-match object health. Debris/mounds are visual effects unless explicitly specified as colliders. Use seeded randomness for simulation and stable IDs for future network synchronization.
## Stage gates
1. Playable offline 1v1 with bot, 360-degree aim, keyboard and touch, KO/reset. Demonstrate layer transitions and one destructible object with temporary art.
2. Validate feel and movement; add original character animations and individual moves, earth/air effects and richer destructible maps.
3. Validate networking over two devices before teams/progression.
Never claim tests performed unless executed. Do not publish or merge main without approval.

## Registro permanente obbligatorio — mandato del 6 dicembre 2026
Si applica a ogni collaboratore umano o IA (Vera, ChatGPT, Codex, agenti e subagenti), anche per sola ricerca, revisione, test, attività programmata o tentativo bloccato. Il registro permanente è il documento Dropbox Paper esistente in /Lottatori-di-Strada/ «Lottatori di Strada Arena Due Turbo Plus — Registro di supplenza» (ID id:IHRKm9IIV7AAAAAAAAFn4w); il checkpoint tecnico rimane in arena/HANDOFF.md su GitHub. Non creare registri concorrenti.
- Prima di operare: leggere registro e HANDOFF, verificare HEAD e prenotare pacchetto, autore effettivo, data/ora Europe/Rome, branch, SHA di base, file e obiettivo; annotare l'avvio anche nel registro.
- Dopo ogni intervento significativo e alla fine di ogni sessione: aggiungere evento univoco con autore, eventuale agente/revisore reale, orario, pacchetto, branch, SHA iniziale/finale, file modificati, decisioni e motivazioni, test realmente eseguiti con esiti, test omessi, blocchi, stato e prossimo passo. Linkare commit e prove. Anche esito negativo o nessuna modifica vanno registrati.
- Registro append-only: non cancellare o riscrivere lo storico; rettificare con nuovo evento che richiami quello precedente. Se Dropbox non è accessibile, salvare il checkpoint su GitHub marcato SINCRONIZZAZIONE PENDENTE e recuperare al primo accesso utile. Non dichiarare completata una sessione senza checkpoint. Non inventare test o revisori.
- Il revisore controlla codice, prove e completezza del registro prima di integrazione; nessun merge/pubblicazione su main senza autorizzazione. L'obbligo è procedurale, non un blocco tecnico GitHub.
