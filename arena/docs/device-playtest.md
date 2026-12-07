# P4 — Protocollo di prova su telefono fisico

Autore ChatGPT, 7 dicembre 2026. **Protocollo non ancora eseguito su dispositivo.** Integra, non sostituisce, il gate P5 e le prove browser sintetiche di P4. Obiettivo: evidenza replicabile su hardware reale, senza pubblicare il gioco e senza modificare il motore.

## 1. Preparazione

- Usare un checkout completo e pulito del candidato approvato per il test. Annotare `git rev-parse HEAD` e `git status --porcelain`; se il checkout non è pulito, non attribuire i risultati allo SHA.
- Usare un computer e un telefono sulla stessa rete locale privata autorizzata. Individuare l'IPv4 privata del computer (ad esempio 192.168.x.x) con ipconfig su Windows o ip addr su Linux. Non modificare firewall, router o policy di rete per aggirare un blocco.
- Dalla radice del repository sul computer: `python3 -m http.server 8000 --bind IP_PRIVATO` (sostituire IP_PRIVATO; su Windows, se necessario, usare `py -3` invece di python3). Sul telefono, aprire `http://IP_PRIVATO:8000/arena/` con il browser nativo. Non usare tunnel, port forwarding, server pubblici o dati di terzi. Terminare il server con Ctrl+C a fine prova.
- Se la pagina non si carica, annotare errore e condizioni di rete come BLOCCATO; non chiamarlo difetto del gioco. Non alterare policy. Evitare cache vecchia: nuova sessione privata o ricarica completa, e verificare che il server serva il checkout scelto.
- Registrare marca/modello, OS/versione, browser/versione, orientamento, dimensione schermo/viewport se disponibile, data/ora, SHA e operatore. Android/Chrome e iPhone/Safari sono due configurazioni distinte: non inferire l'una dall'altra.

## 2. Casi manuali

Eseguire con dita reali e senza iniettare input sintetico. Tre ripetizioni per caso, salvo D11 (tre partite complete) e D12 (cinque minuti). Ricominciare fra i casi quando serve. Evitare bordi, muri e contatto CPU nei casi di movimento libero: una collisione può arrestare correttamente il personaggio. Se il KO interrompe il caso, ricominciare e non contarla come ripetizione completata.

| ID | Azione | Risultato atteso |
| --- | --- | --- |
| D01 | Caricare in verticale e in orizzontale, mostrare/nascondere barra browser | HUD, canvas, entrambi i pad e quattro pulsanti accessibili e non sovrapposti; niente scroll orizzontale |
| D02 | Muovere in area libera nelle otto direzioni, poi tracciare un cerchio | Direzione coerente, nessun blocco spurio né salto |
| D03 | Tenere pad sinistro verso ovest e destro verso est, poi cambiare mira | Movimento e mira indipendenti; il colpo segue la mira, non il movimento |
| D04 | Alzare solo il dito destro, poi ripetere alzando solo il sinistro | Il destro smette di generare nuovi attacchi, movimento continua; inversamente movimento si ferma e attacchi continuano |
| D05 | Tornare lentamente al centro del pad destro, uscire e rientrare; appoggiare terzo dito sul pad già occupato | Zona centrale neutra, nessun attacco involontario, secondo proprietario non ruba il pad |
| D06 | Trascinare un dito oltre il bordo del pad e rilasciarlo fuori; riprendere con nuovo tocco | Nessun comando bloccato; nuovo tocco funziona |
| D07 | Con pad sinistro tenuto, toccare Scava e Vola in prove separate; ripetere con Attacco e pad destro | Un tocco, un'attivazione; i pad restano utilizzabili e gli strati cambiano coerentemente |
| D08 | Ruotare con due dita tenute, sollevarle e poi toccare di nuovo | Nessun moto/attacco residuo dopo rotazione, layout utilizzabile, nuovo tocco valido |
| D09 | Passare a un'altra app con pad tenuti, sollevare dita, tornare; ripetere con blocco/sblocco schermo | Nessun comando bloccato, nuovo tocco valido; non richiedere che la CPU resti ferma in background |
| D10 | Davanti a un muro, attaccare a terra e attraversare il varco; provare volo/scavo; poi Ricomincia | Muro intatto blocca a terra, varco aperto attraversabile, strati distinti, reset ripristina celle e 100 PV |
| D11 | Completare tre duelli contro CPU, anche se persi; provare Ricomincia | KO visibile, vincitore annunciato, reset pulito, nessun input residuo |
| D12 | Giocare cinque minuti fra rotazioni, duelli e reset | Nessun crash, blocco persistente o perdita sistematica di tocchi; annotare scatti/leggibilità soggettivi, non stimare FPS senza misura |

Per D04 un colpo già iniziato può terminare la propria animazione/cooldown: valutare assenza di *nuovi* attacchi. Per D08/D09 il contatto già annullato può richiedere di sollevare e riappoggiare il dito (comportamento noto). Un gesto del sistema operativo può interrompere entrambi i contatti: non dichiarare generato un particolare evento pointercancel o lostpointercapture senza log che lo dimostri.

## 3. Evidenza e criterio

Per ogni ID annotare PASS, FAIL, BLOCCATO o NON ESEGUITO, ripetizioni valide, osservazione concreta e riferimento alla prova. Screenshot dei due orientamenti e breve registrazione di D03/D04/D08/D10 se consentito; evitare notifiche o informazioni personali nelle immagini. Conservare solo evidenze pertinenti nel registro autorizzato; non caricare media del dispositivo su servizi esterni.

Formato minimo: `SHA | dispositivo/OS/browser | ID | ripetizioni PASS/totale | esito | osservato | evidenza | operatore`.

Un dispositivo supera questa checklist solo se tutti i dodici casi sono PASS con il numero di ripetizioni richiesto e prove disponibili; FAIL, BLOCCATO e NON ESEGUITO lasciano la prova aperta. Un solo dispositivo PASS non certifica l'intera matrice Android/iOS. Non usare il PASS come misura del bilanciamento. Ripetere i casi interessati dopo ogni correzione; per il gate finale ripetere la checklist sul candidato finale. Registrare eventuali difetti con SHA, sequenza di azioni, orientamento e priorità (bloccante se impedisce controllo, KO/reset o avvio). In caso di risultato dubbio lasciare il caso aperto.

## 4. Stato al 7 dicembre 2026

Nessun dispositivo fisico utilizzato in questa sessione. Confermata compatibilità dei cinque test di touch-events.test.mjs (ramo P4-CANCEL-QA b7dee79) con game.mjs e touch.mjs del ramo P5 integrato c95b6a9: Node 22.16.0 nativo, 5/5 PASS, tre hash Git identici. È un harness DOM simulato, non prova del browser o del telefono. Chromium locale di ChatGPT bloccato in preflight su pagina HTTP elementare con ERR_BLOCKED_BY_ADMINISTRATOR. Vera ha documentato gate P5 e smoke browser nel checkpoint del 7/12 12:55; la prova fisica resta esplicitamente aperta.
