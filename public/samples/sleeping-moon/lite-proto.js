/* Finds the phones and tablets that cannot keep up (lite.js has the ones that say so themselves).
   The frames are timed for the first moments of the visit, and after that only while the page is being scrolled. A
   stretch is 32 frames, or nine tenths of a second where a phone draws fewer. Two slow stretches one after the other, or
   three in a scroll, make the page as light as it goes (.slow) for this visit, from where it stands, and for the visits
   of the next two weeks. A stretch is judged by its middle frame, so one long frame, a
   picture arriving or a stop being laid out, never counts as a slow phone. (A phone of the middle sort, scrolled hard for
   the first time, has two stretches of 28ms in a row now and then; a weak one has 40 and more, one after another.) */
(() => {
  const slow = () => document.documentElement.classList.contains("slow");
  if (!matchMedia("(pointer: coarse)").matches || slow() || /[?&]lite=0/.test(location.search)) return;
  // an iPhone saving its battery draws thirty frames a second however little there is to draw, so there only slower counts
  const SLOW = /iPhone|iPad/.test(navigator.userAgent) ? 38 : 29;
  let raf = 0, was = 0, until = 0, bad = 0, run = [], took = 0;
  const step = (now) => {
    raf = 0;
    if (slow()) return;
    const d = now - was;
    if (was && d < 400) { run.push(d); took += d; }
    was = now;
    if (run.length >= 32 || (took > 900 && run.length > 6)) {
      const mid = run.sort((a, b) => a - b)[run.length >> 1];
      run = []; took = 0;
      bad = mid > SLOW ? bad + 1 : 0;
      if (bad > (now < until ? 1 : 2)) { try { localStorage.setItem("lite", Date.now()); } catch (e) {} SM.goLite(); return; }
    }
    if (now < until || SM.scrolling()) raf = requestAnimationFrame(step); else was = 0;
  };
  const watch = () => { if (!raf && !slow() && !document.documentElement.classList.contains("loading")) { was = 0; raf = requestAnimationFrame(step); } };
  addEventListener("scroll", watch, { passive: true });
  // (the first second is left out: the page is still putting its pictures in place)
  SM.afterOpen(() => setTimeout(() => { if (scrollY > innerHeight) return; until = performance.now() + 4000; watch(); }, 1000));
})();
