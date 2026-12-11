// 037 — Monsoon Terraces
// Rice terraces in the rainy season, drawn as stacked contour strips that bow around a spur:
// each strip is a flooded paddy (sky-silver) or young rice (jade), edged by a dark earth riser.
// A veil of slanted rain hatching and low cloud sits over everything.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3707;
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
<title>Monsoon Terraces</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#8e9c98"/><stop offset="1" stop-color="#c9d1c6"/>
  </linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#bccbc4"/><stop offset="0.5" stop-color="#dfe6dc"/><stop offset="1" stop-color="#b3c4bd"/>
  </linearGradient>
  <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#d6dcd2" stop-opacity="0"/><stop offset="0.5" stop-color="#d6dcd2" stop-opacity="0.85"/><stop offset="1" stop-color="#d6dcd2" stop-opacity="0"/>
  </linearGradient>
  <filter id="cloudF" x="-10%" y="-50%" width="120%" height="200%">
    <feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves="4" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="90" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="8"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// Far hills in cloud
for (const [y, c, a] of [[200, "#7f918a", 40], [250, "#62776f", 55]]) {
  const ph = r(0, 6);
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 20) d += ` L${x} ${f(y - Math.abs(Math.sin(x / 210 + ph)) * a - Math.sin(x / 70) * 8)}`;
  push(`<path d="${d} L${W} ${H} Z" fill="${c}"/>`);
}
push(`<rect x="-100" y="150" width="${W + 200}" height="190" fill="url(#cloud)" filter="url(#cloudF)"/>`);

// Terrace contours. g(x) bows lines downward around spurs (positive) and up into gullies (negative).
const spurs = [[260, 140, 1], [640, 170, -0.8], [980, 150, 1.1]];
const g = (x) => spurs.reduce((s, [c, w, a]) => s + a * Math.exp(-(((x - c) / w) ** 2)), 0) + Math.sin(x / 90) * 0.08;
const lines = [];
let y = 270, k = 0;
const ph1 = r(0, 6.28), ph2 = r(0, 6.28);
while (y < H + 80) {
  const amp = 14 + k * 2.2, sp = 9 + k * 1.15;
  const yy = y, kk = k;
  lines.push((x) => yy + g(x) * amp + Math.sin(x / 150 + ph1 + kk * 0.12) * sp * 0.45 + Math.sin(x / 63 + ph2 - kk * 0.09) * sp * 0.2);
  y += sp;
  k++;
}
const STEP = 12;
// polygon between curves a (top) and b (bottom) for x in [x0, x1]
function seg(a, b, x0, x1) {
  const xs = [x0];
  for (let x = Math.ceil(x0 / STEP) * STEP; x < x1; x += STEP) if (x > x0) xs.push(x);
  xs.push(x1);
  return "M" + xs.map((x) => `${f(x)} ${f(a(x))}`).join("L") + "L" + xs.reverse().map((x) => `${f(x)} ${f(b(x))}`).join("L") + "Z";
}

// Paint strips back to front. Each terrace is cut into paddies by bunds; each paddy is flooded or planted.
const greens = ["#7fa36a", "#8fb173", "#6e955d", "#9dbb7c", "#5f8752", "#a9c27e"];
let field = {}, water = "", risers = "", lips = "", seed = "", bunds = "";
for (let i = 0; i < lines.length - 1; i++) {
  const a = lines[i], b = lines[i + 1];
  const th = b(600) - a(600);
  const riserH = Math.max(2, th * 0.28);
  const top = (x) => a(x) + 0.5, bot = (x) => b(x) - riserH;
  let x0 = -10;
  while (x0 < W + 10) {
    const x1 = Math.min(W + 10, x0 + r(70, 260) * (0.5 + i / 40));
    const isWater = rand() < 0.42;
    const d = seg(top, bot, x0, x1);
    if (isWater) water += d;
    else {
      const c = greens[Math.floor(rand() * greens.length)];
      field[c] = (field[c] || "") + d;
      const rows = Math.max(1, Math.floor(th / 12));
      const step = 6 + i * 0.3;
      for (let q = 1; q <= rows; q++) {
        const t = q / (rows + 1);
        for (let x = x0 + r(2, step); x < x1 - 2; x += step) seed += `M${f(x)} ${f(top(x) + (bot(x) - top(x)) * t)}v${f(-Math.min(4, 1 + i * 0.08))}`;
      }
    }
    if (x1 < W) bunds += `M${f(x1)} ${f(top(x1))}L${f(x1 + r(-3, 3))} ${f(bot(x1))}`;
    x0 = x1;
  }
  risers += seg((x) => b(x) - riserH, (x) => b(x) + 0.5, -10, W + 10);
  lips += "M" + Array.from({ length: Math.ceil((W + 20) / STEP) + 1 }, (_, j) => -10 + j * STEP).map((x) => `${x} ${f(b(x) - riserH + 0.4)}`).join("L");
}
for (const [c, d] of Object.entries(field)) push(`<path d="${d}" fill="${c}"/>`);
push(`<path d="${water}" fill="url(#water)"/>`);
push(`<path d="${seed}" stroke="#4e7a42" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>`);
push(`<path d="${bunds}" stroke="#4a5d3e" stroke-width="1.6" stroke-linecap="round"/>`);
push(`<path d="${risers}" fill="#3e4f36"/>`);
push(`<path d="${lips}" fill="none" stroke="#a3b98c" stroke-width="0.9" opacity="0.7"/>`);

// Clumps of palms and bamboo on the spur tops
let trees = "";
for (const [cx, li, n] of [[260, 6, 5], [980, 9, 6], [120, 22, 4], [1100, 26, 4]]) {
  for (let t = 0; t < n; t++) {
    const x = cx + r(-50, 50), base = lines[li](x) + 2, s = 0.6 + li / 25;
    const h = r(24, 40) * s;
    trees += `M${f(x)} ${f(base)} q${f(r(-4, 4))} ${f(-h / 2)} ${f(r(-6, 6))} ${f(-h)}`;
    for (let q = 0; q < 6; q++) { const a = -Math.PI / 2 + (q - 2.5) * 0.5; trees += `M${f(x + 0)} ${f(base - h)} q${f(Math.cos(a) * 8 * s)} ${f(Math.sin(a) * 8 * s - 4)} ${f(Math.cos(a) * 16 * s)} ${f(Math.sin(a) * 10 * s + 6)}`; }
  }
}
push(`<path d="${trees}" stroke="#2f4630" stroke-width="2" fill="none" stroke-linecap="round"/>`);

// Low cloud drifting across the middle terraces
push(`<rect x="-100" y="330" width="${W + 200}" height="130" fill="url(#cloud)" filter="url(#cloudF)" opacity="0.7"/>`);

// A farmer in a conical hat, and a thatched shelter
const fx = 560, fy = lines[30] ? lines[30](560) + 6 : 600;
push(`<g transform="translate(${fx} ${f(fy)})">
  <path d="M-3 0 L-2 -12 L2 -12 L3 0 Z" fill="#2d3a40"/>
  <path d="M-4 -12 L-3 -22 L4 -22 L5 -12 Z" fill="#46606c"/>
  <path d="M-12 -22 L0 -30 L12 -22 Z" fill="#d9c79a"/>
  <path d="M4 -18 L14 -8" stroke="#2d3a40" stroke-width="1.5"/>
</g>`);
const hx = 880, hy = lines[18](880) + 4;
push(`<g transform="translate(${hx} ${f(hy)})">
  <path d="M-16 0 V-10 M16 0 V-10" stroke="#3b3227" stroke-width="2"/>
  <path d="M-24 -8 L0 -26 L24 -8 Z" fill="#a08455"/>
  <path d="M-24 -8 L0 -26 L24 -8" fill="none" stroke="#6f5a39" stroke-width="1.2"/>
</g>`);

// Rain: slanted hatching in three weights, denser up front
for (const [n, w, op, len] of [[500, 0.6, 0.35, [10, 22]], [260, 0.9, 0.35, [20, 40]], [70, 1.3, 0.3, [40, 70]]]) {
  let d = "";
  for (let i = 0; i < n; i++) { const x = r(-60, W + 20), y = r(-20, H), l = r(len[0], len[1]); d += `M${f(x)} ${f(y)}l${f(l * 0.22)} ${f(l)}`; }
  push(`<path d="${d}" stroke="#eef3ee" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`);
}
// rings where drops hit the flooded paddies
let rings = "";
for (let i = 0; i < 120; i++) {
  const x = r(0, W), yy = r(420, H);
  rings += `<ellipse cx="${f(x)}" cy="${f(yy)}" rx="${f(r(2, 6))}" ry="${f(r(0.8, 1.6))}"/>`;
}
push(`<g fill="none" stroke="#f4f7f2" stroke-width="0.7" opacity="0.35">${rings}</g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 037</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
