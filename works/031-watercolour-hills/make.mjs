// 031 — Watercolour Hills
// Rolling farmland painted as translucent glazes: each hill is laid down three times with a
// ragged-edge filter that pools pigment at the rim, multiplied over a textured paper.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 3101;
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

// A soft hill line: a few sines with random phases
function hillLine(base, amp, waves) {
  const ph = waves.map(() => r(0, Math.PI * 2));
  return (x) => base + waves.reduce((s, w, i) => s + Math.sin(x / w[0] + ph[i]) * amp * w[1], 0);
}
function hillPath(fy, bottom = H + 40) {
  let d = `M-40 ${bottom}`;
  for (let x = -40; x <= W + 40; x += 20) d += ` L${x} ${f(fy(x))}`;
  return d + ` L${W + 40} ${bottom} Z`;
}

const out = [];
const push = (s) => out.push(s);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Watercolour Hills</title>
<defs>
  <filter id="paper" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.32  0 0 0 -0.9 0.62"/>
  </filter>
  <filter id="wash" x="-10%" y="-20%" width="120%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="5" result="b"/>
    <feComposite in="d" in2="b" operator="arithmetic" k2="2.6" k3="-1.9" result="rim"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="5" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.15" result="ga"/>
    <feComposite in="rim" in2="ga" operator="in" result="gran"/>
    <feGaussianBlur in="gran" stdDeviation="0.5"/>
  </filter>
  <filter id="bloom" x="-30%" y="-30%" width="160%" height="160%">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="8" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="1.6"/>
  </filter>
  <filter id="sky" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="4" seed="21" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="140" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation="14"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="#f5eedd"/>
<g style="mix-blend-mode:multiply">`);

// Sky: a wet-in-wet blue wash that fades before the horizon, with a warm bloom low down
push(`<g filter="url(#sky)" opacity="0.6">
  <ellipse cx="420" cy="40" rx="700" ry="230" fill="#7fa9d4" opacity="0.75"/>
  <ellipse cx="980" cy="90" rx="420" ry="170" fill="#9dbbdc" opacity="0.5"/>
  <ellipse cx="760" cy="300" rx="520" ry="90" fill="#f2c9a0" opacity="0.5"/>
  <ellipse cx="200" cy="250" rx="300" ry="60" fill="#e9b8b0" opacity="0.35"/>
</g>`);

// Hills, far to near. Each colour is glazed three times with tiny offsets so the edges stack unevenly.
const hills = [
  { base: 330, amp: 30, waves: [[170, 1], [61, 0.35]], col: "#9db0cf", op: 0.45 },
  { base: 380, amp: 34, waves: [[150, 1], [70, 0.4]], col: "#a7b9b8", op: 0.5 },
  { base: 430, amp: 40, waves: [[210, 1], [80, 0.35]], col: "#b4c48d", op: 0.55 },
  { base: 485, amp: 46, waves: [[190, 1], [66, 0.3]], col: "#d2b66a", op: 0.5 },
  { base: 545, amp: 50, waves: [[240, 1], [90, 0.35]], col: "#8fae6a", op: 0.6 },
  { base: 625, amp: 56, waves: [[260, 1], [95, 0.3]], col: "#c79a55", op: 0.5 },
  { base: 715, amp: 44, waves: [[300, 1], [110, 0.4]], col: "#5f8452", op: 0.65 },
];
const lines = hills.map((h) => hillLine(h.base, h.amp, h.waves));
hills.forEach((h, i) => {
  push(`<g filter="url(#wash)" fill="${h.col}">`);
  for (let k = 0; k < 3; k++) {
    const dy = r(-5, 7), dx = r(-30, 30);
    push(`<path d="${hillPath((x) => lines[i](x + dx) + dy)}" opacity="${f(h.op * (k === 0 ? 1 : 0.45) * 100) / 100}"/>`);
  }
  push(`</g>`);
  // Field stripes inside the band: diagonal strips of a slightly different glaze
  if (i >= 2 && i <= 5) {
    push(`<g filter="url(#wash)" fill="${["#c7c96f", "#a6883e", "#6f9450", "#b07a3f"][i - 2]}" opacity="0.28">`);
    for (let s = 0; s < 5; s++) {
      const x0 = r(-100, W), w = r(60, 160), sk = r(-120, 120);
      const top = (x) => lines[i](x) + 8;
      const nextBase = (x) => (i + 1 < lines.length ? lines[i + 1](x) : H) + 20;
      push(`<path d="M${f(x0)} ${f(top(x0))} L${f(x0 + w)} ${f(top(x0 + w))} L${f(x0 + w + sk)} ${f(nextBase(x0 + w + sk))} L${f(x0 + sk)} ${f(nextBase(x0 + sk))} Z"/>`);
    }
    push(`</g>`);
  }
});

// Hedgerows and trees: clustered blooms of darker pigment along the hill crests
push(`<g filter="url(#bloom)">`);
const treeCols = ["#3f5f3c", "#4e6d3a", "#2f4a3a", "#6b7a3a"];
for (let i = 2; i < hills.length; i++) {
  const n = 5 + i * 2;
  const scale = 0.5 + (i - 2) * 0.28;
  for (let t = 0; t < n; t++) {
    const x = r(0, W), y = lines[i](x) + r(2, 18);
    const s = r(7, 15) * scale;
    const col = treeCols[Math.floor(rand() * treeCols.length)];
    push(`<g fill="${col}" opacity="${f(r(0.55, 0.85) * 100) / 100}">`);
    for (let b = 0; b < 4; b++) push(`<circle cx="${f(x + r(-s, s))}" cy="${f(y - s * 0.8 + r(-s * 0.6, s * 0.4))}" r="${f(s * r(0.6, 1))}"/>`);
    push(`<rect x="${f(x - s * 0.08)}" y="${f(y - s * 0.4)}" width="${f(s * 0.16)}" height="${f(s * 0.7)}" fill="#3b2f25"/></g>`);
  }
}
push(`</g>`);

// A farmhouse on the middle ridge
const hx = 760, hy = lines[3](760) + 6;
push(`<g filter="url(#bloom)" opacity="0.85" transform="translate(${hx} ${f(hy)})">
  <path d="M-22 0 L-22 -18 L0 -32 L22 -18 L22 0 Z" fill="#efe4cf"/>
  <path d="M-26 -16 L0 -36 L26 -16 L22 -14 L0 -30 L-22 -14 Z" fill="#a8473a"/>
  <rect x="-5" y="-12" width="9" height="12" fill="#5a4636"/>
  <rect x="10" y="-14" width="6" height="6" fill="#7c8fa8"/>
</g>`);

// Birds: a few calligraphic ticks
push(`<g fill="none" stroke="#3d4656" stroke-linecap="round" opacity="0.7">`);
for (const [x, y, s] of [[300, 170, 1], [330, 150, 0.8], [352, 178, 0.7], [910, 120, 0.6]]) {
  push(`<path d="M${x - 10 * s} ${y} q${5 * s} ${-6 * s} ${10 * s} 0 q${5 * s} ${-6 * s} ${10 * s} 0" stroke-width="${f(1.6 * s + 0.4)}"/>`);
}
push(`</g></g>`);

// Paper grain on top
push(`<rect width="${W}" height="${H}" filter="url(#paper)" opacity="0.18" style="mix-blend-mode:multiply"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2c2a26" opacity="0.4">thira-gallery · 031</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
