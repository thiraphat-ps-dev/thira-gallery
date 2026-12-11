// 012 — Floor Plan of a Quiet House
// Recursive rectangle subdivision: each room splits near a golden or thirds ratio until it is
// small enough, then gets a flat earth colour, a hatch, or a single arc like a door swing.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1212;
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
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const RATIOS = [0.382, 0.618, 1 / 3, 2 / 3, 0.5];
const rooms = [];
function split(x, y, w, h, depth) {
  const area = w * h;
  const stop = depth > 1 && (area < 7000 || (area < 50000 && rand() < 0.3) || (depth > 3 && rand() < 0.2));
  if (stop || w < 40 || h < 40) { rooms.push({ x, y, w, h, depth }); return; }
  const vertical = w / h > 1.25 ? true : h / w > 1.25 ? false : rand() < 0.5;
  const k = pick(RATIOS);
  if (vertical) { const a = Math.round(w * k); split(x, y, a, h, depth + 1); split(x + a, y, w - a, h, depth + 1); }
  else { const a = Math.round(h * k); split(x, y, w, a, depth + 1); split(x, y + a, w, h - a, depth + 1); }
}
const M = 60;
split(M, M, W - 2 * M, H - 2 * M, 0);

// Palette: plaster, clay, ochre, olive, slate, charcoal
const flat = ["#e9dcc4", "#e9dcc4", "#d9c3a0", "#c46a44", "#d8a443", "#7b8455", "#56677a", "#2b2a28", "#efe7d6"];
const GAP = 6;
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Floor Plan of a Quiet House</title>
<defs>
  <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="8" height="8" fill="#e9dcc4"/><rect width="2" height="8" fill="#2b2a28"/>
  </pattern>
  <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
    <rect width="12" height="12" fill="#c46a44"/><circle cx="6" cy="6" r="2.2" fill="#efe7d6"/>
  </pattern>
  <pattern id="lines" width="10" height="10" patternUnits="userSpaceOnUse">
    <rect width="10" height="10" fill="#56677a"/><rect y="0" width="10" height="1.6" fill="#e9dcc4" opacity="0.7"/>
  </pattern>
  <filter id="paper" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="12" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.16  0 0 0 0.16 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="#f6f0e3"/>`);

const byFill = {};
const extras = [];
for (const r of rooms) {
  const x = r.x + GAP / 2, y = r.y + GAP / 2, w = r.w - GAP, h = r.h - GAP;
  if (w <= 0 || h <= 0) continue;
  const t = rand();
  let fill;
  if (t < 0.08) fill = "url(#hatch)";
  else if (t < 0.12) fill = "url(#dots)";
  else if (t < 0.16) fill = "url(#lines)";
  else fill = pick(flat);
  (byFill[fill] ||= []).push(`M${x} ${y}h${w}v${h}h${-w}Z`);
  // Some flat rooms get an architectural mark: a door-swing quarter arc or a circle "column"
  if (fill.startsWith("#") && rand() < 0.3 && Math.min(w, h) > 50) {
    const ink = fill === "#2b2a28" || fill === "#56677a" ? "#efe7d6" : "#2b2a28";
    const s = Math.min(w, h) * (rand() < 0.5 ? 1 : 0.6);
    const corner = Math.floor(rand() * 4);
    const cx = corner % 2 ? x + w : x, cy = corner > 1 ? y + h : y;
    const sx = corner % 2 ? -1 : 1, sy = corner > 1 ? -1 : 1;
    if (rand() < 0.7) {
      extras.push(`<path d="M${cx + sx * s} ${cy}A${s} ${s} 0 0 ${sx * sy > 0 ? 1 : 0} ${cx} ${cy + sy * s}" fill="none" stroke="${ink}" stroke-width="1.4"/><path d="M${cx} ${cy}L${cx} ${cy + sy * s}" stroke="${ink}" stroke-width="3"/>`);
    } else {
      extras.push(`<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${(Math.min(w, h) * 0.3).toFixed(1)}" fill="${ink}" opacity="0.9"/>`);
    }
  }
}
for (const [fill, ds] of Object.entries(byFill)) out.push(`<path fill="${fill}" d="${ds.join("")}"/>`);
out.push(`<g clip-path="none">${extras.join("")}</g>`);
// Thin plan border, like a drafting frame
out.push(`<rect x="${M - 14}" y="${M - 14}" width="${W - 2 * M + 28}" height="${H - 2 * M + 28}" fill="none" stroke="#2b2a28" stroke-width="1"/>`);
out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#paper)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2b2a28" opacity="0.4">thira-gallery · 012</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${rooms.length} rooms)`);
