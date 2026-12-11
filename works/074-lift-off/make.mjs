// 074 — Lift-Off
// Mid-century travel-poster style: banded flat sky, a five-ink palette, a geometric rocket
// and a billowing exhaust plume built from seeded stacks of circles in three tones.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7404;
const W = 1200, H = 800, GROUND = 640;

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

const NAVY = "#1d2a44", TEAL = "#2f7f82", CREAM = "#f3e6c8", ORANGE = "#e8743b", RED = "#c2412d", GOLD = "#f2b544";
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lift-Off</title>
<defs><clipPath id="frame"><rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="6"/></clipPath>
<symbol id="star" viewBox="-5 -5 10 10"><path d="M0 -5L1.2 -1.2 5 0 1.2 1.2 0 5 -1.2 1.2 -5 0 -1.2 -1.2Z" fill="${CREAM}"/></symbol></defs>
<rect width="${W}" height="${H}" fill="${CREAM}"/>
<g clip-path="url(#frame)">`);

// Banded sky: navy at the top stepping to orange at the horizon
const bands = [NAVY, "#22344f", "#283f5a", "#2e5566", TEAL, "#5d9a8a", "#c9a46a", ORANGE];
const bh = (GROUND - 30) / bands.length;
bands.forEach((c, i) => out.push(`<rect x="0" y="${f(30 + i * bh)}" width="${W}" height="${f(bh + 1)}" fill="${c}"/>`));
for (let i = 0; i < 40; i++) {
  const x = r(40, W - 40), y = r(40, 260), s = r(4, 12);
  out.push(`<use href="#star" x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${f(s)}" height="${f(s)}" opacity="${f(r(0.5, 1))}"/>`);
}
// Big low sun
out.push(`<circle cx="860" cy="${GROUND - 40}" r="190" fill="${GOLD}"/>`);
out.push(`<clipPath id="sun"><circle cx="860" cy="${GROUND - 40}" r="190"/></clipPath>`);
for (let k = 0; k < 4; k++) out.push(`<rect clip-path="url(#sun)" x="660" y="${GROUND - 120 + k * 22}" width="400" height="${6 + k * 2}" fill="${ORANGE}"/>`);

// Mesas
out.push(`<path d="M0 ${GROUND} V520 L60 510 L90 470 H210 L240 520 L330 530 L360 ${GROUND} Z" fill="${RED}"/>
<path d="M90 470 H210 L218 486 H84 Z" fill="#e0603c"/>
<path d="M820 ${GROUND} L860 560 L900 540 H1040 L1080 570 L1200 560 V${GROUND} Z" fill="${RED}"/>
<path d="M900 540 H1040 L1048 556 H893 Z" fill="#e0603c"/>`);

// Ground
out.push(`<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#d9a35b"/>
<rect y="${GROUND}" width="${W}" height="10" fill="#b97a3e"/>`);
for (let i = 0; i < 14; i++) out.push(`<rect x="${f(r(40, W - 140))}" y="${f(r(GROUND + 30, H - 50))}" width="${f(r(40, 120))}" height="4" rx="2" fill="#c98d48"/>`);

// Gantry tower (lattice)
const gx = 430, gtop = 210;
out.push(`<g stroke="${NAVY}" stroke-width="5" fill="none">
<path d="M${gx} ${GROUND}V${gtop}M${gx + 60} ${GROUND}V${gtop}"/>`);
for (let y = gtop; y < GROUND; y += 40) out.push(`<path d="M${gx} ${y}H${gx + 60}M${gx} ${y}L${gx + 60} ${y + 40}M${gx + 60} ${y}L${gx} ${y + 40}" stroke-width="3"/>`);
out.push(`<path d="M${gx + 60} 300H${gx + 120}M${gx + 60} 420H${gx + 115}" stroke-width="6"/></g>
<rect x="${gx - 10}" y="${gtop - 18}" width="80" height="18" fill="${NAVY}"/>
<circle cx="${gx + 30}" cy="${gtop - 26}" r="6" fill="${RED}"/>`);

// Plume: circles in three tones, widest near the ground
const RX = 640;
const puffs = [];
for (let i = 0; i < 150; i++) {
  const t = Math.pow(rand(), 0.8); // 0 top, 1 ground
  const y = 470 + t * (GROUND - 450) + r(-10, 10);
  const spread = 30 + t * t * 520;
  const x = RX + (rand() - 0.5) * 2 * spread;
  puffs.push({ x, y, rr: 16 + t * r(26, 60) });
}
puffs.sort((a, b) => a.y - b.y);
for (const p of puffs) {
  out.push(`<circle cx="${f(p.x + p.rr * 0.25)}" cy="${f(p.y + p.rr * 0.2)}" r="${f(p.rr)}" fill="#c9b796"/>`);
}
for (const p of puffs) out.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.rr * 0.92)}" fill="${CREAM}"/>`);
for (const p of puffs) if (p.x < RX + 40) out.push(`<circle cx="${f(p.x - p.rr * 0.3)}" cy="${f(p.y - p.rr * 0.3)}" r="${f(p.rr * 0.4)}" fill="#fff7e6"/>`);
// glow on the plume from the flame
out.push(`<ellipse cx="${RX}" cy="500" rx="90" ry="40" fill="${GOLD}" opacity="0.55"/>`);

// Flame
out.push(`<path d="M${RX - 34} 420 Q${RX - 46} 480 ${RX} 560 Q${RX + 46} 480 ${RX + 34} 420 Z" fill="${RED}"/>
<path d="M${RX - 24} 420 Q${RX - 30} 470 ${RX} 530 Q${RX + 30} 470 ${RX + 24} 420 Z" fill="${ORANGE}"/>
<path d="M${RX - 13} 420 Q${RX - 16} 455 ${RX} 492 Q${RX + 16} 455 ${RX + 13} 420 Z" fill="${GOLD}"/>`);

// Rocket: half-tone body (cream / shadow split down the middle), red nose and fins
out.push(`<g>
<path d="M${RX - 70} 400 L${RX - 110} 440 L${RX - 100} 330 L${RX - 50} 300 Z" fill="${RED}"/>
<path d="M${RX + 70} 400 L${RX + 110} 440 L${RX + 100} 330 L${RX + 50} 300 Z" fill="#9b3022"/>
<path d="M${RX} 90 Q${RX - 70} 180 ${RX - 60} 410 H${RX} Z" fill="${CREAM}"/>
<path d="M${RX} 90 Q${RX + 70} 180 ${RX + 60} 410 H${RX} Z" fill="#cdbd9a"/>
<path d="M${RX} 90 Q${RX - 40} 120 ${RX - 50} 170 H${RX + 50} Q${RX + 40} 120 ${RX} 90 Z" fill="${RED}"/>
<path d="M${RX} 90 Q${RX + 40} 120 ${RX + 50} 170 H${RX} Z" fill="#9b3022"/>
<rect x="${RX - 62}" y="330" width="124" height="16" fill="${TEAL}"/>
<circle cx="${RX}" cy="235" r="30" fill="${NAVY}"/>
<circle cx="${RX}" cy="235" r="20" fill="${TEAL}"/>
<path d="M${RX - 12} 226 a14 14 0 0 1 14 -8" stroke="${CREAM}" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="${RX - 26}" y="404" width="52" height="18" fill="${NAVY}"/>
<path d="M${RX - 3} 300 V420 H${RX + 3} V300 Z" fill="${NAVY}" opacity="0.25"/>
</g>`);

// Spectators on a dune at right
out.push(`<ellipse cx="1110" cy="${H}" rx="270" ry="130" fill="#c38a45"/>`);
let sx = 980;
for (let i = 0; i < 6; i++) {
  const h = r(34, 46), y = H - 130 * Math.sqrt(Math.max(0, 1 - ((sx - 1110) / 270) ** 2)) + 6;
  out.push(`<g fill="${NAVY}"><circle cx="${f(sx)}" cy="${f(y - h)}" r="7"/><path d="M${f(sx - 9)} ${f(y)} V${f(y - h + 14)} Q${f(sx)} ${f(y - h + 4)} ${f(sx + 9)} ${f(y - h + 14)} V${f(y)} Z"/></g>`);
  if (i % 2 === 0) out.push(`<path d="M${f(sx + 6)} ${f(y - h + 16)} L${f(sx + 18)} ${f(y - h - 4)}" stroke="${NAVY}" stroke-width="5" stroke-linecap="round"/>`);
  sx += r(26, 36);
}
out.push(`</g>
<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="6" fill="none" stroke="${NAVY}" stroke-width="4"/>
<text x="${W - 40}" y="${H - 10}" text-anchor="end" font-family="Futura, 'Trebuchet MS', sans-serif" font-size="13" fill="${NAVY}" opacity="0.4">thira-gallery · 074</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${puffs.length} puffs)`);
