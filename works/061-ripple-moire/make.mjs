// 061 — Ripple Moiré
// Two-source wave interference drawn the analogue way: each source prints its wave crests as rings in one risograph ink,
// and where crests overlap the multiply blend reveals the hyperbolic nodal lines.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6111;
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

const M = 44; // print margin
const sources = [
  { x: 500 + r(-20, 20), y: 380 + r(-20, 20), col: "#ff48b0", lambda: 21 },
  { x: 700 + r(-20, 20), y: 420 + r(-20, 20), col: "#0078bf", lambda: 21 },
];
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Ripple Moiré</title>
<defs>
  <clipPath id="sheet"><rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}"/></clipPath>
  <filter id="riso"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.2 1"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#f4eee2"/>
<g clip-path="url(#sheet)">
<circle cx="600" cy="400" r="300" fill="#ffd400" opacity="0.85"/>`);
for (const s of sources) {
  const maxR = Math.max(...[[M, M], [W - M, M], [M, H - M], [W - M, H - M]].map(([x, y]) => Math.hypot(x - s.x, y - s.y)));
  // crest width thins with distance, like an amplitude falling off as 1/sqrt(r)
  out.push(`<g fill="none" stroke="${s.col}" style="mix-blend-mode:multiply" opacity="0.92">`);
  let k = 0;
  for (let rad = s.lambda / 2; rad < maxR; rad += s.lambda, k++) {
    const w = s.lambda * (0.5 - 0.22 * Math.min(1, rad / 900));
    out.push(`<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(rad)}" stroke-width="${f(w)}"/>`);
  }
  out.push(`</g>`);
}
out.push(`</g>
<rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}" fill="none" stroke="#2b2a33" stroke-width="0.8" opacity="0.35"/>
<g font-family="Menlo, monospace" font-size="10" fill="#2b2a33" opacity="0.5">
  <text x="${M}" y="${H - 20}">two sources · λ = 21 · pink / blue over yellow</text>
</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2b2a33" opacity="0.4">thira-gallery · 061</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
