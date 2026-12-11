// 002 — Monsoon Current
// Evenly spaced streamlines through a noise flow field, on warm paper.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 2026;
const W = 1200, H = 800;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const r = (a, b) => a + rand() * (b - a);

// Smooth value noise (2D) with a permutation table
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
const fbm = (x, y) => perlin(x, y) + 0.5 * perlin(x * 2.1, y * 2.1) + 0.25 * perlin(x * 4.3, y * 4.3);

// Flow direction: a broad diagonal current bent by noise, plus one big eddy
const EX = 760, EY = 380;
function angle(x, y) {
  let a = -0.35 + fbm(x * 0.0022, y * 0.0022) * 2.6;
  const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy);
  const pull = Math.exp(-(d * d) / (2 * 170 * 170));
  const swirl = Math.atan2(dy, dx) + Math.PI / 2;
  // blend toward the swirl direction near the eddy
  const ax = Math.cos(a) * (1 - pull) + Math.cos(swirl) * pull;
  const ay = Math.sin(a) * (1 - pull) + Math.sin(swirl) * pull;
  return Math.atan2(ay, ax);
}

// Occupancy grid keeps lines evenly spaced (Jobard–Lefer style)
const SEP = 6, CELL = SEP;
const gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL);
const grid = Array.from({ length: gw * gh }, () => []);
const cellOf = (x, y) => Math.floor(y / CELL) * gw + Math.floor(x / CELL);
function free(x, y, sep, owner) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    if (i < 0 || j < 0 || i >= gw || j >= gh) continue;
    for (const p of grid[j * gw + i]) if (p[2] !== owner && (p[0] - x) ** 2 + (p[1] - y) ** 2 < sep * sep) return false;
  }
  return true;
}

const palette = [
  { c: "#1f3a5f", w: 0.34 }, // indigo
  { c: "#2f6f73", w: 0.26 }, // river teal
  { c: "#8fb3a8", w: 0.14 }, // pale jade
  { c: "#c9973f", w: 0.16 }, // turmeric
  { c: "#b5432f", w: 0.06 }, // vermilion
  { c: "#2a2420", w: 0.04 }, // ink
];
function pick() {
  let t = rand();
  for (const p of palette) { if ((t -= p.w) <= 0) return p.c; }
  return palette[0].c;
}

// Reserve the seal so the current flows around it
const SEAL = { x: 150, y: 140, r: 46 };
for (let a = 0; a < Math.PI * 2; a += 0.05) for (let rr = 0; rr <= SEAL.r + 4; rr += 4) {
  const x = SEAL.x + Math.cos(a) * rr, y = SEAL.y + Math.sin(a) * rr;
  if (x >= 0 && y >= 0 && x < W && y < H) grid[cellOf(x, y)].push([x, y, -2]);
}

const STEP = 3;
const lines = [];
for (let n = 0; n < 9000 && lines.length < 1600; n++) {
  const sx = r(0, W), sy = r(0, H);
  const id = n;
  if (!free(sx, sy, SEP, -1)) continue;
  const trace = (dir) => {
    const pts = [];
    let x = sx, y = sy;
    for (let k = 0; k < 260; k++) {
      const a = angle(x, y);
      x += Math.cos(a) * STEP * dir; y += Math.sin(a) * STEP * dir;
      if (!free(x, y, SEP * 0.7, id)) break;
      pts.push([x, y]);
    }
    return pts;
  };
  const pts = [...trace(-1).reverse(), [sx, sy], ...trace(1)];
  if (pts.length < 12) continue;
  for (const p of pts) grid[cellOf(p[0], p[1])].push([p[0], p[1], id]);
  lines.push(pts);
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Monsoon Current</title>
<defs>
  <radialGradient id="paper" cx="0.5" cy="0.45" r="0.75">
    <stop offset="0" stop-color="#f6efe1"/>
    <stop offset="1" stop-color="#e7dcc6"/>
  </radialGradient>
  <filter id="grain" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.10 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="bleed"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#paper)"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#bleed)">`);

// Thicker, lighter strokes first; thin ink strokes on top
lines.sort(() => rand() - 0.5);
for (const pts of lines) {
  const len = pts.length;
  const w = Math.min(3.4, 0.6 + len / 90) * r(0.7, 1.1);
  const col = pick();
  let d = `M${pts[0][0].toFixed(0)} ${pts[0][1].toFixed(0)}`;
  for (let i = 2; i < len; i += 2) d += `L${pts[i][0].toFixed(0)} ${pts[i][1].toFixed(0)}`;
  out.push(`<path d="${d}" stroke="${col}" stroke-width="${w.toFixed(1)}" opacity="${r(0.55, 0.95).toFixed(2)}"/>`);
}
out.push(`</g>`);

// A single vermilion sun-seal, like a stamp in the calm upper corner
out.push(`<g transform="translate(${SEAL.x} ${SEAL.y})">
  <circle r="46" fill="#b5432f" opacity="0.92"/>
  <circle r="46" fill="none" stroke="#f6efe1" stroke-width="2" stroke-dasharray="3 5" opacity="0.5"/>
</g>`);
out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#grain)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a2420" opacity="0.4">thira-gallery · 002</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${lines.length} lines)`);
