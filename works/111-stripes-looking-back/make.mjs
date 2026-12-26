// 111 — Stripes, Looking Back
// A tiger face with no outline: tapered black, cream and rust brush strokes on orange paper,
// laid along the muscles of the head, run on outside it as the stripes of the body.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1111;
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
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const out = [];
const push = (s) => out.push(s);

// Catmull-Rom through control points, n samples per span
function spline(p, n = 12, closed = false) {
  const m = p.length, res = [], at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      res.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  if (!closed) res.push(p[m - 1].slice());
  return res;
}
// The same curve written as cubic Beziers
function smooth(p, closed = false) {
  const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}


// A tapered brush stroke: spline spine, belly at `peak`, ragged edge
function brush(ctrl, w, peak = 0.4, rag = 0.05) {
  const s = spline(ctrl, 8), n = s.length, L = [], R = [];
  const step = Math.max(1, Math.floor(n / (w < 10 ? 4 : w < 28 ? 7 : 12)));
  for (let i = 0; i < n; i += step) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], t = i / (n - 1);
    const q = t < peak ? t / peak : (1 - t) / (1 - peak), h = (w / 2) * Math.pow(Math.sin((q * Math.PI) / 2), 0.8);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    const h1 = h * (1 + r(-rag, rag)), h2 = h * (1 + r(-rag, rag));
    L.push([s[i][0] + nx * h1, s[i][1] + ny * h1]); R.unshift([s[i][0] - nx * h2, s[i][1] - ny * h2]);
  }
  return smooth([...L, s[n - 1], ...R], true);
}
const CX = 600;
const both = (ctrl, w, peak, j = 4) => [1, -1].map((s) =>
  brush(ctrl.map(([x, y]) => [CX + s * x + r(-j, j), y + r(-j, j)]), w * r(0.92, 1.08), peak)).join("");

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Stripes, Looking Back</title>
<defs>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="600" cy="380" r="760">
    <stop offset="0" stop-color="#f79a26"/><stop offset="0.45" stop-color="#ee7d18"/><stop offset="1" stop-color="#c44a10"/>
  </radialGradient>
  <radialGradient id="iris" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#fff2a0"/><stop offset="0.5" stop-color="#e8c53c"/><stop offset="1" stop-color="#7f7a1c"/>
  </radialGradient>
  <filter id="ink" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.05 0.09" numOctaves="3" seed="5"/>
    <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7"/>
    <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.12  0 0 0 0 0.02  0 0 0 -1.4 0.85"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g filter="url(#ink)">`);

// --- rust under-strokes: the soft modelling of the face
let d = "";
for (const [c, w] of [
  [[[60, 300], [40, 400], [56, 500], [92, 540]], 46], [[[210, 440], [300, 520], [310, 640], [240, 740]], 60],
  [[[30, 130], [130, 110], [250, 170], [330, 280]], 44], [[[230, 330], [330, 330], [410, 430], [420, 560]], 50],
]) d += both(c, w, 0.45);
push(`<path d="${d}" fill="#d9600f" opacity=".55"/>`);

// --- cream strokes: brow, cheek, ruff, muzzle, chin, ear
d = "";
const cream = [
  [[[78, 306], [120, 272], [186, 268], [236, 296]], 36, 0.5], [[[92, 284], [116, 250], [168, 232]], 19, 0.4], [[[128, 272], [160, 244], [216, 244]], 17, 0.4], [[[112, 278], [138, 238], [196, 222]], 15, 0.4],
  [[[84, 412], [140, 414], [196, 380], [230, 344]], 30, 0.5], [[[96, 440], [150, 452], [205, 440]], 26, 0.5],
];
for (const [c, w, p] of cream) d += both(c, w, p, 3);
// ruff: long strokes swept out and down from the cheek
for (let i = 0; i < 26; i++) {
  const t = i / 25, a = lerp(-0.42, 1.32, t), R0 = lerp(300, 215, t), R1 = lerp(438, 330, t) + 26 * Math.sin(i * 2.4);
  const p = (R, da) => [Math.cos(a + da) * R * 1.02, 440 + Math.sin(a + da) * R];
  d += both([p(R0, -0.05), p(lerp(R0, R1, 0.5), 0.02), p(R1, 0.16)], r(16, 25), 0.35, 5);
}
// muzzle: strokes fanning from the nose over the whisker pad
for (let i = 0; i < 15; i++) {
  const a = lerp(-0.62, 1.62, i / 14);
  d += both([[20 + 22 * Math.cos(a), 612 + 10 * Math.sin(a)], [82 + 44 * Math.cos(a), 598 + 38 * Math.sin(a)], [96 + 104 * Math.cos(a), 590 + 82 * Math.sin(a)]], 36, 0.55, 2);
}
for (let i = 0; i < 8; i++) d += both([[6 + i * 13, 660 - i * 1.5], [8 + i * 16, 716 - i * 3], [5 + i * 17, 778 - i * 8]], 27, 0.45, 2);
// ear hair
for (let i = 0; i < 9; i++) d += both([[338 - i * 7, 176 - i * 3], [306 - i * 6, 138 - i * 5], [276 + i * 4, 84 + i * 5]], 13, 0.35, 4);
push(`<path d="${d}" fill="#fbeed2"/>`);
// a few warm shadow strokes inside the cream
d = "";
for (let i = 0; i < 6; i++) d += both([[150 - i * 8, 660 + i * 5], [112 - i * 8, 676 + i * 7], [70 - i * 8, 684 + i * 9]], 5, 0.4, 2);
for (let i = 0; i < 5; i++) d += both([[92 + i * 9, 648 - i * 12], [124 + i * 9, 636 - i * 15], [150 + i * 7, 612 - i * 18]], 4, 0.4, 2);
push(`<path d="${d}" fill="#d98f4e" opacity=".7"/>`);

// --- black stripes
d = "";
const black = [
  // brow and crown
  [[[14, 270], [58, 232], [112, 222], [168, 196]], 21, 0.35], [[[10, 226], [66, 188], [130, 176], [206, 136]], 25, 0.4],
  [[[8, 180], [66, 142], [128, 128], [184, 92]], 27, 0.4], [[[12, 130], [60, 98], [112, 82], [160, 44]], 27, 0.42],
  [[[10, 82], [52, 54], [96, 36], [130, 2]], 26, 0.45], [[[8, 34], [40, 14], [70, -10]], 20, 0.5],
  [[[26, 306], [52, 276], [70, 262]], 13, 0.4],
  // temple
  [[[232, 268], [262, 232], [274, 196], [262, 160]], 24, 0.45], [[[262, 292], [306, 256], [326, 216]], 26, 0.45],
  // cheek
  [[[208, 316], [270, 292], [340, 308], [410, 380]], 33, 0.6], [[[226, 356], [288, 346], [348, 386], [392, 470]], 34, 0.6],
  [[[218, 402], [272, 404], [322, 456], [348, 548]], 33, 0.6], [[[206, 452], [250, 462], [290, 520], [302, 610]], 29, 0.6],
  [[[214, 512], [240, 534], [254, 590], [246, 672]], 24, 0.6], [[[330, 610], [318, 670], [272, 726], [206, 762]], 25, 0.45],
  // outer ruff
  [[[384, 262], [436, 300], [464, 370], [462, 450]], 33, 0.5], [[[452, 478], [444, 560], [408, 628], [356, 676]], 34, 0.45],
  // eye liner
  [[[52, 412], [70, 366], [112, 322], [166, 308], [226, 312]], 25, 0.45], [[[60, 402], [104, 396], [160, 382], [212, 322]], 15, 0.35],
  [[[72, 388], [48, 424], [40, 470], [54, 520]], 21, 0.3],
  // ear rim
  [[[204, 150], [206, 82], [246, 30], [304, 18]], 34, 0.6], [[[270, 20], [336, 24], [376, 86], [364, 188]], 42, 0.4],
  // mouth
  [[[-3, 650], [36, 676], [92, 684], [150, 672], [186, 690]], 16, 0.4], [[[4, 706], [40, 712], [84, 706]], 9, 0.3],
  // bridge of the nose
  [[[24, 340], [30, 372], [24, 404]], 9, 0.4], [[[12, 420], [18, 446], [12, 476]], 8, 0.4],
];
for (const [c, w, p] of black) d += both(c, w, p, 3);
d += brush([[600, 606], [602, 634], [600, 664]], 12, 0.5);
d += brush([[600, 262], [604, 180], [598, 60], [600, -20]], 13, 0.6);
// body: the cheek stripes carried on to the edge of the sheet
for (let i = 0; i < 11; i++) {
  const t = i / 10, a = lerp(-0.95, 1.02, t), k = i % 2;
  const p = (R, da) => [Math.cos(a + da) * R * 1.16, 420 + Math.sin(a + da) * R];
  d += both([p(k ? 462 : 432, 0), p(540, -0.05), p(640, 0.05), p(760, 0.0)], r(44, 58), 0.42, 10);
  if (!k) d += both([p(520, 0.1), p(590, 0.1), p(700, 0.09)], r(16, 24), 0.4, 6);
}
// whisker spots
for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j === 3); i++) {
  const x = 88 + i * 26 - j * 3, y = 590 + j * 18 + i * (j * 3 - 6);
  d += both([[x - 7, y - 1], [x, y], [x + 7, y - 2]], 7, 0.5, 1);
}
push(`<path d="${d}" fill="#17100d"/>`);

// --- nose
push(`<path d="${smooth([[600, 548], [560, 534], [528, 538], [524, 556], [552, 586], [584, 610], [600, 616], [616, 610], [648, 586], [676, 556], [672, 538], [640, 534]], true)}" fill="#c4483a"/>
<path d="${smooth([[562, 545], [600, 558], [638, 545]])}" stroke="#ee9a80" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="${both([[70, 556], [56, 560], [44, 572], [48, 586]], 13, 0.4, 0)}${both([[84, 542], [80, 566], [48, 594], [10, 616]], 9, 0.4, 0)}" fill="#17100d"/>`);

// --- eyes: the only things here that are not stripes
for (const s of [1, -1]) {
  const m = (p) => p.map(([x, y]) => [CX + s * x, y]);
  const lid = smooth(m([[70, 400], [84, 360], [114, 330], [156, 317], [200, 326], [190, 362], [156, 388], [108, 396]]), true);
  const id = s > 0 ? "a" : "b", ex = CX + s * 138, ey = 356;
  push(`<clipPath id="${id}"><path d="${lid}"/></clipPath><path d="${lid}" fill="#f8efcf"/>
<g clip-path="url(#${id})"><circle cx="${ex}" cy="${ey}" r="55" fill="url(#iris)" stroke="#2a200c" stroke-width="9"/><circle cx="${ex}" cy="${ey}" r="29" fill="none" stroke="#8d7a16" stroke-width="13" stroke-dasharray="2 5" opacity=".55"/><circle cx="${ex}" cy="${ey}" r="17" fill="#0d0907"/>
<path d="${smooth(m([[60, 380], [90, 338], [140, 316], [216, 312]]))}" stroke="#17100d" stroke-width="24" opacity=".55" fill="none"/></g>
<path d="${lid}" fill="none" stroke="#17100d" stroke-width="7"/><circle cx="${ex - 12}" cy="${ey - 13}" r="7.5" fill="#fff"/><circle cx="${ex + 13}" cy="${ey + 15}" r="3.4" fill="#fff" opacity=".8"/>`);
}
push(`</g>`);
// --- whiskers over everything, one clean pull each
d = "";
for (const [y0, x1, y1, b] of [[590, 420, 520, -34], [602, 470, 590, -30], [618, 450, 664, -18], [634, 390, 728, -4], [606, 330, 540, -26]])
  d += both([[150, y0], [(150 + x1) / 2, (y0 + y1) / 2 + b], [x1, y1 + 14]], 5.5, 0.2, 5);
push(`<path d="${d}" fill="#fff8e6"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".28"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 111</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
