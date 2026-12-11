// 014 — Courtyard of Eight
// An eight-fold star rosette tiling: {8/3}-style stars on a square lattice, cross-shaped gaps,
// cream strapwork with dark edges and a glazed-tile texture. Stars and rosettes are <symbol>s.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1414;
const W = 1200, H = 800, S = 160;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const f = (v) => +v.toFixed(2);

// Star with `n` points, outer radius R, inner radius r, rotated by `rot`
function star(n, R, r, rot = 0) {
  const pts = [];
  for (let k = 0; k < n * 2; k++) {
    const a = rot + (k * Math.PI) / n - Math.PI / 2;
    const rr = k % 2 ? r : R;
    pts.push(`${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)}`);
  }
  return "M" + pts.join("L") + "Z";
}
const R = S / 2;
const big = star(8, R, R * 0.58);
const mid = star(8, R * 0.56, R * 0.4, Math.PI / 8);
const oct = star(4, R * 0.26, R * 0.26 * 0.7071, Math.PI / 4);
// Corner stars point diagonally and just touch the big stars' diagonal tips
const cornerStar = star(4, S * (Math.SQRT1_2 - 0.5), S * 0.06, Math.PI / 4);
const cornerInner = star(4, S * 0.1, S * 0.035, Math.PI / 4);

const C = {
  ground: "#163a7a", groundDeep: "#0e2754", strap: "#f1e6cc", edge: "#0b1530",
  terracotta: "#c4532d", emerald: "#147a5c", ochre: "#e0a32e", white: "#f7f1e3", turq: "#2aa0a8",
};

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Courtyard of Eight</title>
<defs>
  <symbol id="sa" overflow="visible">
    <path d="${big}" fill="${C.terracotta}" stroke="${C.edge}" stroke-width="9" stroke-linejoin="miter"/>
    <path d="${big}" fill="none" stroke="${C.strap}" stroke-width="5"/>
    <path d="${mid}" fill="${C.ochre}" stroke="${C.edge}" stroke-width="2"/>
    <path d="${oct}" fill="${C.emerald}"/>
    <circle r="4" fill="${C.white}"/>
  </symbol>
  <symbol id="sb" overflow="visible">
    <path d="${big}" fill="${C.emerald}" stroke="${C.edge}" stroke-width="9" stroke-linejoin="miter"/>
    <path d="${big}" fill="none" stroke="${C.strap}" stroke-width="5"/>
    <path d="${mid}" fill="${C.white}" stroke="${C.edge}" stroke-width="2"/>
    <path d="${oct}" fill="${C.terracotta}"/>
    <circle r="4" fill="${C.edge}"/>
  </symbol>
  <symbol id="cx" overflow="visible">
    <path d="${cornerStar}" fill="${C.turq}" stroke="${C.edge}" stroke-width="9" stroke-linejoin="miter"/>
    <path d="${cornerStar}" fill="none" stroke="${C.strap}" stroke-width="5"/>
    <path d="${cornerInner}" fill="${C.ochre}"/>
    <circle r="3.5" fill="${C.edge}"/>
  </symbol>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.7">
    <stop offset="0" stop-color="${C.ground}"/>
    <stop offset="1" stop-color="${C.groundDeep}"/>
  </radialGradient>
  <filter id="glaze" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="3" seed="14" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.38"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="pit" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0.05  0 0 0 0.14 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#pool)"/>`);

// Gap motifs at lattice corners first, then stars on top
const uses = [];
// Lattice centred on the canvas: stars at (600 + i·S, 400 + j·S), corner stars half a step off
for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) uses.push(`<use href="#cx" x="${W / 2 + (i + 0.5) * S}" y="${H / 2 + (j + 0.5) * S}"/>`);
for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) {
  const id = (i + j + 8) % 2 ? "sb" : "sa";
  uses.push(`<use href="#${id}" x="${W / 2 + i * S}" y="${H / 2 + j * S}"/>`);
}
out.push(uses.join("\n"));

out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#glaze)" opacity="0.10"/>`);
out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#pit)"/>`);
out.push(`<rect x="${W - 150}" y="${H - 36}" width="138" height="26" rx="3" fill="${C.groundDeep}" opacity="0.9"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${C.strap}" opacity="0.4">thira-gallery · 014</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
