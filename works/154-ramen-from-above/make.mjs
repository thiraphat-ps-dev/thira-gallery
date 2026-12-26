// 154 — Ramen from Above
// A bowl of ramen from straight above. Noodles are bundles of parallel strands swept along one
// spine curve; toppings are crisp flat shapes with a single light from the upper left.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15401;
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
<title>Ramen from Above</title>`);

const CX = 520, CY = 404, R = 352, RI = 300; // bowl centre, outer lip, broth edge
push(`<defs>
<linearGradient id="table" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27477a"/><stop offset="1" stop-color="#152a50"/></linearGradient>
<linearGradient id="lip" x1="0.15" y1="0.1" x2="0.85" y2="0.9"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#ece6da"/><stop offset="1" stop-color="#c9c0b2"/></linearGradient>
<linearGradient id="wall" x1="0.15" y1="0.1" x2="0.85" y2="0.9"><stop offset="0" stop-color="#b3a894"/><stop offset="0.5" stop-color="#e6decd"/><stop offset="1" stop-color="#fffdf6"/></linearGradient>
<radialGradient id="broth" cx="0.55" cy="0.58" r="0.6"><stop offset="0" stop-color="#e79a35"/><stop offset="0.7" stop-color="#cf7a22"/><stop offset="1" stop-color="#a65516"/></radialGradient>
<radialGradient id="yolk" cx="0.42" cy="0.38" r="0.7"><stop offset="0" stop-color="#ffb02a"/><stop offset="0.65" stop-color="#f68712"/><stop offset="1" stop-color="#e0660a"/></radialGradient>
<clipPath id="in"><circle cx="${CX}" cy="${CY}" r="${RI}"/></clipPath>
<filter id="steam" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="13"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#table)"/>`);

// ---- table: a woven runner under the bowl, fine stripes
let str = "";
for (let i = 0; i < 40; i++) str += `M${-20} ${f(12 + i * 20)}H${W + 20}`;
push(`<path d="${str}" stroke="#ffffff" stroke-width="1" opacity="0.05"/><rect x="0" y="96" width="${W}" height="616" fill="#e2573b"/><rect x="0" y="96" width="${W}" height="616" fill="none" stroke="#b53b26" stroke-width="3"/>`);
let wv = "", wv2 = "";
for (let y = 104; y < 712; y += 8) wv += `M0 ${y}H${W}`;
for (const y of [122, 130, 678, 686]) wv2 += `M0 ${y}H${W}`;
push(`<path d="${wv}" stroke="#c94730" stroke-width="2" opacity="0.6"/><path d="${wv2}" stroke="#ffd9a8" stroke-width="3.5"/>`);

const circ = (x, y, q, fill, extra = "") => push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="${fill}" ${extra}/>`);
const SH = "#3a0f1c"; // one shadow ink, always lower right
// ---- bowl
push(`<ellipse cx="${CX + 34}" cy="${CY + 38}" rx="${R}" ry="${R}" fill="${SH}" opacity="0.42"/>`);
circ(CX, CY, R, "url(#lip)");
circ(CX, CY, R - 3, "none", `stroke="#ffffff" stroke-width="3" opacity="0.8"`);
let key = "";
for (let i = 0; i < 72; i++) { // wave-scale border painted on the lip
  const a = i * 5 * Math.PI / 180, b = a + 0.0873, m = (a + b) / 2, P = (q, t) => `${f(CX + Math.cos(t) * q)} ${f(CY + Math.sin(t) * q)}`;
  key += `M${P(R - 27, a)}Q${P(R - 1, m)} ${P(R - 27, b)}M${P(R - 27, a + 0.024)}Q${P(R - 13, m)} ${P(R - 27, b - 0.024)}`;
}
push(`<path d="${key}" fill="none" stroke="#1f4a86" stroke-width="2.6"/>`);
circ(CX, CY, R - 30, "none", `stroke="#1f4a86" stroke-width="3"`);
circ(CX, CY, R - 36, "url(#wall)"); circ(CX, CY, RI, "url(#broth)");

push(`<g clip-path="url(#in)">`);
// oil on the broth
for (let i = 0; i < 90; i++) { const a = r(0, 6.28), q = r(200, 296), s = r(3, 14) * (rand() < 0.2 ? 1.5 : 1); push(`<circle cx="${f(CX + Math.cos(a) * q)}" cy="${f(CY + Math.sin(a) * q)}" r="${f(s)}" fill="#f7b54a" fill-opacity="0.45" stroke="#ffdc8a" stroke-width="1.6" stroke-opacity="0.8"/>`); }

// a bundle: n strands offset from one spine, each with a dark seam and a light crown
function noodles(pts, n, gap = 9.5) {
  const m = 14, sp = Array.from({ length: m + 1 }, (_, i) => spline(pts, i / m));
  const nor = sp.map((_, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const ord = Array.from({ length: n }, (_, i) => i);
  let all = "";
  const ds = ord.map((k) => { const o = (k - (n - 1) / 2) * gap, w = r(0, 6), am = r(1, 3.4); return curve(sp.map((p, i) => { const q = o + Math.sin(i * 0.9 + w) * am; return [p[0] + nor[i][0] * q, p[1] + nor[i][1] * q]; })); });
  all = ds.join("");
  push(`<path d="${all}" transform="translate(6 8)" fill="none" stroke="#8c420f" stroke-width="${gap + 2}" opacity="0.4" stroke-linecap="round"/>`);
  for (const d of ds) push(`<path d="${d}" fill="none" stroke="#c98a35" stroke-width="${gap + 1}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${pick(["#f7d787", "#f4cf79", "#fadf98"])}" stroke-width="${gap - 1.6}" stroke-linecap="round"/>`);
  push(`<path d="${all}" fill="none" stroke="#fff3c9" stroke-width="1.8" opacity="0.8" transform="translate(-1.6 -1.6)" stroke-linecap="round"/>`);
}
noodles([[250, 520], [330, 450], [470, 430], [620, 470], [840, 452]], 11);
noodles([[330, 250], [420, 330], [430, 450], [380, 570], [300, 640]], 9);
noodles([[800, 232], [630, 340], [560, 480], [600, 600], [690, 650]], 10);
noodles([[270, 590], [400, 640], [540, 610], [640, 520], [700, 400]], 10);
noodles([[390, 720], [430, 600], [530, 520], [660, 540], [720, 640]], 9);
noodles([[300, 470], [400, 520], [470, 600], [560, 640], [680, 580]], 9);
push(`</g>`);

// ---- toppings
const sh = (d, dx = 9, dy = 11, o = 0.36) => push(`<path d="${d}" transform="translate(${dx} ${dy})" fill="${SH}" opacity="${o}"/>`);

// nori: three sheets tucked against the far wall and standing over the lip
for (const [x, y, a] of [[742, 176, 44], [698, 140, 33], [650, 116, 22]]) {
  const T = (p) => place(p, x, y, 1, a), d = line(T([[-62, -86], [60, -88], [63, 84], [-60, 88]]), true);
  sh(d, 10, 13); push(`<path d="${d}" fill="#17342c" stroke="#17342c" stroke-width="5" stroke-linejoin="round"/>`);
  let t = "", u = "";
  for (let i = 0; i < 44; i++) { const px = r(-56, 48), py = r(-80, 78); t += line(T([[px, py], [px + r(4, 14), py + r(-2, 2)]])); }
  for (let i = 0; i < 16; i++) { const px = r(-56, 48), py = r(-80, 78); u += line(T([[px, py], [px + r(4, 12), py + r(-2, 2)]])); }
  push(`<path d="${t}" stroke="#2c5644" stroke-width="2.4" stroke-linecap="round"/><path d="${u}" stroke="#0b1f1b" stroke-width="2.6" stroke-linecap="round"/><path d="${line(T([[-62, 86], [-63, -87], [59, -89]]))}" fill="none" stroke="#5b8a6a" stroke-width="2.4"/>`);
}

// chashu: rolled pork, browned edge, a spiral of fat
function chashu(x, y, s, a) {
  const o = [], n = 22, w = r(0, 6);
  for (let i = 0; i < n; i++) { const t = i / n * 6.283, q = 1 + 0.035 * Math.sin(3 * t + w) + 0.025 * Math.sin(5 * t + 1); o.push([Math.cos(t) * q, Math.sin(t) * q * 0.94]); }
  const T = (p) => place(p, x, y, s, a), d = curve(T(o), true); sh(d);
  push(`<path d="${d}" fill="#7c3d1e"/><path d="${curve(T(o.map(([p, q]) => [p * 0.94, q * 0.94])), true)}" fill="#c98058"/><path d="${curve(T(o.map(([p, q]) => [p * 0.87, q * 0.87])), true)}" fill="#e3ab86"/>`);
  const L = [], M = []; // spiral band with changing width
  for (let i = 0; i <= 46; i++) { const u = i / 46, t = 0.6 + u * 9.6, q = 0.78 - u * 0.62, th = (0.055 + 0.05 * Math.sin(t * 1.7 + w)) * (1 - u * 0.5); L.push([Math.cos(t) * (q + th), Math.sin(t) * (q + th) * 0.94]); M.unshift([Math.cos(t) * (q - th * 0.6), Math.sin(t) * (q - th * 0.6) * 0.94]); }
  push(`<path d="${curve(T([...L, ...M]), true)}" fill="#fbe6cd"/>`);
  let g = ""; for (let i = 0; i < 46; i++) { const t = r(0, 6.28), q = r(0.2, 0.82); g += curve(T([0, 0.09, 0.2].map((k) => [Math.cos(t + k) * q, Math.sin(t + k) * q * 0.94]))); }
  push(`<path d="${g}" fill="none" stroke="#b96f4c" stroke-width="1.7" stroke-linecap="round" opacity="0.75"/><path d="${curve(T([3.3, 3.8, 4.3, 4.7].map((t) => [Math.cos(t - a / 57.3) * 0.9, Math.sin(t - a / 57.3) * 0.85])))}" fill="none" stroke="#f7c9a4" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`);
}
chashu(436, 196, 82, 10); chashu(346, 262, 84, 80); chashu(300, 368, 82, 150);

// menma: braised bamboo strips
for (const [x, y, a, l] of [[306, 520, 28, 116], [318, 552, 20, 122], [338, 584, 34, 112], [372, 606, 22, 104], [350, 540, 42, 100]]) {
  const T = (p) => place(p, x, y, 1, a), h = l / 2, d = line(T([[-h, -12], [h, -14], [h + 3, 11], [-h + 3, 13]]), true);
  sh(d, 6, 7); push(`<path d="${d}" fill="#cf9440" stroke="#8a5418" stroke-width="2.4" stroke-linejoin="round"/><path d="${line(T([[-h + 6, -4], [h - 8, -6]]))}${line(T([[-h + 14, 5], [h - 4, 3]]))}" stroke="#a66c22" stroke-width="2.2" stroke-linecap="round"/><path d="${line(T([[-h + 3, -10], [h - 3, -12]]))}" stroke="#f3cf85" stroke-width="2.4" stroke-linecap="round"/>`);
}

// soy egg, halved, yolk still soft
function egg(x, y, s, a) {
  const o = [[0, -1.18], [0.5, -0.95], [0.84, -0.35], [0.86, 0.3], [0.52, 0.86], [0, 1.02], [-0.52, 0.86], [-0.86, 0.3], [-0.84, -0.35], [-0.5, -0.95]];
  const T = (p) => place(p, x, y, s, a), d = curve(T(o), true); sh(d);
  push(`<path d="${d}" fill="#c98544"/><path d="${curve(T(o.map(([p, q]) => [p * 0.94, q * 0.945])), true)}" fill="#fff6e6"/><path d="${curve(T(o.map(([p, q]) => [p * 0.6 + 0.02, q * 0.56 + 0.1])), true)}" fill="#ffcf5a"/><path d="${curve(T(o.map(([p, q]) => [p * 0.54 + 0.02, q * 0.5 + 0.1])), true)}" fill="url(#yolk)"/>`);
  push(`<ellipse cx="${f(x - s * 0.16)}" cy="${f(y - s * 0.08)}" rx="${f(s * 0.17)}" ry="${f(s * 0.09)}" transform="rotate(-32 ${f(x - s * 0.16)} ${f(y - s * 0.08)})" fill="#fff2c4" opacity="0.95"/><circle cx="${f(x + s * 0.06)}" cy="${f(y - s * 0.22)}" r="${f(s * 0.04)}" fill="#fff2c4"/>`);
}
egg(716, 420, 68, 76); egg(692, 540, 68, 116);

// fish-cake slices with a pink swirl
function cake(x, y, s, a) {
  const o = []; for (let i = 0; i < 48; i++) { const t = i / 48 * 6.283, q = 1 + 0.055 * Math.cos(12 * t); o.push([Math.cos(t) * q, Math.sin(t) * q]); }
  const T = (p) => place(p, x, y, s, a), d = curve(T(o), true); sh(d, 7, 8);
  const sp = []; for (let i = 0; i <= 30; i++) { const u = i / 30, t = u * 11; sp.push([Math.cos(t) * (0.1 + 0.6 * u), Math.sin(t) * (0.1 + 0.6 * u)]); }
  push(`<path d="${d}" fill="#d9cfc4"/><path d="${curve(T(o.map(([p, q]) => [p * 0.94 - 0.03, q * 0.94 - 0.03])), true)}" fill="#fffaf4"/><path d="${curve(T(sp))}" fill="none" stroke="#ee5a83" stroke-width="${f(s * 0.17)}" stroke-linecap="round"/>`);
}
cake(570, 636, 46, 10); cake(494, 648, 45, 60);

// spring onion: cut rings piled in the middle, a few strays
const rings = [];
for (let i = 0; i < 74; i++) { const a = r(0, 6.28), q = 78 * Math.sqrt(rand()) * (rand() < 0.12 ? 1.7 : 1); rings.push([528 + Math.cos(a) * q * 1.12, 352 + Math.sin(a) * q * 0.86, r(8, 15)]); }
for (const [x, y, s] of rings) {
  const e = r(0.68, 1), a = f(r(0, 180)), c = pick([["#2f8f3c", "#a9dd6a"], ["#4aa83f", "#d3ef98"], ["#1f7a38", "#8fd05e"], ["#7cc653", "#eef9c4"]]);
  push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><ellipse cx="3" cy="4" rx="${f(s)}" ry="${f(s * e)}" fill="${SH}" opacity="0.3"/><ellipse rx="${f(s)}" ry="${f(s * e)}" fill="${c[0]}"/><ellipse rx="${f(s * 0.76)}" ry="${f(s * 0.76 * e)}" fill="${c[1]}"/><ellipse rx="${f(s * 0.42)}" ry="${f(s * 0.42 * e)}" fill="${c[0]}" opacity="0.75"/></g>`);
}
// chilli threads and sesame
let ch = ""; for (let i = 0; i < 16; i++) { const x = 528 + r(-40, 40), y = 338 + r(-26, 26), a = r(0, 6.28); ch += `M${f(x)} ${f(y)}q${f(Math.cos(a) * 20 + r(-14, 14))} ${f(Math.sin(a) * 20 + r(-14, 14))} ${f(Math.cos(a) * 40)} ${f(Math.sin(a) * 34)}`; }
push(`<path d="${ch}" fill="none" stroke="#7a1010" stroke-width="4.4" stroke-linecap="round" opacity="0.5" transform="translate(2 3)"/><path d="${ch}" fill="none" stroke="#d8261c" stroke-width="3" stroke-linecap="round"/>`);
for (let i = 0; i < 44; i++) { const a = r(0, 6.28), q = r(60, 270), x = CX + Math.cos(a) * q, y = CY + 20 + Math.sin(a) * q; push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="4.600" ry="2.600" transform="rotate(${f(r(0, 180))} ${f(x)} ${f(y)})" fill="#fff0cc" stroke="#b5782f" stroke-width="1"/>`); }

// ---- beside the bowl: tea, chopsticks on a rest, a dish of chilli oil
circ(1062 + 16, 150 + 20, 92, SH, `opacity="0.4"`); circ(1062, 150, 92, "#2b6a63"); circ(1062, 150, 90, "none", `stroke="#7fc0a8" stroke-width="3" opacity="0.7"`); circ(1062, 150, 78, "#16423f"); circ(1066, 155, 70, "#b9b64a"); circ(1066, 155, 70, "none", `stroke="#8a8a2c" stroke-width="3"`);
push(`<path d="M1014 134A54 54 0 0 1 1056 100" fill="none" stroke="#f4f2b4" stroke-width="7" stroke-linecap="round"/><path d="M1080 178q12 -10 22 0q-12 9 -22 0Z" fill="#6f7a24"/>`);
push(`<g transform="translate(-2 -322)"><path d="M914 640L1012 652L1009 682L911 670Z" transform="translate(8 10)" fill="${SH}" opacity="0.4"/></g>`);
for (const [x0, x1] of [[944, 964], [976, 982]]) push(`<path d="M${x0 - 3} 262L${x0 + 5} 262L${x1 + 10} 776L${x1 - 10} 776Z" transform="translate(12 10)" fill="${SH}" opacity="0.36"/>`);
push(`<g transform="translate(-2 -322)"><path d="M912 642Q962 630 1013 652Q1018 668 1010 682Q960 664 910 670Q904 656 912 642Z" fill="#f3ead8" stroke="#1f4a86" stroke-width="3"/><path d="M930 650q12 -6 22 1M956 652q12 -5 22 3" stroke="#1f4a86" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`);
for (const [x0, x1] of [[944, 964], [976, 982]]) push(`<path d="M${x0 - 3} 262L${x0 + 5} 262L${x1 + 10} 776L${x1 - 10} 776Z" fill="#2a1712"/><path d="M${x0 - 2} 262L${x0 + 1} 262L${x1 - 3} 776L${x1 - 9} 776Z" fill="#7a4a34"/><path d="M${lerp(x0, x1, 0.8) - 8} 676L${lerp(x0, x1, 0.8) + 9} 676L${lerp(x0, x1, 0.84) + 9} 694L${lerp(x0, x1, 0.84) - 8} 694Z" fill="#f2c14a"/>`);
circ(1102 + 13, 560 + 16, 74, SH, `opacity="0.4"`); circ(1102, 560, 74, "url(#lip)"); circ(1102, 560, 60, "#1f4a86"); circ(1102, 560, 54, "#b3200f"); circ(1106, 564, 48, "#d63a16");
for (let i = 0; i < 70; i++) { const a = r(0, 6.28), q = 45 * Math.sqrt(rand()); push(`<path d="M${f(1105 + Math.cos(a) * q)} ${f(563 + Math.sin(a) * q)}l${f(r(-4, 4))} ${f(r(-4, 4))}" stroke="${pick(["#7a0f0a", "#f7b03a", "#ff7a3a"])}" stroke-width="3" stroke-linecap="round"/>`); }
push(`<path d="M1070 540A40 40 0 0 1 1092 520" fill="none" stroke="#ffd2a0" stroke-width="5" stroke-linecap="round"/>`);

// ---- steam drifting to the upper right
push(`<g filter="url(#steam)" fill="none" stroke="#ffffff" stroke-linecap="round" opacity="0.5">
<path d="M400 560C330 470 470 420 420 320C390 250 470 200 450 110" stroke-width="30"/><path d="M600 520C540 440 680 380 630 280C600 210 690 150 670 40" stroke-width="36"/><path d="M500 440C470 370 560 330 530 240C515 190 560 140 556 70" stroke-width="22"/></g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 154</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
