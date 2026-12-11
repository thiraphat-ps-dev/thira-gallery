// 017 — Four Threads Knot
// Interlace knotwork: diagonal strands bounce off a rectangular frame and off mirrored "breaks"
// inside it, closing into loops.
// Every loop is traced on the lattice, drawn as an outlined ribbon, and crossings alternate
// over/under by re-drawing the upper strand's short patch on top.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1720;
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

const X = 24, Y = 16, U = 42;
const OX = (W - X * U) / 2, OY = (H - Y * U) / 2;
const px = (x) => +(OX + x * U).toFixed(1), py = (y) => +(OY + y * U).toFixed(1);

// Breaks: at some crossings the strands turn back instead of crossing ("v" = vertical wall,
// "h" = horizontal wall). Chosen in one quadrant and mirrored so the knot is symmetric.
const breaks = new Map();
for (let y = 1; y <= Y / 2; y++) for (let x = 1; x <= X / 2; x++) {
  if ((x + y) % 2 === 0) continue;
  let kind = null;
  if (x === X / 2 && y > 2) kind = "v";
  else if (y === Y / 2 && x > 2) kind = "h";
  else if (rand() < 0.13) kind = rand() < 0.5 ? "v" : "h";
  if (!kind) continue;
  for (const [mx, my] of [[x, y], [X - x, y], [x, Y - y], [X - x, Y - y]]) breaks.set(`${mx},${my}`, kind);
}
// Crossings are lattice points with x+y odd. Trace loops: straight through crossings,
// reflect at the frame.
const ekey = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a}|${b}` : `${b}|${a}`);
const edgeLoop = new Map();
const loops = [];
for (let y = 1; y < Y; y++) for (let x = 1; x < X; x++) {
  if ((x + y) % 2 === 0 || breaks.has(`${x},${y}`)) continue;
  for (const d0 of [[1, 1], [1, -1]]) {
    if (edgeLoop.has(ekey([x, y], [x + d0[0], y + d0[1]]))) continue;
    const id = loops.length, pts = [[x, y]];
    let p = [x, y], d = [...d0];
    for (let guard = 0; guard < 5000; guard++) {
      const q = [p[0] + d[0], p[1] + d[1]];
      edgeLoop.set(ekey(p, q), id);
      if (q[0] === 0 || q[0] === X) d[0] = -d[0];
      if (q[1] === 0 || q[1] === Y) d[1] = -d[1];
      const b = breaks.get(`${q[0]},${q[1]}`);
      if (b === "v") d[0] = -d[0];
      if (b === "h") d[1] = -d[1];
      p = q;
      if (p[0] === x && p[1] === y && d[0] === d0[0] && d[1] === d0[1]) break;
      pts.push(p);
    }
    loops.push(pts);
  }
}

// Smooth path: straight through interior points, quadratic bounce at frame points
function loopPath(pts) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${px(m0[0])} ${py(m0[1])}`;
  for (let i = 0; i < n; i++) {
    const c = pts[i], m = mid(c, pts[(i + 1) % n]);
    d += `Q${px(c[0])} ${py(c[1])} ${px(m[0])} ${py(m[1])}`;
  }
  return d + "Z";
}

const palette = ["#e2b04a", "#d0643b", "#e9dcc0", "#4fb3a9", "#b78ad6", "#8fbf5a"];
const order = palette.map((c) => [rand(), c]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
const colOf = (id) => order[id % order.length];

const BW = U * 0.42; // ribbon width
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Four Threads Knot</title>
<defs>
  <radialGradient id="bg" cx="0.5" cy="0.5" r="0.75">
    <stop offset="0" stop-color="#1d3a30"/>
    <stop offset="1" stop-color="#0c1814"/>
  </radialGradient>
  <pattern id="lattice" width="${U}" height="${U}" patternUnits="userSpaceOnUse" x="${OX}" y="${OY}">
    <circle cx="0" cy="0" r="1.6" fill="#e2b04a" opacity="0.18"/>
  </pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect x="${OX}" y="${OY}" width="${X * U}" height="${Y * U}" fill="url(#lattice)"/>
<rect x="${OX - 26}" y="${OY - 26}" width="${X * U + 52}" height="${Y * U + 52}" fill="none" stroke="#e2b04a" stroke-width="1.5" opacity="0.6"/>
<rect x="${OX - 32}" y="${OY - 32}" width="${X * U + 64}" height="${Y * U + 64}" fill="none" stroke="#e2b04a" stroke-width="0.6" opacity="0.45"/>`);

// Base ribbons: dark outline under everything, then colour, then a fine centre line
const paths = loops.map(loopPath);
out.push(`<g fill="none" stroke-linejoin="round">`);
out.push(`<path d="${paths.join("")}" stroke="#08110e" stroke-width="${(BW + 7).toFixed(1)}"/>`);
loops.forEach((_, i) => out.push(`<path d="${paths[i]}" stroke="${colOf(i)}" stroke-width="${BW.toFixed(1)}"/>`));
out.push(`<path d="${paths.join("")}" stroke="#08110e" stroke-width="1.2" opacity="0.5"/>`);

// Over-patches: at crossings where the (1,1) strand is on top (x odd) redraw it; otherwise the (1,-1) strand
const L = 0.42;
const patch = {}; let patchDark = "";
for (let y = 1; y < Y; y++) for (let x = 1; x < X; x++) {
  if ((x + y) % 2 === 0 || breaks.has(`${x},${y}`)) continue;
  const d = x % 2 ? [1, 1] : [1, -1];
  const id = edgeLoop.get(ekey([x, y], [x + d[0], y + d[1]]));
  const seg = `M${px(x - d[0] * L)} ${py(y - d[1] * L)}L${px(x + d[0] * L)} ${py(y + d[1] * L)}`;
  patchDark += seg;
  (patch[colOf(id)] ||= []).push(seg);
}
out.push(`<path d="${patchDark}" stroke="#08110e" stroke-width="${(BW + 7).toFixed(1)}" stroke-linecap="butt"/>`);
for (const [c, segs] of Object.entries(patch)) out.push(`<path d="${segs.join("")}" stroke="${c}" stroke-width="${BW.toFixed(1)}" stroke-linecap="butt"/>`);
out.push(`<path d="${patchDark}" stroke="#08110e" stroke-width="1.2" opacity="0.5"/>`);
out.push(`</g>`);

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#e2b04a" opacity="0.4">thira-gallery · 017</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${loops.length} loops)`);
