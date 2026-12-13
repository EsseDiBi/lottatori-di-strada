# GIANCONI — candidato 13/12/2026

Consenso confermato dal titolare nella conversazione. Personaggio del picchiaduro 2D. Altezza anatomica identica a BUDDY (non fissare centimetri dal concept). Fisico minuto e asciutto; ricci folti, naso aquilino, sguardo arcigno; camicia bianca maniche arrotolate, pantaloni corti e mocassini da barca marroni senza calze. Capelli accesi soltanto dopo colpi subiti o durante la carica, con corna d'ariete soltanto in carica. Forma evoluta: grande statua marmorea con foglia di fico, nessuna aura anche durante l'evoluzione, niente fuoco/corna. Movimento lento e macchinoso, impatti fisici di marmo. Arena cartiera: proposta da confermare nel gioco; non fissare gruppo/peso/altezza numerica dal concept.

## Set candidato

| Comando | Base | Evoluto |
|---|---|---|
| punch | Pugno iracondo | Pugno marmoreo |
| kick | Mocassino volante | Calcio di Carrara |
| cpunch | Pugno basso | Pugno di pietra |
| sweep | Sgambetto dispettoso | Spazzata monumentale |
| air | Testata in volo | Caduta del colosso |
| throw | Presa del testardo | Presa colossale |
| rise | Montante furioso | Montante scolpito |
| ranged | Onda di rotoli | Rotoli monumentali |
| special | Carica dell’ariete | Schiacciata di marmo |
| sup | SUNNYDAY | SUNNYDAY |

Onda di rotoli: raffica disegnata analoga al principio dei nigiri di Moto Moto, danno complessivo limitato. SUNNYDAY: enorme rotolo dal cielo, lettering raster, area annunciata e schivabile. La carica dell'ariete è veloce ma punibile a vuoto. Nella forma marmorea niente aura neppure per il montante: detriti fisici disegnati. Le statistiche candidate hanno budget 24 per ciascuna forma; tutti i valori di frame/danno/portata e soglia rabbia (5 colpi) sono preliminari, non misurati sul motore.

## Prove

Esecuzione JS isolata del prototipo: 73 verifiche superate, 0 fallite. Include 40 mosse sui due lati, recupero, colpi a vuoto, blocco proiettile, rabbia, corna, evoluzione/regressione, consumo super e assenza di aura. Ripetibile con `node tools/gianconi-prototype.cjs`.

Non integrato in index.html, non provati collisioni, browser, asset reali, bilanciamento CIARLIBIL1, offline, app o sito. Il clone locale è bloccato dalla risoluzione DNS; il connettore ha accesso testuale, non un ambiente di compilazione del gioco. Non pubblicare prima degli atlanti definitivi, integrazione con ROSTER/FORME_T e collaudo con il motore reale. Concept non equivale ad asset produttivo.
