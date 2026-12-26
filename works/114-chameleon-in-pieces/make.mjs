// 114 — Chameleon, in Pieces
// A mosaic of some seven thousand tesserae. Regions are painted on a grid, tiles are relaxed inside
// each region as squares turned to follow its edge, then coloured by where they sit on the animal.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1141;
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


const S = 2, GW = W / S, GH = H / S, N = GW * GH;
// ---------- regions, painted back to front into a label grid
const [BG, BRANCH, LEAF, FAR, TAIL, BODY, HEAD, LEG, EYE, MOUTH] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const lab = new Uint8Array(N), part = new Float32Array(N); // part: position along a limb, 0..1
function fillPoly(p, id) {
  for (let j = 0; j < GH; j++) {
    const y = (j + 0.5) * S, xs = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k] / S - 0.5)); i < Math.min(GW, xs[k + 1] / S - 0.5); i++) lab[j * GW + i] = id;
  }
}
// limb: control points [x, y, radius]
function limb(c, id) {
  const s = spline(c, 60);
  s.forEach(([x, y, q], k) => {
    for (let j = Math.max(0, ((y - q) / S) | 0); j <= Math.min(GH - 1, (y + q) / S); j++)
      for (let i = Math.max(0, ((x - q) / S) | 0); i <= Math.min(GW - 1, (x + q) / S); i++)
        if (Math.hypot((i + 0.5) * S - x, (j + 0.5) * S - y) < q) { lab[j * GW + i] = id; part[j * GW + i] = k / s.length; }
  });
}
const leaf = (x, y, a, L, w) => {
  const c = Math.cos(a), s = Math.sin(a), q = [[0, 0], [0.25, 0.8], [0.55, 1], [0.85, 0.5], [1, 0], [0.85, -0.45], [0.55, -0.9], [0.25, -0.7]];
  fillPoly(spline(q.map(([u, v]) => [x + c * u * L - s * v * w, y + s * u * L + c * v * w]), 10, true), LEAF);
};
leaf(196, 640, -2.2, 190, 42); leaf(110, 690, 0.9, 150, 36); leaf(1080, 560, -1.1, 210, 44); leaf(930, 652, 0.95, 160, 38); leaf(1150, 590, 0.6, 130, 36); leaf(330, 690, 1.1, 120, 32);
limb([[-40, 690, 30], [180, 652, 33], [420, 640, 36], [660, 652, 38], [900, 626, 32], [1060, 584, 27], [1240, 556, 22]], BRANCH);
limb([[186, 650, 16], [140, 590, 12], [60, 540, 8], [-20, 520, 7]], BRANCH);
limb([[500, 420, 36], [528, 500, 24], [520, 566, 20], [528, 612, 24]], FAR);
limb([[690, 410, 40], [650, 500, 26], [664, 566, 20], [660, 616, 25]], FAR);
limb([[800, 296, 74], [886, 336, 60], [968, 396, 47], [1016, 478, 38], [1008, 566, 31], [940, 616, 26], [862, 594, 22], [836, 530, 18.5], [876, 482, 15], [928, 498, 12], [934, 544, 10], [902, 560, 8]], TAIL);
const bodyLine = spline([[380, 214], [470, 196], [570, 158], [680, 152], [780, 190], [856, 256], [874, 330], [826, 400], [730, 456], [610, 478], [490, 462], [400, 430], [350, 380], [350, 280]], 14, true);
fillPoly(bodyLine, BODY);
const headLine = spline([[150, 344], [168, 312], [214, 276], [262, 232], [330, 172], [420, 104], [446, 112], [444, 180], [432, 270], [428, 350], [400, 412], [330, 420], [250, 402], [180, 376]], 12, true);
fillPoly(headLine, HEAD);
limb([[158, 354, 4.5], [230, 362, 4.5], [310, 362, 4.5], [376, 338, 4.5]], MOUTH);
limb([[462, 398, 46], [420, 470, 32], [396, 524, 25], [424, 572, 21], [438, 602, 22]], LEG);
limb([[438, 598, 22], [410, 632, 17], [404, 668, 12]], LEG); limb([[438, 598, 22], [470, 630, 17], [474, 672, 12]], LEG);
limb([[772, 372, 62], [730, 460, 42], [742, 530, 28], [790, 572, 23], [804, 598, 22]], LEG);
limb([[804, 598, 22], [778, 628, 17], [768, 666, 12]], LEG); limb([[804, 598, 22], [838, 622, 17], [846, 662, 12]], LEG);
const [ex, ey] = [298, 280];
limb([[ex, ey, 56], [ex, ey, 56]], EYE);

// ---------- distance to the nearest region border, and the tile direction that follows it
function edt(isSeed) {
  const INF = 1e9, g = new Float64Array(N).fill(INF);
  for (let i = 0; i < N; i++) if (isSeed(i)) g[i] = 0;
  const pass = (n, get, set) => {
    const v = new Int32Array(n), z = new Float64Array(n + 1), q = new Float64Array(n);
    for (let i = 0; i < n; i++) q[i] = get(i);
    let k = 0; z[0] = -INF; z[1] = INF;
    for (let i = 1; i < n; i++) {
      let s;
      while ((s = (q[i] + i * i - q[v[k]] - v[k] * v[k]) / (2 * i - 2 * v[k])) <= z[k]) k--;
      v[++k] = i; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let i = 0; i < n; i++) { while (z[k + 1] < i) k++; set(i, (i - v[k]) ** 2 + q[v[k]]); }
  };
  for (let x = 0; x < GW; x++) pass(GH, (y) => g[y * GW + x], (y, d) => (g[y * GW + x] = d));
  for (let y = 0; y < GH; y++) pass(GW, (x) => g[y * GW + x], (x, d) => (g[y * GW + x] = d));
  return g.map((d) => Math.sqrt(d) * S);
}
const edge = new Uint8Array(N);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const k = j * GW + i;
  if ((i + 1 < GW && lab[k] !== lab[k + 1]) || (j + 1 < GH && lab[k] !== lab[k + GW])) edge[k] = 1;
}
const dist = edt((i) => edge[i]);
function blur(a, q) {
  let b = a;
  for (let it = 0; it < 2; it++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const c = new Float64Array(N);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      let s = 0;
      for (let k = -q; k <= q; k++) s += b[clamp(j + dy * k, 0, GH - 1) * GW + clamp(i + dx * k, 0, GW - 1)];
      c[j * GW + i] = s / (2 * q + 1);
    }
    b = c;
  }
  return b;
}
const soft = blur(dist, 4);
const angle = (x, y) => {
  const i = clamp((x / S) | 0, 2, GW - 3), j = clamp((y / S) | 0, 2, GH - 3), k = j * GW + i;
  if (lab[k] === EYE) return Math.atan2(y - ey, x - ex);
  return Math.atan2(soft[k + 2 * GW] - soft[k - 2 * GW], soft[k + 2] - soft[k - 2]);
};

// ---------- scatter sites and relax them (Lloyd steps under a turned square metric)
const size = { [BG]: 14.6, [BRANCH]: 12, [LEAF]: 11.5, [FAR]: 10, [TAIL]: 9.6, [BODY]: 10.6, [HEAD]: 9.4, [LEG]: 9.4, [EYE]: 7.8, [MOUTH]: 8.5 };
const sites = [];
const count = new Float64Array(10);
for (let k = 0; k < N; k++) {
  const id = lab[k]; count[id] += (S * S) / size[id] ** 2;
}
const cells = Array.from({ length: 10 }, () => []);
for (let k = 0; k < N; k++) cells[lab[k]].push(k);
cells.forEach((c, id) => { for (let n = 0; n < count[id]; n++) { const k = c[Math.floor(((n + rand()) / count[id]) * c.length)] ?? c[0]; sites.push({ x: ((k % GW) + rand()) * S, y: (((k / GW) | 0) + rand()) * S, id, a: 0, n: 0 }); } });
const B = 24, bw = Math.ceil(W / B), bh = Math.ceil(H / B);
for (let it = 0; it < 44; it++) {
  const bin = Array.from({ length: bw * bh }, () => []);
  for (const s of sites) { s.a = angle(s.x, s.y); s.c = Math.cos(s.a); s.s = Math.sin(s.a); s.sx = s.sy = s.n = 0; bin[clamp((s.y / B) | 0, 0, bh - 1) * bw + clamp((s.x / B) | 0, 0, bw - 1)].push(s); }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i, x = (i + 0.5) * S, y = (j + 0.5) * S, bi = (x / B) | 0, bj = (y / B) | 0;
    if (edge[k] && it < 38) continue;
    let best = null, bd = 1e9;
    for (let v = Math.max(0, bj - 1); v <= Math.min(bh - 1, bj + 1); v++) for (let u = Math.max(0, bi - 1); u <= Math.min(bw - 1, bi + 1); u++) for (const s of bin[v * bw + u]) {
      if (s.id !== lab[k]) continue;
      const dx = x - s.x, dy = y - s.y, d = Math.max(Math.abs(dx * s.c + dy * s.s), Math.abs(dy * s.c - dx * s.s));
      if (d < bd) { bd = d; best = s; }
    }
    if (best) { best.sx += x; best.sy += y; best.n++; }
  }
  for (const s of sites) if (s.n) { s.x = s.sx / s.n; s.y = s.sy / s.n; }
}

// ---------- colour
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (cs, t) => { const u = clamp(t) * (cs.length - 1), i = Math.min(cs.length - 2, u | 0); return mix(hex(cs[i]), hex(cs[i + 1]), u - i); };
const GREEN = ["#0d4f52", "#13776a", "#22a27a", "#6cc56a", "#c3e06a", "#f2f3a0"];
const WINE = ["#3a1236", "#5f1a40", "#92264a", "#c5414f", "#e8766a"];
function colour(s) {
  const { x, y, id } = s, k = clamp((y / S) | 0, 0, GH - 1) * GW + clamp((x / S) | 0, 0, GW - 1), d = dist[k], j = r(-1, 1);
  if (id === BG) {
    if (d < 11) return ramp(["#f0b48a", "#f6cfa2"], rand());
    const g = 1 - Math.hypot((x - 560) / 760, (y - 330) / 520);
    return ramp(WINE, g * 0.95 + j * 0.13 + 0.05);
  }
  if (id === BRANCH) { const cy = d / 30; return ramp(["#3a2118", "#6b3d22", "#a5682f", "#dba04c"], (part[k] * 0 + (lab[Math.max(0, k - GW * 9)] !== BRANCH ? 0.85 : 0.35) - (lab[Math.min(N - 1, k + GW * 9)] !== BRANCH ? 0.3 : 0)) + j * 0.17 + cy * 0.05); }
  if (id === LEAF) return ramp(["#c4571d", "#e88b25", "#f7bf45", "#fbe08a"], d / 34 + j * 0.2 + 0.12);
  if (id === MOUTH) return hex("#0b3438");
  if (id === EYE) {
    const q = Math.hypot(x - ex, y - ey);
    if (q > 48) return hex("#0f5a58"); if (q > 40) return ramp(["#f6c744", "#ffe48a"], rand()); if (q > 32) return ramp(["#e4572e", "#f08a3c"], rand());
    return ramp(q > 24 ? ["#f6c744", "#ffe9a0"] : ["#1b8f7d", "#63cfa0"], rand());
  }
  // skin: light from the upper left, oblique bars, a pale flank stripe, warm spots
  if (id === FAR) return ramp(GREEN, 0.12 + j * 0.08 + d / 160);
  if (id === LEG || id === TAIL) {
    const p = part[k], band = Math.sin(p * (id === TAIL ? 44 : 20)) > 0.25;
    const base = (id === TAIL ? 0.5 - (x - 840) / 1500 : 0.52) + d / 130 + j * 0.09 - (d < 9 ? 0.16 : 0);
    if (band && d > 9) return ramp(id === TAIL ? ["#e8743b", "#f7c04a"] : ["#c9dc55", "#f0ea8c"], 0.5 + j * 0.5);
    return ramp(GREEN, base);
  }
  if (id === HEAD) {
    if (y < 420 - (x - 150) * 0.9 + 60 && d < 10 && y < 300) return ramp(["#f7c04a", "#f0843c"], rand());
    if (y > 366) return ramp(["#7fd0a0", "#d9f0b0"], 0.5 + j * 0.5 - (y - 366) / 160);
    const ray = Math.sin(Math.atan2(y - ey, x - ex) * 9) > 0.55 && x > 330;
    return ray ? ramp(["#e8743b", "#f7c04a"], rand()) : ramp(GREEN, 0.72 - (y - 160) / 420 + (300 - x) / 1400 + j * 0.1);
  }
  const u = (x - 400) / 470, vy = (y - 160) / 310, flank = 300 + 26 * Math.sin(u * 3);
  if (d < 11 && y < 300) return Math.sin(x / 9) > 0 ? hex("#f7c04a") : hex("#e4572e");
  if (Math.abs(y - flank) < 13 && x > 445 && x < 810) return ramp(["#f3efcf", "#fffbe6"], rand());
  if (d < 12 && y > 400) return ramp(GREEN, 0.3 + j * 0.06);
  const bar = Math.sin((x + (y - 300) * 0.35) / 21.5 + Math.sin(y / 40) * 0.5);
  if (bar > 0.5) return ramp(["#c9dc55", "#f0ea8c"], 0.75 - vy * 0.8 + j * 0.3);
  if (bar < -0.82 && Math.abs(y - flank) > 24) return ramp(["#d6502c", "#f39a4a"], 0.8 - vy * 0.7 + j * 0.3);
  return ramp(GREEN, 0.66 - vy * 0.55 + j * 0.1);
}
const groups = new Map();
for (const s of sites) {
  if (!s.n) continue;
  const c = colour(s).map((v) => clamp(Math.round(v / 14) * 14, 0, 255)), key = "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const area = Math.min(Math.sqrt(s.n) * S, size[s.id] * 1.25), h = (area / 2) * 0.93, t = r(0.9, 1.1), [a, b] = [h * t, h / t];
  const q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => { u += r(-0.6, 0.6); v += r(-0.6, 0.6); return [Math.round((s.x + u * s.c - v * s.s) * 2) / 2, Math.round((s.y + u * s.s + v * s.c) * 2) / 2]; });
  let d = `M${q[0].join(" ")}l`;
  for (let i = 1; i < 4; i++) d += `${i > 1 && q[i][0] - q[i - 1][0] >= 0 ? " " : ""}${q[i][0] - q[i - 1][0]}${q[i][1] - q[i - 1][1] < 0 ? "" : " "}${q[i][1] - q[i - 1][1]}`;
  groups.set(key, (groups.get(key) || "") + d + "z");
}

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Chameleon, in Pieces</title>
<defs>
  <filter id="set" x="0" y="0" width="1" height="1">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>
    <feSpecularLighting in="b" surfaceScale="2.4" specularConstant=".75" specularExponent="16" lighting-color="#fff4dc" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="s"/>
    <feComposite in="SourceGraphic" in2="s" operator="arithmetic" k1="0" k2="1" k3=".26" k4="0"/>
  </filter>
  <radialGradient id="v" cx=".46" cy=".42" r=".75"><stop offset=".5" stop-color="#12060f" stop-opacity="0"/><stop offset="1" stop-color="#12060f" stop-opacity=".3"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#1a0e16"/><g filter="url(#set)">`);
for (const [c, d] of groups) push(`<path fill="${c}" d="${d}"/>`);
push(`</g>
<circle cx="${ex - 5}" cy="${ey + 2}" r="15" fill="#0a0d10"/><circle cx="${ex - 5}" cy="${ey + 2}" r="15" fill="none" stroke="#ffe48a" stroke-width="3"/><circle cx="${ex - 10}" cy="${ey - 4}" r="4.4" fill="#fff"/>
<rect width="${W}" height="${H}" fill="url(#v)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 114</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
