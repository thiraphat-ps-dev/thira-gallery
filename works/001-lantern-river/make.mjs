// 001 — Lantern River
// Generates art.svg. Run: node make.mjs
// Seeded, so the same seed always draws the same picture.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1211;
const W = 1200, H = 800, HORIZON = 520;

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

// Midpoint-displacement ridge line across the canvas
function ridge(baseY, amp, rough) {
  const n = 128;
  const pts = new Array(n + 1);
  pts[0] = baseY + r(-amp, amp) * 0.5;
  pts[n] = baseY + r(-amp, amp) * 0.5;
  let step = n, a = amp;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < n; i += step) {
      pts[i] = (pts[i - half] + pts[i + half]) / 2 + r(-a, a);
    }
    step = half; a *= rough;
  }
  let d = `M0 ${HORIZON + 2}`;
  pts.forEach((y, i) => { d += ` L${f((i / n) * W)} ${f(Math.min(y, HORIZON))}`; });
  return d + ` L${W} ${HORIZON + 2} Z`;
}

const out = [];
const push = (s) => out.push(s);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lantern River</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#070b24"/>
    <stop offset="0.38" stop-color="#1d1b52"/>
    <stop offset="0.62" stop-color="#5b2f6e"/>
    <stop offset="0.82" stop-color="#b8566a"/>
    <stop offset="1" stop-color="#f0a265"/>
  </linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3a2350"/>
    <stop offset="0.35" stop-color="#1a1638"/>
    <stop offset="1" stop-color="#070818"/>
  </linearGradient>
  <radialGradient id="moonHalo">
    <stop offset="0" stop-color="#fff3d6" stop-opacity="0.55"/>
    <stop offset="0.35" stop-color="#ffd9a8" stop-opacity="0.18"/>
    <stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="moon" cx="0.42" cy="0.4">
    <stop offset="0" stop-color="#fffaf0"/>
    <stop offset="0.7" stop-color="#ffe9c4"/>
    <stop offset="1" stop-color="#f6cf96"/>
  </radialGradient>
  <radialGradient id="glow">
    <stop offset="0" stop-color="#ffb347" stop-opacity="0.75"/>
    <stop offset="0.4" stop-color="#ff7a2e" stop-opacity="0.22"/>
    <stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffcf7a"/>
    <stop offset="0.6" stop-color="#ff9a3c"/>
    <stop offset="1" stop-color="#ffe7a8"/>
  </linearGradient>
  <linearGradient id="horizonMist" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f0a265" stop-opacity="0"/>
    <stop offset="1" stop-color="#f6b27a" stop-opacity="0.45"/>
  </linearGradient>
  <filter id="ripple" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="2" seed="7"/>
    <feDisplacementMap in="SourceGraphic" scale="18" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>
  <clipPath id="waterClip"><rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}"/></clipPath>
</defs>
<rect width="${W}" height="${HORIZON + 2}" fill="url(#sky)"/>`);

// Stars, thinning toward the horizon
push(`<g fill="#fff">`);
for (let i = 0; i < 220; i++) {
  const y = Math.pow(rand(), 1.8) * 380;
  const op = (1 - y / 400) * r(0.25, 0.95);
  push(`<circle cx="${f(r(0, W))}" cy="${f(y)}" r="${f(r(0.4, 1.5))}" opacity="${f(op * 100) / 100}"/>`);
}
push(`</g>`);

// Moon
const MX = 880, MY = 165;
push(`<circle cx="${MX}" cy="${MY}" r="190" fill="url(#moonHalo)"/>
<circle cx="${MX}" cy="${MY}" r="44" fill="url(#moon)"/>
<g fill="#e9c58f" opacity="0.35"><circle cx="${MX - 12}" cy="${MY + 8}" r="9"/><circle cx="${MX + 14}" cy="${MY - 10}" r="5"/><circle cx="${MX + 8}" cy="${MY + 18}" r="4"/></g>`);

// Mountains, far to near (atmospheric perspective)
const layers = [
  { base: 400, amp: 70, rough: 0.55, fill: "#8a4a78", op: 0.55 },
  { base: 435, amp: 60, rough: 0.52, fill: "#5a2f63", op: 0.8 },
  { base: 470, amp: 45, rough: 0.5, fill: "#331d4a", op: 1 },
  { base: 505, amp: 22, rough: 0.6, fill: "#170f2c", op: 1 },
];
push(`<g id="land">`);
for (const L of layers) push(`<path d="${ridge(L.base, L.amp, L.rough)}" fill="${L.fill}" opacity="${L.op}"/>`);
push(`</g>`);
push(`<rect x="0" y="${HORIZON - 70}" width="${W}" height="72" fill="url(#horizonMist)"/>`);

// Water + mirrored, rippled reflection of the land
push(`<rect x="0" y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#water)"/>
<g clip-path="url(#waterClip)"><g filter="url(#ripple)" opacity="0.42">
  <use href="#land" transform="translate(0 ${HORIZON * 2}) scale(1 -1)"/>
</g></g>`);

// Moon reflection: a column of broken horizontal strokes
push(`<g stroke="#ffe7bf" stroke-linecap="round">`);
for (let y = HORIZON + 6; y < H; y += r(5, 9)) {
  const t = (y - HORIZON) / (H - HORIZON);
  const spread = 14 + t * 70;
  const n = 1 + Math.floor(rand() * 3);
  for (let k = 0; k < n; k++) {
    const cx = MX + r(-spread, spread);
    const len = r(6, 26) * (1 - t * 0.4);
    push(`<line x1="${f(cx - len)}" y1="${f(y)}" x2="${f(cx + len)}" y2="${f(y)}" stroke-width="${f(r(1, 2.4))}" opacity="${f((1 - t) * r(0.25, 0.7) * 100) / 100}"/>`);
  }
}
push(`</g>`);

// Sky lanterns: a stream rising from the boat toward the upper right, shrinking with distance
const boatX = 330, boatY = 650;
const lanterns = [];
for (let i = 0; i < 70; i++) {
  const t = Math.pow(rand(), 0.85); // 0 = near the boat, 1 = far up
  const cx = boatX + 40 + t * 620 + r(-70, 70) * (0.4 + t * 1.6);
  const cy = 560 - t * 470 + r(-40, 40);
  const s = 15 - t * 12 + r(-1, 1);
  if (cy > HORIZON - 10) continue;
  lanterns.push({ x: cx, y: cy, s: Math.max(2.2, s), tilt: r(-8, 8) });
}
lanterns.sort((a, b) => a.s - b.s); // far ones first
push(`<g>`);
for (const L of lanterns) {
  const { x, y, s, tilt } = L;
  push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 3.2)}" fill="url(#glow)"/>`);
  push(`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(tilt)})" d="M${f(-s * 0.42)} ${f(-s * 0.7)} L${f(s * 0.42)} ${f(-s * 0.7)} L${f(s * 0.55)} ${f(s * 0.6)} Q0 ${f(s * 0.75)} ${f(-s * 0.55)} ${f(s * 0.6)} Z" fill="url(#paper)"/>`);
  if (s > 6) push(`<circle cx="${f(x)}" cy="${f(y + s * 0.45)}" r="${f(s * 0.16)}" fill="#fff6d0"/>`);
}
push(`</g>`);

// Lantern reflections on the water (only the lower, nearer ones)
push(`<g fill="#ffb25c" filter="url(#soft)">`);
for (const L of lanterns) {
  if (L.y < 300) continue;
  const ry = HORIZON + (HORIZON - L.y) * 0.9;
  if (ry > H - 10) continue;
  // a short vertical streak broken into a few glints
  for (let k = 0; k < 4; k++) {
    const yy = ry + k * L.s * 0.9;
    const w = L.s * (0.7 - k * 0.12);
    push(`<ellipse cx="${f(L.x + r(-2, 2))}" cy="${f(yy)}" rx="${f(w)}" ry="${f(L.s * 0.18)}" opacity="${f((0.55 - k * 0.12) * 100) / 100}"/>`);
  }
}
push(`</g>`);

// Krathong: small floating lights on the river
for (let i = 0; i < 9; i++) {
  const x = r(80, 1120), y = r(560, 760), s = 2 + (y - 560) / 40;
  push(`<g transform="translate(${f(x)} ${f(y)})">
  <ellipse rx="${f(s * 9)}" ry="${f(s * 2)}" fill="url(#glow)" opacity="0.8"/>
  <ellipse rx="${f(s * 2.6)}" ry="${f(s * 0.8)}" fill="#1d3a2a"/>
  <path d="M${f(-s * 2)} 0 Q0 ${f(-s * 3)} ${f(s * 2)} 0 Z" fill="#2f5a3c"/>
  <circle cy="${f(-s * 2.2)}" r="${f(s * 0.5)}" fill="#fff1b8"/>
</g>`);
}

// Boat with a figure releasing a lantern (silhouette)
push(`<g fill="#05040e" transform="translate(${boatX} ${boatY})">
  <path d="M-120 0 Q-60 26 0 26 Q70 26 130 -4 Q60 8 0 8 Q-70 8 -120 0 Z"/>
  <rect x="-8" y="-58" width="16" height="44" rx="6"/>
  <circle cy="-70" r="11"/>
  <path d="M4 -52 L34 -88 L40 -84 L12 -46 Z"/>
  <path d="M-4 -52 L26 -92 L32 -88 L4 -46 Z"/>
  <path d="M-8 -16 L-20 8 L-10 8 L0 -14 Z"/>
  <path d="M8 -16 L22 8 L12 8 L0 -14 Z"/>
  <line x1="-90" y1="4" x2="-150" y2="-140" stroke="#05040e" stroke-width="3"/>
</g>
<ellipse cx="${boatX}" cy="${boatY + 28}" rx="150" ry="8" fill="#ff9a3c" opacity="0.12"/>`);
// The lantern just leaving the figure's hands
push(`<circle cx="${boatX + 38}" cy="${boatY - 112}" r="46" fill="url(#glow)"/>
<path transform="translate(${boatX + 38} ${boatY - 112})" d="M-9 -15 L9 -15 L12 13 Q0 16 -12 13 Z" fill="url(#paper)"/>
<circle cx="${boatX + 38}" cy="${boatY - 103}" r="2.6" fill="#fff6d0"/>`);

// Foreground reeds
function reeds(x0, x1, count) {
  push(`<g stroke="#030309" stroke-linecap="round" fill="none">`);
  for (let i = 0; i < count; i++) {
    const x = r(x0, x1), h = r(60, 190), bend = r(-30, 30);
    push(`<path d="M${f(x)} ${H} Q${f(x + bend * 0.3)} ${f(H - h * 0.6)} ${f(x + bend)} ${f(H - h)}" stroke-width="${f(r(1.5, 3.5))}"/>`);
    if (rand() < 0.3) push(`<ellipse cx="${f(x + bend)}" cy="${f(H - h - 8)}" rx="3" ry="11" fill="#030309" transform="rotate(${f(bend * 0.4)} ${f(x + bend)} ${f(H - h - 8)})"/>`);
  }
  push(`</g>`);
}
reeds(-10, 160, 34);
reeds(1050, 1210, 30);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.35">thira-gallery · 001</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
