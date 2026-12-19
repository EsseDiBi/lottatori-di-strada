# Rapporto indipendente di collaudo — ER MATRICOLA

**Esito:** motore e grafica raster convalidati nel banco prova locale limitato. Tutti i test funzionali e le simulazioni finali completati; non sostituisce un collaudo in browser reale o su dispositivo.

Candidato finale (index.html): SHA-256 `c0a681f478542d1e7f670baf34b93caae5e6de6e3754200f94830d80c927be35`. Fonti: implementazione del motore già in uso, nuovo modulo `img/ermatricola.js`; nessuna modifica al gioco effettuata dal collaudatore.

## Prove funzionali

- 51 su 51 asserzioni di smoke test superate (report `vm-candidate04/vm-smoke.json`).
- 40 combinazioni: 10 comandi effettivi × 2 forme × 2 lati, testando danno e ritorno allo stato utilizzabile. Pugno, calcio, pugno basso, sgambetto, attacco aereo, presa, montante, lancio, speciale/Procedura d'infrazione/Scatto sovrano, super.
- Tutte le mosse hanno prodotto il tipo di attacco previsto nel motore.
- Super base: veri proiettili dell'urlo, mezzobusto storico lato opposto (x circa 780 o 180), danno 26,45 punti nello scenario di prova normale. Super evoluta: effettivo proiettile `sphere` osservato nei due sensi, e danno 38,21 punti nel medesimo scenario (avversario collocato a 330 px per osservare il proiettile in volo).
- Cinque colpi consecutivi: rabbia e reset alla trasformazione; regressione per combo; terzo livello impedito.
- Un solo personaggio con chiave ermatricola, roster 51; scheda, mappa Viterbo, due pacchetti, arena e storia registrati.
- Identico valore base .99 di statura fisica di Gianconi e identica hurtbox 56×186 in piedi.

## Prove visuali

Screenshot reali del Canvas del motore, ottenuti con @napi-rs/canvas e decodifica raster, non mockup di illustrazioni: `vm-visual03/` contiene dieci PNG, due orientamenti × guardia base, guardia evoluta, rabbia base, super base, super evoluta. I risultati si riferiscono alla build precedente al solo ritocco di bilanciamento finale.

- Guardia base 144×98 px occupati e Gianconi 152×106 px (differenza dovuta alla posa accovacciata e volume della capigliatura); la forma evoluta misura 164×80 px compresi i capelli eretti, anatomia simile, aura esclusa. Specchiatura corretta e impronte a terra allineate.
- Aula di Viterbo visibile, stile pixel art, guardia a braccia incrociate, volto stilizzato e biondo nella forma evoluta.
- Fuoco sulle chiome, frase «'CCI TUA», «CODDISSE», «CIUCCIAME LO SCROTO», mezzobusto sulla nuvola in alto sul lato opposto, aura e sfera gialla/azzurra con scia, «CIUCCIAME LE PALLE» verificati in immagini.
- 98/98 riferimenti a pose del nuovo personaggio (48 base, 50 evoluta) decodificati; zero asset ER MATRICOLA mancanti nel set locale caricato.

## Bilanciamento empirico

Campione deterministico, CPU vs CPU, due orientamenti, 6 avversari (Max, Stefano, Frisbee, Gianconi, Marouges, Cugi), 4 seed per incrocio, 4 stadi (aula, Viterbo, spiaggia, padana), due forme iniziali fissate e quattro difficoltà (incluso vhard dell’arcade). I pareggi valgono mezza vittoria. All'esito della taratura documentata, con il file effettivo e senza sovrascritture dei fattori, 384/384 incontri terminati, zero errori e zero timeout:

| Difficoltà | Base | Evoluta |
|---|---:|---:|
| Facile | 21/48 (43,75%) | 21/48 (43,75%) |
| Normale | 21/48 (43,75%) | 20/48 (41,67%) |
| Difficile | 24/48 (50,00%) | 24,5/48 (51,04%) |
| Difficilissimo (arcade) | 20/48 (41,67%) | 21/48 (43,75%) |

Tutti gli aggregati rientrano nella soglia indicativa 40–60% proposta. Un campione da 48 incontri per cella, non l'intero roster, non dà prova statistica assoluta di bilanciamento. Il controllo Gianconi su 96 round normali ha prodotto 50% base e 41,67% evoluta. Il livello vhard, attivato dall’arcade e non in selezione diretta, usa fallback RIQ=1 analogamente a tutti i lottatori storici; non necessita ulteriore ritocco. Risultati dettagliati: `vm-balance-candidate04/vm-balance.json` e `vm-balance-vhard04/vm-balance.json`.

## Limiti e verifiche rimanenti

- Chromium locale non utilizzabile (binario assente); browser cloud separato non raggiunge il server locale. Prova di dispositivo, input touch fisico e riproduzione vocale non sono stati completati dal collaudatore locale. Harness Playwright predisposto; il coordinatore ha confermato il PASS della CI Chromium sul primo candidato e il PASS del bootstrap Android. La CI va ripetuta sull’ultima revisione.
- VM usa DOM minimale e motore originale; la routine storica `pose-ko.js` dipende dal DOM reale e non inizializza nel banco prova, anche per il riferimento originale. 918 risorse storiche del repo completo non erano localmente scaricate; nessuna appartiene a ER MATRICOLA. Non si dichiara superata una prova di regressione visuale completa dell'intero roster.
- Manifest offline: verificati hash SHA-256 per tutti i nuovi PNG e modulo; il coordinatore conferma gli aggiornamenti del manifesto remoto e il bootstrap Android; da confermare sulla revisione finale. Questa verifica è statica, non prova del service worker offline su browser.
- Sviluppo effettuato in ramo di candidatura, senza pubblicazione automatica; eventuale prova browser CI va accertata dopo disponibilità del servizio.

## Riproduzione

Dalla radice workspace, con Node e `@napi-rs/canvas` installato:

```bash
QA_KEY=ermatricola QA_OUT=collaudo/vm-candidate04 node collaudo/er-matricola-vm.cjs
QA_KEY=ermatricola QA_VISUAL=1 QA_OUT=collaudo/vm-visual03 node collaudo/er-matricola-vm.cjs
QA_KEY=ermatricola QA_BALANCE=1 QA_REPEATS=4 QA_DIFFS=easy,normal,hard QA_OUT=collaudo/vm-balance-candidate04 node collaudo/er-matricola-vm.cjs
```

Per collaudo browser installare Playwright e Chromium, quindi eseguire `node collaudo/er-matricola-smoke.cjs` puntando al checkout completo (`QA_REPO`).
