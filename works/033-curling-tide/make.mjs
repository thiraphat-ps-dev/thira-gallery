// 033 — Curling Tide
// Stylised swells in flat vector: every wave is a stack of nested humps in alternating blues,
// topped by a spiral curl of foam. Rows recede toward a low red sun.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3303;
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

const C = { sky: "#f0dfb8", sky2: "#e8c48d", sun: "#d4472c", ink: "#0f1d3a", deep: "#173564", mid: "#25588a", light: "#3f86a8", foam: "#f4ecd6", cloud: "#f7ead0" };
const bands = [C.deep, C.mid, C.deep, C.light, C.mid];

const out = [];
const push = (s) => out.push(s);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Curling Tide</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.sky}"/><stop offset="1" stop-color="${C.sky2}"/>
  </linearGradient>
  <filter id="grain" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="6" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.15  0 0 0 -1 0.55"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// Sun with flat rings and banded clouds
push(`<circle cx="860" cy="230" r="150" fill="#ecb67a" opacity="0.5"/>
<circle cx="860" cy="230" r="112" fill="#e58f5a" opacity="0.55"/>
<circle cx="860" cy="230" r="78" fill="${C.sun}"/>`);
function cloud(x, y, w, h) {
  // three stacked rounded strips, each shorter than the one below
  let s = "";
  for (let i = 0; i < 3; i++) {
    const ww = w * (1 - i * 0.28), xx = x + r(-0.1, 0.2) * w * i;
    s += `<rect x="${f(xx)}" y="${f(y - i * h)}" width="${f(ww)}" height="${f(h)}" rx="${f(h / 2)}"/>`;
  }
  return s;
}
push(`<g fill="${C.cloud}">${cloud(80, 170, 330, 22)}${cloud(620, 300, 420, 20)}${cloud(940, 110, 230, 18)}</g>`);
push(`<g fill="none" stroke="${C.sun}" stroke-width="2" opacity="0.4"><path d="M90 192 h320 M630 320 h420 M950 128 h230"/></g>`);

// A wave hump: base line y, from x0 to x1, crest at xc with height h. Leading (right) face is steeper.
function hump(x0, x1, y, h, xc) {
  const a = xc - x0, b = x1 - xc;
  return `M${f(x0)} ${f(y)} C${f(x0 + a * 0.45)} ${f(y)} ${f(xc - a * 0.45)} ${f(y - h)} ${f(xc)} ${f(y - h)} C${f(xc + b * 0.35)} ${f(y - h)} ${f(x1 - b * 0.55)} ${f(y)} ${f(x1)} ${f(y)} Z`;
}
// Archimedean spiral as a thick foam stroke
function spiral(cx, cy, R, turns, dir) {
  let d = "";
  const n = Math.round(turns * 36);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = dir * (t * turns * Math.PI * 2) - Math.PI / 2;
    const rr = R * (1 - t * 0.9);
    d += `${i ? " L" : "M"}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`;
  }
  return d;
}

function wave(x0, x1, y, h) {
  const xc = x0 + (x1 - x0) * r(0.55, 0.68);
  const g = h / 7;
  let s = "";
  // nested humps: each one inset and lower, so stripes run parallel to the wave's back
  for (let k = 0; k < 6; k++) {
    const col = k === 0 ? C.ink : bands[(k - 1) % bands.length];
    s += `<path d="${hump(x0 + k * g * 1.6, x1 - k * g * 0.6, y, Math.max(2, h - k * g), xc + k * g * 0.4)}" fill="${col}"/>`;
  }
  // foam lip along the crest
  const R = h * r(0.2, 0.3), cx = xc + R * 0.6, cy = y - h + R;
  s += `<path d="${spiral(cx, cy, R, r(1.1, 2.1), 1)}" fill="none" stroke="${C.foam}" stroke-width="${f(Math.max(2, h * 0.05))}" stroke-linecap="round"/>`;
  s += `<path d="M${f(xc - h * 0.9)} ${f(y - h * 0.6)} Q${f(xc - h * 0.4)} ${f(y - h * 1.02)} ${f(xc + R * 0.6)} ${f(y - h - 0.5)}" fill="none" stroke="${C.foam}" stroke-width="${f(Math.max(1.5, h * 0.035))}" stroke-linecap="round"/>`;
  // foam fingers flung forward off the lip
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + i * 0.32;
    const fx = cx + Math.cos(a) * R * 1.35, fy = cy + Math.sin(a) * R * 1.35 - R * 0.4;
    s += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(R * r(0.08, 0.15))}" fill="${C.foam}"/>`;
  }
  // thin back-stripes of foam
  for (let k = 1; k < 4; k++) {
    s += `<path d="M${f(x0 + (x1 - x0) * 0.18 + k * g * 2)} ${f(y - 2)} Q${f(xc - h * 0.6)} ${f(y - h + k * g * 1.4)} ${f(xc - k * g * 0.6)} ${f(y - h + k * g * 1.1)}" fill="none" stroke="${C.foam}" stroke-width="${f(Math.max(0.8, h * 0.012))}" opacity="0.55" stroke-linecap="round"/>`;
  }
  return s;
}

// Rows from the horizon forward; each row sits on a band of flat water
const rows = [
  { y: 420, h: 26, n: 9, wmin: 90, wmax: 150 },
  { y: 470, h: 44, n: 7, wmin: 150, wmax: 230 },
  { y: 540, h: 70, n: 6, wmin: 220, wmax: 320 },
  { y: 640, h: 110, n: 4, wmin: 320, wmax: 460 },
  { y: 790, h: 190, n: 3, wmin: 480, wmax: 680 },
];
push(`<rect x="0" y="400" width="${W}" height="${H - 400}" fill="${C.deep}"/>`);
push(`<path d="M0 401 H${W}" stroke="${C.ink}" stroke-width="2"/>`);
push(`<g fill="${C.sun}" opacity="0.65">${[0, 1, 2, 3].map((i) => `<rect x="${860 - 60 + i * 12}" y="${405 + i * 7}" width="${120 - i * 24}" height="3" rx="1.5"/>`).join("")}</g>`);
for (const R of rows) {
  // flat-water ripple dashes
  let dash = "";
  for (let i = 0; i < 10; i++) { const x = r(0, W), y = R.y - R.h * 0.1 + r(0, 30); dash += `M${f(x)} ${f(y)} h${f(r(10, 40) * (R.h / 60))} `; }
  push(`<path d="${dash}" stroke="${C.mid}" stroke-width="${f(1 + R.h / 60)}" stroke-linecap="round"/>`);
  let x = -r(0.2, 0.5) * R.wmax;
  const waves = [];
  while (x < W + 20) { const w = r(R.wmin, R.wmax); waves.push([x, x + w]); x += w * r(0.4, 0.75); }
  for (const [a, b] of waves) push(wave(a, b, R.y + r(-R.h * 0.15, R.h * 0.2), R.h * r(0.7, 1.25)));
}

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.25"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${C.foam}" opacity="0.4">thira-gallery · 033</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
