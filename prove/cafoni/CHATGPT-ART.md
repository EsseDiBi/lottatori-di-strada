# CAFONI — tavole illustrate con ChatGPT

- Le tavole nuove di movimento, fulmini e aura del montante, impatti delle mosse, palla ovale in caduta e lupa DAJE sono disegni generati con ChatGPT. Nel gioco sono 30 fotogrammi/effetti raster in `img/cafoni/chatgpt/`, ritagliati, ancorati a terra ove necessario, ridotti e salvati in WebP lossless. Le illustrazioni di guardia approvate non cambiano.
- Titoli illustrati: Meteorite Romano, DAJE! e Spallata del Raccordo. Le otto battute e le due targhe CAFONI/CAFONI (CPU) in partita sono PNG disegnati con ChatGPT, non caratteri generati dal Canvas. Le etichette semantiche di accessibilità, il contesto dell'interfaccia e le backstory restano testo.
- Il motore seleziona e compone tavole e fotogrammi. Il montante usa le sequenze di preparazione, impatto e recupero per entrambi i costumi. Non modificare collisioni, tempistiche o danni a titolo di modifica grafica.
- Il ritaglio comune della selezione usa punti sui disegni originali: coordinate occhi a livello comune e scala della testa uniforme. Quando cambia una guardia, misurare da capo i punti anziché applicare coordinate di un disegno diverso.

## Seconda revisione: somiglianza e animazioni

Le due guardie, i ritratti e il set di pose di entrambe le forme sono stati ridisegnati con ChatGPT usando le foto di riferimento autorizzate. Le foto restano private e non fanno parte del repository. Nella forma iniziale di tifoso: volto scoperto, senza cappellino né occhiali. I tre fotogrammi del montante usano le nuove pose, agganciate al punto di appoggio. Non applicare al volto il filtro di quantizzazione né le cicatrici disegnate dal motore.

Sono illustrati anche l'aura e le stelle, il cartello del Colosseo, le didascalie dell'introduzione e il finale a tre vignette. I colori e gli effetti originali sono negli asset. I testi di interfaccia e i controlli comuni non sono disegni di CAFONI.

Il service worker verifica i byte aggiornati prima di adottare una release e riutilizza le risorse immutate per riferimento, senza ricopiare un intero gioco. Una risorsa corrotta non rende disponibile un pacchetto parziale; il gioco offline precedente resta disponibile affinché l'aggiornamento possa essere riprovato.

## Progressione aggiornata

CAFONI entra da tifoso della Roma, con sciarpa, fumogeno, Sciarpa rotante e DAJE. L'evoluzione è il super sportivo, con zaino, bastoncini, Meteorite romano con palla ovale e Spallata del raccordo. Le mosse seguono il relativo costume, senza cambiare la progressione generale delle statistiche o l'identità salvata. I due cartelli aggiornati dell'introduzione sono nuove illustrazioni di ChatGPT.
