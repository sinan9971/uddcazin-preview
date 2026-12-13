/* ==========================================================================
   Zagovaranje i mreže kroz godine – crta vremensku liniju
   Podaci se uređuju SAMO u js/zagovaranje-data.js (tamo je i uputstvo);
   ovaj fajl nije potrebno mijenjati ni kad dođe nova godina.

   - godine se slažu od najstarije (lijevo) do najnovije (desno);
   - tekuća godina se čita iz datuma; dok za nju nema stavki, na kraju linije
     stoji napomena „Planiranje i ključne aktivnosti zagovaranja u toku.“;
   - kad godina bude više od 6, traka klizi vodoravno i otvara se na najnovijim.
   ========================================================================== */
(function () {
  "use strict";

  const list = document.querySelector("[data-timeline]");
  if (!list) return;
  const scroller = list.closest("[data-timeline-scroll]");
  const data = Array.isArray(window.UDC_ZAGOVARANJE) ? window.UDC_ZAGOVARANJE : [];
  const currentYear = new Date().getFullYear();
  const PENDING_TEXT = "Planiranje i ključne aktivnosti zagovaranja u toku.";

  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  function linkHtml(item) {
    if (!item.link) return "";
    const href = String(item.link).trim();
    const label = esc(item.linkText || "Pročitajte više");
    const post = href.match(/^#objava-(\d+)$/);
    if (post) {
      return `<a class="text-link text-link--small" href="#objava-${post[1]}" data-post="${post[1]}">${label}</a>`;
    }
    if (/^#[A-Za-z][\w-]*$/.test(href)) {
      return `<a class="text-link text-link--small" href="${href}">${label}</a>`;
    }
    if (/^https:\/\/[^\s"'<>]+$/.test(href)) {
      return `<a class="text-link text-link--small" href="${esc(href)}" target="_blank" rel="noopener">${label}<span class="visually-hidden"> (otvara se u novom prozoru)</span></a>`;
    }
    console.warn(`Zagovaranje: link „${href}“ nije prihvaćen (koristite #objava-ID ili https://…).`);
    return "";
  }

  // Provjera i grupisanje po godinama
  const byYear = new Map();
  data.forEach((item, index) => {
    const year = item && Number(item.year);
    const text = item && typeof item.text === "string" ? item.text.trim() : "";
    if (!Number.isInteger(year) || year < 1900 || year > 2200 || !text) {
      console.warn(`Zagovaranje: stavka br. ${index + 1} u js/zagovaranje-data.js je preskočena (nedostaje godina ili tekst).`);
      return;
    }
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push({ ...item, text });
  });

  const pending = !byYear.has(currentYear);
  if (pending) byYear.set(currentYear, []);

  const years = [...byYear.keys()].sort((a, b) => a - b);

  list.innerHTML = years.map((year) => {
    const items = byYear.get(year);
    const body = items.length
      ? items.map((item) => `<p>${esc(item.text)}</p>${linkHtml(item)}`).join("")
      : `<p class="timeline__pending">${PENDING_TEXT}</p>`;
    const cls = items.length ? "" : ' class="is-pending"';
    return `<li${cls}><span class="timeline__year">${year}</span>${body}</li>`;
  }).join("");
  list.style.setProperty("--years", String(years.length));

  if (!scroller) return;

  // Kad linija ne stane u širinu: traka postaje dostupna tastaturom i otvara se na najnovijim godinama
  function fit(scrollToEnd) {
    const scrollable = scroller.scrollWidth > scroller.clientWidth + 1;
    if (scrollable) {
      scroller.setAttribute("tabindex", "0");
      scroller.setAttribute("role", "region");
      scroller.setAttribute("aria-label", "Vremenska linija; starije godine su lijevo");
      if (scrollToEnd) scroller.scrollLeft = scroller.scrollWidth;
    } else {
      scroller.removeAttribute("tabindex");
      scroller.removeAttribute("role");
      scroller.removeAttribute("aria-label");
    }
  }

  fit(true);
  if (!scroller.dataset.bound) {
    scroller.dataset.bound = "1";
    let frame = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fit(false));
    });
    // web‑fontovi mijenjaju širinu teksta tek kad se učitaju
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit(true));
  }
})();
