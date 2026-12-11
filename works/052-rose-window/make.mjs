// 052 — Rose Window
// Voronoi stained glass: seeds laid out in rings, relaxed with Lloyd's algorithm, each cell cut by half-plane clipping.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5202;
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
// Seeds: a rose of concentric rings (with a little jitter) plus scattered seeds for the outer wall
const seeds = [{ x: CX, y: CY }];
const rings = [[46, 6], [96, 12], [150, 18], [210, 24], [272, 30], [336, 36]];
rings.forEach(([rad, n], k) => {
  for (let i = 0; i < n; i++) {
    const a = (i + (k % 2) * 0.5) / n * Math.PI * 2;
    seeds.push({ x: CX + Math.cos(a) * rad + r(-4, 4), y: CY + Math.sin(a) * rad + r(-4, 4), fixed: true });
  }
});
while (seeds.length < 330) {
  const x = r(0, W), y = r(0, H);
  if (Math.hypot(x - CX, y - CY) > 380) seeds.push({ x, y });
}

// Clip a convex polygon by the half-plane closer to p than to q
function clip(poly, p, q) {
  const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, nx = q.x - p.x, ny = q.y - p.y;
  const side = (v) => (v[0] - mx) * nx + (v[1] - my) * ny; // <= 0 keeps
  const res = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa <= 0) res.push(a);
    if ((sa <= 0) !== (sb <= 0)) {
      const t = sa / (sa - sb);
      res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return res;
}
function cells() {
  return seeds.map((p) => {
    let poly = [[-20, -20], [W + 20, -20], [W + 20, H + 20], [-20, H + 20]];
    const near = seeds.filter((q) => q !== p && Math.abs(q.x - p.x) < 260 && Math.abs(q.y - p.y) < 260);
    for (const q of near) { poly = clip(poly, p, q); if (!poly.length) break; }
    return poly;
  });
}
function centroid(poly) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length], c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  return [cx / (3 * a), cy / (3 * a)];
}
// Lloyd relaxation on the free seeds only, so the rose keeps its rings
for (let it = 0; it < 4; it++) {
  const cs = cells();
  seeds.forEach((s, i) => { if (!s.fixed && i > 0 && cs[i].length > 2) { const [x, y] = centroid(cs[i]); s.x = x; s.y = y; } });
}
const polys = cells();

// Palette: ring index decides the glass family; outer wall is deep blue with rare ruby
const ringGlass = [
  ["#f3c75f", "#e9b04a"],
  ["#9e1b32", "#b8243d", "#86152a"],
  ["#1d3f8f", "#2852a8", "#173476"],
  ["#1f7a4d", "#d99a2b", "#24885a"],
  ["#5e2a7a", "#9e1b32", "#6e3389"],
  ["#1d3f8f", "#d99a2b", "#2852a8"],
  ["#10224f", "#152c62", "#1b3772", "#0c1a3e", "#12285a", "#7a1528", "#16506a", "#10224f"],
];
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Rose Window</title>
<defs>
  <radialGradient id="light" cx="0.5" cy="0.45" r="0.7">
    <stop offset="0" stop-color="#fff6d8" stop-opacity="0.55"/>
    <stop offset="0.45" stop-color="#fff6d8" stop-opacity="0.12"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.55"/>
  </radialGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0.28"/>
    <stop offset="0.5" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.25"/>
  </linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#161210"/>`);

const toD = (poly) => "M" + poly.map((v) => `${f(v[0])} ${f(v[1])}`).join("L") + "Z";
// Shrink each pane slightly toward its centroid so the lead shows between panes
const byColour = new Map();
const sheenD = [];
polys.forEach((poly, i) => {
  if (poly.length < 3) return;
  const s = seeds[i];
  const d0 = Math.hypot(s.x - CX, s.y - CY);
  let ring = 0;
  if (i > 0) ring = d0 > 370 ? 6 : Math.min(5, Math.max(0, Math.round((d0 - 46) / 58)));
  const fam = ringGlass[i === 0 ? 0 : ring + (ring < 6 ? 0 : 0)];
  const col = fam[Math.floor(rand() * fam.length)];
  const [cx, cy] = centroid(poly);
  const shrunk = poly.map(([x, y]) => [cx + (x - cx) * 0.9, cy + (y - cy) * 0.9]);
  if (!byColour.has(col)) byColour.set(col, []);
  byColour.get(col).push(toD(shrunk));
  sheenD.push(toD(shrunk));
});
out.push(`<g stroke="#2a211b" stroke-width="6" stroke-linejoin="round">`);
for (const [col, ds] of byColour) out.push(`<path fill="${col}" d="${ds.join("")}"/>`);
out.push(`</g>`);
out.push(`<path fill="url(#sheen)" d="${sheenD.join("")}" opacity="0.7"/>`);

// Iron tracery: the circles of the rose
out.push(`<g fill="none" stroke="#120e0b" stroke-width="9">`);
for (const rad of [72, 122, 180, 241, 304, 370]) out.push(`<circle cx="${CX}" cy="${CY}" r="${rad}"/>`);
out.push(`</g><g fill="none" stroke="#5b4a3a" stroke-width="1.5" opacity="0.6">`);
for (const rad of [72, 122, 180, 241, 304, 370]) out.push(`<circle cx="${CX}" cy="${CY - 1.5}" r="${rad}"/>`);
out.push(`</g>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#light)" style="mix-blend-mode:soft-light"/>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#light)" opacity="0.35"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 052</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${polys.length} panes)`);
