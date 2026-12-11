// 007 — Low-Poly Dawn
// A painted scene sampled onto a jittered triangle mesh: every triangle takes the colour under its centre.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 707;
const W = 1200, H = 800, CELL = 34;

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

// Colour helpers (RGB arrays)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerpC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grad = (stops, t) => {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
    const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
    return lerpC(hex(c0), hex(c1), (t - t0) / (t1 - t0));
  }
  return hex(stops[stops.length - 1][1]);
};

const HORIZON = 500, SUN = [760, 250, 58];
const ridges = [
  { y: (x) => 330 + Math.sin(x / 140) * 40 + Math.sin(x / 57 + 1) * 18, c: "#c07a9a" },
  { y: (x) => 390 + Math.sin(x / 110 + 2) * 45 + Math.sin(x / 41) * 14, c: "#7d4f86" },
  { y: (x) => 450 + Math.sin(x / 90 + 4) * 35 + Math.sin(x / 33 + 2) * 10, c: "#43325f" },
];

// The scene, as a function from a point to a colour
function scene(x, y) {
  const sd = Math.hypot(x - SUN[0], y - SUN[1]);
  if (y < HORIZON) {
    for (let i = ridges.length - 1; i >= 0; i--) {
      if (y > ridges[i].y(x)) {
        const base = hex(ridges[i].c);
        const mist = Math.max(0, 1 - (HORIZON - y) / 120) * 0.15;
        return lerpC(base, hex("#ffd0a8"), mist);
      }
    }
    if (sd < SUN[2]) return hex("#fff1c9");
    let c = grad([[0, "#1c2350"], [0.45, "#7a4f8f"], [0.75, "#ec8f86"], [1, "#ffcf8a"]], y / HORIZON);
    const glow = Math.max(0, 1 - sd / 320);
    return lerpC(c, hex("#ffd9a0"), glow * glow * 0.8);
  }
  // Lake: darker mirror of the sky with a sun path
  const my = HORIZON - (y - HORIZON) * 1.6;
  let c = lerpC(scene(x, Math.max(0, my)), hex("#1a2240"), 0.35 + (y - HORIZON) / 900);
  const path = Math.max(0, 1 - Math.abs(x - SUN[0]) / (40 + (y - HORIZON) * 0.6));
  return lerpC(c, hex("#ffe2a8"), path * 0.55);
}

// Jittered grid
const cols = Math.ceil(W / CELL) + 1, rows = Math.ceil(H / CELL) + 1;
const pts = [];
for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
  const edgeX = i === 0 || i === cols, edgeY = j === 0 || j === rows;
  let x = i * CELL + (edgeX ? 0 : r(-0.38, 0.38) * CELL);
  let y = j * CELL + (edgeY ? 0 : r(-0.38, 0.38) * CELL);
  if (Math.abs(y - HORIZON) < CELL * 0.5 && !edgeY) y = HORIZON + (y > HORIZON ? 1 : -1) * 1; // crisp horizon
  pts.push([Math.min(x, W), Math.min(y, H)]);
}
const P = (i, j) => pts[j * (cols + 1) + i];

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Low-Poly Dawn</title>`);
const f = (n) => n.toFixed(1);
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
  const tris = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
  for (const t of tris) {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    const col = scene(cx, cy).map((v) => Math.max(0, Math.min(255, Math.round(v * r(0.94, 1.06)))));
    const fill = "#" + col.map((v) => v.toString(16).padStart(2, "0")).join("");
    out.push(`<path d="M${f(t[0][0])} ${f(t[0][1])}L${f(t[1][0])} ${f(t[1][1])}L${f(t[2][0])} ${f(t[2][1])}Z" fill="${fill}" stroke="${fill}" stroke-width="0.6" stroke-linejoin="round"/>`);
  }
}
// A flight of birds, kept as flat low-poly chevrons
for (const [x, y, s] of [[420, 210, 1], [455, 196, 0.8], [480, 222, 0.7], [395, 232, 0.9], [510, 205, 0.6]]) {
  out.push(`<path transform="translate(${x} ${y}) scale(${s})" d="M-14 -2L0 4L14 -2L0 0Z" fill="#2a2244"/>`);
}
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 007</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
