"""
Generiše js/data.js iz stvarnih objava sa https://uddcazin.ba (WordPress REST API).

Upotreba:
    python -X utf8 tools/build_data.py                 # preuzme objave direktno sa uddcazin.ba
    python -X utf8 tools/build_data.py <folder-sa-json> # koristi već preuzete posts*.json fajlove

Šta skripta radi:
  * čita objave (naslov, datum, kategorije, puni tekst, slike, YouTube video),
  * bira objave navedene u NEWS_IDS / LIB_IDS / ARCHIVE_IDS,
  * za svaku sliku računa URL pune veličine i manje verzije (iz WordPress srcset-a),
  * upisuje sve u js/data.js (window.UDC) koji koristi js/main.js.

Ništa se ne izmišlja: tekstovi su preuzeti doslovno, uz tri tehničke izmjene:
  - naslovi pisani VELIKIM SLOVIMA prevedeni su u rečeničnu veličinu (TITLES), radi čitljivosti,
  - „matematička“ podebljana Unicode slova (𝐊𝐨𝐚𝐥𝐢𝐜𝐢𝐣𝐚) pretvorena su u obična slova (čitači ekrana),
  - izbačeni su prazni ostaci galerija (npr. samo „V“, „VI“, „2. 3. 4.“).
"""
import html
import json
import re
import sys
import unicodedata
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "js" / "data.js"
API = "https://uddcazin.ba/wp-json/wp/v2/posts?per_page=40&page={page}&_embed=wp:featuredmedia,wp:term"

# Objave koje se prikazuju u sekciji „Vijesti i objave“ (redoslijed = po datumu).
NEWS_IDS = [1881, 1865, 1788, 1765, 1759, 1750, 1722, 1717, 1713, 1706, 1701, 1691,
            1688, 1681, 1675, 1671, 1614, 1610, 1597, 1587, 1571, 1564, 1541, 1538, 1521, 1509, 910]
# Objave koje služe kao „biblioteka“ (O distrofiji, O nama) – otvaraju se u istom pregledu.
LIB_IDS = [112, 772, 24, 31, 41, 37]
# Arhiva: starije objave (2021–2024). Fotografije iz njih nisu sačuvane (vodile su na ugašeni
# domen udruzenjedistroficaracazin.com ili na istekle Facebook adrese), pa se prenosi tekst i video.
ARCHIVE_IDS = [1020, 1017, 1004, 993, 980, 896, 877, 861, 855, 845, 827, 814, 809, 802, 769,
               731, 724, 683, 667, 657, 647, 635, 628, 621, 618, 600, 594, 582, 573, 561,
               1439, 547, 520, 508, 500, 495, 480, 470, 448, 424, 394, 209, 205, 72, 66, 15]
# Nisu prenesene jer nemaju sadržaja koji se može prikazati (samo naslov i izgubljene slike/fajlovi):
# 310, 306, 301, 295, 227 (brošure), 143, 124, 43, 328, 134 (galerije), 490, 460 (slika dokumenta),
# 39 („PROBA“, kopija objave 424). Njihove stare adrese preusmjerava tools/build_redirects.py.

# Naslovi u rečeničnoj veličini slova (izvorni naslovi su često VELIKIM SLOVIMA).
TITLES = {
    1881: "IV Kongres osoba s invaliditetom BiH i ostale aktivnosti",
    1865: "Naša aktivna jesen se nastavlja",
    1788: "Pogledajte kako je izgledalo naše ljeto",
    1765: "30 dana borbe, zagovaranja i promjena za osobe sa invaliditetom i rijetkim bolestima",
    1759: "Participacija pacijenata kao temelj modernog zdravstva",
    1750: "XII redovna skupština i IV tradicionalni iftar Udruženja distrofičara Cazin",
    1722: "Organizacija obilježavanja Međunarodnog dana rijetkih bolesti u Sarajevu",
    1717: "Financiranje invalidskih udruženja u Cazinu",
    1713: "Uspješno završena 2025. i početa 2026. godina",
    1706: "U susret Međunarodnom danu osoba s invaliditetom 2025.",
    1701: "Uspješnost kampanje „Budite naša snaga“ – invalidska udruženja u Cazinu i budžetsko financiranje",
    1691: "Bez održivog financiranja nema inkluzivnog društva – apel invalidskih udruženja vlastima",
    1688: "U Cazinu uručena inicijativa za bolje finansiranje invalidskih udruženja",
    1614: "Kako smo obilježili Sedmicu borbe protiv distrofije 2025.",
    1610: "Sedmica borbe protiv distrofije",
    1597: "Forum sa građanima „Budite naša snaga“",
    1587: "Drugi mjesec kampanje „Budite naša snaga“",
    1571: "Skupština i jačanje kapaciteta Unije OOSI u BiH",
    1541: "Kampanja „Budite naša snaga“",
    1521: "Koalicija za zdravlje „SALUS“ – novo poglavlje u zagovaranju kvalitetnijih zdravstvenih usluga",
    1509: "Svjetski dan zdravlja – HealthFest",
    112: "To smo mi",
    772: "10 uspješnih godina djelovanja",
    24: "Šta je distrofija",
    31: "Podjela mišićnih distrofija",
    41: "Pitanja i odgovori o mišićnoj distrofiji",
    37: "Socijalna integracija",
    # Objave iz 2025. dodane naknadno
    1681: "Inicijativa za bolje financiranje invalidskih udruženja",
    1675: "Osnov za budžetska financiranja invalidskih udruženja",
    1671: "„Budite naša snaga“ prije ljetnje pauze",
    1564: "Programske pripreme za Sedmicu borbe protiv distrofije",
    1538: "11. redovna izvještajna skupština i 2. tradicionalni iftar članova",
    910: "Zajedno aktivni zajedno slobodni",
    # Arhiva
    1020: "Šta smo to radili ljetos",
    1017: "Projekat „Glasaj za život“",
    1004: "Podigni svoj glas – glasaj za Duchenne",
    993: "Rad i djelovanje udruženja",
    980: "Završen projekat „Zajedno aktivni zajedno slobodni“",
    896: "Zajedno aktivni zajedno slobodni",
    877: "10. redovna skupština i zajednički iftar za članove udruženja i njihove porodice",
    861: "Nastavljamo priču o personalnoj asistenciji",
    855: "Javni poziv za mlade od 18 – 35 godina za besplatnu edukaciju pružanja usluge personalne asistencije",
    845: "Sastanak u Federalnom ministarstvu zdravstva – tražimo sistemska rješenja",
    827: "10 godina medicinske rehabilitacije i banjskog liječenja",
    814: "S potpisom ugovora za dva nova projekta optimistično u 2024.",
    809: "Uspješno završavamo 2023. godinu",
    802: "Zahvaljujući finansijskoj podršci Grada Cazina i Vlade USK-a uspješno privodimo kraju 2023. godinu",
    769: "Potpisan ugovor za nove projekte: prevencija ovisnosti o alkoholu, kocki i opijatima čije konzumiranje se uzima kao razlog socijalne isključenosti zbog invaliditeta",
    731: "Edukacijom, sportskom, rekreativnom i zdravstvenom reprodukcijom obilježili smo Sedmicu borbe protiv distrofije 2023.",
    724: "Brošura o zaštiti osoba s invaliditetom u vrijeme katastrofa",
    683: "Aktivnosti projekta socijalne reprodukcije osoba s invaliditetom",
    667: "Završen projekat „Bez asistencije nema egzistencije“",
    657: "Prezentacijom novih projekata i redovnom skupštinom završili 2022. i počeli 2023.",
    647: "Socijalnom reprodukcijom do održive socijalne uključenosti osoba s invaliditetom",
    635: "Distrofičari Cazina počinju drugi projekat u 2022. financiran sredstvima Evropske unije",
    628: "Četvrtom radionicom završene edukacije personalnih asistenata",
    621: "Treća edukacija personalnih asistenata za osobe sa invaliditetom u Cazinu",
    618: "Personalna asistencija i pomoć u kući za osobe sa invaliditetom u Cazinu",
    600: "Nastavak aktivnosti servisa personalne asistencije za OSI u Cazinu",
    594: "Medijska pratnja: prva edukativna radionica za članove udruženja u sklopu projekta „Bez asistencije nema egzistencije“",
    582: "Personalna asistencija za osobe sa invaliditetom u Cazinu",
    573: "Probudimo svijest o neuromišićnim oboljenjima",
    561: "Personalna asistencija za osobe sa invaliditetom",
    1439: "Niz uspješnih aktivnosti u mjesecu kojem se obilježava Sedmica borbe protiv distrofije",
    547: "Bajram šerif mubarek olsun",
    520: "Početak aktivnosti nabavke vozila za prevoz osoba u invalidskim kolicima",
    508: "Osnaživanje kapaciteta za socijalno uključivanje osoba sa invaliditetom",
    500: "U susret novim zapošljavanjima osoba sa invaliditetom",
    495: "Pokrenuta inicijativa za povisivanje neratnih invalidnina u FBiH i uvrštavanja OSI 60–80% u primanja po osnovi invaliditeta",
    480: "Još jedna elektromotorna invalidska kolica za distrofičare Cazina",
    470: "Međunarodni dan rijetkih bolesti u BiH",
    448: "Formiran Savez za rijetke bolesti Bosne i Hercegovine",
    424: "Liječenje",
    394: "Dodijeljeno još jedno specijalno orto/medicinsko pomagalo",
    209: "Humanitarne aktivnosti „Zajedno u BiH“",
    205: "Dodijeljena još jedna elektromotorna invalidska kolica",
    72: "Nastavlja se dodjela invalidskih kolica i drugih pomagala",
    66: "Novi projekti, nove aktivnosti",
    15: "Aktivnosti socijalne reprodukcije oboljelih od distrofije",
}

# Naslovna fotografija objave: (id objave, redni broj fotografije u objavi, počevši od 0).
# Ako nije navedeno, koristi se istaknuta slika (featured image) iz WordPressa.
COVERS = {
    1881: 0, 1865: 0, 1788: 26, 1765: 4, 1750: 1, 1722: 4, 1614: 22,
    1597: 5, 1587: 0, 1541: 1, 1521: 0, 1509: 0,
}

# Galerija: (id objave, redni broj fotografije, alt tekst).
# Alt tekstovi opisuju ono što je vidljivo na fotografiji i događaj iz objave.
GALLERY = [
    (1881, 0, "Grupna fotografija učesnika IV Kongresa osoba s invaliditetom BiH u Neumu"),
    (1881, 3, "Radni dio Kongresa: učesnici za stolovima u konferencijskoj sali"),
    (1865, 0, "Članovi i saradnici udruženja na jesenjem okupljanju"),
    (1788, 26, "Članovi udruženja, porodice i djeca na zajedničkoj fotografiji u sali"),
    (1788, 8, "Članovi i prijatelji udruženja sa zastavama Bosne i Hercegovine"),
    (1788, 27, "Zajednička fotografija učesnika ljetnog skupa u konferencijskoj sali"),
    (1765, 4, "Učesnici sa uručenim priznanjem tokom aktivnosti u Sarajevu"),
    (1750, 1, "Članovi i gosti za stolovima na IV tradicionalnom iftaru u restoranu Divan u Cazinu"),
    (1722, 4, "Grupna fotografija učesnika obilježavanja Međunarodnog dana rijetkih bolesti u Sarajevu"),
    (1722, 1, "Publika na konferenciji povodom Međunarodnog dana rijetkih bolesti"),
    (1614, 22, "Članovi udruženja, među njima korisnici invalidskih kolica, za stolovima u svečanoj sali u Fojnici"),
    (1614, 18, "Partija šaha na šahovskom turniru „Ne sami zajedno je lakše“"),
    (1614, 30, "Učesnik u elektromotornim invalidskim kolicima nastupa s mikrofonom u zabavnom programu"),
    (1614, 16, "Učesnici Sedmice borbe protiv distrofije sa dodijeljenim zahvalnicama"),
    (1597, 5, "Javna tribina „Budite naša snaga“ u kino sali Centra za kulturu u Cazinu"),
    (1587, 0, "Radni sastanak kampanje „Budite naša snaga“; jedan od učesnika koristi invalidska kolica"),
    (1521, 0, "Sastanak Koalicije za zdravlje „SALUS“ u Sarajevu"),
    (1509, 0, "Učesnici obilježavanja Svjetskog dana zdravlja – HealthFest u Evropskoj kući u Sarajevu"),
]

# Fotografije za hero slajder (ispisuju se u konzolu radi provjere URL-ova u index.html).
HERO = [(1614, 22), (1881, 0), (1722, 4), (1597, 5)]

CAT_NAMES = {
    "VIJESTI": "Vijesti",
    "GALERIJA": "Galerija",
    "LIJEČENJE": "Liječenje",
    "MEDICINSKA REHABILITACIJA": "Medicinska rehabilitacija",
    "PERSONALNA ASISTENCIJA I SERVISI PODRŠKE": "Personalna asistencija",
    "SPORT": "Sport",
    "REKREACIJA": "Rekreacija",
    "SOCIJALNA REPRODUKCIJA": "Socijalna reprodukcija",
    "DISTROFIJA": "Distrofija",
    "PROGRAM PODRŠKE": "Program podrške",
    "PROBLEM SOCIJALNE INTEGRACIJE": "Socijalna integracija",
    "BROŠURE": "Brošure",
    "AKTIVNOSTI": "Aktivnosti",
    "O NAMA": "O nama",
    "EDUKACIJA": "Edukacija",
    "ORTOPEDSKA POMAGALA": "Ortopedska pomagala",
}

BLOCK = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "figcaption", "blockquote"}
JUNK = re.compile(r"^[\s\dIVXLC.,:;\-–—•*]*$")


def demath(text):
    """Pretvara matematička Unicode slova (U+1D400–U+1D7FF) u obična."""
    return "".join(unicodedata.normalize("NFKC", c) if 0x1D400 <= ord(c) <= 0x1D7FF else c for c in text)


def pick(srcset, target):
    """Iz srcset-a bira URL čija je širina najbliža ciljnoj (ali ne manja ako postoji veća)."""
    cands = []
    for part in (srcset or "").split(","):
        bits = part.strip().split()
        if len(bits) == 2 and bits[1].endswith("w"):
            cands.append((int(bits[1][:-1]), bits[0]))
    if not cands:
        return None, 0
    bigger = sorted([c for c in cands if c[0] >= target])
    w, url = bigger[0] if bigger else max(cands)
    return url, w


class Ext(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks, self.buf, self.cur = [], [], None
        self.imgs, self.iframes, self.skip = [], [], 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style"):
            self.skip += 1
        if tag in BLOCK:
            self.flush()
            self.cur = tag
        if tag == "br":
            self.buf.append("\n")
        if tag == "img":
            src = a.get("src") or ""
            if "s.w.org" in src or "emoji" in src or "wp-smiley" in (a.get("class") or ""):
                self.buf.append(a.get("alt", "").replace("\\", "").strip('"'))  # emoji ostaje u tekstu
                return
            srcset = a.get("srcset") or ""
            full, fw = pick(srcset, 10**6)
            mid, _ = pick(srcset, 1000)
            thumb, _ = pick(srcset, 300)
            try:
                w, h = int(a.get("width") or 0), int(a.get("height") or 0)
            except ValueError:
                w, h = 0, 0
            im = {"full": full or src, "mid": mid or src, "thumb": thumb or src}
            # Neke stare objave imaju pokvarene adrese (ostaci navodnika, stari domen) – preskačemo ih
            if not all(re.fullmatch(r"https://uddcazin\.ba/wp-content/uploads/[\w./-]+", u) for u in im.values()):
                return
            im["ratio"] = round(w / h, 3) if w and h else None
            self.imgs.append(im)
        if tag == "iframe":
            s = a.get("src") or a.get("data-src") or ""
            if s:
                self.iframes.append(s.split("?")[0])

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip -= 1
        if tag in BLOCK:
            self.flush()

    def handle_data(self, data):
        if not self.skip:
            self.buf.append(data)

    def flush(self):
        t = "".join(self.buf)
        t = re.sub(r'\\(?=["“”„\'])', "", t)  # ostaci escapovanja iz starih objava: \" -> "
        t = re.sub(r"[ \t\r\f\v ]+", " ", t)
        t = re.sub(r" *\n *", "\n", t).strip()
        t = re.sub(r"\n{2,}", "\n", t)
        if t and not JUNK.match(t):
            tag = self.cur or "p"
            kind = "h" if tag.startswith("h") else ("li" if tag == "li" else "p")
            self.blocks.append([kind, demath(t)])
        self.buf, self.cur = [], None


def load(src_dir):
    posts = []
    if src_dir:
        for f in sorted(Path(src_dir).glob("posts*.json")):
            posts += json.loads(f.read_text(encoding="utf-8"))
        return posts
    page = 1
    while True:
        req = urllib.request.Request(API.format(page=page), headers={"User-Agent": "Mozilla/5.0 (uddcazin-redesign)"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                chunk = json.loads(r.read().decode("utf-8"))
        except Exception:
            break
        if not chunk:
            break
        posts += chunk
        page += 1
    return posts


def excerpt_from(blocks, limit=230):
    for kind, text in blocks:
        if kind != "p" or len(text) < 60:
            continue
        letters = [c for c in text if c.isalpha()]
        if letters and sum(c.isupper() for c in letters) / len(letters) > 0.5:
            continue  # preskače pasuse pisane velikim slovima
        text = text.replace("\n", " ")
        if len(text) <= limit:
            return text
        cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;:–- ")
        return cut + "…"
    return ""


def build(posts):
    by_id = {p["id"]: p for p in posts}
    out_posts = []
    images_by_id = {}
    for pid in NEWS_IDS + LIB_IDS + ARCHIVE_IDS:
        p = by_id.get(pid)
        if not p:
            print("UPOZORENJE: objava", pid, "nije pronađena", file=sys.stderr)
            continue
        e = Ext()
        e.feed(p["content"]["rendered"])
        e.flush()
        images_by_id[pid] = e.imgs
        emb = p.get("_embedded", {})
        featured = None
        if emb.get("wp:featuredmedia"):
            m = emb["wp:featuredmedia"][0]
            # SVG kao istaknuta slika je logo (npr. demo logo WordPress teme), ne fotografija
            if isinstance(m, dict) and m.get("source_url") and not m["source_url"].lower().endswith(".svg"):
                sizes = m.get("media_details", {}).get("sizes", {})
                featured = {
                    "full": m["source_url"],
                    "mid": (sizes.get("large") or sizes.get("medium_large") or {}).get("source_url") or m["source_url"],
                    "thumb": (sizes.get("medium_large") or sizes.get("medium") or {}).get("source_url") or m["source_url"],
                }
        cats = []
        if emb.get("wp:term"):
            for t in emb["wp:term"][0]:
                name = html.unescape(t["name"])
                if name in CAT_NAMES:
                    cats.append(CAT_NAMES[name])
        cover = None
        if pid in COVERS and COVERS[pid] < len(e.imgs):
            cover = {k: e.imgs[COVERS[pid]][k] for k in ("full", "mid", "thumb")}
        elif featured:
            cover = featured
        title = TITLES.get(pid) or demath(html.unescape(re.sub(r"<[^>]+>", "", p["title"]["rendered"]))).strip()
        letters = lambda x: re.sub(r"[^\w]|\d|_", "", x).lower()
        if e.blocks and letters(e.blocks[0][1]) == letters(title):
            e.blocks.pop(0)  # prvi blok samo ponavlja naslov
        out_posts.append({
            "id": pid,
            "date": p["date"][:10],
            "title": title,
            "cats": cats,
            "lib": pid in LIB_IDS,
            "archive": pid in ARCHIVE_IDS,
            "cover": cover,
            "excerpt": excerpt_from(e.blocks),
            "blocks": e.blocks,
            "images": [{k: im[k] for k in ("full", "mid", "thumb")} for im in e.imgs],
            "videos": [s for s in e.iframes if "youtube" in s],
        })

    gallery = []
    for pid, idx, alt in GALLERY:
        imgs = images_by_id.get(pid) or []
        if idx < len(imgs):
            im = imgs[idx]
            gallery.append({"post": pid, "full": im["full"], "mid": im["mid"], "thumb": im["thumb"], "alt": alt})
        else:
            print("UPOZORENJE: galerija", pid, idx, "ne postoji", file=sys.stderr)

    print("HERO slike:")
    for pid, idx in HERO:
        imgs = images_by_id.get(pid) or []
        if idx < len(imgs):
            print(" ", pid, idx, imgs[idx]["full"], "| mid:", imgs[idx]["mid"])
    return out_posts, gallery


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    posts = load(src)
    if not posts:
        sys.exit("Nema objava – provjerite vezu ili putanju.")
    out_posts, gallery = build(posts)
    out_posts.sort(key=lambda r: r["date"], reverse=True)
    payload = {"posts": out_posts, "gallery": gallery}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "/* AUTOMATSKI GENERISANO: tools/build_data.py (WordPress REST API).\n"
        "   Ne uređivati ručno; izmijenite skriptu i ponovo je pokrenite. */\n"
        "window.UDC = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8",
    )
    print(f"Upisano {len(out_posts)} objava i {len(gallery)} fotografija u {OUT}")


if __name__ == "__main__":
    main()
