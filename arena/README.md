# Lottatori di Strada Arena Due Turbo Plus

Prototipo sperimentale offline 1v1, Moto Moto contro Il Pro (CPU), visuale top-down, mira indipendente a 360°, joystick separati su touch, volo e scavo condizionati alle mosse dedicate (disabilitati nel roster predefinito), terreno a celle distruttibili. Grafica e valori di combattimento provvisori; non sono le mosse definitive dei personaggi. Non è il gioco originale su main.

## Avvio locale

Dalla radice del repository, con un checkout del candidato da verificare:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Aprire http://127.0.0.1:8000/arena/ nel browser. Nessuna compilazione necessaria. Chiudere il server con Ctrl+C. Per una prova su un telefono fisico, non esporre la radice del checkout alla LAN: esportare da SHA soltanto i file runtime in una cartella temporanea nuova, usare esclusivamente la rete privata fidata e autorizzata e seguire [il protocollo dispositivo](docs/device-playtest.md). Non pubblicare né aprire porte verso Internet.

Desktop: WASD/frecce per muovere, mouse per mirare, clic/spazio per attaccare, Q per scavo/riemersione, E per volo/atterraggio (solo se il lottatore possiede la relativa abilità). Touch: pad sinistro per muovere, destro per mirare e attaccare, pulsanti Attacco, Scava/emerge, Vola/atterra e Ricomincia. Scava e Vola sono disabilitati per Moto Moto e Il Pro nel prototipo predefinito.

## Collaudo automatico

Requisiti già disponibili nell'ambiente di collaudo: Node.js, Python 3, Playwright Python e Chromium supportato. Non installare o acquistare servizi senza mandato. Da checkout completo e pulito, sostituire FULL_SHA con l'hash del candidato verificato:

```sh
node --test arena/engine.test.mjs
python3 -B arena/tools/test_gate_p5.py
python3 -B arena/tools/gate_p5.py --expect-sha FULL_SHA
```

Il gate scrive report e screenshot fuori dal checkout. Conservare SHA, output e risultati effettivi. Un PASS automatizzato non certifica il gioco umano, il telefono fisico, Safari/iOS, né autorizza il merge o la pubblicazione. Il [registro tecnico HANDOFF](HANDOFF.md) è la fonte per prenotazioni, risultati e limiti correnti; [AGENTS.md](AGENTS.md) è il protocollo obbligatorio.

## Stato

Riferimento al checkpoint Vera del 9 dicembre 2026 15:40, codice 8a02c72: P1, P3, P4, P5 e P6-ROSTER-ABILITA integrati, incluso il HUD anti-sovrapposizione locator/barre PV. Vera registra 237/237 test Node, 11/11 fasi del gate e 53/53 controlli Chromium; risultati automatici sullo SHA indicato, non prova fisica. Moto Moto e Il Pro non dispongono di mosse dedicate di volo o scavo; le capacità esplicite delle fixture servono soltanto ai test, non modificano il roster definitivo. Il protocollo dispositivo da 18 casi distingue partita predefinita e fixture con abilità: NON ESEGUITO su telefono fisico, Safari/iOS e playtest umano aperti. Rimangono rilievi su testa/mira e atterraggio in stato anomalo; candidato hardening gate NODE_OPTIONS 844485d da integrare previa revisione e gate. Consultare HANDOFF. Mosse individuali complete, multiplayer, roster completo, squadre e progressione non ancora realizzati. Non anticipare il bilanciamento prima dei gate e delle correzioni pendenti. Per fonti e lezioni documentali, vedere [benchmark](docs/benchmark.md).
