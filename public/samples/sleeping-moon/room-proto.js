/* Prototype: the room. The page opens inside a quiet study at night, a 3D room modelled and lit in Blender
   (art-src/room-blender) and rendered as engraved, dithered line art in three layers that hang in one CSS 3D
   perspective: the wall (with a real hole where the window is), the window's frame and curtains, and the furniture
   (blenderPlanes). Wide screens and phones each have their own render. The six things of the work (the cards and the
   phone on the desk, the projector on the table, the easel on the floor, the mirror on the wall, the letter on the
   sill) stand in it as pictures of their own: asleep in lilac, and woken into colour for good by the pointer or a tap.
   One story, scrubbed by the scroll:
     the camera drifts a short way toward the window and a little to the side, just enough for the near things to slide
     past the far ones and show the room's depth (the pointer moves it a touch the same way); the room says only what
     Lana does, because the moon's stop owns the name;
     the room dims and the six rise, each waking as it lifts, and fly on clean arcs to the points of the spell in front
     of the window, blurred by their own speed, each blooming with light as it arrives; the star draws itself from the
     first arrival to the last and glows;
     the moon rises in the window's empty glass as the camera pushes on; the circle flies out through the window in a
     flash of moonlight, and the camera follows it between the stone mullions, so the circle closes round the risen moon;
     it lands exactly on the moon's board's own circle, where the six dissolve into the light of its points
     as the night thins to show the board (spell-proto.js takes over from there).
   The camera follows the scroll on a spring, so it has weight but settles exactly where the scroll says, and everything
   reverses when you scroll back. Quiet mode keeps the room, which moves only as the visitor scrolls it, and stills what
   moves on its own in it (the blur and trails of the flight, the sway and drift). */
(() => {
  const { $, $$ } = SM;
  const hero = $("#moon"), board = $("#board");
  if (!hero || !board || !SM.spell) { document.documentElement.classList.remove("has-study"); $(".room-intro")?.remove(); return; }
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lin = (a, b, v) => clamp((v - a) / (b - a));
  const sm = (a, b, v) => SM.smooth(lin(a, b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const out3 = (x) => 1 - (1 - x) ** 3;
  const bell = (x) => (x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0);
  const still = () => SM.quiet();   // quiet mode stills the page: the visitor's switch, on from the start under reduced motion (moon.js)

  /* the beats, in screens of scroll through the room (the stage holds for five screens; SPAN is where the room is done
     with: on phones a little past the five, as the night opens while the stage goes on up the page with the moon's stop) */
  let SPAN = 5;
  /* paced so that each beat takes 0.8 to 1 screen of scroll once warped, as the rest of the page does: the opening, the
     six rising and flying, the star drawn, the push to the window, the landing */
  const BEAT = { cout: [4.0, 4.3], mout: [4.2, 4.5], rise: [1.2, 2.23], name: [0.8, 1.15], lift: 1.85, stagger: 0.1, fly: 0.55, draw: [2.32, 2.98], push: [2.98, 3.82], land: [3.82, 4.65] };
  let P = 2400;   // the perspective: how far the eye stands in front of the screen, in room units (a long lens, so
                    // the side walls are short and the room reads as a room, not a corridor)

  /* the pictures: [width, height] of each file */
  const IMG = { "frame-line": [2560, 1440], "frame-tall-line": [1296, 2400], window: [520, 863], "desk-line": [820, 677], "table-line": [500, 625],
    brands: [520, 336], posters: [267, 520], films: [520, 473], products: [264, 520], about: [396, 520], contact: [520, 434] };
  const SIX = ["products", "brands", "posters", "films", "about", "contact"];
  /* A phone is given the tall room's three pictures at 972 of their 1296 columns (scripts/moon/pictures.py): about
     the same to download, and 7MB each once decoded in place of 12. The room keeps the render's measures (set.res); only the files are
     smaller. magic-proto.html asks for the same files ahead */
  const PHONE = matchMedia("(pointer: coarse) and (max-width: 600px)");
  const FILE = (k) => `art/room/${k}${PHONE.matches && /-tall(-rug)?-line$/.test(k) ? "-972" : ""}.webp`;
  const SRC = (k) => (SIX.includes(k) ? `art/px/c_${k}.webp` : FILE(k));
  const DOORMAP = [4, 3, 2, 5, 0, 1];   // door k is born from the dial's place j, as in spell-proto.js
  /* what Lana does, in the room's two lines. It sleeps like everything else, in a 1-bit cut of the type (the finer of
     the two, so every word reads from the first frame), and wakes letter by letter into the smooth italic as the scroll
     carries the light along it (WAKE, in beats): a hard front with a row of loose letters just ahead of it, which have
     caught the light but not yet woken. The light has already reached its first words when the page opens, so a visitor
     who never scrolls still sees what the scroll will do */
  // no sentence about Lana here (she asked for less text, 2026-12-22): the masthead already gives her name, and the room
  // itself is the introduction. Only the cue to scroll is left under it
  const ROLE = [];
  const WAKE = [-2, -1], LOOSE = 3;

  /* two rooms: a wide one for screens and a tall one for phones. The view is a box of view.w x view.h scaled to fit the
     screen; the room is box.w wide and box.h tall with the floor at +box.h/2, its back wall at z = box.back, and its floor
     running forward to z = box.front. Pieces stand with their bottom centre at (x, by, z), or on another piece's top
     ([that piece, fraction of its height from its top]).
     The room is laid out like the spell it becomes: each of the six stands on the side of the room where its point of
     the star is, so they all rise outward and up to their points without crossing. On the left, the round table with the
     projector (Films, low left) in front and the easel (Posters, high left) further back; on the right, the desk with the
     packets (Brands, the top point) and the phone (Products, high right), and the mirror hung on the wall above it
     (About, low right); the letter rests on the window's sill (Contact, the bottom point). Every piece keeps well inside
     the walls, so no wall ever cuts one, and inside the frame for the whole of the camera's drift. */
  const SETS = {
    wide: {
      view: { w: 1440, h: 810 }, box: { w: 1400, h: 800, back: -1000, front: 600 },
      // the role sits low on the floor, under the furniture and the easel; the six sleep in finer cells, to match the
      // rendered room's own dither (cell, a share of the usual size)
      name: { top: 706, role: 28 }, cell: 0.5,
      // the room is three pictures (blenderPlanes), so the camera only drifts in, level, and the pointer slides the near
      // layer over the far one
      blender: true, res: [2560, 1440], px: 0.75, layers: "", near: -376, hole: { x0: 1108, x1: 1418, y0: 341, y1: 905 }, look: { x: 90, y: 50 },
      cams: [{ x: 0, y: 0, z: 120, pitch: 0 }, { x: 0, y: 0, z: -240, pitch: 0 }],
      ring: { x: -16, y: -94, z: -560, r: 260, out: -2200 },
      items: [
        // the window's frame and curtains: one picture, as large as the wall's, hung just in front of it
        ["window", "frame-line", 2810, 0, 790, -992],
        // where the render shows them, at their own depths (the cards, phone and projector stand on the furniture's layer)
        ["about", "about", 154, 388, -76, -982],
        ["contact", "contact", 108, -70, 214, -975],
        ["posters", "posters", 187, -240, 363, -720],
        ["films", "films", 212, -445, 82, -370],
        ["brands", "brands", 180, 339, 138, -370],
        ["products", "products", 61, 496, 138, -370],
      ],
    },
    tall: {
      // a phone's tall view is filled by a shorter lens: with the wide room's long one the room would sit small in it
      lens: 1300,
      view: { w: 720, h: 1280 }, box: { w: 900, h: 1200, back: -1000, front: 700 },
      name: { top: 150, role: 36 }, cell: 0.5,
      // its own render (a narrower room, art-src/room-blender, VARIANT tall), hung the same way as the wide one's
      blender: true, res: [1296, 2400], px: 720 / 1080, layers: "-tall", near: -470, hole: { x0: 505, x1: 790, y0: 953, y1: 1470 },
      cams: [{ x: 0, y: 0, z: 150, pitch: 0 }, { x: 0, y: 0, z: -220, pitch: 0 }],
      ring: { x: 0, y: 12, z: -560, r: 200, out: -2200 },
      // the moon's stop comes up from below on phones, under the night, and reaches the top at 5 screens, where the stage
      // lets go and goes on up the page with it. The circle and the moon land at the moon's resting place first, and the
      // night opens only once the stage and the stop move as one: so the room's moon lies on the stop's own moon and goes
      // up the page with it while the circle dissolves, and nothing ever stands still over the page as it scrolls under
      beat: { push: [2.98, 3.95], land: [3.95, 4.85], night: [5.0, 5.2], cout: [5.0, 5.16], mout: [5.04, 5.2] },
      items: [
        ["window", "frame-tall-line", 1622, 0, 1502, -992],
        ["about", "about", 141, 428, -5, -982],
        ["contact", "contact", 113, 65, 352, -975],
        ["posters", "posters", 201, -106, 508, -780],
        ["films", "films", 206, -302, 196, -464],
        ["brands", "brands", 140, 266, 256, -464],
        ["products", "products", 66, 388, 256, -464],
      ],
    },
  };

  /* ------------------------------------------------------------------ the engraved planes: few lines, drawn as SVG */
  const INK = "#b9a2ff", DIM = "#5a4a99";
  // the room's surfaces are night, not nothing: the back wall a little lighter than the side walls, the floor and the
  // ceiling darkest, so the room has volume before a single line is drawn
  const WALL = "#0d0a24", SIDE = "#08061a", FLOOR = "#060414", CEIL = "#040310";
  /* How finely the planes are drawn. Each wall, the floor and the ceiling is a 3D layer the browser keeps whole in
     memory, at the screen's pixel density: at three times density a 1700 by 1200 floor is 73MB, and with its shade and
     the other walls the room came to well over half a gigabyte, which an iPhone tab cannot hold (the tab crashed a
     couple of seconds into the scroll, when the shades joined in). So on a dense small screen each plane is laid out
     smaller (PK of its size) and scaled back up by its own 3D transform (PS): the room looks the same and its lines are
     a little softer, at about a fifth of the memory. A wide screen at ordinary density keeps them at full size. */
  let PK = 1;
  const PS = () => (PK < 1 ? ` scale(${(1 / PK).toFixed(4)})` : "");
  /** the share of its size a layer showing a picture w CSS pixels wide is laid out at, so it holds no more than the
      picture's own px pixels at the screen's density (never more than its full size) */
  const lean = (w, px) => Math.min(1, px / (w * (devicePixelRatio || 1)));
  /** the far sky (.rm-sky, room-proto.css) laid out lean too: one of the screen's own pixels to each of its picture's, and
      scaled up by that much more, so a screen at three times density keeps a sheet of 6MB for it rather than one of 58MB */
  const leanSky = () => { const w = Math.round(1600 * lean(1600, 1600)), k = 1600 / w; return k > 1 ? `width:${w}px;height:${(1000 / k).toFixed(2)}px;transform:translate3d(-800px,-500px,-3400px) scale(${(5 * k).toFixed(4)})` : ""; };
  /* Every plane is a bitmap picture, not live drawing. A 3D layer that holds drawing is redrawn by iPhone Safari at the
     size it takes on the screen, and as the camera pushes through the window the walls and the floor fill several
     screens: drawn at that size at three times density they came to well over a gigabyte, and the tab crashed just
     after the six gathered. A layer that is only a bitmap picture is handed to the graphics chip as it is and never
     redrawn, however large it grows. So each plane's lines are drawn once into a bitmap (rasterize, below) and shown
     as an <img> that carries the plane's own 3D transform, and the solid tone behind them is a plain coloured box,
     which needs no drawing at all. svg() keeps a drawing (its viewBox, size and markup) and returns its number. */
  let RAS = [];
  const svg = (w, h, body, vb) => (RAS.push([vb || `0 0 ${w} ${h}`, w, h, body]), RAS.length - 1);
  /** a plane's bitmap: an <img> of drawing k at PK of its size, with the plane's transform (scaled back up by PS) */
  const pimg = (cls, k, tf) => `<img class="${cls}" data-ras="${k}" width="${Math.round(RAS[k][1] * PK)}" height="${Math.round(RAS[k][2] * PK)}" alt="" style="transform:${tf}${PS()}">`;
  const blobs = [];
  /* The planes are drawn ahead of time (scripts/moon/planes.mjs, run by build.mjs) at the densities below, one set of
     files per room, so opening the page draws nothing: drawing them here held the main thread for most of a second on a
     phone. A phone whose density sits a little under a baked one is given that one (never more than a fifth finer); any
     other density, and any file that is missing, is drawn here as before. A file is named by a hash of what is drawn in
     it, so a changed drawing can never be served an old picture. */
  const BAKED = { tall: [0.44, 0.52, 0.7], side: [0.42, 0.56], wide: [1] };
  const bakedPK = (key, pk) => BAKED[key].find((t) => t > pk - 0.005 && t <= pk * 1.2);
  const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, "0"); };
  /** drawing k at pk of its size: the drawing's own address as an SVG, its size, and the name of its baked file */
  const drawing = (k, pk) => {
    const [vb, w, h, body] = RAS[k];
    const W = Math.max(1, Math.round(w * pk)), H = Math.max(1, Math.round(h * pk));
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${W}" height="${H}">${body}</svg>`;
    return { W, H, xml, file: `art/room/planes/${hash(xml)}.webp` };
  };
  /** draws one drawing into a bitmap and gives it to done as a canvas, or fail if it cannot be read back */
  const drawPlane = (d, done, fail) => {
    const src = new Image();
    src.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = d.W; c.height = d.H;
        c.getContext("2d").drawImage(src, 0, 0, d.W, d.H);
        done(c, src.src);
      } catch (_) { fail(src.src); }
    };
    src.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.xml);
  };
  /** gives every plane's <img> its bitmap: the baked file where there is one, otherwise drawn here; if the browser will
      not let a drawing be read back from a canvas, the <img> shows the drawing itself, which looks the same */
  const rasterize = () => {
    while (blobs.length) URL.revokeObjectURL(blobs.pop());
    const baked = BAKED[roomKey()].includes(PK);
    $$("img[data-ras]", host).forEach((im) => {
      const k = +im.dataset.ras;
      if (!RAS[k] || !RAS[k][3]) return;
      const d = drawing(k, PK);
      const live = () => drawPlane(d, (c, svgSrc) => {
        try { c.toBlob((b) => { if (!b) { im.src = svgSrc; return; } const u = URL.createObjectURL(b); blobs.push(u); im.src = u; }); } catch (_) { im.src = svgSrc; }
      }, (svgSrc) => { im.src = svgSrc; });
      if (!baked) return live();
      im.onerror = () => { im.onerror = null; live(); };
      im.src = d.file;
    });
  };
  /* scripts/moon/planes.mjs asks for the drawings of the room on screen, at every density it is baked at */
  window.__roomPlanes = () => Promise.all(BAKED[roomKey()].flatMap((pk) => RAS.map((r, k) => (r[3] ? new Promise((done, fail) => {
    const d = drawing(k, pk);
    drawPlane(d, (c) => done([d.file, c.toDataURL("image/png")]), () => fail(new Error("could not draw " + d.file)));
  }) : null)).filter(Boolean)));
  /** one rail and a crown moulding along a wall w wide and h tall, dotted like the rules of the moon's board, so the room is drawn
      in the same hand as the page it flies to */
  const rail = (w, h) => `<path d="M0 ${h * 0.74}H${w}M0 18H${w}" stroke="${DIM}" stroke-width="4" stroke-dasharray="4 12" fill="none"/>`;
  /* the window's night: stars that twinkle, thin clouds, a falling star and a haze, in a pane gw wide; and the sequence of
     random numbers it was made with, which the dust goes on with */
  const windowNight = (gw) => {
    let gs = 3, glass = "";
    const grnd = () => ((gs = (gs * 16807) % 2147483647) - 1) / 2147483646;
    // the stars twinkle in three groups, each group one layer that breathes at its own pace, rather than each star an
    // animation of its own, which the browser would have to restyle on every frame the page moves
    const tw = ["", "", ""];
    for (let i = 0; i < 26; i++) {
      const x = (8 + grnd() * 84).toFixed(1), y = (4 + grnd() * 80).toFixed(1), d = (2.5 + grnd() * 3).toFixed(1);
      const px = i === 7 || i === 18 ? " rm-px" : "", gold = grnd() < 0.2 ? " rm-gold" : "";
      grnd(); grnd();   // the twinkle's pace and phase, once per star: kept so the clouds after keep their places
      tw[i % 3] += `<i class="rm-st${px}${gold}" style="left:${x}%;top:${y}%;--d:${d}px"></i>`;
    }
    glass += tw.map((g, k) => `<span class="rm-tw rm-tw-${k}">${g}</span>`).join("");
    glass += [[18, 46, 0.62], [42, 61, 0.8], [66, 38, 0.5]].map(([top, dur, sc], k) =>
      `<b class="rm-cloud" style="top:${top}%;--cw:${(gw * sc).toFixed(0)}px;--gw:${gw.toFixed(0)}px;--t:${dur}s;--w:${(-dur * (0.2 + k * 0.3)).toFixed(1)}s"></b>`).join("");
    glass += `<b class="rm-fall"></b><b class="rm-haze"></b>`;
    return { glass, grnd };
  };
  /* the wide room is rendered in Blender (art-src/room-blender) as three flat layers hung in the room's own perspective:
     the wall, with a real hole where the window is (the moon and the window's night show through it); the window's frame
     and curtains, which fade as the camera comes close; and the furniture, nearer the eye. Sized so that at the first view
     one rendered pixel is px of the view's, and the six stand where the render shows their places. Each render has a
     margin round the view's own frame, so the room still fills a screen whose shape the view does not */
  const blenderPlanes = (set) => {
    RAS = [];
    const c0 = set.cams[0], [RW, RH] = set.res, K = set.px, back = set.box.back;
    const s = (z) => (K * (P - (z - c0.z))) / P;
    const sw = s(back), { x0, x1, y0, y1 } = set.hole;
    const gx = (x0 - RW / 2) * sw + c0.x, gy = (y0 - RH / 2) * sw + c0.y, gw = (x1 - x0) * sw, gh = (y1 - y0) * sw;
    const { glass } = windowNight(gw);
    const pane = `<div class="rm-glass" style="width:${gw.toFixed(0)}px;height:${gh.toFixed(0)}px;transform:translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,${back - 2}px)">${glass}</div>`;
    /* Each layer is laid out no larger than its render's own pixels at the screen's density (lean) and scaled back up by
       its own transform from its top left corner, as the drawn planes are (PK). Laid out at its size in the room, the
       tall room's wall, its shade (a mask as big as the wall) and the window's frame were each bigger than their render
       by half again in each direction: at three times density each layer that has to be painted, the shade's mask and
       the frame's box, came to some 175MB, more than the render itself could ever show */
    const place2 = (z) => {
      const k = s(z), w = RW * k, h = RH * k, q = lean(w, RW), lw = w * q, lh = h * q;
      return { w, h, lw, lh, tf: `translate3d(${(c0.x - w / 2).toFixed(1)}px,${(c0.y - h / 2).toFixed(1)}px,${z}px)${q < 1 ? ` scale(${(1 / q).toFixed(4)})` : ""}` };
    };
    const wall = place2(back), furn = place2(set.near);
    const src = (n) => FILE(`${n}${set.layers}${n === "far" ? "-rug" : ""}-line`);
    const mask = `-webkit-mask:url(${src("far")}) 0 0/100% 100% no-repeat;mask:url(${src("far")}) 0 0/100% 100% no-repeat`;
    return pane +
      `<img class="rm-pl rm-bb" src="${src("far")}" width="${RW}" height="${RH}" alt="" decoding="async" style="width:${wall.lw.toFixed(1)}px;height:${wall.lh.toFixed(1)}px;transform-origin:0 0;transform:${wall.tf}">` +
      `<i class="rm-shade rm-bb" style="width:${wall.lw.toFixed(1)}px;height:${wall.lh.toFixed(1)}px;transform-origin:0 0;transform:${place2(back + 1).tf};${mask}"></i>` +
      `<img class="rm-leaf rm-bb" src="${src("near")}" width="${RW}" height="${RH}" alt="" decoding="async" style="width:${furn.lw.toFixed(1)}px;height:${furn.lh.toFixed(1)}px;transform-origin:0 0;transform:${furn.tf}">` +
      `<i class="rm-beam"></i>`;
  };
  const planes = (set) => {
    RAS = [];
    const { w, h, back, front } = set.box, d = front - back, win = set.items.find((i) => i[0] === "window");
    const ww = win[2], wh = (ww * IMG.window[1]) / IMG.window[0], wx = win[3] + w / 2, wTop = win[4] - wh + h / 2;
    // the hole the window fills: a pointed arch a little inside its stone frame, so the frame always hides its edge and
    // what flies out through the glass is never cut by a square corner
    const hx0 = wx - ww * 0.34, hx1 = wx + ww * 0.34, hy1 = wTop + wh * 0.87, ys = wTop + wh * 0.36, ya = wTop + wh * 0.08;
    const ya2 = ys - (ys - ya) * 0.55;
    const hole = `M${hx0} ${hy1}V${ys}Q${hx0} ${ya2} ${wx} ${ya}Q${hx1} ${ya2} ${hx1} ${ys}V${hy1}z`;
    const edge = (p) => `<path d="${p}" stroke="${INK}" stroke-width="3" fill="none"/>`;
    // the back wall's black is a plane of its own that never dims with the room's lines: the moon rising behind it must
    // only ever be seen through the window's glass
    const backFill = svg(w, h, `<path fill-rule="evenodd" fill="${WALL}" d="M0 0H${w}V${h}H0z ${hole}"/>`);
    // panels under the rail (none behind the window), and curtains hung from a rod above it, tied back at the sill
    const wx0 = wx - ww * 0.62, wx1 = wx + ww * 0.62, rodY = wTop - 34, sill = wTop + wh * 0.9;
    let panels = "";
    for (let x = 40; x + 150 <= w - 40; x += 190) {
      if (x + 150 > wx0 - 20 && x < wx1 + 20) continue;
      panels += `<rect x="${x}" y="${h * 0.74 + 30}" width="150" height="${h * 0.26 - 64}" rx="6"/>`;
    }
    const drape = (s) => {
      const x0 = wx + s * ww * 0.7, xr = wx + s * ww * 0.36, xt = wx + s * ww * 0.62, tie = sill - 40;
      const out = `M${x0} ${rodY}C${x0 + s * 30} ${rodY + 200} ${xr} ${tie - 120} ${xr + s * 18} ${tie}C${xr + s * 40} ${tie + 70} ${x0 - s * 10} ${tie + 160} ${x0 + s * 30} ${h * 0.97}`;
      const back = `M${x0 + s * 70} ${rodY}V${h * 0.97}`;
      const folds = [0.25, 0.5, 0.75].map((f) => { const xf = x0 + s * 70 * f; return `M${xf} ${rodY + 10}C${xf - s * 10} ${tie - 60} ${xr + s * (20 + 40 * f)} ${tie} ${xf + s * 20} ${h * 0.95}`; }).join("");
      return { line: out + back, folds, tieback: `M${xr + s * 6} ${tie - 6}q${s * 28} 10 ${s * 54} 0` };
    };
    const L = drape(-1), R = drape(1);
    // the rod stays on the wall; each curtain hangs from it on a plane of its own, which sways a little in the night air
    // (room-proto.css), pivoting where it meets the rod
    const curtains = `<path d="M${wx0 - 60} ${rodY}H${wx1 + 60}" stroke="${INK}" stroke-width="5"/>` +
      `<circle cx="${wx0 - 66}" cy="${rodY}" r="9" fill="${INK}"/><circle cx="${wx1 + 66}" cy="${rodY}" r="9" fill="${INK}"/>`;
    const hang = (c, sgn) => {
      const x0 = sgn < 0 ? wx - ww * 0.7 - 110 : wx + ww * 0.24, bw = ww * 0.46 + 110, bh = h - rodY + 4;
      const body = `<path d="${c.line}" stroke="${INK}" stroke-width="3" fill="none"/><path d="${c.folds}" stroke="${DIM}" stroke-width="3" stroke-dasharray="4 10" fill="none"/>` +
        `<path d="${c.tieback}" stroke="${INK}" stroke-width="4" fill="none"/>`;
      const pivot = sgn < 0 ? bw - 40 : 40;
      const k = svg(bw, bh, body, `${x0.toFixed(1)} ${rodY} ${bw.toFixed(1)} ${bh}`);
      return `<div class="rm-hang" style="transform:translate3d(${(x0 - w / 2).toFixed(1)}px,${(rodY - h / 2).toFixed(1)}px,${back + 1}px)${PS()}">` +
        `<img class="rm-pl rm-lines rm-drape${sgn < 0 ? "" : " rm-drape-r"}" data-ras="${k}" width="${Math.round(bw * PK)}" height="${Math.round(bh * PK)}" alt="" style="transform-origin:${(pivot * PK).toFixed(0)}px 0"></div>`;
    };
    // the window's night: a pane just behind the glass with its own sky, so the window is never a dead black hole.
    // Stars twinkle, thin clouds drift across, now and then a star falls, and a haze of moonlight breathes low in the
    // glass. Two of the stars keep the board's bitmap, as tiny square crosses. All of it fades as the moon rises.
    // the pane is exactly the hole's box and sits just behind the wall, so the window's stone frame, drawn in front,
    // covers everything of it but the glass
    const gw = hx1 - hx0, gh = hy1 - ya, gx = hx0, gy = ya;
    const { glass, grnd } = windowNight(gw);
    const pane = `<div class="rm-glass" style="width:${gw.toFixed(0)}px;height:${gh.toFixed(0)}px;transform:translate3d(${(gx - w / 2).toFixed(1)}px,${(gy - h / 2).toFixed(1)}px,${back - 2}px)">${glass}</div>`;
    // motes of dust drifting slowly in the light from the window, between it and the eye
    let dust = "";
    for (let i = 0; i < 16; i++) {
      dust += `<i style="left:${(grnd() * 100).toFixed(1)}%;top:${(20 + grnd() * 75).toFixed(1)}%;--d:${(2.5 + grnd() * 2.5).toFixed(1)}px;--t:${(11 + grnd() * 9).toFixed(1)}s;--w:${(-grnd() * 20).toFixed(1)}s;--x:${((grnd() - 0.5) * 60).toFixed(0)}px"></i>`;
    }
    const motes = `<div class="rm-dust" style="width:${(ww * 1.5).toFixed(0)}px;height:${(h * 0.75).toFixed(0)}px;transform:translate3d(${(wx - ww * 0.75 - w / 2).toFixed(1)}px,${(-h * 0.3).toFixed(1)}px,${back + 380}px)">${dust}</div>`;
    // no stars on the wall itself: the night is only ever seen through the window's glass
    const backWall = svg(w, h, rail(w, h) + `<g stroke="${DIM}" stroke-width="3" stroke-dasharray="4 10" fill="none">${panels}</g>` + curtains + `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" stroke="${INK}" stroke-width="3" fill="none"/>`);
    const side = svg(d, h, `${rail(d, h)}${edge(`M${d - 1.5} 0V${h}`)}`);
    // the floor: a few boards running away toward the window
    // the boards are laid across the room, parallel to the back wall, so the floor recedes in steps instead of running
    // to one vanishing point down the middle
    let boards = ""; for (let y = 120; y < d; y += 120) boards += `M0 ${y}H${w}`;
    // a round rug before the window, ringed and fringed in the board's dotted hand
    const ry = front - (back + 520), rug = `<g fill="none"><ellipse cx="${w / 2}" cy="${ry}" rx="430" ry="250" fill="${FLOOR}" stroke="${INK}" stroke-width="3"/>` +
      `<ellipse cx="${w / 2}" cy="${ry}" rx="380" ry="205" stroke="${DIM}" stroke-width="3" stroke-dasharray="4 10"/>` +
      `<ellipse cx="${w / 2}" cy="${ry}" rx="452" ry="272" stroke="${DIM}" stroke-width="6" stroke-dasharray="2 9"/></g>`;
    const floor = svg(w, d, `<path d="${boards}" stroke="${DIM}" stroke-width="4" stroke-dasharray="4 12" fill="none"/>${rug}${edge(`M0 ${d - 1.5}H${w}`)}`);
    const ceil = svg(w, d, "");
    // a plane with a tone of its own dims its lines under a shade of that same tone (a layer whose opacity alone changes,
    // so dimming never repaints the drawing); the back wall's lines have no fill of their own and simply fade
    // (now: the tone is a plain coloured box, and the lines a bitmap a hair in front of it, toward the inside of the room
    // (dz), which dim by fading; a plain box is drawn by the graphics chip and costs no memory however large it grows)
    const at = (tf, k, tone, dz = 0) => (tone ? `<i class="rm-pl rm-fill" style="width:${RAS[k][1]}px;height:${RAS[k][2]}px;background:${tone};transform:${tf}"></i>` : "") +
      (RAS[k][3] ? pimg("rm-pl rm-lines", k, `${tf} translateZ(${dz}px)`) : "");
    // the floor and the ceiling are laid down from the front edge backwards; the side walls stand from the front edge back
    return pane + pimg("rm-pl rm-mask", backFill, `translate3d(${-w / 2}px,${-h / 2}px,${back - 1}px)`) +
      at(`translate3d(${-w / 2}px,${-h / 2}px,${back}px)`, backWall) + hang(L, -1) + hang(R, 1) + motes +
      // (each toned plane's lines sit 2px toward the inside: up from the floor, right of the left wall, left of the right)
      at(`translate3d(${-w / 2}px,${h / 2}px,${front}px) rotateX(-90deg)`, floor, FLOOR, -2) +
      pimg("rm-beam", svg(w, d,
        `<defs><linearGradient id="rmb" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9ccff" stop-opacity="0.34"/><stop offset="1" stop-color="#b9a2ff" stop-opacity="0"/></linearGradient></defs>` +
        `<path d="M${wx - ww * 0.3} ${d}L${wx + ww * 0.3} ${d}L${wx + ww * 0.95} ${d - 1250}L${wx - ww * 0.95} ${d - 1250}z" fill="url(#rmb)"/>`), `translate3d(${-w / 2}px,${h / 2 - 1}px,${front}px) rotateX(-90deg)`) +
      at(`translate3d(${-w / 2}px,${-h / 2}px,${front}px) rotateX(-90deg)`, ceil, CEIL) +
      at(`translate3d(${-w / 2}px,${-h / 2}px,${front}px) rotateY(90deg)`, side, SIDE, 2) +
      at(`translate3d(${w / 2}px,${-h / 2}px,${front}px) rotateY(90deg)`, side, SIDE, -2);
  };

  /* ------------------------------------------------------------------ building the room */
  root.classList.add("has-study");
  // the page holds the room's place from its first paint (magic-proto.html), so building it here shifts nothing
  let sec = $(".room-intro");
  if (!sec) { sec = document.createElement("section"); sec.className = "room-intro"; sec.setAttribute("aria-label", "Intro"); ($(".cast-ph") || hero).before(sec); }
  const host = document.createElement("div"); host.className = "rm-stage";
  sec.append(host);

  const N = 300, RC = 100;
  const awake = new Set();
  let glassEl = null, beam, set, B = BEAT, sky, moon, skip, view, world, words, night, circle, flash, vig, blooms = [], cctx, els = {}, pos = {}, pics = [], built = "", lastSpell = -1;
  // the role's letters, and how far along them the light has come
  let roleCh = [], roleN = -1;
  // what dims with the room, each written on its own element (op, below) rather than through custom properties on the
  // world, which every one of its few hundred nodes would inherit and so be restyled for at every step of the scroll
  let fades = { near: [], lines: [], shades: [], room: [] };
  /* the echoes that trail each of the six as it flies: four fading copies of it a little further back along its path.
     They are drawn together on one flat canvas over the room, each at the place and size the camera sees that point of
     the path at (echoAt), instead of as two dozen pictures in the 3D world that the browser would restyle, sort and
     composite every frame. They are nearer the eye than the thing they trail, so over it is where the room had them. */
  let echo = null, echoG = null, echoW = 0, echoH = 0, echoK = 1, echoOn = false;
  const ECHO = [0.5, 0.32, 0.19, 0.09];
  /* the circle's motion blur: a softened copy of the finished drawing, made once (soften), which the frame fades in over
     the sharp one in step with the speed, instead of a blur filter on the moving circle, which the browser would have
     to work out again every frame */
  let soft = null, sharp = null, softFor = -1;
  const build = () => {
    const key = roomKey();
    if (built === key) return;
    // a phone on its side keeps the phone's page (the moon's stop in one column, so the phone's beats and landing), but
    // its screen is wide, so it is given the wide room, which fills it, rather than the tall one standing small in the middle
    const kind = key.replace("-lite", ""), light = kind !== key, name = kind === "side" ? "wide" : kind;
    built = key; set = SETS[name]; B = { ...BEAT, ...(kind === "wide" ? {} : SETS.tall.beat) }; P = set.lens || 2400; LOOK = set.look || { x: 36, y: 16 };
    SPAN = kind === "wide" ? 5 : 5.22;
    stageSize();
    const { w: vw, h: vh } = set.view, r = set.ring;
    // the planes' drawing density (PK, above): about 2.4 device pixels for each pixel the view shows at rest, never more
    // than full size and never under a third
    PK = Math.round(Math.min(1, Math.max(0.33, (Math.min(SW / vw, SH / vh) * 2.4) / (devicePixelRatio || 1))) * 100) / 100;
    PK = bakedPK(kind, PK) || PK;
    pos = {};
    for (const [id, art, w, x, by, z] of set.items) {
      const h = (w * IMG[art][1]) / IMG[art][0];
      const bottom = Array.isArray(by) ? pos[by[0]].top + pos[by[0]].h * by[1] : by;
      pos[id] = { x, top: bottom - h, w, h, z, cy: bottom - h / 2, on: Array.isArray(by) ? by[0] : null };
    }
    // the six are held until the room itself has come (data-hold, moon.js): the page opens without waiting for them
    const img = (art) => `<img class="full" ${SIX.includes(art) ? `data-hold="${SRC(art)}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${IMG[art][0]}' height='${IMG[art][1]}'/%3E"` : `src="${SRC(art)}"`} width="${IMG[art][0]}" height="${IMG[art][1]}" alt="">`;
    if (light) return buildLite(name, img);
    const piece = ([id, art, w]) => {
      const six = SIX.includes(id), line = art.endsWith("-line");
      // the desk is drawn as it is seen standing to the right of the eye, its left end showing; on the left of a room it
      // would be turned to face the other way
      const inner = line ? (id === "desk" && pos[id].x < 0 ? img(art).replace("<img ", '<img style="transform:scaleX(-1)" ') : img(art)) : `<span class="pic" data-kind="paint" data-enter="manual" data-still${six ? "" : ' data-lift="0.3"'}>${img(art)}</span>`;
      const nm = six ? `<span class="rm-nm">${id[0].toUpperCase() + id.slice(1)}</span>` : "";
      // a drawn item bigger on the page than its picture's own pixels (the window's frame) is laid out lean, as the planes are
      const q = !six && line ? lean(w, IMG[art][0]) : 1;
      pos[id].q = q;
      return `<div class="rm-it ${six ? "rm-six" : "rm-leaf rm-furn"}" data-id="${id}" style="width:${(w * q).toFixed(1)}px;height:${(pos[id].h * q).toFixed(1)}px">${inner}${nm}</div>`;
    };
    const bs = r.r * 0.8;
    host.innerHTML = `<div class="rm-view" aria-hidden="true" style="width:${vw}px;height:${vh}px;perspective:${P}px">
        <div class="rm-world">
          <img class="rm-sky" src="art/room/sky-stars.webp" width="1600" height="1000" alt="" fetchpriority="high" style="${leanSky()}">
          <div class="rm-moon"><span class="pic moon" data-kind="moon" data-enter="manual" data-still><img class="full" src="art/moon-asleep.webp" width="640" height="640" alt="" fetchpriority="low"></span></div>
          ${set.blender ? blenderPlanes(set) : planes(set)}
          ${set.items.map(piece).join("")}
          <div class="rm-circle" style="width:${r.r * 3}px;height:${r.r * 3}px">
            <canvas class="rm-sharp"></canvas><canvas class="rm-soft"></canvas>
            ${SIX.map((_, k) => { const a = (DOORMAP[k] * Math.PI) / 3 + 0.5, x = r.r * 1.5 + Math.cos(a) * r.r * 0.84, y = r.r * 1.5 + Math.sin(a) * r.r * 0.84; return `<i class="rm-bloom" style="left:${(x - bs / 2).toFixed(1)}px;top:${(y - bs / 2).toFixed(1)}px;width:${bs}px;height:${bs}px"></i>`; }).join("")}
          </div>
        </div>
        <div class="rm-words" style="top:${set.name.top}px"><p class="rm-role" style="font-size:${set.name.role}px">${ROLE.map((l) => `<span class="rm-l">${l.split(" ").map((w) => `<span class="rm-w">${[...w].map((c) => `<span class="rm-c" data-c="${c}">${c}</span>`).join("")}</span>`).join(" ")}</span>`).join(" ")}</p><span class="rm-hint">Scroll</span><span class="pl-cue rm-cue"><i></i></span></div>
      </div>
      <canvas class="rm-echo" aria-hidden="true"></canvas>
      <i class="rm-vig" aria-hidden="true"></i><i class="rm-flash" aria-hidden="true"></i>
      <div class="rm-night" aria-hidden="true"></div>
      <div class="rm-ways"><a class="go rm-all" href="/works">Full portfolio</a><a class="go rm-skip" href="#moon">Skip the intro</a></div>`;
    beam = $(".rm-beam", host);
    view = $(".rm-view", host); world = $(".rm-world", host); words = $(".rm-words", host); night = $(".rm-night", host);
    circle = $(".rm-circle", host); flash = $(".rm-flash", host); vig = $(".rm-vig", host);
    sky = $(".rm-sky", host); moon = $(".rm-moon", host); skip = $(".rm-ways", host); blooms = $$(".rm-bloom", host);
    /* on a phone the circle's canvas is held to four pixels a cell: at the screen's full resolution it came to 1575px
       square (9.9MB, and its blurred copy 2.5MB more). At four a cell it is 1200px square, one canvas pixel to each of
       the screen's where the circle is seen whole (about 400px wide at three to one); two a cell (600px) blurred the
       phases' square cells and the thin rings */
    sharp = $(".rm-sharp", circle); soft = $(".rm-soft", circle); cctx = SM.spell.hires(sharp, N, N, 3.5, SM.COLUMN.matches ? 4 : Infinity); lastSpell = -1; softFor = -1;
    echo = $(".rm-echo", host); echoG = SM.pen(echo); echoOn = false;
    glassEl = $(".rm-glass", host);
    roleCh = $$(".rm-c", host); roleN = -1;
    els = {}; $$(".rm-it", host).forEach((el) => (els[el.dataset.id] = el));
    // the planes: plain black ones go only as the eye reaches the back wall; drawn lines also dim with the room; a toned
    // plane keeps its black and dims its lines under a shade; the furniture and the dust dim with the room
    const pl = $$(".rm-pl", host);
    fades = {
      near: pl.filter((el) => !el.classList.contains("rm-lines")),
      lines: pl.filter((el) => el.classList.contains("rm-lines")),
      shades: $$(".rm-shade", host),
      room: [...$$(".rm-leaf", host).filter((el) => el.dataset.id !== "window"), $(".rm-dust", host)].filter(Boolean),
    };
    // (the star sky is a picture drawn once ahead of time, art/room/sky-stars.webp, 380 stars from a fixed seed, as it was drawn
    // here: drawing and encoding it held up the room, and the page's largest picture, by a long moment on a phone)
    rasterize();
    for (const [id] of set.items) if (!SIX.includes(id)) place(els[id], pos[id], 0);
    pics = SM.pictures(host);
    // under the loading veil a drawing is simply there; one that is ready only after the page has opened draws itself in
    pics.forEach((b) => b.load().then(() => (document.documentElement.classList.contains("loading") ? b.setShow(1) : b.to("show", 1, 420))).catch(() => {}));
    awake.forEach((id) => SM.bitmap(els[id])?.wakeUp(0));
    SIX.forEach((id) => {
      els[id].addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") wake(id); });
      const el = els[id];
      el.addEventListener("pointerdown", () => {
        wake(id);
        // a tap shows the room's name for a moment, as pointing at it does (on this element: the room may be built
        // again before the name goes, and els then holds the new one)
        el.classList.add("named"); clearTimeout(el._nt); el._nt = setTimeout(() => el.classList.remove("named"), 1800);
      });
    });
    fit();
  };
  const flat = () => root.classList.contains("flat");   // the lighter page's room (buildLite)
  const roomKey = () => (!SM.COLUMN.matches ? "wide" : SM.vw > SM.vh ? "side" : "tall") + (flat() ? "-lite" : "");
  /** a standing picture at its place in the room, turned to face the camera */
  // (an item laid out lean, q, is scaled back up about the foot of its middle, its transform origin, so its foot stays put)
  const place = (el, p, yaw) => {
    const q = p.q || 1, w = p.w * q, h = p.h * q;
    el.style.transform = `translate3d(${(p.x - w / 2).toFixed(1)}px,${(p.top + p.h - h).toFixed(1)}px,${p.z}px) rotateY(${yaw.toFixed(2)}deg)${q < 1 ? ` scale(${(1 / q).toFixed(4)})` : ""}`;
  };
  /* the night beyond the window, a far plane of sparse stars kept as single pixels, the room's one wide bitmap, is the
     picture art/room/sky-stars.webp (.rm-sky, in build): drawn at one pixel a cell and stretched five times by CSS
     (room-proto.css), unsmoothed */

  /* ------------------------------------------------------------------ fitting the view to the screen; one size of cell */
  let kv = 1;
  /* the stage's own size, and the screen the scroll through the room is counted in. On phones the stage is as tall as
     the screen with the browser's bars tucked away (100lvh, room-proto.css), so it always covers the whole screen, while
     the scroll is counted in the screen with the bars out (svh), which never changes as the bars come and go: so the
     beats fall at the same places of the page whatever the bars do, and the moon's stop reaches the top exactly at five */
  let SW = 0, SH = 0, UNIT = 0;
  const stageSize = () => {
    SW = host.clientWidth || SM.vw; SH = host.clientHeight || SM.vh;
    UNIT = (sec.offsetHeight - host.offsetHeight) / 5 || SM.vh;
  };
  const fit = () => {
    if (lt) return fitLite();
    const { w: vw, h: vh } = set.view;
    stageSize();
    kv = Math.min(SW / vw, SH / vh);
    view.style.transform = `translate(-50%,-50%) scale(${kv.toFixed(4)})`;
    // every bitmap's cells come out one size on screen, as coarse as the board's at the nearest the camera brings it
    const U = SM.u();
    for (const [id, art, w] of set.items) {
      if (art.endsWith("-line")) continue;
      const sc = Math.max(...set.cams.map((c) => P / (P - Math.min(-120, pos[id].z - c.z)))), base = w > U * 22 ? 0.28 : 0.14;
      $(".pic", els[id]).dataset.cell = ((0.26 * (set.cell || 1)) / (kv * sc * base)).toFixed(3);
    }
    // the role reads at 17px or more however small the room is drawn (a phone on its side draws it at half size)
    const role = $(".rm-role", host);
    if (role) role.style.fontSize = Math.max(set.name.role, 17 / kv).toFixed(1) + "px";
    // the names under the six read at 17px or more from the opening view
    for (const id of SIX) {
      const sc0 = P / (P - (pos[id].z - set.cams[0].z));
      $(".rm-nm", els[id]).style.fontSize = (17 / (kv * sc0)).toFixed(1) + "px";
    }
    // the moon in the window is the board's own moon, seen from far off: its size and its cells are fitted so that it
    // lands exactly on the board's moon, one cell for one cell
    const L = land();
    moon.style.width = moon.style.height = L.d.toFixed(1) + "px";
    $(".pic", moon).dataset.cell = ((+$("#moonpic").dataset.cell || 1) / (kv * L.sc)).toFixed(3);
    pics.forEach((b) => b.imgs && b.build());
    lastSpell = -1; softFor = -1;
    // the echoes' canvas covers the stage, at no more than one and a half of the screen's pixels to each of its own
    echoW = host.clientWidth; echoH = host.clientHeight; echoK = Math.min(1.5, devicePixelRatio || 1);
    echo.width = Math.round(echoW * echoK); echo.height = Math.round(echoH * echoK);
    echoOn = true; clearEcho();
    // the six keep clear of the frame's sides, and of the masthead and the foot, which lie over the stage
    const band = Math.max(4.2 * U, 48);
    edge = { x: 12, t: band * 1.1, b: SM.COLUMN.matches ? 16 : band };
    // the role's two lines keep clear of the foot, which lies over the stage, however the screen's shape fits the view
    // (the scroll cue under them may run on under the foot)
    words.style.top = Math.min(set.name.top, set.view.h / 2 + (SH / 2 - edge.b - 12) / kv - (role ? role.offsetHeight : 0)).toFixed(1) + "px";
  };

  /* ------------------------------------------------------------------ waking: by the pointer or a tap, or as it lifts */
  const wake = (id) => { if (awake.has(id)) return; awake.add(id); SM.bitmap(els[id])?.wakeUp(320); };

  /* ------------------------------------------------------------------ the camera: one dolly from the room through the window
     The camera moves on one continuous path with no stops: it eases in, drifts slowly toward the window on a single
     shallow arc while the six gather and the star is drawn, then gathers speed through the glass and eases into the
     landing. Its depth is planned in the logarithm of its distance to the far plane where the circle lands, so things
     grow on screen at a steady rate rather than slowly and then all at once, and the speed never jumps: the drift's
     pace flows straight into the push. Sideways and up and down it follows the depth, so it travels in a clean line. */
  let dollyKey = "", dollyL = null;
  /** the eye's log distance to the far plane, over the scroll: L0 at the start, Ld where the push begins, L1 landed */
  const dolly = (L0, Ld, L1) => {
    const P0 = B.push[0], P1 = B.push[1], N = 600, dp = P1 / N;
    const rate = (x) => sm(0, 0.7, x) * (1 - sm(P1 - 0.55, P1, x)), boost = (x) => sm(P0 - 0.15, P0 + 0.55, x);
    const ca = new Float64Array(N + 1), cb = new Float64Array(N + 1);
    for (let i = 1; i <= N; i++) {
      const x0 = (i - 1) * dp, x1 = i * dp, r0 = rate(x0), r1 = rate(x1);
      ca[i] = ca[i - 1] + ((r0 + r1) / 2) * dp; cb[i] = cb[i - 1] + ((r0 * boost(x0) + r1 * boost(x1)) / 2) * dp;
    }
    // the drift's pace c and the push's extra K are solved so the dolly reaches Ld exactly at P0 and L1 exactly at P1
    const i0 = Math.round(P0 / dp), dd = Ld - L0, dt = L1 - L0;
    const K = Math.max(0, (dt * ca[i0] - dd * ca[N]) / (dd * cb[N] - dt * cb[i0])), c = dt / (ca[N] + K * cb[N]);
    return (p) => {
      if (p <= 0) return L0;
      if (p >= P1) return L1;
      const x = p / dp, i = Math.floor(x), t = x - i;
      return L0 + c * ((ca[i] + K * cb[i]) * (1 - t) + (ca[i + 1] + K * cb[i + 1]) * t);
    };
  };
  const camAt = (p) => {
    const [c0, c1] = set.cams, r = set.ring, P0 = B.push[0];
    const e = endCam(target()), L0 = Math.log(P - r.out + c0.z), key = `${P}|${B.push}|${e.z.toFixed(1)}`;
    if (key !== dollyKey) { dollyKey = key; dollyL = dolly(L0, Math.log(P - r.out + c1.z), Math.log(P - r.out + e.z)); }
    const L = dollyL(p), z = Math.exp(L) - P + r.out;
    // the drift: one short straight step in and to the side. The camera never turns, so nothing in the room has to be
    // turned again to face it as it goes
    const su = SM.smooth(clamp(p / P0));
    const d = { x: mix(c0.x, c1.x, su), y: mix(c0.y, c1.y, su), pitch: mix(c0.pitch, c1.pitch, su) };
    if (p <= P0) return { ...d, z };
    // the push: lined up on the landing in step with the depth, so it flies straight rather than drifting sideways
    const Ld = Math.log(P - r.out + c1.z), Lend = Math.log(P - r.out + e.z), g = SM.smooth(clamp((L - Ld) / (Lend - Ld)));
    return { x: mix(d.x, e.x, g), y: mix(d.y, e.y, g), z, pitch: d.pitch * (1 - g) };
  };
  /* within one frame of the camera, each of the few things it measures is measured once, before anything is written,
     so the page is laid out at most once a frame for it; outside the frame (a resize, a first fit) they are measured
     fresh */
  /* what the camera aims at moves only with the scroll, a resize or a change of the page's size, so the measures are
     kept until one of those changes (the room's own idle motion does not move them) */
  let inFrame = false, memoAt = "";
  const memoKey = () => `${SM.y}|${SM.placedGen}|${SM.vw}|${SM.vh}`;
  const memo = new Map();
  // while the page moves, the measures are taken in the page's own read pass (SM.measure), before anything is written
  const premeasure = () => { const m = $("#moonpic"); rectNow(board); rectNow(hero); if (m) { rectNow(m); moonTy(m); moonW(m); } };
  const rectNow = (el) => {
    if (!inFrame) return el.getBoundingClientRect();
    let r = memo.get(el);
    if (!r) { r = el.getBoundingClientRect(); memo.set(el, r); }
    return r;
  };
  const moonW = (m) => {
    if (!inFrame) return m.offsetWidth;
    if (!memo.has("w")) memo.set("w", m.offsetWidth);
    return memo.get("w");
  };
  const moonTy = (m) => {
    const read = () => new DOMMatrixReadOnly(getComputedStyle(m).transform).m42 || 0;
    if (!inFrame) return read();
    if (!memo.has("ty")) memo.set("ty", read());
    return memo.get("ty");
  };
  // where the board's circle is on screen
  const target = () => {
    const U = SM.u();
    // on wide screens: where the board's circle will rest once the moon's stop is pinned, not where it is while it is
    // still coming up under the room, so the camera flies one straight line to it instead of rising and sinking with it
    if (!SM.COLUMN.matches) { const bd = rectNow(board), up = Math.max(0, rectNow(hero).top); return { cx: bd.left + 50 * U, cy: bd.top - up + 28.8 * U, R: 28 * U }; }
    // on phones the moon's stop is still below the fold while the circle flies: aim at where its moon will rest once the
    // stop has come up to the top. That is a place on the stage, not on the screen: the stage is held at the top until the
    // stop arrives there, and then goes on up the page with it, so its top and the stop's are one from then on
    const m = rectNow($("#moonpic")), top = rectNow(hero).top;
    return { cx: m.left + m.width / 2, cy: m.top - top + m.height / 2, R: m.width * 0.62 };
  };
  /* where the board's moon sits once risen, and so where the room's moon must be in the room, at the circle's depth, to
     land on it: its centre and diameter in room units, and the scale things at that depth have at the end */
  const land = () => {
    const tg = target(), r = set.ring, sc = tg.R / (r.r * kv), m = $("#moonpic"), mr = rectNow(m);
    const ty = moonTy(m);
    let cx = mr.left + mr.width / 2, cy = mr.top + mr.height / 2 - ty;
    if (SM.COLUMN.matches) cy -= rectNow(hero).top;
    else cy -= Math.max(0, rectNow(hero).top);
    return { sc, d: moonW(m) / (kv * sc), x: r.x + (cx - tg.cx) / (kv * sc), y: r.y + (cy - tg.cy) / (kv * sc) };
  };
  // where the camera must stand at the end, so the flown-out circle lands exactly on the board's circle
  const endCam = (tg) => {
    const r = set.ring, sc = tg.R / (r.r * kv);
    return { x: r.x - (tg.cx - SW / 2) / (kv * sc), y: r.y - (tg.cy - SH / 2) / (kv * sc), z: r.out - P + P / sc };
  };

  /* the pointer moves the camera a little to the side and up or down (LOOK, in room units at its far end), so the near
     things slide over the far ones; the scroll is followed on a spring */
  let LOOK = { x: 36, y: 16 };
  let lx = 0, ly = 0, tlx = 0, tly = 0, p = 0, v = 0, raf = 0, lastT = 0, inView = false;
  if (SM.HOVER) addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || still()) return;
    tlx = e.clientX / SM.vw - 0.5; tly = e.clientY / SM.vh - 0.5; kick();
  }, { passive: true });
  /* the scroll, in screens, mapped onto the beats: the opening (beats 0 to 1.2) takes the first 0.8 of a screen,
     so the room moves as much for a turn of the wheel at the start as the page does everywhere else; the rest is spread
     evenly up to the landing (4.65), which is left where the moon's stop needs it */
  const WARP_L = 4.65, WARP_A = 0.5;
  const warp = (s) => {
    if (s <= 0 || s >= WARP_L) return s;
    // s + a·s·(1 - s/L)²: half again as fast at the start, easing to the scroll's own pace by the landing, with no kink
    const x = s / WARP_L;
    return s + WARP_A * s * (1 - x) * (1 - x);
  };
  // the room's section sits in the page's flow, so its place comes from the scroll and a measure kept between resizes
  const scrollT = () => warp(-SM.where(sec).top / (UNIT || SM.vh));
  const kick = () => { if (!raf && inView) { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  const loop = (now) => {
    raf = 0;
    // a frame asked for before the room went out of view (or quiet mode was switched on) is let go
    if (!inView) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
    // measure first, then write: what the camera aims at is read before the frame changes anything (already done in
    // the page's read pass when the page moved this frame)
    inFrame = true;
    const key = memoKey();
    if (memoAt !== key) { memo.clear(); memoAt = key; if (p < SPAN) premeasure(); }
    const t = scrollT();
    if (Math.abs(t - p) > 1.5) { p = t; v = 0; }
    // a critically damped spring: the camera has a little weight behind the scroll but never overshoots and swings back,
    // so the circle settles onto the board's circle exactly
    const K = 120, C = 2 * Math.sqrt(K);
    v += ((t - p) * K - v * C) * dt; p += v * dt;
    if (Math.abs(t - p) < 0.0003 && Math.abs(v) < 0.0003) { p = t; v = 0; }
    lx += (tlx - lx) * Math.min(1, dt * 5); ly += (tly - ly) * Math.min(1, dt * 5);
    try { lt ? drawLite() : draw(); } finally { inFrame = false; }
    if (inView && (p !== t || Math.abs(tlx - lx) + Math.abs(tly - ly) > 0.001)) raf = requestAnimationFrame(loop);
  };
  SM.measure((now) => {
    if (!inView || p >= SPAN) return;
    const key = memoKey();
    if (memoAt === key) return;
    memo.clear(); memoAt = key; inFrame = true;
    try { premeasure(); } finally { inFrame = false; }
  });

  /* ------------------------------------------------------------------ the frame's helpers */
  /** an opacity written only when it changes; whatever has faded right out is also hidden, so the browser stops
      painting and compositing it */
  const op = (el, a, hide = true) => {
    const s = a > 0.0005 ? a.toFixed(3) : "0";
    if (el._o === s) return;
    el._o = s; el.style.opacity = s;
    if (hide) el.style.visibility = s === "0" ? "hidden" : "";
  };
  /** the room's forever-moving ornaments (the curtains, the window's night, the dust) rest while nobody can see them */
  let rested = null, lastNear = 1;
  const rest = (r) => { if (rested !== r) { rested = r; host.classList.toggle("rm-rest", r); } };
  /** where the camera sees a point of the room: its place on the stage and how much things there are scaled. The same
      sums the browser does for the world's transform (room-proto.css): the camera's offset, the turn about the point
      the lens stands at, then the lens's perspective and the view's own scale, from the middle of the stage */
  const echoAt = (cam, yaw, pitch, x, y, z) => {
    const a = (-yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
    const x1 = x - cam.x, y1 = y - cam.y, z1 = z - cam.z - P;
    const x2 = x1 * Math.cos(a) + z1 * Math.sin(a), z2 = -x1 * Math.sin(a) + z1 * Math.cos(a);
    const y3 = y1 * Math.cos(b) - z2 * Math.sin(b), z3 = y1 * Math.sin(b) + z2 * Math.cos(b) + P;
    const k = (P / (P - z3)) * kv;
    return { x: echoW / 2 + x2 * k, y: echoH / 2 + y3 * k, k };
  };
  /** how clear of the frame's edges a standing piece is seen: 1 while it keeps a margin from every edge, falling to 0
      as it reaches one (or once the camera has passed it), so a piece the camera leaves behind dissolves before the
      frame could cut it */
  const clear = (cam, yaw, pitch, q) => {
    const a = echoAt(cam, yaw, pitch, q.x - q.w / 2, q.top, q.z), b = echoAt(cam, yaw, pitch, q.x + q.w / 2, q.top + q.h, q.z);
    if (a.k <= 0 || b.k <= 0) return 0;
    return clamp(Math.min(a.x, a.y, echoW - b.x, echoH - b.y) / Math.max(16, echoW * 0.03));
  };
  /** where a picture w x h at scale s, seen at e, must be drawn to sit inside the frame, clear of the masthead and the
      foot (edge, below): null if it already does, or else its nearest place inside, at the largest scale that fits */
  const inside = (e, w, h, s) => {
    if (e.k <= 0) return null;
    const x0 = edge.x, x1 = echoW - edge.x, y0 = edge.t, y1 = echoH - edge.b;
    const s2 = Math.max(0, Math.min(s, (x1 - x0) / (w * e.k), (y1 - y0) / (h * e.k)));
    const hw = (w / 2) * s2 * e.k, hh = (h / 2) * s2 * e.k;
    const x = clamp(e.x, x0 + hw, x1 - hw), y = clamp(e.y, y0 + hh, y1 - hh);
    return x === e.x && y === e.y && s2 === s ? null : { x, y, s: s2 };
  };
  let edge = { x: 12, t: 48, b: 12 };
  const clr = {};
  const clearEcho = () => { if (echoOn) { echoOn = false; echoG.setTransform(1, 0, 0, 1, 0, 0); echoG.clearRect(0, 0, echo.width, echo.height); echo.style.visibility = "hidden"; } };
  /** the circle's softened copy, made once the drawing is whole (and again after the drawing is redone at a new size) */
  const soften = () => {
    if (softFor === lastSpell) return;
    softFor = lastSpell;
    soft.width = Math.round(sharp.width / 2); soft.height = Math.round(sharp.height / 2);
    const g = SM.pen(soft);
    // as blurred as the circle ever was by its speed (3px of its own size), at the copy's half resolution
    if ("filter" in g) g.filter = `blur(${((3 * soft.width) / (set.ring.r * 3)).toFixed(2)}px)`;
    g.drawImage(sharp, 0, 0, soft.width, soft.height);
  };

  /* ------------------------------------------------------------------ one frame */
  let spoke = false, inRoom = null, lifted = null, intro = true;
  const showing = (on) => {
    if (intro === on) return;
    intro = on; document.body.classList.toggle("in-intro", on);
    // the room is not a stop, so a jump to it from Contact would leave the bands in the dawn's dark ink, on the night
    if (on && SM.stop) SM.setStop(document.getElementById("moon"));
  };
  const draw = () => {
    const r = set.ring, speed = Math.min(1, Math.abs(v) * 1.6);   // how fast the scroll is carrying things, for motion blur
    const f = sm(B.land[0], B.land[1], p);
    const hv = p > SPAN - 0.005 ? "hidden" : "";
    if (host._v !== hv) { host._v = hv; host.style.visibility = hv; }
    showing(!hv);
    if (inRoom !== p < B.lift) { inRoom = p < B.lift; document.body.classList.toggle("in-room", inRoom); }
    const wq = sm(BEAT.name[0], BEAT.name[1], p), wt = `translate3d(0, ${(-wq * 40).toFixed(1)}px, 0)`;
    op(words, 1 - wq);
    // the role wakes along its letters as the scroll goes: behind the front they are awake, the few just ahead are loose
    const rn = Math.round(lin(WAKE[0], WAKE[1], p) * (roleCh.length + LOOSE));
    if (rn !== roleN) {
      roleN = rn;
      roleCh.forEach((c, i) => { const st = i < rn - LOOSE ? "rm-c w" : i < rn ? "rm-c f" : "rm-c"; if (c.className !== st) c.className = st; });
    }
    if (words._t !== wt) { words._t = wt; words.style.transform = wt; }

    // the camera: the slow drift, then out through the window to the board
    const q = lin(B.push[0], B.push[1], p);
    // the pointer's small step is let go of as the six lift, so the flight and the landing follow the scroll alone
    const look = 1 - sm(B.lift, B.push[0], p), cam = camAt(p);
    cam.x += lx * LOOK.x * look; cam.y += ly * LOOK.y * look;
    const yaw = 0, pitch = cam.pitch;
    const vt = `translateZ(${P}px) rotateX(${pitch.toFixed(2)}deg) translateZ(${-P}px) translate3d(${(-cam.x).toFixed(1)}px,${(-cam.y).toFixed(1)}px,${(-cam.z).toFixed(1)}px)`;
    if (world._t !== vt) { world._t = vt; world.style.transform = vt; }
    // the room dims while the six gather, then is gone as the circle reaches the back wall (so the wall never cuts it
    // off as it goes through) or the eye does, whichever is first
    const eye = cam.z + P, near = Math.min(1 - sm(set.box.back + 900, set.box.back + 160, eye), 1 - sm(0.08, 0.5, q));
    const dim = mix(1, 0.28, sm(BEAT.lift, BEAT.lift + 0.8, p)), room = dim * near;
    // the walls keep their black whole (so the moon behind them is only ever seen through the glass); only their lines dim
    fades.near.forEach((el) => op(el, near));
    fades.lines.forEach((el) => op(el, near * dim));
    fades.shades.forEach((el) => op(el, (1 - dim) * near));
    // the furniture also dissolves as the camera carries it toward the edge of the frame, so the frame never cuts it
    fades.room.forEach((el) => { const id = el.dataset.id; if (id) clr[id] = clear(cam, yaw, pitch, pos[id]); op(el, id ? room * clr[id] : room); });
    op(vig, 0.75 * sm(BEAT.lift, BEAT.lift + 0.8, p) * (1 - sm(0.3, 0.8, q)));
    // a flash of moonlight as the circle goes through the glass
    op(flash, 0.55 * bell(lin(0.28, 0.62, q)));
    // the room's own stars go out behind the flash, so that only the moon's sky is ever seen as the night thins
    op(sky, 1 - sm(0.4, 0.8, q));
    // the window's own night (stars, clouds, haze) gives way to the moon rising in the glass, and rests once it has
    if (glassEl) { const gl = near * (1 - sm(B.rise[0] - 0.35, B.rise[0] + 0.25, p)); op(glassEl, gl); if (glassEl._off !== gl <= 0.0005) { glassEl._off = gl <= 0.0005; glassEl.classList.toggle("rm-off", glassEl._off); } }
    lastNear = near; rest(!inView || near <= 0);
    // the moon rises in the window's empty glass while the camera pushes on: it waits at the circle's far depth, so the
    // flown-out circle closes round it, and at the end it is the board's own moon, which takes over in the same place
    if (p > B.rise[0] - 0.4) {
      const L = land(), up = inOut(lin(B.rise[0], B.rise[1], p)), y = L.y + (1 - up) * L.d * 1.3;
      const mt = `translate3d(${(L.x - L.d / 2).toFixed(1)}px,${(y - L.d / 2).toFixed(1)}px,${r.out - 1}px)`;
      if (moon._t !== mt) { moon._t = mt; moon.style.transform = mt; }
      op(moon, 1 - sm(B.mout[0], B.mout[1], p), false);
      if (moon._vis !== "visible") { moon._vis = "visible"; moon.style.visibility = "visible"; }
    } else if (moon._vis !== "hidden") { moon._vis = "hidden"; moon.style.visibility = "hidden"; }
    // the window's stone frame stays while the circle goes out through its glass, and fades as the camera comes close
    // enough that its cells would grow coarse
    op(els.window, room * (1 - sm(-560, -300, pos.window.z - cam.z)));

    // the circle: draws itself between the six in front of the window, flies out, lands on the board's circle. Its
    // canvas is drawn again only when the drawing has moved on by a visible step (a forty-eighth of the way)
    const s = Math.round(lin(BEAT.draw[0], BEAT.draw[1], p) * 48) / 48;
    const cz = mix(r.z, r.out, inOut(lin(B.push[0] + 0.05, B.push[1] - 0.1, p)));
    const cblur = speed * 3 * bell(q);
    const ct = `translate3d(${r.x - r.r * 1.5}px,${r.y - r.r * 1.5}px,${cz.toFixed(1)}px)`;
    if (circle._t !== ct) { circle._t = ct; circle.style.transform = ct; }
    const co = sm(BEAT.draw[0] - 0.25, BEAT.draw[0] + 0.1, p) * (1 - sm(B.cout[0], B.cout[1], p));
    op(circle, co);
    if (co > 0 && s !== lastSpell) { lastSpell = s; SM.spell.cast(cctx, N, N, { cx: N / 2, cy: N / 2, R: RC, targets: null }, s, 0, null); }
    // its motion blur, as the speed carries it out through the glass: the softened copy fades in over the sharp one
    const kb = cblur > 0.15 && s === 1 && !still() ? Math.min(1, cblur / 3) : 0;
    if (kb > 0) soften();
    op(soft, kb); op(sharp, 1 - kb, false);

    // the six: in their places, then up on clean arcs to the star's points, carried out with the circle;
    // on landing each shrinks into the light of its point, which the rising moon then carries out to its door
    let echoes = false;
    const fade = sm(0, 0.6, f);
    SIX.forEach((id, k) => {
      const h = pos[id], j = DOORMAP[k], a = (j * Math.PI) / 3 + 0.5;
      const tx = r.x + Math.cos(a) * r.r * 0.84, ty = r.y + Math.sin(a) * r.r * 0.84, tz = cz + 2;
      const g0 = B.lift + k * B.stagger, g = lin(g0, g0 + B.fly, p), u = out3(g);
      const side = h.x < r.x ? -1 : 1;
      // a curve that rises and swings a little out on its own side before coming in to its point
      const c = { x: (h.x + tx) / 2 + side * 120, y: Math.min(h.cy, ty) - 150, z: (h.z + tz) / 2 + 80 };
      const fit6 = Math.min(1, (r.r * 0.45) / Math.max(h.w, h.h));
      const bz = (a0, c0, b0) => (1 - u) ** 2 * a0 + 2 * (1 - u) * u * c0 + u * u * b0;
      let X = bz(h.x, c.x, tx), Y = bz(h.cy, c.y, ty), Z = bz(h.z, c.z, tz), scl = mix(1, fit6, u) * mix(1, 0.12, fade);
      const el = els[id];
      if (g > 0) wake(id);
      // while it flies it is kept inside the frame, clear of the masthead and the foot: where the circle swells past the
      // screen as the camera pushes on, it slides in from its point just as far as it must, and back out as the circle
      // settles, so the frame never cuts it (and only if the frame is too small for it at all is it made smaller)
      if (g > 0) {
        const e = echoAt(cam, yaw, pitch, X, Y, Z), q = inside(e, h.w, h.h, scl);
        if (q) { X += (q.x - e.x) / e.k; Y += (q.y - e.y) / e.k; scl = q.s; }
      }
      const tf = `translate3d(${(X - h.w / 2).toFixed(1)}px,${(Y - h.h / 2).toFixed(1)}px,${Z.toFixed(1)}px) scale(${scl.toFixed(4)})`;
      if (el._t !== tf) { el._t = tf; el.style.transform = tf; }
      // its echoes: copies a little further back along the same path, fainter the further back, drawn out by the speed of
      // the scroll and gone as it settles at its point, so it is seen to fly rather than to slide
      const trail = g > 0 && g < 1 && !still() ? sm(0.02, 0.12, g) * (1 - sm(0.82, 1, g)) * mix(0.45, 1, speed) : 0;
      const im = trail > 0.01 && (el._im || (el._im = $(".full", el)));
      if (im && im.naturalWidth) {
        if (!echoes) {
          echoes = true;
          if (!echoOn) { echoOn = true; echo.style.visibility = "visible"; }
          echoG.setTransform(1, 0, 0, 1, 0, 0); echoG.clearRect(0, 0, echo.width, echo.height); echoG.setTransform(echoK, 0, 0, echoK, 0, 0);
        }
        for (let i = ECHO.length - 1; i >= 0; i--) {
          const uu = out3(Math.max(0, g - (i + 1) * 0.035 * (0.6 + speed * 1.6)));
          const bz = (a0, c0, b0) => (1 - uu) ** 2 * a0 + 2 * (1 - uu) * uu * c0 + uu * uu * b0;
          const e = echoAt(cam, yaw, pitch, bz(h.x, c.x, tx), bz(h.cy, c.y, ty), bz(h.z, c.z, tz));
          let s0 = mix(1, fit6, uu) * mix(1, 0.12, fade), ex = e.x, ey = e.y;
          const q = inside(e, h.w, h.h, s0);
          if (q) { ex = q.x; ey = q.y; s0 = q.s; }
          const w = h.w * s0 * e.k, hh = h.h * s0 * e.k;
          echoG.globalAlpha = trail * ECHO[i];
          echoG.drawImage(im, ex - w / 2, ey - hh / 2, w, hh);
        }
      }
      // what stands on a piece of furniture goes with it until it lifts off
      op(el, (1 - sm(0.25, 0.6, f)) * (h.on ? mix(clr[h.on] ?? 1, 1, sm(0, 0.2, g)) : 1), false);
      // its name comes up as it lifts (one after another, with the stagger), stays at a steady size while it flies, and
      // goes as the camera pushes on, where the moon's doors take the same names in the same places
      const nm = el._nm || (el._nm = $(".rm-nm", el));
      const no = g > 0 ? sm(0, 0.35, g) * (1 - sm(B.push[0] - 0.25, B.push[0] + 0.05, p)) : 0;
      const nmo = no > 0.001 ? no.toFixed(3) : "", nms = g > 0 ? (1 / Math.max(scl, 0.05)).toFixed(3) : "";
      if (nm._o !== nmo) { nm._o = nmo; nm.style.opacity = nmo; }
      if (nm._s !== nms) { nm._s = nms; nm.style.scale = nms; }
      // no blur filter on the six themselves: the echoes carry the motion, and a filter on a moving picture costs a
      // repaint of the whole picture every frame
      // light blooms at its point as it arrives, and again as the circle lands
      op(blooms[k], Math.max(bell(lin(g0 + B.fly * 0.7, g0 + B.fly * 0.7 + 0.35, p)), 0.9 * bell(lin(0, 0.75, f))));
    });
    if (!echoes) clearEcho();
    if (lifted !== p > B.lift) { lifted = p > B.lift; sec.classList.toggle("lifted", lifted); }

    op(night, 1 - (B.night ? sm(B.night[0], B.night[1], p) : f), false);
    cover(p < (B.night ? B.night[0] : B.land[0]));
    op(beam, sm(B.rise[0] + 0.2, B.rise[1], p) * (1 - sm(0.05, 0.35, q)));
    // the way past the room stays offered while the six fly and the star draws, until the ring heads out of the window
    op(skip, 1 - sm(B.push[0], B.push[0] + 0.35, p), false);
    const sv = p > B.push[0] + 0.35 ? "hidden" : "";
    if (skip._v !== sv) { skip._v = sv; skip.style.visibility = sv; }
  };

  /* ------------------------------------------------------------------ the lighter page's room (lite.js)
     The same story on the same camera, beats and arcs, for a phone. The 3D room hangs three see-through pictures as large
     as the screen over one another, with some twenty layers between them, and an old phone could put them together only
     five to eighteen times a second. Here the wall, the window and its night are one solid picture (scripts/moon/lite_room.py),
     and only what stands in front of something is a layer of its own, no larger than it is: the moon in its window, the
     window's bars, the furniture, the circle and the six. Each is flat, and moved and scaled to where the camera sees it
     (echoAt). What only tints is left out: the shades, the flash, the echoes and the blur.
     The boxes are the cut-outs' places in the renders' own pixels, as lite_room.py cuts them */
  const LITE = {
    tall: { bars: [504, 952, 792, 1472], l: [178, 1380, 508, 1768], r: [758, 1316, 1118, 1756] },
    wide: { bars: [1104, 336, 1424, 912], l: [624, 796, 960, 1172], r: [1452, 726, 1908, 1164] },
  };
  const LSRC = (name, part = "") => `art/room/lite-${name}${part}.webp`;
  let lt = null;   // the light room while it stands: its layers, each with its corner in the room and its size there
  const buildLite = (name, img) => {
    const { w: vw, h: vh } = set.view, [RW, RH] = set.res, c0 = set.cams[0], back = set.box.back, r = set.ring, cut = LITE[name];
    const size = (z) => (set.px * (P - (z - c0.z))) / P;
    /** a box of the render, at depth z: its corner and its size in the room */
    const at = ([x0, y0, x1, y1], z) => { const s = size(z); return { x: (x0 - RW / 2) * s + c0.x, y: (y0 - RH / 2) * s + c0.y, w: (x1 - x0) * s, h: (y1 - y0) * s, z }; };
    const pic = (cls, src, extra = "") => `<img class="${cls}" src="${src}" alt="" decoding="async"${extra}>`;
    host.innerHTML = `<div class="fl" aria-hidden="true">
        ${pic("fl-room", LSRC(name), ' fetchpriority="high"')}
        <div class="fl-pane"><div class="rm-moon"><span class="pic moon" data-kind="moon" data-enter="manual" data-still><img class="full" src="art/moon-asleep.webp" width="640" height="640" alt="" fetchpriority="low"></span></div></div>
        ${pic("fl-bars", LSRC(name, "-bars"))}
        <div class="rm-circle"><canvas class="rm-sharp"></canvas><canvas class="fl-whole"></canvas>${SIX.map((_, k) => { const a = (DOORMAP[k] * Math.PI) / 3 + 0.5, f = (v) => (50 + (v * 0.84 * 100) / 3 - 40 / 3).toFixed(2); return `<img class="rm-bloom" src="art/room/glow.webp" alt="" style="left:${f(Math.cos(a))}%;top:${f(Math.sin(a))}%;width:26.67%;height:26.67%">`; }).join("")}</div>
        ${pic("fl-l", LSRC(name, "-l"))}${pic("fl-r", LSRC(name, "-r"))}
        ${set.items.filter(([id]) => SIX.includes(id)).map(([id, art]) => `<div class="rm-it rm-six" data-id="${id}"><span class="pic" data-kind="paint" data-enter="manual" data-still>${img(art)}</span><img class="fl-sharp" alt=""><span class="rm-nm">${id[0].toUpperCase() + id.slice(1)}</span></div>`).join("")}
      </div>
      <div class="rm-view" aria-hidden="true" style="width:${vw}px;height:${vh}px"><div class="rm-words" style="top:${set.name.top}px"><span class="rm-hint">Scroll</span><span class="pl-cue rm-cue"><i></i></span></div></div>
      <div class="rm-night" aria-hidden="true"></div>
      <div class="rm-ways"><a class="go rm-all" href="/works">Full portfolio</a><a class="go rm-skip" href="#moon">Skip the intro</a></div>`;
    const one = (q) => $(q, host);
    view = one(".rm-view"); words = one(".rm-words"); night = one(".rm-night"); skip = one(".rm-ways"); moon = one(".rm-moon");
    circle = one(".rm-circle"); blooms = $$(".rm-bloom", host); sharp = one(".rm-sharp"); lastSpell = -1;
    // the circle is drawn as it grows at two pixels a cell, as it is small in the window then; whole, for its way out, it
    // is a second canvas at three, drawn ahead of time (whole, below)
    // (asked for as a canvas that is read back, it is drawn by the processor: its hundreds of round dots held a weak
    // graphics chip up for a tenth of a second at every step)
    sharp.getContext("2d", { willReadFrequently: true }); cctx = SM.spell.hires(sharp, N, N, 3.5, 2);
    lt = {
      room: { el: one(".fl-room"), ...at([0, 0, RW, RH], back) }, pane: { el: one(".fl-pane"), ...at(cut.bars, back) }, bars: { el: one(".fl-bars"), ...at(cut.bars, back) },
      l: { el: one(".fl-l"), ...at(cut.l, set.near) }, r: { el: one(".fl-r"), ...at(cut.r, set.near) },
      ring: { el: circle, x: r.x - r.r * 1.5, y: r.y - r.r * 1.5, w: r.r * 3, h: r.r * 3, z: r.out },
    };
    els = {}; $$(".rm-six", host).forEach((el) => (els[el.dataset.id] = el));
    pics = SM.pictures(host);
    pics.forEach((b) => b.load().then(() => (root.classList.contains("loading") ? b.setShow(1) : b.to("show", 1, 420))).catch(() => {}));
    awake.forEach((id) => SM.bitmap(els[id])?.wakeUp(0));
    fitLite();
    const mine = lt;
    SM.afterOpen(() => Promise.race([readyFor(mine), new Promise((r) => setTimeout(r, 2500))]), true);   // first in line, and the line never waits long for it
  };
  /* What first shows in the middle of the flight, the circle, its light, the names and the six in their own colours, is
     made ready while the page rests (never under a moving finger): a phone paints a thing and hands it to its graphics
     chip only when it is first seen, and doing that as each one appeared held the flight up by a tenth of a second at a
     time. So each is shown once, too faint to see (.fl-warm), and from then on only its opacity changes. The six have a picture of their own for it
     (.fl-sharp), laid out as large as it is seen; the one in .pic is three times that (lite.css).
     Their waking is drawn three times, with the pixel front that carries the colour in at three places on its way (FRONT),
     and then gives way to that picture (stage). Drawn as it went, it had the page painted again for every frame of six
     wakes; made ready as canvases of their own, its eighteen layers slowed every frame of the flight */
  const FRONT = [0.3, 0.55, 0.8];
  const stage = (id, n) => {
    const el = els[id]; if (el._st === n) return;
    el._st = n;
    if (n > 0 && n < 4) { const b = SM.bitmap(el); b.wake = FRONT[n - 1]; b.draw(); }
    if (n === 4) { $(".pic", el).style.opacity = "0"; $(".fl-sharp", el).style.opacity = "1"; }
  };
  const readyFor = async (mine) => {
    const still = () => new Promise((r) => SM.whenStill(r)), here = () => lt === mine && p < B.lift;
    await still(); if (!here()) return;
    whole();
    await Promise.all(SIX.map((id) => { const im = $(".fl-sharp", els[id]); im.src = SRC(id); return Promise.all([im.decode(), SM.bitmap(els[id]).load()]).catch(() => {}); }));
    await still(); if (!here()) return;
    const box = $(".fl", host);
    for (const id of SIX) {
      const el = els[id], b = SM.bitmap(el);
      if (!$(".fl-sharp", el).naturalWidth || !b?.image || (b.awake && !awake.has(id))) continue;   // (one woken by a finger is left to fall asleep again)
      el.classList.add("ok"); stage(id, awake.has(id) ? 4 : 0);
    }
    box.classList.add("fl-warm");
    setTimeout(() => box.classList.remove("fl-warm"), 400);
  };
  const RING = { cx: N / 2, cy: N / 2, R: RC, targets: null };
  const whole = () => {
    if (lt.whole) return;
    lt.whole = $(".fl-whole", circle); lt.whole.getContext("2d", { willReadFrequently: true });
    SM.spell.cast(SM.spell.hires(lt.whole, N, N, 3.5, 3), N, N, RING, 1, 0, null);
  };
  /* every layer is laid out at the size it is seen at (at its largest, for the six, the circle and the moon), so it holds
     no more of the phone's memory than the screen can show */
  const fitLite = () => {
    const { w: vw, h: vh } = set.view, c0 = set.cams[0];
    stageSize();
    kv = Math.min(SW / vw, SH / vh); echoW = SW; echoH = SH; edge = { x: 12, t: Math.max(4.2 * SM.u(), 48) * 1.1, b: 16 };
    view.style.transform = `translate(-50%,-50%) scale(${kv.toFixed(4)})`;
    const L = land(), box = (o, k) => { o.k = k; o.el.style.width = (o.w * k).toFixed(1) + "px"; o.el.style.height = (o.h * k).toFixed(1) + "px"; };
    for (const o of [lt.room, lt.pane, lt.bars, lt.l, lt.r]) box(o, (kv * P) / (P - (o.z - c0.z)));
    box(lt.ring, kv * L.sc);
    for (const [id] of set.items) if (els[id]) {
      const q = pos[id];
      q.k = kv * Math.max(...set.cams.map((c) => P / (P - Math.min(-120, q.z - c.z))));
      els[id].style.width = (q.w * q.k).toFixed(1) + "px"; els[id].style.height = (q.h * q.k).toFixed(1) + "px";
      $(".pic", els[id]).dataset.cell = 0.1;   // as fine as a cell can be (lite.css says how large that is seen)
    }
    moon._d = L.d * kv * L.sc; moon.style.width = moon.style.height = moon._d.toFixed(1) + "px";
    $(".pic", moon).dataset.cell = +$("#moonpic").dataset.cell || 1;
    pics.forEach((b) => b.imgs && b.build());
    lastSpell = -1;
  };
  const move = (el, x, y, k) => { const t = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(4)})`; if (el._t !== t) { el._t = t; el.style.transform = t; } };
  const drawLite = () => {
    const r = set.ring, f = sm(B.land[0], B.land[1], p), hv = p > SPAN - 0.005 ? "hidden" : "";
    if (host._v !== hv) { host._v = hv; host.style.visibility = hv; }
    showing(!hv);
    if (inRoom !== p < B.lift) { inRoom = p < B.lift; document.body.classList.toggle("in-room", inRoom); }
    op(words, 1 - sm(BEAT.name[0], BEAT.name[1], p));
    const cam = camAt(p), q = lin(B.push[0], B.push[1], p), back = set.box.back;
    /** where the camera sees a point, from the middle of the stage */
    const see = (x, y, z) => { const e = echoAt(cam, 0, 0, x, y, z); e.x -= echoW / 2; e.y -= echoH / 2; return e; };
    const lay = (o, z = o.z) => { const e = see(o.x, o.y, z); move(o.el, e.x, e.y, e.k / o.k); return e; };
    // the room dims while the six gather, and is gone before the eye reaches its back wall (draw, above)
    const eye = cam.z + P, near = Math.min(1 - sm(back + 900, back + 160, eye), 1 - sm(0.08, 0.5, q)), dim = mix(1, 0.28, sm(BEAT.lift, BEAT.lift + 0.8, p));
    op(lt.room.el, near * dim);
    // (the bars keep their light until the room goes, or the moon would shine through the stone)
    op(lt.bars.el, near);
    op(lt.l.el, near * dim); op(lt.r.el, near * dim);
    if (near > 0) for (const o of [lt.room, lt.bars, lt.l, lt.r]) lay(o);
    // the moon, in the window's glass while there is a wall round it, and free once the room has gone
    if (p > B.rise[0] - 0.4) {
      const L = land(), up = inOut(lin(B.rise[0], B.rise[1], p)), m = see(L.x - L.d / 2, L.y + (1 - up) * L.d * 1.3 - L.d / 2, r.out - 1), k = (L.d * m.k) / moon._d;
      const open = near <= 0, w = open ? null : lay(lt.pane), wk = w ? w.k / lt.pane.k : 1;
      if (open) move(lt.pane.el, 0, 0, 1);
      if (lt.open !== open) { lt.open = open; lt.pane.el.style.overflow = open ? "visible" : ""; }
      move(moon, w ? (m.x - w.x) / wk : m.x, w ? (m.y - w.y) / wk : m.y, k / wk);
      op(moon, 1 - sm(B.mout[0], B.mout[1], p));
    } else op(moon, 0);

    // the circle, drawn a twenty-fourth of the way at a time
    const s = Math.round(lin(BEAT.draw[0], BEAT.draw[1], p) * 24) / 24, cz = mix(r.z, r.out, inOut(lin(B.push[0] + 0.05, B.push[1] - 0.1, p)));
    const co = sm(BEAT.draw[0] - 0.25, BEAT.draw[0] + 0.1, p) * (1 - sm(B.cout[0], B.cout[1], p));
    op(circle, co, false);
    lay(lt.ring, cz);
    if (co > 0 && s === 1) whole();
    if (co > 0 && s < 1 && s !== lastSpell) { lastSpell = s; SM.spell.cast(cctx, N, N, RING, s, 0, null); }
    op(sharp, s < 1 ? 1 : 0, false);
    if (lt.whole) op(lt.whole, s < 1 ? 0 : 1, false);

    // the six, on the 3D room's own arcs (draw, above)
    const fade = sm(0, 0.6, f), gone = 1 - sm(0.25, 0.6, f);
    SIX.forEach((id, k) => {
      const h = pos[id], el = els[id], a = (DOORMAP[k] * Math.PI) / 3 + 0.5, g0 = B.lift + k * B.stagger, g = lin(g0, g0 + B.fly, p), u = out3(g);
      const tx = r.x + Math.cos(a) * r.r * 0.84, ty = r.y + Math.sin(a) * r.r * 0.84, tz = cz + 2, side = h.x < r.x ? -1 : 1;
      const bz = (a0, c0, b0) => (1 - u) ** 2 * a0 + 2 * (1 - u) * u * c0 + u * u * b0;
      const e = echoAt(cam, 0, 0, bz(h.x, (h.x + tx) / 2 + side * 120, tx), bz(h.cy, Math.min(h.cy, ty) - 150, ty), bz(h.z, (h.z + tz) / 2 + 80, tz));
      let scl = mix(1, Math.min(1, (r.r * 0.45) / Math.max(h.w, h.h)), u) * mix(1, 0.12, fade), X = e.x, Y = e.y;
      if (g > 0) {
        if (el._st === undefined) wake(id);
        else if (el._st < 4) { const n = g < 0.05 ? 1 : g < 0.11 ? 2 : g < 0.18 ? 3 : 4; if (n > el._st) stage(id, n); awake.add(id); }
        const n = inside(e, h.w, h.h, scl); if (n) { X = n.x; Y = n.y; scl = n.s; } }
      const K = scl * e.k;
      move(el, X - (h.w / 2) * K - echoW / 2, Y - (h.h / 2) * K - echoH / 2, K / h.k);
      op(el, gone);
      const nm = el._nm || (el._nm = $(".rm-nm", el)), no = g > 0 ? sm(0, 0.35, g) * (1 - sm(B.push[0] - 0.25, B.push[0] + 0.05, p)) : 0;
      const nmo = no > 0.001 ? no.toFixed(3) : "", nms = g > 0 ? Math.min(20, h.k / K).toFixed(3) : "";
      if (nm._o !== nmo) { nm._o = nmo; nm.style.opacity = nmo; }
      if (nm._s !== nms) { nm._s = nms; nm.style.scale = nms; }
      op(blooms[k], Math.max(bell(lin(g0 + B.fly * 0.7, g0 + B.fly * 0.7 + 0.35, p)), 0.9 * bell(lin(0, 0.75, f))), false);
    });
    if (lifted !== p > B.lift) { lifted = p > B.lift; sec.classList.toggle("lifted", lifted); }
    op(night, 1 - (B.night ? sm(B.night[0], B.night[1], p) : f), false);
    cover(p < (B.night ? B.night[0] : B.land[0]));
    op(skip, 1 - sm(B.push[0], B.push[0] + 0.35, p));
  };

  /* ------------------------------------------------------------------ the scroll */
  /* while the room's night is whole, nothing behind it can be seen (the moon's stop, the sky): the page says so with a
     class on the root (.room-covers), and what moves back there rests until the night begins to thin (drift-proto.js,
     depth-proto.js, magic-proto.js), so a frame of the room costs nothing on the pages under it */
  let covering = false;
  const cover = (on) => { if (covering !== on) { covering = on; root.classList.toggle("room-covers", on); } };
  let ready = false;
  /* A phone opened by a link further down (/#talk) builds no room until it is known where it landed: the jump there can
     come after the room's first run, which then built the room, pictures and all, for a place the reader never saw. It
     has landed once the page has loaded, or as soon as the reader touches it. /#moon is not one of these: the room's
     last frame is what is on the screen there */
  let arriving = SM.COLUMN.matches && location.hash.length > 1 && location.hash !== "#moon";
  if (arriving) {
    const INPUTS = ["wheel", "touchstart", "keydown", "pointerdown"];
    const arrived = () => { if (!arriving) return; arriving = false; INPUTS.forEach((t) => removeEventListener(t, arrived, true)); run(); };
    const soon = () => requestAnimationFrame(() => requestAnimationFrame(arrived));
    if (document.readyState === "complete") soon(); else addEventListener("load", soon, { once: true });
    INPUTS.forEach((t) => addEventListener(t, arrived, { capture: true, passive: true }));
  }
  /* a small tablet found slow while it stands at the top of the 3D room is given the light one in its place, which looks the same;
     once it has scrolled into the room, the room is left as it is for this visit, without its tints (lite.css) */
  SM.onLite(() => {
    if (!matchMedia("(max-width: 760px) and (orientation: portrait)").matches) return;
    const im = new Image(); im.src = LSRC("tall");
    im.decode().then(() => { if (scrollY > 2 || SM.scrolling()) return; takeDown(); root.classList.add("flat"); run(); }).catch(() => {});
  });
  const run = () => {
    if (!SM.where(sec).h) {   // the section's height as the scroll keeps it, so no layout each frame
      if (spoke) { spoke = false; document.body.classList.remove("in-room"); inRoom = false; }
      showing(false); inView = false; cover(false); return;
    }
    if (!ready) return;
    if (arriving && !built) { showing(false); inView = false; cover(false); return; }
    // on a phone the room is not built while the page is more than a screen past it (takeDown, below)
    if (!built && SM.COLUMN.matches) { if (!UNIT) stageSize(); if (scrollT() > SPAN + 1) { showing(false); inView = false; cover(false); return; } }
    build();
    spoke = true;
    const t = scrollT();
    inView = t > -1 && t < SPAN + 0.2;
    rest(!inView || lastNear <= 0);
    if (!inView) {
      const hv = t > SPAN ? "hidden" : ""; if (host._v !== hv) { host._v = hv; host.style.visibility = hv; }
      showing(!hv);
      // a jump straight past the room (a link, a reload further down) never draws its last frames, so what they would
      // have undone is undone here
      if (inRoom) { inRoom = false; document.body.classList.remove("in-room"); }
      // the role's awake letters are made visible one by one, so hiding the room alone would leave them standing over
      // the moon: past the room its words are faded right out as well (the next frame inside the room gives them back)
      if (t > SPAN && words) op(words, 0);
      if (t > SPAN + 1.5 && SM.COLUMN.matches) takeDown();
      cover(false); return;
    }
    kick();
  };
  /* On a phone the room is taken down altogether once the page is a screen and a half past it: its planes, its pictures,
     their canvases and the bitmaps drawn for its walls are all let go, so the stops further down have the phone's memory
     to themselves. It is built again, as it was (the things already woken stay awake), as soon as the page comes back
     within a screen of it, so it is standing again before any of it can be seen. An iPhone keeps everything a page has
     drawn until the page lets it go, and the room built again on top of all the stops the page had been through was
     more than it would hold: the tab closed as the reader came back up to the top. */
  const takeDown = () => {
    if (!built) return;
    cancelAnimationFrame(raf); raf = 0;
    SM.forget(host);
    // the circle's canvases and the echoes' are emptied before they are let go: a phone frees a canvas's pixels only
    // when it is collected, which can be long after the room is gone
    [sharp, soft, echo, lt?.whole].forEach((c) => { if (c) c.width = c.height = 0; });
    host.textContent = "";
    while (blobs.length) URL.revokeObjectURL(blobs.pop());
    built = ""; lt = null; els = {}; pics = []; blooms = []; roleCh = []; roleN = -1; lastSpell = -1; softFor = -1;
    fades = { near: [], lines: [], shades: [], room: [] };
    view = world = words = night = circle = flash = vig = sky = moon = skip = beam = glassEl = null;
    echo = echoG = sharp = soft = cctx = null; echoOn = false;
    memo.clear(); memoAt = ""; dollyKey = "";
    host._v = host.style.visibility = "";   // (both, or a room built again after a jump back to the top stayed hidden)
  };
  SM.scrub(run);
  // the quiet switch can be thrown while the page is still: the room then takes its words back at once
  $("#quiet")?.addEventListener("click", () => requestAnimationFrame(run));
  /* the room is built once the page has painted its first frame and the browser has a moment to spare (or after at most
     four tenths of a second), so the first screen's own work is not held up by the room's pictures. The loading veil
     waits for the room (SM.roomReady, magic-proto.js), its walls, window and furniture, so the room is standing before
     the page is first seen. It does not wait for the six drawings in it: fetched and built one after another, they held
     a slow phone at the veil after everything else was there */
  const idle = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 400 }) : (fn) => setTimeout(fn, 200);
  SM.roomReady = new Promise((done) => requestAnimationFrame(() => idle(() => {
    ready = true; run();
    const imgs = $$("img", host).filter((im) => !im.complete && !im.closest(".pic")).map((im) => new Promise((r) => { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); }));
    Promise.all(imgs).then(done, done);
  })));
  let rz = 0;
  // (a room taken down on a phone is left down: run builds it again if the page is near it)
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!set) return; if (!built) UNIT = 0; else if (built !== roomKey()) build(); else fit(); run(); }, 160); });

  /* skipping the intro goes straight to the moon's stop with its doors drawn in. From the keyboard, the focus goes on to
     the first door; a click or a tap leaves the doors asleep, so the stop is seen as it rests, with the name whole (a
     focused door wakes and lends the name its own word) */
  host.addEventListener("click", (e) => {
    // the other way past the room: the plain page of every work, a link of its own
    if (e.target.closest(".rm-all")) return;
    // each of the six things in the room opens its own stop (the contact's stop is #talk), through the same iris as
    // the masthead's names, from where it was clicked
    const it = e.target.closest(".rm-six");
    if (it) { SM.travel(it.dataset.id === "contact" ? "talk" : it.dataset.id, { x: e.clientX, y: e.clientY }); return; }
    if (!e.target.closest(".rm-skip")) return;
    e.preventDefault();
    const at = hero.offsetTop + (SM.COLUMN.matches ? 0 : (+hero.dataset.riseAt || 0.4) + 0.95) * SM.vh;
    const keys = e.detail === 0;
    scrollTo({ top: at, behavior: "instant" });
    requestAnimationFrame(() => (keys ? $(".door", board)?.focus({ preventScroll: true }) : document.activeElement?.blur()));
  });

  /* the masthead shows the six stops once the moon has woken its doors (wide screens), or once the moon's stop has gone
     by; the room sits before it, so measure from the moon */
  // (from the moon's stop's place as the scroll keeps it, so a scroll event never makes the browser lay the page out)
  const past = () => {
    const w = SM.where(hero);
    document.body.classList.toggle("past", w.bottom < SM.vh * 0.5 || (!SM.COLUMN.matches && hero.classList.contains("risen") && w.top < 0));
  };
  // (in the page's own frame, after its read pass: as a listener of its own it ran first, and had the page styled for it)
  SM.scrub(past);
  // the moon's stop marks itself risen a moment after the scroll that raised it, so look again when it does
  new MutationObserver(past).observe(hero, { attributes: true, attributeFilter: ["class"] });
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", past) : past();
})();
