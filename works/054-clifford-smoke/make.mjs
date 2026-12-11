// 054 — Clifford Smoke
// A Clifford strange attractor iterated six million times; hits are binned on a grid and shaded by log density.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5404;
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

// x' = sin(a y) + c cos(a x),  y' = sin(b x) + d cos(b y)
const a = -1.4, b = 1.6, c = 1.0, d = 0.7;
const GW = 480, GH = 320, CELL = 2.5;
const hist = new Float32Array(GW * GH);
let x = rand() * 0.1, y = rand() * 0.1;
const step = () => { const nx = Math.sin(a * y) + c * Math.cos(a * x), ny = Math.sin(b * x) + d * Math.cos(b * y); x = nx; y = ny; };
// first pass: measure the attractor so it can fill the frame
let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
for (let i = 0; i < 200000; i++) { step(); if (i > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
const sc = Math.min((GW - 30) / (x1 - x0), (GH - 30) / (y1 - y0));
const ox = GW / 2 - ((x0 + x1) / 2) * sc, oy = GH / 2 - ((y0 + y1) / 2) * sc;
for (let i = 0; i < 6_000_000; i++) {
  step();
  const gx = Math.floor(ox + x * sc), gy = Math.floor(oy + y * sc);
  if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) hist[gy * GW + gx]++;
}
// normalise to the 99.5th percentile so the bright filaments reach white
const nz = Array.from(hist).filter((v) => v > 0).sort((p, q) => p - q);
const mx = nz[Math.floor(nz.length * 0.995)];
const cols = ["#08070c", "#1d0f1f", "#3a1328", "#62192c", "#8f2a24", "#bf4a1f", "#e07a2a", "#f2ad4a", "#f9dc8f", "#fff8e6"];
const L = cols.length - 1;
const lv = new Uint8Array(GW * GH);
for (let i = 0; i < hist.length; i++) {
  if (!hist[i]) continue;
  const t = Math.log(1 + hist[i]) / Math.log(1 + mx);
  lv[i] = Math.max(1, Math.min(L, Math.round(Math.pow(Math.min(1, t), 1.1) * L)));
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Clifford Smoke</title>
<defs><radialGradient id="bg" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#1a1018"/><stop offset="1" stop-color="#050407"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<g transform="translate(0 -0.5) scale(${CELL})" fill="none" stroke-width="1.02">`);
for (let k = 1; k <= L; k++) {
  let dd = "";
  for (let yy = 0; yy < GH; yy++) {
    let xx = 0;
    while (xx < GW) {
      if (lv[yy * GW + xx] >= k) {
        let e = xx; while (e < GW && lv[yy * GW + e] >= k) e++;
        dd += `M${xx} ${yy}.5h${e - xx}`; xx = e;
      } else xx++;
    }
  }
  if (dd) out.push(`<path stroke="${cols[k]}" d="${dd}"/>`);
}
out.push(`</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 054</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
