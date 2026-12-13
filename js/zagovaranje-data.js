/* ==========================================================================
   ZAGOVARANJE I MREŽE KROZ GODINE – podaci za vremensku liniju

   Ovo je jedini fajl koji se mijenja kad se dodaje nova godina ili događaj.
   Liniju iz ovih podataka crta js/zagovaranje.js (njega ne treba dirati).

   KAKO DODATI NOVU STAVKU (npr. za 2027. godinu):
   kopirajte primjer ispod na kraj niza (prije znaka ];), pa promijenite tekst.

     { year: 2027,
       text: "Kratak opis: šta je urađeno, s kim i šta je postignuto.",
       link: "#objava-1234",            // nije obavezno
       linkText: "Pročitajte objavu"    // nije obavezno
     },

   POLJA
   - year      godina, broj bez navodnika (2027)                        – obavezno
   - text      jedna do dvije rečenice koje stoje ispod godine          – obavezno
   - link      nije obavezno: objava na ovoj stranici "#objava-1234"
               (broj je u adresi objave) ili vanjska adresa "https://…"
   - linkText  tekst linka; ako ga nema, piše „Pročitajte više“

   VAŽNO
   - Redoslijed u nizu nije bitan: godine se na liniji same slažu od najstarije
     (lijevo) do najnovije (desno).
   - Više stavki iste godine prikazuje se jedna ispod druge, pod istom godinom.
   - Tekuća godina se čita iz datuma. Dok za nju nema nijedne stavke, na kraju
     linije sama stoji napomena „Planiranje i ključne aktivnosti zagovaranja
     u toku.“ Čim se upiše prva stavka za tu godinu, napomena nestaje.
   - Kad godina bude više od 6, linija se produžava i klizi vodoravno, a
     otvara se na najnovijim godinama.
   - Tekst se piše u navodnicima "…". Unutar teksta koristite „ “ (kao u
     primjerima ispod), a ne obične navodnike.
   - Iza svake stavke ide zarez. Ako stavka nema godinu ili tekst, preskače se,
     a razlog piše u konzoli preglednika (F12).
   ========================================================================== */

window.UDC_ZAGOVARANJE = [
  { year: 2012,
    text: "Osnivačka skupština Udruženja distrofičara Cazin, 14. 10. 2012." },

  { year: 2015,
    text: "Počinjemo obilježavati Sedmicu borbe protiv distrofije u Cazinu." },

  { year: 2022,
    text: "Formiran Savez za rijetke bolesti BiH – udruženje je jedan od osnivača.",
    link: "#objava-1722",
    linkText: "Dan rijetkih bolesti 2026." },

  { year: 2024,
    text: "Projekat „Glasaj za život“. Danas smo članica Upravnog odbora inicijative koja okuplja više od 35 udruženja pacijenata iz cijele BiH.",
    link: "#objava-1759",
    linkText: "Participacija pacijenata" },

  { year: 2025,
    text: "Kampanja „Budite naša snaga“: Cazin postaje prva lokalna zajednica u USK-u s riješenim budžetskim finansiranjem invalidskih udruženja.",
    link: "#objava-1701",
    linkText: "O kampanji" },

  { year: 2026,
    text: "Učešće na IV Kongresu osoba s invaliditetom BiH u Neumu.",
    link: "#objava-1881",
    linkText: "Izvještaj s Kongresa" }
];
