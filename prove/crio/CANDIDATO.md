# CRIO — candidato privato, 12 dicembre 2026

Decisione specifica: CRIO riusa lo stesso pub irlandese di BARACUS a Busto Arsizio, senza una seconda arena. Guardia base in camicia, maniche rimboccate, cravatta sottile e pantaloni grigi; evoluzione con gli stessi occhiali, karategi bianco e cintura nera. Taglia di Gio JJ, silhouette asciutta. Nessuna pubblicazione o aggiornamento APK compresi in questo candidato.

## Implementazione

- Registrazione in selezione, elenco, sviluppo forma, persistenza profilo e mappa/storia; Guardia e ritratto base in alto anche dopo evoluzione. Sala trofei usa il corpo intero e il taglio/scalatura del roster.
- Asset raster ChatGPT. Il JS carica, sovrappone e specchia i corpi, non disegna nuove forme. Per CRIO nessun corpo procedurale di ripiego, niente alone o scintilla di default delle sue mosse. Le scritte delle mosse e il nome visibile nelle schede principali sono raster. Nomi per accessibilità e didascalie sono testo.
- Base: In asse (difesa a tempo in risposta a un vero contatto vicino), Panca del terzo tempo (bassa, una alla volta, saltabile, parata bassa), Rialzo in asse (montante), Ti sento storto (una sola risoluzione e radiografia/lettering in caso di colpo non parato).
- Evoluzione: Mai una piega (contrattacco), Falce corta (raster condiviso con la falce di Mezzaluna, traiettoria distinta), Mezzaluna nera (montante anti-aereo con danno maggiore vs salto), Punto fermo (una sola risoluzione; normale hit-stop della super, nessuna immobilizzazione permanente). Le 9 categorie motorie, più la speciale difensiva, hanno pose grafiche; l'evoluzione è distinta dalla super. Alcune categorie riusano lo stesso fotogramma, con collisioni e tempi distinti: non sono un ciclo personalizzato per ogni frame.
- Il contrattacco non parte se l'avversario manca, è troppo lontano o arriva dalla parte sbagliata; niente protezione da presa, super o proiettile, né fuori dalla stretta finestra attiva. Le carte movimento e i test sono una prova su Chromium, non di usabilità sul PC fisico o su APK.
- Misura PNG con soglia alfa >64, stessa dimensione nominale a motore: Gio JJ base 140/140, CRIO base 140/140 (stessa normalizzazione identica in base), CRIO evoluta 140/140, Gio JJ evoluta 130/130. La guardia CRIO ha x centrale 88 su larghezza 176 e appoggio al bordo inferiore. Le pose super si abbassano volutamente; indici di registro non usati per attribuire vantaggi di danno.
- Fonti riproducibili: checkout pubblico pinnato 4f2838f, copie di lavoro private, script separati per smoke (controlli dei comandi e snapshot) e bilanciamento (entrambi i lati, stessi semi per abbinamento; non un playtest umano). Niente push, pubblicazione, telefono reale o multiplayer esterno. Verificare il consenso all'impiego in pubblico del volto prima di qualunque rilascio.

## Livellamento CPU vs CPU

I primi 768 round evidenziavano troppo spesso counter a vuoto e super fuori portata. Corretti i criteri AI, non regalata una super a segno. Statistiche 5/6/7/6 (24 punti): medio leggero, più rapido che forte. Taratura RIQ per difficoltà e forma: Normale base 1,09, evoluto 1,10; Difficile base 1,13, evoluto 1,10; Facile invariato. Usati confronti di sviluppo, una calibrazione e infine due semi separati, entrambe le posizioni e 64 records di avversari (incluse forme sbloccate), totale holdout 1.536 round. Quota di vittorie holdout: **46,6%** complessiva; Facile 45,7 / 46,9%, Normale **45,7 / 52,3%**, Difficile 44,9 / 44,1% (base/evoluto). In Normale la differenza per lato è entro 3,2 punti; su Facile base il campione ha 37,5 / 53,9% per lato. Il campione non dimostra pari livello per ogni avversario, lato o persona. Le azioni e collisioni speculari sono verificate separatamente dal profilo decisionale della CPU.

Con Playwright disponibile e Chromium puntato con `BALANCE_CHROMIUM` e `CRIO_CHROMIUM`:
```sh
BALANCE_KEY=crio BALANCE_REPEATS=2 BALANCE_SEED_OFFSET=1 BALANCE_WORKERS=4 BALANCE_OUT=prove/crio/balance-holdout.json node tools/crio-balance.cjs
node tools/crio-smoke.cjs
node tools/crio-offline.cjs
python tools/update-offline-manifest.py --check
```

Smoke sul candidato congelato: **83/83 PASS**, 57 PNG effettivamente caricati, nessun errore JavaScript o richiesta locale fallita. Inclusi 36 comandi offensivi (9 per forma e lato), 20 verifiche di timing/contromisure del contrattacco, 6 prove della panca bassa, super a vuoto/parata/KO, evoluzione e ritorno, salvataggio senza doppioni, fonte del podio e gesto touch emulato. Gli screenshot coprono guardie, super, panca, montante, incassato e KO. Il holdout era già congelato prima delle ultime otto associazioni visuali: queste non cambiano meccaniche né taratura.

Offline: profilo Chromium nuovo, snapshot verificato con 1.203 voci in cache, 58 risorse di CRIO (57 PNG + runtime). Dopo disattivazione rete, ricaricata la pagina non strumentata e aperti 44 asset di posa, finale e controlli selezionati. Non è aggiornamento su APK né prova di upgrade di un profilo PWA esistente.
