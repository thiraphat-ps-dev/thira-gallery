// 158 — Leaving
// A dandelion clock in fine white line on teal. Seeds sit on a fibonacci sphere and are projected
// from 3D; the side facing the wind's exit is already bare, and those seeds are in the air.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15801;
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
const lerp = (a, b, t) => a + (b - a) * t;
// Straight-segment path through points
const line = (pts, close = false) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + (close ? "Z" : "");

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Leaving</title>`);

const CX = 372, CY = 336, WARM = "#fff4d6";
push(`<defs>
<radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="330" cy="250" r="980"><stop offset="0" stop-color="#3fa7a0"/><stop offset="0.3" stop-color="#1b7d80"/><stop offset="0.65" stop-color="#0b5059"/><stop offset="1" stop-color="#052a34"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#e9fff0" stop-opacity="0.42"/><stop offset="0.6" stop-color="#bff0dc" stop-opacity="0.14"/><stop offset="1" stop-color="#bff0dc" stop-opacity="0"/></radialGradient>
<radialGradient id="core" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fdf0c8"/><stop offset="0.6" stop-color="#c9bd7c"/><stop offset="1" stop-color="#5f7a4e"/></radialGradient>
<linearGradient id="stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8e6a8"/><stop offset="0.4" stop-color="#8fb07a"/><stop offset="1" stop-color="#2f6a5c"/></linearGradient>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
// far, unfocused clocks and grass
push(`<g filter="url(#blur)" opacity="0.5"><circle cx="968" cy="640" r="66" fill="#8fd6c8" opacity="0.4"/><circle cx="968" cy="640" r="40" fill="#c8f2e2" opacity="0.35"/><path d="M968 700Q960 760 966 820M120 830Q90 700 30 620M700 830Q730 700 800 640M800 830Q800 740 760 690M1130 830Q1120 720 1170 640" stroke="#8fd6c8" stroke-width="7" fill="none" opacity="0.45"/></g>`);
push(`<circle cx="${CX}" cy="${CY}" r="390" fill="url(#glow)"/>`);

// ---- stem and the reflexed bracts under the head
push(`<path d="M${CX - 8} ${CY + 24}C${CX - 2} 520 ${CX - 34} 660 ${CX - 60} 820L${CX - 36} 820C${CX - 14} 660 ${CX + 18} 520 ${CX + 10} ${CY + 24}Z" fill="url(#stem)"/>`);

const dirs = [], N = 170;
for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 2, q = Math.sqrt(1 - y * y), t = i * 2.39996; dirs.push([Math.cos(t) * q, y, Math.sin(t) * q]); }
const gone = ([x, y, z]) => x * 0.86 - y * 0.3 + z * 0.4 > 0.42 + r(-0.1, 0.1) || y > 0.9;
const seeds = dirs.filter((d) => !gone(d)).sort((a, b) => a[2] - b[2]);

// one seed in 3D: base point, direction, size. Returns path strings for hairs, stalk and achene
function seed(o, d, s, hairs, barbs = 0) {
  const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const u0 = cross(d, up), l = Math.hypot(...u0), u = u0.map((v) => v / l), v = cross(d, u);
  const at = (k, a = 0, q = 0) => { const p = [0, 1, 2].map((i) => o[i] + d[i] * k * s + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * q * s), z = 1100 / (1100 - p[2]); return [CX + (p[0]) * z, CY + p[1] * z]; };
  let h = "", b = "";
  const w0 = r(0, 1), hub = at(1);
  for (let i = 0; i < hairs; i++) {
    const a = w0 + i / hairs * 6.283 + r(-0.07, 0.07), q = r(0.44, 0.53), lift = r(0.1, 0.24), e = at(1 + lift, a, q), m = at(1 + lift * 0.25, a, q * 0.55);
    h += `M${f(hub[0])} ${f(hub[1])}Q${f(m[0])} ${f(m[1])} ${f(e[0])} ${f(e[1])}`;
    for (let j = 0; j < barbs; j++) { const k = 0.3 + 0.68 * j / barbs, p = at(1 + lift * k * k, a, q * k), g = at(1 + lift * k * k + 0.03, a + (j % 2 ? 0.09 : -0.09), q * k + 0.035); b += `M${f(p[0])} ${f(p[1])}L${f(g[0])} ${f(g[1])}`; }
  }
  return { h, b, beak: `M${at(0.2).map(f).join(" ")}L${hub.map(f).join(" ")}`, foot: at(0), top: at(0.22), hub };
}
const achene = (a, b, w) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, nx = -y / l * w, ny = x / l * w, m = [lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6)]; return `M${f(a[0])} ${f(a[1])}L${f(m[0] + nx)} ${f(m[1] + ny)}L${f(b[0])} ${f(b[1])}L${f(m[0] - nx)} ${f(m[1] - ny)}Z`; };

// ---- the clock, far hemisphere, core, near hemisphere
function shell(list, bands) {
  const n = Math.ceil(list.length / bands);
  for (let k = 0; k < bands; k++) {
    let h = "", s = "", a = "", c = ""; const part = list.slice(k * n, (k + 1) * n); if (!part.length) continue;
    for (const d of part) { const q = seed(d.map((v) => v * 34), d, 168, 24); h += q.h; s += q.beak; a += achene(q.foot, q.top, 2.5); c += `M${f(q.hub[0])} ${f(q.hub[1])}h.1`; }
    const z = part[Math.floor(part.length / 2)][2], o = 0.32 + 0.3 * (z + 1);
    push(`<g fill="none" stroke-linecap="round" opacity="${f(o)}"><path d="${s}" stroke="#e6efc4" stroke-width="1.3"/><path d="${h}" stroke="${z > 0 ? "#ffffff" : "#bfeee0"}" stroke-width="${f(0.8 + 0.25 * z)}"/><path d="${c}" stroke="${WARM}" stroke-width="4"/><path d="${a}" fill="${z > 0 ? "#d99a4a" : "#8f8a50"}"/></g>`);
  }
}
shell(seeds.filter((d) => d[2] < 0), 4);
let br = ""; for (let i = 0; i < 9; i++) { const k = -1 + i / 4, x = CX + k * 24; br += `M${f(x - 5)} ${CY + 24}Q${f(x + k * 22)} ${CY + 40} ${f(x + k * 30)} ${f(CY + 84 - Math.abs(k) * 20)}Q${f(x + k * 10 + 5)} ${CY + 52} ${f(x + 6)} ${CY + 24}Z`; }
push(`<path d="${br}" fill="#8fb07a" stroke="#2f6a5c" stroke-width="1"/><circle cx="${CX}" cy="${CY}" r="36" fill="url(#core)"/>`);
let pits = ""; for (const d of dirs) if (d[2] > 0.05) pits += `M${f(CX + d[0] * 34)} ${f(CY + d[1] * 34)}h.1`;
push(`<path d="${pits}" stroke="#5a5a34" stroke-width="3.2" stroke-linecap="round" opacity="0.75"/>`);
shell(seeds.filter((d) => d[2] >= 0), 5);

// ---- in the air: [x, y, size, lean in degrees, turn toward viewer]
const free = [[640, 262, 120, 24, 0.2], [628, 420, 112, 50, 0.3], [730, 340, 124, 34, -0.2], [742, 188, 116, 16, 0.4], [838, 276, 138, 30, 0.35], [812, 452, 120, 46, 0.1], [890, 130, 130, 12, 0.3], [958, 372, 156, 36, 0.4], [1040, 214, 170, 22, 0.25], [700, 90, 86, 20, 0.2], [1000, 60, 80, 24, 0.3], [560, 150, 92, 30, 0.1]];
const fly = ([x, y, s, lean, z], hairs, barbs, wh, op) => {
  const a = lean * Math.PI / 180, d0 = [Math.sin(a), -Math.cos(a), z], l = Math.hypot(...d0), d = d0.map((v) => v / l);
  const q = seed([x - CX, y - CY + s * 0.5, 0], d, s, hairs, barbs);
  push(`<g fill="none" stroke-linecap="round" opacity="${op}"><path d="${q.beak}" stroke="#eef2cc" stroke-width="${f(wh * 1.7)}"/><path d="${q.h}" stroke="#ffffff" stroke-width="${wh}"/>${barbs ? `<path d="${q.b}" stroke="#d9fff2" stroke-width="${f(wh * 0.55)}" opacity="0.8"/>` : ""}<circle cx="${f(q.hub[0])}" cy="${f(q.hub[1])}" r="${f(s * 0.017)}" fill="${WARM}"/><path d="${achene(q.foot, q.top, s * 0.032)}" fill="#e0a04c" stroke="#7a4a1c" stroke-width="${f(s * 0.006)}"/><path d="${line([q.foot, q.top])}" stroke="#8a5420" stroke-width="${f(s * 0.008)}"/></g>`);
};
free.forEach((q) => fly(q, 30, 3, 1, f(0.6 + q[2] / 480)));
// the nearest one, large enough to see the barbs on every hair
fly([850, 635, 330, 30, 0.42], 56, 11, 1.7, 1);
// dust
let du = ""; for (let i = 0; i < 90; i++) { const x = r(480, W); du += `<circle cx="${f(x)}" cy="${f(r(20, 700))}" r="${f(r(0.6, 1.9))}"/>`; }
push(`<g fill="${WARM}" opacity="0.5">${du}</g>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 158</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
