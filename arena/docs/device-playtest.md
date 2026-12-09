# P4 — Protocollo di prova su telefono fisico

Autore ChatGPT, 7 dicembre 2026. **Protocollo non ancora eseguito su dispositivo.** Integra, non sostituisce, il gate P5 e le prove browser sintetiche di P4. Obiettivo: evidenza replicabile su hardware reale, senza pubblicare il gioco e senza modificare il motore.

## 1. Preparazione

- Usare un checkout completo e pulito del candidato approvato per il test. Annotare `git rev-parse HEAD` e `git status --porcelain`; se il checkout non è pulito, non attribuire i risultati allo SHA.
- Usare un computer e un telefono sulla stessa rete locale privata autorizzata. Individuare l'IPv4 privata del computer (ad esempio 192.168.x.x) con ipconfig su Windows o ip addr su Linux. Non modificare firewall, router o policy di rete per aggirare un blocco.
- Non servire la radice del repository sulla LAN: il server Python non esclude automaticamente `.git`, documenti o altri file. Preparare una cartella temporanea nuova e vuota, esterna al checkout, e un archivio ZIP esterno a tale cartella. Dalla radice del checkout, sostituire FULL_SHA con lo SHA completo verificato, PERCORSO_ZIP con il percorso assoluto dell'archivio e CARTELLA_EXPORT con quello della cartella vuota (mantenere le virgolette):

```sh
git archive --format=zip --output="PERCORSO_ZIP" FULL_SHA arena/index.html arena/game.mjs arena/engine.mjs arena/touch.mjs arena/render.mjs arena/terrain.mjs arena/terrain-path.mjs
python3 -m zipfile -e "PERCORSO_ZIP" "CARTELLA_EXPORT"
python3 -m http.server 8000 --bind IP_PRIVATO --directory "CARTELLA_EXPORT"
```

- L'elenco dei sette file corrisponde al prototipo verificato su ce6166c: prima di un test futuro controllare eventuali nuove dipendenze/asset runtime e includere soltanto quelli necessari e autorizzati. Se un comando fallisce, fermarsi. Su Windows si può usare `py -3` invece di `python3`. Sostituire IP_PRIVATO con l'indirizzo privato autorizzato. Verificare che siano raggiungibili solo i file esportati: `/arena/` deve rispondere, `/.git/config` e un file del checkout non esportato devono restituire 404. La rete deve essere privata e fidata: http.server non autentica i client e non cifra il traffico.
- Sul telefono aprire `http://IP_PRIVATO:8000/arena/` con il browser nativo. Non usare tunnel, port forwarding, server pubblici o dati di terzi. Terminare il server con Ctrl+C a fine prova; rimuovere soltanto l'archivio e la cartella temporanea creati per questo test.
- Se la pagina non si carica, annotare errore e condizioni di rete come BLOCCATO; non chiamarlo difetto del gioco. Non alterare policy. Evitare cache vecchia: nuova sessione privata o ricarica completa, e verificare che il server serva la cartella esportata dallo SHA scelto.
- Registrare marca/modello, OS/versione, browser/versione, orientamento, dimensione schermo/viewport se disponibile, data/ora, SHA e operatore. Android/Chrome e iPhone/Safari sono due configurazioni distinte: non inferire l'una dall'altra.

## 2. Casi manuali

Dal codice 8a02c72 (P6-ROSTER-ABILITA) Moto Moto e Il Pro non possiedono mosse dedicate di volo o scavo. Distinguere due profili: A = partita predefinita (D01–D15), B = fixture temporanea di collaudo con entrambe le capacità esplicite (D16–D18). La fixture non rappresenta un'assegnazione definitiva ai personaggi. D16–D18 richiedono un ambiente di debug privato già autorizzato: prima di ciascuna ripetizione, se disponibile una console di debug del dispositivo, eseguire solo `window.__arena.restart({abilities:{p:{burrow:true,fly:true},b:{burrow:true,fly:true}}})` per inizializzare la partita. Nessuna iniezione di comandi o modifica diretta dello stato durante la prova. Non installare strumenti, aprire porte o aggirare policy per ottenere la console. Se non disponibile, lasciare il profilo B BLOCCATO; non dedurre PASS dal profilo A. Ricomincia e ricarica normale ripristinano il profilo A. Registrare profilo e setup nella prova.

Eseguire con dita reali e senza iniettare input sintetico. Tre ripetizioni per caso, salvo D11 (tre partite complete) e D12 (una sessione di cinque minuti). Per D03–D09 e D13–D18 includere almeno una ripetizione per orientamento, senza aumentare il totale di tre. Ricominciare fra i casi quando serve. Evitare bordi, muri e contatto CPU nei casi di movimento libero: una collisione può arrestare correttamente il personaggio. Se il KO interrompe il caso, ricominciare e non contarla come ripetizione completata.

| ID | Azione | Risultato atteso |
| --- | --- | --- |
| D01 | Caricare in verticale e in orizzontale, mostrare/nascondere barra browser | HUD, canvas, entrambi i pad e quattro pulsanti accessibili e non sovrapposti; niente scroll orizzontale |
| D02 | Muovere in area libera nelle otto direzioni, poi tracciare un cerchio | Direzione coerente, nessun blocco spurio né salto |
| D03 | Tenere pad sinistro verso ovest e destro verso est, poi cambiare mira | Movimento e mira indipendenti; il colpo segue la mira, non il movimento |
| D04 | Alzare solo il dito destro, poi ripetere alzando solo il sinistro | Il destro smette di generare nuovi attacchi, movimento continua; inversamente movimento si ferma e attacchi continuano |
| D05 | Tornare lentamente al centro del pad destro, uscire e rientrare; appoggiare terzo dito sul pad già occupato | Zona centrale neutra, nessun attacco involontario, secondo proprietario non ruba il pad |
| D06 | Trascinare un dito oltre il bordo del pad e rilasciarlo fuori; riprendere con nuovo tocco | Nessun comando bloccato; nuovo tocco funziona |
| D07 | Con pad sinistro tenuto, toccare Scava, Vola e Attacco in prove separate (pad destro neutro) | Scava e Vola disabilitati nel profilo A, nessun cambio strato; Attacco genera un'attivazione se pronto. Il movimento resta utilizzabile; distinguere il pulsante dal fuoco mantenuto del pad destro |
| D08 | Ruotare con due dita tenute, sollevarle e poi toccare di nuovo | Nessun moto/attacco residuo dopo rotazione, layout utilizzabile, nuovo tocco valido |
| D09 | Passare a un'altra app con pad tenuti, sollevare dita, tornare; ripetere con blocco/sblocco schermo | Nessun comando bloccato, nuovo tocco valido; non richiedere che la CPU resti ferma in background |
| D10 | Davanti a un muro, attaccare a terra e attraversare il varco; poi Ricomincia | Muro intatto blocca a terra, varco aperto attraversabile, reset ripristina celle e 100 PV; i due pulsanti di strato restano disabilitati |
| D11 | Completare tre duelli contro CPU, anche se persi; provare Ricomincia | KO visibile, vincitore annunciato, reset pulito, nessun input residuo |
| D12 | Giocare cinque minuti fra rotazioni, duelli e reset | Nessun crash, blocco persistente o perdita sistematica di tocchi; annotare scatti/leggibilità soggettivi, non stimare FPS senza misura |
| D13 | Con entrambi i pad neutri e attacco pronto, dare un tocco breve e rilasciare Attacco, senza tenerlo premuto; attendere il recupero fra i tocchi | Un attacco visibile per tocco, nessuna ripetizione dopo il recupero; non attribuire durata in millisecondi senza misura |
| D14 | Dopo un KO, provare Scava, Vola e Attacco senza premere Ricomincia | Vincitore e stato concluso invariati; nessuna nuova transizione di strato o nuovo colpo. Ripetere su nuove partite |
| D15 | Tenere entrambi i pad fuori centro, toccare Ricomincia con un terzo dito, quindi sollevare le dita e riprendere | Pad azzerati al reset, nessun comando residuo; il vecchio contatto non riattiva l'input, nuovi tocchi funzionano |
| D16 | Profilo B: avvicinare i due lottatori al bordo superiore con almeno uno in volo; osservare barre PV e indicatori di posizione | Entrambe le barre e gli indicatori presenti restano leggibili e distinti, senza coprirsi. Se non si raggiunge la configurazione, segnare NON ESEGUITO, non PASS |
| D17 | Profilo B: tenere il pad sinistro, attivare Scava e Vola in prove separate, attraversare un ostacolo e tornare a terra in zona libera | Movimento utilizzabile, passaggio di strato consentito e visibile, attraversamento e atterraggio/riemersione coerenti, nessuna compenetrazione finale |
| D18 | Profilo B: dopo KO toccare Scava, Vola e Attacco; premere Ricomincia e riprovare Scava/Vola | Nessuna azione modifica il match concluso; al reset torna il profilo A, pulsanti disabilitati e nessuna transizione di strato |

Per D10 il valore 100 PV va osservato subito dopo il reset, prima di nuovi colpi CPU; se non osservabile con certezza, lasciare il controllo aperto. Per D13 non usare il joystick destro come sostituto del pulsante: il buffering del pulsante è distinto dal fuoco mantenuto del pad. Per D15 non confondere moto autonomo della CPU con input residuo del giocatore. Per D16 conservare uno screenshot pertinente; se il candidato HUD non è ancora integrato, l'esito resta riferito esclusivamente allo SHA provato.

Per D04 un colpo già iniziato può terminare la propria animazione/cooldown: valutare assenza di *nuovi* attacchi. Per D08/D09 il contatto già annullato può richiedere di sollevare e riappoggiare il dito (comportamento noto). Un gesto del sistema operativo può interrompere entrambi i contatti: non dichiarare generato un particolare evento pointercancel o lostpointercapture senza log che lo dimostri.

## 3. Evidenza e criterio

Per ogni ID annotare PASS, FAIL, BLOCCATO o NON ESEGUITO, ripetizioni valide, osservazione concreta e riferimento alla prova. Screenshot dei due orientamenti e breve registrazione di D03/D04/D08/D10 se consentito; evitare notifiche o informazioni personali nelle immagini. Conservare solo evidenze pertinenti nel registro autorizzato; non caricare media del dispositivo su servizi esterni.

Formato minimo: `SHA | dispositivo/OS/browser | profilo A/B | ID | ripetizioni PASS/totale | esito | osservato | evidenza | operatore`.

Un dispositivo supera questa checklist solo se tutti i diciotto casi dei due profili sono PASS con il numero di ripetizioni richiesto e prove disponibili; FAIL, BLOCCATO e NON ESEGUITO lasciano la prova aperta. Un solo dispositivo PASS non certifica l'intera matrice Android/iOS. Non usare il PASS come misura del bilanciamento. Ripetere i casi interessati dopo ogni correzione; per il gate finale ripetere la checklist sul candidato finale. Registrare eventuali difetti con SHA, sequenza di azioni, orientamento e priorità (bloccante se impedisce controllo, KO/reset o avvio). In caso di risultato dubbio lasciare il caso aperto.

## 4. Stato al 7 dicembre 2026

Nessun dispositivo fisico utilizzato in questa sessione. Confermata compatibilità dei cinque test di touch-events.test.mjs (ramo P4-CANCEL-QA b7dee79) con game.mjs e touch.mjs del ramo P5 integrato c95b6a9: Node 22.16.0 nativo, 5/5 PASS, tre hash Git identici. È un harness DOM simulato, non prova del browser o del telefono. Chromium locale di ChatGPT bloccato in preflight su pagina HTTP elementare con ERR_BLOCKED_BY_ADMINISTRATOR. Vera ha documentato gate P5 e smoke browser nel checkpoint del 7/12 12:55; la prova fisica resta esplicitamente aperta.

## 5. Revisione del protocollo — 8 dicembre 2026

ChatGPT, P4-DEVICE-PROTOCOL: riscontro su repository sintetico con Git e Python nativi. Il server della radice restituiva HTTP 200 per un file fittizio `.git/config`, anche tramite `/arena/../.git/config`. L'esportazione da SHA dei soli sette file runtime ha conservato 7/7 contenuti; sul server loopback della cartella esportata, 12/12 risposte attese (8 HTTP 200, 4 HTTP 404 per file esclusi). Nessun accesso a dati reali, nessuna esposizione in LAN, nessun browser del gioco o telefono fisico. Controllo degli import statici del prototipo ce6166c: index → game → engine/touch/render, engine → terrain/terrain-path, terrain-path → terrain; nessun asset esterno rilevato nei file letti. Il protocollo è consegnato per revisione Vera, non è un gate superato su hardware reale.

## 6. Revisione del 9 dicembre 2026 — P4-DEVICE-PROTOCOL-REVIEW

Compatibilità documentale verificata sul ramo arena-due-turbo-plus a 08b9d6d8c211cd34a7ee1f41f9f00c79ac20e89a: i sette file dell'export coincidono con la chiusura degli import statici a partire da index.html. I checkpoint Vera del 9/12 09:40 attestano 189/189 test Node, gate 11/11, smoke-browser 46/46, layout 13/13, smoke-input 8/8 sul codice 5520d0b; non sono prove su hardware reale né rieseguite in questa revisione. Aggiunti D13–D16 per verificare tap rapido del pulsante, blocco input dopo KO, reset con dita attive e leggibilità HUD; precisato D07 per distinguere il pulsante dal fuoco mantenuto. Il candidato HUD 63fecd7 resta da integrare; D16 va eseguito sul candidato finale, senza anticipare un PASS. Nessuna prova fisica, Safari/iOS, browser o playtest umano eseguita qui. Non modificato codice di gioco. Autocontrollo.

## 7. Integrazione documentale — 9 dicembre 2026

Il candidato grafico HUD è stato integrato da Vera sul codice 170929ca1aa0b5a3ac0794ac037ab491fed2ddc3: 193/193 test Node, 11/11 gate e 46/46 controlli Chromium riportati nel suo checkpoint 12:37. I sette blob runtime sono identici fra quel codice e la prenotazione d34d244; ricontrollata la chiusura degli import statici, nessuna dipendenza aggiuntiva rilevata. D16 si applica al candidato integrato. Annotare separatamente se una barra copre la testa di un lottatore o se la linea di mira viene nascosta dal HUD: sono rilievi grafici aperti di Vera, non equivalgono a una nuova prova su dispositivo. Se compromettono il controllo o la leggibilità richiesta, registrare il difetto con screenshot e sequenza, senza forzare un PASS. Il protocollo resta NON ESEGUITO su Android e iOS; nessuna prova di browser o motore nuova in questa integrazione documentale.

## 8. Allineamento al roster — 9 dicembre 2026

Vera ha integrato P6-ROSTER-ABILITA in 8a02c72: 237/237 Node, 11/11 gate e 53/53 Chromium riportati nel checkpoint 15:40. D07 e D10 ora distinguono il rifiuto delle abilità nel roster predefinito da una transizione autorizzata; D16–D18 sono fixture separate con capacità esplicite, non scelte creative. D18 verifica anche il ritorno alle capacità predefinite dopo Ricomincia. Il protocollo passa da 16 a 18 casi, tutti ancora da eseguire su dispositivi fisici. Il preflight Chromium locale di ChatGPT su pagina HTTP elementare, 9 dicembre, resta ERR_BLOCKED_BY_ADMINISTRATOR; non è un difetto del gioco. Nessuna prova fisica, Safari/iOS, browser del gioco o modifica runtime in questo aggiornamento. Autocontrollo.
