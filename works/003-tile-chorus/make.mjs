// 003 — Tile Chorus
// A Bauhaus-style grid: every tile picks one motif and two colours; a few tiles merge into 2×2.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 303;
const W = 1200, H = 800, S = 100, COLS = 10, ROWS = 6, OX = 100, OY = 100;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const pickOf = (arr) => arr[Math.floor(rand() * arr.length)];

const C = { cream: "#efe6d2", ink: "#1b1a1f", red: "#d2402c", sun: "#efb21a", blue: "#1f4e9c", sage: "#7c9a7e" };
const bgChoices = [C.cream, C.cream, C.ink, C.red, C.sun, C.blue, C.sage];
const fgChoices = [C.ink, C.red, C.sun, C.blue, C.cream];
function pair() {
  const bg = pickOf(bgChoices);
  let fg; do { fg = pickOf(fgChoices); } while (fg === bg);
  return [bg, fg];
}

// Motifs drawn in a unit tile of size s at the origin
const motifs = {
  quarter: (s, fg) => { const k = Math.floor(rand() * 4); const [cx, cy] = [[0, 0], [s, 0], [s, s], [0, s]][k]; return `<circle cx="${cx}" cy="${cy}" r="${s}" fill="${fg}"/>`; },
  half: (s, fg) => { const k = Math.floor(rand() * 4); const [cx, cy] = [[s / 2, 0], [s, s / 2], [s / 2, s], [0, s / 2]][k]; return `<circle cx="${cx}" cy="${cy}" r="${s / 2}" fill="${fg}"/>`; },
  circle: (s, fg) => `<circle cx="${s / 2}" cy="${s / 2}" r="${s * 0.36}" fill="${fg}"/>`,
  rings: (s, fg) => [0.42, 0.3, 0.18].map((k, i) => `<circle cx="${s / 2}" cy="${s / 2}" r="${s * k}" fill="none" stroke="${fg}" stroke-width="${s * 0.06}"/>`).join(""),
  triangle: (s, fg) => pickOf([`M0 0L${s} 0L0 ${s}Z`, `M${s} 0L${s} ${s}L0 ${s}Z`, `M0 0L${s} ${s}L0 ${s}Z`, `M0 0L${s} 0L${s} ${s}Z`]).replace(/^/, `<path fill="${fg}" d="`) + `"/>`,
  stripes: (s, fg) => { const v = rand() < 0.5; let o = ""; for (let i = 0; i < 5; i++) { const p = (i * 2 + 0.5) * (s / 10); o += v ? `<rect x="${p}" y="0" width="${s / 10}" height="${s}" fill="${fg}"/>` : `<rect x="0" y="${p}" width="${s}" height="${s / 10}" fill="${fg}"/>`; } return o; },
  dots: (s, fg) => { let o = ""; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o += `<circle cx="${(i + 0.5) * s / 3}" cy="${(j + 0.5) * s / 3}" r="${s * 0.07}" fill="${fg}"/>`; return o; },
  leaf: (s, fg) => rand() < 0.5 ? `<path d="M0 ${s} Q0 0 ${s} 0 Q${s} ${s} 0 ${s}Z" fill="${fg}"/>` : `<path d="M0 0 Q${s} 0 ${s} ${s} Q0 ${s} 0 0Z" fill="${fg}"/>`,
  blank: () => "",
};
const weighted = ["quarter", "quarter", "quarter", "half", "half", "circle", "rings", "triangle", "triangle", "stripes", "dots", "leaf", "leaf", "blank"];

const used = new Set();
const key = (c, r) => `${c},${r}`;
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Tile Chorus</title>
<defs>
  <filter id="print" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 0.12 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="#e6dcc6"/>`);

let clipId = 0;
function tile(c, r, span) {
  const s = S * span, x = OX + c * S, y = OY + r * S;
  const [bg, fg] = pair();
  const m = span > 1 ? pickOf(["quarter", "half", "circle", "rings", "leaf"]) : pickOf(weighted);
  const id = `c${clipId++}`;
  out.push(`<clipPath id="${id}"><rect width="${s}" height="${s}"/></clipPath>
<g transform="translate(${x} ${y})" clip-path="url(#${id})"><rect width="${s}" height="${s}" fill="${bg}"/>${motifs[m](s, fg)}</g>`);
}

// A handful of big 2×2 tiles first
for (let n = 0; n < 4; n++) {
  const c = Math.floor(rand() * (COLS - 1)), r = Math.floor(rand() * (ROWS - 1));
  const cells = [key(c, r), key(c + 1, r), key(c, r + 1), key(c + 1, r + 1)];
  if (cells.some((k) => used.has(k))) continue;
  cells.forEach((k) => used.add(k));
  tile(c, r, 2);
}
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!used.has(key(c, r))) tile(c, r, 1);

out.push(`<rect x="${OX}" y="${OY}" width="${COLS * S}" height="${ROWS * S}" fill="none" stroke="${C.ink}" stroke-width="4"/>`);
out.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#print)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1b1a1f" opacity="0.45">thira-gallery · 003</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
