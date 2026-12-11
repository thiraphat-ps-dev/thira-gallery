// 071 — Afternoon Fruit
// Gouache-style still life: flat opaque shapes with wobbly displaced edges, a dark crescent
// for shade, a pale dab for light, brushy background strokes and a paper grain on top.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7101;
const W = 1200, H = 800, TABLE = 540;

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
<title>Afternoon Fruit</title>
<defs>
  <filter id="g" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/>
    <feDisplacementMap in="SourceGraphic" scale="7"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="grain">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.22 0"/>
  </filter>
</defs>`);

// Wall: deep green with brushy strokes
out.push(`<rect width="${W}" height="${TABLE + 10}" fill="#2e4a43"/>`);
out.push(`<g filter="url(#g)" stroke-linecap="round" fill="none">`);
for (let i = 0; i < 260; i++) {
  const x = r(-80, W), y = r(-20, TABLE), len = r(90, 240), a = r(-0.42, -0.18);
  const c = pick(["#335249", "#284139", "#3a5a4f", "#2a463e", "#3f6154"]);
  out.push(`<path d="M${f(x)} ${f(y)}q${f(len / 2)} ${f(r(-14, 14))} ${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}" stroke="${c}" stroke-width="${f(r(18, 40))}" opacity="${f(r(0.35, 0.7))}"/>`);
}
out.push(`</g>`);
// window light patch
out.push(`<path d="M820 40 L1150 20 L1170 380 L860 420 Z" fill="#4c7466" opacity="0.45" filter="url(#soft)"/>`);

// Table top + front edge
out.push(`<g filter="url(#g)">
<path d="M-20 ${TABLE} L${W + 20} ${TABLE - 14} L${W + 20} 700 L-20 712 Z" fill="#b97a3f"/>
<path d="M-20 712 L${W + 20} 700 L${W + 20} ${H + 20} L-20 ${H + 20} Z" fill="#7a4524"/>
<path d="M-20 712 L${W + 20} 700" stroke="#d39a5c" stroke-width="5"/>
</g>`);
// wood grain strokes
out.push(`<g filter="url(#g)" fill="none" stroke-linecap="round">`);
for (let i = 0; i < 40; i++) {
  const y = r(TABLE + 6, 696), x = r(-50, W);
  out.push(`<path d="M${f(x)} ${f(y)}l${f(r(80, 260))} ${f(r(-4, 2))}" stroke="${pick(["#a86a35", "#c98b4d", "#9f6131"])}" stroke-width="${f(r(3, 7))}" opacity="0.7"/>`);
}
out.push(`</g>`);

// White cloth draped over the table, folding down the front
out.push(`<g filter="url(#g)">
<path d="M150 600 Q330 560 560 575 Q760 560 900 600 L960 690 Q900 700 880 780 Q840 790 800 760 Q760 800 700 770 Q640 805 590 765 Q540 800 470 760 Q420 790 380 740 Q330 760 300 705 L210 690 Z" fill="#ece3d1"/>
<path d="M300 705 Q330 760 380 740 Q400 725 395 705 Z" fill="#cfc4ae"/>
<path d="M560 712 Q600 745 590 765 Q640 790 640 712 Z" fill="#d6cbb5"/>
<path d="M780 705 Q800 740 800 760 Q840 790 880 780 Q880 730 860 700 Z" fill="#cdc1aa"/>
<path d="M210 690 L960 690" stroke="#f7f1e4" stroke-width="6" opacity="0.8"/>
</g>`);

// Cast shadows (soft, under objects)
for (const [cx, cy, rx, ry] of [[470, 650, 190, 26], [820, 655, 110, 20], [300, 668, 70, 12], [640, 680, 70, 12], [945, 690, 50, 9]]) {
  out.push(`<ellipse cx="${cx + 18}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#5c4a35" opacity="0.4" filter="url(#soft)"/>`);
}

// Jug (right, behind)
out.push(`<g filter="url(#g)">
<path d="M990 430 Q1075 430 1068 510 Q1060 580 990 590" stroke="#2c4f88" stroke-width="18" fill="none"/>
<path d="M868 392 Q866 440 836 470 Q768 540 786 610 Q806 662 905 662 Q1004 662 1024 610 Q1042 540 974 470 Q944 440 942 392 Z" fill="#3c64a3"/>
<path d="M960 455 Q1042 540 1024 610 Q1004 662 905 662 Q990 620 990 560 Q992 500 940 452 Z" fill="#284577"/>
<ellipse cx="905" cy="390" rx="42" ry="11" fill="#5d84c0"/>
<ellipse cx="905" cy="391" rx="32" ry="6" fill="#1d3157"/>
<path d="M866 386 L834 376 L868 400 Z" fill="#5d84c0"/>
<path d="M826 500 Q800 550 812 600" stroke="#86a8d8" stroke-width="12" fill="none" stroke-linecap="round" opacity="0.8"/>
<path d="M806 540 Q905 566 1018 540" stroke="#e9d9a8" stroke-width="7" fill="none" opacity="0.85"/>
<path d="M800 562 Q905 590 1022 562" stroke="#e9d9a8" stroke-width="3" fill="none" opacity="0.6"/>
</g>`);

// Fruit helper: body, shade crescent, highlight dab
function fruit(cx, cy, rx, ry, base, shade, light, rot = 0) {
  return `<g filter="url(#g)" transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})">
<ellipse rx="${rx}" ry="${ry}" fill="${shade}"/>
<ellipse cx="${f(-rx * 0.12)}" cy="${f(-ry * 0.1)}" rx="${f(rx * 0.84)}" ry="${f(ry * 0.84)}" fill="${base}"/>
<ellipse cx="${f(-rx * 0.38)}" cy="${f(-ry * 0.4)}" rx="${f(rx * 0.22)}" ry="${f(ry * 0.14)}" fill="${light}" transform="rotate(-30 ${f(-rx * 0.38)} ${f(-ry * 0.4)})"/>
</g>`;
}

// Bowl back rim (fruit sits in front of it)
out.push(`<g filter="url(#g)"><ellipse cx="470" cy="545" rx="200" ry="34" fill="#a6432f"/><ellipse cx="470" cy="548" rx="186" ry="26" fill="#6e2a1f"/></g>`);

// Oranges in the bowl
const oranges = [[530, 500, 52], [600, 520, 46], [440, 528, 48], [365, 535, 42]];
for (const [x, y, s] of oranges) out.push(fruit(x, y, s, s * 0.95, "#e8822a", "#b5541b", "#fbc27a", r(-20, 20)));
for (const [x, y, s] of oranges) out.push(`<circle cx="${f(x - s * 0.05)}" cy="${f(y - s * 0.88)}" r="3" fill="#5b5a2a"/>`);

// Bowl front
out.push(`<g filter="url(#g)">
<path d="M270 545 Q290 650 470 660 Q650 650 670 545 Q600 580 470 580 Q340 580 270 545 Z" fill="#c25236"/>
<path d="M560 576 Q640 565 670 545 Q650 650 470 660 Q600 620 600 576 Z" fill="#8e3624"/>
<path d="M300 580 Q340 625 420 640" stroke="#e89070" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.8"/>
<path d="M300 598 Q470 640 640 598" stroke="#f1d27c" stroke-width="5" fill="none" stroke-dasharray="2 16" stroke-linecap="round"/>
<ellipse cx="470" cy="664" rx="70" ry="9" fill="#7c2f20"/>
</g>`);

// Grapes behind
const gx = 300, gy = 560;
for (let i = 0; i < 22; i++) {
  const row = Math.floor(i / 5), x = gx + (i % 5) * 24 - row * 9 + row * row * 2 + r(-5, 5), y = gy + row * 18 + r(-4, 4);
  out.push(`<g filter="url(#g)"><circle cx="${f(x)}" cy="${f(y)}" r="15" fill="${pick(["#5b2a5e", "#6d3471", "#4c2250"])}"/><circle cx="${f(x - 5)}" cy="${f(y - 5)}" r="4" fill="#b18ab8" opacity="0.8"/></g>`);
}
out.push(`<path d="M360 552 Q372 528 400 520" stroke="#5a4a2a" stroke-width="5" fill="none" filter="url(#g)"/>`);
out.push(`<path d="M400 520 q30 -30 60 -10 q-20 30 -60 10Z" fill="#6b8a3a" filter="url(#g)"/>`);

// Pear leaning left, lemon in front right, a sliced fig
out.push(`<g filter="url(#g)" transform="translate(275 600) rotate(-14)">
<path d="M0 -110 Q-20 -80 -26 -50 Q-64 -20 -58 20 Q-50 62 0 62 Q50 62 58 20 Q64 -20 28 -50 Q20 -80 0 -110 Z" fill="#b9b443"/>
<path d="M20 -60 Q60 -20 58 20 Q50 62 0 62 Q40 30 30 -10 Q26 -40 10 -70 Z" fill="#7f7d27"/>
<ellipse cx="-24" cy="-10" rx="10" ry="22" fill="#e6e08a" transform="rotate(14 -24 -10)"/>
<path d="M0 -108 Q6 -126 16 -132" stroke="#4d3a20" stroke-width="5" fill="none" stroke-linecap="round"/>
</g>`);
out.push(fruit(645, 668, 50, 34, "#f0cf3a", "#c79a1d", "#fff1a1", -8));
out.push(`<path d="M690 668 q16 -4 20 2 q-8 6 -20 -2Z" fill="#c79a1d" filter="url(#g)"/>`);
out.push(`<g filter="url(#g)" transform="translate(945 680)">
<path d="M-48 0 Q-46 -46 0 -48 Q46 -46 48 0 Z" fill="#5a2e4a"/>
<path d="M-38 -2 Q-36 -36 0 -38 Q36 -36 38 -2 Z" fill="#e9b98a"/>
<path d="M-24 -4 Q-22 -26 0 -28 Q22 -26 24 -4 Z" fill="#b8413b"/>
<path d="M-48 0 L48 0" stroke="#f2e3c6" stroke-width="3"/>
</g>`);
for (let i = 0; i < 18; i++) out.push(`<circle cx="${f(945 + r(-18, 18))}" cy="${f(680 - r(5, 24))}" r="1.8" fill="#f6dca4"/>`);

// Paper grain over everything
out.push(`<rect width="${W}" height="${H}" filter="url(#grain)"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 071</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
