// 051 — Turing Tide
// Gray–Scott reaction–diffusion. The kill rate drifts left to right, so spots split into worms and worms into coral.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5101;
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

// Simulation grid: 300×200 cells, drawn at 4 px each
const GW = 300, GH = 200, CELL = 4, N = GW * GH;
let A = new Float32Array(N).fill(1), B = new Float32Array(N);
let A2 = new Float32Array(N), B2 = new Float32Array(N);
for (let s = 0; s < 110; s++) {
  const cx = Math.floor(rand() * GW), cy = Math.floor(rand() * GH), rr = 2 + Math.floor(rand() * 3);
  for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
    const i = ((cy + y + GH) % GH) * GW + ((cx + x + GW) % GW);
    B[i] = 1; A[i] = 0.5;
  }
}
// feed / kill per column: mitosis spots on the left, labyrinth coral on the right
const F = new Float32Array(GW), K = new Float32Array(GW);
for (let x = 0; x < GW; x++) {
  const t = x / (GW - 1);
  F[x] = 0.0300 + t * 0.0250;
  K[x] = 0.0620 + t * 0.0010 - Math.sin(t * Math.PI) * 0.0015;
}
const DA = 1.0, DB = 0.5;
for (let it = 0; it < 9000; it++) {
  for (let y = 0; y < GH; y++) {
    const yu = ((y - 1 + GH) % GH) * GW, yc = y * GW, yd = ((y + 1) % GH) * GW;
    for (let x = 0; x < GW; x++) {
      const xl = x > 0 ? x - 1 : 1, xr = x < GW - 1 ? x + 1 : GW - 2, i = yc + x;
      const a = A[i], b = B[i];
      const la = 0.2 * (A[yc + xl] + A[yc + xr] + A[yu + x] + A[yd + x]) + 0.05 * (A[yu + xl] + A[yu + xr] + A[yd + xl] + A[yd + xr]) - a;
      const lb = 0.2 * (B[yc + xl] + B[yc + xr] + B[yu + x] + B[yd + x]) + 0.05 * (B[yu + xl] + B[yu + xr] + B[yd + xl] + B[yd + xr]) - b;
      const abb = a * b * b;
      A2[i] = a + DA * la - abb + F[x] * (1 - a);
      B2[i] = b + DB * lb + abb - (K[x] + F[x]) * b;
    }
  }
  let t = A; A = A2; A2 = t; t = B; B = B2; B2 = t;
}

// Quantise B into levels and draw each level as merged horizontal runs (layered, so no seams)
const cols = ["#0b1722", "#123044", "#1b5163", "#2f7a7c", "#69a98f", "#c9dcb0", "#fbf3da"];
const cuts = [0, 0.08, 0.15, 0.21, 0.27, 0.32, 0.36];
const lv = new Uint8Array(N);
for (let i = 0; i < N; i++) { let k = 0; while (k + 1 < cuts.length && B[i] >= cuts[k + 1]) k++; lv[i] = k; }

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Turing Tide</title>
<rect width="${W}" height="${H}" fill="${cols[0]}"/>
<g transform="scale(${CELL})" fill="none" stroke-width="1.02">`);
for (let k = 1; k < cols.length; k++) {
  let d = "";
  for (let y = 0; y < GH; y++) {
    let x = 0;
    while (x < GW) {
      if (lv[y * GW + x] >= k) {
        let e = x; while (e < GW && lv[y * GW + e] >= k) e++;
        d += `M${x} ${y}.5h${e - x}`; x = e;
      } else x++;
    }
  }
  out.push(`<path stroke="${cols[k]}" d="${d}"/>`);
}
out.push(`</g>
<rect width="${W}" height="${H}" fill="url(#v)"/>
<defs><radialGradient id="v" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient></defs>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 051</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
