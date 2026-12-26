// 104 — Som Tam, Pok!
// Papaya salad at the instant the pestle lands, as a comic panel: brush-weight ink outlines, flat colour with one
// hard shadow tone, halftone dots and speed rays that all leave from the mouth of the mortar.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10404;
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
const INK = "#1c1016";

const out = [];
const push = (s) => out.push(s);
const MX = 650, MY = 498; // mouth of the mortar

// ---- Ingredient symbols, each about 100 units wide, inked once ----
const ink = (d, fill, w = 7) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${w + 2}" stroke-linejoin="round" transform="translate(2.5 3)"/><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const wedge = (a0, a1, r0, r1) => { const p = (a, q) => `${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`; return `M${p((a0 + a1) / 2, r0)}L${p(a0 + 0.09, r1 * 0.9)}Q${p(a0 + 0.05, r1)} ${p(a0 + 0.2, r1)}L${p(a1 - 0.2, r1)}Q${p(a1 - 0.05, r1)} ${p(a1 - 0.09, r1 * 0.9)}Z`; };
let limeSeg = ""; for (let i = 0; i < 9; i++) limeSeg += wedge((i / 9) * TAU, ((i + 1) / 9) * TAU, 6, 37);

const chili = (id, c, sh, hi) => `<g id="${id}">${ink("M-86 26C-60 16 -44 -6 -8 -17C20 -25 48 -18 56 -4C60 8 50 18 34 18C6 18 -30 34 -86 26Z", c)}<path d="M-78 24C-40 26 0 6 54 4C50 14 42 16 34 16C6 16 -30 31 -78 24Z" fill="${sh}"/><path d="M-34 -1Q-12 -11 14 -12" stroke="${hi}" stroke-width="6" stroke-linecap="round" fill="none"/>${ink("M50 -14C62 -18 70 -10 68 0C67 10 60 14 52 12C56 4 56 -6 50 -14Z", "#5da63a", 5)}<path d="M67 -2C78 -4 88 -12 94 -26" stroke="${INK}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M67 -2C78 -4 88 -12 94 -26" stroke="#5da63a" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Som Tam, Pok!</title>
<defs>
  <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="6.500" cy="6.500" r="3.700" fill="#c41c5c"/></pattern>
  <pattern id="dotsY" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="5.500" cy="5.500" r="2.900" fill="#f9a51a"/></pattern>
  <pattern id="dotsB" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="4.500" cy="4.500" r="2.500" fill="#7a2f14"/></pattern>
  <radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${MX}" cy="${MY}" r="760"><stop offset="0.42" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
  <mask id="mk"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
  ${chili("red", "#ee2e24", "#b3141c", "#ffb3a0")}
  ${chili("green", "#7cc244", "#3f8a2c", "#e2f7ac")}
  <g id="tomato">${ink("M-52 6C-54 -28 -28 -50 6 -48C40 -46 56 -20 52 10C48 38 24 50 -6 48C-34 46 -50 32 -52 6Z", "#e8291f")}<path d="M50 14C46 36 24 47 -6 45C-26 44 -40 36 -46 22C-20 40 24 38 50 14Z" fill="#a8121a"/><path d="M-40 -4C-38 -28 -16 -40 8 -38C32 -36 44 -18 41 4C38 24 20 34 -2 33C-26 32 -42 18 -40 -4Z" fill="#ff7a55" stroke="${INK}" stroke-width="3.500"/><path d="M-30 -6C-28 -22 -14 -30 -2 -30L-2 -6C-10 -2 -24 4 -30 -6ZM8 -29C24 -26 34 -14 32 0C22 4 10 0 7 -7ZM-24 8C-14 4 0 2 4 0C14 6 26 8 28 10C20 24 2 28 -8 25C-16 22 -22 16 -24 8Z" fill="#ffb347"/><path d="M-19 -10l2 -6M-9 -14l1 -6M14 -16l3 5M23 -9l2 5M-12 12l5 3M2 15l6 -1M14 13l5 -2M-2 21l5 0" stroke="#fff3c4" stroke-width="5" stroke-linecap="round"/></g>
  <g id="lime"><circle r="50" cx="3" cy="4" fill="${INK}" stroke="${INK}" stroke-width="8"/><circle r="50" fill="#5fae34" stroke="${INK}" stroke-width="7"/><circle r="42" fill="#f3f8cf"/><path d="${limeSeg}" fill="#a9d948"/><path d="M-26 14l-6 4M-14 26l-3 7M20 22l6 5M28 6l7 1M12 -22l4 -8M-18 -20l-6 -6" stroke="#eefab8" stroke-width="4" stroke-linecap="round"/><path d="M47 14A49 49 0 0 1 -20 45" stroke="#2f7a24" stroke-width="6" fill="none"/></g>
  <g id="garlic">${ink("M-44 20C-46 -4 -22 -22 14 -24C28 -25 38 -32 46 -38C48 -26 44 -14 40 -2C32 24 4 34 -18 34C-34 34 -43 30 -44 20Z", "#fff8ea", 6)}<path d="M40 -4C32 22 4 32 -18 32C-34 32 -42 28 -43 20C-10 24 22 14 40 -4Z" fill="#dcc3d6"/><path d="M-30 12C-16 -4 8 -12 30 -20" stroke="#b98bb0" stroke-width="4" fill="none" stroke-linecap="round"/></g>
  <g id="bean">${ink("M-54 -8C-30 -16 -14 -8 4 -13C22 -18 38 -12 54 -14C62 -8 62 8 55 13C36 12 22 10 6 14C-12 18 -30 10 -53 17C-61 10 -61 -2 -54 -8Z", "#4f9d33", 6)}<path d="M55 11C36 10 22 8 6 12C-12 16 -30 8 -53 15C-57 12 -58 8 -58 5C-30 0 20 6 59 1Z" fill="#2c6b25"/><ellipse cx="55" cy="0" rx="8" ry="13" fill="#d8efa0" stroke="${INK}" stroke-width="4"/><path d="M-40 -5Q-20 -10 0 -7" stroke="#c4ec84" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  <g id="nut">${ink("M-34 6C-36 -14 -16 -24 6 -21C28 -18 38 -4 34 9C30 22 8 25 -8 22C-24 20 -33 16 -34 6Z", "#e2a458", 6)}<path d="M-31 8C-8 14 14 12 34 2C34 18 12 23 -8 20C-22 18 -30 14 -31 8Z" fill="#a8662a"/><path d="M-20 -4Q0 -12 20 -8" stroke="#ffe2a8" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  <g id="shrimp"><path d="M36 -22C54 -40 74 -40 92 -30M38 -18C60 -26 78 -20 90 -8" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 18l-4 16M0 20l-8 14M-13 16l-12 10M26 10l4 15" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${ink("M48 -20C40 -38 10 -44 -14 -34C-40 -24 -52 0 -46 26L-60 40L-42 42L-34 54L-26 34C-28 14 -16 8 -2 12C18 18 40 10 48 -20Z", "#ff8a3c", 6)}<path d="M46 -14C36 8 16 13 0 10C-18 6 -32 12 -29 32L-34 44C-40 10 -20 -4 4 -2C24 0 38 -6 46 -14Z" fill="#d2501f"/><path d="M14 -39Q22 -18 12 12M-8 -36Q2 -16 -6 9M-28 -25Q-14 -12 -20 11M-42 -5Q-30 2 -30 20" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="36" cy="-20" r="5" fill="${INK}"/></g>
  <g id="drop">${ink("M0 -22C10 -6 14 2 12 10C10 20 -10 20 -12 10C-14 2 -8 -8 0 -22Z", "#b3581b", 5)}<path d="M-5 6Q-6 0 -2 -6" stroke="#ffd58a" stroke-width="4" fill="none" stroke-linecap="round"/></g>
</defs>
<rect width="${W}" height="${H}" fill="#f2457f"/><rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#mk)"/>`);

// ---- Speed rays from the impact ----
let rays = "", thin = "";
const at = (a, q) => `${f(MX + Math.cos(a) * q)} ${f(MY + Math.sin(a) * q * 0.94)}`;
for (let i = 0; i < 46; i++) { const a = -Math.PI - 0.25 + (i / 46) * (Math.PI + 0.5) + r(-0.02, 0.02), w = r(0.006, 0.026); rays += `M${at(a, r(430, 560))}L${at(a - w, 1100)}L${at(a + w, 1100)}Z`; }
for (let i = 0; i < 70; i++) { const a = -Math.PI - 0.2 + rand() * (Math.PI + 0.4), w = r(0.0012, 0.004); thin += `M${at(a, r(420, 700))}L${at(a - w, 1100)}L${at(a + w, 1100)}Z`; }
push(`<path d="${rays}" fill="#a5124f"/><path d="${thin}" fill="${INK}"/>`);
// ---- Burst ----
const star = (n, q0, q1, o) => { let d = ""; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + o, q = i % 2 ? q0 * r(0.94, 1.06) : q1 * r(0.86, 1.14); d += `${i ? "L" : "M"}${at(a, q)}`; } return d + "Z"; };
const s1 = star(17, 318, 452, 0.05);
push(`<path d="${s1}" fill="${INK}" transform="translate(9 11)"/><path d="${s1}" fill="#ffd21f" stroke="${INK}" stroke-width="8" stroke-linejoin="miter"/><path d="${s1}" fill="url(#dotsY)"/><path d="${star(15, 222, 318, 0.16)}" fill="#fffbe6"/>`);

// ---- Table ----
push(`<path d="M-20 716C260 700 900 698 1220 712V820H-20Z" fill="#23a49a" stroke="${INK}" stroke-width="8"/><path d="M470 762C560 740 960 736 1100 760C1010 796 620 800 470 762Z" fill="#0e5f60"/><path d="M40 744H210M250 752H330M905 730H1010M1060 728H1160M80 778H150" stroke="#8be0cf" stroke-width="6" stroke-linecap="round"/>`);

// ---- Things thrown out behind the pestle ----
const put = (id, x, y, a, s) => push(`<use href="#${id}" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"/>`);
function shred(x, y, a, len, w, bend, c) { // papaya strip: a tapered ribbon with a square-cut end
  const ca = Math.cos(a), sa = Math.sin(a), T = (u, v) => `${f(x + u * ca - v * sa)} ${f(y + u * sa + v * ca)}`;
  const d = `M${T(0, -w * 0.4)}C${T(len * 0.33, -bend - w * 0.5)} ${T(len * 0.66, bend * 0.8 - w * 0.5)} ${T(len, bend * 0.2 - w * 0.35)}L${T(len + 2, bend * 0.2 + w * 0.35)}C${T(len * 0.66, bend * 0.8 + w * 0.5)} ${T(len * 0.33, -bend + w * 0.5)} ${T(0, w * 0.4)}Z`;
  push(`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"/>`);
}
const PAP = ["#f6f3c0", "#e4efa6", "#fbe7a6", "#d3e78e"];
for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + r(-1.25, 1.25), q = r(90, 250); shred(MX + Math.cos(a) * q, MY - 20 + Math.sin(a) * q, a + r(-0.5, 0.5), r(70, 130), r(9, 14), r(-22, 22), pick(PAP)); }
put("green", 548, 250, -62, 0.78); put("nut", 470, 316, 30, 0.7); put("garlic", 566, 352, -30, 0.7); put("shrimp", 905, 330, 20, 0.82); put("nut", 842, 262, -20, 0.62); put("bean", 934, 420, -28, 0.8); put("drop", 520, 180, -20, 0.8); put("drop", 868, 180, 30, 0.7);

// ---- Mortar: interior first ----
push(`<path d="M454 498C454 466 540 440 ${MX + 40} 440" fill="none" stroke="#e07d42" stroke-width="9"/><path d="M846 498C846 466 780 442 ${MX + 36} 440" fill="none" stroke="#a34a22" stroke-width="9"/>`);
push(`<ellipse cx="${MX}" cy="${MY}" rx="196" ry="58" fill="${INK}"/><ellipse cx="${MX}" cy="${MY + 4}" rx="176" ry="46" fill="#5a2413"/>`);
for (let i = 0; i < 15; i++) shred(MX + r(-150, 40), MY + 24 + r(-14, 6), r(-0.5, 0.3), r(70, 120), r(9, 13), r(-14, 14), pick(PAP));
put("tomato", 556, 494, 20, 0.62); put("bean", 760, 500, 24, 0.62);

// ---- Pestle, forearm and fist ----
const PA = 19; // lean of the pestle
push(`<g transform="translate(${MX + 4} ${MY + 22}) rotate(${PA})">`);
push(`<path d="M-37 -18C-37 12 37 12 37 -18L27 -560H-27Z" fill="${INK}" stroke="${INK}" stroke-width="10" transform="translate(4 2)"/><path d="M-37 -18C-37 12 37 12 37 -18L27 -560H-27Z" fill="#d79a55" stroke="${INK}" stroke-width="8"/><path d="M6 -4C28 -4 34 -10 33 -20L24 -556H8Z" fill="#9b5c28"/><path d="M-22 -60L-17 -210M-19 -330V-540M-8 -120L-6 -200" stroke="#ffe0a3" stroke-width="7" stroke-linecap="round"/><path d="M14 -90Q10 -140 15 -190M16 -360Q12 -400 16 -450" stroke="#6b3612" stroke-width="4" fill="none" stroke-linecap="round"/>`);
push(`</g>`);
{
  // fist lies across the pestle; its frame is the pestle's own, the forearm leaves toward the upper right
  const SK = "#e9a06a", SH = "#b8693c", HI = "#ffd3a6";
  push(`<g transform="translate(${f(MX + 4 + Math.sin((PA * Math.PI) / 180) * 318)} ${f(MY + 22 - Math.cos((PA * Math.PI) / 180) * 318)}) rotate(${PA})">`);
  const arm = "M34 -74C92 -96 120 -112 168 -150L420 -300L560 -180L250 28C196 62 150 92 96 92C62 92 40 80 26 66Z";
  push(`<path d="${arm}" fill="${INK}" stroke="${INK}" stroke-width="10" transform="translate(3 6)"/><path d="${arm}" fill="${SK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M556 -178L250 26C196 60 150 89 96 89C74 89 56 82 42 74C110 70 150 40 206 6L520 -210Z" fill="${SH}"/>`);
  push(`<path d="M150 -52C166 -34 172 -18 170 2" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M176 -138L320 -222" stroke="${HI}" stroke-width="8" stroke-linecap="round"/>`);
  // bracelet of thread at the wrist
  push(`<path d="M196 -166C226 -130 246 -70 240 34" stroke="${INK}" stroke-width="17" fill="none"/><path d="M196 -166C226 -130 246 -70 240 34" stroke="#fff6e0" stroke-width="8" fill="none"/><path d="M196 -166C226 -130 246 -70 240 34" stroke="#e8291f" stroke-width="8" stroke-dasharray="9 13" fill="none"/>`);
  // four fingers stacked across the wood, little finger lowest
  const fg = [[-62, -72, 40], [-68, -33, 46], [-64, 6, 42], [-54, 43, 30]];
  for (const [x, y, e] of fg.slice().reverse()) {
    const h = y > 40 ? 34 : 39, d = `M${x + 16} ${y}C${x - 6} ${y} ${x - 8} ${y + h} ${x + 16} ${y + h}L${e - 6} ${y + h}C${e + 14} ${y + h - 2} ${e + 14} ${y + 4} ${e - 6} ${y + 2}Z`;
    push(`<path d="${d}" fill="${SK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M${x + 6} ${y + h - 5}L${e - 4} ${y + h - 5}C${e + 4} ${y + h - 6} ${e + 7} ${y + h * 0.6} ${e + 5} ${y + h * 0.5}C${e - 16} ${y + h * 0.74} ${x + 24} ${y + h * 0.7} ${x + 6} ${y + h - 5}Z" fill="${SH}"/><path d="M${x + 14} ${y + 10}H${x + 40}" stroke="${HI}" stroke-width="5" stroke-linecap="round"/><path d="M${x + 58} ${y + 5}q5 6 2 12" stroke="${INK}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`);
  }
  // thumb folded over the first finger
  const th = "M98 -84C74 -104 40 -112 6 -106C-16 -102 -34 -92 -38 -78C-40 -64 -26 -58 -12 -62C10 -68 30 -66 46 -56C62 -46 86 -52 98 -84Z";
  push(`<path d="${th}" fill="${SK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M92 -76C82 -56 62 -50 48 -59C32 -70 8 -72 -14 -65C-24 -62 -32 -66 -34 -72C-10 -82 20 -86 44 -78C64 -72 80 -72 92 -76Z" fill="${SH}"/><path d="M-32 -82C-28 -94 -14 -100 2 -101C2 -92 -4 -84 -14 -80C-20 -78 -28 -77 -32 -82Z" fill="#ffd9c4" stroke="${INK}" stroke-width="3.500"/><path d="M24 -101Q48 -100 66 -90" stroke="${HI}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M108 -84C96 -64 84 -50 66 -42" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  push(`</g>`);
}
// heap that swallows the tip of the pestle
for (let i = 0; i < 17; i++) shred(MX + r(-120, 70), MY + 30 + r(-4, 12), r(-0.35, 0.35), r(60, 105), r(9, 13), r(-12, 12), pick(PAP));
put("red", 700, 532, 8, 0.55); put("nut", 592, 540, 10, 0.5);

// ---- Mortar: outside ----
{
  const body = "M462 540C470 640 508 694 540 716L532 752C532 766 768 766 768 752L760 716C792 694 830 640 838 540C790 580 510 580 462 540Z";
  push(`<path d="${body}" fill="${INK}" stroke="${INK}" stroke-width="14" stroke-linejoin="round" transform="translate(5 3)"/><path d="${body}" fill="#cc6a35" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`);
  push(`<path d="M834 548C826 640 790 692 757 714L764 750C762 760 700 763 650 763C690 742 716 690 728 572C770 568 810 560 834 548Z" fill="#8f3c1b"/><path d="M728 572C716 690 690 742 650 763C630 763 610 762 596 761C640 730 662 670 668 576C690 576 710 574 728 572Z" fill="url(#dotsB)"/>`);
  push(`<path d="M494 590C506 640 524 670 540 688" stroke="#ffb27a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M490 566l1 6" stroke="#ffb27a" stroke-width="12" stroke-linecap="round"/><path d="M539 716C600 728 700 728 761 716" stroke="${INK}" stroke-width="6" fill="none"/><path d="M474 610C540 640 760 640 826 610M480 632C545 660 755 660 820 632" stroke="${INK}" stroke-width="4" fill="none" stroke-dasharray="60 9 24 9" opacity=".8"/>`);
  // rolled lip: outer front edge of the mouth
  const lip = `M454 498C454 566 846 566 846 498C856 506 856 530 846 542C800 594 500 594 454 542C444 530 444 506 454 498Z`;
  push(`<path d="${lip}" fill="#e07d42" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M848 508C850 526 846 536 840 541C800 580 640 586 560 574C680 578 820 562 848 508Z" fill="#a34a22"/><path d="M462 520C478 540 520 554 566 560" stroke="#ffc89a" stroke-width="9" fill="none" stroke-linecap="round"/>`);
}
// strips hanging over the lip
shred(520, 536, 1.3, 78, 12, 12, "#f6f3c0"); shred(604, 556, 1.75, 62, 12, -10, "#d3e78e"); shred(792, 540, 1.45, 70, 12, -12, "#fbe7a6");

// ---- Foreground: big, close pieces that break the burst ----
shred(330, 470, -2.5, 150, 17, 34, "#f6f3c0"); shred(960, 560, 0.35, 150, 17, -34, "#e4efa6"); shred(410, 380, -2.2, 120, 15, -26, "#fbe7a6"); shred(930, 470, 0.1, 110, 15, 24, "#d3e78e");
put("tomato", 236, 590, -18, 1.75); put("lime", 1078, 616, 12, 1.42); put("red", 392, 520, 28, 1.12); put("bean", 1090, 420, 24, 1.15); put("garlic", 372, 664, 12, 0.95); put("shrimp", 96, 420, -24, 1.15); put("nut", 262, 430, -16, 0.95); put("nut", 938, 672, 22, 0.85); put("red", 1000, 520, -152, 0.8);
put("drop", 420, 440, -60, 1); put("drop", 890, 500, 60, 1); put("drop", 150, 512, -70, 0.8);

// ---- The sound ----
const TH = "Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif";
push(`<g transform="translate(278 262) rotate(-9)" font-family="${TH}" font-size="196" font-weight="900" text-anchor="middle" stroke-linejoin="round"><text x="10" y="13" fill="${INK}" stroke="${INK}" stroke-width="40">โป๊ก!</text><text fill="#fff" stroke="${INK}" stroke-width="34">โป๊ก!</text><text fill="#ffd21f" stroke="#fff" stroke-width="14">โป๊ก!</text><text fill="#ffe04a">โป๊ก!</text></g>`);
push(`<rect x="7" y="7" width="${W - 14}" height="${H - 14}" fill="none" stroke="#fff8e6" stroke-width="14"/><rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="none" stroke="${INK}" stroke-width="5"/>`);
push(`<text x="${W - 32}" y="${H - 28}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.55">thira-gallery · 104</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
