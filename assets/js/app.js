/* موقع الشيخ محمود علي البنا — منطق الصفحة */
(() => {
  "use strict";

  const AR = "٠١٢٣٤٥٦٧٨٩";
  const ar = (n) => String(n).replace(/\d/g, (d) => AR[+d]);
  const pad3 = (n) => String(n).padStart(3, "0");

  const MURATTAL_BASE = "https://cdn.mp3quran.net/audio/mahmoud-banna/r1/";
  const MUJAWWAD_BASE = "https://cdn.mp3quran.net/audio/mahmoud-banna/r2/";
  const ARCHIVE_BASE = "https://archive.org/download/";
  const COLLECTION_MAIN = "Tasjilat-Mojawada_Kharijia_Mahmud_Ali_Al_Banna_uP_bY_mUSLEm";

  const norm = (s) =>
    String(s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  let surahs = [];
  let rare = [];
  const lists = { murattal: [], mujawwad: [], rare: [] };
  const state = { kind: null, idx: -1 };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- المشغل ---------- */
  const playerEl = $("#player");
  const audio = $("#audio");
  const pTitle = $("#p-title");
  const pKind = $("#p-kind");
  const pToggle = $("#p-toggle");
  const pRange = $("#p-range");
  const pCur = $("#p-cur");
  const pDur = $("#p-dur");
  const pDl = $("#p-dl");

  const KIND_LABEL = { murattal: "المصحف المرتل", mujawwad: "المصحف المجود", rare: "تسجيل نادر" };

  const fmt = (sec) => {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${ar(m)}:${ar(String(s).padStart(2, "0"))}`;
  };

  function loadTrack(kind, idx) {
    const list = lists[kind];
    if (!list || !list[idx]) return;
    state.kind = kind;
    state.idx = idx;
    const t = list[idx];
    audio.src = t.url;
    pTitle.textContent = t.name;
    pKind.textContent = t.sub ? `${KIND_LABEL[kind]} • ${t.sub}` : KIND_LABEL[kind];
    pDl.href = t.url;
    pDl.setAttribute("download", t.file || "");
    playerEl.hidden = false;
    document.body.classList.add("has-player");
    pRange.value = 0;
    pCur.textContent = fmt(0);
    pDur.textContent = t.len || "٠:٠٠";
    markPlaying();
    audio.play().catch(() => {});
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.name,
        artist: "الشيخ محمود علي البنا",
        album: KIND_LABEL[kind],
      });
      try {
        navigator.mediaSession.setActionHandler("previoustrack", prevTrack);
        navigator.mediaSession.setActionHandler("nexttrack", nextTrack);
      } catch (_) {}
    }
  }

  function nextTrack() {
    if (state.kind === null) return;
    const list = lists[state.kind];
    if (state.idx + 1 < list.length) loadTrack(state.kind, state.idx + 1);
  }
  function prevTrack() {
    if (state.kind === null) return;
    if (state.idx > 0) loadTrack(state.kind, state.idx - 1);
    else audio.currentTime = 0;
  }

  function markPlaying() {
    $$(".s-card.is-playing, .track.is-playing").forEach((el) => el.classList.remove("is-playing"));
    if (!state.kind || state.idx < 0) return;
    const sel =
      state.kind === "rare"
        ? `.track[data-i="${state.idx}"]`
        : `.s-card[data-kind="${state.kind}"][data-i="${state.idx}"]`;
    const el = $(sel);
    if (el) el.classList.add("is-playing");
  }

  pToggle.addEventListener("click", () => {
    if (!audio.src) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });
  $("#p-next").addEventListener("click", nextTrack);
  $("#p-prev").addEventListener("click", prevTrack);
  $("#p-close").addEventListener("click", () => {
    audio.pause();
    playerEl.hidden = true;
    document.body.classList.remove("has-player");
  });

  audio.addEventListener("play", () => {
    pToggle.textContent = "❚❚";
    pToggle.setAttribute("aria-label", "إيقاف مؤقت");
  });
  audio.addEventListener("pause", () => {
    pToggle.textContent = "▶";
    pToggle.setAttribute("aria-label", "تشغيل");
  });
  audio.addEventListener("loadedmetadata", () => {
    if (isFinite(audio.duration) && audio.duration > 0) pDur.textContent = fmt(audio.duration);
  });
  audio.addEventListener("timeupdate", () => {
    if (!isFinite(audio.duration) || !audio.duration) return;
    pRange.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
    pCur.textContent = fmt(audio.currentTime);
  });
  audio.addEventListener("ended", nextTrack);
  audio.addEventListener("error", () => {
    if (audio.src) pTitle.textContent = "تعذّر تشغيل الملف، جرّب سورة أخرى";
  });
  pRange.addEventListener("input", () => {
    if (!isFinite(audio.duration) || !audio.duration) return;
    audio.currentTime = (Number(pRange.value) / 1000) * audio.duration;
  });

  /* ---------- بطاقات السور ---------- */
  function buildGrid(kind, gridEl) {
    const base = kind === "murattal" ? MURATTAL_BASE : MUJAWWAD_BASE;
    const frag = document.createDocumentFragment();
    surahs.forEach((s, i) => {
      const url = base + pad3(s.n) + ".mp3";
      lists[kind].push({ name: `سورة ${s.name}`, sub: "حفص عن عاصم", url, file: pad3(s.n) + ".mp3" });

      const card = document.createElement("div");
      card.className = "s-card";
      card.dataset.kind = kind;
      card.dataset.i = String(i);
      card.title = `سورة ${s.name} — ${ar(s.ayahs)} آية`;
      card.innerHTML = `
        <span class="s-num">${ar(s.n)}</span>
        <span class="s-body">
          <span class="s-name">${s.name}</span>
          <span class="s-meta">${ar(s.ayahs)} آية • ${s.type}</span>
        </span>
        <span class="s-act">
          <button class="icon-btn" data-act="play" title="تشغيل" aria-label="تشغيل سورة ${s.name}">▶</button>
          <a class="icon-btn" href="${url}" download="${pad3(s.n)}.mp3" target="_blank" rel="noopener" title="تنزيل" aria-label="تنزيل سورة ${s.name}">↓</a>
        </span>`;
      card.querySelector('[data-act="play"]').addEventListener("click", () => loadTrack(kind, i));
      frag.appendChild(card);
    });
    gridEl.appendChild(frag);
  }

  /* ---------- البحث والتصفية ---------- */
  function wireSearch(kind, inputEl, chipsEl, gridEl, countEl) {
    let q = "";
    let type = "all";
    const apply = () => {
      const nq = norm(q);
      const nqDigits = q.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).trim();
      let shown = 0;
      [...gridEl.children].forEach((card, i) => {
        const s = surahs[i];
        const okQ =
          !nq || norm(s.name).includes(nq) || norm(s.en).includes(nq) || String(s.n) === nqDigits;
        const okT = type === "all" || s.type === type;
        const vis = okQ && okT;
        card.hidden = !vis;
        if (vis) shown++;
      });
      countEl.textContent = shown
        ? `يظهر ${ar(shown)} من ${ar(surahs.length)} سورة`
        : "لا توجد سورة بهذا الاسم. جرّب الاسم بدون تشكيل، أو رقم السورة.";
    };
    inputEl.addEventListener("input", () => {
      q = inputEl.value;
      apply();
    });
    chipsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      $$(".chip", chipsEl).forEach((c) => c.classList.toggle("is-on", c === b));
      type = b.dataset.filter;
      apply();
    });
    apply();
  }

  /* ---------- التسجيلات النادرة ---------- */
  function fmtLen(l) {
    if (!l) return "";
    const m = l.match(/(\d{1,2}):(\d{2})/);
    return m ? `${ar(+m[1])}:${ar(m[2])}` : l;
  }

  function rareRow(t, i) {
    const metaBits = [t.place, t.year, t.note].filter(Boolean);
    const meta = metaBits.length ? metaBits.join(" · ") : "أرشيف الإنترنت — المكان والسنة غير موثّقين";
    const yt = t.yt
      ? ` · <a class="t-doc" href="${t.yt}" target="_blank" rel="noopener">المصدر الموثّق على يوتيوب</a>`
      : "";
    const row = document.createElement("div");
    row.className = "track";
    row.dataset.i = String(i);
    row.innerHTML = `
      <span class="t-idx">${ar(i + 1)}</span>
      <span class="t-body">
        <span class="t-name">${t.title}</span>
        <span class="t-meta">${meta}${yt}</span>
      </span>
      <span class="t-len">${fmtLen(t.length)}</span>
      <button class="t-play" title="تشغيل" aria-label="تشغيل ${t.title}">▶</button>`;
    row.querySelector(".t-play").addEventListener("click", () => loadTrack("rare", i));
    return row;
  }

  function buildRareList(listEl, items, collection) {
    const frag = document.createDocumentFragment();
    items.forEach((t) => {
      const i = lists.rare.length;
      lists.rare.push({
        name: t.title,
        sub: t.place || "تسجيل نادر",
        url: ARCHIVE_BASE + collection + "/" + encodeURIComponent(t.file),
        file: t.file,
        len: fmtLen(t.length),
      });
      frag.appendChild(rareRow(t, i));
    });
    listEl.appendChild(frag);
  }

  /* ---------- التابات ---------- */
  function activateTab(name) {
    $$(".tab").forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle("is-on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    ["murattal", "mujawwad", "rare"].forEach((k) => {
      const p = $("#panel-" + k);
      if (p) p.hidden = k !== name;
    });
  }


  /* ---------- ظهور هادئ للأقسام ---------- */
  function setupReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    const sel = ".sec-title,.pack,.card,.tl,.mosque,.photo,.quote,.embed-card,.notice-box,.quote-band,.track,.s-card";
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    const mark = (root) => {
      $$(sel, root).forEach((el) => {
        if (el.closest(".player")) return;
        if (!el.classList.contains("reveal")) {
          el.classList.add("reveal");
          io.observe(el);
        }
      });
    };
    mark(document);
    // الصفحات المخفية تُفحص عند فتحها
    window.addEventListener("hashchange", () => setTimeout(() => mark(document), 60));
  }

  /* ---------- التوجيه ---------- */
  const ROUTES = ["home", "sira", "mosques", "library", "qiraat", "photos", "quotes", "sources"];
  const ALIAS = { murattal: ["library", "murattal"], mujawwad: ["library", "mujawwad"], rare: ["library", "rare"] };

  function route() {
    let h = (location.hash || "#home").replace("#", "");
    let tab = null;
    if (ALIAS[h]) {
      tab = ALIAS[h][1];
      h = ALIAS[h][0];
    }
    if (!ROUTES.includes(h)) h = "home";
    ROUTES.forEach((r) => {
      const el = document.getElementById("route-" + r);
      if (el) el.hidden = r !== h;
    });
    if (tab) activateTab(tab);
    $$(".nav a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + h));
    const t = document.querySelector("#route-" + h + " .page-title");
    document.title = t ? `${t.textContent} — محمود علي البنا` : "الشيخ محمود علي البنا — الصفحة التعريفية";
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  /* ---------- الإقلاع ---------- */
  Promise.all([
    fetch("data/surahs.json").then((r) => r.json()),
    fetch("data/rare.json").then((r) => r.json()),
    fetch("data/rare-more.json").then((r) => r.json()),
  ])
    .then(([s, r, r2]) => {
      surahs = s;
      rare = r;
      buildGrid("murattal", $("#grid-murattal"));
      buildGrid("mujawwad", $("#grid-mujawwad"));
      wireSearch("murattal", $("#q-murattal"), $("#panel-murattal .chips"), $("#grid-murattal"), $("#count-murattal"));
      wireSearch("mujawwad", $("#q-mujawwad"), $("#panel-mujawwad .chips"), $("#grid-mujawwad"), $("#count-mujawwad"));
      buildRareList($("#rare-list"), r, COLLECTION_MAIN);
      $("#rare-count").textContent = `(${ar(r.length)} تسجيلًا)`;
      buildRareList($("#rare-more-list"), r2, "Mahmoud_Ali_Al_Banna_uP_bY_mUSLEm");
      $("#rare-more-count").textContent = `(${ar(r2.length)} تسجيلًا)`;

      $$(".tab").forEach((t) => t.addEventListener("click", () => activateTab(t.dataset.tab)));
      $$("[data-tab-link]").forEach((a) =>
        a.addEventListener("click", () => setTimeout(() => activateTab(a.dataset.tabLink), 0))
      );

      route();
      setupReveal();
    })
    .catch((err) => {
      console.error(err);
      const g = $("#grid-murattal");
      if (g) g.innerHTML = '<div class="empty">تعذّر تحميل بيانات السور. تأكد أن مجلد data موجود بجوار الصفحة.</div>';
    });
})();
