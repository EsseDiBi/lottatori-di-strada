"""Collaudo browser riproducibile di arena/ (desktop + mobile).
Uso: python3 arena/tools/smoke_browser.py [cartella_screenshot]
Serve la radice del repository su una porta libera, apre /arena/,
controlla errori console, movimento, mira, attacco, scavo, volo, KO, reset e touch.
Esce con codice 1 se un controllo fallisce."""
import sys, os, json, math, threading, http.server, socketserver, functools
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
# P6-GRILLOTALPA (ordine del titolare 10.12.2026): nella build predefinita Moto Moto scava
# (Grillotalpa) e nessuno vola; Il Pro non scava. Gli scenari a strati completi partono da una
# partita di collaudo con abilità esplicite.
LAYERS = "window.__arena.restart({abilities:{p:{burrow:true,fly:true},b:{burrow:true,fly:true}}})"
def layer_buttons(p):
    return p.evaluate("""()=>['#burrow','#fly'].map(id=>{const b=document.querySelector(id);
        return {id,disabled:b.disabled,aria:b.getAttribute('aria-disabled'),title:b.title}})""")
def check_default(p, where):
    bs = layer_buttons(p); s = st(p)
    dig, fly = bs
    check(f'{where}: build predefinita, Scava abilitato (Grillotalpa), Vola disabilitato',
          s['p']['can'] == {'burrow': True, 'fly': False} and s['b']['can'] == {'burrow': False, 'fly': False}
          and not dig['disabled'] and dig['aria'] == 'false' and dig['title'].startswith('Grillotalpa: ')
          and fly['disabled'] and fly['aria'] == 'true' and fly['title'] == 'Mossa non disponibile per questo lottatore', bs)
def grounded(p, ms=700):
    out = []
    for _ in range(ms // 100):
        p.wait_for_timeout(100); s = st(p); out.append((s['p']['targetZ'], s['p']['z'], s['b']['z']))
    return all(v == (0, 0, 0) for v in out), out[-1]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    # Desktop
    p = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    p.on('console', lambda m: m.type == 'error' and errs.append(m.text)); p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.wait_for_timeout(500)
    check('pagina carica e hook di collaudo presente', p.evaluate('!!window.__arena'))
    check_default(p, 'desktop avvio')
    p.keyboard.press('e'); ok, last = grounded(p)
    check('desktop predefinita: E rifiutato, giocatore e CPU restano a terra', ok, last)
    bb = p.locator('#fly').bounding_box(); p.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
    ok, last = grounded(p)
    check('desktop predefinita: click mouse su Vola disabilitato non cambia strato', ok, last)
    p.click('#burrow'); p.wait_for_timeout(700); g1 = st(p)
    check('desktop predefinita: click su Scava, Moto Moto va sotto (Grillotalpa), Il Pro resta a terra',
          g1['p']['z'] < -12 and g1['b']['z'] == 0, f"p.z={g1['p']['z']:.0f} b.z={g1['b']['z']}")
    p.click('#burrow'); p.wait_for_timeout(500); g2 = st(p)
    check('desktop predefinita: secondo click su Scava, Moto Moto riemerge', g2['p']['targetZ'] == 0 and g2['p']['z'] == 0, g2['p']['z'])
    p.screenshot(path=os.path.join(OUT, 'desktop_predefinita_1280x800.png'))
    p.evaluate(LAYERS); p.wait_for_timeout(100)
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
    check_default(p, 'desktop dopo Ricomincia')
    p.evaluate(LAYERS); p.wait_for_timeout(100)
    # I pulsanti agiscono su pointerdown: un click mouse reale non deve attivarli due volte.
    p.click('#burrow'); p.wait_for_timeout(50); k1 = st(p)['p']; p.wait_for_timeout(600); k2 = st(p)['p']
    check('click mouse su Scava: un solo toggle (scava)', k1['targetZ'] == -38 and k2['z'] < -12, f"targetZ={k1['targetZ']} z={k2['z']:.0f}")
    p.click('#burrow'); p.wait_for_timeout(50)
    check('secondo click mouse su Scava: un solo toggle (riemerge)', st(p)['p']['targetZ'] == 0, st(p)['p']['targetZ'])
    p.focus('#fly'); p.keyboard.press('Enter'); p.wait_for_timeout(50)
    check('Invio da tastiera su Vola: un solo toggle', st(p)['p']['targetZ'] == 65, st(p)['p']['targetZ'])
    p.click('#reset'); p.wait_for_timeout(100)
    check('click mouse su Ricomincia dopo i toggle: partita azzerata', st(p)['p']['targetZ'] == 0 and st(p)['p']['hp'] == 100)
    check_default(p, 'desktop Ricomincia dopo la partita a strati')
    check('nessun errore console desktop', not errs, errs[:3])
    # Mobile
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    m = ctx.new_page(); merrs = []
    m.on('console', lambda msg: msg.type == 'error' and merrs.append(msg.text))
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
    m.click('#reset'); m.wait_for_timeout(100); check_default(m, 'mobile dopo Ricomincia')
    bb = m.locator('#fly').bounding_box(); tp = {'x': bb['x'] + bb['width'] / 2, 'y': bb['y'] + bb['height'] / 2, 'id': 71}
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [tp]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    ok, last = grounded(m)
    check('mobile predefinita: tap touch su Vola disabilitato non cambia strato', ok, last)
    m.tap('#burrow'); m.wait_for_timeout(700); g3 = st(m)
    check('mobile predefinita: tap su Scava, Moto Moto va sotto (Grillotalpa)', g3['p']['z'] < -12 and g3['b']['z'] == 0, f"p.z={g3['p']['z']:.0f}")
    m.tap('#burrow'); m.wait_for_timeout(500)
    m.screenshot(path=os.path.join(OUT, 'mobile_predefinita_390x844.png'))
    m.evaluate(LAYERS); m.wait_for_timeout(100)
    m.tap('#burrow'); m.wait_for_timeout(700); check('pulsante Scava su mobile (abilità esplicite)', st(m)['p']['z'] < -12)
    m.screenshot(path=os.path.join(OUT, 'mobile.png'), full_page=True)

    # ---- P4-QA (docs/p4-qa.md): rilascio indipendente, rotazione, perdita focus/cattura ----
    # Tutti i tocchi sono contatti reali CDP. touchEnd con punti alza SOLO quei punti
    # (verificato su Chromium: touchMove senza un punto NON lo alza); touchEnd vuoto alza tutto.
    PORT, LAND = {'width': 390, 'height': 844}, {'width': 844, 'height': 390}
    live = []
    def touch(kind, pts=()):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': list(pts)})
        ids = {p['id'] for p in pts}
        live[:] = [p for p in live if p['id'] not in ids] if kind == 'touchEnd' and pts else [] if kind in ('touchEnd', 'touchCancel') else list(pts)
    def lift():
        if live: touch('touchEnd')
    def P(): return st(m)['p']
    def pads(): return m.locator('#pad-move').bounding_box(), m.locator('#pad-aim').bounding_box()
    def knob(side):  # distanza della manopola dal centro del pad (0 = pad a riposo)
        return m.evaluate("""s=>{const p=document.querySelector('#pad-'+s).getBoundingClientRect(),
            k=document.querySelector('#pad-'+s+' .knob').getBoundingClientRect();
            return Math.hypot(k.x+k.width/2-p.x-p.width/2,k.y+k.height/2-p.y-p.height/2)}""", side)
    def walk(ms, step=100):
        out = []
        for _ in range(ms // step): m.wait_for_timeout(step); out.append(P())
        return out
    def fresh():
        lift(); m.evaluate("document.querySelector('#reset').click()"); m.wait_for_timeout(120)
    def still(a, b): return abs(a['x'] - b['x']) < 1 and abs(a['y'] - b['y']) < 1
    def xs(*v): return '->'.join(f"{p['x']:.0f}" for p in v)

    # 1. Rilascio indipendente: si alza SOLO il movimento, poi SOLO la mira.
    fresh(); lm, ra = pads(); a, q = pt(lm, 30, 0, 11), pt(ra, 30, 0, 12)
    touch('touchStart', [a]); touch('touchStart', [a, q]); m.wait_for_timeout(300); s1 = P()
    touch('touchEnd', [a]); m.wait_for_timeout(100); s2 = P(); w = walk(600)
    check('rilascio solo movimento: il lottatore si ferma', s1['x'] > 200 and still(s2, w[-1]) and knob('move') < 1, 'x ' + xs(s1, s2, w[-1]))
    check('rilascio solo movimento: mira e attacco restano attivi', all(v['cd'] > 0 for v in [s1, s2] + w) and w[-1]['ax'] > .95 and knob('aim') > 10, [round(v['cd'], 2) for v in w])
    lift(); w = walk(600)
    check('poi alzata la mira: attacco fermo', w[-1]['cd'] == 0 and knob('aim') < 1, f"cd={w[-1]['cd']:.2f}")
    # P5 adds a solid cell east of spawn: use the clear west corridor for this input test.
    fresh(); lm, ra = pads(); a, q = pt(lm, -30, 0, 13), pt(ra, 0, 30, 14)
    touch('touchStart', [a]); touch('touchStart', [a, q]); m.wait_for_timeout(300); s1 = P()
    touch('touchEnd', [q]); m.wait_for_timeout(100); s2 = P(); w = walk(600)
    check('rilascio solo mira: attacco fermo', s1['cd'] > 0 and s1['ay'] > .95 and w[-1]['cd'] == 0 and knob('aim') < 1, f"cd={w[-1]['cd']:.2f}")
    check('rilascio solo mira: il movimento continua', w[-1]['x'] < s2['x'] - 50 and knob('move') > 10, 'x ' + xs(s1, s2, w[-1]))
    lift(); m.wait_for_timeout(100); s3 = P(); w = walk(400)
    check('poi alzato il movimento: lottatore fermo', still(s3, w[-1]), 'x ' + xs(s3, w[-1]))

    # 2. Rotazione a partita in corso + 4. screenshot di partita nelle due orientazioni.
    def usable(vp, nome):
        w_, h_ = vp['width'], vp['height']
        vis = m.evaluate("""()=>['#game','#pad-move','#pad-aim'].map(id=>{const el=document.querySelector(id),
            r=el.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            return {id,ok:r.width>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&!!h&&el.contains(h)}})""")
        bad = [v['id'] for v in vis if not v['ok']]
        check(f'{nome} {w_}x{h_} dopo la rotazione: arena e pad visibili e non coperti', not bad and m.evaluate('[innerWidth,innerHeight]') == [w_, h_], bad)
        fresh(); lm, ra = pads(); x0 = P()
        touch('touchStart', [pt(lm, -30, 0, 31)]); touch('touchStart', [pt(lm, -30, 0, 31), pt(ra, 0, 30, 32)])
        m.wait_for_timeout(350); x1 = P()
        pix = m.evaluate("""()=>{const c=document.querySelector('#game'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let p=0,b=0;for(let i=0;i<d.length;i+=4){if(d[i]===189&&d[i+1]===60&&d[i+2]===68)p++;if(d[i]===67&&d[i+1]===70&&d[i+2]===95)b++}return {p,b}}""")
        shot = f'partita_{nome}_{w_}x{h_}.png'
        m.screenshot(path=os.path.join(OUT, shot))
        lift(); m.wait_for_timeout(100); x2 = P(); ww = walk(500)
        check(f'{nome} {w_}x{h_}: doppio touch reale muove, mira, attacca e si ferma al rilascio',
              x1['x'] < x0['x'] - 20 and x1['ay'] > .95 and x1['cd'] > 0 and still(x2, ww[-1]) and ww[-1]['cd'] == 0, 'x ' + xs(x0, x1, x2, ww[-1]))
        check(f'screenshot {shot} con entrambi i lottatori visibili', pix['p'] > 150 and pix['b'] > 150 and os.path.getsize(os.path.join(OUT, shot)) > 0, pix)

    fresh(); lm, _ = pads(); a = pt(lm, 30, 0, 21)
    touch('touchStart', [a]); m.wait_for_timeout(200)
    m.set_viewport_size(LAND); m.wait_for_timeout(200); r1 = P(); m.wait_for_timeout(300); r2 = P()
    nb = m.locator('#pad-move').bounding_box()
    ex, ey = a['x'] - nb['x'] - nb['width'] / 2, a['y'] - nb['y'] - nb['height'] / 2
    dx, dy = r2['x'] - r1['x'], r2['y'] - r1['y']; n, en = math.hypot(dx, dy), math.hypot(ex, ey)
    check('rotazione 390x844->844x390 col dito tenuto: input azzerato o ricalcolato sul pad nuovo, non la direzione vecchia',
          n < 1 or (dx * ex + dy * ey) / (n * en) > .9, f'spostamento=({dx:.0f},{dy:.0f}) direzione dito-pad=({ex/en:.2f},{ey/en:.2f})')
    lift(); m.wait_for_timeout(100); r3 = P(); w = walk(500)
    check('rotazione col dito tenuto: dopo il rilascio nessun input incollato', still(r3, w[-1]) and w[-1]['cd'] == 0 and knob('move') < 1 and knob('aim') < 1, 'x ' + xs(r3, w[-1]))
    usable(LAND, 'orizzontale')
    fresh(); _, ra = pads(); q = pt(ra, 30, 0, 22)
    touch('touchStart', [q]); m.wait_for_timeout(200); m.set_viewport_size(PORT); m.wait_for_timeout(100)
    lift(); m.wait_for_timeout(100); w = walk(600)
    check('rotazione 844x390->390x844 con mira tenuta: dopo il rilascio attacco fermo', w[-1]['cd'] == 0 and knob('aim') < 1 and still(w[0], w[-1]), f"cd={w[-1]['cd']:.2f}")
    fresh(); lm, ra = pads(); a, q = pt(lm, 30, 0, 23), pt(ra, 30, 0, 24)
    touch('touchStart', [a]); touch('touchStart', [a, q]); m.wait_for_timeout(250)
    lift(); m.set_viewport_size(LAND); m.wait_for_timeout(50); m.set_viewport_size(PORT); m.wait_for_timeout(100); r = P(); w = walk(600)
    check('dita appena alzate + due rotazioni rapide: nessun input incollato', still(r, w[-1]) and w[-1]['cd'] == 0 and knob('move') < 1 and knob('aim') < 1, 'x ' + xs(r, w[-1]))
    usable(PORT, 'verticale')
    check('nessun errore console dopo le rotazioni', not merrs, merrs[:3])

    # 3. Perdita del focus / della cattura durante il touch.
    for nome, js in [('blur della finestra', "dispatchEvent(new Event('blur'))"),
                     ('visibilitychange a pagina nascosta', "Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden")]:
        fresh(); lm, ra = pads(); a, q = pt(lm, 30, 0, 41), pt(ra, 30, 0, 42)
        touch('touchStart', [a]); touch('touchStart', [a, q]); m.wait_for_timeout(250); s1 = P()
        m.evaluate(js); m.wait_for_timeout(50); s2 = P()
        touch('touchMove', [dict(a, x=a['x'] + 6), dict(q, y=q['y'] + 6)])  # dita ancora giu': i vecchi puntatori vanno ignorati
        w = walk(600)
        check(f'{nome} durante il touch: movimento e attacco azzerati', s1['x'] > 195 and s1['cd'] > 0 and still(s2, w[-1]) and w[-1]['cd'] == 0 and knob('move') < 1 and knob('aim') < 1, 'x ' + xs(s1, s2, w[-1]))
        lift(); x0 = P(); touch('touchStart', [pt(lm, -30, 0, 43)]); m.wait_for_timeout(300); x1 = P(); lift()
        check(f'dopo {nome} un nuovo tocco riprende il controllo', x1['x'] < x0['x'] - 20, 'x ' + xs(x0, x1))
    fresh(); lm, ra = pads(); a, q = pt(lm, 30, 0, 51), pt(ra, 30, 0, 52)
    m.evaluate("window.__pid={};document.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('.pad');if(p)__pid[p.id]=e.pointerId},true)")
    touch('touchStart', [a]); touch('touchStart', [a, q]); a, q = dict(a, x=a['x'] + 3), dict(q, x=q['x'] + 3)
    touch('touchMove', [a, q]); m.wait_for_timeout(250); s1 = P()  # il movimento rende attiva la cattura (gotpointercapture)
    had = m.evaluate("(()=>{const el=document.querySelector('#pad-move'),id=__pid['pad-move'],h=el.hasPointerCapture(id);el.releasePointerCapture(id);return h})()")
    touch('touchMove', [dict(a, x=a['x'] + 6), q]); m.wait_for_timeout(100); s2 = P(); w = walk(600)
    check('perdita della cattura del pad movimento: movimento azzerato, mira e attacco restano',
          had and s1['x'] > 195 and still(s2, w[-1]) and knob('move') < 1 and all(v['cd'] > 0 for v in w) and knob('aim') > 10, f"cattura={had} x " + xs(s1, s2, w[-1]))
    lift(); w = walk(600)
    check('poi alzate le dita: attacco fermo', w[-1]['cd'] == 0 and knob('aim') < 1)

    # 5. Tap sui pulsanti con un dito tenuto su un pad (multitouch CDP reale, 412x915).
    # Con un altro dito giu' Chromium non genera click: i pulsanti devono agire su pointerdown.
    m.set_viewport_size({'width': 412, 'height': 915}); m.wait_for_timeout(150)
    def btn(sel, id):
        bb = m.locator(sel).bounding_box(); return {'x': bb['x'] + bb['width'] / 2, 'y': bb['y'] + bb['height'] / 2, 'id': id}
    for side in ('move', 'aim'):
        for sel, nome in (('#burrow', 'Scava'), ('#attack', 'Attacco')):
            fresh()
            if sel == '#burrow': m.evaluate(LAYERS); m.wait_for_timeout(100)
            lm, ra = pads()
            hold = pt(lm, -30, 0, 61) if side == 'move' else pt(ra, 0, 0, 61)  # mira al centro: pad occupato, nessun attacco
            touch('touchStart', [hold]); m.wait_for_timeout(150); s1 = P()
            b_ = btn(sel, 62); touch('touchStart', [hold, b_]); touch('touchEnd', [b_]); m.wait_for_timeout(60); s2 = P()
            if side == 'aim':  # il pad mira resta del dito tenuto: spostato in basso, mira in basso
                hold = dict(hold, y=hold['y'] + 30); touch('touchMove', [hold])
            m.wait_for_timeout(500); s3 = P()
            done = (s1['targetZ'] == 0 and s3['targetZ'] == -38 and s3['z'] < -12) if sel == '#burrow' else (s1['cd'] == 0 and s2['cd'] > 0)
            held = s3['x'] < s1['x'] - 30 if side == 'move' else s3['ay'] > .95
            check(f'dito tenuto sul pad {side} + tap su {nome}: azione eseguita e pad ancora attivo', done and held,
                  f"targetZ={s3['targetZ']} z={s3['z']:.0f} cd {s1['cd']:.2f}->{s2['cd']:.2f} x {xs(s1, s3)} ay={s3['ay']:.2f}")
            lift()
    m.set_viewport_size(PORT); m.wait_for_timeout(150)
    check('nessun errore console mobile', not merrs, merrs[:3])
    b.close()
srv.shutdown()
fails = [r for r in res if not r[1]]
print(json.dumps({'pass': len(res) - len(fails), 'fail': len(fails)}))
sys.exit(1 if fails else 0)
