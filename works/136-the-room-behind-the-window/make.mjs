// 136 — The Room Behind the Window
// An iris, very close. Around three thousand fibres run from the pupil to the limbus, each one wavering with
// neighbouring noise and steering round the dark crypts; a paned window and a figure sit in the reflection.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13605;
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
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], t)));
const out = [];
const push = (s) => out.push(s);

const CX = 560, CY = 430, RP = 128, RC = 226, RI = 472; // pupil, collarette, iris edge
const TAU = Math.PI * 2;
const G = Array.from({ length: 4096 }, () => rand());
const nz = (x, y) => { // value noise, periodic in x with period 64
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = (t) => t * t * (3 - 2 * t);
  const g = (a, b) => G[((a & 63) << 6) | (b & 63)];
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), s(u)), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), s(u)), s(v)) * 2 - 1;
};
const rn = (a, d, n, oy = 0) => nz(((a / TAU + 2) % 1) * n, d * 4 + oy); // n must divide 64
const pupilR = (a) => RP + 2.6 * rn(a, 0, 16, 9) + 1.2 * rn(a, 0, 64, 5);
const collR = (a) => RC + 17 * rn(a, 0, 16, 3) + 9 * rn(a, 0, 32, 21);
const at = (a, d) => [CX + Math.cos(a) * d, CY + Math.sin(a) * d];

// crypts: lozenge holes in the outer weave, mostly touching the collarette
const crypts = [];
for (let i = 0; i < 400 && crypts.length < 46; i++) {
  const a = r(0, TAU), inner = rand() < 0.62, d = inner ? collR(a) + r(18, 46) : r(RC + 60, RI - 70);
  const len = inner ? r(20, 44) : r(12, 30), w = len * r(0.24, 0.42);
  if (crypts.every((c) => Math.hypot(...at(a, d).map((v, k) => v - at(c.a, c.d)[k])) > (len + c.len) * 0.95)) crypts.push({ a, d, len, w });
}
const wrap = (a) => a - TAU * Math.round(a / TAU);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Room Behind the Window</title>
<defs>
  <radialGradient id="base" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${RI}">
    <stop offset="0.26" stop-color="#5a2508"/><stop offset="0.34" stop-color="#a4520f"/><stop offset="0.44" stop-color="#c07a1c"/><stop offset="0.52" stop-color="#7c7a2c"/><stop offset="0.66" stop-color="#3f6f55"/><stop offset="0.84" stop-color="#235257"/><stop offset="0.95" stop-color="#12303b"/><stop offset="1" stop-color="#0a1a24"/>
  </radialGradient>
  <radialGradient id="pupil" cx="0.5" cy="0.5" r="0.5"><stop offset="0.8" stop-color="#050406"/><stop offset="0.96" stop-color="#0b0706"/><stop offset="1" stop-color="#1c0d06"/></radialGradient>
  <radialGradient id="edge" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${RI + 46}"><stop offset="0.76" stop-color="#081722" stop-opacity="0"/><stop offset="0.88" stop-color="#081722" stop-opacity="0.72"/><stop offset="0.93" stop-color="#0a1b27" stop-opacity="0.86"/><stop offset="1" stop-color="#31434d" stop-opacity="0"/></radialGradient>
  <radialGradient id="sclera" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="860"><stop offset="0.5" stop-color="#c9c3bd"/><stop offset="0.66" stop-color="#e6ddd3"/><stop offset="0.85" stop-color="#cdb5a8"/><stop offset="1" stop-color="#96756b"/></radialGradient>
  <filter id="lidb" x="-10%" y="-20%" width="120%" height="150%"><feGaussianBlur stdDeviation="22"/></filter>
  <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1f1c"/><stop offset="1" stop-color="#8d5849"/></linearGradient>
  <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${CX + 190}" cy="${CY + 230}" r="330"><stop offset="0" stop-color="#ffe9ae" stop-opacity="0.42"/><stop offset="1" stop-color="#ffe9ae" stop-opacity="0"/></radialGradient>
  <linearGradient id="win" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="0.6" stop-color="#cfe6f2"/><stop offset="1" stop-color="#9cc3d6"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="wide" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="soft1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.8"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sclera)"/>`);
// veins in the white
let vein = "";
for (let i = 0; i < 22; i++) {
  let a = i < 15 ? r(-0.32, 0.5) : Math.PI + r(-0.6, 0.1), d = RI + (i < 15 ? r(120, 210) : r(80, 100)), p = at(a, d); vein += `M${f(p[0])} ${f(p[1])}`;
  let turn = 0;
  for (let k = 0; k < 16; k++) { d -= r(5, 11); turn = turn * 0.5 + r(-0.012, 0.012); a += turn; if (d < RI + 30) break; p = at(a, d); vein += `L${f(p[0])} ${f(p[1])}`; }
}
push(`<path d="${vein}" fill="none" stroke="#b0453f" stroke-width="1.2" opacity="0.32" stroke-linejoin="round" filter="url(#soft1)"/>`);
push(`<circle cx="${CX}" cy="${CY}" r="${RI}" fill="url(#base)"/>`);

// ---- fibres, drawn back to front in four passes
const zones = (t, a) => { // colour by distance, t: 0 at the pupil, 1 at the limbus
  const w = t + 0.07 * rn(a, 0.3, 16, 31);
  const S = [[0, "#6b2c0a"], [0.1, "#b7600f"], [0.22, "#e29a2b"], [0.3, "#eec15a"], [0.4, "#b3a44a"], [0.55, "#7ba274"], [0.74, "#5b9a8f"], [0.9, "#3c727a"], [1, "#1d3f4c"]];
  let i = 0; while (i < S.length - 2 && w > S[i + 1][0]) i++;
  return mix(S[i][1], S[i + 1][1], clamp((w - S[i][0]) / (S[i + 1][0] - S[i][0])));
};
const steer = (a, d) => { // push a fibre sideways round any crypt it would cross
  for (const c of crypts) {
    const u = (d - c.d) / (c.len * 1.15); if (Math.abs(u) >= 1) continue;
    const half = (c.w * 1.12 * (1 - u * u)) / d, o = wrap(a - c.a);
    if (Math.abs(o) < half * 2.4) a = c.a + Math.sign(o || 1) * (half + (Math.abs(o) * (2.4 - 1)) / 2.4);
  }
  return a;
};
const passes = [
  { n: 400, w: 4, dark: 0.5, o: 0.75 }, { n: 740, w: 2.2, dark: 0.24, o: 0.8 }, { n: 800, w: 1.5, dark: 0, o: 0.85 }, { n: 500, w: 0.8, dark: -0.45, o: 0.9 },
];
const curve = (p) => {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`, [x, y] = [f(p[0][0]), f(p[0][1])];
  for (let i = 1; i < p.length - 1; i++) {
    const q = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    d += `q${f(p[i][0] - x)} ${f(p[i][1] - y)} ${f(q[0] - x)} ${f(q[1] - y)}`.replace(/ -/g, "-"); [x, y] = [f(f(q[0] - x) + x), f(f(q[1] - y) + y)];
  }
  return d;
};
push(`<g fill="none" stroke-linecap="round">`);
passes.forEach((P, pi) => {
  const groups = new Map();
  for (let i = 0; i < P.n; i++) {
    const a0 = (i + rand()) / P.n * TAU, outer = rand() < 0.68, bright = rand();
    const s0 = outer ? collR(a0) - r(4, 22) : pupilR(a0) - 2, s1 = outer ? r(0.55, 1) * (RI - s0) + s0 : collR(a0) + r(-14, 26);
    const n = outer ? 7 : 4, pts = [], ph = r(0, 9), amp = outer ? 0.021 : 0.03;
    for (let k = 0; k <= n; k++) {
      const d = lerp(s0, s1, k / n);
      let a = a0 + amp * rn(a0, d / 95, 32, 0) + 0.006 * Math.sin(d / 9 + ph) * (outer ? 1 : 1.6);
      if (pi > 0) a = steer(a, d);
      pts.push(at(a, d));
    }
    // colour is per piece, so each fibre is cut in halves
    const cut = outer ? [[0, 3], [3, 7]] : [[0, 4]];
    for (const [u, v] of cut) {
      const dm = lerp(s0, s1, (u + v) / 2 / n), t = (dm - RP) / (RI - RP);
      let c = zones(t, a0); const lum = P.dark + (0.5 - bright) * 0.35;
      c = lum > 0 ? mix(c, "#0e1a1c", clamp(lum)) : mix(c, "#fff6d8", clamp(-lum));
      c = "#" + hex(c).map((q) => Math.min(15, Math.round(q / 17)).toString(16)).join("");
      groups.set(c, (groups.get(c) || "") + curve(pts.slice(u, v + 1)));
    }
  }
  for (const [c, d] of groups) push(`<path d="${d}" stroke="${c}" stroke-width="${P.w}" opacity="${P.o}"/>`);
  if (pi === 0) { // the crypts sit between the deep weave and the upper one
    let d = "", hl = "";
    for (const c of crypts) {
      const n = at(c.a, c.d - c.len), o = at(c.a, c.d + c.len), l = at(c.a - c.w * 1.6 / c.d, c.d - c.len * 0.1), q = at(c.a + c.w * 1.6 / c.d, c.d + c.len * 0.1);
      d += `M${f(n[0])} ${f(n[1])}Q${f(l[0])} ${f(l[1])} ${f(o[0])} ${f(o[1])}Q${f(q[0])} ${f(q[1])} ${f(n[0])} ${f(n[1])}Z`;
    }
    push(`<path d="${d}" fill="#10170f" opacity="0.82" filter="url(#soft1)"/>`);
  }
});
// collarette: a raised zigzag frill
for (const [o, c, w, op] of [[7, "#2a1206", 9, 0.22], [2, "#f7d98a", 1.2, 0.5], [-5, "#ffd98a", 0.8, 0.45]]) {
  const jag = Array.from({ length: 240 }, () => r(0.5, 9));
  let d = ""; for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, p = at(a, collR(a) + o + (i % 2 ? 1 : -1) * jag[i % 240]); d += (i ? "L" : "M") + `${f(p[0])} ${f(p[1])}`; }
  push(`<path d="${d}Z" stroke="${c}" stroke-width="${w}" opacity="${op}" stroke-linejoin="round"/>`);
}
// contraction furrows: broken concentric arcs in the outer iris
let fur = "";
for (const rr of [0.62, 0.72, 0.8, 0.87]) for (let k = 0; k < 9; k++) {
  const a0 = r(0, TAU), n = 8, p = []; for (let i = 0; i <= n; i++) { const a = a0 + i * 0.05; p.push(at(a, RI * rr + 7 * rn(a, rr, 16, 50))); }
  fur += curve(p);
}
push(`<path d="${fur}" stroke="#0c2428" stroke-width="5" opacity="0.28" filter="url(#soft)"/></g>`);
push(`<circle cx="${CX}" cy="${CY}" r="${RI}" fill="url(#glow)"/>`);
push(`<circle cx="${CX}" cy="${CY}" r="${RI + 46}" fill="url(#edge)"/><circle cx="${CX}" cy="${CY}" r="${RI + 2}" fill="none" stroke="#1b2f3b" stroke-width="22" opacity="0.8" filter="url(#wide)"/>`);
// pupil with its beaded brown ruff
let ruff = ""; for (let i = 0; i <= 150; i++) { const a = i / 150 * TAU, p = at(a, pupilR(a) + (i % 2 ? 3.4 : -1)); ruff += (i ? "L" : "M") + `${f(p[0])} ${f(p[1])}`; }
push(`<path d="${ruff}Z" fill="#050406" stroke="#3b1a0a" stroke-width="4" stroke-linejoin="round"/><circle cx="${CX}" cy="${CY}" r="${RP - 3}" fill="url(#pupil)"/>`);

// ---- reflection on the cornea: a tall window bowed by the curve of the eye, somebody standing in it
push(`<g transform="translate(${CX - 62} ${CY - 128})">
<path d="M-94 -72Q-8 -108 78 -84Q92 4 80 98Q-6 116 -92 92Q-112 8 -94 -72Z" fill="#d8efff" opacity="0.22" filter="url(#soft)"/>
<g fill="url(#win)" opacity="0.94">
<path d="M-88 -66Q-52 -82 -13 -87Q-9 -44 -9 1Q-52 4 -98 6Q-98 -32 -88 -66Z"/><path d="M-1 -88Q38 -88 72 -78Q80 -40 82 0L4 1Q3 -44 -1 -88Z"/>
<path d="M-98 18Q-52 14 -9 13Q-8 56 -10 100Q-52 98 -87 88Q-97 54 -98 18Z"/><path d="M4 13L82 12Q82 52 74 92Q38 100 2 100Q4 56 4 13Z"/>
</g>
<path d="M-98 58Q-50 44 -9 52L-10 100Q-52 98 -87 88Q-95 74 -98 58ZM4 54Q40 42 81 56Q79 76 74 92Q38 100 2 100Z" fill="#6f9a8d" opacity="0.6"/>
<path d="M10 100Q8 70 12 46Q12 26 24 19Q33 15 37 11L37 4Q29 -3 29 -15Q29 -31 43 -32Q57 -31 57 -15Q57 -3 49 4L49 11Q54 15 63 19Q75 25 76 46Q79 66 75 93Q42 101 10 100Z" fill="#101a24" opacity="0.93"/><path d="M24 98Q22 72 25 50M63 96Q64 72 61 50" stroke="#48646e" stroke-width="1.6" fill="none" opacity="0.8"/>
</g>`);
// a second, soft light low on the opposite side
push(`<path d="M${CX + 236} ${CY + 262}Q${CX + 316} ${CY + 196} ${CX + 344} ${CY + 104}Q${CX + 322} ${CY + 214} ${CX + 236} ${CY + 262}Z" fill="#fdf3d8" opacity="0.5" filter="url(#soft)"/>`);

// ---- upper lid: its shadow, then lashes too close to be in focus
push(`<path d="M-60 -60H${W + 60}V286Q900 62 ${CX} 62Q240 66 -60 340Z" fill="#0b0608" opacity="0.62" filter="url(#lidb)"/>`);
push(`<path d="M0 0H${W}V176Q900 4 ${CX} 6Q260 8 0 214Z" fill="url(#skin)"/><path d="M0 206Q260 2 ${CX} 0Q900 -2 ${W} 168" fill="none" stroke="#d79a86" stroke-width="7" opacity="0.75" filter="url(#soft)"/><path d="M0 150Q200 20 330 -10M${W} 116Q1020 20 900 -10" fill="none" stroke="#2a1311" stroke-width="10" opacity="0.6" filter="url(#soft)"/>`);
let lash = "";
for (let i = 0; i < 74; i++) {
  const t = clamp((i + r(-0.45, 0.45)) / 73), x = lerp(-20, W + 20, t), edge = x < CX ? lerp(214, 2, Math.sin((x / CX) * Math.PI / 2)) : lerp(176, 2, Math.cos(((x - CX) / (W - CX)) * Math.PI / 2));
  const lean = (t - 0.47) * 2, len = r(70, 175), y = Math.max(-14, edge - 8), w = r(2.2, 4.4);
  const tx = x + lean * len * 0.95 + r(-14, 14), ty = y + len * (0.92 - Math.abs(lean) * 0.34), mx = x + lean * len * 0.16, my = y + len * 0.66;
  lash += `M${f(x - w)} ${f(y)}Q${f(mx - w * 0.6)} ${f(my)} ${f(tx)} ${f(ty)}Q${f(mx + w * 0.8)} ${f(my - 5)} ${f(x + w)} ${f(y)}Z`;
}
push(`<path d="${lash}" fill="#120a0c" filter="url(#soft1)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a1512" opacity="0.5">thira-gallery · 136</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
