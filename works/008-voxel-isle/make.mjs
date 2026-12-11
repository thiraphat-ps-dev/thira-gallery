// 008 — Voxel Isle
// An isometric island of block columns, heights from noise, painted back to front.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 808;
const W = 1200, H = 800, N = 26, TW = 22, TH = 11, UH = 10, SEA = 2;
const OX = W / 2, OY = 150;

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

// Heights
const hgt = [];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const dx = (i - N / 2 + 0.5) / (N / 2), dy = (j - N / 2 + 0.5) / (N / 2);
  const d = Math.hypot(dx, dy);
  const n = perlin(i * 0.16, j * 0.16) + 0.5 * perlin(i * 0.33 + 7, j * 0.33 + 3);
  hgt.push(Math.max(1, Math.round((1.05 - d * 1.15 + n * 0.6) * 12)));
}
const H_ = (i, j) => hgt[j * N + i];

const mat = (h) =>
  h <= SEA ? { top: "#4aa3d8", l: "#2f7fb5", r: "#256a99" } :
  h === 3 ? { top: "#f0dca0", l: "#d6bd7c", r: "#c0a466" } :
  h <= 6 ? { top: "#79c159", l: "#8b6a43", r: "#74583a" } :
  h <= 8 ? { top: "#4e9a48", l: "#7a5c3c", r: "#654b32" } :
  h <= 10 ? { top: "#9a978f", l: "#7d7a73", r: "#68655f" } :
  { top: "#f6f7fb", l: "#c9cbd6", r: "#b0b3c2" };

const sx = (i, j) => OX + (i - j) * TW;
const sy = (i, j, h) => OY + (i + j) * TH - h * UH;
const f = (n) => Math.round(n * 10) / 10;
const pts = (a) => a.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Voxel Isle</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f2"/><stop offset="1" stop-color="#f4ecd9"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

// Clouds (flat isometric slabs)
for (const [x, y, w] of [[180, 120, 110], [960, 90, 140], [1020, 560, 90], [140, 520, 80]]) {
  out.push(`<g opacity="0.85"><polygon points="${pts([[x, y], [x + w, y + w / 2], [x + w - 30, y + w / 2 + 15], [x - 30, y + 15]])}" fill="#ffffff"/><polygon points="${pts([[x - 30, y + 15], [x + w - 30, y + w / 2 + 15], [x + w - 30, y + w / 2 + 21], [x - 30, y + 21]])}" fill="#dcecf3"/></g>`);
}

function prism(i, j, h, m, base = 0) {
  const x = sx(i, j), y = sy(i, j, h), yb = sy(i, j, base);
  const top = [[x, y - TH], [x + TW, y], [x, y + TH], [x - TW, y]];
  out.push(`<polygon points="${pts(top)}" fill="${m.top}"/>`);
  if (h > base) {
    out.push(`<polygon points="${pts([[x - TW, y], [x, y + TH], [x, yb + TH], [x - TW, yb]])}" fill="${m.l}"/>`);
    out.push(`<polygon points="${pts([[x + TW, y], [x, y + TH], [x, yb + TH], [x + TW, yb]])}" fill="${m.r}"/>`);
    // strata lines, one per block level
    let d = "";
    for (let k = base + 1; k < h; k++) { const yy = sy(i, j, k); d += `M${f(x - TW)} ${f(yy)}L${f(x)} ${f(yy + TH)}L${f(x + TW)} ${f(yy)}`; }
    if (d) out.push(`<path d="${d}" stroke="#000" stroke-opacity="0.12" fill="none"/>`);
  }
}

function tree(x, y) {
  out.push(`<polygon points="${pts([[x - 2, y], [x + 2, y + 1], [x + 2, y - 8], [x - 2, y - 9]])}" fill="#6b4a2c"/>`);
  out.push(`<polygon points="${pts([[x, y - 30], [x + 10, y - 8], [x, y - 3], [x - 10, y - 8]])}" fill="#2f7a3c"/><polygon points="${pts([[x, y - 30], [x + 10, y - 8], [x, y - 3]])}" fill="#25632f"/>`);
}
function house(x, y) {
  out.push(`<polygon points="${pts([[x - 12, y - 4], [x, y + 2], [x, y - 12], [x - 12, y - 18]])}" fill="#efe6d8"/>`);
  out.push(`<polygon points="${pts([[x + 10, y - 3], [x, y + 2], [x, y - 12], [x + 10, y - 17]])}" fill="#d6ccbc"/>`);
  out.push(`<polygon points="${pts([[x - 13, y - 17], [x - 3, y - 30], [x + 11, y - 22], [x, y - 11]])}" fill="#d0503a"/>`);
  out.push(`<polygon points="${pts([[x - 3, y - 30], [x + 11, y - 22], [x + 11, y - 16]])}" fill="#a83c2a"/>`);
  out.push(`<rect x="${f(x + 3)}" y="${f(y - 9)}" width="3" height="5" fill="#5a3a24"/>`);
}

// Back to front
for (let s = 0; s < N * 2 - 1; s++) for (let i = 0; i < N; i++) {
  const j = s - i;
  if (j < 0 || j >= N) continue;
  const h = H_(i, j);
  if (h <= SEA) {
    prism(i, j, SEA, mat(SEA), Math.max(0, SEA - 1));
    if (rand() < 0.08) { const x = sx(i, j), y = sy(i, j, SEA); out.push(`<path d="M${f(x - 8)} ${f(y)}h8" stroke="#e8f6ff" stroke-width="1.5" stroke-linecap="round"/>`); }
    continue;
  }
  prism(i, j, h, mat(h));
  const x = sx(i, j), y = sy(i, j, h);
  if (h >= 5 && h <= 8 && rand() < 0.35) tree(x + (rand() - 0.5) * 8, y + 2);
  else if (h === 4 && rand() < 0.12) house(x, y + 3);
}

// A little sailboat in the shallows
const bxp = sx(22, 6), byp = sy(22, 6, SEA);
out.push(`<polygon points="${pts([[bxp - 14, byp - 2], [bxp + 14, byp - 2], [bxp + 9, byp + 5], [bxp - 9, byp + 5]])}" fill="#7a4a2a"/>`);
out.push(`<polygon points="${pts([[bxp, byp - 32], [bxp, byp - 4], [bxp + 14, byp - 6]])}" fill="#ffffff"/><line x1="${f(bxp)}" y1="${f(byp - 34)}" x2="${f(bxp)}" y2="${f(byp - 2)}" stroke="#3a2a1a" stroke-width="1.5"/>`);

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a2420" opacity="0.45">thira-gallery · 008</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
