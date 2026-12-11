// 062 — Sunflower Head
// Vogel's phyllotaxis model: seed n sits at angle n × 137.508° and radius c√n, which makes the 34/55 spiral families appear on their own.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6212;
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
const f = (n) => Math.round(n * 10) / 10;

const CX = 600, CY = 400;
const GOLD = Math.PI * (3 - Math.sqrt(5));
const NSEED = 1500, C = 6.1;
const RMAX = C * Math.sqrt(NSEED);
const seedCols = ["#2a160c", "#3a1f10", "#4e2a14", "#6a3a17", "#8a521d", "#b0702a", "#d39a3a"];

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Sunflower Head</title>
<defs>
  <radialGradient id="bg" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#2c4a3a"/><stop offset="1" stop-color="#0e1b16"/></radialGradient>
  <radialGradient id="petal" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${f(RMAX + 130)}"><stop offset="0.6" stop-color="#d9861c"/><stop offset="0.8" stop-color="#f6c234"/><stop offset="1" stop-color="#fde7a0"/></radialGradient>
  <radialGradient id="petal2" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${f(RMAX + 120)}"><stop offset="0.6" stop-color="#9c5210"/><stop offset="1" stop-color="#e09a22"/></radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

// Ray petals: two whorls of 34 and 21, Fibonacci counts like the real flower
function petals(n, len, wid, off, fill, jitter) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + off + r(-jitter, jitter), L = len * r(0.88, 1.08), w = wid * r(0.85, 1.1);
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => `${f(CX + u * c - v * s)} ${f(CY + u * s + v * c)}`;
    const b = RMAX - 16;
    d += `M${P(b, 0)}C${P(b + L * 0.3, -w)} ${P(b + L * 0.8, -w * 0.9)} ${P(b + L, 0)}C${P(b + L * 0.8, w * 0.9)} ${P(b + L * 0.3, w)} ${P(b, 0)}Z`;
  }
  return `<path d="${d}" fill="url(#${fill})" fill-rule="nonzero" stroke="#8c4a0e" stroke-width="0.8" stroke-opacity="0.5"/>`;
}
out.push(`<circle cx="${CX}" cy="${CY + 14}" r="${RMAX + 150}" fill="#000" opacity="0.35" filter="url(#soft)"/>`);
out.push(petals(21, 118, 24, 0.07, "petal2", 0.05));
out.push(petals(34, 126, 17, 0.0, "petal", 0.04));
out.push(`<circle cx="${CX}" cy="${CY}" r="${f(RMAX + 4)}" fill="#1c0f08"/>`);

// Seeds: short radial strokes with round caps, darker toward the centre, sized by radius
const buckets = new Map();
for (let n = 1; n <= NSEED; n++) {
  const a = n * GOLD, rad = C * Math.sqrt(n), t = rad / RMAX;
  const size = 5.5 + t * 4.2;
  // shade along one parastichy family (n mod 21) so the spirals read clearly
  const ci = Math.min(seedCols.length - 1, Math.floor(Math.pow(t, 1.2) * 4 + ((n % 21) / 21) * 3));
  const sb = Math.round(size * 2) / 2;
  const key = `${Math.max(0, ci)}|${sb}`;
  const c = Math.cos(a), s = Math.sin(a), half = size * 0.12;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(`M${f(CX + c * (rad - half))} ${f(CY + s * (rad - half))}l${f(c * half * 2)} ${f(s * half * 2)}`);
}
out.push(`<g fill="none" stroke-linecap="round">`);
for (const [key, ds] of buckets) {
  const [ci, sb] = key.split("|");
  out.push(`<path stroke="${seedCols[+ci]}" stroke-width="${sb}" d="${ds.join("")}"/>`);
}
out.push(`</g>`);
// soft dome light
out.push(`<radialGradient id="dome" cx="0.42" cy="0.38" r="0.6"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.22"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></radialGradient>
<circle cx="${CX}" cy="${CY}" r="${f(RMAX + 4)}" fill="url(#dome)"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 062</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
