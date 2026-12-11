// 032 — Ink Mist Peaks
// Ink-wash mountains: each peak is a dark ridge that bleeds downward into mist, roughened by a
// brush filter and textured with dry-brush strokes. A crooked pine leans in from the left.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3202;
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

// Midpoint-displaced profile of one peak (array of [x, y])
function peak(cx, top, base, halfW, rough) {
  const n = 64, pts = [];
  const noise = new Array(n + 1).fill(0);
  let step = n, a = (base - top) * rough;
  while (step > 1) {
    const h = step / 2;
    for (let i = h; i < n; i += step) noise[i] = (noise[i - h] + noise[i + h]) / 2 + r(-a, a);
    step = h; a *= 0.55;
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 - 1;
    const x = cx + t * halfW;
    const shape = Math.pow(1 - Math.pow(Math.abs(t), 2.2), 1.4); // rounded tower with steep flanks
    const y = base - (base - top) * shape + noise[i] * (0.4 + shape);
    pts.push([x, Math.min(base, y)]);
  }
  return pts;
}

const out = [];
const push = (s) => out.push(s);
let gid = 0;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Ink Mist Peaks</title>
<defs>
  <filter id="brush" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="bleed" x="-10%" y="-10%" width="120%" height="130%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="4" seed="9" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="2.2"/>
  </filter>
  <filter id="paper" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.48  0 0 0 0 0.36  0 0 0 -1 0.6"/>
  </filter>
  <filter id="fibres" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.01 0.05" numOctaves="3" seed="13" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.52  0 0 0 0 0.38  0 0 0 -1.6 0.95"/>
  </filter>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#efe7d5" stop-opacity="0"/>
    <stop offset="0.5" stop-color="#efe7d5" stop-opacity="0.92"/>
    <stop offset="1" stop-color="#efe7d5" stop-opacity="0"/>
  </linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#efe7d5"/>
<rect width="${W}" height="${H}" filter="url(#fibres)" opacity="0.22"/>`);

// A pale sun, barely more than a stain
push(`<circle cx="905" cy="150" r="44" fill="#c8553d" opacity="0.18" filter="url(#bleed)"/>`);

// Ranges: far (pale, soft) to near (dark, crisp). Each peak's ink fades from ridge to base.
const ranges = [
  { n: 5, top: [210, 300], base: 470, w: [90, 160], ink: 0.22, xs: [80, 1150] },
  { n: 4, top: [140, 260], base: 560, w: [110, 170], ink: 0.38, xs: [120, 1100] },
  { n: 3, top: [130, 210], base: 650, w: [120, 190], ink: 0.6, xs: [560, 1180] },
  { n: 2, top: [300, 360], base: 760, w: [150, 230], ink: 0.72, xs: [250, 1150] },
];
for (const [ri, R] of ranges.entries()) {
  for (let k = 0; k < R.n; k++) {
    const cx = R.xs[0] + (R.xs[1] - R.xs[0]) * ((k + r(0.15, 0.85)) / R.n);
    const top = r(R.top[0], R.top[1]);
    const pts = peak(cx, top, R.base, r(R.w[0], R.w[1]), 0.26);
    const id = `g${gid++}`;
    push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${R.base}">
  <stop offset="0" stop-color="#16130f" stop-opacity="${R.ink}"/>
  <stop offset="0.35" stop-color="#2a2620" stop-opacity="${f(R.ink * 0.55 * 100) / 100}"/>
  <stop offset="1" stop-color="#2a2620" stop-opacity="0"/>
</linearGradient>`);
    push(`<linearGradient id="${id}p" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${R.base}">
  <stop offset="0" stop-color="#efe7d5" stop-opacity="1"/><stop offset="0.55" stop-color="#efe7d5" stop-opacity="0.8"/><stop offset="1" stop-color="#efe7d5" stop-opacity="0"/>
</linearGradient>`);
    const d = "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L") + " Z";
    push(`<path d="${d}" fill="url(#${id}p)" filter="url(#bleed)"/>`);
    push(`<path d="${d}" fill="url(#${id})" filter="url(#bleed)"/>`);
    // Ridge line: only the upper flanks, broken where the brush lifts
    const lim = top + (R.base - top) * 0.5;
    let rd = "", pen = false;
    pts.forEach((p, i) => {
      const on = p[1] < lim && rand() > 0.06;
      if (on) { rd += `${pen ? " L" : " M"}${f(p[0])} ${f(p[1] + 1)}`; pen = true; } else pen = false;
    });
    push(`<path d="${rd}" fill="none" stroke="#14110d" stroke-width="${f(0.8 + R.ink * 2.2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${f(Math.min(1, R.ink + 0.15) * 100) / 100}" filter="url(#brush)"/>`);
    // Texture strokes (dry brush) hanging from the ridge
    let tex = "";
    for (let s = 0; s < 22 + ri * 8; s++) {
      const i = 4 + Math.floor(rand() * (pts.length - 8));
      const [x, y] = pts[i];
      const len = r(10, 40) * (0.6 + R.ink);
      const side = x > cx ? 1 : -1;
      tex += `M${f(x)} ${f(y + r(2, 30))} q${f(side * r(2, 8))} ${f(len * 0.5)} ${f(side * r(4, 14))} ${f(len)} `;
    }
    push(`<path d="${tex}" fill="none" stroke="#1d1914" stroke-width="${f(0.8 + R.ink * 1.6)}" stroke-linecap="round" opacity="${f(R.ink * 0.7 * 100) / 100}" filter="url(#brush)"/>`);
    // Moss dots clustered on the crest
    if (ri >= 2) {
      let md = "";
      for (let s = 0; s < 26; s++) { const p = pts[8 + Math.floor(rand() * (pts.length - 16))]; if (p[1] > lim) continue; md += `M${f(p[0] + r(-4, 4))} ${f(p[1] + r(-2, 6))} h0.1 `; }
      push(`<path d="${md}" stroke="#110e0a" stroke-width="${f(3 + ri)}" stroke-linecap="round" opacity="0.8" filter="url(#brush)"/>`);
    }
  }
  // Mist band in front of each range, so the next range rises out of cloud
  push(`<rect x="-20" y="${R.base - 120}" width="${W + 40}" height="200" fill="url(#mist)"/>`);
}


// The pine: crooked trunk leaning out over the void, needle clusters as radiating strokes
function trunkPath(pts, w) {
  const L = [], Rr = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[Math.min(i + 1, pts.length - 1)], [px, py] = pts[Math.max(i - 1, 0)];
    let dx = nx - px, dy = ny - py; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const ww = w * (1 - i / pts.length * 0.75);
    L.push([x - dy * ww, y + dx * ww]); Rr.push([x + dy * ww, y - dx * ww]);
  }
  return "M" + L.concat(Rr.reverse()).map((p) => `${f(p[0])} ${f(p[1])}`).join(" L") + " Z";
}
const trunk = [[60, 820], [90, 720], [80, 640], [120, 560], [170, 520], [230, 470], [300, 452], [370, 430]];
push(`<path d="${trunkPath(trunk, 14)}" fill="#1a1611" filter="url(#brush)"/>`);
const branches = [
  [[120, 560], [100, 500], [130, 440], [190, 400]],
  [[170, 520], [230, 540], [300, 540]],
  [[230, 470], [260, 410], [330, 370]],
  [[300, 452], [360, 480], [420, 486]],
];
for (const b of branches) push(`<path d="${trunkPath(b, 5)}" fill="#1a1611" filter="url(#brush)"/>`);
// bark marks
let bark = "";
for (let i = 0; i < 30; i++) { const t = r(0, trunk.length - 1.01), a = trunk[Math.floor(t)], b = trunk[Math.floor(t) + 1], u = t % 1; const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; bark += `M${f(x - 6)} ${f(y)} q4 ${f(r(-3, 3))} ${f(r(8, 12))} ${f(r(-2, 2))} `; }
push(`<path d="${bark}" stroke="#efe7d5" stroke-width="1.2" fill="none" opacity="0.5"/>`);
// needle clusters: fans of short strokes at branch tips and along the trunk top
const tips = [[190, 400], [300, 540], [330, 370], [420, 486], [370, 430], [150, 455], [255, 505], [280, 400]];
let needles = "";
for (const [tx, ty] of tips) {
  for (let c = 0; c < 3; c++) {
    const cx = tx + r(-30, 30), cy = ty + r(-16, 10);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.05 + (i / (n - 1)) * 0.9) + r(-0.05, 0.05);
      const len = r(16, 26);
      needles += `M${f(cx)} ${f(cy)} l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len * 0.55)} `;
    }
  }
}
push(`<path d="${needles}" stroke="#15120e" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.85" filter="url(#brush)"/>`);
// a grey wash behind the needles for body
let blobs = "";
for (const [tx, ty] of tips) blobs += `<ellipse cx="${f(tx)}" cy="${f(ty - 8)}" rx="${f(r(40, 56))}" ry="${f(r(14, 20))}"/>`;
push(`<g fill="#2a2620" opacity="0.28" filter="url(#bleed)">${blobs}</g>`);

// Two birds crossing the gap
push(`<g stroke="#1a1712" stroke-width="2" fill="none" stroke-linecap="round" filter="url(#brush)">
  <path d="M560 300 q8 -9 16 -2 q7 -8 16 0"/><path d="M604 322 q6 -7 12 -1 q6 -6 12 0"/>
</g>`);

// Seal: a red square stamp with carved white strokes
push(`<g transform="translate(1086 600)" filter="url(#brush)">
  <rect width="46" height="58" rx="3" fill="#b8352a" opacity="0.88"/>
  <path d="M10 12 h26 M23 12 v34 M10 30 h26 M12 46 h22 M14 20 l6 6 M32 20 l-6 6" stroke="#efe7d5" stroke-width="3.4" fill="none" stroke-linecap="square"/>
</g>`);

push(`<rect width="${W}" height="${H}" filter="url(#paper)" opacity="0.22"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1a1712" opacity="0.4">thira-gallery · 032</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
