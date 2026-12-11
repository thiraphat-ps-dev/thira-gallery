// 058 — Rule Weave
// Six elementary cellular automata (rules 90, 30, 150, 110, 105, 73) stacked as bands of a woven cloth; band 1 grows from three seeds, later bands start from the last row above, re-spun with random threads.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5808;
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

const C = 8, COLS = W / C; // 150 columns
const INDIGO = "#1f2a4d", CREAM = "#efe4cc", MADDER = "#a8322d", OCHRE = "#d69a2d", TEAL = "#2d6b68";
const bands = [
  { rule: 90, rows: 15, bg: CREAM, fg: INDIGO, seed: "single" },
  { rule: 30, rows: 19, bg: INDIGO, fg: CREAM },
  { rule: 150, rows: 13, bg: MADDER, fg: CREAM },
  { rule: 110, rows: 21, bg: CREAM, fg: MADDER },
  { rule: 105, rows: 14, bg: OCHRE, fg: INDIGO },
  { rule: 73, rows: 18, bg: TEAL, fg: CREAM },
];
const step = (row, rule) => row.map((_, i) => {
  const l = row[(i - 1 + COLS) % COLS], c = row[i], r = row[(i + 1) % COLS];
  return (rule >> ((l << 2) | (c << 1) | r)) & 1;
});

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Rule Weave</title>`);
let row = new Array(COLS).fill(0); row[25] = row[75] = row[125] = 1;
let y0 = 0;
const stitches = new Map(); // colour -> [horizontal d, vertical d]
const add = (col, horiz, s) => { if (!stitches.has(col)) stitches.set(col, ["", ""]); stitches.get(col)[horiz ? 0 : 1] += s; };
for (const [bi, b] of bands.entries()) {
  if (bi > 0) row = row.map((v) => v ^ (rand() < 0.35 ? 1 : 0));
  out.push(`<rect y="${y0 * C}" width="${W}" height="${b.rows * C}" fill="${b.bg}"/>`);
  for (let k = 0; k < b.rows; k++) {
    const y = y0 + k;
    for (let x = 0; x < COLS; x++) {
      if (!row[x]) continue;
      // basket weave: stitches alternate direction on a checkerboard
      if ((x + y) & 1) add(b.fg, true, `M${x * C + 2} ${y * C + 4}h4`);
      else add(b.fg, false, `M${x * C + 4} ${y * C + 2}v4`);
    }
    row = step(row, b.rule);
  }
  y0 += b.rows;
}
// stitches as fat round-capped strokes
for (const [col, [h, v]] of stitches) {
  out.push(`<path d="${h}${v}" stroke="${col}" stroke-width="5.4" stroke-linecap="round" fill="none"/>`);
}
// thread texture: faint warp lines plus darker band seams
out.push(`<g stroke="#000" opacity="0.09" stroke-width="1">`);
let d = "";
for (let x = 0; x <= COLS; x++) d += `M${x * C} 0v${H}`;
out.push(`<path d="${d}"/></g>`);
y0 = 0;
let seams = "";
for (const b of bands.slice(0, -1)) { y0 += b.rows; seams += `M0 ${y0 * C}h${W}`; }
out.push(`<path d="${seams}" stroke="#14110f" stroke-width="3" opacity="0.55"/>`);
out.push(`<path d="${seams}" stroke="#fff" stroke-width="1" opacity="0.25" transform="translate(0 2.5)"/>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#light)"/>
<defs><linearGradient id="light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.08"/><stop offset="1" stop-color="#000" stop-opacity="0.18"/></linearGradient></defs>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 058</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
