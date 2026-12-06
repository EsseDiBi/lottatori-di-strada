# P4-QA — stress touch and browser gate, updated 2026-12-06

Branch arena-due-turbo-plus, working tree on top of HEAD bc6d895 (P4 candidate copied in, not committed). The earlier blob hashes are no longer valid (game.mjs, index.html, touch.test.mjs and the smoke tools changed) and have been removed. Self-review by the implementer, not an independent review.

## Results (all run locally, Node 22.23.5, Playwright Python + headless Chromium)
- `node --test arena/engine.test.mjs arena/touch.test.mjs`: 34 pass, 0 fail.
- `node arena/tools/qa_bot.mjs`: PASS (no pursuit stall, no stress timeout).
- `node arena/tools/qa_touch.mjs`: PASS (96 deterministic seeds x 1000 operations; reference model is separate code, not a separate reviewer).
- `python3 arena/tools/smoke_browser.py /tmp/shots`: 46 pass, 0 fail. Real CDP multi-touch (`Input.dispatchTouchEvent`) on a mobile context. Covers: two fingers move+aim; lift ONLY move (stops, aim/attack continue) and vice versa; rotation 390x844 <-> 844x390 with a finger held and just after release (no stuck input, arena and pads visible, unobstructed and working after the change, no console errors); window blur, visibilitychange (hidden), real releasePointerCapture on the move pad; finger held on each pad + tap on Scava and Attacco at 412x915; desktop mouse click on Scava toggles once, Enter on Vola toggles once. Gameplay screenshots with both fighters visible (pixel count on the canvas): `partita_verticale_390x844.png`, `partita_orizzontale_844x390.png`.
- `python3 arena/tools/smoke_layout.py /tmp/shots_layout`: 13 pass, 0 fail. Phones with touch 390x844, 360x640, 320x568, 844x390, 667x375, 568x320; desktop without touch 1280x800, 1366x768, 1280x720, 1920x1080, 800x600 (pads must be hidden, no vertical scroll); tablet with touch 1024x768, 768x1024 (pads shown, no vertical scroll). One screenshot per viewport.
- CDP note: on this Chromium `touchMove` without a point does NOT lift it; `touchEnd` listing a point lifts only that point.

## Defects found and fixed
1. Stuck input on rotation (game.mjs): a finger held on a pad kept its old vector after the layout moved the pad. Fix: clear input on `(orientation: portrait)` change, like blur/visibilitychange.
2. Buttons dead while a finger is held on a pad (game.mjs): Chromium sends no click for a second touch. Fix: buttons act on pointerdown (mouse button 0 only, preventDefault); onclick kept only for detail===0 (keyboard/programmatic), so a mouse click acts once.
3. Desktop/tablet buttons below the fold (index.html): pads hidden without any coarse pointer; arena width also limited by viewport height (`--reserve` 225px without touch, 350px with touch). Phone layouts unchanged (canvas still width-limited there).

## Residual risks (not covered or by design)
- A finger cleared by reset, blur or rotation stays dead until lifted; the player must lift and touch again.
- A second finger on an already owned pad does not take over; it is ignored until the owner lifts.
- pointercancel is not isolated by a browser test (only touchCancel of all fingers).
- The dead-zone boundary (15% of radius) is tested only in unit tests, not in the browser.
- Rotation is simulated with set_viewport_size; no native orientationchange, no Safari/iOS, no real phone. Blur/visibilitychange are synthetic events, not a real app switch.
- setPointerCapture failure (silent catch) and a finger sliding off a pad without capture are not reproduced.
- Desktop/tablet pad visibility depends on `any-pointer:coarse`; a touch laptop shows the pads, a touch device reporting no coarse pointer would hide them.
