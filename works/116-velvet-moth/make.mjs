// 116 — Plate 116: Velvet Moth
// An invented moth on a specimen card. One wing pair is laid scale by scale, thousands of short
// strokes combed from root to margin and coloured by where they fall in the pattern, then mirrored.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1161;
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


// value noise
const lat = Array.from({ length: 4096 }, () => rand());
const vn = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), g = (a, b) => lat[((a & 63) << 6) | (b & 63)];
  return lerp(lerp(g(i, j), g(i + 1, j), s(u)), lerp(g(i, j + 1), g(i + 1, j + 1), s(u)), s(v));
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
const INK = "#3a2a26";

// ---------- wing outlines, right side
const FORE = [[618, 322], [668, 262], [760, 188], [880, 126], [1000, 96], [1078, 92], [1112, 112], [1108, 146], [1078, 188], [1062, 244], [1060, 304], [1046, 362], [1010, 412], [930, 428], [830, 424], [720, 414], [624, 404]];
const HIND = [[620, 372], [720, 386], [840, 398], [950, 420], [1018, 468], [1030, 526], [1004, 588], [952, 640], [884, 676], [818, 694], [770, 722], [738, 730], [724, 694], [700, 640], [664, 570], [630, 490]];
const fo = spline(FORE, 14, true), hi = spline(HIND, 14, true);
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const edgeDist = (p, x, y) => { let m = 1e9; for (const q of p) m = Math.min(m, Math.hypot(q[0] - x, q[1] - y)); return m; };
// how far out along the ray from the root, 0 at the root and 1 at the margin
function radial(p, rx, ry) {
  const t = new Float64Array(720).fill(1);
  for (let k = 0; k < 720; k++) { const a = ((k / 720) * 2 - 1) * Math.PI; let R = 10; while (R < 760 && inside(p, rx + Math.cos(a) * R, ry + Math.sin(a) * R)) R += 3; t[k] = R; }
  return (x, y) => { const a = Math.atan2(y - ry, x - rx), k = clamp(((a / Math.PI + 1) / 2) * 720, 0, 718.99), i = k | 0; return [Math.hypot(x - rx, y - ry) / lerp(t[i], t[i + 1], k - i), a]; };
}
const fr = radial(fo, 640, 372), hr = radial(hi, 640, 420);

// ---------- the pattern
const C = Object.fromEntries(Object.entries({ umber: "#3b1713", brick: "#8e2f22", rust: "#c0532b", ochre: "#dd9640", cream: "#f6e2b8", rose: "#d9808a", ash: "#a98d96", plum: "#4d1c33", ink: "#160b10", wine: "#8a1f3a", pink: "#e9a6a0" }).map(([k, v]) => [k, hex(v)]));
function eyeSpot(x, y, cx, cy, R, under) {
  const d = Math.hypot((x - cx) * 1.0, (y - cy) * 1.12) / R;
  if (d > 1.32) return under;
  if (d > 1.12) return mix(C.ink, under, (d - 1.12) / 0.2);
  if (d > 0.94) return C.cream; if (d > 0.8) return C.ochre; if (d > 0.68) return C.wine;
  if (d < 0.42 && Math.hypot(x - cx + R * 0.14, y - cy + R * 0.16) / R < 0.26) return hex("#cfe0ee");
  return d > 0.52 ? hex("#2b3a63") : C.ink;
}
function foreCol(x, y) {
  const [u0, a] = fr(x, y), w = 0.02 * Math.sin(a * 26) + 0.03 * (vn(x / 40, y / 40) - 0.5), u = u0 + w;
  let c;
  if (u < 0.24) c = mix(C.umber, C.brick, u / 0.24);
  else if (u < 0.265) c = C.cream; else if (u < 0.285) c = C.ink;
  else if (u < 0.63) c = mix(C.rust, C.ochre, (u - 0.285) / 0.42 + (vn(x / 22, y / 22) - 0.5) * 0.7);
  else if (u < 0.655) c = C.ink; else if (u < 0.69) c = C.cream; else if (u < 0.745) c = C.rose;
  else if (u < 0.9) c = mix(C.ash, C.plum, (u - 0.72) / 0.16 + (vn(x / 14, y / 14) - 0.5) * 0.5);
  else if (u < 0.925) c = C.cream; else c = mix(C.ochre, C.rust, (u - 0.92) / 0.08);
  // dark tongue at the wing tip with one red spark
  const tip = Math.hypot(x - 1052, y - 136); if (tip < 40) c = tip < 24 ? C.ink : tip < 31 ? C.cream : c;
  return eyeSpot(x, y, 836, 276, 40, c);
}
function hindCol(x, y) {
  const [u0, a] = hr(x, y), u = u0 + 0.018 * Math.sin(a * 24) + 0.03 * (vn(x / 40, y / 40) - 0.5);
  let c;
  if (u < 0.36) c = mix(C.umber, C.wine, u / 0.3);
  else if (u < 0.68) c = mix(C.wine, C.rose, (u - 0.36) / 0.36 + (vn(x / 20, y / 20) - 0.5) * 0.5);
  else if (u < 0.705) c = C.ink; else if (u < 0.74) c = C.cream;
  else if (u < 0.88) c = mix(C.ash, C.plum, (u - 0.74) / 0.12 + (vn(x / 14, y / 14) - 0.5) * 0.5);
  else if (u < 0.905) c = C.cream; else c = mix(C.ochre, C.rust, (u - 0.9) / 0.1);
  return eyeSpot(x, y, 838, 540, 62, c);
}

// ---------- comb the scales
function comb(p, rx, ry, col, step, fold, spot) {
  const groups = new Map(), sm = new Map(), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  // the eye-spot is laid with finer scales, closer together
  const [sx, sy, sR] = spot, pts = [];
  for (let y = Math.min(...ys); y < Math.max(...ys); y += step) for (let x = Math.min(...xs); x < Math.max(...xs); x += step) pts.push([x, y, 0]);
  for (let y = sy - sR * 1.4; y < sy + sR * 1.4; y += 3) for (let x = sx - sR * 1.4; x < sx + sR * 1.4; x += 3) if (Math.hypot(x - sx, y - sy) < sR * 1.36) pts.push([x, y, 1]);
  for (const [x, y, fine] of pts) {
    const px = x + r(-0.5, 0.5) * step * (fine ? 0.5 : 1), py = y + r(-0.5, 0.5) * step * (fine ? 0.5 : 1);
    if (!inside(p, px, py) || (!fine && Math.hypot(px - sx, py - sy) < sR * 1.3)) continue;
    let c = col(px, py);
    const a = Math.atan2(py - ry, px - rx) + r(-0.2, 0.2), ed = edgeDist(p, px, py);
    // velvet: nap catches light in soft folds between the veins
    const nap = Math.sin(Math.atan2(py - ry, px - rx) * fold) * 0.13 + (vn(px / 9, py / 9) - 0.5) * 0.24 + r(-0.09, 0.09) - (ed < 9 ? 0.12 : 0);
    c = nap > 0 ? mix(c, [255, 236, 214], nap * 1.05) : mix(c, [18, 6, 12], -nap * 1.5);
    const key = "#" + c.map((v) => clamp(Math.round(v / 20) * 20, 0, 255).toString(16).padStart(2, "0")).join("");
    const L = fine ? r(3.5, 5) : r(7, 11), G = fine ? sm : groups, dx = Math.round(Math.cos(a) * L), dy = Math.round(Math.sin(a) * L);
    G.set(key, (G.get(key) || "") + `M${Math.round(px - dx / 2)} ${Math.round(py - dy / 2)}l${dx} ${dy}`);
  }
  const put = (g) => [...g].map(([k, d]) => `<path stroke="${k}" d="${d}"/>`).join("");
  return `${put(groups)}<g stroke-width="2.6">${put(sm)}</g>`;
}
const veins = (rx, ry, ends) => ends.map(([x, y], i) => `M${rx} ${ry}Q${f((rx + x) / 2 + (y - ry) * 0.1)} ${f((ry + y) / 2 - 16)} ${x} ${y}`).join("");

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Plate 116: Velvet Moth</title>
<defs>
  <radialGradient id="card" cx=".42" cy=".36" r=".85"><stop offset="0" stop-color="#e3e8dc"/><stop offset=".6" stop-color="#cbd5c8"/><stop offset="1" stop-color="#a5b5aa"/></radialGradient>
  <linearGradient id="lit" gradientUnits="userSpaceOnUse" x1="150" y1="100" x2="1050" y2="720"><stop offset="0" stop-color="#fff0d8" stop-opacity=".2"/><stop offset=".45" stop-color="#fff0d8" stop-opacity="0"/><stop offset=".55" stop-color="#12040c" stop-opacity="0"/><stop offset="1" stop-color="#12040c" stop-opacity=".34"/></linearGradient>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="13"/></filter>
  <filter id="fibre" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.6" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.36  0 0 0 0 0.3  0 0 0 -1.5 0.86"/></filter>
  <path id="fw" d="${smooth(FORE, true)}"/><path id="hw" d="${smooth(HIND, true)}"/>
  <clipPath id="cw"><use href="#fw"/><use href="#hw"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#card)"/><rect width="${W}" height="${H}" filter="url(#fibre)" opacity=".28"/>`);
// ruled plate lines
let tick = "";
for (let i = 0; i <= 50; i++) tick += `M${f(350 + i * 10)} 768v${i % 10 ? (i % 5 ? -5 : -9) : -15}`;
push(`<path d="M30 30H1170V770H30Z" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".7"/><path d="M36 36H1164V764H36Z" fill="none" stroke="${INK}" stroke-width=".6" opacity=".6"/>
<path d="M600 44V120M600 742V764" stroke="${INK}" stroke-width=".8" stroke-dasharray="7 5" opacity=".6"/>`);
// cast shade on the card
push(`<g filter="url(#soft)" fill="#25352f" opacity=".5" transform="translate(20 30)"><use href="#fw"/><use href="#hw"/><use href="#fw" transform="translate(1200) scale(-1 1)"/><use href="#hw" transform="translate(1200) scale(-1 1)"/><ellipse cx="600" cy="470" rx="44" ry="150"/></g>`);

// ---------- one half, then its mirror
push(`<defs><g id="half"><use href="#hw" fill="#4a1420"/><g fill="none" stroke-width="3.5" stroke-linecap="round">${comb(hi, 640, 420, hindCol, 5.7, 40, [838, 540, 62])}</g>
<path d="${veins(650, 420, [[1016, 474], [1024, 540], [986, 606], [930, 652], [862, 684], [786, 706], [736, 716]])}" fill="none" stroke="#1c0810" stroke-width="1.8" opacity=".5"/><use href="#hw" fill="none" stroke="#2a0f12" stroke-width="3"/>
<path d="M${fo.slice(170).concat(fo.slice(0, 0)).map(([x, y]) => `${f(x)} ${f(y + 9)}`).join("L")}" fill="none" stroke="#12040c" stroke-width="16" opacity=".32" stroke-linecap="round" clip-path="url(#cw)"/>
<use href="#fw" fill="#5a1d18"/><g fill="none" stroke-width="3.5" stroke-linecap="round">${comb(fo, 640, 372, foreCol, 5.7, 44, [836, 276, 40])}</g>
<path d="${veins(640, 350, [[1000, 100], [1080, 108], [1096, 152], [1066, 226], [1060, 300], [1044, 362], [1002, 410], [900, 426], [800, 420]])}" fill="none" stroke="#1c0810" stroke-width="1.9" opacity=".5"/><use href="#fw" fill="none" stroke="#2a0f12" stroke-width="3"/>
<path d="${smooth(FORE.slice(0, 7))}" fill="none" stroke="#6b2a20" stroke-width="8" stroke-linecap="round"/><path d="${smooth(FORE.slice(0, 7).map(([x, y]) => [x, y - 1.5]))}" fill="none" stroke="#e9b27a" stroke-width="2" stroke-linecap="round" opacity=".8"/></g></defs>
<use href="#half"/><use href="#half" transform="translate(1200) scale(-1 1)"/>
<g fill="url(#lit)"><use href="#hw"/><use href="#fw"/><path d="${smooth(HIND.map(([x, y]) => [1200 - x, y]), true)}"/><path d="${smooth(FORE.map(([x, y]) => [1200 - x, y]), true)}"/></g>`);

// ---------- antennae: feathered combs
let comb1 = "", shaft = "";
for (const s of [1, -1]) {
  const a = spline([[600 + s * 14, 286], [600 + s * 34, 236], [600 + s * 74, 176], [600 + s * 132, 122], [600 + s * 190, 104]], 14);
  shaft += "M" + a.map(([x, y]) => `${f(x)} ${f(y)}`).join("L");
  for (let i = 5; i < a.length - 1; i += 1) {
    const t = i / a.length, l = 27 * Math.pow(Math.sin(Math.PI * clamp(t * 0.95 + 0.03)), 0.7), dx = a[i + 1][0] - a[i][0], dy = a[i + 1][1] - a[i][1], m = Math.hypot(dx, dy);
    for (const k of [1, -1]) comb1 += `M${f(a[i][0])} ${f(a[i][1])}q${f((k * -dy * l * 0.5) / m)} ${f((k * dx * l * 0.5) / m)} ${f((k * -dy * l + dx * l * 0.55) / m)} ${f((k * dx * l + dy * l * 0.55) / m)}`;
  }
}
push(`<g fill="none" stroke-linecap="round"><path d="${comb1}" stroke="#25352f" stroke-width="2" opacity=".25" transform="translate(7 11)"/><path d="${comb1}" stroke="#7a3a22" stroke-width="2"/><path d="${shaft}" stroke="#4a1d16" stroke-width="4"/><path d="${shaft}" stroke="#d99a5c" stroke-width="1.3"/></g>`);

// ---------- body: abdomen in rings, then fur from tail to head so the ruff lies on top
const fur = (n, spot, len, w) => {
  const g = new Map();
  for (let i = 0; i < n; i++) { const [x, y, a, c] = spot(i / n), L = len * r(0.7, 1.3), k = "#" + c.map((v) => clamp(Math.round(v / 24) * 24, 0, 255).toString(16).padStart(2, "0")).join(""); g.set(k, (g.get(k) || "") + `M${f(x)} ${f(y)}q${f(Math.cos(a) * L * 0.5 + r(-1.5, 1.5))} ${f(Math.sin(a) * L * 0.5)} ${f(Math.cos(a + 0.12) * L)} ${f(Math.sin(a + 0.12) * L)}`); }
  push(`<g fill="none" stroke-width="${w}" stroke-linecap="round">${[...g].map(([k, d]) => `<path stroke="${k}" d="${d}"/>`).join("")}</g>`);
};
const abd = (t) => 40 * Math.pow(Math.sin(Math.PI * clamp(0.32 + t * 0.62)), 0.75) + 3;
push(`<path d="${smooth([[566, 420], [558, 480], [564, 550], [580, 610], [600, 640], [620, 610], [636, 550], [642, 480], [634, 420]], true)}" fill="#3b1713"/>`);
const shadeB = (c, v) => (v < -0.1 ? mix(c, [255, 238, 214], (-v - 0.1) * 0.35) : mix(c, [18, 5, 10], (v + 0.1) * 0.75));
fur(1500, (t) => { const v = r(-1, 1), y = lerp(630, 416, t), u = (y - 416) / 214, ring = (u * 7.5 + v * v * 0.35) % 1; const c = ring < 0.3 ? C.cream : ring < 0.42 ? C.ink : mix(C.rust, C.wine, u); return [600 + v * abd(u) * 0.93, y, Math.PI / 2 - v * 0.35, shadeB(c, v)]; }, 13, 2.6);
push(`<path d="${smooth([[560, 330], [552, 380], [568, 436], [600, 448], [632, 436], [648, 380], [640, 330], [600, 306]], true)}" fill="#3b1713"/>`);
fur(1300, (t) => { const a = r(0, Math.PI * 2), q = Math.sqrt(1 - t * 0.98), x = 600 + Math.cos(a) * 46 * q, y = 378 + Math.sin(a) * 66 * q, v = (x - 600) / 50; const c = Math.abs(v) < 0.2 ? C.cream : q > 0.72 ? C.ochre : Math.abs(v) < 0.42 ? C.brick : C.rust; return [x, y, Math.atan2(y - 340, (x - 600) * 1.3), shadeB(c, v + (y - 378) / 170)]; }, 19, 2.6);
// head, eyes, collar
push(`<g fill="#160b10"><ellipse cx="579" cy="298" rx="11" ry="14"/><ellipse cx="621" cy="298" rx="11" ry="14"/></g><path d="M574 292a7 8 0 0 1 7 -6M616 292a7 8 0 0 1 7 -6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`);
fur(260, (t) => { const v = r(-1, 1); return [600 + v * 15, lerp(318, 280, t), Math.PI / 2 + r(-0.3, 0.3), shadeB(C.rust, v)]; }, 13, 2.4);
fur(330, (t) => { const v = r(-1, 1); return [600 + v * 36, 322 + 9 * (1 - v * v) + r(-7, 7), Math.PI / 2 - v * 0.9, shadeB(t > 0.4 ? C.cream : C.pink, v)]; }, 17, 2.6);

// the pin and its shade
push(`<path d="M604 372L690 470" stroke="#12040c" stroke-width="3" opacity=".35" stroke-linecap="round"/><path d="M600 374L586 330" stroke="#3d434a" stroke-width="3"/><path d="M599.2 374L585.200 330" stroke="#e6ecef" stroke-width="1"/><circle cx="585" cy="326" r="8.5" fill="#23456b"/><circle cx="582" cy="323" r="2.6" fill="#dfeaf5"/>`);

// ---------- small figures and captions
const cap = (x, y, t, a = "middle", s = 14, it = 'font-style="italic"') => push(`<text x="${x}" y="${y}" text-anchor="${a}" font-family="Georgia, serif" font-size="${s}" ${it} fill="${INK}">${t}</text>`);
// fig. 2: three wing scales, enlarged
push(`<g fill="#e9d3a4" stroke="${INK}" stroke-width="1.5">`);
for (const [x, a, k, c] of [[76, -8, 0.8, "#e6b877"], [120, 3, 0.88, "#c9685a"], [163, 11, 0.76, "#7d4558"]]) {
  let l = ""; for (let i = -3; i <= 3; i++) l += `M${i * 1.6} 42Q${i * 6} 10 ${i * 5.4} ${-34 + Math.abs(i) * 2}`;
  push(`<g transform="translate(${x} 678) rotate(${a}) scale(${k})"><path d="M0 62L-3 46C-20 34 -26 -4 -20 -34L-13 -42L-8 -34L0 -46L8 -34L13 -42L20 -34C26 -4 20 34 3 46Z" fill="${c}"/><path d="${l}" fill="none" stroke-width=".8"/></g>`);
}
push(`</g>`);
cap(54, 752, "fig. 2 · wing scales, × 200", "start");
// fig. 3: antenna joint, enlarged
let j3 = "";
for (let i = 0; i < 6; i++) { const y = 610 + i * 19; j3 += `<path d="M${1040 - 7} ${y}q7 -5 14 0l-2 17q-5 3 -10 0Z" fill="#c98a55"/><path d="M1033 ${y + 6}Q1004 ${y - 2} 980 ${y - 20}M1047 ${y + 6}Q1076 ${y - 2} 1100 ${y - 20}" fill="none"/>`; for (let k = 1; k < 7; k++) j3 += `<path d="M${1033 - k * 7.5} ${f(y + 5 - k * k * 0.55)}l-3 -9M${1047 + k * 7.5} ${f(y + 5 - k * k * 0.55)}l3 -9" fill="none" stroke-width=".8"/>`; }
push(`<g stroke="${INK}" stroke-width="1.5" transform="translate(278 175) scale(.77)">${j3}</g>`);
cap(1146, 752, "fig. 3 · antenna, × 40", "end");
push(`<text x="52" y="66" font-family="Georgia, serif" font-size="15" letter-spacing="2" fill="${INK}">PLATE 116</text><text x="1148" y="66" text-anchor="end" font-family="Georgia, serif" font-size="15" font-style="italic" fill="${INK}">species imaginaria</text>`);
push(`<text x="${W - 32}" y="${H - 11}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.5">thira-gallery · 116</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
