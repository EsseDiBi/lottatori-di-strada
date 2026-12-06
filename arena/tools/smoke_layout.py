"""Mobile layout acceptance test; run on both baseline P4 and P4-LAYOUT.
Usage: python3 arena/tools/smoke_layout.py
Requires Playwright Chromium. ARENA_CHROMIUM_EXECUTABLE optionally selects an
installed browser. A navigation error is a test infrastructure failure, not PASS.
"""
import functools, http.server, json, os, socketserver, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIZES = [(390, 844), (360, 640), (320, 568),
         (844, 390), (667, 375), (568, 320)]
SELECTORS = ["#game", "#status", "#pad-move", "#pad-aim",
             "#attack", "#burrow", "#fly", "#reset"]
results = []
with socketserver.TCPServer(("127.0.0.1", 0), functools.partial(
        http.server.SimpleHTTPRequestHandler, directory=ROOT)) as srv:
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            executable = os.getenv("ARENA_CHROMIUM_EXECUTABLE")
            browser = pw.chromium.launch(**(
                {"executable_path": executable} if executable else {}))
            context = browser.new_context(viewport={"width": 390, "height": 844},
                                          has_touch=True, is_mobile=True)
            page = context.new_page()
            page.goto(f"http://127.0.0.1:{srv.server_address[1]}/arena/")
            page.wait_for_function("!!window.__arena")
            for width, height in SIZES:
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_timeout(250)
                result = page.evaluate("""selectors => {
                    const vw = Math.min(innerWidth, visualViewport.width);
                    const vh = Math.min(innerHeight, visualViewport.height);
                    const boxes = selectors.map(id => {
                        const el = document.querySelector(id);
                        const r = el.getBoundingClientRect();
                        const hit = document.elementFromPoint(
                            r.left+r.width/2, r.top+r.height/2);
                        return {id, x:r.left, y:r.top, w:r.width, h:r.height,
                                hit:!!hit && el.contains(hit)};
                    });
                    const fail = [];
                    for (const b of boxes) {
                        if (b.x < -1 || b.y < -1 || b.x+b.w > vw+1 ||
                            b.y+b.h > vh+1 || b.w <= 0 || b.h <= 0)
                            fail.push(b.id + ' outside visible viewport');
                        if (b.id !== '#game' && b.id !== '#status' &&
                            (b.w < 44 || b.h < 44 || !b.hit))
                            fail.push(b.id + ' too small or obstructed');
                    }
                    for (let i=0;i<boxes.length;i++)
                      for (let j=i+1;j<boxes.length;j++) {
                        const a=boxes[i], b=boxes[j];
                        if (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1 &&
                            Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1)
                            fail.push(a.id + ' overlaps ' + b.id);
                      }
                    const c = boxes[0];
                    if (Math.abs((c.w-4)/(c.h-4)-5/3) > .04)
                        fail.push('canvas aspect ratio');
                    if (document.documentElement.scrollWidth > vw+1)
                        fail.push('horizontal overflow');
                    return {vw,vh,boxes,fail};
                }""", SELECTORS)
                if width > height:
                    a, m, r = (result["boxes"][i] for i in [0, 2, 3])
                    if not (m["x"]+m["w"] <= a["x"]+1 and
                            r["x"] >= a["x"]+a["w"]-1):
                        result["fail"].append("landscape sticks not beside arena")
                results.append({"requested": [width,height], **result})
                print(json.dumps(results[-1], ensure_ascii=False))
            browser.close()
    finally:
        srv.shutdown()
print(json.dumps({"pass": sum(not r["fail"] for r in results),
                  "fail": sum(bool(r["fail"]) for r in results)}))
raise SystemExit(0 if len(results)==len(SIZES) and
                 all(not r["fail"] for r in results) else 1)
