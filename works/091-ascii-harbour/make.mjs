// 091 — ASCII Harbour
// A moonlit harbour drawn only with monospace characters: every cell picks a glyph by brightness
// and a colour by what it belongs to (sky, moon, hills, sea, lighthouse). Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9101;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

const COLS = 150, ROWS = 54, CW = 8, LH = 14.4, TOP = 16;
const PXW = COLS * CW, PXH = ROWS * LH;
// value noise
const HN = Array.from({ length: 4096 }, () => rand());
const hash = (i, j) => HN[((i * 73856093) ^ (j * 19349663)) & 4095];
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}

const HOR = 33; // horizon row
const RAMP = " .'`:-~=+*#%@";
const ramp = (v) => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1))))];
const MOON = { x: 108, y: 9, r: 5.2 }; // in cells (x) / rows (y); r in rows

const grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => [" ", "#000"]));
const put = (c, r, ch, col) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) grid[r][c] = [ch, col]; };

const ridgeFar = (c) => HOR - 0.5 - 10 * Math.exp(-(((c - 128) / 20) ** 2)) - 6 * Math.exp(-(((c - 86) / 14) ** 2)) - 3 * Math.exp(-(((c - 60) / 10) ** 2)) - vnoise(c * 0.3, 3) * 1.6;
const ridgeNear = (c) => HOR + 0.2 - 6 * Math.exp(-(((c - 142) / 12) ** 2)) - 2.5 * Math.exp(-(((c - 104) / 9) ** 2)) - vnoise(c * 0.4, 9) * 1.2;

for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const dx = (c - MOON.x) * CW, dy = (r - MOON.y) * LH, d = Math.hypot(dx, dy) / LH;
  if (r < HOR) {
    // sky
    let v = 0.01 + 0.2 * Math.pow(r / HOR, 4);
    let col = r < HOR * 0.5 ? "#3d4c78" : "#6a5a8a";
    if (d < MOON.r) {
      const crater = vnoise(c * 0.5, r * 0.9) > 0.62 ? -0.25 : 0;
      v = 0.96 + crater; col = crater ? "#d9c58e" : "#fff1c4";
    } else if (d < MOON.r + 3) { v = Math.max(v, 0.35 * Math.exp(-(d - MOON.r) / 1.2)); col = "#b9a8d8"; }
    // thin clouds
    const cl = vnoise(c * 0.06, r * 0.5 + 40) * vnoise(c * 0.02 + 7, r * 0.2);
    if (cl > 0.47 && r > 4 && r < HOR - 10 && d > MOON.r + 1) { v = Math.max(v, (cl - 0.42) * 2.2); col = d < MOON.r + 14 ? "#d8c8a4" : "#7f74a6"; }
    let ch = ramp(v);
    if (ch === " " && rand() < 0.018 && d > MOON.r + 4) { ch = rand() < 0.8 ? "." : rand() < 0.5 ? "+" : "*"; col = "#cfd6ff"; }
    if (r > ridgeFar(c)) { ch = vnoise(c * 0.4, r * 0.6) > 0.5 ? ":" : "."; col = "#4a5f8c"; if (r - ridgeFar(c) < 1) { ch = "^"; col = "#8fa4d4"; } }
    if (r > ridgeNear(c)) { ch = vnoise(c * 0.5, r) > 0.45 ? "#" : "%"; col = "#2b3a5c"; if (r - ridgeNear(c) < 1) { ch = c % 3 ? "A" : "^"; col = "#5f7aa8"; } }
    put(c, r, ch, col);
  } else {
    // sea
    const depth = (r - HOR) / (ROWS - HOR);
    const w = vnoise(c * 0.18, r * 1.3) ;
    let ch = " ", col = "#24506e";
    if (w > 0.55 - depth * 0.2) { ch = w > 0.72 ? "~" : "-"; col = depth > 0.5 ? "#3b7fa1" : "#2c6585"; }
    // moon path
    const spread = 2 + (r - HOR) * 0.75;
    const off = Math.abs(c - MOON.x + Math.sin(r * 1.7) * 1.5);
    if (off < spread && vnoise(c * 0.6, r * 2.1) > 0.25 + off / spread * 0.5) { ch = off < spread * 0.35 ? "=" : "~"; col = off < spread * 0.4 ? "#ffe9b0" : "#c9b77d"; }
    // reflection of the hills
    if (r - HOR < 3 && ridgeNear(c) < HOR - 2 && vnoise(c * 0.8, r * 3) > 0.4) { ch = "-"; col = "#2b3a5c"; }
    put(c, r, ch, col);
  }
}

// lighthouse rock and tower
const LX = 22;
for (let r = HOR - 3; r < HOR + 4; r++) {
  const half = 4 + (r - HOR + 3) * 2.2;
  for (let c = Math.round(LX - half); c <= Math.round(LX + half + 3); c++) {
    const edge = c - (LX - half) < 1.2 || LX + half + 3 - c < 1.2;
    put(c, r, edge ? (c < LX ? "/" : "\\") : vnoise(c, r * 2) > 0.5 ? "@" : "%", r >= HOR ? "#1f2a40" : "#3a3f55");
  }
}
const towerTop = HOR - 20;
for (let r = towerTop; r < HOR - 3; r++) {
  const t = (r - towerTop) / (HOR - 3 - towerTop), half = Math.round(1.5 + t * 1.6);
  const band = Math.floor((r - towerTop) / 3) % 2;
  for (let c = LX - half; c <= LX + half + 1; c++) {
    const ch = c === LX - half ? "[" : c === LX + half + 1 ? "]" : band ? "#" : "=";
    put(c, r, ch, band ? "#c8483d" : "#ece3d0");
  }
}
put(LX - 1, HOR - 8, "[", "#f2c46b"); put(LX, HOR - 8, "]", "#f2c46b"); // door-ish window
for (let c = LX - 2; c <= LX + 3; c++) put(c, towerTop - 1, "_", "#ece3d0");
put(LX - 2, towerTop - 2, "|", "#ece3d0"); put(LX + 3, towerTop - 2, "|", "#ece3d0");
put(LX - 1, towerTop - 2, "(", "#ffd76a"); put(LX, towerTop - 2, "@", "#fff3b0"); put(LX + 1, towerTop - 2, "@", "#fff3b0"); put(LX + 2, towerTop - 2, ")", "#ffd76a");
put(LX - 1, towerTop - 3, "/", "#ece3d0"); put(LX, towerTop - 3, "^", "#ece3d0"); put(LX + 1, towerTop - 3, "^", "#ece3d0"); put(LX + 2, towerTop - 3, "\\", "#ece3d0");
// beam sweeping right
for (let k = 4; k < 70; k++) {
  const rr = towerTop - 2 - k * 0.12;
  for (const s of [-1, 0, 1]) {
    const r = Math.round(rr + s * (0.3 + k * 0.045));
    const c = LX + 2 + k;
    if (grid[r] && grid[r][c] && (grid[r][c][0] === " " || ".'`".includes(grid[r][c][0])) && rand() < 1 - k / 75) put(c, r, s ? "." : "-", "#f6d98a");
  }
}
// boats
function stamp(c0, r0, lines, col) {
  lines.forEach((ln, j) => [...ln].forEach((ch, i) => { if (ch !== " ") put(c0 + i, r0 + j, ch, typeof col === "function" ? col(ch) : col); }));
}
const boatCol = (ch) => (ch === "|" ? "#a88a62" : "/\\".includes(ch) && false ? "" : ch === "~" ? "#2c6585" : "#e7dcc4");
stamp(58, HOR - 5, ["    |\\", "    | \\", "    |__\\", " ___|____", " \\______/", "  ~~  ~~"], (ch) => (ch === "_" || ch === "/" && false ? "#e7dcc4" : ch === "~" ? "#3b7fa1" : ch === "|" ? "#a88a62" : "#e7dcc4"));
stamp(84, HOR + 6, ["  |\\", "  |_\\", "\\____/", " ~ ~~"], (ch) => (ch === "~" ? "#3b7fa1" : ch === "|" ? "#a88a62" : "#cfc3a8"));
// lamp reflection on the water under the lighthouse
for (let r = HOR + 4; r < HOR + 14; r++) if (rand() < 0.8) put(LX + Math.round(Math.sin(r) * 1.5), r, r % 2 ? "~" : "=", "#c9a44f");
// pier posts
for (let c = 30; c < 52; c++) put(c, HOR, c % 4 === 0 ? "|" : "=", "#7a6248");
for (let c = 32; c < 52; c += 4) { put(c, HOR + 1, "|", "#5a4834"); put(c, HOR + 2, "'", "#3b7fa1"); }

// emit rows: one <text> per row, one <tspan> per colour run
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
<title>ASCII Harbour</title>
<defs><radialGradient id="g" cx="0.72" cy="0.2" r="0.7"><stop offset="0" stop-color="#1a1d33"/><stop offset="1" stop-color="#07080f"/></radialGradient></defs>
<rect width="1200" height="800" fill="url(#g)"/>
<g font-family="ui-monospace, Menlo, Consolas, monospace" font-size="13.3" xml:space="preserve">`);
for (let r = 0; r < ROWS; r++) {
  const row = grid[r];
  let s = "", cur = null, buf = "";
  for (let c = 0; c < COLS; c++) {
    const [ch, col] = row[c];
    const cc = ch === " " ? cur : col;
    if (cc !== cur && buf) { s += cur ? `<tspan fill="${cur}">${esc(buf)}</tspan>` : esc(buf); buf = ""; }
    cur = cc; buf += ch;
  }
  if (buf) s += cur ? `<tspan fill="${cur}">${esc(buf)}</tspan>` : esc(buf);
  out.push(`<text xml:space="preserve" x="0" y="${(TOP + r * LH + 10).toFixed(1)}" textLength="${PXW}" lengthAdjust="spacing">${s}</text>`);
}
out.push(`</g>`);
out.push(`<text x="1188" y="792" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="#cfd6ff" opacity="0.4">thira-gallery · 091</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
