// 145 — Argument Garden
// A picture of one complex function with three zeros, three poles and an essential singularity.
// Colour is the direction of the value at each point, split into eighteen steps, and each terrace
// marks one more doubling of its size. Both sets of borders were traced with marching squares
// into flat vector cells, and they always cross at right angles.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14501;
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

const cx = (a, b) => [a, b];
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] + 1e-12; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const exp = (a) => { const e = Math.exp(Math.max(-60, Math.min(60, a[0]))); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };
const U = 190, OX = 600, OY = 400;                               // pixels per unit
const zeros = [[-1.75, 0.55], [-1.75, 0.55], [-1.75, 0.55], [0.2, -1.25], [2.45, -1.1]], poles = [[-0.35, 1.35], [2.5, 1.2], [2.5, 1.2], [-2.6, -1.4]], ess = [0.95, 0.05];
// logarithm of the modulus and the argument, summed factor by factor
const val = (px, py) => {
  const z = [(px - OX) / U, (OY - py) / U]; let l = 0, a = 0;
  for (const p of zeros) { const d = sub(z, p); l += Math.log(Math.hypot(...d) + 1e-9); a += Math.atan2(d[1], d[0]); }
  for (const p of poles) { const d = sub(z, p); l -= Math.log(Math.hypot(...d) + 1e-9); a -= Math.atan2(d[1], d[0]); }
  const e = div([0.62, 0.25], sub(z, ess)); l += e[0]; a += e[1];
  return [l, a];
};
const G = 3, NX = W / G + 9, NY = Math.ceil(H / G) + 9;
const V = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) V.push(val((i - 4) * G, (j - 4) * G));

// Marching squares: closed outlines of {g > 0}, simplified
function region(g) {
  const at = (i, j) => (i <= 0 || j <= 0 || i >= NX - 1 || j >= NY - 1 ? -1e-3 : g(V[j * NX + i]));
  const next = new Map();
  const H_ = (i, j) => (j * NX + i) * 2, V_ = (i, j) => (j * NX + i) * 2 + 1;   // edge ids
  const pos = new Map();
  const px = (id, i1, j1, a, b, i2, j2) => { if (!pos.has(id)) { const t = a / (a - b); pos.set(id, [(i1 + (i2 - i1) * t - 4) * G, (j1 + (j2 - j1) * t - 4) * G]); } return id; };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const k = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
    if (k === 0 || k === 15) continue;
    const T = () => px(H_(i, j), i, j, a, b, i + 1, j), R = () => px(V_(i + 1, j), i + 1, j, b, c, i + 1, j + 1), B = () => px(H_(i, j + 1), i, j + 1, d, c, i + 1, j + 1), L = () => px(V_(i, j), i, j, a, d, i, j + 1);
    const go = (p, q) => next.set(p(), q());                                    // inside is kept on the right
    switch (k) {
      case 1: go(L, T); break; case 2: go(T, R); break; case 4: go(R, B); break; case 8: go(B, L); break;
      case 3: go(L, R); break; case 6: go(T, B); break; case 12: go(R, L); break; case 9: go(B, T); break;
      case 7: go(L, B); break; case 14: go(T, L); break; case 13: go(R, T); break; case 11: go(B, R); break;
      case 5: go(L, T); go(R, B); break; case 10: go(T, R); go(B, L); break;
    }
  }
  const loops = [];
  while (next.size) {
    const s = next.keys().next().value, l = []; let k = s;
    while (next.has(k)) { const n = next.get(k); next.delete(k); l.push(pos.get(k)); k = n; }
    if (l.length > 5) loops.push(l);
  }
  return loops;
}
const thin = (p, tol) => {                                                      // Douglas-Peucker
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = L < 0.01 ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / L; if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
};
const d = (loops, tol = 0.22) => loops.map((l) => { let x = 0, y = 0, s = ""; thin(l, tol).forEach((p, i) => { const a = f(p[0]), b = f(p[1]); s += i ? `${i === 1 ? "l" : f(a - x) < 0 ? "" : " "}${f(a - x)}${f(b - y) < 0 ? "" : " "}${f(b - y)}` : `M${a} ${b}`; x = a; y = b; }); return s + "z"; }).join("").replace(/([ l-])0\./g, "$1.");

const hue = ["#f6d27a", "#f2a94e", "#ec7c43", "#dc5145", "#c23558", "#9b2b66", "#6f2c6e", "#4a3478", "#33478c", "#2a6399", "#2a829c", "#35a093", "#5cb886", "#8fcb82", "#c0d98a", "#e4e2a0", "#f7ecc0", "#fae3a0"];
const K = hue.length;
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Argument Garden</title>
<defs><radialGradient id="v" cx="0.62" cy="0.48" r="0.75"><stop offset="0.35" stop-color="#1a0a2a" stop-opacity="0"/><stop offset="1" stop-color="#1a0a2a" stop-opacity="0.3"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="#6f2c6e"/>`);
const half = Math.cos(Math.PI / K);
const cells = hue.map((c, k) => d(region((v) => Math.cos(v[1] - (k / K) * 2 * Math.PI) - half)));
hue.forEach((c, k) => push(`<path d="${cells[k]}" fill="${c}" stroke="${c}" stroke-width="1" fill-rule="evenodd"/>`));
// terraces: each doubling of |f| is split into three steps of shade
const Q = Math.LN2 * 1.5;
for (const [from, to, o] of [[0, 0.34, 0.66], [0.34, 0.67, 0.3]]) {
  const mid = ((from + to) / 2) * 2 * Math.PI, w = Math.cos((to - from) * Math.PI);
  push(`<path d="${d(region((v) => Math.cos((v[0] / Q) * 2 * Math.PI - mid) - w))}" fill="#8f5fa6" opacity="${o}" fill-rule="evenodd" style="mix-blend-mode:multiply"/>`);
}
// the shoreline where the modulus is exactly 1
push(`<path d="${d(region((v) => v[0]))}" fill="none" stroke="#2a0f38" stroke-width="7" opacity="0.35" transform="translate(2 3)"/>`);
push(`<path d="${d(region((v) => v[0]))}" fill="none" stroke="#fff6dc" stroke-width="3.6" stroke-linejoin="round"/>`);
// near a zero or a pole the rings never stop, so each is closed with a seed: dark for zeros, pale for poles
const seed = ([x, y], q, a, b) => push(`<circle cx="${f(OX + x * U)}" cy="${f(OY - y * U)}" r="${q}" fill="${a}" stroke="${b}" stroke-width="${f(1.5 + q * 0.12)}"/>`);
const DARK = "#240c33", PALE = "#fff6dc";
seed(zeros[0], 27, DARK, PALE); seed(zeros[3], 9, DARK, PALE); seed(zeros[4], 9, DARK, PALE);
seed(poles[0], 9, PALE, DARK); seed(poles[1], 16, PALE, DARK); seed(poles[3], 9, PALE, DARK);
seed(ess, 40, DARK, PALE); seed(ess, 27, "#c23558", "#f6d27a"); seed(ess, 11, PALE, DARK);
push(`<rect width="${W}" height="${H}" fill="url(#v)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 145</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
