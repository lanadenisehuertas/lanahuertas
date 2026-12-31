/* One stop at a time.
   The page opens with only what can be seen: every stop below the moon's is skipped by the browser while it is far from
   the screen (content-visibility, lean-proto.css). Laid out all at once, they held a phone's first touch up for seconds.
   Once the page stands, each stop in turn, in an idle moment of its own, is laid out and its real height read, so the
   page keeps its length under the reader.
   Phones and tablets: a stop goes back to being skipped whenever it is far away. An iPhone keeps every picture and every layer a page
   has drawn until the page lets it go, and closes the tab without a word once they come to more than it will hold.
   While the reader rests in one stop, though, the ones on either side of it are made ready, so that the scroll into them,
   or a tap on their names, finds them laid out: made only as it was reached, each held the page up at its own door.
   Wide screens: a stop that has had its turn stays drawn, so nothing is laid out in the middle of a scroll. */
(() => {
  const stops = [...document.querySelectorAll("main > section.stop:not(.hero)")];
  let run = 0;
  const settle = () => {
    const mine = ++run, left = [...stops];
    const next = () => {
      const s = mine === run && left.shift();
      if (!s) return;
      s.style.contentVisibility = "visible";
      s.style.setProperty("contain-intrinsic-block-size", `auto ${s.offsetHeight}px`);
      if (SM.lean() && !s._ready) s.style.contentVisibility = "";
      SM.whenCalm(next);
    };
    SM.whenCalm(next);
  };
  // once the page and its rooms are standing, so each stop has the height its own script gives it
  Promise.all([SM.built, SM.roomReady]).then(settle, settle);
  /* the neighbours of the stop the reader is in, one in each idle moment, and only once the page is still */
  let here = -1, soon = 0;
  const ready = () => {
    clearTimeout(soon);
    soon = setTimeout(() => {
      if (SM.scrolling()) return ready();
      if (!SM.lean()) return;
      stops.forEach((s, i) => { if (Math.abs(i - here) > 1 && s._ready) { s._ready = false; s.style.contentVisibility = ""; } });
      const s = [stops[here], stops[here + 1], stops[here - 1]].find((x) => x && !x._ready);
      if (s) SM.whenIdle(() => { if (SM.scrolling()) return ready(); s._ready = true; s.style.contentVisibility = "visible"; ready(); });
    }, 160);
  };
  SM.built.then(() => { SM.onStop((s) => { here = stops.indexOf(s); ready(); }); ready(); });
  addEventListener("scrollend", ready, { passive: true });
  /* The moon's stop, on phones and tablets: skipped while it is more than a screen and a half away */
  const hero = document.querySelector("main > .hero");
  if (hero) new IntersectionObserver((es) => {
    const away = !es[es.length - 1].isIntersecting && SM.lean() && scrollY > innerHeight;
    // the height held for it is that of what is in it, without its own padding, which it keeps
    // (its height as the page keeps it, and its padding, read once for each width, so that nothing is laid out for it here)
    if (away) {
      if (hero._padW !== SM.vw) { const c = getComputedStyle(hero); hero._padW = SM.vw; hero._pad = parseFloat(c.paddingTop) + parseFloat(c.paddingBottom); }
      hero.style.setProperty("--hh", `${SM.where(hero).h - hero._pad}px`);
    }
    hero.classList.toggle("far", away);
  }, { rootMargin: "150% 0px" }).observe(hero);
  // a phone turned on its side lays its stops out afresh, so their heights are read again
  SM.COLUMN.addEventListener("change", settle);
})();
