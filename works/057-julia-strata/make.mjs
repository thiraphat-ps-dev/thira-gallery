// 057 — Julia Strata
// Escape-time Julia set for c = −0.7269 + 0.1889i. The smooth iteration count is cut into ping-pong colour bands like rock strata.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5707;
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

const CR = -0.7269, CI = 0.1889;
const GW = 600, GH = 400, CELL = 2;
const SPAN = 3.1; // width of the complex window
const rot = 0.35 + rand() * 0.1; // tilt the set a little
const MAXI = 400, EDGE = 48;
const ramp = ["#140c2b", "#25164d", "#3d2370", "#61308a", "#8e3f8e", "#bd5482", "#e0756f", "#f3a06a", "#fbcf8a", "#fff0c4"];
// ping-pong ramp so bands rise and fall instead of snapping
const pal = [...ramp, ...ramp.slice(1, -1).reverse()];
const lv = new Int16Array(GW * GH);
for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
  const u = ((gx + 0.5) / GW - 0.5) * SPAN, v = ((gy + 0.5) / GH - 0.5) * SPAN * (GH / GW);
  let x = u * Math.cos(rot) - v * Math.sin(rot), y = u * Math.sin(rot) + v * Math.cos(rot);
  let i = 0, m2 = 0;
  for (; i < MAXI; i++) {
    const xx = x * x, yy = y * y;
    m2 = xx + yy;
    if (m2 > 256) break;
    y = 2 * x * y + CI; x = xx - yy + CR;
  }
  if (i >= EDGE) { lv[gy * GW + gx] = -1; continue; } // the set and its lacy rim read as one silhouette
  const mu = i + 1 - Math.log(Math.log(Math.sqrt(m2))) / Math.LN2;
  const t = Math.min(1, Math.log(Math.max(1, mu)) / Math.log(EDGE)); // 0 far out .. 1 at the rim
  lv[gy * GW + gx] = Math.min(Math.floor(Math.pow(t, 0.9) * 17), 16) % pal.length;
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Julia Strata</title>
<rect width="${W}" height="${H}" fill="${pal[0]}"/>
<g transform="scale(${CELL})" fill="none" stroke-width="1.04">`);
const byCol = new Map();
for (let y = 0; y < GH; y++) {
  let x = 0;
  while (x < GW) {
    const k = lv[y * GW + x];
    let e = x; while (e < GW && lv[y * GW + e] === k) e++;
    const col = k < 0 ? "#120a24" : pal[k];
    if (col !== pal[0]) {
      if (!byCol.has(col)) byCol.set(col, []);
      byCol.get(col).push(`M${x} ${y}.5h${e - x}`);
    }
    x = e;
  }
}
for (const [col, ds] of byCol) out.push(`<path stroke="${col}" d="${ds.join("")}"/>`);
out.push(`</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 057</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
