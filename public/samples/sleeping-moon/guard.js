/* A way through for every visitor, whatever goes wrong. Set into the head of the pages that are drawn by script (the
   build puts it there, scripts/moon/build.mjs), so it needs no file of its own and stands before all the others.
   1. A picture that does not come is asked for again, twice, and once more when the line is back.
   2. A stylesheet or script that does not come, or a script that stops half way, loads the page again once. If that does
      not help, the visitor is taken to the Full portfolio, which is plain pages and needs none of it. Without this, one
      lost file left the page blank, or shut behind its loading moon.
   3. A phone that runs out of memory closes the page and opens it again by itself. The second time it opens at the stop
      it was on, without the room, and with less moving (the visitor's own switch turns it back on); after that it opens
      the Full portfolio. A page closed or left in the ordinary way says so first, so only a crash is taken for one. */
(() => {
  const root = document.documentElement, PLAIN = "/works", home = location.pathname === "/" || /magic-proto/.test(location.pathname);
  const get = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch (e) { return false; } };

  /* 1 */
  const again = (im) => {
    if (!im.isConnected || !im.getAttribute("src") || (im.complete && im.naturalWidth)) return;
    im.src = im.getAttribute("src");   // asks afresh, a srcset or a picture's sources too
  };
  /* 2 */
  let done = false;
  const rescue = () => {
    if (done) return;
    done = true;
    if (navigator.onLine === false) { addEventListener("online", () => location.reload(), { once: true }); return; }
    // the count is kept for this visit; where nothing can be kept, a reload could go on for ever
    if (!get("tried") && put("tried", "1")) { setTimeout(() => location.reload(), 500); return; }
    put("tried", null);
    location.replace(PLAIN);
  };
  addEventListener("error", (e) => {
    const t = e.target;
    if (!t || !t.localName) return;
    if (t.localName === "img") {
      const n = (t._tries = (t._tries || 0) + 1);
      if (n < 3 && !/^(data|blob):/.test(t.getAttribute("src") || "data:")) setTimeout(again, n * 1500, t);
    } else if ((t.localName === "script" && t.getAttribute("src") && !t._late) || (t.localName === "link" && t.rel === "stylesheet")) rescue();
  }, true);
  addEventListener("online", () => document.querySelectorAll("img").forEach((im) => { if (im.complete && !im.naturalWidth) { im._tries = 0; again(im); } }));
  addEventListener("DOMContentLoaded", () => {
    // every script has had its turn by now: what they leave behind says whether each came to its end
    if (typeof SM === "undefined" || (home && !(SM.rooms && SM.roomReady && SM.chart))) return rescue();
    if (!home) { put("tried", null); return; }
    SM.onStop((s) => s && put("at", s.id));
    // the veil is lifted by a script, a frame at a time; should that ever stop, it is lifted here
    const free = () => {
      if (!root.classList.contains("loading")) { put("tried", null); return; }
      if (document.hidden) { setTimeout(free, 3000); return; }
      root.classList.remove("loading");
      const veil = document.getElementById("veil"); if (veil) veil.remove();
    };
    setTimeout(free, 12000);
  });
  /* 3 */
  if (home && matchMedia("(pointer: coarse)").matches) {
    if (get("open")) {
      const n = (+get("fell") || 0) + 1, at = get("at");
      if (n > 1) { put("fell", null); put("open", null); location.replace(PLAIN); return; }
      put("fell", String(n)); put("quiet", "1");
      try { localStorage.setItem("lite", Date.now()); } catch (e) {}   // and light from now on (lite.js)
      try { history.replaceState(null, "", "#" + (at && at !== "moon" ? at : "products")); } catch (e) {}
    }
    const on = () => put("open", document.hidden ? null : "1");
    on();
    document.addEventListener("visibilitychange", on);
    addEventListener("pageshow", on);
    addEventListener("pagehide", () => put("open", null));
    // a page that has stood for two minutes is well: a crash after that is counted from the start
    setTimeout(() => put("fell", null), 120000);
  }
})();
