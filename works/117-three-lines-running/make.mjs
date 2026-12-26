// 117 — Three Lines, Running
// Each horse is one unbroken brush line: in as dust from the left, round the whole animal, eye and
// all, and out again through the tail. Legs are posed from joints, so every horse is in another beat.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1171;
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const out = [];
const push = (s) => out.push(s);

// Catmull-Rom through control points, n samples per span
function spline(p, n = 12, closed = false) {
  const m = p.length, res = [], at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      res.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  if (!closed) res.push(p[m - 1].slice());
  return res;
}
// The same curve written as cubic Beziers
function smooth(p, closed = false) {
  const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}


const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const front = (d) => [d[1], -d[0]]; // the side of a limb that faces the way the horse runs
const mid = (a, b, t = 0.5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// down the front of a leg, round the hoof and up the back; third number is pen pressure
function leg(kind, [A, K, F, T]) {
  const u = dir(A, K), v = dir(K, F), p = dir(F, T), nu = front(u), nv = front(v), np = front(p), hind = kind === "hind";
  const kn = dir([0, 0], [nu[0] + nv[0], nu[1] + nv[1]]);
  const at = (o, n, k, w) => [...add(o, n, k), w];
  const sole = add(T, p, 7), heel = add(add(T, np, -17), p, 5);
  return {
    down: [at(mid(A, K, 0.3), nu, hind ? 26 : 19, 7), at(mid(A, K, 0.72), nu, hind ? 13 : 12, 6), at(K, kn, hind ? 9 : 11.5, 7), at(mid(K, F, 0.45), nv, 6.5, 4), at(mid(K, F, 0.94), nv, 8.5, 5), at(mid(F, T, 0.6), np, 6.5, 4)],
    hoof: [at(sole, np, 11, 6), at(sole, np, -2, 7), [...heel, 6], at(mid(F, T, 0.7), np, -7, 4)],
    up: [at(F, dir([0, 0], [nv[0] + np[0], nv[1] + np[1]]), -10, 5), at(mid(K, F, 0.5), nv, -7, 4), at(mid(K, F, 0.12), nv, -9, 5), at(K, kn, hind ? -15 : -10, 7), at(mid(A, K, 0.7), nu, hind ? -10 : -12, 6), at(mid(A, K, 0.3), nu, hind ? -26 : -18, 6)],
  };
}
function horse({ nh, oh, nf, of, neck = 0, tail = 0 }) {
  // head and neck turn about the withers
  const c = Math.cos(neck), s = Math.sin(neck), N = (x, y, w = 6) => { const k = clamp((x - 290) / 90), dx = x - 310, dy = y - 130, X = 310 + dx * c - dy * s, Y = 130 + dx * s + dy * c; return [lerp(x, X, k), lerp(y, Y, k), w]; };
  const L1 = leg("fore", nf), L2 = leg("fore", of), L3 = leg("hind", oh), L4 = leg("hind", nh);
  const t = (x, y, w) => [x, y + tail * clamp((90 - x) / 200), w];
  return [
    // tail: in, out, and in again
    t(-330, 150, 2), t(-240, 176, 4), t(-150, 150, 6), t(-60, 104, 8), t(30, 96, 9), t(78, 122, 8), t(40, 140, 6), t(-40, 142, 6), t(-130, 186, 5), t(-196, 214, 3), t(-140, 186, 4), t(-50, 124, 6), t(26, 112, 7), t(84, 118, 8),
    // croup, back, withers
    [122, 104, 10], [170, 106, 10], [222, 122, 9], [268, 118, 9], [302, 102, 9],
    // mane: flames thrown back off the crest
    N(328, 84, 8), N(300, 58, 5), N(262, 60, 3), N(304, 50, 5), N(348, 62, 7), N(330, 32, 5), N(290, 24, 3), N(336, 20, 5), N(374, 34, 7), N(362, 4, 5), N(326, -10, 3), N(368, -8, 5), N(400, 10, 7),
    // ears, face, muzzle
    N(402, -10, 6), N(414, -32, 5), N(422, -8, 6), N(430, 6, 7), N(452, 28, 8), N(478, 64, 7), N(500, 88, 7), N(510, 102, 6), N(500, 107, 4), N(495, 99, 4), N(506, 96, 4), N(512, 110, 6), N(504, 122, 7), N(486, 116, 4), N(496, 124, 5), N(484, 131, 6), N(470, 120, 6), N(448, 100, 6), N(424, 96, 7), N(404, 76, 7),
    // up the cheek, round the eye, back to the throat
    N(410, 48, 4), N(428, 34, 4), N(442, 40, 5), N(434, 47, 6), N(426, 40, 5), N(420, 52, 4), N(404, 84, 6), N(392, 116, 8), [382, 150, 9], [378, 180, 10],
    ...L1.down, ...L1.hoof, ...L1.up,
    // over the elbow, up into the shoulder, and down the other foreleg
    [318, 196, 5], [306, 158, 4], [318, 146, 4], [330, 170, 4], ...L2.down.slice(1), ...L2.hoof, ...L2.up.slice(0, 5),
    // girth, belly, flank
    [296, 226, 8], [240, 234, 9], [190, 216, 8],
    ...L3.down.slice(1), ...L3.hoof, ...L3.up.slice(0, 5),
    [146, 214, 5], [170, 176, 4], [160, 164, 4], [152, 190, 5],
    ...L4.down.slice(1), ...L4.hoof, ...L4.up,
    // buttock, dock, and away
    [70, 172, 9], [76, 140, 8], t(48, 122, 7), t(-30, 118, 6), t(-120, 146, 5), t(-230, 140, 4), t(-380, 190, 2),
  ];
}
// the line itself: a filled ribbon whose width follows the pen
function ribbon(p, k) {
  const s = spline(p, 9), n = s.length, chunks = [];
  let d = "";
  for (let a = 0; a < n - 1; a += 60) {
    const L = [], R = [], b = Math.min(n - 1, a + 60);
    for (let i = a; i <= b; i += 3) {
      const q = dir(s[Math.max(0, i - 1)], s[Math.min(n - 1, i + 1)]), h = (Math.max(1, s[i][2]) / 2) * k * (1 + 0.12 * Math.sin(i * 0.21));
      L.push([s[i][0] - q[1] * h, s[i][1] + q[0] * h]); R.unshift([s[i][0] + q[1] * h, s[i][1] - q[0] * h]);
    }
    d += smooth(L) + "L" + smooth(R).slice(1) + "Z";
  }
  return d;
}

const POSES = {
  // full stretch
  reach: { nh: [[122, 180], [40, 246], [-34, 292], [-60, 318]], oh: [[140, 190], [84, 268], [22, 326], [2, 354]], nf: [[330, 196], [432, 214], [510, 256], [540, 274]], of: [[322, 206], [410, 262], [476, 318], [502, 338]], neck: 0.12, tail: -20 },
  // everything folded under
  gather: { nh: [[130, 186], [122, 272], [204, 322], [232, 332]], oh: [[142, 190], [160, 270], [246, 304], [274, 308]], nf: [[332, 192], [404, 252], [342, 298], [314, 304]], of: [[322, 202], [366, 284], [300, 312], [272, 306]], neck: -0.1, tail: 26 },
  // pushing off behind, one fore lifting
  drive: { nh: [[124, 182], [76, 264], [26, 334], [22, 364]], oh: [[142, 190], [128, 280], [190, 338], [216, 352]], nf: [[332, 194], [424, 196], [452, 266], [440, 292]], of: [[322, 206], [392, 270], [350, 330], [326, 342]], neck: -0.02, tail: 0 },
};
const RUN = [
  { pose: "gather", x: 640, y: 92, s: 0.86, line: "#fff4d6", block: "#e39a12", k: 0.95 },
  { pose: "drive", x: 210, y: 176, s: 1.08, line: "#c8321f", block: "#f6cf5e", k: 1.05 },
  { pose: "reach", x: 540, y: 372, s: 1.16, line: "#1b1a1f", block: "#fff0c4", k: 1.25 },
];

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Three Lines, Running</title>
<defs>
  <filter id="dry" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.06 0.5" numOctaves="3" seed="8" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="4"/>
  </filter>
  <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0 0  0 0 0 -1.5 0.9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#f0b323"/>`);
push(`<g filter="url(#dry)">`);
for (const h of RUN) {
  const p = horse(POSES[h.pose]);
  const body = p.slice(13, -7);
  push(`<g transform="translate(${h.x} ${h.y}) scale(${h.s})"><path d="${smooth(body, true)}" fill="${h.block}" transform="translate(-16 12)"/><path d="${ribbon(p, h.k)}" fill="${h.line}"/></g>`);
}
push(`</g>`);
push(`<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".2"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3a2408" opacity="0.5">thira-gallery · 117</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
