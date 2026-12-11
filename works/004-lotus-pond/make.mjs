// 004 — Lotus Pond
// Seen from above: lily pads circle-packed on dark water, a few lotus flowers among them.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 404;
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

// Circle packing: try big first, shrink as space fills. Leave an open channel of water.
const channel = (x) => 400 + Math.sin(x / 190) * 90 + x * 0.12; // y of the channel centre
const pads = [];
function fits(x, y, rad) {
  if (Math.abs(y - channel(x)) < 55 + rad) return false;
  for (const p of pads) if (Math.hypot(p.x - x, p.y - y) < p.r + rad + 3) return false;
  return true;
}
for (let tries = 0; tries < 60000 && pads.length < 520; tries++) {
  const maxR = 70 * Math.pow(1 - tries / 60000, 1.6) + 6;
  const rad = r(maxR * 0.55, maxR);
  const x = r(-rad * 0.6, W + rad * 0.6), y = r(-rad * 0.6, H + rad * 0.6);
  if (fits(x, y, rad)) pads.push({ x, y, r: rad, rot: r(0, 360) });
}

const greens = ["#2f6b3f", "#3d7d47", "#4f8f4f", "#6aa05a", "#2a5a3a", "#81ad62"];
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lotus Pond</title>
<defs>
  <radialGradient id="water" cx="0.45" cy="0.5" r="0.8">
    <stop offset="0" stop-color="#1f4a55"/>
    <stop offset="1" stop-color="#0b1f2a"/>
  </radialGradient>
  <radialGradient id="pad" cx="0.4" cy="0.35">
    <stop offset="0" stop-color="#fff" stop-opacity="0.22"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.15"/>
  </radialGradient>
  <radialGradient id="petal" cx="0.5" cy="0.9" r="0.9">
    <stop offset="0" stop-color="#fff4f2"/>
    <stop offset="0.6" stop-color="#f6b3c0"/>
    <stop offset="1" stop-color="#d9577a"/>
  </radialGradient>
  <filter id="shadow"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#water)"/>`);

// Light ripples in the open channel
out.push(`<g fill="none" stroke="#9cd3d6" stroke-linecap="round">`);
for (let i = 0; i < 40; i++) {
  const x = r(0, W), y = channel(x) + r(-35, 35), w = r(10, 40);
  out.push(`<path d="M${f(x - w)} ${f(y)} Q${f(x)} ${f(y - 3)} ${f(x + w)} ${f(y)}" stroke-width="1.2" opacity="${f(r(0.15, 0.4) * 100) / 100}"/>`);
}
out.push(`</g>`);

// Pad shadows, then pads (a circle with a notch cut to the centre, plus veins)
out.push(`<g fill="#03090d" opacity="0.45" filter="url(#shadow)">`);
for (const p of pads) out.push(`<circle cx="${f(p.x + 4)}" cy="${f(p.y + 6)}" r="${f(p.r)}"/>`);
out.push(`</g>`);
for (const p of pads) {
  const g = greens[Math.floor(rand() * greens.length)];
  const notch = 0.22; // radians, half-width of the cut
  const a0 = notch, a1 = Math.PI * 2 - notch;
  const d = `M0 0 L${f(Math.cos(a0) * p.r)} ${f(Math.sin(a0) * p.r)} A${f(p.r)} ${f(p.r)} 0 1 1 ${f(Math.cos(a1) * p.r)} ${f(Math.sin(a1) * p.r)} Z`;
  let veins = "";
  if (p.r > 18) for (let k = 0; k < 9; k++) {
    const a = a0 + (k + 0.5) * (a1 - a0) / 9;
    veins += `<line x2="${f(Math.cos(a) * p.r * 0.88)}" y2="${f(Math.sin(a) * p.r * 0.88)}"/>`;
  }
  out.push(`<g transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.rot)})"><path d="${d}" fill="${g}"/><path d="${d}" fill="url(#pad)"/><g stroke="#1d4a2b" stroke-width="${f(Math.max(0.6, p.r / 40))}" opacity="0.5">${veins}</g></g>`);
}

// Lotus flowers sit on a few of the larger pads
function lotus(x, y, s) {
  let o = `<g transform="translate(${f(x)} ${f(y)})">`;
  o += `<circle r="${f(s * 1.3)}" fill="#000" opacity="0.25" filter="url(#shadow)"/>`;
  for (const [n, len, wid, off] of [[10, 1.15, 0.36, 0], [8, 0.85, 0.32, 0.3], [6, 0.55, 0.26, 0.1]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360 + off * 60;
      o += `<path transform="rotate(${f(a)})" d="M0 0 Q${f(-s * wid)} ${f(-s * len * 0.5)} 0 ${f(-s * len)} Q${f(s * wid)} ${f(-s * len * 0.5)} 0 0Z" fill="url(#petal)" stroke="#c44a6c" stroke-width="0.6" stroke-opacity="0.4"/>`;
    }
  }
  o += `<circle r="${f(s * 0.2)}" fill="#f2c94c"/><circle r="${f(s * 0.12)}" fill="#c9a227"/></g>`;
  return o;
}
const big = pads.filter((p) => p.r > 42).sort(() => rand() - 0.5).slice(0, 5);
for (const p of big) out.push(lotus(p.x + r(-8, 8), p.y + r(-8, 8), p.r * 0.55));

// A single koi slipping through the channel
const kx = 640, ky = channel(640);
out.push(`<g transform="translate(${kx} ${f(ky)}) rotate(-8)">
  <path d="M-46 0 Q-10 -15 30 -6 Q44 0 30 6 Q-10 15 -46 0Z" fill="#f2f0ea"/>
  <path d="M-18 -8 Q0 -12 12 -6 Q4 2 -14 0Z" fill="#e2552b"/>
  <path d="M14 2 Q24 6 30 4 Q22 9 12 7Z" fill="#e2552b"/>
  <path d="M-46 0 L-66 -12 L-60 0 L-66 12Z" fill="#f2f0ea" opacity="0.9"/>
  <circle cx="26" cy="-2" r="1.6" fill="#222"/>
</g>`);

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 004</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${pads.length} pads)`);
