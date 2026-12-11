// 034 — Noon Dunes
// Sand dunes under a white noon sky, built from hard-edged gradient planes: a sunlit windward
// slope, a knife-sharp crest and a lens of shadowed slip face, combed with wind ripples.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3404;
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

const out = [];
const push = (s) => out.push(s);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Noon Dunes</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3f7fb5"/>
    <stop offset="0.45" stop-color="#8fbad6"/>
    <stop offset="0.85" stop-color="#e9e3d3"/>
    <stop offset="1" stop-color="#f6ead2"/>
  </linearGradient>
  <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.12" stop-color="#fffdf5"/>
    <stop offset="0.3" stop-color="#fff6de" stop-opacity="0.55"/><stop offset="1" stop-color="#fff6de" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ead2" stop-opacity="0"/><stop offset="0.7" stop-color="#f6ead2" stop-opacity="0.55"/><stop offset="1" stop-color="#f6ead2" stop-opacity="0.2"/></linearGradient>
  <filter id="haze" x="0" y="-50%" width="100%" height="200%">
    <feTurbulence type="fractalNoise" baseFrequency="0.01 0.2" numOctaves="2" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 -1 0.6"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="620" cy="70" r="260" fill="url(#sun)"/>`);

// Dune: crest is a sinuous curve; lit body below it; shadow lens on one side of a falling ridge.
const lerp = (a, b, t) => a + (b - a) * t;
let gid = 0;
const dunes = [
  { y: 372, amp: 18, w: 240, lit: ["#f0cfa0", "#e7b986"], sh: ["#d79a6c", "#c88a63"], rip: 0 },
  { y: 405, amp: 34, w: 320, lit: ["#f2c58f", "#e3a66e"], sh: ["#c9805a", "#b4704f"], rip: 8 },
  { y: 470, amp: 60, w: 420, lit: ["#f4c182", "#e49b5c"], sh: ["#bd6c45", "#a65b3d"], rip: 16 },
  { y: 570, amp: 90, w: 560, lit: ["#f6be76", "#e2914d"], sh: ["#ad5636", "#8f4430"], rip: 26 },
  { y: 700, amp: 120, w: 760, lit: ["#f8bb6a", "#df8640"], sh: ["#9c4329", "#7c3324"], rip: 34 },
];
for (const [di, D] of dunes.entries()) {
  const ph = r(0, 6.28), ph2 = r(0, 6.28);
  const crest = (x) => D.y - D.amp * (0.6 * Math.sin(x / D.w * 3.1 + ph) + 0.4 * Math.sin(x / D.w * 7.3 + ph2) + 0.6);
  D.crest = crest;
  const xs = [];
  for (let x = -20; x <= W + 20; x += 10) xs.push(x);
  const top = xs.map((x) => [x, crest(x)]);
  const id = `l${gid++}`;
  push(`<linearGradient id="${id}" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${D.lit[0]}"/><stop offset="1" stop-color="${D.lit[1]}"/></linearGradient>`);
  push(`<path d="M-20 ${H} L${top.map((p) => `${p[0]} ${f(p[1])}`).join(" L")} L${W + 20} ${H} Z" fill="url(#${id})"/>`);
  // Shadow lenses: under parts of the crest, the slip face falls away to the left of a diagonal ridge
  const sid = `s${gid++}`;
  push(`<linearGradient id="${sid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${D.sh[0]}"/><stop offset="1" stop-color="${D.sh[1]}"/></linearGradient>`);
  let lens = "";
  const segs = 2 + Math.floor(rand() * 2);
  for (let s = 0; s < segs; s++) {
    const x0 = r(-100, W - 200), len = r(D.w * 0.35, D.w * 0.8);
    const drop = r(0.45, 0.9) * (D.amp + 30);
    const pts = [];
    for (let i = 0; i <= 24; i++) { const x = x0 + (len * i) / 24; pts.push([x, crest(x)]); }
    // lower edge: a curve that bulges down then rejoins the crest at the far end
    const low = [];
    for (let i = 24; i >= 0; i--) {
      const t = i / 24, x = x0 + len * t;
      low.push([x - Math.sin(t * Math.PI) * len * 0.12, crest(x) + Math.sin(Math.pow(t, 0.7) * Math.PI) * drop]);
    }
    lens += "M" + pts.concat(low).map((p) => `${f(p[0])} ${f(p[1])}`).join(" L") + " Z ";
  }
  push(`<path d="${lens}" fill="url(#${sid})"/>`);
  // Knife-edge highlight on the crest
  push(`<path d="M${top.map((p) => `${p[0]} ${f(p[1] + 0.6)}`).join(" L")}" fill="none" stroke="#fff3dc" stroke-width="${f(0.8 + di * 0.35)}" opacity="0.8"/>`);
  // Wind ripples on the lit slope: wavy lines parallel to the crest, fading downwards
  if (D.rip) {
    let rip = "";
    const rows = D.rip;
    for (let k = 1; k <= rows; k++) {
      const off = k * (D.amp * 0.08 + 4 + di * 1.5);
      const xa = r(-40, W * 0.6), xb = xa + r(160, 700);
      let d = "";
      for (let x = xa; x <= xb; x += 14) {
        const y = crest(x) + off + Math.sin(x / (9 + di * 3) + k) * (1 + di * 0.5);
        d += `${d ? " L" : "M"}${f(x)} ${f(y)}`;
      }
      rip += d + " ";
    }
    push(`<path d="${rip}" fill="none" stroke="#a9603c" stroke-width="${f(0.6 + di * 0.25)}" opacity="${f(0.22 + di * 0.03)}" stroke-linecap="round"/>`);
    push(`<path d="${rip}" fill="none" stroke="#fff0d4" stroke-width="${f(0.5 + di * 0.2)}" opacity="0.3" transform="translate(0 ${f(1.2 + di * 0.4)})"/>`);
  }
  // Heat shimmer at the far horizon
  if (di === 0) push(`<rect x="0" y="${D.y - 60}" width="${W}" height="70" fill="url(#hz)" filter="url(#haze)"/>`);
}

// A single walker with a short noon shadow, and a dotted trail of footprints over the dune
const wx = 640, wy = dunes[3].crest(640) + 30;
let steps = "";
for (let i = 1; i < 30; i++) { const x = wx - i * 13; steps += `M${f(x + (i % 2) * 3)} ${f(dunes[3].crest(x) + 30 + i * 3.2 + 12 + (i % 2) * 2)} h3 `; }
push(`<path d="${steps}" stroke="#9a4f30" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>`);
push(`<g transform="translate(${wx} ${wy})">
  <ellipse cx="4" cy="12" rx="10" ry="2.5" fill="#8a3e28" opacity="0.6"/>
  <path d="M-3 12 L-1 -6 L3 -6 L5 12 Z" fill="#3b2a26"/>
  <path d="M-5 -6 Q1 -14 7 -6 L5 4 L-3 4 Z" fill="#f2efe8"/>
  <circle cx="1" cy="-14" r="3.6" fill="#f2efe8"/>
</g>`);

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.16"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 034</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
