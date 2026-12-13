"""
Pravi .htaccess s 301-preusmjerenjima sa starih WordPress adresa na novu stranicu.

Ulaz:
  tools/old_site_urls.json  – snimak starih adresa (objave, kategorije, stranice)
  js/data.js                – objave koje postoje na novoj stranici
Izlaz:
  .htaccess                 – postavlja se u korijen domena zajedno s index.html

Pokretanje iz korijena projekta:
    python -I -X utf8 tools/build_redirects.py           # pravi .htaccess
    python -I -X utf8 tools/build_redirects.py --test    # pravi .htaccess i provjerava pravila
"""
import json
import os
import re
import sys
from urllib.parse import unquote_to_bytes, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD = os.path.join(ROOT, "tools", "old_site_urls.json")
DATA = os.path.join(ROOT, "js", "data.js")
OUT = os.path.join(ROOT, ".htaccess")

# Sekcije nove stranice za kategorije starog sajta (sve ostalo ide na #vijesti)
DISTROFIJA = {"distrofija", "sta-je-distrofija", "podjel-misicnih-distrofija", "pitanja", "problem-socijalne-integracije"}
PROGRAMI = {"program-podrske", "personalna-asistencija-i-servisi-podrske", "ortopedska-pomagala", "medicinska-rehabilitacija"}
CATEGORY_TARGET = {"o-nama": "/#o-nama", "galerija": "/#galerija"}
CATEGORY_TARGET.update({s: "/#o-distrofiji" for s in DISTROFIJA})
CATEGORY_TARGET.update({s: "/#aktivnosti" for s in PROGRAMI})

# Objave koje nisu prenesene jer su kopija druge objave: stari id -> id prenesene objave
ALIASES = {39: 424}  # „PROBA“ (/lijecenje/) je testna kopija objave „Liječenje“

# WordPress stranice (/contact/, /about-us/ i demo stranice teme)
PAGE_TARGET = {"contact": "/#kontakt", "about-us": "/#o-nama"}

R = "[R=301,L,NE,QSD]"  # QSD: briše ?fbclid=… i slično, inače bi završilo iza #objava-ID


def path_of(link: str) -> bytes:
    """Dekodirana putanja bez početne i završne kose crte (kao što je vidi mod_rewrite u .htaccess)."""
    return unquote_to_bytes(urlsplit(link).path).strip(b"/")


def rx(path: bytes) -> str:
    """Bajtovi putanje -> PCRE izraz; ne-ASCII bajtovi (emoji u slugu) kao \\xHH, pa je fajl čisti ASCII."""
    out = []
    for b in path:
        c = chr(b)
        if c.isascii() and (c.isalnum() or c in "-_/"):
            out.append(c)
        elif c.isascii():
            out.append("\\" + c)
        else:
            out.append(f"\\x{b:02X}")
    return "".join(out)


def load_site_ids():
    s = open(DATA, encoding="utf-8").read()
    data = json.loads(s[s.index("{"):s.rindex("}") + 1])
    return {p["id"] for p in data["posts"]}


def build():
    old = json.load(open(OLD, encoding="utf-8"))
    on_site = load_site_ids()
    cat_slug = {c["id"]: c["slug"] for c in old["categories"]}

    def post_target(p):
        if p["id"] in on_site:
            return f"/#objava-{p['id']}"
        if ALIASES.get(p["id"]) in on_site:
            return f"/#objava-{ALIASES[p['id']]}"
        slugs = {cat_slug.get(c) for c in p["categories"]}
        if "o-nama" in slugs:
            return "/#o-nama"
        if slugs & DISTROFIJA:
            return "/#o-distrofiji"
        if slugs & PROGRAMI:
            return "/#aktivnosti"
        if "galerija" in slugs:
            return "/#galerija"
        return "/#vijesti"

    rules = []  # (komentar, uslov upita ili None, obrazac, cilj, zastavice)
    L = []
    w = L.append
    w("# ===========================================================================")
    w("# Udruženje distrofičara Cazin – uddcazin.ba")
    w("# GENERISANO: tools/build_redirects.py – ne uređivati ručno.")
    w("#")
    w("# Ako WordPress ostaje u istom folderu: ovaj sadržaj ide IZNAD bloka")
    w("# „# BEGIN WordPress“, a taj blok ostaje kakav jeste.")
    w("# ===========================================================================")
    w("")
    w("# Početna stranica je statični index.html (a ne WordPressov index.php)")
    w("DirectoryIndex index.html index.php")
    w("")
    w("# Kompresija teksta (HTML, CSS, JS – js/data.js je oko 300 KB)")
    w("<IfModule mod_deflate.c>")
    w("AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json image/svg+xml")
    w("</IfModule>")
    w("")
    w("<IfModule mod_rewrite.c>")
    w("RewriteEngine On")
    w("RewriteBase /")
    w("")

    posts = old["posts"]
    here = [p for p in posts if p["id"] in on_site]
    gone = [p for p in posts if p["id"] not in on_site]

    w(f"# --- 1. Objave koje postoje na novoj stranici ({len(here)}) -> /#objava-ID")
    for p in here:
        pat = f"^{rx(path_of(p['link']))}/?$"
        tgt = post_target(p)
        w(f"# {p['date']} · {p['title'][:90]}")
        w(f"RewriteRule {pat} {tgt} {R}")
        rules.append((None, pat, tgt))
    w("")

    w(f"# --- 2. Objave koje nisu prenesene ({len(gone)}: bez sadržaja ili kopije) -> objava ili sekcija")
    for p in gone:
        pat = f"^{rx(path_of(p['link']))}/?$"
        tgt = post_target(p)
        w(f"# {p['date']} · {p['title'][:90]}")
        w(f"RewriteRule {pat} {tgt} {R}")
        rules.append((None, pat, tgt))
    w("")

    w("# --- 3. Kratke WordPress adrese (?p=ID, ?page_id=ID, ?cat=ID)")
    for p in posts:
        cond = f"(?:^|&)p={p['id']}(?:&|$)"
        tgt = post_target(p)
        w(f"RewriteCond %{{QUERY_STRING}} {cond}")
        w(f"RewriteRule ^(?:index\\.php)?$ {tgt} [R=301,L,NE,QSD]")
        rules.append((cond, "^(?:index\\.php)?$", tgt))
    cond = "(?:^|&)(?:p|page_id|cat)=\\d+(?:&|$)"
    w(f"RewriteCond %{{QUERY_STRING}} {cond}")
    w("RewriteRule ^(?:index\\.php)?$ / [R=301,L,QSD]")
    rules.append((cond, "^(?:index\\.php)?$", "/"))
    w("")

    w("# --- 4. Kategorije (i njihove podstranice /page/2/)")
    for c in sorted(old["categories"], key=lambda c: c["slug"]):
        pat = f"^{rx(path_of(c['link']))}(?:/.*)?$"
        tgt = CATEGORY_TARGET.get(c["slug"], "/#vijesti")
        w(f"RewriteRule {pat} {tgt} {R}")
        rules.append((None, pat, tgt))
    w("")

    w("# --- 5. WordPress stranice")
    for pg in old["pages"]:
        path = path_of(pg["link"])
        if not path:
            continue  # početna
        pat = f"^{rx(path)}/?$"
        tgt = PAGE_TARGET.get(path.decode("ascii", "replace"), "/")
        w(f"RewriteRule {pat} {tgt} {R}")
        rules.append((None, pat, tgt))
    w("")

    w("# --- 6. Arhive po datumu, podstranice početne, autori, RSS")
    for pat, tgt in [
        ("^\\d{4}(?:/\\d{2}(?:/\\d{2})?)?(?:/page/\\d+)?/?$", "/#vijesti"),
        ("^page/\\d+/?$", "/#vijesti"),
        ("^author/", "/"),
        ("^(?:comments/)?feed/?$", "/"),
    ]:
        w(f"RewriteRule {pat} {tgt} {R}")
        rules.append((None, pat, tgt))
    w("")

    w("# --- 7. Stare adrese slika -> assets/uploads/ (samo ako fajl na staroj putanji više ne postoji)")
    w("RewriteCond %{REQUEST_FILENAME} !-f")
    w("RewriteRule ^wp-content/uploads/(.+)$ /assets/uploads/$1 [R=301,L]")
    rules.append(("!-f", "^wp-content/uploads/(.+)$", "/assets/uploads/$1"))
    w("</IfModule>")
    w("")

    text = "\n".join(L)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    return old, on_site, post_target, rules, text


def simulate(rules, path: bytes, query: str = ""):
    """Prvo pravilo koje odgovara (kao mod_rewrite s [L]); None ako nema preusmjerenja."""
    for cond, pat, tgt in rules:
        if cond == "!-f":
            pass  # u testu stara slika nikad ne postoji
        elif cond and not re.search(cond, query):
            continue
        m = re.search(pat.encode("ascii"), path)
        if m:
            return re.sub(rb"\$(\d)", lambda g: m.group(int(g.group(1))), tgt.encode()).decode()
    return None


def test(old, on_site, post_target, rules, text):
    errors = []
    count = [0]

    def check(path, query, expected, label):
        count[0] += 1
        got = simulate(rules, path, query)
        if got != expected:
            errors.append(f"{label}: /{path.decode('utf-8', 'replace')}?{query} -> {got}, očekivano {expected}")

    for p in old["posts"]:
        path = path_of(p["link"])
        exp = post_target(p)
        check(path, "", exp, f"objava {p['id']}")
        check(path + b"/", "", exp, f"objava {p['id']} (kosa crta)")
        check(b"", f"p={p['id']}", exp, f"?p={p['id']}")
    for c in old["categories"]:
        exp = CATEGORY_TARGET.get(c["slug"], "/#vijesti")
        check(path_of(c["link"]), "", exp, f"kategorija {c['slug']}")
        check(path_of(c["link"]) + b"/page/2/", "", exp, f"kategorija {c['slug']} str. 2")
    check(b"lijecenje", "", "/#objava-424", "PROBA -> Liječenje")
    check(b"category/medicinska-rehabilitacija", "", "/#aktivnosti", "kategorija programa")
    check(b"contact", "", "/#kontakt", "kontakt")
    check(b"about-us", "", "/#o-nama", "o nama")
    check(b"sample-page", "", "/", "demo stranica")
    check(b"2025/06", "", "/#vijesti", "arhiva")
    check(b"", "page_id=1185", "/", "?page_id")
    check(b"wp-content/uploads/2025/06/1.jpg", "", "/assets/uploads/2025/06/1.jpg", "slika")
    # Ovo se NE smije preusmjeriti
    for keep in [b"", b"index.html", b"css/styles.css", b"js/main.js", b"js/data.js",
                 b"assets/uploads/2025/06/1.jpg", b"assets/utica-logo.png", b"wp-admin/", b"wp-json/wp/v2/posts"]:
        check(keep, "", None, "bez preusmjerenja")
    # Svaki cilj objave mora postojati na stranici
    for p in old["posts"]:
        t = post_target(p)
        if t.startswith("/#objava-") and int(t.split("-")[1]) not in on_site:
            errors.append(f"cilj ne postoji: {t}")
    if not text.isascii():
        non_ascii = [ln for ln in text.splitlines() if not ln.isascii() and not ln.startswith("#")]
        if non_ascii:
            errors.append(f"ne-ASCII u direktivama: {non_ascii[:2]}")

    print(f"Testova: {count[0]}, grešaka: {len(errors)}")
    for e in errors[:30]:
        print("  " + e)
    return not errors


if __name__ == "__main__":
    result = build()
    old, on_site, _, rules, text = result
    print(f"Napisano: .htaccess ({len(text.splitlines())} linija, {len(rules)} pravila; "
          f"{sum(1 for p in old['posts'] if p['id'] in on_site)} objava na stranici, "
          f"{sum(1 for p in old['posts'] if p['id'] not in on_site)} neprenesenih)")
    if "--test" in sys.argv:
        sys.exit(0 if test(*result) else 1)
