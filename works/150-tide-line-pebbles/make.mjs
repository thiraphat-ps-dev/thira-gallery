// 150 — Tide-Line Pebbles
// A stone beach from straight above. Every pebble is a superellipse, the shape between an ellipse
// and a rectangle, bent a little out of true and shrunk until it fits the gap it was dropped
// into. Shading is a stack of flat contours that slide towards the light, and a thin sheet of sea
// darkens the stones it covers.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15001;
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

const G = 2, NX = W / G + 40, NY = H / G + 40, mask = new Uint8Array(NX * NY);   // 40 px margin on each side
const at = (x, y) => { const i = Math.floor(x / G) + 20, j = Math.floor(y / G) + 20; return i < 0 || j < 0 || i >= NX || j >= NY ? 2 : mask[j * NX + i]; };
// superellipse |x/a|^n + |y/b|^n = 1 with a low-frequency wobble and a taper
const shape = (s, k, scale = 1, n = 36) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2, c = Math.cos(t), z = Math.sin(t), e = 2 / s.n;
  let x = s.a * Math.sign(c) * Math.abs(c) ** e, y = s.b * Math.sign(z) * Math.abs(z) ** e;
  const w = 1 + 0.05 * Math.sin(2 * t + s.p) + 0.035 * Math.sin(3 * t + s.p2); x *= w; y *= w * (1 + s.tp * (x / s.a));
  const q = k * scale; return [s.x + (x * Math.cos(s.t) - y * Math.sin(s.t)) * q, s.y + (x * Math.sin(s.t) + y * Math.cos(s.t)) * q];
});
const free = (s) => { for (const k of [1.03, 0.86, 0.6, 0.3]) for (const [x, y] of shape(s, k, 1, s.a > 40 ? 72 : s.a > 14 ? 36 : 20)) if (at(x, y) === 1) return false; return at(s.x, s.y) !== 1; };
const stamp = (s) => {
  const p = shape(s, 1), R = Math.max(s.a, s.b) * 1.15;
  for (let y = s.y - R; y <= s.y + R; y += G) for (let x = s.x - R; x <= s.x + R; x += G) {
    let inn = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inn = !inn;
    if (inn) { const i = Math.floor(x / G) + 20, j = Math.floor(y / G) + 20; if (i >= 0 && j >= 0 && i < NX && j < NY) mask[j * NX + i] = 1; }
  }
};
const stones = [];
const make = (x, y, a, o = {}) => ({ x, y, a, b: a * r(0.6, 0.92), t: r(0, Math.PI), n: r(2.2, 3.3), p: r(0, 6.3), p2: r(0, 6.3), tp: r(-0.1, 0.1), ...o });
const place = (s) => { stones.push(s); stamp(s); };
// a few chosen stones carry the composition; the rest fill in around them, large to small
place(make(405, 445, 148, { b: 112, t: -0.35, n: 2.7, c: "rust" }));
place(make(700, 610, 92, { b: 66, t: 0.5, c: "quartz" }));
place(make(170, 215, 98, { b: 74, t: 0.9, c: "slate" }));
place(make(615, 262, 80, { b: 60, t: -0.9, c: "olive" }));
place(make(180, 690, 88, { b: 70, t: 0.2, c: "warm" }));
for (const [size, tries] of [[70, 260], [52, 700], [38, 1500], [27, 3000], [18, 6000], [12, 9000], [8, 12000], [5.5, 9000]]) {
  for (let i = 0; i < tries; i++) {
    const x = r(-30, W + 30), y = r(-30, H + 30); if (at(x, y) === 1) continue;
    const s = make(x, y, size * r(0.8, 1.15));
    for (let k = 0; k < 5; k++) { if (free(s)) { place(s); break; } s.t += 0.63; if (k === 2) { s.a *= 0.9; s.b *= 0.9; } }
  }
}
console.log(stones.length, "stones");
const kinds = {                                                       // shadow side, body, light side
  rust: ["#6e2716", "#b9502c", "#ee9a63"], quartz: ["#9a958c", "#ddd6c8", "#fffdf6"], slate: ["#27333f", "#4d6272", "#93aab5"], olive: ["#3f4632", "#7a8058", "#bdbf8e"],
  warm: ["#5b4d44", "#9b8875", "#d8c6ac"], grey: ["#43484d", "#7d8488", "#bcc1bf"], basalt: ["#17191d", "#363b42", "#6f7a83"], ochre: ["#7a5222", "#c1914a", "#efcb87"], rose: ["#6d4844", "#ad8078", "#e2bcae"],
};
const bag = ["grey", "grey", "grey", "slate", "slate", "warm", "warm", "warm", "basalt", "basalt", "ochre", "rose", "quartz", "olive"];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tint = (k, t) => { const [a, b, c] = kinds[k].map(hex), p = t < 0.5 ? a : b, q = t < 0.5 ? b : c, u = t < 0.5 ? t * 2 : t * 2 - 1; return "#" + p.map((v, i) => Math.round((v + (q[i] - v) * u) / 6) * 6).map((v) => Math.min(255, v).toString(16).padStart(2, "0")).join(""); };
const smooth = (p) => { const n = p.length, m = (i) => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2]; let [x, y] = m(n - 1).map(f), d = `M${x} ${y}q`; const num = (v, a) => (v < 0 || a ? "" : " ") + String(v).replace(/^(-?)0\./, "$1."); for (let i = 0; i < n; i++) { const e = m(i).map(f); d += num(f(p[i][0] - x), i === 0) + num(f(p[i][1] - y)) + num(f(e[0] - x)) + num(f(e[1] - y)); [x, y] = e; } return d + "z"; };
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Tide-Line Pebbles</title>
<defs>
<filter id="spk" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 -2.6 1.25"/></filter>
<filter id="foam" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feTurbulence type="turbulence" baseFrequency="0.022" numOctaves="3" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G" result="s"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -9 3.1" result="h"/><feComposite in="s" in2="h" operator="in"/></filter>
<linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="820" y1="420" x2="1180" y2="80"><stop offset="0" stop-color="#4f9aa0"/><stop offset="1" stop-color="#0d4c5c"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#1b1815"/>`);
// contact shadows, all in one path
push(`<path d="${stones.filter((s) => s.a > 9).map((s) => smooth(shape({ ...s, x: s.x + 2 + s.a * 0.06, y: s.y + 3 + s.a * 0.09 }, 1, 1, 14))).join("")}" fill="#060504"/>`);
const lx = -0.6, ly = -0.8, small = {};
for (const s of stones) {
  s.c ??= bag[Math.floor(rand() * bag.length)];
  if (s.a < 9) { (small[tint(s.c, 0.35 + rand() * 0.35)] ??= []).push(smooth(shape(s, 0.97, 1, 8))); continue; }
  const lv = s.a > 60 ? 8 : s.a > 32 ? 5 : s.a > 17 ? 3 : 2, n = s.a > 60 ? 20 : s.a > 30 ? 14 : 10;
  for (let k = 0; k < lv; k++) {
    const u = k / (lv - 1), q = 0.98 - 0.86 * u ** 1.25, m = Math.min(s.a, s.b) * 0.42 * u ** 1.1;
    push(`<path d="${smooth(shape({ ...s, x: s.x + lx * m, y: s.y + ly * m }, q, 1, u > 0.5 ? Math.max(10, n - 8) : n))}" fill="${tint(s.c, 0.06 + 0.88 * u)}"/>`);
  }
}
for (const [c, l] of Object.entries(small)) push(`<path d="${l.join("")}" fill="${c}"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 150</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
