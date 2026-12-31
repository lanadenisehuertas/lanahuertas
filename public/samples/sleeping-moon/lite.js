/* A lighter page for phones. Set into the head by the build (scripts/moon/build.mjs), so it is
   decided before anything is drawn.
   A phone's graphics chip has to put the whole screen together again for every small thing that moves, and the page
   lays many see-through sheets over one another. On the root, .lite holds everything that moves by itself, lets the
   films wait for a tap and drops the sheets that only tint (lite.css); .flat plays the intro with a light room, one
   solid picture and a few small cut-outs in place of its 3D layers (buildLite, room-proto.js). Every phone has both: a touch screen whose short side
   is 600px or less, however it is held.
   .slow leaves out the works' backdrops as well. A phone or tablet is slow from the start when it says it is old or
   small, or when it was found slow in the last two weeks; any other is timed as it is used (lite-proto.js), and a slow
   tablet is made light too. ?lite, ?lite=slow and ?lite=0 set it by hand, for checking. */
(() => {
  const root = document.documentElement, is = (q) => matchMedia(q).matches, ask = /[?&]lite(=0|=slow)?(&|$)/.exec(location.search);
  if (!is("(pointer: coarse)") && !ask) return;
  const phone = is("(pointer: coarse)") && Math.min(screen.width, screen.height) <= 600;
  let slow = false;
  try { slow = Date.now() - (+localStorage.getItem("lite") || 0) < 12096e5; } catch (e) {}
  const ua = navigator.userAgent, ios = /(?:iPhone|iPad).* OS (\d+)_/.exec(ua), droid = /Android (\d+)/.exec(ua);
  const old = ios ? +ios[1] < 16 : !!droid && (+droid[1] < 10 || navigator.hardwareConcurrency <= 4) || navigator.deviceMemory <= 2;
  if (ask ? ask[1] === "=0" : !phone && !slow && !old) return;
  root.classList.add("lite");
  if (ask ? ask[1] : slow || old) root.classList.add("slow");
  if (phone || is("(max-width: 760px) and (orientation: portrait)")) root.classList.add("flat");
})();
