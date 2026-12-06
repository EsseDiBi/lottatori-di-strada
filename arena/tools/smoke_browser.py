"""Collaudo browser riproducibile di arena/ (desktop + mobile).
Uso: python3 arena/tools/smoke_browser.py [cartella_screenshot]
Serve la radice del repository su una porta libera, apre /arena/,
controlla errori console, movimento, mira, attacco, scavo, volo, KO, reset e touch.
Esce con codice 1 se un controllo fallisce."""
import sys, os, json, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'arena', 'tools', 'out')
os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = functools.partial(Q, directory=ROOT)
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{port}/arena/'
res = []
def check(name, ok, info=''):
    res.append((name, bool(ok), info)); print(('PASS ' if ok else 'FAIL ') + name + (' - ' + str(info) if info else ''))
def st(p): return p.evaluate('JSON.parse(JSON.stringify(window.__arena.state))')

with sync_playwright() as pw:
    b = pw.chromium.launch()
    # Desktop
    p = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    p.on('console', lambda m: m.type == 'error' and errs.append(m.text)); p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.wait_for_timeout(500)
    check('pagina carica e hook di collaudo presente', p.evaluate('!!window.__arena'))
    s0 = st(p); p.keyboard.down('d'); p.wait_for_timeout(400); p.keyboard.up('d'); s1 = st(p)
    check('movimento tastiera D sposta a destra', s1['p']['x'] > s0['p']['x'] + 20, f"{s0['p']['x']:.0f}->{s1['p']['x']:.0f}")
    box = p.locator('canvas').bounding_box()
    p.mouse.move(box['x'] + box['width'] * 0.25, box['y'] + box['height'] * 0.9); p.wait_for_timeout(100); s2 = st(p)
    check('mira col mouse indipendente dal movimento', s2['p']['ay'] > 0.5, f"ay={s2['p']['ay']:.2f}")
    p.keyboard.press('q'); p.wait_for_timeout(700); s3 = st(p)
    check('Q scava (z sotto terra)', s3['p']['z'] < -12, f"z={s3['p']['z']:.0f}")
    p.keyboard.press('q'); p.keyboard.press('e'); p.wait_for_timeout(1200); s4 = st(p)
    check('E vola (z in aria)', s4['p']['z'] > 12, f"z={s4['p']['z']:.0f}")
    p.screenshot(path=os.path.join(OUT, 'desktop_volo.png'))
    p.keyboard.press('e'); p.wait_for_timeout(800)
    sd=st(p); print(f"  inizio duello: PV giocatore {sd['p']['hp']}, PV bot {sd['b']['hp']}")
    # Duello fino al KO: il giocatore insegue il bot e attacca mirando su di lui
    for i in range(600):
        s = st(p)
        if s['winner']: break
        p.evaluate("""()=>{const s=window.__arena.state;window.__arena.input={dx:s.b.x-s.p.x,dy:s.b.y-s.p.y,aim:{x:s.b.x,y:s.b.y},attack:true}}""")
        p.wait_for_timeout(30)
    p.evaluate('window.__arena.input=null')
    s5 = st(p); check('duello arriva a KO', bool(s5['winner']), s5['winner'])
    check('testo di stato annuncia il vincitore', 'Vince' in p.inner_text('#status'))
    p.screenshot(path=os.path.join(OUT, 'desktop_ko.png'))
    p.click('#reset'); p.wait_for_timeout(200); s6 = st(p)
    check('Ricomincia azzera la partita', s6['winner'] is None and s6['p']['hp'] == 100 and s6['b']['hp'] == 100)
    check('nessun errore console desktop', not errs, errs[:3])
    # Mobile
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    m = ctx.new_page(); merrs = []
    m.on('pageerror', lambda e: merrs.append(str(e))); m.goto(URL); m.wait_for_timeout(500)
    sw = m.evaluate('document.documentElement.scrollWidth')
    check('mobile senza scorrimento orizzontale', sw <= 390, f'scrollWidth={sw}')
    m.click('#reset'); m.wait_for_timeout(100)
    t0 = st(m); left = m.locator('#pad-move').bounding_box(); right = m.locator('#pad-aim').bounding_box()
    cdp = ctx.new_cdp_session(m)
    def pt(box, dx, dy, id):
        return {'x': box['x'] + box['width']/2 + dx, 'y': box['y'] + box['height']/2 + dy, 'id': id}
    a, q = pt(left, -30, 0, 1), pt(right, 0, 30, 2)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[a]})
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[a,q]})
    m.wait_for_timeout(450); t1 = st(m)
    check('doppio touch: movimento a sinistra e mira in basso', t1['p']['x'] < t0['p']['x']-20 and t1['p']['ay'] > .95)
    check('doppio touch: attacco attivo', t1['p']['cd'] > 0)
    cdp.send('Input.dispatchTouchEvent', {'type':'touchCancel','touchPoints':[]})
    m.wait_for_timeout(120); t2 = st(m); m.wait_for_timeout(500); t3 = st(m)
    check('annullamento touch arresta movimento e attacco', abs(t3['p']['x']-t2['p']['x']) < 1 and t3['p']['cd'] == 0)
    m.tap('#burrow'); m.wait_for_timeout(700); check('pulsante Scava su mobile', st(m)['p']['z'] < -12)
    m.screenshot(path=os.path.join(OUT, 'mobile.png'), full_page=True)
    check('nessun errore console mobile', not merrs, merrs[:3])
    b.close()
srv.shutdown()
fails = [r for r in res if not r[1]]
print(json.dumps({'pass': len(res) - len(fails), 'fail': len(fails)}))
sys.exit(1 if fails else 0)
