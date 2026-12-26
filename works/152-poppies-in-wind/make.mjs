// 152 — Poppies in Wind
// Poppies leaning in a warm wind. A petal is a few slightly different washes multiplied on top of
// each other; one filter for the whole flower layer roughens edges and pools pigment at the rim.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15201;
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
// Scale, rotate (degrees) and move a list of points
const place = (pts, x, y, s = 1, deg = 0) => {
  const c = Math.cos(deg * Math.PI / 180) * s, n = Math.sin(deg * Math.PI / 180) * s;
  return pts.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c]);
};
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
<title>Poppies in Wind</title>`);

push(`<defs>
<filter id="wash" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="5" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="5" result="b"/>
  <feComposite in="d" in2="b" operator="arithmetic" k1="-0.55" k2="1.3" k3="0" k4="0" result="rim"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="5" seed="11" result="m"/>
  <feColorMatrix in="m" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -0.55" result="mask"/>
  <feComposite in="rim" in2="mask" operator="arithmetic" k1="0.5" k2="0.62" k3="0" k4="0"/>
</filter>
<filter id="fine" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="2.5" result="b"/><feComposite in="d" in2="b" operator="arithmetic" k1="-0.5" k2="1.3" k3="0" k4="0"/>
</filter>
<filter id="wet" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse">
  <feTurbulence type="fractalNoise" baseFrequency="0.009 0.014" numOctaves="4" seed="21" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="9"/>
</filter>
<filter id="paper" x="0" y="0" width="1" height="1">
  <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="9" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="0.9" lighting-color="#fffdf8" result="l"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting>
</filter>
</defs>
<rect width="${W}" height="${H}" fill="#fbf7ee"/>`);

// ---- wet-in-wet ground: a breath of blue-grey sky, warm ochre field, blooms bleeding to the right
push(`<g filter="url(#wet)">`);
const blot = (x, y, rx, ry, c, o) => push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" opacity="${o}"/>`);
blot(260, 210, 330, 90, "#a9c4cf", 0.5); blot(560, 130, 260, 50, "#bcd0d4", 0.42); blot(980, 90, 240, 46, "#b7ccd4", 0.35);
blot(640, 690, 760, 90, "#c9c27a", 0.55); blot(260, 740, 420, 80, "#7f9a62", 0.6); blot(900, 770, 460, 70, "#6f8f68", 0.6);
blot(640, 560, 620, 34, "#e2cf92", 0.55); blot(1010, 520, 260, 30, "#e6a78a", 0.35);
blot(610, 350, 210, 80, "#f4b6a0", 0.42); blot(1000, 300, 170, 50, "#f6c3ae", 0.35);
push(`</g>`);

// Wind: everything leans right, more toward the tip
const lean = (x, y0, y1, k) => [[x, y0], [x + k * 0.06, lerp(y0, y1, 0.35)], [x + k * 0.38, lerp(y0, y1, 0.72)], [x + k, y1]];

push(`<g filter="url(#fine)" style="mix-blend-mode:multiply">`);
// grass strokes: tapered blades, pale behind and dark in front
function blade(x, y, len, k, w, c, o) {
  const a = lean(x, y, y - len, k), L = [], R = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, p = spline(a, t), q = w * (1 - t) ** 0.8 * (0.5 + t); L.push([p[0] - q, p[1]]); R.unshift([p[0] + q, p[1]]); }
  push(`<path d="${curve([...L, ...R], true)}" fill="${c}" opacity="${o}"/>`);
}
for (let i = 0; i < 46; i++) blade(r(-120, W), r(760, 840), r(140, 330), r(70, 190), r(2, 5), pick(["#a8b47a", "#9db28c", "#c2b872"]), 0.4);

// a poppy: wobbling washes, dark heart, stamens. tilt gives the cup, k its size
const reds = ["#e8402a", "#d92a20", "#f0603a", "#c81e22"];
function washShape(pts, c, o, n, wob) {
  for (let i = 0; i < n; i++) push(`<path d="${curve(pts.map(([x, y]) => [x + r(-wob, wob), y + r(-wob, wob)]), true)}" fill="${pick(c)}" opacity="${o}"/>`);
}
// petals in a frame where the flower faces up-right; u is width, v is depth of the cup
function poppy(x, y, s, deg, { cols = reds, open = 1, layers = 4 } = {}) {
  const P = (pts) => place(pts, x, y, s, deg);
  const back = [[-0.12, 0], [-0.62, -0.22], [-0.86, -0.62], [-0.62, -0.98], [-0.2, -0.92], [0.06, -1.1], [0.5, -1.02], [0.88, -0.66], [0.66, -0.2], [0.14, 0]];
  const left = [[0, 0.06], [-0.36, -0.34], [-0.92, -0.5], [-1.24, -0.16], [-1.12, 0.22], [-0.86, 0.3], [-0.5, 0.5], [-0.1, 0.38]];
  const right = [[0.02, 0.04], [0.44, -0.34], [1.0, -0.56], [1.4, -0.3], [1.3, 0.02], [1.42, 0.22], [0.96, 0.44], [0.46, 0.46], [0.1, 0.3]];
  const front = [[-0.08, -0.06], [-0.62, 0.02], [-0.84, 0.4], [-0.52, 0.76], [-0.1, 0.68], [0.24, 0.88], [0.72, 0.68], [0.86, 0.26], [0.5, 0], [0.1, -0.08]];
  const sq = (pts) => pts.map(([a, b]) => [a * open, b]);
  washShape(P(sq(back)), cols, 0.36, layers, s * 0.045);
  washShape(P(sq(left)), cols, 0.36, layers, s * 0.045);
  washShape(P(sq(right)), cols, 0.36, layers, s * 0.045);
  washShape(P(sq(front)), cols, 0.34, layers, s * 0.05);
  // pigment dragged from the heart along the petals
  let d = "";
  for (let i = 0; i < 34; i++) { const a = r(0, 6.28), q = r(0.5, 0.95); d += curve(P([[Math.cos(a) * 0.2, Math.sin(a) * 0.14 - 0.05], [Math.cos(a + 0.1) * q * 0.6, Math.sin(a + 0.1) * q * 0.5 - 0.05], [Math.cos(a + 0.16) * q, Math.sin(a + 0.16) * q * 0.75 - 0.05]])); }
  push(`<path d="${d}" fill="none" stroke="#a3121c" stroke-width="${f(s * 0.016)}" opacity="0.4" stroke-linecap="round"/>`);
  washShape(P([[-0.3, -0.06], [-0.18, -0.28], [0.08, -0.32], [0.32, -0.16], [0.3, 0.1], [0.06, 0.2], [-0.2, 0.14]]), ["#2a1526", "#3a1630", "#231a33"], 0.42, 3, s * 0.04);
}
function stalk(x, y, k, y0, w) {
  const a = [[x - k, y0], [x - k * 0.9, lerp(y0, y, 0.4)], [x - k * 0.5, lerp(y0, y, 0.78)], [x, y]];
  push(`<path d="${curve(a)}" fill="none" stroke="#5c7a45" stroke-width="${w}" opacity="0.75" stroke-linecap="round"/><path d="${curve(a.map((p) => [p[0] + w * 0.3, p[1]]))}" fill="none" stroke="#33502f" stroke-width="${f(w * 0.45)}" opacity="0.55"/>`);
  let d = "";
  for (let i = 0; i < 40; i++) { const p = spline(a, r(0.1, 0.95)), q = pick([-1, 1]); d += `M${f(p[0])} ${f(p[1])}l${f(q * r(w, w * 2.2) + 3)} ${f(r(-4, 3))}`; }
  push(`<path d="${d}" stroke="#4d6b3a" stroke-width="0.9" fill="none" opacity="0.6"/>`);
}
// a poppy from the side: a cup streaming away from the wind, sitting on its stalk at (x, y)
function side(x, y, s, deg, { cols = reds, layers = 4 } = {}) {
  const P = (pts) => place(pts, x, y, s, deg);
  washShape(P([[-0.1, -0.1], [-0.5, -0.5], [-0.62, -1.05], [-0.3, -1.32], [0.1, -1.22], [0.5, -1.4], [0.82, -1.1], [0.6, -0.5], [0.12, -0.08]]), cols, 0.34, layers, s * 0.04);
  washShape(P([[-0.12, -0.02], [-0.72, -0.2], [-1.02, -0.62], [-0.98, -1.02], [-0.62, -1.1], [-0.3, -0.92], [-0.02, -0.5], [0.06, -0.06]]), cols, 0.36, layers, s * 0.04);
  washShape(P([[-0.04, 0], [0.02, -0.52], [0.36, -0.98], [0.82, -1.12], [1.32, -1.2], [1.5, -0.86], [1.12, -0.62], [0.96, -0.3], [0.5, -0.02]]), cols, 0.36, layers, s * 0.04);
  washShape(P([[-0.1, 0.02], [-0.42, -0.34], [-0.4, -0.78], [0.02, -0.92], [0.42, -0.8], [0.52, -0.36], [0.16, 0.02]]), cols, 0.3, layers, s * 0.04);
  washShape(P([[-0.12, 0.02], [-0.22, -0.2], [0, -0.32], [0.24, -0.18], [0.14, 0.04]]), ["#5a1a2a", "#7a1822"], 0.3, 2, s * 0.03);
}
const far = [[70, 520, 26], [168, 540, 30], [470, 540, 26], [1140, 500, 34], [905, 585, 24], [800, 545, 30]];
// stems stop where the bloom begins, as a painter would leave them
far.forEach(([x, y, s], i) => i % 3 === 1 ? stalk(x, y, 34, 780, 2.4) : stalk(x - s * 0.3, y + s * 0.72, 30, 780, 2.4));
// drooping buds
for (const [x, y, k, s] of [[400, 400, 90, 28], [908, 440, 70, 22]]) {
  push(`<path d="${curve([[x - k, 820], [x - k * 0.8, 620], [x - k * 0.35, y - 20], [x - 4, y - s * 1.7], [x + s * 0.6, y - s * 0.7]])}" fill="none" stroke="#5f7d47" stroke-width="5" opacity="0.8" stroke-linecap="round"/>`);
  washShape(place([[0, -1], [0.6, -0.6], [0.66, 0.2], [0.3, 0.95], [-0.3, 0.95], [-0.66, 0.2], [-0.6, -0.6]], x + s * 0.7, y, s, -14), ["#6f8f4e", "#567a45", "#8aa35a"], 0.45, 4, 3);
  washShape(place([[0.05, -0.5], [0.22, 0.1], [0.1, 0.95], [-0.02, 0.2]], x + s * 0.7, y, s, -14), ["#e0402c"], 0.7, 2, 1);
}
stalk(222, 372, 110, 830, 6); stalk(1008, 428, 110, 830, 7); stalk(586, 418, 120, 840, 10);
// front grass and lobed leaves
for (let i = 0; i < 46; i++) blade(r(-120, W), r(800, 850), r(120, 300), r(60, 170), r(3, 7), pick(["#5d7d43", "#47683d", "#7f9450", "#3e5f4c"]), 0.5);
push(`</g>`);

// ---- flower heads, on their own rougher, wetter layer
push(`<g filter="url(#wash)" style="mix-blend-mode:multiply">`);
const pale = ["#ee7a5a", "#f08e68", "#e6614a"];
far.forEach(([x, y, s], i) => i % 3 === 1 ? side(x + 8, y + 6, s * 1.1, 24, { cols: pale, layers: 2 }) : poppy(x, y, s, r(8, 26), { cols: pale, layers: 2 }));
side(230, 380, 104, 26);
poppy(1040, 362, 100, 28, { open: 0.92 });
poppy(655, 285, 188, 14, { layers: 5 });
push(`</g>`);

// ---- dry details, kept crisp: seed crowns, stamens
function heart(x, y, s, deg) {
  const c = place([[0, -0.06]], x, y, s, deg)[0], q = s * 0.17;
  let fil = "", an = "";
  for (let i = 0; i < 46; i++) { const a = r(0, 6.28), l = r(1.35, 2.4) * q, e = [c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l * 0.78]; fil += `M${f(c[0] + Math.cos(a) * q * 0.8)} ${f(c[1] + Math.sin(a) * q * 0.6)}L${f(e[0])} ${f(e[1])}`; an += `<ellipse cx="${f(e[0])}" cy="${f(e[1])}" rx="${f(s * 0.022)}" ry="${f(s * 0.014)}" transform="rotate(${f(a * 57)} ${f(e[0])} ${f(e[1])})"/>`; }
  push(`<path d="${fil}" stroke="#1d1020" stroke-width="${f(s * 0.008)}" fill="none" opacity="0.8"/><g fill="#1b0f1d" opacity="0.9">${an}</g><ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(q)}" ry="${f(q * 0.8)}" fill="#8fa45c"/><ellipse cx="${f(c[0] + q * 0.2)}" cy="${f(c[1] + q * 0.2)}" rx="${f(q * 0.75)}" ry="${f(q * 0.55)}" fill="#5f7a45" opacity="0.7"/>`);
  let ray = "";
  for (let i = 0; i < 10; i++) { const a = i * 0.628; ray += `M${f(c[0])} ${f(c[1])}l${f(Math.cos(a) * q * 0.85)} ${f(Math.sin(a) * q * 0.66)}`; }
  push(`<path d="${ray}" stroke="#2b2a22" stroke-width="${f(s * 0.014)}" fill="none"/>`);
}
heart(1040, 362, 100, 28); heart(655, 285, 188, 14);

// ---- splatter thrown downwind, two loose petals
let sp = "";
for (let i = 0; i < 70; i++) { const t = rand(), x = 760 + t * 440 + r(-60, 60), y = 260 - t * 90 + r(-130, 170); sp += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + 4.6 * rand() ** 4)}"/>`; }
push(`<g fill="#dd3a28" opacity="0.6">${sp}</g>`);
push(`<g style="mix-blend-mode:multiply">`);
washShape(place([[-1, 0], [-0.4, -0.6], [0.5, -0.5], [1, 0.1], [0.3, 0.3], [-0.4, 0.4]], 884, 150, 34, 24), reds, 0.4, 4, 2.4);
washShape(place([[-1, 0], [-0.3, -0.5], [0.6, -0.6], [1, 0], [0.2, 0.5]], 1106, 122, 22, -30), reds, 0.38, 4, 1.8);
push(`</g>`);
push(`<rect width="${W}" height="${H}" filter="url(#paper)" style="mix-blend-mode:multiply" opacity="0.42"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3a2a28" opacity="0.4">thira-gallery · 152</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
