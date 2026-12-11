// 079 — Tea for Three
// Pen-and-ink: every outline is a jittered, double-struck line like a nib sketch, and shadows
// are built from clipped hatching and cross-hatching. A teapot and three cups breathe long
// curls of steam; the jitter and steam paths come from the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7909;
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

const INK = "#2a2420", PAPER = "#f5efe3";
const out = [];
const defs = [];
let clipN = 0;

// polyline through points with jitter, as a smooth path
function sketch(pts, closed = false, j = 1.2) {
  const p = pts.map(([x, y]) => [x + r(-j, j), y + r(-j, j)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i];
    d += `Q${f(x0)} ${f(y0)} ${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}`;
  }
  const last = closed ? p[0] : p[p.length - 1];
  d += `T${f(last[0])} ${f(last[1])}`;
  return d;
}
const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40) => {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return pts;
};
// stroke twice for the nib look
function ink(pts, closed = false, w = 2) {
  out.push(`<path d="${sketch(pts, closed)}" stroke-width="${w}"/>`);
  out.push(`<path d="${sketch(pts, closed, 1.8)}" stroke-width="${f(w * 0.5)}" opacity="0.7"/>`);
}
// hatch inside a closed region; angle in degrees, spacing in px
function hatch(regionD, angle, gap, w = 1.1, x0, y0, x1, y1) {
  if (x0 === undefined) {
    const n = regionD.match(/-?\d+(\.\d+)?/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    x0 = Math.min(...xs); x1 = Math.max(...xs); y0 = Math.min(...ys); y1 = Math.max(...ys);
  }
  const id = `h${clipN++}`;
  defs.push(`<clipPath id="${id}"><path d="${regionD}"/></clipPath>`);
  const lines = [];
  const a = (angle * Math.PI) / 180, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  for (let s = -R; s < R; s += gap) {
    const px = cx + Math.cos(a + Math.PI / 2) * s, py = cy + Math.sin(a + Math.PI / 2) * s;
    lines.push(`M${f(px - Math.cos(a) * R + r(-3, 3))} ${f(py - Math.sin(a) * R)}L${f(px + Math.cos(a) * R)} ${f(py + Math.sin(a) * R + r(-3, 3))}`);
  }
  out.push(`<path clip-path="url(#${id})" d="${lines.join("")}" stroke-width="${w}"/>`);
}
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;

// Table edge and a long cast-shadow band
ink([[0, 520], [W, 505]], false, 2.4);
hatch(`M0 750 L${W} 742 L${W} ${H} L0 ${H}Z`, 20, 8, 0.9);

// Teapot
const TX = 360, TY = 520;
const body = ell(TX, TY - 120, 150, 120, 0, Math.PI * 2, 60);
const bodyClip = poly(body);
out.push(`<path d="${bodyClip}" fill="${PAPER}" stroke="none"/>`);
ink(body, true, 2.6);
{
  const cres = bodyClip;
  const id = `h${clipN++}`;
  defs.push(`<clipPath id="${id}"><path d="${cres}"/></clipPath>`);
  out.push(`<g clip-path="url(#${id})">`);
  hatch(poly(ell(TX + 120, TY - 90, 140, 150)), 35, 6, 1.2, TX - 160, TY - 260, TX + 160, TY);
  hatch(poly(ell(TX + 160, TY - 60, 110, 120)), -35, 6, 1, TX - 160, TY - 260, TX + 160, TY);
  out.push(`</g>`);
}
// lid and knob
ink(ell(TX, TY - 232, 70, 16), true, 2.2);
ink([[TX - 66, TY - 236], [TX - 50, TY - 262], [TX, TY - 270], [TX + 50, TY - 262], [TX + 66, TY - 236]], false, 2.2);
ink(ell(TX, TY - 282, 16, 13), true, 2.2);
// spout
ink([[TX - 140, TY - 140], [TX - 190, TY - 150], [TX - 230, TY - 200], [TX - 260, TY - 250], [TX - 280, TY - 262]], false, 2.4);
ink([[TX - 130, TY - 80], [TX - 200, TY - 110], [TX - 245, TY - 180], [TX - 268, TY - 238], [TX - 290, TY - 250]], false, 2.4);
ink(ell(TX - 286, TY - 256, 10, 6), true, 2);
hatch(`M${TX - 140} ${TY - 140}L${TX - 250} ${TY - 230}L${TX - 268} ${TY - 238}L${TX - 200} ${TY - 110}L${TX - 130} ${TY - 80}Z`, 60, 6, 1);
// handle
ink([[TX + 140, TY - 180], [TX + 210, TY - 200], [TX + 240, TY - 140], [TX + 220, TY - 70], [TX + 130, TY - 50]], false, 2.6);
ink([[TX + 146, TY - 160], [TX + 200, TY - 176], [TX + 218, TY - 132], [TX + 202, TY - 86], [TX + 140, TY - 72]], false, 2);
// decorative band of little leaves around the belly
for (let k = -5; k <= 5; k++) {
  const x = TX + k * 24, y = TY - 120 + Math.cos((k / 6) * Math.PI / 2) * 6;
  out.push(`<path d="M${f(x)} ${f(y)}q6 -10 12 0q-6 10 -12 0" stroke-width="1.4"/>`);
}
// shadow under the pot
hatch(poly(ell(TX + 40, TY + 4, 180, 22)), 10, 5, 1);

// Cups on saucers
const paper = (d) => out.push(`<path d="${d}" fill="${PAPER}" stroke="none"/>`);
function cup(cx, cy, s) {
  const sau = ell(cx, cy, 110 * s, 26 * s);
  paper(poly(sau));
  paper(poly([...ell(cx, cy - 110 * s, 82 * s, 21 * s, Math.PI, Math.PI * 2), [cx + 80 * s, cy - 110 * s], [cx + 76 * s, cy - 60 * s], [cx + 52 * s, cy - 14 * s], [cx, cy - 4 * s], [cx - 52 * s, cy - 14 * s], [cx - 76 * s, cy - 60 * s]]));
  ink(sau, true, 2);
  ink(ell(cx, cy - 2, 70 * s, 14 * s), true, 1.4);
  const rim = ell(cx, cy - 110 * s, 80 * s, 20 * s);
  const bodyPts = [[cx - 80 * s, cy - 110 * s], [cx - 76 * s, cy - 60 * s], [cx - 52 * s, cy - 14 * s], [cx, cy - 4 * s], [cx + 52 * s, cy - 14 * s], [cx + 76 * s, cy - 60 * s], [cx + 80 * s, cy - 110 * s]];
  ink(bodyPts, false, 2.2);
  ink(rim, true, 2.2);
  // tea surface
  ink(ell(cx, cy - 104 * s, 68 * s, 15 * s), true, 1.2);
  hatch(poly(ell(cx, cy - 104 * s, 68 * s, 15 * s)), 0, 3.5, 0.9);
  // body shadow (right side)
  const right = `M${cx + 10 * s} ${cy - 110 * s}L${cx + 80 * s} ${cy - 110 * s}L${cx + 76 * s} ${cy - 60 * s}L${cx + 52 * s} ${cy - 14 * s}L${cx + 10 * s} ${cy - 6 * s}Z`;
  hatch(right, 75, 5, 1);
  hatch(`M${cx + 40 * s} ${cy - 110 * s}L${cx + 80 * s} ${cy - 110 * s}L${cx + 76 * s} ${cy - 60 * s}L${cx + 52 * s} ${cy - 14 * s}Z`, -15, 5, 0.9);
  // handle
  ink([[cx + 78 * s, cy - 92 * s], [cx + 118 * s, cy - 96 * s], [cx + 124 * s, cy - 64 * s], [cx + 96 * s, cy - 40 * s], [cx + 66 * s, cy - 38 * s]], false, 2.2);
  // saucer shadow
  hatch(poly(ell(cx + 20 * s, cy + 14 * s, 110 * s, 16 * s)), -10, 5, 1);
  // steam: two or three long curls rising
  for (let k = 0; k < 3; k++) {
    let x = cx + r(-30, 30) * s, y = cy - 120 * s;
    const pts = [[x, y]];
    const amp = r(14, 26), ph = r(0, 6);
    for (let i = 1; i < 14; i++) pts.push([x + Math.sin(i * 0.7 + ph) * amp * (1 + i * 0.08), y - i * r(14, 20)]);
    out.push(`<path d="${sketch(pts, false, 0.6)}" stroke-width="${f(1.8 - k * 0.4)}" opacity="${f(0.85 - k * 0.2)}"/>`);
  }
}
cup(690, 560, 0.9);
cup(930, 610, 1.05);
cup(640, 700, 0.8);

// Teapot spout steam
{
  const pts = [[TX - 288, TY - 264]];
  for (let i = 1; i < 12; i++) pts.push([TX - 288 + Math.sin(i * 0.6) * 20 - i * 4, TY - 264 - i * 16]);
  out.push(`<path d="${sketch(pts, false, 0.6)}" stroke-width="1.6" opacity="0.8"/>`);
}

// Sugar cubes and a spoon
for (const [x, y] of [[1080, 700], [1110, 690], [1095, 668]]) {
  ink([[x - 14, y], [x + 14, y], [x + 14, y - 22], [x - 14, y - 22]], true, 1.6);
  hatch(`M${x + 4} ${y}L${x + 14} ${y}L${x + 14} ${y - 22}L${x + 4} ${y - 22}Z`, 90, 3, 0.8);
}
ink([[820, 740], [900, 720], [980, 700], [1000, 694]], false, 2);
ink(ell(1014, 690, 18, 9), true, 2);

// Hand-lettered caption
out.push(`<text x="880" y="90" font-family="'Snell Roundhand', 'Apple Chancery', cursive" font-size="40" fill="${INK}" stroke="none">tea for three</text>`);
out.push(`<path d="${sketch([[880, 104], [990, 100], [1110, 104]], false, 0.8)}" stroke-width="1.4"/>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Tea for Three</title>
<defs>${defs.join("")}</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${out.join("\n")}</g>
<rect x="${W - 170}" y="${H - 36}" width="160" height="26" fill="${PAPER}"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 079</text>
</svg>`;

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
