/* ==========================================================
   SkyPort Residence — etkileşim
   Akış: kule (kat seç) → cephe yakınlaşması → 3D daire planı → oda
   ========================================================== */
(function () {
  "use strict";

  const D = window.SKYPORT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.forEach((c) => c != null && n.append(c));
    return n;
  };
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? 0 : ms));
  const svgNS = "http://www.w3.org/2000/svg";

  const explorer = $("#explorer");
  const stage = $("#towerStage");
  const tip = $("#floorTip");
  const header = $(".site-header");

  const state = { stage: "tower", floor: null, view: 0, item: 0, busy: false, zoom: null };

  /* ---------------------------------------------------------
     Cephe geometrisi
     --------------------------------------------------------- */
  const F = D.facade;
  function lineY(i, x) {
    const ly = F.left.y0 + F.left.dy * i;
    const ry = F.right.y0 + F.right.dy * i;
    const t = (x - F.left.x) / (F.right.x - F.left.x);
    return ly + (ry - ly) * t;
  }
  function floorPoly(f) {
    let top, bot;
    if (f.commercial) { top = 9; bot = 10.2; }
    else { top = 8 - f.n; bot = 9 - f.n; }
    const x0 = f.x0 ?? F.left.x;
    const x1 = f.x1 ?? F.right.x;
    return [
      [x0, lineY(top, x0)], [x1, lineY(top, x1)],
      [x1, lineY(bot, x1)], [x0, lineY(bot, x0)]
    ];
  }
  const centroid = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  const floorLabel = (f) => (f.commercial ? "Zemin" : `${f.n}. Kat`);

  /* ---------------------------------------------------------
     Kule sahnesinin yerleşimi (cover + odak + zoom)
     --------------------------------------------------------- */
  function stageTransform(zoom, focus) {
    const vw = explorer.clientWidth, vh = explorer.clientHeight;
    const mobile = vw < 960;
    const base = Math.max(vw / F.width, vh / F.height);
    const s = base * zoom;
    const fx = focus ? focus[0] : (mobile ? 470 : 640);
    const fy = focus ? focus[1] : 430;
    const cx = focus ? 0.5 : (mobile ? 0.5 : 0.5);
    const cy = focus ? (mobile ? 0.42 : 0.5) : 0.5;
    const tx = clamp(vw * cx - fx * s, vw - F.width * s, 0);
    const ty = clamp(vh * cy - fy * s, vh - F.height * s, 0);
    return { s, tx, ty };
  }
  let T = { s: 1, tx: 0, ty: 0 };
  function layoutStage(zoom = 1, focus = null, instant = false) {
    T = stageTransform(zoom, focus);
    if (instant) stage.style.transition = "none";
    stage.style.transform = `translate3d(${T.tx}px, ${T.ty}px, 0) scale(${T.s})`;
    if (instant) { stage.getBoundingClientRect(); stage.style.transition = ""; }
  }
  const toScreen = ([x, y]) => [x * T.s + T.tx, y * T.s + T.ty];

  /* ---------------------------------------------------------
     Kat bantları + kat listesi
     --------------------------------------------------------- */
  const bandsG = $("#floorBands");
  const dimHole = $("#dimHole");
  const list = $("#floorList");
  const bands = new Map();
  const railBtns = new Map();

  D.floors.forEach((f) => {
    const pts = floorPoly(f);
    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "band" + (f.commercial ? " commercial" : ""));
    const poly = document.createElementNS(svgNS, "polygon");
    poly.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
    g.append(poly);
    bandsG.append(g);
    bands.set(f.n, { g, pts, f });

    g.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hoverFloor(f, e); });
    g.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") placeTip(e.clientX, e.clientY); });
    g.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hoverFloor(null); });
    g.addEventListener("click", () => selectFloor(f));

    const b = el("button", {
      class: f.commercial ? "commercial" : "",
      "aria-label": `${floorLabel(f)} — ${f.status}`,
      onclick: () => selectFloor(f),
      onmouseenter: () => hoverFloor(f, null),
      onmouseleave: () => hoverFloor(null),
      onfocus: () => hoverFloor(f, null),
      onblur: () => hoverFloor(null)
    }, el("span", { text: f.commercial ? "Z" : String(f.n) }), el("i"));
    list.append(el("li", {}, b));
    railBtns.set(f.n, b);
  });

  function setTip(f) {
    $(".tip-num small", tip).textContent = f.commercial ? "Zemin" : "Kat";
    $(".tip-num span", tip).textContent = f.commercial ? "Z" : f.n;
    $(".tip-title", tip).textContent = f.commercial ? "Ticari Alan" : D.unit.name;
    $(".tip-meta", tip).textContent = f.commercial ? "4 dükkân · zemin kat" : `${D.unit.net} m² net · ${D.unit.gross} m² brüt`;
    const badge = $(".tip-badge", tip);
    badge.textContent = f.status;
    badge.classList.toggle("commercial", !!f.commercial);
  }
  function placeTip(x, y) {
    const r = explorer.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let px = x - r.left + 22, py = y - r.top + 22;
    if (px + w > r.width - 12) px = x - r.left - w - 22;
    if (py + h > r.height - 12) py = y - r.top - h - 22;
    tip.style.transform = `translate3d(${px}px, ${py}px, 0)`;
  }
  function hoverFloor(f, e) {
    if (state.stage !== "tower") return;
    bands.forEach((b) => b.g.classList.remove("on"));
    railBtns.forEach((b) => b.classList.remove("on"));
    if (!f) {
      explorer.classList.remove("has-hover");
      tip.classList.remove("show");
      dimHole.setAttribute("points", "");
      return;
    }
    const b = bands.get(f.n);
    b.g.classList.add("on");
    railBtns.get(f.n).classList.add("on");
    dimHole.setAttribute("points", b.pts.map((p) => p.join(",")).join(" "));
    explorer.classList.add("has-hover");
    setTip(f);
    tip.classList.add("show");
    if (e) placeTip(e.clientX, e.clientY);
    else {
      // listeden gelindiyse: bandın sağ ucuna yerleştir
      const r = explorer.getBoundingClientRect();
      const [sx, sy] = toScreen([b.pts[1][0], (b.pts[1][1] + b.pts[2][1]) / 2]);
      placeTip(sx + r.left - 10, sy + r.top - 40);
    }
  }

  /* ---------------------------------------------------------
     Aşama yönetimi
     --------------------------------------------------------- */
  function setStage(name) {
    state.stage = name;
    explorer.dataset.stage = name;
    $(".layer-tower").setAttribute("aria-hidden", String(!(name === "tower" || name === "floor")));
    $(".layer-plan").setAttribute("aria-hidden", String(name !== "plan"));
    $(".layer-room").setAttribute("aria-hidden", String(name !== "room"));
    renderCrumbs();
  }

  async function selectFloor(f) {
    if (state.busy) return;
    if (f.commercial) {
      const sel = $("#formFloor");
      sel.value = "Zemin (Ticari)";
      $("#iletisim").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      return;
    }
    state.busy = true;
    state.floor = f;
    hoverFloor(f, null);
    tip.classList.remove("show");
    setStage("floor");

    const b = bands.get(f.n);
    const vw = explorer.clientWidth, vh = explorer.clientHeight;
    const base = Math.max(vw / F.width, vh / F.height);
    const bw = b.pts[1][0] - b.pts[0][0];
    const zoom = clamp((Math.min(vw, 1400) * 0.78) / bw / base, 1.5, 3.2);
    state.zoom = { zoom, focus: centroid(b.pts) };
    layoutStage(zoom, state.zoom.focus);

    await wait(1700);
    fillPanel();
    renderPlan();
    setStage("plan");
    await wait(950);
    // kuleyi arka planda sıfırla
    bands.forEach((x) => x.g.classList.remove("on"));
    explorer.classList.remove("has-hover");
    dimHole.setAttribute("points", "");
    state.zoom = null;
    layoutStage(1, null, true);
    state.busy = false;
  }

  function goTower() {
    if (state.stage === "tower") return;
    hoverFloor(null);
    setStage("tower");
    state.zoom = null;
    layoutStage(1, null, true);
  }
  function goPlan() {
    if (!state.floor) return goTower();
    setStage("plan");
  }

  /* ---------------------------------------------------------
     Plan + panel
     --------------------------------------------------------- */
  const planImg = $("#planImg");
  const planWrap = $("#planWrap");
  const hotspotsEl = $("#hotspots");
  const roomById = Object.fromEntries(D.rooms.map((r) => [r.id, r]));

  const viewsEl = $("#planViews");
  D.plans.forEach((p, i) => {
    viewsEl.append(el("button", {
      role: "tab", "aria-selected": String(i === 0), text: p.label,
      onclick: () => { state.view = i; renderPlan(true); }
    }));
  });

  function renderPlan(animate) {
    const p = D.plans[state.view];
    $$("button", viewsEl).forEach((b, i) => b.setAttribute("aria-selected", String(i === state.view)));
    const apply = () => {
      planImg.src = p.image;
      hotspotsEl.replaceChildren(...p.hotspots.map((h) => {
        const room = roomById[h.room];
        return el("button", {
          class: "hotspot",
          style: `left:${h.x}%;top:${h.y}%`,
          "aria-label": `${room.name} görselini aç`,
          onclick: () => openRoom(h.room, h)
        }, el("span", { text: room.name }));
      }));
    };
    if (animate && !reduceMotion) {
      planWrap.style.opacity = "0";
      setTimeout(() => { apply(); planWrap.style.opacity = ""; }, 350);
    } else apply();
  }

  function fillPanel() {
    const f = state.floor, u = D.unit;
    $("#panelFloor").textContent = floorLabel(f);
    $("#panelStatus").textContent = f.status;
    $("#panelName").textContent = u.name;
    $("#uRooms").textContent = u.rooms;
    $("#uNet").textContent = u.net;
    $("#uGross").textContent = u.gross;
    const price = $("#uPrice");
    price.replaceChildren(el("small", { text: "Fiyat" }), document.createTextNode(u.price || "İletişime geçin"));
    $("#uDesc").textContent = u.description;
    $("#roomLinks").replaceChildren(...D.rooms.map((r) =>
      el("li", {}, el("button", { text: r.name, onclick: () => openRoom(r.id) }))
    ));
    const sel = $("#formFloor");
    sel.value = floorLabel(f);
  }

  /* 3D eğim efekti (fare) */
  const planArea = $(".plan-area");
  const tilt = $("#planTilt");
  if (matchMedia("(hover: hover)").matches && !reduceMotion) {
    planArea.addEventListener("mousemove", (e) => {
      const r = planArea.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
    });
    planArea.addEventListener("mouseleave", () => { tilt.style.transform = ""; });
  }

  /* ---------------------------------------------------------
     Oda görünümü
     --------------------------------------------------------- */
  const items = D.rooms.flatMap((r) => r.images.map((src, k) => ({ room: r, src, k })));
  const media = $("#roomMedia");
  const mediaImgs = items.map((it) => {
    const img = el("img", { alt: `${it.room.name} iç mekân görseli`, loading: "lazy", decoding: "async" });
    img.dataset.src = it.src;
    media.append(img);
    return img;
  });

  async function openRoom(roomId, hotspot) {
    if (state.busy) return;
    state.busy = true;
    const idx = items.findIndex((it) => it.room.id === roomId);
    if (hotspot && state.stage === "plan" && !reduceMotion) {
      $$(".hotspot", hotspotsEl).forEach((h) => h.classList.remove("on"));
      planWrap.style.transformOrigin = `${hotspot.x}% ${hotspot.y}%`;
      planWrap.style.transform = "scale(2.6)";
      planWrap.classList.add("zoom-out");
      await wait(650);
    }
    showItem(idx);
    setStage("room");
    await wait(900);
    planWrap.style.transform = "";
    planWrap.classList.remove("zoom-out");
    state.busy = false;
  }

  function showItem(i) {
    state.item = (i + items.length) % items.length;
    const it = items[state.item];
    mediaImgs.forEach((img, k) => {
      if (k === state.item && !img.src) img.src = img.dataset.src;
      img.classList.toggle("on", k === state.item);
    });
    // komşuları önden yükle
    [state.item + 1, state.item - 1].forEach((k) => {
      const img = mediaImgs[(k + items.length) % items.length];
      if (!img.src) img.src = img.dataset.src;
    });
    $("#roomCount").textContent = `${String(state.item + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
    $("#roomName").textContent = it.room.name;
    $("#roomNote").textContent = it.room.note;
    $("#roomProgress").style.width = `${((state.item + 1) / items.length) * 100}%`;
    const thumbs = $("#roomThumbs");
    thumbs.replaceChildren(...it.room.images.map((src, k) => {
      const gi = items.findIndex((x) => x.room === it.room && x.k === k);
      return el("button", { class: gi === state.item ? "on" : "", "aria-label": `${it.room.name} görsel ${k + 1}`, onclick: () => showItem(gi) },
        el("img", { src, alt: "", loading: "lazy" }));
    }));
    renderCrumbs();
  }
  $("#roomPrev").addEventListener("click", () => showItem(state.item - 1));
  $("#roomNext").addEventListener("click", () => showItem(state.item + 1));

  // kaydırma (dokunmatik)
  let sx = null;
  media.parentElement.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  media.parentElement.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) showItem(state.item + (dx < 0 ? 1 : -1));
    sx = null;
  });

  /* ---------------------------------------------------------
     Ekmek kırıntısı, geri, klavye
     --------------------------------------------------------- */
  function renderCrumbs() {
    const c = $("#crumbs");
    const parts = [el("button", { text: "Bina", onclick: goTower })];
    if (state.floor && state.stage !== "tower") {
      parts.push(el("i", { text: "/" }), el("button", { text: floorLabel(state.floor), onclick: goPlan }));
    }
    if (state.stage === "plan" || state.stage === "room") {
      parts.push(el("i", { text: "/" }), el(state.stage === "plan" ? "span" : "button",
        state.stage === "plan" ? { class: "cur", text: D.unit.name } : { text: D.unit.name, onclick: goPlan }));
    }
    if (state.stage === "room") {
      parts.push(el("i", { text: "/" }), el("span", { class: "cur", text: items[state.item].room.name }));
    }
    c.replaceChildren(...parts);
  }

  $$("[data-back]").forEach((b) => b.addEventListener("click", () => (b.dataset.back === "plan" ? goPlan() : goTower())));
  $$("[data-go='tower']").forEach((a) => a.addEventListener("click", () => { goTower(); closeNav(); }));

  document.addEventListener("keydown", (e) => {
    if (state.busy) return;
    if (e.key === "Escape") { if (state.stage === "room") goPlan(); else if (state.stage === "plan") goTower(); }
    if (state.stage === "room") {
      if (e.key === "ArrowRight") showItem(state.item + 1);
      if (e.key === "ArrowLeft") showItem(state.item - 1);
    }
  });

  /* ---------------------------------------------------------
     İçerik bölümleri
     --------------------------------------------------------- */
  $("#stats").replaceChildren(...D.stats.map((s) => el("li", {}, el("strong", { text: s.value }), el("span", { text: s.label }))));
  $("#amenityCards").replaceChildren(...D.amenities.map((a) =>
    el("article", { class: "card" },
      el("figure", {}, el("img", { src: a.image, alt: a.title, loading: "lazy" })),
      el("div", {}, el("h3", { text: a.title }), el("p", { text: a.text })))
  ));
  $("#amenityList").replaceChildren(...D.amenityList.map((t) => el("li", { text: t })));
  $("#distances").replaceChildren(...D.distances.map((d) => el("li", {}, el("span", { text: d.place }), el("span", { text: d.d }))));

  const q = encodeURIComponent(D.project.mapsQuery);
  $("#mapsLink").href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const mapFrame = $("#mapFrame");
  new IntersectionObserver((ents, obs) => {
    if (ents.some((x) => x.isIntersecting)) { mapFrame.src = `https://www.google.com/maps?q=${q}&output=embed`; obs.disconnect(); }
  }, { rootMargin: "300px" }).observe(mapFrame);

  const phone = $("#phoneLink");
  phone.href = D.project.phoneHref;
  phone.textContent = D.project.phone;
  $("#address").textContent = D.project.address;
  $("#year").textContent = new Date().getFullYear();

  const floorSel = $("#formFloor");
  D.floors.forEach((f) => {
    const v = f.commercial ? "Zemin (Ticari)" : floorLabel(f);
    floorSel.append(el("option", { value: v, text: v }));
  });

  /* Form */
  const form = $("#contactForm");
  const msg = $("#formMsg");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.classList.remove("err");
    const fd = new FormData(form);
    const name = String(fd.get("name") || "").trim();
    const tel = String(fd.get("phone") || "").replace(/[^\d+]/g, "");
    if (name.length < 2) return fail("Lütfen adınızı yazın.");
    if (tel.length < 10) return fail("Lütfen geçerli bir telefon numarası yazın.");
    if (!fd.get("kvkk")) return fail("Devam etmek için onay kutusunu işaretleyin.");

    if (!D.project.formEndpoint) {
      console.warn("[SkyPort] data.js → project.formEndpoint boş: form bir sunucuya bağlı değil.");
      return fail(`Çevrimiçi form şu an kapalı. Lütfen ${D.project.phone} numarasından bize ulaşın.`);
    }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const res = await fetch(D.project.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries()))
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      msg.textContent = "Teşekkürler! Satış ekibimiz en kısa sürede size dönecek.";
    } catch (err) {
      fail(`Gönderilemedi. Lütfen ${D.project.phone} numarasını arayın.`);
    } finally {
      btn.disabled = false;
    }
    function fail(t) { msg.textContent = t; msg.classList.add("err"); }
  });

  /* ---------------------------------------------------------
     Header, menü, yeniden boyutlandırma
     --------------------------------------------------------- */
  const onScroll = () => header.classList.toggle("solid", scrollY > explorer.offsetHeight - 80);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggle = $(".nav-toggle");
  function closeNav() { document.body.classList.remove("nav-open"); toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  $$(".nav a").forEach((a) => a.addEventListener("click", closeNav));

  let rq;
  addEventListener("resize", () => {
    cancelAnimationFrame(rq);
    rq = requestAnimationFrame(() => {
      if (state.zoom) layoutStage(state.zoom.zoom, state.zoom.focus, true);
      else layoutStage(1, null, true);
    });
  });

  layoutStage(1, null, true);
  renderCrumbs();

  // plan görsellerini boşta önden yükle
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  idle(() => D.plans.forEach((p) => { const i = new Image(); i.src = p.image; }));
})();
