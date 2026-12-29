/* Rooms II, III and IV: the posters' line, the films' timeline and the products' phone.
   Each is pinned while you scroll through it, and the scroll drives everything in it: nothing in a room moves on a
   timer, so it moves exactly as far as you scroll and goes back when you scroll back (SM.scrub in moon.js). */
(() => {
  const { $, $$ } = SM;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const two = (n) => String(n).padStart(2, "0");
  const narrow = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1), (max-height: 500px)");
  /** a stop's left and right arrow keys, while it is the current stop and nothing else has focus that uses them */
  const keys = (stop, step) => addEventListener("keydown", (e) => {
    if (SM.stop !== stop || document.querySelector("dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.("input, textarea, [role=group], [role=tablist]")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); }
  });

  /* an app's longer story takes the place of its short one, so reading more never leaves the room (it used to go to
     the old design's /ui-ux page); "Show less" puts the short one back (the one desc-proto.js sets) */
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.(".pk-text .cs[aria-controls]");
    const say = b && document.getElementById(b.getAttribute("aria-controls"));
    const app = say && DATA.products.find((x) => `say-${x.id}` === say.id);
    if (!app) return;
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open)); say.textContent = open ? app.more : app.p; b.textContent = open ? "Show less" : "Read more";
  });

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  /** a pinned stop: tall enough for its steps, its stage sticks to the window (reel.css .stage) */
  const pin = (stop, screens) => {
    const set = () => (stop.style.height = `calc(${screens().toFixed(3)} * 100svh)`);
    set();
    return set;
  };
  /** the top of a stop in page coordinates, plus how far into it step k is */
  const at = (stop, k, step) => stop.getBoundingClientRect().top + scrollY + k * step * SM.vh + 2;

  /* ================================================================ II Posters: the line
     The posters hang large, one after another, on a dotted line, each held by a painted clothespin. The stop
     is pinned; scrolling draws the line along, so the posters pass the middle of the window one at a time. The one in
     the middle hangs straight and wakes into colour; the others swing a little on their pins as they come and go and
     sleep in lilac. The line slows as each poster reaches the middle, so every poster has a moment of its own. A
     soft light of the poster's own colour stands behind it. Clicking the poster in the middle opens it large;
     clicking another draws the line to it. */
  const pm = $("#m-posters"), posters = $("#posters");
  if (pm && typeof DATA !== "undefined") {
    const P = DATA.posters, n = P.length, STEP = 0.62;
    // who it was for and the year, without the year again when the title already ends with it ("CS Night 2026")
    // the year is added only when neither the title nor the maker already says it ("CS Expo 2026, 2026")
    const meta = (p) => (String(p.t).includes(String(p.y)) || String(p.m).includes(String(p.y)) ? p.m : `${p.m}, ${p.y}`);
    const list = P.map((p) => ({ src: p.img[1], w: p.img[2], h: p.img[3], alt: `${p.t} poster`, cap: `${p.t}, ${meta(p)}` }));
    pm.innerHTML = `<div class="po">
      <div class="po-win">
        <span class="po-focus" aria-hidden="true"></span>
        <div class="po-track">
          <svg class="po-line" aria-hidden="true"><path/></svg>
          ${P.map((p, i) => `<button class="po-hang" type="button" data-i="${i}" tabindex="${i ? -1 : 0}" aria-label="${esc(p.t)}, ${i + 1} of ${n}">
            <img class="po-pin" src="art/px/pin.webp" width="120" height="434" alt="" loading="lazy">
            <span class="pic box po-sheet" data-kind="photo" data-enter="manual" data-flat data-cell="2.4" style="aspect-ratio:${p.img[2]} / ${p.img[3]};--ar:${(p.img[2] / p.img[3]).toFixed(4)}"><img class="full" loading="lazy" src="${p.img[0]}" srcset="${p.img[0]} 720w, ${p.img[1]} 1280w" sizes="(pointer: coarse) and (max-width: 600px) 230px, (max-width: 760px) 60vw, 40vw" width="${p.img[2]}" height="${p.img[3]}" alt=""></span>
          </button>`).join("")}
        </div>
      </div>
      <div class="pk-text po-text">
        <h3 class="pk-name po-t"></h3>
        <p class="pk-meta po-m"></p>
        <button class="go" type="button" id="po-big">See it large</button>
        ${SM.steps("poster")}
      </div>
    </div>`;
    SM.dress(pm);
    const room = $(".po", pm), win = $(".po-win", pm), track = $(".po-track", pm), hangs = $$(".po-hang", pm), focus = $(".po-focus", pm), words = $(".po-text", pm), line = $(".po-line", pm);
    const bms = SM.pictures(pm).filter((b) => b.pic.classList.contains("po-sheet"));
    // every sheet is whole as soon as it is built; which of them are built is up to how near they are along the line
    // (reachOf, below), and the line as a whole is near or far, not each sheet by its own place on it
    bms.forEach((b) => b.setShow(1));
    SM.nearAs(win, bms);
    // half a screen more than the line needs, so the last poster rests in place before the room moves on
    const reheight = pin(posters, () => (n - 1) * STEP + 1.5);
    // on a phone the line is moved by swipe, arrows and pegs, not by the scroll (SM.pager)
    const pg = SM.pager(posters, n);
    let cur = -1, cx = [], focusX = 0, reach = 2.6, held = -1, geo = null, drawn = "";
    /* The sheets within a place or two of the ones on show keep their pictures ready, so the next one is there before
       the line moves; the rest let theirs go (Bitmap.putAway) and take them back as the line comes toward them */
    const holdNear = (i) => { if (i === held) return; held = i; const far = Math.ceil(reach - 0.35) + 1; bms.forEach((b, k) => b.putAway(Math.abs(k - i) > far)); };
    /* On a phone only the stretch of the line around the poster in the middle is drawn: the whole of it, nine screens
       wide, made the layer it is drawn on that wide too. Its dots start afresh at every pin there, so a stretch drawn
       anew has them in the same places */
    const drawLine = (i) => {
      if (!geo) return;
      const { xs, y, sag, pad, H } = geo, N = xs.length - 1, small = SM.COLUMN.matches, m = Math.ceil(reach + 0.15);
      const from = small ? Math.max(0, i - m + 1) : 0, to = small ? Math.min(N, i + m + 1) : N;
      if (drawn === `${from} ${to}`) return;
      drawn = `${from} ${to}`;
      let d = "";
      for (let k = from; k < to; k++) d += `${small || k === from ? `M${xs[k].toFixed(1)} ${y.toFixed(1)}` : ""} Q${((xs[k] + xs[k + 1]) / 2).toFixed(1)} ${(y + 2 * sag).toFixed(1)} ${xs[k + 1].toFixed(1)} ${y.toFixed(1)}`;
      const W = xs[to] - xs[from];
      line.setAttribute("viewBox", `${xs[from].toFixed(1)} 0 ${W.toFixed(1)} ${H.toFixed(0)}`);
      line.style.cssText = `left:0;transform:translateX(${(xs[from] - pad).toFixed(1)}px);width:${W.toFixed(1)}px;height:${H}px`;
      $("path", line).setAttribute("d", d);
    };
    const caption = (i) => {
      cur = i;
      const p = P[i];
      $(".po-t", pm).textContent = p.t;
      $(".po-m", pm).textContent = meta(p);
      SM.setSteps(words, i, n);
      hangs.forEach((h, k) => { h.tabIndex = k === i ? 0 : -1; h.setAttribute("aria-current", String(k === i)); h.setAttribute("aria-label", `${P[k].t}, ${k + 1} of ${n}${k === i ? ". Open it large" : ". Bring it to the middle"}`); });
      // the pegs are the room's pager (each a button with its poster's name), so the foot says nothing more here
      posters.dataset.hint = "";
      if (SM.stop === posters) SM.say();
    };
    /* asleep, a poster is a few flat lilac shapes (data-flat), never a fine dither over its whole size */
    /* the line: from before the first pin to after the last, sagging a little between pins */
    const layout = () => {
      // the ones not drawn on a phone are measured with the rest (then put away again, below)
      hangs.forEach((h) => h.classList.remove("off"));
      const size = hangs.map((h) => [$(".po-sheet", h).offsetWidth, $(".po-sheet", h).offsetHeight]);
      cx = hangs.map((h) => h.offsetLeft + h.offsetWidth / 2);
      focusX = focus.offsetLeft;   // kept with the posters' places, so each frame reads nothing back from the page
      if (!cx.length || !hangs[0].offsetWidth) return;
      const U = SM.u(), y = $(".po-pin", hangs[0]).offsetTop + $(".po-pin", hangs[0]).offsetHeight * 0.3, pad = 60 * U, sag = 1.6 * U;
      geo = { xs: [-pad, ...cx, cx[n - 1] + pad].map((x) => x + pad), y, sag, pad, H: y + sag * 2 + 4 };
      // how many places from the middle a poster can hang and still show: on a phone, as many as its screen holds, and
      // over half a place more, so that one coming in is drawn before its edge shows, however far apart the frames are
      reach = 2.6;
      if (SM.COLUMN.matches) {
        const wide = Math.max(...hangs.map((h) => h.offsetWidth)), step = Math.min(...cx.slice(1).map((x, k) => x - cx[k]));
        reach = Math.max(1, (win.offsetWidth / 2 + wide / 2) / step) + 0.6;
      }
      drawn = ""; held = -1;
      hangs.forEach((h, k) => { h._far = null; h.style.setProperty("--iw", `${size[k][0]}px`); h.style.setProperty("--ih", `${size[k][1]}px`); });
      // measured while the room is far away, update does not come until the reader does: they are put away here already
      if (SM.COLUMN.matches) hangs.forEach((h, k) => h.classList.toggle("off", Math.abs(k - Math.max(0, cur)) > reach));
      drawLine(Math.max(0, cur)); holdNear(Math.max(0, cur));
    };
    const update = () => {
      const w = SM.where(posters);
      if (!w.near) return;
      if (!cx.length || !cx[0]) layout();
      if (!cx.length) return;
      const q = pg.on ? pg.q : Math.min(n - 1, Math.max(0, -w.top / (STEP * w.vh)));
      const base = Math.min(n - 1, Math.floor(q)), frac = q - base;
      // the line rests with a poster in the middle for most of a step and moves on in between, so the scroll mostly
      // stops on a whole poster with its words
      const e = SM.smooth(clamp((frac - 0.3) / 0.4)), qe = base + e;
      const nx = base < n - 1 ? cx[base + 1] : cx[base];
      track.style.transform = `translate3d(${(focusX - (cx[base] + (nx - cx[base]) * e)).toFixed(1)}px, 0, 0)`;
      hangs.forEach((h, k) => {
        const d = k - qe, ad = Math.abs(d);
        if (ad > reach && h._far) return;
        // (on a phone the ones past the edge of the screen are not drawn at all)
        if (h._far !== ad > reach) { h._far = ad > reach; h.classList.toggle("off", h._far && SM.COLUMN.matches); }
        const s = 1 - Math.min(1, ad) * 0.12, r = Math.max(-1, Math.min(1, d)) * 3.4;
        // a poster is wholly awake (no dither left) while the line rests on it, and only falls asleep once it moves away
        const wake = 1 - SM.smooth(clamp((ad - 0.3) / 0.55));
        h.style.transform = `rotate(${r.toFixed(2)}deg) scale(${s.toFixed(3)})`;
        h.style.opacity = (0.5 + 0.5 * wake).toFixed(3);   // the ones asleep step back
        bms[k].setFloor(wake);
      });
      // the light's colour is set on the light alone: set on the room, every element in it would be restyled each frame
      // the words go out as the line moves and come back with the next poster's, one line after another (SM.letters)
      const t = Math.abs(qe - Math.round(qe));
      SM.letters.drive(words, 1 - SM.smooth(clamp((t - 0.16) / 0.24)));
      const i = Math.round(qe);
      drawLine(i); holdNear(i);
      if (i !== cur) caption(i);
    };
    SM.scrub(update);
    // stopped with the line between two posters, it goes on to the one it was heading for (SM.settle)
    SM.settle(posters, (dir, w) => {
      const q = -w.top / (STEP * w.vh), b = Math.floor(q), f = q - b;
      if (pg.on || q <= 0 || q >= n - 1 || f < 0.35 || f > 0.65) return null;
      return SM.y + w.top + (b + (dir > 0 ? 0.71 : 0.29)) * STEP * w.vh;
    });
    const jump = (k, instant) => (pg.on ? pg.go(k, instant) : SM.glide(at(posters, Math.max(0, Math.min(n - 1, k)), STEP), instant));
    $(".prev", words).addEventListener("click", () => jump(cur - 1));
    $(".next", words).addEventListener("click", () => jump(cur + 1));
    (SM.rooms ||= {}).posters = { jump };
    hangs.forEach((h, k) => {
      h.addEventListener("click", () => (k === cur ? SM.view(list, k) : jump(k)));
      h.addEventListener("focus", () => { if (k !== cur && !SM.arrowing && h.matches(":focus-visible")) jump(k, true); });
      SM.wakeable(h, { line: `${P[k].t}, ${P[k].m}` });
    });
    // the arrow keys move along the pegs and the line glides to the one they reach
    SM.arrows($(".po-track", pm), hangs, () => cur, jump);
    // a poster reached by Tab while its room is off the screen brings the room to it, so the focus ring is always seen
    const seen = (el) => { const r = el.getBoundingClientRect(); return r.right > 0 && r.left < SM.vw && r.bottom > 0 && r.top < SM.vh; };
    hangs.forEach((h) => h.addEventListener("focus", () => { win.scrollLeft = 0; if (!SM.arrowing && !seen(h)) jump(+h.dataset.i, true); }));
    $("#po-big").addEventListener("click", () => SM.view(list, cur));
    keys(posters, (d) => jump(cur + d));
    caption(0);
    new ResizeObserver(() => { layout(); reheight(); update(); }).observe(track);
  }

  /* ================================================================ III Films: the edit
     An editor's timeline. The eleven films lie end to end on V1, each as long as it runs, with the sound under them on
     A1 and a ruler of minutes above. The stop is pinned; scrolling plays the timeline: the playhead runs along it,
     the timecode counts, and the frame of the film under the playhead fills the monitor, pushing in slowly as the
     film runs. At each cut the next film's frame blooms in over it in moonlight cells.
     Clicking a clip moves the playhead to it. */
  const fm = $("#m-films"), films = $("#films");
  if (fm && typeof DATA !== "undefined") {
    const F = DATA.films, n = F.length, STEP = 0.62;
    const secs = F.map((f) => { const [m, s] = f.d.split(":").map(Number); return m * 60 + s; });
    const starts = secs.map((_, i) => secs.slice(0, i).reduce((a, b) => a + b, 0)), total = starts[n - 1] + secs[n - 1];
    const tcs = (t) => { const s = Math.floor(t), f = Math.min(23, Math.floor((t - s) * 24)); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two(f)}`; };
    const ext = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13"/></svg>`;
    fm.innerHTML = `<div class="fr">
      <div class="pk-text fr-text">
        <h3 class="pk-name fr-t"></h3>
        <p class="pk-meta fr-role"></p>
        <a class="go" id="fr-watch" target="_blank" rel="noopener">Watch it ${ext}</a>
        ${SM.steps("film")}
      </div>
      <div class="fr-mon">
        <div class="fr-screen" aria-hidden="true">${F.map((f, i) => `<span class="fr-frame" data-i="${i}"><img src="${f.img[0]}" width="${f.img[1]}" height="${f.img[2]}" alt="" loading="lazy"></span>`).join("")}</div>
        <p class="fr-tc" aria-hidden="true"><b class="tc"></b><span>of ${tcs(total)}</span></p>
      </div>
      <div class="fr-tl">
        <div class="tl-g" aria-hidden="true"><span></span><span>V1</span><span>A1</span></div>
        <div class="lanes">
          <div class="ruler" aria-hidden="true"></div>
          <div class="track" role="group" aria-label="The eleven films on a timeline. Arrow keys move the playhead from one to the next.">${F.map((f, i) => `<button class="clip" type="button" data-i="${i}" tabindex="${i ? -1 : 0}" style="flex-grow:${secs[i]}" aria-label="${esc(f.t)}, ${f.d}">
            <span class="pic box clip-pic" data-kind="photo" data-cell="1.6"><img class="full" src="${f.img[0]}" width="${f.img[1]}" height="${f.img[2]}" alt="" loading="lazy"></span><span class="c-t" aria-hidden="true">${esc(f.t)}</span></button>`).join("")}</div>
          <svg class="wave" aria-hidden="true"></svg>
          <span class="playhead" aria-hidden="true"></span>
        </div>
      </div>
    </div>`;
    SM.dress(fm);
    const room = $(".fr", fm), frames = $$(".fr-frame", fm), clips = $$(".clip", fm), lanes = $(".lanes", fm), head = $(".playhead", fm), tc = $(".fr-tc .tc", fm), words = $(".fr-text", fm);
    const bms = SM.pictures(fm);
    const reheight = pin(films, () => n * STEP + 1);
    // on a phone the timeline is moved by swipe, its arrows and its clips, not by the scroll; a film rests a little way in (SM.pager)
    const pg = SM.pager(films, n, 0.3);
    let cur = -1, seg = [], ready = -1;
    const caption = (i) => {
      cur = i;
      const f = F[i];
      $(".fr-t", fm).textContent = f.t;
      $(".fr-role", fm).textContent = `${f.role}, ${f.d} long`;
      SM.setSteps(fm, i, n);
      const w = $("#fr-watch"); w.href = f.url; w.setAttribute("aria-label", `Watch it: ${f.t}, on Google Drive (opens in a new tab)`);   // the name starts with the words the link shows, so speaking them finds it
      clips.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; c.setAttribute("aria-current", String(k === i)); });
      films.dataset.hint = i < n - 1 ? `Next: ${F[i + 1].t}` : `${f.t} is the last one.`;
      if (SM.stop === films) SM.say();
    };
    /* the ruler, the clip names and the waveform follow the clips as laid out (short clips are stretched to stay
       tappable, so time runs a little faster through them) */
    const layout = () => {
      const W = lanes.offsetWidth;
      if (!W) return;
      seg = clips.map((c, i) => ({ x0: c.offsetLeft, x1: c.offsetLeft + c.offsetWidth, t0: starts[i], t1: starts[i] + secs[i] }));
      const xAt = (t) => { const s = seg.find((g) => t >= g.t0 && t < g.t1) || seg[n - 1]; return s.x0 + ((t - s.t0) / (s.t1 - s.t0)) * (s.x1 - s.x0); };
      // a label every five minutes, or every ten where five would crowd them
      let marks = "", last = -1e9;
      for (let m = 0; m * 60 <= total; m++) {
        const x = Math.round(xAt(m * 60));
        marks += `<i class="${m % 5 ? "" : "big"}" style="left:${x}px"></i>`;
        if (m % 5 === 0 && x - last > 64) { marks += `<b style="left:${x}px" class="${m ? (x > W - 40 ? "end" : "") : "start"}">${two(m)}:00</b>`; last = x; }
      }
      $(".ruler", fm).innerHTML = marks;
      clips.forEach((c) => c.classList.toggle("named", c.offsetWidth > SM.u() * 9));
      const svg = $(".wave", fm), H = svg.clientHeight, mid = H / 2, step = Math.max(5, Math.round(SM.u() * 0.5));
      let seed = 11, env = 0.5, d = "";
      const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      seg.forEach((g) => {
        for (let x = g.x0; x < g.x1 - 1; x += step) {
          env = Math.min(1, Math.max(0.12, env + (rnd() - 0.5) * 0.35));
          const h = Math.max(1, Math.round(mid * env * (0.7 + rnd() * 0.3))), w = Math.min(step - 1, g.x1 - x);
          d += `M${x} ${mid - h}h${w}v${2 * h}h${-w}z`;
        }
      });
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = `<path d="${d}"/>`;
    };
    const update = () => {
      const w = SM.where(films);
      if (!w.near) return;
      if (!seg.length) layout();
      if (!seg.length) return;
      const q = pg.on ? pg.q : Math.min(n - 0.0001, Math.max(0, -w.top / (STEP * w.vh)));
      const base = Math.floor(q), frac = q - base, g = seg[base];
      head.style.transform = `translate3d(${(g.x0 + frac * (g.x1 - g.x0) - 1).toFixed(1)}px, 0, 0)`;
      tc.textContent = tcs(starts[base] + frac * secs[base]);
      // the monitor: this film's frame, pushing in as it runs; near the end of its step the next one blooms in over it in
      // moonlight cells (SM.bloom), over about a fifth of a screen. Only that one steps through its stages: the rest are
      // under it or not there
      const cover = base < n - 1 ? clamp((frac - 0.6) / 0.36) : 0;
      if (ready !== base) { ready = base; frames.forEach((f, k) => SM.readyPics(f, Math.abs(k - base) < 2)); }
      frames.forEach((f, k) => {
        const c = k === base ? 1 : k === base + 1 ? cover : 0;
        SM.bloom(f, c, k !== base + 1);
        // the frame on show has a layer of its own, so its push-in is the graphics chip's work and it is not painted again
        const wc = c > 0 ? "transform" : ""; if (f._wc !== wc) f.style.willChange = f._wc = wc;
        if (c <= 0) return;
        const p = k === base ? frac : 0;
        f.style.transform = `scale(${(1.02 + p * 0.07).toFixed(4)})`;
      });
      clips.forEach((c, k) => bms[k]?.setFloor(k === base ? 1 : k === base + 1 ? cover : 0));
      if (base !== cur) caption(base);
      // the words: this film's leave letter by letter as the next frame blooms, and the next film's come in after the
      // cut, a line at a time (SM.letters, in reel.js). Quiet mode changes them at the cut
      const lv = base >= n - 1 ? 0 : clamp((frac - 0.58) / 0.34), en = base === 0 ? 1 : clamp(frac / 0.2);
      SM.letters.drive(words, 1, lv, en);
    };
    // each film's light blooms from its own point on the frame
    const AT = ["0.5 0.42", "0.32 0.38", "0.68 0.56", "0.44 0.64", "0.62 0.34"];
    frames.forEach((f, k) => (f.dataset.bloom = AT[k % AT.length]));
    // every frame starts hidden through its bloom (SM.bloom), not through the stylesheet: a shown frame takes its
    // visibility from the monitor that holds it, so a hidden rule on the frame itself would keep the monitor black
    frames.forEach((f) => SM.bloom(f, 0, true));
    SM.scrub(update);
    // stopped at a cut, or before a film's words are all there, it goes on to the film it was heading for (SM.settle)
    SM.settle(films, (dir, w) => {
      const q = -w.top / (STEP * w.vh), b = Math.floor(q), f = q - b;
      if (pg.on || q <= 0 || q >= n) return null;
      const cut = f > 0.62 && b < n - 1 ? b + 1 : f < 0.16 && b > 0 ? b : 0;   // the film that comes in at this cut
      return cut ? SM.y + w.top + (dir > 0 ? cut + 0.21 : cut - 0.42) * STEP * w.vh : null;
    });
    const jump = (k, instant) => (pg.on ? pg.go(k, instant) : SM.glide(films.getBoundingClientRect().top + scrollY + (Math.max(0, Math.min(n - 1, k)) + 0.3) * STEP * SM.vh, instant));
    (SM.rooms ||= {}).films = { jump };
    clips.forEach((c, k) => {
      c.addEventListener("click", () => jump(k));
      SM.wakeable(c, { line: `${F[k].t}, ${F[k].role}` });
    });
    $(".track", fm).addEventListener("keydown", (e) => {
      const k = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); e.stopPropagation();
      const j = Math.max(0, Math.min(n - 1, k));
      clips[j].focus({ preventScroll: true }); jump(j);
    });
    // a clip reached by Tab while the timeline is off the screen brings the room to it
    clips.forEach((c) => c.addEventListener("focus", () => { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > SM.vh) jump(+c.dataset.i, true); }));
    $(".steps .prev", fm).addEventListener("click", () => jump(cur - 1));
    $(".steps .next", fm).addEventListener("click", () => jump(cur + 1));
    keys(films, (d) => jump(cur + d));
    caption(0);
    new ResizeObserver(() => { layout(); reheight(); update(); }).observe(lanes);
  }

  /* ================================================================ IV Products: the apps themselves
     A reel, like the brands: the apps and tools come one at a time as you scroll. Each plate: what the work is and what
     I did on the left, with the case study as the way in and the live work beside it, and the real interface as large
     as the room allows on the right, in a light of the work's own colour, so the interface itself leads. A film plays
     only on the current plate, can be paused, and is a still for reduced motion. A plate without a film opens on its
     landing page recording, or else its first screen. */
  const products = $("#products");
  if (products && typeof DATA !== "undefined") {
    // shape: the frame's outline (wide or desk: a browser window, phone: a phone); film: [loop, poster, w, h], optional
    const FILMS = {
      psyclick: { shape: "wide", say: "Typing rhythm, drawn as bars. Flags for the clinician, never a diagnosis." },
      "design-research-check": { shape: "wide", say: "Real references first, then proposals, then a check of the render." },
      bloom: { shape: "phone", film: ["loops/bloom-4.mp4", "loops/bloom-4-poster.webp", 780, 1688], alt: "Bloom: a period is marked on the calendar, the phase and today's plan follow from it, and a guided workout starts and counts the rest between sets. Posy, a 3D flower, waves on Today, acts out the exercise and drinks during the rest.",
        say: "Mark a period and the workouts follow it. Guided sets, meals and progress, all offline." },
      algebrawl: { shape: "desk", film: ["loops/algebrawl.mp4", "loops/algebrawl-poster.webp", 720, 450], alt: "Algebrawl's battle: a rival is chosen, Newton steps up, and the duel plays out under a pixel-art apple tree.",
        say: "Duel Gauss, Newton or Fibonacci. Each right answer lands a hit." },
      "us-here": { shape: "phone", wait: true, say: "A photo each, every day. Theirs shows once yours is in." },
      "money-tracker": { shape: "phone", wait: true, say: "What is left in every account, kept up to date by the bank's own alerts." },
    };
    const A = DATA.products.filter((p) => FILMS[p.id]), N = A.length, stage = $(".stage", products);
    const list3 = (a) => a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a[0];
    const ext = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13"/></svg>`;
    const pauseIcon = `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2v10M10 2v10"/></svg>`, playIcon = `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2l9 5-9 5z"/></svg>`;
    let paused = false;
    /* the two longest recordings also come 720 wide, at about two thirds of the bytes, for a phone, which shows them no
       larger than a playing card */
    const hand = matchMedia("(pointer: coarse) and (max-width: 600px)");
    const LIGHT = Object.fromEntries(["psyclick-trailer-20261216", "drc-landing-20261223"].map((n) => [`loops/${n}.mp4`, `loops/${n}-720.mp4`]));
    /** the film plays on the current plate only, while its tab is the one open and it is not paused; quiet mode keeps
        the still. The landing page's recording plays only while its own tab is open */
    const seen = new IntersectionObserver((es) => { es.forEach((e) => (e.target._seen = e.isIntersecting)); play(); }, { rootMargin: "10% 0px" });
    // the films are fetched only once the room is near: until then every plate shows its still (a film is a few hundred kilobytes)
    let near = false;
    new IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; play(); }, { rootMargin: "100% 0px" }).observe(products);
    let close = false;
    // a film or a recording runs only while this room holds the middle of the window, which no two rooms can do at once,
    // so a phone never runs a video for each of two rooms, whatever order they stand in (about-proto.js does the same for Films)
    new IntersectionObserver((es) => { close = es[es.length - 1].isIntersecting && !document.hidden; play(); }, { rootMargin: "-50% 0px" }).observe(products);
    document.addEventListener("visibilitychange", () => { const r = products.getBoundingClientRect(); close = !document.hidden && r.top < innerHeight / 2 && r.bottom > innerHeight / 2; play(); });
    let resting = 0;
    const atRest = () => { clearTimeout(resting); resting = setTimeout(() => (SM.scrolling() ? atRest() : play()), 120); };
    const play = () => $$(".reel-plate", products).forEach((pl) => {
      // paged (phones too), the plates lie on top of one another, so every plate counts as seen: only the current one
      // plays. Each film a phone plays holds a decoder, and several at once are enough to close the page
      const first = $(".a-tab", pl);
      const now = pl.classList.contains("now"), on = near && (products.classList.contains("paged") ? now && pl._seen !== false : narrow.matches ? pl._seen : now), tab = pl._tab || (first && first.dataset.tab);
      /** a video holds its file only while it plays: one that stops lets it go and shows its poster again, so at most
          one keeps a media player alive (a phone closes a page that holds many) */
      const run = (v, go) => {
        if (!v) return;
        // starting a film, and letting one go, each hold the browser up for a moment (a decoder is made or put away), so
        // both wait until the page has come to rest; until then the still shows, or the film stands where it stopped
        if (SM.scrolling() && (go ? v.paused : v.getAttribute("src"))) { if (!go && !v.paused) v.pause(); atRest(); return; }
        if (go && !v.getAttribute("src")) { v.muted = true; v.src = (hand.matches && LIGHT[v.dataset.src]) || v.dataset.src; }
        if (go && v.paused) v.play().catch(() => {});
        else if (!go && v.getAttribute("src")) { v.pause(); v.removeAttribute("src"); v.load(); }
      };
      // a plate without a film has no loop to run. The loop's still is fetched, like the loop, only once the room is near
      const film = $(".a-loop", pl);
      if (film && near && !film.poster) film.poster = film.dataset.poster;
      run(film, on && close && tab === "film" && !paused && !SM.quiet());
      // the landing page's recording plays while its tab is open, and only then (it is fetched the first time it is wanted)
      const land = $(".a-land-v", pl);
      if (land && tab === "land" && !land.poster) land.poster = land.dataset.poster;   // behind a film, its still waits for its tab
      run(land, on && close && tab === "land" && !paused && !SM.quiet());
      const b = $(".a-pause", pl), what = tab === "land" ? "recording" : "film";
      if (!b) return;
      b.setAttribute("aria-pressed", String(paused));
      b.innerHTML = paused ? `${playIcon}<span>Play the ${what}</span>` : `${pauseIcon}<span>Pause the ${what}</span>`;
      // the control is for what moves; on a still screen it steps aside
      b.hidden = tab !== "film" && tab !== "land";
    });
    /* ---------- the working pieces ----------
       Parked: the plates now give their room to the app's own interface, so these are not drawn. They are kept here
       so a piece can come back; to show one, put <div class="a-try" data-try="id"> on the board and call tries[id]. */
    const peso = (v) => "₱" + Math.round(v).toLocaleString("en-PH");
    const tries = {
      /* PsyClick: type a line, see its rhythm */
      psyclick: (el) => {
        el.innerHTML = `<label class="label" for="psy-in">Try it: how has your week been, honestly?</label>
          <input id="psy-in" type="text" autocomplete="off" spellcheck="false" maxlength="90" placeholder="Type a line">
          <div class="psy-bars" aria-hidden="true"></div>
          <p class="t-read" aria-live="polite">Each key you press draws a bar for the gap before it. Long pauses show in a warmer colour.</p>`;
        const input = $("input", el), bars = $(".psy-bars", el), read = $(".t-read", el);
        let last = 0, gaps = [];
        input.addEventListener("keydown", (e) => {
          if (e.key.length !== 1 && e.key !== "Backspace") return;
          const now = performance.now(), g = last ? now - last : 0; last = now;
          if (!g) return;
          gaps.push(g); if (gaps.length > 48) gaps.shift();
          bars.innerHTML = gaps.map((v) => `<i class="${v > 700 ? "p" : ""}" style="--h:${Math.min(1, v / 900).toFixed(2)}"></i>`).join("");
          const sorted = [...gaps].sort((a, b) => a - b), mid = sorted[Math.floor(sorted.length / 2)], pauses = gaps.filter((v) => v > 700).length;
          read.textContent = `${gaps.length + 1} keys, ${pauses} ${pauses === 1 ? "pause" : "pauses"}, a typical gap of ${Math.round(mid)} ms. PsyClick would only flag this for a clinician to read.`;
        });
        input.addEventListener("input", () => { if (!input.value) { gaps = []; last = 0; bars.innerHTML = ""; } });
      },
      /* Bloom: tap the days you bleed; the phase for day 14 follows */
      bloom: (el) => {
        el.innerHTML = `<p class="label" id="bl-h">Try it: tap the days you bleed</p>
          <div class="bl-grid" role="group" aria-labelledby="bl-h">${Array.from({ length: 28 }, (_, d) => `<button type="button" aria-pressed="false" aria-label="Day ${d + 1}">${d + 1}</button>`).join("")}</div>
          <p class="t-read" aria-live="polite">Nothing logged yet. Tap day 1 to start a period.</p>`;
        const days = $$(".bl-grid button", el), read = $(".t-read", el);
        const phase = (rel, L) => (rel < L ? "menstrual" : rel < 13 ? "follicular" : rel < 16 ? "ovulation" : "luteal");
        days.forEach((b) => b.addEventListener("click", () => {
          b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
          const on = days.map((x, d) => (x.getAttribute("aria-pressed") === "true" ? d : -1)).filter((d) => d >= 0);
          if (!on.length) { read.textContent = "Nothing logged yet. Tap day 1 to start a period."; return; }
          const s = on[0], L = on.length, today = 13, rel = (today - s + 28) % 28;
          read.textContent = `A period of ${L} ${L === 1 ? "day" : "days"} from day ${s + 1}. On day 14 you would be in the ${phase(rel, L)} phase, and the next period is due around day ${((s + 28) % 28) + 1} of the next cycle.`;
        }));
      },
      /* Algebrawl: answer Newton */
      algebrawl: (el) => {
        const Q = [["3x + 5 = 20", 5, [3, 5, 6, 15]], ["2x − 7 = 9", 8, [1, 8, 9, 16]], ["x ÷ 4 + 2 = 5", 12, [3, 7, 12, 28]]];
        const TAUNT = ["Newton: even an apple falls with more purpose.", "Newton: check your working, then try me again.", "Newton: a body at rest stays at rest. Move!"];
        el.innerHTML = `<p class="label">Try it: duel Newton</p>
          <div class="al-hp" aria-hidden="true"><span>Newton</span><b><i></i></b></div>
          <p class="al-q" aria-live="polite"></p>
          <div class="al-opts" role="group" aria-label="Answers"></div>
          <p class="t-read" aria-live="polite">Solve for x. A right answer lands a hit.</p>`;
        const hp = $(".al-hp i", el), q = $(".al-q", el), opts = $(".al-opts", el), read = $(".t-read", el);
        let k = 0, life = 100, miss = 0;
        const ask = () => {
          if (life <= 0) { q.textContent = "Newton is out."; opts.innerHTML = `<button type="button" class="go">Duel again</button>`; $("button", opts).onclick = () => { life = 100; k = 0; hp.style.transform = "scaleX(1)"; read.textContent = "Solve for x. A right answer lands a hit."; ask(); }; return; }
          const [eq, , ch] = Q[k % Q.length];
          q.innerHTML = `Solve for <i>x</i>: ${eq}`;
          opts.innerHTML = ch.map((c) => `<button type="button">${c}</button>`).join("");
          $$("button", opts).forEach((b) => b.addEventListener("click", () => {
            if (+b.textContent === Q[k % Q.length][1]) {
              life = Math.max(0, life - 34); hp.style.transform = `scaleX(${life / 100})`;
              read.textContent = life ? `Hit. Newton takes 34 damage and has ${life} left.` : "Hit. Newton is out of health. You win the duel.";
              k++; ask();
            } else { read.textContent = TAUNT[miss++ % TAUNT.length]; b.disabled = true; }
          }));
        };
        ask();
      },
      /* Debt Ledger: drag the allowance and watch it split */
      "debt-ledger": (el) => {
        const KEEP = 1500, D = [["Tuition balance", 4500, "due 21 November"], ["GCash loan", 1200, "due 5 December"]];
        el.innerHTML = `<label class="label" for="dl-in">Try it: Sunday's allowance, <output id="dl-out">₱3,200</output></label>
          <input id="dl-in" type="range" min="500" max="8000" step="100" value="3200">
          <p class="dl-keep">${peso(KEEP)} kept for food and school</p>
          <ul class="dl-debts">${D.map(([nm, owe, due]) => `<li><span>${nm}, ${peso(owe)} ${due}</span><b><i></i></b><em></em></li>`).join("")}</ul>`;
        const input = $("input", el), out = $("output", el), rows = $$(".dl-debts li", el);
        const split = () => {
          const v = +input.value; let rest = Math.max(0, v - KEEP);
          out.textContent = peso(v);
          D.forEach(([, owe], i) => {
            const pay = Math.min(owe, rest); rest -= pay;
            $("i", rows[i]).style.transform = `scaleX(${(pay / owe).toFixed(3)})`;
            $("em", rows[i]).textContent = pay ? `${peso(pay)} this week` : "nothing this week";
          });
        };
        input.addEventListener("input", split); split();
      },
    };
    /* the app's own interface, in one frame: a browser window for a desktop app or a game, a phone for a phone app,
       as on the case-study page. Its tabs are the film of the app in use, the landing page (where there is a recording
       of it) and each of its screens; one shows at a time, in the same frame, and a screen opens large on a tap */
    const SMALL = new Set(["psyclick", "design-research-check"]);   // apps whose screens also come as small copies (name-sm.webp)
    const shotName = (src) => { const b = src.split("/").pop().replace(/(-\d{8})?\.webp$/, "").replace(/^(app|shot)-/, ""); return /debt/.test(b) ? "home" : b.replace(/-/g, " "); };
    const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const shotList = (p) => p.shots.map(([src, w, h]) => ({ src, w, h, alt: `${p.t}, the ${shotName(src)} screen`, cap: `${p.t}, ${shotName(src)}` }));
    /* a recording of an app's landing page, scrolled from top to bottom */
    const LAND = {
      psyclick: ["loops/psyclick-trailer-20261216.mp4", "loops/psyclick-trailer-20261216-poster.webp", 960, 600],
      "design-research-check": ["loops/drc-landing-20261223.mp4", "loops/drc-landing-20261223-poster.webp", 960, 600],
      bloom: ["loops/bloom-landing-20261223.mp4", "loops/bloom-landing-20261223-poster.webp", 780, 1688],
    };
    const viewHtml = (p, f) => {
      const land = LAND[p.id], id = `a-${p.id}`;
      // wait (FILMS): on a phone the app's screens behind the first are not fetched with the room (data-wait, fix-proto.js),
      // but once one of its tabs is opened (pick, below). The files are no wider than a phone shows them, so they are not cut down
      const wait = f.wait && SM.COLUMN.matches;
      const tabs = [...(f.film ? [["film", "Film"]] : []), ...(land ? [["land", "Landing page"]] : []), ...p.shots.map(([s], k) => [`s${k}`, title(shotName(s))])];
      // the first tab is the one open; the stage starts in its shape
      const open = tabs[0][0];
      const ar0 = f.film ? `${f.film[2]} / ${f.film[3]}` : land ? `${land[2]} / ${land[3]}` : `${p.shots[0][1]} / ${p.shots[0][2]}`;
      const tab = ([t, label], k) => `<button class="a-tab" type="button" role="tab" id="${id}-t-${t}" data-tab="${t}" aria-controls="${id}-p-${t}" aria-selected="${k === 0}" tabindex="${k === 0 ? 0 : -1}">${esc(label)}</button>`;
      // each pane carries its own shape (ar), which a browser frame takes on while that pane is open (a phone keeps its own)
      const pane = (t, inner, ar) => `<div class="a-pan" role="tabpanel" id="${id}-p-${t}" aria-labelledby="${id}-t-${t}" data-tab="${t}" data-ar="${ar}"${t === open ? "" : " hidden"}>${inner}</div>`;
      const film = f.film ? pane("film", `<div class="a-pic" data-bloom="0.5 0.5"><video class="a-loop" muted loop playsinline preload="none" data-src="${f.film[0]}" data-poster="${f.film[1]}" width="${f.film[2]}" height="${f.film[3]}" aria-label="${esc(f.alt)}"></video></div>`, `${f.film[2]} / ${f.film[3]}`) : "";
      const landP = land ? pane("land", `<video class="a-land-v" muted loop playsinline preload="none" ${f.film ? "data-poster" : "poster"}="${land[1]}" data-src="${land[0]}" width="${land[2]}" height="${land[3]}" aria-label="The ${esc(p.t)} landing page, scrolled from top to bottom"></video>`, `${land[2]} / ${land[3]}`) : "";
      const shots = p.shots.map(([s, sw, sh], k) => pane(`s${k}`, `<button class="a-shot" type="button" data-k="${k}" aria-label="Open the ${esc(shotName(s))} screen large"><img src="${SMALL.has(p.id) ? s.replace(/\.webp$/, "-sm.webp") : s}" width="${sw}" height="${sh}" alt="${esc(p.t)}, the ${esc(shotName(s))} screen" loading="lazy" decoding="async"${wait && `s${k}` !== open ? " data-wait" : ""}></button>`, `${sw} / ${sh}`)).join("");
      return `<figure class="a-film a-view">
            <div class="a-bar"><span class="a-dots" aria-hidden="true"><i></i><i></i><i></i></span><div class="a-tabs" role="tablist" aria-label="${esc(p.t)}: ${f.film ? `the film${land ? ", the landing page" : ""} and its screens` : "its landing page and screens"}">${tabs.map(tab).join("")}</div></div>
            <div class="a-stage" style="--ar: ${ar0}">${film}${landP}${shots}</div>
            <figcaption><button class="a-pause" type="button" aria-pressed="false">${pauseIcon}<span>Pause the film</span></button></figcaption>
          </figure>`;
    };
    const room = SM.reel(products, A.map((p) => {
      const f = FILMS[p.id], shape = f.shape;
      const world = SM.world(p.ground, p.ink);
      return {
        name: p.t, ground: world.ground, ink: world.ink, backdrop: p.backdrop && SM.small(p.backdrop),   // drawn on a canvas a couple of hundred cells across, never shown itself
        board: () => `<div class="r-board app ${shape}" id="app-${p.id}" style="--a-ink:${world.ink}">
          <div class="r-glow" aria-hidden="true"></div>
          <div class="pk-text">
            <h3 class="pk-name">${esc(p.t)}</h3>
            <p class="pk-meta">${esc(p.year)}</p>
            <p class="pk-tag">${esc(p.tag)}</p>
            <p class="say" id="say-${p.id}">${esc(f.say)}</p>
            <p class="a-role">${esc(p.role)}. ${esc(list3(p.stack.filter((t) => !p.role.toLowerCase().includes(t.toLowerCase()))))}.</p>
            <div class="acts">
              ${p.study ? `<a class="go" href="${p.study}">Read the case study</a>` : p.more ? `<button class="go cs" type="button" aria-expanded="false" aria-controls="say-${p.id}">Read more</button>` : ""}
              ${p.href ? `<a class="go live" href="${p.href}" target="_blank" rel="noopener">${esc(p.cta)} ${ext}<span class="vh"> (opens a new tab)</span></a>` : ""}
            </div>
            ${SM.steps("app")}
          </div>
          ${viewHtml(p, f)}
        </div>`,
        setup: (el, it, i) => {
          SM.setSteps(el, i, N);
          el._k = i;
          $(".steps .prev", el).addEventListener("click", () => room.jump(room.current - 1));
          $(".steps .next", el).addEventListener("click", () => room.jump(room.current + 1));
          $(".a-pause", el).addEventListener("click", () => { paused = !paused; play(); });
          $$(".a-shot", el).forEach((b) => b.addEventListener("click", () => SM.view(shotList(p), +b.dataset.k)));
          /* the tabs: a tap opens one; the arrow keys, Home and End move along them and open as they go */
          const tabs = $$(".a-tab", el), pans = $$(".a-pan", el), list = $(".a-tabs", el);
          el._waits = !!$("img[data-wait]", el);
          const fetchShot = (im) => { im.removeAttribute("data-wait"); im.loading = "eager"; };
          let want = 0;
          const pick = (k, focus) => {
            tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === k)); t.tabIndex = j === k ? 0 : -1; });
            want = k;
            const show = () => {
              if (want !== k) return;   // another tab was opened meanwhile
              pans.forEach((pn, j) => (pn.hidden = j !== k));
              $(".a-stage", el).style.setProperty("--ar", pans[k].dataset.ar);
            };
            // a screen that waited is fetched now, and the one before it stays up until it can be drawn, so the frame is never
            // empty. The app's other screens follow it: a reader who opens one tab mostly opens the next
            const shot = $(".a-shot img", pans[k]), rest = $$("img[data-wait]", el).filter((im) => im !== shot);
            if (shot && shot.hasAttribute("data-wait")) { shot.fetchPriority = "high"; fetchShot(shot); }
            if (el._waits && shot && !(shot.complete && shot.naturalWidth)) shot.decode().catch(() => {}).then(() => { show(); rest.forEach(fetchShot); });
            else { show(); rest.forEach(fetchShot); }
            el._tab = tabs[k].dataset.tab;
            if (focus) tabs[k].focus({ preventScroll: true });
            // the open tab is kept in view in its row (on a phone the row of tabs scrolls sideways)
            const t = tabs[k], l = t.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft, r = l + t.offsetWidth;
            if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollTo({ left: Math.max(0, l - 12), behavior: SM.quiet() ? "auto" : "smooth" });
            play();
          };
          tabs.forEach((t, k) => t.addEventListener("click", () => pick(k)));
          list.addEventListener("keydown", (e) => {
            const at = tabs.indexOf(document.activeElement);
            const k = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
            if (at < 0 || k === undefined) return;
            e.preventDefault(); e.stopPropagation();
            pick((k + tabs.length) % tabs.length, true);
          });
          seen.observe(el);
          play();
        },
      };
    }), { step: 0.9, stack: narrow, paged: true, onChange: (i) => { play(); stage.style.setProperty("--ink", SM.world(A[i].ground, A[i].ink).ink); stage.style.setProperty("--ground", SM.world(A[i].ground, A[i].ink).ground); } });
    $("#quiet")?.addEventListener("click", play);

  }
})();
