// 053 — CMY Sunrise
// Halftone separation: a sunrise over waves is split into cyan, magenta and yellow, each printed as a dot screen at its own angle.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5303;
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
const f = (n) => Math.round(n * 10) / 10;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// The source image, as ink amounts (c, m, y) in 0..1
const SX = 600, SY = 330, SR = 170;
const phase = [rand() * 6, rand() * 6, rand() * 6];
function wave(x, k) { return 470 + k * 78 + Math.sin(x / (120 + k * 25) + phase[k % 3] + k) * (22 + k * 4) + Math.sin(x / 47 + k * 2) * 6; }
function ink(x, y) {
  // sky: violet at the top, coral in the middle, gold at the horizon
  const t = clamp(y / 470);
  const lerp3 = (p, q, r) => (t < 0.55 ? p + (q - p) * (t / 0.55) : q + (r - q) * ((t - 0.55) / 0.45));
  let c = lerp3(0.62, 0.08, 0.0), m = lerp3(0.55, 0.62, 0.22), yy = lerp3(0.05, 0.5, 0.78);
  // sun disk: pale, lighter than the sky around it, with a warm halo
  const d = Math.hypot(x - SX, y - SY);
  const disk = 1 - smooth(SR - 3, SR + 3, d), glow = Math.exp(-(((d - SR) / 90) ** 2)) * (d > SR ? 1 : 0);
  m = m * (1 - disk) + 0.06 * disk - glow * 0.15;
  yy = yy * (1 - disk) + 0.55 * disk + glow * 0.25;
  c = c * (1 - disk) * (1 - glow * 0.7);
  // waves: bands get deeper (more cyan) toward the bottom
  for (let k = 0; k < 5; k++) {
    if (y > wave(x, k)) {
      const t = k / 4;
      c = 0.35 + 0.55 * t; m = 0.12 + 0.4 * t - 0.1 * (k % 2); yy = 0.25 * (1 - t);
      const crest = 1 - smooth(0, 16, y - wave(x, k));
      c *= 1 - crest * 0.85; m *= 1 - crest * 0.8; yy *= 1 - crest * 0.6;
    }
  }
  return [clamp(c), clamp(m), clamp(yy)];
}

// Each ink: rotate the dot lattice by its screen angle; dot area follows the ink amount
const S = 15;
const screens = [
  { name: "c", col: "#00a3d7", ang: 15, idx: 0 },
  { name: "m", col: "#ec1c7a", ang: 75, idx: 1 },
  { name: "y", col: "#ffd400", ang: 0, idx: 2 },
];
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>CMY Sunrise</title>
<rect width="${W}" height="${H}" fill="#f6f1e4"/>`);
const LEVELS = 12;
for (const sc of screens) {
  const a = (sc.ang * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const bins = Array.from({ length: LEVELS + 1 }, () => []);
  const R = Math.hypot(W, H) / 2 + S;
  for (let v = -R; v <= R; v += S) for (let u = -R; u <= R; u += S) {
    const x = W / 2 + u * ca - v * sa, y = H / 2 + u * sa + v * ca;
    if (x < -S || y < -S || x > W + S || y > H + S) continue;
    const amt = ink(x, y)[sc.idx];
    const lv = Math.round(Math.sqrt(amt) * LEVELS);
    if (lv > 0) bins[lv].push(`M${f(x)} ${f(y)}h0`);
  }
  out.push(`<g stroke="${sc.col}" stroke-linecap="round" fill="none" style="mix-blend-mode:multiply">`);
  bins.forEach((b, lv) => { if (b.length) out.push(`<path stroke-width="${f((lv / LEVELS) * S * 1.12)}" d="${b.join("")}"/>`); });
  out.push(`</g>`);
}
// paper grain edge
out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#f6f1e4" stroke-width="40"/>
<rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="#2b2a33" stroke-width="1" opacity="0.25"/>
<text x="${W - 22}" y="${H - 6}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2b2a33" opacity="0.4">thira-gallery · 053</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
