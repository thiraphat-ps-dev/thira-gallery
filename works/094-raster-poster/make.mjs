// 094 — Raster (Swiss poster)
// An International-Typographic-Style poster for an invented exhibition: strict column grid,
// flush-left grotesk type, one red, and a seeded field of discs, halves and rings. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9404;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const W = 1200, H = 800;
const INK = "#141414", RED = "#e2231a", PAPER = "#f1efe9";
const F = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;

// grid: 12 columns, 40px margins, 20px gutters
const M = 40, G = 20, COL = (W - 2 * M - 11 * G) / 12;
const cx = (i) => M + i * (COL + G);

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Raster</title>
<defs><filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.3 0 0 0 0 0.28 0 0 0 0 0.25 0 0 0 0.12 0"/></filter></defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>`);
// faint construction grid
let gd = "";
for (let i = 0; i < 12; i++) gd += `M${cx(i).toFixed(1)} 0V${H}M${(cx(i) + COL).toFixed(1)} 0V${H}`;
for (let y = M; y < H; y += 60) gd += `M0 ${y}H${W}`;
out.push(`<path d="${gd}" stroke="#9fb6d0" stroke-width="0.5" opacity="0.35"/>`);

// disc field: 6 × 4 cells across columns 3..11
const cell = 120, ox = cx(3) + 10, oy = 150;
const shapes = [];
for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
  const x = ox + i * cell + cell / 2, y = oy + j * cell + cell / 2, r = 52;
  const k = rand();
  const rot = Math.floor(rand() * 4) * 90;
  if (k < 0.24) shapes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`);
  else if (k < 0.42) shapes.push(`<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="${rand() < 0.35 ? RED : INK}" transform="rotate(${rot} ${x} ${y})"/>`);
  else if (k < 0.6) shapes.push(`<circle cx="${x}" cy="${y}" r="${r - 6}" fill="none" stroke="${INK}" stroke-width="12"/>`);
  else if (k < 0.74) shapes.push(`<path d="M${x - r} ${y + r}A${2 * r} ${2 * r} 0 0 1 ${x + r} ${y - r}L${x + r} ${y + r}Z" fill="${INK}" transform="rotate(${rot} ${x} ${y})"/>`);
  else if (k < 0.84) shapes.push(`<circle cx="${x}" cy="${y}" r="10" fill="${INK}"/>`);
  else shapes.push(`<rect x="${x - r}" y="${y - 3}" width="${2 * r}" height="6" fill="${INK}" transform="rotate(${rot === 90 || rot === 270 ? 90 : 0} ${x} ${y})"/>`);
}
// one large red disc that breaks the grid, multiplied over the field
out.push(`<circle cx="${ox + 4 * cell}" cy="${oy + 1.5 * cell}" r="${cell * 1.35}" fill="${RED}"/>`);
out.push(`<g style="mix-blend-mode:multiply">${shapes.join("")}</g>`);

// giant vertical word on the left
out.push(`<text ${F} font-weight="700" font-size="250" letter-spacing="-12" fill="${INK}" transform="translate(${cx(2) + COL + 8} ${H - M}) rotate(-90)">Raster</text>`);
// title block top right
out.push(`<g ${F} fill="${INK}">
<text x="${cx(3) + 10}" y="96" font-size="58" font-weight="700" letter-spacing="-2">Punkt, Linie, Ruhe</text>
<text x="${cx(3) + 12}" y="128" font-size="17">Konkrete Formen im Raster · Ausstellung</text>
<text x="${cx(10)}" y="96" font-size="17" font-weight="700">12.2.–28.3.</text><text x="${cx(10)}" y="118" font-size="17">2027</text>
</g>`);
// rules and footer columns
out.push(`<rect x="${cx(3) + 10}" y="${oy + 4 * cell + 18}" width="${W - M - cx(3) - 10}" height="5" fill="${INK}"/>`);
const foot = [
  ["Haus der Linie", "Halle 3", "Di–So 10–18"],
  ["Eröffnung", "Freitag 11.2.", "19 Uhr"],
  ["Vorträge", "Fläche und Takt", "Zahl und Zufall"],
  ["Eintritt frei", "", "Nr. 094"],
];
foot.forEach((lines, i) => {
  const x = cx(3 + i * 2) + 10 + (i ? 30 : 0) * i;
  out.push(`<g ${F} fill="${INK}" font-size="15">${lines.map((t, k) => `<text x="${x}" y="${oy + 4 * cell + 52 + k * 20}" ${k === 0 ? 'font-weight="700"' : ""}>${t}</text>`).join("")}</g>`);
});
out.push(`<rect x="${cx(11)}" y="${oy + 4 * cell + 36}" width="${COL}" height="${COL}" fill="${RED}"/>`);
out.push(`<rect width="${W}" height="${H}" filter="url(#paper)"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="${INK}" opacity="0.4">thira-gallery · 094</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
