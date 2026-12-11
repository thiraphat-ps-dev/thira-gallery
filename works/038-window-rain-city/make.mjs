// 038 — Window Rain, City
// A city at night seen through a wet window: out-of-focus lights become bokeh discs, while the
// glass in front carries sharp droplets (each one a tiny lens: dark rim, bright inverted core)
// and the wandering trails that running drops leave behind.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3808;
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
const pick = (a) => a[Math.floor(rand() * a.length)];

const out = [];
const push = (s) => out.push(s);

// Light palettes
const warm = ["#ffb347", "#ff9a3c", "#ffd27a", "#ffcf8f"];
const red = ["#ff4b4b", "#ff3d5e", "#e8364a"];
const cool = ["#5ad1ff", "#7be3d6", "#8aa8ff", "#c77dff", "#ff5fb0"];

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Window Rain, City</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#090b18"/><stop offset="0.5" stop-color="#1a1430"/><stop offset="0.75" stop-color="#2a1a2e"/><stop offset="1" stop-color="#0e0c16"/>
  </linearGradient>
  <radialGradient id="bk" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.82" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.94" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <mask id="disc" maskContentUnits="objectBoundingBox"><circle cx="0.5" cy="0.5" r="0.5" fill="url(#bk)"/></mask>
  <radialGradient id="drop" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#ffe2b0" stop-opacity="0.85"/>
    <stop offset="0.35" stop-color="#d98a6a" stop-opacity="0.35"/>
    <stop offset="0.75" stop-color="#1b1428" stop-opacity="0.65"/>
    <stop offset="1" stop-color="#05040a" stop-opacity="0.9"/>
  </radialGradient>
  <radialGradient id="dropC" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#bfe9ff" stop-opacity="0.8"/>
    <stop offset="0.35" stop-color="#7a7fd0" stop-opacity="0.35"/>
    <stop offset="0.75" stop-color="#141428" stop-opacity="0.65"/>
    <stop offset="1" stop-color="#05040a" stop-opacity="0.9"/>
  </radialGradient>
  <filter id="blur12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="blur3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="fogF" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.004 0.008" numOctaves="3" seed="12" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.75  0 0 0 0 0.75  0 0 0 0 0.85  0 0 0 1.6 -0.55"/>
    <feGaussianBlur stdDeviation="6"/>
  </filter>
  <symbol id="d" overflow="visible">
    <ellipse cx="0" cy="0.6" rx="8.6" ry="8" fill="#0a0712" opacity="0.35"/>
    <ellipse cx="0" cy="0" rx="8" ry="7.8"/>
    <ellipse cx="-2.6" cy="-3.6" rx="2.2" ry="1.4" fill="#fff" opacity="0.85" transform="rotate(-30 -2.6 -3.6)"/>
    <path d="M-5.5 4 Q0 7.5 5.5 4" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.45"/>
  </symbol>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

// Big soft city glows (the shape of the street, far behind)
push(`<g filter="url(#blur12)" opacity="0.6">
  <ellipse cx="300" cy="470" rx="260" ry="90" fill="#7a2b55"/>
  <ellipse cx="820" cy="430" rx="340" ry="120" fill="#2b3b7a"/>
  <ellipse cx="600" cy="560" rx="500" ry="60" fill="#a0442a"/>
  <rect x="80" y="120" width="120" height="330" fill="#1d2a52"/>
  <rect x="930" y="60" width="150" height="380" fill="#251b47"/>
</g>`);

// Bokeh discs: building windows (small, cool, high), signs (saturated), traffic (warm/red, low band)
function bokeh(n, x0, x1, y0, y1, rr, cols, op) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const R = r(rr[0], rr[1]);
    s += `<circle cx="${f(r(x0, x1))}" cy="${f(r(y0, y1))}" r="${f(R)}" fill="${pick(cols)}" opacity="${f(r(op[0], op[1]) * 100) / 100}"/>`;
  }
  return `<g filter="url(#blur3)" style="mix-blend-mode:screen">${s}</g>`;
}
push(bokeh(90, 60, 1160, 80, 420, [6, 16], cool.concat(["#ffd27a"]), [0.15, 0.45]));
push(bokeh(40, 0, 1200, 420, 560, [26, 60], warm, [0.25, 0.55]));
push(bokeh(26, 0, 1200, 470, 600, [20, 44], red, [0.3, 0.6]));
push(bokeh(18, 0, 1200, 200, 520, [40, 80], cool, [0.12, 0.3]));
// Discs with a crisp brighter rim (lens-like), a handful only
let rims = "";
for (let i = 0; i < 26; i++) {
  const R = r(30, 64), c = pick(warm.concat(cool));
  rims += `<circle cx="${f(r(0, W))}" cy="${f(r(300, 620))}" r="${f(R)}" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-opacity="0.5" stroke-width="2"/>`;
}
push(`<g filter="url(#blur3)" style="mix-blend-mode:screen">${rims}</g>`);
// Wet-road light streaks (reflections), blurred verticals
let streaks = "";
for (let i = 0; i < 40; i++) streaks += `<rect x="${f(r(0, W))}" y="${f(r(560, 640))}" width="${f(r(6, 18))}" height="${f(r(60, 200))}" fill="${pick(warm.concat(red))}" opacity="${f(r(0.1, 0.3) * 100) / 100}"/>`;
push(`<g filter="url(#blur12)" style="mix-blend-mode:screen">${streaks}</g>`);

// Condensation fog on the glass, thicker at the bottom
push(`<rect width="${W}" height="${H}" filter="url(#fogF)" opacity="0.38"/>`);

// Trails left by running drops: thin wandering paths with beads
let trails = "", beads = [];
for (let i = 0; i < 16; i++) {
  let x = r(20, W - 20), y = r(-40, 300);
  const len = r(220, 640);
  let d = `M${f(x)} ${f(y)}`;
  const w = r(2.5, 5);
  for (let s = 0; s < len; s += 12) {
    x += r(-3.5, 3.5); y += 12;
    d += ` L${f(x)} ${f(y)}`;
    if (rand() < 0.25) beads.push([x + r(-2, 2), y, r(1.2, 2.6)]);
  }
  trails += `<path d="${d}" stroke-width="${f(w)}"/>`;
  beads.push([x, y + 4, w * 1.6]); // the drop at the head of the trail
}
push(`<g fill="none" stroke="#c9b8d8" stroke-opacity="0.16" stroke-linecap="round" stroke-linejoin="round">${trails}</g>`);
push(`<g fill="none" stroke="#000" stroke-opacity="0.25" stroke-linecap="round" transform="translate(1 1)">${trails.replace(/stroke-width="([\d.]+)"/g, (m, v) => `stroke-width="${f(v * 0.35)}"`)}</g>`);

// Droplets: size distribution skewed small; fill colour depends on what light lies behind them
let drops = "";
const all = [];
for (let i = 0; i < 520; i++) all.push([r(0, W), r(0, H), Math.pow(rand(), 2.6) * 12 + 1.6]);
for (const b of beads) all.push(b);
for (const [x, y, s] of all) {
  const g = y > 380 && y < 640 ? "drop" : "dropC";
  const sx = s / 8, sy = s / 8 * r(0.9, 1.18);
  drops += `<use href="#d" transform="translate(${f(x)} ${f(y)}) scale(${f(sx * 100) / 100} ${f(sy * 100) / 100})" fill="url(#${g})"/>`;
}
push(drops);

// Fine mist of micro-droplets
let mist = "";
for (let i = 0; i < 900; i++) mist += `M${f(r(0, W))} ${f(r(0, H))}h0.1`;
push(`<path d="${mist}" stroke="#d8d0ea" stroke-width="1.3" stroke-linecap="round" opacity="0.25"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 038</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
