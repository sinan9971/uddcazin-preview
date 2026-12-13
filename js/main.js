/* ==========================================================================
   Udruženje distrofičara Cazin – interakcije
   Bez biblioteka. Sadržaj objava dolazi iz js/data.js (window.UDC),
   koji generiše tools/build_data.py.
   ========================================================================== */
(() => {
  "use strict";
  document.documentElement.classList.add("js");

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DATA = window.UDC || { posts: [], gallery: [] };
  const POSTS = new Map(DATA.posts.map((p) => [p.id, p]));

  const MONTHS_GEN = ["januara", "februara", "marta", "aprila", "maja", "juna", "jula", "augusta", "septembra", "oktobra", "novembra", "decembra"];
  const MONTHS_NOM = ["januar", "februar", "mart", "april", "maj", "juni", "juli", "august", "septembar", "oktobar", "novembar", "decembar"];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^(https:\/\/|assets\/)/i.test(u || "") ? u : "");
  const parseDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return { y, m: m - 1, d }; };
  const fmtLong = (iso) => { const { y, m, d } = parseDate(iso); return `${d}. ${MONTHS_GEN[m]} ${y}.`; };
  const pad = (n) => String(n).padStart(2, "0");
  // Množina u bosanskom: 1 objava, 2–4 objave, 5+ objava (11–14 objava)
  const objava = (n) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? "objava" : d >= 2 && d <= 4 && (h < 12 || h > 14) ? "objave" : "objava"; };
  const dialogChanged = () => document.dispatchEvent(new Event("udc:dialogchange"));

  /* ---------------------------------------------------------------
     Navigacija: mobilni meni + označavanje trenutne sekcije
     --------------------------------------------------------------- */
  const toggle = $(".menu-toggle");
  const nav = $("#glavni-meni");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));

  // Prebacuje meni u sažeti oblik kad stavke ne stanu (npr. uži ekran ili zumiranje)
  const headerInner = $(".site-header__inner");
  function fitNav() {
    const root = document.documentElement;
    root.classList.remove("nav-collapsed");
    root.classList.add("nav-measure");
    // Desni rub menija mora stati unutar sadržaja zaglavlja (scrollWidth ne računa desni padding)
    const limit = headerInner.getBoundingClientRect().right - parseFloat(getComputedStyle(headerInner).paddingRight);
    const overflow = nav.getBoundingClientRect().right > limit + 1 || headerInner.scrollWidth > headerInner.clientWidth + 1;
    root.classList.remove("nav-measure");
    root.classList.toggle("nav-collapsed", overflow);
    if (!overflow) setMenu(false);
  }
  let fitTimer = null;
  window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitNav, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);
  fitNav();
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !e.target.closest(".site-header")) setMenu(false);
  });

  // Označava stavku menija za sekciju koja je trenutno u gornjem dijelu ekrana
  const navLinks = $$("#glavni-meni ul a");
  const navTargets = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  let spyTimer = null;
  function spy() {
    spyTimer = null;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const line = window.scrollY + window.innerHeight * 0.35;
    let current = null;
    navTargets.forEach((s) => { if (s.getBoundingClientRect().top + window.scrollY <= line) current = s; });
    if (atBottom) current = navTargets[navTargets.length - 1];
    navLinks.forEach((a) => {
      if (current && a.getAttribute("href") === `#${current.id}`) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", () => { if (!spyTimer) spyTimer = setTimeout(spy, 80); }, { passive: true });
  spy();

  /* ---------------------------------------------------------------
     Hero slajder (tastatura, dodir, automatsko listanje s pauzom)
     --------------------------------------------------------------- */
  const hero = $("[data-carousel]");
  if (hero) {
    const slides = $$("[data-slide]", hero);
    const dotsWrap = $("[data-dots]", hero);
    const track = $("[data-carousel-track]", hero);
    const toggleBtn = $("[data-toggle]", hero);
    const announcer = $("[data-announcer]", hero);
    const DELAY = 8000;
    let index = 0;
    let timer = null;
    let userPaused = reduceMotion;
    let tempPaused = false;

    hero.style.setProperty("--hero-delay", `${DELAY}ms`);
    $("[data-total]", hero).textContent = pad(slides.length);

    const dots = slides.map((slide, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hero__dot";
      const title = $(".slide__title", slide).textContent.trim();
      b.setAttribute("aria-label", `Slajd ${i + 1} od ${slides.length}: ${title}`);
      b.addEventListener("click", () => { go(i, true); });
      dotsWrap.appendChild(b);
      return b;
    });

    function restartDotAnimation() {
      hero.classList.remove("is-playing");
      void hero.offsetWidth; // ponovno pokretanje CSS animacije
      if (!userPaused) hero.classList.add("is-playing");
    }

    function schedule() {
      clearTimeout(timer);
      if (userPaused || tempPaused || document.hidden || document.documentElement.classList.contains("has-dialog")) return;
      timer = setTimeout(() => go(index + 1, false), DELAY);
    }

    function go(i, manual) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const active = k === index;
        s.classList.toggle("is-active", active);
        s.toggleAttribute("inert", !active);
        s.setAttribute("aria-hidden", String(!active));
        if (active) $$("img[loading='lazy']", s).forEach((img) => img.removeAttribute("loading"));
      });
      dots.forEach((d, k) => d.setAttribute("aria-current", String(k === index)));
      $("[data-current]", hero).textContent = pad(index + 1);
      if (manual) announcer.textContent = `Slajd ${index + 1} od ${slides.length}: ${$(".slide__title", slides[index]).textContent.trim()}`;
      restartDotAnimation();
      schedule();
      // unaprijed učitaj sljedeću fotografiju
      const next = slides[(index + 1) % slides.length];
      const img = next && $("img", next);
      if (img && img.loading === "lazy") img.removeAttribute("loading");
    }

    function setUserPaused(p) {
      userPaused = p;
      toggleBtn.setAttribute("aria-label", p ? "Pokreni automatsko listanje" : "Zaustavi automatsko listanje");
      track.setAttribute("aria-live", p ? "polite" : "off");
      restartDotAnimation();
      schedule();
    }

    $("[data-prev]", hero).addEventListener("click", () => go(index - 1, true));
    $("[data-next]", hero).addEventListener("click", () => go(index + 1, true));
    toggleBtn.addEventListener("click", () => setUserPaused(!userPaused));

    // Privremena pauza dok je miš ili fokus unutar slajdera
    const tempPause = (on) => {
      tempPaused = on;
      hero.classList.toggle("is-paused-temp", on);
      if (on) clearTimeout(timer);
      else { restartDotAnimation(); schedule(); }
    };
    hero.addEventListener("mouseenter", () => tempPause(true));
    hero.addEventListener("mouseleave", () => tempPause(false));
    hero.addEventListener("focusin", () => tempPause(true));
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget)) tempPause(false); });
    document.addEventListener("visibilitychange", schedule);
    document.addEventListener("udc:dialogchange", () => { clearTimeout(timer); restartDotAnimation(); schedule(); });

    hero.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1, true); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1, true); }
    });

    // Prevlačenje prstom
    let sx = null, sy = null;
    track.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { sx = e.clientX; sy = e.clientY; } });
    track.addEventListener("pointerup", (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = sy = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1), true);
    });
    track.addEventListener("pointercancel", () => { sx = sy = null; });

    setUserPaused(userPaused);
    go(0, false);
  }

  /* ---------------------------------------------------------------
     Vijesti: filteri, raspored (glavna + par + lista), „prikaži još“
     --------------------------------------------------------------- */
  const newsRoot = $("[data-news]");
  const NEWS = DATA.posts.filter((p) => !p.lib && !p.archive).sort((a, b) => b.date.localeCompare(a.date));
  const TOPIC_ORDER = ["Vijesti", "Galerija", "Liječenje", "Personalna asistencija", "Sport", "Socijalna reprodukcija", "Distrofija", "Program podrške"];
  const state = { topic: "", year: "", shown: 9 };

  function topicMatch(p, topic) {
    if (!topic) return true;
    if (topic === "Video") return p.videos.length > 0;
    return p.cats.includes(topic);
  }

  function initNewsControls() {
    const chipsWrap = $("[data-chips]");
    const counts = new Map();
    NEWS.forEach((p) => p.cats.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));
    const topics = TOPIC_ORDER.filter((t) => (counts.get(t) || 0) >= 2);
    const videoCount = NEWS.filter((p) => p.videos.length).length;
    const chips = [["", "Sve teme", NEWS.length], ...topics.map((t) => [t, t, counts.get(t)])];
    if (videoCount) chips.push(["Video", "Video", videoCount]);
    chips.forEach(([value, label, n]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.dataset.topic = value;
      b.setAttribute("aria-pressed", String(value === state.topic));
      b.innerHTML = `${esc(label)}<span class="chip__n" aria-hidden="true">${n}</span><span class="visually-hidden"> (${n} ${objava(n)})</span>`;
      b.addEventListener("click", () => {
        state.topic = value; state.shown = 9;
        $$(".chip", chipsWrap).forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
        renderNews();
      });
      chipsWrap.appendChild(b);
    });

    const yearSel = $("[data-year]");
    [...new Set(NEWS.map((p) => p.date.slice(0, 4)))].sort().reverse().forEach((y) => {
      const o = document.createElement("option"); o.value = y; o.textContent = y; yearSel.appendChild(o);
    });
    yearSel.addEventListener("change", () => { state.year = yearSel.value; state.shown = 9; renderNews(); });

    $("[data-more]").addEventListener("click", () => {
      const before = state.shown;
      state.shown += 6;
      renderNews();
      const rows = $$(".news-row .post-link", newsRoot);
      const firstNew = rows[before - 3];
      if (firstNew) firstNew.focus();
    });
  }

  const tagsHtml = (p) =>
    p.cats.filter((c) => c !== "Aktivnosti").slice(0, 3).map((c) => `<span class="tag">${esc(c)}</span>`).join("") +
    (p.videos.length ? `<span class="tag tag--video">Video</span>` : "");

  const linkHtml = (p, extraClass = "") =>
    `<a class="post-link ${extraClass}" href="#objava-${p.id}" data-post="${p.id}">${esc(p.title)}</a>`;

  const imgHtml = (src, cls = "") => src ? `<img src="${esc(safeUrl(src))}" alt="" loading="lazy" decoding="async" class="${cls}">` : "";

  function excerptFor(p) {
    if (p.excerpt) return p.excerpt;
    if (p.videos.length) return "Video objava sa YouTube kanala udruženja.";
    return "";
  }

  function renderNews() {
    const list = NEWS.filter((p) => topicMatch(p, state.topic) && (!state.year || p.date.startsWith(state.year)));
    const shown = list.slice(0, state.shown);
    const parts = [];

    if (!list.length) {
      parts.push(`<p class="news-empty">Nema objava za odabrani filter. <button type="button" class="btn btn--outline" data-reset>Prikaži sve objave</button></p>`);
    } else {
      const [lead, ...rest] = shown;
      parts.push(`
        <article class="news-lead is-clickable">
          <figure class="media">${imgHtml(lead.cover && lead.cover.mid)}${lead.videos.length ? '<span class="media__badge">Video</span>' : ""}</figure>
          <div>
            <p class="post-meta"><time datetime="${lead.date}">${fmtLong(lead.date)}</time>${tagsHtml(lead)}</p>
            <h3 class="news-lead__title">${linkHtml(lead)}</h3>
            <p class="news-lead__excerpt">${esc(excerptFor(lead))}</p>
            <span class="read-more" aria-hidden="true">Pročitaj cijelu objavu</span>
          </div>
        </article>`);

      const pair = rest.slice(0, 2);
      if (pair.length) {
        parts.push(`<div class="news-pair">${pair.map((p) => `
          <article class="is-clickable">
            <figure class="media">${imgHtml(p.cover && p.cover.mid)}${p.videos.length ? '<span class="media__badge">Video</span>' : ""}</figure>
            <p class="post-meta"><time datetime="${p.date}">${fmtLong(p.date)}</time>${tagsHtml(p)}</p>
            <h3 class="news-pair__title">${linkHtml(p)}</h3>
            <p>${esc(excerptFor(p))}</p>
            <span class="read-more" aria-hidden="true">Pročitaj objavu</span>
          </article>`).join("")}</div>`);
      }

      const rows = rest.slice(2);
      if (rows.length) {
        parts.push(`<ol class="news-list" role="list">${rows.map((p) => {
          const { y, m, d } = parseDate(p.date);
          return `
          <li class="news-row is-clickable">
            <p class="news-row__date" aria-hidden="true"><span class="news-row__day">${pad(d)}</span><span class="news-row__month">${MONTHS_NOM[m]} ${y}.</span></p>
            <div>
              <h3 class="news-row__title">${linkHtml(p)}</h3>
              <p class="news-row__tags"><time class="visually-hidden" datetime="${p.date}">${fmtLong(p.date)}</time>${tagsHtml(p)}</p>
            </div>
            <figure class="media">${imgHtml(p.cover && p.cover.thumb)}</figure>
          </li>`;
        }).join("")}</ol>`);
      }
    }

    newsRoot.innerHTML = parts.join("");
    const reset = $("[data-reset]", newsRoot);
    if (reset) reset.addEventListener("click", () => {
      state.topic = ""; state.year = ""; state.shown = 9;
      $("[data-year]").value = "";
      $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.topic === "")));
      renderNews();
    });

    const label = [state.topic && `tema: ${state.topic}`, state.year && `godina: ${state.year}`].filter(Boolean).join(", ");
    $("[data-count]").textContent = list.length
      ? `Prikazano ${shown.length} od ${list.length} ${objava(list.length)}${label ? ` (${label})` : ""}.`
      : `Nema objava${label ? ` (${label})` : ""}.`;
    $("[data-more]").hidden = shown.length >= list.length;
  }

  if (newsRoot) { initNewsControls(); renderNews(); }

  /* ---------------------------------------------------------------
     Lightbox (uvećana fotografija)
     --------------------------------------------------------------- */
  const lb = $("#lightbox");
  const lbState = { items: [], i: 0 };
  function lbRender() {
    const it = lbState.items[lbState.i];
    const img = $("[data-lb-img]", lb);
    img.src = safeUrl(it.full);
    img.alt = it.alt || "";
    $("[data-lb-caption]", lb).textContent = it.caption || it.alt || "";
    $("[data-lb-count]", lb).textContent = `${lbState.i + 1} / ${lbState.items.length}`;
    const multi = lbState.items.length > 1;
    $("[data-lb-prev]", lb).hidden = !multi;
    $("[data-lb-next]", lb).hidden = !multi;
    const nxt = lbState.items[(lbState.i + 1) % lbState.items.length];
    if (nxt) { const pre = new Image(); pre.src = safeUrl(nxt.full); }
  }
  function lbOpen(items, i) {
    lbState.items = items; lbState.i = i;
    lbRender();
    if (!lb.open) lb.showModal();
    document.documentElement.classList.add("has-dialog");
    dialogChanged();
    $("[data-lb-close]", lb).focus();
  }
  const lbStep = (d) => { lbState.i = (lbState.i + d + lbState.items.length) % lbState.items.length; lbRender(); };
  $("[data-lb-prev]", lb).addEventListener("click", () => lbStep(-1));
  $("[data-lb-next]", lb).addEventListener("click", () => lbStep(1));
  $("[data-lb-close]", lb).addEventListener("click", () => lb.close());
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); lbStep(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); lbStep(1); }
  });
  lb.addEventListener("close", () => { if (!$("#post-dialog").open) document.documentElement.classList.remove("has-dialog"); dialogChanged(); });
  let lsx = null;
  lb.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") lsx = e.clientX; });
  lb.addEventListener("pointerup", (e) => {
    if (lsx === null) return;
    const dx = e.clientX - lsx; lsx = null;
    if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1);
  });

  /* ---------------------------------------------------------------
     Dijalog s punom objavom
     --------------------------------------------------------------- */
  const dlg = $("#post-dialog");
  const dlgBody = $("[data-post-body]", dlg);
  const galleryAlt = new Map(DATA.gallery.map((g) => [g.mid, g.alt]));
  let lastTrigger = null;

  function linkify(escaped) {
    return escaped.replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)"'»“]/g, (url) => `<a href="${url}" rel="noopener" target="_blank">${url}</a>`);
  }

  // Tekst prenesen s Facebooka često je jedan blok s prelomima reda. Dug red zatvara pasus,
  // a kratki uzastopni redovi (naslov, mjesto i datum, nabrajanje) ostaju zajedno s <br>.
  function paragraphs(text) {
    const lines = text.split("\n");
    if (lines.length < 3) return [text];
    const out = [];
    let buf = [];
    lines.forEach((line) => {
      buf.push(line);
      if (line.length >= 90) { out.push(buf.join("\n")); buf = []; }
    });
    if (buf.length) out.push(buf.join("\n"));
    return out;
  }

  function proseHtml(blocks) {
    const out = [];
    let listOpen = false;
    blocks.forEach(([kind, text]) => {
      if (kind === "li") {
        if (!listOpen) { out.push("<ul>"); listOpen = true; }
        out.push(`<li>${linkify(esc(text)).replace(/\n/g, "<br>")}</li>`);
        return;
      }
      if (listOpen) { out.push("</ul>"); listOpen = false; }
      if (kind === "h") { out.push(`<h3>${linkify(esc(text)).replace(/\n/g, "<br>")}</h3>`); return; }
      paragraphs(text).forEach((part) => out.push(`<p>${linkify(esc(part)).replace(/\n/g, "<br>")}</p>`));
    });
    if (listOpen) out.push("</ul>");
    return out.join("");
  }

  function openPost(id, trigger) {
    const p = POSTS.get(id);
    if (!p) return false;
    lastTrigger = trigger || document.activeElement;
    const coverAlt = p.cover ? (galleryAlt.get(p.cover.mid) || "") : "";
    const videos = p.videos.map((v) => {
      const m = v.match(/embed\/([\w-]+)/);
      const src = m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : safeUrl(v);
      return `<div class="post-dialog__video"><iframe src="${esc(src)}" title="Video: ${esc(p.title)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    }).join("");
    const photos = p.images.length ? `
      <section class="post-dialog__photos" aria-labelledby="pd-photos">
        <h3 id="pd-photos">Fotografije iz objave (${p.images.length})</h3>
        <div class="photo-grid">${p.images.map((im, i) => `
          <button type="button" data-photo="${i}" aria-label="Fotografija ${i + 1} od ${p.images.length} – uvećaj">
            <img src="${esc(safeUrl(im.thumb))}" alt="" loading="lazy" decoding="async">
          </button>`).join("")}
        </div>
      </section>` : "";

    dlgBody.innerHTML = `
      <p class="post-meta"><time datetime="${p.date}">${fmtLong(p.date)}</time>${tagsHtml(p)}</p>
      <h2 class="post-dialog__title" id="pd-title">${esc(p.title)}</h2>
      ${p.cover && !p.videos.length ? `<figure class="post-dialog__cover"><img src="${esc(safeUrl(p.cover.mid))}" alt="${esc(coverAlt)}"></figure>` : ""}
      ${videos}
      <div class="prose">${proseHtml(p.blocks)}</div>
      ${photos}`;

    $$("[data-photo]", dlgBody).forEach((b) => b.addEventListener("click", () => {
      const items = p.images.map((im, i) => ({ full: im.full, alt: `Fotografija ${i + 1} iz objave „${p.title}“`, caption: `${p.title} · ${fmtLong(p.date)}` }));
      lbOpen(items, Number(b.dataset.photo));
    }));

    if (!dlg.open) dlg.showModal();
    document.documentElement.classList.add("has-dialog");
    dialogChanged();
    dlgBody.scrollTop = 0;
    $("[data-close]", dlg).focus();
    try { history.replaceState(null, "", `#objava-${p.id}`); } catch (_) { /* file:// */ }
    return true;
  }

  $("[data-close]", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => {
    dlgBody.querySelectorAll("iframe").forEach((f) => f.remove()); // zaustavlja video
    document.documentElement.classList.remove("has-dialog");
    dialogChanged();
    if (/^#objava-/.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search); } catch (_) { /* */ } }
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
  });

  // Svaki link s data-post otvara objavu u dijalogu (Ctrl/Cmd+klik otvara objavu u novoj kartici preko #objava-ID)
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-post]");
    if (!el || e.defaultPrevented) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (openPost(Number(el.dataset.post), el)) e.preventDefault();
  });

  const hashMatch = location.hash.match(/^#objava-(\d+)/);
  if (hashMatch) openPost(Number(hashMatch[1]), null);

  /* ---------------------------------------------------------------
     Galerija: pozornica + sličice + lightbox
     --------------------------------------------------------------- */
  const gal = $("[data-gallery]");
  if (gal && DATA.gallery.length) {
    const items = DATA.gallery.map((g) => {
      const p = POSTS.get(g.post);
      return { ...g, postTitle: p ? p.title : "", postDate: p ? p.date : "", caption: p ? `${g.alt} — iz objave „${p.title}“, ${fmtLong(p.date)}` : g.alt };
    });
    const stageImg = $("[data-stage-img]", gal);
    const thumbsWrap = $("[data-g-thumbs]", gal);
    const live = $("[data-g-live]", gal);
    let gi = 0;

    const thumbs = items.map((it, i) => {
      const wrap = document.createElement("div");
      wrap.setAttribute("role", "listitem");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gallery__thumb";
      b.setAttribute("aria-label", `Fotografija ${i + 1} od ${items.length}: ${it.alt}`);
      b.innerHTML = `<img src="${esc(safeUrl(it.thumb))}" alt="" loading="lazy" decoding="async">`;
      b.addEventListener("click", () => show(i, true));
      wrap.appendChild(b);
      thumbsWrap.appendChild(wrap);
      return b;
    });

    function show(i, announce) {
      gi = (i + items.length) % items.length;
      const it = items[gi];
      stageImg.classList.add("is-loading");
      stageImg.onload = () => stageImg.classList.remove("is-loading");
      stageImg.src = safeUrl(it.mid);
      stageImg.alt = it.alt;
      $("[data-g-counter]", gal).textContent = `${pad(gi + 1)} / ${pad(items.length)}`;
      $("[data-g-alt]", gal).textContent = it.alt;
      $("[data-g-from]", gal).innerHTML = it.postTitle
        ? `Iz objave <button type="button" data-post="${it.post}">„${esc(it.postTitle)}“</button><br><time datetime="${it.postDate}">${fmtLong(it.postDate)}</time>`
        : "";
      thumbs.forEach((t, k) => t.setAttribute("aria-current", String(k === gi)));
      const t = thumbs[gi];
      const left = t.offsetLeft - thumbsWrap.offsetLeft - (thumbsWrap.clientWidth - t.clientWidth) / 2;
      thumbsWrap.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
      if (announce) live.textContent = `Fotografija ${gi + 1} od ${items.length}: ${it.alt}`;
      const pre = new Image(); pre.src = safeUrl(items[(gi + 1) % items.length].mid);
    }

    $("[data-g-prev]", gal).addEventListener("click", () => show(gi - 1, true));
    $("[data-g-next]", gal).addEventListener("click", () => show(gi + 1, true));
    $("[data-zoom]", gal).addEventListener("click", () => lbOpen(items.map((it) => ({ full: it.full, alt: it.alt, caption: it.caption })), gi));
    gal.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(gi - 1, true); thumbs[gi].focus({ preventScroll: true }); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(gi + 1, true); thumbs[gi].focus({ preventScroll: true }); }
    });
    let gsx = null;
    const stage = $(".gallery__zoom", gal);
    stage.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") gsx = e.clientX; });
    stage.addEventListener("pointerup", (e) => {
      if (gsx === null) return;
      const dx = e.clientX - gsx; gsx = null;
      if (Math.abs(dx) > 50) { e.preventDefault(); show(gi + (dx < 0 ? 1 : -1), true); }
    });
    show(0, false);
  }

  /* ---------------------------------------------------------------
     Arhiva: starije objave po godinama (<details>, najnovija godina otvorena)
     --------------------------------------------------------------- */
  const archiveRoot = $("[data-archive]");
  const ARCHIVE = DATA.posts.filter((p) => p.archive).sort((a, b) => b.date.localeCompare(a.date));
  if (archiveRoot && ARCHIVE.length) {
    const years = [...new Set(ARCHIVE.map((p) => p.date.slice(0, 4)))];
    const intro = $("[data-archive-intro]");
    if (intro) intro.textContent = `${ARCHIVE.length} ${objava(ARCHIVE.length)} iz perioda ${years[years.length - 1]}–${years[0]}. Odaberite naslov za čitanje cijelog teksta.`;
    archiveRoot.innerHTML = years.map((y, i) => {
      const items = ARCHIVE.filter((p) => p.date.startsWith(y));
      return `
        <details class="archive__year"${i === 0 ? " open" : ""}>
          <summary><span class="archive__y">${y}</span><span class="archive__n">${items.length} ${objava(items.length)}</span></summary>
          <ol class="archive__list" role="list">${items.map((p) => {
            const { d, m } = parseDate(p.date);
            return `
            <li class="archive__item">
              <time datetime="${p.date}">${d}. ${MONTHS_GEN[m]}</time>
              <a href="#objava-${p.id}" data-post="${p.id}">${esc(p.title)}</a>
              ${p.videos.length ? '<span class="tag tag--video">Video</span>' : ""}
            </li>`;
          }).join("")}
          </ol>
        </details>`;
    }).join("");
  } else if (archiveRoot) {
    archiveRoot.closest(".archive").hidden = true;
  }

  /* ---------------------------------------------------------------
     „Na vrh stranice“ i znak u zaglavlju (#vrh): trenutni skok na vrh,
     bez klizanja preko cijele stranice; fokus prelazi na početak stranice.
     --------------------------------------------------------------- */
  // behavior "instant" nadjačava „scroll-behavior: smooth“ iz CSS-a (inline stil to ne radi pouzdano)
  const instant = (scroll, fallback) => {
    try { scroll({ behavior: "instant" }); } catch (_) { fallback(); }
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href="#vrh"]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMenu(false);
    instant((o) => window.scrollTo({ top: 0, left: 0, ...o }), () => window.scrollTo(0, 0));
    $(".brand").focus({ preventScroll: true });
    if (location.hash) { try { history.replaceState(null, "", location.pathname + location.search); } catch (_) { /* file:// */ } }
  });

  /* ---------------------------------------------------------------
     Otvaranje stranice s #sekcija (npr. preusmjerenje sa stare adrese):
     skok bez animacije, ponovljen nakon učitavanja slika ako posjetilac
     u međuvremenu nije sam skrolao.
     --------------------------------------------------------------- */
  const startHash = /^#[a-z][\w-]*$/i.test(location.hash) && !/^#objava-/.test(location.hash) ? location.hash.slice(1) : "";
  const startSection = startHash ? document.getElementById(startHash) : null;
  if (startSection) {
    let landedAt = null;
    const jump = () => {
      instant((o) => startSection.scrollIntoView({ block: "start", ...o }), () => startSection.scrollIntoView());
      landedAt = window.scrollY;
    };
    jump();
    window.addEventListener("load", () => {
      if (landedAt !== null && Math.abs(window.scrollY - landedAt) < 4) jump();
    }, { once: true });
  }

  const yearNow = $("[data-year-now]");
  if (yearNow) yearNow.textContent = String(new Date().getFullYear());
})();
