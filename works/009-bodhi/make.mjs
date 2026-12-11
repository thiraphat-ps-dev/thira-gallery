// 009 — Bodhi
// A recursive tree: each branch splits into two or three, thinner and shorter, ending in heart-shaped bodhi leaves.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 909;
const W = 1200, H = 800, GROUND = 690;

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
const DEG = Math.PI / 180;

const branches = [], leaves = [];
function grow(x, y, ang, len, wid, depth) {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  // a gentle bend: control point pushed sideways
  const bend = r(-0.18, 0.18) * len;
  const cx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * bend, cy = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * bend;
  branches.push({ x, y, cx, cy, x2, y2, w: wid, depth });
  if (depth === 0) {
    for (let k = 0; k < 4; k++) leaves.push({ x: x2 + r(-10, 10), y: y2 + r(-10, 10), a: ang / DEG + 90 + r(-70, 70), s: r(0.7, 1.15) });
    return;
  }
  if (depth <= 2) leaves.push({ x: (x + x2) / 2, y: (y + y2) / 2, a: ang / DEG + 90 + r(-90, 90), s: r(0.6, 1) });
  const n = rand() < 0.2 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const spread = n === 2 ? (k ? 1 : -1) * r(16, 34) : (k - 1) * r(22, 34);
    // gravity: pull the outer branches slightly toward horizontal for a wide crown
    const a = ang + spread * DEG + (depth < 5 ? (Math.cos(ang) > 0 ? 6 : -6) * DEG : 0);
    grow(x2, y2, a, len * r(0.7, 0.84), wid * 0.68, depth - 1);
  }
}
grow(600, GROUND, -90 * DEG, 165, 46, 8);

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Bodhi</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f7e6c4"/>
    <stop offset="0.7" stop-color="#f3c98b"/>
    <stop offset="1" stop-color="#e9a56b"/>
  </linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff6dc"/><stop offset="0.6" stop-color="#ffe3a6" stop-opacity="0.6"/><stop offset="1" stop-color="#ffe3a6" stop-opacity="0"/></radialGradient>
  <path id="leaf" d="M0 0 C-7 -5 -11 -14 -6 -20 C-3 -24 0 -22 0 -19 C0 -22 3 -24 6 -20 C11 -14 7 -5 0 0 Z M0 0 L0 -26" />
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="600" cy="300" r="300" fill="url(#sun)"/>
<circle cx="600" cy="300" r="120" fill="#fff3d4" opacity="0.7"/>`);

// Distant hills
out.push(`<path d="M0 ${GROUND - 40} Q200 ${GROUND - 90} 420 ${GROUND - 50} T860 ${GROUND - 60} T1200 ${GROUND - 70} V${H} H0Z" fill="#d79a6a" opacity="0.6"/>`);
out.push(`<path d="M0 ${GROUND} Q300 ${GROUND - 30} 600 ${GROUND - 6} T1200 ${GROUND - 10} V${H} H0Z" fill="#7a5236"/>`);
out.push(`<rect y="${GROUND + 10}" width="${W}" height="${H - GROUND}" fill="#6a4630"/>`);

// Roots flaring into the ground
for (let k = 0; k < 7; k++) {
  const dir = k < 3.5 ? -1 : 1, spread = r(30, 110) * dir;
  out.push(`<path d="M${f(600 + r(-12, 12))} ${GROUND - 30} Q${f(600 + spread * 0.4)} ${GROUND - 4} ${f(600 + spread)} ${f(GROUND + r(4, 14))}" stroke="#3b2618" stroke-width="${f(r(6, 14))}" fill="none" stroke-linecap="round"/>`);
}

// Branches, thickest first
branches.sort((a, b) => b.w - a.w);
for (const b of branches) {
  const col = b.depth > 6 ? "#3b2618" : b.depth > 3 ? "#4a3020" : "#5a3a26";
  out.push(`<path d="M${f(b.x)} ${f(b.y)}Q${f(b.cx)} ${f(b.cy)} ${f(b.x2)} ${f(b.y2)}" stroke="${col}" stroke-width="${f(Math.max(0.8, b.w))}" fill="none" stroke-linecap="round"/>`);
}

// Leaves: shades of green with a few turning gold
const greens = ["#3f7d3a", "#4f8f3f", "#5f9f45", "#6fae4d", "#355f2f", "#86b24f", "#c9a640", "#d98b3a"];
const weights = [0.18, 0.2, 0.18, 0.14, 0.12, 0.1, 0.05, 0.03];
const pickGreen = () => { let t = rand(); for (let i = 0; i < greens.length; i++) if ((t -= weights[i]) <= 0) return greens[i]; return greens[0]; };
for (const L of leaves) {
  const c = pickGreen();
  out.push(`<use href="#leaf" transform="translate(${f(L.x)} ${f(L.y)}) rotate(${f(L.a)}) scale(${f(L.s)})" fill="${c}" stroke="${c}" stroke-width="0.8" opacity="${f(r(0.82, 1))}"/>`);
}

// Fallen leaves on the ground
for (let k = 0; k < 60; k++) {
  const x = 600 + (rand() - 0.5) * 900 * rand(), y = r(GROUND + 2, H - 20);
  const c = pick(["#c9a640", "#d98b3a", "#b36a2c", "#86b24f"]);
  out.push(`<use href="#leaf" transform="translate(${f(x)} ${f(y)}) rotate(${f(r(0, 360))}) scale(${f(r(0.55, 0.85))} ${f(r(0.3, 0.5))})" fill="${c}" stroke="${c}" stroke-width="0.6"/>`);
}
function pick(a) { return a[Math.floor(rand() * a.length)]; }

// Small figure sitting in meditation under the tree
out.push(`<g transform="translate(700 ${GROUND + 8})" fill="#2a1a10">
  <ellipse cx="0" cy="0" rx="26" ry="7"/>
  <path d="M-16 -2 Q-18 -30 0 -36 Q18 -30 16 -2 Z" fill="#c4662c"/>
  <circle cx="0" cy="-44" r="9"/>
</g>`);

// Birds
for (const [x, y, s] of [[300, 190, 1], [330, 175, 0.8], [880, 230, 0.9]]) {
  out.push(`<path transform="translate(${x} ${y}) scale(${s})" d="M-12 0 Q-6 -7 0 0 Q6 -7 12 0" stroke="#5a3a26" stroke-width="2" fill="none" stroke-linecap="round"/>`);
}
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.5">thira-gallery · 009</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${branches.length} branches, ${leaves.length} leaves)`);
