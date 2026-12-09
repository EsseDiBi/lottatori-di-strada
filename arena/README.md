# Lottatori di Strada Arena Due Turbo Plus

Prototipo sperimentale offline 1v1, Moto Moto contro Il Pro (CPU), visuale top-down, mira indipendente a 360°, joystick separati su touch, volo e scavo dimostrativi, terreno a celle distruttibili. Grafica e valori di combattimento provvisori; non sono le mosse definitive dei personaggi. Non è il gioco originale su main.

## Avvio locale

Dalla radice del repository, con un checkout del candidato da verificare:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Aprire http://127.0.0.1:8000/arena/ nel browser. Nessuna compilazione necessaria. Chiudere il server con Ctrl+C. Per una prova su un telefono fisico, non esporre la radice del checkout alla LAN: esportare da SHA soltanto i file runtime in una cartella temporanea nuova, usare esclusivamente la rete privata fidata e autorizzata e seguire [il protocollo dispositivo](docs/device-playtest.md). Non pubblicare né aprire porte verso Internet.

Desktop: WASD/frecce per muovere, mouse per mirare, clic/spazio per attaccare, Q per scavo/riemersione, E per volo/atterraggio. Touch: pad sinistro per muovere, destro per mirare e attaccare, pulsanti Attacco, Scava/emerge, Vola/atterra e Ricomincia.

## Collaudo automatico

Requisiti già disponibili nell'ambiente di collaudo: Node.js, Python 3, Playwright Python e Chromium supportato. Non installare o acquistare servizi senza mandato. Da checkout completo e pulito, sostituire FULL_SHA con l'hash del candidato verificato:

```sh
node --test arena/engine.test.mjs
python3 -B arena/tools/test_gate_p5.py
python3 -B arena/tools/gate_p5.py --expect-sha FULL_SHA
```

Il gate scrive report e screenshot fuori dal checkout. Conservare SHA, output e risultati effettivi. Un PASS automatizzato non certifica il gioco umano, il telefono fisico, Safari/iOS, né autorizza il merge o la pubblicazione. Il [registro tecnico HANDOFF](HANDOFF.md) è la fonte per prenotazioni, risultati e limiti correnti; [AGENTS.md](AGENTS.md) è il protocollo obbligatorio.

## Stato

Riferimento al checkpoint Vera del 9 dicembre 2026 12:37, codice 170929ca1aa0b5a3ac0794ac037ab491fed2ddc3: P1, P3, P4, P5 e successive correzioni integrate, incluso il HUD anti-sovrapposizione locator/barre PV. Vera registra 193/193 test Node, 11/11 fasi del gate e 46/46 controlli Chromium; sono risultati automatici sullo SHA indicato, non prova fisica. Rimangono rilievi grafici su testa e linea di mira. Il protocollo dispositivo da 16 casi è ora integrato, ma NON ESEGUITO su telefono fisico; Safari/iOS e playtest umano restano aperti. Il candidato hardening gate NODE_OPTIONS 4713a75 resta da integrare previa verifica: consultare HANDOFF. Multiplayer, roster completo, squadre e progressione non ancora realizzati. Non anticipare il bilanciamento prima dei gate e delle correzioni pendenti. Volo e scavo definitivi dipenderanno dalle mosse specifiche della forma di ciascun lottatore, non dalle abilità dimostrative del prototipo. Per fonti e lezioni documentali, vedere [benchmark](docs/benchmark.md).
