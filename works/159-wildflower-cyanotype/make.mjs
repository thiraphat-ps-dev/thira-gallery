// 159 — Wildflower Cyanotype
// A sun print of wildflowers. Every plant is white; thickness is opacity, so stems block the light
// and thin petals let some through, and overlaps get whiter as they do on real paper.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15901;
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
<title>Wildflower Cyanotype</title>`);

push(`<defs>
<filter id="coat" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.09" numOctaves="4" seed="12" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="mott" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves="5" seed="5" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.02  0 0 0 0 0.09  0 0 0 0 0.24  1.8 0 0 0 -0.75"/></filter>
<filter id="fib" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" values="0 0 0 0 0.9  0 0 0 0 0.95  0 0 0 0 1  0 0 0 -1.2 0.66"/></filter>
<radialGradient id="blue" cx="0.5" cy="0.42" r="0.75"><stop offset="0" stop-color="#1c5a9a"/><stop offset="0.55" stop-color="#123f7c"/><stop offset="1" stop-color="#0a2756"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#f1ede0"/>`);
// brushed emulsion: a block with strokes running past its ends
let br = "";
for (let y = 44; y < 764; y += 15) br += `M${f(r(26, 62))} ${y}L${f(W - r(26, 62))} ${f(y + r(-3, 3))}`;
push(`<g filter="url(#coat)"><path d="${br}" stroke="#5f8fbd" stroke-width="17" opacity="0.65"/><rect x="62" y="52" width="${W - 124}" height="${H - 108}" fill="url(#blue)"/><path d="${br}" stroke="#123f7c" stroke-width="7" opacity="0.6"/></g>
<rect x="60" y="50" width="${W - 120}" height="${H - 100}" filter="url(#mott)" opacity="0.7"/>`);

const WHT = "#f4f8f6";
const fill = (d, o = 0.8) => push(`<path d="${d}" fill="${WHT}" fill-opacity="${o}"/>`);
const str = (d, w, o = 0.9, c = WHT) => push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`);
const VEIN = "#1a4f8c";
const lens = (a, b, w) => { const x = b[0] - a[0], y = b[1] - a[1]; return `M${f(a[0])} ${f(a[1])}Q${f(a[0] + x * 0.45 - y * w)} ${f(a[1] + y * 0.45 + x * w)} ${f(b[0])} ${f(b[1])}Q${f(a[0] + x * 0.45 + y * w)} ${f(a[1] + y * 0.45 - x * w)} ${f(a[0])} ${f(a[1])}Z`; };
const FOOT = [604, 738]; // where all the stalks were laid together
const stalk = (x, y, bow, w, foot = 0) => { const a = [[FOOT[0] + foot, FOOT[1]], [lerp(FOOT[0], x, 0.25) + bow * 0.7 + foot * 0.6, lerp(FOOT[1], y, 0.35)], [lerp(FOOT[0], x, 0.72) + bow, lerp(FOOT[1], y, 0.72)], [x, y]]; str(curve(a), w); return a; };

// ---- ferns arching out to both sides
function fern(pts, len, n) {
  let d = "";
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    const t = 0.14 + 0.85 * i / (n - 1), p = spline(pts, t), q = spline(pts, Math.min(1, t + 0.02)), o = spline(pts, t - 0.02), a = Math.atan2(q[1] - o[1], q[0] - o[0]) + k * 1.15;
    const L = len * Math.pow(Math.sin(Math.PI * Math.min(0.97, t * 0.82 + 0.14)), 1.1), m = Math.max(3, Math.round(L / 9));
    for (let j = 0; j < m; j++) { const u = (j + 0.6) / m, x = p[0] + Math.cos(a) * L * u, y = p[1] + Math.sin(a) * L * u + L * 0.1 * u * u, l = (L * 0.2 + 3) * (1.05 - u * 0.8); for (const s of [-1, 1]) d += lens([x, y], [x + Math.cos(a + s * 0.95) * l, y + Math.sin(a + s * 0.95) * l], 0.3); }
    d += lens(p, [p[0] + Math.cos(a) * L * 1.04, p[1] + Math.sin(a) * L * 1.04 + L * 0.1], 0.02);
  }
  fill(d, 0.62); str(curve(pts), 3.4);
}
fern([[588, 730], [470, 600], [310, 500], [130, 470]], 104, 26);
fern([[620, 730], [750, 610], [900, 540], [1080, 540]], 96, 25);

// ---- cow parsley: rays, umbellets, five-petalled florets
function umbel(x, y, s, rays, tilt = 0) {
  const T = (a, b) => { const c = Math.cos(tilt), n = Math.sin(tilt); return [x + a * c - b * n, y + a * n + b * c]; };
  let st = "", th = "", pt = "", fl = "";
  for (let i = 0; i < rays; i++) {
    const u = -1 + 2 * i / (rays - 1), deep = i % 2, a = u * 1.42, L = s * (deep ? 0.78 : 1) * (1 - 0.1 * u * u), e = T(Math.sin(a) * L, -Math.cos(a) * L * 0.72 - s * 0.1), m = T(Math.sin(a) * L * 0.42, -Math.cos(a * 0.7) * L * 0.42);
    st += curve([[x, y], m, e]); const q = s * 0.2 * (deep ? 0.85 : 1);
    for (let j = 0; j < 13; j++) {
      const b = j * 2.4, z = q * Math.sqrt((j + 0.5) / 13), c = [e[0] + Math.cos(b) * z, e[1] + Math.sin(b) * z * 0.72 - q * 0.35], w = s * 0.026 * r(0.85, 1.2);
      th += line([[e[0], e[1] + q * 0.35], c]);
      const o = r(0, 1.2); for (let k = 0; k < 5; k++) pt += `M${f(c[0])} ${f(c[1])}l${f(Math.cos(o + k * 1.257) * w)} ${f(Math.sin(o + k * 1.257) * w * 0.9)}`; fl += `M${f(c[0])} ${f(c[1])}h.1`;
    }
  }
  str(st, f(s * 0.013 + 0.6), 0.95); str(th, 0.9, 0.8); str(pt, f(s * 0.034), 0.82); str(fl, f(s * 0.012), 0.7, VEIN);
}
stalk(592, 300, -14, 7); umbel(592, 300, 218, 19);
{ const a = [[588, 520], [500, 440], [424, 366]]; str(curve(a), 4); umbel(424, 366, 104, 13, -0.35); str(curve([[594, 580], [680, 490], [736, 420]]), 4); umbel(736, 420, 92, 12, 0.35); }

// ---- daisies: thin petals with veins, dense middle
function daisy(x, y, s, n, sq = 1, a0 = 0) {
  let p = "", v = "";
  for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + r(-0.05, 0.05), L = s * r(0.92, 1.05), w = 2.3 * s / n, P = (u, o) => [x + Math.cos(a) * u * L - Math.sin(a) * o, y + (Math.sin(a) * u * L + Math.cos(a) * o) * sq]; p += curve([P(0.16, 0), P(0.5, w * 0.72), P(0.86, w), P(0.99, w * 0.4), P(0.95, 0), P(1, -w * 0.4), P(0.86, -w), P(0.5, -w * 0.72)], true); for (const o of [-0.4, 0, 0.4]) v += line([P(0.34, o * w * 0.6), P(0.86, o * w)]); }
  fill(p, 0.72); str(v, 1, 0.4, VEIN); fill(`M${f(x - s * 0.24)} ${f(y)}a${f(s * 0.24)} ${f(s * 0.24 * sq)} 0 1 0 ${f(s * 0.48)} 0a${f(s * 0.24)} ${f(s * 0.24 * sq)} 0 1 0 ${f(-s * 0.48)} 0Z`, 0.95);
  let d = ""; for (let i = 0; i < 40; i++) { const t = i * 2.4, q = s * 0.21 * Math.sqrt(i / 40); d += `M${f(x + Math.cos(t) * q)} ${f(y + Math.sin(t) * q * sq)}h.1`; } str(d, f(s * 0.022), 0.6, VEIN);
}
stalk(296, 246, -70, 5, -8); daisy(296, 246, 92, 19, 0.96);
stalk(916, 236, 60, 5, 10); daisy(916, 236, 104, 21, 0.92, 0.1);
stalk(800, 590, 20, 4, 14); daisy(806, 580, 58, 16, 0.86, 0.2);

// ---- poppy heads, dense and round, with their crowns
function pod(x, y, s, a) {
  const T = (p) => place(p, x, y, s, a);
  fill(curve(T([[-0.14, 0.9], [-0.5, 0.62], [-0.66, 0.1], [-0.5, -0.42], [-0.3, -0.6], [0.3, -0.6], [0.5, -0.42], [0.66, 0.1], [0.5, 0.62], [0.14, 0.9]]), true), 0.92);
  const c = [[-0.72, -0.62]]; for (let i = 0; i <= 8; i++) c.push([-0.72 + i * 0.18, -0.86 - (i % 2 ? 0.1 : -0.02)]); c.push([0.72, -0.62], [0, -0.56]); fill(curve(T(c), true), 0.95);
  let v = ""; for (const k of [-0.42, -0.15, 0.15, 0.42]) v += curve(T([[k * 0.6, -0.5], [k * 1.15, 0.1], [k * 0.5, 0.76]])); str(v, 1.4, 0.5, VEIN);
}
stalk(420, 172, -56, 4.4, -4); pod(414, 146, 34, -8); stalk(760, 150, 60, 4.4, 4); pod(766, 124, 38, 9); stalk(216, 384, -60, 3.6, -12); pod(206, 366, 25, -26);

// ---- harebells nodding on hair-thin stems
function bell(x, y, s, a) {
  const T = (p) => place(p, x, y, s, a);
  fill(curve(T([[0, 0], [0.42, 0.16], [0.56, 0.66], [0.86, 1.2], [0.44, 1.06], [0.26, 1.34], [0, 1.1], [-0.26, 1.34], [-0.44, 1.06], [-0.86, 1.2], [-0.56, 0.66], [-0.42, 0.16]]), true), 0.6);
  str(line(T([[0, 0.1], [0, 1]])) + curve(T([[0.2, 0.14], [0.3, 0.7], [0.44, 1.02]])) + curve(T([[-0.2, 0.14], [-0.3, 0.7], [-0.44, 1.02]])), 1.2, 0.5, VEIN); str(line(T([[-0.2, 0.1], [-0.5, -0.24]])) + line(T([[0.2, 0.1], [0.5, -0.24]])) + line(T([[0, 0.06], [0, -0.1]])), 2);
}
str(curve([[622, 730], [800, 560], [960, 440], [1040, 330], [1060, 260]]), 2.6);
for (const [t, dx, dy, a] of [[1, 24, 6, -16], [0.86, 34, 14, -8], [0.76, -40, 8, 14], [0.66, 38, 20, -10]]) { const p = spline([[622, 730], [800, 560], [960, 440], [1040, 330], [1060, 260]], t); str(curve([p, [p[0] + dx * 0.6, p[1] - 14], [p[0] + dx, p[1] + dy]]), 1.8); bell(p[0] + dx, p[1] + dy + 3, 31, a); }

// ---- quaking grass and plain blades
function grass(pts, n) { str(curve(pts), 1.8); let d = "", s = ""; for (let i = 0; i < n; i++) { const t = 0.5 + 0.5 * i / n, p = spline(pts, t), k = i % 2 ? 1 : -1, l = 40 * (1.25 - t), e = [p[0] + k * l, p[1] + l * 0.3]; s += curve([p, [p[0] + k * l * 0.6, p[1] - 7], e]); for (let j = 0; j < 3; j++) d += lens([e[0], e[1] + j * 5], [e[0] + k * (6 - j * 3), e[1] + 13 + j * 5], 0.42); } str(s, 1, 0.8); fill(d, 0.8); }
grass([[590, 730], [440, 560], [250, 330], [160, 140]], 17); grass([[614, 730], [690, 480], [670, 250], [640, 74]], 0); grass([[618, 730], [860, 610], [1040, 440], [1120, 160]], 17);
for (const [x, y, b] of [[520, 90, -30], [330, 560, -30], [700, 500, 30]]) { const a = spline([[FOOT[0], FOOT[1]], [lerp(FOOT[0], x, 0.5) + b, lerp(FOOT[1], y, 0.55)], [x, y]], 0.5); push(`<path d="M${FOOT[0] - 5} ${FOOT[1]}Q${f(a[0] - 5)} ${f(a[1])} ${x} ${y}Q${f(a[0] + 6)} ${f(a[1] + 6)} ${FOOT[0] + 5} ${FOOT[1]}Z" fill="${WHT}" fill-opacity="0.55"/>`); }

// ---- broad leaves at the base, veins showing through, and a tie of thread
for (const [x, y, w] of [[470, 640, 0.24], [742, 660, -0.24], [540, 560, 0.2]]) {
  const b = [FOOT[0], FOOT[1] - 34]; fill(lens(b, [x, y], w), 0.66); let v = line([b, [x, y]]); for (let i = 1; i < 8; i++) { const t = i / 9, p = [lerp(b[0], x, t), lerp(b[1], y, t)], dx = x - b[0], dy = y - b[1], q = Math.sin(Math.PI * t) * 0.17; for (const k of [-1, 1]) v += line([p, [p[0] + dx * 0.1 - k * dy * q, p[1] + dy * 0.1 + k * dx * q]]); } str(v, 1.2, 0.5, VEIN);
}
str("M584 700Q604 708 626 698M584 706Q604 714 626 704M585 712Q604 720 625 710M622 704Q660 690 664 712Q654 724 624 708Q660 726 676 744", 2.2, 1);
push(`<rect width="${W}" height="${H}" filter="url(#fib)" opacity="0.2"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1a3a66" opacity="0.4">thira-gallery · 159</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
