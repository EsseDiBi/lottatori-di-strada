#!/usr/bin/env python3
"""Verify BEBA art, complete frame metadata and exact game HTML inside an APK."""
from pathlib import Path
import argparse, hashlib, json, zipfile

def norm(data):
    return data.replace(b"\r\n", b"\n")

def verify(apk_path, root):
    root = root.resolve()
    folder = root / "img" / "beba"
    files = sorted(p for p in folder.rglob("*") if p.is_file())
    assert len([p for p in files if p.suffix.lower() == ".png"]) >= 11, "Incomplete BEBA raster set"
    files.append(root / "img" / "beba.js")
    meta = json.loads((folder / "frames.json").read_text(encoding="utf-8"))
    assert all(len(meta["forms"][f]) >= 37 for f in ("base", "evolved")), "Incomplete BEBA body poses"
    assert len(meta["companions"]) == 8 and len(meta["effects"]) >= 12 and len(meta["lettering"]) >= 8
    html = norm((root / "index.html").read_bytes())
    script = norm((root / "img" / "beba.js").read_bytes())
    assert b"img/beba.js" in html and b"Beba" in html, "BEBA not registered"
    for marker in (b"__bebaTest", b"beba-review.html", b"127.0.0.1:4178", b"C:/Users/ssoar"):
        assert marker not in html and marker not in script, "Preview/debug dependency leaked: " + repr(marker)
    assert html.count(b"<head>") == html.count(b"</body>") == 1
    expected = html.replace(b"<head>", b'<head><meta name="lds-apk" content="1"><script src="android-bootstrap.js" defer></script>', 1)
    expected = expected.replace(b"</body>", b"<style>#ldsInstall{display:none!important}</style></body>", 1)
    with zipfile.ZipFile(apk_path) as z:
        assert z.testzip() is None and len(z.namelist()) == len(set(z.namelist()))
        assert norm(z.read("assets/public/index.html")) == expected, "APK HTML differs from BEBA candidate"
        checked = []
        for p in files:
            rel = p.relative_to(root).as_posix()
            actual, local = z.read("assets/public/" + rel), p.read_bytes()
            if p.suffix.lower() in (".js", ".json"):
                actual, local = norm(actual), norm(local)
            assert actual == local, "APK differs: " + rel
            checked.append(rel)
    print("OK", len(checked), "BEBA files and exact HTML;", hashlib.sha256(Path(apk_path).read_bytes()).hexdigest())
    return checked

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--root", type=Path, default=Path("."))
    args = parser.parse_args()
    verify(args.apk, args.root)
