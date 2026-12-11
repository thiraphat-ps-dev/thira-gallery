// 040 — Volcano at Dusk
// An erupting cone after sunset, painted with stacked radial glows the way a gradient mesh would:
// a plume of hundreds of puffs lit orange from below and violet from above, lava threads down the
// flanks, and a cracked lava field glowing in the foreground.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 4010;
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
const CX = 610, CY = 360; // crater

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Volcano at Dusk</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#140b26"/><stop offset="0.3" stop-color="#3a1640"/>
    <stop offset="0.5" stop-color="#8a2c3c"/><stop offset="0.62" stop-color="#d9603a"/><stop offset="0.7" stop-color="#f29a4a"/><stop offset="1" stop-color="#f6b25a"/>
  </linearGradient>
  <radialGradient id="puffLit" cx="0.5" cy="0.7" r="0.6">
    <stop offset="0" stop-color="#ff9a4a" stop-opacity="0.9"/><stop offset="0.45" stop-color="#b5464a" stop-opacity="0.65"/><stop offset="1" stop-color="#3a1c3e" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="puffDark" cx="0.45" cy="0.35" r="0.6">
    <stop offset="0" stop-color="#6a4a78" stop-opacity="0.95"/><stop offset="0.55" stop-color="#3a2846" stop-opacity="0.85"/><stop offset="1" stop-color="#21162c" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="puffMid" cx="0.5" cy="0.55" r="0.6">
    <stop offset="0" stop-color="#9b4a5a" stop-opacity="0.95"/><stop offset="0.55" stop-color="#5a2e4a" stop-opacity="0.8"/><stop offset="1" stop-color="#2a1a34" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ff7a2e" stop-opacity="0.5"/><stop offset="1" stop-color="#ff4a1f" stop-opacity="0"/></radialGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a1422"/><stop offset="1" stop-color="#0e0810"/>
  </linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ff7a2e" stop-opacity="0.55"/><stop offset="0.25" stop-color="#ff7a2e" stop-opacity="0"/>
  </linearGradient>
  <filter id="b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="b4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
  <filter id="b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// Evening stars up high
let st = "";
for (let i = 0; i < 90; i++) st += `M${f(r(0, W))} ${f(Math.pow(rand(), 2) * 220)}h0.1`;
push(`<path d="${st}" stroke="#ffe9d6" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>`);

// Distant ranges against the afterglow
for (const [base, amp, c] of [[520, 40, "#5a2236"], [560, 30, "#3a1628"]]) {
  const ph = r(0, 6);
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 15) d += `L${x} ${f(base - Math.abs(Math.sin(x / 160 + ph)) * amp - Math.sin(x / 47) * 5)}`;
  push(`<path d="${d}L${W} ${H}Z" fill="${c}"/>`);
}

// The plume: puffs rising from the crater, drifting right with height; lit from below near the vent
let puffs = [];
for (let i = 0; i < 420; i++) {
  const t = Math.pow(rand(), 0.8); // 0 at vent, 1 at top
  const y = CY - 10 - t * 360;
  const drift = t * t * 380;
  const spread = 20 + t * 130;
  const x = CX + drift + r(-spread, spread);
  const R = 22 + t * 80 * r(0.6, 1.2);
  puffs.push({ x, y, R, t });
}
puffs.sort((a, b) => b.t - a.t); // top first, so the lit base sits in front
let pl = "";
for (const p of puffs) {
  const g = p.t < 0.28 ? "puffLit" : p.t < 0.55 ? (rand() < 0.5 ? "puffMid" : "puffLit") : (rand() < 0.75 ? "puffDark" : "puffMid");
  pl += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.R)}" fill="url(#${g})"/>`;
}
push(`<g filter="url(#b4)">${pl}</g>`);
// The plume's anvil-like spread at the top: a long soft band
push(`<ellipse cx="${CX + 420}" cy="${CY - 340}" rx="380" ry="46" fill="#3a2846" opacity="0.55" filter="url(#b8)"/>`);

// Lightning inside the plume
push(`<path d="M${CX + 70} ${CY - 170} l-14 26 l12 2 l-18 34 l10 0 l-16 30" fill="none" stroke="#f3e6ff" stroke-width="2" stroke-linejoin="round" filter="url(#b2)"/>
<path d="M${CX + 70} ${CY - 170} l-14 26 l12 2 l-18 34 l10 0 l-16 30" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>`);

// Vent glow and fountain of ejecta
push(`<circle cx="${CX}" cy="${CY}" r="140" fill="url(#glow)"/>`);
let ej = "";
for (let i = 0; i < 60; i++) {
  const a = -Math.PI / 2 + r(-0.7, 0.7), v = r(40, 150);
  const x1 = CX + Math.cos(a) * v, y1 = CY + Math.sin(a) * v;
  ej += `M${f(CX + r(-10, 10))} ${CY}Q${f(CX + Math.cos(a) * v * 0.6)} ${f(CY + Math.sin(a) * v * 1.1)} ${f(x1 + Math.cos(a) * 20)} ${f(y1 + 30)}`;
}
push(`<path d="${ej}" fill="none" stroke="#ffb347" stroke-width="1.2" opacity="0.55" stroke-linecap="round"/>`);
let sp = "";
for (let i = 0; i < 80; i++) { const a = -Math.PI / 2 + r(-1, 1), v = r(20, 170); sp += `M${f(CX + Math.cos(a) * v)} ${f(CY + Math.sin(a) * v * 0.9)}h0.1`; }
push(`<path d="${sp}" stroke="#ffe08a" stroke-width="2.5" stroke-linecap="round"/>`);

// Cone
const coneL = (t) => [CX - 30 - t * 560, CY + t * 330 + Math.sin(t * 9) * 6];
const coneR = (t) => [CX + 30 + t * 600, CY + t * 330 + Math.sin(t * 7 + 1) * 6];
let cd = `M${f(coneL(1)[0])} ${f(coneL(1)[1])}`;
for (let i = 20; i >= 0; i--) { const [x, y] = coneL(Math.pow(i / 20, 1.6)); cd += `L${f(x + r(-3, 3))} ${f(y)}`; }
cd += `Q${CX} ${CY - 8} ${CX + 30} ${CY}`;
for (let i = 0; i <= 20; i++) { const [x, y] = coneR(Math.pow(i / 20, 1.6)); cd += `L${f(x + r(-3, 3))} ${f(y)}`; }
cd += `L${W + 40} ${H}L-40 ${H}Z`;
push(`<path d="${cd}" fill="url(#cone)"/><path d="${cd}" fill="url(#rim)"/>`);

// Lava rivers down the flanks: braided paths with a blurred glow under a bright core
let lava = "";
for (let k = 0; k < 6; k++) {
  let x = CX + r(-20, 20), y = CY + 4;
  const dir = [-1, 1, -1, 1, -1, 1][k];
  let slopeX = [1.5, 0.5, 0.8, 1.2, 0.3, 0.2][k];
  let d = `M${f(x)} ${f(y)}`;
  const steps = Math.floor(r(14, 30));
  for (let s = 0; s < steps; s++) {
    slopeX = Math.max(0.1, slopeX + r(-0.35, 0.35));
    x += dir * slopeX * r(6, 14) + Math.sin(s * 0.8 + k) * 5; y += r(9, 16);
    d += `Q${f(x - dir * 6)} ${f(y - 6)} ${f(x)} ${f(y)}`;
  }
  lava += d;
}
push(`<path d="${lava}" fill="none" stroke="#ff5a1f" stroke-width="9" opacity="0.6" filter="url(#b8)" stroke-linejoin="round"/>`);
push(`<path d="${lava}" fill="none" stroke="#ff8a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`);
push(`<path d="${lava}" fill="none" stroke="#ffe08a" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/>`);

// Foreground lava field: dark crust broken by glowing cracks (random branching walks)
push(`<path d="M-10 ${H}L-10 690Q300 660 600 700T1210 680L1210 ${H}Z" fill="#0b0609"/>`);
let cracks = "";
for (let i = 0; i < 26; i++) {
  let x = r(-20, W), y = r(700, 800), a = r(0, Math.PI * 2);
  let d = `M${f(x)} ${f(y)}`;
  for (let s = 0; s < 10; s++) {
    a += r(-0.9, 0.9);
    x += Math.cos(a) * r(10, 28); y += Math.sin(a) * r(3, 9);
    if (y < 690) y = 692;
    d += `L${f(x)} ${f(y)}`;
    if (rand() < 0.2) { const b = a + r(-1.6, 1.6); d += `M${f(x)} ${f(y)}l${f(Math.cos(b) * 20)} ${f(Math.sin(b) * 6)}M${f(x)} ${f(y)}`; }
  }
  cracks += d;
}
push(`<path d="${cracks}" fill="none" stroke="#ff4a1f" stroke-width="7" opacity="0.5" filter="url(#b8)"/>`);
push(`<path d="${cracks}" fill="none" stroke="#ff9a3c" stroke-width="1.8" stroke-linejoin="round"/>`);
push(`<path d="${cracks}" fill="none" stroke="#ffe7a0" stroke-width="0.6"/>`);

// A watcher on the ridge, small against it all
push(`<g fill="#070406" transform="translate(180 694)"><rect x="-3" y="-22" width="6" height="22" rx="2"/><circle cy="-26" r="4.5"/><path d="M3 -18 L14 -6 L12 -4 L2 -14 Z"/></g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 040</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
