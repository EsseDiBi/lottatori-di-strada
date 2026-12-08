# BUDDY — asset e specifiche di generazione

Generazione con lo strumento integrato imagegen, senza API o CLI esterne. Gli atlanti originali e la tavola approvata sono conservati in questa cartella; i PNG utilizzati dal gioco sono in `img/buddy/`.

## Riferimento approvato

`guardie-approvate.png`: BUDDY base, compatto e molto muscoloso, maglia da rugby rossa/blu a righe orizzontali, shorts bianchi, barba folta. Evoluto: stessa identità dorata, occhi chiusi, meditazione a gambe incrociate. La statura definitiva è un filo inferiore a Max, non quella apparente della tavola di presentazione.

## Prompt delle pose

Specifica comune: sprite arcade 2D in pixel art, contorni quasi neri, ombre nette a pochi valori, sfondo realmente trasparente, nessuna scritta, niente effetti inglobati nel corpo, scala della testa costante. Atlante con 5 colonne e 3 righe, figure separate e intere, prevalentemente rivolte a destra.

Ordine delle celle: guardia, pugno, calcio, pugno basso accovacciato, sgambetto; attacco aereo, montante, presa, parata, incassato; KO, vittoria, distanza, speciale, super.

- `base-atlas.png`: copiare identità e abbigliamento della guardia base approvata; corporatura corta, larga e muscolosa. Guardia con ginocchia flesse e mani aperte, pugni e calci esplosivi, presa da rugby, speciale in placcaggio, super in calcio della palla. Birra e pallone sono asset distinti.
- `gold-atlas.png`: stessa identità interamente dorata; occhi sempre chiusi, espressione serena, gambe in loto anche durante i colpi salvo estensione di un piede per calcio/sgambetto; attacchi con palmi e mudra. KO coricato sul fianco a occhi chiusi. Niente alone nello sprite, per non alterare la scala del corpo.

## Prompt degli effetti

`fx-atlas.png`: atlante trasparente 4 colonne e 2 righe con asset disegnati separati: pallone da rugby, boccale di birra con schiuma, ruota del Dharma a otto raggi, pianta gigante di loto; impatto, aura meditativa, scia di velocità, radici con terra per la sepoltura. Stesso stile arcade con contorni scuri e ombre a masse.

Loto singolo: pianta intera con grande fiore rosa e oro, steli curvi verde/oro, foglie e radici; ampio margine trasparente su tutti i lati, nessun petalo tagliato. Il motore ne anima crescita e composizione.

## Estrazione

`tools/buddy-cut-atlas.cjs` esegue soltanto estrazione, ridimensionamento nearest-neighbor e pulizia dell'alpha invisibile. Le pose basse e il KO conservano il rapporto di scala della guardia. Gli ancoraggi specifici mantengono il busto stabile nei calci e nelle estensioni. Gli atlanti e i contatti sono prove di lavorazione, non sprite da caricare durante la partita.
