/* Prototype: About and the films' previews (see about-proto.css).
   - "What I work with" is a board of constellations; its full list in words is folded away under it.
   - Each film listed in LOOPS gets a short silent loop (loops/films/<id>.mp4) on the monitor while it is under the
     playhead. The list is empty until the loops are cut from the films. */
(() => {
  const { $, $$ } = SM;
  const still = () => SM.quiet();   // quiet mode stills the page: the visitor's switch, on from the start under reduced motion (moon.js)
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const when = (test, fn) => {
    if (test()) return fn();
    const mo = new MutationObserver(() => { if (test()) { mo.disconnect(); fn(); } });
    mo.observe(document.querySelector("main"), { childList: true, subtree: true });
  };

  /* ---------------------------------------------------------------- Peanut, Lana's orange cat, sits by the mirror
     Asleep in lilac like everything else, Peanut wakes into orange when pointed at (or as the scroll brings the mirror
     in, on touch screens), with a line under the statement. */
  when(() => $(".me .mirror"), () => {
    const m = $(".me .mirror");
    m.insertAdjacentHTML("beforeend", `<span class="pic peanut" data-kind="paint"><img class="full" src="art/px/peanut.webp" width="332" height="640" alt="Peanut, Lana's orange tabby cat, sitting with eyes half closed, a gold crescent charm on her collar" loading="lazy"></span>`);
    $(".me-roles")?.insertAdjacentHTML("afterend", `<p class="me-cat">The cat is Peanut.</p>`);
    SM.pictures(m).filter((b) => b.pic.classList.contains("peanut")).forEach((b) => {
      SM.whenNear(m, () => b.load().then(() => b.setShow(1)).catch(() => {}));
      if (!SM.HOVER) new IntersectionObserver(([e]) => b.setFloor(e.isIntersecting ? 1 : 0), { threshold: 0.6 }).observe(b.pic);
    });
  });

  /* ---------------------------------------------------------------- "What I work with", in words
     The constellations already name the skills, so the whole list under the board is folded away behind one quiet
     button, whose little moon fills as it opens. Each group's name stands on its own line (the colon after it is
     kept for screen readers only). The list stays in the page, only hidden, so the tools still point at its lines
     (aria-describedby, which reads hidden lines but not ones hidden until found) and a screen reader hears them all
     the same.
     Opening measures the list once and grows the fold to it while the list fades in, over a quarter of a second;
     closing runs the same way back, and a click halfway turns it from where it is. Quiet mode cuts. */
  when(() => $(".idx-more") && $("#idx-fold"), () => {
    const btn = $(".idx-more"), fold = $("#idx-fold"), inner = fold.firstElementChild, moon = $(".idx-moon", btn);
    let anim = null;
    const set = (open, cut) => {
      btn.setAttribute("aria-expanded", String(open));
      // where the fold starts from: its height now, part way when it is still moving
      const from = anim ? fold.offsetHeight : open ? 0 : inner.offsetHeight;
      anim?.cancel(); anim = null;
      fold.removeAttribute("hidden");
      if (cut) { fold.classList.remove("moving"); fold.hidden = !open; return; }
      const to = open ? inner.offsetHeight : 0;
      fold.classList.add("moving");
      anim = fold.animate([{ height: `${from}px`, opacity: open ? 0 : 1 }, { height: `${to}px`, opacity: open ? 1 : 0 }], { duration: 260, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" });
      anim.onfinish = () => { anim = null; fold.classList.remove("moving"); fold.hidden = !open; };
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  });

  /* ---------------------------------------------------------------- "What I work with": the constellations
     The tools' real icons are the stars, asleep in lilac, joined in three constellations (Design, Video, Code). The
     scroll draws the icons in one after another, then the dotted lines between them; the sparkles turn with the
     scroll. The section's heading moves onto the board, and the full list follows under it, folded away. The board
     is decoration for sighted readers; the list carries the same tools in words. */
  const TOOLS = [
    // [name, icon, width, height, colour, wide x, y, size, phone x, y, size, constellation]
    ["Figma", "/logos/figma.webp", 192, 192, "#F24E1E", 44, 23, 9.3, 28, 44, 22, 0],
    ["Photoshop", "art/tools/ps.svg", 240, 234, "#31A8FF", 58, 14, 8.5, 70, 36, 20, 0],
    ["Illustrator", "art/tools/ai.svg", 250, 250, "#FF9A00", 69, 28, 8, 76, 70, 18.6, 0],
    ["Canva", "art/tools/canva-tile.svg", 240, 240, "#00C4CC", 54, 37, 7.4, 40, 80, 17, 0],
    ["After Effects", "art/tools/ae.svg", 240, 234, "#9999FF", 89, 30, 7.2, 72, 114, 18.6, 1],
    ["Premiere Pro", "art/tools/pr.svg", 240, 234, "#EA77FF", 80, 45, 8, 30, 122, 20, 1],
    ["Python", "art/tools/py-tile.svg", 240, 234, "#FFD43B", 24, 41, 7.4, 32, 166, 18.6, 2],
    ["JavaScript", "art/tools/js-tile.svg", 240, 234, "#F7DF1E", 36, 52, 6.6, 72, 176, 17, 2],
  ];
  // [name, depth, wide x, y, phone x, y]
  const GROUPS = [["Design", 1.2, 31, 16, 8, 28], ["Video", 2, 87, 41, 8, 104], ["Code", 0.6, 16, 34, 8, 150]];
  const LINES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [6, 7]];
  const toolHtml = (t, k) => `<div class="tool" role="button" tabindex="0" aria-label="${t[0]}" style="--x:${t[5]};--y:${t[6]};--s:${t[7]};--px:${t[8]};--py:${t[9]};--ps:${t[10]};--c:${t[4]}">` +
    `<span class="pic" data-kind="paint"${t[0] === "Canva" ? ' data-lift="0.2"' : ""}><img class="full" src="${t[1]}" width="${t[2]}" height="${t[3]}" alt="" loading="lazy"></span>` +
    `<span class="tool-n" aria-hidden="true">${t[0]}</span></div>`;
  when(() => $(".idx .idx-h"), () => {
    const idx = $(".idx"), head = $(".idx-h");
    const tb = document.createElement("div");
    tb.className = "tb";
    tb.innerHTML = `<div class="stars" aria-hidden="true"></div>` +
      `<svg class="tb-lines" viewBox="0 0 100 62.5" preserveAspectRatio="none" aria-hidden="true">${LINES.map(() => "<line/>").join("")}</svg>` +
      // what the pointer can catch of a constellation besides its stars: a broad band along each of its lines, and the
      // whole of the design group's four-sided figure (wide screens only: on a phone a tool or a constellation's name
      // is tapped)
      `<svg class="tb-hits" viewBox="0 0 100 62.5" preserveAspectRatio="none" aria-hidden="true">` +
      `<polygon data-g="0" points="${[0, 1, 2, 3].map((k) => `${TOOLS[k][5]},${TOOLS[k][6]}`).join(" ")}"/>` +
      LINES.map(([a, b]) => `<line data-g="${TOOLS[a][11]}" x1="${TOOLS[a][5]}" y1="${TOOLS[a][6]}" x2="${TOOLS[b][5]}" y2="${TOOLS[b][6]}"/>`).join("") + `</svg>` +
      `<p class="tb-hint">${SM.HOVER ? "Point at a tool" : "Tap a tool"} to read what I use it for.</p>` +
      GROUPS.map(([g, depth, x, y, px, py], gi) => `<div class="grp" data-depth="${depth}"><p class="cn" aria-hidden="true" style="--x:${x};--y:${y};--px:${px};--py:${py}">${g}</p>` +
        TOOLS.map((t, k) => (t[11] === gi ? toolHtml(t, k) : "")).join("") + "</div>").join("");
    idx.before(tb);
    tb.prepend(head);   // the real heading, still the section's label, now set on the board
    SM.stars($(".stars", tb), 46, [[8, 6, 34, 18]], 23);
    const tiles = $$(".tool", tb), bms = SM.pictures(tb).filter((b) => b.pic.closest(".tool"));
    SM.whenNear(tb, () => bms.forEach((b) => b.load().catch(() => {})));
    const order = tiles.map((el) => TOOLS.findIndex((t) => t[0] === $(".tool-n", el).textContent));
    const at = (k) => { const t = TOOLS[k]; return SM.COLUMN.matches ? [t[8], t[9]] : [t[5], t[6]]; };
    const svg = $(".tb-lines", tb), ls = $$("line", svg), grps = $$(".grp", tb);

    /* the skills, read off the board: waking a tool (hover, focus or tap) hangs a small label from it on a dotted
       thread, with its constellation's name and the skills that go with it. Each tool points at its group's lines in
       the skills list under the board (aria-describedby; they are read even while the list is folded away), so a
       screen reader hears them once, when the tool is reached, and the label itself is left out of the reading
       (aria-hidden).
       The label lingers: it stays after the pointer leaves, and goes only when another tool wakes (which takes it over)
       or as the board scrolls away, fading over the last half screen of scroll before it would leave the window. The
       fade is worked out from the scroll in the board's scrub, so it runs back when scrolling back, and no timer is
       needed. On a touch screen a tap shows it and it stays the same way, until a tap on the label or on the open sky
       of the board puts it away. */
    const SKILLS_OF = [["Design"], ["Video editing"], ["Programming", "Backend and data"]];
    // each line is the group's paragraph without its label; the label is cut by its own text, not at the first full
    // stop, because "Node.js" has one
    const paras = $$(".idx-text p"), nameOf = (p) => p.querySelector("i")?.textContent.replace(/[.:]$/, "").trim();
    const lines = Object.fromEntries(paras.map((p) => [nameOf(p), p.textContent.replace(p.querySelector("i")?.textContent || "", "").replace(/^[.\s]+/, "").trim()]));
    paras.forEach((p, n) => { p.id ||= `idx-sk-${n}`; });
    tiles.forEach((el, k) => el.setAttribute("aria-describedby", SKILLS_OF[TOOLS[order[k]][11]].map((nm) => paras.find((p) => nameOf(p) === nm)?.id).filter(Boolean).join(" ")));
    // the label and its thread share one layer, which is moved into the woken tool's constellation so that it drifts
    // with it, and whose opacity alone the scroll changes
    const tag = document.createElement("div");
    tag.className = "tb-tag"; tag.setAttribute("aria-hidden", "true");
    tag.innerHTML = `<svg class="tb-tie"><line/></svg><div class="tb-say"></div>`;
    const say = $(".tb-say", tag), tie = $(".tb-tie line", tag);
    // what the fade needs, kept from the wake: the scroll then, and how far the page could scroll either way before
    // the label left the room between the masthead and the foot
    let told = -1, tagAt = null, tagO = "";
    /* the label sits beside the woken tool, on the first side (left, right, above, below) where it touches no other
       tool, no tool's name, no constellation's name, not the board's heading and not the board's edge. Where those
       things are is read from the page here, in the wake handler (never in a scrub), so the constellations' slow drift
       is counted too. Each side is tried centred on the tool and then lined up with its top or bottom (or left or
       right) edge. When no side is clear, the label goes to the clear place on the board nearest the tool, its thread
       then running the longer way to it. When nothing on the board is clear at the usual width, the label tries other
       shapes: wider and so shorter (the code group's two lines then sit side by side), then narrower; last it takes
       the placement that overlaps least. Only the part of the board between the masthead and the foot counts as room,
       so a long label is never pushed up under the masthead.
       A phone's board has no room beside a tool, so there the label is a card across the board's width, laid under
       the woken constellation as a whole (or over it, when there is no room under it in the window), so it never
       covers the tool or any of its company; the other constellations dim while it is out (about-proto.css).
       shape: 0 the usual width, then the wider ones, then the narrow one (a share of the board's width) */
    const SHAPES = [0, 0.3, 0.35, 0.4, 0.17];
    // k is the woken tool; a constellation woken as a whole (its name or its lines) comes as k = -1 with its group g
    // when no shape finds a clear place, how little each shape had to cover at best: [shape, cost]
    let tries = [];
    const tell = (k, shape = 0, g = TOOLS[k]?.[11], settle = false) => {
      const grp = grps[g], phone = SM.COLUMN.matches;
      if (tag.parentNode !== grp) { grp.append(tag); grps.forEach((x) => (x.style.zIndex = x === grp ? "2" : "")); }
      say.style.width = phone ? `${Math.min(tb.clientWidth - 32, 440)}px` : shape ? `${Math.round(tb.clientWidth * SHAPES[shape])}px` : "";
      // a skill named as its group (Design) needs no title: the group's name already hangs over the constellation
      const out = SKILLS_OF[g].map((name) => (lines[name] ? `<p>${name === GROUPS[g][0] ? "" : `<i>${name}</i>`}<span>${lines[name]}</span></p>` : "")).join("");
      if (say.innerHTML !== out) say.innerHTML = out;
      // everything is measured from the constellation's own box, the box the label is laid in
      const G = grp.getBoundingClientRect(), W = G.width, H = G.height, w = say.offsetWidth, h = say.offsetHeight, gap = 30, pad = 10;   // gap: the thread's length beside the tool
      const rel = (el) => { const r = el.getBoundingClientRect(); return [r.left - G.left, r.top - G.top, r.right - G.left, r.bottom - G.top]; };
      // (a masthead or foot that is not shown takes no room). The label may hang below the board, over the open sky
      // down to the button that unfolds the list
      const mast = $(".mast")?.getBoundingClientRect(), foot = $(".foot")?.getBoundingClientRect(), more = $(".idx-more")?.getBoundingClientRect();
      const T = Math.max(0, (mast?.height ? mast.bottom : 0) - G.top), Bt = Math.min(more ? more.top - G.top : H, (foot?.height ? foot.top : SM.vh) - G.top);
      // words weigh four times what pictures do, so when the label must cover something it covers a little of a
      // picture rather than words
      const word = (el) => [...rel(el), 4];
      const avoid = [word(head), word(hint)];
      // a constellation woken as a whole hangs its label from its name
      let me = k < 0 ? rel(cns[g]) : null, nm = me;
      tiles.forEach((el, n) => {
        if (order[n] === k) { me = rel($(".pic", el)); nm = rel($(".tool-n", el)); return; }
        avoid.push(rel($(".pic", el)), word($(".tool-n", el)));
      });
      // (the woken constellation's own name least of the words: the label carries its skills anyway)
      cns.forEach((c, n) => avoid.push(n === g && k >= 0 ? rel(c) : word(c)));
      avoid.push([...me, 1000], [...nm, 1000]);   // and, least of all, the woken tool itself, with its name
      const [l, tp, r, b] = me, cx = (l + r) / 2 - w / 2, cy = (tp + b) / 2 - h / 2, nb = Math.max(b, nm[3]);
      const sides = [
        ["left", l - gap - w, cy], ["left", l - gap - w, tp], ["left", l - gap - w, b - h],
        ["right", r + gap, cy], ["right", r + gap, tp], ["right", r + gap, b - h],
        ["above", cx, tp - gap - h], ["above", l, tp - gap - h], ["above", r - w, tp - gap - h],
        ["below", cx, nb + gap], ["below", l, nb + gap], ["below", r - w, nb + gap],
      ];
      const hit = ([, a, c]) => {
        if (a < 0 || c < T || a + w > W || c + h > Bt) return Infinity;
        return avoid.reduce((m, q) => m + (q[4] || 1) * Math.max(0, Math.min(a + w + pad, q[2]) - Math.max(a - pad, q[0])) * Math.max(0, Math.min(c + h + pad, q[3]) - Math.max(c - pad, q[1])), 0);
      };
      const mx = (l + r) / 2, my = (tp + b) / 2;
      let best;
      if (phone) {
        // the constellation's own extent: its name, its stars and their names
        const own = [rel(cns[g]), ...$$(".tool", grp).flatMap((el) => [rel($(".pic", el)), rel($(".tool-n", el))])];
        const gt = Math.min(...own.map((q) => q[1])), gb = Math.max(...own.map((q) => q[3])), x0 = Math.round((W - w) / 2), sp = 18;
        // (never over the board's heading and its hint, at the top of the board)
        const fits = (y) => y >= Math.max(T, rel(hint)[3]) + 8 && y + h <= Bt - 8;
        // under it, else over it; when neither fits in the window but there is room under it above the button,
        // under it, and the page glides up just far enough to show the card whole; else whichever side has more
        // room, kept in the window
        const short = gb + sp + h - (Bt - 8);
        best = fits(gb + sp) ? ["below", x0, gb + sp] : fits(gt - sp - h) ? ["above", x0, gt - sp - h]
          : gb + sp + h <= (more ? more.top - G.top : H) - 8 && gt - short >= T ? ["below", x0, gb + sp, short]
          : Bt - gb >= gt - T ? ["below", x0, clamp(gb + sp, T + 8, Math.max(T + 8, Bt - h - 8))] : ["above", x0, clamp(gt - sp - h, T + 8, Math.max(T + 8, Bt - h - 8))];
        if (best[3] > 0) SM.glide(scrollY + best[3]);
      } else {
        // the way out when no side is clear: every place on the board, a few pixels apart, the nearest to the tool first
        const apart = [];
        for (let y = T + 8; y + h <= Bt - 8; y += 12) for (let x = 8; x + w <= W - 8; x += 12) apart.push(["apart", x, y]);
        const far = ([, x, y]) => Math.hypot(clamp(mx, x, x + w) - mx, clamp(my, y, y + h) - my);
        apart.sort((a, c) => far(a) - far(c));
        // (clear: at most a graze of the breathing room kept round things, never of the things themselves)
        const clear = (c) => hit(c) < 120;
        const first = sides.find(clear) || apart.find(clear);
        // with nowhere clear, the place that covers least, counting distance too, so the label stays near its tool
        // rather than going far across the board on a long thread
        const cost = (c) => hit(c) + far(c) * 30;
        const least = first || sides.concat(apart).sort((a, c) => cost(a) - cost(c))[0];
        if (!first && !settle) {
          // nothing clear in this shape: the next one; after the last, the shape that had to cover least
          if (shape === 0) tries = [];
          tries.push([shape, cost(least)]);
          if (shape < SHAPES.length - 1) return tell(k, shape + 1, g);
          const [fit] = tries.sort((a, c) => a[1] - c[1])[0];
          if (fit !== shape) return tell(k, fit, g, true);
        }
        best = least;
      }
      const [, x, y] = best;
      // the thread: from the tool (or from under its name, when the label hangs below) to the nearest point of the label
      const ux = Math.min(l, nm[0]), vx = Math.max(r, nm[2]), vy = best[0] === "below" ? nb : b;
      const ex = clamp(mx, x, x + w), ey = clamp(my, y, y + h);
      const sx = Math.min(Math.max(ex, ux), vx), sy = Math.min(Math.max(ey, tp), vy);
      tie.setAttribute("x1", sx.toFixed(1)); tie.setAttribute("y1", sy.toFixed(1)); tie.setAttribute("x2", ex.toFixed(1)); tie.setAttribute("y2", ey.toFixed(1));
      say.style.left = `${x.toFixed(1)}px`; say.style.top = `${y.toFixed(1)}px`;
      say.dataset.side = best[0];
      // (the page's own position, read now with everything else above: a tool reached by the keyboard may just have
      // been scrolled into view, which the engine's kept position has not caught up with yet)
      tagAt = { y: scrollY, up: y + h - T, down: Bt - y };
      const who = k < 0 ? `g${g}` : k;
      if (told !== who) say.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 220, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" });
      told = who;
      tagO = ""; fadeTag();
    };
    /** the label's opacity, from the scroll alone: whole while it is well inside the window, then fading over half a
        screen of scroll as it goes under the masthead or the foot (from a quarter screen before it reaches them, or
        from where it was woken, when that was nearer) */
    const fadeTag = () => {
      if (!tagAt) return;
      const d = SM.y - tagAt.y, room = d > 0 ? tagAt.up : tagAt.down, from = Math.max(0, room - SM.vh * 0.25);
      const o = 1 - SM.smooth(clamp((Math.abs(d) - from) / (SM.vh * 0.5)));
      const s = o < 0.01 ? "0" : (Math.round(o * 50) / 50).toString();
      if (s !== tagO) {
        tagO = s; tag.style.opacity = s; tag.style.visibility = s === "0" ? "hidden" : "visible";
        // on a phone the other constellations dim while the card is out
        tb.classList.toggle("telling", SM.COLUMN.matches && s !== "0");
      }
    };
    /* on a touch screen the label is a card laid over the board, so a tap on it goes on to the tool or constellation
       name it covers there, which takes the label over; a tap on the card anywhere else, or on the board's open sky,
       puts the label away. It is heard on the finger's touch, before a card that the page glides up to show could
       move the board under the finger */
    const untell = () => { tagAt = null; told = -1; tagO = "0"; tag.style.opacity = "0"; tag.style.visibility = "hidden"; tb.classList.remove("telling"); };
    tb.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || !tagAt || !(e.target instanceof Element) || e.target.closest(".tool, .cn")) return;
      const under = e.target.closest(".tb-say") && document.elementsFromPoint(e.clientX, e.clientY).find((el) => !el.closest(".tb-say") && el.closest(".tool, .cn"));
      if (under) under.closest(".tool, .cn").click(); else untell();
    });
    /* the constellation the pointer is on lights up: its lines brighten,
       for as long as the pointer stays (a short transition, about-proto.css) */
    const hint = $(".tb-hint", tb), cns = $$(".cn", tb), lineG = LINES.map(([a]) => TOOLS[a][11]);
    const glowGroup = (g) => {
      grps.forEach((x, n) => x.classList.toggle("hot", n === g));
      ls.forEach((l, j) => l.classList.toggle("hot", lineG[j] === g));
    };
    cns.forEach((c, g) => {
      c.addEventListener("pointerenter", () => { tell(-1, 0, g); glowGroup(g); });
      c.addEventListener("pointerleave", () => glowGroup(-1));
      c.addEventListener("click", () => tell(-1, 0, g));
    });
    $$(".tb-hits [data-g]", tb).forEach((h) => {
      const g = +h.dataset.g;
      h.addEventListener("pointerenter", () => { tell(-1, 0, g); glowGroup(g); });
      h.addEventListener("pointerleave", () => glowGroup(-1));
    });
    tiles.forEach((el, k) => {
      const i = order[k];   // the TOOLS index of this tile
      el.addEventListener("pointerenter", () => glowGroup(TOOLS[i][11]));
      el.addEventListener("pointerleave", () => glowGroup(-1));
      // a tool reached by the keyboard wakes into its colours as the pointer would wake it (the pointer and a tap wake
      // the picture themselves), and stays awake for a while after, as a hovered picture does
      const key = () => { tell(i); const bm = SM.bitmap(el); if (bm) { bm.wakeUp(320); bm.rest(); } };
      el.addEventListener("pointerenter", () => tell(i));
      el.addEventListener("click", () => tell(i));
      el.addEventListener("focusin", () => { if (el.matches(":focus-visible")) key(); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); key(); } });
    });
    // where the board is and, with no pointer, where each icon is: only reads the page. While the page moves this runs
    // in the page's read pass, before any scrub writes, so the board costs no layout of its own
    const boardAt = () => {
      const w = SM.where(tb);
      return { w, pics: w.near && !SM.HOVER ? bms.map((b) => b.pic.getBoundingClientRect()) : null };
    };
    let boardRead = null;
    SM.measure(() => { boardRead = boardAt(); });
    const board = () => {
      // q: quiet mode, where the board is drawn whole and holds still (only the visitor's own switch)
      const { w, pics } = boardRead || boardAt(), q = still(); boardRead = null;
      if (!w.near) return;
      const vb = SM.COLUMN.matches ? "0 0 100 196" : "0 0 100 62.5";
      if (svg.getAttribute("viewBox") !== vb) svg.setAttribute("viewBox", vb);
      // no pointer to wake them: each icon wakes into its colours as the scroll carries it across the middle of the screen
      if (!SM.HOVER) bms.forEach((b, i) => {
        const r = pics[i], f = SM.smooth(clamp(1 - Math.abs((r.top + r.height / 2) / w.vh - 0.5) / 0.16));
        b.setFloor(f); if (tiles[i]._lit !== f > 0.5) { tiles[i]._lit = f > 0.5; tiles[i].classList.toggle("lit", f > 0.5); }
      });
      const t = q ? 1 : clamp((w.vh - w.top) / (w.vh * 1.1));   // 0 as the board comes in, 1 a little after its top reaches the top
      // the stars are drawn in one after another, then the lines between them, each from one star towards the next
      bms.forEach((b, i) => b.setShow(SM.smooth(clamp((t - 0.12 - order[i] * 0.045) / 0.22))));
      // (every write below is made only when its value has changed)
      ls.forEach((l, j) => {
        const [a, b] = LINES[j], [ax, ay] = at(a), [bx, by] = at(b), f = Math.round(SM.smooth(clamp((t - 0.42 - j * 0.06) / 0.2)) * 200) / 200;
        const key = `${ax} ${ay} ${f}`;
        if (l._k === key) return;
        l._k = key;
        l.setAttribute("x1", ax); l.setAttribute("y1", ay); l.setAttribute("x2", ax + (bx - ax) * f); l.setAttribute("y2", ay + (by - ay) * f);
        l.style.opacity = f > 0 ? 1 : 0;
      });
      // the three constellations sit at different depths, so they slide past each other a little
      const drift = q || SM.COLUMN.matches ? 0 : (0.5 - clamp((-w.top + w.vh * 0.5) / (w.vh * 1.5))) * SM.u();
      grps.forEach((g) => { const tf = `translate3d(0, ${(drift * 3 * +g.dataset.depth).toFixed(1)}px, 0)`; if (g._tf !== tf) { g._tf = tf; g.style.transform = tf; } });
      fadeTag();
    };
    // (first drawn by the next frame, after its read pass, so the page is not laid out here while it is being built)
    SM.scrub(board);
  });

  /* ---------------------------------------------------------------- films: a silent loop on the monitor */
  when(() => $$(".fr-frame").length, () => {
    // every film has a five-second silent loop, cut from the film itself (960 by 540, about 300 KB each)
    const LOOPS = new Set(["breaking-barriers", "solar-system-song", "horror-trailer", "basick-math", "nobody-mitski", "brenia-18", "arduino-trailer", "self-portrait", "workout-series", "vb-hand-signals", "siyensikula"]);
    const films = DATA.films || [], frames = $$(".fr-frame");
    const vids = frames.map((f, i) => {
      const id = films[f.dataset.i != null ? +f.dataset.i : i]?.id;
      if (!id || !LOOPS.has(id)) return null;
      const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none", className: "fr-vid" });
      v.setAttribute("aria-hidden", "true");
      v.dataset.src = `loops/films/${id}.mp4`;
      return { f, v, ok: null };
    });
    // films without a loop keep their still frame. Only the loop on the monitor holds its file: every other video
    // element stays empty, because each video given a source keeps a media player alive, and ten of them at once
    // were enough to make a phone close the page
    vids.forEach((x) => { if (!x) return; x.ok = true; x.f.append(x.v); x.v.addEventListener("error", () => { if (x.v.getAttribute("src")) { x.ok = false; x.v.remove(); } }); });
    const start = (x) => { clearTimeout(x.off); if (!x.v.getAttribute("src")) x.v.src = x.v.dataset.src; x.v.currentTime = 0; x.v.play().then(() => playing === x && x.v.classList.add("on")).catch(() => {}); };
    // a loop that leaves fades out first (about-proto.css), then lets its file go
    const stop = (x) => { x.v.pause(); x.v.classList.remove("on"); clearTimeout(x.off); x.off = setTimeout(() => { if (playing !== x) { x.v.removeAttribute("src"); x.v.load(); } }, 450); };
    let playing = null, shown, near = false;
    const filmsEl = $("#films");
    // the film under the playhead is the first frame the monitor shows in full; which one that is gets read in the
    // page's read pass, before any scrub writes, and only while the films are near
    SM.measure(() => {
      // only while the films are on screen: a loop left playing a screen away still holds a media player (and on a
      // phone, its memory) while the next rooms are drawn
      const w = SM.where(filmsEl);
      near = w.bottom > 0 && w.top < w.vh && !still();
      shown = near ? vids.find((y) => y && y.ok && getComputedStyle(y.f).visibility === "visible") || null : null;
    });
    const pick = () => {
      if (!near) { if (playing) { const was = playing; playing = null; stop(was); } return; }
      const x = shown;
      if (x === undefined || x === playing) return;
      const was = playing;
      playing = x || null;
      if (was) stop(was);
      if (playing) start(playing);
    };
    SM.scrub(pick);
  });
})();
