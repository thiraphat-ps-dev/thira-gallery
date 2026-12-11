// 035 — Aurora Snowfield
// Northern lights as curtains of thin vertical gradient rays hung along drifting ribbons,
// blurred into light, over a blue-shadowed snowfield with spruce and one lit cabin.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3505;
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
<title>Aurora Snowfield</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#02040f"/><stop offset="0.5" stop-color="#071a33"/>
    <stop offset="0.8" stop-color="#0f3046"/><stop offset="1" stop-color="#1d4a52"/>
  </linearGradient>
  <linearGradient id="rayG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#b44dff" stop-opacity="0"/>
    <stop offset="0.35" stop-color="#9b5cff" stop-opacity="0.35"/>
    <stop offset="0.7" stop-color="#3ff2b0" stop-opacity="0.6"/>
    <stop offset="0.93" stop-color="#b6ffd8" stop-opacity="0.95"/>
    <stop offset="1" stop-color="#3ff2b0" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="rayB" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3fd7f2" stop-opacity="0"/>
    <stop offset="0.6" stop-color="#3fe8c8" stop-opacity="0.35"/>
    <stop offset="0.94" stop-color="#9dffcf" stop-opacity="0.8"/>
    <stop offset="1" stop-color="#3ff2b0" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7fb3b8"/><stop offset="0.4" stop-color="#4f7d98"/><stop offset="1" stop-color="#1d2f52"/>
  </linearGradient>
  <linearGradient id="snow2" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#bfe8de"/><stop offset="0.3" stop-color="#7aa8bf"/><stop offset="1" stop-color="#223a63"/>
  </linearGradient>
  <radialGradient id="win"><stop offset="0" stop-color="#ffc46b" stop-opacity="0.9"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="2.2 5"/></filter>
  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="40"/></filter>
  <symbol id="spruce" viewBox="-20 -100 40 100" overflow="visible">
    <path d="M0 -100 L4 -86 L2 -86 L8 -70 L4 -70 L11 -52 L6 -52 L14 -32 L8 -32 L17 -10 L2 -10 L2 0 L-2 0 L-2 -10 L-17 -10 L-8 -32 L-14 -32 L-6 -52 L-11 -52 L-4 -70 L-8 -70 L-2 -86 L-4 -86 Z"/>
  </symbol>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// Stars
let stars = "";
for (let i = 0; i < 320; i++) {
  const y = Math.pow(rand(), 1.3) * 520;
  stars += `M${f(r(0, W))} ${f(y)} h0.1 `;
}
push(`<path d="${stars}" stroke="#e6f0ff" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`);
let bright = "";
for (let i = 0; i < 30; i++) bright += `M${f(r(0, W))} ${f(r(0, 400))} h0.1 `;
push(`<path d="${bright}" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity="0.9"/>`);

// Broad colour glow behind the curtains
push(`<g filter="url(#glow)" opacity="0.55"><ellipse cx="560" cy="330" rx="520" ry="110" fill="#1fbf8f"/><ellipse cx="350" cy="200" rx="300" ry="80" fill="#6a3cc8"/></g>`);

// Curtains: rays hung from a drifting ribbon. Lower edge = ribbon(x); height varies along it.
function curtain(x0, x1, base, amp, freq, hMin, hMax, grad, opMul) {
  const ph = r(0, 6.28), ph2 = r(0, 6.28);
  let s = `<g filter="url(#soft)" fill="url(#${grad})">`;
  for (let x = x0; x < x1; x += r(2.5, 5)) {
    const t = (x - x0) / (x1 - x0);
    const y = base + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.7 + ph2) * amp * 0.35;
    const env = Math.sin(t * Math.PI);
    const h = (hMin + (hMax - hMin) * (0.5 + 0.5 * Math.sin(x * 0.013 + ph2))) * (0.5 + env * 0.6);
    const op = env * opMul * r(0.35, 1);
    s += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(r(2, 6))}" height="${f(h)}" opacity="${f(op * 100) / 100}"/>`;
  }
  return s + `</g>`;
}
push(curtain(-60, 900, 300, 60, 0.006, 120, 300, "rayG", 0.9));
push(curtain(250, 1260, 380, 45, 0.008, 90, 220, "rayB", 0.75));
push(curtain(600, 1150, 220, 30, 0.01, 60, 160, "rayG", 0.5));

// Distant ridge, then snowfield waves
const ridge = (x) => 520 + Math.sin(x / 130) * 16 + Math.sin(x / 47 + 2) * 7 - Math.exp(-((x - 980) ** 2) / 20000) * 60;
let rd = `M0 ${H}`;
for (let x = 0; x <= W; x += 12) rd += ` L${x} ${f(ridge(x))}`;
push(`<path d="${rd} L${W} ${H} Z" fill="#203c58"/>`);
push(`<path d="M${Array.from({ length: 101 }, (_, i) => `${i * 12} ${f(ridge(i * 12) + 1)}`).join(" L")}" fill="none" stroke="#9fe6cf" stroke-width="1.2" opacity="0.5"/>`);
// treeline on the ridge
let trees = "";
for (let i = 0; i < 140; i++) {
  const x = r(0, W), s = r(0.14, 0.3);
  trees += `<use href="#spruce" x="${f(x)}" y="${f(ridge(x) + 6)}" width="40" height="100" transform="translate(${f(x)} ${f(ridge(x) + 6)}) scale(${f(s * 100) / 100}) translate(${f(-x)} ${f(-ridge(x) - 6)})"/>`;
}
push(`<g fill="#0c1b2e">${trees}</g>`);

const field = (x) => 610 + Math.sin(x / 210 + 1) * 26 + Math.sin(x / 83) * 8;
let fd = `M0 ${H}`;
for (let x = 0; x <= W; x += 12) fd += ` L${x} ${f(field(x))}`;
push(`<path d="${fd} L${W} ${H} Z" fill="url(#snow)"/>`);
// aurora light pooled on the snow
push(`<ellipse cx="520" cy="640" rx="420" ry="40" fill="#5ff2c0" opacity="0.18" filter="url(#glow)"/>`);
const near = (x) => 700 + Math.sin(x / 260 + 4) * 30 + Math.sin(x / 70) * 6;
let nd = `M0 ${H}`;
for (let x = 0; x <= W; x += 12) nd += ` L${x} ${f(near(x))}`;
push(`<path d="${nd} L${W} ${H} Z" fill="url(#snow2)"/>`);
// wind-carved sastrugi lines
let sas = "";
for (let i = 0; i < 40; i++) {
  const x = r(0, W), y = r(near(x) + 12, H - 6), l = r(20, 80);
  sas += `M${f(x)} ${f(y)} q${f(l / 2)} ${f(-r(2, 5))} ${f(l)} ${f(r(-1, 2))} `;
}
push(`<path d="${sas}" stroke="#cdeee6" stroke-width="1.2" fill="none" opacity="0.35"/>`);

// Cabin on the middle field with a warm window, and its glow on the snow
const cx = 820, cy = field(820) + 4;
push(`<circle cx="${cx + 4}" cy="${f(cy - 8)}" r="70" fill="url(#win)" opacity="0.55"/>
<g transform="translate(${cx} ${f(cy)})">
  <path d="M-26 0 V-22 H26 V0 Z" fill="#141a26"/>
  <path d="M-32 -20 L0 -42 L32 -20 Z" fill="#141a26"/>
  <path d="M-33 -20 L0 -43 L33 -20 L28 -20 L0 -38 L-28 -20 Z" fill="#dff3ee"/>
  <rect x="12" y="-40" width="6" height="12" fill="#141a26"/>
  <rect x="-16" y="-15" width="9" height="8" fill="#ffc46b"/>
  <rect x="4" y="-15" width="9" height="8" fill="#ffb24f"/>
</g>`);
// near spruces framing the scene
let ns = "";
for (const [x, s] of [[60, 2.6], [128, 1.9], [182, 1.4], [1060, 2.2], [1130, 3], [1000, 1.2], [700, 0.7], [880, 0.6]]) {
  const y = (x > 600 && x < 950) ? field(x) + 4 : near(x) + 8;
  ns += `<use href="#spruce" transform="translate(${x} ${f(y)}) scale(${s})" width="40" height="100" x="-20" y="-100"/>`;
}
push(`<g fill="#08111f">${ns}</g>`);
// snow caught on the near spruces
push(`<g fill="#bfe8de" opacity="0.55">${[[60, 2.6], [1130, 3]].map(([x, s]) => `<path transform="translate(${x} ${f(near(x) + 8)}) scale(${s})" d="M-6 -70 L0 -78 L6 -70 Z M-10 -50 L-3 -56 L4 -52 Z M3 -30 L10 -34 L14 -28 Z"/>`).join("")}</g>`);

// falling-sparkle on snow
let sp = "";
for (let i = 0; i < 120; i++) { const x = r(0, W); sp += `M${f(x)} ${f(r(near(x) + 4, H))} h0.1 `; }
push(`<path d="${sp}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 035</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
