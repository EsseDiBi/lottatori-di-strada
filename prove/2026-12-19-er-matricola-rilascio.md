# ER MATRICOLA — nota di rilascio, 19.12.2026

**Candidato verificato R3:** 55e4217e8c07cbbc85324c55d2e031deda972ec6. Base main precedente: 52a3741745e223b875cddc9b4d20688e35fc6008.

## Contenuto
- Nuovo lottatore giocabile, 2 forme, 72 pose originali, 12 effetti raster, ritratti, quattro scritte illustrate, tre vignette, arena universitaria Viterbo; tavola R3 composta da vignette per Sala dei trofei.
- Altezza anatomica di Gianconi, identica hitbox a parità di stato; forma base docente, rabbia dopo colpi consecutivi, super verbale con assist di Marouges; forma dorata originale con armatura blu/bianca, braccia incrociate, biondo, aura e sfera giallo-azzurra.
- Roster, mappa di casa, storia e trofei; nessuna modifica alle chiavi di salvataggio, migrazione additiva del roster.
- Manifest offline rigenerato; 1365 risorse nel manifesto verificato in CI. Nuovi asset in img/ermatricola/, modulo img/ermatricola.js e fumetto img/finali/ermatricola.png.

## Test e taratura
- Collaudo indipendente VM 51/51 (40 casi di attacco sui due lati e sulle due forme), 98/98 riferimenti alle pose decodificati; 10 schermate canvas.
- 384 combattimenti simulati, 6 avversari e 4 difficoltà senza timeout o errori. Score base/evoluta: Facile 43,75/43,75%; Normale 43,75/41,67%; Difficile 50/51,04%; Difficilissimo 41,67/43,75%. Campione indicativo, non prova del roster completo.
- R2 CI Chromium e PWA offline OK. R3 CI https://github.com/EsseDiBi/lottatori-di-strada/actions/runs/50484977599 — 56/56 motore Chromium e 10/10 PWA mobile emulato (844×390, touch), zero errori e zero risorse mancanti nel test motore. Selezione, migrazione profilo storico sintetico, ricaricamento senza rete, Sala trofei e fumetto sbloccato da fixture verificati.
- Aggiunta al workflow APK una verifica di integrità, firma, HTML/asset ER identici e controllo byte-per-byte dell'APK scaricato dalla release Android.

## Limiti
- Non provati su telefono fisico, partita online completa o intera campagna Arcade; test trofei con stato di vittoria sintetico. Sintesi vocale browser non ascoltata su dispositivo.
- La build e la pubblicazione finale dei due canali sono da verificare nei rispettivi job successivi al commit di rilascio.
- Il salvataggio esistente nella stessa origine WebView è conservato; il passaggio già esistente tra origine locale dell'APK e sito remoto può mostrare progressi diversi, non sincronizzati fra origini. Non disinstallare l'app per aggiornare.
