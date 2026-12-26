// 143 — One Road Island
// One unbroken Hilbert curve, 6,144 steps long, visits every cell of an invented island and the
// sea around it. The line is lifted by the height of the land and coloured like a relief map,
// with the light from the upper left. The road is a closed loop, so the red flag marks both its
// start and its end.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14301;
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

const out = [];
const push = (s) => out.push(s);

// Six order-5 Hilbert squares joined into one path over a 96 x 64 grid
const N = 32, NX = 96, NY = 64;
const hil = (d) => { let x = 0, y = 0, t = d; for (let s = 1; s < N; s *= 2) { const rx = 1 & (t >> 1), ry = 1 & (t ^ rx); if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; } x += s * rx; y += s * ry; t >>= 2; } return [x, y]; };
// hil runs from (0,0) to (31,0). Top row left to right, then the bottom row right to left.
const path = [];
const block = (bx, by, T) => { for (let d = 0; d < N * N; d++) { const [a, b] = T(...hil(d)); path.push([bx * N + a, by * N + b]); } };
const M = N - 1;
block(0, 0, (x, y) => [x, M - y]);          // along the lower edge, left to right
block(1, 0, (x, y) => [x, M - y]);
block(2, 0, (x, y) => [x, M - y]);
block(2, 1, (x, y) => [M - x, y]);          // and back along the upper edge of the row below
block(1, 1, (x, y) => [M - x, y]);
block(0, 1, (x, y) => [M - x, y]);
path.push(path[0]);                         // the last cell touches the first: a closed loop

// Height field: value noise plus chosen peaks, sinking to the sea at the edges
const G = Array.from({ length: 64 * 64 }, () => rand());
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), g = (a, b) => G[((b & 63) << 6) + (a & 63)]; const a = s(u), b = s(v); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1 + 9, y * 2.1 + 4) * 0.27 + vn(x * 4.3 + 3, y * 4.3 + 7) * 0.15 + vn(x * 8.7, y * 8.7) * 0.08;
const bump = (x, y, cx, cy, sx, sy, a = 0) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / sx, v = (-dx * s + dy * c) / sy; return Math.exp(-(u * u + v * v)); };
const height = (x, y) => {
  let h = -0.5 + 0.75 * bump(x, y, 47, 34, 35, 23, 0.12) + 0.95 * bump(x, y, 62, 27, 12, 9, 0.4) + 0.6 * bump(x, y, 32, 32, 12, 8, -0.5) + 0.35 * bump(x, y, 86, 52, 6, 5) + 0.25 * bump(x, y, 9, 12, 6, 5);
  h += (fbm(x / 13, y / 13) - 0.5) * 0.85 - 0.75 * bump(x, y, 47, 50, 8, 7) - 0.35 * bump(x, y, 21, 24, 8, 5);
  return h;
};
const ramp = [
  [-0.42, "#0f5470", "#0b4560"], [-0.24, "#17708c", "#115e79"], [-0.1, "#2f94a8", "#237f95"], [0, "#7cc7c4", "#5fb0b2"],
  [0.07, "#f5dfa4", "#d9b777"], [0.2, "#a9c765", "#7ba148"], [0.36, "#74a850", "#4d8240"], [0.52, "#4b8748", "#33663d"],
  [0.68, "#b5905a", "#8a6641"], [0.8, "#96705a", "#6d4d43"], [9, "#fdfaf0", "#c3cfdc"],
];
const S = 12.3, X0 = 16, Y0 = 24, SY = 12, LIFT = 108;
const hs = path.map(([x, y]) => height(x, y));
const lift = (h) => (h <= 0 ? 0 : Math.pow(h, 1.15) * LIFT + 3);
const pt = (i) => [X0 + path[i][0] * S, Y0 + path[i][1] * SY - lift(hs[i])];
const tone = (i) => {
  const [x, y] = path[i], h = hs[i]; let k = ramp.findIndex((c) => h < c[0]);
  const sl = h > 0 ? height(x + 0.8, y + 0.8) - height(x - 0.8, y - 0.8) : Math.sin(x * 0.5 + y * 0.9 + 2 * fbm(x / 6, y / 6)) * 0.02 ;
  return ramp[k][sl < (h > 0 ? -0.045 : -0.012) ? 2 : 1];
};
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>One Road Island</title>
<defs><linearGradient id="sea" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0a3a50"/><stop offset="1" stop-color="#072a3d"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sea)"/>`);
// Painter's order: by grid row from the back; inside a row walls first, then the road on top
const rows = Array.from({ length: NY }, () => ({ wall: {}, top: {} }));
for (let i = 0; i < path.length - 1; i++) {
  const a = pt(i), b = pt(i + 1), row = Math.max(path[i][1], path[i + 1][1]), h = Math.max(hs[i], hs[i + 1]);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c1 = tone(i), c2 = tone(i + 1);
  const seg = (o, c, p, q, dy = 0) => { (o[c] ??= []).push([p[0], p[1] + dy, q[0], q[1] + dy]); };
  if (h > 0) seg(rows[row].wall, h > 0.68 ? "#3d2a28" : h > 0.07 ? "#1d3d2b" : "#80633c", a, b, 6.5);
  if (c1 === c2) seg(rows[row].top, c1, a, b);
  else { seg(rows[row].top, c1, a, m); seg(rows[row].top, c2, m, b); }
}
const chain = (list) => { let d = "", px, py; for (const [a, b, c, e] of list) { const A = f(a), B = f(b), C = f(c), E = f(e); if (A !== px || B !== py) d += `M${A} ${B}`; d += B === E ? `H${C}` : A === C ? `V${E}` : `L${C} ${E}`; px = C; py = E; } return d; };
push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="8.2">`);
for (const R of rows) {
  for (const [c, l] of Object.entries(R.wall)) push(`<path stroke-width="13" stroke="${c}" d="${chain(l)}"/>`);
  for (const [c, l] of Object.entries(R.top)) push(`<path stroke="${c}" d="${chain(l)}"/>`);
}
push(`</g>`);
const flag = (i, c) => { const [x, y] = pt(i); push(`<ellipse cx="${f(x + 7)}" cy="${f(y + 2)}" rx="10" ry="3" fill="#04202e" opacity="0.5"/><path d="M${f(x)} ${f(y)}V${f(y - 40)}" stroke="#2a1a14" stroke-width="3" stroke-linecap="round"/><path d="M${f(x + 1)} ${f(y - 40)}q9 -5 16 0t13 0v16q-7 4 -13 0t-16 0z" fill="${c}" stroke="#2a1a14" stroke-width="1.2"/>`); };
flag(0, "#e8432f");
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 143</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
