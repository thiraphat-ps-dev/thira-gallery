// 165 — First Clear Ice
// Straight down onto a frozen lake: cracks drawn as sheets with depth, stacks of frozen methane
// bubbles, wind-blown snow, and one skater with a long shadow.
// Generates art.svg. Run: node make.mjs
const SEED = 16508;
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

const VX = 560, VY = 420; // the point straight below the viewer: deep things shift towards it
const deep = (x, y, d) => [x + (VX - x) * d, y + (VY - y) * d];
const P = (p) => p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L");
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>First Clear Ice</title>
<defs>
  <radialGradient id="ice" cx="0.42" cy="0.55" r="0.8"><stop offset="0" stop-color="#04222f"/><stop offset="0.4" stop-color="#083c4c"/><stop offset="0.75" stop-color="#176a78"/><stop offset="1" stop-color="#4fa3a6"/></radialGradient>
  <filter id="cloud" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.007" numOctaves="5" seed="12"/><feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.88  0 0 0 0 0.86  1.9 0.6 0 0 -1.02"/></filter>
  <filter id="snow" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="4" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="46"/></filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#ice)"/>
<rect width="${W}" height="${H}" filter="url(#cloud)" opacity="0.42"/>`);

// ---- cracks ----
// Every crack wanders with a slow turn and a small jitter; branches leave at 30-70 degrees.
const cracks = [];
function crack(x, y, a, len, w, lvl) {
  const p = [[x, y]]; let turn = r(-0.02, 0.02), s = 0;
  while (s < len) { const st = r(9, 22); turn = clamp(turn + r(-0.012, 0.012), -0.035, 0.035); a += turn + r(-0.17, 0.17); x += Math.cos(a) * st; y += Math.sin(a) * st; a -= r(-0.06, 0.06); p.push([x, y]); s += st;
    if (lvl < 3 && rand() < [0.15, 0.09, 0.05][lvl]) crack(x, y, a + pick([-1, 1]) * r(0.5, 1.2), len * r(0.15, 0.42) * (1 - s / len * 0.4), w * 0.55, lvl + 1);
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) break; }
  cracks.push({ p, w, lvl });
}
crack(-20, 250, 0.32, 1500, 3.6, 0);
crack(330, 820, -1.12, 1100, 3, 0);
crack(1220, 90, 2.5, 760, 2.6, 0);
crack(700, -20, 1.9, 420, 1.8, 1);
crack(1215, 640, -2.86, 520, 2, 1);
crack(-20, 640, -0.25, 420, 1.8, 1);

// ---- bubbles: patches of stacks, the largest in front of the viewer ----
const near = (x, y) => { let m = 1e9; for (const c of cracks) if (c.lvl < 2) for (const q of c.p) m = Math.min(m, Math.hypot(q[0] - x, q[1] - y)); return m; };
const spots = [], stacks = [];
for (const [cx, cy, R, n] of [[255, 520, 190, 60], [130, 690, 120, 24], [470, 660, 110, 20], [980, 610, 130, 26], [560, 150, 90, 14], [1060, 330, 80, 9]]) for (let i = 0; i < n * 12; i++) {
  if (spots.filter((s) => s.g === cx).length >= n) break;
  const a = r(0, 6.283), d = Math.sqrt(rand()) * R, x = cx + Math.cos(a) * d * 1.25, y = cy + Math.sin(a) * d, s = (4.5 + 32 * Math.pow(rand(), 2.6)) * lerp(1.15, 0.6, d / R);
  if (spots.some((q) => Math.hypot(q.x - x, q.y - y) < (q.s + s) * 1.12 + 3)) continue;
  spots.push({ x, y, s, g: cx });
}
const disc = (x, y, s, q) => { // a slightly squashed, wobbly disc
  const a = r(0, 3.14), e = r(0.86, 1), c = 0.5523, pt = (u, v) => { const X = u * s, Y = v * s * e; return `${f(x + X * Math.cos(a) - Y * Math.sin(a))} ${f(y + X * Math.sin(a) + Y * Math.cos(a))}`; };
  return `M${pt(1, 0)}C${pt(1, c)} ${pt(c, q)} ${pt(0, q)}C${pt(-c, q)} ${pt(-1, c)} ${pt(-1, 0)}C${pt(-1, -c)} ${pt(-c, -1)} ${pt(0, -1)}C${pt(c, -1)} ${pt(1, -c)} ${pt(1, 0)}Z`; };
const LAY = 9, layer = Array.from({ length: LAY }, () => ["", ""]);
for (const b of spots) {
  const n = b.s < 7 ? 2 + Math.floor(rand() * 3) : 4 + Math.floor(rand() * (LAY - 3)); let s = b.s;
  for (let k = 0; k < Math.min(LAY, n); k++) {
    const d = 0.008 + k * r(0.017, 0.021), [x, y] = deep(b.x, b.y, d), q = r(0.9, 1.05);
    layer[k][0] += disc(x, y, s, q);
    if (s > 7) layer[k][1] += `M${f(x - s * 0.62)} ${f(y - s * 0.28)}Q${f(x - s * 0.4)} ${f(y - s * 0.72)} ${f(x + s * 0.2)} ${f(y - s * 0.7)}`;
    s *= r(0.72, 1.02);
  }
}

// deepest first: crack sheets and bubble layers share the same depth steps
for (let k = LAY - 1; k >= 0; k--) {
  const t = k / (LAY - 1), c = hex(mix(rgb("#f3fbf8"), rgb("#2f7f8c"), Math.pow(t, 0.6))), edge = hex(mix(rgb("#8fc9cc"), rgb("#0d4a59"), Math.pow(t, 0.6)));
  push(`<path d="${layer[k][0]}" fill="${c}" fill-opacity="${f(lerp(0.86, 0.5, t))}" stroke="${edge}" stroke-width="1.2"/>`);
  if (k < 4) push(`<path d="${layer[k][1]}" fill="none" stroke="#fff" stroke-width="${f(2.2 - k * 0.4)}" stroke-linecap="round" opacity="${f(0.9 - k * 0.2)}"/>`);
  if (k % 2 === 0 && k < 7) { // one slab of every crack sheet
    let s = "";
    for (const c of cracks) if (c.lvl < 3) { const d0 = k * 0.011 * (c.w / 2.4), d1 = (k + 2) * 0.011 * (c.w / 2.4), q = c.p.filter((_, i) => i % 2 === 0 || i === c.p.length - 1); s += `M${P(q.map((p) => deep(p[0], p[1], d0)))}L${P(q.slice().reverse().map((p, i) => deep(p[0] + r(-3, 3), p[1] + r(-3, 3), d1)))}Z`; }
    push(`<path d="${s}" fill="#bfe9e4" opacity="${f(lerp(0.34, 0.1, k / 6))}"/>`);
  }
}
// bright surface lines, drawn as slivers of changing width
let sl = "", th = "";
for (const c of cracks) {
  if (c.lvl === 3) { th += "M" + P(c.p); continue; }
  const up = [], dn = [];
  c.p.forEach((q, i) => { const t = i / (c.p.length - 1), w = c.w * (1 - t * 0.7) * r(0.35, 1) / 2; up.push([q[0] - w * 0.4, q[1] - w]); dn.push([q[0] + w * 0.4, q[1] + w]); });
  sl += `M${P(up)}L${P(dn.reverse())}Z`;
}
push(`<path d="${sl}" fill="#f6fffb"/><path d="${th}" fill="none" stroke="#d6f3ee" stroke-width="0.9" opacity="0.8"/>`);
// hairline scratches left by earlier wind-blown grit
let sc = ""; for (let i = 0; i < 90; i++) { const x = r(0, W), y = r(0, H), l = r(14, 70), a = 0.5 + r(-0.3, 0.3); sc += `M${Math.round(x)} ${Math.round(y)}q${f(Math.cos(a) * l / 2 + r(-3, 3))} ${f(Math.sin(a) * l / 2 + r(-3, 3))} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`; }
push(`<path d="${sc}" fill="none" stroke="#c9ece8" stroke-width="0.7" opacity="0.4"/>`);

// ---- snow blown into the corners ----
push(`<g filter="url(#snow)"><path d="M-60 -60H620C560 -10 470 10 400 24C300 44 250 90 170 120C100 146 30 150 -60 210Z" fill="#8fbcc4"/><path d="M-60 -60H590C530 -26 450 -6 380 8C280 28 230 74 150 104C80 128 20 134 -60 186Z" fill="#eef6f3"/>
<path d="M1270 860H820C880 820 960 812 1010 778C1070 738 1130 730 1270 640Z" fill="#8fbcc4"/><path d="M1270 860H862C910 832 980 826 1030 794C1086 756 1150 752 1270 668Z" fill="#eef6f3"/></g>`);

// ---- blade cuts: a long S that ends at the skater ----
const SX = 762, SY = 292, HEAD = -0.62;
const track = (o) => { let d = ""; for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; const x = u ** 3 * 380 + 3 * u * u * t * 720 + 3 * u * t * t * 470 + t ** 3 * SX, y = u ** 3 * 830 + 3 * u * u * t * 700 + 3 * u * t * t * 470 + t ** 3 * SY, w = Math.sin(t * 15 + o) * 13; d += `${i ? "L" : "M"}${f(x + w * 0.6 + (o ? 9 : 0) * (1 - t))} ${f(y + w * 0.6)}`; } return d; };
push(`<path d="${track(0)}${track(3.14)}" fill="none" stroke="#04222f" stroke-width="3" opacity="0.35" transform="translate(1.5 2)"/><path d="${track(0)}${track(3.14)}" fill="none" stroke="#fff" stroke-width="1.7" opacity="0.95" stroke-linejoin="round"/>`);
let spray = ""; for (let i = 0; i < 60; i++) { const a = HEAD + 3.14 + 0.5 + r(-0.45, 0.45), d = 66 + 60 * rand(); spray += `M${f(SX + Math.cos(a) * d)} ${f(SY + Math.sin(a) * d)}h0`; }
push(`<path d="${spray}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>`);

// ---- the skater, seen from straight above, leaning into the stride ----
const deg = f(HEAD * 180 / Math.PI);
// long shadow: the standing figure laid out away from the sun (light from the upper left)
push(`<g filter="url(#soft)" opacity="0.62"><path transform="translate(${SX - 4} ${SY + 6}) rotate(38) scale(1.3)" d="M-30 -20L-34 -13 20 -3C34 -9 48 -13 66 -13C92 -26 116 -34 128 -31C130 -26 116 -21 98 -10C118 -9 130 -8 139 -9C152 -12 166 -7 166 1C166 10 152 14 140 10C130 11 118 10 104 10C90 18 72 30 62 36C56 36 58 30 66 22C70 16 70 13 64 11C44 12 30 8 14 6L-6 8 -8 2Z" fill="#021722"/></g>`);
push(`<g transform="translate(${SX} ${SY}) rotate(${deg}) scale(1.6)" stroke-linecap="round" stroke-linejoin="round">
<path d="M-62 34L-34 22" stroke="#dfeceb" stroke-width="2.4"/><path d="M0 -10H36" stroke="#dfeceb" stroke-width="2.4"/>
<path d="M-60 36Q-60 28 -52 26L-40 20 -36 28 -50 35Q-57 39 -60 36Z" fill="#3a2320"/><path d="M8 -15H24Q33 -14 33 -10T24 -5H8Z" fill="#3a2320"/>
<path d="M-12 1L-44 19 -39 30 -4 13Z" fill="#8297a3"/><path d="M-12 1L-44 19 -42 24 -8 7Z" fill="#cfdadd"/>
<path d="M-12 -14L14 -17Q20 -11 14 -4L-10 -2Z" fill="#cfdadd"/>
<path d="M-26 -13C-20 -18 -4 -19 8 -20C18 -21 22 -12 22 -2C22 10 18 20 8 20C-6 19 -20 16 -26 13C-30 6 -30 -6 -26 -13Z" fill="#d93a2b"/>
<path d="M-26 13C-20 16 -6 19 8 20C18 20 22 10 22 -2C14 8 -8 10 -28 4Z" fill="#a22622"/>
<path d="M-24 -2Q-6 -5 12 -3" stroke="#a22622" stroke-width="1.6" fill="none"/>
<path d="M10 -15C18 -26 30 -34 46 -38" stroke="#d93a2b" stroke-width="11" fill="none"/><circle cx="49" cy="-39" r="6" fill="#f3e7cf"/>
<path d="M8 15C-4 26 -18 32 -30 32" stroke="#a22622" stroke-width="11" fill="none"/><path d="M8 13C-4 23 -16 29 -29 30" stroke="#d93a2b" stroke-width="5" fill="none"/><circle cx="-33" cy="32" r="6" fill="#d9c8a8"/>
<path d="M16 -2C4 4 -12 -6 -26 -4C-38 -2 -46 -12 -60 -8L-59 0C-46 -3 -38 7 -26 5C-12 3 4 12 20 6Z" fill="#f2b632"/><path d="M-52 -8l1 7M-40 -6l0 8M-26 -4l1 8M-10 -3l1 8" stroke="#c4801c" stroke-width="2"/>
<circle cx="25" cy="0" r="13" fill="#f3e7cf"/><path d="M25 -13A13 13 0 0 1 25 13Q33 0 25 -13Z" fill="#d9c8a8"/><path d="M15 -8Q24 -3 36 -6M13 0H38M15 8Q24 3 36 6" stroke="#c9b48c" stroke-width="1.6" fill="none"/><circle cx="23" cy="0" r="5" fill="#d93a2b"/></g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#0b3a4a" opacity="0.4">thira-gallery · 165</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
