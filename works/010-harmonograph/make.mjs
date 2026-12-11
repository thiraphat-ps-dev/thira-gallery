// 010 — Harmonograph
// Three damped pendulum drawings, the curve a pen leaves when two pendulums swing a table and a third swings the pen.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1010;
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

// x(t) = Σ A sin(f t + p) e^(-d t), same for y — near-integer frequency ratios give the slow drift
function harmonograph(cx, cy, size, ratio) {
  const P = () => ({ A: size * r(0.4, 0.6), f: 0, p: r(0, Math.PI * 2), d: r(0.004, 0.0065) });
  const x1 = P(), x2 = P(), y1 = P(), y2 = P();
  x1.f = 2; y1.f = 2 * ratio; x2.f = 2 * ratio + r(-0.02, 0.02); y2.f = 2 + r(-0.02, 0.02);
  const pts = [];
  for (let t = 0; t < 900; t += 0.07) {
    const x = cx + x1.A * Math.sin(x1.f * t + x1.p) * Math.exp(-x1.d * t) + x2.A * Math.sin(x2.f * t + x2.p) * Math.exp(-x2.d * t);
    const y = cy + y1.A * Math.sin(y1.f * t + y1.p) * Math.exp(-y1.d * t) + y2.A * Math.sin(y2.f * t + y2.p) * Math.exp(-y2.d * t);
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return "M" + pts.join("L");
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Harmonograph</title>
<defs>
  <radialGradient id="bg" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#12141f"/><stop offset="1" stop-color="#05060b"/></radialGradient>
  <filter id="glow"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g fill="none" stroke-linejoin="round" filter="url(#glow)" style="mix-blend-mode:screen">`);

const figures = [
  { cx: 290, cy: 400, size: 230, ratio: 1.5, c: "#f2b33d" },
  { cx: 600, cy: 400, size: 260, ratio: 1, c: "#e85d75" },
  { cx: 910, cy: 400, size: 230, ratio: 2, c: "#4fc3d9" },
];
for (const g of figures) out.push(`<path d="${harmonograph(g.cx, g.cy, g.size, g.ratio)}" stroke="${g.c}" stroke-width="0.7" opacity="0.8"/>`);
out.push(`</g>`);

// Labels like a plate in an old physics book
out.push(`<g font-family="Georgia, serif" fill="#cfc8b8" opacity="0.7" font-size="13" text-anchor="middle">`);
figures.forEach((g, i) => out.push(`<text x="${g.cx}" y="${H - 70}">Fig. ${i + 1} — ${["3 : 2", "1 : 1", "2 : 1"][i]}</text>`));
out.push(`</g>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.35">thira-gallery · 010</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
