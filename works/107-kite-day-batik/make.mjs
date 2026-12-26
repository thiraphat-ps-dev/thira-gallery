// 107 — Kite Day Batik
// Star kites and diamond kites on long tails, drawn the way a batik cloth is waxed: pale resist lines, dots and motif
// bands over two dye baths, with branching cracks where the darker dye crept into the wax.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10707;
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
const TAU = Math.PI * 2;

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Kite Day Batik</title>`);
const WAX = "#f6e6c4", NAVY = "#16264f", RUST = "#b8432a", OCHRE = "#e09a2f", TEAL = "#1f6f78", DEEP = "#0e1838";
push(`<defs>
  <filter id="dye" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="12"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.09  0 0 0 0 0.24  0 2.2 0 0 -0.85"/></filter>
  <filter id="hand" x="-1%" y="-1%" width="102%" height="102%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
  <pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4M1 0v4" stroke="#fff" stroke-width=".7" opacity=".10"/><path d="M0 3h4M3 0v4" stroke="#000" stroke-width=".7" opacity=".16"/></pattern>
  <pattern id="isen" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle cx="5" cy="5" r="1.700" fill="${WAX}" opacity=".5"/><circle cx="16" cy="16" r="1.200" fill="${WAX}" opacity=".35"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="${TEAL}"/><rect width="${W}" height="${H}" filter="url(#dye)" opacity=".8"/>
<g filter="url(#hand)">`);
push(`<rect x="0" y="92" width="${W}" height="500" fill="url(#isen)"/>`);
const S2 = (d, w, c = WAX, o = 1) => push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}/>`);
const F2 = (d, c, sw = 0) => push(`<path d="${d}" fill="${c}"${sw ? ` stroke="${WAX}" stroke-width="${sw}" stroke-linejoin="round"` : ""}/>`);
const dots = (l, q, c = WAX) => push(`<path d="${l.map((p) => `M${f(p[0])} ${f(p[1])}h.01`).join("")}" stroke="${c}" stroke-width="${q}" stroke-linecap="round"/>`);

// ---- Sky: cloud scrolls, waxed as nested spirals ----
function scroll(x, y, s, flip = 1) {
  const sp = (cx, cy, R, dir) => { let d = ""; for (let i = 0; i <= 34; i++) { const t = i / 34, a = Math.PI * 0.5 + dir * t * TAU * 1.35, q = R * (1 - t * 0.86); d += `${i ? "L" : "M"}${f(x + flip * s * (cx + Math.cos(a) * q))} ${f(y + s * (cy + Math.sin(a) * q))}`; } return d; };
  const P = (a, b) => `${f(x + flip * s * a)} ${f(y + s * b)}`;
  F2(`M${P(-120, 34)}C${P(-120, -10)} ${P(-70, -20)} ${P(-58, -8)}C${P(-50, -56)} ${P(18, -60)} ${P(30, -18)}C${P(60, -38)} ${P(98, -14)} ${P(90, 14)}C${P(130, 14)} ${P(160, 26)} ${P(190, 34)}Z`, NAVY, 4 * s + 1);
  S2(sp(-14, 0, 33, 1) + sp(-76, 14, 19, 1) + sp(58, 10, 23, 1), 3.4 * s);
  S2(`M${P(-150, 46)}C${P(-60, 40)} ${P(80, 52)} ${P(230, 44)}M${P(-90, 58)}C${P(0, 52)} ${P(80, 62)} ${P(160, 56)}`, 3 * s);
}
scroll(170, 210, 0.95); scroll(1040, 470, 0.9, -1); scroll(690, 158, 0.6); scroll(300, 520, 0.62, -1);

// ---- Star kite: five leaf-shaped lobes round a bamboo spine ----
const TIP = [[0, -118], [128, -34], [70, 124], [-70, 124], [-128, -34]], IN = [[30, -46], [40, 28], [0, 62], [-40, 28], [-30, -46]];
const BUL = [[[32, -92], [58, -62]], [[104, 6], [66, 48]], [[52, 126], [-22, 92]], [[-52, 126], [-66, 48]], [[-104, 6], [-58, -62]]]; // control points either side of each notch
function chula(x, y, s, deg, c1, c2, c3) {
  const a = (deg * Math.PI) / 180, T = (p, k = 1) => [x + s * k * (p[0] * Math.cos(a) - p[1] * Math.sin(a)), y + s * k * (p[0] * Math.sin(a) + p[1] * Math.cos(a))];
  const Q = (p, k) => { const q = T(p, k); return `${f(q[0])} ${f(q[1])}`; };
  const shape = (k) => { let d = `M${Q(TIP[0], k)}`; for (let i = 0; i < 5; i++) d += `Q${Q(BUL[i][0], k)} ${Q(IN[i], k)}Q${Q(BUL[i][1], k)} ${Q(TIP[(i + 1) % 5], k)}`; return d + "Z"; };
  F2(shape(1.09), DEEP); F2(shape(1), c1, 5 * s + 1.5); F2(shape(0.8), c2, 2.6 * s + 0.6); 
  // lobes: a flame motif in every one, dots along the rib
  TIP.forEach((t, i) => {
    const L = Math.hypot(...t), u = [t[0] / L, t[1] / L], n = [-u[1], u[0]], q = (al, ac) => Q([u[0] * al + n[0] * ac, u[1] * al + n[1] * ac], 1), e = L * 0.72;
    F2(`M${q(34, 0)}C${q(40, 15)} ${q(e * 0.72, 16)} ${q(e, 0)}C${q(e * 0.72, -16)} ${q(40, -15)} ${q(34, 0)}Z`, c3, 2.4 * s + 0.4);
    S2(`M${q(42, 0)}L${q(e - 12, 0)}M${q(52, 0)}Q${q(56, 9)} ${q(66, 8)}M${q(52, 0)}Q${q(56, -9)} ${q(66, -8)}`, 2.2 * s + 0.3);
    dots([0.8, 0.86, 0.92].map((k) => T([t[0] * k, t[1] * k])), 5 * s);
  });
  // spine and bowed spars, tied at the crossings
  S2(`M${Q(TIP[0], 1)}L${Q([0, 62], 1)}M${Q(TIP[4], 1)}Q${Q([0, -66], 1)} ${Q(TIP[1], 1)}M${Q(TIP[3], 1)}Q${Q([-6, 10], 1)} ${Q([0, -40], 1)}Q${Q([6, 10], 1)} ${Q(TIP[2], 1)}`, 3 * s + 0.5, WAX, 0.85);
  const ring = (k, n) => Array.from({ length: n }, (_, i) => T([Math.cos((i / n) * TAU) * k, Math.sin((i / n) * TAU) * k - 2]));
  let pet = ""; for (let i = 0; i < 8; i++) { const b = (i / 8) * TAU, g = (q, o) => Q([Math.cos(b + o) * q, Math.sin(b + o) * q - 2], 1); pet += `M${g(5, 0)}Q${g(17, 0.5)} ${g(24, 0)}Q${g(17, -0.5)} ${g(5, 0)}Z`; }
  const o = T([0, -2]); push(`<circle cx="${f(o[0])}" cy="${f(o[1])}" r="${f(31 * s)}" fill="${DEEP}" stroke="${WAX}" stroke-width="${f(3 * s)}"/>`); F2(pet, OCHRE, 1.6 * s); dots(ring(27, 16), 3 * s); dots([o], 7 * s);
  return (p) => T(p);
}
// long tail: a ribbon following a curve, scaled like fish skin
function tail(p, w, c1, c2) {
  const bz = (t) => { const u = 1 - t, n = (p.length - 1) / 3, k = Math.min(n - 1, Math.floor(t * n)), q = t * n - k, v = 1 - q, a = p.slice(k * 3, k * 3 + 4); void u; return [0, 1].map((i) => v * v * v * a[0][i] + 3 * v * v * q * a[1][i] + 3 * v * q * q * a[2][i] + q * q * q * a[3][i]); };
  const n = 90, L = [], R = [], M = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = bz(t), b = bz(Math.min(1, t + 0.004)), z = bz(Math.max(0, t - 0.004)), dx = b[0] - z[0], dy = b[1] - z[1], l = Math.hypot(dx, dy) || 1, h = (w / 2) * (0.75 + 0.35 * Math.sin(t * Math.PI)) * (t > 0.9 ? 1 + (t - 0.9) * 5 : 1); L.push([a[0] - (dy / l) * h, a[1] + (dx / l) * h]); R.push([a[0] + (dy / l) * h, a[1] - (dx / l) * h]); M.push(a); }
  const P = (q) => `${f(q[0])} ${f(q[1])}`, e = M[n - 4];
  F2(`M${L.map(P).join("L")}L${P(e)}L${R.slice().reverse().map(P).join("L")}Z`, c1, 3.6);
  let sc = "", al = ""; for (let i = 2; i < n - 5; i += 3) { sc += `M${P(L[i])}Q${P(M[i + 3])} ${P(R[i])}`; if (i % 2) al += `M${P(L[i])}Q${P(M[i + 3])} ${P(R[i])}L${P(R[i + 3])}Q${P(M[i + 6])} ${P(L[i + 3])}Z`; }
  F2(al, c2); S2(sc, 2.2); dots(M.filter((_, i) => i % 3 === 0 && i < n - 6 && i > 1), 3.4);
}
// diamond kite with side tassels
function pakpao(x, y, s, deg, c1, c2) {
  const a = (deg * Math.PI) / 180, T = (u, v) => [x + s * (u * Math.cos(a) - v * Math.sin(a)), y + s * (u * Math.sin(a) + v * Math.cos(a))], P = (u, v) => T(u, v).map(f).join(" ");
  const dm = (k) => `M${P(0, -70 * k)}Q${P(34 * k, -42 * k)} ${P(66 * k, -6 * k)}L${P(0, 72 * k)}L${P(-66 * k, -6 * k)}Q${P(-34 * k, -42 * k)} ${P(0, -70 * k)}Z`;
  F2(dm(1.12), DEEP); F2(dm(1), c1, 4 * s + 1); F2(dm(0.72), c2, 2.4 * s); F2(dm(0.4), DEEP, 2 * s);
  S2(`M${P(0, -70)}L${P(0, 72)}M${P(-66, -6)}Q${P(0, -46)} ${P(66, -6)}`, 2.6 * s, WAX, 0.85); dots([T(0, 0), T(0, -16), T(0, 16), T(14, 0), T(-14, 0)], 5 * s);
  for (const q of [-1, 1]) { S2(`M${P(q * 66, -6)}q${f(q * 4)} 14 0 24M${P(q * 66, -6)}q${f(q * 14)} 12 ${f(q * 12)} 24M${P(q * 66, -6)}q${f(-q * 6)} 12 ${f(-q * 8)} 22`, 2.4 * s, OCHRE); }
  return T(0, 72);
}

// kite strings first, all running down to hands on the sand
S2("M604 330C560 470 470 560 372 640M905 236C820 420 700 560 566 640M250 356C262 470 296 570 330 640M1066 330C1010 470 900 580 792 646M450 214C470 380 480 540 462 640", 1.8, WAX, 0.75);

tail([[905, 300], [860, 380], [930, 420], [886, 500], [850, 566], [780, 520], [744, 560]], 22, RUST, OCHRE);
tail([[250, 392], [220, 440], [150, 420], [126, 480], [106, 530], [150, 560], [120, 590]], 18, OCHRE, RUST);
tail([[1066, 372], [1110, 420], [1060, 470], [1110, 520], [1140, 556], [1160, 560], [1174, 590]], 16, OCHRE, TEAL);
chula(576, 318, 1.62, -11, RUST, "#d9652f", NAVY);
chula(905, 232, 0.92, 13, NAVY, TEAL, RUST);
chula(118, 322, 0.5, -16, "#d9652f", RUST, NAVY);
pakpao(250, 338, 0.72, 10, OCHRE, RUST); pakpao(1066, 326, 0.66, -14, RUST, OCHRE); pakpao(386, 176, 0.5, 18, TEAL, OCHRE); pakpao(780, 372, 0.42, -8, OCHRE, NAVY);
S2("M368 208q-10 30 8 54t-6 50", 4, OCHRE); S2("M784 402q10 22 -4 40t6 40", 3.5, RUST);

// ---- Sea: three rows of curling crests ----
function waves(y, s, c1, c2, off) {
  let body = `M-40 ${y + 90}`; const curls = [], step = 118 * s;
  for (let x = -60 + off; x < W + step; x += step) { body += `L${f(x)} ${y + 34 * s}C${f(x + 26 * s)} ${f(y + 30 * s)} ${f(x + 50 * s)} ${f(y - 8 * s)} ${f(x + 84 * s)} ${f(y - 6 * s)}C${f(x + 112 * s)} ${f(y - 2 * s)} ${f(x + 114 * s)} ${f(y + 26 * s)} ${f(x + 96 * s)} ${f(y + 26 * s)}C${f(x + 84 * s)} ${f(y + 24 * s)} ${f(x + 86 * s)} ${f(y + 12 * s)} ${f(x + 94 * s)} ${f(y + 13 * s)}C${f(x + 78 * s)} ${f(y + 8 * s)} ${f(x + 76 * s)} ${f(y + 34 * s)} ${f(x + step)} ${f(y + 34 * s)}`; curls.push(x); }
  F2(body + `L${W + 60} ${y + 90}Z`, c1, 3.6 * s + 0.6);
  let l = "", b = []; for (const x of curls) { l += `M${f(x + 14 * s)} ${f(y + 42 * s)}C${f(x + 36 * s)} ${f(y + 36 * s)} ${f(x + 52 * s)} ${f(y + 8 * s)} ${f(x + 72 * s)} ${f(y + 6 * s)}M${f(x + 30 * s)} ${f(y + 48 * s)}C${f(x + 48 * s)} ${f(y + 42 * s)} ${f(x + 54 * s)} ${f(y + 24 * s)} ${f(x + 68 * s)} ${f(y + 20 * s)}`; b.push([x + 104 * s, y - 14 * s], [x + 116 * s, y - 6 * s], [x + 122 * s, y + 8 * s]); }
  S2(l, 2.6 * s); dots(b, 5 * s); void c2;
}
waves(560, 0.72, "#2a8a90", 0, 0); waves(588, 0.9, NAVY, 0, 40);
// sand, and five small figures leaning back on their lines
F2("M-20 652C160 628 420 640 640 652C840 662 1040 640 1220 650V720H-20Z", OCHRE, 4);
dots(Array.from({ length: 130 }, () => [r(0, W), r(664, 700)]), 3, "#8f4a1c");
const man = (x, y, k, c) => { F2(`M${x} ${y - 34}l${k * 9} 2l${k * 5} 20l${-k * 13} 1Z`, c, 2); S2(`M${x + k * 6} ${y - 12}l${-k * 9} 13M${x + k * 11} ${y - 12}l${k * 7} 14`, 6, DEEP); S2(`M${x + k * 4} ${y - 30}l${-k * 20} -10`, 5, DEEP); push(`<circle cx="${x + k * 8}" cy="${y - 43}" r="7" fill="${DEEP}" stroke="${WAX}" stroke-width="2"/>`); };
man(390, 684, 1, RUST); man(586, 692, 1, NAVY); man(350, 696, 1, TEAL); man(812, 690, 1, RUST); man(482, 682, 1, "#f6e6c4");

// ---- Woven-in borders: tumpal teeth, eight-petal flowers, twisted rope ----
function border(y0, h, up) {
  push(`<rect x="-10" y="${y0}" width="${W + 20}" height="${h}" fill="${RUST}" stroke="${WAX}" stroke-width="4"/>`);
  const cy = y0 + h / 2; let pet = "", leaf = "", cen = [], dt = [];
  for (let x = 30; x < W + 30; x += 76) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const g = (q, o) => `${f(x + Math.cos(a + o) * q)} ${f(cy + Math.sin(a + o) * q)}`; pet += `M${g(5, 0)}Q${g(16, 0.42)} ${g(22, 0)}Q${g(16, -0.42)} ${g(5, 0)}Z`; } cen.push([x, cy]); leaf += `M${x + 38} ${cy - 17}Q${x + 50} ${cy} ${x + 38} ${cy + 17}Q${x + 26} ${cy} ${x + 38} ${cy - 17}Z`; dt.push([x + 38, cy - 24], [x + 38, cy + 24]); }
  F2(pet, OCHRE, 1.8); F2(leaf, NAVY, 2.4); dots(cen, 7); dots(dt, 5);
  const ye = up ? y0 : y0 + h, dir = up ? -1 : 1; let tri = "", tin = "", td = [];
  for (let x = -20; x < W + 40; x += 40) { tri += `M${x} ${ye}L${x + 20} ${ye + dir * 30}L${x + 40} ${ye}Z`; tin += `M${x + 11} ${ye}L${x + 20} ${ye + dir * 15}L${x + 29} ${ye}`; td.push([x + 20, ye + dir * 38]); }
  F2(tri, NAVY, 2.4); S2(tin, 2.2, OCHRE); dots(td, 5);
}
border(-4, 66, false); border(738, 70, true);
push(`</g>`);

// ---- Crackle: branching random walks where the wax broke ----
let ck = "", fine = "";
function crack(x, y, a, len, lvl) { let d = `M${f(x)} ${f(y)}`; for (let i = 0; i < len; i++) { a += r(-0.42, 0.42); const q = r(8, 20); x += Math.cos(a) * q; y += Math.sin(a) * q; d += `L${f(x)} ${f(y)}`; if (lvl < 2 && rand() < 0.13) crack(x, y, a + pick([-1, 1]) * r(0.6, 1.4), len * 0.5, lvl + 1); } if (lvl) fine += d; else ck += d; }
for (let i = 0; i < 46; i++) crack(r(0, W), r(0, H), r(0, TAU), Math.round(r(8, 24)), 0);
push(`<path d="${ck}" fill="none" stroke="${DEEP}" stroke-width="1.500" opacity=".5"/><path d="${fine}" fill="none" stroke="${DEEP}" stroke-width=".9" opacity=".45"/>`);
push(`<rect width="${W}" height="${H}" fill="url(#weave)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.45">thira-gallery · 107</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
