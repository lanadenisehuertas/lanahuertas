/* Prototype: the words for each piece of work, and the Brands room's way into the page of every brand.
   Each poster and film carries a short description, as written for the live site (lib/content.ts); each app carries
   its fuller paragraph from DATA in place of its one-line summary. The caption code in rooms.js names the piece; this
   layer follows the name and sets the description under it. */
(() => {
  const { $, $$ } = SM;
  /* one short line each: what the picture cannot say itself (who it was for, how it was made, what came of it), never a
     description of the picture beside it */
  const DESC = {
    "acm-ignition": "For an officer engagement series.",
    "techibig": "Key art for Valentine's Day.",
    "cs-night": "The performers for the chapter's 19th anniversary, a masquerade ball.",
    "handog-ngiti": "The council's Christmas celebration for service crews, security officers and student leaders.",
    "spooktechular": "For a Halloween event.",
    "back-to-school": "Students shared it far more than the usual announcement.",
    "pride-month": "For Pride Month, from one classroom photo.",
    "project-horizon": "For Akyat Kontra Polio, a charity hike.",
    "never-again": "For the Martial Law commemoration.",
    "solar-system-song": "I produced the music and cut the edit at the same time.",
    "horror-trailer": "For a horror short, cut to the sound design.",
    "basick-math": "An instructional series. I made its identity and logo too.",
    "nobody-mitski": "A visual interpretation of a Mitski song.",
    "brenia-18": "For an 18th birthday, from childhood photos to the present.",
    "arduino-trailer": "For my robotics club, in grade 12.",
    "self-portrait": "How women are talked about, and how that language sinks in. It ends on women from my own life.",
    "vb-hand-signals": "A referee's guide, styled like a sports-game broadcast.",
    "siyensikula": "Our class's entry to a science film contest. I co-wrote it, and edited with two classmates.",
    "breaking-barriers": "On Geraldine Roman, the first transgender woman elected to the Philippine Congress. My longest edit, with the most archival research.",
  };

  /** put a description under a caption's name, and keep it in step whenever the name changes */
  const follow = (name, cls, find) => {
    const at = () => {
      const t = $(name);
      if (!t) return false;
      const text = () => {
        // once the name is spelled out letter by letter (SM.letters) it holds its words twice, once whole for screen
        // readers and once as letters, so the whole copy is the one looked up: the doubled text matched no piece, and
        // the description went blank
        const d = find((t.querySelector(".vh")?.textContent ?? t.textContent).trim());
        let p = t.parentElement.querySelector("." + cls);
        if (!p) { p = document.createElement("p"); p.className = "say w-desc " + cls; t.parentElement.querySelector(".pk-meta").after(p); }
        // the title is rewritten for its letters' handover far more often than it changes: the description, and the
        // layouts its fitting takes, are touched only when the words themselves change
        if (p.textContent === d && p._fit) return;
        if (p.textContent !== d) p.textContent = d;
        p.hidden = !d;
        if (cls === "fr-d") { p._fit = true; fitFilm(p); } else p._fit = true;
      };
      text();
      new MutationObserver(text).observe(t, { childList: true, characterData: true, subtree: true });
      return true;
    };
    if (!at()) { const mo = new MutationObserver(() => { if (at()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
  };
  /* the films' words sit above the timeline: a long description is cut to as many lines as fit over it (it is all
     still there for screen readers, and the film itself is one link away), so it never runs into the ruler */
  const fitFilm = (p) => {
    const box = p.closest(".fr-text"), tl = box?.parentElement.querySelector(".fr-tl");
    if (!box || !tl) return;
    // fitted only once the films are near: measuring them while a phone skips their stop lays the whole stop out
    if (!p._near) { if (!p._waiting) { p._waiting = true; SM.whenNear(p, () => { p._near = true; fitFilm(p); }); } return; }
    p.style.display = "-webkit-box"; p.style.webkitBoxOrient = "vertical"; p.style.overflow = "hidden";
    const room = () => tl.offsetTop - 20 - (box.offsetTop + box.offsetHeight);
    /* each try lays the page out, so the count is worked out from one line: the room left under one line, over the height
       of a line, says how many more fit */
    p.style.webkitLineClamp = "1";
    const r1 = room(), lh = p.getBoundingClientRect().height;
    if (r1 < 0) { p.style.display = "none"; return; }
    p.style.webkitLineClamp = String(Math.min(9, 1 + Math.floor((r1 + 1) / Math.max(1, lh))));
  };
  addEventListener("resize", () => { const p = $(".fr-d"); if (p) fitFilm(p); });
  const byTitle = (list) => (t) => { const it = list.find((x) => x.t === t); return (it && DESC[it.id]) || ""; };
  follow(".po-t", "po-d", byTitle(DATA.posters));
  follow(".fr-t", "fr-d", byTitle(DATA.films));

  /* the apps: the fuller paragraph in place of the one-line summary, set as each board is built */
  const apps = () => $$("#products .r-board.app").forEach((b) => {
    if (b._desc) return;
    const p = DATA.products.find((x) => b.id === "app-" + x.id), say = $(".say", b);
    if (!p || !say) return;
    b._desc = true; say.textContent = p.p; say.classList.add("w-desc");
  });
  /* the Brands room: each brand opens the page of them all, at that brand */
  const brands = () => $$('#brands a[href^="brand.html?b="]').forEach((a) => {
    a.href = "brands-proto.html#" + new URL(a.href).searchParams.get("b");
    // where Lana assisted (a job in data.js), the branding is not called hers
    const b = DATA.brands.find((x) => a.href.endsWith("#" + x.slug));
    a.textContent = b?.job ? "See the pieces" : "See the full branding";
  });
  const watch = (sel, fn) => { const el = $(sel); if (!el) return; fn(); new MutationObserver(fn).observe(el, { childList: true, subtree: true }); };
  watch("#products", apps);
  watch("#brands", brands);
})();
