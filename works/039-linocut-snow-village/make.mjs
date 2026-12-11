// 039 — Linocut Snow Village
// A hillside village on a snowy night as a three-colour relief print: navy ink, cream paper,
// and a yellow block for lit windows. Shading is carved — tapered gouge marks cut out of the ink.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3909;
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

const INK = "#1d2a4a", PAPER = "#efe6d2", GOLD = "#f0b63c", RED = "#b6432f";

// A gouge mark: a tapered, slightly curved sliver from (x,y) along angle a
function gouge(x, y, len, a, w) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
  const bend = r(-0.15, 0.15) * len;
  const mx = x + c * len * 0.45 + nx * bend, my = y + s * len * 0.45 + ny * bend;
  const ex = x + c * len, ey = y + s * len;
  return `M${f(x)} ${f(y)}Q${f(mx + nx * w)} ${f(my + ny * w)} ${f(ex)} ${f(ey)}Q${f(mx - nx * w * 0.6)} ${f(my - ny * w * 0.6)} ${f(x)} ${f(y)}Z`;
}

const out = [];
const push = (s) => out.push(s);
let cutsInk = "", cutsPaper = "", windows = ""; // paper-coloured cuts through ink, ink-coloured marks on paper

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Linocut Snow Village</title>
<defs>
  <filter id="press" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="speck" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="17" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.937  0 0 0 0 0.902  0 0 0 0 0.824  0 0 0 -14 5.5"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g filter="url(#press)">`);

// Sky block (ink), with the moon left as bare paper and carved rings around it
const MX = 930, MY = 150;
push(`<rect width="${W}" height="560" fill="${INK}"/>`);
push(`<circle cx="${MX}" cy="${MY}" r="54" fill="${PAPER}"/>`);
push(`<circle cx="${MX}" cy="${MY}" r="46" fill="${GOLD}"/>`);
for (let ring = 0; ring < 9; ring++) {
  const R = 78 + ring * 26;
  const n = Math.floor(R / 7);
  for (let i = 0; i < n; i++) {
    if (rand() < 0.25 + ring * 0.05) continue;
    const a = (i / n) * Math.PI * 2 + r(-0.05, 0.05);
    const x = MX + Math.cos(a) * R, y = MY + Math.sin(a) * R;
    cutsInk += gouge(x, y, r(14, 26) * (1 - ring * 0.05), a + Math.PI / 2, 2.6 - ring * 0.18);
  }
}
// Sky: horizontal wind cuts away from the moon
for (let i = 0; i < 120; i++) {
  const x = r(0, W), y = r(20, 420);
  if (Math.hypot(x - MX, y - MY) < 320) continue;
  cutsInk += gouge(x, y, r(18, 50), r(-0.12, 0.08), r(1, 2.2));
}

// Hills: far ridge (paper with ink hatching), village slope, foreground drift
const far = (x) => 430 - Math.sin(x / 180 + 1) * 40 - Math.sin(x / 70) * 10;
const slope = (x) => 520 - (x / W) * 110 + Math.sin(x / 140) * 18;
const front = (x) => 690 + Math.sin(x / 200 + 2) * 26;
const poly = (fn, step = 20) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += step) d += `L${x} ${f(fn(x))}`; return d + `L${W} ${H}Z`; };
push(`<path d="${poly(far)}" fill="${PAPER}"/>`);
// ink shading in the far hill's hollows: short slanted marks below the ridge
for (let i = 0; i < 260; i++) {
  const x = r(0, W), y = far(x) + r(8, 90);
  if (y > slope(x) - 4) continue;
  cutsPaper += gouge(x, y, r(10, 22), 0.5 + r(-0.1, 0.1), 1.3);
}
// forest of tiny pines on the far ridge
let pines = "";
for (let i = 0; i < 70; i++) {
  const x = r(0, W), y = far(x) + r(4, 30), h = r(16, 30);
  if (y > slope(x) - 10) continue;
  pines += `M${f(x)} ${f(y - h)}L${f(x + h * 0.32)} ${f(y)}L${f(x - h * 0.32)} ${f(y)}Z`;
}
push(`<path d="${pines}" fill="${INK}"/>`);
push(`<path d="${poly(slope)}" fill="${PAPER}"/>`);
push(`<path d="M0 ${f(slope(0))}${Array.from({ length: 61 }, (_, i) => `L${i * 20} ${f(slope(i * 20))}`).join("")}" fill="none" stroke="${INK}" stroke-width="3"/>`);
// slope shading: curved strokes following the hill, denser lower down
for (let i = 0; i < 420; i++) {
  const x = r(0, W), t = Math.pow(rand(), 0.7), y = slope(x) + 10 + t * (front(x) - slope(x) - 10);
  if (rand() > t * 1.1) continue;
  cutsPaper += gouge(x, y, r(14, 34), -0.09 + r(-0.05, 0.05), 1 + t * 1.4);
}

// Houses: navy walls, deep snow on the roofs, yellow windows, carved plank lines
function house(x, w, h, roofH) {
  const y = slope(x + w / 2) + 6;
  let s = "";
  s += `<path d="M${f(x)} ${f(y)}V${f(y - h)}H${f(x + w)}V${f(y)}Z" fill="${INK}" stroke="${PAPER}" stroke-width="2.5"/>`;
  // planks carved
  for (let py = y - h + 7; py < y - 3; py += 7) cutsInk += gouge(x + 3, py, w - 6, 0, 0.8);
  // windows
  const nWin = Math.max(1, Math.floor(w / 26));
  for (let i = 0; i < nWin; i++) {
    const wx = x + (w / (nWin + 1)) * (i + 1) - 5, wy = y - h * 0.68;
    if (rand() < 0.8) windows += `<rect x="${f(wx)}" y="${f(wy)}" width="10" height="12" fill="${GOLD}"/><path d="M${f(wx + 5)} ${f(wy)}v12M${f(wx)} ${f(wy + 6)}h10" stroke="${INK}" stroke-width="1.6"/>`;
  }
  // door
  if (rand() < 0.6) s += `<rect x="${f(x + w * 0.15)}" y="${f(y - 16)}" width="9" height="16" fill="${rand() < 0.4 ? RED : INK}" stroke="${PAPER}" stroke-width="1"/>`;
  // roof: snow slab, thick and rounded at the eaves
  const rx0 = x - 8, rx1 = x + w + 8, top = y - h - roofH;
  s += `<path d="M${f(rx0)} ${f(y - h + 3)}Q${f(rx0 - 4)} ${f(y - h - 4)} ${f(rx0 + 6)} ${f(y - h - 6)}L${f(x + w / 2)} ${f(top - 6)}L${f(rx1 - 6)} ${f(y - h - 6)}Q${f(rx1 + 4)} ${f(y - h - 4)} ${f(rx1)} ${f(y - h + 3)}Q${f(x + w / 2)} ${f(y - h - 2)} ${f(rx0)} ${f(y - h + 3)}Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/>`;
  // icicles
  for (let ix = rx0 + 6; ix < rx1 - 4; ix += r(6, 11)) s += `<path d="M${f(ix)} ${f(y - h + 1)}l2 ${f(r(4, 10))}l2 ${f(-r(4, 10))}Z" fill="${PAPER}"/>`;
  // chimney + smoke
  if (rand() < 0.6) {
    const cx = x + w * 0.7, cy = top + (x + w - cx) / (w / 2) * roofH * 0.6 + 4;
    s += `<rect x="${f(cx)}" y="${f(cy - 16)}" width="9" height="18" fill="${INK}"/><rect x="${f(cx - 2)}" y="${f(cy - 20)}" width="13" height="6" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/>`;
    let sm = `M${f(cx + 4)} ${f(cy - 22)}`;
    for (let k = 1; k < 9; k++) sm += `Q${f(cx + 4 + k * 5 + (k % 2 ? 5 : -5) + k * 1.5)} ${f(cy - 22 - k * 9 + 4)} ${f(cx + 4 + k * 6)} ${f(cy - 22 - k * 9)}`;
    s += `<path d="${sm}" fill="none" stroke="${PAPER}" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`;
  }
  return s;
}
// Pine trees between houses
function pine(x, y, h) {
  let s = `<path d="`;
  for (let k = 0; k < 4; k++) {
    const t = y - h + k * h * 0.22, w = h * (0.16 + k * 0.1);
    s += `M${f(x)} ${f(t)}L${f(x + w)} ${f(t + h * 0.3)}L${f(x - w)} ${f(t + h * 0.3)}Z`;
  }
  s += `" fill="${INK}"/><rect x="${f(x - 3)}" y="${f(y - 4)}" width="6" height="10" fill="${INK}"/>`;
  for (let k = 0; k < 4; k++) { const t = y - h + k * h * 0.22 + h * 0.28, w = h * (0.16 + k * 0.1); cutsInk += gouge(x - w * 0.9, t, w * 0.8, -0.35, 1.4); }
  return s;
}

const houses = [];
let hx = 40;
while (hx < W - 80) {
  const w = r(60, 120);
  houses.push([hx, w, r(36, 60), r(26, 46)]);
  hx += w + r(18, 70);
}
// draw back (right/higher) first so lower houses overlap
houses.sort((a, b) => slope(a[0]) - slope(b[0]));
for (const h of houses) push(house(...h));
for (let i = 0; i < 7; i++) { const x = r(160, W - 160); push(pine(x, slope(x) + r(50, 110), r(50, 90))); }

// Foreground drift: ink band with a carved snow surface, big trees framing
push(`<path d="${poly(front, 15)}" fill="${INK}"/>`);
for (let i = 0; i < 160; i++) {
  const x = r(-20, W), y = front(x) + r(6, 110);
  cutsInk += gouge(x, y, r(30, 90), r(-0.06, 0.06), r(1.4, 3.4));
}
// path of footprints
for (let i = 0; i < 16; i++) { const x = 600 + i * 22, y = front(x) + 30 + i * 4 + (i % 2) * 6; cutsInk += `M${f(x)} ${f(y)}h10v4h-10Z`; }
push(pine(90, 790, 260));
push(pine(1120, 790, 300));

// apply carving
push(`<path d="${cutsInk}" fill="${PAPER}"/>`);
push(`<path d="${cutsPaper}" fill="${INK}"/>`);
push(windows);

// Falling snow: irregular paper flecks over the ink areas
let snow = "";
for (let i = 0; i < 260; i++) {
  const x = r(0, W), y = r(0, H), s = r(1.6, 4.2);
  snow += `M${f(x - s)} ${f(y)}Q${f(x)} ${f(y - s * 1.2)} ${f(x + s)} ${f(y)}Q${f(x)} ${f(y + s)} ${f(x - s)} ${f(y)}Z`;
}
push(`<path d="${snow}" fill="${PAPER}"/>`);
push(`</g>`);
// Ink-starved speckle: paper showing through
push(`<rect width="${W}" height="${H}" filter="url(#speck)" opacity="0.45"/>`);
// paper margin like a hand-pulled print
push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${PAPER}" stroke-width="36"/>`);
push(`<text x="${W - 22}" y="${H - 4}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 039</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
