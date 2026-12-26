// 151 — Queen of the Night
// A night jungle in flat layers around one night-blooming cereus. All leaf fills are gradients in
// page space centred on the flower, so light falls off the same way across every layer.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15101;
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
const lerp = (a, b, t) => a + (b - a) * t;
// Scale, rotate (degrees) and move a list of points
const place = (pts, x, y, s = 1, deg = 0) => {
  const c = Math.cos(deg * Math.PI / 180) * s, n = Math.sin(deg * Math.PI / 180) * s;
  return pts.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c]);
};
// Straight-segment path through points
const line = (pts, close = false) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + (close ? "Z" : "");
// Smooth path through points (Catmull-Rom turned into cubic beziers)
const curve = (pts, close = false) => {
  const n = pts.length, at = (i) => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (close ? "Z" : "");
};
// Sample a smooth open curve through points at t in 0..1
const spline = (pts, t) => {
  const n = pts.length - 1, u = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(u), k = u - i;
  const at = (j) => pts[Math.max(0, Math.min(n, j))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3));
};

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Queen of the Night</title>`);

const FX = 690, FY = 372; // the flower, and the only light
// One radial gradient per material: [near, mid, far] colours
const grads = {
  bg: ["#2f8a76", "#0f4a47", "#04161b", 620],
  far1: ["#3f9c80", "#14524c", "#061d22", 560], far2: ["#2f8470", "#104641", "#05181d", 560],
  mid1: ["#7cc27c", "#1b6a52", "#07262a", 520], mid2: ["#4f9f68", "#14523f", "#051c20", 520],
  near1: ["#d3e58c", "#2f8a56", "#083030", 480], near2: ["#8cc56b", "#1d6a48", "#062427", 480],
  heart1: ["#f0c987", "#8a5a5c", "#2a2536", 470], heart2: ["#cf8f73", "#6a4152", "#1e1c2c", 470],
  heartv: ["#ffe3b0", "#d58d78", "#4a3145", 470], vein: ["#fbf7c6", "#7fc48a", "#17504a", 440],
  fg1: ["#0c3a38", "#062328", "#020c10", 700], fg2: ["#082b2c", "#041a1f", "#01080b", 700], fgv: ["#2c7a63", "#17504a", "#0c3436", 760],
};
push("<defs>");
for (const [id, [a, b, c, rad]] of Object.entries(grads))
  push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${FX}" cy="${FY}" r="${rad}"><stop offset="0.12" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`);
push(`<radialGradient id="halo"><stop offset="0" stop-color="#fff6cf" stop-opacity="0.75"/><stop offset="0.35" stop-color="#f4e7a4" stop-opacity="0.28"/><stop offset="1" stop-color="#cfe89a" stop-opacity="0"/></radialGradient>
<radialGradient id="petal" gradientUnits="userSpaceOnUse" cx="${FX}" cy="${FY}" r="190"><stop offset="0" stop-color="#ffe98f"/><stop offset="0.3" stop-color="#fffbe6"/><stop offset="0.7" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6f2"/></radialGradient>
<radialGradient id="petalB" gradientUnits="userSpaceOnUse" cx="${FX}" cy="${FY}" r="190"><stop offset="0" stop-color="#e9c65e"/><stop offset="0.4" stop-color="#f3e6c0"/><stop offset="1" stop-color="#c9d2e6"/></radialGradient>
<radialGradient id="sepal" gradientUnits="userSpaceOnUse" cx="${FX}" cy="${FY}" r="250"><stop offset="0.3" stop-color="#f6c39a"/><stop offset="0.75" stop-color="#e58a78"/><stop offset="1" stop-color="#a64b5c"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

const shadow = (d) => push(`<path d="${d}" fill="none" stroke="#010b0e" stroke-width="16" stroke-opacity="0.16"/><path d="${d}" fill="none" stroke="#010b0e" stroke-width="7" stroke-opacity="0.22"/>`);
const stem = (pts, w, fill) => push(`<path d="${curve(pts)}" fill="none" stroke="url(#${fill})" stroke-width="${w}" stroke-linecap="round"/>`);

// Monstera: a heart outline whose side veins sweep out from the midrib. Working in (s, u) space,
// s along the leaf and u from midrib to edge, a slot between two veins is just a thin wedge.
function monstera(x, y, size, deg, { lit, dark, vein = "vein", n = 6, bend = 0.12, left = 0.9, right = 1, holes = true, sh = true }) {
  const edge = [[0, 0.02], [0.14, 0.2], [0.38, 0.25], [0.6, 0.08], [0.68, -0.2], [0.6, -0.5], [0.42, -0.78], [0.2, -0.98], [0, -1.14]];
  const at = (s, u, sx) => {
    const e = spline(edge, s), m = [0, -0.96 * Math.pow(s, 1.25)];
    const c = [lerp(m[0], e[0], 0.55), lerp(m[1], e[1], 0.55) - 0.1 * Math.sin(Math.PI * s)];
    const px = (1 - u) ** 2 * m[0] + 2 * u * (1 - u) * c[0] + u * u * e[0], py = (1 - u) ** 2 * m[1] + 2 * u * (1 - u) * c[1] + u * u * e[1];
    return [px * sx + bend * py * py * 1.0, py];
  };
  const T = (p) => place(p, x, y, size, deg);
  const halves = [], veins = [], outline = [];
  for (const [side, k] of [[-1, left], [1, right]]) {
    const sx = side * k, pts = [];
    const cuts = Array.from({ length: n - 1 }, (_, i) => 0.2 + (0.62 * i) / (n - 2) + r(-0.012, 0.012));
    const stops = [0.02, ...cuts, 1];
    for (let i = 0; i < n; i++) {
      const a = stops[i], b = stops[i + 1], g = 0.021;
      if (i) { const d = r(0.34, 0.5); pts.push(at(a - 0.002, d + 0.05, sx), at(a + 0.006, d, sx), at(a + 0.013, d + 0.08, sx), at(a + g * 0.8, 0.8, sx)); }
      const s0 = i ? a + g : a, s1 = i < n - 1 ? b - g : b;
      pts.push(at(s0, i ? 0.95 : 1, sx));
      for (const t of [0.25, 0.5, 0.75]) pts.push(at(lerp(s0, s1, t), 1, sx));
      pts.push(at(s1, i < n - 1 ? 0.95 : 1, sx));
      if (i < n - 1) pts.push(at(b - g * 0.8, 0.8, sx));
      const mid = (a + b) / 2;
      if (i < n - 1) veins.push(line(T([0, 0.25, 0.5, 0.75, 0.93].map((u) => at(mid, u, sx)))));
    }
    const rib = [0.8, 0.6, 0.4, 0.2, 0].map((s) => at(s, 0, sx));
    let d = curve(T([...pts, ...rib]), true);
    if (holes) for (let i = 1; i < n - 1; i++) {
      const s = stops[i], hu = r(0.17, 0.2), w = 0.014;
      d += curve(T([at(s - 0.004, hu - 0.05, sx), at(s + w, hu + 0.02, sx), at(s + 0.004, hu + 0.09, sx), at(s - w, hu + 0.02, sx)]), true);
    }
    halves.push(d);
    outline.push(...(side < 0 ? pts : pts.reverse()));
  }
  if (sh) shadow(curve(T(outline), true));
  push(`<path fill-rule="evenodd" d="${halves[0]}" fill="url(#${dark})"/><path fill-rule="evenodd" d="${halves[1]}" fill="url(#${lit})"/>`);
  if (vein) push(`<path d="${veins.join("")}" fill="none" stroke="url(#${vein})" stroke-width="${f(size / 190)}" opacity="0.65"/><path d="${curve(T([0, 0.25, 0.5, 0.75, 0.97].map((s) => at(s, 0, 1))))}" fill="none" stroke="url(#${vein})" stroke-width="${f(size / 75)}" stroke-linecap="round"/>`);
}

// Simple blade leaf: half-width profile along a bent midrib, with parallel side veins
function blade(x, y, len, wid, deg, { lit, dark, vein = null, bend = 0.15, heart = 0, nv = 9, sh = true, fat = 0.42, wl = 1 }) {
  const w = (t) => wid * Math.pow(Math.sin(Math.PI * Math.pow(t, fat * 1.35)), 0.85);
  const rib = (t) => [bend * len * t * t, -len * t];
  const side = (k, back) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, m = rib(t); return [m[0] + k * w(t), m[1] + (heart ? heart * wid * Math.sin(Math.PI * Math.min(1, t * 2.6 + 0.0)) * (t < 0.385 ? 1 : 0) : 0)]; });
  const T = (p) => place(p, x, y, 1, deg);
  const ribs = Array.from({ length: 9 }, (_, i) => rib(1 - i / 8));
  const L = side(-wl), R = side(1);
  if (sh) shadow(curve(T([...L, ...R.slice(0, -1).reverse()]), true));
  push(`<path d="${curve(T([...L, ...ribs]), true)}" fill="url(#${dark})"/><path d="${curve(T([...R, ...ribs]), true)}" fill="url(#${lit})"/>`);
  if (vein) {
    let d = "";
    for (let i = 1; i <= nv; i++) for (const k of [-wl, 1]) {
      const t = i / (nv + 1.5), a = rib(t), t2 = Math.min(0.99, t + 0.13), b = rib(t2);
      d += curve(T([a, [lerp(a[0], b[0], 0.4) + k * w(t2) * 0.5, lerp(a[1], b[1], 0.35)], [b[0] + k * w(t2) * 0.9, b[1]]]));
    }
    push(`<path d="${d}" fill="none" stroke="url(#${vein})" stroke-width="1.6" opacity="0.6"/><path d="${curve(T(ribs))}" fill="none" stroke="url(#${vein})" stroke-width="3.4" stroke-linecap="round"/>`);
  }
}

// Palm frond: leaflets either side of an arching rib, drooping toward the tip
function frond(x, y, len, deg, fill, { arc = 0.35, n = 22, leaf = 0.36, droop = 0.25, w = 7 } = {}) {
  const T = (p) => place(p, x, y, 1, deg);
  const rib = (t) => [arc * len * t * t, -len * t + 0.12 * len * t * t];
  let d = "";
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    const t = 0.16 + 0.82 * (i / (n - 1)), a = rib(t), L = len * leaf * Math.pow(Math.sin(Math.PI * (0.18 + 0.8 * t)), 0.7);
    const an = -Math.PI / 2 + Math.atan(2 * arc * t) + k * lerp(1.2, 0.35, t);
    const e = [a[0] + Math.cos(an) * L, a[1] + Math.sin(an) * L + droop * L], m = [a[0] + Math.cos(an) * L * 0.5, a[1] + Math.sin(an) * L * 0.5 - 0.02 * L];
    const nx = -Math.sin(an) * w, ny = Math.cos(an) * w;
    const q = T([a, [m[0] + nx, m[1] + ny], e, [m[0] - nx, m[1] - ny]]);
    d += `M${q[0].map(f)}Q${q[1].map(f)} ${q[2].map(f)}Q${q[3].map(f)} ${q[0].map(f)}Z`;
  }
  push(`<path d="${d}" fill="url(#${fill})"/><path d="${curve(T([0, 0.25, 0.5, 0.75, 1].map(rib)))}" fill="none" stroke="url(#${fill})" stroke-width="5"/>`);
}

// ---- back layer: trunks and palms, low contrast
for (const [x, w, k] of [[95, 34, 20], [310, 20, -14], [505, 14, 10], [930, 26, -18], [1100, 40, 12]])
  push(`<path d="M${x} -10Q${x + k} 400 ${x + k * 2.4} 810L${x + k * 2.4 + w * 1.5} 810Q${x + k + w} 400 ${x + w} -10Z" fill="url(#far2)"/>`);
frond(420, 470, 430, -20, "far2"); frond(960, 430, 430, 14, "far2", { arc: 0.4 }); frond(700, 330, 340, -4, "far1", { arc: -0.25 });
frond(210, 520, 420, -28, "far1", { arc: -0.3 }); frond(1080, 560, 420, 40, "far1", { arc: 0.3 }); frond(560, 330, 330, -48, "far1", { arc: -0.3 });
frond(860, 300, 340, 46, "far1", { arc: 0.35 });

// ---- middle layer: long blades and heart leaves
stem([[330, 820], [350, 640], [372, 470]], 8, "mid2");
blade(410, 640, 560, 88, -38, { lit: "mid1", dark: "mid2", vein: "vein", bend: -0.18, nv: 16 });
blade(1010, 650, 560, 84, 30, { lit: "mid1", dark: "mid2", vein: "vein", bend: 0.2, nv: 16 });
blade(880, 700, 520, 70, 8, { lit: "mid2", dark: "far2", vein: "far1", bend: 0.12, nv: 14 });
blade(520, 720, 480, 74, -14, { lit: "mid2", dark: "far2", vein: "far1", bend: -0.16, nv: 14 });
blade(230, 330, 330, 74, -62, { lit: "mid1", dark: "mid2", vein: "far1", bend: 0.2, nv: 10 });

// ---- near layer: the monsteras that catch the light
stem([[250, 830], [292, 700], [372, 566]], 9, "near2");
stem([[1120, 830], [1080, 640], [968, 500]], 9, "near2");
monstera(972, 505, 330, 52, { lit: "near2", dark: "near1", bend: -0.1, left: 1, right: 0.82 });
monstera(372, 566, 350, -46, { lit: "near1", dark: "near2", bend: 0.1 });
monstera(500, 190, 230, -30, { lit: "near1", dark: "near2", bend: 0.14, left: 0.7 });
stem([[500, 190], [560, 250], [600, 420]], 6, "near2");
monstera(905, 218, 215, 30, { lit: "near2", dark: "near1", bend: -0.12, right: 0.72 });
stem([[905, 218], [860, 300], [840, 480]], 6, "near2");

// red-backed heart leaves under the flower, for one warm echo
blade(560, 850, 300, 84, -26, { lit: "heart1", dark: "heart2", vein: "heartv", bend: -0.12, fat: 0.42, nv: 8 });
blade(860, 850, 290, 84, 24, { lit: "heart2", dark: "heart1", vein: "heartv", bend: 0.14, fat: 0.42, nv: 8 });
blade(640, 870, 260, 78, -8, { lit: "heart1", dark: "heart2", vein: "heartv", bend: -0.05, fat: 0.42, nv: 8 });
blade(778, 870, 250, 76, 9, { lit: "heart2", dark: "heart1", vein: "heartv", bend: 0.08, fat: 0.42, nv: 8 });

// ---- the flower
push(`<circle cx="${FX}" cy="${FY}" r="330" fill="url(#halo)"/>`);
push(`<path d="M700 420C742 500 742 560 716 620C704 652 690 720 694 820" fill="none" stroke="#6b3a45" stroke-width="22" stroke-linecap="round"/><path d="M695 424C735 500 735 560 709 620C698 652 684 720 687 820" fill="none" stroke="#d98a78" stroke-width="8" stroke-linecap="round"/>`);
for (const [x, y, a] of [[733, 508, 30], [727, 560, 200], [712, 606, 40], [702, 640, 205]]) push(`<path d="M0 0Q10 -8 26 -4Q14 6 0 6Z" transform="translate(${x} ${y}) rotate(${a})" fill="#c4736c"/>`);
// Petal: pointed oval from the centre, its two halves toned apart; tilt squashes the far side
function petal(a, len, wid, fill, fillB, curl) {
  const T = (p) => place(p, FX, FY, 1, a).map(([x, y]) => [x + (y - FY) * -0.04, FY + (y - FY) * 0.88]);
  const L = T([[0, 0], [-wid * 0.55, -len * 0.35], [-wid, -len * 0.66], [-wid * 0.5 + curl, -len * 0.9], [curl * 1.5, -len]]);
  const R = T([[wid * 0.55 + curl, -len * 0.9], [wid, -len * 0.66], [wid * 0.55, -len * 0.35], [0, 0]]);
  const M = T([[curl * 1.5, -len], [curl * 0.6, -len * 0.6], [0, -len * 0.3], [0, 0]]);
  push(`<path d="${curve([...L, ...R])}Z" fill="url(#${fill})"/><path d="${curve(L)}L${M.slice(1).map((p) => p.map(f)).join("L")}Z" fill="url(#${fillB})" opacity="0.55"/>`);
}
for (let i = 0; i < 17; i++) petal(i * 360 / 17 + r(-5, 5), r(205, 238), r(9, 13), "sepal", "sepal", r(-14, 14));
for (let i = 0; i < 13; i++) petal(i * 360 / 13 + 8 + r(-4, 4), r(168, 182), r(29, 34), "petal", "petalB", r(-6, 6));
for (let i = 0; i < 11; i++) petal(i * 360 / 11 + r(-4, 4), r(126, 138), r(30, 34), "petal", "petalB", r(-5, 5));
for (let i = 0; i < 8; i++) petal(i * 45 + 20 + r(-4, 4), r(84, 94), r(24, 28), "petal", "petalB", r(-3, 3));
push(`<ellipse cx="${FX}" cy="${FY}" rx="34" ry="30" fill="#d8b04a"/><ellipse cx="${FX}" cy="${FY + 3}" rx="22" ry="18" fill="#7f8a3a"/>`);
let fil = "", dots = "";
for (let i = 0; i < 90; i++) {
  const a = r(0, 6.283), q = r(26, 62), x = FX + Math.cos(a) * q, y = FY + 12 + Math.sin(a) * q * 0.86;
  fil += `M${f(FX + Math.cos(a) * 14)} ${f(FY + 4 + Math.sin(a) * 11)}Q${f(FX + Math.cos(a) * q * 0.6)} ${f(FY + Math.sin(a) * q * 0.5)} ${f(x)} ${f(y)}`;
  dots += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="3.4" ry="2.2"/>`;
}
push(`<path d="${fil}" fill="none" stroke="#fffdf0" stroke-width="1.3"/><g fill="#f2c23c">${dots}</g>`);
let star = "";
for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; star += `M${FX + 6} ${FY + 26}q${f(Math.cos(a) * 9)} ${f(Math.sin(a) * 6 - 5)} ${f(Math.cos(a) * 21)} ${f(Math.sin(a) * 17)}`; }
push(`<path d="${star}" fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/><path d="${star}" fill="none" stroke="#f4e7a4" stroke-width="1.4" stroke-linecap="round"/>`);

// ---- a hawk moth coming in from the right
push(`<g transform="translate(992 318) rotate(-104) scale(1.2)">
<path d="M-4 -8C-22 -34 -50 -44 -66 -38C-58 -18 -34 2 -5 8Z" fill="#e8cfa0"/><path d="M4 -8C22 -34 50 -44 66 -38C58 -18 34 2 5 8Z" fill="#b98a68"/>
<path d="M-66 -38C-46 -32 -28 -18 -14 0M-50 -40C-36 -30 -22 -18 -10 -6" stroke="#8a5a48" stroke-width="2.4" fill="none"/><path d="M50 -40C36 -30 22 -18 10 -6M66 -38C46 -32 28 -18 14 0" stroke="#7a4a40" stroke-width="2.4" fill="none"/>
<path d="M-4 6C-20 8 -32 18 -34 28C-18 30 -6 22 -2 14Z" fill="#d98a78"/><path d="M4 6C20 8 32 18 34 28C18 30 6 22 2 14Z" fill="#a85e5a"/>
<path d="M0 -20C9 -18 9 0 6 14C4 28 2 36 0 40C-2 36 -4 28 -6 14C-9 0 -9 -18 0 -20Z" fill="#7a5348"/><path d="M-5 12h10M-4.500 20h9M-3 28h6" stroke="#e8cfa0" stroke-width="2"/>
<path d="M-3 -19Q-10 -30 -18 -32M3 -19Q10 -30 18 -32" stroke="#e8cfa0" stroke-width="1.8" fill="none"/><path d="M0 -20Q4 -44 -4 -70" stroke="#f0dcb0" stroke-width="1.3" fill="none"/></g>`);

// ---- foreground: huge near-black leaves cropped by the frame
frond(-60, 560, 420, 40, "fg1", { arc: 0.3, w: 11, n: 16, leaf: 0.4 });
frond(1290, 700, 430, -40, "fg1", { arc: -0.25, w: 11, n: 16, leaf: 0.4 });
monstera(95, 960, 400, 20, { lit: "fg1", dark: "fg2", vein: "fgv", bend: 0.1 });
monstera(1130, 985, 420, -26, { lit: "fg2", dark: "fg1", vein: "fgv", bend: -0.1 });
monstera(-60, 20, 300, 118, { lit: "fg2", dark: "fg1", vein: "fgv" });
monstera(1255, -30, 310, 236, { lit: "fg1", dark: "fg2", vein: "fgv", bend: -0.1 });
frond(330, 930, 330, 18, "fg1", { arc: 0.3, w: 10, n: 14, leaf: 0.4 });
frond(960, 940, 320, -26, "fg1", { arc: -0.3, w: 10, n: 14, leaf: 0.4 });

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#cfe8d8" opacity="0.4">thira-gallery · 151</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
