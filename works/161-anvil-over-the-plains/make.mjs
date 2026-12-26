// 161 — Anvil Over the Plains
// A cumulonimbus painted in loose strokes. The cloud is a pile of spheres in 3D; each stroke is
// shaded from the slope it lands on, with a shadow ray towards a low sun on the left.
// Generates art.svg. Run: node make.mjs
const SEED = 16107;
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

const HZ = 668; // horizon
// ---- cloud: big spheres up a tower, smaller ones budding from their surfaces ----
const balls = [];
const bud = (x, y, z, R, depth) => {
  balls.push([x, y, z, R]);
  if (!depth) return;
  const n = depth === 2 ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = r(0, 6.283), e = r(-0.1, 0.9), k = R * r(0.34, 0.5);
    const nx = Math.cos(a) * Math.sqrt(1 - e * e), ny = Math.sin(a) * Math.sqrt(1 - e * e);
    if (ny > 0.55) continue;
    bud(x + nx * R * 0.86, y + ny * R * 0.86, z + e * R * 0.86, k, depth - 1);
  }
};
[[690, 392, 0, 104], [570, 398, 10, 84], [826, 392, 0, 96], [950, 404, -20, 74], [466, 420, -10, 54], [1050, 420, -30, 48],
 [640, 286, 0, 108], [786, 288, -10, 108], [900, 300, -30, 74], [540, 312, -20, 62], [710, 196, 10, 106], [590, 196, -20, 74], [830, 194, -30, 84], [650, 128, -30, 80], [778, 122, -30, 84], [900, 140, -50, 66], [540, 134, -50, 56]].forEach((b) => bud(...b, 2));
const BASE = 446;
const L = (() => { const l = [-0.78, -0.4, 0.48], n = Math.hypot(...l); return l.map((v) => v / n); })();
const hit = (x, y) => {
  let bz = -1e9, b = null;
  for (const s of balls) { const dx = x - s[0], dy = y - s[1], q = s[3] * s[3] - dx * dx - dy * dy; if (q > 0) { const z = s[2] + Math.sqrt(q); if (z > bz) { bz = z; b = s; } } }
  return b && { z: bz, n: [(x - b[0]) / b[3], (y - b[1]) / b[3], (bz - b[2]) / b[3]], s: b };
};
const shade = (x, y, h) => {
  let lit = clamp(h.n[0] * L[0] + h.n[1] * L[1] + h.n[2] * L[2]), block = 0;
  for (const s of balls) {
    if (s === h.s) continue;
    const o = [x - s[0] + h.n[0] * 2, y - s[1] + h.n[1] * 2, h.z - s[2] + h.n[2] * 2];
    const b = o[0] * L[0] + o[1] * L[1] + o[2] * L[2], c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - s[3] * s[3], d = b * b - c;
    if (d > 0 && -b + Math.sqrt(d) > 0) block = Math.max(block, clamp(Math.sqrt(d) / (s[3] * 0.55)));
  }
  return lit * (1 - 0.86 * block);
};
const CL = [[0, rgb("#1f2c3b")], [0.2, rgb("#3a4c5e")], [0.42, rgb("#7d8288")], [0.62, rgb("#d9a987")], [0.8, rgb("#fbd9a6")], [1, rgb("#fff6e0")]];

// ---- the anvil: a fibrous sheet blown to the right, top edge and under edge as curves ----
const anTop = (x) => 50 + 34 * Math.pow(Math.abs((x - 760) / 560), 2) + 10 * fbm(x / 90, 3);
const anBot = (x) => (x < 720 ? lerp(96, 200, smooth(150, 640, x)) : lerp(200, 132, smooth(820, 1260, x))) + 26 * (fbm(x / 60, 8) - 0.5);
const inAnvil = (x, y) => x > 150 + 60 * nz(y / 9, 4) && y > anTop(x) && y < anBot(x);

const flash = [612, 452];
function colour(x, y) { // returns [rgb, angle, kind]
  if (y >= HZ) {
    const d = (y - HZ) / (H - HZ), sun = smooth(980, 160, x + d * 160 + 160 * (fbm(x / 160, y / 26) - 0.5));
    const furrow = smooth(0.35, 0.75, nz(x / 120, Math.sqrt(d) * 13));
    let c = mix(rgb("#3b3a2c"), rgb("#e8ab3d"), sun * (0.62 + 0.38 * nz(x / 34, y / 7)));
    c = mix(c, rgb("#5d3b1c"), furrow * 0.42 * smooth(0, 0.35, d));
    c = mix(c, rgb("#f9dc8b"), smooth(0.1, 0, d) * sun * 0.7);
    c = mix(c, rgb("#1f211d"), smooth(0.55, 1.1, d) * 0.6);
    const road = 292 + 150 * d * d + 40 * d, half = 3 + 52 * d;
    if (Math.abs(x - road) < half) c = mix(rgb("#c99b62"), rgb("#6b4a2c"), 0.35 + 0.9 * smooth(0.3, 1.2, d) - (Math.abs(Math.abs(x - road) / half - 0.5) < 0.18 ? 0.32 : 0));
    else if (d > 0.3) return [mix(c, nz(x / 14, 5) > 0.5 ? rgb("#f3c353") : rgb("#4c3a1c"), (0.2 + 0.4 * sun) * nz(x / 9, y / 30) * 1.3), -1.57 + r(-0.35, 0.2), "w"];
    return [c, clamp((x - 560) / 900, -0.7, 0.7) * smooth(0.05, 0.9, d) * 0.9 + r(-0.05, 0.05), "g"];
  }
  // open sky: warm and clear low on the left, slate on the right
  const t = y / HZ;
  let c = ramp([[0, rgb("#35596b")], [0.45, rgb("#7ba2a4")], [0.8, rgb("#e6cf9f")], [1, rgb("#f7d189")]], t + 0.08 * (fbm(x / 220, y / 50) - 0.5));
  c = mix(c, ramp([[0, rgb("#2b4453")], [0.6, rgb("#4a5f69")], [1, rgb("#8b8d80")]], t), smooth(260, 980, x + 120 * (fbm(x / 200, y / 70) - 0.5)));
  let ang = r(-0.12, 0.05), kind = "s";
  // rain under the base
  if (y > BASE - 20) {
    const lean = (y - BASE) * 0.2, xx = x + lean, col = 0.55 + 0.45 * nz(xx / 17, 1);
    const den = smooth(560, 720, xx) * smooth(1120, 960, xx) * col;
    c = mix(c, mix(rgb("#26343f"), rgb("#6f7f82"), nz(xx / 11, y / 160) * smooth(BASE, HZ, y)), den * 0.95);
    if (den > 0.25) { ang = 1.77 + r(-0.03, 0.03); kind = "r"; }
    const shelf = smooth(400, 520, x) * smooth(1110, 1000, x) * smooth(BASE + 60, BASE, y + 22 * nz(x / 40, 2));
    c = mix(c, rgb("#1c2733"), shelf * 0.92);
  }
  const front = y > 118 + 46 * nz(x / 50, 11) + Math.abs(x - 720) * 0.16 && x > 440 && x < 1000;
  if (inAnvil(x, y) && !(front && hit(x, y))) {
    const u = (y - anTop(x)) / (anBot(x) - anTop(x)), fib = fbm(x / 130, y / 7);
    const v = clamp(0.92 - u * 0.62 - smooth(420, 1200, x) * 0.42 + (fib - 0.5) * 0.7);
    return [ramp(CL, v), (x < 720 ? 0.06 : -0.05) + r(-0.05, 0.05), "a"];
  }
  if (y < BASE + 8 * nz(x / 30, 6)) {
    const wx = x + 14 * (fbm(x / 26, y / 26) - 0.5), wy = y + 14 * (fbm(x / 26 + 40, y / 26) - 0.5), h = hit(wx, wy);
    if (h) {
      let v = shade(wx, wy, h) * 0.98 + 0.1 + 0.1 * clamp(-h.n[1]) + 0.1 * (nz(x / 9, y / 9) - 0.5);
      v += 0.2 * clamp(h.n[0]) + 0.1;
      v *= lerp(1, 0.3, smooth(340, BASE, y)) * lerp(0.74, 1, smooth(120, 230, y));
      v += 0.42 * Math.exp(-(((x - flash[0]) / 90) ** 2 + ((y - flash[1]) / 60) ** 2));
      return [ramp(CL, clamp(v)), Math.atan2(h.n[0], -h.n[1]) + r(-0.3, 0.3), "c"];
    }
  }
  return [c, ang, kind];
}

// ---- farm on the horizon: silo, barn, trees, all lit from the left ----
const farm = `<g transform="translate(236 ${HZ + 10})">
<path d="M-62 0q-4 -20 8 -24q4 -14 18 -10q14 -8 20 6q12 4 8 28z" fill="#2f3a2a"/><path d="M-58 -4q-2 -14 8 -18q4 -10 14 -8q-8 8 -8 26z" fill="#7d7a3a"/>
<path d="M0 0V-24L17 -40L34 -24V0Z" fill="#b8432c"/><path d="M34 0V-24L17 -40H62L79 -24V0Z" fill="#6d2a22"/><path d="M17 -41H62L80 -24H34Z" fill="#46393a"/><path d="M11 0V-15H23V0Z" fill="#3a1a17"/><path d="M-2 -23L17 -41L36 -23" fill="none" stroke="#f7e3bd" stroke-width="2"/>
<path d="M88 0V-56Q99 -70 110 -56V0Z" fill="#8d8a80"/><path d="M88 0V-56Q92 -64 98 -65V0Z" fill="#fff0cd"/><path d="M88 -44H110M88 -30H110M88 -16H110" stroke="#5b5a55" stroke-width="1"/>
<path d="M-70 1H122" stroke="#4a3a1e" stroke-width="3"/></g>`;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Anvil Over the Plains</title>
<defs>
  <linearGradient id="u" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#3b5c6c"/><stop offset="0.6" stop-color="#8fa8a0"/><stop offset="1" stop-color="#dcc592"/></linearGradient>
  <filter id="b" x="-60%" y="-20%" width="220%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="paint" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.5 0.7" numOctaves="2" seed="9"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.85  0 0 0 0.28 -0.09" result="g"/>
    <feMerge><feMergeNode in="d"/><feMergeNode in="g"/></feMerge>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#u)"/><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="#4a3f26"/>
<g filter="url(#paint)" fill="none" stroke-linecap="round">`);

// ---- strokes, large to small; same-colour strokes of a pass share one path ----
const passes = [[1500, 30, 46], [3400, 13, 26], [5200, 5.5, 13]];
passes.forEach(([n, wd, len], pi) => {
  const groups = new Map();
  let made = 0, tries = 0;
  while (made < n && tries++ < n * 6) {
    const x = r(-10, W + 10), y = r(-10, H + 10), [c0, a, k] = colour(x, y);
    if (pi === 2 && k === "s" && rand() < 0.75) continue; // leave the open sky loose
    const j = r(-9, 9), c = c0.map((v) => Math.round((v + j) / 12) * 12);
    const l = len * (k === "s" || k === "a" ? 1.7 : k === "r" ? 2.4 : k === "g" ? 1.3 : k === "w" ? 1.6 : 0.85) * r(0.7, 1.2);
    let dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2;
    if (y < HZ && y + Math.abs(dy) + wd / 2 > HZ) { if (pi) dy = Math.min(Math.abs(dy), 2) * Math.sign(dy); }
    const bow = k === "c" ? l * 0.16 : 0;
    const key = hex(c), d = `M${Math.round(x - dx)} ${Math.round(y - dy)}q${Math.round(dx + dy * bow / l * 2)} ${Math.round(dy - dx * bow / l * 2)} ${Math.round(dx * 2)} ${Math.round(dy * 2)}`;
    (groups.get(key) || groups.set(key, []).get(key)).push(d); made++;
  }
  const list = [...groups].sort(() => rand() - 0.5);
  for (const [c, d] of list) push(`<path d="${d.join("")}" stroke="${c}" stroke-width="${wd}"/>`);
});
push(farm);
push(`</g>`);

// ---- lightning ----
const jag = (a, b, amp) => { let p = [a, b]; while (amp > 1.2) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const A = p[i - 1], B = p[i]; q.push([(A[0] + B[0]) / 2 + r(-amp, amp), (A[1] + B[1]) / 2 + r(-amp, amp) * 0.4], B); } p = q; amp *= 0.52; } return p; };
const line = (p) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L");
const bolt = jag([612, 446], [548, HZ + 5], 30);
let br = "";
for (const [i, dx, dy] of [[10, -70, 60], [22, 52, 74], [34, -58, 50], [43, 34, 40]]) { const s = bolt[Math.min(i, bolt.length - 8)]; br += line(jag(s, [s[0] + dx, s[1] + dy], 13)); }
push(`<g fill="none" stroke-linejoin="round" stroke-linecap="round">
<path d="${line(bolt)}" stroke="#ffe9c4" stroke-width="26" opacity="0.55" filter="url(#b)"/>
<path d="${br}" stroke="#fff1d6" stroke-width="1.5" opacity="0.85"/>
<path d="${line(bolt)}" stroke="#fffaf0" stroke-width="4"/></g>
<ellipse cx="548" cy="${HZ + 8}" rx="90" ry="9" fill="#ffe7b0" opacity="0.5" filter="url(#b)"/>`);


push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 161</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
