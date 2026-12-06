# P3-INT — referto di chiusura renderer (QA)
Data: 6 dicembre 2026. Integrazione del candidato ChatGPT be77109 (P3-GFX 83dc3f1, P3-QA 4f6c64c, P3-VISUAL-FIX be77109) sul ramo arena-due-turbo-plus (base 8fa74b2), più correzioni di revisione. Prove eseguite da Claude (subagente di integrazione) in locale, Node v22.23.5, Chromium headless con Playwright Python. Nessun commit al momento del referto.

## Correzioni di revisione applicate
- Ombra: raggi limitati a >= 0 (prima negativi per z > 200, `ellipse` lancia IndexSizeError e blocca il rAF).
- Mira: ancora al centro del busto dello sprite (y-13, sollevato in volo); per chi è sottoterra resta sul cumulo. Traslazione ai bordi invariata ([30,770] x [30,450]).
- render.test.mjs: 5 test nuovi (ombra a z estremo, ancora mira volo/terra/cumulo, macerie disegnate, effetti d'attacco sollevati, `now` inoltrato alla polvere del cumulo). Test della direzione aggiornato al nuovo ancoraggio.
- tools/qa_render.mjs: conta la mira anche se solo in parte fuori viewport; controlla la sovrapposizione geometrica di barre PV (44x7 con tacca) e localizzatori (16x13) su 3.969 coppie di posizioni e quote; identità del cumulo verificata senza overlay (esclusa la tacca PV).

## Controprove (mutazione su copia, poi scartata)
| Mutazione | Test falliti | qa_render nuovo | qa_render precedente |
|---|---|---|---|
| ombra senza limite | 1 | 0 | 0 |
| mira ai piedi (correzione revertita) | 2 | 0 | 0 |
| M17 mira in volo ancorata a terra | 2 | 0 | 0 |
| M2 ostacolo distrutto non disegnato | 1 | 0 | 0 |
| M1 effetti d'attacco non sollevati | 1 | 0 | 0 |
| M4 `now` non inoltrato | 1 | 0 | 0 |
| A ancora 30->24 | 1 | **1** | 0 (falso PASS) |
| B separazione barre +1 px | 1 | **1** | 0 (falso PASS) |

## Esiti
- `node --test arena/engine.test.mjs arena/touch.test.mjs arena/render.test.mjs`: 52/52 PASS (18 render).
- `node arena/tools/qa_bot.mjs`: PASS, 64 seed. `node arena/tools/qa_touch.mjs`: PASS, 96.000 tick, 98 KO.
- `node arena/tools/qa_render.mjs`: exit 0. 16.000 casi drawFighter + 3.969 coppie drawArena, 606.570 comandi; edgeAim 0, barre sovrapposte 0, localizzatori sovrapposti 0, cumuli distinguibili.
- `python3 arena/tools/smoke_browser.py`: 46/46 PASS, nessun errore console desktop e mobile.
- `python3 arena/tools/smoke_layout.py`: 13/13 PASS (a 320x568 resta uno scroll verticale di 26 px, ammesso dallo script).
- Screenshot in partita 1280x720, 390x844 e 844x390: lottatore in volo con ombra, avversario sottoterra con cumulo, ostacolo danneggiato o distrutto. Il bot è tenuto sottoterra forzando `targetZ` (impalcatura di collaudo).
- Tempi (rAF su 3 s, drawArena su 300 chiamate): desktop 16,67 ms/frame, draw 0,11 ms; mobile emulato con CPU 4x più lenta 16,67 ms/frame, draw 0,50-0,66 ms.

## Hash Git dei blob (git hash-object)
engine.mjs 3fdcc592deac9fe3117c0499a9ef612a3fd6d92a · engine.test.mjs fffec018f97b2b728dbf040ce87d992e6900bb5b · touch.mjs c75a7653b7f9852271f807a4a7a5578dead4cf62 · touch.test.mjs e8b02aca71cbba0bf86b048e16dc9cf75d42ae53 · game.mjs edb66cff6a68ce05c532942722d2a729844d2d1b · render.mjs dfe715914798641accf992522c75f610b11c102f · render.test.mjs 6ea99db465bdf00b1e3d73998ed71868196af994 · tools/qa_render.mjs 24ffd4974deecc1bc26fc6a0d393f40ea2e3d060

## Limiti e punti aperti
Prove in Chromium headless con emulazione mobile, non su un telefono fisico; nessun playtest umano. Sprite e mira piccoli in verticale a 390 px; pantaloni di Il Pro poco contrastati col contorno; ai bordi la mira traslata si stacca dal localizzatore. Motore, touch e index.html non toccati. Nessuna pubblicazione, main intatto.
