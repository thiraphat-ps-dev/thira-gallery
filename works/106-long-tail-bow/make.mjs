// 106 — Long-Tail Bow
// The tall prow of a long-tail boat as flat poster shapes: planks fan between rail and waterline, garlands are
// strung bead by bead on sagging curves, and the boat's shadow lies on the sand below the clear water.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10607;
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
const TAU = Math.PI * 2;

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Long-Tail Bow</title>`);
const bez = (p, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); };
const C = (p, move = true) => `${move ? `M${f(p[0][0])} ${f(p[0][1])}` : ""}C${p.slice(1).map((q) => `${f(q[0])} ${f(q[1])}`).join(" ")}`;
const mixB = (a, b, t) => a.map((p, i) => p.map((v, k) => v + (b[i][k] - v) * t));

push(`<defs>
  <filter id="soft"><feGaussianBlur stdDeviation="7"/></filter>
  <g id="mar"><circle r="11" fill="#e0780d"/><circle r="8.500" cx="-1" cy="-1" fill="#ffa81f"/><path d="M-6 -1l5 -5l5 4l-2 6l-6 0Z" fill="#ffcf3f"/></g>
  <g id="jas"><circle r="6.500" fill="#d8e3cf"/><circle r="5.500" cx="-.8" cy="-.8" fill="#fffdf2"/></g>
  <g id="rose"><circle r="12" fill="#b3123f"/><circle r="9" cx="-1" cy="-1" fill="#e8315d"/><path d="M-5 0a5 5 0 1 1 6 4M-2 -1a2 2 0 1 1 3 2" stroke="#8d0c32" stroke-width="2" fill="none"/></g>
</defs>
<rect width="${W}" height="${H}" fill="#ffe7bd"/>
<circle cx="905" cy="150" r="74" fill="#fff6dc"/>
<path d="M0 120H210a22 22 0 0 1 0 44H150a18 18 0 0 0 0 36H0ZM1200 236H1010a20 20 0 0 1 0 -40H1060a17 17 0 0 0 0 -34H1200Z" fill="#fff6dc"/>`);

// Limestone islands: lit left faces, shaded right, scrub on the ledges, undercut at the tide line
const karst = (d, sh, green, c) => push(`<path d="${d}" fill="${c[0]}"/><path d="${sh}" fill="${c[1]}"/><path d="${green}" fill="${c[2]}"/>`);
karst("M596 420C600 350 620 300 652 286C676 276 690 300 700 330C716 300 744 290 760 322C776 350 782 390 786 420Z", "M664 288C690 290 694 330 690 420H786C782 390 776 350 760 322C744 300 730 320 722 420H700C706 360 700 330 700 330C690 300 680 288 664 288Z", "M614 330C622 296 650 270 676 290C690 300 676 318 660 312C646 322 632 316 614 330ZM716 314C728 290 752 288 762 316C750 312 736 326 716 314Z", ["#9ccfc4", "#78b7b0", "#5da596"]);
karst("M-20 440V210C10 150 60 128 104 150C140 168 150 214 178 226C214 222 236 262 244 312C262 330 270 390 276 440Z", "M104 150C140 168 150 214 178 226C214 222 236 262 244 312C262 330 270 390 276 440H190C206 380 196 330 176 300C150 290 130 240 122 200C118 180 112 164 104 150ZM40 210C56 270 50 340 70 440H20C30 350 20 280 40 210Z", "M-20 226C0 150 60 110 112 140C140 154 146 184 160 206C134 198 122 176 98 184C70 176 50 206 30 200C10 214 0 236 -20 250ZM170 232C200 206 236 246 246 306C230 290 214 262 170 232ZM-20 330C10 316 30 334 26 356C6 350 0 366 -20 366Z", ["#f1c99a", "#c98f73", "#2f8a72"]);
push(`<path d="M-20 424H282L274 442H-20ZM592 412H790L786 424H598Z" fill="#7b5a57" opacity=".55"/>`);
// Water: bands from horizon to clear shallows
push(`<path d="M0 420H1200V800H0Z" fill="#0c8f9f"/><path d="M0 446C200 438 420 462 640 450C860 440 1020 458 1200 446V800H0Z" fill="#12a9b0"/><path d="M0 500C180 484 360 520 560 506C800 492 1000 520 1200 500V800H0Z" fill="#2cc4bf"/><path d="M0 590C200 566 380 600 560 598C800 604 1000 590 1200 606V800H0Z" fill="#5fd9cb"/><path d="M0 700C200 672 420 704 620 712C860 716 1020 700 1200 716V800H0Z" fill="#96e8d6"/>`);
push(`<path d="M130 424C200 414 330 416 420 424Z" fill="#fff4d6"/>`);
// light net on the bottom
let net = ""; for (let i = 0; i < 58; i++) { const y = r(600, 790), k = (y - 560) / 230, x = r(-20, 1180), w = r(50, 130) * (0.4 + k * 0.7), h = w * 0.2; net += `M${f(x)} ${f(y)}q${f(w * 0.3)} ${f(-h)} ${f(w * 0.6)} ${f(-h * 0.1)}t${f(w * 0.5)} ${f(-h * 0.4)}`; }
push(`<path d="${net}" fill="none" stroke="#e2fff2" stroke-width="3" stroke-linecap="round" opacity=".6"/>`);
let gl = ""; for (let i = 0; i < 36; i++) { const y = r(432, 540), w = r(20, 80) * (y - 380) / 100; gl += `M${f(r(0, 1160))} ${f(y)}h${f(w)}`; }
push(`<path d="${gl}" stroke="#d9fbf0" stroke-width="3" stroke-linecap="round" opacity=".55"/>`);
// boat shadow on the sand
push(`<path d="M470 742C640 706 900 716 1220 720V820H700C600 800 480 776 470 742Z" fill="#0c7f86" opacity=".55" filter="url(#soft)"/>`);

// ---- Hull ----
const stemF = [[388, 58], [392, 250], [440, 500], [604, 676]], stemB = [[452, 46], [446, 220], [476, 420], [648, 668]];
const sheerN = [[466, 330], [620, 432], [880, 452], [1230, 420]], water = [[600, 672], [780, 700], [1000, 704], [1230, 696]];
const sheerF = [[462, 296], [620, 352], [860, 344], [1230, 300]];
// inside: far wall, floor, ribs, thwarts
push(`<path d="${C(sheerF)}L1230 430${C(sheerN.slice().reverse(), false)}Z" fill="#8c3f2b"/>`);
push(`<path d="M560 372C740 396 960 388 1230 352V440H640Z" fill="#b95b36"/><path d="M640 392C800 408 980 400 1230 368V384C1000 414 800 420 660 406Z" fill="#d97d47"/>`);
let ribs = ""; for (let i = 1; i < 9; i++) { const a = bez(sheerF, i / 9), b = bez(sheerN, i / 9 + 0.02); ribs += `M${f(a[0])} ${f(a[1] + 10)}Q${f(a[0] - 10)} ${f(a[1] + 40)} ${f(b[0] - 18)} ${f(b[1] - 16)}`; }
push(`<path d="${ribs}" stroke="#6d2c22" stroke-width="9" fill="none" stroke-linecap="round"/>`);
push(`<path d="${C(sheerF)}" stroke="#ffc779" stroke-width="13" fill="none"/><path d="${C(sheerF)}" stroke="#d8483c" stroke-width="4" fill="none" transform="translate(0 7)"/>`);
// seats
for (const [x, y, w, h] of [[826, 384, 150, 30], [1010, 374, 170, 34]]) push(`<path d="M${x} ${y - 26}l${w} -12l-22 ${h + 16}l${-w} 14Z" fill="#ffd796"/><path d="M${x - 22} ${y + h + 4 - 12}l${w} -14v14l${-w} 14Z" fill="#c5743d"/>`);
// near side: planks interpolated between rail and waterline
const cols = ["#f0913f", "#e27f35", "#ee8b3b", "#d8722f", "#e27f35", "#c9632b", "#b95426"];
for (let i = 0; i < 7; i++) {
  const a = mixB(sheerN, water, i / 7), b = mixB(sheerN, water, (i + 1) / 7);
  push(`<path d="${C(a)}L1230 ${f(b[3][1] + 1)}${C(b.map((p) => [p[0], p[1] + 1]).reverse(), false)}Z" fill="${cols[i]}"/>`);
}
let seams = "", nails = ""; for (let i = 1; i < 7; i++) { const c = mixB(sheerN, water, i / 7); seams += C(c); for (let k = 1; k < 11; k++) { const p = bez(c, k / 11); nails += `M${f(p[0])} ${f(p[1] - 8)}h.01`; } }
push(`<path d="${seams}" fill="none" stroke="#8c3a20" stroke-width="3"/><path d="${nails}" stroke="#8c3a20" stroke-width="5" stroke-linecap="round" opacity=".7"/>`);
// painted bands under the rail
const strip = (t0, t1, c) => { const a = mixB(sheerN, water, t0), b = mixB(sheerN, water, t1); push(`<path d="${C(a)}L1230 ${f(b[3][1])}${C(b.slice().reverse(), false)}Z" fill="${c}"/>`); };
strip(0.02, 0.17, "#0d7f8c"); strip(0.17, 0.215, "#fff3d6"); strip(0.215, 0.27, "#e5403f");
{ let d = ""; for (let k = 1; k < 26; k++) { const p = bez(mixB(sheerN, water, 0.095), k / 26), q = 5 + k * 0.42; d += `M${f(p[0] - q)} ${f(p[1])}L${f(p[0])} ${f(p[1] - q)}L${f(p[0] + q)} ${f(p[1])}L${f(p[0])} ${f(p[1] + q)}Z`; } push(`<path d="${d}" fill="#ffd05a"/>`); }
push(`<path d="${C(sheerN)}" stroke="#ffd796" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${C(sheerN)}" stroke="#a84a26" stroke-width="4" fill="none" transform="translate(0 9)"/>`);
// shade at the foot of the hull, wet edge
push(`<path d="${C(mixB(sheerN, water, 0.84))}L1230 700${C(water.slice().reverse(), false)}Z" fill="#7c2f22" opacity=".5"/>`);
// stem: the tall curved timber
push(`<path d="${C(stemF)}L648 668${C(stemB.slice().reverse(), false)}Q418 34 388 58Z" fill="#ffc06a"/>`);
const stemM = mixB(stemF, stemB, 0.5);
push(`<path d="${C(stemM)}L648 668${C(stemB.slice().reverse(), false)}L${stemM[0].join(" ")}Z" fill="#c8662f"/><path d="${C(mixB(stemF, stemB, 0.2))}" stroke="#ffe6ae" stroke-width="5" fill="none"/>`);
push(`<path d="M388 58Q418 34 452 46L451 84Q420 74 389 96Z" fill="#e5403f"/><path d="M389 96Q420 74 451 84L450 98Q420 90 390 110Z" fill="#fff3d6"/>`);
// foam where the bow meets the water, and reflection shapes
push(`<path d="M520 690C560 664 610 668 650 672C800 700 1000 704 1230 694V712C1000 722 820 720 680 700C630 694 570 700 520 690Z" fill="#fffdf0"/>`);
push(`<path d="M560 716C700 736 960 744 1200 728L1200 742C1000 760 760 756 560 716ZM660 764C800 782 980 780 1120 768C980 796 780 796 660 764Z" fill="#e8893f" opacity=".75"/><path d="M440 700q30 -12 60 -4M420 730q50 -18 90 -4M470 756q40 -10 80 4" stroke="#fffdf0" stroke-width="5" fill="none" stroke-linecap="round"/>`);
// mooring rope
push(`<path d="M452 430C340 500 200 560 -20 590" stroke="#7a5236" stroke-width="10" fill="none"/><path d="M452 430C340 500 200 560 -20 590" stroke="#f3d9a2" stroke-width="7" stroke-dasharray="9 4" fill="none"/>`);

// ---- Cloths knotted round the stem ----
const S = (t, side) => bez(side ? stemB : stemF, t);
const tail = (x, y, pts, c, dk) => { // ribbon that widens and folds in the wind
  const [a, b, e, w] = pts; push(`<path d="M${x} ${y}C${x + a[0]} ${y + a[1]} ${x + b[0]} ${y + b[1]} ${x + e[0]} ${y + e[1]}L${x + e[0] - 14} ${y + e[1] + w * 0.55}L${x + e[0] + 4} ${y + e[1] + w}C${x + b[0] - 6} ${y + b[1] + w} ${x + a[0] - 12} ${y + a[1] + w * 0.8} ${x - 4} ${y + 26}Z" fill="${c}"/><path d="M${x - 2} ${y + 13}C${x + a[0] - 6} ${y + a[1] + w * 0.45} ${x + b[0] - 3} ${y + b[1] + w * 0.6} ${x + e[0] - 14} ${y + e[1] + w * 0.55}L${x + e[0] + 4} ${y + e[1] + w}C${x + b[0] - 6} ${y + b[1] + w} ${x + a[0] - 12} ${y + a[1] + w * 0.8} ${x - 4} ${y + 26}Z" fill="${dk}"/>`); };
const cloths = [[0.17, "#ffd23c", "#e09a14", [[70, -40], [130, 60], [236, 6], 46]], [0.235, "#19a36b", "#0c7450", [[60, 10], [140, 90], [250, 74], 48]], [0.3, "#f0457d", "#b81e58", [[70, 20], [120, 130], [226, 150], 52]], [0.365, "#3f6fd8", "#2647a0", [[50, 40], [90, 130], [170, 190], 48]]];
for (const [t, c, dk, tl] of cloths) { const b = S(t, 1); tail(b[0] - 4, b[1] - 6, tl, c, dk); }
for (const [t, c, dk] of cloths) {
  const a = S(t - 0.03, 0), b = S(t - 0.024, 1), a2 = S(t + 0.035, 0), b2 = S(t + 0.04, 1);
  push(`<path d="M${f(a[0] - 6)} ${f(a[1])}Q${f((a[0] + b[0]) / 2)} ${f(a[1] + 14)} ${f(b[0] + 6)} ${f(b[1])}L${f(b2[0] + 6)} ${f(b2[1])}Q${f((a2[0] + b2[0]) / 2)} ${f(a2[1] + 16)} ${f(a2[0] - 6)} ${f(a2[1])}Z" fill="${c}"/><path d="M${f((a[0] + b[0]) / 2 + 6)} ${f(a[1] + 7)}L${f(b[0] + 6)} ${f(b[1])}L${f(b2[0] + 6)} ${f(b2[1])}L${f((a2[0] + b2[0]) / 2 + 6)} ${f(a2[1] + 8)}ZM${f(a[0] - 4)} ${f(a[1] + 14)}Q${f((a[0] + b[0]) / 2)} ${f(a[1] + 27)} ${f(b[0])} ${f(b[1] + 14)}l0 4Q${f((a[0] + b[0]) / 2)} ${f(a[1] + 32)} ${f(a[0] - 4)} ${f(a[1] + 17)}Z" fill="${dk}"/>`);
}
// ---- Garlands: beads set at equal arc length on hanging loops ----
push(`<clipPath id="boat"><path d="${C(stemF)}L648 668${C(stemB.slice().reverse(), false)}Z"/><path d="${C(sheerN)}L1230 696${C(water.slice().reverse(), false)}Z"/></clipPath>`);
function garland(p, gap, kinds, scale) {
  const n = 400, pts = Array.from({ length: n + 1 }, (_, i) => bez(p, i / n)); let acc = 0, k = 0; const s = [];
  push(`<path d="${C(p)}" transform="translate(9 11)" stroke="#7c2f22" stroke-width="${18 * scale}" fill="none" opacity=".28" stroke-linecap="round" clip-path="url(#boat)"/>`);
  for (let i = 1; i <= n; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= gap) { acc -= gap; s.push([pts[i], kinds[k++ % kinds.length]]); } }
  for (const [q, id] of s) push(`<use href="#${id}" transform="translate(${f(q[0])} ${f(q[1])}) scale(${scale}) rotate(${Math.round(r(0, 360))})"/>`);
}
const tassel = (x, y, s) => { push(`<use href="#rose" transform="translate(${x} ${y}) scale(${s})"/>`); for (const dx of [-9, 0, 9]) { for (let i = 1; i < 6; i++) push(`<use href="#jas" transform="translate(${f(x + dx * s * (0.6 + i * 0.2))} ${f(y + (9 + i * 11) * s)}) scale(${s})"/>`); push(`<use href="#mar" transform="translate(${f(x + dx * s * 1.9)} ${f(y + 76 * s)}) scale(${f(s * 0.8)})"/>`); } };
garland([[398, 330], [330, 520], [470, 640], [474, 350]], 17, ["mar"], 1.05);
garland([[392, 300], [350, 430], [470, 520], [468, 316]], 12, ["jas", "jas", "jas", "jas", "rose"], 1.05);
garland([[388, 128], [340, 330], [470, 380], [450, 126]], 17, ["mar", "mar", "mar", "mar", "rose"], 1.1);
tassel(420, 535, 1.1); tassel(412, 432, 0.95); tassel(414, 305, 1);
{ const a = S(0.1, 0), b = S(0.1, 1); garland([[a[0] - 8, a[1]], [a[0] + 14, a[1] + 16], [b[0] - 14, b[1] + 16], [b[0] + 10, b[1]]], 13, ["jas"], 1.2); }
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#0b5a63" opacity="0.45">thira-gallery · 106</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
