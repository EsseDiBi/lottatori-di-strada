# ER MATRICOLA — correzione post-rilascio R3

File interessati: index.html, img/ermatricola.js e 20 nuove PNG originali (12 pose evolute + 8 FX); ritratti esistenti e mosse/danni non modificati. Lo snapshot candidato R3 su cui si applica il delta ha SHA-256 index `4047fb70cb93246594ae5fa21305c461af821b6c11306cdbce3ec2fd3bbcd212`; modulo R3 `4e9b5e84f2b95b528857ada2edab7a25f691259deabdfd1593bbaa8b65c1d347`.

## Quattro correzioni

1. **Frase CIUCCIAME LO SCROTO esclusivamente grafica:** resta il fumetto raster originale durante la super base; eliminato ogni trigger vocale, e aggiunto filtro centralizzato a ogni chiamata TTS ER, anche se la stringa ha maiuscole, spaziatura o punteggiatura differente. Altre battute e suoni esistenti invariati. Nessun nuovo file audio. Il fumetto nuovo sostituisce quello precedente anziché sovrapporsi.
2. **Statura appena inferiore a Max:** riferimento anatomico fronte→suola Max ≈171 px, ER ≈167 px in entrambe le forme. La cresta dorata dell'evoluzione si eleva oltre il corpo e non ne altera l'altezza anatomica. Scala precedente .99 compensata con nuovi fattori .925/1.09; `baseSize=.95` (Max .98) perché Sala Trofei usa size direttamente. Scala produttiva effettiva = (.99/.95) × (.925/1.09), mantenendo equivalenti i rapporti desiderati. Hitbox invariata 56×186; nessuna modifica alle statistiche di combattimento. Ritratto non ingrandito, full-body di selezione e match condividono renderer.
3. **Solo grafica raster attribuibile a ER:** renderer corpo dedicato con disegno di PNG originali, niente gradiente di super comune, velo procedurale superFreeze, stelle stordimento, cicatrici procedural, scintille/parata/polvere comuni per ER, fumetti Canvas, contatore combo floating. Sostituiti con sette FX raster distinti (polvere, parate, stelle, burst) più ombra raster; conservati luce e nuvola della Blasfemia storica già disegnata e gli effetti degli altri personaggi. HUD/nome e testo informativo comune restano semantici, non sono nuove illustrazioni di ER.
4. **Forma evoluta isolata:** pack autonomo senza ereditarietà della forma base, controllo guardia e percorso sprite; renderer rifiuta pack incoerenti e sceglie solo pose evolute, anche durante attacchi, stordimento, KO, parata, rialzo, camminata e transizioni. Aggiunte 12 pose distinte per eliminare alias/fallback (pugno2, calcio2, lancio2, stordito2, vittoria2, aterra, rovescio, colpitobasso, caricalancio, caricaspeciale, super2, rialzo2). Le condizioni di perdita **effettiva** evoluzione (regole generali già in gioco) rimangono valide: solo dopo `formeDown` si torna al professore.

Verifiche locali: 48 riferimenti base e 48 evoluti esistenti; 41/45 file distinti rispettivamente inclusi i ritratti, nessun percorso base nel pack evoluto. 44 pose evolute complessive e 20 FX; 114 PNG nella cartella ER, 115 con tavola finale separata. Sintassi 8 script inline e modulo verificata Node.

Candidato congelato: hotfix VM 47/47 regressioni mirate e smoke VM 51/51, entrambi sullo SHA index finale 2830af6e; fatal null. QA visivo sullo stesso candidato: nessun nuovo asset mancante. Test di installazione su telefono fisico non eseguito. Nessuna pubblicazione avviata dall’agente sviluppo.

Freeze finale index SHA-256 `2830af6e8c7e8860c12043fcf1b64ff480c6917736053965fbf4be311176e4c1`; modulo `9f2ef0e86d0464df1e13a6f95027f6473a6c2031232b76ff6fe36b38545549be`.

# QA indipendente — correzioni ER MATRICOLA

Candidato conclusivo: SHA-256 index.html `2830af6e8c7e8860c12043fcf1b64ff480c6917736053965fbf4be311176e4c1`, modulo `9f2ef0e86d0464df1e13a6f95027f6473a6c2031232b76ff6fe36b38545549be`.

## Esito

- 47/47 regressioni mirate superate con VM Node + Canvas nativa, 51/51 smoke funzionali superati sullo stesso sorgente.
- 10 render reali della pipeline Canvas, 2 direzioni: guardie base/evo, rabbia base, entrambe le super. Zero asset ER mancanti. Tavola `visual02/qa-contact.png`; dati di rendering `visual02/vm-visual.json`.
- Il baseline riproduceva i problemi: frase scroto inoltrata al TTS, scala anatomica base/evo circa 133 px rispetto ai 171 px di Max, otto chiavi pose evolute ereditate dalla base, comprovato riuso base nelle animazioni di pugno/calcio/proiettile, gradiente radiale nella super.

## Riscontro mirato

| Requisito | Risultato |
| --- | --- |
| TTS | Entrambi i lati: CODDISSE!, 'CCI TUA!, CIUCCIAME LE PALLE!; nessuna richiesta o emissione TTS contenente scroto. La frase della super base resta nel relativo asset raster. |
| Gerarchia statura | Max 171,07; ER base 167,00; ER evo 167,06 px del mondo (distanza fronte/suola; capelli esclusi); circa -2,38% sul riferimento; i capelli evo superano la quota naturale. |
| Hurtbox guardia | 56×186 world px per entrambi, entrambe le direzioni, forme base ed evoluta. |
| Pose isolate | 48 chiavi base e 48 evolute (45 PNG evo distinti), nessuna ereditarietà base; 40 casi attacco, 362 frame/caso = 14.480 acquisizioni, 192 stati/transizioni, tutti raster coerenti con livello. |
| Copertura | pugno, calcio, pugno basso, spazzata, attacco aereo, proiezione, rialzo, proiettile, speciale e super, in ambedue forme e direzioni; KO/hit/dizzy/guardia/salto/atterraggio e trasformazione, ritorno/recovery. |
| Disegno | Le tracce del test non mostrano primitive Canvas nel body ER, né per proiettili originati da ER; nessuna scritta/FX procedurale nel perimetro strumentato, niente gradiente radiale di super ER. Conferma visuale di capelli infuocati, busto sul lato opposto, aura, sfera oro-azzurro e dialoghi raster. |

## Riproduzione e limiti

`QA_HOTFIX=1 QA_OUT=collaudo/hotfix/candidate02 node collaudo/hotfix/er-matricola-hotfix-vm.cjs`

`QA_OUT=collaudo/hotfix/smoke02 node collaudo/hotfix/er-matricola-hotfix-vm.cjs`

`QA_VISUAL=1 QA_OUT=collaudo/hotfix/visual02 node collaudo/hotfix/er-matricola-hotfix-vm.cjs`

Browser Playwright dedicato: `er-matricola-hotfix-browser.cjs` (per il checkout integrale CI). I risultati VM non rappresentano una verifica su telefono fisico, confermano le chiamate TTS (simulazione dell'interfaccia, non qualità audio), e l'ambiente locale include solo un sottoinsieme degli asset storici: 913 risorse legacy assenti e `pose-ko.js` genera un errore per una limitazione DOM dello stub, senza asset ER mancanti. Il collaudo browser integrale deve confermare separatamente. Nessuna modifica al gioco, manifest o repository da parte dell'auditor.

## Verifica CI integrale prima del rilascio

Ramo `doc/er-matricola-correzioni`, candidato `0f0e7bc69031dce0f290c4dadb116ba132571f32`: [workflow QA](https://github.com/EsseDiBi/lottatori-di-strada/actions/runs/50488347418) completato con successo. Manifest offline 1385 voci; bootstrap Android 16/16; Chromium integrale 103/103, nessuna risorsa assente; 9 controlli PWA/mobile/salvataggi/assenza errori superati. Il test locale VM usa risorse parziali e il test CI verifica l'intero repository. Nessun telefono fisico utilizzato. Prova privata aggiornata. Promozione su main solo dopo CI; verifiche distributive Pages e APK nei workflow successivi.
