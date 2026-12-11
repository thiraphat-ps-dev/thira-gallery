// 021 — Grandmother's Sampler
// A pieced patchwork quilt: six traditional block constructions (pinwheel, log cabin, nine-patch,
// flying geese, star, churn dash) cut from printed "fabrics" (SVG patterns), joined by sashing
// with cornerstones, and quilted with dashed running stitches.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 2121;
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
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

const C = { indigo: "#2d3f6b", madder: "#a8322d", mustard: "#d19c2b", cream: "#efe6d0", sage: "#8a9a73", walnut: "#6b4a33", sky: "#9fb7cf", rose: "#d98f86" };

// Fabrics: [id, svg pattern body]
const fabrics = {
  indigoDot: `<rect width="10" height="10" fill="${C.indigo}"/><circle cx="5" cy="5" r="1.4" fill="${C.cream}"/>`,
  madderSolid: `<rect width="10" height="10" fill="${C.madder}"/>`,
  madderCheck: `<rect width="10" height="10" fill="${C.madder}"/><rect width="5" height="5" fill="${C.cream}" opacity="0.35"/><rect x="5" y="5" width="5" height="5" fill="#000" opacity="0.15"/>`,
  mustardStripe: `<rect width="10" height="10" fill="${C.mustard}"/><rect width="2" height="10" fill="${C.walnut}" opacity="0.5"/>`,
  creamSprig: `<rect width="10" height="10" fill="${C.cream}"/><path d="M3 3l2 2M5 5l1-2" stroke="${C.sage}" stroke-width="0.8"/>`,
  creamSolid: `<rect width="10" height="10" fill="#f4ecd9"/>`,
  sageGingham: `<rect width="10" height="10" fill="${C.sage}"/><rect width="10" height="4" fill="${C.cream}" opacity="0.3"/><rect width="4" height="10" fill="${C.cream}" opacity="0.3"/>`,
  walnutSolid: `<rect width="10" height="10" fill="${C.walnut}"/>`,
  skyDot: `<rect width="10" height="10" fill="${C.sky}"/><circle cx="2.5" cy="2.5" r="1" fill="${C.indigo}"/><circle cx="7.5" cy="7.5" r="1" fill="${C.indigo}"/>`,
  roseHatch: `<rect width="10" height="10" fill="${C.rose}"/><path d="M0 10L10 0" stroke="${C.madder}" stroke-width="1" opacity="0.6"/>`,
  indigoSolid: `<rect width="10" height="10" fill="${C.indigo}"/>`,
};
const darks = ["indigoDot", "madderSolid", "madderCheck", "walnutSolid", "sageGingham"];
const mids = ["mustardStripe", "skyDot", "roseHatch", "sageGingham", "madderCheck"];
const lights = ["creamSprig", "creamSolid"];
const u = (id) => `url(#${id})`;
const rect = (x, y, w, h, fab) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${u(fab)}"/>`;
const tri = (pts, fab) => `<path d="M${pts.map((p) => p.join(" ")).join("L")}Z" fill="${u(fab)}"/>`;

const S = 160;
// Half-square triangle in a cell: diagonal from top-left to bottom-right (or flipped)
function hst(x, y, s, a, b, flip) {
  return flip
    ? tri([[x, y], [x + s, y], [x, y + s]], a) + tri([[x + s, y], [x + s, y + s], [x, y + s]], b)
    : tri([[x, y], [x + s, y], [x + s, y + s]], a) + tri([[x, y], [x + s, y + s], [x, y + s]], b);
}
const blocks = {
  pinwheel(d, m, l) {
    // one blade, rotated four times about the block centre
    const h = S / 2; let o = rect(0, 0, S, S, l);
    let blade = [[0, 0], [h, 0], [h, h]];
    for (let k = 0; k < 4; k++) {
      o += tri(blade, k % 2 ? m : d);
      blade = blade.map(([x, y]) => [2 * h - y, x]);
    }
    return o;
  },
  logCabin(d, m, l) {
    let o = rect(S / 2 - 14, S / 2 - 14, 28, 28, "madderSolid");
    let x0 = S / 2 - 14, y0 = S / 2 - 14, x1 = S / 2 + 14, y1 = S / 2 + 14, k = 0;
    const st = (S / 2 - 14) / 5;
    while (x0 > 0.5) {
      const dark = k % 4 >= 2, fab = dark ? (k % 2 ? d : m) : (k % 2 ? l : "creamSolid");
      if (k % 4 === 0) { o += rect(x0, y0 - st, x1 - x0, st, fab); y0 -= st; }
      else if (k % 4 === 1) { o += rect(x1, y0, st, y1 - y0, fab); x1 += st; }
      else if (k % 4 === 2) { o += rect(x0, y1, x1 - x0, st, fab); y1 += st; }
      else { o += rect(x0 - st, y0, st, y1 - y0, fab); x0 -= st; }
      k++;
    }
    return o;
  },
  ninePatch(d, m, l) {
    let o = ""; const s = S / 3;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o += rect(i * s, j * s, s + 0.3, s + 0.3, (i + j) % 2 ? l : (i === 1 && j === 1 ? m : d));
    return o;
  },
  flyingGeese(d, m, l) {
    let o = ""; const n = 4, h = S / n;
    for (let j = 0; j < n; j++) {
      const y = j * h, fab = j % 2 ? d : m;
      o += rect(0, y, S, h + 0.3, l) + tri([[0, y + h], [S / 2, y], [S, y + h]], fab);
    }
    return o;
  },
  star(d, m, l) {
    const s = S / 3; let o = rect(0, 0, S, S, l) + rect(s, s, s + 0.3, s + 0.3, d);
    // star points: quarter-square triangles on the four edge cells
    const pts = [[s, 0, 0], [2 * s, s, 1], [s, 2 * s, 2], [0, s, 3]];
    for (const [x, y, k] of pts) {
      const c = [x + s / 2, y + s / 2];
      const corners = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
      const inner = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2]][k];
      // the triangle facing the centre plus the side triangles point outward
      o += tri([corners[inner[3]], c, corners[inner[2]]], m);
      o += tri([corners[inner[2]], c, corners[inner[1]]], m);
    }
    return o;
  },
  churnDash(d, m, l) {
    const s = S / 3; let o = rect(0, 0, S, S, l);
    o += hst(0, 0, s, d, l, true).replace(/url\(#[^)]+\)/, u(d));
    o += tri([[0, 0], [s, 0], [0, s]], d) + tri([[S, 0], [S, s], [S - s, 0]], d);
    o += tri([[0, S], [0, S - s], [s, S]], d) + tri([[S, S], [S - s, S], [S, S - s]], d);
    o += rect(s, 0, s, s / 2, d) + rect(s, S - s / 2, s, s / 2, d) + rect(0, s, s / 2, s, d) + rect(S - s / 2, s, s / 2, s, d);
    o += rect(s, s, s, s, m);
    return o;
  },
};

const COLS = 6, ROWS = 4, SASH = 16;
const QW = COLS * S + (COLS + 1) * SASH, QH = ROWS * S + (ROWS + 1) * SASH;
const OX = (W - QW) / 2, OY = (H - QH) / 2;
const kinds = Object.keys(blocks);
const order = [];
for (let r = 0; r < ROWS; r++) order.push(...shuffle([...kinds]));

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Grandmother's Sampler</title>
<defs>
${Object.entries(fabrics).map(([id, body]) => `  <pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse">${body}</pattern>`).join("\n")}
  <filter id="cloth" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.9 0.05" numOctaves="2" seed="21" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.15  0 0 0 0 0.1  0 0 0 0.22 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="drop" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#2a1e14" flood-opacity="0.35"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#3b2f2a"/>
<rect x="${OX}" y="${OY}" width="${QW}" height="${QH}" fill="url(#indigoSolid)" filter="url(#drop)"/>`);

let stitches = "";
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const x = OX + SASH + c * (S + SASH), y = OY + SASH + r * (S + SASH);
  const kind = order[r * COLS + c];
  const d = pick(darks); let m; do { m = pick(mids); } while (m === d); const l = pick(lights);
  out.push(`<g transform="translate(${x} ${y})">${blocks[kind](d, m, l)}</g>`);
  stitches += `M${x + 5} ${y + 5}h${S - 10}v${S - 10}h${-(S - 10)}Z`;
  // sashing running stitch down the middle of the strips
  stitches += `M${x - SASH / 2} ${y}v${S}M${x} ${y - SASH / 2}h${S}`;
}
// cornerstones where sashing strips meet
for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
  out.push(`<rect x="${OX + c * (S + SASH)}" y="${OY + r * (S + SASH)}" width="${SASH}" height="${SASH}" fill="url(#mustardStripe)"/>`);
}
// binding
out.push(`<rect x="${OX - 3}" y="${OY - 3}" width="${QW + 6}" height="${QH + 6}" fill="none" stroke="${C.madder}" stroke-width="6"/>`);
out.push(`<path d="${stitches}" fill="none" stroke="#f7f0de" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.8"/>`);
out.push(`<rect x="${OX}" y="${OY}" width="${QW}" height="${QH}" fill="#fff" filter="url(#cloth)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${C.cream}" opacity="0.4">thira-gallery · 021</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
