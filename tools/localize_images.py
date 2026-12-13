"""
Prebacuje fotografije sa starog WordPressa u projekat.

Pronalazi sve adrese https://uddcazin.ba/wp-content/uploads/... u index.html i js/data.js,
preuzima fajlove koji još ne postoje u assets/uploads/ (ista struktura godina/mjesec),
provjerava da je svaki fajl zaista slika, pa adrese zamjenjuje lokalnim putanjama
assets/uploads/... . og:image ostaje apsolutna adresa (to zahtijevaju Facebook i ostali).

Pokretanje iz korijena projekta (nakon tools/build_data.py, ako se data.js ponovo pravi):
    python -I -X utf8 tools/localize_images.py
"""
import os
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["index.html", os.path.join("js", "data.js")]
REMOTE = "https://uddcazin.ba/wp-content/uploads/"
LOCAL = "assets/uploads/"
SITE = "https://uddcazin.ba/"
URL_RE = re.compile(re.escape(REMOTE) + r"[A-Za-z0-9/_.\-]+")
UA = "Mozilla/5.0 (compatible; site-migration-script)"


def is_image(data: bytes, ext: str) -> bool:
    if ext in ("jpg", "jpeg"):
        return data[:3] == b"\xff\xd8\xff"
    if ext == "png":
        return data[:8] == b"\x89PNG\r\n\x1a\n"
    if ext == "webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    if ext == "gif":
        return data[:6] in (b"GIF87a", b"GIF89a")
    if ext == "svg":
        text = data[:200000].decode("utf-8", "replace").lower()
        # SVG sa skriptama ili event-handlerima ne preuzimamo
        return "<svg" in text and "<script" not in text and not re.search(r"\son\w+\s*=", text) and "javascript:" not in text
    return False


def fetch(url: str):
    rel = url[len(REMOTE):]
    dest = os.path.join(ROOT, LOCAL, *rel.split("/"))
    if os.path.exists(dest):
        return url, "postoji", os.path.getsize(dest)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if not is_image(data, rel.rsplit(".", 1)[-1].lower()):
                return url, "NIJE SLIKA", 0
            tmp = dest + ".part"
            with open(tmp, "wb") as f:
                f.write(data)
            os.replace(tmp, dest)
            return url, "preuzeto", len(data)
        except Exception as e:  # mrežna greška – pokušaj ponovo
            last = e
            time.sleep(1.5 * (attempt + 1))
    return url, f"GREŠKA: {last}", 0


def main():
    texts = {f: open(os.path.join(ROOT, f), encoding="utf-8").read() for f in FILES}
    urls = sorted({u for t in texts.values() for u in URL_RE.findall(t)})
    print(f"Adresa slika: {len(urls)}")
    if not urls:
        return 0

    ok, failed, total = set(), [], 0
    with ThreadPoolExecutor(max_workers=6) as pool:
        for i, (url, status, size) in enumerate(pool.map(fetch, urls), 1):
            if status in ("preuzeto", "postoji"):
                ok.add(url)
                total += size
            else:
                failed.append((url, status))
            if i % 50 == 0 or i == len(urls):
                print(f"  {i}/{len(urls)}")

    def local(m):
        u = m.group(0)
        return LOCAL + u[len(REMOTE):] if u in ok else u

    for f, t in texts.items():
        new = URL_RE.sub(local, t)
        # og:image mora ostati apsolutna adresa
        new = re.sub(r'(<meta property="og:image" content=")' + re.escape(LOCAL), r"\1" + SITE + LOCAL, new)
        if new != t:
            with open(os.path.join(ROOT, f), "w", encoding="utf-8", newline="") as fh:
                fh.write(new)
            print(f"Ažurirano: {f}")

    print(f"Lokalno: {len(ok)} fajlova, {total / 1024 / 1024:.1f} MB")
    for url, status in failed:
        print(f"  {status}: {url}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
