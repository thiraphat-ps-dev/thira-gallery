// 013 — Swell
// Op-art checkerboard pushed through two invisible lenses: grid points are displaced radially
// so the flat board seems to bulge out at one spot and sink in at another.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1313;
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

// Lenses: positive k bulges (centre magnified by 1+k), negative k pinches
const lenses = [
  { x: 440 + rand() * 40, y: 360 + rand() * 40, r: 340, k: 1.35 },
  { x: 930, y: 590, r: 210, k: -0.7 },
];
function warp(x, y) {
  let px = x, py = y;
  for (const L of lenses) {
    const dx = px - L.x, dy = py - L.y, d = Math.hypot(dx, dy);
    if (d >= L.r || d === 0) continue;
    const t = d / L.r;
    // smooth monotonic radial remap, identity at the rim: e(t) = t + k·t·(1−t)²
    const e = t + L.k * t * (1 - t) * (1 - t);
    const s = (e * L.r) / d;
    px = L.x + dx * s; py = L.y + dy * s;
  }
  return [px, py];
}

const N = 40, rows = Math.ceil(H / (W / N)) + 1, S = W / N;
const SUB = 4; // subdivide edges so cells curve smoothly
const f = (v) => v.toFixed(1);
let black = "";
for (let j = -1; j < rows; j++) for (let i = 0; i < N; i++) {
  if ((i + j) & 1) continue;
  const x0 = i * S, y0 = j * S;
  const pts = [];
  for (let k = 0; k < SUB; k++) pts.push(warp(x0 + (k / SUB) * S, y0));
  for (let k = 0; k < SUB; k++) pts.push(warp(x0 + S, y0 + (k / SUB) * S));
  for (let k = 0; k < SUB; k++) pts.push(warp(x0 + S - (k / SUB) * S, y0 + S));
  for (let k = 0; k < SUB; k++) pts.push(warp(x0, y0 + S - (k / SUB) * S));
  black += "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Swell</title>
<defs>
  <radialGradient id="shine" cx="${f(lenses[0].x - 60)}" cy="${f(lenses[0].y - 80)}" r="360" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff" stop-opacity="0.16"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="shade" cx="${lenses[1].x}" cy="${lenses[1].y}" r="${lenses[1].r}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#000" stop-opacity="0.28"/>
    <stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#f2f0ea"/>
<path fill="#111113" d="${black}"/>
<rect width="${W}" height="${H}" fill="url(#shine)"/>
<rect width="${W}" height="${H}" fill="url(#shade)"/>
<rect x="${W - 150}" y="${H - 36}" width="138" height="26" fill="#f2f0ea"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#111113" opacity="0.4">thira-gallery · 013</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
