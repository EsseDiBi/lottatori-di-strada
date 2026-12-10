"""P5 browser acceptance: real animation loop, read-only state, synthetic input only.
Run python3 arena/tools/smoke_terrain.py [screenshot dir].
"""
import functools, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'arena','tools','out')
os.makedirs(OUT,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
with socketserver.TCPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT)) as srv:
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_address[1]}/arena/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for name,opts in [('desktop',dict(viewport={'width':1280,'height':720})),('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True))]:
            page=browser.new_page(**opts);errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_function('window.__arena && window.__arena.state.terrain')
            def state(): return page.evaluate('JSON.parse(JSON.stringify(window.__arena.state))')
            def input_(value): page.evaluate('(v)=>window.__arena.input=v',value)
            idx=7*25+8
            assert state()['terrain']['cells'][idx]==30
            # Default build (P6-GRILLOTALPA, owner order 10.12.2026): Moto Moto digs (Grillotalpa),
            # nobody flies; the wall is still broken on foot here.
            assert state()['p']['can']=={'burrow':True,'fly':False}, state()['p']['can']
            assert page.evaluate("document.querySelector('#fly').disabled && !document.querySelector('#burrow').disabled")
            input_({'dx':1,'dy':0,'aim':{'x':272,'y':240}})
            page.wait_for_function('window.__arena.state.p.x>=238',timeout=3000)
            page.wait_for_timeout(250)
            assert 238<=state()['p']['x']<=241.01,'solid cell must stop ground movement'
            input_({'dx':0,'dy':0,'aim':{'x':272,'y':240},'attack':True})
            page.wait_for_function(f'window.__arena.state.terrain.cells[{idx}]===15',timeout=3000)
            input_({'dx':0,'dy':0,'aim':{'x':272,'y':240}})
            page.screenshot(path=os.path.join(OUT,f'p5_{name}_crack.png'))
            input_({'dx':0,'dy':0,'aim':{'x':272,'y':240},'attack':True})
            page.wait_for_function(f'window.__arena.state.terrain.cells[{idx}]===0',timeout=3000)
            input_({'dx':1,'dy':0,'aim':{'x':272,'y':240}})
            page.wait_for_function('window.__arena.state.p.x>305',timeout=3000)
            input_(None)
            page.screenshot(path=os.path.join(OUT,f'p5_{name}_passage.png'))
            page.locator('#reset').click()
            page.wait_for_function(f'window.__arena.state.terrain.cells[{idx}]===30 && window.__arena.state.p.hp===100',timeout=3000)
            assert state()['p']['can']=={'burrow':True,'fly':False} and state()['p']['z']==0
            assert not errors,errors
            print(f'PASS {name}: default build, collision, crack, destruction on foot, passage, reset, no pageerror')
            page.close()
        browser.close()
