"""P4 candidate browser regressions. Run python3 arena/tools/smoke_input.py.
Real Chromium keyboard/mouse events with Playwright's virtual clock (>=1.45).
Visibility is simulated in the page; no physical phone or human playtest.
Run on the integrated KO/input/reset candidate; gate_p5.py runs it as smoke-input.
"""
import functools
import http.server
import json
from pathlib import Path
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def require(ok, message):
    if not ok:
        raise AssertionError(message)


def run(page):
    def state():
        return page.evaluate('JSON.parse(JSON.stringify(window.__arena.state))')

    def advance(ms=48):
        page.clock.run_for(ms)

    def fresh():
        # Programmatic accessible reset; no pointer action or locator auto-wait.
        page.evaluate("document.querySelector('#reset').click();document.activeElement?.blur()")
        advance()
        require(state()['winner'] is None and state()['p']['cd'] == 0, 'fresh match')

    def mouse_at(selector, fx=.5, fy=.5):
        box = page.locator(selector).bounding_box()
        require(box is not None, f'missing visible element {selector}')
        page.mouse.move(box['x'] + fx * box['width'], box['y'] + fy * box['height'])

    def keyboard_tap():
        before = state()
        page.keyboard.press('Space')
        require(state() == before, 'clock must remain paused across the tap')
        advance()
        require(state()['p']['cd'] > 0, 'short Space tap lost')
        advance(550)
        require(state()['p']['cd'] == 0, 'released Space repeated')

    def mouse_tap():
        mouse_at('canvas', .9, .5)
        before = state()
        page.mouse.down()
        page.mouse.up()
        mouse_at('canvas', .1, .5)
        require(state() == before, 'clock must remain paused across the click')
        advance()
        s = state()
        p = s['p']
        require(p['cd'] > 0, 'short mouse tap lost')
        require(any(e['kind'] == 'attack' and 40 < e['x'] - p['x'] < 56
                    and abs(e['y'] - p['y']) < 5 for e in s['effects']),
                'attack did not retain the original rightward aim')
        advance(550)
        require(state()['p']['cd'] == 0, 'released mouse repeated')

    def focus_space():
        # Layer scenario: explicit abilities (P6-ROSTER-ABILITA); the default build disables #fly.
        page.evaluate("window.__arena.restart({abilities:{p:{burrow:true,fly:true},b:{burrow:true,fly:true}}})")
        advance()
        page.evaluate("document.querySelector('#fly').focus()")
        page.keyboard.press('Space')
        advance()
        p = state()['p']
        require(p['targetZ'] == 65 and p['cd'] == 0,
                'focused native button must activate once, without attacking')

    def reset_focus_space():
        # Keyboard focus on Ricomincia: first Space resets, the next must attack, not reset.
        start = state()['b']
        page.evaluate("document.querySelector('#reset').focus()")
        page.keyboard.press('Space')
        advance()
        require(state()['p']['cd'] == 0, 'focused reset must not attack')
        advance(600)
        moved = state()['b']
        require((moved['x'], moved['y']) != (start['x'], start['y']), 'CPU did not move before second Space')
        page.keyboard.press('Space')
        advance()
        s = state()
        require(s['p']['cd'] > 0, 'second Space did not attack (focus stuck on reset?)')
        require((s['b']['x'], s['b']['y']) != (start['x'], start['y']), 'second Space reset the match')

    def delayed_button():
        mouse_at('#attack')
        page.mouse.down()
        page.mouse.up()
        require(state()['p']['cd'] == 0, 'clock must remain paused across the click')
        # Clock.fast_forward fires due callbacks at most once after the jump.
        page.clock.fast_forward(250)
        require(state()['p']['cd'] > 0, 'attack lost after delayed animation frame')
        advance(550)
        require(state()['p']['cd'] == 0, 'button attack repeated after expiry')

    def reset_pending():
        page.keyboard.press('Space')
        mouse_at('#reset')
        page.mouse.down()
        page.mouse.up()
        advance()
        s = state()
        require(s['winner'] is None and s['p']['hp'] == 100 and s['p']['cd'] == 0,
                'old queued attack crossed reset')
        require(s['p']['x'] == 180, 'old movement crossed reset')

    def simulated_visibility():
        # Browser event routing, not a real OS background transition.
        require(page.evaluate("!Object.hasOwn(document,'hidden')"), 'unexpected hidden override')
        before = state()
        page.keyboard.down('d')
        try:
            page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});"
                          "document.dispatchEvent(new Event('visibilitychange'))")
            page.clock.fast_forward(1000)
            require(state() == before, 'offline match advanced while hidden')
        finally:
            page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
            page.keyboard.up('d')
        page.clock.fast_forward(1000)
        require(state() == before, 'first resumed frame consumed hidden time')
        page.keyboard.down('d')
        try:
            advance()
            require(state()['p']['x'] > before['p']['x'], 'fresh input after resume ignored')
        finally:
            page.keyboard.up('d')

    def default_layers_refused():
        # Default build (P6-GRILLOTALPA, owner order 10.12.2026): Moto Moto digs (Grillotalpa), nobody flies.
        # Vola: key, mouse and focus must not change layer. Scava: Q digs and returns; Il Pro stays on the ground.
        info = page.evaluate("""()=>['#burrow','#fly'].map(id=>{const b=document.querySelector(id);
            b.focus();const f=document.activeElement===b;b.blur();return [b.disabled,b.getAttribute('aria-disabled'),f]})""")
        (dd, da, _), (fd, fa, ff) = info
        require(not dd and da == 'false' and fd and fa == 'true' and not ff, f'layer buttons: {info}')
        page.keyboard.press('e')
        mouse_at('#fly')
        page.mouse.down()
        page.mouse.up()
        for _ in range(15):
            advance()
            s = state()
            require((s['p']['targetZ'], s['p']['z'], s['b']['z']) == (0, 0, 0), f"left the ground: {s['p']['targetZ']} {s['p']['z']} {s['b']['z']}")
        page.keyboard.press('q')
        for _ in range(40):
            advance()
        s = state()
        require(s['p']['z'] < -12 and s['b']['z'] == 0, f"Q did not dig: {s['p']['z']} {s['b']['z']}")
        page.keyboard.press('q')
        for _ in range(40):
            advance()
        require(state()['p']['z'] == 0, f"did not surface: {state()['p']['z']}")
        page.evaluate('window.__arena.restart()')

    cases = [default_layers_refused, keyboard_tap, mouse_tap, focus_space, reset_focus_space, delayed_button, reset_pending, simulated_visibility]
    results = []
    for case in cases:
        try:
            fresh()
            case()
        except AssertionError as exc:
            results.append({'name': case.__name__, 'status': 'FAIL', 'reason': str(exc)})
        else:
            results.append({'name': case.__name__, 'status': 'PASS'})
    return results


def main():
    handler = functools.partial(Quiet, directory=ROOT)
    with socketserver.TCPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch()
                try:
                    page = browser.new_page(viewport={'width': 1280, 'height': 800})
                    errors = []
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
                    page.clock.install()
                    page.goto(f'http://127.0.0.1:{server.server_address[1]}/arena/')
                    page.wait_for_function('!!window.__arena')
                    page.clock.pause_at(page.evaluate('Date.now()') + 10000)
                    results = run(page)
                    results.append({'name': 'console', 'status': 'FAIL' if errors else 'PASS', 'errors': errors})
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print(json.dumps(results, indent=2))
    return int(any(r['status'] != 'PASS' for r in results))


if __name__ == '__main__':
    raise SystemExit(main())
