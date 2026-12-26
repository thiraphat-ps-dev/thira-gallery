// 103 — Lanterns Overhead
// Lying on the grass while paper sky lanterns go up. Each lantern is a surface of revolution run through a
// real camera tilted 70 degrees upward, so every one leans to the same zenith; the people are capsules in the same space.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10307;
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

const out = [];
const push = (s) => out.push(s);

// ---- Camera: x right, y ahead, z up ----
const PITCH = (70 * Math.PI) / 180, FOC = 640, CX = 600, CY = 400;
const F = [0, Math.cos(PITCH), Math.sin(PITCH)], U = [0, -Math.sin(PITCH), Math.cos(PITCH)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const pr = (p) => { const z = dot(p, F); return [CX + (FOC * p[0]) / z, CY - (FOC * dot(p, U)) / z, z]; };
const ray = (sx, sy) => { const a = (sx - CX) / FOC, b = (CY - sy) / FOC, v = [a, F[1] + b * U[1], F[2] + b * U[2]], L = Math.hypot(...v); return v.map((q) => q / L); };
const P = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts, close = true) => "M" + pts.map(P).join("L") + (close ? "Z" : "");
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), h = [];
  for (const s of [p, p.slice().reverse()]) { const k = h.length; for (const q of s) { while (h.length >= k + 2) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0) h.pop(); else break; } h.push(q); } h.pop(); }
  return h;
}

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lanterns Overhead</title>
<defs>
  <radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="560" cy="330" r="820"><stop offset="0" stop-color="#17405a"/><stop offset="0.4" stop-color="#0d2b42"/><stop offset="1" stop-color="#05121f"/></radialGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#ffb347" stop-opacity="0.75"/><stop offset="0.3" stop-color="#f7802a" stop-opacity="0.32"/><stop offset="0.65" stop-color="#d9531e" stop-opacity="0.09"/><stop offset="1" stop-color="#d9531e" stop-opacity="0"/></radialGradient>
  <radialGradient id="hot"><stop offset="0" stop-color="#fffdf0"/><stop offset="0.3" stop-color="#fff2b8" stop-opacity="0.95"/><stop offset="0.65" stop-color="#ffd066" stop-opacity="0.5"/><stop offset="1" stop-color="#ffb23e" stop-opacity="0"/></radialGradient>
  <radialGradient id="in"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.5" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb84a"/></radialGradient>
  <filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="smoke" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.006" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.55  0 0 0 0 0.62  0 1.7 0 0 -0.78"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0.9  0 0 0 0 0.8  0 0 0 0 0.6  0 0 0 0.13 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" filter="url(#smoke)" opacity="0.5"/>`);

// Stars
let st = "", st2 = "";
for (let i = 0; i < 230; i++) { const s = `M${f(r(0, W))} ${f(r(0, H))}h.01`; if (i % 6) st += s; else st2 += s; }
push(`<path d="${st}" stroke="#bfe0ea" stroke-width="1.300" stroke-linecap="round" opacity=".5"/><path d="${st2}" stroke="#eafaff" stroke-width="2.200" stroke-linecap="round" opacity=".7"/>`);

// ---- Lantern ----
const PROFILE = [[0, 0.34], [0.12, 0.375], [0.3, 0.42], [0.5, 0.46], [0.7, 0.485], [0.88, 0.48], [1.0, 0.44], [1.09, 0.35], [1.14, 0.2], [1.155, 0.02]];
let gid = 0;
function lantern(sx, sy, d, o = {}) {
  const k = o.k || 1, dir = ray(sx, sy), mid = dir.map((q) => q * d);
  const tx = o.tx || 0, ty = o.ty || 0; // lean, metres per metre of height
  const at = (h, R, a) => { const q = (h - 0.55) * k; return [mid[0] + R * k * Math.cos(a) + tx * q, mid[1] + R * k * Math.sin(a) + ty * q, mid[2] + q]; };
  const px = (FOC * 0.48 * k) / d; // rough radius on screen
  const N = px > 60 ? 40 : px > 18 ? 22 : 12;
  const ring = (h, R) => Array.from({ length: N }, (_, i) => pr(at(h, R, (i / N) * TAU)));
  const out0 = hull(PROFILE.flatMap(([h, R]) => ring(h, R)));
  const b = pr(at(0, 0, 0)), t = pr(at(1.155, 0, 0)), fl = pr(at(0.1, 0, 0));
  const far = Math.min(1, Math.max(0, (d - 5) / 34));
  if (px < 11) {
    push(`<path d="${poly(out0)}" fill="${far > 0.72 ? "#d8712c" : far > 0.4 ? "#ef8d33" : "#f9a440"}"/><path d="${poly(ring(0, 0.3))}" fill="#ffe9ac"/>`);
    return;
  }
  const id = `l${gid++}`;
  push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(b[0])}" y1="${f(b[1])}" x2="${f(t[0])}" y2="${f(t[1])}"><stop offset="0" stop-color="#ffd670"/><stop offset="0.22" stop-color="#ffb443"/><stop offset="0.55" stop-color="#f2842b"/><stop offset="0.85" stop-color="#cf5722"/><stop offset="1" stop-color="#a33f20"/></linearGradient>`);
  push(`<path d="${poly(out0)}" fill="url(#${id})"/>`);
  if (px > 26) {
    push(`<clipPath id="c${id}"><path d="${poly(out0)}"/></clipPath><g clip-path="url(#c${id})">`);
    // edge falloff: thick paper seen edge-on at the silhouette
    push(`${[0.42, 0.32, 0.23, 0.15, 0.08].map((q) => `<path d="${poly(out0)}" fill="none" stroke="#8c2f14" stroke-width="${f(px * q)}" opacity=".07"/>`).join("")}`);
    push(`<circle cx="${f(fl[0])}" cy="${f(fl[1])}" r="${f(px * 1.25)}" fill="url(#hot)" opacity=".85"/>`);
    // glued seams and soft folds on the walls that face us
    let seams = "", folds = "", lite = "";
    const M = 8, a0 = r(0, 1);
    for (let j = 0; j < M * 4; j++) {
      const a = a0 + (j / (M * 4)) * TAU, main = j % 4 === 0;
      const seg = [];
      const wob = main ? 0 : r(-0.05, 0.05), h0 = main ? 0 : r(0, 0.5), h1 = main ? 1.16 : h0 + r(0.2, 0.55);
      for (const [h, R] of PROFILE) {
        if (h < h0 || h > h1) continue;
        const p = at(h, R, a + wob * Math.sin(h * 5)), n = [Math.cos(a), Math.sin(a), h > 0.95 ? 0.9 : h < 0.7 ? -0.12 : 0.1];
        if (dot(n, p) < 0) seg.push(pr(p));
      }
      if (seg.length > 1) { if (main) seams += poly(seg, false); else if (j % 2) folds += poly(seg, false); else lite += poly(seg, false); }
    }
    push(`<path d="${seams}" fill="none" stroke="#7d2c12" stroke-width="${f(px * 0.022)}" opacity=".55"/><path d="${folds}" fill="none" stroke="#9c3b14" stroke-width="${f(px * 0.03)}" opacity=".22" stroke-linecap="round" stroke-linejoin="round"/><path d="${lite}" fill="none" stroke="#fff0b4" stroke-width="${f(px * 0.035)}" opacity=".28" stroke-linecap="round" stroke-linejoin="round"/>`);
    for (const h of [0.5]) { const a = []; for (let i = 0; i <= N; i++) { const an = (i / N) * TAU, p = at(h, 0.462, an); if (Math.cos(an) * p[0] + Math.sin(an) * p[1] < 0) a.push([an, pr(p)]); } if (a.length > 2) { let cut = 0; for (let i = 1; i < a.length; i++) if (a[i][0] - a[i - 1][0] > 1) cut = i; const s = a.slice(cut).concat(a.slice(0, cut)).map((q) => q[1]); push(`<path d="${poly(s, false)}" fill="none" stroke="#7d2c12" stroke-width="${f(px * 0.016)}" opacity=".45"/>`); } }
    push(`</g>`);
  }
  // mouth: looking up inside, far wall, hoop, crossed wires, burning wax ring
  const mouth = ring(0, 0.34);
  push(`<path d="${poly(mouth)}" fill="url(#in)" stroke="#6b2a10" stroke-width="${f(Math.max(0.8, px * 0.035))}"/>`);
  if (px > 26) {
    push(`<clipPath id="m${id}"><path d="${poly(mouth)}"/></clipPath><g clip-path="url(#m${id})"><path d="${poly(ring(0.5, 0.46))}" fill="#ffd978" opacity=".7"/><path d="${poly(ring(0.95, 0.44))}" fill="#fbbd55" opacity=".8"/><path d="${poly(ring(1.1, 0.3))}" fill="#f0a03c" opacity=".7"/>`);
    let s = ""; for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU + 0.2; s += poly(PROFILE.map(([h, R]) => pr(at(h, R, a))), false); }
    push(`<path d="${s}" fill="none" stroke="#c9771f" stroke-width="${f(px * 0.018)}" opacity=".6"/></g>`);
    push(`<path d="${poly([pr(at(0, 0.34, 0.5)), pr(at(0, 0.34, 0.5 + Math.PI))], false)}${poly([pr(at(0, 0.34, 0.5 + Math.PI / 2)), pr(at(0, 0.34, 0.5 - Math.PI / 2))], false)}" stroke="#5a2510" stroke-width="${f(px * 0.022)}"/>`);
    push(`<circle cx="${f(fl[0])}" cy="${f(fl[1])}" r="${f(px * 0.5)}" fill="url(#hot)"/>`);
    const top = pr(at(0.36, 0, 0)), base = pr(at(0.03, 0, 0));
    push(`<path d="${poly(hull(ring(0.03, 0.1).concat(ring(0.12, 0.115), ring(0.24, 0.07), [top])))}" fill="#fffdf2"/>`);
    push(`<path d="${poly(ring(0, 0.1))}" fill="#7a3413" stroke="#ffcf6a" stroke-width="${f(px * 0.03)}"/><path d="${poly(ring(0, 0.035))}" fill="#ffd676"/>`);
  } else push(`<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(px * 0.24)}" fill="#fffbe6"/>`);
}

// Far lanterns: a drifting river that thins toward the zenith
const far = [];
for (let i = 0; i < 230; i++) {
  const t = Math.pow(rand(), 1.25), d = 70 - t * 54;
  const s = 1 - t, w = 60 + 210 * t;
  const x = 520 + 420 * Math.sin(s * 3.3 + 0.35) * (0.35 + 0.65 * t) + (rand() + rand() - 1) * w * 1.5;
  const y = 205 - 150 * Math.cos(s * 4.2) * t + 260 * t * t - 60 * s + (rand() + rand() - 1) * w * 1.2;
  if (x > -20 && x < W + 20 && y > -20 && y < 760) far.push([x, y, d]);
}
far.sort((a, b) => b[2] - a[2]);
push(`<g filter="url(#soft)" opacity=".8">`); for (const [x, y, d] of far) push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(420 / d + 4)}" fill="#e0752a" opacity="${f(0.16 + 3 / d)}"/>`); push(`</g>`);
for (const [x, y, d] of far) lantern(x, y, d, { tx: r(-0.1, 0.1), ty: r(-0.1, 0.1) });

const near = [
  [812, 58, 12.5], [402, 66, 11], [640, 330, 11.5], [1130, 330, 10.5], [58, 392, 9.5], [742, 520, 9], [250, 296, 8.6], [980, 84, 7.4], [1010, 420, 6.6],
  [128, 118, 5.2], [590, 150, 6.2], [1105, 575, 4.9], [866, 262, 3.55],
];
const glow = (x, y, R, o = 1) => push(`<circle cx="${x}" cy="${y}" r="${f(R)}" fill="url(#glow)" opacity="${o}"/>`);
for (const [x, y, d] of near) { glow(x, y, 900 / d, d > 8 ? 0.55 : 0.85); lantern(x, y, d, { tx: r(-0.16, 0.16), ty: r(-0.1, 0.1) }); }

// The one just let go
glow(385, 400, 560); lantern(392, 352, 2.08, { tx: 0.05, ty: 0.02 });

// ---- People round the camera, built from capsules, lit on the side facing the nearest lantern ----
const ball = (c, R) => { const q = pr(c), s = (FOC * R) / q[2]; return Array.from({ length: 16 }, (_, i) => [q[0] + s * Math.cos((i / 16) * TAU), q[1] + s * Math.sin((i / 16) * TAU)]); };
const cap = (a, b, ra, rb) => poly(hull(ball(a, ra).concat(ball(b, rb))));
const add = (a, b, t = 1) => a.map((v, i) => v + b[i] * t);
function person(az, dist, h, o = {}) {
  const c = [Math.sin(az) * dist, Math.cos(az) * dist, 0], side = [Math.cos(az), -Math.sin(az), 0], inn = [-Math.sin(az), -Math.cos(az), 0];
  const p = (s, i, z) => add(add([c[0], c[1], z * h - 0.35], side, s), inn, i);
  let d = "";
  d += cap(p(-0.17, 0, 0.8), p(0.17, 0, 0.8), 0.075, 0.075) + cap(p(0, 0, 0.55), p(0, 0, 0.76), 0.2, 0.19) + cap(p(0, 0.01, 0.82), p(0, 0.03, 0.9), 0.055, 0.055);
  d += cap(p(0, 0.05, 0.915), p(0, 0.0, 0.965), 0.085, 0.1);
  if (o.bun) d += poly(ball(p(0, -0.1, 1.03), 0.06)); if (o.ear) d += poly(ball(p(-0.1, 0.03, 0.94), 0.028)) + poly(ball(p(0.1, 0.03, 0.94), 0.028));
  for (const s of [-1, 1]) {
    const [el, wr, ha] = s < 0 ? o.L : o.R;
    const E = p(...el), Wr = p(...wr), Hh = p(...ha);
    d += cap(p(s * 0.18, 0, 0.8), E, 0.065, 0.05) + cap(E, Wr, 0.048, 0.034) + cap(Wr, Hh, 0.034, 0.042);
    const up = Hh.map((v, i) => v - Wr[i]), L = Math.hypot(...up), u = up.map((v) => v / L);
    for (let k = 0; k < 4; k++) { const a = add(Hh, side, (k - 1.5) * 0.024), b = add(add(a, u, 0.075 + (k % 3 ? 0.014 : 0)), side, (k - 1.5) * 0.016); d += cap(a, b, 0.0125, 0.0095); }
    const a = add(Hh, side, -s * 0.03), b = add(add(a, u, 0.035), side, -s * 0.045); d += cap(a, b, 0.014, 0.01);
  }
  push(`<path d="${d}" fill="#ff9a3a" transform="translate(${o.rim || "0 -3"})"/><path d="${d}" fill="#0a1420"/>`);
}
person(-0.62, 1.5, 1.66, { bun: 1, ear: 1, rim: "1.500 -3", L: [[-0.36, 0.12, 0.95], [-0.38, 0.26, 1.1], [-0.36, 0.3, 1.15]], R: [[0.3, 0.14, 0.98], [0.23, 0.3, 1.14], [0.2, 0.34, 1.19]] });
person(0.05, 1.62, 1.74, { rim: "-2.500 -2.500", ear: 1, L: [[-0.34, 0.1, 0.96], [-0.36, 0.26, 1.1], [-0.35, 0.31, 1.15]], R: [[0.27, 0.12, 0.98], [0.17, 0.28, 1.13], [0.14, 0.32, 1.18]] });
person(0.63, 2.0, 1.66, { bun: 1, rim: "-3 -1.500", L: [[-0.32, 0.1, 0.97], [-0.3, 0.24, 1.12], [-0.27, 0.28, 1.17]], R: [[0.3, 0.12, 0.98], [0.24, 0.26, 1.13], [0.2, 0.3, 1.18]] });

push(`<rect width="${W}" height="${H}" filter="url(#grain)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 103</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
