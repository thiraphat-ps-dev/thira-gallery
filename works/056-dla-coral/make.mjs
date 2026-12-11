// 056 — DLA Coral
// Diffusion-limited aggregation: random walkers drift down and freeze on touching the reef. Branch width follows how much grew beyond it.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5606;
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

const GW = 400, GH = 266, CELL = 3, N = GW * GH;
const owner = new Int32Array(N).fill(-1); // particle index occupying each cell
const px = [], py = [], parent = [];
function place(x, y, p) { owner[y * GW + x] = px.length; px.push(x); py.push(y); parent.push(p); }
// Seeds: a few anchor points on the sea floor
for (const sx of [30, 140, 205, 330]) place(sx + Math.floor(rand() * 10), GH - 1, -1);

let top = GH - 1; // highest (smallest y) occupied row
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const TARGET = 13000;
while (px.length < TARGET) {
  const launch = Math.max(2, top - 12);
  let x = Math.floor(rand() * GW), y = launch;
  for (let steps = 0; steps < 200000; steps++) {
    // stick if a neighbour is occupied (probability < 1 thickens the branches a little)
    let nb = -1;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && owner[ny * GW + nx] >= 0) { nb = owner[ny * GW + nx]; break; }
    }
    if (nb >= 0 && rand() < 0.55) { place(x, y, nb); if (y < top) top = y; break; }
    // slight downward drift, like settling in water
    const k = rand();
    if (k < 0.24) x++; else if (k < 0.48) x--; else if (k < 0.755) y++; else y--;
    if (x < 0) x += GW; if (x >= GW) x -= GW;
    if (y >= GH) y = GH - 1;
    if (y < launch - 25) { y = launch; x = Math.floor(rand() * GW); }
    if (owner[y * GW + x] >= 0) { y--; }
  }
  if (top < 30) break;
}

// Descendant counts give branch thickness
const n = px.length;
const desc = new Float64Array(n).fill(1);
for (let i = n - 1; i >= 0; i--) if (parent[i] >= 0) desc[parent[i]] += desc[i];
const cols = ["#5c1230", "#8a1c38", "#b83444", "#de5a4e", "#f2876a", "#ffb894", "#ffe2cc"];
const widths = [0.55, 0.8, 1.15, 1.6, 2.2];
const buckets = new Map();
for (let i = 0; i < n; i++) {
  const p = parent[i];
  if (p < 0) continue;
  let dx = px[i] - px[p];
  if (Math.abs(dx) > 1) continue; // wrapped across the edge
  const ci = Math.min(cols.length - 1, Math.floor((i / n) * cols.length));
  const wi = Math.min(widths.length - 1, Math.floor(Math.log(desc[i]) / Math.log(6)));
  const key = ci * 10 + wi;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(`M${px[p]} ${py[p]}l${dx} ${py[i] - py[p]}`);
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>DLA Coral</title>
<defs>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d3b55"/><stop offset="0.6" stop-color="#0a2236"/><stop offset="1" stop-color="#06121d"/></linearGradient>
  <radialGradient id="ray" cx="0.3" cy="-0.1" r="0.9"><stop offset="0" stop-color="#7fd3e0" stop-opacity="0.35"/><stop offset="1" stop-color="#7fd3e0" stop-opacity="0"/></radialGradient>
  <filter id="glow"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sea)"/>
<rect width="${W}" height="${H}" fill="url(#ray)"/>
<g transform="translate(1.5 0.5) scale(${CELL})" fill="none" stroke-linecap="round">`);
// soft glow layer under the coral
out.push(`<g filter="url(#glow)" opacity="0.35">`);
const keys = [...buckets.keys()].sort((a, b) => (b % 10) - (a % 10) || a - b);
for (const k of keys) if (k % 10 >= 2) out.push(`<path stroke="${cols[Math.floor(k / 10)]}" stroke-width="${widths[k % 10] * 2.4}" d="${buckets.get(k).join("")}"/>`);
out.push(`</g>`);
for (const k of keys) out.push(`<path stroke="${cols[Math.floor(k / 10)]}" stroke-width="${widths[k % 10]}" d="${buckets.get(k).join("")}"/>`);
out.push(`</g>`);
// drifting plankton
out.push(`<g fill="#bfe9ef">`);
for (let i = 0; i < 90; i++) out.push(`<circle cx="${(rand() * W).toFixed(1)}" cy="${(rand() * H * 0.7).toFixed(1)}" r="${(rand() * 1.4 + 0.3).toFixed(1)}" opacity="${(rand() * 0.4 + 0.1).toFixed(2)}"/>`);
out.push(`</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 056</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${n} particles, top row ${top})`);
