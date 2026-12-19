#!/usr/bin/env python3
"""Verify exact ER MATRICOLA content of the newly assembled/downloaded Capacitor APK.

Run from the root of the same (complete) repository revision used by the build:
  python3 prove/verify-ermatricola-apk.py lottatori-di-strada.apk
Reads only. Compatible with the existing Android workflow's two HTML injections.
"""
import argparse
import hashlib
import pathlib
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument("apk", type=pathlib.Path)
parser.add_argument("--root", type=pathlib.Path, default=pathlib.Path("."))
args = parser.parse_args()
root = args.root
prefix = "assets/public/"
pngs = sorted((root / "img/ermatricola").rglob("*.png"))
assert pngs, "ER MATRICOLA assets missing"
assert (root / "img/finali/ermatricola.png").is_file(), "R3 trophy illustration missing"
paths = pngs + [root / "img/ermatricola.js", root / "img/finali/ermatricola.png"]
if (root / "app-android/bootstrap.js").is_file():
    paths.append(root / "app-android/bootstrap.js")
apk_hash = hashlib.sha256(args.apk.read_bytes()).hexdigest()
original = (root / "index.html").read_bytes()
assert original.count(b"<head>") == 1 and original.count(b"</body>") == 1
expected = original.replace(b"<head>", b'<head><meta name="lds-apk" content="1"><script src="android-bootstrap.js" defer></script>', 1).replace(
    b"</body>", b'<style>#ldsInstall{display:none!important}</style></body>', 1)
with zipfile.ZipFile(args.apk) as z:
    assert z.testzip() is None, "APK ZIP CRC failure"
    assert len(set(z.namelist())) == len(z.namelist()), "Duplicate APK archive path"
    assert z.read(prefix + "index.html") == expected, "APK contains a different HTML revision (excluding expected bootstrap injections)"
    for p in paths:
        rel = p.relative_to(root).as_posix()
        if rel == "app-android/bootstrap.js":
            rel = "android-bootstrap.js"
        data = p.read_bytes()
        same = z.read(prefix + rel) == data
        assert same, f"APK asset differs from repo: {rel}"
        print(f"OK {hashlib.sha256(data).hexdigest()} {rel}")
print(f"OK index.html (exact revision + expected Android bootstrap)")
print(f"OK {len(paths)} assets + HTML; APK SHA-256 {apk_hash}; bytes={args.apk.stat().st_size}")
