// 005 — Contour Island
// An invented island as a survey map: a noise heightmap traced with marching squares.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 505;
const W = 1200, H = 800, STEP = 5;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

const P = new Uint8Array(512);
{
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const G = Array.from({ length: 256 }, () => { const a = rand() * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function perlin(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const g = (ix, iy, dx, dy) => { const v = G[P[(P[ix & 255] + iy) & 255]]; return v[0] * dx + v[1] * dy; };
  const u = fade(xf), v = fade(yf);
  const a = g(xi, yi, xf, yf) + u * (g(xi + 1, yi, xf - 1, yf) - g(xi, yi, xf, yf));
  const b = g(xi, yi + 1, xf, yf - 1) + u * (g(xi + 1, yi + 1, xf - 1, yf - 1) - g(xi, yi + 1, xf, yf - 1));
  return a + v * (b - a);
}
const fbm = (x, y) => { let s = 0, a = 1, fq = 1; for (let o = 0; o < 5; o++) { s += a * perlin(x * fq, y * fq); a *= 0.5; fq *= 2.03; } return s; };

// Height: island-shaped falloff around two peaks, roughened by noise. 0 = sea level.
function height(x, y) {
  const nx = (x - 600) / 420, ny = (y - 410) / 300;
  const d = Math.hypot(nx, ny);
  const peak1 = Math.exp(-((x - 520) ** 2 + (y - 360) ** 2) / (2 * 140 ** 2));
  const peak2 = Math.exp(-((x - 760) ** 2 + (y - 470) ** 2) / (2 * 90 ** 2)) * 0.7;
  return 0.55 - d * 0.75 + fbm(x * 0.004, y * 0.004) * 0.45 + peak1 * 0.55 + peak2 * 0.45;
}

const cols = Math.ceil(W / STEP) + 1, rows = Math.ceil(H / STEP) + 1;
const field = new Float32Array(cols * rows);
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) field[j * cols + i] = height(i * STEP, j * STEP);
const at = (i, j) => field[j * cols + i];

// Marching squares → segments → chained polylines
function contour(level) {
  const segs = [];
  const lerp = (a, b, va, vb) => a + (b - a) * ((level - va) / (vb - va));
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    const x = i * STEP, y = j * STEP;
    const T = [lerp(x, x + STEP, a, b), y], R = [x + STEP, lerp(y, y + STEP, b, c)];
    const B = [lerp(x, x + STEP, d, c), y + STEP], L = [x, lerp(y, y + STEP, a, d)];
    const table = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T, R]], 5: [[L, T], [B, R]], 6: [[T, B]], 7: [[L, T]], 8: [[L, T]], 9: [[T, B]], 10: [[T, R], [L, B]], 11: [[T, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] };
    for (const s of table[idx]) segs.push(s);
  }
  const k = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const ends = new Map();
  segs.forEach((s, n) => { for (const p of s) { const kk = k(p); (ends.get(kk) || ends.set(kk, []).get(kk)).push(n); } });
  const used = new Uint8Array(segs.length);
  const lines = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    used[n] = 1;
    const line = [segs[n][0], segs[n][1]];
    for (const dir of [1, 0]) {
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0];
        const next = (ends.get(k(tip)) || []).find((m) => !used[m]);
        if (next === undefined) break;
        used[next] = 1;
        const s = segs[next];
        const other = k(s[0]) === k(tip) ? s[1] : s[0];
        dir ? line.push(other) : line.unshift(other);
      }
    }
    lines.push(line);
  }
  return lines;
}
const toPath = (lines, min = 3) => lines.filter((l) => l.length >= min).map((l) => "M" + l.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")).join("");

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Contour Island</title>
<defs>
  <filter id="paper" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0 0.22  0 0 0 0.09 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="#f1e8d4"/>`);

// Land tint under the lines
out.push(`<path d="${toPath(contour(0))}" fill="none"/>`);
const g = (lv, stroke, w, op) => out.push(`<path d="${toPath(contour(lv), 4)}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${op}" stroke-linejoin="round"/>`);

// Bathymetry: blue lines below sea level, fading with depth
for (let n = 1; n <= 9; n++) g(-n * 0.06, "#3f7fa6", n % 5 === 0 ? 1.4 : 0.8, (1 - n / 11).toFixed(2));
// Land: brown contours, every fifth one heavier
for (let n = 1; n <= 30; n++) {
  const lv = n * 0.045;
  g(lv, n > 20 ? "#7a3f22" : "#a0603a", n % 5 === 0 ? 1.6 : 0.7, n % 5 === 0 ? 0.95 : 0.7);
}
// Coastline last, strong
g(0, "#1d3d58", 2.4, 1);

// Summit markers at local maxima
let best = [];
for (let j = 2; j < rows - 2; j++) for (let i = 2; i < cols - 2; i++) {
  const v = at(i, j);
  if (v < 0.9) continue;
  let isMax = true;
  for (let dj = -2; dj <= 2 && isMax; dj++) for (let di = -2; di <= 2; di++) if ((di || dj) && at(i + di, j + dj) >= v) { isMax = false; break; }
  if (isMax) best.push({ x: i * STEP, y: j * STEP, v });
}
best = best.sort((a, b) => b.v - a.v).filter((p, i, arr) => arr.slice(0, i).every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 120)).slice(0, 3);
for (const p of best) {
  out.push(`<path d="M${p.x} ${p.y - 7}L${p.x + 6} ${p.y + 4}L${p.x - 6} ${p.y + 4}Z" fill="#7a3f22"/>`);
  out.push(`<text x="${p.x + 10}" y="${p.y + 4}" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="#5a2e18">${Math.round(p.v * 900)}</text>`);
}

// Map furniture: frame, graticule ticks, compass, title cartouche
out.push(`<g stroke="#2a2420" fill="none"><rect x="24" y="24" width="${W - 48}" height="${H - 48}" stroke-width="2"/><rect x="32" y="32" width="${W - 64}" height="${H - 64}" stroke-width="0.6"/></g>`);
out.push(`<g stroke="#2a2420" stroke-width="0.6">`);
for (let x = 100; x < W - 40; x += 100) out.push(`<line x1="${x}" y1="24" x2="${x}" y2="32"/><line x1="${x}" y1="${H - 32}" x2="${x}" y2="${H - 24}"/>`);
for (let y = 100; y < H - 40; y += 100) out.push(`<line x1="24" y1="${y}" x2="32" y2="${y}"/><line x1="${W - 32}" y1="${y}" x2="${W - 24}" y2="${y}"/>`);
out.push(`</g>`);
out.push(`<g transform="translate(1080 130)" fill="#2a2420">
  <circle r="34" fill="none" stroke="#2a2420" stroke-width="0.8"/>
  <path d="M0 -44 L7 0 L0 8 L-7 0Z"/><path d="M0 44 L7 0 L0 -8 L-7 0Z" fill="none" stroke="#2a2420"/>
  <text y="-50" text-anchor="middle" font-family="Georgia, serif" font-size="14">N</text>
</g>`);
out.push(`<g transform="translate(80 690)" font-family="Georgia, serif" fill="#2a2420">
  <text font-size="26" letter-spacing="6">KO THIRA</text>
  <text y="22" font-size="12" letter-spacing="2" opacity="0.75">an island that does not exist · contour interval 40 m</text>
  <g transform="translate(0 40)" stroke="#2a2420" stroke-width="1"><rect width="200" height="6" fill="none"/><rect width="50" height="6" fill="#2a2420"/><rect x="100" width="50" height="6" fill="#2a2420"/></g>
</g>`);

out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#paper)"/>`);
out.push(`<text x="${W - 40}" y="${H - 42}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a2420" opacity="0.45">thira-gallery · 005</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
