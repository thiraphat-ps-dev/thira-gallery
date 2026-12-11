// 064 — Spiral Galaxy
// Density-wave model: stars ride ellipses whose orientation turns with radius, so the crowding of orbits draws two spiral arms.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6414;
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
const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rand(); return u - 3; };

const CX = 600, CY = 400, RG = 500;
const TILT = 0.58, ROT = -0.38; // seen at an angle, turned a little
const TWIST = 5.0; // radians of orbit rotation across the disc
const view = (x, y) => {
  const yy = y * TILT;
  return [CX + x * Math.cos(ROT) - yy * Math.sin(ROT), CY + x * Math.sin(ROT) + yy * Math.cos(ROT)];
};
// colour classes: 0 core gold, 1 warm white, 2 white, 3 blue-white, 4 blue, 5 pink (HII)
const cols = ["#ffd89a", "#fff0d8", "#ffffff", "#d6e6ff", "#9cc0ff", "#ff8fb8"];
const bins = new Map();
const glow = []; // a subset of disc stars, blurred, gives the arms their haze
const put = (x, y, c, s) => {
  const key = c + "|" + s;
  if (!bins.has(key)) bins.set(key, []);
  bins.get(key).push(`M${Math.round(x)} ${Math.round(y)}h0`);
  if (c > 1 && rand() < 0.22) glow.push(`M${Math.round(x)} ${Math.round(y)}h0`);
};
const NSTAR = 19000;
let hii = [];
for (let i = 0; i < NSTAR; i++) {
  const bulge = rand() < 0.16;
  let x, y, c;
  if (bulge) {
    const rr = Math.abs(gauss()) * 48;
    const a = r(0, Math.PI * 2);
    x = Math.cos(a) * rr * 1.2; y = Math.sin(a) * rr;
    c = rr < 45 ? 0 : 1;
  } else {
    let a; do a = -Math.log(1 - rand()) * 140 + 24; while (a > RG); // exponential disc
    const e = 0.38;
    const b = a * (1 - e);
    const phi = (a / RG) * TWIST;
    const M = r(0, Math.PI * 2);
    const ex = a * Math.cos(M) + gauss() * 4, ey = b * Math.sin(M) + gauss() * 4;
    x = ex * Math.cos(phi) - ey * Math.sin(phi); y = ex * Math.sin(phi) + ey * Math.cos(phi);
    const t = a / RG;
    c = t < 0.15 ? 1 : rand() < 0.35 + t * 0.4 ? (rand() < 0.5 ? 3 : 4) : 2;
    // star-forming knots sit where orbits crowd: near the ends of each ellipse's major axis
    if (t > 0.25 && Math.abs(Math.cos(M)) > 0.97 && rand() < 0.08) { c = 5; hii.push([x, y]); }
  }
  const [px, py] = view(x, y);
  const s = rand() < 0.86 ? 1 : rand() < 0.85 ? 2 : 3;
  put(px, py, c, s);
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Spiral Galaxy</title>
<defs>
  <radialGradient id="space" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#0d0b1e"/><stop offset="1" stop-color="#020208"/></radialGradient>
  <radialGradient id="core" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff4dc" stop-opacity="1"/><stop offset="0.25" stop-color="#ffd59a" stop-opacity="0.65"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>
  <radialGradient id="disc" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#8aa6ff" stop-opacity="0.22"/><stop offset="1" stop-color="#3a3a9a" stop-opacity="0"/></radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#space)"/>`);
// background field stars
let bg = "";
for (let i = 0; i < 500; i++) bg += `M${f(r(0, W))} ${f(r(0, H))}h0`;
out.push(`<path d="${bg}" stroke="#c9d4ff" stroke-width="1.1" stroke-linecap="round" opacity="0.45"/>`);
// disc haze
out.push(`<ellipse cx="${CX}" cy="${CY}" rx="${RG * 1.05}" ry="${RG * 1.05 * TILT}" transform="rotate(${f((ROT * 180) / Math.PI)} ${CX} ${CY})" fill="url(#disc)"/>`);
// glowing star-forming regions under the stars
let hd = "";
for (const [x, y] of hii) { const [px, py] = view(x, y); hd += `M${f(px)} ${f(py)}h0`; }
out.push(`<path d="${hd}" stroke="#ff6fa8" stroke-width="10" stroke-linecap="round" opacity="0.35" filter="url(#blur)"/>`);
out.push(`<path d="${glow.join("")}" stroke="#7f95ff" stroke-width="9" stroke-linecap="round" opacity="0.12" filter="url(#blur)"/>`);
out.push(`<g fill="none" stroke-linecap="round">`);
for (const [key, ds] of [...bins].sort()) {
  const [c, s] = key.split("|").map(Number);
  const op = s === 1 ? 0.7 : 0.95;
  out.push(`<path stroke="${cols[c]}" stroke-width="${[0, 1.3, 2.1, 3.2][s]}" opacity="${op}" d="${ds.join("")}"/>`);
}
out.push(`</g>`);
out.push(`<ellipse cx="${CX}" cy="${CY}" rx="170" ry="${170 * 0.75}" transform="rotate(${f((ROT * 180) / Math.PI)} ${CX} ${CY})" fill="url(#core)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 064</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
