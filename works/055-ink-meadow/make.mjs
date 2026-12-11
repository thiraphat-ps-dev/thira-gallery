// 055 — Ink Meadow
// Bracketed L-systems (three grammars) grown with jittered angles and a light wind, brushed in sumi ink on rice paper.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5505;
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

const GRAMMARS = {
  fern: { axiom: "X", rules: { X: "F+[[X]-X]-F[-FX]+X", F: "FF" }, angle: 22.5, depth: 5 },
  grass: { axiom: "F", rules: { F: "F[+F]F[-F]F" }, angle: 25.7, depth: 3 },
  bush: { axiom: "F", rules: { F: "FF-[-F+F+F]+[+F-F-F]" }, angle: 22.5, depth: 3 },
};
function expand(g, depth) {
  let s = g.axiom;
  for (let i = 0; i < depth; i++) s = [...s].map((c) => g.rules[c] ?? c).join("");
  return s;
}
const cache = {};

// Turtle: emits polylines (one per unbranched run) tagged with bracket depth for brush width
function grow(kind, x, y, len, wind, depth) {
  const g = GRAMMARS[kind];
  const key = kind + depth;
  const s = cache[key] ?? (cache[key] = expand(g, depth));
  const lines = [];
  let a = -90 + r(-6, 6), d = 0;
  let cur = { d, pts: [[x, y]] };
  const stack = [];
  for (const ch of s) {
    if (ch === "F") {
      a += wind * (1 + d * 0.3);
      const rad = (a * Math.PI) / 180, l = len * r(0.8, 1.15);
      x += Math.cos(rad) * l; y += Math.sin(rad) * l;
      cur.pts.push([x, y]);
    } else if (ch === "+") a += g.angle + r(-7, 7);
    else if (ch === "-") a -= g.angle + r(-7, 7);
    else if (ch === "[") {
      stack.push({ x, y, a, d }); d++;
      if (cur.pts.length > 1) lines.push(cur);
      cur = { d, pts: [[x, y]] };
    } else if (ch === "]") {
      if (cur.pts.length > 1) lines.push(cur);
      ({ x, y, a, d } = stack.pop());
      cur = { d, pts: [[x, y]] };
    }
  }
  if (cur.pts.length > 1) lines.push(cur);
  return lines;
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Ink Meadow</title>
<defs>
  <radialGradient id="paper" cx="0.45" cy="0.4" r="0.85"><stop offset="0" stop-color="#f4ecda"/><stop offset="1" stop-color="#e2d4b6"/></radialGradient>
  <filter id="bleed" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
  <filter id="wash"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#paper)"/>
<circle cx="880" cy="210" r="92" fill="#c8452e" opacity="0.18"/>
<ellipse cx="600" cy="790" rx="760" ry="80" fill="#6d6458" opacity="0.22" filter="url(#wash)"/>`);

// Three depth layers: far (pale, small), middle, near (dark, tall)
const layers = [
  { n: 14, base: 650, len: [2.2, 3.0], ink: "#9a948a", op: 0.55, w: 1.6 },
  { n: 10, base: 720, len: [3.2, 4.2], ink: "#5a554e", op: 0.75, w: 2.2 },
  { n: 7, base: 800, len: [4.4, 5.8], ink: "#1b1917", op: 0.92, w: 3.0 },
];
let segs = 0;
for (const L of layers) {
  const buckets = new Map();
  for (let i = 0; i < L.n; i++) {
    const kind = rand() < 0.45 ? "fern" : rand() < 0.6 ? "grass" : "bush";
    const depth = kind === "fern" ? 4 : 3;
    const len = r(L.len[0], L.len[1]) * (kind === "grass" ? 2.6 : kind === "bush" ? 1.6 : 2.1);
    const x = (i + r(0.1, 0.9)) / L.n * (W + 80) - 40;
    for (const ln of grow(kind, x, L.base + r(-6, 10), len, r(0.25, 0.9), depth)) {
      const wk = Math.min(4, ln.d);
      if (!buckets.has(wk)) buckets.set(wk, []);
      buckets.get(wk).push("M" + ln.pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L"));
      segs += ln.pts.length;
    }
  }
  out.push(`<g fill="none" stroke="${L.ink}" stroke-linecap="round" stroke-linejoin="round" opacity="${L.op}" filter="url(#bleed)">`);
  for (const [wk, ds] of [...buckets].sort((p, q) => p[0] - q[0])) out.push(`<path stroke-width="${f(L.w * Math.pow(0.66, wk))}" d="${ds.join("")}"/>`);
  out.push(`</g>`);
}

// Red seal and a short vertical inscription
out.push(`<g transform="translate(1080 96)">
  <rect x="-22" y="-22" width="44" height="44" rx="4" fill="#b8321f" opacity="0.9"/>
  <path d="M-12 -10h24M0 -10v22M-12 4h24M-8 12h16" stroke="#f4ecda" stroke-width="3" fill="none" stroke-linecap="square"/>
</g>
<g font-family="Georgia, serif" font-size="15" fill="#1b1917" opacity="0.6" text-anchor="middle">
  <text x="1080" y="150">風</text><text x="1080" y="172">草</text>
</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1b1917" opacity="0.4">thira-gallery · 055</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${segs} points)`);
