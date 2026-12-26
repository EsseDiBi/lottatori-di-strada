#!/usr/bin/env python3
'''Verify BEBO exact assets from the revision for the built and released APK.'''
from pathlib import Path
import argparse, hashlib, zipfile
p=argparse.ArgumentParser(); p.add_argument('apk',type=Path); p.add_argument('--root',type=Path,default=Path('.')); args=p.parse_args(); root=args.root
assets=sorted((root/'img/bebo').rglob('*.png')); assert len(assets)>=68, 'Incomplete BEBO asset set'; assets.extend([root/'img/bebo.js',root/'img/finali/bebo.png'])
html=(root/'index.html').read_bytes(); assert b'img/bebo.js' in html and b'BEBO' in html; assert html.count(b'<head>')==html.count(b'</body>')==1
expected=html.replace(b'<head>',b'<head><meta name="lds-apk" content="1"><script src="android-bootstrap.js" defer></script>',1).replace(b'</body>',b'<style>#ldsInstall{display:none!important}</style></body>',1)
with zipfile.ZipFile(args.apk) as z:
    assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
    assert z.read('assets/public/index.html')==expected, 'APK HTML differs from BEBO release'
    for path in assets:
        rel=path.relative_to(root).as_posix(); assert z.read('assets/public/'+rel)==path.read_bytes(), 'APK differs: '+rel
    print('OK',len(assets),'BEBO assets and exact HTML',hashlib.sha256(args.apk.read_bytes()).hexdigest())
