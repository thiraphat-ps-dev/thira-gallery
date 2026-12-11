// 011 — Night Ribbons
// Smith-style Truchet tiles: quarter-circle arcs drawn as outlined ribbons. Each closed loop is
// traced with union-find and coloured by its length — tiny rings hot, long wanderers cool.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1111;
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

// One Smith tile per cell: two quarter arcs joining edge midpoints, orientation random
const S = 40, COLS = W / S, ROWS = H / S;
const f = (v) => +v.toFixed(1);
const parent = new Map();
const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
const node = (k) => { if (!parent.has(k)) parent.set(k, k); return k; };
const unite = (a, b) => parent.set(find(node(a)), find(node(b)));
const arcList = [];
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
  const x = i * S, y = j * S, h = S / 2, flip = rand() < 0.5;
  // midpoints: top, right, bottom, left (keys shared with neighbours)
  const T = `${x + h},${y}`, R = `${x + S},${y + h}`, B = `${x + h},${y + S}`, L = `${x},${y + h}`;
  if (!flip) {
    arcList.push([T, `M${f(x + h)} ${f(y)}A${h} ${h} 0 0 1 ${f(x)} ${f(y + h)}`]); unite(T, L);
    arcList.push([R, `M${f(x + S)} ${f(y + h)}A${h} ${h} 0 0 0 ${f(x + h)} ${f(y + S)}`]); unite(R, B);
  } else {
    arcList.push([T, `M${f(x + h)} ${f(y)}A${h} ${h} 0 0 0 ${f(x + S)} ${f(y + h)}`]); unite(T, R);
    arcList.push([L, `M${f(x)} ${f(y + h)}A${h} ${h} 0 0 1 ${f(x + h)} ${f(y + S)}`]); unite(L, B);
  }
}
// Colour each closed loop (or border-cut strand) by its length
const size = new Map();
for (const [k] of arcList) { const r = find(k); size.set(r, (size.get(r) || 0) + 1); }
const cols = ["#2ec4b6", "#f4d58d", "#ee6c4d", "#c0396b", "#8d7ad8"];
function colourOf(n, r) {
  if (n <= 4) return cols[3];
  if (n <= 12) return cols[2];
  if (n <= 40) return cols[1];
  if (n <= 140) return cols[4];
  return cols[0];
}
const groups = {};
for (const [k, d] of arcList) { const r = find(k); const c = colourOf(size.get(r), r); groups[c] = (groups[c] || "") + d; }
const all = arcList.map((a) => a[1]).join("");

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Night Ribbons</title>
<defs>
  <radialGradient id="bg" cx="0.5" cy="0.5" r="0.8">
    <stop offset="0" stop-color="#1b2033"/>
    <stop offset="1" stop-color="#0b0d16"/>
  </radialGradient>
  <filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

out.push(`<g fill="none" stroke-linecap="round">
<path d="${all}" stroke="#2a3150" stroke-width="22" opacity="0.5" filter="url(#glow)"/>
<path d="${all}" stroke="#07080e" stroke-width="17"/>`);
for (const [c, d] of Object.entries(groups)) out.push(`<path d="${d}" stroke="${c}" stroke-width="11"/>`);
out.push(`<path d="${all}" stroke="#07080e" stroke-width="1.6" opacity="0.45"/>
</g>
<rect x="${W - 150}" y="${H - 36}" width="138" height="26" rx="4" fill="#0b0d16" opacity="0.85"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#f4d58d" opacity="0.4">thira-gallery · 011</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${arcList.length} arcs, ${size.size} loops)`);
