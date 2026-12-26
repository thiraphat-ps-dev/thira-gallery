// 163 — From Inside the Cave
// A bay of limestone towers seen through a cave mouth. The frame is a stack of sheets with
// growing holes, light at the lip and almost black near the viewer.
// Generates art.svg. Run: node make.mjs
const SEED = 16311;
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

const SEA = 508;
const poly = (p) => "M" + p.map((q) => `${Math.round(q[0])} ${Math.round(q[1])}`).join("L") + "Z";
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>From Inside the Cave</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcfc4"/><stop offset="0.55" stop-color="#d9ecc9"/><stop offset="1" stop-color="#fff3c4"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d5efcf"/><stop offset="0.18" stop-color="#6fcdb8"/><stop offset="0.55" stop-color="#1f9d95"/><stop offset="1" stop-color="#0b4f58"/></linearGradient>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.65  0 0 0 0.9 -0.42"/></filter>
</defs>
<rect width="${W}" height="${SEA + 2}" fill="url(#sky)"/>
<rect y="${SEA}" width="${W}" height="${H - SEA}" fill="url(#sea)"/>`);
// flat clouds, long and thin
let cl = "";
for (const [x, y, w] of [[520, 214, 150], [610, 232, 210], [850, 262, 130], [420, 300, 120], [760, 330, 90]]) cl += `M${x - w} ${y}Q${x - w * 0.5} ${y - 11} ${x - w * 0.2} ${y - 9}Q${x + w * 0.1} ${y - 22} ${x + w * 0.4} ${y - 8}Q${x + w * 0.8} ${y - 8} ${x + w} ${y}Z`;
push(`<path d="${cl}" fill="#fffbe6" opacity="0.75"/>`);

// ---- limestone towers ----
function tower(cx, base, w, h, c, detail) { // c = [rock light, rock shade, tree light, tree shade]
  const sd = r(0, 90), n = 26, Lp = [], Rp = [];
  const half = (t, s) => w / 2 * (Math.pow(1 - Math.pow(t, 3.2), 0.55) * (0.86 + 0.34 * nz(t * 5 + sd, s)) + 0.05 * (nz(t * 16 + sd, s + 4) - 0.5));
  for (let i = 0; i <= n; i++) { const t = i / n, y = base - t * h, cut = t < 0.05 ? 0.9 : 1; Lp.push([cx - half(t, 1) * cut + (t * t) * w * 0.06, y]); Rp.push([cx + half(t, 7) * cut + (t * t) * w * 0.06, y]); }
  const body = [...Lp, ...Rp.slice().reverse()];
  // mirrored in the water, broken into slats
  let refl = "";
  for (let i = 0; i < 15; i++) { const t = i / 15 * 0.5, k = Math.min(n, Math.round(t * n * 1.6)), y = base + t * h * 0.6; const j = r(-6, 6); refl += `M${Math.round(Lp[k][0] + j)} ${f(y)}L${Math.round(Rp[k][0] + j)} ${f(y)}l${r(-9, 3) | 0} ${f(h * 0.011 + 1)}L${Math.round(Lp[k][0] + j + 5)} ${f(y + h * 0.011 + 1)}Z`; }
  push(`<path d="${refl}" fill="${c[3]}" opacity="0.38"/>`);
  push(`<path d="${poly(body)}" fill="${c[0]}"/>`);
  // shade on the left: sun stands to the right
  const sh = [...Lp]; for (let i = n; i >= 0; i--) { const t = i / n; sh.push([lerp(Lp[i][0], Rp[i][0], 0.36 + 0.3 * (nz(t * 7 + sd, 21) - 0.4)), base - t * h]); }
  push(`<path d="${poly(sh)}" fill="${c[1]}"/>`);
  // hanging streaks on the cliff
  let dk = "", lt = "";
  for (let i = 0; i < detail * 1.3; i++) {
    const t = r(0.12, 0.8), k = Math.round(t * n), u = r(0.06, 0.95), x = lerp(Lp[k][0], Rp[k][0], u), y = base - t * h, l = h * r(0.04, 0.16), q = w * r(0.006, 0.016);
    const s = `M${f(x)} ${f(y)}q${f(q)} ${f(l * 0.5)} ${f(q * 0.4)} ${f(Math.min(l, base - y - 5))}q${f(-q * 1.6)} ${f(-l * 0.4)} ${f(-q * 0.4)} ${f(-Math.min(l, base - y - 5))}z`;
    if (rand() < 0.6) dk += s; else lt += s;
  }
  push(`<path d="${dk}" fill="${c[1]}"/><path d="${lt}" fill="${hex(mix(rgb(c[0]), [255, 246, 214], 0.45))}"/>`);
  // trees: a crown on top, clumps on ledges
  let ta = "", tb = "", tc = "";
  const tuft = (x, y, s) => { const a = [`M${f(x - s)} ${f(y + s * 0.3)}`]; for (let j = 0; j < 4; j++) a.push(`q${f(s * 0.02)} ${f(-s * r(0.5, 0.95) * (j === 0 || j === 3 ? 0.7 : 1))} ${f(s * 0.5)} ${f([-0.35, -0.1, 0.1, 0.35][j] * s)}`); return a.join("") + `q${f(-s * 0.4)} ${f(s * r(0.3, 0.7))} ${f(-s)} ${f(s * 0.35)}q${f(-s * 0.7)} ${f(s * 0.1)} ${f(-s)} ${f(-s * 0.35)}z`; };
  const sz = 5 + w * 0.045;
  for (let i = 0; i < detail * 1.5; i++) {
    const top = rand() < 0.62, t = top ? 1 - Math.pow(rand(), 2) * 0.26 : r(0.12, 0.8), k = Math.min(n, Math.round(t * n)), u = top ? r(0, 1) : pick([r(-0.03, 0.2), r(0.75, 1.02), r(0.3, 0.7)]);
    const x = lerp(Lp[k][0], Rp[k][0], u), y = base - t * h + (top ? 0 : 0), s = sz * r(0.6, 1.25);
    if (y > base - sz * 1.5) continue;
    ta += tuft(x, y, s); if (u > 0.35) tb += tuft(x + s * 0.3, y - s * 0.22, s * 0.62); if (u > 0.6 && rand() < 0.5) tc += tuft(x + s * 0.4, y - s * 0.4, s * 0.3);
  }
  push(`<path d="${ta}" fill="${c[3]}"/><path d="${tb}" fill="${c[2]}"/><path d="${tc}" fill="${hex(mix(rgb(c[2]), [250, 240, 150], 0.45))}"/>`);
  push(`<path d="M${f(Lp[1][0])} ${base}Q${cx} ${base - h * 0.035 - 2} ${f(Rp[1][0])} ${base}Z" fill="${c[3]}"/><path d="M${f(Lp[0][0] - 8)} ${base + 1}H${f(Rp[0][0] + 10)}" stroke="#f4fbe4" stroke-width="1.6" opacity="0.8"/>`);
}
const hz = (c, t) => c.map((v) => hex(mix(rgb(v), rgb("#d4ead0"), t)));
const K = ["#e2c79a", "#6d7a6a", "#4f8f4a", "#1d5145"];
for (const [x, w, h] of [[330, 130, 84], [450, 90, 120], [560, 110, 70], [668, 80, 104], [760, 120, 62], [900, 130, 110]]) tower(x, SEA + 1, w, h, hz(K, 0.74), 8);
for (const [x, w, h] of [[388, 100, 176], [612, 74, 150], [872, 120, 170]]) tower(x, SEA + 6, w, h, hz(K, 0.48), 26);
tower(762, SEA + 24, 128, 286, hz(K, 0.14), 90);
tower(470, SEA + 14, 92, 118, hz(K, 0.24), 40);

// ---- glints on the water ----
let g1 = "", g2 = "";
for (let i = 0; i < 260; i++) {
  const d = Math.pow(rand(), 1.4), y = SEA + 8 + d * 250, w = 4 + d * 60 * rand() + 6, x = r(180, 1040);
  const s = `M${f(x - w)} ${f(y)}q${f(w)} ${f(-1 - d * 3)} ${f(2 * w)} 0q${f(-w)} ${f(1 + d * 3)} ${f(-2 * w)} 0z`;
  if (rand() < 0.55) g1 += s; else g2 += s;
}
push(`<path d="${g2}" fill="#0c6d70" opacity="0.45"/><path d="${g1}" fill="#d8fbe0" opacity="0.6"/>`);

// ---- a small two-masted boat far out, sails lit from the right ----
push(`<g transform="translate(590 ${SEA + 22})"><path d="M-26 0H25L18 9H-19Z" fill="#4a2a1e"/><path d="M-26 0H25" stroke="#e8b06a" stroke-width="1.6"/><path d="M-6 0V-44M14 0V-32" stroke="#3b221a" stroke-width="1.6"/>
<path d="M-7 -44Q-24 -26 -22 -6L-7 -4Z" fill="#a83e22"/><path d="M-5 -44Q8 -26 7 -4H-5Z" fill="#e2703a"/><path d="M15 -32Q26 -18 25 -4H15Z" fill="#e2703a"/><path d="M-20 14H20M-12 19H14" stroke="#7a3a26" stroke-width="2" opacity="0.5"/></g>`);

// ---- the cave: sheets with growing holes ----
const spikes = []; // [angle position 0..1 along the roof, length, half width]
for (let i = 0; i < 46; i++) spikes.push([r(0.03, 0.97), Math.pow(rand(), 2.2) * 150 + 14, r(0.006, 0.014), Math.floor(r(0, 7))]);
spikes.push([0.3, 170, 0.016, 1], [0.335, 96, 0.012, 1], [0.72, 128, 0.014, 2], [0.13, 150, 0.018, 4], [0.86, 210, 0.02, 5], [0.55, 74, 0.01, 0], [0.47, 120, 0.013, 3]);
const floor = [[0.26, 92, 0.035, 2], [0.31, 48, 0.024, 2], [0.74, 120, 0.04, 3], [0.69, 58, 0.026, 3], [0.8, 230, 0.05, 6], [0.735, 96, 0.03, 6], [0.2, 170, 0.045, 7], [0.265, 80, 0.03, 7]]; // stalagmites
const N = 11;
function hole(j) {
  const g = Math.pow(j / (N - 1), 1.25), pts = [];
  const cx = 634 - g * 24, cy = 420 + g * 10, rx = 388 + g * 300, up = 282 + g * 190, dn = 178 + g * 250;
  for (let i = 0; i < 300; i++) {
    const a = Math.PI + (i / 300) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const wob = 1 + 0.2 * (fbm(ca * 2.1 + 9 + j * 0.13, sa * 2.1 + 9, 3) - 0.5) + 0.07 * (nz(ca * 9 + 20 + j * 0.5, sa * 9 + 20) - 0.5);
    let x = cx + rx * Math.sign(ca) * Math.pow(Math.abs(ca), 0.78) * wob, y = cy + (sa < 0 ? up : dn) * Math.sign(sa) * Math.pow(Math.abs(sa), 0.72) * wob;
    if (sa < 0) { // roof
      const u = i / 150;
      for (const [p, l, w, lay] of spikes) if (lay === j) { const d = Math.abs(u - p) / (w * 1.9); if (d < 1) y += l * Math.pow(1 - d, 2.1) * (0.8 + 0.6 * g); }
    }
    if (sa > 0) for (const [p, l, w, lay] of floor) if (lay === j) { const d = Math.abs((i - 150) / 150 - p) / w; if (d < 1) y -= l * Math.pow(1 - d, 1.35) * (1 + 0.05 * Math.sin(d * 34)); }
    pts.push([x, y]);
  }
  return pts;
}
const ROCK = [[0, rgb("#d99a5b")], [0.1, rgb("#b46b3f")], [0.28, rgb("#7a4231")], [0.52, rgb("#47272a")], [0.78, rgb("#251821")], [1, rgb("#120d16")]];
for (let j = 0; j < N; j++) {
  const h = hole(j), t = j / (N - 1);
  push(`<path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z${poly(h)}" fill="${hex(ramp(ROCK, t))}"/>`);
  // the lip of each sheet catches light where it faces the opening: lower left and floor
  let lip = "";
  for (let i = 0; i < 300; i++) { const a = h[i], b = h[(i + 1) % 300], e = h[(i + 3) % 300]; const lit = i > 150 ? 1 : i < 60 ? 0.8 : 0; if (lit && nz(i / 7, j * 3) > 0.42) lip += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }
  if (j < 8) push(`<path d="${lip}" fill="none" stroke="${hex(mix(ramp(ROCK, t), rgb("#ffd993"), 0.5 - t * 0.35))}" stroke-width="${f(3.2 - t * 1.6)}" stroke-linecap="round"/>`);
}
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.28"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 163</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
