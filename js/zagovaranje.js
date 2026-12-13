/* ==========================================================================
   Zagovaranje i mreže kroz godine – prikaz vremenske linije
   Podaci se uređuju SAMO u js/zagovaranje-data.js (tamo je i uputstvo);
   ovaj fajl nije potrebno mijenjati ni kad dođe nova godina.

   - godine se slažu same, od najnovije prema starijim
   - tekuća godina se čita iz datuma (new Date().getFullYear()); dok za nju
     nema upisane stavke, prikazuje se napomena da su aktivnosti u toku
   - tabovi: „Sve godine“ + po jedan tab za svaku godinu; u pregledu svih
     godina vidi se ključni događaj svake godine, a starije godine se
     sklapaju kad ih bude mnogo
   ========================================================================== */
(() => {
  "use strict";

  const root = document.querySelector("[data-advocacy]");
  if (!root) return;
  const intro = document.querySelector("[data-advocacy-intro]");

  const currentYear = new Date().getFullYear();
  // Koliko godina „Sve godine“ prikazuje prije dugmeta „Prikaži starije godine“ (na mobitelu manje, jer je tekst duži)
  const VISIBLE_YEARS = window.matchMedia("(max-width: 600px)").matches ? 3 : 5;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const txt = (v) => (typeof v === "string" ? v.trim() : "");
  const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? "aktivnost" : "aktivnosti");

  /* ---------- 1. Provjera podataka ---------- */
  const raw = Array.isArray(window.UDC_ZAGOVARANJE) ? window.UDC_ZAGOVARANJE : [];
  const byYear = new Map();
  raw.forEach((it, i) => {
    const year = Number(it && it.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2200 || !txt(it && it.title)) {
      console.warn(`Zagovaranje: stavka br. ${i + 1} u js/zagovaranje-data.js je preskočena (nedostaje godina ili naslov).`);
      return;
    }
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push({ ...it, year });
  });

  // Tekuća godina bez upisanih stavki: dostojanstvena napomena umjesto praznine
  if (!byYear.has(currentYear)) {
    byYear.set(currentYear, [{
      year: currentYear,
      placeholder: true,
      highlightTag: "U toku",
      title: "Planiranje i ključne aktivnosti zagovaranja u toku",
      summary: "Ključni događaji, inicijative i saradnje iz ove godine bit će ovdje objavljeni čim budu realizovani."
    }]);
  }

  // Godine od najnovije; ključni događaj = prva stavka s featured: true, inače prva upisana
  const years = [...byYear.keys()].sort((a, b) => b - a).map((year) => {
    const list = byYear.get(year);
    const keyIndex = Math.max(0, list.findIndex((it) => it.featured === true));
    return { year, key: list[keyIndex], rest: list.filter((_, i) => i !== keyIndex) };
  });

  if (intro) {
    const recorded = years.filter((y) => !y.key.placeholder).map((y) => y.year);
    intro.textContent = recorded.length
      ? `Ključni događaji, inicijative i mreže od ${Math.min(...recorded)}. godine do danas.`
      : "Ključni događaji, inicijative i mreže udruženja.";
  }

  /* ---------- 2. Dijelovi prikaza ---------- */
  function linkHtml(it) {
    const href = txt(it.link);
    if (!href) return "";
    const label = esc(txt(it.linkText) || "Povezana objava");
    const post = href.match(/^#objava-(\d+)$/);
    if (post) return `<a class="text-link text-link--small" href="${href}" data-post="${post[1]}">${label}</a>`;
    if (/^#[a-z][\w-]*$/i.test(href)) return `<a class="text-link text-link--small" href="${esc(href)}">${label}</a>`;
    if (/^https:\/\/[^\s"'<>]+$/i.test(href)) {
      return `<a class="text-link text-link--small" href="${esc(href)}" target="_blank" rel="noopener">${label}<span class="visually-hidden"> (otvara se u novom prozoru)</span></a>`;
    }
    console.warn(`Zagovaranje: link „${href}“ nije prihvaćen (koristite #objava-ID ili https://…).`);
    return "";
  }

  function imageHtml(it) {
    const src = txt(it.image);
    if (!src) return "";
    if (!/^(assets\/[\w./-]+|https:\/\/[^\s"'<>]+)$/i.test(src)) {
      console.warn(`Zagovaranje: slika „${src}“ nije prihvaćena (koristite putanju assets/… ili https://…).`);
      return "";
    }
    return `<figure class="adv-item__media"><img src="${esc(src)}" alt="${esc(txt(it.imageAlt))}" loading="lazy" decoding="async"></figure>`;
  }

  function itemHtml(it, { key = false, label = false } = {}) {
    const media = imageHtml(it);
    const meta = [];
    if (txt(it.period)) meta.push(`<div><dt>Period</dt><dd>${esc(it.period)}</dd></div>`);
    if (txt(it.partnerOrNetwork)) meta.push(`<div><dt>Mreže i partneri</dt><dd>${esc(it.partnerOrNetwork)}</dd></div>`);
    const kicker =
      (label ? `<span class="adv-item__label">Ključni događaj godine</span>` : "") +
      (txt(it.highlightTag) ? `<span class="adv-item__tag">${esc(it.highlightTag)}</span>` : "");
    const cls = ["adv-item", key && "adv-item--key", it.placeholder && "adv-item--placeholder", media && "has-media"].filter(Boolean).join(" ");
    return `<article class="${cls}">
      <div class="adv-item__text">
        ${kicker ? `<p class="adv-item__kicker">${kicker}</p>` : ""}
        <h5 class="adv-item__title">${esc(it.title)}</h5>
        ${meta.length ? `<dl class="adv-item__meta">${meta.join("")}</dl>` : ""}
        ${txt(it.summary) ? `<p class="adv-item__summary">${esc(it.summary)}</p>` : ""}
        ${linkHtml(it)}
      </div>${media}
    </article>`;
  }

  function yearHtml(y, full) {
    const notes = [];
    if (y.year === currentYear) notes.push("Tekuća godina");
    if (y.year > currentYear) notes.push("Najava");
    let body = itemHtml(y.key, { key: true, label: y.rest.length > 0 });
    if (y.rest.length && full) {
      body += `<ul class="adv-year__rest" role="list">${y.rest.map((it) => `<li>${itemHtml(it)}</li>`).join("")}</ul>`;
    } else if (y.rest.length) {
      body += `<button type="button" class="text-link text-link--small adv-year__jump" data-goto="${y.year}">Još ${y.rest.length} ${plural(y.rest.length)} u ${y.year}. godini</button>`;
    }
    const cls = ["adv-year", y.year === currentYear && "is-current", y.year > currentYear && "is-future"].filter(Boolean).join(" ");
    return `<li class="${cls}">
      <div class="adv-year__label">
        <h4 class="adv-year__y" id="adv-y-${y.year}" tabindex="-1">${y.year}</h4>
        ${notes.map((n) => `<p class="adv-year__note">${n}</p>`).join("")}
      </div>
      <div class="adv-year__body">${body}</div>
    </li>`;
  }

  /* ---------- 3. Tabovi i panel ---------- */
  let selected = "all";
  let expanded = false;
  const parseTab = (v) => (v === "all" ? "all" : Number(v));

  function panelHtml() {
    if (selected !== "all") {
      const y = years.find((x) => x.year === selected);
      return `<ol class="adv__years" role="list">${yearHtml(y, true)}</ol>`;
    }
    const collapse = !expanded && years.length > VISIBLE_YEARS + 1; // jednu godinu viška ne sklapamo
    const shown = collapse ? years.slice(0, VISIBLE_YEARS) : years;
    const hidden = years.length - shown.length;
    return `<ol class="adv__years" role="list">${shown.map((y) => yearHtml(y, false)).join("")}</ol>` +
      (hidden ? `<button type="button" class="btn btn--outline adv__older" data-older>Prikaži starije godine (${hidden})</button>` : "");
  }

  const tabs = [{ id: "all", label: "Sve godine" }, ...years.map((y) => ({ id: y.year, label: String(y.year) }))];
  root.innerHTML = `
    <div class="adv__tabs" role="tablist" aria-label="Odaberite godinu">
      ${tabs.map((t) => `<button type="button" role="tab" class="adv__tab${t.id === currentYear ? " is-current" : ""}" id="adv-tab-${t.id}" data-tab="${t.id}" aria-controls="adv-panel" aria-selected="${t.id === selected}" tabindex="${t.id === selected ? 0 : -1}">${t.label}${t.id === currentYear ? `<span class="visually-hidden"> (tekuća godina)</span>` : ""}</button>`).join("")}
    </div>
    <div class="adv__panel" id="adv-panel" role="tabpanel" aria-labelledby="adv-tab-${selected}" tabindex="0">${panelHtml()}</div>`;

  const tablist = root.querySelector('[role="tablist"]');
  const panel = root.querySelector('[role="tabpanel"]');
  const tabEls = [...tablist.querySelectorAll('[role="tab"]')];

  function select(id, focusTab) {
    selected = id;
    tabEls.forEach((t) => {
      const on = parseTab(t.dataset.tab) === id;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) {
        if (focusTab) t.focus({ preventScroll: true });
        // tab u vidno polje: vodoravno u traci tabova, a stranica samo ako su tabovi van ekrana
        t.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });
    panel.setAttribute("aria-labelledby", `adv-tab-${id}`);
    panel.innerHTML = panelHtml();
  }

  tablist.addEventListener("click", (e) => {
    const t = e.target.closest('[role="tab"]');
    if (t) select(parseTab(t.dataset.tab), false);
  });

  // Strelice lijevo/desno, Home i End mijenjaju godinu (WAI-ARIA obrazac za tabove)
  tablist.addEventListener("keydown", (e) => {
    const i = tabEls.indexOf(document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: (i + 1) % tabEls.length, ArrowLeft: (i - 1 + tabEls.length) % tabEls.length, Home: 0, End: tabEls.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(parseTab(tabEls[next].dataset.tab), true);
  });

  panel.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-goto]");
    if (jump) { select(Number(jump.dataset.goto), true); return; }
    if (e.target.closest("[data-older]")) {
      const firstHidden = years[VISIBLE_YEARS];
      expanded = true;
      panel.innerHTML = panelHtml();
      // fokus na prvu do tada skrivenu godinu, da tastatura i čitač ekrana nastave odatle
      const h = firstHidden && document.getElementById(`adv-y-${firstHidden.year}`);
      if (h) h.focus();
    }
  });
})();
