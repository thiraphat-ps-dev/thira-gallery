// 060 — Field Lines
// Electric field of seven point charges. Lines leave each positive charge evenly spaced and are traced with RK4 until they sink into a negative one.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6010;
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

const charges = [
  { x: 260, y: 300, q: 3 }, { x: 560, y: 520, q: -2 }, { x: 820, y: 250, q: 2 },
  { x: 1000, y: 560, q: -3 }, { x: 420, y: 640, q: 1 }, { x: 700, y: 120, q: -1 }, { x: 150, y: 620, q: -1 },
].map((c) => ({ ...c, x: c.x + r(-20, 20), y: c.y + r(-20, 20) }));
const posCols = ["#ffd8a8", "#f6a6a1", "#a8e6df"];
function E(x, y) {
  let ex = 0, ey = 0;
  for (const c of charges) {
    const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy + 1e-6, d3 = d2 * Math.sqrt(d2);
    ex += (c.q * dx) / d3; ey += (c.q * dy) / d3;
  }
  return [ex, ey];
}
function dir(x, y) { const [ex, ey] = E(x, y); const m = Math.hypot(ex, ey) || 1; return [ex / m, ey / m]; }

const lines = []; // {col, pts}
let ci = 0;
for (const c of charges) {
  if (c.q <= 0) continue;
  const col = posCols[ci++ % posCols.length];
  const n = 10 * c.q;
  const off = r(0, Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    let x = c.x + Math.cos(a) * 10, y = c.y + Math.sin(a) * 10;
    const pts = [[x, y]];
    let last = [x, y];
    for (let s = 0; s < 3000; s++) {
      // step grows with distance from the nearest charge
      let near = 1e9;
      for (const o of charges) near = Math.min(near, Math.hypot(x - o.x, y - o.y));
      const h = Math.max(1, Math.min(6, near * 0.06));
      const k1 = dir(x, y), k2 = dir(x + k1[0] * h / 2, y + k1[1] * h / 2), k3 = dir(x + k2[0] * h / 2, y + k2[1] * h / 2), k4 = dir(x + k3[0] * h, y + k3[1] * h);
      x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (Math.hypot(x - last[0], y - last[1]) > 5) { pts.push([x, y]); last = [x, y]; }
      const sink = charges.find((o) => o.q < 0 && Math.hypot(x - o.x, y - o.y) < 9);
      if (sink) { pts.push([sink.x + (x - sink.x), sink.y + (y - sink.y)]); break; }
      if (x < -150 || y < -150 || x > W + 150 || y > H + 150) break;
    }
    lines.push({ col, pts });
  }
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Field Lines</title>
<defs>
  <radialGradient id="bg" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#17406a"/><stop offset="1" stop-color="#0a1f38"/></radialGradient>
  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#6fa3c9" stroke-width="0.6" opacity="0.25"/></pattern>
  <filter id="glow"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" fill="url(#grid)"/>`);
const byCol = new Map();
for (const L of lines) {
  if (L.pts.length < 2) continue;
  let d = `M${f(L.pts[0][0])} ${f(L.pts[0][1])}`;
  for (let i = 1; i < L.pts.length; i++) d += `L${f(L.pts[i][0])} ${f(L.pts[i][1])}`;
  if (!byCol.has(L.col)) byCol.set(L.col, []);
  byCol.get(L.col).push(d);
}
out.push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round">`);
for (const [col, ds] of byCol) out.push(`<path stroke="${col}" stroke-width="3.5" opacity="0.12" filter="url(#glow)" d="${ds.join("")}"/><path stroke="${col}" stroke-width="1.1" opacity="0.85" d="${ds.join("")}"/>`);
out.push(`</g>`);
// direction ticks: a small arrowhead half way along each line
let arrows = "";
for (const L of lines) {
  const m = Math.floor(L.pts.length / 2);
  if (m < 1) continue;
  const [x0, y0] = L.pts[m - 1], [x1, y1] = L.pts[m];
  const a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => `${f(x1 + u * c - v * s)} ${f(y1 + u * s + v * c)}`;
  arrows += `M${P(-6, -3.5)}L${P(0, 0)}L${P(-6, 3.5)}`;
}
out.push(`<path d="${arrows}" fill="none" stroke="#e9f4fb" stroke-width="1.2" opacity="0.7"/>`);
for (const c of charges) {
  const pos = c.q > 0, rad = 10 + Math.abs(c.q) * 3;
  out.push(`<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${rad * 2.4}" fill="${pos ? "#ffb070" : "#6fd6ff"}" opacity="0.25" filter="url(#glow)"/>`);
  out.push(`<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${rad}" fill="#0a1f38" stroke="${pos ? "#ffcf9a" : "#9fe3ff"}" stroke-width="2"/>`);
  out.push(`<path d="M${f(c.x - rad * 0.5)} ${f(c.y)}h${f(rad)}${pos ? `M${f(c.x)} ${f(c.y - rad * 0.5)}v${f(rad)}` : ""}" stroke="${pos ? "#ffcf9a" : "#9fe3ff"}" stroke-width="2.4" stroke-linecap="round"/>`);
}
out.push(`<g font-family="Menlo, monospace" font-size="11" fill="#cfe3f2" opacity="0.55"><text x="28" y="40">E(r) = Σ qᵢ (r − rᵢ) / |r − rᵢ|³</text><text x="28" y="58">charges: ${charges.map((c) => (c.q > 0 ? "+" : "") + c.q).join("  ")}</text></g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 060</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${lines.length} lines)`);
