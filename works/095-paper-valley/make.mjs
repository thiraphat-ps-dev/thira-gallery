// 095 — Paper Valley
// A layered paper-cut diorama: nine sheets of coloured card cut into ridges, pines and clouds,
// stacked with soft drop shadows and a pale cut edge on each sheet. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9505;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const rr = (a, b) => a + rand() * (b - a);
const W = 1200, H = 800;

const COLORS = ["#fbe3c4", "#f6c7a6", "#eea592", "#d9838a", "#b46a85", "#87557d", "#5d426c", "#3a3055", "#211d3a"];
const N = COLORS.length;
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Paper Valley</title>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf0dc"/><stop offset="1" stop-color="#fbd6b4"/></linearGradient>
<filter id="sh" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#2a1530" flood-opacity="0.38"/></filter>
<filter id="sh2" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="2" dy="4" stdDeviation="4" flood-color="#2a1530" flood-opacity="0.28"/></filter>
<filter id="fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.6 0.9" numOctaves="3" seed="12"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0.95 0 0 0 0 0.9 0 0 0 0.5 -0.18"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// sun with concentric paper rings
const SX = 790, SY = 250;
[[150, "#fde8c8"], [118, "#fcdcb0"], [88, "#fbcd95"], [60, "#f9bb78"]].forEach(([r, c]) => out.push(`<circle cx="${SX}" cy="${SY}" r="${r}" fill="${c}" filter="url(#sh2)"/>`));

// clouds: rows of overlapping circles flattened on the bottom
function cloud(x, y, w) {
  let d = `M${x} ${y}`;
  let cx = x;
  while (cx < x + w - 20) { const r = rr(18, 34); d += `A${r} ${r} 0 0 1 ${(cx + r * 1.4).toFixed(1)} ${y}`; cx += r * 1.4; }
  d += `L${x + w} ${y}`;
  return `<path d="${d}L${x + w} ${y + 10}L${x} ${y + 10}Z" fill="#fff7ea" filter="url(#sh2)"/>`;
}
out.push(cloud(140, 170, 230), cloud(930, 120, 180), cloud(520, 330, 150));

// ridges back → front
function ridgeY(k, x) {
  const base = 330 + k * 52;
  const amp = 60 - k * 3;
  const ph = k * 1.7;
  return base - amp * (0.55 * Math.sin(x * 0.006 + ph) + 0.3 * Math.sin(x * 0.017 + ph * 2) + 0.15 * Math.sin(x * 0.041 + ph * 3));
}
function pine(x, y, h, w) {
  // three-tier pine rooted at (x, y)
  let d = "";
  for (let t = 0; t < 3; t++) {
    const top = y - h + t * h * 0.26, bw = w * (0.55 + t * 0.25), by = y - h * 0.18 - (2 - t) * h * 0.22;
    d += `M${x.toFixed(1)} ${top.toFixed(1)}L${(x + bw / 2).toFixed(1)} ${by.toFixed(1)}L${(x - bw / 2).toFixed(1)} ${by.toFixed(1)}Z`;
  }
  return d + `M${(x - 2).toFixed(1)} ${(y - h * 0.2).toFixed(1)}h4V${(y + 6).toFixed(1)}h-4Z`;
}
for (let k = 0; k < N; k++) {
  let d = `M-20 ${H + 20}`;
  for (let x = -20; x <= W + 20; x += 6) d += `L${x} ${ridgeY(k, x).toFixed(1)}`;
  d += `L${W + 20} ${H + 20}Z`;
  let trees = "";
  if (k >= 3) {
    const count = k === N - 1 ? 7 : Math.round(rr(5, 12));
    for (let i = 0; i < count; i++) {
      const x = k === N - 1 ? [40, 78, 112, 1040, 1090, 1130, 1165][i] : rr(0, W);
      const s = (0.6 + k * 0.12) * rr(0.8, 1.25);
      trees += pine(x, ridgeY(k, x) + 6, 46 * s, 30 * s);
    }
  }
  // a small cottage with a lit window on the sixth sheet
  let house = "";
  if (k === 5) {
    const hx = 330, hy = ridgeY(k, hx) + 4;
    house = `<path d="M${hx - 26} ${hy}V${hy - 30}L${hx} ${hy - 52}L${hx + 26} ${hy - 30}V${hy}Z" fill="${COLORS[k]}"/><rect x="${hx - 7}" y="${hy - 26}" width="14" height="12" fill="#ffd98a"/><rect x="${hx + 12}" y="${hy - 54}" width="7" height="16" fill="${COLORS[k]}"/>`;
  }
  const edge = `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${(0.28 - k * 0.02).toFixed(2)}" stroke-width="1.6"/>`;
  out.push(`<g filter="url(#sh)"><path d="${d}${trees}" fill="${COLORS[k]}"/>${house}</g>${edge}`);
}
// birds cut from dark card
const birds = [];
for (let i = 0; i < 7; i++) {
  const x = 380 + i * 34 + rr(-10, 10), y = 150 + Math.sin(i) * 26 + rr(-8, 8), s = rr(0.7, 1.1);
  birds.push(`<path d="M${x} ${y}q${8 * s} ${-9 * s} ${15 * s} ${-2 * s}q${6 * s} ${-7 * s} ${15 * s} ${-2 * s}q${-8 * s} ${-2 * s} ${-15 * s} ${5 * s}q${-7 * s} ${-6 * s} ${-15 * s} ${-1 * s}Z"/>`);
}
out.push(`<g fill="#3a3055" filter="url(#sh2)">${birds.join("")}</g>`);
out.push(`<rect width="${W}" height="${H}" filter="url(#fibre)" opacity="0.5"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#fff" opacity="0.4">thira-gallery · 095</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
