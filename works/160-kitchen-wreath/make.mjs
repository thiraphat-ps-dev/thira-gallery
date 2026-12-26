// 160 — Kitchen Wreath
// Chilli, garlic, lime and holy basil in a ring, printed from four carved blocks. Each colour is
// drawn with its own small offset, as if the blocks never quite lined up under the press.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 16001;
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

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Kitchen Wreath</title>`);

const PAPER = "#f3e8cf", KEY = "#1d2b33", RED = "#d8352a", GREEN = "#3f8f4a", YEL = "#f2b632";
const OFF = { [RED]: [2.4, -1.6], [GREEN]: [-2.2, 1.8], [YEL]: [1.6, 2.4], [KEY]: [0, 0], [PAPER]: [0, 0] };
const CX = 600, CY = 398, R0 = 252;
push(`<defs>
<filter id="ink" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="3" seed="8" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -6 0 0 4.75" result="m"/>
  <feComposite in="d" in2="m" operator="in"/>
</filter></defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g filter="url(#ink)">`);
const inked = (pts, c, close = true) => curve(pts.map(([x, y]) => [x + OFF[c][0], y + OFF[c][1]]), close);
const area = (pts, c) => push(`<path d="${inked(pts, c)}" fill="${c}"/>`);
const cut = (d, w, c = KEY) => push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
// tapered gouge mark: what a V-tool leaves in lino
const gouge = (x, y, a, l, w) => `M${f(x)} ${f(y)}Q${f(x + Math.cos(a) * l * 0.35 - Math.sin(a) * w)} ${f(y + Math.sin(a) * l * 0.35 + Math.cos(a) * w)} ${f(x + Math.cos(a) * l)} ${f(y + Math.sin(a) * l)}Q${f(x + Math.cos(a) * l * 0.35 + Math.sin(a) * w)} ${f(y + Math.sin(a) * l * 0.35 - Math.cos(a) * w)} ${f(x)} ${f(y)}Z`;

// ---- key block: solid ground with cuts radiating from the wreath, a calm centre
push(`<path d="M38 36L402 32L800 37L1163 33L1166 400L1162 752L760 756L400 751L36 755L33 380Z" fill="${KEY}"/>`);
let gg = "";
for (let ring = 0; ring < 9; ring++) { const q = 372 + ring * 40, n = Math.round(q / 8); for (let i = 0; i < n; i++) { const a = (i + (ring % 2) / 2) / n * 6.283 + r(-0.02, 0.02), l = r(20, 32), x = CX + Math.cos(a) * q, y = CY + Math.sin(a) * q; if (x < 62 || x > 1138 || y < 58 || y > 730 || (x > 1050 && y > 700)) continue; gg += gouge(x, y, a, l, r(1.6, 3.2)); } }
for (let ring = 0; ring < 2; ring++) { const q = 128 - ring * 30, n = 44 - ring * 14; for (let i = 0; i < n; i++) { const a = (i + ring / 2) / n * 6.283; gg += gouge(CX + Math.cos(a) * q, CY + Math.sin(a) * q, a, 17, 1.9); } }
push(`<path d="${gg}" fill="${PAPER}"/>`);


// ---- holy basil: serrated leaf, veins cut to paper
function basil(x, y, s, a, c = GREEN) {
  const T = (p) => place(p, x, y, s, a), side = (k, g = 0) => { const o = []; for (let i = 0; i <= 9; i++) { const t = i / 9, w = 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8) + g; o.push([k * w, -t * (1 + g)]); if (i > 0 && i < 9) o.push([k * w * 0.9, -t - 0.045]); } return o; };
  const sil = (g) => T([...side(-1, g), ...side(1, g).reverse()]);
  push(`<path d="${line(sil(0.055), true)}" fill="${KEY}"/>`); push(`<path d="${line(sil(0).map(([p, q]) => [p + OFF[c][0], q + OFF[c][1]]), true)}" fill="${c}"/>`);
  let v = ""; for (let i = 1; i < 7; i++) for (const k of [-1, 1]) { const t = i / 8.2, w = 0.3 * Math.sin(Math.PI * Math.pow(t + 0.1, 0.8)); v += curve(T([[0, -t], [k * w * 0.5, -t - 0.06], [k * w, -t - 0.15]])); }
  cut(v, f(s * 0.02), KEY); cut(line(T([[0, 0.06], [0, -0.93]])), f(s * 0.032), PAPER);
  let h = ""; for (let i = 0; i < 5; i++) h += line(T([[0.1 + i * 0.012, -0.28 - i * 0.1], [0.2, -0.33 - i * 0.1]])); cut(h, f(s * 0.014), YEL);
}
// ---- chilli: a tapering horn bent along the ring
function chilli(x, y, len, w, a, bend, c = RED) {
  const mid = (t) => [bend * len * t * t, -len * t], T = (p) => place(p, x, y, 1, a);
  const wid = (t, g = 0) => w * Math.pow(1 - t, 0.62) * (0.86 + 0.5 * t) + g, sil = (g) => { const L = [], R = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = mid(t); L.push([p[0] - wid(t, g), p[1] - (i === 12 ? g : 0)]); R.unshift([p[0] + wid(t, g), p[1] - (i === 12 ? g : 0)]); } return T([[0, w * 0.35 + g], ...L, ...R]); };
  area(sil(5), KEY); area(sil(0), c);
  cut(curve(T([0.08, 0.3, 0.52, 0.72].map((t) => { const p = mid(t); return [p[0] - wid(t) * 0.48, p[1]]; }))), f(w * 0.26), PAPER);
  let h = ""; for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.085, p = mid(t), q = wid(t); h += curve(T([[p[0] + q * 0.95, p[1]], [p[0] + q * 0.55, p[1] - 7], [p[0] + q * 0.2, p[1] - 9]])); } cut(h, 2.2);
  const cal = [[-w * 1.02, -w * 0.5], [-w * 0.98, w * 0.3], [-w * 0.3, w * 0.75], [w * 0.3, w * 0.75], [w * 0.98, w * 0.3], [w * 1.02, -w * 0.5], [w * 0.5, -w * 0.1], [0, -w * 0.62], [-w * 0.5, -w * 0.1]];
  cut(curve(T([[0, w * 0.4], [w * 0.1, w * 1.3], [w * 0.6, w * 2.3]])), f(w * 0.72)); cut(curve(T([[0, w * 0.4], [w * 0.1, w * 1.3], [w * 0.6, w * 2.3]])), f(w * 0.38), GREEN);
  push(`<path d="${inked(T(cal), GREEN)}" fill="${GREEN}" stroke="${KEY}" stroke-width="2.6"/>`);
}
// ---- lime, halved
function lime(x, y, s) {
  const o = (q, n = 0.012) => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283; return [x + Math.cos(a) * s * (q + n * Math.sin(3 * a)), y + Math.sin(a) * s * (q + n * Math.sin(2 * a + 1))]; });
  area(o(1.08), KEY); area(o(1), GREEN); area(o(0.89), PAPER);
  const a0 = r(0, 1), n = 9;
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * 6.283, b = 6.283 / n, P = (q, k) => [x + Math.cos(a + b * k) * s * q, y + Math.sin(a + b * k) * s * q];
    area([P(0.14, 0.5), P(0.5, 0.17), P(0.76, 0.12), P(0.82, 0.3), P(0.83, 0.5), P(0.82, 0.7), P(0.76, 0.88), P(0.5, 0.83)], i % 3 === 1 ? GREEN : YEL);
    let v = ""; for (let j = 0; j < 4; j++) v += line([P(r(0.36, 0.5), 0.32 + j * 0.13), P(r(0.6, 0.76), 0.26 + j * 0.16)]); cut(v, f(s * 0.026), i % 3 === 1 ? YEL : KEY);
  }
  for (let i = 0; i < 3; i++) { const a = a0 + 2 * i + 0.35; push(`<path d="${gouge(x + Math.cos(a) * s * 0.24, y + Math.sin(a) * s * 0.24, a, s * 0.2, s * 0.08)}" fill="${PAPER}" stroke="${KEY}" stroke-width="2"/>`); }
}
// ---- garlic: paper-white bulb, modelled only by key lines and a yellow shadow side
function garlic(x, y, s, a) {
  const T = (p) => place(p, x, y, s, a), out = [[-0.1, -1.25], [-0.13, -0.86], [-0.3, -0.62], [-0.74, -0.32], [-0.92, 0.12], [-0.7, 0.52], [-0.24, 0.68], [0.24, 0.68], [0.7, 0.52], [0.92, 0.12], [0.74, -0.32], [0.3, -0.62], [0.15, -0.86], [0.16, -1.2]];
  push(`<path d="${inked(T(out), KEY)}" fill="${KEY}" stroke="${KEY}" stroke-width="11" stroke-linejoin="round"/>`); area(T(out), PAPER);
  area(T([[0.2, -0.6], [0.66, -0.3], [0.84, 0.12], [0.62, 0.48], [0.22, 0.62], [0.5, 0.2], [0.44, -0.24]]), YEL);
  cut(curve(T([[-0.04, -0.8], [-0.3, -0.3], [-0.34, 0.2], [-0.16, 0.64]])) + curve(T([[0.06, -0.8], [0.32, -0.3], [0.36, 0.2], [0.18, 0.64]])) + curve(T([[-0.1, -0.76], [-0.56, -0.3], [-0.68, 0.14], [-0.46, 0.56]])) + curve(T([[0.12, -0.76], [0.58, -0.3], [0.7, 0.14], [0.48, 0.56]])), f(s * 0.045));
  let h = ""; for (let i = 0; i < 6; i++) h += curve(T([[0.06 + i * 0.03, -0.44 + i * 0.13], [0.16 + i * 0.012, -0.4 + i * 0.13], [0.25, -0.42 + i * 0.13]])) + line(T([[-0.08, -1.16 + i * 0.07], [-0.02, -1.1 + i * 0.07]])); cut(h, f(s * 0.03));
  cut(line(T([[-0.16, 0.7], [-0.22, 0.84]])) + line(T([[-0.05, 0.71], [-0.07, 0.88]])) + line(T([[0.06, 0.71], [0.08, 0.86]])) + line(T([[0.17, 0.7], [0.24, 0.82]])), f(s * 0.045), PAPER);
}

// ---- build the ring: leaves first, then the fruit, all leaning clockwise
const ring = (deg, q = R0) => [CX + Math.cos(deg * Math.PI / 180) * q, CY + Math.sin(deg * Math.PI / 180) * q];
for (let i = 0; i < 26; i++) { const d = i * 360 / 26, out1 = i % 2; const [x, y] = ring(d, out1 ? R0 + 8 : R0 - 14); basil(x, y, r(100, 116), d + (out1 ? 128 : 206) + r(-7, 7)); }
for (let i = 0; i < 8; i++) { const d = i * 45 + 24, [x, y] = ring(d - 12, R0 + 34), [u, v] = ring(d - 22, R0 - 80); chilli(u, v, 118, 13, d + 186, -0.24, i % 2 ? RED : YEL); chilli(x, y, 156, 17, d + 172, -0.26); }
for (let i = 0; i < 4; i++) { const [x, y] = ring(i * 90 + 45); lime(x, y, 66); const d = i * 90, [p, q] = ring(d, R0 - 2); garlic(p, q, 78, d + 90 + (i % 2 ? 12 : -10)); }
for (let i = 0; i < 8; i++) { const [x, y] = ring(i * 45 + 22, i % 2 ? R0 + 66 : R0 - 62); basil(x, y, 72, i * 45 + (i % 2 ? 80 : 250)); }
push(`</g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1f2a2a" opacity="0.4">thira-gallery · 160</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
