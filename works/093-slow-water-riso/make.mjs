// 093 — Slow Water (riso)
// A two-colour risograph print: fluorescent pink and blue, each its own halftone screen at its own
// angle, overprinted with multiply and knocked slightly out of register. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9303;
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
const PINK = "#ff48b0", BLUE = "#0078bf", PAPER = "#f4eee2";

// ---- fish as an analytic shape (so the outline and the halftone agree)
function makeFish(cx, cy, ang, L, wd, bend) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const hw = (u) => {
    if (u < 0 || u > 1.16) return -1;
    if (u < 0.3) return wd * Math.pow(u / 0.3, 0.55);
    if (u < 0.85) return wd * (1 - Math.pow((u - 0.3) / 0.55, 1.5) * 0.86);
    const t = (u - 0.85) / 0.31; return wd * (0.14 + 0.8 * Math.pow(t, 0.8));
  };
  const local = (x, y) => {
    const dx = x - cx, dy = y - cy;
    const u = (dx * ca + dy * sa) / L + 0.5;
    const v = (-dx * sa + dy * ca) / L;
    return [u, v - bend * (u - 0.35) ** 2];
  };
  const world = (u, v) => { v += bend * (u - 0.35) ** 2; const a = (u - 0.5) * L, b = v * L; return [cx + a * ca - b * sa, cy + a * sa + b * ca]; };
  const inside = (x, y) => { const [u, v] = local(x, y); const h = hw(u); return h > 0 && Math.abs(v) < h ? [u, v / h] : null; };
  let top = [], bot = [];
  for (let u = 0; u <= 1.16; u += 0.01) { const h = Math.max(0, hw(u)); top.push(world(u, h)); bot.push(world(u, -h)); }
  const tailNotch = world(1.02, 0);
  const pts = [...top, tailNotch, ...bot.reverse()];
  const path = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  const fin = (u, side) => { const [x0, y0] = world(u, side * hw(u) * 0.8), [x1, y1] = world(u + 0.12, side * (hw(u) + 0.12)), [x2, y2] = world(u + 0.16, side * hw(u + 0.16) * 0.7); return `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}Z`; };
  const eye = world(0.12, 0.045);
  return { inside, local, world, path, fins: fin(0.3, 1) + fin(0.3, -1) + fin(0.62, 1), eye, hw };
}
const fishA = makeFish(600, 380, -0.42, 470, 0.17, -0.3); // pink
const fishB = makeFish(640, 560, Math.PI - 0.2, 400, 0.17, 0.35); // blue

const ripples = [[300, 600], [930, 230], [700, 520]];
const pads = [[130, 470, 64, 0.4], [1030, 600, 90, 2.2], [1080, 380, 46, 4.1], [250, 690, 52, 1.0]];
const inPad = (x, y) => pads.find(([px, py, r, a]) => { const d = Math.hypot(x - px, y - py); if (d > r) return false; let t = Math.atan2(y - py, x - px) - a; t = Math.atan2(Math.sin(t), Math.cos(t)); return Math.abs(t) > 0.22; });

const NZ = Array.from({ length: 4096 }, () => rand());
const hsh = (i, j) => NZ[((i * 73856093) ^ (j * 19349663)) & 4095];
function blob(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, s = (t) => t * t * (3 - 2 * t);
  const a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}
// ---- tone functions (0 = paper, 1 = solid)
function tonePink(x, y) {
  const f = fishA.inside(x, y);
  if (f) {
    const [u, v] = f;
    const blotch = u > 0.08 && u < 0.85 && blob(x * 0.012, y * 0.012) > 0.55 ? 0.6 : 0;
    return Math.min(1, 0.2 + 0.4 * (1 - (v + 1) / 2) + (u > 0.85 ? 0.2 : 0) + blotch);
  }
  const dSun = Math.hypot(x - 1010, y - 150);
  if (dSun < 150) return 0.08 + 0.5 * (1 - dSun / 150);
  return 0;
}
function toneBlue(x, y) {
  const f = fishB.inside(x, y);
  if (f) { const [u, v] = f; return Math.min(1, 0.22 + 0.4 * ((v + 1) / 2) + (u > 0.85 ? 0.2 : 0) + (u > 0.08 && u < 0.85 && blob(x * 0.014 + 9, y * 0.014) > 0.58 ? 0.55 : 0)); }
  if (inPad(x, y)) return 0.62;
  let t = 0.02 + 0.08 * (y / H);
  for (const [rx, ry] of ripples) { const d = Math.hypot(x - rx, y - ry); t += 0.22 * Math.pow(Math.max(0, Math.cos(d * 0.05)), 4) * Math.exp(-d / 300); }
  if (y > 728) t *= Math.max(0, 1 - (y - 728) / 14);
  // pink fish shadow on the water
  if (fishA.inside(x - 22, y - 30)) t += 0.18;
  return Math.min(1, t);
}

// ---- halftone: rotated dot grid, dots grouped by size into round-capped zero-length strokes
function halftone(tone, angleDeg, pitch, ox, oy) {
  const a = (angleDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const LV = 10, groups = Array.from({ length: LV }, () => ({ d: "", px: 0, py: 0, any: false }));
  const R = Math.hypot(W, H);
  for (let j = -R / pitch; j < R / pitch; j++) for (let i = -R / pitch; i < R / pitch; i++) {
    const x = Math.round(W / 2 + (i * ca - j * sa) * pitch + ox), y = Math.round(H / 2 + (i * sa + j * ca) * pitch + oy);
    if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
    const t = tone(x, y);
    if (t < 0.04) continue;
    const lv = Math.min(LV - 1, Math.floor(Math.sqrt(t) * LV));
    const g = groups[lv];
    g.d += g.any ? `m${x - g.px} ${y - g.py}h0` : `M${x} ${y}h0`;
    g.px = x; g.py = y; g.any = true;
  }
  return groups.map((g, lv) => (g.any ? `<path d="${g.d}" stroke-width="${(((lv + 0.5) / LV) * pitch * 1.22).toFixed(2)}"/>` : "")).join("");
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Slow Water</title>
<defs>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.35 0 0 0 0 0.3 0 0 0 0 0.25 0 0 0 0.22 -0.06"/></filter>
<filter id="patchy" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0.35 0 0 0 0.72"/></filter>
<mask id="ink" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff" filter="url(#patchy)"/></mask>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>`);

// BLUE drum
out.push(`<g style="mix-blend-mode:multiply" mask="url(#ink)">`);
out.push(`<g stroke="${BLUE}" stroke-linecap="round" fill="none">${halftone(toneBlue, 15, 10, 0, 0)}</g>`);
out.push(`<g fill="none" stroke="${BLUE}" stroke-width="3.2" stroke-linejoin="round"><path d="${fishB.path}"/><path d="${fishB.fins}" fill="${BLUE}"/></g>`);
for (const [px, py, r, a] of pads) {
  const a0 = a + 0.22, a1 = a + Math.PI * 2 - 0.22;
  out.push(`<path d="M${px} ${py}L${(px + r * Math.cos(a0)).toFixed(1)} ${(py + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 1 1 ${(px + r * Math.cos(a1)).toFixed(1)} ${(py + r * Math.sin(a1)).toFixed(1)}Z" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`);
}
out.push(`<circle cx="${fishA.eye[0].toFixed(1)}" cy="${fishA.eye[1].toFixed(1)}" r="5" fill="${BLUE}"/>`);
out.push(`<g fill="${BLUE}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="700"><text x="64" y="128" font-size="96" letter-spacing="-3">SLOW</text><text x="64" y="214" font-size="96" letter-spacing="-3">WATER</text>
<text x="66" y="250" font-size="15" font-weight="400" letter-spacing="1.5">TWO FISH, ONE POND, NO HURRY</text></g>`);
out.push(`<g fill="${BLUE}" font-family="ui-monospace, Menlo, monospace" font-size="13"><text x="64" y="760">2-colour risograph · fluorescent pink / blue · 10 lpi screens at 75° and 15°</text></g>`);
out.push(`</g>`);

// PINK drum, out of register
out.push(`<g style="mix-blend-mode:multiply" mask="url(#ink)"><g transform="translate(6 -4) rotate(0.35 600 400)">`);
out.push(`<g stroke="${PINK}" stroke-linecap="round" fill="none">${halftone(tonePink, 75, 10, 3, 2)}</g>`);
out.push(`<g fill="none" stroke="${PINK}" stroke-width="3.2" stroke-linejoin="round"><path d="${fishA.path}"/><path d="${fishA.fins}" fill="${PINK}"/></g>`);
out.push(`<circle cx="1010" cy="150" r="150" fill="none" stroke="${PINK}" stroke-width="3"/>`);
out.push(`<circle cx="${fishB.eye[0].toFixed(1)}" cy="${fishB.eye[1].toFixed(1)}" r="5" fill="${PINK}"/>`);
out.push(`<rect x="64" y="262" width="250" height="10" fill="${PINK}"/>`);
out.push(`<text x="1136" y="760" text-anchor="end" fill="${PINK}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="700" font-size="22">ed. 40</text>`);
out.push(`</g></g>`);
out.push(`<rect width="${W}" height="${H}" filter="url(#grain)"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#333" opacity="0.4">thira-gallery · 093</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
