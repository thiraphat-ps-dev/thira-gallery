// 119 — Two Koi, One Red
// Two koi from above, circling in empty water. Each body is swept along a curved spine in sumi
// washes; scales, fin rays and barbels come from a drier brush. One pigment besides the ink.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1191;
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


const INK = "#17191d", RED = "#c9281c";
function whip(ctrl, w, peak = 0.35, end = 0.12) {
  const s = spline(ctrl, 8), n = s.length, L = [], R = [], step = Math.max(2, Math.round(n / 9));
  for (let i = 0; i < n; i += step) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], t = i / (n - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (w / 2) * (end + (1 - end) * Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(peak)))), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    L.push([s[i][0] + nx * h, s[i][1] + ny * h]); R.unshift([s[i][0] - nx * h, s[i][1] - ny * h]);
  }
  return smooth([...L, s[n - 1], ...R], true);
}
const fill = (d, c, o) => push(`<path d="${d}" fill="${c}" opacity="${o}"/>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Two Koi, One Red</title>
<defs>
  <radialGradient id="pp" cx=".5" cy=".5" r=".8"><stop offset="0" stop-color="#f8f4e9"/><stop offset="1" stop-color="#e6dfcc"/></radialGradient>
  <filter id="sumi" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="4" seed="14" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.013 0.02" numOctaves="5" seed="31"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.4 -0.22" result="m"/>
    <feComposite in="d" in2="m" operator="in"/>
  </filter>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="fibre" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.4" numOctaves="4" seed="6"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.25  0 0 0 -1.4 0.78"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#pp)"/><rect width="${W}" height="${H}" filter="url(#fibre)" opacity=".32"/>`);

// ---------- water: a turning sweep of pale, dry strokes, each stroke many bristles
const water = [];
for (const [R0, a0, a1, w, o] of [[372, -2.75, -0.7, 34, 0.16], [380, 0.3, 2.35, 40, 0.16], [120, -0.4, 1.9, 22, 0.13], [118, 2.8, 5.0, 20, 0.12], [470, 2.2, 3.5, 30, 0.1], [474, -0.75, 0.5, 30, 0.1]])
  for (let i = 0; i < w / 2.6; i++) {
    const q = R0 + (i * 2.6 - w / 2) + r(-1, 1), s = a0 + r(0, 0.22), e = a1 - r(0, 0.5), p = [];
    for (let k = 0; k <= 5; k++) { const a = lerp(s, e, k / 5); p.push([600 + Math.cos(a) * q * 1.22, 400 + Math.sin(a) * q * 0.93]); }
    water.push(`<path d="${smooth(p)}" stroke-width="${f(r(0.8, 3.4))}" opacity="${f(o * r(0.6, 1.5) * 10) / 10}"/>`);
  }
push(`<g fill="none" stroke="#3a4248" stroke-linecap="round">${water.join("")}</g>`);

// ---------- lotus leaves running off two corners
function pad(cx, cy, R, cut) {
  const p = [], n = 26;
  for (let i = 0; i <= n; i++) { const a = cut + 0.16 + (i / n) * (6.283 - 0.32), q = R * (1 + 0.035 * Math.sin(a * 7) + r(-0.018, 0.018)); p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.94]); }
  const d = smooth(p) + `L${cx} ${cy}Z`;
  fill(d, "#39424a", 0.42); fill(smooth(p.map(([x, y]) => [lerp(cx, x, 0.84) + R * 0.05, lerp(cy, y, 0.84) + R * 0.05]), true), INK, 0.42);
  push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="3" opacity=".5"/>`);
  let v = "";
  for (let i = 0; i < 15; i++) { const a = cut + 0.3 + (i / 14) * 5.68, b = a + r(-0.06, 0.06); v += whip([[cx, cy], [cx + Math.cos(b) * R * 0.5, cy + Math.sin(b) * R * 0.47], [cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.87]], 6, 0.2); }
  fill(v, "#efe9da", 0.62);
}

// ---------- a koi: spine runs head to tail; `at(t, v)` is a point on it
function koi(spine, dark) {
  const s = spline(spine, 40), n = s.length;
  const wd = (t) => 57 * (t < 0.36 ? Math.pow(Math.sin((Math.PI / 2) * clamp((t + 0.012) / 0.372)), 0.56) : lerp(1, 0.2, Math.pow((t - 0.36) / 0.64, 1.25)));
  const fr = (t) => { const i = clamp(Math.round(t * (n - 1)), 1, n - 2), dx = s[i + 1][0] - s[i - 1][0], dy = s[i + 1][1] - s[i - 1][1], l = Math.hypot(dx, dy); return [s[i][0], s[i][1], dx / l, dy / l]; };
  const at = (t, v) => { const [x, y, a, b] = fr(t), w = wd(t); return [x - b * v * w, y + a * v * w]; };
  const edge = (a, b, v, k = 14) => Array.from({ length: k + 1 }, (_, i) => at(lerp(a, b, i / k), v));
  const nose = (() => { const [x, y, a, b] = fr(0); return [x - a * 9, y - b * 9]; })();
  const outline = [nose, ...edge(0.012, 1, 1, 16), ...edge(0.012, 1, -1, 16).reverse()];
  const body = smooth(outline, true);
  // shade on the pond floor
  push(`<path d="${body}" fill="#2c353b" opacity=".3" filter="url(#soft)" transform="translate(26 44)"/>`);
  push(`<g filter="url(#sumi)">`);
  // fins: a wash, then rays pulled out from the root
  function fan(root, ang, len, spread, rays, bend, o) {
    const tip = (u, k = 1) => { const a = ang + (u - 0.5) * spread, L = len * k * (0.72 + 0.28 * Math.sin(Math.PI * (0.18 + u * 0.72))) * (1 + 0.035 * Math.sin(u * 40)); return [root[0] + Math.cos(a + bend) * L, root[1] + Math.sin(a + bend) * L]; };
    const midp = (u, k = 0.5) => { const a = ang + (u - 0.5) * spread * 0.8; return [root[0] + Math.cos(a) * len * k, root[1] + Math.sin(a) * len * k]; };
    const rim = Array.from({ length: 13 }, (_, i) => tip(i / 12)), d = smooth([root, midp(0), ...rim, midp(1)], true);
    fill(d, "#59636a", o); fill(smooth([root, midp(0.1, 0.42), midp(0.5, 0.62), midp(0.9, 0.42)], true), INK, o * 1.1);
    let ry = "";
    for (let i = 0; i < rays; i++) { const u = (i + 0.5) / rays; ry += whip([root, midp(u), tip(u, r(0.86, 0.99))], 3.6, 0.25); }
    fill(ry, INK, dark ? 0.62 : 0.5);
  }
  const head = (t) => { const [, , a, b] = fr(t); return Math.atan2(b, a); };
  for (const v of [1, -1]) {
    fan(at(0.235, v * 0.9), head(0.235) + v * 0.98, 122, 1.0, 13, -v * 0.24, 0.32);
    fan(at(0.56, v * 0.86), head(0.56) + v * 0.62, 72, 0.8, 9, -v * 0.2, 0.3);
  }
  const te = at(0.975, 0), ta = head(0.96);
  fan(te, ta + 0.26, 168, 0.62, 13, 0.3, 0.32); fan(te, ta - 0.24, 150, 0.56, 12, 0.02, 0.32);
  // body: paper first, then wash
  push(`<path d="${body}" fill="#f7f2e6"/>`);
  const band = (a, b, v0, v1) => smooth([...edge(a, b, v0, 12), ...edge(a, b, v1, 12).reverse()], true);
  if (dark) {
    fill(body, "#3b434a", 0.5); fill(band(0.16, 0.99, -0.74, 0.74), INK, 0.62); fill(band(0.2, 0.96, -0.42, 0.42), INK, 0.6);
    fill(band(0.02, 0.15, -0.5, 0.5), INK, 0.6);
  } else {
    fill(band(0.03, 0.99, 0.52, 0.99), "#59636a", 0.32); fill(band(0.03, 0.99, -0.99, -0.66), "#59636a", 0.24);
    const blot = (c) => { const d = smooth(c.map(([t, v]) => at(t, v)), true); fill(d, RED, 0.93); return d; };
    blot([[0.035, 0], [0.05, 0.5], [0.1, 0.62], [0.15, 0.5], [0.175, 0.1], [0.165, -0.4], [0.11, -0.6], [0.05, -0.5]]);
    blot([[0.245, -0.2], [0.26, 0.5], [0.31, 0.9], [0.38, 0.86], [0.42, 0.5], [0.475, 0.62], [0.52, 0.3], [0.5, -0.2], [0.44, -0.5], [0.4, -0.92], [0.32, -0.94], [0.27, -0.7]]);
    blot([[0.62, 0.2], [0.64, 0.85], [0.71, 0.93], [0.78, 0.6], [0.8, 0], [0.76, -0.5], [0.7, -0.35], [0.65, -0.3]]);
    blot([[0.88, 0], [0.89, 0.8], [0.95, 0.9], [0.98, 0], [0.95, -0.9], [0.9, -0.7]]);
  }
  // scales in offset rows; on the dark fish they are left as pale rims
  let sc = "";
  for (let i = 0; i < 46; i++) {
    const t = 0.225 + i * 0.0163, m = t < 0.7 ? 4 : 3;
    for (let j = -m; j <= m; j++) {
      const v = ((j + (i % 2 ? 0.5 : 0)) / (m + 0.4)) * 0.98; if (Math.abs(v) > 0.95) continue;
      const h = 0.47 / m, a = at(t, v - h), b = at(t + 0.02, v), c = at(t, v + h), q = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2];
      sc += `M${f(a[0])} ${f(a[1])}Q${f(q[0])} ${f(q[1])} ${f(c[0])} ${f(c[1])}`;
    }
  }
  push(`<path d="${sc}" fill="none" stroke="${dark ? "#e9e4d6" : INK}" stroke-width="${dark ? 1.7 : 1.5}" opacity="${dark ? 0.62 : 0.5}" stroke-linecap="round"/>`);
  // dorsal fin, folded over to one side
  fill(smooth([at(0.35, 0), at(0.42, 0.26), at(0.55, 0.36), at(0.69, 0.42), at(0.72, 0.2), at(0.64, 0), at(0.5, -0.06)], true), dark ? "#0c0d10" : "#4c555c", dark ? 0.9 : 0.72);
  let dr = ""; for (let i = 0; i < 9; i++) dr += whip([at(0.37 + i * 0.033, 0), at(0.4 + i * 0.034, 0.2), at(0.43 + i * 0.033, 0.33)], 2.4, 0.3); fill(dr, dark ? "#cfcabc" : INK, 0.7);
  // contour, loaded and lifted
  for (const v of [1, -1]) fill(whip([nose, ...edge(0.012, 0.99, v, 9)], v > 0 ? 7 : 5, 0.3, 0.2), INK, 0.86);
  // head: gill covers, eyes, nostrils, barbels
  for (const v of [1, -1]) {
    fill(whip([at(0.12, v * 0.97), at(0.175, v * 0.84), at(0.205, v * 0.5), at(0.2, v * 0.16)], 5, 0.4), dark ? "#e9e4d6" : INK, 0.75);
    const e = at(0.078, v * 0.84), p = at(0.03, v * 0.36);
    push(`<circle cx="${f(e[0])}" cy="${f(e[1])}" r="8" fill="#f7f2e6"/><circle cx="${f(e[0])}" cy="${f(e[1])}" r="6.2" fill="#08090b"/><circle cx="${f(e[0] - 2)}" cy="${f(e[1] - 2)}" r="1.9" fill="#fff"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="2.2" fill="${dark ? "#e9e4d6" : INK}"/>`);
    const [x, y, a, b] = fr(0.01), o = (u, w) => [x - a * u - b * v * w, y - b * u + a * v * w];
    fill(whip([at(0.014, v * 0.8), o(12, 32), o(28, 36), o(40, 28)], 3.8, 0.2), INK, 0.85);
  }
  push(`</g>`);
}
const ring = (a0, dir = 1) => Array.from({ length: 8 }, (_, i) => { const t = i / 7, a = a0 - t * 1.98, q = 1 + 0.16 * Math.pow(t, 2) * Math.sin(t * 3.6) - 0.05 * t; return [600 + Math.cos(a) * 296 * q, 400 + Math.sin(a) * 222 * q]; });

push(`<g filter="url(#sumi)">`); pad(1130, 66, 176, 2.5); pad(36, 742, 150, -0.9); pad(196, 806, 66, -1.6);
// duckweed, and a few flicks off the brush
for (let i = 0; i < 26; i++) { const c = i % 2 ? [1010 + r(-90, 120), 270 + r(-50, 60)] : [120 + r(-90, 170), 560 + r(-50, 60)]; push(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r(2, 6.5))}" fill="${INK}" opacity="${f(r(0.3, 0.8))}"/>`); }
push(`</g>`);
koi(ring(3.36), true);
koi(ring(0.22), false);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 119</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
