/* Mohammed Elmehdi Mehaya · portfolio
   Content lives in content/site.json and content/projects.json.
   Edit those files (or use tools/add_media.py) — no code change needed. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LANGS = ["en", "fr", "ar"];
  let SITE, PROJECTS, lang = "en", filter = "all", current = -1, lbList = [], lbIdx = 0;

  const t = (o) => (o == null ? "" : typeof o === "string" ? o : (o[lang] ?? o.en ?? ""));
  const ui = (k) => t(SITE.ui[k]) || k;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad2 = (n) => String(n).padStart(2, "0");

  /* ---------------- loader ---------------- */
  let pct = 0, ready = false;
  const pctEl = $(".loader-pct"), barEl = $(".loader-bar i");
  const tick = setInterval(() => {
    pct = Math.min(ready ? 100 : 90, pct + (ready ? 9 : Math.random() * 7));
    pctEl.textContent = String(Math.floor(pct)).padStart(3, "0");
    barEl.style.width = pct + "%";
    if (pct >= 100) { clearInterval(tick); setTimeout(() => { document.body.classList.add("loaded"); document.body.classList.remove("is-loading"); }, 180); }
  }, 60);

  /* ---------------- boot ---------------- */
  Promise.all([fetch("content/site.json").then((r) => r.json()), fetch("content/projects.json").then((r) => r.json())])
    .then(([s, p]) => {
      SITE = s; PROJECTS = p;
      // privacy-friendly visit counter (no cookies): set "goatcounter" in content/site.json
      if (SITE.goatcounter && !document.getElementById("gc")) {
        const g = document.createElement("script");
        g.id = "gc"; g.async = true; g.src = "https://gc.zgo.at/count.js";
        g.dataset.goatcounter = `https://${SITE.goatcounter}.goatcounter.com/count`;
        document.head.appendChild(g);
      }
      const saved = localStorage.getItem("lang");
      const qs = new URLSearchParams(location.search).get("lang");
      const nav = (navigator.language || "en").slice(0, 2);
      lang = [qs, saved, nav].find((l) => LANGS.includes(l)) || "en";
      initStatic();
      setLang(lang, true);
      const v = $("#heroVideo");
      const done = () => { ready = true; };
      v.addEventListener("canplay", done, { once: true });
      setTimeout(done, 2500);
      route();
    })
    .catch((e) => { console.error(e); ready = true; });

  /* ---------------- language ---------------- */
  function setLang(l, first) {
    lang = l;
    localStorage.setItem("lang", l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    $$(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === l));
    $$("[data-i18n]").forEach((el) => { el.textContent = ui(el.dataset.i18n); });
    renderAll();
    if (current >= 0) renderCase(current, true);
    if (!first) observeReveal();
  }
  $$(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  /* ---------------- one-time setup ---------------- */
  function initStatic() {
    // hero video + HUD
    const v = $("#heroVideo");
    v.poster = SITE.hero_poster; v.src = SITE.hero_video;
    v.play().catch(() => {});
    const hud = SITE.hero_hud || [];
    const prog = $("#hudProgress");
    prog.innerHTML = hud.map(() => "<span><i></i></span>").join("");
    let lastLabel = -1;
    v.addEventListener("timeupdate", () => {
      const ct = v.currentTime, dur = v.duration || 21;
      let k = 0; hud.forEach((h, i) => { if (ct >= h.t) k = i; });
      if (k !== lastLabel) { lastLabel = k; typeLabel(hud[k].label); }
      $$("span", prog).forEach((s, i) => {
        const a = hud[i].t, b = i + 1 < hud.length ? hud[i + 1].t : dur;
        const f = ct <= a ? 0 : ct >= b ? 1 : (ct - a) / (b - a);
        s.firstChild.style.transform = `scaleX(${f})`;
      });
    });
    const clock = () => {
      const d = new Date(Date.now() + 3600e3); // Algiers, UTC+1
      $("#hudClock").textContent = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())} CET`;
    };
    clock(); setInterval(clock, 1000);

    // header behaviour
    let lastY = 0;
    addEventListener("scroll", () => {
      const y = scrollY, h = $("#hero").offsetHeight - 80;
      $("#hdr").classList.toggle("solid", y > h);
      $("#hdr").classList.toggle("hide", y > lastY && y > h + 200);
      lastY = y;
      scrollEffects();
    }, { passive: true });

    // cursor preview
    const cp = $("#cursorPreview");
    let mx = 0, my = 0, cx = 0, cy = 0;
    addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
    (function loop() { cx += (mx - cx) * 0.14; cy += (my - cy) * 0.14; cp.style.left = cx + "px"; cp.style.top = cy + "px"; requestAnimationFrame(loop); })();

    // case + lightbox controls
    $("#caseClose").addEventListener("click", () => { location.hash = "#work"; });
    $("#casePrev").addEventListener("click", () => openCase((current - 1 + PROJECTS.length) % PROJECTS.length));
    $("#caseNext").addEventListener("click", () => openCase((current + 1) % PROJECTS.length));
    $("#lbClose").addEventListener("click", closeLB);
    $("#lbPrev").addEventListener("click", () => showLB(lbIdx - 1));
    $("#lbNext").addEventListener("click", () => showLB(lbIdx + 1));
    $("#lb").addEventListener("click", (e) => { if (e.target.id === "lb") closeLB(); });
    addEventListener("keydown", (e) => {
      if ($("#lb").classList.contains("open")) {
        if (e.key === "Escape") closeLB();
        if (e.key === "ArrowRight") showLB(lbIdx + (lang === "ar" ? -1 : 1));
        if (e.key === "ArrowLeft") showLB(lbIdx + (lang === "ar" ? 1 : -1));
      } else if (current >= 0 && e.key === "Escape") location.hash = "#work";
    });
    addEventListener("hashchange", route);
    $("#year").textContent = new Date().getFullYear();
  }

  let typeTimer;
  function typeLabel(s) {
    const el = $("#hudLabel"); clearInterval(typeTimer);
    if (reduce) { el.textContent = s; return; }
    let i = 0; el.textContent = "";
    typeTimer = setInterval(() => { el.textContent = s.slice(0, ++i) + (i < s.length ? "▍" : ""); if (i >= s.length) clearInterval(typeTimer); }, 22);
  }

  /* ---------------- render everything ---------------- */
  let roleTimer;
  function renderAll() {
    // hero
    $("#heroLoc").textContent = t(SITE.location);
    const name = t(SITE.name);
    $("#heroName").innerHTML = name.split(" ").map((w, i) => `<span class="w"><span style="transition-delay:${0.15 + i * 0.09}s">${esc(w)}</span></span>`).join("");
    $("#heroHeadline").textContent = t(SITE.headline);
    clearInterval(roleTimer);
    const roles = t(SITE.roles) || [];
    let ri = 0;
    const showRole = () => { $("#roleRot").innerHTML = `<span>${esc(roles[ri % roles.length])}</span>`; ri++; };
    showRole(); roleTimer = setInterval(showRole, 2600);
    document.title = `${name} · ${roles.slice(0, 3).join(" · ")}`;

    // statement (word-by-word on scroll)
    $("#statementText").innerHTML = t(SITE.headline).split(/\s+/).map((w) => `<span class="sw">${esc(w)}</span>`).join(" ");

    // stats
    $("#stats").innerHTML = SITE.stats.map((s, i) => `<div class="stat rv" style="--d:${i * 0.08}s"><span class="stat-num" data-count="${s.value}">0</span>${s.unit ? `<sup>${esc(s.unit)}</sup>` : ""}<p>${esc(t(s.label))}</p></div>`).join("");
    // unit inside the number box
    $$("#stats .stat").forEach((st) => { const sup = $("sup", st); if (sup) $(".stat-num", st).appendChild(sup); });

    // media strip
    const imgs = PROJECTS.flatMap((p) => p.media.filter((m) => m.type === "image").map((m) => m.src));
    const half = Math.ceil(imgs.length / 2);
    const row = (arr) => arr.concat(arr).map((s) => `<img src="${s}" alt="" loading="lazy">`).join("");
    $("#stripA").innerHTML = row(imgs.slice(0, half));
    $("#stripB").innerHTML = row(imgs.slice(half));

    renderFilters(); renderWork();

    // about
    $("#aboutPhoto").src = SITE.photo; $("#aboutPhoto").alt = name;
    $("#aboutLoc").textContent = `${t(SITE.location)} · 36.75°N 3.06°E`;
    $("#aboutText").innerHTML = t(SITE.about).map((p, i) => `<p class="rv" style="--d:${i * 0.1}s">${esc(p)}</p>`).join("");
    $("#eduList").innerHTML = SITE.education.map((e) => `<div><b class="mono">${e.year}</b> ${esc(t(e.text))}</div>`).join("");
    $("#langList").textContent = t(SITE.languages);

    // timeline
    $("#timeline").innerHTML = `<div class="tl-line"><i id="tlFill"></i></div>` + SITE.timeline.map((x, i) => `<div class="tl-item rv" style="--d:${i * 0.07}s"><div class="tl-year">${x.year}</div><p>${esc(t(x.text))}</p></div>`).join("");

    // skills + marquee
    $("#skillGroups").innerHTML = SITE.skills.map((g, i) => `<div class="sg rv" style="--d:${i * 0.06}s"><h3>${esc(t(g.group))}</h3><ul>${g.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
    const words = ["Robotics", "UAV", "Embedded AI", "LoRaWAN", "Computer Vision", "Photogrammetry", "KiCad", "ArduPilot", "YOLO", "Rocket propulsion", "Edge AI", "Sensor fusion"];
    $("#marquee").innerHTML = words.concat(words).map((w) => `<span>${w}</span>`).join("");
    $("#talkList").innerHTML = SITE.talks.map((x) => `<li class="rv"><b>${x.year}</b><span>${esc(t(x.text))}</span></li>`).join("");

    // contact
    const m = $("#contactMail"); m.href = `mailto:${SITE.email}`; m.textContent = SITE.email;
    const ph = $("#contactPhone"); ph.href = `tel:${SITE.phone.replace(/\s/g, "")}`; ph.textContent = SITE.phone;
    $("#contactLoc").textContent = t(SITE.location);
    $("#downloads").innerHTML = (SITE.downloads || []).map((d) => `<a class="dl" href="${d.href}" target="_blank" rel="noopener">↓ ${esc(t(d.label))}</a>`).join(" ");
    $("#footName").textContent = name;

    // social links
    const soc = SITE.social || [];
    $("#socHdr").innerHTML = soc.map((s) => `<a href="${s.url}" target="_blank" rel="noopener" aria-label="${s.label}" title="${s.label}">${ICONS[s.id] || ""}</a>`).join("");
    $("#socContact").innerHTML = soc.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${ICONS[s.id] || ""}<span>${s.label}</span><i>↗</i></a>`).join("");

    // CV link in the menu follows the language
    const cv = (SITE.downloads || []).find((d) => d.lang === lang) || (SITE.downloads || [])[0];
    const navCv = $("#navCv"); if (cv) { navCv.href = cv.href; navCv.style.display = ""; } else navCv.style.display = "none";

    // certificates
    $("#certList").innerHTML = (SITE.certificates || []).map((c, i) => `
      <a class="cert rv" style="--d:${i * 0.08}s" href="${c.url}" target="_blank" rel="noopener">
        <span class="cert-img"><img src="${c.img}" alt="${esc(c.title)}" loading="lazy"></span>
        <span class="cert-meta mono">${esc(c.issuer)} · ${esc(c.date)}</span>
        <span class="cert-title">${esc(t(c.title_i18n) || c.title)}</span>
        <span class="cert-verify mono">${ui("verify")} ↗</span>
      </a>`).join("");

    observeReveal();
  }

  const ICONS = {
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h4v16h-4V8zm7.5 0h3.8v2.2h.05c.53-1 1.83-2.2 3.77-2.2 4.03 0 4.78 2.65 4.78 6.1V24h-4v-8.1c0-1.93-.03-4.42-2.7-4.42-2.7 0-3.1 2.1-3.1 4.28V24h-4V8z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v2.9h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>',
  };

  /* ---------------- work list ---------------- */
  const catKeys = () => ["all", ...new Set(PROJECTS.flatMap((p) => p.categories))];
  function renderFilters() {
    $("#filters").innerHTML = catKeys().map((c) => {
      const n = c === "all" ? PROJECTS.length : PROJECTS.filter((p) => p.categories.includes(c)).length;
      return `<button data-f="${c}" class="${c === filter ? "on" : ""}">${esc(c === "all" ? ui("all") : ui("cat_" + c))}<sup>${n}</sup></button>`;
    }).join("");
    $$("#filters button").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; renderFilters(); applyFilter(); }));
    const media = PROJECTS.reduce((a, p) => a + p.media.length, 0);
    $("#workMeta").textContent = `${pad2(PROJECTS.length)} ${ui("projects_count")} · ${media} ${ui("media_count")}`;
  }
  function renderWork() {
    $("#workList").innerHTML = PROJECTS.map((p, i) => `
      <li class="wrow rv" data-i="${i}" style="--d:${(i % 6) * 0.05}s">
        <a href="#/${p.id}">
          <span class="w-thumb"><img src="${p.cover}" alt="" loading="lazy"></span>
          <span class="w-idx mono">${pad2(i + 1)}</span>
          <span class="w-title">${esc(t(p.title))}</span>
          <span class="w-tag">${esc(t(p.tagline))}</span>
          <span class="w-meta"><span class="mono">${esc(p.years)}</span><span class="w-arrow">→</span></span>
        </a>
      </li>`).join("");
    applyFilter();
    const cp = $("#cursorPreview"), inner = $(".cp-inner", cp);
    $$(".wrow").forEach((row) => {
      row.addEventListener("mouseenter", () => {
        if (matchMedia("(max-width:720px)").matches) return;
        const p = PROJECTS[+row.dataset.i];
        inner.innerHTML = p.preview ? `<video src="${p.preview}" poster="${p.cover}" muted loop playsinline autoplay></video>` : `<img src="${p.cover}" alt="">`;
        const vv = $("video", inner); if (vv) vv.play().catch(() => {});
        cp.classList.add("on");
      });
      row.addEventListener("mouseleave", () => cp.classList.remove("on"));
    });
  }
  function applyFilter() {
    $$(".wrow").forEach((row) => {
      const p = PROJECTS[+row.dataset.i];
      row.classList.toggle("out", !(filter === "all" || p.categories.includes(filter)));
    });
  }

  /* ---------------- case study ---------------- */
  function route() {
    if (!PROJECTS) return;
    const m = location.hash.match(/^#\/([\w-]+)/);
    if (m) {
      const i = PROJECTS.findIndex((p) => p.id === m[1]);
      if (i >= 0) {
        // count each opened project as its own page in GoatCounter
        const gcCount = () => window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: `/project/${m[1]}`, title: t(PROJECTS[i].title), event: false });
        if (window.goatcounter && window.goatcounter.count) gcCount(); else setTimeout(gcCount, 1500);
        return openCase(i, true);
      }
    }
    closeCase();
  }
  function openCase(i, fromRoute) {
    if (!fromRoute) { location.hash = `#/${PROJECTS[i].id}`; return; }
    $("#cursorPreview").classList.remove("on");
    renderCase(i);
    const c = $("#case"); c.classList.add("open"); c.setAttribute("aria-hidden", "false");
    document.body.classList.add("lock");
  }
  function closeCase() {
    const c = $("#case");
    if (!c.classList.contains("open")) return;
    c.classList.remove("open"); c.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lock");
    $$("video", c).forEach((v) => v.pause());
    current = -1;
  }
  let caseIO;
  function renderCase(i, keepScroll) {
    current = i;
    const p = PROJECTS[i], next = PROJECTS[(i + 1) % PROJECTS.length];
    const heroM = p.media.find((m) => m.type === "video") || p.media[0] || { type: "image", src: p.cover };
    const portrait = /descent|rig/.test(heroM.src);
    $("#caseIdx").textContent = `${pad2(i + 1)} / ${pad2(PROJECTS.length)}`;
    $("#caseBarTitle").textContent = t(p.title);
    const heroHTML = heroM.type === "video"
      ? `<video src="${heroM.src}" poster="${heroM.poster || p.cover}" muted loop playsinline autoplay data-auto></video>`
      : `<img src="${heroM.src}" alt="">`;
    const metrics = (p.metrics || []).length ? `<div class="cs-metrics">${p.metrics.map((m) => `<div class="cs-metric rv"><span class="stat-num" data-count="${m.value}">0</span>${m.unit ? `<sup>${esc(m.unit)}</sup>` : ""}<p>${esc(t(m.label))}</p></div>`).join("")}</div>` : "";
    $("#caseBody").innerHTML = `
      <div class="cs-hero ${portrait ? "portrait" : ""}">${heroHTML}
        <div class="cs-hero-text">
          <div class="cs-cats mono">${p.categories.map((c) => `<span>${esc(ui("cat_" + c))}</span>`).join("")}</div>
          <h1 class="cs-title">${esc(t(p.title))}</h1>
          <p class="cs-tagline">${esc(t(p.tagline))}</p>
        </div>
      </div>
      <dl class="cs-spec">
        <div><dt class="mono">${ui("years")}</dt><dd>${esc(p.years)}</dd></div>
        <div><dt class="mono">${ui("org")}</dt><dd>${esc(t(p.org))}</dd></div>
        <div><dt class="mono">${ui("role")}</dt><dd>${esc(t(p.role))}</dd></div>
      </dl>
      ${metrics}
      <div class="cs-sections">${(p.sections || []).map((s, k) => `<div class="cs-sec rv"><h3><span class="n">${pad2(k + 1)}</span>${esc(t(s.h))}</h3><p>${esc(t(s.p))}</p></div>`).join("")}</div>
      ${(p.stack || []).length ? `<div class="cs-stack"><h4 class="mono">${ui("stack")}</h4><ul>${p.stack.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      <div class="cs-gallery"><h4 class="mono"><span>${ui("gallery")}</span><span>${pad2(p.media.length)}</span></h4>
        <div class="cs-grid">${p.media.map((m, k) => `
          <figure class="cs-item rv" data-k="${k}">
            ${m.type === "video" ? `<video src="${m.src}" poster="${m.poster || ""}" muted loop playsinline preload="none" data-auto></video><span class="vbadge mono"><i></i>VIDEO</span>` : m.type === "youtube" ? `<img src="https://img.youtube.com/vi/${m.id}/hqdefault.jpg" alt=""><span class="vbadge mono"><i></i>YOUTUBE</span>` : `<img src="${m.src}" alt="${esc(t(m.caption))}" loading="lazy">`}
            ${m.caption ? `<figcaption>${esc(t(m.caption))}</figcaption>` : ""}
          </figure>`).join("")}</div>
      </div>
      <a class="cs-next" data-next="${(i + 1) % PROJECTS.length}"><img src="${next.cover}" alt=""><div><span class="mono">${ui("next")} · ${pad2(((i + 1) % PROJECTS.length) + 1)}</span><h3>${esc(t(next.title))}</h3></div></a>`;
    const hv = $(".cs-hero video, .cs-hero img");
    const markPortrait = () => { const w = hv.videoWidth || hv.naturalWidth, h = hv.videoHeight || hv.naturalHeight; if (w && h) $(".cs-hero").classList.toggle("portrait", h > w); };
    if (hv) { hv.addEventListener("loadedmetadata", markPortrait); hv.addEventListener("load", markPortrait); markPortrait(); }
    if (!keepScroll) $("#caseScroll").scrollTop = 0;
    $(".cs-next").addEventListener("click", () => openCase(+$(".cs-next").dataset.next));
    lbList = p.media;
    $$(".cs-item").forEach((f) => f.addEventListener("click", () => showLB(+f.dataset.k)));
    // autoplay videos only when visible
    caseIO && caseIO.disconnect();
    caseIO = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { root: $("#caseScroll"), threshold: 0.25 });
    $$("video[data-auto]", $("#caseBody")).forEach((v) => caseIO.observe(v));
    observeReveal($("#caseScroll"));
  }

  /* ---------------- lightbox ---------------- */
  function showLB(k) {
    if (!lbList.length) return;
    lbIdx = (k + lbList.length) % lbList.length;
    const m = lbList[lbIdx];
    $("#lbMedia").innerHTML = m.type === "video" ? `<video src="${m.src}" poster="${m.poster || ""}" controls autoplay loop muted playsinline></video>`
      : m.type === "youtube" ? `<iframe width="960" height="540" style="max-width:92vw;aspect-ratio:16/9;height:auto;border:0" src="https://www.youtube-nocookie.com/embed/${m.id}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
      : `<img src="${m.src}" alt="">`;
    $("#lbCap").textContent = `${pad2(lbIdx + 1)} / ${pad2(lbList.length)} · ${t(m.caption)}`;
    $("#lb").classList.add("open"); $("#lb").setAttribute("aria-hidden", "false");
  }
  function closeLB() { $("#lb").classList.remove("open"); $("#lbMedia").innerHTML = ""; $("#lb").setAttribute("aria-hidden", "true"); }

  /* ---------------- scroll effects ---------------- */
  function scrollEffects() {
    // statement words
    const st = $("#statementText");
    if (st) {
      const r = st.getBoundingClientRect(), vh = innerHeight;
      const f = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const ws = $$(".sw", st), n = Math.round(f * ws.length);
      ws.forEach((w, i) => w.classList.toggle("on", i < n));
    }
    // timeline progress
    const tl = $("#timeline");
    if (tl) {
      const r = tl.getBoundingClientRect(), vh = innerHeight;
      const f = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height * 0.9)));
      tl.style.setProperty("--p", f);
      const fill = $("#tlFill"); if (fill) fill.style.setProperty("--p", f);
      const items = $$(".tl-item", tl); items.forEach((it, i) => it.classList.toggle("on", f >= (i + 0.5) / items.length));
    }
  }

  /* ---------------- reveal + counters ---------------- */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const target = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    const isYear = Number.isInteger(target) && target >= 1900 && target <= 2100;
    const fmt = (v) => isYear ? String(Math.round(v)) : Number(v).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const sup = el.querySelector("sup"), supHTML = sup ? sup.outerHTML : "";
    if (reduce || isYear) { el.innerHTML = fmt(target) + supHTML; return; }
    const t0 = performance.now(), D = 1600;
    (function step(now) {
      const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 4);
      el.innerHTML = fmt(target * e) + supHTML;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function observeReveal(root) {
    const io = new IntersectionObserver((es, o) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      $$("[data-count]", e.target).forEach(countUp);
      o.unobserve(e.target);
    }), { root: root || null, threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(".rv:not(.in)", root || document).forEach((el) => io.observe(el));
    // metric boxes inside sup-wrapped numbers
    $$(".stat-num", root || document).forEach((n) => { const s = n.nextElementSibling; if (s && s.tagName === "SUP") n.appendChild(s); });
  }
})();
