# Lottatori di Strada Arena Due Turbo Plus

Prototipo sperimentale offline 1v1, Moto Moto contro Il Pro (CPU), visuale top-down, mira indipendente a 360°, joystick separati su touch, volo e scavo dimostrativi, terreno a celle distruttibili. Grafica e valori di combattimento provvisori; non sono le mosse definitive dei personaggi. Non è il gioco originale su main.

## Avvio locale

Dalla radice del repository, con un checkout del candidato da verificare:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Aprire http://127.0.0.1:8000/arena/ nel browser. Nessuna compilazione necessaria. Chiudere il server con Ctrl+C. Per una prova su un telefono fisico, usare esclusivamente la rete privata autorizzata e seguire [il protocollo dispositivo](docs/device-playtest.md). Non pubblicare né aprire porte verso Internet.

Desktop: WASD/frecce per muovere, mouse per mirare, clic/spazio per attaccare, Q per scavo/riemersione, E per volo/atterraggio. Touch: pad sinistro per muovere, destro per mirare e attaccare, pulsanti Attacco, Scava/emerge, Vola/atterra e Ricomincia.

## Collaudo automatico

Requisiti già disponibili nell'ambiente di collaudo: Node.js, Python 3, Playwright Python e Chromium supportato. Non installare o acquistare servizi senza mandato. Da checkout completo e pulito, sostituire FULL_SHA con l'hash del candidato verificato:

```sh
node --test arena/engine.test.mjs
python3 arena/tools/test_gate_p5.py
python3 arena/tools/gate_p5.py --expect-sha FULL_SHA
```

Il gate scrive report e screenshot fuori dal checkout. Conservare SHA, output e risultati effettivi. Un PASS automatizzato non certifica il gioco umano, il telefono fisico, Safari/iOS, né autorizza il merge o la pubblicazione. Il [registro tecnico HANDOFF](HANDOFF.md) è la fonte per prenotazioni, risultati e limiti correnti; [AGENTS.md](AGENTS.md) è il protocollo obbligatorio.

## Stato

P1, P3 e P4 integrati; P5 integrato da Vera il 7 dicembre 2026 con gate automatico 10/10. P5-FIX, P5-TEST e P4-CANCEL-REV rimangono candidati da rivedere e integrare separatamente. La prova su telefono fisico e il playtest umano restano aperti. Multiplayer, roster completo, squadre e progressione non ancora realizzati. Non anticipare il bilanciamento prima della verifica delle correzioni P5. Per fonti e lezioni documentali, vedere [benchmark](docs/benchmark.md).
