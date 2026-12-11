// 076 — Reef Tank
// Watercolour wash: translucent layered shapes with noise-displaced, softly blurred edges
// and darker pigment pooling at their rims, over a cold-press paper texture. Tropical fish
// (original designs) drift through a planted aquarium; their placement and size come from the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7606;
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

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Reef Tank</title>
<defs>
  <filter id="wc" x="-15%" y="-15%" width="130%" height="130%">
    <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="11"/>
    <feDisplacementMap in="SourceGraphic" scale="16" result="d"/>
    <feGaussianBlur in="d" stdDeviation="1.8" result="b"/>
    <feMorphology in="b" operator="erode" radius="3" result="e"/>
    <feComposite in="b" in2="e" operator="out" result="rim"/>
    <feColorMatrix in="rim" values="0.6 0 0 0 0  0 0.6 0 0 0  0 0 0.65 0 0  0 0 0 0.7 0" result="rim2"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2" seed="8" result="g"/>
    <feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.25" result="ga"/>
    <feComposite in="b" in2="ga" operator="in" result="gran"/>
    <feMerge><feMergeNode in="gran"/><feMergeNode in="rim2"/></feMerge>
  </filter>
  <filter id="wash" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="3" seed="2"/>
    <feDisplacementMap in="SourceGraphic" scale="40" result="d"/>
    <feGaussianBlur in="d" stdDeviation="6"/>
  </filter>
  <filter id="paper">
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="5"/>
    <feDiffuseLighting lighting-color="#fff" surfaceScale="1.6"><feDistantLight azimuth="45" elevation="60"/></feDiffuseLighting>
  </filter>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3d6"/><stop offset="0.6" stop-color="#3f9db5"/><stop offset="1" stop-color="#2c6f8f"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#fbf8f1"/>`);

// Water washes: base gradient, then mottled blooms of blue and green laid wet-in-wet
out.push(`<g filter="url(#wash)">
<rect x="40" y="46" width="${W - 80}" height="${H - 92}" fill="url(#water)" opacity="0.75"/>
</g>`);
out.push(`<clipPath id="tank"><rect x="50" y="56" width="${W - 100}" height="${H - 112}" rx="20"/></clipPath><g clip-path="url(#tank)"><g filter="url(#wc)">`);
for (let i = 0; i < 34; i++) {
  const y = r(60, 680), deep = y / 700;
  const c = deep < 0.35 ? pick(["#bfe9e4", "#9ed8d6", "#d9f2e9"]) : deep < 0.7 ? pick(["#5fb3c4", "#7cc5c9", "#4aa0b8"]) : pick(["#2f7c99", "#3b6f8c", "#4d8a7d"]);
  out.push(`<ellipse cx="${f(r(60, W - 60))}" cy="${f(y)}" rx="${f(r(80, 220))}" ry="${f(r(30, 70))}" fill="${c}" opacity="${f(r(0.2, 0.4))}"/>`);
}
out.push(`</g></g>`);
// Light shafts
out.push(`<g filter="url(#wash)" fill="#fffbe8" opacity="0.28">`);
for (let i = 0; i < 6; i++) { const x = r(100, W - 200), w = r(30, 90); out.push(`<path d="M${f(x)} 40 h${f(w)} l${f(r(60, 140))} 560 h${f(-w * 1.6)} Z"/>`); }
out.push(`</g>`);

// Sand bed and rocks
out.push(`<g filter="url(#wc)">
<path d="M30 690 Q300 650 600 680 Q900 700 ${W - 30} 660 V${H - 40} H30 Z" fill="#e8cf9a" opacity="0.9"/>
<path d="M140 700 Q190 600 300 620 Q370 640 360 710 Z" fill="#8a7f8f" opacity="0.85"/>
<path d="M180 700 Q220 640 300 650 Q330 680 320 712 Z" fill="#6f6577" opacity="0.6"/>
<path d="M820 700 Q860 560 980 590 Q1080 610 1060 700 Z" fill="#9b8b85" opacity="0.85"/>
<path d="M880 700 Q920 620 990 630 Q1040 660 1030 704 Z" fill="#7a6b66" opacity="0.6"/>
</g>`);
for (let i = 0; i < 60; i++) out.push(`<circle cx="${f(r(40, W - 40))}" cy="${f(r(690, H - 48))}" r="${f(r(1, 3))}" fill="#b89a62" opacity="0.6"/>`);

// Plants: wavy ribbons and round-leaf stems
out.push(`<g filter="url(#wc)" fill="none" stroke-linecap="round">`);
const plantBases = [90, 140, 430, 470, 740, 1120];
for (const bx of plantBases) {
  const n = 3 + Math.floor(rand() * 3), col = pick(["#4c9a4a", "#6cb35a", "#3e7f52", "#8cbf4c"]);
  for (let k = 0; k < n; k++) {
    let px = bx + r(-14, 14), py = 700, d = `M${f(px)} ${py}`;
    const top = r(260, 520), seg = 5;
    for (let s = 1; s <= seg; s++) {
      const ny = 700 - (700 - top) * (s / seg), nx = px + r(-26, 26);
      d += ` Q${f(px + r(-30, 30))} ${f((py + ny) / 2)} ${f(nx)} ${f(ny)}`;
      px = nx; py = ny;
    }
    out.push(`<path d="${d}" stroke="${col}" stroke-width="${f(r(8, 18))}" opacity="0.6"/>`);
  }
}
out.push(`</g>`);
// Round-leaf stem plants
out.push(`<g filter="url(#wc)">`);
for (const bx of [300, 620, 960]) {
  for (let y = 690; y > r(380, 470); y -= 24) {
    const sx = bx + Math.sin(y / 40) * 12;
    out.push(`<ellipse cx="${f(sx - 16)}" cy="${f(y)}" rx="16" ry="8" fill="#a6c94a" opacity="0.55" transform="rotate(-20 ${f(sx - 16)} ${f(y)})"/><ellipse cx="${f(sx + 16)}" cy="${f(y - 10)}" rx="16" ry="8" fill="#7fb04a" opacity="0.55" transform="rotate(20 ${f(sx + 16)} ${f(y - 10)})"/>`);
  }
}
out.push(`</g>`);

// Fish species (original): body path is centred at 0,0 facing right, length ~100
const species = [
  { name: "sunband", body: "#f07b2a", fin: "#e0561f", bands: "#fff8ec", n: 3, h: 0.5 },
  { name: "lagoon", body: "#2f6ec9", fin: "#f2c230", bands: null, n: 0, h: 0.55 },
  { name: "lemon", body: "#f6d23a", fin: "#e8a722", bands: "#3a3a5a", n: 2, h: 0.75 },
  { name: "tetra", body: "#5fc7e8", fin: "#e8434a", bands: null, n: 0, h: 0.35 },
  { name: "plum", body: "#9b5fc0", fin: "#f2a0c8", bands: "#f2a0c8", n: 1, h: 0.6 },
];
function fish(x, y, s, sp, flip) {
  const h = 50 * sp.h, id = `f${Math.floor(x)}_${Math.floor(y)}`;
  const body = `M50 0 Q40 ${-h} -10 ${-h * 0.9} Q-40 ${-h * 0.6} -50 0 Q-40 ${h * 0.6} -10 ${h * 0.9} Q40 ${h} 50 0 Z`;
  const g = [`<g transform="translate(${f(x)} ${f(y)}) scale(${flip ? -s : s} ${s})" filter="url(#wc)">`];
  g.push(`<path d="M-44 0 L-82 ${-h * 0.8} Q-74 0 -82 ${h * 0.8} Z" fill="${sp.fin}" opacity="0.7"/>`);
  g.push(`<path d="M-10 ${-h * 0.85} Q10 ${-h * 1.7} 30 ${-h * 0.7} Z" fill="${sp.fin}" opacity="0.8"/>`);
  g.push(`<path d="M-4 ${h * 0.85} Q10 ${h * 1.5} 24 ${h * 0.75} Z" fill="${sp.fin}" opacity="0.8"/>`);
  g.push(`<clipPath id="${id}"><path d="${body}"/></clipPath>`);
  g.push(`<path d="${body}" fill="${sp.body}" opacity="0.8"/>`);
  if (sp.bands) {
    g.push(`<g clip-path="url(#${id})" fill="${sp.bands}" opacity="0.9">`);
    for (let k = 0; k < sp.n; k++) g.push(`<path d="M${22 - k * 30} ${-h * 1.2} q-12 ${h * 1.2} 0 ${h * 2.4} h-12 q-12 ${-h * 1.2} 0 ${-h * 2.4} Z"/>`);
    g.push(`</g>`);
  }
  if (sp.name === "tetra") g.push(`<path d="M-40 4 H30" stroke="#e8434a" stroke-width="8" opacity="0.8"/>`);
  g.push(`<path d="M12 ${h * 0.2} q-8 -8 -4 -18" stroke="${sp.fin}" stroke-width="2" fill="none" opacity="0.6"/>`);
  g.push(`<circle cx="32" cy="${-h * 0.15}" r="5.5" fill="#fff"/><circle cx="33" cy="${-h * 0.15}" r="3.4" fill="#1e2433"/>`);
  g.push(`</g>`);
  return g.join("");
}
const fishes = [];
for (let i = 0; i < 9; i++) {
  const sp = pick(species);
  const s = sp.name === "tetra" ? r(0.35, 0.5) : r(0.8, 1.35);
  let x, y, tries = 0;
  do { x = r(130, W - 130); y = r(150, 600); } while (tries++ < 60 && fishes.some((q) => Math.hypot(q.x - x, q.y - y) < 170));
  fishes.push({ x, y, s, sp, flip: rand() < 0.45 });
}
// a school of tetras
for (let i = 0; i < 9; i++) fishes.push({ x: 560 + r(-110, 110), y: 210 + r(-50, 50), s: r(0.32, 0.4), sp: species[3], flip: false });
fishes.sort((a, b) => a.s - b.s).forEach((q) => out.push(fish(q.x, q.y, q.s, q.sp, q.flip)));

// Bubbles from the bottom left
for (let i = 0; i < 24; i++) {
  const y = r(60, 650), x = 200 + Math.sin(y / 50) * 18 + r(-8, 8), rr = r(3, 9);
  out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="none" stroke="#f4fffd" stroke-width="2" opacity="0.8"/>`);
}

// Paper texture over everything
out.push(`<rect width="${W}" height="${H}" filter="url(#paper)" style="mix-blend-mode:multiply" opacity="0.35"/>`);
out.push(`<text x="${W - 22}" y="${H - 14}" text-anchor="end" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#2c6f8f" opacity="0.4">thira-gallery · 076</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${fishes.length} fish)`);
