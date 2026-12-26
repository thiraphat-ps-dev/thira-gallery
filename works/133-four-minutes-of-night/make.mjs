// 133 — Four Minutes of Night
// Totality. Thousands of hair-thin filaments leave the limb of the Sun; each bends toward the nearest of
// five streamers, closes under a helmet as a loop, or fans out over a pole, and one radial mask dims them all.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13311;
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
const pick = (a) => a[Math.floor(rand() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
const out = [];
const push = (s) => out.push(s);

const CX = 640, CY = 392, R = 138, TILT = -0.42;
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Four Minutes of Night</title>
<defs>
  <radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="860"><stop offset="0" stop-color="#54708f"/><stop offset="0.2" stop-color="#2f4866"/><stop offset="0.45" stop-color="#16253c"/><stop offset="0.75" stop-color="#0a1222"/><stop offset="1" stop-color="#060a15"/></radialGradient>
  <radialGradient id="inner" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${R * 2.6}"><stop offset="0.36" stop-color="#ffffff"/><stop offset="0.43" stop-color="#f3f7ff" stop-opacity="0.75"/><stop offset="0.56" stop-color="#cfe0f7" stop-opacity="0.32"/><stop offset="0.8" stop-color="#a9c3e6" stop-opacity="0.09"/><stop offset="1" stop-color="#a9c3e6" stop-opacity="0"/></radialGradient>
  <radialGradient id="moon" cx="0.42" cy="0.4" r="0.62"><stop offset="0" stop-color="#1c2433"/><stop offset="0.7" stop-color="#111827"/><stop offset="1" stop-color="#070b14"/></radialGradient>
  <radialGradient id="bead"><stop offset="0" stop-color="#fff"/><stop offset="0.16" stop-color="#fff"/><stop offset="0.3" stop-color="#fff3dc" stop-opacity="0.6"/><stop offset="1" stop-color="#ffe3b0" stop-opacity="0"/></radialGradient>
  <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e09a5b" stop-opacity="0"/><stop offset="1" stop-color="#e9a15f" stop-opacity="0.62"/></linearGradient>
  <clipPath id="mc"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
  <filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="24"/></filter>
  <filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="34"/><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);
push(`<defs><radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${R * 5.2}"><stop offset="0.19" stop-color="#fff"/><stop offset="0.3" stop-color="#b4b4b4"/><stop offset="0.48" stop-color="#666"/><stop offset="0.72" stop-color="#2b2b2b"/><stop offset="1" stop-color="#000"/></radialGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask></defs>`);

// stars and two planets that come out at midday
let st = "";
for (let i = 0; i < 95; i++) { const x = r(0, W), y = r(0, 640); if (Math.hypot(x - CX, y - CY) > 330) st += `M${f(x)} ${f(y)}h0`; }
push(`<path d="${st}" stroke="#dfe9f7" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>`);
push(`<circle cx="215" cy="238" r="14" fill="url(#bead)" opacity="0.7"/><circle cx="215" cy="238" r="2.6" fill="#fff"/><circle cx="972" cy="150" r="1.9" fill="#ffe2c4"/>`);

// ---- the corona. Angles are measured on the Sun's own axis, tilted on the sheet
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const at = (a, d) => [CX + Math.cos(a + TILT) * d * R, CY - Math.sin(a + TILT) * d * R];
const streamers = [ // axis, half width on the limb, reach, strength
  { s: 0.1, w: 0.5, len: 5.4, k: 1 }, { s: 0.82, w: 0.3, len: 3.4, k: 0.7 },
  { s: 2.62, w: 0.36, len: 4.1, k: 0.85 }, { s: 3.42, w: 0.46, len: 5.6, k: 1 }, { s: 5.52, w: 0.33, len: 3.6, k: 0.75 },
];
const bins = new Map();
const add = (d, col, w, o) => { const key = `${col}|${f(w)}|${o}|${Math.floor(rand() * 5)}`; bins.set(key, (bins.get(key) || "") + d); };
// smooth curve through sampled points
const curve = (p) => {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) { const q = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(q[0])} ${f(q[1])}`; }
  return d;
};
for (let i = 0; i < 3000; i++) {
  let a, S = null;
  if (rand() < 0.66) { S = pick(streamers); a = S.s + (rand() + rand() + rand() - 1.5) / 1.5 * S.w * 1.5; } else a = r(0, TAU);
  if (!S) S = streamers.find((q) => Math.abs(wrap(a - q.s)) < q.w) || null;
  const pts = [], col = pick(["#ffffff", "#eaf2ff", "#d6e5fb", "#fff6e6"]);
  if (S) {
    const off = wrap(a - S.s) / S.w, wob = r(-0.03, 0.03);
    const len = 1 + (S.len - 1) * (1 - Math.min(0.86, Math.abs(off)) * 0.7) * (0.16 + 1.05 * rand() ** 1.5), pinch = r(0.02, 0.2) + 0.5 * rand() ** 3;
    for (let k = 0; k < 5; k++) {
      const d = 1 + (len - 1) * (k / 4) ** 1.35, u = 1 - Math.exp(-((d - 1) ** 1.4) * 1.9);
      pts.push(at(S.s + off * S.w * lerp(1, pinch, u) + wob * u, d * 0.995));
    }
    add(curve(pts), col, pick([0.6, 0.9, 1.3]), Math.abs(off) < 0.45 ? 0.3 : 0.22);
  } else {
    // polar plumes: straight, short, leaning away from the pole
    const pole = Math.abs(wrap(a - Math.PI / 2)) < Math.PI / 2 ? Math.PI / 2 : -Math.PI / 2, off = wrap(a - pole);
    const len = 1.15 + 2.4 * rand() ** 2.2;
    for (let k = 0; k < 3; k++) { const d = 1 + (len - 1) * (k / 2); pts.push(at(pole + off * (1 + 0.24 * (1 - 1 / d)), d)); }
    add(curve(pts), col, pick([0.5, 0.8, 1.2]), 0.26);
  }
}
// helmet loops
for (const S of streamers) for (let i = 0; i < 44; i++) {
  const c = S.s + r(-0.08, 0.08), h = r(0.12, 0.86) * S.w, top = 1 + h * 1.75 * r(0.85, 1.1), a = at(c - h, 0.99), b = at(c + h, 0.99), t1 = at(c - h * 0.72, top * 1.17), t2 = at(c + h * 0.72, top * 1.17);
  add(`M${f(a[0])} ${f(a[1])}C${f(t1[0])} ${f(t1[1])} ${f(t2[0])} ${f(t2[1])} ${f(b[0])} ${f(b[1])}`, "#ffffff", pick([0.6, 0.9]), 0.4);
}
// broad soft bodies behind the hairs
push(`<g filter="url(#blur)" fill="#c9dcf6">`);
for (const S of streamers) {
  const L = [], Q = [];
  for (let k = 0; k <= 8; k++) { const d = 1 + (S.len * 0.86 - 1) * (k / 8), u = 1 - Math.exp(-((d - 1) ** 1.4) * 1.9), w = S.w * lerp(1, 0.13, u) * (1 - 0.85 * (k / 8) ** 3); L.push(at(S.s + w, d * 0.96)); Q.unshift(at(S.s - w, d * 0.96)); }
  push(`<path d="${poly(L.concat(Q))}Z" opacity="${f(S.k * 0.4)}"/>`);
}
push(`</g>`);
push(`<g mask="url(#m)" fill="none" stroke-linecap="round">`);
for (const [k, d] of bins) { const [c, w, o] = k.split("|"); push(`<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`); }
push(`</g><circle cx="${CX}" cy="${CY}" r="${R * 2.6}" fill="url(#inner)"/>`);

// ---- prominences: pink arches just above the limb
const prom = (a, h, w, n) => {
  let d = "";
  for (let i = 0; i < n; i++) { const p = at(a - w * r(0.4, 1), 0.985), q = at(a + w * r(0.4, 1), 0.985), c1 = at(a - w * r(0.6, 1.3), 1 + h * r(0.9, 1.45)), c2 = at(a + w * r(0.2, 1.1), 1 + h * r(0.9, 1.45)); d += `M${f(p[0])} ${f(p[1])}C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(q[0])} ${f(q[1])}`; }
  return d;
};
const P = prom(2.05, 0.085, 0.04, 6) + prom(4.02, 0.12, 0.03, 7) + prom(4.14, 0.05, 0.05, 5) + prom(5.98, 0.06, 0.03, 5) + prom(2.2, 0.03, 0.05, 4);
push(`<path d="${P}" fill="none" stroke="#ff4f7b" stroke-width="3" opacity="0.6" filter="url(#b2)"/><path d="${P}" fill="none" stroke="#ff6f92" stroke-width="0.8"/>`);
const c0 = at(3.9, 1.004), c1 = at(4.35, 1.004);
push(`<path d="M${f(c0[0])} ${f(c0[1])}A${R} ${R} 0 0 0 ${f(c1[0])} ${f(c1[1])}" fill="none" stroke="#ff5f86" stroke-width="2" opacity="0.8"/>`);

// ---- the Moon, faintly lit by the Earth
push(`<circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#moon)"/><g clip-path="url(#mc)" fill="#2b364a" opacity="0.3" filter="url(#b3)">
<path d="M${CX - 92} ${CY - 40}q18 -44 60 -44q34 4 30 38q-10 26 -44 28q-34 6 -46 -22Z"/><path d="M${CX + 14} ${CY - 66}q30 -14 46 10q8 28 -18 34q-34 0 -28 -44Z"/><path d="M${CX + 56} ${CY - 12}q26 -8 34 16q0 30 -24 30q-22 -14 -10 -46Z"/><path d="M${CX - 84} ${CY + 30}q30 -10 44 14q2 28 -26 26q-26 -10 -18 -40Z"/></g>`);
// one bead of sunlight through a lunar valley
const bd = at(1.32, 1.0);
push(`<g transform="translate(${f(bd[0])} ${f(bd[1])})"><circle r="74" fill="url(#bead)" opacity="0.75"/><circle r="30" fill="url(#bead)"/><path d="M-96 0Q0 -1.6 96 0Q0 1.6 -96 0ZM0 -70Q1.4 0 0 70Q-1.4 0 0 -70Z" fill="#fff" opacity="0.75" transform="rotate(-24)"/></g>`);

// ---- the ground: a ridge, a lone tree and people who have stopped to look up
push(`<rect y="560" width="${W}" height="240" fill="url(#dawn)"/>`);
push(`<path d="M0 742C150 712 260 738 400 728S660 746 800 732S1010 704 1200 738V800H0Z" fill="#1b2230"/>`);
const ridge = (x) => 772 - 34 * Math.exp(-(((x - 300) / 210) ** 2)) - 9 * Math.sin(x / 190 + 1);
const rp = []; for (let x = 0; x <= W; x += 20) rp.push([x, ridge(x)]);
push(`<path d="${poly(rp)}V800H0Z" fill="#05080f"/>`);
let gr = ""; for (let i = 0; i < 420; i++) { const x = r(0, W); gr += `M${f(x)} ${f(ridge(x) + 2)}l${f(r(-3, 3))} ${f(-r(4, 11))}`; }
push(`<path d="${gr}" stroke="#05080f" stroke-width="1.1"/>`);
const person = (x, s, flip, arm) => {
  const y = ridge(x) + 2;
  return `<g transform="translate(${x} ${f(y)}) scale(${flip ? -s : s} ${s})"><path d="M-5 1L-4.8 -1.4L-3 -2.2L-3 -11L-4.2 -19Q-6.4 -26 -5 -31Q-3.6 -34 -1 -34.6L-1 -36.8Q-3.8 -38.6 -3.4 -42Q-2.2 -45.8 1.6 -45.4Q5 -44.6 4.9 -41.6L6 -40.2L4.8 -39.6Q4.6 -37.2 1.8 -36.8L2.2 -34.4Q5.4 -33 5.3 -28.6L4.6 -19L5 -11L5 -2.2L7.8 -1.2V1H2.2L1.8 -10L0.6 -16.5L-0.4 -10L-0.4 -2L1.2 -1V1Z"/><path d="${arm ? "M1.6 -32L8.6 -34.4L6.2 -41.4" : "M-1.6 -31.4L-5.4 -24.4L-1 -19.4"}" fill="none" stroke="#05080f" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
};
push(`<g fill="#05080f">${person(268, 1, 0, 1)}${person(286, 0.98, 0, 0)}${person(302, 0.62, 0, 1)}${person(334, 0.98, 0, 0)}${person(420, 0.96, 0, 1)}
<g transform="translate(359 ${f(ridge(359) + 3)})"><path d="M-9 0L0 -33L9 0M0 -33L2 1" stroke="#05080f" stroke-width="1.7" fill="none"/><path d="M-15.4 -27.6L-13 -23.6L-9.8 -25.4L-9 -24L17.5 -40.6L13 -47.6L-13.2 -30.8L-12.4 -29.4Z"/></g></g>`);
push(`<text x="${W - 22}" y="${H - 14}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 133</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
