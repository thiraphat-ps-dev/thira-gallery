// 166 — Delta in False Colour
// A river delta from orbit, in the colours of an infrared satellite picture: plants are red,
// sand is cream, silt is cyan. Channels branch in a fan; everything else follows from distance to them.
// Generates art.svg. Run: node make.mjs
const SEED = 16631;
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

const AX = 318, AY = 214; // where the river first splits
const A0 = -0.16, A1 = 1.36;
const lobes = [[0.02, 46, 0.1], [0.3, 88, 0.09], [0.62, 34, 0.12], [0.86, 96, 0.08], [1.18, 58, 0.11]];
const coast = (x, y) => { // signed distance-like value, positive at sea
  const a = Math.atan2(y - AY, x - AX), d = Math.hypot(x - AX, y - AY);
  let R = 548 + 34 * (fbm(a * 5 + 11, 3) - 0.5) * 2 + 20 * (nz(a * 34 + 5, 8) - 0.5);
  for (const [c, h, w] of lobes) R += h * Math.exp(-(((a - c) / w) ** 2));
  if (a > 2 || a < -1.7) return -300;
  return d - R;
};

// ---- channels ----
const chans = [], mouths = [];
// A channel is an angle that drifts with distance from the apex and never leaves its own sector,
// so neighbours cannot cross. At a split the sector is cut where the channel stands.
function branch(d0, th0, w, lo, hi, lvl) {
  const mid = (lo + hi) / 2, wide = hi - lo, len = lvl < 5 ? [70, 88, 96, 104, 110][lvl] * r(0.8, 1.35) : 1e9, ph = r(0, 99), end = w * (lvl < 5 ? 0.93 : 0.75);
  const pts = []; let d = d0, th = th0;
  while (true) {
    const s = d - d0; th = lerp(th0, mid + wide * 0.62 * (nz(s / 44 + ph, lvl) - 0.5) + 0.03 * Math.min(1, wide * 6) * (nz(s / 24 + ph, 9) - 0.5), smooth(0, lvl ? 135 : 80, s));
    const x = AX + Math.cos(th) * d, y = AY + Math.sin(th) * d;
    pts.push([x, y, lerp(w, end, Math.min(1, s / 100))]);
    const c = coast(x, y), n = pts.length, m = pts[Math.max(0, n - 4)];
    if (c > 2 || x > W + 20 || y > H + 20) { chans.push({ pts, w, lvl }); mouths.push([x, y, Math.atan2(y - m[1], x - m[0]), w]); return; }
    if (s > len && c < -60) break;
    d += 5;
  }
  chans.push({ pts, w, lvl });
  const cut = clamp(th, lo + wide * 0.3, hi - wide * 0.3), q = rand() < 0.5 ? r(0.5, 0.75) : r(0.28, 0.5);
  if (lvl > 2 && rand() < 0.15) return branch(d, th, w * 0.95, lo, hi, lvl + 1);
  branch(d, th, w * Math.sqrt(1 - q) * 1.05, lo, cut, lvl + 1); branch(d, th, w * Math.sqrt(q) * 1.05, cut, hi, lvl + 1);
}
const stem = []; for (let i = 0; i <= 60; i++) { const t = i / 60; stem.push([lerp(-30, AX, t) + 22 * Math.sin(t * 9), lerp(58, AY, t) + 26 * Math.sin(t * 7.5 + 0.6) * (1 - t) , 15]); }
stem[60] = [AX, AY, 15];
chans.push({ pts: stem, w: 15, lvl: -1 });
branch(0, 0.44, 15, A0, A1, 0);

// ---- fields on a grid ----
const G = 6, NX = Math.ceil(W / G) + 3, NY = Math.ceil(H / G) + 3, gx = (i) => (i - 1) * G, gy = (j) => (j - 1) * G;
const dist = new Float64Array(NX * NY).fill(1e9), dirs = new Float64Array(NX * NY);
for (const c of chans) for (let k = 0; k < c.pts.length; k++) {
  const [x, y, w] = c.pts[k], n = c.pts[Math.min(k + 1, c.pts.length - 1)], m = c.pts[Math.max(0, k - 1)], a = Math.atan2(n[1] - m[1], n[0] - m[0]);
  const R = 84; for (let j = Math.max(0, Math.floor((y - R) / G)); j < Math.min(NY, (y + R) / G + 2); j++) for (let i = Math.max(0, Math.floor((x - R) / G)); i < Math.min(NX, (x + R) / G + 2); i++) { const d = Math.hypot(gx(i) - x, gy(j) - y) - w * 0.5, q = j * NX + i; if (d < dist[q]) { dist[q] = d; dirs[q] = a; } }
}
const grid = (fn) => { const g = new Float64Array(NX * NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = i === 0 || j === 0 || i === NX - 1 || j === NY - 1 ? -1e3 : fn(gx(i), gy(j), j * NX + i); return g; };
const plume = (x, y) => { let m = 0; for (const [a, b, h, w] of mouths) { const dx = x - a, dy = y - b, u = dx * Math.cos(h) + dy * Math.sin(h), v = -dx * Math.sin(h) + dy * Math.cos(h) - u * u * 0.0011; if (u > -14) m += (w / 7) * Math.exp(-((Math.max(0, u) / 95) ** 2)) * Math.exp(-((v / (11 + Math.max(0, u) * 0.33)) ** 2)); } return m; };
const seaG = grid((x, y) => coast(x, y));
const siltG = grid((x, y, q) => { const s = seaG[q]; if (s < -20) return 2; const wx = x + 34 * (fbm(x / 70, y / 70) - 0.5), wy = y + 34 * (fbm(x / 70 + 30, y / 70) - 0.5); return Math.exp(-Math.max(0, s) / 78) * 0.9 + plume(wx, wy) * 0.75 + 0.24 * (fbm(x / 60, y / 60 + 7) - 0.5); });
const greenG = grid((x, y, q) => { const s = seaG[q]; return s > 0 ? -5 : 1 - Math.max(0, dist[q]) / 46 + 0.55 * (fbm(x / 34, y / 34, 3) - 0.5) - 0.4 * smooth(-34, -4, s); });
const sandG = grid((x, y) => fbm(x / 170 + 3, y / 90 + 5, 5) + 0.12 * fbm(x / 20, y / 12, 2));
const lagG = grid((x, y, q) => { const s = seaG[q]; return s > -7 ? -1 : fbm(x / 26 + 50, y / 26, 3) * smooth(-86, -34, s) * smooth(2, 14, dist[q]) * smooth(-0.35, -0.05, Math.atan2(y - AY, x - AX)); });

// filled contour: walk the marching-squares edges into closed loops
function region(g, t, minLen = 7) {
  const nx = new Map(), id = (i, j, v) => (j * NX + i) * 2 + v, P = new Map();
  const cutH = (i, j) => { const a = g[j * NX + i], b = g[j * NX + i + 1], k = id(i, j, 0); P.set(k, [gx(i) + G * clamp((t - a) / (b - a), 0.05, 0.95), gy(j)]); return k; };
  const cutV = (i, j) => { const a = g[j * NX + i], b = g[(j + 1) * NX + i], k = id(i, j, 1); P.set(k, [gx(i), gy(j) + G * clamp((t - a) / (b - a), 0.05, 0.95)]); return k; };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const c = (g[j * NX + i] > t ? 1 : 0) | (g[j * NX + i + 1] > t ? 2 : 0) | (g[(j + 1) * NX + i + 1] > t ? 4 : 0) | (g[(j + 1) * NX + i] > t ? 8 : 0);
    if (!c || c === 15) continue;
    const T = () => cutH(i, j), B = () => cutH(i, j + 1), Lf = () => cutV(i, j), Rr = () => cutV(i + 1, j), E = (a, b) => nx.set(a, b);
    if (c === 1) E(T(), Lf()); else if (c === 2) E(Rr(), T()); else if (c === 3) E(Rr(), Lf()); else if (c === 4) E(B(), Rr()); else if (c === 5) { E(T(), Lf()); E(B(), Rr()); } else if (c === 6) E(B(), T()); else if (c === 7) E(B(), Lf());
    else if (c === 8) E(Lf(), B()); else if (c === 9) E(T(), B()); else if (c === 10) { E(Rr(), T()); E(Lf(), B()); } else if (c === 11) E(Rr(), B()); else if (c === 12) E(Lf(), Rr()); else if (c === 13) E(T(), Rr()); else if (c === 14) E(Lf(), T());
  }
  let d = "";
  while (nx.size) { const s = nx.keys().next().value, loop = []; let k = s; while (nx.has(k)) { loop.push(P.get(k)); const n = nx.get(k); nx.delete(k); k = n; } if (loop.length < minLen) continue;
    const q = loop.filter((_, i) => loop.length < 14 || i % 2 === 0), m = (a, b) => `${Math.round((a[0] + b[0]) / 2)} ${Math.round((a[1] + b[1]) / 2)}`; d += `M${m(q[q.length - 1], q[0])}`; q.forEach((p, i) => { d += `Q${Math.round(p[0])} ${Math.round(p[1])} ${m(p, q[(i + 1) % q.length])}`; }); d += "Z"; }
  return d;
}
const fill = (g, t, c, o = 1, m) => push(`<path d="${region(g, t, m)}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Delta in False Colour</title>
<defs>
  <filter id="tex" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.09 0.12" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0 0.06  0 0 0 1.5 -0.7"/></filter>
  <filter id="cl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="5" seed="9" result="n"/><feDisplacementMap in="b" in2="n" scale="120"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#e9d3ab"/>`);

// desert
fill(sandG, 0.5, "#dcbc8c", 1, 12); fill(sandG, 0.58, "#cfa677", 1, 12); fill(sandG, 0.66, "#b98d66", 1, 12);
// dry valleys: small branching threads running down to the fan or the river
let wadi = "";
const dry = (x, y, a, n, w) => { let d = `M${Math.round(x)} ${Math.round(y)}`; for (let i = 0; i < n; i++) { a += r(-0.42, 0.42); x += Math.cos(a) * 9; y += Math.sin(a) * 9; d += `l${f(Math.cos(a) * 9)} ${f(Math.sin(a) * 9)}`; if (rand() < 0.17 && n > 6) dry(x, y, a + pick([-1, 1]) * r(0.5, 1), Math.floor((n - i) * 0.6), w); } wadi += d; };
for (const [x, y, a] of [[330, 330, 2.5], [300, 270, 2.75], [352, 420, 2.2], [372, 560, 2.5], [378, 700, 2.3], [180, 190, 1.9], [90, 150, 1.8], [470, 170, -1.3], [560, 155, -1.6], [650, 150, -1.2], [420, 190, -2], [230, 100, -0.9], [120, 40, -0.6], [740, 130, -1.7]]) dry(x, y, a, 26);
push(`<path d="${wadi}" fill="none" stroke="#9d6f4e" stroke-width="1.3" stroke-linejoin="round" opacity="0.6"/>`);

// farmland in filled steps of red
fill(greenG, 0.02, "#e8a17c"); fill(greenG, 0.2, "#d9594c"); fill(greenG, 0.42, "#bb2438"); fill(greenG, 0.66, "#8c1230");

// fields: quads aligned with the nearest channel
const FC = ["#f07a63", "#d2283c", "#6f0d2a", "#f3b394", "#a81833", "#e44a4a", "#c9d3c0"], fd = FC.map(() => "");
for (let i = 0, n = 0; n < 1850 && i < 30000; i++) {
  const x = r(0, 960), y = r(0, H), q = (Math.round(y / G) + 1) * NX + Math.round(x / G) + 1;
  if (greenG[q] < 0.16 || seaG[q] > -22 || dist[q] < 5 || dist[q] > 60) continue;
  const a = dirs[q] + pick([0, 1.571]), l = r(3.5, 8), h = r(1.6, 3.6), c = Math.cos(a), s = Math.sin(a);
  fd[rand() < 0.035 ? 6 : Math.floor(rand() * 6)] += `M${f(x)} ${f(y)}l${f(c * l)} ${f(s * l)} ${f(-s * h)} ${f(c * h)} ${f(-c * l)} ${f(-s * l)}z`; n++;
}
fd.forEach((d, i) => push(`<path d="${d}" fill="${FC[i]}" opacity="${i === 6 ? 0.95 : 0.8}"/>`));

// sea from the coast outwards: silt, shelf, deep water
const inv = (g) => g.map((v, i) => { const X = i % NX, Y = Math.floor(i / NX); return X === 0 || Y === 0 || X === NX - 1 || Y === NY - 1 ? -1e3 : v; });
push(`<g transform="translate(-2 -2)"><path d="${region(inv(seaG), -5)}" fill="#fff0cf"/></g>`);
push(`<clipPath id="sea"><path d="${region(inv(seaG), 0)}"/></clipPath><g clip-path="url(#sea)"><rect width="${W}" height="${H}" fill="#071b38"/>`);
[[0.12, "#0a2a4d"], [0.24, "#0d4066"], [0.38, "#12607f"], [0.54, "#1f8a9b"], [0.72, "#4fb7b5"], [0.92, "#93dacb"], [1.2, "#d3f0d8"]].forEach(([t, c]) => fill(siltG, t, c));
push(`</g>`);
// lagoons behind the beach
fill(lagG, 0.47, "#f3d3a4", 1, 5); fill(lagG, 0.5, "#1b6f86", 1, 5); fill(lagG, 0.57, "#0c3f5e", 1, 5);

// channels, as ribbons of the right width, with a pale bank
const ribbon = (c, e) => { const u = [], v = [], P = c.pts.filter((_, i) => i % 2 === 0 || i === c.pts.length - 1); P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = p[2] / 2 + e, nx = -(b[1] - a[1]) / h * w, ny = (b[0] - a[0]) / h * w; u.push(`${f(p[0] + nx)} ${f(p[1] + ny)}`); v.push(`${f(p[0] - nx)} ${f(p[1] - ny)}`); }); return `M${u.join("L")}L${v.reverse().join("L")}Z`; };
push(`<path d="${chans.filter((c) => c.w > 2.5).map((c) => ribbon(c, 1.5)).join("")}" fill="#f6c9a0"/>`);
push(`<path d="${chans.map((c) => ribbon(c, 0.2)).join("")}" fill="#0b2f4c"/>`);
push(`<path d="${chans.filter((c) => c.w > 6).map((c) => "M" + c.pts.filter((_, i) => i % 3 === 0).map((p) => `${f(p[0])} ${f(p[1])}`).join("L")).join("")}" fill="none" stroke="#2f94a6" stroke-width="1.8" stroke-linejoin="round" opacity="0.8"/>`);
// towns along the water
let town = ""; for (let i = 0; i < 26; i++) { const c = pick(chans.filter((c) => c.lvl > -2 && c.lvl < 4)), p = pick(c.pts); if (coast(p[0], p[1]) > -30) continue; const n = Math.floor(r(5, 26)), R = n * 0.55 + 2; for (let k = 0; k < n; k++) { const a = r(0, 6.28), d = R * Math.sqrt(rand()); town += `M${f(p[0] + 6 + Math.cos(a) * d)} ${f(p[1] - 6 + Math.sin(a) * d)}h${f(r(1.2, 3))}v${f(r(1.2, 2.6))}h-2z`; } }
push(`<path d="${town}" fill="#dfeef0"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#tex)" opacity="0.2"/>`);
// a scatter of low cloud over the sea, with its shadow
const cloud = "M1010 40Q1080 10 1150 40T1230 60V110Q1150 96 1090 110T990 90ZM1090 178Q1140 160 1190 180T1160 214 1080 206ZM930 20q30 -12 54 0t-20 22 -36 -6z";
push(`<path d="${cloud}" transform="translate(-26 30)" fill="#03101f" opacity="0.45" filter="url(#cl)"/><path d="${cloud}" fill="#fdfaf2" opacity="0.92" filter="url(#cl)"/>`);
console.log(mouths.length, "mouths");


push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 166</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
