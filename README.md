# Udruženje distrofičara Cazin – web stranica (uddcazin.ba)

Statična stranica (HTML/CSS/JS, bez biblioteka i bez build koraka). Ovaj README je razvojna dokumentacija i **ne postavlja se na server**.

## Vizuelni koncept

- **Atmosfera:** dostojanstveno i toplo, kao uredno vođen godišnji izvještaj. Ljudi na fotografijama su u prvom planu. Tekst nikad ne stoji preko fotografije, uvijek je na punoj podlozi, radi kontrasta.
- **Paleta (60‑30‑10):** topli papir `#F7F4EE` kao osnova, pijesak `#EDE6D9` i duboka antracit‑zelena `#1B2420` za površine i tamne trake. Jedini akcent je bobica/magenta `#A3195B`, iz porodice boje znaka udruženja.
- **Tipografija:** naslovi su u fontu **Fraunces**, tekst u fontu **Atkinson Hyperlegible Next** (pismo za slabovide čitače). Oba fonta imaju latin‑ext podskup, pa su č, ć, dž, đ, š i ž ispravni.
- **Ritam sekcija:** hero slajder, tamna traka s brojkama, asimetrično „O nama“, traka „O distrofiji“, vijesti u tri gustine, oblasti rada s vremenskom linijom, tamna galerija, magenta poziv na podršku, partneri i kontakt.

## Struktura stranice

| Sekcija | Sadržaj |
|---|---|
| Zaglavlje | zvanični znak udruženja (`assets/utica-logo.png`), naziv i glavni meni |
| Hero slajder | 4 slajda iz objava (Sedmica borbe 2025, IV Kongres OSI BiH, Dan rijetkih bolesti 2026, kampanja „Budite naša snaga“) |
| Brojke | prvih deset godina rada (objava „10 uspješnih godina djelovanja“) |
| O nama | misija, vizija, ciljevi, djelatnosti i članstvo |
| O distrofiji | četiri teksta o distrofiji, otvaraju se u dijalogu |
| Vijesti i objave | 27 objava (2025–2026), filteri po temi i godini, pregled pune objave |
| Arhiva objava (`#arhiva`) | 46 objava iz 2021–2024, po godinama (sklopivi `<details>`), otvaraju se u istom pregledu |
| Aktivnosti i projekti | 5 oblasti rada i vremenska linija „Zagovaranje i mreže kroz godine“ (tekuća godina se dodaje sama) |
| Galerija | 18 fotografija s alt tekstovima i uvećanim prikazom |
| Podrška + partneri | članstvo, saradnja, donacije, 13 logotipa partnera |
| Kontakt | adresa, telefon, e‑mail, karta (link) i dugmad „Pratite nas“ za Facebook i YouTube |
| Podnožje | znak, kratki opis, linkovi, kontakt, Facebook i YouTube |

## Postavljanje na uddcazin.ba

Na server (korijen domena) se postavljaju **samo**:

```
.htaccess
index.html
css/
js/
assets/
```

`.htaccess` počinje tačkom, pa ga neki FTP programi i upravitelji fajlova sakrivaju. Uključite prikaz skrivenih fajlova i provjerite da je postavljen.

Ne postavljati: `README.md`, `tools/`, `utica.jpg` (izvorni fajl logotipa), izvorne fajlove logotipa partnera u korijenu (`Savez fbih.png`, `Vlada.svg`, `Crveni kriz.jpeg`, `Bh posta.svg`; stranica koristi njihove kopije u `assets/partneri/`), `.claude/`, `.gitignore`, `.nojekyll`.

Pregled za klijenta je na GitHub Pages (repozitorij `uddcazin-preview`). `.nojekyll` služi samo tome: GitHub tada fajlove objavljuje onakve kakvi jesu. `.htaccess` (preusmjerenja) GitHub Pages ne koristi, pa se preusmjerenja mogu provjeriti tek na pravom serveru.

Važno prije objave:

1. **Fotografije su u projektu.** Svih 413 slika (objave, slajder, galerija, partneri; ukupno oko 47 MB) nalazi se u `assets/uploads/`, a logotipi partnera koje je dostavilo udruženje u `assets/partneri/` i stranica ne zavisi od starog WordPressa. Folder `assets/` se postavlja cijeli.
2. **Početna stranica.** `.htaccess` postavlja `DirectoryIndex index.html index.php`, pa se za `/` otvara nova stranica i kada WordPress ostane u istom folderu.
3. **Stari linkovi.** `.htaccess` trajno (301) preusmjerava stare WordPress adrese na novu stranicu (vidi niže).

## Preusmjerenja sa starog sajta (`.htaccess`)

Za Apache i LiteSpeed (uobičajeni cPanel hosting), potreban je `mod_rewrite`. Ako WordPress ostaje u istom folderu, sadržaj `.htaccess` ide **iznad** bloka `# BEGIN WordPress`.

| Stara adresa | Nova adresa |
|---|---|
| 79 objava koje postoje na novoj stranici (vijesti, arhiva, O nama, O distrofiji), npr. `/iv-kongres-osoba-s-invaliditetom-bih-i-ostale-aktivnosti/` | `/#objava-1881` (objava se otvara odmah) |
| `/lijecenje/` („PROBA“, testna kopija) | `/#objava-424` (objava „Liječenje“) |
| 12 objava bez sadržaja koji se može prenijeti | `/#vijesti`, `/#aktivnosti`, `/#galerija` ili `/#o-distrofiji`, po kategoriji |
| kratke adrese `/?p=1881` | isto kao gore |
| kategorije `/category/…/` (i `/page/2/`) | `/#vijesti`, `/#galerija`, `/#aktivnosti`, `/#o-nama`, `/#o-distrofiji` |
| `/contact/`, `/about-us/` | `/#kontakt`, `/#o-nama` |
| demo stranice teme (`/pricing/`, `/amenities/`, `/sample-page/`) | `/` |
| arhive po datumu `/2025/06/`, `/page/2/` | `/#vijesti` |
| `/author/…`, `/feed/` | `/` |
| stare slike `/wp-content/uploads/…` (ako tamo više ne postoje) | `/assets/uploads/…` |

Dodaci iz linkova (npr. `?fbclid=…` koji dodaje Facebook) se odbacuju, da ne pokvare `#objava-ID`.

Fajl se pravi skriptom (snimak starih adresa je u `tools/old_site_urls.json`):

```
python -I -X utf8 tools/build_redirects.py --test
```

`--test` provjerava svako pravilo simulacijom (333 provjere). Nakon postavljanja na server, provjera u PowerShellu:

```
curl.exe -sI https://uddcazin.ba/iv-kongres-osoba-s-invaliditetom-bih-i-ostale-aktivnosti/
```

Očekivani odgovor: `301` i `Location: https://uddcazin.ba/#objava-1881`.

## Lokalno pokretanje

```
python -m http.server 5173
```

pa otvoriti http://localhost:5173.

## Fajlovi

- `index.html` – struktura i statični sadržaj
- `css/styles.css` – dizajn sistem (varijable, tipografija, raspored, responzivnost)
- `js/main.js` – slajder, filteri vijesti, pregled objave, galerija, lightbox, meni
- `js/zagovaranje-data.js` – **ovdje se upisuju** stavke za „Zagovaranje i mreže kroz godine“ (uputstvo je na vrhu fajla)
- `js/zagovaranje.js` – iz tih podataka crta vremensku liniju i dodaje tekuću godinu; ne treba ga mijenjati
- `js/data.js` – **automatski generisano**: 79 objava (vijesti, arhiva, O nama, O distrofiji) i galerija
- `assets/utica-logo.png` – znak udruženja s providnom pozadinom (256 × 256), napravljen iz `utica.jpg`
- `assets/favicon-32.png`, `assets/favicon-64.png`, `assets/apple-touch-icon.png` – ikone za karticu preglednika i telefon
- `assets/uploads/` – sve fotografije (struktura godina/mjesec kao na starom WordPressu)
- `tools/build_data.py` – skripta koja preko WordPress REST API‑ja pravi `js/data.js`
- `tools/build_redirects.py` – pravi `.htaccess` s preusmjerenjima; `tools/old_site_urls.json` – snimak adresa sa starog WordPressa (92 objave, 21 kategorija, 6 stranica)
- `.htaccess` – **automatski generisano**: preusmjerenja i početna stranica
- `tools/localize_images.py` – preuzima slike na koje upućuju `index.html` i `js/data.js` u `assets/uploads/`, provjerava da su zaista slike i prepravlja adrese na lokalne

Osvježavanje objava (samo dok stari WordPress API još radi), **uvijek sve tri komande redom**. Sama prva komanda vraća adrese slika na stari WordPress; tek druga ih prebacuje u `assets/uploads/`:

```
python -X utf8 tools/build_data.py
python -I -X utf8 tools/localize_images.py
python -I -X utf8 tools/build_redirects.py --test
```

Nove objave se dodaju u `NEWS_IDS` u skripti, a fotografije za galeriju u `GALLERY`.

## Zagovaranje i mreže kroz godine: unos za novu godinu

Stavke vremenske linije upisuju se samo u `js/zagovaranje-data.js`. Nova stavka se kopira na kraj niza `window.UDC_ZAGOVARANJE`, npr. za 2027:

```js
{ year: 2027,
  text: "Kratak opis: šta je urađeno, s kim i šta je postignuto.",
  link: "#objava-1234",            // nije obavezno
  linkText: "Pročitajte objavu"    // nije obavezno
},
```

- Obavezni su `year` i `text`. `link` je objava na ovoj stranici (`#objava-ID`, broj je u adresi objave) ili vanjska adresa (`https://…`).
- Godine se same slažu od najstarije (lijevo) do najnovije (desno). Više stavki iste godine stoji jedna ispod druge.
- Tekuća godina se čita iz datuma. Dok za nju nema stavke, na kraju linije piše „Planiranje i ključne aktivnosti zagovaranja u toku.“
- Na liniji je u širini najviše 6 godina. Kad ih bude više, linija klizi vodoravno i otvara se na najnovijim godinama.
- U `index.html` stoji isti sadržaj kao rezervni prikaz dok se skripta ne učita. Njega ne treba dopunjavati.
- Ako stavka nema godinu ili tekst, preskače se, a razlog piše u konzoli preglednika (F12).
- Nakon izmjene bilo kojeg CSS ili JS fajla promijenite oznaku `?v=…` uz `css/styles.css` i skripte na dnu `index.html` (npr. na današnji datum). Inače posjetioci mogu još neko vrijeme dobijati stari fajl iz keša preglednika.

## Šta udruženje još treba unijeti

- **Podaci za uplatu donacija** (sekcija „Budite naša snaga“). Do tada stoji poziv da se donatori jave telefonom ili e‑poštom. Mjesto za broj računa je označeno komentarom u `index.html`.
- **Karta** (po želji). Trenutno je tu link „Pronađite adresu na karti“, a mjesto za ugrađenu Google kartu je označeno komentarom u kontakt sekciji.

## Izmjene u odnosu na tekstove sa starog sajta

- naslovi objava pisani VELIKIM SLOVIMA prebačeni su u rečeničnu veličinu slova,
- iz objava „10 uspješnih godina djelovanja“ (26 slika) i „To smo mi“ (1 slika) izostavljene su slike s pokvarenim adresama na stari domen; ni na starom sajtu se ne prikazuju,
- **arhiva (2021–2024):** prenesen je tekst i YouTube video. Fotografije iz tih objava nisu sačuvane: vodile su na ugašeni domen `udruzenjedistroficaracazin.com` ili na istekle Facebook adrese, a nema ih ni u biblioteci medija na uddcazin.ba,
- **nisu prenesene** objave bez sadržaja koji se može prikazati: brošure sa samo naslovom (310, 306, 301, 295, 227), galerije sa samo izgubljenim slikama (143, 124, 43, 328, 134), slike dokumenata bez teksta (490, 460) i „PROBA“ (39, kopija objave 424); popis je i u `tools/build_data.py`,
- istaknuta slika objave 647 bila je demo logo WordPress teme, pa je izostavljena (SVG se ne koristi kao naslovna slika),
- uklonjeni su ostaci escapovanja (`\"`) iz starih objava i prvi pasus kada samo ponavlja naslov; dugi blokovi teksta s prelomima reda prikazuju se kao pasusi,
- „matematička“ podebljana Unicode slova u naslovu o koaliciji SALUS pretvorena su u obična (čitači ekrana ih inače sriču slovo po slovo),
- u sekciji O nama ispravljene su očite tipfelere („tjelsenih“ → „tjelesnih“, „Paćenje“ → „Praćenje“, „izmđeu“ → „između“), a rečenice ciljeva i djelatnosti su malo skraćene,
- kratki opisi u heroju, oblastima rada i vremenskoj liniji su sažeci objava; svaki otvara punu objavu,
- alt tekstovi fotografija opisuju ono što se vidi i događaj iz objave.

## Pristupačnost

- link „Preskoči na sadržaj“ i semantički orijentiri (`header`, `nav`, `main`, `footer`),
- fokus je vidljiv dvobojnim prstenom (antracit + žuta), na svim podlogama,
- slajder ima dugmad prethodni/sljedeći, pauzu, indikatore s nazivima slajdova, strelice na tastaturi i prevlačenje prstom; kod `prefers-reduced-motion` se ne pokreće sam,
- osnovni tekst je 18 px, a sve mjere su u rem: zumiranje preglednika (Ctrl +) ili veći tekst u postavkama uvećavaju cijelu stranicu, a meni se tada sam prebacuje u sažeti oblik,
- „Na vrh stranice“ i znak u zaglavlju vraćaju na vrh odmah, bez klizanja preko cijele stranice,
- objave i fotografije otvaraju se u `<dialog>` elementima: fokus ostaje u dijalogu, Escape ga zatvara, fokus se vraća na dugme kojim je otvoren,
- dugmad za Facebook i YouTube imaju vidljiv naziv i najavu da se otvaraju u novom prozoru,
- kontrast teksta je najmanje 6 : 1; podržan je Windows režim visokog kontrasta (`forced-colors`).
