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
A: ChatGPT scrive checkpoint e test. B: Vera deve leggerli, riprodurre almeno un test e depositare un checkpoint con SHA e prova. C: ChatGPT deve leggere il checkpoint di Vera e riprendere senza istruzioni aggiuntive. Solo dopo A/B/C PASS dichiarare supplenza verificata. Oggi: protocollo definito, Vera non ancora verificata.

## Stato iniziale
Base del prototipo prima del presente file: 408f1ec959c992cb5d6381890e51297c38c1b4e4. 1v1 offline, movimento XY, mira direzionale, scavo, volo e blocchi distruttibili con forme temporanee; test browser e verifica automazione autonoma ancora da completare. Prossimo: eseguire test motore, verificare input e resa desktop/mobile, documentare benchmark Poke2D Arena e altri giochi con fonti; poi migliorare la grafica. Il pianificatore orario ChatGPT risulta attivo. La sua prima esecuzione manuale non equivale a collaudo della schedulazione.
