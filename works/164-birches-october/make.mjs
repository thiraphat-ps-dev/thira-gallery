// 164 — Birches, October
// A birch grove cropped to trunks only. Flat posts at the back, marked and shaded trunks in
// front, a wall of leaf dabs between them, and one woodpecker.
// Generates art.svg. Run: node make.mjs
const SEED = 16422;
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

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Birches, October</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2f3a"/><stop offset="0.45" stop-color="#1d5558"/><stop offset="0.72" stop-color="#8a7a34"/><stop offset="1" stop-color="#b9721f"/></linearGradient>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="6"/><feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 1 -0.46"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

// leaf dab: a small pointed oval at an angle
const leaf = (x, y, s, a) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; return `M${f(x - c)} ${f(y - d)}Q${f(x + d * 0.8)} ${f(y - c * 0.8)} ${f(x + c)} ${f(y + d)}Q${f(x - d * 0.8)} ${f(y + c * 0.8)} ${f(x - c)} ${f(y - d)}`; };
function leaves(n, cols, place) { const g = cols.map(() => ""); for (let i = 0; i < n; i++) { const [x, y, s, a] = place(); g[Math.floor(rand() * cols.length)] += leaf(x, y, s, a); } g.forEach((d, i) => push(`<path d="${d}" fill="${cols[i]}"/>`)); }

// ---- trunk outline as left and right edges ----
function edges(x, w, base, lean, seed, foot = 1) {
  const Lp = [], Rp = [], n = 22, top = -20;
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = lerp(top, base, t), c = x + lean * (1 - t) + (nz(t * 3 + seed, seed) - 0.5) * w * 0.42;
    const hw = w / 2 * (0.88 + 0.12 * t + 0.09 * (nz(t * 9 + seed, 3) - 0.5) + foot * 0.62 * Math.pow(t, 14));
    Lp.push([c - hw, y]); Rp.push([c + hw, y]);
  }
  return { Lp, Rp, base, at: (y, u) => { const t = clamp((y - top) / (base - top)) * n, i = Math.min(n - 1, Math.floor(t)), k = t - i; return lerp(lerp(Lp[i][0], Lp[i + 1][0], k), lerp(Rp[i][0], Rp[i + 1][0], k), u); } };
}
const smoothPath = (p) => { let d = `M${f(p[0][0])} ${f(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`; return d + `L${f(p[p.length - 1][0])} ${f(p[p.length - 1][1])}`; };
const body = (e) => smoothPath(e.Lp) + "L" + smoothPath(e.Rp.slice().reverse()).slice(1) + "Z";

// ---- back: flat posts, then the leaf wall, then blue-grey posts ----
let far = "";
for (let i = 0; i < 34; i++) far += body(edges(r(0, W), r(7, 15), r(470, 520), r(-22, 22), i * 3.1, 0));
push(`<path d="${far}" fill="#3f7a78" opacity="0.55"/>`);
leaves(950, ["#c98a1e", "#e0a527", "#a9671a", "#f0c04a", "#7d5a1e"], () => { const x = r(0, W), k = fbm(x / 130, 4); return [x, 380 + 220 * k - 60 + r(-1, 1) * 85 + (rand() < 0.2 ? r(-160, 0) : 0), r(3, 7), r(0, 3.14)]; });
const MID = [[38, 25], [148, 22], [262, 30], [352, 20], [497, 27], [560, 19], [676, 28], [742, 21], [905, 30], [962, 20], [1108, 26], [1168, 22]].map(([x, w], i) => edges(x, w, r(575, 610), r(-26, 26), 40 + i * 2.7, 0.7));
push(`<path d="${MID.map(body).join("")}" fill="#a9c4bd"/>`);
push(`<path d="${MID.map((e) => { const p = []; for (let y = -20; y <= e.base; y += 40) p.push([e.at(y, 0.58 + 0.1 * nz(y / 50, e.base)), y]); return smoothPath(p) + "L" + smoothPath(e.Rp.slice().reverse()).slice(1) + "Z"; }).join("")}" fill="#5d8a88"/>`);
let mm = "";
for (const e of MID) for (let k = 0; k < 24; k++) { const y = r(0, e.base - 10), u = rand() < 0.5 ? 0 : r(0.2, 0.7), a = e.at(y, u), b = e.at(y, Math.min(1, u + r(0.2, 0.5))); mm += `M${f(a)} ${f(y)}Q${f((a + b) / 2)} ${f(y + 3)} ${f(b)} ${f(y)}Q${f((a + b) / 2)} ${f(y + r(4, 8))} ${f(a)} ${f(y)}`; }
push(`<path d="${mm}" fill="#1e4a4e"/>`);

// ---- ground: litter in bands, larger towards the viewer, with long shadows ----
push(`<path d="M0 588Q200 566 420 584T860 574T1200 588V800H0Z" fill="#c9791f"/>`);
const FRONT = [[92, 74, 742, -10], [318, 118, 786, 26], [585, 62, 690, 14], [776, 88, 752, -20], [960, 132, 796, 20], [1168, 58, 700, 10], [452, 44, 655, -16], [700, 40, 648, 8]].sort((a, b) => a[2] - b[2]);
leaves(640, ["#e39a2a", "#f2bb45", "#b5621a", "#d9832a", "#8c4a18"], () => { const d = Math.pow(rand(), 0.8), y = 580 + d * 225; return [r(-5, W + 5), y, 3 + d * 8, r(-0.6, 0.6) + (rand() < 0.5 ? 0 : 3.14)]; });
let shd = "";
for (const [x, w, b] of FRONT) { const L0 = w * 0.8; shd += `M${x - w * 0.6} ${b - 4}Q${x + w * 0.4} ${b + 16} ${x + w * 0.85} ${b - 2}L${x + w * 0.85 + 420} ${b - 78 - w * 0.05}L${x + 390} ${b - 82 - L0 * 0.12}Z`; }
push(`<path d="${shd}" fill="#5a2f1c" opacity="0.5"/>`);
leaves(340, ["#f6c65a", "#e9a030", "#d9562a", "#ffd982"], () => { const d = Math.pow(rand(), 0.7), y = 592 + d * 213; return [r(-5, W + 5), y, 3 + d * 8.5, r(-0.7, 0.7)]; });

// ---- front trunks ----
FRONT.forEach(([x, w, b, lean], ti) => {
  const e = edges(x, w, b, lean, 7 + ti * 5.3), S = w / 100, id = `t${ti}`;
  push(`<clipPath id="${id}"><path d="${body(e)}"/></clipPath><g clip-path="url(#${id})">`);
  push(`<rect x="${f(x - w * 1.6)}" y="-20" width="${f(w * 3.2)}" height="${b + 20}" fill="#f4ecd8"/>`);
  // turning away from the light: two flat steps with wandering edges
  for (const [u0, c] of [[0.6, "#d3cdbd"], [0.8, "#93a29d"]]) { const p = []; for (let y = -20; y <= b; y += 34) p.push([e.at(y, u0 + 0.13 * (nz(y / 60 + ti, u0 * 30) - 0.5)), y]); push(`<path d="${smoothPath(p)}L${f(x + w * 2)} ${b}V-20Z" fill="${c}"/>`); }
  // warm bounce from the leaves on the shaded edge
  { const p = []; for (let y = -20; y <= b; y += 60) p.push([e.at(y, 0.955), y]); push(`<path d="${smoothPath(p)}" fill="none" stroke="#d99a45" stroke-width="${f(w * 0.05)}" opacity="0.55"/>`); }
  // lenticels wrap around the trunk, so they bow downwards
  let dk = "", soft = "", peel = "";
  const bar = (y, u, v, th) => { const a = e.at(y, u), c = e.at(y, v), sag = (z) => 13 * S * (1 - Math.pow(2 * z - 1, 2)); const ya = y + sag(clamp(u)), yb = y + sag(clamp(v)), m = (a + c) / 2, ym = y + sag(clamp((u + v) / 2)) * 1.12; return `M${f(a)} ${f(ya)}Q${f(m)} ${f(ym - th * 0.4)} ${f(c)} ${f(yb)}Q${f(m)} ${f(ym + th)} ${f(a)} ${f(ya)}Z`; };
  for (let y = -10; y < b - 20; y += r(6, 15) * Math.max(0.6, S)) {
    const q = rand();
    if (q < 0.3) dk += bar(y, r(-0.05, 0.02), r(0.08, 0.3), r(2, 6) * S);
    else if (q < 0.52) dk += bar(y, r(0.68, 0.86), r(0.96, 1.05), r(2, 7) * S);
    else if (q < 0.7) { const u = r(0.1, 0.7); dk += bar(y, u, u + r(0.06, 0.26), r(1.5, 4) * S); }
    else { const u = r(0.05, 0.6); soft += bar(y, u, u + r(0.1, 0.4), r(1, 2.5) * S); }
  }
  // peeling paper: a curl with a warm underside
  for (let k = 0; k < 2 + S * 2; k++) { const y = r(60, b - 140), u = r(0.12, 0.6), a = e.at(y, u), l = r(16, 34) * S; peel += `M${f(a)} ${f(y)}q${f(l * 0.6)} ${f(-l * 0.25)} ${f(l * 1.3)} ${f(l * 0.1)}q${f(-l * 0.3)} ${f(l * 0.5)} ${f(-l * 0.5)} ${f(l * 0.35)}q${f(-l * 0.4)} ${f(-l * 0.1)} ${f(-l * 0.8)} ${f(-l * 0.45)}z`; }
  push(`<path d="${soft}" fill="#a79f8e"/><path d="${peel}" fill="#d9a878"/><path d="${dk}" fill="#1c2326"/>`);
  // branch scars: an eye under a dark brow
  let eye = "", rim = "";
  const scars = w > 100 ? 2 : w > 72 ? 2 : 1;
  for (let k = 0; k < scars; k++) {
    const y = b * (0.16 + (k + r(0.1, 0.7)) / scars * 0.62), u = r(0.28, 0.6), cx = e.at(y, u), q = 17 * S * r(0.8, 1.15);
    // brow: a drooping stroke, heavier in the middle, uneven at the ends
    const a = q * r(1.5, 2.4), c = q * r(1.5, 2.4), g = q * r(0.7, 1.3), h = q * r(0.7, 1.3);
    eye += `M${f(cx - a)} ${f(y + g)}C${f(cx - a * 0.5)} ${f(y + g * 0.6)} ${f(cx - q * 0.7)} ${f(y - q)} ${f(cx)} ${f(y - q)}C${f(cx + q * 0.7)} ${f(y - q)} ${f(cx + c * 0.5)} ${f(y + h * 0.6)} ${f(cx + c)} ${f(y + h)}C${f(cx + c * 0.4)} ${f(y + h * 0.9)} ${f(cx + q * 0.75)} ${f(y + q * 0.5)} ${f(cx + q * 0.15)} ${f(y + q * 0.95)}C${f(cx - q * 0.5)} ${f(y + q * 0.9)} ${f(cx - a * 0.4)} ${f(y + g * 0.9)} ${f(cx - a)} ${f(y + g)}Z`;
    rim += `M${f(cx - q * 0.6)} ${f(y + q * 1.02)}q${f(q * 0.6)} ${f(q * 0.4)} ${f(q * 1.2)} ${f(-q * 0.1)}q${f(-q * 0.5)} ${f(q * 0.7)} ${f(-q * 1.2)} ${f(q * 0.1)}z`;
  }
  push(`<path d="${eye}" fill="#1c2326"/><path d="${rim}" fill="#b5ab98"/>`);
  // rough dark foot in plates
  let foot = "";
  for (let k = 0; k < 46; k++) { const t = Math.pow(rand(), 2.1), y = b + 8 - t * 150 * S, u = r(-0.05, 1.05), a = e.at(y, u), h = r(12, 34) * S * (1.2 - t), q = r(3, 8) * S * (1.3 - t); foot += `M${f(a - q)} ${f(y)}L${f(a - q * 0.4)} ${f(y - h)}L${f(a + q * 0.7)} ${f(y - h * 0.7)}L${f(a + q)} ${f(y + h * 0.2)}Z`; }
  push(`<path d="${foot}" fill="#22282a"/></g>`);
  // leaves drifted against the foot
  leaves(16, ["#f2b53c", "#d9832a", "#e8a02e"], () => [x + r(-0.95, 0.95) * w * 0.9, b + r(-4, 9), r(6, 11), r(-0.8, 0.8)]);
  if (w === 118) bird(e);
});

// ---- the woodpecker, clinging to the lit side with its tail braced ----
function bird(e) {
  const y = 300, x = e.at(y, 0.02);
  push(`<g transform="translate(${f(x + 4)} ${y}) rotate(4) scale(1.3)" stroke-linejoin="round" stroke-linecap="round">
<path d="M-6 44L4 104 -4 107 -14 60Z" fill="#14191c"/>
<path d="M-12 -34C-32 -28 -42 -4 -36 22C-32 44 -18 58 -6 62C4 50 6 20 2 -8Z" fill="#e3c79c"/>
<path d="M-14 -36C-34 -30 -45 -4 -39 20C-34 44 -20 62 -6 72C-10 52 -14 40 -14 20C-15 0 -10 -20 -4 -30Z" fill="#171d21"/>
<path d="M-31 -4q8 4 14 3M-34 8q9 5 18 4M-33 20q9 5 18 4M-29 32q8 5 16 4M-23 44q6 4 11 4" fill="none" stroke="#f4ecd8" stroke-width="3"/>
<path d="M-8 34C-2 36 2 42 2 50L-6 62C-12 54 -13 44 -8 34Z" fill="#d23a22"/>
<path d="M-18 -34C-25 -48 -18 -64 -3 -65C8 -65 14 -58 13 -49C12 -38 0 -28 -10 -27Z" fill="#efe3cb"/>
<path d="M-19 -36C-26 -50 -18 -65 -3 -66C4 -66 9 -63 11 -59C2 -60 -8 -56 -10 -46C-11 -40 -14 -36 -19 -36Z" fill="#d23a22"/>
<path d="M12 -47C4 -47 -2 -42 -6 -34L-12 -28C-6 -26 2 -30 6 -36Z" fill="#171d21"/>
<path d="M11 -58L36 -51 12 -47Z" fill="#3c4348"/><circle cx="4" cy="-54" r="2.6" fill="#14191c"/><circle cx="4.8" cy="-54.8" r="0.8" fill="#fff"/>
<path d="M-2 18q8 -4 12 -10M-2 22q9 -1 14 -3M-2 25q7 3 11 7" fill="none" stroke="#5b5348" stroke-width="2.6"/></g>`);
}

// a few leaves in the air
leaves(26, ["#ffd061", "#f0a92f", "#e2602b"], () => [r(20, 1180), r(40, 560), r(7, 12), r(0, 3.14)]);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.35"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a1206" opacity="0.4">thira-gallery · 164</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
