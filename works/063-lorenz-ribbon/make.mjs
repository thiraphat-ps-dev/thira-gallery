// 063 — Lorenz Ribbon
// The Lorenz system (σ = 10, ρ = 28, β = 8/3) integrated with RK4 and drawn as a ribbon whose width follows depth, coloured by time.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6313;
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
const f = (n) => Math.round(n * 10) / 10;

const S = 10, R = 28, B = 8 / 3, DT = 0.004;
const d = ([x, y, z]) => [S * (y - x), x * (R - z) - y, x * y - B * z];
let p = [0.1 + rand() * 0.1, 0, 20];
const pts = [];
for (let i = 0; i < 11000; i++) {
  const k1 = d(p), k2 = d(p.map((v, j) => v + (k1[j] * DT) / 2)), k3 = d(p.map((v, j) => v + (k2[j] * DT) / 2)), k4 = d(p.map((v, j) => v + k3[j] * DT));
  p = p.map((v, j) => v + (DT / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  if (i > 300 && i % 2 === 0) pts.push(p);
}
// view: turn about the z axis, tilt slightly, z is up
const th = -0.62, tilt = 0.3;
const proj = pts.map(([x, y, z]) => {
  const u = x * Math.cos(th) - y * Math.sin(th), w = x * Math.sin(th) + y * Math.cos(th);
  const v = (z - 25) * Math.cos(tilt) - w * Math.sin(tilt), depth = w * Math.cos(tilt) + (z - 25) * Math.sin(tilt);
  return { x: 610 + u * 19, y: 400 - v * 14, depth };
});
const dmin = Math.min(...proj.map((q) => q.depth)), dmax = Math.max(...proj.map((q) => q.depth));

const ramp = ["#241f5c", "#2c3f86", "#1f6f8b", "#2a9d8f", "#8ab17d", "#e9c46a", "#f4a261", "#e76f51", "#b23a48"];
const lerpHex = (a, b, t) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
};
const colAt = (t) => { const x = t * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(x)); return lerpHex(ramp[i], ramp[i + 1], x - i); };

// Ribbon edges: offset each point along the screen-space normal by a depth-dependent half width
const L = [], Rr = [];
for (let i = 0; i < proj.length; i++) {
  const a = proj[Math.max(0, i - 1)], b = proj[Math.min(proj.length - 1, i + 1)];
  let nx = -(b.y - a.y), ny = b.x - a.x; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
  const hw = 1 + 7 * ((proj[i].depth - dmin) / (dmax - dmin)) ** 1.5;
  L.push([proj[i].x + nx * hw, proj[i].y + ny * hw]); Rr.push([proj[i].x - nx * hw, proj[i].y - ny * hw]);
}
const CH = 60; // points per colour chunk
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lorenz Ribbon</title>
<defs><radialGradient id="bg" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#fbf7ee"/><stop offset="1" stop-color="#e8e0cf"/></radialGradient>
<filter id="sh"><feGaussianBlur stdDeviation="5"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
// soft shadow of the whole curve on the paper
let sh = "";
for (let i = 0; i < proj.length; i += 3) sh += (i ? "L" : "M") + `${f(proj[i].x + 8)} ${f(proj[i].y + 14)}`;
out.push(`<path d="${sh}" fill="none" stroke="#5a4a30" stroke-width="5" opacity="0.12" filter="url(#sh)"/>`);
const n = proj.length;
for (let s = 0; s < n - 1; s += CH) {
  const e = Math.min(n - 1, s + CH);
  let dd = "M" + L.slice(s, e + 1).map((q) => `${f(q[0])} ${f(q[1])}`).join("L");
  dd += "L" + Rr.slice(s, e + 1).reverse().map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";
  const col = colAt(s / n);
  out.push(`<path d="${dd}" fill="${col}" stroke="${col}" stroke-width="0.6" opacity="0.88"/>`);
}
// a thin bright spine on top
let sp = "";
for (let i = 0; i < n; i += 3) sp += (i ? "L" : "M") + `${f(proj[i].x)} ${f(proj[i].y)}`;
out.push(`<path d="${sp}" fill="none" stroke="#fffaf0" stroke-width="0.5" opacity="0.5"/>`);
out.push(`<g font-family="Georgia, serif" font-style="italic" font-size="14" fill="#3b3346" opacity="0.55"><text x="40" y="56">ẋ = σ(y − x)</text><text x="40" y="78">ẏ = x(ρ − z) − y</text><text x="40" y="100">ż = xy − βz</text></g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3b3346" opacity="0.4">thira-gallery · 063</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${n} points)`);
