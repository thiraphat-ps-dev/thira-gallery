// 153 — Mangifera indica
// A botanical plate of the mango on aged paper. Forms are modelled with gradients in page space,
// then worked over with engraved contour hatching that follows each volume.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15301;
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Blend two #rrggbb colours
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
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
<title>Mangifera indica</title>`);

const INK = "#4a3320";
push(`<defs>
<radialGradient id="pg" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#f6ecd2"/><stop offset="0.7" stop-color="#efe1bf"/><stop offset="1" stop-color="#dcc698"/></radialGradient>
<radialGradient id="skin" cx="0.34" cy="0.3" r="0.85"><stop offset="0" stop-color="#fbe08a"/><stop offset="0.28" stop-color="#f3b63f"/><stop offset="0.58" stop-color="#e2812c"/><stop offset="0.85" stop-color="#b9481f"/><stop offset="1" stop-color="#7f2d1b"/></radialGradient>
<radialGradient id="skin2" cx="0.36" cy="0.3" r="0.85"><stop offset="0" stop-color="#e9e09a"/><stop offset="0.35" stop-color="#b9bb55"/><stop offset="0.7" stop-color="#7d9440"/><stop offset="1" stop-color="#485f2c"/></radialGradient>
<linearGradient id="blush" x1="0" y1="0" x2="1" y2="0.5"><stop offset="0.35" stop-color="#c33a22" stop-opacity="0"/><stop offset="1" stop-color="#a82a1e" stop-opacity="0.75"/></linearGradient>
<radialGradient id="flesh" cx="0.42" cy="0.4" r="0.7"><stop offset="0" stop-color="#ffd662"/><stop offset="0.6" stop-color="#f8b52e"/><stop offset="1" stop-color="#e58f1c"/></radialGradient>
<radialGradient id="stone" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f5e3b4"/><stop offset="0.6" stop-color="#d9b878"/><stop offset="1" stop-color="#a57c45"/></radialGradient>
<linearGradient id="leafA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c9a4c"/><stop offset="1" stop-color="#3f6a37"/></linearGradient>
<linearGradient id="leafB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#48713b"/><stop offset="1" stop-color="#284d2c"/></linearGradient>
<filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="age" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.016" numOctaves="5" seed="6" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.52  0 0 0 0 0.36  0 0 0 0 0.16  1.5 0 0 0 -0.72"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 -1 0.62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#pg)"/><rect width="${W}" height="${H}" filter="url(#age)" opacity="0.55"/>
<rect x="28" y="28" width="${W - 56}" height="${H - 78}" fill="none" stroke="${INK}" stroke-width="1.6" opacity="0.7"/><rect x="34" y="34" width="${W - 68}" height="${H - 90}" fill="none" stroke="${INK}" stroke-width="0.6" opacity="0.7"/>`);
const shade = (x, y, rx, ry, o = 0.28) => push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#6b4a26" opacity="${o}" filter="url(#soft)"/>`);
const ink = (d, w = 1, o = 0.75, c = INK) => push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`);

// Mango outline in a unit frame: stalk at the top, full shoulder on the left, beak low on the right
const OUT = [[0.02, -1], [0.3, -0.98], [0.56, -0.78], [0.68, -0.42], [0.66, 0], [0.62, 0.36], [0.6, 0.62], [0.46, 0.9], [0.16, 1.04], [-0.2, 0.98], [-0.52, 0.72], [-0.74, 0.3], [-0.78, -0.16], [-0.66, -0.6], [-0.36, -0.92]];
const shell = (k) => OUT.map(([x, y]) => [-0.05 + (x + 0.05) * k, y * (1 - (1 - k) * 0.9)]);

function mango(x, y, s, deg, fill, blush = true) {
  const T = (p) => place(p, x, y, s, deg), d = curve(T(OUT), true), id = `m${Math.round(x)}`;
  push(`<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#${fill})"/>${blush ? `<path d="${d}" fill="url(#blush)"/>` : ""}`);
  // engraved meridians on the shaded side, broken where the light falls
  let h = "";
  for (let i = 0; i < 26; i++) {
    const k = 0.3 + i * 0.028, pts = [];
    for (let j = 0; j <= 14; j++) { const t = -0.98 + 1.96 * j / 14, w = 0.66 * Math.sqrt(Math.max(0, 1 - t * t)); pts.push([-0.04 + w * k * 1.04 + 0.05 * t, t]); }
    const q = 1 - i / 26, a = r(0, 0.14) * (1 + q) + q * q * 0.42, b = 1 - r(0, 0.1) * (1 + q) - q * q * 0.26, cut = pts.slice(Math.floor(a * 14), Math.ceil(b * 14) + 1);
    if (cut.length > 2) h += curve(T(cut));
  }
  let l = "";
  for (let i = 0; i < 8; i++) { const k = 0.86 + i * 0.018, pts = []; for (let j = 2; j <= 12; j++) { const t = -0.98 + 1.96 * j / 14, w = 0.74 * Math.sqrt(1 - t * t); pts.push([-0.04 - w * k, t]); } l += curve(T(pts.slice(0, 11 - Math.floor(rand() * 3)))); }
  let dots = "";
  for (let i = 0; i < 150; i++) { const a = r(0, 6.28), q = Math.sqrt(rand()) * 0.95, p = T([[-0.05 + Math.cos(a) * q * 0.68, Math.sin(a) * q]])[0]; dots += `M${f(p[0])} ${f(p[1])}h.1`; }
  push(`<g clip-path="url(#${id})" fill="none" stroke-linecap="round"><path d="${h}" stroke="#5a1f12" stroke-width="0.9" opacity="0.5"/><path d="${l}" stroke="#7a3a16" stroke-width="0.8" opacity="0.4"/><path d="${dots}" stroke="#fbe9ae" stroke-width="2.2" opacity="0.6"/><path d="${curve(T([[-0.5, -0.5], [-0.6, -0.2], [-0.56, 0.1]]))}" stroke="#fff6d0" stroke-width="${f(s * 0.09)}" opacity="0.45"/></g>`);
  ink(d, 1.5, 0.85);
}

// Lanceolate leaf with a folded midrib and wavy margin
function leaf(x, y, len, wid, deg, bend = 0.14, flip = false) {
  const T = (p) => place(p, x, y, 1, deg), rib = (t) => [bend * len * t * t, -len * t];
  const w = (t) => wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.8) * (1 - 0.18 * t);
  const side = (k) => Array.from({ length: 15 }, (_, i) => { const t = i / 14, m = rib(t); return [m[0] + k * w(t) + Math.sin(t * 24 + k) * wid * 0.045 * Math.sin(Math.PI * t), m[1]]; });
  const ribs = Array.from({ length: 9 }, (_, i) => rib(1 - i / 8)), L = side(-1), R = side(1);
  push(`<path d="${curve(T([...L, ...ribs]), true)}" fill="url(#${flip ? "leafB" : "leafA"})"/><path d="${curve(T([...R, ...ribs]), true)}" fill="url(#${flip ? "leafA" : "leafB"})"/>`);
  let v = "", v2 = "";
  for (let i = 1; i < 17; i++) for (const k of [-1, 1]) {
    const t = i / 18, a = rib(t), t2 = Math.min(0.985, t + 0.075), b = rib(t2);
    v += curve(T([a, [lerp(a[0], b[0], 0.5) + k * w(t2) * 0.55, lerp(a[1], b[1], 0.4)], [b[0] + k * w(t2) * 0.93, b[1]]]));
    const u = t + 0.027, c = rib(u), e = rib(Math.min(0.985, u + 0.06));
    v2 += curve(T([c, [e[0] + k * w(u + 0.06) * 0.6, e[1] + len * 0.015]]));
  }
  ink(v, 1.1, 0.75, "#dfe3a4"); ink(v2, 0.6, 0.5, "#1d3a1e");
  ink(curve(T(ribs)), 2.6, 0.9, "#e6e2a2");
  ink(curve(T([...L, ...R.slice(0, -1).reverse()]), true), 1.1, 0.8, "#22381f");
}
function twig(pts, w0, w1) {
  const L = [], R = [], n = 16;
  for (let i = 0; i <= n; i++) { const t = i / n, p = spline(pts, t), q = spline(pts, Math.min(1, t + 0.02)), o = spline(pts, Math.max(0, t - 0.02)), a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2, w = lerp(w0, w1, t) / 2 + r(-0.4, 0.4); L.push([p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]); R.unshift([p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w]); }
  push(`<path d="${curve([...L, ...R], true)}" fill="#8a6a42" stroke="${INK}" stroke-width="1"/><path d="${curve(R.slice(1, -1))}" stroke="#5a3f24" stroke-width="${f(w0 * 0.22)}" fill="none" opacity="0.55"/>`);
}

// ---- the branch, upper left, with two fruit hanging from it
twig([[34, 148], [150, 142], [270, 162], [392, 148], [452, 122]], 22, 9);
leaf(300, 156, 190, 30, 62, -0.12, true); leaf(150, 146, 150, 25, 48, -0.16);
leaf(126, 148, 262, 35, 190, 0.08, true);
twig([[272, 164], [300, 196], [306, 236]], 8, 6); twig([[392, 148], [448, 186], [462, 242]], 7, 5);
leaf(452, 122, 150, 26, 106, 0.12); leaf(450, 122, 150, 25, 66, -0.14, true);
mango(478, 346, 104, -10, "skin2", false);
mango(300, 408, 176, 6, "skin");
for (const [x, y] of [[306, 234], [463, 242]]) push(`<path d="M${x - 9} ${y + 3}Q${x} ${y - 9} ${x + 9} ${y + 2}Q${x} ${y + 10} ${x - 9} ${y + 3}Z" fill="#6d5330" stroke="${INK}" stroke-width="1"/>`);
leaf(396, 150, 250, 32, 168, -0.05); leaf(250, 160, 235, 31, 208, 0.16);

// ---- flower panicle, lower left
{
  const base = [[136, 734], [156, 676], [170, 600], [164, 540]];
  let st = curve(base), fl = "", fy = "";
  for (let i = 0; i < 13; i++) {
    const t = 0.2 + 0.78 * i / 12, p = spline(base, t), L = 74 * (1 - t) + 16;
    for (const k of [-1, 1]) {
      const e = [p[0] + k * L, p[1] - L * 0.55 + r(-4, 4)]; st += curve([p, [lerp(p[0], e[0], 0.55), lerp(p[1], e[1], 0.35)], e]);
      const m = Math.round(L / 6) + 3;
      for (let j = 0; j < m; j++) { const u = 0.25 + 0.8 * j / m, x = lerp(p[0], e[0], u) + r(-7, 7), y = lerp(p[1], e[1], u) + r(-8, 5), q = r(2.6, 4.2);
        for (let g = 0; g < 5; g++) { const a = g * 1.257 + i; fl += `<ellipse cx="${f(x + Math.cos(a) * q)}" cy="${f(y + Math.sin(a) * q)}" rx="${f(q * 0.75)}" ry="${f(q * 0.45)}" transform="rotate(${f(a * 57.3)} ${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)})"/>`; }
        fy += `M${f(x)} ${f(y)}h.1`; }
    }
  }
  ink(st, 2.2, 0.9, "#a04a35"); push(`<g fill="#f7e6bd" stroke="#8a5a30" stroke-width="0.5">${fl}</g><path d="${fy}" stroke="#c2452c" stroke-width="3" stroke-linecap="round"/>`);
}

// ---- cheek scored into cubes and turned inside out
{
  const cx = 706, cy = 232, A = 136, B = 112;
  shade(cx + 14, cy + 104, 140, 20);
  push(`<path d="M${cx - A} ${cy - 6}C${cx - A + 6} ${cy + 74} ${cx - 70} ${cy + 104} ${cx} ${cy + 104}C${cx + 70} ${cy + 104} ${cx + A - 6} ${cy + 74} ${cx + A} ${cy - 6}Z" fill="url(#skin)" stroke="${INK}" stroke-width="1.4"/>`);
  // cubes sit on a dome: nearer rows drawn last, each block with a lit top and two shaded walls
  const cells = [];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
    const u = (i - 3) / 3.5, v = (j - 2.5) / 3; if (u * u * 0.98 + v * v > 1.02) continue;
    cells.push([u, v]);
  }
  const dome = (u, v, h) => { const z = Math.sqrt(Math.max(0, 1.5 - u * u - v * v)); return [cx + u * A * (0.84 + h * 0.13), cy - 6 + v * B * 0.5 * (0.9 + h * 0.1) - (z - 0.55) * 52 - h * 25]; };
  push(`<ellipse cx="${cx}" cy="${cy - 2}" rx="${A - 3}" ry="58" fill="#d97b18"/>`);
  for (const [u, v] of cells) {
    const a = 0.118, b = 0.138, q = (h, k = 1) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => dome(u + s * a * k, v + t * b * k, h));
    const lo = q(0.05), hi = q(1, 1.06);
    push(`<path d="${line([hi[3], hi[2], lo[2], lo[3]], true)}" fill="${mix("#e8951f", "#c96a16", clamp(u * 0.5 + 0.5))}"/><path d="${u < 0 ? line([hi[0], hi[3], lo[3], lo[0]], true) : line([hi[1], hi[2], lo[2], lo[1]], true)}" fill="${u < 0 ? "#f3ab30" : "#b5570f"}"/><path d="${line(hi, true)}" fill="${mix("#ffdf78", "#f7b432", clamp(0.5 + u * 0.45 + v * 0.2))}" stroke="#a65a17" stroke-width="0.9" stroke-linejoin="round"/><path d="${line([hi[3], hi[0], hi[1]])}" fill="none" stroke="#fff3bd" stroke-width="1.6" opacity="0.8"/>`);
  }
  let h = ""; for (let i = 0; i < 22; i++) { const x = cx - 10 + i * 6.4, k = (x - cx) / A; h += `M${f(x)} ${f(cy + 100 - k * k * 84)}Q${f(x + 6)} ${f(cy + 70 - k * k * 76)} ${f(x + 5)} ${f(cy + 44 - k * k * 60)}`; }
  ink(h, 0.8, 0.45, "#5a1f12");
}

// ---- long section: skin line, flesh, husk and the kernel inside
{
  const x = 1000, y = 232, s = 158, T = (p) => place(p, x, y, s, 14);
  shade(x + 22, y + 160, 96, 14);
  push(`<path d="${curve(T(OUT), true)}" fill="#c9571f" stroke="${INK}" stroke-width="1.4"/><path d="${curve(T(shell(0.95)), true)}" fill="url(#flesh)"/>`);
  let fib = "";
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, p = [Math.cos(a) * 0.36 - 0.05, Math.sin(a) * 0.68], k = r(1.12, 1.55); fib += line(T([[p[0] * 1.03, p[1] * 1.02], [p[0] * k, p[1] * (1 + (k - 1) * 0.55)]])); }
  ink(fib, 0.8, 0.42, "#b35f12");
  const st = [[0, -0.7], [0.2, -0.6], [0.31, -0.25], [0.3, 0.2], [0.2, 0.58], [-0.04, 0.74], [-0.28, 0.6], [-0.4, 0.2], [-0.38, -0.25], [-0.2, -0.6]];
  push(`<path d="${curve(T(st), true)}" fill="#b98c50" stroke="${INK}" stroke-width="1.2"/><path d="${curve(T(st.map(([a, b]) => [-0.05 + (a + 0.05) * 0.8, b * 0.88])), true)}" fill="#6b4526"/>`);
  push(`<path d="${curve(T([[0, -0.5], [0.13, -0.38], [0.18, -0.05], [0.14, 0.32], [-0.04, 0.52], [-0.2, 0.36], [-0.27, 0], [-0.2, -0.36]]), true)}" fill="#f0e2bb" stroke="${INK}" stroke-width="1"/>`);
  ink(curve(T([[0, -0.48], [-0.05, -0.2], [0, 0.1], [-0.06, 0.48]])), 1.1, 0.7);
  let h = ""; for (let i = 0; i < 12; i++) { const v = -0.3 + i * 0.06; h += curve(T([[0.02, v], [0.09, v + 0.03], [0.15 - Math.abs(v) * 0.08, v + 0.02]])); } ink(h, 0.7, 0.5);
}

// ---- cross section
{
  const x = 680, y = 514; shade(x + 14, y + 92, 104, 14);
  const ring = (a, b, n = 0) => Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 6.283; return [x + Math.cos(t) * a * (1 + n * Math.sin(3 * t)), y + Math.sin(t) * b]; });
  push(`<path d="${curve(ring(112, 92, 0.02), true)}" fill="#cf6121" stroke="${INK}" stroke-width="1.4"/><path d="${curve(ring(106, 86, 0.02), true)}" fill="url(#flesh)"/>`);
  let fib = ""; for (let i = 0; i < 84; i++) { const a = i / 84 * 6.283, k = r(0.7, 0.9); fib += `M${f(x + Math.cos(a) * 76)} ${f(y + Math.sin(a) * 30)}L${f(x + Math.cos(a) * lerp(76, 106, k - 0.1))} ${f(y + Math.sin(a) * lerp(30, 86, k - 0.1))}`; }
  ink(fib, 0.8, 0.45, "#b35f12");
  push(`<path d="${curve([[x - 78, y], [x - 48, y - 24], [x, y - 31], [x + 50, y - 23], [x + 78, y], [x + 50, y + 23], [x, y + 31], [x - 48, y + 24]], true)}" fill="#b98c50" stroke="${INK}" stroke-width="1.2"/><path d="${curve([[x - 60, y], [x - 36, y - 16], [x, y - 22], [x + 38, y - 16], [x + 60, y], [x + 38, y + 16], [x, y + 22], [x - 36, y + 16]], true)}" fill="#6b4526"/><path d="${curve([[x - 46, y], [x - 24, y - 12], [x, y - 16], [x + 26, y - 11], [x + 46, y], [x + 26, y + 11], [x, y + 16], [x - 24, y + 12]], true)}" fill="#f0e2bb" stroke="${INK}" stroke-width="0.9"/>`);
  ink(curve([[x - 46, y], [x - 16, y - 4], [x + 16, y + 4], [x + 46, y]]), 1.1, 0.7);
}

// ---- husked stone with its beard of fibres
{
  const x = 985, y = 520, T = (p) => place(p, x, y, 98, 78); shade(x + 8, y + 58, 96, 12);
  const st = [[0, -1], [0.26, -0.86], [0.44, -0.4], [0.46, 0.1], [0.34, 0.62], [0.04, 1], [-0.28, 0.84], [-0.5, 0.36], [-0.5, -0.22], [-0.3, -0.78]];
  let hair = ""; for (let i = 0; i < 150; i++) { const p = spline([...st, st[0]], rand()), k = r(1.06, 1.24); hair += curve(T([[p[0] * 0.92, p[1] * 0.96], [p[0] * lerp(1, k, 0.6), p[1] * lerp(1, k, 0.5) + 0.02], [p[0] * k + r(-0.04, 0.04), p[1] * (1 + (k - 1) * 0.6) + r(0, 0.09)]])); }
  ink(hair, 0.9, 0.75, "#b07f3a");
  push(`<path d="${curve(T(st), true)}" fill="url(#stone)" stroke="${INK}" stroke-width="1.3"/>`);
  let g = ""; for (let i = 0; i < 15; i++) { const k = -0.86 + i * 0.123, pts = []; for (let j = 0; j <= 8; j++) { const t = -0.9 + 1.8 * j / 8; pts.push([-0.02 + 0.48 * k * Math.sqrt(1 - t * t) + 0.015 * Math.sin(j * 2 + i), t]); } g += curve(T(pts)); }
  ink(g, 1, 0.55, "#7a5426");
}

// ---- captions
const cap = (x, y, t, s = 15, a = "middle", o = 0.9) => push(`<text x="${x}" y="${y}" text-anchor="${a}" font-family="Georgia, 'Times New Roman', serif" font-size="${s}" font-style="italic" fill="${INK}" opacity="${o}">${t}</text>`);
cap(700, 366, "1. cheek, scored and turned"); cap(1006, 424, "2. long section"); cap(680, 632, "3. cross section"); cap(985, 612, "4. stone"); cap(262, 730, "5. panicle");
push(`<path d="M500 654H1120" stroke="${INK}" stroke-width="0.8" opacity="0.6"/>`);
push(`<text x="800" y="698" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-style="italic" fill="${INK}">Mangifera indica <tspan font-style="normal" font-size="24">L.</tspan></text>
<text x="800" y="727" text-anchor="middle" font-family="'Noto Serif Thai', 'Noto Sans Thai', 'Leelawadee UI', Thonburi, serif" font-size="19" fill="${INK}" opacity="0.85">มะม่วง</text>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.18"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#4a3a22" opacity="0.4">thira-gallery · 153</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
