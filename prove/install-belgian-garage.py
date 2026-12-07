#!/usr/bin/env python3
"""Wire the candidate garage into the game, without touching unrelated data.
Run from the repo root: python prove/install-belgian-garage.py
Use --check for a dry run. This does NOT install the character.
"""
import argparse
from pathlib import Path
import re
import sys
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
file = root / "index.html"
asset = root / "img/belgian-garage.js"
if not asset.is_file():
    sys.exit("Missing garage module")
source = file.read_bytes()
head = b'<!doctype html><html><head>'
hook = b'\nbuildArenas();\nif(typeof arcResult'
loader = b'<script src="img/belgian-garage.js"></script>'
register = b'\n/*BELGIAN_GARAGE1 - candidate stage only; character remains pending approved sprites.*/\nif(window.BelGianGarage){ window.BelGianGarage.register({STAGES,PAINT,BGDATA,BGIMG,THEMES,TIFLAY,TIFSPOT,FANSPOT,FANK,CROWDR,CROWDM,refresh:k=>{if(curStage===k)buildBg(k);}},document,Image); }\n'
if loader in source and register in source:
    print("Garage hook already installed.")
    sys.exit(0)
if loader in source or register in source:
    sys.exit("Partial installation: inspect before retrying.")
if source.count(head) != 1 or source.count(hook) != 1:
    sys.exit("Game structure changed: inspect anchors; no write performed.")
patched = source.replace(head, head + loader, 1).replace(hook, register + hook, 1)
assert patched.replace(loader, b'', 1).replace(register, b'', 1) == source
assert patched.count(loader) == patched.count(register) == 1
if args.check:
    print("Dry run OK. Both anchors unique; rest of index unchanged.")
else:
    temp = file.with_suffix(".html.belgian.tmp")
    temp.write_bytes(patched)
    temp.replace(file)
    print("Garage stage registered. Browser and mobile smoke tests still required.")
