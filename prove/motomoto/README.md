# Collaudo MOTO MOTO

Base di lavoro `6bc3bbd`. Riferimenti di integrazione `ba53466` (IL PRO) e `64ce00a` (arena Robo-Riff Fest). Cache `lds-229`.

## Grafica

- I PNG originali della chat precedente erano inaccessibili dalla nuova sessione. Sprite, campo, vignette e battute sono stati ricreati seguendo il brief e la correzione sull’agente.
- Il pacchetto contiene 16 PNG distinti. Tutti si decodificano, hanno alpha binario e passano il controllo sui pixel opachi magenta. Emblema verde verificato sulle pose principali. Guardia base e guardia evoluta alte 122 px, come SDB. Taglia di gioco 1,08 e ancore per posa.
- Arena 480×270 e finale a tre vignette 1200×400. La cache del service worker ha servito offline i quattro nuovi file di gioco.

## Chromium headless

Chromium 156.0.8078.79, 844×390, pixel ratio 1. Selezioni e mosse via UI e tastiera. Posizioni e barre predisposte con il debug per riprodurre le mosse. Per i due incontri il service worker era disattivato. La prova della cache è separata.

- Incontro scelto contro SDB a Rugby Varese. Verificati Birra in inattività, Mischia con MOTO MOTO a terra, Placcaggio, Sushi e Meta. SDB è sceso da 100 a 90,32 PV con Mischia, a 80,64 con Placcaggio e a 58,64 con Meta.
- Il sorteggio del secondo incontro ha scelto CarolLuz in Sardegna. Verificati evoluzione, Moonwalk a segno e scivolata all’indietro, Flash, presa, sparizione dell’avversario e rilascio con danno e lancio. La presa si è attivata al fotogramma 17 della super. CarolLuz è passata da 100 a 68,96 PV al rilascio.
- Verificati anche la liberazione allo scadere del tempo, l’interruzione della presa con un proiettile già in volo e l’uso simultaneo della super tra due agenti.
- Nessuna eccezione JavaScript o richiesta locale fallita nei due incontri. Google Fonts ha restituito `ERR_CERT_AUTHORITY_INVALID` nel browser Cloud, anche sulla revisione di base.
- Nell’interfaccia del Mondiale, la selezione di MOTO MOTO ha aperto la scheda e il secondo tocco ha registrato il lottatore come «TU», con 31 avversari da scegliere. Nel Torneo legacy ha aperto la stessa scheda e poi l’incontro.
- La prova di Mondiale e Arcade predisposta via debug ha verificato il passaggio da campione a giocatore abilitato all’Arcade, SDB nella scaletta, Evil SDB come boss e le tre vignette di MOTO MOTO. Le vittorie decisive erano predisposte per provare le transizioni.

1. [Selezione](01-selezione.png)
2. [MOTO MOTO contro SDB a Varese](02-varese-sdb.png)
3. [Evoluzione](03-evoluzione.png)
4. [Super dell’agente](04-super-agente.png)

## Bilanciamento CPU contro CPU

Lo script di prova lancia Chromium headless e serve una copia locale del gioco. Usa `aiInput` per entrambi i lottatori e avanza il motore con `step` fino al KO o al termine del tempo regolamentare. Un round è l’unità osservata. Ogni avversario è affrontato sui due lati con lo stesso seme. L’arena è l’aula, senza bonus da torneo. La simulazione carica il roster completo con gli sblocchi e confronta separatamente Facile, Normale e Difficile.

I lottatori usano la forma base in una serie. Nell’altra, entrambi iniziano già evoluti quando previsto per il personaggio. La forma iniziale resta fissa per il round. La prova in browser svolta separatamente esercita la trasformazione e le mosse durante un incontro. Un pareggio vale mezzo punto.

Per riprodurre la simulazione con Node.js, Playwright e Chromium installati:

```bash
BALANCE_REPO=/percorso/lottatori-di-strada BALANCE_CHROMIUM=/usr/bin/chromium \
BALANCE_REPEATS=12 BALANCE_SEED_OFFSET=32 node prove/motomoto/motomoto-balance.cjs
```

Il JSON contiene il totale, il dettaglio per difficoltà, forma e lato, il seme di ogni round e gli hash dei sorgenti. I risultati misurano il comportamento delle CPU sul campione. La resa con un giocatore umano dipende anche dalle scelte di gioco, dalle trasformazioni e dalle arene.

Il campione di riferimento usa 49 avversari e 12 semi, con una prova per lato per ciascun abbinamento. Il totale è di 7.056 round, 1.176 per combinazione. Il solo coefficiente modificato è il moltiplicatore del danno in forma evoluta a Difficile, da 1,000 a 1,075. Sul campione di taratura, la combinazione è passata dal 46,98% al 49,19%. Con 12 semi indipendenti (offset 96), ha dato il 50,43% su altri 1.176 round.

| Difficoltà | Base | Evoluta |
| --- | ---: | ---: |
| Facile | 48,04% | 50,00% |
| Normale | 50,17% | 51,62% |
| Difficile | 49,06% | 49,02% |

La ripetizione sul codice finale, con il coefficiente nel gioco, ha prodotto un punteggio complessivo del 49,65% su 7.056 round: 3.503 vinti, 3.552 persi, 1 pareggiato. [Riepilogo della simulazione](risultati-cpu.json).
