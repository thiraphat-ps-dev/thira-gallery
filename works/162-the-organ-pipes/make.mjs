// 162 — The Organ Pipes
// A waterfall in a basalt amphitheatre. A honeycomb of hexagonal prisms gets a height per cell,
// and the exposed faces are projected in perspective and painted back to front.
// Generates art.svg. Run: node make.mjs
const SEED = 16203;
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

const F = 1130, CY = 9, CZ = -27, HOR = 338;
const P = (x, y, z) => { const k = F / (z - CZ); return [600 + x * k, HOR - (y - CY) * k]; };
const pt = (p) => `${Math.round(p[0])} ${Math.round(p[1])}`;
const S = 0.74, FALLX = -3.2; // hexagon radius, x of the waterfall
const R0 = 16.5;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Organ Pipes</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="#f4e6c6"/><stop offset="1" stop-color="#b9cfd0"/></linearGradient>
  <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c9c6"/><stop offset="0.35" stop-color="#4f8a8c"/><stop offset="1" stop-color="#123c46"/></linearGradient>
  <linearGradient id="low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8d2cf" stop-opacity="0"/><stop offset="1" stop-color="#b8d2cf" stop-opacity="0.5"/></linearGradient>
  <radialGradient id="mist"><stop offset="0" stop-color="#f3f8f4" stop-opacity="0.95"/><stop offset="0.5" stop-color="#dcebe7" stop-opacity="0.45"/><stop offset="1" stop-color="#cfe3df" stop-opacity="0"/></radialGradient>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.03  0 0 0 0 0.06  0 0 0 0 0.09  0 0 0 1 -0.45"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// ---- height of each cell ----
const cells = new Map();
const key = (q, s) => q * 1000 + s;
const pos = (q, s) => [S * Math.sqrt(3) * (q + (s & 1) / 2), S * 1.5 * s];
for (let s = -22; s <= 26; s++) for (let q = -30; q <= 30; q++) {
  const [x, z] = pos(q, s), d = Math.hypot(x * 0.86, z), n = nz(x / 2.2 + 30, z / 2.2 + 30), j = rand();
  let h = -9, kind = "rock";
  if (z > -9 && d > R0) {
    h = 16.6 + 3.4 * nz(x / 5 + 9, 3) + 0.9 * (j - 0.5) + (R0 - d) * 0.2;
    if (Math.abs(x - FALLX * (z + 27) / 41.6) < 2 * (z + 27) / 41.6) h = 15.4 + 0.3 * j;
    kind = "wall";
  } else if (z > -9) {
    const near = R0 - d; // broken stubs against the wall, sinking to the pool
    const side = smooth(1.5, 5, Math.abs(x - FALLX));
    h = near < 6.5 ? (5.6 - near * 1.0) * (0.35 + 1.1 * n) * (0.35 + 0.65 * side) + (j - 0.5) * 1.5 : -9;
    if (Math.abs(x - FALLX) < 2.7 && z > 0) h = rand() < 0.25 && near < 3 ? 0.5 : -9;
    if (Math.hypot(x - 6.2, z - 6.5) < 1.5) h = 1.5 + 0.25 * (j - 0.5);
    if (h < 0.15) h = -9;
  }
  // foreground steps, high on both sides, open in the middle
  if (z <= -6.5 && z > -21) {
    const a = Math.abs(x + 0.4) - 5.6 - (z + 14) * 0.5;
    const g = a > 0 ? Math.min(6.4, a * 0.95) * (0.72 + 0.5 * n) + (j - 0.5) * 0.7 : -9;
    if (g > 0.12) { h = Math.max(h, g); kind = "step"; }
  }
  cells.set(key(q, s), { q, s, x, z, h, kind, j });
}
const nb = (c, i) => { // neighbour across face i; faces run clockwise from the +x one
  const o = c.s & 1, D = [[1, 0], [o, 1], [o - 1, 1], [-1, 0], [o - 1, -1], [o, -1]][i];
  return cells.get(key(c.q + D[0], c.s + D[1]));
};
const L = [-0.62, 0.5, -0.6];
const ROCK = [[0, rgb("#0d1a24")], [0.3, rgb("#22333e")], [0.6, rgb("#50606a")], [0.85, rgb("#a59b8d")], [1, rgb("#ead2a5")]];
const list = [...cells.values()].filter((c) => c.h > -5).sort((a, b) => b.z - a.z || Math.abs(b.x) - Math.abs(a.x));

let fallDone = false, count = 0, joints = "";
const flushJoints = () => { if (joints) push(`<path d="${joints}" fill="none" opacity="0.5"/>`); joints = ""; };

function waterfall() {
  const z = 14.6, [xc, yt] = P(FALLX, 15.8, z), yb = P(FALLX, 0, 12)[1], hw = 50;
  push(`<rect y="300" width="${W}" height="${Math.round(yb - 300)}" fill="url(#low)"/>`);
  push(`<ellipse cx="${f(xc)}" cy="${f(yb - 30)}" rx="230" ry="150" fill="url(#mist)"/>`);
  push(`<path d="M${f(xc - hw)} ${f(yt)}Q${f(xc)} ${f(yt - 8)} ${f(xc + hw)} ${f(yt)}C${f(xc + hw + 3)} ${f(yt + 150)} ${f(xc + hw + 12)} ${f(yb - 120)} ${f(xc + hw + 26)} ${f(yb)}H${f(xc - hw - 26)}C${f(xc - hw - 12)} ${f(yb - 120)} ${f(xc - hw - 3)} ${f(yt + 150)} ${f(xc - hw)} ${f(yt)}Z" fill="#dfeceb"/>`);
  const tones = [["#8fb1b7", 70], ["#b5cfd1", 80], ["#ffffff", 150], ["#5d8690", 26]];
  for (const [c, n] of tones) {
    let d = "";
    for (let i = 0; i < n; i++) {
      const u = r(-1, 1), t0 = Math.pow(rand(), 1.2) * 0.8, t1 = Math.min(1, t0 + r(0.12, 0.45)), w = r(1, 4.2);
      const X = (t) => xc + u * (hw - 3 + 22 * t * t * t), Y = (t) => lerp(yt - 3, yb, t);
      d += `M${f(X(t0))} ${f(Y(t0))}Q${f(X(lerp(t0, t1, 0.6)) - w)} ${f(Y(lerp(t0, t1, 0.6)))} ${f(X(t1))} ${f(Y(t1))}Q${f(X(lerp(t0, t1, 0.6)) + w)} ${f(Y(lerp(t0, t1, 0.6)))} ${f(X(t0))} ${f(Y(t0))}Z`;
    }
    push(`<path d="${d}" fill="${c}" opacity="0.85"/>`);
  }
  push(`<ellipse cx="${f(xc)}" cy="${f(yb - 4)}" rx="150" ry="62" fill="url(#mist)"/><ellipse cx="${f(xc + 10)}" cy="${f(yb)}" rx="90" ry="36" fill="url(#mist)"/>`);
}
// pool lies under everything that rises out of it
const shoreY = Math.round(P(0, 0, 15)[1]);
const poolSvg = () => {
  push(`<rect y="${shoreY}" width="${W}" height="${H - shoreY}" fill="url(#pool)"/>`);
  let a = "", b = "";
  const [fx] = P(FALLX, 0, 12.5);
  for (let i = 0; i < 150; i++) {
    const z = 12 - 24 * Math.pow(rand(), 0.8), [, y] = P(0, 0, z), k = F / (z - CZ), x = fx + (rand() + rand() - 1) * (90 + (y - shoreY) * 3.4), w = r(0.4, 1.7) * k * 0.7;
    const s = y > H + 5 ? "" : `M${Math.round(x - w)} ${f(y)}q${Math.round(w)} ${f(-k * 0.05)} ${Math.round(2 * w)} 0q${Math.round(-w)} ${f(k * 0.05)} ${Math.round(-2 * w)} 0z`;
    if (rand() < 0.62) a += s; else b += s;
  }
  push(`<path d="${b}" fill="#0f3a45" opacity="0.5"/><path d="${a}" fill="#eaf5f0" opacity="0.6"/>`);
};

let pooled = false, guest = false;
push(`<g stroke="#101c25" stroke-width="1.1" stroke-linejoin="round">`);
for (const c of list) {
  if (!pooled && c.kind !== "wall") { flushJoints(); push(`<g stroke="none">`); poolSvg(); push(`</g>`); pooled = true; }
  if (!fallDone && c.z < 14.2 && c.kind !== "wall") { flushJoints(); push(`<g stroke="none">`); waterfall(); push(`</g>`); fallDone = true; }
  const V = [...Array(6)].map((_, i) => { const a = Math.PI / 6 * (2 * i - 1); return [c.x + S * Math.cos(a), c.z + S * Math.sin(a)]; });
  const depth = clamp((c.z + 20) / 38), wall = c.kind === "wall";
  for (let i = 0; i < 6; i++) {
    const A = V[i], B = V[(i + 1) % 6], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, n = [(mx - c.x) / S * 1.155, (mz - c.z) / S * 1.155];
    if (n[0] * (0 - mx) + n[1] * (CZ - mz) <= 0) continue;
    const o = nb(c, i), lo = Math.max(-0.4, o ? o.h : wall ? c.h : -0.4);
    if (lo >= c.h - 0.02) continue;
    const a = P(A[0], c.h, A[1]), b = P(B[0], c.h, B[1]), e = P(B[0], lo, B[1]), g = P(A[0], lo, A[1]);
    if (Math.max(a[0], b[0]) < -5 || Math.min(a[0], b[0]) > W + 5 || Math.min(a[1], b[1]) > H) continue;
    let v = 0.2 + 0.75 * clamp(n[0] * L[0] + n[1] * L[2]) + (c.j - 0.5) * 0.16;
    v *= wall ? lerp(0.55, 1.12, smooth(-14, 12, c.x)) : c.kind === "step" ? 0.62 : 0.8;
    let col = ramp(ROCK, v);
    if (wall) col = mix(col, rgb("#8fb0b2"), 0.16);
    if (rand() < 0.12) col = mix(col, rgb("#9a5a35"), 0.3);
    push(`<path d="M${pt(a)}L${pt(b)} ${pt(e)} ${pt(g)}Z" fill="${hex(col)}"/>`);
    count++;
    // cooling joints: short breaks across the column, the same height on every face of it
    const N = Math.floor((c.h - Math.max(0, lo)) / 2.1);
    for (let k = 1; k <= N; k++) {
      const h = c.h - k * 2.1 - Math.sin(c.j * 90 + k * 5) * 0.8; if (h < lo + 0.2) continue;
      const p = P(A[0], h, A[1]), q = P(B[0], h, B[1]);
      joints += `M${pt(p)}Q${Math.round((p[0] + q[0]) / 2)} ${Math.round((p[1] + q[1]) / 2 + 3)} ${pt(q)}`;
    }
  }
  flushJoints();
  // top face: moss on the high ground, wet stone below
  if (c.h < CY - 0.2 && !wall) {
    const T = V.map((v) => P(v[0], c.h, v[1]));
    const m = nz(c.x / 1.6 + 5, c.z / 1.6 + 5);
    let col = mix(rgb("#8d9a96"), rgb("#4d6470"), c.j);
    if (m > 0.5 && c.h > 0.7) col = mix(rgb("#7f9a3c"), rgb("#4f7436"), c.j);
    col = mix(col, rgb("#f0dcb0"), 0.16 * (1 - depth));
    push(`<path d="M${T.map(pt).join("L")}Z" fill="${hex(col)}"/>`);
  }
}
push(`</g>`);
// the visitor, on a flat ledge right of the pool, looking up at the fall
{
  const [x, y] = P(6.1, 1.5, 6.1);
  push(`<g transform="translate(${f(x)} ${f(y)}) scale(0.92)" stroke-linejoin="round" stroke-linecap="round">
<path d="M4 1L46 7 40 11 0 4Z" fill="#0c161e" opacity="0.45"/>
<path d="M-7 -34L-9 -2H-2L1 -28 5 -2H12L9 -36Z" fill="#26323b"/><path d="M-12 -2h10v4h-12zM4 -2h8v4h-10z" fill="#5c3a22"/>
<path d="M-10 -62Q-11 -69 -3 -70H4Q11 -69 11 -60L12 -32H-10Z" fill="#d8402c"/><path d="M3 -70Q11 -69 11 -60L12 -32H4Z" fill="#9c2a20"/>
<path d="M9 -66Q18 -66 18 -54L17 -40Q15 -36 9 -38Z" fill="#e0a33a"/>
<path d="M-7 -62L-12 -46 -9 -35" fill="none" stroke="#e4563f" stroke-width="5.5"/>
<path d="M-6 -76Q-7 -86 2 -87Q10 -86 9 -77Q8 -70 1 -70Q-5 -70 -6 -76Z" fill="#d9a27c"/><path d="M-6 -80Q-6 -90 3 -90Q12 -88 10 -76Q6 -73 5 -80Z" fill="#26323b"/></g>`);
}
// ---- turf along the rim ----
const rim = [];
for (let i = -90; i <= 90; i += 1.5) {
  const a = (i / 90) * 1.75, x = Math.sin(a) * (R0 + 0.4) / 0.86, z = Math.cos(a) * (R0 + 0.4);
  const h = Math.abs(x - FALLX) < 1.95 ? null : 17.1 + 3.4 * nz(x / 5 + 9, 3);
  if (h) rim.push([...P(x, h, z), F / (z - CZ)]);
}
let turf = "", blade = "";
for (const [x, y, k] of rim) for (let j = 0; j < 8; j++) {
  const X = x + r(-16, 16), w = r(5, 12) * k / 28, d = r(5, 24) * Math.pow(rand(), 0.6) * k / 28;
  const s = `M${f(X - w)} ${f(y - r(2, 10))}q${f(w)} ${f(-r(6, 14))} ${f(2 * w)} 0q${f(-w * 0.2)} ${f(d)} ${f(-w)} ${f(d * 1.5)}q${f(-w)} ${f(-d * 0.3)} ${f(-w)} ${f(-d * 1.5)}z`;
  if (j < 4) turf += s; else blade += s;
}
push(`<path d="${turf}" fill="#33501f"/><path d="${blade}" fill="#7d9a3a"/>`);

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.5"/>`);
console.log(count, "faces");

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 162</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
