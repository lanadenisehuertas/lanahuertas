// Prints the CV page to public/Lana-Huertas-CV.pdf. Run it from the repository root after editing cv.html, with the
// site being served:
//
//     node scripts/moon/cv-pdf.mjs http://localhost:3000/cv
//
// It needs Chrome; set CHROME to its path if it is not in the usual place.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const url = process.argv[2] || "http://localhost:3000/cv";
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "Lana-Huertas-CV.pdf");
const chrome = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found; set CHROME to its path");
const profile = mkdtempSync(join(tmpdir(), "cv-pdf-"));
const r = spawnSync(chrome, ["--headless", "--disable-gpu", `--user-data-dir=${profile}`, "--no-pdf-header-footer",
  "--virtual-time-budget=8000", `--print-to-pdf=${out}`, url], { encoding: "utf8" });
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch {}
if (r.status !== 0) throw new Error(r.stderr);
console.log(`wrote ${out}`);
