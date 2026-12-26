// Contact sheet of rendered works, for checking many pieces at once with headless Chrome or Edge.
// Run: node tools/sheet.mjs out.png 101 102 103      (ids)
//      node tools/sheet.mjs out.png 101-120 --cols=4 (range)
// One id gives a full-size 1200x800 render. Set BROWSER to the browser path if it is not found.
import { readdirSync, writeFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [out, ...rest] = process.argv.slice(2);
const ids = rest.filter((a) => !a.startsWith("--")).flatMap((a) => {
  const [from, to = from] = a.split("-").map(Number);
  return Array.from({ length: to - from + 1 }, (_, i) => String(from + i).padStart(3, "0"));
});
const dirs = readdirSync(join(root, "works")).filter((d) => ids.includes(d.slice(0, 3)) && existsSync(join(root, "works", d, "art.svg"))).sort();
if (!out || !dirs.length) { console.error("usage: node tools/sheet.mjs out.png <id|from-to>... [--cols=n]"); process.exit(1); }

const cols = Math.min(dirs.length, Number(rest.find((a) => a.startsWith("--cols="))?.slice(7) || 3));
const w = dirs.length === 1 ? 1200 : Math.floor(1800 / cols), h = Math.round((w * 2) / 3);
const label = dirs.length === 1 ? 0 : 22;
const cells = dirs.map((d) => `<figure><img src="${pathToFileURL(join(root, "works", d, "art.svg"))}">${label ? `<figcaption>${d}</figcaption>` : ""}</figure>`).join("");
const html = `<!DOCTYPE html><style>body{margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${w}px)}figure{margin:0}img{display:block;width:${w}px;height:${h}px}figcaption{font:14px/${label}px monospace;color:#ddd;padding-left:6px}</style>${cells}`;

const env = process.env;
const browser = [env.BROWSER, `${env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!browser) { console.error("no Chrome or Edge found; set BROWSER"); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), "sheet-"));
writeFileSync(join(tmp, "sheet.html"), html);
execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${join(tmp, "profile")}`, "--virtual-time-budget=10000",
  `--window-size=${w * cols},${(h + label) * Math.ceil(dirs.length / cols)}`, `--screenshot=${resolve(out)}`, pathToFileURL(join(tmp, "sheet.html")).href], { stdio: "ignore" });
try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
console.log(`${out}: ${dirs.length} works`);
