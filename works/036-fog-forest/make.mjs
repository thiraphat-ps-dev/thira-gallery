// 036 — Fog Forest
// Seven silhouette layers of fir forest, each a single flat tone, separated by bands of fog.
// Light comes through the gaps as long diagonal shafts. Trees are reused <symbol>s.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3606;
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

// Fir silhouettes: a ragged spire built from drooping tiers (unit height 100, base at y=0)
function fir(tiers, lean) {
  const L = [], R = [];
  for (let i = 0; i <= tiers; i++) {
    const t = i / tiers, y = -100 + t * 92;
    const w = 3 + t * 22 * r(0.8, 1.15);
    const x = lean * (1 - t) * 8;
    L.push([x - w, y + 4], [x - w * 0.35, y - 2]);
    R.push([x + w, y + 4], [x + w * 0.35, y - 2]);
  }
  const pts = [[lean * 8, -108], ...R, [2, -8], [2, 0], [-2, 0], [-2, -8], ...L.reverse()];
  return "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L") + " Z";
}

const out = [];
const push = (s) => out.push(s);

const sym = [];
for (let i = 0; i < 5; i++) sym.push(`<symbol id="t${i}" overflow="visible"><path d="${fir(7 + i, r(-0.6, 0.6))}"/></symbol>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Fog Forest</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c9d3cf"/><stop offset="0.6" stop-color="#e6e2d4"/><stop offset="1" stop-color="#efe6d2"/>
  </linearGradient>
  <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#eae4d4" stop-opacity="0"/><stop offset="0.6" stop-color="#eae4d4" stop-opacity="0.75"/><stop offset="1" stop-color="#eae4d4" stop-opacity="0.9"/>
  </linearGradient>
  <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff6dc" stop-opacity="0.5"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="shaftR" gradientUnits="userSpaceOnUse" cx="300" cy="190" r="760"><stop offset="0" stop-color="#fff6dc" stop-opacity="0.7"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff9e8"/><stop offset="0.25" stop-color="#fbf0d4" stop-opacity="0.8"/><stop offset="1" stop-color="#f3e6c8" stop-opacity="0"/></radialGradient>
  ${sym.join("\n  ")}
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="300" cy="190" r="240" fill="url(#sun)"/>
<circle cx="300" cy="190" r="36" fill="#fffaf0" opacity="0.8"/>`);

// Layers far → near: tone from fog-grey to almost black green
const layers = [
  { base: 330, amp: 16, tone: "#b6c1bc", s: [0.35, 0.55], gap: 9 },
  { base: 380, amp: 22, tone: "#9aaaa5", s: [0.5, 0.75], gap: 12 },
  { base: 440, amp: 26, tone: "#7c8f8a", s: [0.7, 1.0], gap: 15 },
  { base: 505, amp: 30, tone: "#5c716d", s: [0.95, 1.35], gap: 20 },
  { base: 590, amp: 30, tone: "#3f5552", s: [1.1, 1.5], gap: 30 },
  { base: 690, amp: 30, tone: "#283b3a", s: [1.4, 2.0], gap: 50 },
  { base: 800, amp: 20, tone: "#121e1f", s: [3.6, 4.8], gap: 60, sides: true },
];
for (const [li, L] of layers.entries()) {
  const ph = r(0, 6.28);
  const ground = (x) => L.base + Math.sin(x / 160 + ph) * L.amp + Math.sin(x / 61 + ph * 2) * L.amp * 0.3;
  let d = `M-10 ${H}`;
  for (let x = -10; x <= W + 10; x += 20) d += ` L${x} ${f(ground(x) - 10 * L.s[0])}`;
  let g = `<g fill="${L.tone}"><path d="${d} L${W + 10} ${H} Z"/>`;
  let x = -20;
  while (x < W + 20) {
    const s = r(L.s[0], L.s[1]);
    if ((L.sides && x > 200 && x < 1000) || (li === 5 && x > 470 && x < 640)) { x += L.gap; continue; }
    const id = Math.floor(rand() * 5);
    g += `<use href="#t${id}" transform="translate(${f(x)} ${f(ground(x))}) scale(${f(s * 100) / 100})"/>`;
    x += L.gap * r(0.5, 1.4);
    if (rand() < 0.06 && li < 6) x += L.gap * 4; // clearings
  }
  push(g + `</g>`);
  // shafts of light fanning from the sun, behind the nearer layers
  if (li === 1) {
    let sh = "";
    for (let i = 0; i < 8; i++) {
      const a0 = 0.55 + i * 0.09 + r(-0.02, 0.02), a1 = a0 + r(0.015, 0.04);
      const L0 = 900;
      sh += `<path d="M300 190 L${f(300 + Math.cos(a0) * L0)} ${f(190 + Math.sin(a0) * L0)} L${f(300 + Math.cos(a1) * L0)} ${f(190 + Math.sin(a1) * L0)} Z" opacity="${f(r(0.25, 0.6) * 100) / 100}"/>`;
    }
    push(`<g fill="url(#shaftR)">${sh}</g>`);
  }
  if (li === 5) push(`<g fill="${L.tone}" transform="translate(560 ${f(ground(560) - 10 * L.s[0] - 3)}) scale(0.9)">
  <path d="M-30 -30 Q-10 -36 14 -32 L22 -46 L26 -58 L32 -56 L30 -44 L36 -42 L32 -36 L24 -32 Q26 -22 20 -16 L22 6 L18 6 L14 -14 L-14 -14 L-18 6 L-22 6 L-22 -16 Q-32 -18 -30 -30 Z"/>
  <path d="M26 -58 L22 -72 M26 -58 L30 -74 M22 -66 L16 -72 M29 -68 L35 -74" stroke="${L.tone}" stroke-width="2" fill="none" stroke-linecap="round"/>
</g>`);
  if (li < 6) push(`<rect x="0" y="${L.base - 40}" width="${W}" height="${90 + li * 8}" fill="url(#fog)" opacity="${f((0.85 - li * 0.08) * 100) / 100}"/>`);
}


// Drifting motes in the light
let m = "";
for (let i = 0; i < 70; i++) m += `M${f(r(250, 900))} ${f(r(220, 700))} h0.1 `;
push(`<path d="${m}" stroke="#fffbe8" stroke-width="2" stroke-linecap="round" opacity="0.45"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#e8e4d6" opacity="0.4">thira-gallery · 036</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
