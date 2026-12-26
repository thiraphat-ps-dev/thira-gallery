// 125 — Hangers in Fog
// A suspension bridge seen from the water. Towers, parabolic cables, hangers and deck truss are placed in
// metres and projected; each piece is then mixed towards the fog colour by its own distance, far to near.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12502;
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const FOG = [222, 226, 217], INK = [24, 44, 52];
const F = 700, VX = 352, HY = 652, EYE = 4;
const P = (x, y, z) => [VX + (F * x) / z, HY - (F * (y - EYE)) / z];
const S = (p) => `${f(p[0])} ${f(p[1])}`;
// Tone of a surface: its own lightness, then distance, then the thicker fog lying on the water
const col = (z, y = 60, light = 0) => {
  let t = Math.exp(-Math.max(0, z - 40) / 235) * (0.72 + 0.28 * clamp(y / 70)); t *= 1 - light;
  return "#" + FOG.map((c, i) => Math.round(c + (INK[i] - c) * t).toString(16).padStart(2, "0")).join("");
};

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Hangers in Fog</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c6c3"/><stop offset=".45" stop-color="#d3dad3"/><stop offset=".8" stop-color="#e6e8dd"/><stop offset="1" stop-color="#dfe3d9"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dde1d7"/><stop offset=".35" stop-color="#bccac7"/><stop offset="1" stop-color="#7f989b"/></linearGradient>
  <radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="300" cy="470" r="430"><stop offset="0" stop-color="#fff8e4" stop-opacity=".95"/><stop offset=".35" stop-color="#fbf1da" stop-opacity=".5"/><stop offset="1" stop-color="#f4ecd8" stop-opacity="0"/></radialGradient>
  <filter id="bank" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="26 13"/></filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5 2"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .12  0 0 0 0 .2  0 0 0 0 .22  0 0 0 -1.1 .62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect y="${HY - 6}" width="${W}" height="${H - HY + 6}" fill="url(#sea)"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>`);

// Far shore, a breath of a headland
push(`<g filter="url(#soft)"><path d="M-20 ${HY - 2}V612Q60 590 128 606Q190 612 232 630Q270 644 330 ${HY - 2}z" fill="#c9d2cc"/><path d="M-20 ${HY - 2}V634Q50 622 104 636Q150 646 210 ${HY - 2}z" fill="#bac6c2"/></g>`);

// Bridge, in metres
const XA = 60, XB = 86, DECK = 46, TOP = 147, SPAN = 440, T1 = 172, STEP = 10;
const towers = [T1, T1 + SPAN, T1 + 2 * SPAN];
const cableY = (z) => { const m = T1 - SPAN / 2 + Math.floor((z - T1 + SPAN) / SPAN) * SPAN, d = (z - m) / (SPAN / 2); return DECK + 11 + (TOP - DECK - 14) * d * d; };
const quad = (pts, c, x = "") => push(`<path d="M${pts.map(S).join("L")}z" fill="${c}"${x}/>`);
const line = (pts, c, w, x = "") => push(`<path d="M${pts.map(S).join("L")}" fill="none" stroke="${c}" stroke-width="${f(w)}"${x}/>`);
// a box in the world, showing the face to the water, the face to us and its underside
function box(x0, x1, y0, y1, z0, z1, lt = 0) {
  const c = (l) => col(z0, (y0 + y1) / 2, l + lt);
  if (y0 > EYE) quad([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], c(0));
  quad([P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], c(0.3));
  quad([P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], c(0.1));
}

function segment(z0, z1) { // one 10 m bay: deck, truss, hangers, cable on both sides
  const s = F / z0, m = (z0 + z1) / 2;
  if (z1 < 700) {
    line([P(XB, cableY(z0), z0), P(XB, DECK, z0)], col(m, 80, 0.4), Math.max(0.5, 0.16 * s));
  }
  line([P(XB, cableY(z0), z0), P(XB, cableY(m), m), P(XB, cableY(z1), z1)], col(m, 90, 0.3), Math.max(0.7, 0.7 * s));
  // deck underside, cross beam, stringers
  quad([P(XA, DECK - 6, z0), P(XB, DECK - 6, z0), P(XB, DECK - 6, z1), P(XA, DECK - 6, z1)], col(m, 60, 0.42));
  quad([P(XA, DECK - 6, z0), P(XB, DECK - 6, z0), P(XB, DECK - 6, z0 + 1.6), P(XA, DECK - 6, z0 + 1.6)], col(m, 60, 0.05));
  for (const x of [66, 73, 80]) quad([P(x, DECK - 6, z0), P(x + 0.9, DECK - 6, z0), P(x + 0.9, DECK - 6, z1), P(x, DECK - 6, z1)], col(m, 60, 0.18));
  line([P(XA, DECK - 6, z0), P(XB, DECK - 6, z1)], col(m, 60, 0.2), 0.35 * s);
  // side truss: light shows through between the members
  quad([P(XA, DECK - 6, z0), P(XA, DECK, z0), P(XA, DECK, z1), P(XA, DECK - 6, z1)], col(m, 60, 0.62));
  line([P(XA, DECK - 6, z0), P(XA, DECK, m), P(XA, DECK - 6, z1)], col(m, 60, 0.1), Math.max(0.5, 0.55 * s));
  line([P(XA, DECK - 6, z0), P(XA, DECK, z0)], col(m, 60, 0.05), Math.max(0.5, 0.5 * s));
  for (const [a, b] of [[DECK - 6.5, DECK - 5.4], [DECK - 0.3, DECK + 1.3]]) quad([P(XA, a, z0), P(XA, b, z0), P(XA, b, z1), P(XA, a, z1)], col(m, 60, 0));
  if (s > 1.6) { let d = ""; for (let k = 0; k < 5; k++) d += `M${S(P(XA, DECK + 1.3, z0 + k * 2))}L${S(P(XA, DECK + 3, z0 + k * 2))}`; push(`<path d="${d}" stroke="${col(m, 60, 0.15)}" stroke-width="${f(0.16 * s)}"/>`); line([P(XA, DECK + 3, z0), P(XA, DECK + 3, z1)], col(m, 60, 0.1), 0.28 * s); }
  if (Math.round((z0 - T1) / STEP) % 4 === 0 && s > 0.9) { // lamp posts
    line([P(XA + 1, DECK, z0), P(XA + 1, DECK + 11, z0), P(XA + 3.2, DECK + 12, z0)], col(m, 60, 0.1), 0.35 * s);
    const q = P(XA + 3.2, DECK + 11.6, z0); push(`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(1.9 * s)}" fill="#fff3cf" opacity=".5"/><circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(0.62 * s)}" fill="#fffbe9"/>`);
  }
  // near cable plane
  if (z1 < 700) {
    line([P(XA, cableY(z0), z0), P(XA, DECK, z0)], col(m, 90, 0.12), Math.max(0.55, 0.24 * s));
    if (s > 3) { const c = P(XA, cableY(z0), z0); push(`<path d="M${f(c[0] - 0.5 * s)} ${f(c[1])}h${f(s)}v${f(1.7 * s)}h${f(-s)}z" fill="${col(m, 90)}"/>`); }
  }
  line([P(XA, cableY(z0), z0), P(XA, cableY(m), m), P(XA, cableY(z1), z1)], col(m, 100, 0), Math.max(0.9, 1.05 * s));
}

function tower(z) {
  const s = F / z;
  const leg = (x, lt) => { // three setbacks
    for (const [y0, y1, w, d] of [[8, DECK - 6, 8, 9], [DECK - 6, 104, 6.8, 7.6], [104, 131, 5.8, 6.4], [131, TOP, 4.8, 5.2]]) {
      box(x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, lt);
      for (const k of [-0.17, 0.17]) quad([P(x + k * w - 0.45, y0 + 2, z - d / 2), P(x + k * w + 0.45, y0 + 2, z - d / 2), P(x + k * w + 0.45, y1 - 3, z - d / 2), P(x + k * w - 0.45, y1 - 3, z - d / 2)], col(z, (y0 + y1) / 2, 0.24 + lt));
      line([P(x - w / 2, y1, z - d / 2), P(x + w / 2, y1, z - d / 2)], col(z, 60, 0.45), 0.5 * s);
    }
    const q = P(x, TOP, z); push(`<path d="M${f(q[0] - 3 * s)} ${f(q[1])}q${f(3 * s)} ${f(-5.4 * s)} ${f(6 * s)} 0z" fill="${col(z, 100)}"/>`);
  };
  leg(XB, 0.1);
  // portal struts with arched undersides
  for (const [y, h] of [[62, 7], [98, 7], [124, 6], [138, 5]]) {
    const a = P(XA + 2.5, y + h, z - 2), b = P(XB - 2.5, y + h, z - 2), c = P(XB - 2.5, y - 4, z - 2), d = P(XA + 2.5, y - 4, z - 2);
    const m = [(c[0] + d[0]) / 2, P(0, y + 4.2, z - 2)[1]];
    push(`<path d="M${S(a)}L${S(b)}L${S(c)}Q${f(b[0] - 1.5 * s)} ${f(m[1])} ${S(m)}Q${f(a[0] + 1.5 * s)} ${f(m[1])} ${S(d)}z" fill="${col(z, y, 0.06)}"/>`);
    line([a, b], col(z, 60, 0.45), 0.6 * s);
  }
  leg(XA, 0);
}
function pier(z) {
  const s = F / z;
  box(XA - 9, XB + 9, 0, 8, z - 12, z + 12, 0.18);
  const a = P(XA - 9, 0, z - 12), b = P(XB + 9, 0, z - 12);
  line([P(XA - 9, 8, z - 12), P(XB + 9, 8, z - 12)], col(z, 60, 0.5), 0.6 * s);
  line([[a[0], a[1] - 1.1 * s], [b[0], b[1] - 1.1 * s]], col(z, 60, 0), 2.2 * s);
  // reflection, broken into sinking dashes
  let d = "";
  for (let k = 0; k < 46; k++) { const y = a[1] + (k / 46) ** 1.3 * 34 * s, w = (b[0] - a[0]) * r(0.12, 0.42) * (1 - k / 90), x = r(a[0] - s, b[0] + s - w); d += `M${f(x)} ${f(y)}h${f(w)}`; }
  push(`<path d="${d}" stroke="${col(z, 0, 0.25)}" stroke-width="${f(0.42 * s)}" stroke-linecap="round" opacity=".6"/>`);
}
const bank = (y, h, x0, x1, o) => push(`<path d="M${x0} ${y}Q${f((x0 + x1) / 2)} ${f(y - h)} ${x1} ${f(y - h * 0.1)}Q${f(x0 * 0.4 + x1 * 0.6)} ${f(y + h)} ${x0} ${y}z" fill="#e6e8de" opacity="${o}" filter="url(#bank)"/>`);

for (let k = Math.round((T1 + SPAN * 1.45 - T1) / STEP); k >= -14; k--) {
  const z0 = T1 + k * STEP, z1 = z0 + STEP;
  if (towers.includes(z1)) pier(z1);
  if (z0 < 26) break;
  segment(z0, z1);
  if (towers.includes(z0)) { tower(z0); if (z0 === towers[1]) bank(600, 46, 330, 640, 0.9); }
}
bank(566, 40, 500, 900, 0.85);

// Water: long slack strokes, wider and darker towards us, a lane of light on the left
let dark = "", lit = "";
for (let i = 0; i < 260; i++) {
  const t = rand() ** 1.4, y = HY + 5 + t * 145, w = r(14, 60) * (0.5 + 2.4 * t), x = r(-40, W);
  const lane = Math.abs(x + w / 2 - 300) < 60 + t * 150;
  const s = `M${f(x)} ${f(y)}q${f(w / 2)} ${f(r(-1.6, 1.6))} ${f(w)} 0`;
  if (lane && rand() < 0.8) lit += s; else dark += s;
}
push(`<path d="${dark}" fill="none" stroke="#5f7d83" stroke-width="1.5" stroke-linecap="round" opacity=".34"/><path d="${lit}" fill="none" stroke="#fffbee" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`);

// The one warm thing: a small red boat, its lamp lit
push(`<g transform="translate(236 712)">
<path d="M-66 9q40 5 74 3q34 2 62 -4M-48 17q34 4 60 2q26 2 40 -2M-34 26q24 3 44 1M-20 35h30" fill="none" stroke="#a8412f" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>
<path d="M-70 -22Q-30 -8 20 -10Q58 -12 82 -28Q78 -4 62 8Q0 13 -56 8Q-66 -4 -70 -22z" fill="#c8402c"/>
<path d="M-70 -22Q-30 -8 20 -10Q58 -12 82 -28L81 -22Q56 -6 20 -4Q-30 -2 -69 -16z" fill="#f6e9d2"/>
<path d="M-64 -2Q0 9 74 -4Q70 4 62 8Q0 13 -56 8z" fill="#7d2620"/>
<path d="M-42 -14V-42H-6L0 -11Q-20 -10 -42 -14z" fill="#f1e4cc"/><path d="M-6 -42L0 -11L-10 -11V-42z" fill="#c9bda6"/><path d="M-47 -46H-1V-41H-47z" fill="#2c4a52"/><path d="M-36 -36h10v11h-10zM-22 -36h10v11h-10z" fill="#ffe08a"/>
<path d="M-26 -46V-96M-26 -90L64 -22M-26 -90L-66 -22" fill="none" stroke="#2c4a52" stroke-width="2"/>
<circle cx="-26" cy="-98" r="16" fill="#ffdf8c" opacity=".35"/><circle cx="-26" cy="-98" r="4.5" fill="#fff4cc"/>
<path d="M30 -12L31 -30Q37 -37 43 -30L45 -12z" fill="#20363d"/><circle cx="37.500" cy="-39" r="5" fill="#20363d"/><path d="M41 -28L54 -23L74 -46" fill="none" stroke="#20363d" stroke-width="2.6" stroke-linecap="round"/><path d="M74 -46Q92 -30 96 6" fill="none" stroke="#20363d" stroke-width=".8"/>
</g>`);
// gulls between the hangers and the sun
for (const [x, y, s] of [[180, 300, 1], [236, 262, 0.7], [128, 352, 0.6], [416, 214, 0.55]]) push(`<path d="M${x - 20 * s} ${y - 7 * s}Q${x - 8 * s} ${y - 12 * s} ${x} ${y}Q${x + 9 * s} ${y - 13 * s} ${x + 24 * s} ${y - 9 * s}Q${x + 10 * s} ${y - 8 * s} ${x + 1 * s} ${y + 4 * s}Q${x - 8 * s} ${y - 7 * s} ${x - 20 * s} ${y - 7 * s}z" fill="#5c7479"/>`);

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".2"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#0f2228" opacity="0.4">thira-gallery · 125</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
