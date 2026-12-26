// 137 — Watermelon Stone
// Tourmaline prisms on quartz. Each crystal is a real hexagonal prism with a pyramid cap, turned in space:
// far faces are drawn first and seen through the near ones, which adds the internal reflections and the colour zones.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13702;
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
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], t)));
const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
const out = [];
const push = (s) => out.push(s);

const TAU = Math.PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const add = (a, b, k = 1) => a.map((c, i) => c + b[i] * k);
const LIGHT = unit([-0.62, -0.62, 0.48]); // y points down, z to the viewer

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Watermelon Stone</title>
<defs>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="430" cy="250" r="920"><stop offset="0" stop-color="#fdf2df"/><stop offset="0.45" stop-color="#f6d9b8"/><stop offset="1" stop-color="#d99a78"/></radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99e7a" stop-opacity="0"/><stop offset="0.2" stop-color="#d89c78"/><stop offset="1" stop-color="#f3cfa8"/></linearGradient>
  <filter id="b30" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="b8" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 -1.1 0.62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/><rect y="560" width="${W}" height="240" fill="url(#floor)"/>`);

// colour along a crystal: rose at the root, a pale band, then green to the tip
const ZONES = [[0, "#8f0c46"], [0.2, "#de2468"], [0.38, "#ff7f98"], [0.49, "#ffe9c4"], [0.6, "#86dba2"], [0.77, "#0e9a72"], [1, "#03524d"]];
let Z = ZONES;
const zone = (t) => { const ZONES = Z; let i = 0; while (i < ZONES.length - 2 && t > ZONES[i + 1][0]) i++; return mix(ZONES[i][1], ZONES[i + 1][1], clamp((t - ZONES[i][0]) / (ZONES[i + 1][0] - ZONES[i][0]))); };
let gid = 0;
const op = (o) => Math.round(o * 100) / 100;

function crystal(bx, by, len, rad, lean, toward, roll, cap, shift = 0) {
  // axis: lean is the screen angle from vertical, toward tips the crystal to the viewer
  const ax = unit([Math.sin(lean) * Math.cos(toward), -Math.cos(lean) * Math.cos(toward), Math.sin(toward)]);
  const u = unit(cross(ax, [0, 0, 1])), v = cross(ax, u), B = [bx, by, 0];
  const hexa = Array.from({ length: 6 }, (_, i) => { const a = roll + (i / 6) * TAU, q = rad * (i % 2 ? 1 : 0.9); return add(u.map((c) => c * Math.cos(a) * q), v, Math.sin(a) * q); });
  const lo = hexa.map((h) => add(B, h)), hiL = hexa.map((_, i) => len * (1 + 0.035 * Math.sin(i * 2.1 + roll * 3)));
  const hi = hexa.map((h, i) => add(add(B, ax, hiL[i]), h)), apex = add(add(add(B, ax, len + cap), u, rad * 0.16), v, rad * 0.1);
  const total = len + cap, P = (p) => [p[0], p[1]];
  // gradient that runs along the axis in screen space
  const grad = () => {
    const id = `g${gid++}`, tip = add(B, ax, total);
    push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(B[0])}" y1="${f(B[1])}" x2="${f(tip[0])}" y2="${f(tip[1])}">${[0, 0.2, 0.36, 0.48, 0.58, 0.76, 1].map((t) => `<stop offset="${t}" stop-color="${zone(clamp(t + shift))}"/>`).join("")}</linearGradient>`);
    return `url(#${id})`;
  };
  const faces = [];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    for (const q of [[lo[i], lo[j], hi[j], hi[i]], [hi[i], hi[j], apex]]) {
      let n = unit(cross(add(q[1], q[0], -1), add(q[2], q[0], -1)));
      const mid = q.reduce((a, p) => add(a, p), [0, 0, 0]).map((c) => c / q.length), rel = add(mid, add(B, ax, dot(add(mid, B, -1), ax)), -1);
      if (dot(n, rel) < 0) n = n.map((c) => -c);
      faces.push({ q, n, cap: q.length === 3, i });
    }
  }
  const back = faces.filter((F) => F.n[2] <= 0), front = faces.filter((F) => F.n[2] > 0);
  const lum = (n) => { const d = dot(n, LIGHT); return d > 0 ? d * 0.6 - 0.16 : d * 0.75 - 0.16; };
  const outline = (F) => `${poly(F.q.map(P))}Z`;
  // body tint, then the far side seen through it
  const body = grad(), veil = (l) => (l > 0 ? `fill="#fdffe8" opacity="${op(l * 0.5)}"` : `fill="#14083a" opacity="${op(-l * 0.9)}"`);
  push(`<path d="${faces.map(outline).join("")}" fill="${body}"/>`);
  for (const F of back) push(`<path d="${outline(F)}" ${veil(-lum(F.n) * 0.9 - 0.18)}/>`);
  push(`<path d="${back.map(outline).join("")}" fill="none" stroke="#fff" stroke-width="1" opacity="0.32"/>`);
  for (const F of front) {
    const l = lum(F.n);
    push(`<path d="${outline(F)}" fill="${body}" opacity="0.74"/><path d="${outline(F)}" ${veil(l)}/>`);
    if (F.cap) { // refracted copies of the prism edges inside the cap
      const c = F.q.reduce((a, p) => add(a, p), [0, 0, 0]).map((k) => k / 3), s = F.q.map((p) => add(c, add(p, c, -1), 0.56));
      push(`<path d="${poly([F.q[0], s[1], s[2]].map(P))}Z" fill="#8dffc8" opacity="${op(l > 0 ? 0.34 : 0.16)}"/><path d="${poly([F.q[1], s[0], s[2]].map(P))}Z" fill="#06302c" opacity="0.2"/>`);
      continue;
    }
    // prism face: internal reflections are slanted slivers bounded by the face, plus growth lines
    const [a, b, c, d] = F.q, on = (s, t) => { const p = add(a, add(b, a, -1), s), q = add(d, add(c, d, -1), s); return P(add(p, add(q, p, -1), t)); };
    const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let light = "", dark = "", lines = "";
    for (let k = 0; k < 5; k++) {
      const t0 = r(0.08, 0.86), h = r(0.05, 0.2), s0 = r(0, 0.3), s1 = r(0.6, 1), z = r(-0.1, 0.14);
      const g = `${poly([on(s0, t0), on(s1, clamp(t0 + z)), on(s1, clamp(t0 + z + h * 0.5)), on(s0, clamp(t0 + h))])}Z`;
      if (rand() < 0.55) light += g; else dark += g;
    }
    for (let k = 0; k < wide / 8; k++) { const s = r(0.04, 0.96), t0 = r(0, 0.6), p = on(s, t0), q = on(s, Math.min(1, t0 + r(0.2, 0.6))); lines += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`; }
    push(`<path d="${light}" fill="#fff" opacity="${op(l > 0 ? 0.24 : 0.12)}"/><path d="${dark}" fill="#3a0a34" opacity="0.13"/><path d="${lines}" stroke="${l > 0 ? "#fff" : "#2a0a2c"}" stroke-width="0.8" opacity="${l > 0 ? 0.4 : 0.22}"/>`);
    if (l > 0.2) push(`<path d="${poly([on(0.12, 0.05), on(0.3, 0.05), on(0.3, 0.93), on(0.12, 0.97)])}Z" fill="#fff" opacity="0.42"/><path d="${poly([on(0.38, 0.12), on(0.43, 0.12), on(0.43, 0.9), on(0.38, 0.91)])}Z" fill="#fff" opacity="0.32"/>`);
  }
  // crisp lit edges
  const E = front.map(outline).join("");
  push(`<path d="${E}" fill="none" stroke="#fff" stroke-width="${f(1 + rad / 60)}" stroke-linejoin="round" opacity="0.72"/>`);
}

// ---- light thrown on the table, tinted by the stones, and the shadow
push(`<path d="M300 706Q640 640 1010 690Q1240 740 1190 790Q760 800 420 772Z" fill="#7b4a56" opacity="0.5" filter="url(#b30)"/>`);
push(`<path d="M860 700L1090 684L1170 696L900 734Z" fill="#ff4a80" opacity="0.4" filter="url(#b8)"/><path d="M960 706L1190 700L1230 714L950 738Z" fill="#37c08f" opacity="0.28" filter="url(#b8)"/><path d="M1000 706q70 -14 150 -8q-70 4 -150 8Z" fill="#fffbe6" opacity="0.8" filter="url(#b2)"/>`);

// ---- the matrix: a lump of pale feldspar in flat facets, drawn from a small height field
const rock = (cx, cy, rx, ry, hgt, nx, ny, keep) => {
  const V = [], jag = Array.from({ length: 24 }, () => r(0.86, 1.1));
  const rim = (a) => { const k = ((a / TAU + 1) % 1) * 24, i = Math.floor(k); return lerp(jag[i % 24], jag[(i + 1) % 24], k - i); };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = (i / nx) * 2 - 1 + (i && i < nx ? r(-0.5, 0.5) / nx : 0), b = (j / ny) * 2 - 1 + (j && j < ny ? r(-0.5, 0.5) / ny : 0);
    let X = a * Math.sqrt(1 - b * b / 2), Y = b * Math.sqrt(1 - a * a / 2); const d = X * X + Y * Y, g = rim(Math.atan2(Y, X)); X *= g; Y *= g; // square to disc
    const z = Math.max(0, (1 - d)) ** 0.6 * hgt * r(0.72, 1.12);
    V.push([cx + X * rx, cy + Y * ry - z, Y * ry * 2.4 + z * 0.4, z]);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, q = rand() < 0.5 ? [[a, a + 1, a + nx + 1], [a + 1, a + nx + 2, a + nx + 1]] : [[a, a + 1, a + nx + 2], [a, a + nx + 2, a + nx + 1]];
    for (const t of q) {
      const p = t.map((k) => V[k]); if (!keep(p.reduce((s, c) => s + c[1], 0) / 3)) continue;
      let n = unit(cross(add(p[1], p[0], -1).slice(0, 3), add(p[2], p[0], -1).slice(0, 3))); if (n[2] < 0) n = n.map((c) => -c);
      const l = clamp(0.14 + 0.72 * dot(n, LIGHT) + r(-0.07, 0.07)), c = l < 0.5 ? mix("#1d1420", "#57444f", l * 2) : mix("#57444f", "#d9c3b8", l * 2 - 1);
      push(`<path d="${poly(p)}Z" fill="${c}" stroke="${c}" stroke-width="0.7"/>`);
    }
  }
};
rock(590, 684, 400, 80, 96, 22, 9, () => true);

// ---- the cluster, far to near
crystal(480, 650, 420, 38, -0.56, -0.25, 0.3, 38, 0.03);
crystal(560, 640, 470, 44, -0.16, -0.2, 0.7, 44, 0.06);
crystal(700, 650, 430, 50, 0.44, -0.2, 0.9, 50, 0.02);
crystal(700, 650, 480, 36, 0.24, -0.2, 0.4, 36, 0.05);
crystal(446, 680, 360, 52, -0.34, -0.08, 0.1, 52, 0);
crystal(604, 690, 560, 88, 0.05, 0.1, 0.42, 82, 0);
crystal(800, 700, 330, 46, 0.86, 0.1, 0.2, 44, 0.04);
crystal(370, 706, 270, 42, -0.92, 0.12, 0.75, 40, 0.05);
crystal(728, 716, 300, 58, 0.34, 0.3, 0.65, 54, -0.04);
crystal(500, 722, 250, 54, -0.2, 0.34, 0.2, 50, -0.08);
crystal(838, 726, 150, 32, 1.05, 0.2, 0.5, 30, -0.05);
crystal(330, 726, 130, 28, -0.7, 0.3, 0.5, 26, -0.05);
Z = [[0, "#d9c4c4"], [0.4, "#f3e9e4"], [0.8, "#ffffff"], [1, "#ffffff"]];
for (const [x, y, l, w, a] of [[405, 726, 72, 17, -0.4], [600, 730, 100, 24, 0.1], [640, 734, 70, 18, 0.5], [566, 734, 60, 17, -0.45], [790, 730, 70, 18, 0.5], [446, 736, 58, 15, -0.1], [905, 728, 56, 14, 0.7], [262, 726, 46, 12, -0.5]]) crystal(x, y, l, w, a, 0.25, r(0, 1), w * 1.3, 0);
rock(590, 736, 372, 40, 46, 30, 5, () => true);
Z = [[0, "#d9c4c4"], [0.4, "#f3e9e4"], [0.8, "#ffffff"], [1, "#ffffff"]];
for (const [x, y, l, w, a] of [[408, 742, 44, 12, -0.5], [428, 746, 32, 10, 0.2], [690, 744, 50, 14, 0.25], [716, 748, 34, 10, 0.7], [560, 752, 30, 10, -0.2], [838, 738, 36, 11, 0.5]]) crystal(x, y, l, w, a, 0.3, r(0, 1), w * 1.3, 0);
rock(420, 752, 46, 12, 12, 7, 3, () => true); rock(702, 756, 52, 11, 12, 8, 3, () => true); rock(560, 760, 34, 8, 9, 6, 3, () => true); rock(840, 748, 36, 10, 10, 6, 3, () => true);

// a broken tip lying on the table
Z = ZONES;
push(`<path d="M990 762Q1050 742 1130 752Q1130 774 1014 776Z" fill="#7b4a56" opacity="0.5" filter="url(#b8)"/>`);
crystal(984, 746, 84, 20, 1.5, 0.12, 0.35, 22, 0.1);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.14"/>`);
push(`<text x="${W - 22}" y="${H - 14}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#4a2430" opacity="0.45">thira-gallery · 137</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
