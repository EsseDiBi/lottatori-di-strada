# ER MATRICOLA — R5, candidato effetti e rabbia

**Freeze:** `index.html` SHA-256 `934328dc6f03a3969fcec0ae4ad98403bc7c3db37e9536e7197498d05dd74f99`; `img/ermatricola.js` SHA-256 `2c71e603e646339b8af441e717af6cfa4d44c98fe162de921b6afe17cb57637f`. 24 nuovi PNG raster, distinti e originali. Modulo richiesto con query `v=3` per cache busting.

## Interventi
- Sfera finale evoluta: carica a due fotogrammi, burst di carica crescente, due cel della sfera gialla/azzurra con scia direzionale, due cel di esplosione. Diametro VISIVO 270→320 nominale; la fisica conserva il raggio originale 44→91. Il contatto genera otto frame residui della sfera con `noHit` e `hitVisual`, e una esplosione raster 320×320 di 28 frame; nessun secondo danno. Il proiettile visivo non blocca un nuovo lancio. La parata conserva la parata raster. Il tipo di FX registra la forma al momento del lancio, non dipende da cambi di forma successivi. La ricezione di normali colpi pesanti non usa l'effetto di super.
- Forma base: trattato in rotazione + scia con pagine, procedura d'infrazione con segni giuridici, montante di Lussemburgo con salita verticale, due onde di arringa. Base ed evoluta: per pugno, pugno basso, calcio, sgambetto, attacco aereo, presa, montante, lancio, speciale e super, effetti raster anche sul mancato colpo, anticipazioni e pose di recupero distinte. Evoluta: impulso azzurro e accelerazione con scia, montante e colpi con FX energetici. Conservata la guardia a braccia incrociate e il pack evoluto senza fallback base. Nessun disegno procedurale di personaggio/effetti aggiunto.
- Rabbia: 40 landmark nativi verificati per la corona dei capelli, con x/y/larghezza; 4 raster della fiamma ciclici, composizione dietro il corpo con mirroring coerente e overlap sul capo. Rialzo ora incluso; caricalancio ha corona più larga per evitare eccessiva occlusione dal libro. Guardia in rabbia conserva la posa illustrata con fiamme integrate e sguardo irato, deliberatamente senza una seconda corona sovrapposta. KO, caduto a terra, vittoria/sconfitta senza aggiunta di fiamma. Comportamento persistente (come Gianconi) dopo cinque colpi ricevuti in sequenza, massimo gap 180 frame pre-attivazione; una sola frase al trigger. Reset all'evoluzione/ritorno di forma/KO e nuova attivazione dopo reset. La frase «CIUCCIAME LO SCROTO» resta solo fumetto.
- Statistica, altezza anatomica, hitbox, curve danni, modificatori RIQ e dati salvataggi non modificati. Timing startup/active/recovery di ogni attacco invariati; nuovo alternarsi delle pose puramente visuale. Nessuna riscrittura di dati persistenti.

## Test
- `node --check img/ermatricola.js` PASS.
- `sviluppo/r5/check-collision.cjs` PASS 76 confronti R4→R5: entrambi lati, distanze 120/330/610/1400, block/miss/hit, libro/energia/sfera, medesimo frame di collisione e parametri di `hit`, otto frame non collidenti dopo impatto, identiche configurazioni temporali di tutti dieci attacchi, reset e riattivazione della rabbia senza spam vocale.
- QA indipendente VM/Canvas: R5 90/90, hotfix precedente 47/47, smoke 51/51. Report in `collaudo/r5/final`, `collaudo/r5/regression`, `collaudo/r5/smoke`. Le prove visuali catturano entrambi orientamenti, vicino e lontano; carica, sfera, volo e impatto; tutte mosse con e senza hit, capelli ancorati su pose in movimento e rialzo. Sfera effettiva alpha (interim visuale): lancio 258 px, volo 310 px, carica 180 px, burst 302 px; danno rilevato 38.2104 invariato. Idle rabbia e flight screenshot visionati, risultato coerente.
- Limite del test locale: engine ricostruito parziale con asset storici non scaricati e stub preesistente del modulo `pose-ko.js`; non è una prova APK su telefono fisico, né una nuova verifica di bilanciamento statistico complessivo. Il coordinatore ha in carico build completa, manifest, CI e pubblicazione. Non modificato Git remoto da parte dello sviluppo.

# QA indipendente R5 — ER MATRICOLA

Baseline v1.271 SHA-256 index `2830af6e8c7e8860c12043fcf1b64ff480c6917736053965fbf4be311176e4c1`. Candidato freeze: index `934328dc6f03a3969fcec0ae4ad98403bc7c3db37e9536e7197498d05dd74f99`, modulo `2c71e603e646339b8af441e717af6cfa4d44c98fe162de921b6afe17cb57637f`.

## Esito, perimetro e prove

- **90/90** R5: 8 super (vicino/lontano, parata e miss; due lati), 2 suite fiamme (due lati), 80 prove delle 10 mosse, 2 forme, 2 lati, con e senza contatto.
- **47/47** regressioni hotfix precedenti: rigore pose evo, statura, TTS scroto mai pronunciato (mock Web Speech), assenza primitive procedurali attribuibili a ER nelle funzioni osservate, 14.480 acquisizioni frame attacco e 192 stati/transizioni.
- **51/51** smoke funzionale: selezione dati, danni, finali, evoluzione/regressione, rabbia. Confronto 88 scenari di danno numerico tra baseline e R5: differenza massima 0. Nessun cambiamento numerico nel campione.
- 44 screenshot Canvas di combattimento finali, più tavola riepilogativa `final/qa-contact.png`. Comparativa `comparativo-r5.png` (baseline e R5), osservata visivamente, fiamme aderenti alla capigliatura, effetti più evidenti (scie, montante di fogli, speciale, proiettili, super).
- 0 risorse ER mancanti nel candidato locale.

## Sfera evoluta, misure in world-pixel effettivi

Misurazione del bounding box alpha >24/255, trasformazione affine di `drawImage` osservata a runtime; dimensione non ricavata dal box nominale o dall'hitbox. Diametro riportato = min(larghezza,altezza) visibile del core, oppure unione core+scia (stessa quota verticale). Arena 960×540, ER 167,06 px anatomico.

| Misura | v1.271 | R5 |
|---|---:|---:|
| Diametro visivo al lancio | 104,03 | 258,39 (1,55× statura) |
| Diametro visivo picco, 560 px distanza | 200,35 | 310,19 (1,86× statura; 57,4% arena H) |
| Caricamento, picco | 124,53 | 180,09 |
| Impatto, picco | 178,00 | 301,81 |
| Durata visiva impatto, compreso hitstop | 30 tick | 36 tick; 28 se parato |
| Immagini impatto distinte | 1 | 2 |
| Sfera visibile dopo collisione ravvicinata (120 px) | 0 tick | 16 tick incl. hitstop (8 guardia) |
| Danno singolo su bersaglio fermo | 38,2104 | 38,2104 |
| Danno su parata o miss | 0 | 0 |

Il core effettivo è 273×258 al lancio e 320×310 al picco. Sfera e scia insieme raggiungono 531×310 quando interamente in arena; vicino alla parete la scia è parzialmente ritagliata, coerentemente con il mondo di gioco. Confermato che impatto e residuo non provocano danni ripetuti. Due lati speculari.

## Altre mosse

Tutte 80 prove con almeno un effetto durante fase attiva, anche a vuoto, medesima mossa ottenuta e rientro allo stato recuperato. In baseline circa otto mosse su venti avevano effetto attivo distinguibile. Dato indicativo: asset generico montante evo contato separatamente dalla collisione.

Dimensioni alpha R5: base montante 170×197,5, evo montante 170×215,3; base speciale 220×120,7, evo 292×136,2; normali proiettili 91 (libro) e 103 px (energia), oltre alle scie. Le altezze di alcuni effetti sono inferiori ai riquadri nominali perché si preservano aspect ratio e trasparenza, ma il confronto visivo mostra aumento netto.

## Rabbia/fiamme

Trigger al quinto colpo reale in sequenza, gap >180 frame prima del trigger interrompe sequenza; persistenza per 900 tick, reset in evoluzione e KO, nuovo trigger dopo ritorno a base. Guarda rabbiosa con fuoco incorporato nel disegno, overlay presente negli stati attivi, parate, camminate, crouch, salto, colpito, stordito e rialzo. KO e immobilità a terra/sconfitta senza fiamme per scelta confermata. 916 campioni frame attacchi in rabbia (458 per lato): 0 fiamme mancanti/centro disallineato, 4 PNG animazione distinti in ciascun tipo. Validazione su 40 crown landmarks indipendenti, coordinate world effettive e direzione speculare.

## Riproduzione e limitazioni

Script browser `er-matricola-r5-browser.cjs`, SHA-256 `235640922eb5e5cb60ce3e75dd92804c98bb8a93eac10eefe2b2770f2b60ecdc` (103 prove passate in precedenza più 90 specifiche); esecuzione prevista in CI con checkout intero. Script VM `er-matricola-r5-vm.cjs` con `QA_R5=1`, `QA_HOTFIX=1` oppure modalità funzionale standard. Risultati `final/vm-smoke.json`, `regression/vm-smoke.json`, `smoke/vm-smoke.json`. Localmente OS/headless browser non disponibile; i risultati derivano da vero codice motore con stub DOM e Canvas NAPI, non telefono reale. 913 risorse legacy non nel checkout parziale, un errore stub DOM in pose-ko storico; nessun file del nuovo personaggio assente. I risultati TTS verificano argomenti e chiamate (non ascolto audio). Il passaggio browser e le prove mobile/PWA devono essere confermate dalla CI; non sono attribuite a questa VM. Nessuna modifica gioco/remoto da parte QA.

# R5 — upgrade asset ER MATRICOLA v1.271

24 PNG FX originali creati ex novo tramite ImageGen. Tre atlanti sorgente mantenuti immutati:
 - Super: generated_images/exec-b4b73140-45d3-47ef-b4f1-3f41b1f5677e.png
 - Diritto: generated_images/exec-a267690e-5c77-43d2-aa76-229a4d416597.png
 - Corona/scie dorate: generated_images/exec-77ea95b2-f211-493d-a814-2482ae7f9aaf.png

Ritagli, alpha magenta-key, riduzione nearest-neighbor. Nessuna grafica disegnata in codice. Tutti i PNG hanno alpha con estremi 0 e 255. Sfere centrali opache: percentuale del disco centrale (raggio 70% asse immagine) coperta da alpha >0: evo_super_sfera1: 99.96%, evo_super_sfera2: 99.86%.

QA visivo: QA-fx-1.png, QA-fx-2.png, QA-fx-3.png. Il nuovo scudo/palla mantiene trama di plasma in ogni fase; l’impatto1 è pieno e l’impatto2 è anello in dissoluzione. Fasi di carica/lancio/volo/impatto dovranno essere collegate da sviluppo.

Fiamme 4 fotogrammi coerenti 68×50, baseline comune, corona concava. La mappa hair-anchors.json (37 pose, x midpoint e y crown) è verificata con landmark e composite QA-fiamme.png; render attorno a w43/h32 nativo, bottom hy+11, dietro body. Caricalancio può usare w58/h43 perché libro copre parte corona. Pose KO/aterra, rabbia con fiamme integrate e win si possono escludere. Nessuna modifica JS/index/modulo.

## SHA-256 finali e dimensioni

| File (relativo a sviluppo/engine/img/ermatricola/fx/) | Dimensioni | SHA-256 |
|---|---:|---|
| evo_super_carica1.png | 113×110 | 1c6df8a0baf5379e52b0eed4dae7d8531f9f7689ce02dbe57efe0f414cc5d12c |
| evo_super_carica2.png | 212×198 | 5f92bc2e2ec1516f9ba53b5acde6e976ba6171186b9d2818a79d2317e19915d4 |
| evo_super_sfera1.png | 303×287 | c9118ce94ca6bc5a3f89d17f819f9673d36dc32595d6eea38551613ed1125f36 |
| evo_super_sfera2.png | 261×253 | 58e8a15f7d2c3568f7c8b743c9488df6534d158207fb6f9b171948d3c5289ff1 |
| evo_super_scia.png | 272×185 | 60d6671088931dad993c388690c302bc62cb5839389aab370b0cb9026ee629b0 |
| evo_super_impatto1.png | 281×257 | a757dce9487491d304162b789baaf49390e33e55861ec89f6d94c3ec4ddc0f49 |
| evo_super_impatto2.png | 288×258 | bfd6cc7b42720bdefeb82f9f96fd180a9a22cc3fd9c4a1cd3b0b8392c4d5352b |
| evo_impulso.png | 120×51 | dc672274eaf953b150c98535007809146e528e5b126510c2293f259255caed0c |
| giuridico_trattato.png | 183×100 | 44b19cc0d32c839f1c89449fd8d3ce6985103389508ca636472b25e26419cefc |
| giuridico_infrazione.png | 215×118 | dc2ae6903cb680aff753abd4162efc5cf75d7bdf81b2f38eef8ae8261984711c |
| giuridico_montante.png | 173×201 | de28479c11a9cb7cd33028db009a8972282b4861dc9c8e072661aa3d00aca3f4 |
| giuridico_impatto.png | 163×119 | 7684c038a33c5b49dd9a19dce1e790de65a69bde810be611e855c13952512356 |
| urlo_onda2.png | 173×134 | be8ade2ebd10b2affd099128f7623f4183088247ecdd64d198809ac90e8ed948 |
| scia_pugno.png | 171×45 | 5097fb09a80114717f0c1e7fb3ef870b295e75225aa403f3d9f3b01e994f7190 |
| scia_calcio.png | 169×123 | 8f64d7d066cd57262a2e22e0473fde70d4c404c9dc7e9197707ebeb7f532d55a |
| scia_sgambetto.png | 170×36 | 72b352174387022e975b2d45a4c37e8fb967b8cfca137eb72bcc8e7b1ebfc46c |
| capelli_fuoco1.png | 68×50 | 760ef5de6000416bbddbd7ab0b73312f7ce788a47d4fbbac873448bde81e410f |
| capelli_fuoco2.png | 68×50 | 3ce454b6bf111c40698965c3479daa12f677136d4772df3a2badc8973ffc3b6f |
| capelli_fuoco3.png | 68×50 | 1c8597d36a4d0a8733c544cf99448bf73fe3b5b120b328ca4ffae862fff17bd7 |
| capelli_fuoco4.png | 68×50 | eef4f6cdd906d6e81315d6782a629058a6426bc6be8e6864051b4ed60d59476a |
| evo_scattoscia.png | 193×90 | eec7e4c04457cbffcfb23d3f870ef09280e1c19113ce0a7201e9da04c9d4bfaa |
| evo_montante.png | 154×195 | dc7d1e3e5357fc89eee3c983c48910baed078feadf328fb75f4658581d4ce1d1 |
| evo_scia_pugno.png | 168×44 | 9a77ac19a6cad955aadfde61a6921cd80686b3543efde1332bdb9da2097a4001 |
| evo_scia_calcio.png | 183×152 | 385b0d8316c399123c7ded7cae1c59dc081ca38b66973744d0b2f2b6b4e9bece |

## Verifica CI integrale prima del rilascio

Ramo `doc/er-matricola-impatto`, candidato `b301762047cf8de5aa2f1b68c757d57e276ffc21`: [workflow QA](https://github.com/EsseDiBi/lottatori-di-strada/actions/runs/50521995896) completato con successo. Manifest offline 1409 voci; bootstrap Android 16/16; Chromium integrale 193/193, nessuna risorsa assente; 9 controlli PWA/mobile/salvataggi/assenza errori superati. Il test locale VM usa risorse parziali e il test CI verifica l'intero repository. Nessun telefono fisico utilizzato. Schermata effettiva del motore: [super evoluta](ermatricola-r5-super.png). Promozione su main solo dopo CI; verifiche distributive Pages e APK nei workflow successivi.
