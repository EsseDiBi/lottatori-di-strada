#!/usr/bin/env python3
"""Install only on candidate branch. All anchors validated before any write."""
from pathlib import Path
import json,sys
root=Path(__file__).resolve().parents[1]
file=root/'index.html'
swfile=root/'sw.js'
s=file.read_bytes().decode('utf-8')
sw=swfile.read_bytes().decode('utf-8')
patch=json.loads((root/'prove/belgian-patch.json').read_text(encoding='utf-8'))
if 'BELGIAN_PLAYABLE1' not in s:
    for a,b in patch:
        if s.count(a)!=1: raise SystemExit('Anchor missing or ambiguous: '+a[:120])
        s=s.replace(a,b,1)
if 'lds-233-belgian' not in sw:
    if sw.count('lds-232')!=1 or sw.count("'./img/motomoto.js'")!=1:
        raise SystemExit('Service-worker anchors changed; nothing written.')
    sw=sw.replace('lds-232','lds-233-belgian',1).replace("'./img/motomoto.js'","'./img/belgian-combat.js','./img/belgian-garage.js','./img/motomoto.js'",1)
if '--check' in sys.argv:
    print('Dry run OK: index and service-worker anchors validated'); sys.exit(0)
for path,data in [(file,s),(swfile,sw)]:
    tmp=path.with_suffix(path.suffix+'.belgian.tmp')
    tmp.write_bytes(data.encode('utf-8')); tmp.replace(path)
print('Integrated candidate; browser verification required.')
