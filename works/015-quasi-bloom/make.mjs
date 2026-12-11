// 015 — Quasi Bloom
// A Penrose P3 rhombus tiling grown by repeated deflation of Robinson triangles from a ten-fold
// "sun". Thick and thin rhombs take pastel tones that brighten toward the centre of symmetry.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1515;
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

const PHI = (1 + Math.sqrt(5)) / 2;
const CX = 520 + rand() * 40, CY = 420, RAD = 900, STEPS = 6;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];

// Triangles: [kind, A, B, C], kind 0 = half of a thin rhomb, 1 = half of a thick rhomb
let tris = [];
for (let i = 0; i < 10; i++) {
  let B = [Math.cos(((2 * i - 1) * Math.PI) / 10) * RAD, Math.sin(((2 * i - 1) * Math.PI) / 10) * RAD];
  let C = [Math.cos(((2 * i + 1) * Math.PI) / 10) * RAD, Math.sin(((2 * i + 1) * Math.PI) / 10) * RAD];
  if (i % 2 === 0) [B, C] = [C, B];
  tris.push([0, [0, 0], B, C]);
}
for (let s = 0; s < STEPS; s++) {
  const next = [];
  for (const [k, A, B, C] of tris) {
    if (k === 0) {
      const P = add(A, mul(sub(B, A), 1 / PHI));
      next.push([0, C, P, B], [1, P, C, A]);
    } else {
      const Q = add(B, mul(sub(A, B), 1 / PHI));
      const R = add(B, mul(sub(C, B), 1 / PHI));
      next.push([1, R, C, A], [1, Q, R, B], [0, R, Q, A]);
    }
  }
  tris = next;
}

// Keep only what can be seen
const inView = (p) => p[0] + CX > -60 && p[0] + CX < W + 60 && p[1] + CY > -60 && p[1] + CY < H + 60;
tris = tris.filter(([, A, B, C]) => inView(A) || inView(B) || inView(C));

// Pastel ramps: thick rhombs peach→rose, thin rhombs mint→teal-grey; lighter near the centre
const thick = ["#fde6d4", "#f9d2c0", "#f3bcb0", "#e8a3a6", "#d68d9e"];
const thin = ["#e3f3ea", "#cde9e0", "#b4d9d3", "#9cc5c6", "#86aeb8"];
const buckets = {};
const jit = new Map();
const fx = (v) => (v).toFixed(1);
for (const [k, A, B, C] of tris) {
  // both halves of a rhomb share edge B–C, so colour by its midpoint (stable per rhomb)
  const m = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
  const key = `${Math.round(m[0])},${Math.round(m[1])}`;
  if (!jit.has(key)) jit.set(key, rand() - 0.5);
  const d = Math.hypot(m[0], m[1]) / 700;
  // a soft ring pattern on top of the radial fade makes the ten-fold bloom visible
  const ring = 0.5 + 0.5 * Math.cos(Math.hypot(m[0], m[1]) / 46);
  let lvl = Math.floor(Math.min(0.999, d * 0.75 + ring * 0.3 + jit.get(key) * 0.14) * 5);
  lvl = Math.max(0, lvl);
  const col = (k ? thick : thin)[lvl];
  (buckets[col] ||= []).push(`M${fx(A[0] + CX)} ${fx(A[1] + CY)}L${fx(B[0] + CX)} ${fx(B[1] + CY)}L${fx(C[0] + CX)} ${fx(C[1] + CY)}Z`);
}
// Rhomb outlines: each triangle contributes legs C–A and A–B; the shared edge B–C is skipped
let edges = "";
for (const [, A, B, C] of tris) edges += `M${fx(C[0] + CX)} ${fx(C[1] + CY)}L${fx(A[0] + CX)} ${fx(A[1] + CY)}L${fx(B[0] + CX)} ${fx(B[1] + CY)}`;

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Quasi Bloom</title>
<rect width="${W}" height="${H}" fill="#fbf6ef"/>`);
for (const [col, ds] of Object.entries(buckets)) out.push(`<path fill="${col}" stroke="${col}" stroke-width="0.6" d="${ds.join("")}"/>`);
out.push(`<path fill="none" stroke="#fffaf4" stroke-width="2.2" stroke-linejoin="round" d="${edges}"/>`);
out.push(`<path fill="none" stroke="#b08a8f" stroke-width="0.5" opacity="0.5" d="${edges}"/>`);
out.push(`<circle cx="${CX.toFixed(1)}" cy="${CY}" r="5" fill="#d68d9e"/>`);
out.push(`<rect x="${W - 150}" y="${H - 36}" width="138" height="26" rx="3" fill="#fbf6ef" opacity="0.92"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#6b5a5e" opacity="0.4">thira-gallery · 015</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${tris.length} triangles)`);
