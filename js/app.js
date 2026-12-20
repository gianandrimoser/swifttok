/* SwiftTok – App-Logik (ohne Frameworks, ohne Tracking) */
(function () {
  "use strict";

  const CFG = window.SWIFTTOK_CONFIG || {};
  const SECTIONS = CFG.sections || [];
  const SAVED_KEY = "swifttok.savedRecipes";
  const $ = (sel, root = document) => root.querySelector(sel);

  const state = {
    tab: "feed",
    feed: null,          // { date, posts, isToday }
    feedLoadedFor: null, // Datum, für das der Feed geladen wurde
    recipes: null,       // alle Rezepte
    daily: [],           // die 2 Rezepte von heute
    lockTimer: null,
    lastLocked: null
  };

  /* ---------------- Zeit (Europe/Zurich) ---------------- */
  function nowParts() {
    // Zum Testen: ?now=2026-12-20T13:30 (Ortszeit Zürich)
    const override = new URLSearchParams(location.search).get("now");
    if (override) {
      const m = override.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{1,2}):(\d{2}))?/);
      if (m) return { date: m[1], h: +(m[2] || 12), m: +(m[3] || 0), s: 0 };
    }
    const f = new Intl.DateTimeFormat("en-CA", {
      timeZone: CFG.timeZone || "Europe/Zurich",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    const p = {};
    f.formatToParts(new Date()).forEach((x) => (p[x.type] = x.value));
    return { date: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute, s: +p.second };
  }
  const isLocked = (t) => t.h < (CFG.unlockHour ?? 12);

  function prettyDate(iso, withWeekday = true) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12));
    return dt.toLocaleDateString("de-CH", {
      timeZone: "UTC", day: "numeric", month: "long",
      ...(withWeekday ? { weekday: "short" } : { year: "numeric" })
    });
  }
  function dayNumber(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  /* ---------------- Helfer ---------------- */
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  // Mini-Formatierung: **fett**, *kursiv*, [Text](https://link)
  function inline(s) {
    return esc(s)
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
  }
  const sectionOf = (key) => SECTIONS.find((s) => s.key === key) || { key, label: key, color: "#D4AF6A" };
  const LANG = { de: "DE", en: "EN", fr: "FR" };
  const DIET = {
    fleisch: { label: "Fleisch & Fisch", color: "#E39B7B" },
    vegi: { label: "Vegetarisch", color: "#E8C872" },
    vegan: { label: "Vegan", color: "#8FC79A" }
  };
  async function getJSON(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status + " " + url);
    return res.json();
  }

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.6 1.1 4.6 2.7C13 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/></svg>',
    play: '<span><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>',
    book: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16"/></svg>',
    moon: '<svg class="moon" viewBox="0 0 84 84"><circle cx="42" cy="42" r="40" fill="none" stroke="#D4AF6A" stroke-opacity=".35"/><path d="M52 20a24 24 0 1 0 12 34A20 20 0 0 1 52 20z" fill="#D4AF6A"/><circle cx="24" cy="24" r="1.6" fill="#F4ECD8"/><circle cx="62" cy="64" r="1.2" fill="#F4ECD8"/><circle cx="18" cy="58" r="1" fill="#F4ECD8"/></svg>'
  };

  /* ---------------- Startseite ---------------- */
  const NAME_KEY = "swifttok.name";
  const getName = () => (localStorage.getItem(NAME_KEY) || "").trim();

  function initSplash() {
    const splash = $("#splash");
    $("#splash-tagline").textContent = CFG.tagline || "";
    let done = false;
    let ready = false; // erst weiter, wenn (falls nötig) ein Name eingegeben wurde
    const go = () => {
      if (done || !ready) return;
      done = true;
      splash.classList.add("leaving");
      $("#app").hidden = false;
      setTimeout(() => (splash.hidden = true), 650);
    };
    const showDedication = () => {
      const name = getName();
      if (!name) return;
      $("#ded-intro").textContent = CFG.dedicationText || "Personally made with love for";
      $("#ded-name").textContent = name;
      $("#splash-dedication").hidden = false;
    };
    const needName = CFG.askName !== false && !getName();
    if (!needName && sessionStorage.getItem("swifttok.splash") === "1") {
      splash.hidden = true;
      $("#app").hidden = false;
      return;
    }
    sessionStorage.setItem("swifttok.splash", "1");
    splash.addEventListener("click", go);
    splash.addEventListener("keydown", (e) => (e.target === splash) && (e.key === "Enter" || e.key === " ") && go());

    if (needName) {
      // Erster Start auf diesem Handy: Namen abfragen
      const form = $("#name-form"), input = $("#name-input");
      form.hidden = false;
      $("#splash-hint").hidden = true;
      form.addEventListener("click", (e) => e.stopPropagation());
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = input.value.replace(/\s+/g, " ").trim().slice(0, 30);
        if (!name) { input.focus(); return; }
        localStorage.setItem(NAME_KEY, name);
        input.blur();
        form.hidden = true;
        showDedication();
        $("#splash-hint").hidden = false;
        ready = true;
      });
      return;
    }
    showDedication();
    ready = true;
    // Weiter geht es erst mit einem Tipp. Nur wenn splashSeconds > 0 ist, geht es automatisch weiter.
    if (CFG.splashSeconds > 0) setTimeout(go, CFG.splashSeconds * 1000);
  }

  /* ---------------- Gespeicherte Beiträge (Herz) ---------------- */
  const POSTS_KEY = "swifttok.savedPosts";
  const getSavedPosts = () => { try { return JSON.parse(localStorage.getItem(POSTS_KEY)) || {}; } catch (_) { return {}; } };
  const isPostSaved = (id) => !!getSavedPosts()[id];
  function togglePost(p, date) {
    const s = getSavedPosts();
    if (s[p.id]) delete s[p.id];
    else s[p.id] = { ...p, date, savedAt: new Date().toISOString() };
    localStorage.setItem(POSTS_KEY, JSON.stringify(s));
    return !!s[p.id];
  }

  /* ---------------- Navigation ---------------- */
  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    if (tab === "feed") renderFeed();
    if (tab === "recipes") renderRecipes();
    if (tab === "saved") renderSaved();
  }

  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [kind, id] = h.split("/");
    if (kind === "post" && id) return openPost(decodeURIComponent(id));
    if (kind === "recipe" && id) return openRecipe(decodeURIComponent(id));
    if (kind === "saved-post" && id) return openPost(decodeURIComponent(id), true);
    const wasOpen = !$("#reader").hidden;
    closeReader();
    closeSheet();
    const tab = ["feed", "recipes", "saved"].includes(kind) ? kind : state.tab || "feed";
    // Zurück aus einem Beitrag: Ansicht nicht neu aufbauen (Scroll-Position bleibt)
    if (wasOpen && tab === state.tab && $("#view").children.length && !(tab === "feed" && state.lastLocked !== isLocked(nowParts()))) {
      if (tab === "saved") renderSaved();
      if (tab === "feed") document.querySelectorAll("[data-heart]").forEach((el) => el.classList.toggle("on", isPostSaved(el.dataset.heart)));
      if (tab === "recipes") document.querySelectorAll("[data-star]").forEach((el) => el.classList.toggle("starred", isSaved(el.dataset.star)));
      return;
    }
    setTab(tab);
  }

  function goBack() {
    if (history.state && history.state.st) history.back();
    else {
      history.replaceState(null, "", "#" + state.tab);
      route();
    }
  }
  function pushRoute(hash) {
    history.pushState({ st: true }, "", hash);
    route();
  }

  /* ---------------- Feed ---------------- */
  async function loadFeed(today) {
    if (state.feedLoadedFor === today && state.feed) return state.feed;
    let feed = null;
    try {
      const idx = await getJSON("content/feed/index.json");
      const days = (idx.days || []).filter((d) => d <= today).sort();
      let day = days.includes(today) ? today : null;
      if (!day && CFG.showLatestIfTodayMissing !== false && days.length) day = days[days.length - 1];
      if (day) {
        const data = await getJSON(`content/feed/${day}.json`);
        feed = { date: day, isToday: day === today, posts: orderPosts(data.posts || [], day) };
      }
    } catch (e) {
      console.warn("Feed konnte nicht geladen werden", e);
    }
    state.feed = feed;
    state.feedLoadedFor = today;
    return feed;
  }

  // Beiträge pro Rubrik auf die Anzahl aus config.js begrenzen und dann gut durchmischen.
  // Die Mischung hängt vom Datum ab: Am gleichen Tag bleibt die Reihenfolge gleich.
  function orderPosts(posts, date) {
    const pool = [];
    SECTIONS.forEach((s) => pool.push(...posts.filter((p) => p.section === s.key).slice(0, s.count ?? 99)));
    if (CFG.shufflePosts === false) return pool;
    let seed = hash("mix-" + date);
    const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0) / 4294967296);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // Möglichst nie zwei Beiträge der gleichen Rubrik direkt hintereinander
    const out = [];
    while (pool.length) {
      const prev = out[out.length - 1];
      let k = pool.findIndex((p) => !prev || p.section !== prev.section);
      if (k < 0) k = 0;
      out.push(pool.splice(k, 1)[0]);
    }
    return out;
  }

  async function renderFeed() {
    const view = $("#view");
    const t = nowParts();
    $("#topbar-info").textContent = prettyDate(t.date);
    clearInterval(state.lockTimer);
    state.lastLocked = isLocked(t);

    if (isLocked(t)) {
      view.innerHTML = `
        <div class="locked">
          ${ICON.moon}
          ${CFG.morningMessage ? `<p class="motivation">${inline(CFG.morningMessage)}</p>` : `<h2>Der Feed schläft noch</h2>`}
          <p class="unlock-note">Neue Beiträge um ${CFG.unlockHour ?? 12}:00 Uhr</p>
          <div class="countdown" id="countdown"></div>
          <p>Die Rezepte sind schon da.</p>
          <p style="margin-top:14px"><button class="btn-outline" id="to-recipes">Zu den Rezepten</button></p>
        </div>`;
      $("#to-recipes").onclick = () => (location.hash = "#recipes");
      const tick = () => {
        const n = nowParts();
        if (!isLocked(n)) { clearInterval(state.lockTimer); return renderFeed(); }
        const left = (CFG.unlockHour ?? 12) * 3600 - (n.h * 3600 + n.m * 60 + n.s);
        const hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
        const el = $("#countdown");
        if (el) el.textContent = `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
      };
      tick();
      state.lockTimer = setInterval(tick, 1000);
      return;
    }

    if (!state.feed || state.feedLoadedFor !== t.date) view.innerHTML = `<div class="locked"><p>Lädt …</p></div>`;
    const feed = await loadFeed(t.date);
    if (state.tab !== "feed") return;

    if (!feed || !feed.posts.length) {
      view.innerHTML = `
        <div class="locked">${ICON.moon}
          <h2>Heute noch nichts da</h2>
          <p>Die heutige Ausgabe ist noch unterwegs. Schau später nochmal vorbei.</p>
          <p style="margin-top:14px"><button class="btn-outline" id="to-recipes">Zu den Rezepten</button></p>
        </div>`;
      $("#to-recipes").onclick = () => (location.hash = "#recipes");
      return;
    }

    const total = feed.posts.length;
    const cards = feed.posts.map((p, i) => feedCard(p, i, total)).join("");
    const notice = feed.isToday ? "" :
      `<div class="notice">Die Ausgabe von heute ist noch unterwegs. Hier ist die letzte vom ${esc(prettyDate(feed.date, false))}.</div>`;

    view.innerHTML = `
      <div class="feed" id="feed">
        ${notice ? `<div class="card-wrap" style="height:auto;scroll-snap-align:none;padding-bottom:0">${notice}</div>` : ""}
        ${cards}
        <div class="card-wrap">
          <div class="card end-card">
            <div class="ornament">✦ ✦ ✦</div>
            <h2>Fertig für heute</h2>
            <p>Das waren alle ${total} Beiträge. Morgen um ${CFG.unlockHour ?? 12}:00 gibt es neue. Leg das Handy weg oder koch etwas Feines.</p>
            <button class="btn-outline" id="end-recipes">Zu den Rezepten</button>
          </div>
        </div>
      </div>`;
    $("#end-recipes").onclick = () => (location.hash = "#recipes");
    view.querySelectorAll("[data-post]").forEach((el) =>
      el.addEventListener("click", () => pushRoute("#post/" + encodeURIComponent(el.dataset.post)))
    );
    view.querySelectorAll("[data-heart]").forEach((el) => {
      const toggle = (e) => {
        e.stopPropagation();
        const post = feed.posts.find((x) => x.id === el.dataset.heart);
        if (post) el.classList.toggle("on", togglePost(post, feed.date));
      };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(e)));
    });
    const scrollKey = "swifttok.feedScroll." + feed.date;
    const saved = sessionStorage.getItem(scrollKey);
    if (saved) $("#feed").scrollTop = +saved;
    $("#feed").addEventListener("scroll", (e) => sessionStorage.setItem(scrollKey, e.target.scrollTop), { passive: true });
  }

  function feedCard(p, i, total) {
    const s = sectionOf(p.section);
    const blocks = p.blocks || [];
    // Vorschau: das erste Bild oder Video im Beitrag
    const first = blocks.find((b) => ["youtube", "image", "gallery", "tiktok", "instagram"].includes(b.type));
    const fallbackImg = 'onerror="this.closest(\'.card-media\').remove()"';
    let media = "";
    if (first && first.type === "youtube") {
      media = `<div class="card-media"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(first.id)}/hqdefault.jpg" ${fallbackImg}><div class="play-badge">${ICON.play}</div>${first.short ? '<span class="media-tag">Kurzvideo</span>' : ""}</div>`;
    } else if (first && (first.type === "image" || first.type === "gallery")) {
      const im = first.type === "image" ? first : (first.images || [])[0];
      if (im) media = `<div class="card-media photo-media"><img loading="lazy" alt="${esc(im.alt || "")}" src="${esc(im.src)}" ${fallbackImg}>${first.type === "gallery" && first.images.length > 1 ? `<span class="media-tag">${first.images.length} Bilder</span>` : ""}</div>`;
    } else if (first) {
      media = `<div class="card-media social">▶ ${first.type === "tiktok" ? "TikTok" : "Instagram"}-Beitrag im Artikel</div>`;
    }
    return `
      <div class="card-wrap">
        <button class="card ${media ? "" : "no-media"}" style="--c:${s.color}" data-post="${esc(p.id)}">
          <div class="card-top"><span class="chip">${esc(s.label)}</span><span class="counter">${i + 1} / ${total}</span></div>
          ${media}
          <div class="card-body">
            <div class="card-type">${esc(p.type || "")}<span class="lang">${LANG[p.lang] || esc(p.lang || "")}</span></div>
            <h2 class="card-title">${inline(p.title)}</h2>
            <p class="card-teaser">${inline(p.teaser || "")}</p>
          </div>
          <div class="card-foot">
            <span class="read-btn">${ICON.book} Lesen</span>
            <span class="foot-right"><span class="read-time">${p.readingMinutes ? `${p.readingMinutes} Min.` : ""}</span>
            <span class="icon-btn card-heart heart ${isPostSaved(p.id) ? "on" : ""}" role="button" tabindex="0" aria-label="Beitrag speichern" data-heart="${esc(p.id)}">${ICON.heart}</span></span>
          </div>
        </button>
      </div>`;
  }

  /* ---------------- Beitrag lesen ---------------- */
  async function openPost(id, fromSaved = false) {
    const t = nowParts();
    let posts = [], date = null, idx = -1;
    if (!fromSaved && !isLocked(t)) {
      const feed = await loadFeed(t.date);
      posts = feed ? feed.posts : [];
      date = feed && feed.date;
      idx = posts.findIndex((p) => p.id === id);
    }
    if (idx < 0) {
      // Gespeicherte Beiträge (Herz) sind jederzeit lesbar, auch am Vormittag
      const saved = getSavedPosts()[id];
      if (!saved) { history.replaceState(null, "", fromSaved ? "#saved" : "#feed"); return route(); }
      fromSaved = true; posts = [saved]; date = saved.date; idx = 0;
    }
    const p = posts[idx];
    const s = sectionOf(p.section);
    const next = fromSaved ? null : posts[idx + 1];

    const reader = $("#reader");
    reader.style.setProperty("--c", s.color);
    reader.innerHTML = `
      <div class="reader-bar">
        <button class="icon-btn" id="r-back" aria-label="Zurück">${ICON.back}</button>
        <span class="chip">${esc(s.label)}</span>
        ${fromSaved ? "" : `<span class="counter">${idx + 1} / ${posts.length}</span>`}
        <button class="icon-btn heart ${isPostSaved(p.id) ? "on" : ""}" id="r-heart" aria-label="Beitrag speichern">${ICON.heart}</button>
      </div>
      <div class="progress" id="r-progress"></div>
      <div class="reader-scroll" id="r-scroll">
        <article class="article">
          <div class="kicker">${esc(p.type || "")}<span class="lang">${LANG[p.lang] || ""}</span></div>
          <h1>${inline(p.title)}</h1>
          ${p.teaser ? `<p class="lead">${inline(p.teaser)}</p>` : ""}
          <div class="meta">${esc(prettyDate(date, false))}${p.readingMinutes ? ` · ${p.readingMinutes} Min. Lesezeit` : ""}</div>
          <div id="r-blocks">${(p.blocks || []).map(renderBlock).join("")}</div>
          ${(p.sources || []).length ? `<button class="sources-btn" id="r-sources">${ICON.book} Quellen anzeigen (${p.sources.length})</button>` : ""}
          ${next ? `<button class="next-btn" id="r-next"><div><small>Nächster Beitrag · ${esc(sectionOf(next.section).label)}</small><span class="t">${inline(next.title)}</span></div>${ICON.back.replace("M15 5l-7 7 7 7", "M9 5l7 7-7 7").replace("<svg", '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"')}</button>`
               : fromSaved ? `<button class="next-btn" id="r-done"><div><small>Gespeichert</small><span class="t">Zurück zu «Gemerkt»</span></div></button>`
               : `<button class="next-btn" id="r-done"><div><small>Das war's</small><span class="t">Fertig für heute ✦</span></div></button>`}
        </article>
      </div>`;
    reader.hidden = false;
    mountEmbeds(reader, p.blocks || []);
    $("#r-back").onclick = goBack;
    $("#r-heart").onclick = (e) => {
      const on = togglePost(p, date);
      e.currentTarget.classList.toggle("on", on);
      const card = document.querySelector(`.card-heart[data-heart="${CSS.escape(p.id)}"]`);
      if (card) card.classList.toggle("on", on);
    };
    const src = $("#r-sources");
    if (src) src.onclick = () => openSheet(p.sources);
    if (next) $("#r-next").onclick = () => { history.replaceState({ st: true }, "", "#post/" + encodeURIComponent(next.id)); route(); };
    else $("#r-done").onclick = goBack;
    const sc = $("#r-scroll"), pr = $("#r-progress");
    sc.scrollTop = 0;
    sc.addEventListener("scroll", () => {
      const max = sc.scrollHeight - sc.clientHeight;
      pr.style.width = (max > 0 ? (sc.scrollTop / max) * 100 : 100) + "%";
    }, { passive: true });
  }

  // Bild lädt nicht: aus der Galerie entfernen und die Zähler neu setzen
  window.swiftTokDropImage = (img) => {
    const item = img.closest(".gallery-item"), fig = img.closest("figure");
    if (item) item.remove();
    const items = fig ? fig.querySelectorAll(".gallery-item") : [];
    if (fig && !items.length) return fig.remove();
    items.forEach((it, k) => { const c = it.querySelector(".gallery-count"); if (c) c.textContent = items.length > 1 ? `${k + 1} / ${items.length}` : ""; c && !c.textContent && c.remove(); });
  };

  function renderBlock(b, i) {
    switch (b.type) {
      case "p": return `<p>${inline(b.text)}</p>`;
      case "h": return `<h2>${inline(b.text)}</h2>`;
      case "quote": return `<blockquote>${inline(b.text)}${b.by ? `<cite>${inline(b.by)}</cite>` : ""}</blockquote>`;
      case "list": return `<${b.ordered ? "ol" : "ul"}>${(b.items || []).map((x) => `<li>${inline(x)}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>`;
      case "facts": return `<div class="facts">${(b.items || []).map((f) => `<div class="fact"><b>${esc(f.label)}</b><span>${inline(f.value)}</span></div>`).join("")}</div>`;
      case "callout": return `<div class="callout">${inline(b.text)}</div>`;
      case "youtube":
        return `<figure class="embed${b.short ? " short" : ""}"><div data-embed="${i}"></div>${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ""}</figure>`;
      case "tiktok":
      case "instagram":
        return `<figure class="embed"><div data-embed="${i}"></div>${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ""}</figure>`;
      case "image":
        return `<figure class="embed photo"><img loading="lazy" src="${esc(b.src)}" alt="${esc(b.alt || "")}" onerror="this.closest('figure').remove()">${b.caption || b.credit ? `<figcaption>${inline(b.caption || "")}${b.credit ? `<span class="credit">${inline(b.credit)}</span>` : ""}</figcaption>` : ""}</figure>`;
      case "gallery": {
        const ims = b.images || [];
        return `<figure class="embed gallery"><div class="gallery-track">${ims.map((im, k) => `
          <div class="gallery-item"><img loading="lazy" src="${esc(im.src)}" alt="${esc(im.alt || "")}" onerror="swiftTokDropImage(this)">
            <span class="gallery-count">${k + 1} / ${ims.length}</span>
            ${im.caption || im.credit ? `<div class="gallery-cap">${inline(im.caption || "")}${im.credit ? `<span class="credit">${inline(im.credit)}</span>` : ""}</div>` : ""}
          </div>`).join("")}</div>${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ""}</figure>`;
      }
      default: return "";
    }
  }

  function mountEmbeds(root, blocks) {
    root.querySelectorAll("[data-embed]").forEach((el) => {
      const b = blocks[+el.dataset.embed];
      if (b.type === "youtube") mountYouTube(el, b);
      else mountSocial(el, b);
    });
  }

  /* --- YouTube: schlichter Player direkt in der App, ohne Vorschläge am Ende --- */
  let ytApi = null;
  function loadYouTubeApi() {
    if (ytApi) return ytApi;
    ytApi = new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(window.YT); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => { ytApi = null; reject(new Error("YouTube nicht erreichbar")); };
      document.head.appendChild(s);
      setTimeout(() => reject(new Error("timeout")), 10000);
    });
    return ytApi;
  }

  function mountYouTube(el, b) {
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(b.id)}${b.start ? `&t=${b.start}s` : ""}`;
    const fsBtn = () => el.parentNode && el.parentNode.querySelector(".yt-fs");
    const removeFs = () => { const x = fsBtn(); if (x) x.remove(); };
    // Knopf für Querformat im Vollbild (Android & Computer; auf dem iPhone nutzt man den Vollbild-Knopf im Player)
    const addFs = () => {
      if (fsBtn() || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;
      const btn = document.createElement("button");
      btn.className = "yt-fs";
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> Quer im Vollbild ansehen';
      btn.onclick = async () => {
        const target = el.querySelector("iframe") || el;
        try {
          if (target.requestFullscreen) await target.requestFullscreen();
          else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
          if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape").catch(() => {});
        } catch (_) {}
      };
      el.after(btn);
    };
    const facade = (label) => {
      removeFs();
      el.className = "yt";
      el.innerHTML = `<img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(b.id)}/hqdefault.jpg">
        <button class="yt-play play-badge" aria-label="${esc(label)}">${ICON.play}</button>`;
      el.querySelector("button").onclick = play;
    };
    const fallback = () => {
      removeFs();
      el.className = "yt";
      el.innerHTML = `<div class="yt-fallback">Dieses Video lässt sich hier leider nicht abspielen.<a href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">Auf YouTube ansehen</a></div>`;
    };
    function play() {
      el.innerHTML = `<div class="yt-host"></div>`;
      addFs();
      const host = el.firstChild;
      loadYouTubeApi().then((YT) => {
        const player = new YT.Player(host, {
          host: "https://www.youtube-nocookie.com",
          videoId: b.id,
          playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 1, start: b.start || 0, end: b.end || undefined },
          events: {
            onStateChange: (e) => {
              if (e.data === 0) { // Video zu Ende: Player entfernen, damit keine Vorschläge erscheinen
                try { player.destroy(); } catch (_) {}
                facade("Nochmal abspielen");
              }
            },
            onError: () => { try { player.destroy(); } catch (_) {} fallback(); }
          }
        });
      }).catch(() => {
        // Ohne API: einfacher eingebetteter Player
        el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1${b.start ? `&start=${b.start}` : ""}${b.end ? `&end=${b.end}` : ""}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(b.title || "Video")}"></iframe>`;
      });
    }
    facade("Video abspielen");
  }

  /* --- TikTok / Instagram: erst nach Tippen laden (Privatsphäre) --- */
  function mountSocial(el, b) {
    const isTT = b.type === "tiktok";
    const name = isTT ? "TikTok" : "Instagram";
    el.className = "social-embed";
    el.innerHTML = `<button class="social-facade">${ICON.play.replace("<span>", '<span style="width:52px;height:52px;border-radius:50%;background:rgba(244,236,216,.08);display:grid;place-items:center">')}
      <strong>${esc(b.title || name + "-Beitrag")}</strong>
      <span>${esc(b.author ? b.author + " · " : "")}Tippen, um den ${name}-Beitrag hier zu laden</span></button>`;
    el.querySelector("button").onclick = () => {
      let src, h;
      if (isTT) { src = `https://www.tiktok.com/player/v1/${encodeURIComponent(b.id)}?rel=0&description=1&music_info=0`; h = 740; }
      else {
        const m = String(b.url || "").match(/instagram\.com\/(p|reel)\/([\w-]+)/);
        if (!m) return;
        src = `https://www.instagram.com/${m[1]}/${m[2]}/embed/captioned/`; h = 760;
      }
      el.innerHTML = `<iframe src="${esc(src)}" style="height:${h}px" loading="lazy" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="${esc(name)}"></iframe>`;
    };
  }

  /* ---------------- Quellen ---------------- */
  function openSheet(sources) {
    const sheet = $("#sheet");
    sheet.innerHTML = `<div class="grip"></div><h3>Quellen</h3><ol>${sources
      .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.url)}</a></li>`)
      .join("")}</ol><p class="note">Texte recherchiert und geschrieben mit Hilfe von KI. Videos und Posts sind eingebettet und gehören den jeweiligen Urheber:innen.</p>`;
    sheet.hidden = false;
    $("#sheet-backdrop").hidden = false;
  }
  function closeSheet() {
    $("#sheet").hidden = true;
    $("#sheet-backdrop").hidden = true;
  }
  function closeReader() {
    const r = $("#reader");
    if (!r.hidden) { r.hidden = true; r.innerHTML = ""; }
  }

  /* ---------------- Rezepte ---------------- */
  async function loadRecipes() {
    if (state.recipes) return state.recipes;
    try {
      const data = await getJSON("content/recipes/recipes.json");
      state.recipes = data.recipes || [];
    } catch (e) {
      console.warn("Rezepte konnten nicht geladen werden", e);
      state.recipes = [];
    }
    return state.recipes;
  }

  function pickDaily(pool, today) {
    pool = pool.filter((r) => !r.pinned); // vorab gemerkte Rezepte nicht als Tagesrezept
    const featured = pool.filter((r) => r.featured === today);
    if (featured.length >= 2) return featured.slice(0, 2);
    const n = dayNumber(today);
    const pairs = [["fleisch", "vegi"], ["vegi", "vegan"], ["vegan", "fleisch"]];
    const pair = pairs[((n % 3) + 3) % 3];
    const picks = [...featured];
    pair.forEach((diet, k) => {
      if (picks.length >= 2) return;
      const list = pool.filter((r) => r.diet === diet && !picks.includes(r)).sort((a, b) => a.id.localeCompare(b.id));
      if (list.length) picks.push(list[(Math.floor(n / 3) + k) % list.length]);
    });
    return picks.slice(0, 2);
  }

  // Gemerkte Rezepte: selbst gemerkte (auf dem Gerät gespeichert) plus vorab gemerkte
  // Rezepte aus recipes.json ("pinned": true). Vorab gemerkte kann man mit dem Stern ausblenden.
  const UNPINNED_KEY = "swifttok.unpinnedRecipes";
  const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const getSaved = () => readLS(SAVED_KEY, {});
  const getUnpinned = () => readLS(UNPINNED_KEY, []);
  const isPinned = (id) => (state.recipes || []).some((r) => r.id === id && r.pinned);
  const isSaved = (id) => !!getSaved()[id] || (isPinned(id) && !getUnpinned().includes(id));
  function toggleSaved(r) {
    if (r.pinned) {
      const u = getUnpinned();
      const i = u.indexOf(r.id);
      if (i >= 0) u.splice(i, 1); else u.push(r.id);
      localStorage.setItem(UNPINNED_KEY, JSON.stringify(u));
      return i >= 0;
    }
    const s = getSaved();
    if (s[r.id]) delete s[r.id];
    else s[r.id] = { ...r, savedAt: new Date().toISOString() };
    localStorage.setItem(SAVED_KEY, JSON.stringify(s));
    return !!s[r.id];
  }
  const servingsLabel = (r, n) => `${n} ${esc(r.servingsLabel || "Portionen")}`;

  function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function recipeArt(r) {
    // Schlichte Illustration: ein Teller mit verstreuten Kräutern, Farbe je nach Ernährungsform
    const d = DIET[r.diet] || DIET.vegi;
    let seed = hash(r.id);
    const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0) / 4294967296);
    const cx = 250 + Math.round(rnd() * 60), cy = 78;
    const gid = "g-" + r.id.replace(/[^a-z0-9-]/gi, "");
    let leaves = "";
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2, dist = 20 + rnd() * 62;
      const x = Math.round(cx + Math.cos(a) * dist), y = Math.round(cy + Math.sin(a) * dist);
      const rot = Math.round(rnd() * 180), len = Math.round(6 + rnd() * 9);
      const col = i % 4 === 0 ? "#D4AF6A" : d.color;
      leaves += i % 3 === 0
        ? `<circle cx="${x}" cy="${y}" r="${(1.5 + rnd() * 2.5).toFixed(1)}" fill="${col}" fill-opacity=".75"/>`
        : `<ellipse cx="${x}" cy="${y}" rx="${len}" ry="${Math.round(len * 0.38)}" transform="rotate(${rot} ${x} ${y})" fill="${col}" fill-opacity=".6"/>`;
    }
    return `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1A2A4D"/><stop offset="1" stop-color="${d.color}" stop-opacity=".3"/></linearGradient></defs>
      <rect width="400" height="150" fill="#14213F"/><rect width="400" height="150" fill="url(#${gid})"/>
      <circle cx="${cx}" cy="${cy}" r="104" fill="#F4ECD8" fill-opacity=".05" stroke="#F4ECD8" stroke-opacity=".2"/>
      <circle cx="${cx}" cy="${cy}" r="78" fill="${d.color}" fill-opacity=".14" stroke="#D4AF6A" stroke-opacity=".4"/>
      ${leaves}
      <path d="M${cx - 132} 34v34M${cx - 139} 34v16a7 7 0 0 0 14 0V34M${cx - 132} 68v50" stroke="#F4ECD8" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <path d="M${cx + 130} 34c9 7 9 34 0 42v42" stroke="#F4ECD8" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    </svg>`;
  }

  function recipeCard(r) {
    const d = DIET[r.diet] || DIET.vegi;
    return `
      <div class="recipe-card" style="--c:${d.color}">
        <button style="display:block;width:100%;text-align:left" data-recipe="${esc(r.id)}">
          <div class="recipe-hero">${recipeArt(r)}<span class="diet diet-badge">${esc(d.label)}</span></div>
          <div class="recipe-info">
            <h3>${esc(r.title)}</h3>
            <p>${inline(r.intro || "")}</p>
            <div class="recipe-meta"><span>⏱ ${esc(r.time || "")}</span><span>${servingsLabel(r, r.servings || 2)}</span>${r.season ? `<span>${esc(r.season)}</span>` : ""}</div>
          </div>
        </button>
        <button class="icon-btn star-btn ${isSaved(r.id) ? "starred" : ""}" data-star="${esc(r.id)}" aria-label="Merken">${ICON.star}</button>
      </div>`;
  }

  function wireRecipeCards(root, list) {
    root.querySelectorAll("[data-recipe]").forEach((el) =>
      el.addEventListener("click", () => pushRoute("#recipe/" + encodeURIComponent(el.dataset.recipe)))
    );
    root.querySelectorAll("[data-star]").forEach((el) =>
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const r = list.find((x) => x.id === el.dataset.star);
        if (r) el.classList.toggle("starred", toggleSaved(r));
      })
    );
  }

  async function renderRecipes() {
    const view = $("#view");
    const t = nowParts();
    $("#topbar-info").textContent = prettyDate(t.date);
    const pool = await loadRecipes();
    if (state.tab !== "recipes") return;
    state.daily = pickDaily(pool, t.date);
    view.innerHTML = `<div class="scroll"><div class="page">
      <div class="page-head"><h2>${esc(CFG.recipesTitle || "Your daily 2 recipes")}</h2>
      <p>Saisonal, meistens gesund und immer lecker. Mit dem Stern merkst du dir ein Rezept.</p></div>
      ${state.daily.length ? state.daily.map(recipeCard).join("") : `<div class="empty">Keine Rezepte gefunden.</div>`}
    </div></div>`;
    wireRecipeCards(view, state.daily);
  }

  async function renderSaved() {
    const view = $("#view");
    $("#topbar-info").textContent = "";
    const pool = await loadRecipes();
    if (state.tab !== "saved") return;
    const own = Object.values(getSaved()).sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
    const unpinned = getUnpinned();
    const pinned = pool.filter((r) => r.pinned && !unpinned.includes(r.id) && !own.some((o) => o.id === r.id));
    const list = [...own, ...pinned];
    const posts = Object.values(getSavedPosts()).sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
    const recipeItem = (r) => {
      const d = DIET[r.diet] || DIET.vegi;
      return `<button class="saved-item" data-recipe="${esc(r.id)}"><span class="dot" style="background:${d.color}">${esc(r.title.charAt(0))}</span>
        <div><h4>${esc(r.title)}</h4><small>${esc(d.label)} · ${esc(r.time || "")}</small></div></button>`;
    };
    const postItem = (p) => {
      const sec = sectionOf(p.section);
      return `<button class="saved-item" data-saved-post="${esc(p.id)}"><span class="dot heart-dot" style="background:${sec.color}">${ICON.heart}</span>
        <div><h4>${inline(p.title)}</h4><small>${esc(sec.label)} · ${esc(p.type || "")} · ${esc(prettyDate(p.date, false))}</small></div></button>`;
    };
    const name = getName();
    const sub = sessionStorage.getItem("swifttok.savedTab") || "posts";
    view.innerHTML = `<div class="scroll"><div class="page">
      <div class="page-head"><h2>Gemerkt</h2><p>Alles gespeichert auf diesem Handy, jederzeit abrufbar.</p></div>
      <div class="seg" role="tablist">
        <button class="seg-btn ${sub === "posts" ? "active" : ""}" data-sub="posts" role="tab">♥ Beiträge <span>${posts.length}</span></button>
        <button class="seg-btn ${sub === "recipes" ? "active" : ""}" data-sub="recipes" role="tab">★ Rezepte <span>${list.length}</span></button>
      </div>
      ${sub === "posts"
        ? (posts.length ? posts.map(postItem).join("") : `<div class="empty small">Tippe bei einem Beitrag auf das Herz, um ihn hier zu speichern.</div>`)
        : (list.length ? list.map(recipeItem).join("") : `<div class="empty small">Tippe bei einem Rezept auf den Stern.</div>`)}
      ${CFG.askName !== false ? `<p class="name-change">${name ? `Made with love for ${esc(name)} · ` : ""}<button id="change-name">Name ändern</button></p>` : ""}
    </div></div>`;
    view.querySelectorAll("[data-recipe]").forEach((el) =>
      el.addEventListener("click", () => pushRoute("#recipe/" + encodeURIComponent(el.dataset.recipe)))
    );
    view.querySelectorAll("[data-saved-post]").forEach((el) =>
      el.addEventListener("click", () => pushRoute("#saved-post/" + encodeURIComponent(el.dataset.savedPost)))
    );
    view.querySelectorAll("[data-sub]").forEach((el) =>
      el.addEventListener("click", () => { sessionStorage.setItem("swifttok.savedTab", el.dataset.sub); renderSaved(); })
    );
    const cn = $("#change-name");
    if (cn) cn.onclick = () => { localStorage.removeItem(NAME_KEY); sessionStorage.removeItem("swifttok.splash"); location.hash = "#feed"; location.reload(); };
  }

  function fmtQty(q, unit) {
    if (q == null) return "";
    let r;
    if (/^(g|ml|kg|l)$/i.test(unit || "") && q >= 1) r = q >= 30 ? Math.round(q / 5) * 5 : Math.round(q);
    else r = q >= 10 ? Math.round(q) : Math.round(q * 4) / 4;
    if (r === 0) r = 0.25;
    const whole = Math.floor(r), frac = r - whole;
    const fr = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[frac];
    if (fr) return (whole ? whole : "") + fr;
    return String(r);
  }

  async function openRecipe(id) {
    const pool = await loadRecipes();
    const r = pool.find((x) => x.id === id) || getSaved()[id];
    if (!r) { history.replaceState(null, "", "#recipes"); return route(); }
    const d = DIET[r.diet] || DIET.vegi;
    const base = r.servings || 2;
    let servings = base;
    const reader = $("#reader");
    reader.style.setProperty("--c", d.color);
    const ingHtml = () => (r.ingredients || []).map((g) =>
      `<li><span class="amt">${g.qty != null ? fmtQty((g.qty * servings) / base, g.unit) + (g.unit ? " " + esc(g.unit) : "") : esc(g.unit || "")}</span><span>${inline(g.item)}</span></li>`
    ).join("");
    reader.innerHTML = `
      <div class="reader-bar">
        <button class="icon-btn" id="r-back" aria-label="Zurück">${ICON.back}</button>
        <span class="chip">${esc(d.label)}</span>
        <button class="icon-btn ${isSaved(r.id) ? "starred" : ""}" id="r-star" aria-label="Merken">${ICON.star}</button>
      </div>
      <div class="reader-scroll">
        <div class="recipe-hero" style="height:170px">${recipeArt(r)}</div>
        <article class="article" style="padding-top:20px">
          <div class="kicker">Rezept${r.season ? " · " + esc(r.season) : ""}</div>
          <h1>${esc(r.title)}</h1>
          <p class="lead">${inline(r.intro || "")}</p>
          <div class="facts">
            <div class="fact"><b>Zeit</b><span>${esc(r.time || "")}</span></div>
            <div class="fact"><b>Schwierigkeit</b><span>${esc(r.difficulty || "einfach")}</span></div>
          </div>
          <h2>Zutaten</h2>
          <div class="servings"><button id="s-minus" aria-label="Weniger">−</button><span id="s-val">${servingsLabel(r, servings)}</span><button id="s-plus" aria-label="Mehr">+</button></div>
          <ul class="ingredients" id="ing">${ingHtml()}</ul>
          <h2>Zubereitung</h2>
          <ol class="steps">${(r.steps || []).map((s) => `<li>${inline(s)}</li>`).join("")}</ol>
          ${r.tip ? `<div class="callout"><b>Tipp:</b> ${inline(r.tip)}</div>` : ""}
          ${r.why ? `<div class="callout"><b>Warum es gut tut:</b> ${inline(r.why)}</div>` : ""}
        </article>
      </div>`;
    reader.hidden = false;
    reader.querySelector(".reader-scroll").scrollTop = 0;
    $("#r-back").onclick = goBack;
    $("#r-star").onclick = (e) => e.currentTarget.classList.toggle("starred", toggleSaved(r));
    const upd = () => { $("#s-val").innerHTML = servingsLabel(r, servings); $("#ing").innerHTML = ingHtml(); };
    $("#s-minus").onclick = () => { if (servings > 1) { servings--; upd(); } };
    $("#s-plus").onclick = () => { if (servings < 24) { servings++; upd(); } };
  }

  /* ---------------- Start ---------------- */
  function init() {
    initSplash();
    // Bilder, die nicht laden (z. B. offline), unsichtbar machen statt kaputt anzeigen
    document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
    document.querySelectorAll(".tab").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.tab === state.tab && location.hash.replace("#", "") === b.dataset.tab) {
          if (b.dataset.tab === "feed") { const f = $("#feed"); if (f) f.scrollTo({ top: 0, behavior: "smooth" }); }
          return;
        }
        location.hash = "#" + b.dataset.tab;
      })
    );
    $("#sheet-backdrop").addEventListener("click", closeSheet);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!$("#sheet").hidden) closeSheet();
      else if (!$("#reader").hidden) goBack();
    });
    window.addEventListener("hashchange", route);
    // Nach dem Vollbild die Ausrichtung wieder freigeben
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (_) {} }
    });
    // Wenn die App wieder geöffnet wird: prüfen, ob ein neuer Tag / 12:00 erreicht ist
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      const t = nowParts();
      if (state.feedLoadedFor !== t.date || state.lastLocked !== isLocked(t)) {
        state.feed = null; state.feedLoadedFor = null;
        if ($("#reader").hidden && state.tab === "feed") renderFeed();
      }
    });
    route();
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  init();
})();
