"""Build the offline snapshot manifest from the game's runtime files."""

import argparse
import hashlib
import json
from pathlib import Path


TEXT_SUFFIXES = {".css", ".html", ".js", ".json", ".svg", ".txt", ".webmanifest"}
ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "offline-assets.js"
ROOT_ASSETS = (
    "index.html",
    "scarica.html",
    "manifest.webmanifest",
    "icona-192.png",
    "icona-512.png",
    "qr-scarica.png",
    "peerjs.min.js",
    "ilpro.js",
    "forme_ilpro_metal.js",
    "metalnerd.png",
)


def sha256(path):
    if path.suffix.lower() in TEXT_SUFFIXES:
        # Git may expand the same tracked LF to CRLF on a Windows checkout.
        return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def build_manifest():
    paths = [ROOT / name for name in ROOT_ASSETS]
    paths.extend(path for path in (ROOT / "img").rglob("*") if path.is_file())
    assets = {
        path.relative_to(ROOT).as_posix(): sha256(path)
        for path in sorted(paths)
    }
    asset_json = json.dumps(assets, ensure_ascii=True, indent=2, sort_keys=True)
    version = hashlib.sha256(asset_json.encode("ascii")).hexdigest()
    indented_assets = asset_json.replace("\n", "\n  ")
    return (
        "// Generato da tools/update-offline-manifest.py.\n"
        "self.LDS_OFFLINE_MANIFEST = {\n"
        f'  version: "{version}",\n'
        f"  assets: {indented_assets}\n"
        "};\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if out of date")
    args = parser.parse_args()
    content = build_manifest()
    if args.check:
        if not MANIFEST.exists() or MANIFEST.read_text(encoding="utf-8") != content:
            parser.error("offline-assets.js non aggiornato. Esegui lo script senza --check.")
    else:
        MANIFEST.write_text(content, encoding="utf-8", newline="\n")
