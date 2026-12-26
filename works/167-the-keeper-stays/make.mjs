// 167 — The Keeper Stays
// A lighthouse in a storm as a three-tone woodcut. Forms are filled with gouge marks: lines blended
// between two edges, whose width carries the light.
// Generates art.svg. Run: node make.mjs
const SEED = 16712;
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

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
const pick = (a) => a[Math.floor(rand() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
};
// Value noise and its fractal sum, both in 0..1
const NT = Array.from({ length: 4096 }, () => rand());
const nz = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const g = (a, b) => NT[((a & 63) + (b & 63) * 64)];
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), su), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), su), sv);
};
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * nz(x, y); n += a; a /= 2; x = x * 2 + 17.3; y = y * 2 + 9.1; } return s / n; };

const out = [];
const push = (s) => out.push(s);

const INK = "#15191c", MID = "#6f948c", PAPER = "#f3e8cf";
const q = (p) => `${f(p[0])} ${f(p[1])}`;
// ribbon along points with a half-width per point, smoothed through midpoints
function ribbon(pts, wid) {
  const u = [], v = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wid(i / (n - 1), i), nx = -(b[1] - a[1]) / h * w, ny = (b[0] - a[0]) / h * w; u.push([pts[i][0] + nx, pts[i][1] + ny]); v.push([pts[i][0] - nx, pts[i][1] - ny]); }
  const half = (p) => { let d = ""; for (let i = 1; i < p.length - 1; i++) d += `Q${q(p[i])} ${q([(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])}`; return d + `L${q(p[p.length - 1])}`; };
  v.reverse(); return `M${q(u[0])}${half(u)}L${q(v[0])}${half(v)}Z`;
}
const gouge = (w, sharp = 1) => (t) => w * Math.pow(Math.sin(Math.PI * Math.pow(t, sharp)), 0.8);
const bez = (P, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
const chain = (C) => (t) => { const s = clamp(t, 0, 0.99999) * C.length, i = Math.floor(s); return bez(C[i], s - i); };
const sample = (fn, n = 40) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const poly = (p) => "M" + p.map(q).join("L") + "Z";
const fillP = (d, c) => push(`<path d="${d}" fill="${c}"/>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Keeper Stays</title>
<defs>
  <filter id="cut" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.55" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 0.953  0 0 0 0 0.91  0 0 0 0 0.81  0 0 0 5 -3.6" result="g"/>
    <feMerge><feMergeNode in="d"/><feMergeNode in="g"/></feMerge>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<clipPath id="fr"><path d="M34 32L1168 29 1166 754 36 756Z"/></clipPath>
<g filter="url(#cut)"><g clip-path="url(#fr)">
<rect width="${W}" height="${H}" fill="${INK}"/>`);

const LX = 850, LY = 158; // the lamp
// ---- sky: wind-driven cuts, bending around the lamp ----
{
  let mid = "", pap = "";
  const beam = (x, y) => { const a = Math.atan2(y - LY, x - LX); return Math.min(Math.abs(Math.atan2(Math.sin(a - 2.98), Math.cos(a - 2.98))), Math.abs(a + 0.16)); };
  for (let row = 0; row < 62; row++) for (let k = 0; k < 11; k++) {
    let x = -90 + k * 128 + r(-40, 40), y = -40 + row * 10.5 + r(-2, 2); const n = Math.floor(r(4, 7)), p = [];
    for (let i = 0; i < n; i++) { p.push([x, y]); const a = 0.3 + 1.5 * (fbm(x / 330 + 4, y / 210 + 2, 2) - 0.5) - 0.5 * Math.exp(-(((x - LX) / 260) ** 2 + ((y - LY) / 200) ** 2)); x += Math.cos(a) * 30; y += Math.sin(a) * 30; }
    const m = p[p.length >> 1], tone = fbm(m[0] / 210 + 7, m[1] / 110 + 3, 3), b = beam(m[0], m[1]);
    if (b < 0.19) continue;
    const w = clamp((tone - 0.3) * 9.5, 0.5, 4); if (tone > 0.3) mid += ribbon(p, gouge(w)); if (tone > 0.6 && rand() < 0.75) pap += ribbon(p.map(([a, c]) => [a, c - w * 0.3]), gouge(w * 0.55));
  }
  fillP(mid, MID); fillP(pap, PAPER);
  // the beam: straight cuts fanning out of the lamp, both ways
  let b1 = "", b2 = "";
  for (const [c, len] of [[2.98, 960], [-0.16, 380]]) for (let i = 0; i < 27; i++) { const a = c - 0.155 + i * 0.31 / 26, s = r(36, 60), e = len * r(0.82, 1.04), w = (t) => (0.8 + [0, 0.45, 0.93, 0.97, 1][Math.round(t * 4)] * len * 0.0052 * (1 - Math.abs(i - 13) / 26)) * [1, 1, 1, 0.6, 0][Math.round(t * 4)]; const pts = Array.from({ length: 5 }, (_, k) => { const d = lerp(s, e, [0, 0.45, 0.93, 0.97, 1][k]); return [LX + Math.cos(a) * d, LY + Math.sin(a) * d]; }); if (Math.abs(i - 13) < 10) b1 += ribbon(pts, w); else b2 += ribbon(pts, w); }
  fillP(b2, MID); fillP(b1, PAPER);
}

// ---- spray thrown up behind the rock ----
function burst(cx, cy, a0, a1, n, len, seedBias) {
  let ink = "", pap = "", mid = "", dots = "";
  const rim = []; for (let i = 0; i <= 46; i++) { const a = lerp(a0, a1, i / 46), l = len * (0.62 + 0.34 * Math.sin((i / 46) * Math.PI)) * (0.78 + 0.45 * nz(i * 0.62, seedBias)); rim.push([cx + Math.cos(a) * l, cy + Math.sin(a) * l]); }
  let d = `M${cx - 60} ${cy + 40}`; rim.forEach((p, i) => { const n = rim[i + 1]; if (n) { const b = Math.hypot(n[0] - p[0], n[1] - p[1]) * 0.62; d += `${i ? "" : "L" + q(p)}A${f(b)} ${f(b)} 0 0 1 ${q(n)}`; } }); fillP(d + `L${cx + 60} ${cy + 40}Z`, PAPER);
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, (i + rand()) / n), s = len * Math.pow(rand(), 0.8) * 0.6 + 10, l = len * r(0.14, 0.4), bend = (a + 1.57) * 0.32;
    const p = Array.from({ length: 4 }, (_, k) => { const d = s + l * k / 3, b = a + bend * Math.pow(d / len, 2); return [cx + Math.cos(b) * d, cy + Math.sin(b) * d + 40 * Math.pow(d / len, 2) * 0.4]; });
    const c = ribbon(p, gouge(r(1.4, 5.4) * (0.5 + s / len), 1.5)); if (rand() < 0.5) mid += c; else ink += c;
  }
  for (let i = 0; i < n * 0.9; i++) { const a = r(a0 - 0.05, a1 + 0.05), d = len * r(0.86, 1.32), s = r(1.2, 5.5) * (1.4 - d / len * 0.6); const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; dots += `M${f(x - s)} ${f(y)}q${f(s * 0.2)} ${f(-s * 1.2)} ${f(s * 1.1)} ${f(-s)}q${f(s)} ${f(s * 0.5)} ${f(s * 0.7)} ${f(s * 1.3)}q${f(-s)} ${f(s * 0.8)} ${f(-s * 1.8)} ${f(-s * 0.3)}z`; }
  fillP(mid, MID); fillP(ink, INK); fillP(dots, PAPER);
}
burst(700, 590, -2.62, -0.62, 200, 330, 3);

// ---- rock ----
const rock = [[610, 690], [640, 628], [676, 606], [700, 566], [738, 556], [760, 524], [800, 512], [905, 510], [940, 528], [985, 540], [1010, 574], [1060, 590], [1092, 636], [1150, 660], [1230, 700], [1230, 820], [560, 820]];
fillP(poly(rock), INK);
{
  let a = "", b = "";
  const face = (P, n, w, out) => { let d = ""; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, A = [lerp(P[0][0], P[1][0], t), lerp(P[0][1], P[1][1], t)], B = [lerp(P[3][0], P[2][0], t), lerp(P[3][1], P[2][1], t)], k = r(0.0, 0.12), e = r(0.72, 1); d += ribbon(Array.from({ length: 3 }, (_, j) => { const s = lerp(k, e, j / 2); return [lerp(A[0], B[0], s) + r(-1.5, 1.5), lerp(A[1], B[1], s)]; }), gouge(w * r(0.7, 1.1), 0.7)); } return d; };
  // planes turned to the left take light from the breaking water; others stay dark with a few grey cuts
  a += face([[642, 632], [674, 612], [668, 700], [622, 694]], 7, 2.6) + face([[702, 570], [736, 560], [724, 650], [684, 640]], 7, 2.8) + face([[764, 528], [800, 516], [792, 600], [744, 596]], 8, 2.8) + face([[742, 612], [790, 612], [776, 690], [716, 690]], 8, 2.4) + face([[832, 560], [868, 552], [862, 640], [812, 650]], 7, 2.2);
  b += face([[810, 520], [900, 518], [896, 546], [840, 548]], 9, 2.2) + face([[880, 556], [934, 536], [950, 620], [880, 640]], 9, 2.2) + face([[950, 540], [984, 546], [1006, 640], [966, 640]], 7, 2.2) + face([[1014, 584], [1056, 596], [1070, 680], [1020, 690]], 8, 2.2) + face([[1090, 644], [1146, 666], [1150, 720], [1086, 720]], 8, 2.2) + face([[880, 652], [952, 636], [960, 720], [880, 720]], 10, 2) + face([[800, 660], [866, 652], [866, 730], [790, 730]], 9, 2);
  fillP(b, MID); fillP(a, PAPER);
}

// ---- foam: ragged puffs of very mixed size; grey underneath, paper on top, curled ink cuts ----
const puff = (x, y, s) => { const n = 5 + Math.floor(rand() * 3), a = r(0, 6.28); let d = "", p; for (let k = 0; k <= n; k++) { const b = a + k * 6.2832 / n, R = s * r(0.72, 1.15), v = k === n ? p : [x + Math.cos(b) * R * 1.15, y + Math.sin(b) * R * 0.85]; if (!k) p = v; const g = s * r(0.5, 0.75); d += k ? `A${f(g)} ${f(g)} 0 0 1 ${q(v)}` : `M${q(v)}`; } return d + "Z"; };
const curl = (x, y, s) => { const a = r(-0.6, 0.6), P = [[-0.7, 0.35], [-0.1, 0.62], [0.55, 0.3], [0.6, -0.25]].map(([u, v]) => [x + (u * Math.cos(a) - v * Math.sin(a)) * s, y + (u * Math.sin(a) + v * Math.cos(a)) * s * 0.85]); return ribbon(P, gouge(clamp(s * 0.09, 0.8, 2.4))); };
function foam(place, n) { let g = "", w = "", c = ""; for (let i = 0; i < n; i++) { const [x, y, k] = place(i / n), s = (5 + 25 * Math.pow(rand(), 2.6)) * k; g += puff(x + 2, y + s * 0.45 + 3, s * 1.02); w += puff(x, y, s); if (s > 8) c += curl(x, y, s); } fillP(g, MID); fillP(w, PAPER); fillP(c, INK); }

// ---- keeper's house, then the tower ----
push(`<g stroke-linejoin="round"><path d="M925 542V474L962 442 1000 474V552Z" fill="${INK}"/><path d="M932 538V478L962 452V544Z" fill="${PAPER}"/><path d="M962 450L994 478V546L962 544Z" fill="${MID}"/>
<path d="M915 480L962 437 1010 480 1003 486 962 450 922 486Z" fill="${INK}"/><path d="M976 452V426H990V466Z" fill="${INK}"/><path d="M940 494H954V514H940ZM972 494H986V514H972Z" fill="${INK}"/><path d="M943 497H946V511H943ZM948 497H951V511H948ZM975 497H978V511H975ZM980 497H983V511H980Z" fill="${PAPER}"/></g>`);
{
  const T = 206, B = 524, wt = 33, wb = 56, hw = (y) => lerp(wt, wb, Math.pow((y - T) / (B - T), 1.25));
  const side = (s, a, b) => Array.from({ length: 13 }, (_, i) => { const y = lerp(a, b, i / 12); return [LX + s * hw(y), y]; });
  fillP(poly([...side(-1, T, B).map(([x, y]) => [x - 4, y]), ...side(1, T, B).reverse().map(([x, y]) => [x + 4, y])]), INK);
  fillP(poly([...side(-1, T, B), ...side(1, T, B).reverse()]), PAPER);
  // two dark bands, bowed because we look up at them
  for (const [a, b] of [[262, 326], [396, 462]]) { const c = (y, s) => `${f(LX + s * hw(y))} ${y}`; push(`<path d="M${c(a, -1)}Q${LX} ${a - 9} ${c(a, 1)}L${c(b, 1)}Q${LX} ${b - 6} ${c(b, -1)}Z" fill="${INK}"/>`); }
  // shading: short level cuts that thicken towards the right edge
  let ink = "", mid = "", pap = "";
  for (let y = T + 5; y < B - 3; y += 6.2) {
    const w = hw(y), dark = (y > 262 && y < 326) || (y > 396 && y < 462), x0 = LX + w * r(-0.02, 0.22), bow = lerp(-3, 4, (y - T) / (B - T));
    const p = Array.from({ length: 4 }, (_, i) => { const x = lerp(x0, LX + w * 0.99, i / 3); return [x, y + bow * (1 - ((x - LX) / w) ** 2) - bow * 0.5]; });
    if (dark) { pap += ribbon([[LX - w * 0.93, y], [LX - w * 0.6, y], [LX - w * r(0.3, 0.5), y]], (t) => 2 * (1 - t)); mid += ribbon(p.slice(1).map(([x, yy]) => [x - w * 0.25, yy]), gouge(1.3)); }
    else ink += ribbon(p, (t) => 0.3 + 2.3 * t);
  }
  fillP(ink, INK); fillP(mid, MID); fillP(pap, PAPER);
  push(`<path d="M842 524V492Q850 480 858 492V524Z" fill="${INK}"/><path d="M845 352Q850 344 855 352V370H845ZM846 234Q850 228 854 234V248H846Z" fill="${INK}"/>`);
  // gallery on brackets, rail, lantern room, dome
  push(`<path d="M${LX - 34} 212L${LX - 50} 194H${LX + 50}L${LX + 34} 212Z" fill="${INK}"/><path d="M${LX - 40} 200l7 9M${LX - 26} 200l5 9M${LX - 12} 200l3 9" stroke="${PAPER}" stroke-width="2.4"/>
<path d="M${LX - 54} 189H${LX + 54}V196H${LX - 54}Z" fill="${INK}"/><path d="M${LX - 52} 170H${LX + 52}M${LX - 52} 180H${LX + 52}${[-51, -37, 37, 51].map((d) => `M${LX + d} 168V190`).join("")}" stroke="${INK}" stroke-width="3"/>
<path d="M${LX - 28} 190V128H${LX + 28}V190Z" fill="${INK}"/><path d="M${LX - 24} 186V132H${LX + 24}V186Z" fill="${PAPER}"/>
<path d="M${LX - 9} 186V132M${LX + 9} 186V132M${LX - 24} 150H${LX + 24}M${LX - 24} 168H${LX + 24}" stroke="${INK}" stroke-width="2.6"/>
<path d="M${LX - 11} ${LY + 13}Q${LX - 15} ${LY} ${LX - 11} ${LY - 13}H${LX + 11}Q${LX + 15} ${LY} ${LX + 11} ${LY + 13}Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
<path d="M${LX - 36} 130Q${LX - 30} 100 ${LX} 90Q${LX + 30} 100 ${LX + 36} 130Z" fill="${INK}"/><path d="M${LX - 27} 124Q${LX - 22} 106 ${LX - 5} 98Q${LX - 15} 110 ${LX - 17} 124Z" fill="${MID}"/><path d="M${LX} 92V62" stroke="${INK}" stroke-width="4"/><circle cx="${LX}" cy="84" r="6" fill="${INK}"/>`);
}

// ---- the great wave: back edge and hollow face, blended ----
const back = chain([[[-80, 720], [120, 640], [210, 210], [470, 176]], [[470, 176], [590, 160], [668, 226], [676, 330]]]);
const face = chain([[[430, 800], [360, 640], [330, 372], [500, 318]], [[500, 318], [560, 300], [618, 320], [640, 372]]]);
fillP(poly([...sample(back), ...sample(face).reverse()]), INK);
const waveAt = (u, t) => { const a = back(t), b = face(t); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
{
  // hollow of the wave: dark, with grey cuts that sweep down the barrel
  const inner = chain([[[640, 372], [600, 470], [600, 560], [700, 660]], [[700, 660], [700, 720], [640, 800], [560, 820]]]);
  fillP(poly([...sample(face), ...sample(inner)]), INK);
  let g = "";
  for (let i = 1; i < 24; i++) { const u = i / 24, t0 = r(0.02, 0.1), t1 = r(0.66, 0.95) - u * 0.25; g += ribbon(Array.from({ length: 7 }, (_, k) => { const t = lerp(t0, t1, k / 6), a = face(1 - t * 0.98), b = inner(t); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }), gouge(4.6 * (1 - u * 0.55), 0.9)); }
  fillP(g, MID);
  let pap = "", mid = "";
  const N = 40;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N; let t = r(-0.05, 0.05);
    while (t < 0.97) {
      const l = r(0.14, 0.42), e = Math.min(0.985, t + l), m = (t + e) / 2;
      const lit = clamp(1.12 - Math.abs(u - 0.2) * 1.5 + (m - 0.45) * 0.55 + (nz(u * 7, m * 5) - 0.5) * 0.9), gap = Math.hypot(waveAt(0, m)[0] - waveAt(1, m)[0], waveAt(0, m)[1] - waveAt(1, m)[1]) / N;
      const c = ribbon(Array.from({ length: 6 }, (_, k) => waveAt(u, lerp(t, e, k / 5))), gouge(gap * 0.5 * lerp(0.35, 0.95, lit)));
      if (lit > 0.42) pap += c; else mid += c;
      t = e + r(0.004, 0.03);
    }
  }
  fillP(mid, MID); fillP(pap, PAPER);
}
// foam torn off the lip: lobes with ink cuts, then drops blown ahead of it
{
  let dots = "", drip = "";
  for (let i = 0; i < 30; i++) { const u = r(0, 1), p = waveAt(u, 0.985), l = r(20, 84), a = 1.5 + r(-0.25, 0.4); drip += ribbon(Array.from({ length: 4 }, (_, k) => [p[0] + Math.cos(a) * l * k / 3 - k * k * 1.8, p[1] - 6 + Math.sin(a) * l * k / 3]), (t) => 7.5 * (1 - t) + 0.6); }
  fillP(drip, PAPER);
  foam((v) => { const t = lerp(0.46, 0.99, Math.pow(v, 0.8)), p = back(t), o = r(-1, 1); return [p[0] + o * 10 * t + 4, p[1] + o * 13 - 4, 0.55 + t * 0.75]; }, 74);
  for (let i = 0; i < 90; i++) { const t = r(0.35, 1), p = back(t), d = 16 + 90 * Math.pow(rand(), 1.7), a = -0.9 + r(-0.7, 0.7), s = r(1.2, 4.6); const x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d; dots += `M${f(x - s)} ${f(y)}q${f(s)} ${f(-s * 1.6)} ${f(2 * s)} ${f(-s * 0.4)}q${f(-s * 0.2)} ${f(s * 1.6)} ${f(-2 * s)} ${f(s * 0.4)}z`; }
  fillP(dots, PAPER);
}

// ---- foreground swells ----
for (const [y0, amp, ph, n, seed] of [[676, 26, 0.6, 9, 2], [728, 32, 2.4, 10, 5]]) {
  const top = (x) => y0 - amp * Math.sin(x / 178 + ph) - amp * 0.45 * Math.sin(x / 71 + ph * 2);
  const P = []; for (let x = -20; x <= W + 20; x += 20) P.push([x, top(x)]);
  push(`<path d="M-20 ${H}L${P.map(q).join("L")}L${W + 20} ${H}Z" fill="${INK}"/>`);
  let pap = "", mid = "";
  for (let i = 0; i < n; i++) { let x = r(-60, 0); while (x < W) { const l = r(60, 210), pts = Array.from({ length: 6 }, (_, k) => { const X = x + l * k / 5; return [X, top(X) + 5 + i * 8.5 * (1 + 0.35 * Math.sin(X / 120 + seed)) ]; }), slope = top(x + l / 2 + 15) - top(x + l / 2 - 15), lit = slope < 0 ? 1 : 0.35, w = clamp(4.4 - i * 0.34, 1, 5) * r(0.6, 1); if (i === 0 || (lit === 1 && rand() < 0.62)) pap += ribbon(pts, gouge(w)); else if (rand() < 0.85) mid += ribbon(pts, gouge(w)); x += l + r(4, 16); } }
  fillP(mid, MID); fillP(pap, PAPER);
}
// white water where swell meets rock
foam((v) => { const x = 585 + v * 600; return [x + r(-14, 14), 686 - 24 * Math.exp(-(((x - 690) / 70) ** 2)) + Math.max(0, x - 980) * 0.13 + r(-9, 9), 0.55 + 0.7 * nz(x / 60, 3)]; }, 70);
push(`</g></g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#15191c" opacity="0.4">thira-gallery · 167</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
