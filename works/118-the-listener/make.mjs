// 118 — The Listener
// Scratchboard: an owl made only of white scratches on black. Each feather is a black shape that
// hides the one below it, then barbs are scraped off its shaft, longer where the moon reaches.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1181;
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


const lat = Array.from({ length: 4096 }, () => rand());
const vn = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), g = (a, b) => lat[((a & 63) << 6) | (b & 63)];
  return lerp(lerp(g(i, j), g(i + 1, j), s(u)), lerp(g(i, j + 1), g(i + 1, j + 1), s(u)), s(v));
};
const K = "#0b0c0e", CX = 706;
const ln = (x, y, dx, dy) => `M${f(x)} ${f(y)}l${f(dx)} ${f(dy)}`;
const strokes = (d, w, o = 1) => d && push(`<path d="${d}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ""}/>`);
const lit = (x, y) => clamp(1.02 - (x - (CX - 190)) / 520 - Math.max(0, y - 420) / 1100, 0.4, 1); // moon: upper left

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Listener</title>
<defs><radialGradient id="am" cx=".42" cy=".36" r=".7"><stop offset="0" stop-color="#ffd65a"/><stop offset=".6" stop-color="#f29a1c"/><stop offset="1" stop-color="#9c4a08"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="${K}"/><g fill="none" stroke="#f4f1e6" stroke-linecap="round">`);

// ---------- moon: ruled scratches, thinner over the seas, and a sparse ring of light round it
const [mx, my, mr] = [270, 232, 158];
let a1 = "", a2 = "", a3 = "";
for (let y = -mr + 2; y < mr; y += 3.5) {
  const h = Math.sqrt(mr * mr - y * y); let x = -h + r(0, 3);
  while (x < h - 3) {
    const n = vn((x + 400) / 58, (y + 400) / 44), L = Math.min(h - x, r(14, 34));
    const d = ln(mx + x, my + y + r(-0.4, 0.4), L, r(-0.7, 0.7));
    if (n > 0.6) a1 += d; else if (n > 0.42) a2 += d; else a3 += d;
    x += L + r(1, 4);
  }
}
strokes(a1, 0.9); strokes(a2, 1.8); strokes(a3, 2.8);
let halo = "";
for (let i = 0; i < 1200; i++) {
  const a = r(0, 6.283), q = mr + 14 + Math.pow(rand(), 1.7) * 330, L = r(8, 26) * (1 - (q - mr) / 520);
  halo += ln(mx + Math.cos(a) * q, my + Math.sin(a) * q, -Math.sin(a) * L, Math.cos(a) * L);
}
strokes(halo, 0.8, 0.6);

// ---------- one feather, tip pointing along `a`
function feather(x, y, a, L, w, o = {}) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const half = (t) => (w / 2) * Math.pow(Math.sin(Math.PI * clamp(0.16 + 0.84 * t)), 0.55);
  const rim = [[0, -half(0)], [0.35 * L, -half(0.35)], [0.75 * L, -half(0.75)], [L, 0], [0.75 * L, half(0.75)], [0.35 * L, half(0.35)], [0, half(0)]].map(([u, v]) => at(u, v * 1.12));
  push(`<path d="${smooth(rim, true)}" fill="${K}" stroke="none"/>`);
  const l = clamp(lit(x, y) * (o.gain ?? 1)), n = Math.round((L / (o.step ?? 3.2)) * (0.65 + 0.35 * l));
  let d = "", fine = "";
  for (let i = 1; i < n; i++) {
    const t = i / n, bar = o.bars && Math.sin(t * Math.PI * 2 * o.bars + 0.6) > 0.25;
    for (const k of [-1, 1]) {
      // the side turned to the moon keeps long barbs, the other is only touched
      const side = k * s > 0 === true ? 1 : 0.62, reach = half(t) * clamp((0.45 + 0.65 * l) * side + r(-0.12, 0.1), 0.12, 0.98);
      if (bar) { if (rand() < 0.3) { const p = at(t * L, k * half(t) * 0.5), q = at(t * L + 5, k * half(t) * 0.8); fine += ln(p[0], p[1], q[0] - p[0], q[1] - p[1]); } continue; }
      const p = at(t * L * 0.93, k * 0.8), q = at(t * L * 0.93 + reach * 0.75, k * reach);
      if (l > 0.3) d += ln(p[0], p[1], q[0] - p[0], q[1] - p[1]); else fine += ln(p[0], p[1], q[0] - p[0], q[1] - p[1]);
    }
  }
  const e = at(L * 0.96, 0);
  strokes(d, f(1 + l * 0.75)); strokes(fine, 0.9, 0.85); strokes(ln(x, y, e[0] - x, e[1] - y), 1.1);
}

// ---------- tail below the branch
for (const [dx, a, L] of [[-52, 1.7, 150], [52, 1.44, 150], [-28, 1.64, 164], [28, 1.5, 164], [0, 1.57, 172]]) feather(CX + 12 + dx, 610, a, L, 42, { bars: 4, gain: 0.8, step: 2.8 });

// ---------- the branch, bark following its length
const br = spline([[-30, 716, 20], [180, 690, 25], [420, 694, 30], [700, 676, 33], [960, 648, 29], [1230, 612, 24]], 40);
const brAt = (t) => br[clamp(Math.round(t * (br.length - 1)), 0, br.length - 1)];
push(`<path d="M${[...br.map((p) => [p[0], p[1] - p[2]]), ...br.slice().reverse().map((p) => [p[0], p[1] + p[2]])].map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z" fill="${K}" stroke="none"/>`);
let b1 = "", b2 = "";
for (let i = 0; i < 900; i++) {
  const t = rand(), v = Math.pow(rand(), 1.5) * 1.9 - 0.97, p = brAt(t), q = brAt(t + 0.02), L = r(9, 30), an = Math.atan2(q[1] - p[1], q[0] - p[0]) + r(-0.1, 0.1);
  const y = p[1] + v * p[2] + 4 * Math.sin(p[0] / 19 + v * 4) * (1 - Math.abs(v));
  const d = ln(p[0], y, Math.cos(an) * L, Math.sin(an) * L);
  if (v < -0.5) b1 += d; else b2 += d;
}
strokes(b2, 0.9, 0.8); strokes(b1, 1.9);

// ---------- pine sprays: needles scraped off a stem
function spray(pts, L, up = 1) {
  const s = spline(pts, 16); let d = "", e = "";
  for (let i = 2; i < s.length; i++) for (const k of [-1, 1]) for (let j = 0; j < 2; j++) {
    const q = s[i], p = s[i - 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]) + k * r(0.45, 0.95), l = L * r(0.75, 1.1) * (1 - 0.45 * (i / s.length));
    if (k * up < 0) d += ln(q[0], q[1], Math.cos(a) * l, Math.sin(a) * l); else e += ln(q[0], q[1], Math.cos(a) * l, Math.sin(a) * l);
  }
  strokes(smooth(pts), 2.6); strokes(e, 1, 0.85); strokes(d, 1.7);
}
spray([[150, 690], [110, 630], [92, 560], [104, 500]], 50); spray([[250, 690], [290, 640], [350, 606], [410, 598]], 46); spray([[60, 700], [20, 650], [-10, 590]], 46);
spray([[1010, 640], [1060, 570], [1090, 490], [1086, 420]], 52); spray([[1110, 628], [1160, 570], [1200, 540]], 48); spray([[930, 676], [980, 724], [1020, 758], [1040, 790]], 44, -1); spray([[330, 716], [300, 756], [240, 784]], 42);

// ---------- body: breast from the bottom row up, then the folded wings
const bodyHalf = (t) => lerp(148, 92, Math.pow(t, 1.8));
push(`<path d="${smooth([[CX - 150, 350], [CX - 178, 440], [CX - 160, 560], [CX - 96, 660], [CX, 682], [CX + 96, 660], [CX + 160, 560], [CX + 178, 440], [CX + 150, 350]], true)}" fill="${K}" stroke="none"/>`);
for (let row = 11; row >= 0; row--) {
  const t = row / 11, y = lerp(342, 612, t), hw = bodyHalf(t) - 14, n = Math.round(hw / 17);
  for (let i = 0; i <= n; i++) {
    const v = ((i + (row % 2 ? 0.5 : 0)) / n) * 2 - 1; if (v > 1.02) continue;
    feather(CX + v * hw + r(-3, 3), y - 12 * v * v + r(-3, 3), Math.PI / 2 - v * 0.24 + r(-0.06, 0.06), lerp(56, 62, t), 34, { bars: 2.3, step: 2.7 });
  }
}
for (const s of [-1, 1]) {
  // long flight feathers first, coverts over them
  for (let i = 5; i >= 0; i--) feather(CX + s * (170 - i * 6), 446 + i * 13, Math.PI / 2 + s * (0.3 - i * 0.012), 232 - i * 15, 38, { bars: 6, step: 2.8, gain: 1.05 });
  for (let row = 4; row >= 0; row--) for (let i = 0; i < 4; i++) feather(CX + s * (116 + i * 20 + row * 1.5), 338 + row * 35 + i * 15, Math.PI / 2 + s * (0.02 + i * 0.05) + r(-0.05, 0.05), 60 + row * 5, 35, { bars: row % 2 ? 2 : 1.4, step: 2.7, gain: 1.05 });
}

// ---------- feet over the branch
for (const s of [-1, 1]) {
  const fx = CX + 8 + s * 46;
  push(`<path d="M${fx - 30} 618Q${fx} 600 ${fx + 30} 618L${fx + 26} 656H${fx - 26}Z" fill="${K}" stroke="none"/>`);
  let d = "";
  for (let i = 0; i < 90; i++) { const v = r(-1, 1), y = r(606, 648); d += ln(fx + v * 27, y, v * 3, r(7, 13)); }
  strokes(d, 1.2, s < 0 ? 1 : 0.75);
  for (const k of [-1, 0, 1]) {
    const x = fx + k * 21;
    push(`<path d="M${x - 9} 648C${x - 12} 660 ${x - 11} 676 ${x - 6} 684L${x + 6} 684C${x + 11} 676 ${x + 12} 660 ${x + 9} 648Z" fill="${K}" stroke="#f4f1e6" stroke-width="1.3"/><path d="M${x - 5} 682C${x - 5} 696 ${x - 1} 706 ${x + 3} 712C${x + 6} 702 ${x + 7} 692 ${x + 5} 682Z" fill="${K}" stroke="#f4f1e6" stroke-width="1.4"/><path d="M${x - 6} 656h9M${x - 7} 663h9M${x - 6} 670h9M${x - 5} 677h7M${x - 2} 688l3 12" stroke-width="1.6"/>`);
  }
}

// ---------- head
const HY = 232, eyes = [[CX - 62, HY + 4], [CX + 62, HY + 4]];
push(`<path d="${smooth([[CX - 96, 142], [CX - 150, 40], [CX - 158, 150], [CX - 172, 236], [CX - 138, 322], [CX - 60, 366], [CX, 376], [CX + 60, 366], [CX + 138, 322], [CX + 172, 236], [CX + 158, 150], [CX + 150, 40], [CX + 96, 142], [CX, 122]], true)}" fill="${K}" stroke="none"/>`);
const tone = ["", "", ""];
for (let i = 0; i < 3000; i++) {
  const a = r(0, 6.283), q = Math.sqrt(rand()), x = CX + Math.cos(a) * 162 * q, y = HY + 8 + Math.sin(a) * 122 * q;
  if (eyes.some(([u, v]) => Math.hypot(x - u, y - v) < 84) || (Math.abs(x - CX) < 36 && y > 190)) continue;
  const an = Math.atan2(y - (HY + 30), (x - CX) * 1.15) + r(-0.16, 0.16), l = lit(x, y), bar = Math.sin(Math.hypot((x - CX) * 0.9, y - 290) / 5.4 + 3 * vn(x / 26, y / 26));
  if (bar > 0.1 + l * 0.55 && rand() < 0.9) continue;
  tone[l > 0.68 ? 2 : l > 0.4 ? 1 : 0] += ln(x, y, Math.cos(an) * r(7, 13), Math.sin(an) * r(7, 13));
}
strokes(tone[0], 0.9, 0.85); strokes(tone[1], 1.2); strokes(tone[2], 1.7);
// ear tufts
for (const s of [-1, 1]) {
  let d = "";
  for (let i = 0; i < 70; i++) { const t = rand(), v = r(-1, 1), x0 = CX + s * (120 + v * 36), y0 = 152 - (1 - Math.abs(v)) * 12 + r(-6, 8), x1 = CX + s * (149 + v * 5), y1 = 44 + Math.abs(v) * 30; d += ln(lerp(x0, x1, t * 0.7), lerp(y0, y1, t * 0.7), (x1 - x0) * 0.27, (y1 - y0) * 0.27); }
  strokes(d, s < 0 ? 2.1 : 1.6);
}
// white bib
let bib = "";
for (let i = 0; i < 330; i++) { const v = r(-1, 1), y = 330 + r(0, 38) - v * v * 16; bib += ln(CX + v * 104, y, v * 9 + r(-2, 2), r(13, 25)); }
strokes(bib, 1.7);
// facial discs: rays from each eye, a dark rim, a bright fringe
eyes.forEach(([ex, ey], s) => {
  push(`<circle cx="${ex}" cy="${ey}" r="83" fill="${K}" stroke="none"/>`);
  let d = "", fr = "";
  for (let i = 0; i < 210; i++) {
    const a = (i / 210) * 6.283 + r(-0.015, 0.015), out1 = s ? 1 : -1, in1 = Math.cos(a) * out1 < -0.55, R1 = in1 ? 50 : 72, l = clamp(0.5 - 0.5 * Math.cos(a - 0.75) + (s ? 0 : 0.3));
    const p0 = r(38, 44), p1 = p0 + (R1 - p0) * clamp(0.45 + l * 0.6 + r(-0.15, 0.1), 0.2, 1);
    d += ln(ex + Math.cos(a) * p0, ey + Math.sin(a) * p0, Math.cos(a) * (p1 - p0), Math.sin(a) * (p1 - p0));
    if (!in1) fr += ln(ex + Math.cos(a) * 80, ey + Math.sin(a) * 80, Math.cos(a + 0.3) * r(5, 10), Math.sin(a + 0.3) * r(5, 10));
  }
  strokes(d, s ? 1.2 : 1.6); strokes(fr, s ? 1.2 : 1.8);
  push(`<circle cx="${ex}" cy="${ey}" r="35" fill="url(#am)" stroke="${K}" stroke-width="3"/><circle cx="${ex}" cy="${ey}" r="28" stroke="#5d2a04" stroke-width="11" stroke-dasharray="1 3.4" opacity=".7"/><circle cx="${ex}" cy="${ey}" r="18" fill="${K}" stroke="none"/><path d="M${ex - 40} ${ey - (s ? 24 : 14)}Q${ex} ${ey - 46} ${ex + 40} ${ey - (s ? 14 : 24)}Q${ex} ${ey - 62} ${ex - 40} ${ey - (s ? 24 : 14)}Z" fill="${K}" stroke="none"/><circle cx="${ex - 10}" cy="${ey - 11}" r="6" fill="#fff" stroke="none"/><circle cx="${ex + 9}" cy="${ey + 11}" r="2.4" fill="#fff" stroke="none"/>`);
});
// brows: the brightest scratches in the picture, sweeping from the bill up to the tufts
for (const s of [-1, 1]) {
  let d = "";
  for (let i = 0; i < 95; i++) { const t = rand(), v = r(-1, 1), x = CX + s * lerp(9, 112, t), y = lerp(236, 150, Math.pow(t, 0.62)) + v * 10; d += ln(x, y, s * r(12, 24), -r(8, 15) * (1.25 - t * 0.7)); }
  strokes(d, s < 0 ? 2.1 : 1.6);
}
// bill and bristles
let bri = "";
for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const t = i / 45; bri += ln(CX + s * 9, 250 + t * 42, s * r(14, 30) * (1 - t * 0.35), r(6, 20) + t * 16); }
strokes(bri, 1.3);
push(`<path d="M${CX} 236C${CX + 17} 244 ${CX + 21} 268 ${CX + 14} 290C${CX + 9} 306 ${CX + 3} 316 ${CX} 324C${CX - 3} 316 ${CX - 9} 306 ${CX - 14} 290C${CX - 21} 268 ${CX - 17} 244 ${CX} 236Z" fill="${K}" stroke="#f4f1e6" stroke-width="1.6"/><path d="M${CX - 5} 246C${CX - 12} 262 ${CX - 11} 284 ${CX - 3} 308M${CX - 9} 256C${CX - 13} 268 ${CX - 12} 280 ${CX - 8} 292M${CX - 1} 244C${CX - 7} 262 ${CX - 6} 284 ${CX} 306" stroke-width="1.8"/>`);
push(`</g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 118</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
