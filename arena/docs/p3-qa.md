# P3-QA — stress renderer e regressioni visive
Data: 6 dicembre 2026, ChatGPT (autocontrollo). Base P3-GFX 83dc3f1b549ea2965a8754def191db37bf9d40bb. Nessuna modifica al candidato o al motore.

## Riproduzione
`node --test arena/engine.test.mjs arena/render.test.mjs`: 33/33 PASS (24 motore e 9 render).
`node arena/tools/qa_render.mjs`: exit 1 intenzionale per tre diagnostiche visive aperte. Node 22.16.0.
Hash Git dei file locali uguali ai blob remoti: engine 3fdcc592deac9fe3117c0499a9ef612a3fd6d92a, engine.test fffec018f97b2b728dbf040ce87d992e6900bb5b, render aeb8bae2da9e0503288c2988ddae3f4e26890690, render.test d48a12d0f39385cdc31fba8d6cef68d70403e003, qa_render f045aaf6a8f7d1caa4c57134c94a7682b34f4ee5.

16.000 casi sintetici (2 personaggi × 5 X × 5 Y × 5 quote × 32 direzioni × 2 cooldown); 344.040 comandi registrati per una passata. Ogni caso ripetuto a parità di stato: coordinate finite, raggi non negativi, determinismo e immutabilità PASS. Il contesto registra comandi Canvas, non produce un frame browser. La griglia sovracampiona i bordi: i conteggi non sono frequenze di difetti in partita.

## Risultati da correggere o valutare
- P3-QA-01: 2.024 casi con segmento di mira totalmente esterno al viewport, anche considerando mezzo spessore (80 a terra, 1.784 in volo, 160 sottoterra). A x=18, ax=-1 il segmento va da (-1,240) a (-10,240); a y=462, ay=1 da (180,481) a (180,490). Entrambi entro i limiti legali del motore per la posizione del lottatore. Proporre indicatore direzionale visibile e non ambiguo ancorato al bordo o a un marker, senza alterare la mira del motore.
- P3-QA-02: a parità di coordinate, salute, direzione e tempo, la traccia di Moto Moto e Il Pro sottoterra è esattamente identica. Proporre colore/segno di squadra sul cumulo, preservando silhouette nascosta; verificare riconoscibilità quando i due sono vicini.
- P3-QA-03: stato sintetico con entrambi a (400,18), z=65 e PV diversi: i due rettangoli di sfondo delle barre PV coincidono, la seconda barra sovrascrive la prima; anche i localizzatori condividono la posizione. Non è stato misurato quanto spesso accada in una partita. Il motore non impone separazione tra i due lottatori in aria. Proporre overlay HUD disambiguato e indicatori distinti in caso di collisione. Non modificare collisioni o bilanciamento per risolvere un problema puramente grafico.
Il diagnostico corrente cerca il segmento bianco e i rettangoli PV del candidato; aggiornare le asserzioni quando cambierà la rappresentazione, mantenendo la proprietà di visibilità e riconoscibilità.

## Gate
Tentata navigazione Chromium headless/Playwright su pagina locale minima con i moduli esatti engine/render: ERR_BLOCKED_BY_ADMINISTRATOR prima del caricamento. Nessuna prova browser effettuata e nessun aggiramento. Nessun telefono fisico, nessuna prova di gameplay umano, nessun nuovo playtest di riferimento. Touch e QA bot/touch non rieseguiti in questo pacchetto grafico isolato; risultati precedenti restano storici.
Vera/revisore: riprodurre lo script, verificare i casi limite in canvas reale, correggere sul proprio ramo P3-INT o in un pacchetto coordinato, rifare tutti i test e smoke browser/layout. Aggiungere prove su bordo, cumulo distinguibile e indicatori coincidenti; ottenere screenshot desktop e mobile. P3 resta aperto; P5 non avviato. Nessuna pubblicazione, nessuna spesa, main intatto.
