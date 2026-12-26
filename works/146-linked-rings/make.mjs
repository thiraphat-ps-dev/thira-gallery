// 146 — Linked Rings
// Circles from the Hopf fibration, which fills four-dimensional space with rings so that every
// ring passes once through every other. Three families were turned a little in four dimensions,
// then projected to three, where each family lies on its own torus. The rings are cut into short
// shaded pieces and painted from back to front.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14601;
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
<title>Linked Rings</title>
<defs>
<radialGradient id="bg" cx="0.36" cy="0.25" r="0.95"><stop offset="0" stop-color="#fbf0de"/><stop offset="0.55" stop-color="#efd9bd"/><stop offset="1" stop-color="#d3ab88"/></radialGradient>
<filter id="sh" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
// fibre over the point (eta, xi) of the 2-sphere, rotated in 4D, then stereographic projection
const T4 = 0.17, ct = Math.cos(T4), st = Math.sin(T4);
const fibre = (eta, xi, t) => {
  const a = [Math.cos(eta) * Math.cos(xi + t), Math.cos(eta) * Math.sin(xi + t), Math.sin(eta) * Math.cos(t), Math.sin(eta) * Math.sin(t)];
  const x = a[0] * ct - a[3] * st, w = a[0] * st + a[3] * ct;
  const k = 1 / (1 - w); return [x * k, a[1] * k, a[2] * k];
};
const EYE = 13, YAW = 2.5, PITCH = 0.92;
const view = ([x, y, z]) => {
  const c = Math.cos(YAW), s = Math.sin(YAW), X = x * c - y * s, Y = x * s + y * c;
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  return [X, Y * cp - z * sp, Y * sp + z * cp];                 // right, down, towards the eye
};
const fam = [
  { eta: 0.3, n: 12, from: 0, to: 1, c: [[92, 14, 22], [232, 62, 44], [255, 206, 170]] },
  { eta: 0.68, n: 16, from: 0, to: 1, c: [[120, 62, 6], [250, 176, 36], [255, 246, 200]] },
  { eta: 1.02, n: 26, from: 0.02, to: 0.6, c: [[5, 44, 62], [20, 134, 150], [190, 244, 232]] },
];
const TUBE = 0.085, light = [-0.5, -0.68, 0.54], segs = [];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(15, Math.round(v / 17))).toString(16)).join("");
const half = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const persp = (p) => 1 / (EYE - p[2]);
for (const F of fam) {
  for (let i = 0; i < F.n; i++) {
    const u = i / F.n; if (u < F.from || u >= F.to) continue;
    // walk the ring finely, then pick points at equal steps of length on the picture
    const fine = Array.from({ length: 401 }, (_, j) => view(fibre(F.eta, u * 2 * Math.PI, (j / 400) * 2 * Math.PI)));
    const len = [0]; for (let j = 1; j < 401; j++) len.push(len[j - 1] + Math.hypot(...fine[j].map((v, q) => v - fine[j - 1][q])));
    const M = Math.max(22, Math.round(len[400] / 0.4)), p = [];
    for (let j = 0, q = 0; j < M; j++) { while (len[q] < (j / M) * len[400]) q++; p.push(fine[q]); }
    for (let j = 0; j < M; j++) segs.push({ a: half(p[(j + M - 1) % M], p[j]), b: p[j], c: half(p[j], p[(j + 1) % M]), F });
  }
}
segs.sort((a, b) => a.b[2] - b.b[2]);
// roll the picture to the angle at which the figure fills the frame best
let best = { S: 0 };
for (let deg = 0; deg < 360; deg += 3) {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  let x1 = 9, x2 = -9, y1 = 9, y2 = -9;
  for (const { b } of segs) { const k = persp(b), x = (b[0] * c - b[1] * s) * k, y = (b[0] * s + b[1] * c) * k; x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
  const S = Math.min(1100 / (x2 - x1), 700 / (y2 - y1));
  if (S > best.S + 1e-6) best = { S, c, s, ox: 590 - (S * (x1 + x2)) / 2, oy: 388 - (S * (y1 + y2)) / 2 };
}
const { S, ox, oy } = best;
const scr = (p) => { const k = S * persp(p); return [ox + (p[0] * best.c - p[1] * best.s) * k, oy + (p[0] * best.s + p[1] * best.c) * k, k]; };
const z1 = segs[0].b[2], z2 = segs[segs.length - 1].b[2];
let sh = "";
for (const s of segs) { const A = scr(s.a), C = scr(s.c); sh += `M${Math.round(A[0])} ${Math.round(A[1])}L${Math.round(C[0])} ${Math.round(C[1])}`; }
push(`<path d="${sh}" transform="translate(34 44)" fill="none" stroke="#7a4326" stroke-width="13" stroke-linecap="round" opacity="0.3" filter="url(#sh)"/>`);
push(`<g fill="none">`);
for (const s of segs) {
  const A = scr(s.a), B = scr(s.b), C = scr(s.c);
  // a thin cylinder is brightest where it lies square to the light
  const e = s.c.map((v, i) => v - s.a[i]), t = [e[0] * best.c - e[1] * best.s, e[0] * best.s + e[1] * best.c, e[2]], l = Math.hypot(...t), dot = t.reduce((q, v, i) => q + v * light[i], 0) / l;
  const q = Math.sqrt(1 - dot * dot), depth = (s.b[2] - z1) / (z2 - z1);
  const base = mix(s.F.c[0], s.F.c[1], (0.3 + 0.7 * q) * (0.4 + 0.6 * depth)), w = TUBE * B[2];
  const pt = (P, Q, e) => { const L = Math.hypot(P[0] - Q[0], P[1] - Q[1]) || 1; return `${f(P[0] + ((P[0] - Q[0]) / L) * e)} ${f(P[1] + ((P[1] - Q[1]) / L) * e)}`; };
  const d = (e) => `M${pt(A, B, e)}Q${f(B[0])} ${f(B[1])} ${pt(C, B, e)}`;
  const line = (c, k, e, more = "") => `<path d="${d(e)}" stroke="${c}" stroke-width="${f(k)}"${more}/>`;
  push(line(hex(mix(s.F.c[0], [10, 4, 8], 0.45)), w + 2.6, -0.4) + line(hex(base), w, 1.2) + (q * depth > 0.22 ? line(hex(mix(base, s.F.c[2], 0.85 * q * q)), w * 0.3, 1.2, ` transform="translate(${f(-w * 0.13)} ${f(-w * 0.17)})"`) : ""));
}
push(`</g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3b2a20" opacity="0.4">thira-gallery · 146</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
