// 144 — Crowded Reef
// Five closed loops that keep getting longer in a space that does not get bigger. New points are
// added along each line while every point pushes its neighbours away, so the lines buckle into
// the folds of brain coral, and the colonies stop where they meet. A dashed stroke across each
// ridge draws the fine ribs of the skeleton.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14401;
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

const PITCH = 36, STEP = 7;                      // PITCH is the size of a search cell; each colony has its own ridge spacing w
const colonies = [
  { x: 330, y: 330, q: 60, w: 24, max: 2300, c: ["#5c1326", "#d9483f", "#ff8a63", "#ffd0a0"], pit: "#a32a35" },
  { x: 880, y: 210, q: 45, w: 15.5, max: 2300, c: ["#5a3a08", "#dd9a1e", "#ffc94d", "#fff0b0"], pit: "#a86a12" },
  { x: 900, y: 610, q: 45, w: 20, max: 1700, c: ["#0d3b34", "#2f9c7c", "#6fd0a0", "#d6f5cc"], pit: "#1b6a5a" },
  { x: 560, y: 690, q: 25, w: 13.5, max: 1100, c: ["#43204f", "#b25c9d", "#eb9cc4", "#ffe0ee"], pit: "#7d3a78" },
  { x: 90, y: 690, q: 25, w: 30, max: 330, c: ["#4a4030", "#c8b28a", "#f0e0b8", "#fffaf0"], pit: "#8d7a58" },
];
for (const [k, C] of colonies.entries()) {
  const n = Math.round((C.q * 6.283) / STEP);
  C.p = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, q = C.q + r(-2, 2); return [C.x + Math.cos(a) * q, C.y + Math.sin(a) * q, k]; });
}
const X1 = -40, X2 = W + 40, Y1 = -40, Y2 = H + 40, GW = Math.ceil((X2 - X1) / PITCH) + 2, GH = Math.ceil((Y2 - Y1) / PITCH) + 2;
for (let step = 0; step < 2100; step++) {
  const grid = Array.from({ length: GW * GH }, () => []);
  const cell = (p) => Math.floor((p[0] - X1) / PITCH) + 1 + (Math.floor((p[1] - Y1) / PITCH) + 1) * GW;
  for (const C of colonies) for (const p of C.p) grid[Math.max(0, Math.min(GW * GH - 1, cell(p)))].push(p);
  const last = step > 1850;
  for (const C of colonies) {
    const P = C.p, n = P.length;
    C.next = P.map((p, i) => {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      let vx = 0.24 * ((a[0] - p[0]) * (1 - STEP / la) + (b[0] - p[0]) * (1 - STEP / lb)) + 0.22 * ((a[0] + b[0]) / 2 - p[0]);
      let vy = 0.24 * ((a[1] - p[1]) * (1 - STEP / la) + (b[1] - p[1]) * (1 - STEP / lb)) + 0.22 * ((a[1] + b[1]) / 2 - p[1]);
      const g = cell(p); let near = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const o of grid[g + dx + dy * GW] ?? []) {
        if (o === p || o === a || o === b) continue;
        const reach = o[2] === p[2] ? C.w : (C.w + colonies[o[2]].w) / 2 + 6;
        const ex = p[0] - o[0], ey = p[1] - o[1], d = Math.hypot(ex, ey) || 0.01;
        if (d < reach) { near++; const k = 0.34 * (reach / d - 1); vx += ex * Math.min(k, 0.6); vy += ey * Math.min(k, 0.6); }
      }
      const m = Math.hypot(vx, vy), lim = m > 1.6 ? 1.6 / m : 1;
      return [Math.max(X1, Math.min(X2, p[0] + vx * lim)), Math.max(Y1, Math.min(Y2, p[1] + vy * lim)), p[2], near];
    });
  }
  for (const C of colonies) {
    const q = C.next, out = [];
    for (let i = 0; i < q.length; i++) {
      const p = q[i], b = q[(i + 1) % q.length], d = Math.hypot(b[0] - p[0], b[1] - p[1]);
      out.push(p);
      if (!last && q.length < C.max && (d > STEP * 1.6 || (p[3] < (C.w / STEP) * 1.7 && rand() < 0.0055))) out.push([(p[0] + b[0]) / 2 + r(-0.3, 0.3), (p[1] + b[1]) / 2 + r(-0.3, 0.3), p[2]]);
    }
    C.p = out;
  }
}
console.log(colonies.map((C) => C.p.length).join(" "));

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Crowded Reef</title>
<defs>
<radialGradient id="sea" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stop-color="#0f5b78"/><stop offset="1" stop-color="#04202f"/></radialGradient>
<radialGradient id="light" gradientUnits="userSpaceOnUse" cx="380" cy="180" r="1000"><stop offset="0" stop-color="#fffbe0" stop-opacity="0.2"/><stop offset="0.35" stop-color="#7fd0e0" stop-opacity="0.04"/><stop offset="1" stop-color="#021622" stop-opacity="0.62"/></radialGradient>
<filter id="sh" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sea)"/>`);
// closed curve through the midpoints, written with relative quadratics
const smooth = (p) => {
  const n = p.length, m = (i) => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2];
  let [x, y] = m(n - 1).map(f), d = `M${x} ${y}q`;
  const num = (v, first) => (v < 0 || first ? "" : " ") + String(v).replace(/^(-?)0\./, "$1.");
  for (let i = 0; i < n; i++) { const e = m(i).map(f); d += num(f(p[i][0] - x), i === 0) + num(f(p[i][1] - y)) + num(f(e[0] - x)) + num(f(e[1] - y)); [x, y] = e; }
  return d + "z";
};
colonies.forEach((C, i) => { C.d = smooth(C.p); push(`<path id="c${i}" d="${C.d}" fill="#021a28" stroke="#021a28" stroke-width="${C.w}" stroke-linejoin="round" opacity="0.75" filter="url(#sh)" transform="translate(9 13)"/>`); });
colonies.forEach((C, i) => {
  push(`<defs><path id="k${i}" d="${C.d}" stroke-linejoin="round"/></defs>`);
  const use = (s, w, more = "", fill = "none") => push(`<use href="#k${i}" fill="${fill}" stroke="${s}" stroke-width="${f((w * C.w) / 19)}" ${more}/>`);
  use(C.c[0], 17, "", C.pit);
  use(C.c[1], 12.5);
  use(C.c[2], 11, 'stroke-dasharray="1.3 2.5" opacity="0.75"');
  use(C.c[2], 5.5, 'transform="translate(-1.2 -1.6)" opacity="0.9"');
  use(C.c[3], 1.8, 'transform="translate(-1.8 -2.4)" opacity="0.85"');
});
push(`<rect width="${W}" height="${H}" fill="url(#light)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 144</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
