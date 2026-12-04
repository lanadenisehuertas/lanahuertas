// Draws the intro room's planes ahead of time, so the page does not have to (room-proto.js, rasterize). From the
// repository root:
//
//     node scripts/moon/planes.mjs
//
// build.mjs runs it after writing the bundles; commit what it writes to public/samples/sleeping-moon/art/room/planes/.
//
// It serves public/ on a free port, opens the home page in headless Chrome once per room (tall, side, wide), and asks
// the page for its drawings (window.__roomPlanes), so the pictures are made by the same code, and the same kind of
// canvas, that would draw them for a visitor. Each file is a lossless WebP (written by Pillow, as variants.py is: it
// comes out many times smaller than the canvas's own) named by a hash of the drawing in it.
// Files no room asks for any more are removed. Chrome is found in its usual places, or at CHROME_PATH, and Python at
// PYTHON or on the path; without either the step is skipped with a warning, and a page whose file is missing draws that
// plane itself.

import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PUBLIC = join(ROOT, "public");
const SITE = "/samples/sleeping-moon";
const OUT = join(PUBLIC, "samples", "sleeping-moon", "art", "room", "planes");
// one window for each room: a phone held upright, a phone on its side, a desktop
const ROOMS = { tall: [390, 844, true], side: [844, 390, true], wide: [1440, 900, false] };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4" };

const CHROME = [process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find((p) => p && existsSync(p));

const PYTHON = process.env.PYTHON || "python";
const ENCODE = "import io,sys; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA').save(sys.stdout.buffer,'WEBP',lossless=True,quality=100,method=6)";
function webp(png) {
  const r = spawnSync(PYTHON, ["-c", ENCODE], { input: png, maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`could not write a WebP:
${r.stderr}`);
  return r.stdout;
}

/** serves public/ the way next.config.ts does for the home page: "/" is the page, and unknown paths fall into its folder */
function serve() {
  const find = (u) => {
    const f = join(PUBLIC, normalize(decodeURIComponent(u)));
    try { return f.startsWith(PUBLIC) && statSync(f).isFile() ? f : null; } catch { return null; }
  };
  const server = createServer((req, res) => {
    const u = req.url.split("?")[0], f = u === "/" ? find(`${SITE}/magic-proto.html`) : find(u) || find(SITE + u) || find("/samples" + u);
    if (!f) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[extname(f)] || "application/octet-stream" });
    res.end(readFileSync(f));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

/** a page of a headless Chrome of its own, spoken to over the DevTools protocol */
async function open() {
  const profile = mkdtempSync(join(tmpdir(), "moon-planes-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let page;
  for (let i = 0; i < 200 && !page; i++) {
    await wait(100);
    try {
      const port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
      page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
    } catch {}
  }
  const close = async () => {
    chrome.kill();
    await new Promise((r) => (chrome.exitCode === null ? chrome.once("exit", r) : r()));
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {}
  };
  if (!page) { await close(); throw new Error("headless Chrome did not start"); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done, fail) => { ws.onopen = done; ws.onerror = fail; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data), w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    m.error ? w[1](new Error(m.error.message)) : w[0](m.result);
  };
  const send = (method, params = {}) => new Promise((done, fail) => { waiting.set(++id, [done, fail]); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, run, wait, close: async () => { ws.close(); await close(); } };
}

export async function bake() {
  if (!CHROME) { console.warn("room planes not baked: Chrome not found (set CHROME_PATH)"); return; }
  if (spawnSync(PYTHON, ["-c", "import PIL"]).status !== 0) { console.warn("room planes not baked: Python with Pillow not found (set PYTHON)"); return; }
  const server = await serve(), page = await open();
  const used = new Set();
  try {
    mkdirSync(OUT, { recursive: true });
    for (const [room, [width, height, mobile]] of Object.entries(ROOMS)) {
      await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 3 : 1, mobile });
      await page.send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/?bake=${room}` });
      let ready = false;
      for (let i = 0; i < 300 && !ready; i++) {
        await page.wait(100);
        ready = await page.run(`location.search === "?bake=${room}" && document.readyState === "complete" && !!window.__roomPlanes && !!document.querySelector(".rm-stage img[data-ras]")`).catch(() => false);
      }
      if (!ready) throw new Error(`the ${room} room was not built`);
      let bytes = 0, files = 0;
      for (const [file, url] of await page.run("window.__roomPlanes()")) {
        const name = file.split("/").pop(), path = join(OUT, name);
        if (used.has(name)) continue;
        used.add(name);
        // a file is named by its drawing, so one already there is left as it is
        if (!existsSync(path)) writeFileSync(path, webp(Buffer.from(url.slice(url.indexOf(",") + 1), "base64")));
        files++; bytes += statSync(path).size;
      }
      console.log(`room planes: ${room} ${files} files, ${(bytes / 1024).toFixed(1)} KB`);
    }
    for (const f of readdirSync(OUT)) if (/^[0-9a-f]{8}\.webp$/.test(f) && !used.has(f)) { unlinkSync(join(OUT, f)); console.log(`removed art/room/planes/${f}`); }
  } finally {
    await page.close();
    server.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) await bake();
