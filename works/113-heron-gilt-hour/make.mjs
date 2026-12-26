// 113 — Heron, Gilt Hour
// A decorative panel in the whiplash manner: flat colour inside a swelling ink contour, a gilt
// disc behind the head, irises and reeds whose stems break out over the frame.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1131;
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const out = [];
const push = (s) => out.push(s);

// Catmull-Rom through control points, n samples per span
function spline(p, n = 12, closed = false) {
  const m = p.length, res = [], at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      res.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  if (!closed) res.push(p[m - 1].slice());
  return res;
}
// The same curve written as cubic Beziers
function smooth(p, closed = false) {
  const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}


const INK = "#1c2b27", GOLD = "url(#gold)";
// a line that swells and thins, as a filled shape
function whip(ctrl, w, peak = 0.35, end = 0.12) {
  const s = spline(ctrl, 10), n = s.length, L = [], R = [], step = Math.max(2, Math.round(n / 14));
  for (let i = 0; i < n; i += step) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], t = i / (n - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (w / 2) * (end + (1 - end) * Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(peak)))), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    L.push([s[i][0] + nx * h, s[i][1] + ny * h]); R.unshift([s[i][0] - nx * h, s[i][1] - ny * h]);
  }
  return smooth([...L, s[n - 1], ...R], true);
}
const ink = (list, col = INK) => push(`<path d="${list.map(([c, w, p]) => whip(c, w, p)).join("")}" fill="${col}"/>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Heron, Gilt Hour</title>
<defs>
  <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="150" y1="0" x2="1000" y2="800">
    <stop offset="0" stop-color="#f3dc97"/><stop offset=".22" stop-color="#c9973f"/><stop offset=".42" stop-color="#efd28a"/><stop offset=".62" stop-color="#b9822f"/><stop offset=".8" stop-color="#e9c878"/><stop offset="1" stop-color="#a87328"/>
  </linearGradient>
  <linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa394"/><stop offset=".55" stop-color="#b9c9a8"/><stop offset=".8" stop-color="#e6ddb6"/></linearGradient>
  <linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dbba6"/><stop offset="1" stop-color="#3f7568"/></linearGradient>
  <linearGradient id="wing" gradientUnits="userSpaceOnUse" x1="560" y1="350" x2="300" y2="600"><stop offset="0" stop-color="#a9bfc0"/><stop offset="1" stop-color="#5f8189"/></linearGradient>
  <filter id="leaf" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 -1.8 1.05"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="#17382f"/>`);

// ---------- panel opening
const panel = "M92 744L92 250C92 150 150 84 250 70C330 60 420 56 600 56C780 56 870 60 950 70C1050 84 1108 150 1108 250L1108 744Z";
push(`<clipPath id="p"><path d="${panel}"/></clipPath><path d="${panel}" fill="url(#air)"/><g clip-path="url(#p)">`);
// far bank, two flat tones
push(`<path d="M80 600C200 560 300 588 420 574C560 556 700 580 820 566C940 552 1040 574 1120 556L1120 660L80 660Z" fill="#8fae95"/><path d="M80 626C240 600 380 622 560 608C740 596 900 620 1120 598L1120 680L80 680Z" fill="#6f9684"/>`);
// gilt disc with rays and rings
const [gx, gy, gr] = [648, 318, 246];
push(`<circle cx="${gx}" cy="${gy}" r="${gr}" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>`);
let rays = "";
for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, r0 = i % 2 ? 150 : 96; rays += `M${f(gx + Math.cos(a) * r0)} ${f(gy + Math.sin(a) * r0)}L${f(gx + Math.cos(a) * 204)} ${f(gy + Math.sin(a) * 204)}`; }
push(`<path d="${rays}" stroke="#8a5a1d" stroke-width="1.3" opacity=".55"/><circle cx="${gx}" cy="${gy}" r="208" fill="none" stroke="#7b4f1a" stroke-width="2"/><circle cx="${gx}" cy="${gy}" r="236" fill="none" stroke="#7b4f1a" stroke-width="2"/>`);
let beads = "";
for (let i = 0; i < 36; i++) { const a = (i / 36) * 360; beads += `<path transform="rotate(${f(a)} ${gx} ${gy})" d="M${gx} ${gy - 233}C${gx + 9} ${gy - 226} ${gx + 9} ${gy - 218} ${gx} ${gy - 211}C${gx - 9} ${gy - 218} ${gx - 9} ${gy - 226} ${gx} ${gy - 233}Z"/>`; }
push(`<g fill="#1f4a40">${beads}</g>`);
// water with whiplash ripples
push(`<path d="M80 646C260 636 420 654 620 644C820 634 960 654 1120 642L1120 760L80 760Z" fill="url(#wat)"/>`);
const rip = [];
for (let i = 0; i < 17; i++) {
  const y = 660 + i * 5.6 + r(-3, 3), x = r(60, 860), l = r(120, 380);
  rip.push([[[x, y], [x + l * 0.3, y - 5], [x + l * 0.62, y + 5], [x + l * 0.88, y - 2], [x + l, y - 8], [x + l * 0.97, y - 13], [x + l * 0.92, y - 9]], r(2.4, 4.6), 0.4]);
}
ink(rip, "#e9edc9");
push(`</g>`);

// ---------- frame ornament
push(`<path d="${panel}" fill="none" stroke="${INK}" stroke-width="16"/><path d="${panel}" fill="none" stroke="${GOLD}" stroke-width="9"/>
<path d="M26 26H1174V774H26Z" fill="none" stroke="${GOLD}" stroke-width="5"/><path d="M38 38H1162V762H38Z" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`);
const orn = [
  [[[60, 520], [66, 380], [58, 230], [84, 120], [150, 64], [216, 58], [236, 78], [216, 92], [202, 80]], 9, 0.5],
  [[[66, 330], [50, 250], [58, 160], [92, 96], [112, 62], [96, 50], [84, 62]], 6, 0.45], [[[60, 420], [80, 330], [72, 230], [100, 150], [150, 100]], 5, 0.5],
  [[[60, 520], [52, 600], [70, 660], [62, 720], [50, 700]], 6, 0.3],
];
push(`<g fill="${GOLD}">${[1, -1].map((s) => `<path transform="${s < 0 ? "translate(1200 0) scale(-1 1)" : ""}" d="${orn.map(([c, w, p]) => whip(c, w, p)).join("")}M${70} 60C84 72 84 96 66 108C54 94 54 72 70 60Z"/>`).join("")}</g>`);

// ---------- reeds: long blades, some folded, breaking over the frame
function blade(x, y, pts, w, fill) {
  const c = [[x, y], ...pts];
  push(`<path d="${whip(c, w, 0.3, 0.05)}" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`);
  ink([[c.map(([a, b], i) => [a + 1.5, b + 1]).slice(0, -1), 1.8, 0.4]], "#1f4a40");
}
const G1 = "#4f8a6a", G2 = "#2f6a55", G3 = "#8db07a";
blade(196, 752, [[190, 600], [214, 430], [180, 260], [120, 170], [60, 150]], 21, G2);
blade(232, 756, [[240, 600], [222, 440], [262, 300], [330, 226], [372, 238]], 18, G3);
blade(160, 752, [[150, 640], [110, 520], [70, 460], [30, 470]], 19, G1);
blade(262, 756, [[270, 680], [296, 600], [270, 510], [286, 430]], 15, G1);
blade(1030, 756, [[1040, 600], [1010, 440], [1052, 280], [1120, 190], [1176, 186]], 22, G2);
blade(990, 756, [[984, 620], [1010, 470], [964, 330], [900, 262], [858, 276]], 17, G3);
blade(1072, 756, [[1084, 640], [1120, 540], [1162, 500]], 19, G1);
// bulrushes
for (const [c, hx, hy, a] of [[[[214, 756], [206, 600], [226, 420], [207, 246]], 204, 214, -7], [[[1010, 756], [1022, 600], [998, 430], [1018, 262]], 1019, 226, 6], [[[244, 756], [256, 620], [240, 500], [250, 386]], 253, 356, 6]]) {
  push(`<path d="${whip(c, 7, 0.3, 0.75)}" fill="#23503f"/>`);
  push(`<g transform="translate(${hx} ${hy}) rotate(${a})"><path d="M0 -78V-40" stroke="${INK}" stroke-width="3"/><path d="M0 -46C11 -46 12 -34 12 0C12 34 11 44 0 44C-11 44 -12 34 -12 0C-12 -34 -11 -46 0 -46Z" fill="#7a4526" stroke="${INK}" stroke-width="2.6"/><path d="M-5 -34C-7 -10 -7 14 -5 34" stroke="#c98a4e" stroke-width="3" fill="none" stroke-linecap="round"/></g>`);
}

// ---------- heron
const leg = "#c08a3e";
// raised leg behind
const legs = (d, w) => { push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${leg}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`); };
legs("M632 640C646 648 656 664 654 684M632 640C636 656 632 674 620 686M632 640C622 650 608 655 596 652", 4.5);
legs("M572 500C574 534 566 560 554 584C580 606 604 624 632 640", 8);
push(`<circle cx="554" cy="584" r="7.5" fill="${leg}" stroke="${INK}" stroke-width="2.4"/>`);
// standing leg, reflected rings at the water
legs("M536 704C560 706 580 712 596 722M536 704C552 712 560 722 562 734M536 704C516 708 500 716 488 724", 5);
legs("M524 500C530 540 526 574 518 606C522 640 530 676 536 704", 9);
push(`<circle cx="518" cy="606" r="8.5" fill="${leg}" stroke="${INK}" stroke-width="2.4"/>`);
push(`<g fill="none" stroke="#e9edc9" stroke-width="2.6"><ellipse cx="537" cy="700" rx="30" ry="6"/><ellipse cx="539" cy="702" rx="58" ry="12" opacity=".7"/></g>`);
// thigh feathers
push(`<path d="M480 480C490 530 510 552 524 566C540 552 548 536 552 520C560 544 566 548 574 554C590 530 598 500 596 460Z" fill="#e7dfc8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
// neck and body
const bodyP = [[676, 160], [650, 143], [618, 146], [592, 168], [574, 206], [572, 250], [584, 296], [580, 334], [540, 356], [470, 392], [400, 456], [352, 530], [404, 548], [480, 536], [556, 512], [612, 466], [640, 412], [648, 356], [636, 300], [618, 254], [622, 216], [644, 196], [672, 188]];
push(`<path d="${smooth(bodyP, true)}" fill="#f6efdc" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
// grey shade down the back of the neck
push(`<path d="${smooth([[612, 166], [588, 196], [580, 246], [594, 296], [592, 340], [566, 366], [556, 350], [580, 326], [578, 292], [570, 250], [574, 206], [592, 170]], true)}" fill="#a9bfc0"/>`);
// dark dashes down the fore-neck
const dash = [];
for (let i = 0; i < 9; i++) { const p = spline([[624, 226], [622, 260], [634, 300], [642, 350], [636, 400]], 10)[i * 5 - (i > 7 ? 2 : 0)]; dash.push([[[p[0] - 6, p[1] - 9], [p[0] - 5, p[1] + 2], [p[0] - 1, p[1] + 12]], 5.5, 0.4]); }
ink(dash);
// wing: ground, coverts, long quills
const wing = [[566, 358], [500, 374], [430, 420], [370, 490], [316, 566], [262, 634], [330, 616], [420, 574], [510, 532], [578, 480], [606, 420], [598, 372]];
push(`<path d="${smooth(wing, true)}" fill="url(#wing)" stroke="${INK}" stroke-width="4"/>`);
const quill = (c, w, col) => push(`<path d="${whip(c, w, 0.62, 0.1)}" fill="${col}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`);
for (let i = 0; i < 7; i++) quill([[492 + i * 13, 446 + i * 6], [424 + i * 16, 520 + i * 5], [350 + i * 20, 580 + i * 1], [262 + i * 32, 640 - i * 11]], 27, ["#24464d", "#2d525a", "#365e66"][i % 3]);
for (let i = 0; i < 6; i++) quill([[500 + i * 14, 404 + i * 10], [440 + i * 17, 456 + i * 10], [388 + i * 24, 520 + i * 4], [350 + i * 33, 568 - i * 6]], 27, i % 2 ? "#87a4a8" : "#9ab4b6");
for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) {
  const x = 462 + i * 22 + row * 25, y = 420 + i * 12.5 - row * 21 + i * i * 0.6;
  push(`<path d="M${f(x + 22)} ${f(y - 22)}C${f(x + 2)} ${f(y - 14)} ${f(x - 14)} ${f(y + 6)} ${f(x - 16)} ${f(y + 24)}C${f(x + 4)} ${f(y + 22)} ${f(x + 24)} ${f(y + 6)} ${f(x + 30)} ${f(y - 10)}Z" fill="${row % 2 ? "#c3d2cf" : "#b2c6c6"}" stroke="${INK}" stroke-width="1.9"/>`);
}
push(`<path d="${smooth([[590, 352], [556, 354], [520, 368], [540, 384], [576, 396], [604, 400], [606, 374]], true)}" fill="${INK}"/>`);
// scapular and breast plumes, the longest whiplash lines of the bird
const pl = [];
for (let i = 0; i < 6; i++) pl.push([[[540 + i * 9, 392 + i * 6], [470 + i * 12, 456 + i * 9], [420 + i * 13, 540 + i * 9], [372 + i * 10, 596 + i * 9], [340 + i * 10, 604 + i * 11]], 5.4, 0.3]);
ink(pl, "#fbf6e6");
const br = [];
for (let i = 0; i < 7; i++) br.push([[[640 - i * 7, 398 + i * 12], [640 - i * 8, 446 + i * 9], [622 - i * 8, 500 + i * 5], [630 - i * 9, 540 + i * 2]], 7, 0.3]);
push(`<path d="${br.map(([c, w, p]) => whip(c, w, p)).join("")}" fill="#fbf6e6" stroke="${INK}" stroke-width="1.6"/>`);
// head: cap, crest, bill, eye
push(`<path d="${smooth([[672, 166], [650, 152], [620, 156], [600, 172], [606, 178], [632, 172], [656, 176]], true)}" fill="${INK}"/>`);
ink([[[[616, 162], [580, 176], [540, 214], [498, 232], [454, 224], [440, 208]], 11, 0.3], [[[610, 168], [578, 192], [548, 236], [508, 262], [476, 262]], 9, 0.3]]);
push(`<path d="M668 156C716 164 772 180 832 206C770 204 716 200 668 194C662 182 662 166 668 156Z" fill="#e0a742" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M660 180C710 184 770 194 820 203" stroke="${INK}" stroke-width="2.4" fill="none"/><path d="M680 164C714 170 752 181 784 192" stroke="#fbe6a6" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="652" cy="173" r="8.6" fill="#f3c94f" stroke="${INK}" stroke-width="2.6"/><circle cx="653.5" cy="173" r="3.8" fill="${INK}"/>`);

// ---------- irises in front
const petal = (p, fill) => `<path d="${p}" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`;
push(`<defs><g id="iris">
${petal("M-4 -8C-34 -26 -46 -66 -20 -96C-2 -84 8 -44 2 -8Z", "#d98a86")}${petal("M4 -8C34 -26 48 -64 24 -94C4 -84 -8 -44 -2 -8Z", "#cf7472")}${petal("M0 -4C-22 -34 -20 -78 2 -108C24 -78 22 -34 0 -4Z", "#e7a69b")}
${petal("M-4 -8C-34 -22 -72 -10 -84 24C-90 44 -80 62 -64 60C-58 34 -36 14 0 4Z", "#b4484f")}${petal("M4 -8C34 -22 72 -10 86 22C92 42 82 60 66 58C60 34 36 14 0 4Z", "#b4484f")}${petal("M-8 -4C-28 18 -30 58 -4 84C24 66 30 20 8 -4Z", "#c65a5c")}
<path d="M-2 2C-6 22 -6 40 -3 56M-18 0C-38 6 -56 18 -64 34M18 0C38 6 56 18 66 32" stroke="#f3cf6a" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M0 -20C-4 -50 -2 -74 2 -92M-14 -22C-24 -44 -26 -64 -20 -80M14 -22C26 -44 28 -62 22 -78M-12 30C-14 48 -10 62 -4 74M10 26C14 44 8 60 2 72" stroke="#7d2b36" stroke-width="1.6" fill="none"/></g></defs>`);
blade(846, 758, [[860, 680], [900, 590], [968, 540], [1010, 560]], 26, G1);
blade(812, 758, [[800, 690], [764, 620], [728, 600], [704, 616]], 21, G3);
ink([[[[838, 758], [844, 680], [830, 600], [842, 520]], 10, 0.3], [[[866, 758], [890, 690], [936, 640], [950, 604]], 9, 0.3], [[[826, 758], [810, 700], [772, 670], [752, 648]], 8, 0.3]], "#23503f");
push(`<use href="#iris" transform="translate(842 492) scale(1.02)"/><use href="#iris" transform="translate(954 592) rotate(16) scale(.74)"/>`);
push(`<path d="M752 652C734 636 732 612 742 592C758 604 768 630 760 650Z" fill="#c65a5c" stroke="${INK}" stroke-width="2.6"/><path d="M764 672C746 664 738 648 740 634C756 636 768 650 770 664Z" fill="${G1}" stroke="${INK}" stroke-width="2.4"/>`);
blade(880, 760, [[888, 710], [920, 670], [964, 664]], 18, G2);
blade(790, 760, [[780, 724], [748, 706], [716, 716]], 15, G2);
// bottom rail back over the stems
push(`<path d="M84 740H1116V764H84Z" fill="${INK}"/><path d="M84 743.5H1116V752.5H84Z" fill="${GOLD}"/>`);

push(`<rect width="${W}" height="${H}" filter="url(#leaf)" opacity=".2"/>`);
push(`<text x="${W - 26}" y="${H - 8}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 113</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
