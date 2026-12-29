/* The reel: one thing at a time as you scroll, each in its own world.

   The stop is tall and its stage sticks to the window. Scrolling moves a number q from 0 to n-1. Plate floor(q)
   is shown; near the end of each step the next plate takes over from it, each part of the plate in its own way, all
   moved by the same scroll and going back when you scroll back:
     the pictures (data-bloom) bloom: the new ones bloom in over the old from their centres, in coarse square cells
       behind a few pale sparkles, and the old ones break up under them after (SM.bloom, in moon.js), so there is
       always a picture there;
     the words leave letter by letter, lifting and fading, and the next plate's come in letter by letter, its title
       brought in a line at a time (SM.letters, below);
     the world, its ground, its backdrop and its light, blends smoothly from one to the next.
   While a plate is shown it keeps drifting a little with the scroll, so no scroll is ever a dead one. Each plate is its
   thing's own world: its ground colour, its ink, and its backdrop cut into flat tones. Brands and products use it.
   Every value the scroll moves is written straight onto the element it moves, and only when it changes (see reel.css).

   SM.reel(stop, items, { step, stack, onChange, onScrub })
   item: { name, ground, ink, backdrop, board(i, n): html, setup(plate, item, i) } */
(() => {
  const { $, $$ } = SM;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  /** ["Logo", "Key visual", "Merch"] as "logo, key visual and merch" */
  const list2 = (a) => a.map((r) => esc(/^[A-Z][a-z]/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const MONTHS = { Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December" };
  const longDate = (d) => String(d).replace(/^([A-Z][a-z]{2})\b/, (m) => MONTHS[m] || m);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const lum = (h) => { const [r, g, b] = hex(h); return 0.299 * r + 0.587 * g + 0.114 * b; };
  /** a world's two colours, the darker as the ground */
  SM.world = (a, b) => (lum(a) <= lum(b) ? { ground: a, ink: b } : { ground: b, ink: a });
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  /** write one style property of an element only when its value changes ("" gives it back to the stylesheet) */
  const set = (el, prop, v) => { const c = el._sv || (el._sv = {}); if (c[prop] !== v) { c[prop] = v; el.style[prop] = v; } };

  /* ================================================================ the words' handover
     A column of words (.pk-text) hands over line by line. drive(box, w, lv, en) moves its lines:
       w, 0 to 1, how far the column has arrived with its plate: its lines come in one after another;
       lv, 0 to 1, how far the words have left: each line in turn lifts a little and fades;
       en, 0 to 1, how far the words have come.
     A line is one piece, so it can be read the whole time it is on screen. */
  const lines = (box) => {
    const st = box._hw;
    if (st && st.count === box.childElementCount) return st;
    const kids = [...box.children], all = kids.reduce((n, el) => n + Math.max(8, el.textContent.length), 0);
    let at = 0;
    for (const el of kids) { el._k = at / all; at += Math.max(8, el.textContent.length); }
    return (box._hw = { count: kids.length });
  };
  /** how far a piece at place k has left (lv) or come (en) */
  const lvAt = (lv, k) => clamp((lv - k * 0.62) / 0.38), enAt = (en, k) => clamp((en - k * 0.62) / 0.38);
  /** move a column of words: w its arrival, lv how far its words have left, en how far they have come (see above) */
  const drive = (box, w = 1, lv = 0, en = 1) => {
    if (!box) return;
    const moving = lv > 0 || en < 1, kids = box.children;
    if (moving) lines(box);
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i], o = clamp((w - Math.min(i, 6) * 0.08) / 0.45);
      let op = o, ty = (1 - o) * 10;
      if (moving) { const l = lvAt(lv, el._k || 0), e = enAt(en, el._k || 0); op *= (1 - l) * e; ty += l * -10 + (1 - e) * 8; }
      set(el, "opacity", op >= 0.999 ? "" : op.toFixed(3));
      set(el, "translate", Math.abs(ty) < 0.05 ? "" : `0 ${ty.toFixed(1)}px`);
    }
  };
  SM.letters = { prep: lines, drive };

  /* the moment of a step at which the next plate takes over, and how long it takes, as fractions of the step: the
     handover runs over about a third of a screen (three notches of a wheel), and the rest of the step is the thing
     alone and whole, so wherever the scroll rests the work is resolved */
  const COVER = [0.58, 0.36];
  SM.reel = (stop, items, opts = {}) => {
    const n = items.length, STEP = opts.step || 0.9, CV = opts.cover || COVER;
    const stage = $(".stage", stop);
    /* on a phone the reel is paged (SM.pager): one screen tall, moved by swipe, arrows and tabs rather than the scroll;
       opts.paged "all" builds every plate at once, for a room whose plates stand in one place at their own height */
    const pg = opts.paged ? SM.pager(stop, n) : null;
    // the products keep their first, lilac words (Lana, 2026-12-22); the brands' words are warm white
    const TEXT = stop.classList.contains("products") ? "#ece6ff" : "#f1ede3";
    const stacked = () => !!opts.stack?.matches && !pg?.on;
    stop.dataset.ground = items[0].ground; stop.dataset.ink = items[0].ink;   // the travel iris arrives in the first world's colours
    // half a screen more than the plates need, so the last one rests whole before the stop moves on
    const setHeight = () => (stop.style.height = stacked() ? "" : `calc(${((n - 1) * STEP + 1.5).toFixed(3)} * 100svh)`);
    setHeight();
    const plates = new Array(n).fill(null);
    let cur = -1;

    /** build plate i the first time it is near, so pictures load only when needed */
    const make = (i) => {
      if (i < 0 || i >= n || plates[i]) return;
      const it = items[i];
      const el = document.createElement("article");
      el.className = "reel-plate"; el.dataset.i = i; el.inert = true;
      el.style.cssText = `--ground:${it.ground};--ink:${it.ink};--text:${TEXT};--mark:#fff1c9;--rule:${mix(it.ground, it.ink, 0.55)};z-index:${i + 1};visibility:hidden`;
      el.setAttribute("aria-label", `${it.name}, ${i + 1} of ${n}`);
      el.innerHTML = `${it.scene ? SM.scene(it.scene) : it.backdrop ? `<span class="backdrop pic box" data-kind="photo" data-enter="manual" data-still data-flat data-cell="3" style="--ink:${mix(it.ground, it.ink, 0.2)};--pos:50% 50%" aria-hidden="true"><img class="full" loading="lazy" src="${it.backdrop}" width="1536" height="1024" alt=""></span>` : ""}${it.scene ? "" : `<canvas class="r-fall" width="96" height="48" aria-hidden="true"></canvas>`}${it.board(i, n)}`;
      SM.dress(el);
      stage.append(el);
      plates[i] = el;
      el._ground = it.ground;
      // a brand's scene takes over from the last one's with the same hard front of cells as the pictures, from under the work
      if (it.scene) { el._scene = $(".scene", el); el._scene._bc = [0.58, 0.72]; SM.cutScene(el._scene, it.ground); }
      el._st = { a: 1, f: 0, w: 1, g: 1, ga: 1, gn: 1, sky: null, lv: 0, en: 1 };
      const bms = SM.pictures(el);
      // near or far as the plate is, not each by its own place: a phone's first brand waits tucked into its packet, where the
      // row clips it out of sight, so it was let go while the reader was still a room away
      SM.nearAs(el, bms);
      bms.forEach((bm) => bm.load().then(() => { bm.show = 1; bm.draw(); }).catch(() => {}));
      it.setup?.(el, it, i);
      opts.onMake?.(el, i);
      paint(el);
    };

    /* the window's masthead and foot take the colours of the world behind them (SM.band, in moon.js, asks the stop
       under each band for its tone): blended from one world to the next as the scroll hands one over to the other,
       or, stacked, the world of the plate under the band */
    const tones = items.map((it) => SM.tone({ ground: it.ground, ink: it.ink, text: TEXT, mark: "#fff1c9", rule: mix(it.ground, it.ink, 0.55) }));
    let tone = null;
    stop._tone = (y) => {
      if (!stacked()) return tone || tones[Math.max(0, cur)];
      let k = 0;
      plates.forEach((el, j) => { if (el && el.getBoundingClientRect().top <= y) k = j; });
      return tones[k];
    };

    let kept = -1;
    const setCurrent = (i) => {
      if (i === cur) return;
      const before = plates[cur];
      if (before) { before.classList.remove("now"); before.inert = true; }
      cur = i;
      const el = plates[i];
      el.classList.add("now"); el.inert = false;
      stop.dataset.hint = cur < n - 1 ? `Next: ${items[cur + 1].name}` : `${items[cur].name} is the last one.`;
      if (SM.stop === stop) SM.say();
      opts.onChange?.(i, el);
    };
    /* the fall of ground over a plate's backdrop, toward the words, in the colour c (#rrggbb) */
    /* drawn on a small canvas that the graphics chip stretches over the window: its colour changes all through a
       handover, and as a CSS gradient it made the browser paint the whole window again each time */
    const fall = (cv, c) => {
      if (cv._c === c) return;
      cv._c = c;
      const [r, g, b] = hex(c), W = cv.width, H = cv.height, x = cv._x || (cv._x = SM.pen(cv));
      const run = (x0, y0, x1, y1, stops) => { const f = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, o]) => f.addColorStop(p, `rgb(${r} ${g} ${b} / ${o})`)); x.fillStyle = f; x.fillRect(0, 0, W, H); };
      x.clearRect(0, 0, W, H);
      run(0, H, 0, 0, [[0, 1], [0.16, 0.6], [0.34, 0]]);
      run(0, 0, W, 0, [[0, 1], [0.26, 0.82], [0.58, 0.18], [0.8, 0]]);
    };
    /** write a plate's state onto the elements it moves: its arrival a (0 to 1, its work rises), its drift f (-1 to 1),
        its words' arrival w, how much of its world is there g (its backdrop, the film's caption), the fall of
        ground over its backdrop ga, the colour its ground has blended to (sky: a colour, "clear" while
        it comes in over the last, or null for its own), and its words' handover (lv, en) */
    const paint = (el) => {
      const s = el._st, U = SM.u(), q = el._q || (el._q = {
        bd: $(".backdrop", el), fall: el._scene ? null : $(".r-fall", el), glow: $(".r-glow", el), text: $(".pk-text", el), pin: $(".pk-in", el),
        pieces: $$(".s-piece", el).map((p, d) => [p, d]), cap: $(".a-film figcaption", el) });
      const sky = s.sky === "clear" ? null : s.sky || el._ground;
      set(el, "backgroundColor", s.sky === "clear" ? "transparent" : s.sky || "");
      if (q.fall) { fall(q.fall, sky || el._ground); set(q.fall, "opacity", s.ga >= 1 ? "" : s.ga.toFixed(3)); }
      if (q.bd) {
        if (!el._scene) set(q.bd, "opacity", s.g >= 1 ? "" : s.g.toFixed(3));
        set(q.bd, "transform", `translate3d(0, ${(s.f * -2.6 * U).toFixed(1)}px, 0) scale(${(1.04 + (1 - s.a) * 0.05).toFixed(4)})`);
      }
      if (q.glow) { const o = s.a * s.g; set(q.glow, "opacity", o >= 1 ? "" : o.toFixed(3)); }
      if (q.cap) set(q.cap, "opacity", s.g >= 1 ? "" : s.g.toFixed(3));
      if (q.text) set(q.text, "transform", `translate3d(0, ${((1 - s.a) * 3 * U + s.f * -0.8 * U).toFixed(1)}px, 0)`);
      if (q.pin) {
        const fx = q.pin._fx || 0, fy = q.pin._fy ?? 300;
        set(q.pin, "transform", `translate3d(${(fx * (1 - s.a)).toFixed(1)}px, ${(fy * (1 - s.a) + s.f * -1.4 * U).toFixed(1)}px, 0) scale(${(0.5 + 0.5 * s.a).toFixed(4)})`);
      }
      for (const [p, d] of q.pieces) {
        const pa = clamp((s.a - 0.3 - d * 0.12) / 0.4);
        set(p, "transform", `translate3d(0, ${((1 - pa) * 3 * U + s.f * -1 * (1.8 + d * 0.6) * U).toFixed(1)}px, 0)`);
      }
      drive(q.text, s.w, s.lv, s.en);
    };
    /** a plate's arrival (0 to 1: its work rises), its drift (-1 to 1: how far the scroll is through it), its words'
        arrival with the stop (0 to 1) and how far its pictures have woken (0 to 1, from their lilac sleep) */
    const pose = (el, a, f, w, wake) => {
      const s = el._st, A = +a.toFixed(3), F = +f.toFixed(3), W = +w.toFixed(3), K = wake.toFixed(3);
      if (el._wk !== K) { el._wk = K; (el._wks || (el._wks = $$("[data-wake]", el))).forEach((p) => SM.bitmap(p)?.setFloor(wake)); }
      if (s.a !== A || s.f !== F || s.w !== W) { s.a = A; s.f = F; s.w = W; el._dirty = true; }
    };
    /** the pictures that bloom, in the order they bloom */
    const picsOf = (el) => el._pics || (el._pics = $$("[data-bloom]", el));
    /** a plate's part in the handover: its pictures at s (0 not there, 1 whole, 2 gone), each a little after the one
        before; its words leaving (lv) or coming (en); its world's backdrop and light (g, with the fall over the
        backdrop at ga); its ground (sky: a colour, or "clear" while the plate is coming in over the last) */
    const hand = (el, s, snap, lv, en, g, ga, sky) => {
      const ps = picsOf(el), m = Math.max(1, ps.length - 1);
      ps.forEach((p, j) => {
        const d = j / m;
        const v = s <= 1 ? clamp((s - d * 0.15) / 0.85) : 1 + clamp((s - 1 - d * 0.12) / 0.88);
        SM.bloom(p, v, snap);
      });
      if (el._scene) SM.bloom(el._scene, sky === "clear" ? g : 1, snap);
      const st = el._st, LV = +lv.toFixed(3), EN = +en.toFixed(3), G = +g.toFixed(3), GA = +ga.toFixed(3), GN = sky === "clear" ? G : 1;
      if (st.lv !== LV || st.en !== EN || st.g !== G || st.ga !== GA || st.gn !== GN || st.sky !== sky) {
        st.lv = LV; st.en = EN; st.g = G; st.ga = GA; st.gn = GN; st.sky = sky; el._dirty = true;   // the corners: the old stay, the new come in over them
      }
    };

    /* the first plates: made in an idle moment once the page has opened, or when the stop comes near, whichever is first */
    let opened = false;
    const open = () => { if (opened) return; opened = true; make(0); make(1); buildAll(); setCurrent(0); };
    const update = () => {
      const w = SM.where(stop);
      if (!w.near) return;
      open();
      /* opts.stack (a media query): while it matches, every plate is built and shown one under another, each
         arriving as it comes into the window */
      if (stacked()) {
        for (let k = 0; k < n; k++) make(k);
        if (kept !== -2) { kept = -2; plates.forEach((el) => SM.putAway(el, false)); }
        plates.forEach((el, k) => {
          if (!el._stacked) {
            el._stacked = true; el._shown = undefined;
            el.style.visibility = ""; el.classList.add("now"); el.inert = false;
            hand(el, 1, true, 0, 1, 1, 1, null);
          }
          const r = el.getBoundingClientRect(), a = easeOut(clamp((SM.vh - r.top) / (SM.vh * 0.7)));
          pose(el, a, 0, a, a);
          if (el._dirty) { el._dirty = false; paint(el); }
        });
        return;
      }
      const vh = w.vh, q = pg?.on ? pg.q : Math.min(n - 1, Math.max(0, -w.top / (STEP * vh)));
      const base = Math.min(n - 1, Math.floor(q)), frac = q - base;
      const cover = base >= n - 1 ? 0 : clamp((frac - CV[0]) / CV[1]);
      if (pg?.on && opts.paged === "all") for (let k = 0; k < n; k++) make(k);
      for (let k = base - 1; k <= base + 2; k++) make(k);
      // the plates further off than that let go of their pictures until the scroll is back within reach of them
      if (kept !== base) { kept = base; plates.forEach((el, k) => { if (!el) return; SM.putAway(el, k < base - 1 || k > base + 2); SM.readyPics(el, Math.abs(k - base) < 2); }); }
      const first = easeOut(clamp(w.arrive / 0.8));   // the first plate's work rises as the stop comes in
      /* the handover, over the cover: the new pictures bloom in over the old over its first part, and only then do the
         old ones break up, under them, so the work is never gone from the screen; the old words have left before the
         new ones come, so two texts never stand in one place; the world blends all the way through */
      const inn = clamp(cover / 0.62), out = clamp((cover - 0.38) / 0.62);
      const lv = clamp(cover / 0.42), en = clamp((cover - 0.44) / 0.56);
      plates.forEach((el, k) => {
        if (!el) return;
        const role = k === base ? "base" : k === base + 1 && cover > 0 ? "next" : "off";
        const was = el._shown, shown = role !== "off";
        if (was !== shown) { el._shown = shown; el.style.visibility = shown ? "visible" : "hidden"; }
        if (!shown) return;
        // a plate no one could see a moment ago takes its place at once; the one on show steps through every stage
        const snap = !was;
        if (role === "base") {
          const blend = sm(cover);
          hand(el, 1 + out, snap, lv, 1, 1 - sm(cover / 0.7), 1, cover > 0 ? mix(items[k].ground, items[k + 1].ground, blend) : null);
          const a = k === 0 ? first : 1;
          pose(el, a, Math.max(-1, Math.min(1, frac * 1.4)), k === 0 ? first : 1, a);
        } else {
          hand(el, inn, snap, 0, en, sm((cover - 0.1) / 0.6), sm((cover - 0.1) / 0.7), "clear");
          pose(el, easeOut(inn), Math.max(-1, (frac - 1) * 1.4), 1, 1);
        }
        if (el._dirty) { el._dirty = false; paint(el); }
      });
      tone = cover > 0 ? SM.blend(tones[base], tones[base + 1], cover) : tones[base];
      setCurrent(cover > 0.5 ? base + 1 : base);
      opts.onScrub?.(q, base, cover);
    };
    SM.scrub(update);
    // stopped between two works, the page goes on to the one it was heading for (SM.settle)
    SM.settle(stop, (dir, w) => {
      if (pg?.on || stacked()) return null;
      const q = -w.top / (STEP * w.vh), b = Math.floor(q), c = (q - b - CV[0]) / CV[1];
      if (q <= 0 || q >= n - 1 || c < 0.06 || c >= 1) return null;
      return SM.y + w.top + (b + CV[0] + (dir > 0 ? CV[1] + 0.01 : -0.01)) * STEP * w.vh;
    });
    // stacked, every plate is in the page from the start, so nothing below the stop moves when the later ones are built
    const buildAll = () => { if (stacked()) for (let k = 0; k < n; k++) make(k); };
    // when the stack is left (a phone turned to landscape, a window widened), every plate goes back to waiting, so the
    // next scroll makes only the current one current again
    opts.stack?.addEventListener?.("change", () => {
      setHeight(); buildAll();
      plates.forEach((el) => { if (el) { el._stacked = false; el._shown = undefined; el._wk = null; el._dirty = true; if (!stacked()) { el.classList.remove("now"); el.inert = true; } } });
      if (!stacked()) cur = -1;
    });
    // a new window size changes the unit the drift is written in
    addEventListener("resize", () => plates.forEach((el) => { if (el) el._dirty = true; }));

    /** travel to item i */
    const jump = (i, instant) => {
      i = Math.min(n - 1, Math.max(0, i)); open();
      if (pg?.on) { pg.go(i, instant); return; }
      if (stacked()) { make(i); plates[i].scrollIntoView({ block: "start", behavior: instant || SM.quiet() ? "auto" : "smooth" }); return; }
      SM.glide(stop.getBoundingClientRect().top + scrollY + i * STEP * SM.vh + (i ? 2 : 0), instant);
    };
    addEventListener("keydown", (e) => {
      if (SM.stop !== stop || document.querySelector("dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest?.("input, textarea, [role=group], [role=tablist]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); jump(cur + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); jump(cur - 1); }
    });
    SM.afterOpen(open);
    (SM.rooms ||= {})[stop.id] = { jump };   // so anything on the page can go straight to one work
    return { jump, get current() { return cur; }, plates, repaint: (el) => paint(el) };
  };

  const first = (s) => { const m = s.match(/^.*?[.!?](\s|$)/); return (m ? m[0] : s).trim(); };

  /* ================================================================ I Brands
     The room behind the first door: a holder of seed packets stands on the ground, one packet per brand. Each brand
     is its own world (its ground, its ink, its backdrop in flat tones). As you scroll, the next brand's world
     dissolves in, its packet lifts and wakes, and its key visual rises out of the packet into colour; beside it, up
     to four of its pubmats, and on the left what the brand is and what I made. Pointing at a packet lifts it and
     says its name; choosing it travels there. */
  const PACKETS = 10;                                   // painted packet backs in art/packets, used in turn
  const brands = $("#brands");
  if (brands && typeof DATA !== "undefined") {
    const B = DATA.brands, stage = $(".stage", brands);
    let pks = [], holderBms = [];
    const room = SM.reel(brands, B.map((b) => {
      const list = b.imgs.map(([, full, w, h], k) => ({ src: full, w, h, alt: `${b.name}, piece ${k + 1}`, cap: b.name }));
      const N = b.imgs.length, [kvs, , kw, kh] = b.imgs[0], more = b.imgs.slice(1, 5);
      /* the pictures make one block with straight edges, laid out here in board units (at most 56.5u by 42u), nothing
         cropped: beside an upright key visual two pieces stand in a column as tall as it is; under a wide one the
         pieces lie in a row as wide as it is. A phone shows every piece in a row that scrolls (reel.css) */
      const MW = 56.5, MH = 42, G = 1.4, KA = kw / kh, box = (x, y, w, h) => [x, y, w, h].map((v, j) => `--${"xywh"[j]}:${v.toFixed(2)}`).join(";");
      const ra = more.map((m) => m[2] / m[3]), spots = [];
      let kvBox;
      if (KA < 1.2) {
        const use = ra.slice(0, 2), S = use.reduce((t, r) => t + 1 / r, 0), gaps = (use.length - 1) * G;
        const H = Math.min(MH, (MW - G + gaps / S) / (KA + 1 / S)), c = (H - gaps) / S;
        kvBox = box(0, 0, H * KA, H);
        let y = 0;
        use.forEach((r) => { spots.push(box(H * KA + G, y, c, c / r)); y += c / r + G; });
      } else {
        const S = ra.reduce((t, r) => t + r, 0), gaps = (ra.length - 1) * G;
        const W = Math.min(MW, (MH - G + gaps / S) / (1 / KA + 1 / S)), h = (W - gaps) / S;
        kvBox = box(0, 0, W, W / KA);
        let x = 0;
        ra.forEach((r) => { spots.push(box(x, W / KA + G, h * r, h)); x += h * r + G; });
      }
      /* on a wide screen a piece is often shown no larger than its 480 copy (scripts/moon/variants.py). A phone is given
         the 720 one: iPhones over 400 wide took the 1600 instead, which holds five times the memory once it is decoded */
      const touch = matchMedia("(pointer: coarse)").matches;
      const pick = touch ? (src, full) => `srcset="${src} 720w, ${full} 1600w" sizes="(max-width: 600px) 230px, 24vw"`
        : (src, full) => `srcset="${SM.small(src)} 480w, ${src} 720w, ${full} 1600w" sizes="(max-width: 760px) 92vw, (max-aspect-ratio: 1/1) 56vw, 24vw"`;
      const row = more.map(([src, full, w, h], k) => `<button class="s-piece${spots[k] ? "" : " spare"}" type="button" data-k="${k + 1}" data-bloom style="${spots[k] || ""};aspect-ratio:${w} / ${h}" aria-label="Open piece ${k + 2} of ${N} large"><img src="${src}" ${pick(src, full)} width="${w}" height="${h}" alt="" loading="lazy"></button>`).join("");
      return {
        name: b.name, ground: b.ground, ink: b.ink, scene: b.slug,
        board: (i, n) => `<div class="r-board room">
          <div class="pk-text">
            <h3 class="pk-name display">${esc(b.name)}</h3>
            <p class="pk-meta">${esc(b.org)}, ${esc(longDate(b.date))}</p>
            <p class="say">${esc(b.brief)}</p>
            <p class="a-role">${esc(b.roles.map((r, k) => (k && /^[A-Z][a-z]/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r)).join(", "))}.</p>
            <a class="go" href="brand.html?b=${b.slug}">See all ${N} pieces</a>
            ${SM.steps("brand")}
          </div>
          <div class="s-row">
            <button class="pk-card" type="button" style="${kvBox};aspect-ratio:${kw} / ${kh}" aria-label="Open the ${esc(b.name)} key visual large">
              <span class="pk-in">
                <span class="pk-win pic box" data-kind="photo" data-enter="manual" data-still data-wake data-cell="1.4" data-bloom="0.5 0.96"><img class="full" loading="lazy" src="${kvs}" width="${kw}" height="${kh}" alt="${esc(b.name)}, the key visual"></span>
              </span>
            </button>
            ${row}
          </div>
          <div class="s-nav" role="group" aria-label="${esc(b.name)} pieces">
            <button class="arw prev s-prev" type="button" aria-label="Previous ${esc(b.name)} piece" disabled>${SM.arrow(-1)}</button>
            <p class="s-count label" aria-live="polite"><span>1</span> / ${Math.min(N, 1 + more.length)}</p>
            <button class="arw next s-next" type="button" aria-label="Next ${esc(b.name)} piece">${SM.arrow(1)}</button>
          </div>
        </div>`,
        setup: (el, it, i) => {
          SM.setSteps(el, i, B.length);
          $(".prev", el).addEventListener("click", () => room.jump(i - 1));
          $(".next", el).addEventListener("click", () => room.jump(i + 1));
          $(".pk-card", el).addEventListener("click", () => SM.view(list, 0));
          const strip = $(".s-row", el), pieces = $$(".s-piece", el);
          pieces.forEach((p) => p.addEventListener("click", () => SM.view(list, +p.dataset.k)));
          /* on phones the row is the brand's own gallery: a swipe across it, or its two arrows, go from piece to piece
             (the pager leaves a swipe that starts on it alone); the brand's own arrows and the packets change brand */
          const items = [$(".pk-card", el), ...pieces], nav = $(".s-nav", el), cnt = $(".s-count span", nav);
          const prev = $(".s-prev", nav), next = $(".s-next", nav);
          // where each piece starts along the row's own scroll (read only on a scroll of the row or a press of an arrow)
          const left = (p) => p.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
          const at = () => {
            const x = strip.scrollLeft + 8;
            let k = 0;
            items.forEach((p, j) => { if (left(p) <= x) k = j; });
            return strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4 ? items.length - 1 : k;
          };
          let navReq = 0;
          const sync = () => {
            navReq = 0;
            const k = at();
            if (cnt.textContent !== String(k + 1)) cnt.textContent = k + 1;
            prev.disabled = strip.scrollLeft <= 4;
            next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
          };
          strip.addEventListener("scroll", () => { if (!navReq) navReq = requestAnimationFrame(sync); }, { passive: true });
          const goTo = (d) => {
            const k = Math.max(0, Math.min(items.length - 1, at() + d));
            strip.scrollTo({ left: left(items[k]), behavior: SM.quiet() ? "auto" : "smooth" });
          };
          prev.addEventListener("click", () => goTo(-1));
          next.addEventListener("click", () => goTo(1));
        },
      };
    }), { step: 0.62, cover: [0.5, 0.44], paged: true, onMake: () => aimSoon(), onScrub: (q) => lift(q), onChange: (i) => tint(i) });

    /* the holder: one packet per brand standing behind a carved rail, on the ground under the work; it stays while
       the worlds change */
    stage.insertAdjacentHTML("beforeend", `<div class="holder">
      <span class="pic h-back" data-kind="paint"><img class="full" src="art/px/holder-back.webp" width="1600" height="416" alt="" loading="lazy"></span>
      <div class="h-row" role="group" aria-label="The ${B.length} brands" style="--n:${B.length}">${B.map((b, i) => `<button class="h-pk" type="button" data-i="${i}" style="--i:${i}" aria-label="${esc(b.name)}, ${i + 1} of ${B.length}">
        <span class="pic" data-kind="paint" style="--ink:${b.ink}"><img class="full" src="art/px/packets/p${i % PACKETS}.webp" width="200" height="416" alt="" loading="lazy"></span><span class="h-name" aria-hidden="true">${esc(b.name)}</span></button>`).join("")}</div>
      <span class="pic h-rail" data-kind="paint"><img class="full" src="art/px/holder.webp" width="1600" height="416" alt="" loading="lazy"></span>
    </div>`);
    const holder = $(".holder", stage);
    holderBms = SM.pictures(holder);
    pks = $$(".h-pk", holder);
    /* the holder takes the colours of the world it stands in; each packet sleeps in its own brand's ink */
    function tint(i) {
      stage.style.setProperty("--ground", B[i].ground); stage.style.setProperty("--ink", B[i].ink);
      holderBms.forEach((bm) => {
        const own = bm.pic.style.getPropertyValue("--ink");   // a packet sleeps in its own brand's ink
        if (!bm.pic.closest(".h-pk")) bm.recolour(own || B[i].ink, B[i].ground); else if (bm.paper) bm.recolour(own || B[i].ink, B[i].ground);
      });
    }
    /* each brand's key visual rises out of its own packet: measure, once per layout, how far the packet is from where
       the picture stands, so the picture can start there (small, at the packet's mouth) and grow into place */
    // plates are made several at a time: measure once for all of them, at the next frame
    // (in the page's read pass: in a frame callback of its own it came after the page's writes, and had it all laid out again)
    function aimSoon() { aimSoon.due = true; SM.wake(); }
    SM.measure(() => { if (aimSoon.due) { aimSoon.due = false; aim(); } });
    function aim() {
      // not while the room is skipped, far from the window (lean-proto.js): to measure it would lay the whole room out
      if (stage.checkVisibility && !stage.checkVisibility({ contentVisibilityAuto: true })) return;
      // every plate is measured first and written after, so the page is laid out once rather than once a plate
      const got = $$(".reel-plate", brands).map((pl) => {
        const card = $(".pk-in", pl), pk = pks[+pl.dataset.i];
        if (!card || !pk) return null;
        const c = $(".pk-card", pl).getBoundingClientRect(), p = pk.getBoundingClientRect();
        return c.width ? [card, c, p] : null;
      });
      // the distances are kept on the picture and written into its rise with the plate's next pose
      got.forEach((g) => {
        if (!g) return;
        const [card, c, p] = g;
        card._fx = Math.round(p.left + p.width / 2 - (c.left + c.width / 2));
        card._fy = Math.round(p.top + p.height * 0.25 - c.bottom);
        room.repaint(card.closest(".reel-plate"));
      });
    }
    new ResizeObserver(aimSoon).observe(stage);
    brands.addEventListener("contentvisibilityautostatechange", (e) => { if (!e.skipped) aimSoon(); });
    /* the packets follow the scroll: the one for the brand you are on stands up out of the holder and is awake, its
       neighbours part way, the rest asleep in the rail */
    function lift(q) {
      pks.forEach((b, k) => {
        const v = Math.max(0, 1 - Math.abs(q - k) * 1.25);
        const V = v.toFixed(3);
        if (b._v === V) return;
        b._v = V;
        b.style.setProperty("--up", V);
        b.setAttribute("aria-current", String(Math.round(q) === k));
        SM.bitmap(b)?.setFloor(v);
      });
    }
    pks.forEach((b, i) => {
      SM.wakeable(b, { line: `Go to ${B[i].name}` });
      b.addEventListener("click", () => room.jump(i));
    });
    lift(0); tint(0);
  }
})();
