// 099 — Outrun Horizon
// Synthwave: a striped sunset sun, wireframe mountains and a neon perspective grid running to
// the vanishing point, with a bloom pass over every glowing line. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9909;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const rr = (a, b) => a + rand() * (b - a);
const W = 1200, H = 800, HZ = 480, VX = 600;
const SUN = { x: 600, y: 330, r: 200 };

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Outrun Horizon</title>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#090322"/><stop offset="0.55" stop-color="#2b0b4f"/><stop offset="0.85" stop-color="#7a1a74"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient>
<linearGradient id="sun" x1="0" y1="${SUN.y - SUN.r}" x2="0" y2="${SUN.y + SUN.r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff38a"/><stop offset="0.45" stop-color="#ffb347"/><stop offset="0.8" stop-color="#ff4f8b"/><stop offset="1" stop-color="#d4148e"/></linearGradient>
<radialGradient id="halo" cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r * 2}" gradientUnits="userSpaceOnUse"><stop offset="0.45" stop-color="#ff5fa2" stop-opacity="0.45"/><stop offset="1" stop-color="#ff5fa2" stop-opacity="0"/></radialGradient>
<linearGradient id="floor" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a0640"/><stop offset="1" stop-color="#07021a"/></linearGradient>
<radialGradient id="refl" cx="${VX}" cy="${HZ}" r="420" gradientTransform="matrix(1 0 0 0.45 0 ${HZ * 0.55})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff6aa8" stop-opacity="0.55"/><stop offset="1" stop-color="#ff6aa8" stop-opacity="0"/></radialGradient>
<mask id="stripes" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${Array.from({ length: 9 }, (_, k) => { const y = SUN.y + 10 + k * k * 2.6 + k * 12; const h = 2 + k * 1.6; return `<rect x="0" y="${y.toFixed(1)}" width="${W}" height="${h.toFixed(1)}" fill="#000"/>`; }).join("")}</mask>
<filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="haze"><feGaussianBlur stdDeviation="8"/></filter>
<clipPath id="ground"><rect y="${HZ}" width="${W}" height="${H - HZ}"/></clipPath>
<pattern id="scan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" opacity="0.18"/></pattern>
</defs>
<rect width="${W}" height="${HZ}" fill="url(#sky)"/>`);
// stars
let st = "";
for (let i = 0; i < 160; i++) { const x = rr(0, W), y = Math.pow(rand(), 1.6) * (HZ - 120); st += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr(0.4, 1.5).toFixed(1)}"/>`; }
out.push(`<g fill="#fff" opacity="0.8">${st}</g>`);
out.push(`<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r * 2}" fill="url(#halo)"/>`);
out.push(`<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#sun)" mask="url(#stripes)"/>`);

// wireframe mountains: ridge points + triangulation to a base row
function mountains(x0, x1, peak, seedShift, col, fill) {
  const n = 16;
  const ridge = [], mid = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = x0 + (x1 - x0) * t;
    const env = Math.sin(Math.PI * t);
    const h = peak * Math.pow(env, 0.9) * (0.65 + 0.35 * Math.abs(Math.sin(k * 1.9 + seedShift))) + rr(-8, 8) * env;
    ridge.push([x, HZ - Math.max(0, h)]);
    mid.push([x + rr(-6, 6), HZ - Math.max(0, h) * rr(0.35, 0.55)]);
  }
  let d = "";
  for (let k = 0; k < n; k++) {
    const [a, b, c, e] = [ridge[k], ridge[k + 1], mid[k], mid[k + 1]];
    d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${c[0].toFixed(1)} ${c[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
    d += `M${c[0].toFixed(1)} ${c[1].toFixed(1)}L${(x0 + (x1 - x0) * (k + 0.5) / n).toFixed(1)} ${HZ}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }
  const outline = "M" + [[x0, HZ], ...ridge, [x1, HZ]].map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + "Z";
  return `<path d="${outline}" fill="${fill}"/><g filter="url(#glow)" fill="none" stroke="${col}" stroke-linejoin="round"><path d="${d}" stroke-width="1" opacity="0.7"/><path d="${outline}" stroke-width="2"/></g>`;
}
out.push(mountains(-60, 420, 170, 1, "#22d3ff", "#120634"));
out.push(mountains(760, 1260, 200, 4, "#22d3ff", "#120634"));
out.push(mountains(120, 520, 90, 7, "#c43cff", "#1a0740"));
out.push(mountains(820, 1140, 110, 2, "#c43cff", "#1a0740"));

// floor + grid
out.push(`<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floor)"/><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#refl)"/>`);
let grid = "";
for (let k = -26; k <= 26; k++) {
  const xb = VX + k * 120;
  grid += `M${VX + k * 6} ${HZ}L${xb} ${H + 20}`;
}
// horizontal lines: perspective spacing  y = HZ + f / z
for (let z = 5; z < 34; z++) {
  const y = HZ + 1700 / z;
  if (y > H) continue;
  grid += `M0 ${y.toFixed(1)}H${W}`;
}
out.push(`<g clip-path="url(#ground)" filter="url(#glow)"><path d="${grid}" stroke="#ff3dd2" stroke-width="2" fill="none"/></g>`);
out.push(`<defs><linearGradient id="fade" x1="0" y1="${HZ}" x2="0" y2="${HZ + 90}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a0a4e"/><stop offset="1" stop-color="#3a0a4e" stop-opacity="0"/></linearGradient></defs><rect y="${HZ}" width="${W}" height="90" fill="url(#fade)"/>`);
// horizon haze
out.push(`<rect x="0" y="${HZ - 10}" width="${W}" height="22" fill="#ff7bd0" opacity="0.55" filter="url(#haze)"/><path d="M0 ${HZ}H${W}" stroke="#ffd6f2" stroke-width="2" filter="url(#glow)"/>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#scan)"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#fff" opacity="0.4">thira-gallery · 099</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
