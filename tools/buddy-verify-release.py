"""Compare the published BUDDY + CAFONI website/APK with an approved snapshot."""

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import urllib.request
import zipfile


SITE = "https://essedibi.github.io/lottatori-di-strada/"
RELEASE = "https://api.github.com/repos/EsseDiBi/lottatori-di-strada/releases/tags/android"
TEXT_SUFFIXES = {".js", ".html", ".json", ".css", ".svg", ".txt", ".webmanifest"}


def request(url):
    return urllib.request.Request(url, headers={
        "User-Agent": "BUDDY-release-verification",
        "Cache-Control": "no-cache",
    })


def get(url):
    with urllib.request.urlopen(request(url), timeout=90) as response:
        return response.read()


def download(url, destination):
    digest = hashlib.sha256()
    with urllib.request.urlopen(request(url), timeout=180) as response:
        with destination.open("wb") as stream:
            while chunk := response.read(1024 * 1024):
                stream.write(chunk)
                digest.update(chunk)
    return digest.hexdigest()


def normalized(data, name):
    return data.replace(b"\r\n", b"\n") if Path(name).suffix.lower() in TEXT_SUFFIXES else data


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify(snapshot, commit, out, include_apk):
    if not re.fullmatch(r"[0-9a-fA-F]{40}", commit):
        raise ValueError("--commit must be a complete 40-character commit SHA")
    for folder in ("buddy", "cafoni"):
        if not (snapshot / "img" / folder).is_dir():
            raise FileNotFoundError("Snapshot lacks img/" + folder)
    out.mkdir(parents=True, exist_ok=True)
    report = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "commit": commit,
        "snapshot": str(snapshot),
        "site": SITE,
        "web": {},
        "apk": None,
        "ok": False,
    }
    files = ["index.html", "offline-assets.js", "img/buddy.js", "img/cafoni.js",
             "img/arene/bustoarsizio.jpg"]
    for folder in ("buddy", "cafoni"):
        files.extend(p.relative_to(snapshot).as_posix()
                     for p in sorted((snapshot / "img" / folder).rglob("*")) if p.is_file())
    report["expected_files"] = files
    try:
        for name in files:
            public = normalized(get(SITE + name + "?release=" + commit[:12]), name)
            expected = normalized((snapshot / name).read_bytes(), name)
            if public != expected:
                raise AssertionError("Public file differs: " + name)
            report["web"][name] = digest(public)
        print("WEB PASS:", len(files), "files match approved BUDDY + CAFONI snapshot", flush=True)

        if include_apk:
            release = json.loads(get(RELEASE))
            if commit not in (release.get("body") or ""):
                raise AssertionError("Android release is still from a different commit")
            asset = next((a for a in release["assets"]
                          if a["name"] == "lottatori-di-strada.apk"), None)
            if asset is None:
                raise AssertionError("Android release has no lottatori-di-strada.apk asset")
            url = asset["browser_download_url"]
            if not url.startswith("https://github.com/EsseDiBi/lottatori-di-strada/releases/download/"):
                raise AssertionError("Unexpected APK download URL: " + url)
            apk_path = out / "lottatori-di-strada.apk"
            apk_hash = download(url + "?release=" + commit[:12], apk_path)
            if apk_path.stat().st_size != asset["size"]:
                raise AssertionError("APK download size differs from release asset metadata")
            checked = {}
            with zipfile.ZipFile(apk_path) as apk:
                prefix = "assets/public/"
                index = normalized(apk.read(prefix + "index.html"), "index.html").decode("utf-8")
                if 'src="img/buddy.js?v=1"' not in index or 'src="img/cafoni.js?v=1"' not in index:
                    raise AssertionError("APK HTML does not load both BUDDY and CAFONI")
                index, auto_count = re.subn(r"<script>/\*AUTOAGG1\*/.*?</script>", "", index,
                                          count=1, flags=re.S)
                style = '<style>#ldsInstall{display:none!important}</style>'
                if auto_count != 1 or index.count(style) != 1:
                    raise AssertionError("APK does not contain exactly the expected workflow patches")
                index = index.replace(style, "", 1)
                expected_index = normalized((snapshot / "index.html").read_bytes(), "index.html").decode("utf-8")
                if index != expected_index:
                    raise AssertionError("APK game index differs beyond the two workflow patches")
                for name in files:
                    # The existing Android pipeline copies img/ but not offline-assets.js.
                    if not name.startswith("img/"):
                        continue
                    data = normalized(apk.read(prefix + name), name)
                    if data != normalized((snapshot / name).read_bytes(), name):
                        raise AssertionError("APK differs: " + name)
                    checked[name] = digest(data)
            report["apk"] = {
                "url": url,
                "release_body": release["body"],
                "asset_id": asset["id"],
                "size": apk_path.stat().st_size,
                "sha256": apk_hash,
                "index_matches_after_workflow_patches": True,
                "files": checked,
            }
            print("APK PASS:", len(checked), "BUDDY + CAFONI files, shared arena and complete index match", flush=True)
        report["ok"] = True
    except Exception as error:
        report["error"] = str(error)
        raise
    finally:
        (out / "verification.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                                               encoding="utf-8")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--snapshot", default="release-buddy")
    parser.add_argument("--commit", required=True)
    parser.add_argument("--apk", action="store_true")
    parser.add_argument("--out", default=str(Path(__file__).resolve().parents[1] /
                                             "prove" / "buddy" / "release-verification"))
    args = parser.parse_args()
    verify(Path(args.snapshot).resolve(), args.commit, Path(args.out).resolve(), args.apk)
