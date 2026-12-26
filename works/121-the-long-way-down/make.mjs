// 121 — The Long Way Down
// A spiral staircase seen from the top of its well. Every tread, fascia, baluster and rail is a real
// 3D point on a helix, projected through one camera and painted from the bottom of the shaft upwards.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12101;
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
const f = (n) => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Camera: hangs in the well, a little off the axis, looking straight down
const F = 860, CX = 690, CY = 430, EX = 0.42, EY = 0.3;
const P = (x, y, z) => [CX + (F * (x - EX)) / z, CY + (F * (y - EY)) / z];
const pol = (r, a, z) => P(r * Math.cos(a), r * Math.sin(a), z);
const S = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts) => "M" + pts.map(S).join("L") + "Z";
const arc = (r, a, b, z, n = 3) => Array.from({ length: n + 1 }, (_, i) => pol(r, a + ((b - a) * i) / n, z));

// Stair
const N = 24, TURNS = 6.2, PITCH = 3.3, RI = 1.5, RO = 3.3, Z0 = 1.75, RAIL = 0.95;
const steps = Math.round(N * TURNS), dz = PITCH / N, da = TAU / N, A0 = -2.2;
const ang = (i) => A0 + i * da, dep = (i) => Z0 + i * dz;
const LIGHT = -2.35; // window light arrives from the upper left

const ramp = [[0, [16, 38, 46]], [0.3, [38, 78, 86]], [0.55, [120, 143, 134]], [0.78, [214, 203, 174]], [1, [250, 240, 217]]];
function tone(v) {
  v = clamp(v);
  let k = 1; while (k < ramp.length - 1 && ramp[k][0] < v) k++;
  const [a, ca] = ramp[k - 1], [b, cb] = ramp[k], t = (v - a) / (b - a);
  return "#" + ca.map((c, i) => Math.round(c + (cb[i] - c) * t).toString(16).padStart(2, "0")).join("");
}

const out = [];
const push = (s) => out.push(s);
const zEnd = dep(steps);
const [bx, by] = P(0, 0, zEnd);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Long Way Down</title>
<defs>
  <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${f(bx)}" cy="${f(by)}" r="330"><stop offset="0" stop-color="#ffc56b" stop-opacity=".75"/><stop offset=".3" stop-color="#f0a04a" stop-opacity=".34"/><stop offset="1" stop-color="#f0a04a" stop-opacity="0"/></radialGradient>
  <radialGradient id="floor"><stop offset="0" stop-color="#fff0c4"/><stop offset=".6" stop-color="#ffcf7d"/><stop offset="1" stop-color="#c9853e"/></radialGradient>
  <linearGradient id="vig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".16"/><stop offset=".45" stop-color="#0c2027" stop-opacity="0"/><stop offset="1" stop-color="#0c2027" stop-opacity=".5"/></linearGradient>
  <filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .15  0 0 0 0 .16  0 0 0 -1.1 .62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#12272e"/>`);

// Hall floor: a compass star in two marbles
const fr = (F * 3.2) / zEnd;
push(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(fr)}" fill="url(#floor)"/>`);
for (const R of [1.28, 1.16]) push(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f((F * R) / zEnd)}" fill="none" stroke="#7a4a24" stroke-width="${R > 1.2 ? 2 : 0.8}"/>`);
for (let k = 0; k < 16; k++) {
  const a = (k / 16) * TAU, L = k % 2 ? 0.62 : k % 4 ? 0.84 : 1.12, w = 0.2;
  const tip = pol(L, a, zEnd), c = P(0, 0, zEnd), s1 = pol(w, a - TAU / 32, zEnd), s2 = pol(w, a + TAU / 32, zEnd);
  push(`<path d="${poly([c, s1, tip])}" fill="#7a4a24"/><path d="${poly([c, s2, tip])}" fill="#d8954a"/>`);
}

// One figure on the second flight, leaning over the rail to look down
const FIG = 40;

const pieces = []; // drawn deepest first
function tread(i) {
  const a = ang(i), b = a + da, z = dep(i), d = i / steps;
  const facing = 0.5 + 0.5 * Math.cos(a + da / 2 - LIGHT + Math.PI); // the far side of the well catches the window
  const v = clamp((0.36 + 0.62 * facing) * (1 - 0.62 * d) + (d > 0.7 ? (d - 0.7) * 0.7 : 0));
  // the wall behind the first flights
  if (i < N * 2.2) {
    const wv = v * 0.62;
    push(`<path d="${poly([...arc(RO, a, b, z), ...arc(RO, b, a, Math.max(0.6, z - PITCH))])}" fill="${tone(wv)}" stroke="${tone(wv)}"/>`);
  }
  push(`<path d="${poly([...arc(RI, a, b + 0.012, z), ...arc(RO, b + 0.012, a, z)])}" fill="${tone(v)}"/>`);
  // the riser above throws a wedge of shade on the tread
  const sh = 0.16 + 0.3 * clamp(0.5 + 0.5 * Math.sin(a - LIGHT));
  push(`<path d="${poly([...arc(RI, a, a + da * sh * 0.8, z, 1), ...arc(RO, a + da * sh, a, z, 1)])}" fill="${tone(v * 0.55)}"/>`);
  if (i < N * 4) { // worn brass nosing and a stone joint
    const q = [pol(RI + 0.06, b - 0.022, z), pol(RO, b - 0.012, z)];
    push(`<path d="M${S(q[0])}L${S(q[1])}" stroke="${tone(v + 0.16)}" stroke-width="${f(16 / z)}"/>`);
    if (i < N * 1.6) for (let k = 0; k < 2; k++) {
      const r0 = 1.8 + rand() * 1.2, aa = a + da * (0.45 + rand() * 0.4);
      push(`<path d="M${S(pol(r0, aa, z))}L${S(pol(r0 + 0.25 + rand() * 0.5, aa + (rand() - 0.5) * 0.05, z))}" stroke="${tone(v * 0.86)}" stroke-width="1.4" fill="none"/>`);
    }
  }
  // fascia: the inner edge of the flight, seen from inside the well
  const inn = 0.5 + 0.5 * Math.cos(a + da / 2 - LIGHT + Math.PI);
  const fv = clamp((0.2 + 0.6 * inn) * (1 - 0.55 * d) + (d > 0.6 ? (d - 0.6) * 0.8 : 0));
  push(`<path d="${poly([...arc(RI, a, b + 0.012, z, 2), ...arc(RI, b + 0.012, a, z + 0.4, 2)])}" fill="${tone(fv)}"/>`);
  push(`<path d="M${arc(RI, a, b, z + 0.07, 2).map(S).join("L")}M${arc(RI, a, b, z + 0.33, 2).map(S).join("L")}" fill="none" stroke="${tone(fv * 0.6)}" stroke-width="${f(9 / z)}"/>`);
}
function rail(j) {
  const a = ang(j), z = dep(j), d = j / steps, R = RI + 0.09;
  let bal = "";
  for (const t of [0.25, 0.75]) { const aa = a + da * t, zz = z; bal += `M${S(pol(R, aa, zz))}L${S(pol(R, aa, zz - RAIL))}`; }
  push(`<path d="${bal}" stroke="#0d1f25" stroke-width="${f(clamp(22 / z, 0.7, 9))}" stroke-linecap="round"/>`);
  if (j < N * 3) push(`<path d="${bal}" stroke="#6f8f8d" stroke-width="${f(5 / z)}" transform="translate(-1 -1)" opacity=".7"/>`);
  for (const t of [0.25, 0.75]) if (j < N * 3.4) { const k = pol(R, a + da * t, z - 0.45 - dz * t); push(`<circle cx="${f(k[0])}" cy="${f(k[1])}" r="${f(30 / z)}" fill="#0d1f25"/>`); }
  const seg = (rr, w, c, o = 1) => {
    const side = (q) => Array.from({ length: 5 }, (_, k) => pol(rr + q, a + (da * k) / 4 * 1.04, z + (dz * k) / 4 * 1.04 - RAIL));
    push(`<path d="${poly([...side(-w / 2), ...side(w / 2).reverse()])}" fill="${c}" opacity="${o}"/>`);
  };
  const lit = 0.5 + 0.5 * Math.cos(a - LIGHT + Math.PI);
  seg(R, 0.115, "#4a2413"); seg(R - 0.01, 0.075, lit > 0.5 ? "#b8672f" : "#8a4722");
  seg(R - 0.022, 0.02, "#ffd9a0", f(0.35 + 0.6 * lit));
}

// The walker: hem, shoulders, hat are rings at different heights, so the body leans with the lens
function figure() {
  const i = FIG, a = ang(i) + da * 0.5, z = dep(i), R = 1.98;
  const px = R * Math.cos(a), py = R * Math.sin(a);
  const t = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)]; // walking direction is down (+angle)
  const lean = (h) => -0.3 * clamp((h - 0.8) / 0.9) ** 1.2;
  const at = (u, v0, h) => { const v = v0 + lean(h); return P(px + t[0] * u + n[0] * v, py + t[1] * u + n[1] * v, z - h); };
  const ring = (ru, rv, h, u0 = 0, v0 = 0, m = 22) => Array.from({ length: m }, (_, k) => at(u0 + ru * Math.cos((k / m) * TAU), v0 + rv * Math.sin((k / m) * TAU), h));
  const hull = (pts) => { // monotone chain
    const p = [...pts].sort((q, w) => q[0] - w[0] || q[1] - w[1]);
    const cr = (o, q, w) => (q[0] - o[0]) * (w[1] - o[1]) - (q[1] - o[1]) * (w[0] - o[0]);
    const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(p), ...half([...p].reverse())];
  };
  // cast shadow, thrown away from the window
  const sd = [Math.cos(LIGHT + Math.PI), Math.sin(LIGHT + Math.PI)];
  const shp = [...ring(0.3, 0.3, 0)];
  for (const q of [0.4, 0.8]) for (let k = 0; k < 16; k++) shp.push(P(px + sd[0] * q + 0.27 * Math.cos(k / 16 * TAU), py + sd[1] * q + 0.27 * Math.sin(k / 16 * TAU), z));
  push(`<path d="${poly(hull(shp))}" fill="#10272e" opacity=".55" filter="url(#b)"/>`);
  // shoes
  for (const [u, v] of [[0.34, -0.1], [-0.2, 0.12]]) push(`<path d="${poly(ring(0.17, 0.065, 0.06, u, v))}" fill="#1b1512"/>`);
  // coat: hem to shoulder
  push(`<path d="${poly(hull([...ring(0.33, 0.33, 0.45), ...ring(0.17, 0.27, 1.38)]))}" fill="#8f1d1c"/>`);
  for (let k = 0; k < 9; k++) { const q = (k / 9) * TAU + 0.2; push(`<path d="M${S(at(0.32 * Math.cos(q), 0.32 * Math.sin(q), 0.46))}L${S(at(0.17 * Math.cos(q), 0.25 * Math.sin(q), 1.3))}" stroke="#641113" stroke-width="3"/>`); }
  // the arm on the rail side, hand on the wood
  const limb = (pts, w, c) => push(`<path d="M${S(pts[0])}Q${S(pts[1])} ${S(pts[2])}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`);
  const hand = pol(RI + 0.09, a + 0.17, z + 0.1 - RAIL);
  limb([at(0.02, -0.22, 1.36), at(0.24, -0.26, 1.12), hand], 26, "#8f1d1c");
  limb([at(0.02, -0.22, 1.38), at(0.22, -0.25, 1.14), at(0.28, -0.22, 1.05)], 15, "#cf3a2e");
  push(`<circle cx="${f(hand[0])}" cy="${f(hand[1])}" r="7.5" fill="#e2a679"/>`);
  limb([at(0, 0.22, 1.36), at(-0.12, 0.42, 1.1), at(-0.24, 0.34, 0.8)], 26, "#741416");
  // shoulders
  push(`<path d="${poly(ring(0.17, 0.27, 1.4))}" fill="#c8322a"/><path d="${poly(ring(0.1, 0.2, 1.43, -0.03, -0.02))}" fill="#de4a38"/>`);
  // scarf tail and hat
  push(`<path d="M${S(at(-0.08, 0.02, 1.45))}Q${S(at(-0.4, 0.12, 1.35))} ${S(at(-0.52, -0.06, 1.2))}" fill="none" stroke="#f4d58a" stroke-width="17" stroke-linecap="round"/><path d="M${S(at(-0.3, 0.075, 1.36))}L${S(at(-0.52, -0.06, 1.2))}" stroke="#b98a3a" stroke-width="17" stroke-dasharray="4 9"/>`);
  push(`<path d="${poly(ring(0.225, 0.215, 1.58, 0.02, 0.02))}" fill="#3a0d10" opacity=".5"/>`);
  push(`<path d="${poly(ring(0.215, 0.205, 1.64, 0.03, 0))}" fill="#20303a"/><path d="${poly(ring(0.128, 0.112, 1.7, 0.03, 0))}" fill="#c9a24e"/><path d="${poly(ring(0.118, 0.1, 1.74, 0.03, 0))}" fill="#30454f"/>`);
  const c1 = at(-0.05, 0, 1.75), c2 = at(0.11, 0, 1.75);
  push(`<path d="M${S(c1)}L${S(c2)}" stroke="#16242c" stroke-width="7" stroke-linecap="round"/>`);
}

const LAG = N / 2;
for (let i = steps - 1; i >= -LAG; i--) {
  if (i >= 0) tread(i);
  // soft occlusion thrown on each flight by the flight above it, laid down just before that one is drawn
  if (i >= N && i % 2 === 0) {
    const a = ang(i - N), z = dep(i - N);
    const p = Array.from({ length: 5 }, (_, k) => pol(RI, a - 0.02 + (da * 2.1 * k) / 4, z + dz * k / 2 + 0.2));
    for (const [w, o] of [[0.8, 0.12], [0.42, 0.16], [0.18, 0.2]]) push(`<path d="M${p.map(S).join("L")}" fill="none" stroke="#0a1e25" stroke-width="${f(w * F / z)}" opacity="${o}"/>`);
  }
  const j = i + LAG;
  if (j < steps && j >= 0) { if (j === FIG - 2) figure(); rail(j); }
  if (i === N * 2) push(`<rect width="${W}" height="${H}" fill="url(#glow)"/>`);
}

push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".22"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 121</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
