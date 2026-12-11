// 020 — Three Mirrors
// A triangular-mirror kaleidoscope: random glassy shards are dropped into one 30-60-90 triangle,
// reflected twelve times into a hexagon, and the hexagon repeats across the plane (p6m symmetry).
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 2020;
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
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const f = (v) => v.toFixed(1);

const R = 270;                       // hexagon circumradius
const A = R * Math.cos(Math.PI / 6); // apothem
// Fundamental triangle: centre O, edge midpoint (A, 0), hexagon vertex (A, R/2)
const tri = `M0 0L${f(A + 0.4)} 0L${f(A + 0.4)} ${f(R / 2 + 0.3)}Z`;

const glass = ["#ff3d7f", "#ffbe0b", "#3a86ff", "#8338ec", "#06d6a0", "#f1faee"];
const shards = [];
// background wash inside the wedge so the cell reads as stained glass, not black
shards.push(`<path d="${tri}" fill="#140d2b"/>`);
for (let n = 0; n < 46; n++) {
  const t = rand();
  const x = r(0, A), y = r(0, Math.min(R / 2, x * Math.tan(Math.PI / 6) + 30));
  const c = pick(glass), o = r(0.35, 0.8).toFixed(2);
  if (t < 0.22) {
    shards.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r(3, 16))}" fill="${c}" opacity="${o}"/>`);
  } else if (t < 0.75) {
    // glass slivers: long thin triangles and quads
    const k = 3 + Math.floor(rand() * 2), s = r(14, 70), a0 = rand() * 6.28, stretch = r(0.2, 0.6);
    const pts = Array.from({ length: k }, (_, i) => {
      const a = (i / k) * 6.28 + r(-0.3, 0.3), rr = s * r(0.6, 1);
      const u = Math.cos(a) * rr, v = Math.sin(a) * rr * stretch;
      return `${f(x + u * Math.cos(a0) - v * Math.sin(a0))} ${f(y + u * Math.sin(a0) + v * Math.cos(a0))}`;
    });
    shards.push(`<path d="M${pts.join("L")}Z" fill="${c}" opacity="${o}"/>`);
  } else {
    const len = r(40, 160), a = rand() * 6.28;
    shards.push(`<path d="M${f(x)} ${f(y)}L${f(x + Math.cos(a) * len)} ${f(y + Math.sin(a) * len)}" stroke="${c}" stroke-width="${f(r(1, 3.5))}" stroke-linecap="round" opacity="${o}"/>`);
  }
}
// small bright beads on the mirror line make the seams sparkle
for (let n = 0; n < 6; n++) shards.push(`<circle cx="${f(r(10, A))}" cy="0" r="${f(r(2, 6))}" fill="#fff8e7" opacity="0.9"/>`);

const cell = [];
for (let k = 0; k < 6; k++) {
  cell.push(`<use href="#w" transform="rotate(${k * 60})"/>`);
  cell.push(`<use href="#w" transform="rotate(${k * 60}) scale(1 -1)"/>`);
}
const hexPts = Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + (k * Math.PI) / 3; return `${f(Math.cos(a) * R)} ${f(Math.sin(a) * R)}`; });

const uses = [];
for (let row = -1; row * 1.5 * R < H + R; row++) {
  for (let col = -1; col * 2 * A < W + A * 2; col++) {
    const x = col * 2 * A + (row % 2 ? A : 0) + 60, y = row * 1.5 * R + 70;
    uses.push(`<use href="#cell" x="${f(x)}" y="${f(y)}"/>`);
  }
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Three Mirrors</title>
<defs>
  <clipPath id="tri"><path d="${tri}"/></clipPath>
  <g id="w" clip-path="url(#tri)">${shards.join("")}</g>
  <g id="cell">${cell.join("")}<path d="M${hexPts.join("L")}Z" fill="none" stroke="#0a0714" stroke-width="3"/></g>
  <radialGradient id="lens" cx="0.5" cy="0.5" r="0.72">
    <stop offset="0.55" stop-color="#0a0714" stop-opacity="0"/>
    <stop offset="1" stop-color="#0a0714" stop-opacity="0.85"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#0a0714"/>
${uses.join("\n")}
<rect width="${W}" height="${H}" fill="url(#lens)"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#f1faee" opacity="0.4">thira-gallery · 020</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${uses.length} cells)`);
