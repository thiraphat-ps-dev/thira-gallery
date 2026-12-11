// 016 — Ember Comb
// A pointy-top hexagon lattice read as a heat map: a smooth noise field sets each cell's colour on
// a plum→magenta→amber ramp and how much the cell shrinks away from its neighbours.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1616;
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

// Value noise on a lattice with smooth interpolation
const NG = 64, grid = Array.from({ length: NG * NG }, () => rand());
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const g = (i, j) => grid[((j & 63) * NG) + (i & 63)];
  const a = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * xf;
  const b = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * xf;
  return a + (b - a) * yf;
}
const field = (x, y) => {
  const n = vnoise(x / 230, y / 230) * 0.7 + vnoise(x / 70 + 7, y / 70 + 3) * 0.3;
  // a warm current flowing up from the lower left
  const bias = 1 - Math.hypot((x - 250) / 1100, (y - 820) / 900);
  return Math.min(1, Math.max(0, (n - 0.5) * 1.5 + bias * 0.75 + 0.05));
};

const ramp = [[42, 16, 54], [94, 24, 92], [168, 36, 110], [224, 74, 92], [246, 140, 66], [252, 206, 110], [255, 244, 205]];
function colour(t) {
  const x = t * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(x)), k = x - i;
  const c = ramp[i].map((v, j) => Math.round(v + (ramp[i + 1][j] - v) * k));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

const R = 30, HW = Math.sqrt(3) * R; // hex circumradius and horizontal spacing
const hex = [];
for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; hex.push(`${(Math.cos(a)).toFixed(4)} ${(Math.sin(a)).toFixed(4)}`); }
const uses = [];
for (let j = 0, y = 0; y < H + R; j++, y = j * R * 1.5) {
  for (let i = -1, x; (x = i * HW + (j % 2 ? HW / 2 : 0)) < W + HW; i++) {
    const t = field(x, y);
    const q = Math.round(t * 40) / 40; // quantise so colours repeat (smaller file)
    const tx = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
    // outer cell shrinks in the cold; an inner core glows one step hotter and grows with heat
    const so = R * (0.55 + 0.4 * q), si = R * (0.12 + 0.62 * Math.pow(q, 1.4));
    uses.push(`<use href="#h" transform="${tx} scale(${so.toFixed(1)})" fill="${colour(q * 0.85)}"/>`);
    if (q > 0.12) uses.push(`<use href="#h" transform="${tx} scale(${si.toFixed(1)})" fill="${colour(Math.min(1, q * 0.85 + 0.22))}"/>`);
  }
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Ember Comb</title>
<defs>
  <path id="h" d="M${hex.join("L")}Z"/>
  <radialGradient id="bg" cx="0.25" cy="1" r="1.2">
    <stop offset="0" stop-color="#3a1030"/>
    <stop offset="1" stop-color="#120713"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g>${uses.join("\n")}</g>
<rect x="${W - 150}" y="${H - 36}" width="138" height="26" rx="3" fill="#120713" opacity="0.9"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fcd07a" opacity="0.4">thira-gallery · 016</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${uses.length} hexes)`);
