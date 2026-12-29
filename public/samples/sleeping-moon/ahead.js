/* Reading ahead: once the reader has come to a stop, the first pictures of the next one are fetched, so they are in the
   browser's cache before they are scrolled to. Only the next stop's, never the whole page's; at low priority, three at a
   time, after the stop on the screen has what it asked for; and only the files, which are not decoded or kept here, so a
   phone holds no more pictures than before. Nothing is fetched ahead for a reader who saves data or is on a very slow
   line. A room keeps its own next works ready as the reader moves through it (reel.js, rooms.js). */
(() => {
  const { $$ } = SM, line = navigator.connection;
  const spare = () => !(line && (line.saveData || /2g/.test(line.effectiveType || "")));
  const stops = $$("main > .stop"), done = new Set(), MOST = 14;
  /** what a stop shows first: the pictures of its first works, in the order they stand on the page, at the size this
      screen would choose for each, and the stills its films open on */
  const firsts = (stop) => $$("img, video", stop).filter((el) => !el.closest("[hidden], .steps")).map((el) => {
    if (el.tagName === "VIDEO") return { src: el.getAttribute("poster") || el.dataset.poster || "" };
    const k = el._kept || { src: el.getAttribute("src"), srcset: el.getAttribute("srcset"), sizes: el.getAttribute("sizes") };
    return el.complete && el.naturalWidth && !el._kept ? null : k;
  }).filter((k, i, all) => k && k.src && !/^data:/.test(k.src) && !done.has(k.src) && all.findIndex((o) => o?.src === k.src) === i).slice(0, MOST);
  const fetchOne = (k) => new Promise((r) => {
    done.add(k.src);
    const im = new Image();
    im.fetchPriority = "low"; im.decoding = "async"; im.onload = im.onerror = r;
    if (k.srcset) { im.sizes = (k.sizes || "100vw").replace(/^auto,\s*/, ""); im.srcset = k.srcset; }
    im.src = k.src;
  });
  let turn = 0;
  const go = (stop) => {
    const next = stops[stops.indexOf(stop) + 1], mine = ++turn;
    if (!next || !spare()) return;
    setTimeout(() => SM.whenIdle(() => {
      if (mine !== turn) return;
      const list = firsts(next), step = () => { const k = mine === turn && list.shift(); if (k) fetchOne(k).then(step); };
      step(); step(); step();
    }), 350);
  };
  // at the top of the page it waits for the first sign of reading on: a visitor who leaves from the room fetches no more
  // (the place the page keeps, SM.y: asking the browser for it here, just after the stop had changed, styled the whole page)
  SM.onStop((stop) => SM.y > 0 && go(stop));
  addEventListener("scroll", () => SM.built.then(() => SM.lateReady).then(() => go(SM.stop || stops[0])), { once: true, passive: true });
})();
