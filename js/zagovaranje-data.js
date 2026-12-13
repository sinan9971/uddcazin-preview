/* ==========================================================================
   ZAGOVARANJE I MREŽE KROZ GODINE – podaci za vremensku liniju
   (sekcija „Aktivnosti i projekti“; prikaz pravi js/zagovaranje.js)

   KAKO DODATI NOVU STAVKU (npr. za 2027):
   Kopirajte ovaj primjer na VRH niza ispod, promijenite tekst i sačuvajte fajl.

     { year: 2027, highlightTag: "Kampanja", featured: true,
       title: "Naslov ključnog događaja",
       summary: "Kratak opis: šta je urađeno i šta je postignuto.",
       partnerOrNetwork: "Mreža ili partneri", period: "mart – juni 2027.",
       link: "#objava-1234", linkText: "Pročitajte objavu" },

   Polja:
     year              godina (broj, bez navodnika) – OBAVEZNO
     title             naslov događaja, aktivnosti ili inicijative – OBAVEZNO
     summary           kratak opis, jedna do dvije rečenice
     highlightTag      kratka oznaka: npr. „Kampanja“, „Mreža“, „Kongres“
     partnerOrNetwork  uključene mreže, partneri ili organizator
     period            datum ili period, npr. „20–22. 10. 2026.“
     featured          true = ključni događaj godine (ističe se); ako nijedna
                       stavka u godini nema featured, ističe se prva upisana
     link              objava na stranici („#objava-ID“, ID je broj objave)
                       ili vanjska adresa („https://…“)
     linkText          tekst linka (bez njega piše „Povezana objava“)
     image, imageAlt   fotografija („assets/…“) i njen opis za slabovide

   Za jednu godinu može se upisati više stavki. Redoslijed u fajlu nije
   bitan: godine se slažu same, od najnovije prema starijim.

   Tekuća godina se prikazuje sama (iz datuma na računaru posjetioca): dok
   za nju nema upisane stavke, na vrhu stoji „Planiranje i ključne aktivnosti
   zagovaranja u toku“. Čim se upiše prva stavka za tu godinu, ona zamjenjuje
   tu napomenu. Kod u js/zagovaranje.js nije potrebno mijenjati.

   Pazite: tekst ide između navodnika "…"; ako je u tekstu potreban navodnik,
   koristite „…“. Svaka stavka završava zarezom.
   ========================================================================== */

window.UDC_ZAGOVARANJE = [
  {
    year: 2026,
    highlightTag: "Kongres",
    featured: true,
    title: "IV Kongres osoba s invaliditetom BiH",
    summary: "Naši predstavnici učestvovali su na Kongresu u Neumu, uz oko 100 organizacija osoba s invaliditetom i više od 150 učesnika iz oba entiteta.",
    partnerOrNetwork: "Unija organizacija osoba s invaliditetom BiH",
    period: "20–22. 10. 2026., Neum",
    link: "#objava-1881",
    linkText: "Izvještaj s Kongresa"
  },
  {
    year: 2025,
    highlightTag: "Kampanja",
    featured: true,
    title: "Kampanja „Budite naša snaga“",
    summary: "Cazin postaje prva lokalna zajednica u USK-u s riješenim budžetskim finansiranjem invalidskih udruženja.",
    partnerOrNetwork: "MIU – Mreža invalidskih udruženja grada Cazina",
    period: "Od početka 2025., sastanak s gradonačelnikom 27. 10. 2025.",
    link: "#objava-1701",
    linkText: "O kampanji"
  },
  {
    year: 2024,
    highlightTag: "Zagovaranje",
    featured: true,
    title: "Projekat „Glasaj za život“",
    summary: "Danas smo članica Upravnog odbora inicijative koja okuplja više od 35 udruženja pacijenata iz cijele BiH.",
    partnerOrNetwork: "Inicijativa „Glasaj za život“",
    link: "#objava-1759",
    linkText: "Participacija pacijenata"
  },
  {
    year: 2022,
    highlightTag: "Mreža",
    featured: true,
    title: "Formiran Savez za rijetke bolesti BiH",
    summary: "Udruženje je jedan od osnivača Saveza.",
    partnerOrNetwork: "Savez za rijetke bolesti BiH",
    link: "#objava-1722",
    linkText: "Dan rijetkih bolesti 2026."
  },
  {
    year: 2015,
    highlightTag: "Tradicija",
    featured: true,
    title: "Sedmica borbe protiv distrofije u Cazinu",
    summary: "Počinjemo obilježavati Sedmicu borbe protiv distrofije u Cazinu.",
    period: "Zadnja sedmica maja"
  },
  {
    year: 2012,
    highlightTag: "Osnivanje",
    featured: true,
    title: "Osnivačka skupština udruženja",
    summary: "Osnivačka skupština Udruženja distrofičara Cazin.",
    period: "14. 10. 2012."
  }
];
