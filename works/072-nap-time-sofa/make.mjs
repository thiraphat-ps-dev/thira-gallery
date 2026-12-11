// 072 — Nap Time Sofa
// Kawaii flat illustration: chunky outlines, pastel fills, blush cheeks. Four original cats
// doze on a sofa; coat colour and markings are chosen by the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7202;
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

const INK = "#4a3a4e";
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Nap Time Sofa</title>
<defs>
  <pattern id="wall" width="60" height="60" patternUnits="userSpaceOnUse">
    <rect width="60" height="60" fill="#fde3e1"/>
    <circle cx="15" cy="15" r="3" fill="#f8c9c6"/>
    <path d="M45 41c-3-4-9-1-6 3l6 5 6-5c3-4-3-7-6-3z" fill="#f8c9c6"/>
  </pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>
<rect y="650" width="${W}" height="150" fill="#f2c79b"/>
<path d="M0 650H${W}" ${S}/>`);
for (let x = -40; x < W; x += 140) out.push(`<path d="M${x} 650 L${x - 60} 800" stroke="#e5b582" stroke-width="4"/>`);

// Window with moon (night nap) and stars
out.push(`<g ${S}>
<rect x="90" y="90" width="230" height="250" rx="110" fill="#5b6aa8"/>
<path d="M205 92V338M92 215H318" fill="none"/>
<circle cx="260" cy="150" r="26" fill="#fff4c4"/>
<circle cx="272" cy="142" r="22" fill="#5b6aa8" stroke="none"/>
</g>`);
for (let i = 0; i < 9; i++) {
  const x = r(110, 300), y = r(110, 320);
  if (Math.abs(x - 205) < 12 || Math.abs(y - 215) < 12) continue;
  out.push(`<path transform="translate(${f(x)} ${f(y)})" d="M0 -6L1.6 -1.6 6 0 1.6 1.6 0 6 -1.6 1.6 -6 0 -1.6 -1.6Z" fill="#fff4c4"/>`);
}

// Floor lamp and a plant
out.push(`<g ${S}>
<path d="M1080 650V300" fill="none"/>
<ellipse cx="1080" cy="650" rx="40" ry="10" fill="#b99fd6"/>
<path d="M1030 300 L1130 300 L1110 220 L1050 220 Z" fill="#ffe08a"/>
</g>
<path d="M1040 304 L1000 640 L1160 640 L1120 304 Z" fill="#fff2b8" opacity="0.35"/>
<g ${S}>
<path d="M60 650 L70 580 L150 580 L160 650 Z" fill="#f59fae"/>
<path d="M110 580 Q80 500 40 470 Q100 480 110 560 Q110 470 150 420 Q140 500 115 575 Q150 520 200 510 Q160 540 118 580" fill="#8fd1a4"/>
</g>`);

// Sofa
out.push(`<g ${S}>
<rect x="250" y="300" width="700" height="250" rx="60" fill="#9fd8cb"/>
<rect x="290" y="440" width="620" height="140" rx="30" fill="#b4e5d9"/>
<path d="M600 450V575" fill="none"/>
<rect x="200" y="390" width="110" height="230" rx="50" fill="#8ccbbd"/>
<rect x="890" y="390" width="110" height="230" rx="50" fill="#8ccbbd"/>
<rect x="250" y="590" width="700" height="40" rx="18" fill="#7ab9ab"/>
<path d="M290 630 L280 660 M910 630 L920 660" fill="none"/>
</g>`);
// tufting buttons
for (let x = 340; x < 900; x += 110) out.push(`<circle cx="${x}" cy="370" r="5" fill="${INK}"/>`);

// Cushion with heart
out.push(`<g ${S} transform="translate(820 430) rotate(12)">
<rect x="-55" y="-50" width="110" height="100" rx="26" fill="#ffd0e0"/>
<path d="M0 18c-30-20-18-40 0-26 18-14 30 6 0 26z" fill="#ff8fb3"/>
</g>`);

const coats = [
  { base: "#ffb36b", mark: "#e88a3d", kind: "stripes" },
  { base: "#f5f1ea", mark: "#3c3a40", kind: "patches" },
  { base: "#9c9bab", mark: "#7c7b8f", kind: "stripes" },
  { base: "#fff3dc", mark: "#f0a65a", kind: "calico" },
  { base: "#4a4552", mark: "#4a4552", kind: "none" },
];
const order = coats.slice().sort(() => rand() - 0.5);

function face(hx, hy, hr, flip, dark) {
  const ec = dark ? "#f5e6f0" : INK;
  const e = [];
  for (const s of [-1, 1]) {
    const ex = hx + s * hr * 0.4, ey = hy + hr * 0.05;
    e.push(`<path d="M${f(ex - 9)} ${f(ey)} q9 9 18 0" fill="none" stroke="${ec}" stroke-width="4.5" stroke-linecap="round"/>`);
    e.push(`<ellipse cx="${f(ex + s * 6)}" cy="${f(ey + 16)}" rx="11" ry="6" fill="#ff9fb4" opacity="0.75"/>`);
  }
  e.push(`<path d="M${f(hx - 9)} ${f(hy + 20)} q4.5 6 9 0 q4.5 6 9 0" fill="none" stroke="${ec}" stroke-width="3.5" stroke-linecap="round"/>`);
  e.push(`<path d="M${f(hx - 4)} ${f(hy + 14)} h8 l-4 4z" fill="#ff8fa8"/>`);
  return e.join("");
}

let ci = 0;
function cat(x, y, scale, flip, sz = 1) {
  const c = order[ci++ % order.length];
  const dark = c.base === "#4a4552";
  const g = [`<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">`];
  const id = `c${ci}`;
  // tail curling round the front
  // body loaf
  g.push(`<clipPath id="${id}"><ellipse cx="20" cy="40" rx="${100 * sz}" ry="58"/></clipPath>`);
  g.push(`<ellipse cx="20" cy="40" rx="${100 * sz}" ry="58" fill="${c.base}"/>`);
  g.push(`<g clip-path="url(#${id})" fill="${c.mark}">`);
  if (c.kind === "stripes") for (let k = 0; k < 5; k++) g.push(`<path d="M${f(-30 + k * 26)} -20 q8 30 -4 50 l12 0 q10 -25 0 -50z"/>`);
  if (c.kind === "patches") g.push(`<ellipse cx="${f(r(30, 70))}" cy="10" rx="45" ry="30"/><ellipse cx="-50" cy="70" rx="30" ry="22"/>`);
  if (c.kind === "calico") g.push(`<ellipse cx="60" cy="5" rx="40" ry="28"/><ellipse cx="0" cy="80" rx="34" ry="20" fill="#4a4552"/>`);
  g.push(`</g>`);
  g.push(`<ellipse cx="20" cy="40" rx="${100 * sz}" ry="58" fill="none" ${S}/>`);
  const tail = `M${f(100 * sz)} 50 Q${f(118 * sz)} 96 40 96 Q0 96 -20 90`;
  g.push(`<path d="${tail}" fill="none" stroke="${INK}" stroke-width="28" stroke-linecap="round"/>`);
  g.push(`<path d="${tail}" fill="none" stroke="${c.kind === "stripes" ? c.mark : c.base}" stroke-width="18" stroke-linecap="round"/>`);
  // head resting on the front paws, left side
  const hx = -55, hy = 30, hr = 52;
  g.push(`<path d="M${hx - 46} ${hy - 18} L${hx - 40} ${hy - 72} L${hx - 6} ${hy - 46} Z" fill="${c.base}" ${S}/>`);
  g.push(`<path d="M${hx + 46} ${hy - 18} L${hx + 40} ${hy - 72} L${hx + 6} ${hy - 46} Z" fill="${c.base}" ${S}/>`);
  g.push(`<path d="M${hx - 36} ${hy - 30} L${hx - 34} ${hy - 58} L${hx - 16} ${hy - 44} Z" fill="#ffb8c8"/>`);
  g.push(`<path d="M${hx + 36} ${hy - 30} L${hx + 34} ${hy - 58} L${hx + 16} ${hy - 44} Z" fill="#ffb8c8"/>`);
  g.push(`<ellipse cx="${hx}" cy="${hy}" rx="${hr + 6}" ry="${hr}" fill="${c.base}" ${S}/>`);
  if (c.kind === "stripes") g.push(`<path d="M${hx - 12} ${hy - 50} l6 18 l6 -18 M${hx + 2} ${hy - 50} l6 16 l6 -16" fill="${c.mark}"/>`);
  if (c.kind === "patches" || c.kind === "calico") g.push(`<path d="M${hx + 8} ${hy - 50} Q${hx + 50} ${hy - 48} ${hx + 56} ${hy - 6} Q${hx + 30} ${hy - 10} ${hx + 8} ${hy - 50}Z" fill="${c.mark}"/>`);
  // paws
  g.push(`<ellipse cx="${hx - 28}" cy="${hy + 50}" rx="20" ry="13" fill="${c.base}" ${S}/>`);
  g.push(`<ellipse cx="${hx + 22}" cy="${hy + 52}" rx="20" ry="13" fill="${c.base}" ${S}/>`);
  g.push(`<g transform="scale(${flip ? -1 : 1} 1)">${face(flip ? -hx : hx, hy, hr, flip, dark)}</g>`);
  g.push(`</g>`);
  return g.join("\n");
}

// Rug
out.push(`<ellipse cx="160" cy="745" rx="150" ry="28" fill="#c8b6ef" ${S}/>`);
out.push(`<ellipse cx="160" cy="745" rx="115" ry="18" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 10"/>`);
out.push(cat(410, 470, 0.95, false));
out.push(cat(640, 480, 0.9, true));
out.push(cat(560, 250, 0.75, false, 1.25)); // stretched along the sofa back
out.push(cat(130, 690, 0.7, true)); // on the rug below

// Zzz bubbles
for (const [x, y, s] of [[335, 380, 1], [740, 390, 0.9], [470, 190, 0.8], [225, 640, 0.7]]) {
  out.push(`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#8a78b5" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M0 0h18l-18 20h18"/><path d="M26 -26h12l-12 13h12" stroke-width="4"/><path d="M44 -46h8l-8 9h8" stroke-width="3"/></g>`);
}

// yarn ball
out.push(`<g ${S} transform="translate(980 700)"><circle r="34" fill="#ff8fb3"/><path d="M-26 -18 Q0 0 -18 28 M-10 -32 Q18 -6 4 33 M14 -30 Q30 0 26 22" fill="none" stroke-width="3"/></g>
<path d="M948 712 Q880 760 820 720 Q760 690 720 740" fill="none" stroke="#ff8fb3" stroke-width="4"/>`);

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="ui-rounded, 'Arial Rounded MT Bold', sans-serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 072</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
