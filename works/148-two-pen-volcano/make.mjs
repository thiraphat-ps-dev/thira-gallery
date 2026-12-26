// 148 — Two-Pen Volcano
// An invented volcano drawn as a plotter would do it, with one black pen and one white pen on
// brown paper. Marching squares finds the contour lines, which are placed in perspective and cut
// wherever the land in front hides them. The slope decides the pen: white where it faces the
// light, black with downhill hatching where it does not.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14801;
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

const N = 200;                                                       // grid cells per side
const G = Array.from({ length: 64 * 64 }, () => rand());
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), g = (a, b) => G[((b & 63) << 6) + (a & 63)]; const a = s(u), b = s(v); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
const fbm = (x, y) => vn(x, y) * 0.52 + vn(x * 2 + 9, y * 2 + 4) * 0.28 + vn(x * 4 + 3, y * 4 + 7) * 0.14 + vn(x * 8, y * 8) * 0.06;
// height over the unit block, x and y from -1 to 1
const height = (x, y) => {
  const wx = x + (fbm(x * 2 + 5, y * 2) - 0.5) * 0.16, wy = y + (fbm(x * 2, y * 2 + 11) - 0.5) * 0.16;
  const dx = wx + 0.12, dy = wy + 0.1, q = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const gully = Math.abs(Math.sin(a * 5.5 + 2.4 * fbm(q * 3 + 2, a * 1.2 + 8))) ** 0.7;
  let h = 0.86 * Math.exp(-Math.pow(q / 0.44, 1.12)) * (1 - 0.2 * (1 - gully) * Math.min(1, q * 5));
  if (q < 0.15) h = Math.min(h, 0.575 - 0.24 * Math.cos((q / 0.15) * Math.PI * 0.5) ** 0.8 + 0.02 * gully);
  h += 0.17 * Math.exp(-((x - 0.62) ** 2 + (y - 0.42) ** 2) / 0.022) + 0.13 * Math.exp(-((x + 0.7) ** 2 + (y - 0.52) ** 2) / 0.03) + 0.2 * Math.exp(-((x - 0.55) ** 2 + (y + 0.72) ** 2) / 0.05);
  h += 0.15 * (fbm(x * 2.6 + 20, y * 2.6 + 20) - 0.35) * Math.min(1, q * 2);
  return Math.max(0.03, h);
};
// camera
const YAW = 0.66, PITCH = 0.60, EYE = 4.6, S = 2360, cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH), ZS = 1.02;
const toView = (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy, Z = z * ZS; return [X, Y * sp - Z * cp, Y * cp + Z * sp]; };   // right, down, towards eye
const scr = (x, y, z) => { const v = toView(x, y, z), k = S / (EYE - v[2]); return [600 + v[0] * k, 455 + v[1] * k]; };
const E = (() => { const Y = EYE * cp, Z = EYE * sp; return [Y * sy, Y * cy, Z / ZS]; })();        // eye in block space
const visible = (x, y, z) => {
  const d = [E[0] - x, E[1] - y, E[2] - z];
  for (let t = 0.004; t < 0.6; t += 0.0035) { const a = x + d[0] * t, b = y + d[1] * t, c = z + d[2] * t; if (Math.abs(a) > 1 || Math.abs(b) > 1 || c > 0.9) return true; if (height(a, b) > c + 0.004) return false; }
  return true;
};
const L = (() => { const v = [-0.78, -0.12, 0.52], m = Math.hypot(...v); return v.map((q) => q / m); })();     // light, block space, from the left
const slope = (x, y) => { const e = 0.008; return [(height(x + e, y) - height(x - e, y)) / (2 * e), (height(x, y + e) - height(x, y - e)) / (2 * e)]; };
const lit = (x, y) => { const [a, b] = slope(x, y), m = Math.hypot(a, b, 1); return (-a * L[0] - b * L[1] + L[2]) / m; };
const shadowed = (x, y, z) => { for (let t = 0.02; t < 1.2; t += 0.012) { const a = x + L[0] * t, b = y + L[1] * t, c = z + L[2] * t; if (Math.abs(a) > 1 || Math.abs(b) > 1 || c > 0.8) return false; if (height(a, b) > c + 0.006) return true; } return false; };

const F = new Float64Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) F[j * (N + 1) + i] = height((i / N) * 2 - 1, (j / N) * 2 - 1);
function contours(level) {
  const adj = new Map(), pos = new Map(), put = (a, b) => { (adj.get(a) ?? adj.set(a, []).get(a)).push(b); (adj.get(b) ?? adj.set(b, []).get(b)).push(a); };
  const e = (i, j, di, dj) => { const id = (j * (N + 1) + i) * 2 + dj; if (!pos.has(id)) { const a = F[j * (N + 1) + i], b = F[(j + dj) * (N + 1) + i + di], t = (level - a) / (b - a); pos.set(id, [((i + di * t) / N) * 2 - 1, ((j + dj * t) / N) * 2 - 1]); } return id; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = (a, b) => (F[(j + b) * (N + 1) + i + a] > level ? 1 : 0), k = v(0, 0) | (v(1, 0) << 1) | (v(1, 1) << 2) | (v(0, 1) << 3);
    if (!k || k === 15) continue;
    const T = () => e(i, j, 1, 0), R = () => e(i + 1, j, 0, 1), B = () => e(i, j + 1, 1, 0), Q = () => e(i, j, 0, 1);
    if (k === 1 || k === 14) put(Q(), T()); else if (k === 2 || k === 13) put(T(), R()); else if (k === 4 || k === 11) put(R(), B()); else if (k === 8 || k === 7) put(B(), Q());
    else if (k === 3 || k === 12) put(Q(), R()); else if (k === 6 || k === 9) put(T(), B()); else if (k === 5) { put(Q(), T()); put(R(), B()); } else { put(T(), R()); put(B(), Q()); }
  }
  const lines = [], used = new Set();
  const walk = (s) => { const l = [pos.get(s)]; used.add(s); let k = s; for (;;) { const n = adj.get(k).find((q) => !used.has(q)); if (n === undefined) { if (l.length > 2 && adj.get(k).includes(s)) l.push(l[0]); break; } used.add(n); l.push(pos.get(n)); k = n; } return l; };
  for (const [k, a] of adj) if (a.length === 1 && !used.has(k)) lines.push(walk(k));
  for (const k of adj.keys()) if (!used.has(k)) lines.push(walk(k));
  return lines;
}
// pens
const pens = { black: "", blackFine: "", white: "", whiteFine: "", mid: "" };
const add = (pen, pts) => {
  if (pts.length < 2) return;
  let x = f(pts[0][0]), y = f(pts[0][1]), d = `M${x} ${y}`, first = true;
  for (const p of pts.slice(1)) { const a = f(p[0]), b = f(p[1]); if (Math.hypot(a - x, b - y) < 1.6 && p !== pts[pts.length - 1]) continue; const u = f(a - x), v = f(b - y); d += `${first ? "l" : u < 0 ? "" : " "}${u}${v < 0 ? "" : " "}${v}`; first = false; x = a; y = b; }
  pens[pen] += d.replace(/([ l-])0\./g, "$1.");
};
const STEP = 0.0165;
let n = 0;
for (let h = 0.0405; h < 0.8; h += STEP, n++) {
  for (const line of contours(h)) {
    let seg = [], pen = "";
    for (const [x, y] of line) {
      const v = visible(x, y, h + 0.002), s = v ? (shadowed(x, y, h) ? -1 : lit(x, y)) : 0;
      const p = !v ? "" : s > 0.62 ? (n % 5 ? "whiteFine" : "white") : s > 0.44 ? "mid" : n % 5 ? "blackFine" : "black";
      const q = scr(x, y, h);
      if (p !== pen) { if (pen) { if (p) seg.push(q); add(pen, seg); } seg = []; pen = p; }
      if (p) seg.push(q);
    }
    if (pen) add(pen, seg);
  }
}
// hatching: short strokes that run straight downhill, only on shaded ground
let hatch = "", chalk = "";
for (let j = 0; j < 150; j++) for (let i = 0; i < 150; i++) {
  let x = ((i + rand()) / 150) * 2 - 1, y = ((j + rand()) / 150) * 2 - 1, z = height(x, y);
  const [a, b] = slope(x, y), m = Math.hypot(a, b); if (z < 0.034) continue;
  const s = shadowed(x, y, z) ? -1 : lit(x, y);
  const dark = s < 0.4, bright = s > 0.9 && m > 0.35;
  if (!dark && !bright) continue;
  if (dark && rand() > (s < 0.2 ? 0.95 : 0.5)) continue;
  if (bright && rand() > 0.35) continue;
  if (!visible(x, y, z + 0.003)) continue;
  const p = [scr(x, y, z)], len = dark ? 5 : 4;
  for (let k = 0; k < len; k++) { const [u, v] = slope(x, y), q = Math.hypot(u, v) || 1; const w = m < 0.12 ? [0.7, 0.7] : [-u / q, -v / q]; x += w[0] * 0.009; y += w[1] * 0.009; if (Math.abs(x) > 1 || Math.abs(y) > 1) break; z = height(x, y); p.push(scr(x, y, z)); }
  if (p.length < 3) continue;
  const c = p[p.length >> 1], e = p[p.length - 1], t = `M${f(p[0][0])} ${f(p[0][1])}q${f(c[0] - p[0][0])} ${f(c[1] - p[0][1])} ${f(e[0] - p[0][0])} ${f(e[1] - p[0][1])}`;
  if (dark) hatch += t; else chalk += t;
}
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Two-Pen Volcano</title>
<defs>
<radialGradient id="pg" cx="0.35" cy="0.3" r="0.95"><stop offset="0" stop-color="#cda679"/><stop offset="1" stop-color="#a87f55"/></radialGradient>
<filter id="fib" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves="3" seed="6"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.17  0 0 0 0 0.07  0 0 0 -1.5 0.85"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#pg)"/><rect width="${W}" height="${H}" filter="url(#fib)" opacity="0.35"/>`);
// the cut sides of the block: front-left (y = 1) lit, front-right (x = 1) in shade
const BASE = -0.17, side = (fn) => Array.from({ length: 121 }, (_, i) => fn((i / 120) * 2 - 1));
const faceL = side((t) => [t, 1]), faceR = side((t) => [1, -t]);
const outline = (face) => face.map(([x, y]) => scr(x, y, height(x, y)));
const poly = (p) => p.map((q, i) => (i ? "L" : "M") + f(q[0]) + " " + f(q[1])).join("");
for (const [face, col, o] of [[faceL, "#d8b68b", 0.5], [faceR, "#3a2718", 0.35]]) {
  const top = outline(face), bot = [face[120], face[0]].map(([x, y]) => scr(x, y, BASE));
  push(`<path d="${poly(top)}L${f(bot[0][0])} ${f(bot[0][1])}L${f(bot[1][0])} ${f(bot[1][1])}Z" fill="${col}" opacity="${o}"/>`);
}
let strata = "", strataR = "";
for (let k = 1; k < 13; k++) for (const [face, id] of [[faceL, 0], [faceR, 1]]) {
  let seg = [];
  const flush = () => { if (seg.length > 1) { if (id) strataR += poly(seg); else strata += poly(seg); } seg = []; };
  face.forEach(([x, y]) => { const u = id ? 1 + (1 - y) : x, z = BASE + 0.022 * k + 0.05 * Math.sin(u * 1.7 + 0.6) + 0.018 * (fbm(u * 2 + 40, 3 + k * 0.05) - 0.5); if (z < height(x, y) - 0.008 && z > BASE + 0.004) seg.push(scr(x, y, z)); else flush(); }); flush();
}
let vert = "";
for (let i = 0; i < 230; i++) { const y = 1 - (i / 230) * 2, t = height(1, y), a = scr(1, y, t - 0.004), b = scr(1, y, Math.max(BASE, t - r(0.12, 0.42))); vert += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }
push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${strata}" stroke="#1d1712" stroke-width="0.9"/><path d="${strataR}" stroke="#1d1712" stroke-width="1.1"/><path d="${vert}" stroke="#1d1712" stroke-width="0.9"/>`);
const edge = (p, w) => push(`<path d="${poly(p)}" stroke="#1d1712" stroke-width="${w}"/>`);
edge(outline(faceL), 2.2); edge(outline(faceR), 2.2);
edge([scr(-1, 1, height(-1, 1)), scr(-1, 1, BASE), scr(1, 1, BASE), scr(1, -1, BASE), scr(1, -1, height(1, -1))], 2.4); edge([scr(1, 1, height(1, 1)), scr(1, 1, BASE)], 2);
for (const back of [side((t) => [t, -1]), side((t) => [-1, t])]) { let seg = []; for (const [x, y] of back) { if (visible(x, y, height(x, y) + 0.004)) seg.push(scr(x, y, height(x, y))); else { if (seg.length > 1) edge(seg, 1.4); seg = []; } } if (seg.length > 1) edge(seg, 1.4); }
push(`<path d="${hatch}" stroke="#1d1712" stroke-width="0.85"/><path d="${chalk}" stroke="#fffaf0" stroke-width="0.8" opacity="0.9"/>
<path d="${pens.mid}" stroke="#4a3420" stroke-width="0.8" opacity="0.85"/>
<path d="${pens.blackFine}" stroke="#1d1712" stroke-width="1"/><path d="${pens.black}" stroke="#1d1712" stroke-width="1.7"/>
<path d="${pens.whiteFine}" stroke="#fffaf0" stroke-width="1.25"/><path d="${pens.white}" stroke="#fffaf0" stroke-width="2.3"/></g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1d1712" opacity="0.4">thira-gallery · 148</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
