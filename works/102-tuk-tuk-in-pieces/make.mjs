// 102 — Tuk-Tuk in Pieces
// An exploded technical drawing: the three-wheeler is modelled in metres as extruded profiles, tubes and
// discs, projected with one parallel projection, then its parts are pulled apart along the car's own axes.
// The small assembled view uses the very same parts with no offsets.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10204;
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
const TAU = Math.PI * 2;
const INK = "#15264d", GROUND = "#f0b23c";

const out = [];
const push = (s) => out.push(s);

// ---- Projection: x = forward (down-left), y = towards us (down-right), z = up. Units are metres. ----
let V = { cx: 0, cy: 0, s: 1 }, O = [0, 0, 0];
const pr = (x, y, z) => { x += O[0]; y += O[1]; z += O[2]; return [V.cx + V.s * (-0.9 * x + 0.5 * y), V.cy + V.s * (0.32 * x + 0.3 * y - z)]; };
const VIEW = [1, 1.8, 0.86], LIGHT = [0.36, 0.5, 0.79];
const P = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts) => "M" + pts.map((p) => P(pr(...p))).join("L") + "Z";
const lw = (w) => f(w * V.s / 150);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const shade = (c, n) => { const L = Math.hypot(...n) || 1, d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / L; return d > 0.5 ? mix(c, "#fffbe8", (d - 0.5) * 0.75) : mix(c, INK, Math.min(0.62, (0.5 - d) * 0.75)); };
// profile helper: numbers are points, 6-tuples are cubic curves
function prof(...seg) {
  const p = [];
  for (const s of seg) {
    if (s.length === 2) { p.push(s); continue; }
    const a = p[p.length - 1];
    for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; p.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * s[k] + 3 * u * t * t * s[k + 2] + t * t * t * s[k + 4])); }
  }
  return p;
}
const circ = (cx, cz, R, n = 40) => Array.from({ length: n }, (_, i) => [cx + R * Math.cos((i / n) * TAU), cz + R * Math.sin((i / n) * TAU)]);
const MAP = { x: (u, v, w) => [w, u, v], y: (u, v, w) => [u, w, v], z: (u, v, w) => [u, v, w] };
const DOT = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// extrude a profile along an axis from a to b; near cap always faces us
function prism(axis, pts, a, b, color, o = {}) {
  const m = MAP[axis], n = pts.length;
  let area = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
  const sg = area > 0 ? 1 : -1, face = [];
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], nn = m(sg * (q[1] - p[1]), -sg * (q[0] - p[0]), 0); face.push({ p, q, nn, vis: DOT(nn, VIEW) > 1e-6 }); }
  let run = null; const flush = () => { if (run) { push(`<path d="${run.d}" fill="${run.c}" stroke="${run.c}" stroke-width=".7"/>`); run = null; } };
  for (const F of face) if (F.vis) { const c = shade(o.side || color, F.nn), d = poly([m(...F.p, a), m(...F.q, a), m(...F.q, b), m(...F.p, b)]); if (run && run.c === c) run.d += d; else { flush(); run = { c, d }; } }
  flush();
  let ln = "";
  for (let i = 0; i < n; i++) {
    const F = face[i], G = face[(i + n - 1) % n];
    const L = Math.hypot(...F.nn) * Math.hypot(...G.nn) || 1, sharp = DOT(F.nn, G.nn) / L < 0.86;
    if ((F.vis || G.vis) && (sharp || F.vis !== G.vis)) ln += `M${P(pr(...m(...F.p, a)))}L${P(pr(...m(...F.p, b)))}`;
    if (F.vis) ln += `M${P(pr(...m(...F.p, a)))}L${P(pr(...m(...F.q, a)))}`;
  }
  push(`<path d="${ln}" stroke="${INK}" stroke-width="${lw(o.lw || 1.5)}" fill="none" stroke-linecap="round"/>`);
  if (!o.nocap) push(`<path d="${poly(pts.map((p) => m(...p, b)))}" fill="${o.cap || shade(color, m(0, 0, 1))}" stroke="${INK}" stroke-width="${lw(o.lw || 1.5)}" stroke-linejoin="round"/>`);
}
const flat = (pts, fill, w = 1.5, extra = "") => push(`<path d="${poly(pts)}" fill="${fill}" stroke="${w ? INK : "none"}" stroke-width="${lw(w || 1)}" stroke-linejoin="round" ${extra}/>`);
const path = (pts) => "M" + pts.map((p) => P(pr(...p))).join("L");
const wire = (pts, w = 1.4, c = INK, extra = "") => push(`<path d="${path(pts)}" fill="none" stroke="${c}" stroke-width="${lw(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
const tube = (pts, w, c) => { wire(pts, w + 3, INK); wire(pts, w, mix(c, INK, 0.16)); push(`<g transform="translate(${lw(-w * 0.16)} ${lw(-w * 0.2)})">`); wire(pts, w * 0.42, mix(c, "#ffffff", 0.55)); push(`</g>`); };
const text = (s, o, u, v, size, fill, extra = "") => { // text lying in a plane: o origin, u reading direction, v up direction (both unit, metres)
  const p = pr(...o), a = pr(o[0] + u[0], o[1] + u[1], o[2] + u[2]), b = pr(o[0] - v[0], o[1] - v[1], o[2] - v[2]), k = size / 100;
  push(`<text transform="matrix(${[a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1]].map((q) => Math.round(q * k * 1000) / 1000).join(" ")} ${f(p[0])} ${f(p[1])})" font-size="100" text-anchor="middle" font-weight="700" fill="${fill}" font-family="Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif" ${extra}>${s}</text>`);
};

// ---- Parts ----
const BLUE = "#2463b4", RED = "#d23b2f", CREAM = "#f7ecd2", STEEL = "#aebdc9", DARK = "#3a4560", GREEN = "#2f8a78";
function wheel(x, z, y0, y1, R = 0.25) {
  prism("y", circ(x, z, R), y0, y1, DARK, { cap: "#2c3550" });
  const g = (q, c, w = 1.2) => flat(circ(x, z, q).map((p) => [p[0], y1, p[1]]), c, w);
  let d = ""; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, c = Math.cos(a), s = Math.sin(a); d += path([[x + c * R * 0.86, y1, z + s * R * 0.86], [x + c * R * 0.98, y1, z + s * R * 0.98]]); }
  push(`<path d="${d}" stroke="#7f8bab" stroke-width="${lw(1.6)}"/>`);
  g(R * 0.7, "#fbf4e0"); g(R * 0.6, "#8fa0b0"); g(R * 0.52, STEEL);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; flat(circ(x + Math.cos(a) * R * 0.34, z + Math.sin(a) * R * 0.34, R * 0.09, 14).map((p) => [p[0], y1, p[1]]), INK, 0); }
  prism("y", circ(x, z, R * 0.17, 20), y1, y1 + 0.035, RED, { lw: 1.1 });
}
const parts = {
  axleFar() { wheel(0.45, 0.25, 0.04, 0.17); },
  axle() {
    tube([[0.45, 0.17, 0.25], [0.45, 1.13, 0.25]], 9, STEEL);
    prism("y", circ(0.45, 0.25, 0.105, 28), 0.54, 0.74, "#7f8fa3"); flat(circ(0.45, 0.25, 0.06, 20).map((p) => [p[0], 0.74, p[1]]), STEEL, 1.1);
    for (const y of [0.32, 1.0]) for (const k of [0, 0.032, 0.064]) wire([-0.3, -0.15, 0, 0.15, 0.3].map((q) => [0.45 + q * (1 - k * 6), y, 0.35 - k + 1.0 * q * q]), 2.6, k === 0.032 ? "#7f8fb5" : INK);
  },
  axleNear() { wheel(0.45, 0.25, 1.13, 1.26); },
  chassis() {
    const rail = (y) => prism("y", [[0.05, 0.3], [0.05, 0.37], [2.2, 0.37], [2.5, 0.62], [2.56, 0.56], [2.25, 0.3]], y, y + 0.07, GREEN);
    rail(0.3);
    for (const x of [0.12, 0.62, 1.1, 1.58, 2.06]) prism("z", [[x, 0.37], [x + 0.08, 0.37], [x + 0.08, 0.96], [x, 0.96]], 0.31, 0.36, GREEN);
    rail(0.96);
    for (const x of [0.3, 0.9, 1.4, 1.9]) flat(circ(x, 0.335, 0.016, 12).map((p) => [p[0], 1.03, p[1]]), INK, 0);
    prism("z", circ(2.5, 0.665, 0.055, 24), 0.5, 0.72, "#52a894");
    tube([[2.47, 0.37, 0.58], [2.5, 0.62, 0.58]], 5, GREEN); tube([[2.47, 0.98, 0.58], [2.5, 0.71, 0.58]], 5, GREEN);
  },
  tank() {
    prism("y", circ(0.24, 0.47, 0.135, 32), 0.28, 1.0, "#e0683a");
    for (const y of [0.42, 0.84]) { const c = circ(0.24, 0.47, 0.139, 32).filter((p) => (p[0] - 0.24) + 0.86 * (p[1] - 0.47) > -0.03).sort((a, b) => a[1] - b[1]); wire(c.map((p) => [p[0], y, p[1]]), 5, INK); }
    flat(circ(0.24, 0.47, 0.05, 20).map((p) => [p[0], 1.0, p[1]]), STEEL, 1.1);
    prism("y", circ(0.24, 0.47, 0.022, 14), 1.0, 1.06, "#f4d36a", { lw: 1 });
  },
  engine() {
    prism("y", prof([1.08, 0.36], [1.08, 0.58], [1.6, 0.58], [1.64, 0.36]), 0.42, 0.86, "#8fa0b3");
    prism("y", circ(1.62, 0.46, 0.13, 30), 0.5, 0.8, "#a9b8c6");
    for (let i = 0; i < 6; i++) prism("z", [[1.14, 0.46], [1.52, 0.46], [1.52, 0.8], [1.14, 0.8]], 0.58 + i * 0.038, 0.6 + i * 0.038, i % 2 ? "#c9d3da" : "#b3c0cb", { lw: 1 });
    prism("z", [[1.17, 0.49], [1.49, 0.49], [1.49, 0.77], [1.17, 0.77]], 0.8, 0.88, RED);
    for (const x of [1.25, 1.4]) prism("z", circ(x, 0.63, 0.03, 14), 0.88, 0.94, CREAM, { lw: 1 });
    flat(circ(1.23, 0.47, 0.095, 28).map((p) => [p[0], 0.87, p[1]]), DARK); flat(circ(1.23, 0.47, 0.05, 20).map((p) => [p[0], 0.87, p[1]]), CREAM, 1.1);
    flat(circ(1.48, 0.48, 0.06, 24).map((p) => [p[0], 0.87, p[1]]), DARK); flat(circ(1.48, 0.48, 0.025, 14).map((p) => [p[0], 0.87, p[1]]), CREAM, 1);
    wire([[1.23, 0.88, 0.565], [1.48, 0.88, 0.54]], 3, INK); wire([[1.23, 0.88, 0.375], [1.48, 0.88, 0.42]], 3, INK);
    tube([[1.1, 0.8, 0.66], [0.98, 0.86, 0.6], [0.92, 0.9, 0.42]], 7, "#c9d3da");
    prism("x", circ(0.92, 0.42, 0.06, 22), 0.5, 0.92, "#c9d3da");
  },
  bodyFar() {
    prism("z", [[0, 0.02], [1.9, 0.02], [1.9, 1.28], [0, 1.28]], 0.33, 0.37, "#6d8fb8");
    for (let y = 0.2; y < 1.2; y += 0.12) wire([[1.2, y, 0.372], [1.86, y, 0.372]], 1.6, "#33537f");
    prism("x", [[0.02, 0.34], [1.28, 0.34], [1.28, 0.95], [0.02, 0.95]], -0.02, 0.03, BLUE);
    prism("y", SIDE, 0.0, 0.05, BLUE);
  },
  bodyNear() {
    prism("y", SIDE, 1.24, 1.3, BLUE);
    const y = 1.3, on = (a) => a.map((p) => [p[0], y, p[1]]);
    flat(on(prof([0.0, 0.76], [0.0, 0.85], [0.56, 0.86], [0.75, 0.85, 0.82, 0.55, 1.06, 0.5], [1.9, 0.44], [1.9, 0.395], [1.05, 0.44], [0.74, 0.49, 0.7, 0.76, 0.54, 0.77])), CREAM, 1);
    flat(on(prof([0.0, 0.7], [0.0, 0.735], [0.5, 0.74], [0.6, 0.735, 0.66, 0.6, 0.76, 0.5], [0.72, 0.48], [0.62, 0.62, 0.57, 0.7, 0.49, 0.705])), RED, 0.8);
    wire(on(prof([0.13, 0.31], [0.13, 0.68, 0.77, 0.68, 0.77, 0.31])), 4.5, CREAM); wire(on(prof([0.13, 0.31], [0.13, 0.68, 0.77, 0.68, 0.77, 0.31])), 1, INK);
    tube([[0.02, 1.27, 0.97], [0.5, 1.27, 1.0], [0.62, 1.27, 0.96]], 5, STEEL);
  },
  rearSeat() {
    prism("y", prof([0.14, 0.56], [0.08, 1.06], [0.08, 1.14, 0.2, 1.15, 0.22, 1.08], [0.32, 0.58]), 0.12, 1.16, RED);
    for (const y of [0.38, 0.64, 0.9]) wire([[0.225, y, 1.07], [0.325, y, 0.6]], 1.5, "#7d1c1c");
    prism("y", prof([0.22, 0.44], [0.22, 0.6], [0.72, 0.6], [0.82, 0.6, 0.82, 0.44, 0.74, 0.44]), 0.12, 1.16, RED);
    for (const y of [0.38, 0.64, 0.9]) wire([[0.32, y, 0.603], [0.74, y, 0.6], [0.79, y, 0.54]], 1.5, "#7d1c1c");
    wire([[0.76, 0.12, 0.6], [0.76, 1.16, 0.6]], 2, CREAM);
  },
  driverSeat() {
    prism("y", prof([1.12, 0.6], [1.06, 0.95], [1.06, 1.0, 1.15, 1.02, 1.17, 0.96], [1.25, 0.62]), 0.38, 0.92, RED);
    wire([[1.18, 0.65, 0.95], [1.255, 0.65, 0.64]], 1.4, "#7d1c1c");
    prism("y", prof([1.14, 0.52], [1.14, 0.63], [1.52, 0.63], [1.6, 0.63, 1.6, 0.52, 1.54, 0.52]), 0.38, 0.92, RED);
    wire([[1.22, 0.65, 0.632], [1.52, 0.65, 0.632]], 1.4, "#7d1c1c"); wire([[1.55, 0.38, 0.625], [1.55, 0.92, 0.625]], 1.8, CREAM);
  },
  fork() {
    tube([[2.36, 0.65, 1.06], [2.5, 0.65, 0.62]], 7, STEEL);
    wheel(2.6, 0.25, 0.58, 0.71);
    prism("y", prof([2.27, 0.3], [2.27, 0.62, 2.72, 0.7, 2.92, 0.36], [2.9, 0.34], [2.7, 0.65, 2.3, 0.56, 2.3, 0.3]), 0.55, 0.74, BLUE);
    prism("y", [[2.44, 0.6], [2.56, 0.6], [2.56, 0.67], [2.44, 0.67]], 0.5, 0.82, STEEL);
    tube([[2.5, 0.79, 0.62], [2.6, 0.79, 0.25]], 6.5, STEEL);
    const z = []; for (let i = 0; i <= 12; i++) z.push([2.515 + i * 0.0045 + (i % 2 ? 0.035 : -0.035), 0.81, 0.58 - i * 0.017]); wire(z, 3.2, RED);
    prism("y", circ(2.6, 0.25, 0.03, 14), 0.78, 0.83, CREAM, { lw: 1 });
  },
  cowl() {
    prism("y", prof([1.92, 0.3], [1.9, 0.98], [2.4, 0.99], [2.62, 0.98, 2.76, 0.86, 2.78, 0.62], [2.79, 0.42], [2.6, 0.48], [2.38, 0.5, 2.3, 0.4, 2.26, 0.3]), 0.12, 1.18, BLUE);
    const y = 1.18, on = (a) => a.map((p) => [p[0], y, p[1]]);
    flat(on(prof([1.915, 0.5], [1.912, 0.62], [2.3, 0.64], [2.55, 0.66, 2.65, 0.6, 2.786, 0.56], [2.79, 0.47], [2.6, 0.55, 2.45, 0.56, 2.26, 0.52])), CREAM, 1);
    flat([[2.783, 0.12, 0.5], [2.783, 1.18, 0.5], [2.782, 1.18, 0.58], [2.782, 0.12, 0.58]], CREAM, 1);
    for (const q of [0.28, 1.02]) { prism("x", circ(q, 0.7, 0.045, 20), 2.77, 2.81, "#f59a2e", { lw: 1.1 }); }
    prism("x", circ(0.65, 0.68, 0.125, 34), 2.74, 2.85, STEEL); flat(circ(0.65, 0.68, 0.1, 30).map((p) => [2.85, ...p]), "#fff6c9", 1.2);
    flat(circ(0.65, 0.68, 0.055, 22).map((p) => [2.85, ...p]), "#ffffff", 0);
    for (const k of [0, 1, 2]) wire([[2.55, 0.42 + k * 0.23 - 0.06, 0.955], [2.55, 0.42 + k * 0.23 + 0.06, 0.955]], 3, INK);
    flat([[2.795, 0.44, 0.44], [2.795, 0.86, 0.44], [2.795, 0.86, 0.535], [2.795, 0.44, 0.535]], CREAM, 1.2);
    text("๑๐๒", [2.796, 0.65, 0.457], [0, 1, 0], [0, 0, 1], 0.075, INK);
  },
  bars() {
    tube([[2.32, 0.3, 1.2], [2.34, 0.45, 1.13], [2.36, 0.65, 1.08], [2.34, 0.85, 1.13], [2.32, 1.0, 1.2]], 6, STEEL);
    tube([[2.32, 0.21, 1.2], [2.32, 0.32, 1.2]], 11, DARK); tube([[2.32, 0.98, 1.2], [2.32, 1.1, 1.2]], 11, DARK);
    prism("x", circ(0.65, 1.15, 0.075, 26), 2.3, 2.36, DARK); flat(circ(0.65, 1.15, 0.055, 22).map((p) => [2.36, ...p]), "#5b6888", 1);
  },
  screen() {
    const a = (y, t) => [2.42 - 0.26 * t, y, 1.0 + 0.72 * t];
    flat([a(0.14, 0), a(1.16, 0), a(1.16, 1), a(0.14, 1)], "#bfe6ea", 0, 'opacity=".62"');
    flat([a(0.3, 0), a(0.5, 0), a(0.86, 1), a(0.66, 1)], "#ffffff", 0, 'opacity=".6"'); flat([a(0.58, 0), a(0.64, 0), a(1.0, 1), a(0.94, 1)], "#ffffff", 0, 'opacity=".6"');
    tube([a(0.14, 0), a(1.16, 0), a(1.16, 1), a(0.14, 1), a(0.14, 0), a(1.16, 0)], 6, CREAM);
    wire([a(0.62, 0.02), a(0.86, 0.42)], 2.6); wire([a(0.74, 0.2), a(0.98, 0.62)], 3.4);
  },
  frame() {
    const z0 = 0.98, z1 = 1.72, C = CREAM;
    for (const y of [0.05]) { tube([[0.05, y, z0], [0.05, y, z1]], 6, C); tube([[1.12, y, 0.46], [1.12, y, z1]], 6, C); }
    tube([[0.05, 0.05, z1], [2.2, 0.05, z1]], 6, C);
    for (const x of [0.05, 0.6, 1.12, 1.66, 2.2]) tube([[x, 0.05, z1], [x, 0.65, z1 + 0.1], [x, 1.25, z1]], 5, C);
    tube([[0.05, 0.65, z1 + 0.1], [2.2, 0.65, z1 + 0.1]], 5, C);
    tube([[1.12, 0.05, 1.0], [1.12, 1.25, 1.0]], 5, C);
    tube([[0.05, 1.25, z0], [0.05, 1.25, z1]], 6, C); tube([[1.12, 1.25, 0.46], [1.12, 1.25, z1]], 6, C);
    tube([[0.05, 1.25, z1], [2.2, 1.25, z1]], 6, C);
  },
  roof() {
    const top = prof([0, 1.74], [0.06, 1.87, 0.4, 1.93, 0.65, 1.93], [0.9, 1.93, 1.24, 1.87, 1.3, 1.74]);
    prism("x", top, -0.08, 2.4, RED);
    const at = (i) => top[i];
    for (const i of [2, 5, 8, 11, 14]) wire([[-0.08, ...at(i)], [2.4, ...at(i)]], 1.5, "#7d1c1c");
    for (const x of [0.55, 1.18, 1.8]) wire(top.map((p) => [x, ...p]), 5, CREAM);
    const sc = [[-0.08, 1.31, 1.75]]; for (let i = 0; i < 16; i++) for (let k = 1; k <= 6; k++) { const t = k / 6; sc.push([-0.08 + ((i + t) / 16) * 2.48, 1.31, 1.655 - Math.sin(t * Math.PI) * 0.05]); }
    sc.push([2.4, 1.31, 1.75]); flat(sc, CREAM, 1.3); wire([[-0.08, 1.31, 1.69], [2.4, 1.31, 1.69]], 3, BLUE);
    flat([[2.42, 0.2, 1.7], [2.42, 1.1, 1.7], [2.42, 1.1, 1.92], [2.42, 0.2, 1.92]], BLUE, 1.6);
    text("ตุ๊กตุ๊ก", [2.425, 0.65, 1.755], [0, 1, 0], [0, 0, 1], 0.15, "#fff3c4");
  },
};
const SIDE = prof([0, 0.31], [-0.02, 0.96], [0.5, 0.98], [0.78, 0.98, 0.82, 0.62, 1.08, 0.58], [1.9, 0.5], [1.9, 0.3], [0.77, 0.3], [0.77, 0.68, 0.13, 0.68, 0.13, 0.3]);
const draw = (name, dx = 0, dy = 0, dz = 0) => { O = [dx, dy, dz]; push(`<g>`); parts[name](); push(`</g>`); O = [0, 0, 0]; };

// ---- Sheet ----
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Tuk-Tuk in Pieces</title>
<defs>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="560" cy="330" r="820"><stop offset="0" stop-color="#f9c95e"/><stop offset="1" stop-color="#e59d28"/></radialGradient>
  <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#b8741a" stroke-width=".8" opacity=".32"/></pattern>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0 0.05  0 0 0 0.2 0"/></filter>
  <filter id="blur"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#grid)"/>`);

V = { cx: 742, cy: 474, s: 140 };
// centre lines along which the parts slide
const axis = (a, b) => push(`<path d="M${P(pr(...a))}L${P(pr(...b))}" stroke="${INK}" stroke-width="1.3" stroke-dasharray="14 4 2 4" opacity=".75"/>`);
axis([0.05, 1.25, 2.7], [0.05, 1.25, 0.1]); axis([2.2, 1.25, 3.0], [2.2, 1.25, 1.9]); axis([0.05, 0.05, 3.0], [0.05, 0.05, 0.9]);
axis([1.9, 0.65, 0.65], [4.1, 0.65, 0.65]); axis([0.45, 0.6, 0.2], [0.45, 0.6, -1.0]);

draw("axleFar", -0.25, -0.25, -1.32); draw("axle", -0.25, 0, -1.32); draw("axleNear", -0.25, 0.42, -1.32);
draw("chassis", 0, 0, -0.8);
draw("tank", -1.45, 0.1, -0.35);
draw("bodyFar"); draw("bodyNear");
draw("engine", -1.05, 1.75, -0.36);
draw("rearSeat", 0, 0, 0.46); draw("driverSeat", 0.35, 0, 0.42);
draw("frame", 0, 0, 0.9);
draw("roof", 0, 0, 1.24);
draw("fork", 1.12, 0, -0.78);
draw("cowl", 1.12, 0, 0.04);
draw("bars", 0.98, 0, 0.36);
draw("screen", 1.5, 0, 0.94);
// Labels: a dot on the part, a leader, a numbered tag in Thai
const TH = "Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif";
const num = (n) => String(n).replace(/\d/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[d]);
const TAGS = [ // [point on the part, tag x, tag y, name, side of the text]
  [[2.0, 0.4, 3.08], 398, 60, "หลังคาผ้าใบ", -1],
  [[2.2, 0.2, 2.66], 398, 172, "โครงหลังคา", -1],
  [[3.72, 0.45, 2.55], 228, 214, "กระจกบังลม", -1],
  [[3.34, 0.65, 1.42], 228, 420, "แฮนด์บังคับเลี้ยว", -1],
  [[3.86, 0.2, 0.8], 228, 492, "หน้ากากและไฟหน้า", -1],
  [[3.64, 0.6, -0.12], 228, 660, "ล้อหน้าและโช้กอัป", -1],
  [[1.62, 0.6, 1.4], 506, 318, "เบาะคนขับ", -1],
  [[0.1, 1.1, 1.55], 906, 300, "เบาะผู้โดยสาร", 1],
  [[0.03, 1.3, 0.9], 906, 356, "ตัวถัง", 1],
  [[-1.3, 1.0, 0.24], 1000, 408, "ถังแก๊ส", 1],
  [[0.24, 2.5, 0.5], 1000, 496, "เครื่องยนต์", 1],
  [[1.7, 1.03, -0.47], 612, 734, "โครงแชสซี", 1],
  [[0.05, 1.68, -1.0], 985, 690, "เพลาและล้อหลัง", 1],
];
const tag = (n, a, x, y, s, side) => {
  const e = x - side * 0, tx = x + side * 34;
  push(`<path d="M${P(a)}L${f(e + side * -0)} ${y}" stroke="${INK}" stroke-width="1.3" fill="none"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="3.6" fill="${INK}"/><circle cx="${x + side * 14}" cy="${y}" r="14" fill="${INK}"/><text x="${x + side * 14}" y="${y + 5.500}" text-anchor="middle" font-family="${TH}" font-size="16" font-weight="700" fill="#ffe3a0">${num(n)}</text><text x="${tx + side * 3}" y="${y + 6}" text-anchor="${side < 0 ? "end" : "start"}" font-family="${TH}" font-size="18" font-weight="600" fill="${INK}">${s}</text>`);
};
TAGS.forEach(([p, x, y, s, side], i) => tag(i + 1, pr(...p), x, y, s, side));
push(`<text x="40" y="78" font-family="${TH}" font-size="50" font-weight="800" fill="${INK}">รถตุ๊กตุ๊ก</text><path d="M42 100H214" stroke="${INK}" stroke-width="4"/><text x="42" y="130" font-family="${TH}" font-size="19" font-weight="600" fill="${INK}">ภาพแยกชิ้นส่วน</text>`);

// ---- The same parts, put back together ----
V = { cx: 1088, cy: 178, s: 70 };
push(`<path d="${poly([[-0.1, 0.1, 0], [2.95, 0.3, 0], [2.95, 1.3, 0], [-0.1, 1.75, 0]])}" fill="#8a4f0e" opacity=".5" filter="url(#blur)"/>`);
for (const p of ["axleFar", "axle", "chassis", "tank", "engine", "bodyFar", "rearSeat", "driverSeat", "bars", "fork", "cowl", "bodyNear", "axleNear", "frame", "screen", "roof"]) draw(p);

push(`<rect width="${W}" height="${H}" filter="url(#grain)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.5">thira-gallery · 102</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
