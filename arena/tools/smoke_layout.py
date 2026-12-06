"""Mobile/desktop/tablet layout acceptance test; run on both baseline P4 and P4-LAYOUT.
Usage: python3 arena/tools/smoke_layout.py [screenshot_dir]
Requires Playwright Chromium. ARENA_CHROMIUM_EXECUTABLE optionally selects an
installed browser. A navigation error is a test infrastructure failure, not PASS.
Desktop and tablet must not scroll at all. Every required element must be inside the visible viewport at scroll 0 (no scrolling
needed to reach it), unobstructed, and without overlaps. Desktop without touch must
hide the pads; phone and tablet with touch must show them.
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = sys.argv[1] if len(sys.argv) > 1 else None
if OUT: os.makedirs(OUT, exist_ok=True)
TOUCH = {"has_touch": True, "is_mobile": True}
CONFIGS = [  # (kind, context options, sizes, pads expected)
    ("telefono", TOUCH, [(390, 844), (360, 640), (320, 568),
                         (844, 390), (667, 375), (568, 320)], True),
    ("desktop", {}, [(1280, 800), (1366, 768), (1280, 720), (1920, 1080), (800, 600)], False),
    ("tablet", TOUCH, [(1024, 768), (768, 1024)], True),
]
BASE = ["#game", "#status"]
PADS = ["#pad-move", "#pad-aim"]
BUTTONS = ["#attack", "#burrow", "#fly", "#reset"]
CHECK = """([selectors, hidden]) => {
    const vw = Math.min(innerWidth, visualViewport.width);
    const vh = Math.min(innerHeight, visualViewport.height);
    const boxes = selectors.map(id => {
        const el = document.querySelector(id);
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        return {id, x:r.left, y:r.top, w:r.width, h:r.height, hit:!!hit && el.contains(hit)};
    });
    const fail = [];
    if (scrollX || scrollY) fail.push('page scrolled');
    for (const b of boxes) {
        if (b.x < -1 || b.y < -1 || b.x+b.w > vw+1 || b.y+b.h > vh+1 || b.w <= 0 || b.h <= 0)
            fail.push(b.id + ' outside visible viewport');
        if (b.id !== '#game' && b.id !== '#status' && (b.w < 44 || b.h < 44 || !b.hit))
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
    if (Math.abs((c.w-4)/(c.h-4)-5/3) > .04) fail.push('canvas aspect ratio');
    if (document.documentElement.scrollWidth > vw+1) fail.push('horizontal overflow');
    for (const id of hidden) {
        const r = document.querySelector(id).getBoundingClientRect();
        if (r.width || r.height) fail.push(id + ' shown without touch');
    }
    return {vw, vh, canvas:[Math.round(c.w), Math.round(c.h)],
            scrollHeight: document.documentElement.scrollHeight, boxes, fail};
}"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
results = []
with socketserver.TCPServer(("127.0.0.1", 0), functools.partial(
        Quiet, directory=ROOT)) as srv:
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            executable = os.getenv("ARENA_CHROMIUM_EXECUTABLE")
            browser = pw.chromium.launch(**(
                {"executable_path": executable} if executable else {}))
            for kind, options, sizes, pads in CONFIGS:
                w0, h0 = sizes[0]
                context = browser.new_context(viewport={"width": w0, "height": h0}, **options)
                page = context.new_page()
                page.goto(f"http://127.0.0.1:{srv.server_address[1]}/arena/")
                page.wait_for_function("!!window.__arena")
                selectors = BASE + (PADS if pads else []) + BUTTONS
                for width, height in sizes:
                    page.set_viewport_size({"width": width, "height": height})
                    page.wait_for_timeout(250)
                    result = page.evaluate(CHECK, [selectors, [] if pads else PADS])
                    if kind == "telefono" and width > height:
                        a, m, r = (result["boxes"][i] for i in [0, 2, 3])
                        if not (m["x"]+m["w"] <= a["x"]+1 and r["x"] >= a["x"]+a["w"]-1):
                            result["fail"].append("landscape sticks not beside arena")
                    # Desktop/tablet: nothing at all below the fold (instructions included).
                    if kind != "telefono" and result["scrollHeight"] > result["vh"] + 1:
                        result["fail"].append("vertical scroll")
                    if OUT: page.screenshot(path=os.path.join(OUT, f"layout_{kind}_{width}x{height}.png"))
                    del result["boxes"]
                    results.append({"kind": kind, "requested": [width, height], **result})
                    print(json.dumps(results[-1], ensure_ascii=False))
                context.close()
            browser.close()
    finally:
        srv.shutdown()
expected = sum(len(c[2]) for c in CONFIGS)
print(json.dumps({"pass": sum(not r["fail"] for r in results),
                  "fail": sum(bool(r["fail"]) for r in results)}))
raise SystemExit(0 if len(results) == expected and
                 all(not r["fail"] for r in results) else 1)
