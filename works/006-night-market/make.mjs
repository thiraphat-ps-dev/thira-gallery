// 006 — Night Market
// Pixel art: a 240×160 pixel buffer, painted by hand-written routines, scaled ×5.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 606;
const PW = 240, PH = 160, SCALE = 5, GROUND = 112;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const ri = (a, b) => Math.floor(a + rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const buf = new Array(PW * PH).fill("#000");
const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < PW && y < PH) buf[y * PW + x] = c; };
const get = (x, y) => buf[y * PW + x];
const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// Sky: dithered bands
const sky = ["#0c0a24", "#16123a", "#24194d", "#3a2259", "#55285e"];
for (let y = 0; y < GROUND; y++) {
  const t = (y / GROUND) * (sky.length - 1);
  const k = Math.floor(t), frac = t - k;
  for (let x = 0; x < PW; x++) set(x, y, frac * 16 > BAYER[y & 3][x & 3] ? sky[Math.min(k + 1, sky.length - 1)] : sky[k]);
}
for (let i = 0; i < 70; i++) set(ri(0, PW - 1), ri(0, 50), pick(["#fff", "#cfd6ff", "#8f8fc0"]));
rect(200, 10, 8, 8, "#fbe7b5"); rect(199, 11, 10, 6, "#fbe7b5"); rect(201, 9, 6, 10, "#fbe7b5"); set(203, 12, "#e5c98e"); set(205, 15, "#e5c98e");

// Buildings
let bx = -4;
while (bx < PW) {
  const w = ri(14, 30), h = ri(38, 78), top = GROUND - h;
  const col = pick(["#1a1433", "#201840", "#15112b"]);
  rect(bx, top, w, h, col);
  if (rand() < 0.4) rect(bx + 2, top - 3, ri(3, 6), 3, col); // water tank / roof box
  for (let y = top + 4; y < GROUND - 26; y += 6) for (let x = bx + 3; x < bx + w - 3; x += 5) {
    const lit = rand();
    rect(x, y, 2, 3, lit < 0.35 ? "#f7c56b" : lit < 0.45 ? "#e98a3c" : lit < 0.5 ? "#7fd3e0" : "#0f0c20");
  }
  bx += w + ri(0, 3);
}

// Street
for (let y = GROUND; y < PH; y++) for (let x = 0; x < PW; x++) set(x, y, rand() < 0.06 ? "#332a40" : (y < GROUND + 2 ? "#3b3046" : "#271f33"));

// String lights between poles
const poles = [4, 84, 160, 236];
for (const p of poles) rect(p, 34, 2, GROUND - 34, "#0b0918");
const bulbs = ["#ff5a5a", "#ffd34d", "#6fe07a", "#ff8fd0", "#6fc8ff"];
for (let s = 0; s < poles.length - 1; s++) {
  const x0 = poles[s] + 1, x1 = poles[s + 1] + 1;
  let n = 0;
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / (x1 - x0);
    const y = 36 + Math.round(Math.sin(t * Math.PI) * 14);
    set(x, y, "#0b0918");
    if ((x - x0) % 6 === 3) {
      const c = bulbs[n++ % bulbs.length];
      for (const [dx, dy] of [[-1, 1], [1, 1], [0, 3], [-1, 2], [1, 2]]) set(x + dx, y + dy, mix(get(x + dx, y + dy), c));
      set(x, y + 1, c); set(x, y + 2, c);
    }
  }
}
function mix(a, b) { // halfway blend of two hex colours
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.length === 4 ? h[Math.ceil(i / 2)].repeat(2) : h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v * 0.6 + B[i] * 0.4).toString(16).padStart(2, "0")).join("");
}

// Stalls
function stall(x, w, stripe) {
  // warm light pool on the street
  for (let y = GROUND; y < PH; y++) for (let i = -6; i < w + 6; i++) {
    const d = Math.abs(i - w / 2) / (w / 2 + 6) + (y - GROUND) / 70;
    if (d < 1 && BAYER[y & 3][(x + i) & 3] / 16 > d) set(x + i, y, mix(get(x + i, y), "#e08a3a"));
  }
  rect(x, 72, 2, GROUND - 72, "#5a3a24"); rect(x + w - 2, 72, 2, GROUND - 72, "#5a3a24");
  // back glow
  rect(x + 2, 80, w - 4, 18, "#7a3f2a");
  rect(x + 3, 81, w - 6, 16, "#9a5232");
  // awning with scalloped edge
  for (let i = 0; i < w + 4; i++) {
    const c = Math.floor(i / 4) % 2 ? "#f4ead8" : stripe;
    rect(x - 2 + i, 70, 1, 9, c);
    if (i % 4 !== 0 && i % 4 !== 3) set(x - 2 + i, 79, c);
  }
  rect(x - 2, 69, w + 4, 1, "#2a1a12");
  // hanging bulb
  const lx = x + Math.floor(w / 2);
  set(lx, 80, "#2a1a12"); rect(lx - 1, 81, 3, 2, "#fff2b0");
  // counter
  rect(x - 1, 98, w + 2, 3, "#c98b4a"); rect(x, 101, w, GROUND - 101, "#8a5a32");
  for (let i = x + 2; i < x + w - 2; i += 5) rect(i, 103, 3, 6, "#6e4626");
  return lx;
}
const s1 = stall(18, 50, "#d23b3b");
const s2 = stall(96, 48, "#2f9a63");
const s3 = stall(172, 50, "#2f6fd2");

// Stall goods
// 1: noodle pots with steam
for (const px of [24, 38, 52]) {
  rect(px, 92, 9, 6, "#3a3a44"); rect(px - 1, 91, 11, 1, "#55555f"); rect(px + 1, 93, 7, 1, "#5f5f6a");
  for (let k = 0; k < 9; k++) set(px + 4 + Math.round(Math.sin(k * 0.9 + px) * 2), 89 - k * 1.3, k % 2 ? "#d9d4e8" : "#a9a3bd");
}
// 2: skewers on a grill + fruit
rect(100, 95, 20, 3, "#222"); for (let i = 0; i < 20; i += 2) set(100 + i, 96, "#ff6a2a");
for (let i = 0; i < 6; i++) { rect(101 + i * 3, 88, 1, 7, "#d8b27a"); rect(100 + i * 3, 89, 3, 3, i % 2 ? "#a2442a" : "#c2683a"); }
for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) rect(124 + i * 2 + j, 94 - j * 2, 2, 2, pick(["#ff9d2a", "#ffcf3a", "#e04a3a", "#7ad04a"]));
// 3: bubble tea cups
for (let i = 0; i < 6; i++) {
  const cx = 177 + i * 7;
  rect(cx, 90, 5, 8, pick(["#e9b98a", "#b98ad9", "#8ad9b9", "#f2d27a"])); rect(cx, 89, 5, 1, "#fff");
  rect(cx + 3, 85, 1, 4, "#ff5a8a"); set(cx + 1, 96, "#2a1a12"); set(cx + 3, 95, "#2a1a12");
}

// Shoppers (silhouettes with coloured shirts)
const shirts = ["#e05a5a", "#f2c24a", "#5ab0e0", "#9a6ae0", "#e0e0e0", "#5ad08a", "#ff8a4a"];
const people = [10, 30, 72, 88, 132, 150, 166, 214, 228].map((x) => ({ x: x + ri(-3, 3), h: ri(0, 4) }));
for (const p of people) {
  const top = GROUND + 4 - p.h;
  rect(p.x + 1, top, 4, 4, "#1a1020");             // head
  const shirt = pick(shirts);
  rect(p.x, top + 4, 6, 10, shirt);                 // body
  rect(p.x, top + 4, 1, 10, mix(shirt, "#1a1020"));  // shadow edge
  rect(p.x + 1, top + 14, 2, 10, "#1a1020"); rect(p.x + 4, top + 14, 2, 10, "#1a1020");
  rect(p.x - 1, top + 24, 8, 1, "#150f1e");
}
// A cat watching the noodle stall
rect(62, 132, 6, 4, "#1a1020"); rect(66, 129, 4, 4, "#1a1020"); set(66, 128, "#1a1020"); set(69, 128, "#1a1020");
set(67, 130, "#ffd34d"); set(68, 130, "#ffd34d"); for (let i = 0; i < 4; i++) set(61 - (i > 1 ? 1 : 0), 131 - i, "#1a1020");

// Emit: one path per colour, each row merged into runs
const byColor = new Map();
for (let y = 0; y < PH; y++) {
  let x = 0;
  while (x < PW) {
    const c = get(x, y);
    let e = x + 1;
    while (e < PW && get(e, y) === c) e++;
    const d = byColor.get(c) || "";
    byColor.set(c, d + `M${x} ${y}h${e - x}v1h${x - e}z`);
    x = e;
  }
}
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW * SCALE}" height="${PH * SCALE}" shape-rendering="crispEdges">
<title>Night Market</title>`);
for (const [c, d] of byColor) out.push(`<path fill="${c}" d="${d}"/>`);
out.push(`<text x="${PW - 4}" y="${PH - 3}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="3" fill="#fff" opacity="0.4">thira-gallery · 006</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${byColor.size} colours)`);
