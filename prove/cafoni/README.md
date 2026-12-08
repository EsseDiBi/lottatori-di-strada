# CAFONI — collaudo della prima versione giocabile

Verifica dell'8 dicembre 2026, Chrome headless 158.0.8127.38 su Windows. Il rig `smoke.cjs` serve una copia locale dell'HTML e richiama il motore reale con posizioni, barre e stati predisposti. Non modifica il gioco. Audio, animazione automatica e service worker sono disabilitati nel rig; ogni fotogramma viene avanzato esplicitamente.

## Esiti funzionali

Il file [smoke-results.json](smoke-results.json) contiene 40 casi: dieci categorie di mosse, due forme e due lati. Pugno, calcio, pugno basso, sgambetto, attacco aereo, presa, montante, distanza, speciale e super hanno tutti inflitto danno e terminato il recupero entro 200 tick. Ogni caso ha registrato esattamente un evento di danno; nessun doppio impatto osservato. I risultati sui due lati sono uguali.

| Categoria | Danno base | Danno evoluto |
| --- | ---: | ---: |
| Pugno | 4,664 | 5,690 |
| Calcio | 7,462 | 9,104 |
| Pugno basso | 3,731 | 4,552 |
| Sgambetto | 7,462 | 9,104 |
| Aereo | 6,530 | 7,966 |
| Presa | 11,194 | 13,656 |
| Montante | 10,261 | 12,518 |
| Distanza | 7,462 | 10,242 |
| Speciale | 15,858 | 14,793 |
| Super | 21,454 | 27,312 |

Sono danni misurati contro SDB, difficoltà normale, arena Colosseo: includono i moltiplicatori del motore e non coincidono con i soli valori nominali della mossa.

I 26 casi fuori portata delle mosse ravvicinate, a distanza 500, non hanno inflitto danno. Il meteorite non rientra in questo controllo perché mira alla posizione fissata dell'avversario. Distanza e super non sono state provate come miss.

L'evoluzione tramite `formeUp` è riuscita: livello 2, super denominata DAJE, occhiali disattivati. CAFONI compare una sola volta nel roster, nel gruppo Rugbysti, prima e dopo il ricaricamento. Il percorso di esito round ha riconosciuto una vittoria per ciascun lato con HP dell'avversario predisposti a zero; questa prova verifica la transizione, non una vittoria ottenuta con comandi umani.

Nessuna eccezione JavaScript e nessuna risposta HTTP locale fallita per risorse CAFONI sono state registrate dal rig.

## Campione CPU

Il coordinatore ha eseguito [balance-initial.json](balance-initial.json): 1.488 round, 62 voci avversario (comprese varianti duplicate), due semi per abbinamento e lato, tre difficoltà, forma iniziale base/evoluta condivisa dai partecipanti. CAFONI ha vinto 725 round e perso 763: 48,72%. Nessun pareggio e nessun timeout. Non è stato applicato un correttivo al danno sulla base di questo primo campione esplorativo.

| Difficoltà | Base | Evoluto |
| --- | ---: | ---: |
| Facile | 51,61% | 50,81% |
| Normale | 45,97% | 46,37% |
| Difficile | 47,98% | 49,60% |

Il JSON conserva gli hash dei sorgenti campionati. Il bilanciamento misura quelle CPU e quei semi; non dimostra un bilanciamento definitivo in gioco umano. Dopo il campione, il coordinatore ha applicato ritocchi grafici e di metadati CAFONI (pallone da rugby, proporzioni, disegno startup, colore evoluzione, identificativo build), senza cambiare collisioni, danni o tempi. Il repository ha ricevuto anche modifiche concorrenti per un altro lottatore: gli hash delimitano la build effettivamente misurata.

## Immagini e limiti

Le immagini `base-*` e `ultra-*` documentano guardia, attacco, incassato e KO nel Colosseo. La revisione visiva delle schermate finali conferma sagome leggibili, piedi al pavimento, KO basso non stirato e altezza in guardia comparabile a SDB. Verde, gilet, cappello contrario e occhiali identificano la base; sciarpa giallorossa, assenza di cappello e occhiali identificano l'evoluta. La schermata della super evoluta mostra curva e fumogeni, ma non il passaggio della lupa: il rig predispone la posa senza avanzare lo spawn del proiettile. Le pose sono predisposte dal rig, non estratte da una partita umana. Provenienza, alias e limiti artistici sono documentati in [ASSET.md](ASSET.md).

Non coperti da questo collaudo: selezione interamente tramite UI, associazione dei comandi tastiera/touch/controller alle mosse, parata e danno in parata, schivata del meteorite durante startup, interruzione e trade fra attacchi, scadenza/ripristino della forma, arcade e finale narrativo, online, audio, Android e comportamento offline. L'assenza di errori HTTP riguarda solo le richieste CAFONI osservate. Nessuna pubblicazione è stata eseguita.

## Riproduzione

Con Node, Playwright e Chrome disponibili, impostare `NODE_PATH` al percorso delle librerie e avviare `node prove/cafoni/smoke.cjs`. Il percorso di Chrome può essere sovrascritto con `CAFONI_CHROME`. Il test usa un server HTTP locale; l'ambiente deve consentire al browser di raggiungerlo.
