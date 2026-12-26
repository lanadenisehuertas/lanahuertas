/* One stop at a time.
   The page opens with only what can be seen: every stop below the moon's is skipped by the browser while it is far from
   the screen (content-visibility, lean-proto.css). Laid out all at once, they held a phone's first touch up for seconds.
   Once the page stands, each stop in turn, in an idle moment of its own, is laid out and its real height read, so the
   page keeps its length under the reader.
   Phones and tablets: a stop goes back to being skipped whenever it is far away. An iPhone keeps every picture and every layer a page
   has drawn until the page lets it go, and closes the tab without a word once they come to more than it will hold.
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
      if (SM.lean()) s.style.contentVisibility = "";
      SM.whenCalm(next);
    };
    SM.whenCalm(next);
  };
  // once the page and its rooms are standing, so each stop has the height its own script gives it
  Promise.all([SM.built, SM.roomReady]).then(settle, settle);
  /* The moon's stop, on phones and tablets: skipped while it is more than a screen and a half away */
  const hero = document.querySelector("main > .hero");
  if (hero) new IntersectionObserver((es) => {
    const away = !es[es.length - 1].isIntersecting && SM.lean() && scrollY > innerHeight;
    // the height held for it is that of what is in it, without its own padding, which it keeps
    if (away) { const c = getComputedStyle(hero); hero.style.setProperty("--hh", `${hero.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}px`); }
    hero.classList.toggle("far", away);
  }, { rootMargin: "150% 0px" }).observe(hero);
  // a phone turned on its side lays its stops out afresh, so their heights are read again
  SM.COLUMN.addEventListener("change", settle);
})();
