// 018 — Indigo Unfolding
// A radial Miura fold: pleats fan out from one point and zigzag ring by ring, like an opened
// paper lampshade. Every facet is a 3D quad shaded with plain Lambert light on indigo paper.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1818;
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

// Pleats run out from a centre (height alternates spoke by spoke); every ring shifts its spokes
// sideways, alternating ring by ring, so each pleat zigzags.
const CX = 560 + rand() * 60, CY = 400, N = 56, TW = rand() * 0.3;
const rings = [];
for (let r = 14; r < 820; r *= 1.11) rings.push(r);
const NJ = rings.length - 1;
function vert(i, j) {
  const r = rings[j];
  const open = Math.min(1, r / 260); // pleats deepen away from the centre
  const th = (2 * Math.PI * i) / N + (j % 2 ? 1 : -1) * (Math.PI / N) * 0.55 * open + TW;
  const z = (i % 2 ? 1 : 0) * r * 0.16 * open;
  return [CX + Math.cos(th) * r, CY + Math.sin(th) * r, z];
}
const V = [];
for (let j = 0; j <= NJ; j++) { V[j] = []; for (let i = 0; i <= N; i++) V[j][i] = vert(i % N, j); }

const light = (() => { const l = [-0.55, -0.75, 0.42]; const n = Math.hypot(...l); return l.map((v) => v / n); })();
const lo = [18, 30, 68], hi = [238, 242, 249];
const shades = 28;
const buckets = Array.from({ length: shades }, () => []);
const f = (v) => v.toFixed(1);
for (let j = 0; j < NJ; j++) for (let i = 0; i < N; i++) {
  const p = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]];
  if (!p.some((q) => q[0] > -40 && q[0] < W + 40 && q[1] > -40 && q[1] < H + 40)) continue;
  // normal from the diagonals; facets are nearly planar
  const d1 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
  const d2 = [p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2]];
  let n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
  const m = Math.hypot(...n); n = n.map((v) => v / m);
  if (n[2] < 0) n = n.map((v) => -v);
  const lam = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
  const v = Math.min(1, 0.16 + 0.9 * Math.pow(lam, 1.2));
  const q = Math.min(shades - 1, Math.floor(v * shades));
  // straight top-down view: depth reads only through shading
  buckets[q].push(`M${p.map((a) => `${f(a[0])} ${f(a[1])}`).join("L")}Z`);
}
const shade = (q) => {
  const t = (q + 0.5) / shades;
  return "#" + lo.map((c, k) => Math.round(c + (hi[k] - c) * t).toString(16).padStart(2, "0")).join("");
};

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Indigo Unfolding</title>
<defs>
  <filter id="fibre" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.02 0.9" numOctaves="2" seed="18" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 -0.2"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <radialGradient id="vig" cx="${f(CX)}" cy="${CY}" r="760" gradientUnits="userSpaceOnUse">
    <stop offset="0.5" stop-color="#0d1530" stop-opacity="0"/>
    <stop offset="1" stop-color="#0d1530" stop-opacity="0.45"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="${shade(14)}"/>`);
buckets.forEach((ds, q) => { if (ds.length) out.push(`<path fill="${shade(q)}" stroke="${shade(q)}" stroke-width="0.7" stroke-linejoin="round" d="${ds.join("")}"/>`); });
out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#fibre)" opacity="0.12"/>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#e2e9f4" opacity="0.4">thira-gallery · 018</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
