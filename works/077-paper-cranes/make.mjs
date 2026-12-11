// 077 — Paper Cranes
// Folded-paper facets: each crane is a handful of flat triangles, every face shaded by its
// angle to a single light, some cut from patterned paper. The flock's size, colour, heading
// and wing-beat phase come from the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7707;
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

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) => "#" + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, "0")).join("");

const PAPERS = ["#d9452b", "#25467a", "#e2a93b", "#2d8a83", "#e47b9a", "#f1e6d0", "#7d4a8c"];
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Paper Cranes</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6efe2"/><stop offset="1" stop-color="#f1d9c4"/></linearGradient>
  <pattern id="p0" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#f4ead6"/><circle cx="8" cy="8" r="3" fill="#d9452b"/></pattern>
  <pattern id="p1" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#25467a"/><path d="M0 12 A12 12 0 0 1 24 12 M4 12 A8 8 0 0 1 20 12 M8 12 A4 4 0 0 1 16 12" fill="none" stroke="#f1e6d0" stroke-width="1.4"/></pattern>
  <pattern id="p2" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#e47b9a"/><rect width="7" height="7" fill="#f2b3c4"/></pattern>
  <filter id="fibre"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.4" numOctaves="3" seed="9"/>
    <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0.13 0"/></filter>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="880" cy="300" r="150" fill="#e0553a" opacity="0.9"/>
<path d="M0 650 L120 600 L230 625 L380 560 L520 610 L640 580 L760 620 L900 570 L1050 615 L1200 590 V800 H0 Z" fill="#c9b8b5" opacity="0.7"/>
<path d="M0 700 L160 660 L300 690 L470 650 L620 690 L800 660 L980 700 L1200 670 V800 H0 Z" fill="#a8a0b0" opacity="0.8"/>
<rect width="${W}" height="${H}" filter="url(#fibre)"/>`);

// Light comes from upper left; facet brightness = 0.65 + 0.5 * dot(normal-ish, light)
const L = [-0.6, -0.8];
function facetShade(pts) {
  // use the facet's 2D orientation (longest edge direction) as a stand-in for its normal
  const [a, b, c] = pts;
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - a[0], vy = c[1] - a[1];
  const cross = ux * vy - uy * vx; // sign flips for faces turned away
  const nx = -(uy + vy), ny = ux + vx, len = Math.hypot(nx, ny) || 1;
  const d = (nx * L[0] + ny * L[1]) / len;
  return 0.9 + 0.28 * d * Math.sign(cross || 1);
}

function crane(cx, cy, s, rot, colorIdx, flap, flip) {
  const base = PAPERS[colorIdx];
  const pat = rand() < 0.3 ? `url(#p${Math.floor(rand() * 3)})` : null;
  // wing tip height: -1 = fully up, +1 = down stroke
  const tipY = -150 + flap * 120, farTipY = -125 + flap * 100;
  const faces = [
    { p: [[-16, -2], [30, -6], [26, farTipY]], k: 0.62 },           // far wing, in shadow
    { p: [[-34, 0], [-92, -54], [-14, 6]], k: 0.9 },                                 // tail upper
    { p: [[-34, 0], [-14, 6], [-92, -54]], k: 0.7, skip: true },
    { p: [[-34, 0], [0, -14], [42, 0]], k: 1.15 },                                   // back
    { p: [[-34, 0], [42, 0], [0, 16]], k: 0.8 },                                     // belly
    { p: [[28, -4], [40, 4], [86, -58]], k: 1.0 },                                   // neck
    { p: [[86, -58], [104, -52], [88, -48]], k: 0.85 },                              // head
    { p: [[-22, -8], [6, -9], [-40, tipY]], k: 1.2, pat: true },                      // near wing, front face
    { p: [[6, -9], [30, -6], [-40, tipY]], k: 0.95, pat: true },                     // near wing, crease
  ];
  const g = [`<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)}) scale(${flip ? -s : s} ${s})">`];
  // soft shadow for depth
  g.push(`<path d="M-34 0 L0 -14 L42 0 L0 16Z M-22 -8 L30 -6 L-40 ${tipY}Z" fill="#5a4040" opacity="0.18" filter="url(#sh)" transform="translate(14 26)"/>`);
  for (const fc of faces) {
    if (fc.skip) continue;
    const k = fc.k * facetShade(fc.p);
    const d = `M${fc.p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L")}Z`;
    const fill = fc.pat && pat ? pat : shade(base, k);
    g.push(`<path d="${d}" fill="${fill}" stroke="${shade(base, 0.7)}" stroke-width="0.8" stroke-linejoin="round"/>`);
    if (fc.pat && pat) g.push(`<path d="${d}" fill="#000" opacity="${f(Math.max(0, 1 - k) * 0.6)}"/>`);
  }
  g.push(`</g>`);
  return g.join("");
}

// A loose V-formation heading up-right plus a few stragglers
const cranes = [];
const lead = { x: 820, y: 300 };
for (let i = 0; i < 11; i++) {
  const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2);
  const x = lead.x - rank * r(105, 125), y = lead.y + (side > 0 ? rank * r(64, 74) : -rank * r(30, 38));
  cranes.push({ x, y, s: 0.95 - rank * 0.04 + r(-0.05, 0.05) });
}
for (let i = 0; i < 3; i++) cranes.push({ x: r(120, 1150), y: r(70, 120), s: r(0.4, 0.55) });
cranes.push({ x: 1020, y: 560, s: 1.5 }); // a big one passing close in the foreground
cranes.sort((a, b) => a.s - b.s);
for (const c of cranes) out.push(crane(c.x, c.y, c.s, r(-22, -6), Math.floor(rand() * PAPERS.length), r(-0.4, 0.6), false));

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#3a2e2e" opacity="0.4">thira-gallery · 077</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${cranes.length} cranes)`);
