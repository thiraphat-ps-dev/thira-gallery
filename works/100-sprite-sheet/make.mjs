// 100 — Sprite Sheet
// An 8-bit sprite sheet of six original characters, 16×16 each, five frames per row
// (idle, idle, move, move, hit). Sprites are built from small shape routines with automatic
// shading and a one-pixel outline, then laid out on transparency checkers. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10010;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const W = 1200, H = 800, N = 16, OUT = "#1a1c2c";

// ---- tiny raster toolkit
const blank = () => Array.from({ length: N }, () => Array(N).fill(null));
const px = (g, x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c; };
const rect = (g, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(g, x + i, y + j, c); };
function ell(g, cx, cy, rx, ry, [base, shade, light], clip = () => true) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    if (nx * nx + ny * ny > 1 || !clip(x, y)) continue;
    let c = base;
    if (nx * 0.45 + ny * 0.85 > 0.5) c = shade;
    if (light && (nx + 0.42) ** 2 + (ny + 0.48) ** 2 < 0.07) c = light;
    g[y][x] = c;
  }
}
function outline(g) {
  const o = g.map((r) => r.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== OUT)) o[y][x] = OUT;
  }
  return o;
}
const hit = (g) => g.map((r) => r.map((c) => (c === null ? null : c === OUT ? "#e43b44" : "#ffffff")));

// ---- characters
const P = {
  slime: ["#5ac54f", "#33984b", "#b6f28a"], mush: ["#e43b44", "#a82838", "#ff8a8a"], stem: ["#f2dfb6", "#d0ac7e", null],
  ghost: ["#c7b6f2", "#8f7fd0", "#ffffff"], metal: ["#a3b0c2", "#6a7a90", "#e2e8f0"], cat: ["#f2a65a", "#c46a2e", "#ffd8a8"],
  bird: ["#4aa3e8", "#2a6fb8", "#a8e0ff"], belly: ["#fff1c8", "#e8cf98", null],
};
const chars = [];
chars.push(["GLOOP", "slime", (f) => {
  const g = blank();
  const [cy, rx, ry, lift] = [[11, 6, 4.5, 0], [11.6, 6.7, 3.9, 0], [10, 5, 5.6, 0], [7.5, 5.4, 5, 1]][f];
  if (lift) rect(g, 5, 14, 6, 1, "#3a3f52");
  ell(g, 8, cy, rx, ry, P.slime);
  const ey = Math.round(cy - 1);
  rect(g, 5, ey, 1, 2, OUT); rect(g, 10, ey, 1, 2, OUT); px(g, 7, ey + 2, OUT); px(g, 8, ey + 2, OUT);
  return outline(g);
}]);
chars.push(["CAPLET", "mushroom", (f) => {
  const g = blank();
  const dy = f === 1 ? 1 : 0;
  rect(g, 5, 7 + dy, 6, 6 - dy, P.stem[0]); rect(g, 9, 8 + dy, 2, 5 - dy, P.stem[1]);
  ell(g, 8, 6.8 + dy, 7, 5, P.mush, (x, y) => y <= 7 + dy);
  for (const [x, y] of [[4, 4], [7, 3], [10, 5], [12, 4]]) { px(g, x, y + dy, "#fff7e8"); if (x < 11) px(g, x + 1, y + dy, "#fff7e8"); }
  px(g, 6, 9 + dy, OUT); px(g, 9, 9 + dy, OUT); px(g, 7, 11, "#d0ac7e");
  const feet = [[[4, 13], [9, 13]], [[4, 13], [9, 13]], [[3, 13], [10, 12]], [[5, 12], [9, 13]]][f];
  for (const [x, y] of feet) rect(g, x, y, 3, 2, "#7a4a2a");
  return outline(g);
}]);
chars.push(["WISP", "ghost", (f) => {
  const g = blank();
  const by = [0, -1, 0, -1][f], lean = f >= 2 ? (f === 2 ? 1 : -1) : 0;
  ell(g, 8 + lean * 0.5, 7 + by, 6, 6, P.ghost, (x, y) => y <= 8 + by);
  rect(g, 2, 8 + by, 12, 4, P.ghost[0]); rect(g, 10, 8 + by, 4, 4, P.ghost[1]);
  for (let x = 2; x < 14; x++) if ((x + f) % 4 < 2) px(g, x, 12 + by, x > 9 ? P.ghost[1] : P.ghost[0]);
  rect(g, 5 + lean, 6 + by, 2, 3, OUT); rect(g, 9 + lean, 6 + by, 2, 3, OUT); px(g, 5 + lean, 6 + by, "#fff"); px(g, 9 + lean, 6 + by, "#fff");
  px(g, 4 + lean, 9 + by, "#f28ab0"); px(g, 11 + lean, 9 + by, "#f28ab0");
  return outline(g);
}]);
chars.push(["BOLT-7", "robot", (f) => {
  const g = blank();
  const bob = f === 1 ? 1 : 0;
  rect(g, 4, 3 + bob, 8, 6, P.metal[0]); rect(g, 10, 3 + bob, 2, 6, P.metal[1]); rect(g, 4, 3 + bob, 6, 1, P.metal[2]);
  rect(g, 5, 5 + bob, 6, 2, "#24304a"); px(g, 6, 5 + bob, "#3ff0ff"); px(g, 9, 5 + bob, "#3ff0ff");
  px(g, 8, 2 + bob, "#6a7a90"); px(g, 8, 1 + bob, [ "#ff5a5a", "#ffd34d", "#ff5a5a", "#5aff8a"][f]);
  rect(g, 5, 9 + bob, 6, 4 - bob, P.metal[0]); rect(g, 9, 9 + bob, 2, 4 - bob, P.metal[1]); px(g, 7, 10 + bob, "#ffd34d");
  const arm = f >= 2 ? (f === 2 ? -1 : 1) : 0;
  rect(g, 3, 9 + bob + arm, 1, 3, P.metal[1]); rect(g, 12, 9 + bob - arm, 1, 3, P.metal[1]);
  rect(g, 3, 13, 10, 2, "#3a3f52");
  for (let x = 3; x < 13; x++) if ((x + f) % 3 === 0) px(g, x, 13, "#6a7a90");
  return outline(g);
}]);
chars.push(["MISO", "cat", (f) => {
  const g = blank();
  const tail = [[12, 11], [13, 10], [13, 9], [13, 8], [12, 7]];
  const sw = f === 1 ? 1 : 0;
  for (const [x, y] of tail) px(g, x + (y < 9 ? sw : 0), y, P.cat[1]);
  ell(g, 8, 11.5, 4.6, 3.1, P.cat);
  for (const x of [7, 9]) px(g, x, 10, P.cat[1]);
  ell(g, 6.5, 6.5, 4, 3.6, P.cat);
  for (const [x, y] of [[3, 2], [3, 3], [4, 3], [9, 2], [9, 3], [8, 3]]) px(g, x, y, P.cat[0]);
  px(g, 3, 3, "#f28ab0"); px(g, 9, 3, "#f28ab0");
  if (f === 1) { px(g, 4, 6, OUT); px(g, 5, 6, OUT); px(g, 7, 6, OUT); px(g, 8, 6, OUT); } else { rect(g, 4, 5, 1, 2, OUT); rect(g, 8, 5, 1, 2, OUT); }
  px(g, 6, 7, "#f28ab0");
  const legs = [[5, 6, 9, 10], [5, 6, 9, 10], [4, 6, 10, 11], [5, 7, 8, 10]][f];
  for (const x of legs) px(g, x, 14, P.cat[1]);
  return outline(g);
}]);
chars.push(["PEEP", "bird", (f) => {
  const g = blank();
  const by = f === 3 ? -2 : f === 2 ? -1 : 0;
  ell(g, 8, 9 + by, 5.2, 4.6, P.bird);
  ell(g, 9, 10.6 + by, 3.2, 2.6, P.belly);
  px(g, 13, 8 + by, "#ffb03a"); px(g, 14, 8 + by, "#ffb03a"); px(g, 13, 9 + by, "#e07a1a");
  if (f === 1) rect(g, 9, 7 + by, 2, 1, OUT); else { rect(g, 10, 6 + by, 1, 2, OUT); px(g, 9, 6 + by, "#fff"); }
  const wy = f >= 2 ? (f === 2 ? 6.5 : 7.2) : 9.5;
  ell(g, 5.5, wy + by, 2.8, f >= 2 ? 2.4 : 1.7, [P.bird[1], "#1c4f8a", null]);
  if (by === 0) { px(g, 7, 14, "#ffb03a"); px(g, 9, 14, "#ffb03a"); } else { px(g, 7, 13 + by + 1, "#ffb03a"); px(g, 9, 13 + by + 1, "#ffb03a"); }
  px(g, 3, 7 + by, P.bird[0]); px(g, 2, 6 + by, P.bird[0]); px(g, 2, 7 + by, P.bird[1]);
  return outline(g);
}]);

// ---- emit a grid as merged rectangles, grouped by colour
function spriteSVG(g, x0, y0, s) {
  const by = new Map();
  for (let y = 0; y < N; y++) {
    let x = 0;
    while (x < N) {
      const c = g[y][x];
      let e = x + 1;
      while (e < N && g[y][e] === c) e++;
      if (c) by.set(c, (by.get(c) || "") + `M${x} ${y}h${e - x}v1h${x - e}z`);
      x = e;
    }
  }
  return `<g transform="translate(${x0} ${y0}) scale(${s})">${[...by].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("")}</g>`;
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">
<title>Sprite Sheet</title>
<defs><pattern id="chk" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#2b2f45"/><rect width="5" height="5" fill="#333852"/><rect x="5" y="5" width="5" height="5" fill="#333852"/></pattern>
<pattern id="chk2" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#2b2f45"/><rect width="16" height="16" fill="#333852"/><rect x="16" y="16" width="16" height="16" fill="#333852"/></pattern></defs>
<rect width="${W}" height="${H}" fill="#1d2033"/>`);
const MONO = `font-family="ui-monospace, Menlo, monospace"`;
out.push(`<g ${MONO} fill="#f4f4f4"><text x="48" y="58" font-size="22" letter-spacing="3">SPRITESHEET</text><text x="250" y="58" font-size="13" fill="#8b93b8">chars.png · 16×16 cells · ×5 · 6 rows × 5 frames</text></g>`);
const FX = 230, FY = 86, CS = 92, RH = 112;
["IDLE·0", "IDLE·1", "MOVE·0", "MOVE·1", "HIT"].forEach((t, i) => out.push(`<text x="${FX + i * (CS + 14) + CS / 2}" y="${FY + 8}" text-anchor="middle" ${MONO} font-size="11" fill="#8b93b8">${t}</text>`));
chars.forEach(([name, kind, fn], r) => {
  const y = FY + 20 + r * RH;
  out.push(`<text x="48" y="${y + 44}" ${MONO} font-size="18" fill="#f4f4f4" letter-spacing="2">${name}</text><text x="48" y="${y + 64}" ${MONO} font-size="11" fill="#8b93b8">${String(r).padStart(2, "0")} · ${kind}</text>`);
  for (let f = 0; f < 5; f++) {
    const x = FX + f * (CS + 14);
    const g = f < 4 ? fn(f) : hit(fn(0));
    out.push(`<rect x="${x}" y="${y}" width="${CS}" height="${CS}" fill="url(#chk)"/><rect x="${x}" y="${y}" width="${CS}" height="${CS}" fill="none" stroke="#4a5070" stroke-width="1"/>`);
    out.push(spriteSVG(g, x + 6, y + 6, 5));
    out.push(`<text x="${x + CS - 4}" y="${y + CS - 4}" text-anchor="end" ${MONO} font-size="9" fill="#6a7090">${r * 5 + f}</text>`);
  }
});
// big preview + palette
const PX = 800, PY = 106, PS = 22;
out.push(`<rect x="${PX}" y="${PY}" width="${PS * N}" height="${PS * N}" fill="url(#chk2)"/>`);
out.push(spriteSVG(chars[4][2](0), PX, PY, PS));
let gl = "";
for (let i = 0; i <= N; i++) gl += `M${PX + i * PS} ${PY}v${PS * N}M${PX} ${PY + i * PS}h${PS * N}`;
out.push(`<path d="${gl}" stroke="#000" stroke-opacity="0.18" stroke-width="1"/><rect x="${PX}" y="${PY}" width="${PS * N}" height="${PS * N}" fill="none" stroke="#8b93b8"/>`);
out.push(`<text x="${PX}" y="${PY - 12}" ${MONO} font-size="12" fill="#8b93b8">PREVIEW · MISO idle·0 · ×22</text>`);
const pal = [OUT, "#f4f4f4", ...new Set(Object.values(P).flat().filter(Boolean)), "#3a3f52", "#7a4a2a", "#3ff0ff", "#ffd34d", "#f28ab0", "#ffb03a", "#e43b44"];
const uniq = [...new Set(pal)].slice(0, 32);
uniq.forEach((c, i) => out.push(`<rect x="${PX + (i % 16) * 22}" y="${PY + PS * N + 34 + Math.floor(i / 16) * 22}" width="20" height="20" fill="${c}" stroke="#0c0d16"/>`));
out.push(`<text x="${PX}" y="${PY + PS * N + 26}" ${MONO} font-size="12" fill="#8b93b8">PALETTE · ${uniq.length} colours</text>`);
out.push(`<text x="1188" y="790" text-anchor="end" ${MONO} font-size="12" fill="#fff" opacity="0.4">thira-gallery · 100</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
