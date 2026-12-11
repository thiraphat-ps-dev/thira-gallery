// 019 — The Staircase That Closes
// Impossible isometric figures: chains of cubes that step +x, +y, +z and land back where they
// began on screen. Cubes are painted back to front, then the first cubes are re-drawn, clipped
// to the last cube's outline, so the loop closes the impossible way.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1919;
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
const C30 = Math.cos(Math.PI / 6);
const f = (v) => v.toFixed(1);

function hsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const c = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [0, 8, 4].map((n) => c(n).toString(16).padStart(2, "0")).join("");
}

let clipN = 0;
const defs = [];
// One impossible triangle of n cubes per arm, cube size s, origin (ox, oy), hues h0 → h1
function triangle(ox, oy, n, s, h0, h1) {
  const P = (x, y, z) => [ox + (x - y) * C30 * s, oy + (x + y) * 0.5 * s - z * s];
  const pts = (arr) => "M" + arr.map((p) => P(...p)).map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
  const cubes = [];
  for (let i = 0; i < n; i++) cubes.push([i, 0, 0]);
  for (let j = 1; j < n; j++) cubes.push([n - 1, j, 0]);
  for (let k = 1; k < n - 1; k++) cubes.push([n - 1, n - 1, k]);
  const total = cubes.length;
  const draw = (c, idx) => {
    const [x, y, z] = c;
    const h = h0 + ((h1 - h0) * idx) / (total - 1);
    const top = pts([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]]);
    const right = pts([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]]);
    const left = pts([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]]);
    return `<path d="${top}" fill="${hsl(h, 0.62, 0.8)}"/><path d="${right}" fill="${hsl(h, 0.58, 0.55)}"/><path d="${left}" fill="${hsl(h, 0.55, 0.33)}"/>` +
      `<path d="${top}${right}${left}" fill="none" stroke="#1d1a22" stroke-width="${(s / 28).toFixed(2)}" stroke-linejoin="round"/>`;
  };
  const order = cubes.map((c, i) => [c, i]).sort((a, b) => a[0][0] + a[0][1] + a[0][2] - (b[0][0] + b[0][1] + b[0][2]));
  let g = order.map(([c, i]) => draw(c, i)).join("");
  // Outline of the last cube on screen: a hexagon around its centre
  const [lx, ly, lz] = cubes[total - 1];
  const hex = pts([[lx, ly, lz + 1], [lx + 1, ly, lz + 1], [lx + 1, ly, lz], [lx + 1, ly + 1, lz], [lx, ly + 1, lz], [lx, ly + 1, lz + 1]]);
  const id = `k${clipN++}`;
  // grown slightly about its centre so the last cube's own outline stroke is covered too
  const [cx, cy] = P(lx + 0.5, ly + 0.5, lz + 0.5), g1 = 1 + s / 600;
  defs.push(`<clipPath id="${id}"><path d="${hex}" transform="translate(${f(cx)} ${f(cy)}) scale(${g1.toFixed(3)}) translate(${f(-cx)} ${f(-cy)})"/></clipPath>`);
  g += `<g clip-path="url(#${id})">${draw(cubes[0], 0)}${draw(cubes[1], 1)}</g>`;
  return g;
}

// Isometric lattice for the ground
let lattice = "";
for (let k = -30; k < 40; k++) {
  const x0 = k * 46;
  lattice += `M${f(x0)} 0L${f(x0 + H / Math.tan(Math.PI / 6))} ${H}M${f(x0)} 0L${f(x0 - H / Math.tan(Math.PI / 6))} ${H}`;
}

const figs = [
  triangle(470, 150, 8, 44, 340, 430),
  triangle(890, 470, 5, 30, 170, 230),
  triangle(160, 520, 4, 24, 40, 70),
];

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Staircase That Closes</title>
<defs>
${defs.join("\n")}
  <radialGradient id="bg" cx="0.45" cy="0.45" r="0.8">
    <stop offset="0" stop-color="#f4f0e8"/>
    <stop offset="1" stop-color="#dcd5c8"/>
  </radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<path d="${lattice}" stroke="#8c8376" stroke-width="0.6" opacity="0.28"/>`);
out.push(figs.join("\n"));
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1d1a22" opacity="0.4">thira-gallery · 019</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
