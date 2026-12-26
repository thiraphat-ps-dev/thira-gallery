// 141 — Enamel Gaskets
// Three Apollonian gaskets made as a set of enamelled brooches. Each starts from four circles
// that all touch, and Descartes' circle theorem gives the exact circle for every gap that is
// left, down to grains of gold. The enamel colour comes from the curvature of the circle, and the
// larger cells have engine-turned lines under the glaze.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14101;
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
<title>Enamel Gaskets</title>
<defs>
<radialGradient id="bg" cx="0.36" cy="0.3" r="0.9"><stop offset="0" stop-color="#f3e6d6"/><stop offset="0.6" stop-color="#e2cdb8"/><stop offset="1" stop-color="#bd9f88"/></radialGradient>
<linearGradient id="au" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="0.3" stop-color="#e2b552"/><stop offset="0.55" stop-color="#8f5d1c"/><stop offset="0.75" stop-color="#d9a441"/><stop offset="1" stop-color="#6b4212"/></linearGradient>
<linearGradient id="ua" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#6b4212"/><stop offset="0.45" stop-color="#b98230"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient>
<linearGradient id="plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9c164"/><stop offset="0.5" stop-color="#b07a2a"/><stop offset="1" stop-color="#744915"/></linearGradient>
<radialGradient id="dome" cx="0.5" cy="0.5" r="0.5" fx="0.42" fy="0.4"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="0.88" stop-color="#0a0210" stop-opacity="0.28"/><stop offset="1" stop-color="#0a0210" stop-opacity="0.6"/></radialGradient>
<linearGradient id="gl" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="150%" height="150%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="nap" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7 0.5" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 -1.3 0.78"/></filter>`);
// jewel tones: [centre glow, body, edge]
const jewel = [
  ["#3f8fe0", "#1450a8", "#07225c"], // sapphire
  ["#36b98a", "#0a7357", "#023528"], // emerald
  ["#ee5a5e", "#b3122f", "#4e0418"], // ruby
  ["#ffc65a", "#e08512", "#7c3a04"], // amber
  ["#6fe0dc", "#1b9ba6", "#064650"], // turquoise
  ["#fffdf4", "#eadfca", "#a8977d"], // opal
  ["#a877dd", "#5c2b99", "#270c4d"], // amethyst
];
jewel.forEach((c, i) => push(`<radialGradient id="e${i}" cx="0.5" cy="0.5" r="0.52" fx="0.6" fy="0.66"><stop offset="0" stop-color="${c[0]}"/><stop offset="0.6" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`));
// engine-turned rosettes on a radius-100 disc: rotated circles, and rippled rays
let ro = "";
for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, x = Math.cos(a) * 48, y = Math.sin(a) * 48; ro += `M${f(x - 48)} ${f(y)}a48 48 0 1 0 96 0a48 48 0 1 0-96 0`; }
push(`<path id="g0" d="${ro}" fill="none" stroke="#fff" stroke-width="0.7"/>`);
let ry = "";
for (let k = 1; k <= 15; k++) {
  const R = k * 6.4; let d = "";
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, q = R + (i % 2 ? 1 : -1) * R * 0.035; d += `${d ? "L" : "M"}${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`; }
  ry += d + "Z";
}
push(`<path id="g1" d="${ry}" fill="none" stroke="#fff" stroke-width="0.8"/>`);
push(`</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" filter="url(#nap)" opacity="0.3"/>`);

// Circles are [curvature b, b*x, b*y]; new = 2(a+b+c) - d in every component (Descartes)
function gasket(bends, minR) {
  const [b0, b1, b2, b3] = bends, k = -b0;                       // outer radius 1
  const R1 = k / b1, R2 = k / b2, R3 = k / b3;
  const p1 = [1 - R1, 0];
  const meet = (d0, d1, side) => {                                // distance d0 from origin, d1 from p1
    const D = p1[0], x = (d0 * d0 - d1 * d1 + D * D) / (2 * D);
    return [x, side * Math.sqrt(Math.max(0, d0 * d0 - x * x))];
  };
  const p2 = meet(1 - R2, R1 + R2, 1);
  let p3 = meet(1 - R3, R1 + R3, -1);
  if (Math.abs(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]) - R2 - R3) > 1e-6) p3 = meet(1 - R3, R1 + R3, 1);
  const C = (R, p, n) => ({ b: 1 / R, x: p[0] / R, y: p[1] / R, n });
  const start = [{ b: -1, x: 0, y: 0, n: b0 }, C(R1, p1, b1), C(R2, p2, b2), C(R3, p3, b3)];
  const all = [...start.slice(1)];
  const go = (q, skip) => {
    for (let i = 0; i < 4; i++) {
      if (i === skip) continue;
      const o = q.filter((_, j) => j !== i), s = (key) => 2 * (o[0][key] + o[1][key] + o[2][key]) - q[i][key];
      const c = { b: s("b"), x: s("x"), y: s("y"), n: Math.round(s("n")) };
      if (1 / c.b < minR) continue;
      all.push(c);
      const nq = q.slice(); nq[i] = c; go(nq, i);
    }
  };
  go(start, -1);
  return all.map((c) => ({ r: 1 / c.b, x: c.x / c.b, y: c.y / c.b, n: c.n })).sort((a, b) => b.r - a.r);
}

function brooch(cx, cy, R, bends, turn, tone, minPx) {
  const rim = Math.max(7, R * 0.045);
  push(`<ellipse cx="${f(cx + R * 0.09 + 6)}" cy="${f(cy + R * 0.12 + 8)}" rx="${f(R + rim)}" ry="${f(R + rim)}" fill="#4a2416" opacity="0.55" filter="url(#sh)"/>`);
  push(`<circle cx="${cx}" cy="${cy}" r="${f(R + rim)}" fill="url(#au)"/><circle cx="${cx}" cy="${cy}" r="${f(R + rim * 0.45)}" fill="url(#ua)"/><circle cx="${cx}" cy="${cy}" r="${f(R + 1)}" fill="url(#plate)"/>`);
  // beaded edge
  const beads = Math.round((Math.PI * 2 * (R + rim * 0.72)) / (rim * 0.62));
  let bd = "";
  for (let i = 0; i < beads; i++) { const a = (i / beads) * Math.PI * 2; bd += `M${f(cx + Math.cos(a) * (R + rim * 0.72))} ${f(cy + Math.sin(a) * (R + rim * 0.72))}h0`; }
  push(`<path d="${bd}" stroke="#6b4212" stroke-width="${f(rim * 0.56)}" stroke-linecap="round"/><path d="${bd}" stroke="#ffe7a0" stroke-width="${f(rim * 0.3)}" stroke-linecap="round" transform="translate(${f(-rim * 0.07)} ${f(-rim * 0.09)})"/>`);
  const small = {};
  let grains = "";
  for (const c of gasket(bends, minPx / R)) {
    const x = cx + (c.x * Math.cos(turn) - c.y * Math.sin(turn)) * R, y = cy + (c.x * Math.sin(turn) + c.y * Math.cos(turn)) * R, q = c.r * R;
    const col = tone(c.n);
    if (q < 2.6) { grains += `M${f(x)} ${f(y)}h0`; continue; }
    if (q < 7) { (small[col] ??= []).push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(q - 0.7)}"/>`); continue; }
    const w = Math.min(5, 1.1 + q * 0.03), e = q - w - 0.2;
    push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(q - w / 2)}" fill="url(#e${col})" stroke="url(#au)" stroke-width="${f(w)}"/>`);
    if (q > 13) push(`<use href="#g${c.n % 2}" transform="translate(${f(x)} ${f(y)})scale(${Math.round(e * 10.2) / 1000})" opacity="${col === 5 ? 0.5 : 0.24}"${col === 5 ? ' style="mix-blend-mode:multiply" filter="none"' : ""}/>`);
    push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(e)}" fill="url(#dome)"${w > 2 ? ` stroke="#2c1406" stroke-opacity="0.55" stroke-width="${f(w * 0.25)}"` : ""}/>`);
    // window reflection: a crescent that follows the upper left of the dome
    const a = e * 0.8, b = e * 0.62, p = (t, k) => `${f(x + Math.cos(t) * k)} ${f(y + Math.sin(t) * k)}`;
    push(`<path d="M${p(3.35, a)}A${f(a)} ${f(a)} 0 0 1 ${p(4.75, a)}A${f(b * 1.15)} ${f(b * 1.15)} 0 0 0 ${p(3.35, a)}Z" fill="url(#gl)"/>`);
    if (q > 30) push(`<path d="M${p(0.35, e * 0.86)}A${f(e * 0.86)} ${f(e * 0.86)} 0 0 1 ${p(1.25, e * 0.86)}" fill="none" stroke="#fff" stroke-width="${f(e * 0.025)}" stroke-linecap="round" opacity="0.35"/>`);
  }
  for (const [col, list] of Object.entries(small)) push(`<g fill="url(#e${col})" stroke="#e8bf62" stroke-width="0.9">${list.join("")}</g>`);
  push(`<path d="${grains}" stroke="#ffe9a6" stroke-width="2.6" stroke-linecap="round"/>`);
}
const by = (...set) => (n) => set[((n % set.length) + set.length) % set.length];
brooch(424, 404, 344, [-6, 11, 14, 15], 2.5, by(0, 2, 4, 1, 3, 5, 0, 6, 2, 1, 4, 3, 0), 1.5);
brooch(968, 262, 168, [-2, 3, 6, 7], 0.7, by(1, 3, 5, 4, 1, 0, 2), 1.5);
brooch(906, 606, 104, [-1, 2, 2, 3], -0.5, by(2, 5, 3, 6, 0), 1.3);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3a2c22" opacity="0.4">thira-gallery · 141</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
