// 073 — Friendly Machines
// Two-ink risograph print: every shape is assigned to a pink or a blue drum, shaded with
// halftone dots or hatching, and the blue layer is printed slightly out of register.
// Five original robots line up; their builds are picked by the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7303;
const W = 1200, H = 800, GROUND = 620;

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

const PINK = "#ff4fa3", BLUE = "#2b6cc4", PAPER = "#f4eedf";
const A = [], B = []; // pink layer, blue layer
const fills = { solid: (ink) => ink, dots: (ink) => `url(#d${ink === PINK ? "a" : "b"})`, lines: (ink) => `url(#l${ink === PINK ? "a" : "b"})` };
const put = (layer, el, kind = "solid") => (layer === "a" ? A : B).push(el.replace("FILL", fills[kind](layer === "a" ? PINK : BLUE)));
const rect = (x, y, w, h, rx = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="FILL"/>`;
const circ = (x, y, rr) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="FILL"/>`;
const path = (d) => `<path d="${d}" fill="FILL"/>`;
const line = (d, w) => `<path d="${d}" fill="none" stroke="FILL" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const other = (l) => (l === "a" ? "b" : "a");

function eyes(cx, cy, gap, rr, layer) {
  put(other(layer), circ(cx - gap, cy, rr + 5));
  put(other(layer), circ(cx + gap, cy, rr + 5));
  put(layer, circ(cx - gap + 2, cy, rr * 0.45));
  put(layer, circ(cx + gap + 2, cy, rr * 0.45));
}
function legs(cx, top, spread, len, layer) {
  for (const s of [-1, 1]) {
    put(layer, rect(cx + s * spread - 10, top, 20, len), "lines");
    put(layer, rect(cx + s * spread - 26, GROUND - 16, 52, 16, 8));
  }
}
function arm(x, y, s, len, layer, up) {
  const ex = x + s * len * 0.55, ey = y + (up ? -len * 0.7 : len * 0.6);
  put(layer, line(`M${f(x)} ${f(y)}Q${f(x + s * len * 0.6)} ${f(y)} ${f(ex)} ${f(ey)}`, 12));
  put(other(layer), line(`M${f(ex - 12)} ${f(ey + (up ? -14 : 14))}L${f(ex)} ${f(ey)}L${f(ex + 12)} ${f(ey + (up ? -14 : 14))}`, 7));
}

const builds = {
  box(cx, L) {
    legs(cx, GROUND - 120, 34, 110, L);
    put(L, rect(cx - 80, GROUND - 270, 160, 160, 14));
    put(other(L), rect(cx - 50, GROUND - 230, 100, 70, 8), "dots");
    for (let k = 0; k < 3; k++) put(L === "a" ? "b" : "a", circ(cx - 30 + k * 30, GROUND - 140, 8));
    put(L, rect(cx - 55, GROUND - 380, 110, 100, 18), "dots");
    eyes(cx, GROUND - 335, 26, 12, L);
    put(other(L), line(`M${cx} ${GROUND - 380}V${GROUND - 420}`, 5));
    put(L, circ(cx, GROUND - 426, 10));
    arm(cx - 80, GROUND - 230, -1, 90, L, rand() < 0.5);
    arm(cx + 80, GROUND - 230, 1, 90, L, true);
  },
  round(cx, L) {
    legs(cx, GROUND - 100, 30, 90, L);
    put(L, circ(cx, GROUND - 190, 100));
    put(other(L), path(`M${cx - 100} ${GROUND - 190}A100 100 0 0 0 ${cx + 100} ${GROUND - 190}Z`), "dots");
    put(other(L), circ(cx, GROUND - 190, 30));
    put(L, path(`M${cx - 60} ${GROUND - 300}A60 60 0 0 1 ${cx + 60} ${GROUND - 300}Z`), "lines");
    eyes(cx, GROUND - 326, 24, 9, L);
    put(other(L), line(`M${cx - 40} ${GROUND - 350}l-20 -40M${cx + 40} ${GROUND - 350}l20 -40`, 5));
    put(L, circ(cx - 60, GROUND - 392, 9)); put(L, circ(cx + 60, GROUND - 392, 9));
    arm(cx - 100, GROUND - 200, -1, 70, L, false);
    arm(cx + 100, GROUND - 200, 1, 70, L, rand() < 0.5);
  },
  tall(cx, L) {
    legs(cx, GROUND - 150, 22, 140, L);
    put(L, rect(cx - 45, GROUND - 400, 90, 260, 40), "lines");
    put(other(L), rect(cx - 30, GROUND - 360, 60, 120, 10));
    for (let k = 0; k < 4; k++) put(L, rect(cx - 20, GROUND - 350 + k * 28, 40, 10, 5));
    put(L, rect(cx - 40, GROUND - 480, 80, 70, 10));
    put(other(L), rect(cx - 30, GROUND - 466, 60, 24, 12));
    put(L, rect(cx - 22, GROUND - 460, 44, 10, 5));
    put(other(L), line(`M${cx} ${GROUND - 480}q20 -30 0 -50`, 5));
    arm(cx - 45, GROUND - 360, -1, 120, L, false);
    arm(cx + 45, GROUND - 360, 1, 120, L, true);
  },
  tread(cx, L) {
    put(L, rect(cx - 110, GROUND - 70, 220, 70, 35), "dots");
    for (let k = 0; k < 4; k++) put(other(L), circ(cx - 75 + k * 50, GROUND - 35, 20));
    put(L, path(`M${cx - 90} ${GROUND - 80}L${cx - 60} ${GROUND - 230}H${cx + 60}L${cx + 90} ${GROUND - 80}Z`));
    put(other(L), rect(cx - 70, GROUND - 300, 140, 90, 16), "lines");
    put(L, rect(cx - 56, GROUND - 288, 112, 64, 10));
    put(other(L), line(`M${cx - 36} ${GROUND - 256}q10 -14 20 0M${cx + 16} ${GROUND - 256}q10 -14 20 0M${cx - 20} ${GROUND - 240}q20 12 40 0`, 6));
    put(other(L), circ(cx, GROUND - 150, 26), "dots");
    arm(cx - 75, GROUND - 180, -1, 80, L, true);
    arm(cx + 75, GROUND - 180, 1, 80, L, false);
  },
  bell(cx, L) {
    put(other(L), circ(cx, GROUND - 30, 30));
    put(L, path(`M${cx - 100} ${GROUND - 60}Q${cx - 90} ${GROUND - 300} ${cx} ${GROUND - 310}Q${cx + 90} ${GROUND - 300} ${cx + 100} ${GROUND - 60}Z`), "dots");
    put(L, rect(cx - 110, GROUND - 76, 220, 22, 11));
    put(other(L), circ(cx, GROUND - 230, 46));
    put(L, circ(cx, GROUND - 230, 18));
    put(L, circ(cx + 7, GROUND - 237, 5).replace("FILL", PAPER));
    for (let k = -2; k <= 2; k++) put(other(L), circ(cx + k * 22, GROUND - 140, 7));
    put(other(L), line(`M${cx} ${GROUND - 310}V${GROUND - 360}M${cx - 18} ${GROUND - 360}H${cx + 18}`, 6));
    arm(cx - 90, GROUND - 170, -1, 80, L, false);
    arm(cx + 90, GROUND - 170, 1, 80, L, false);
  },
};

const names = Object.keys(builds).sort(() => rand() - 0.5);
names.forEach((n, i) => builds[n](160 + i * 220, i % 2 ? "b" : "a"));

// Ground stripe, sun disc, little stars
put("b", rect(0, GROUND, W, 14));
put("a", rect(0, GROUND + 14, W, H - GROUND), "dots");
put("a", circ(1010, 150, 70), "lines");
for (let i = 0; i < 16; i++) {
  const x = r(40, W - 40), y = r(40, 170);
  if (Math.hypot(x - 1010, y - 150) < 100) continue;
  put(rand() < 0.5 ? "a" : "b", path(`M${f(x)} ${f(y - 9)}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z`));
}
// Title band
put("b", rect(60, 680, 420, 64, 6));
const title = `<text x="80" y="726" font-family="'Courier New', monospace" font-weight="700" font-size="30" letter-spacing="2" fill="${PAPER}">FRIENDLY MACHINES</text>`;
const sub = `<text x="500" y="724" font-family="'Courier New', monospace" font-size="18" letter-spacing="2" fill="${BLUE}">5 UNITS · 2 INKS · ALL GOOD</text>`;

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Friendly Machines</title>
<defs>
  <pattern id="da" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="4.5" cy="4.5" r="2.4" fill="${PINK}"/></pattern>
  <pattern id="db" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="2.4" fill="${BLUE}"/></pattern>
  <pattern id="la" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="8" height="3.2" fill="${PINK}"/></pattern>
  <pattern id="lb" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="3.2" fill="${BLUE}"/></pattern>
  <filter id="ink"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="4" result="n"/>
    <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.3" result="m"/>
    <feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g filter="url(#ink)" style="mix-blend-mode:multiply" opacity="0.92">${A.join("")}</g>
<g filter="url(#ink)" style="mix-blend-mode:multiply" opacity="0.88" transform="translate(4 -3) rotate(0.25 600 400)">${B.join("")}</g>
<g transform="translate(4 -3)">${title}</g><g style="mix-blend-mode:multiply" filter="url(#ink)">${sub}</g>
<rect x="${W - 190}" y="${H - 38}" width="176" height="28" fill="${PAPER}"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="'Courier New', monospace" font-size="13" fill="${BLUE}" opacity="0.4">thira-gallery · 073</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${names.join(", ")})`);
