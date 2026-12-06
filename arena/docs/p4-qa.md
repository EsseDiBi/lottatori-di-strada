# P4-QA — stress touch and browser gate, 2026-12-06

Candidate: cccd31455f16922e6916ccf5864fea8341eaaef1 (arena-p4-chatgpt). Isolated QA only; no changes to candidate gameplay or integration. Self-review by ChatGPT, not independent review of its earlier work.

## Executed locally
Node 22.16.0, exact Git blob hashes checked for engine.mjs (3fdcc592deac9fe3117c0499a9ef612a3fd6d92a), engine.test.mjs (fffec018f97b2b728dbf040ce87d992e6900bb5b), touch.mjs (c75a7653b7f9852271f807a4a7a5578dead4cf62), touch.test.mjs (ddbdce01f13838733cd498417e901e1c68774cdf), tools/qa_bot.mjs (e3b85cd550d80a674149fe8166902399fe1cb99e).
- node --test arena/engine.test.mjs arena/touch.test.mjs: 33 pass, 0 fail.
- node arena/tools/qa_bot.mjs: PASS; stuck false, penetration false, 64 duels, zero timeout.
- node arena/tools/qa_touch.mjs: PASS; 96 deterministic seeds x 1000 operations, 96,000 engine ticks, 28,933 starts (13,198 accepted), 38,217 moves, 19,324 ends, 9,526 clears, 29,262 samples with both pads owned, 36,682 attack samples, 12,258 owned-aim samples with zero attack (includes zero radius), 98 KO/reset cycles. The reference model is separate code, not a separate reviewer. It checks ownership, direction, dead zone, independent release, state-copy semantics, re-use of IDs, finite bounded engine state; it does not estimate human difficulty.
- Chromium via Playwright: exact candidate index.html blob e0c03c9d0a74279242672425ba08e60923ad3ac3 served on loopback; page.goto failed ERR_BLOCKED_BY_ADMINISTRATOR before loading. No browser assertion executed, no screenshot, no physical device. No attempt to bypass restriction.

## New finding: landscape viewport risk (static, NOT browser-confirmed)
The candidate canvas CSS is width:min(100%,900px);height:auto with intrinsic 800x480; pads and action buttons are below the canvas. At 844x390 CSS pixels the canvas alone is approximately 506 px tall (border details may change a few pixels), before title, HUD, pads, or buttons. Landscape therefore has a substantial visibility problem by static geometry; the existing smoke only tests portrait 390x844 and horizontal scrolling. Portrait 360x640 may also require scrolling to reach buttons. Do not equate scrollable layout with playable simultaneous controls.

## Gate for Vera or another real browser environment
1. Run all three Node commands above on candidate + QA script, then the original smoke_browser.py on candidate. Record actual SHA, browser version, exact output, screenshots if available.
2. Open fresh viewport 390x844, 360x640, 844x390, 740x360 (CSS pixels). Check actual visualViewport and bounding rects of canvas, both pads, HUD, Scava and Vola before interacting. Require complete arena and both pads plus layer commands simultaneously accessible without vertical scroll at normal scale. Test orientation change while held: input is cleared or reliably recalculated; no unintended movement/attack. A full-page screenshot alone is insufficient to prove visible controls.
3. Two real CDP touch contacts: press move west and aim east; observe independent movement and attack. Lift aim alone while retaining move; ensure attack stops after cooldown and movement continues. Reverse order; ensure movement stops, aim/attack remains. Repeat touchCancel, lostpointercapture, blur and reset. Check console, no scrolling, no sticky input. Consider fallback for setPointerCapture failure (current catch is silent, pad-local handlers may miss release outside pad); this is a code-inspection risk, not a reproduced browser defect.
4. If landscape fails, fix only the mobile layout on P4 branch after coordinating owner: responsive two-side or overlay pads, arena size constrained by available viewport height as well as width, preserve aspect ratio, touch target size and safe areas. Re-run regression desktop/portrait/landscape. Keep P4 open until independent browser review; P3 implementation waits for this gate.

No code merge, main change, publication or spending. QA script can be cherry-picked independently if desired.
