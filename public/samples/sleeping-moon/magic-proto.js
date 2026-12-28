/* Prototype: the magic layer (see magic-proto.css). Loads after every other script. */
(() => {
  const { $, $$ } = SM, root = document.documentElement;
  const still = () => SM.quiet();   // quiet mode stills the page: the visitor's switch, on from the start under reduced motion (moon.js)
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const arrow = `<svg viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7h23M18.5 1.5L24 7l-5.5 5.5"/></svg>`;

  /* ================================================================ the veil
     It measures real work: the type faces and the first screen's pictures. The moon fills and the words light up as
     far as that work has got; when it is all there the veil dissolves and the title is cast. */
  const veil = $("#veil"), title = $(".pl-title"), plLine = $(".pl-line");
  const lift = () => {
    root.classList.remove("loading");
    if (title) { (title._ch || $$(".ch", title)).forEach((c, i) => c.style.setProperty("--i", i)); title.classList.add("cast"); }
    plLine?.classList.add("cast");
    if (!veil) return;
    veil.classList.add("out");
    setTimeout(() => veil.remove(), 280);
  };
  if (veil) {
    const word = $(".veil-word", veil), moon = $(".veil-moon", veil);
    word.innerHTML = [...word.textContent].map((c) => `<span>${c === " " ? "&nbsp;" : c}</span>`).join("");
    const letters = $$("span", word), jobs = [document.fonts?.ready || Promise.resolve()];
    // the faces the first screen is set in, asked for by name and at once: the room's words are only made a moment
    // after the first frame, when the browser's own list of fonts to fetch may already have settled, so waiting on that
    // list alone could lift the veil before the room's type had come, and the words would change face in plain view
    if (document.fonts?.load) ['400 30px "Redaction"', 'italic 400 30px "Redaction"', '400 30px "Redaction 35"', '400 17px "Atkinson Hyperlegible Next"']
      .forEach((f) => jobs.push(document.fonts.load(f).catch(() => {})));
    // the room is built a moment after the first frame (room-proto.js), and says when it and its pictures are there; any
    // face it asked for on the way is waited for too
    if (SM.roomReady) jobs.push(SM.roomReady.then(() => document.fonts?.ready));
    // the pictures on the first screen. A visit that starts at the top starts in the room, which covers the moon's stop
    // whole, so only the room's own are waited for (SM.roomReady, above) and the moon comes in behind it. Any other visit
    // (a link further down, a reload, the back button) may open on the moon's stop, so its pictures are waited for too
    // (not those that wait to be scrolled near, which would hold the veil until its five seconds are up)
    const top = SM.roomReady && location.hash.length < 2 && performance.getEntriesByType?.("navigation")[0]?.type === "navigate";
    $$(top ? ".room-intro img" : ".room-intro img, #moon img").filter((im) => im.loading !== "lazy").forEach((im) => jobs.push(im.complete ? Promise.resolve() : new Promise((r) => { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); })));
    let got = 0, shown = 0, t0 = performance.now(), gone = false, lastF = -1, last = 0;
    jobs.forEach((j) => j.then(() => got++, () => got++));
    const step = (now) => {
      if (gone) return;
      const goal = now > 5000 || now - t0 > 5000 ? 1 : got / jobs.length;      // never hold anyone longer than five seconds
      // the moon fills a seventh of the way each frame at sixty frames a second; when the page is busy loading and frames
      // come further apart, each frame goes as far as the frames it missed would have, so the veil is not held longer
      // than it needs to be (never less than a seventh, so on a faster screen it fills as it always has)
      const dt = last ? Math.min(100, now - last) : 16.7; last = now;
      // (and three times as fast once everything is there: the page is ready, and only the moon is left to fill)
      const pace = goal === 1 ? 0.55 : 0.86;
      shown += (goal - shown) * Math.max(1 - pace, 1 - Math.pow(pace, dt / 16.7));
      if (goal === 1 && shown > 0.985) shown = 1;
      const f = Math.round(shown * 12) / 12;
      if (f !== lastF) { lastF = f; moon.innerHTML = SM.moonSvg(Math.max(0.04, f)); letters.forEach((l, i) => l.classList.toggle("lit", i < Math.round(shown * letters.length))); }
      // (a page that was ready at once, as on a second visit, shows the veil a quarter of a second, only so it does not flash)
      if (shown === 1 && now - t0 > 250) { gone = true; setTimeout(lift, 60); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } else lift();

  /* ================================================================ the first screen */
  const hero = $("#moon"), prelude = $("#prelude"), horizon = $(".horizon", hero);
  if (prelude) prelude.insertAdjacentHTML("beforeend", `<span class="pl-cue" aria-hidden="true"><i></i></span>`);
  /* ================================================================ the sky moves */
  const field = $(".sky .field"), sky = $(".sky");
  let px = 0, py = 0, fx = 0, fy = 0, lean = 0;
  // the star field sways with the scroll and leans away from the pointer
  const sway = () => { const U = SM.u(), y = SM.y; if (field) field.style.transform = `translate3d(${(Math.cos(y / 1300) * 1.4 * U - fx * 1.6 * U).toFixed(1)}px, ${(Math.sin(y / 900) * 2 * U - fy * 1.2 * U).toFixed(1)}px, 0) scale(${(SM._fs || 1).toFixed(4)})`; };
  // (by the time since the last frame, so the sky leans at one pace on any screen)
  let leanAt = 0;
  const leanLoop = (now) => { const k = 1 - Math.pow(0.92, Math.min(4, Math.max(0.2, (now - (leanAt || now - 16.7)) / 16.7))); leanAt = now; fx += (px - fx) * k; fy += (py - fy) * k; sway(); lean = Math.abs(px - fx) + Math.abs(py - fy) > 0.002 ? requestAnimationFrame(leanLoop) : (leanAt = 0); };
  if (SM.HOVER) addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || still()) return; px = e.clientX / SM.vw - 0.5; py = e.clientY / SM.vh - 0.5; if (!lean) lean = requestAnimationFrame(leanLoop); }, { passive: true });
  SM.scrub(() => {
    if (still()) { if (field) field.style.transform = ""; return; }
    // the sky rests while the room's night hides it (room-proto.js)
    if (root.classList.contains("room-covers")) return;
    sway();
  });

  /* ================================================================ words that ripple
     The last run of text in a link or button is split into letters the first time it is pointed at, and its letters
     lift and catch the light in turn (magic-proto.css). Screen readers keep the whole word. Buttons whose words change
     while they work are left alone. */
  function spell(el) {
    if (el._sp || !el.matches("a, button") || el.matches("[type=submit], .vs-open, .vs-star, .vs-new, .door, .home, .switch, .h-pk, .s-piece, #t-copy")) return;
    el._sp = true;
    const node = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const text = node.textContent, w = document.createElement("span"), sr = document.createElement("span");
    w.className = "sw"; w.setAttribute("aria-hidden", "true"); sr.className = "vh"; sr.textContent = text;
    w.innerHTML = [...text].map((c, i) => (c === " " ? " " : `<span class="sl" style="--i:${i}">${esc(c)}</span>`)).join("");
    node.replaceWith(w, sr);
  }
  let hot = null;
  addEventListener("pointerover", (e) => {
    const t = e.target.closest?.("a, button");
    if (t === hot) return;
    hot = t;
    if (t && e.pointerType !== "touch") spell(t);
  }, { passive: true });

  /* headings the scroll writes: Contact's big words come up letter by letter as the page arrives */
  const written = [];
  // Contact is built after the page has opened (SM.lateReady, moon.js)
  SM.lateReady.then(() => $$("#talk .end-h, #talk .t-big").forEach((h) => { SM.type(h); h.classList.add("wtype"); written.push(h); }));
  // read in the page's read pass, written in a scrub, so the headings cost no layout of their own while the page moves
  // and read only while Contact is near: from further off every heading is out of reach of the window anyway
  const talkEl = $("#talk");
  const writtenAt = () => {
    const w = talkEl && SM.where(talkEl);
    if (w && (w.top > w.vh * 2 || w.bottom < -w.vh)) return [];
    return written.map((h) => {
      const r = h.getBoundingClientRect(), H = SM.vh;
      if (r.top > H * 1.2 || r.bottom < -H * 0.2) return -1;
      return Math.round(clamp((H * 0.96 - r.top) / (H * 0.42)) * h._ch.length);
    });
  };
  let writtenRead = null;
  SM.measure(() => { writtenRead = writtenAt(); });
  SM.scrub(() => {
    const ns = writtenRead || writtenAt(); writtenRead = null;
    written.forEach((h, i) => { const n = ns[i] ?? -1; if (n >= 0 && h._n !== n) { h._n = n; h._ch.forEach((c, j) => c.classList.toggle("w", j < n)); } });
  });

  /* ================================================================ the star chart: every work, one click away */
  const D = typeof DATA !== "undefined" ? DATA : { brands: [], posters: [], films: [], products: [] };
  const first = (im) => (Array.isArray(im) ? (Array.isArray(im[0]) ? im[0] : im) : null);
  // each room says in plain words what is in it, so the chart reads as the site's table of contents
  const ROOMS = [
    { id: "products", name: "Products", what: "Apps and sites I designed and built", items: D.products.map((p) => ({ t: p.t, im: first(p.shots), c: p.ink })) },
    { id: "brands", name: "Brands", what: "Event identities and social campaigns", items: D.brands.map((b) => ({ t: b.name, im: first(b.imgs), c: b.ink })) },
    { id: "posters", name: "Posters", what: "Single posters for events and causes", items: D.posters.map((p) => ({ t: p.t, im: first(p.img), c: p.ink })) },
    { id: "films", name: "Films", what: "Trailers, short films and edits", items: D.films.map((f) => ({ t: f.t, im: first(f.img) })) },
    { id: "about", name: "About", what: "Who I am, my studies and the tools I use", items: [] },
    { id: "talk", name: "Contact", what: "Write to me, or leave a star in the sky", items: [] },
  ];
  const ALL = ROOMS.reduce((n, r) => n + r.items.length, 0);
  const atlas = document.createElement("dialog");
  atlas.className = "atlas"; atlas.setAttribute("aria-labelledby", "at-h"); atlas.setAttribute("aria-describedby", "at-lead");
  const group = (r) => `<div><button class="at-room" type="button" data-room="${r.id}" aria-describedby="at-d-${r.id}">${r.name}</button><p class="at-what" id="at-d-${r.id}">${r.what}${r.items.length ? ` (${r.items.length})` : ""}</p>${r.items.length ? `<ul>${r.items.map((w, i) =>
    `<li><button class="at-w" type="button" data-room="${r.id}" data-i="${i}" style="--c:${w.c || "#b9a2ff"}"><i></i>${esc(w.t)}</button></li>`).join("")}</ul>` : ""}</div>`;
  atlas.innerHTML = `<div class="stars" aria-hidden="true"></div>
    <div class="at-top"><h2 id="at-h" tabindex="-1">Index</h2><p id="at-lead">${ALL} pieces. Pick one to go straight to it.</p><button class="btn at-close" type="button">Close</button></div>
    <div class="at-map">${group(ROOMS[0])}${group(ROOMS[1])}${group(ROOMS[2])}<div>${ROOMS.slice(3).map(group).join("")}</div></div>
    <div class="at-peek" aria-hidden="true"><img alt="" width="720" height="900"></div>`;
  document.body.append(atlas);
  SM.stars($(".stars", atlas), 70, [], 23);
  const peek = $(".at-peek", atlas), peekImg = $("img", peek);
  const openChart = () => {
    if (atlas.open) return;
    document.body.classList.remove("menu-open");
    $$(".at-room", atlas).forEach((b) => b.setAttribute("aria-current", String(SM.stop?.id === b.dataset.room)));
    atlas.showModal();
    $("#at-h", atlas).focus();   // a keyboard starts at the top of the list, and no box is drawn on a room nobody chose
  };
  const leave = (room, i, e) => {
    atlas.close();
    const from = e?.clientX ? { x: e.clientX, y: e.clientY } : undefined;
    SM.travel(room, from, { onJump: () => i != null && SM.rooms?.[room]?.jump(i, true) });
  };
  atlas.addEventListener("click", (e) => {
    const w = e.target.closest(".at-w, .at-room");
    if (w) return leave(w.dataset.room, w.dataset.i != null ? +w.dataset.i : null, e);
    if (e.target.closest(".at-close")) atlas.close();
  });
  const showPeek = (e) => {
    const w = e.target.closest?.(".at-w"), it = w && ROOMS.find((r) => r.id === w.dataset.room).items[+w.dataset.i];
    if (it?.im) { peekImg.src = it.im[0]; peek.classList.add("on"); } else peek.classList.remove("on");
  };
  atlas.addEventListener("pointerover", showPeek); atlas.addEventListener("focusin", showPeek);
  // ways in: the masthead and the phone menu
  const tools = $(".tools");
  // the way in is named for what it holds ("All work"); the chart it opens says it is the star chart
  tools?.insertAdjacentHTML("afterbegin", `<button class="chart-btn" type="button" aria-haspopup="dialog" aria-label="Index: every piece on this site, in one list">Index</button>`);
  $(".route")?.insertAdjacentHTML("beforeend", `<a class="chart-link" href="#" role="button">Index</a>`);
  $$(".chart-btn, .chart-link").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openChart(); }));
  // Contact, while the room is open, travels there like the route's own link does later
  $("#t-talk")?.addEventListener("click", (e) => { e.preventDefault(); SM.travel("talk", { x: e.clientX, y: e.clientY }); });
  // the room's "See all work" (room-proto.js) opens it too
  SM.chart = openChart;

  /* the way out of a long room: the next stop, always in the foot */
  const stops = $$("main > .stop"), foot = $(".foot");
  if (foot) {
    foot.insertAdjacentHTML("beforeend", `<button class="nextstop" type="button" id="nextstop" hidden></button>`);
    const btn = $("#nextstop");
    const set = () => {
      const k = stops.indexOf(SM.stop), n = k > 0 ? stops[k + 1] : null;
      btn.hidden = !n; btn._sp = false;
      // the words are spaced by the button's gap, so the name it is read by is given whole
      if (n) { const nm = (n.dataset.label || "").replace(/^[IVX]+\s+/, "").trim(); btn.dataset.to = n.id; btn.setAttribute("aria-label", `Skip to ${nm}`); btn.innerHTML = `<span class="long">Skip to</span>${nm}${arrow}`; }
    };
    SM.onStop?.(set); set();
    btn.addEventListener("click", (e) => SM.travel(btn.dataset.to, { x: e.clientX, y: e.clientY }));
  }
  /* ================================================================ the name catches the light
     Pointing at the big name wakes the letters under the pointer: the nearest switch into the coarse 1-bit cut of the
     type, catch the moonlight and lift; their neighbours lift a little; and all of them spring back once the pointer
     has gone. A tap on a touch screen sends one ripple of the same along the name. Only classes change, and only when
     a letter's state does: the lift is a transform, and the coarse letter is drawn over the smooth one in its place
     (magic-proto.css), so nothing is laid out again while the pointer moves. The name is not a control, so the keyboard
     passes it by as before, and its aria-label still gives the whole name. */
  const nameEl = $("#name"), nameRest = nameEl && $(".n-rest", nameEl);
  if (nameEl && nameRest) {
    let chs = null, at = null, atY = NaN, fs = 100, ripT = [];
    const letters = () => chs || (chs = (nameRest._ch || $$(".ch", nameRest)).map((c) => { c.dataset.c = c.textContent; return c; }));
    // where each letter's middle is: read when the pointer comes in, and again only if the page has scrolled since
    const measure = () => {
      fs = parseFloat(getComputedStyle(nameEl).fontSize) || 100;
      at = letters().map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      atY = SM.y;
    };
    const state = (c, st) => { if (c._nm !== st) { c._nm = st; c.classList.toggle("nm-up", st === 1); c.classList.toggle("nm-px", st === 2); } };
    const calm = () => { at = null; if (chs) chs.forEach((c) => state(c, 0)); };
    const asleep = () => nameRest.classList.contains("gone") || $("#board")?.classList.contains("leave");
    const near = (x, y) => {
      if (asleep()) return calm();
      if (!at || atY !== SM.y) measure();
      letters().forEach((c, i) => {
        // distance in ems of the name, a line's height counting for a little more than a letter's width
        const d = Math.hypot((x - at[i][0]) / fs, (y - at[i][1]) / (fs * 1.6)), st = d < 0.3 ? 2 : d < 0.8 ? 1 : 0;
        // a letter that has just caught the light throws a few pixels of it
        state(c, st);
      });
    };
    nameEl.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") near(e.clientX, e.clientY); }, { passive: true });
    nameEl.addEventListener("pointerleave", calm, { passive: true });
    // a tap (not a swipe, which scrolls and so is no click) ripples the name once, a letter at a time, each as short
    // as a hover's
    let tapType = "";
    nameEl.addEventListener("pointerdown", (e) => { tapType = e.pointerType; }, { passive: true });
    nameEl.addEventListener("click", () => {
      if (tapType !== "touch" || asleep()) return;
      ripT.forEach(clearTimeout); ripT = [];
      measure();
      letters().forEach((c, i) => {
        ripT.push(setTimeout(() => { state(c, 2); }, i * 45));
        ripT.push(setTimeout(() => state(c, 0), i * 45 + 260));
      });
    });
  }
})();
