# GIANCONI — candidato 13/12/2026

Consenso confermato dal titolare nella conversazione. Personaggio del picchiaduro 2D. Altezza anatomica identica a BUDDY (non fissare centimetri dal concept). Fisico minuto e asciutto; ricci folti, naso aquilino, sguardo arcigno; camicia bianca maniche arrotolate, pantaloni corti e mocassini da barca marroni senza calze. Capelli accesi soltanto dopo colpi subiti o durante la carica, con corna d'ariete soltanto in carica. Forma evoluta: grande statua marmorea con foglia di fico, nessuna aura anche durante l'evoluzione, niente fuoco/corna. Movimento lento e macchinoso, impatti fisici di marmo. Arena di casa: Grecia (decisione del titolare del 13/12/2026); riuso del fondale esistente, chiave grecia, e posizione sulla mappa. Non fissare gruppo/peso/altezza numerica dal concept.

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

Non integrato nel ramo di pubblicazione; vedere audit successivo per le prove del motore con fixture. Il clone locale è bloccato dalla risoluzione DNS; il connettore ha accesso testuale, non un ambiente di compilazione del gioco. Non pubblicare prima degli atlanti definitivi, integrazione con ROSTER/FORME_T e collaudo con il motore reale. Concept non equivale ad asset produttivo.

## Audit del 13/12/2026 — verifica rilascio

[Run 49153478362](https://github.com/EsseDiBi/lottatori-di-strada/actions/runs/49153478362), commit `bf9742eb2fa9adb908d84687d4cb7bad5dd17cdb`: 73/73 test isolati, 44/44 test del motore, zero errori browser riportati. Immagini temporanee di BUDDY (non pubblicabili come GIANCONI).

| Difficoltà | Base | Marmo |
|---|---:|---:|
| Facile | 142/260 (54,62%) | 133/260 (51,15%) |
| Normale | 146/260 (56,15%) | 133/260 (51,15%) |
| Difficile | 150/260 (57,69%) | 133/260 (51,15%) |

Totale 837/1560 (53,65%). Base da avvicinare al 50% senza perdere rapidità; marmo da conservare salvo nuovi risultati. Il confronto non costituisce prova definitiva della parità dell'intero roster, né sostituisce il test con gli asset finali. Rilascio bloccato: mancano PNG definitivi, verifica visuale, prova offline e verifica sito/app. Arena Grecia assegnata nella patch di integrazione del commit `034a3dfaeff946149fd5557069b5ce08c6c9c668`, da verificare nel prossimo collaudo; non ancora sul sito.
