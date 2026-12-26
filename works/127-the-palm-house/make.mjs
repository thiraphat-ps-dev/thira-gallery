// 127 — The Palm House
// A glass and iron palm house in front elevation, packed until the leaves press on the panes. Plants are flat
// colour shapes clipped to the glass; glazing bars follow the curve of the roof profile, drawn over them in white.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12703;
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

const INK = "#17352f", IRON = "#fffaf0";
const out = [];
const push = (s) => out.push(s);

// Glass outline: central dome between two lower wings
const BASE = 642, EAVE = 352, WEAVE = 458;
const DOME = `M392 ${BASE}V${EAVE}C392 214 480 128 566 112H634C720 128 808 214 808 ${EAVE}V${BASE}z`;
const WL = `M58 ${BASE}V${WEAVE}C58 376 110 326 184 320H400V${BASE}z`, WR = `M1142 ${BASE}V${WEAVE}C1142 376 1090 326 1016 320H800V${BASE}z`;
const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Palm House</title>
<defs>
  <clipPath id="cd"><path d="${DOME}"/></clipPath><clipPath id="cw"><path d="${WL}${WR}"/></clipPath>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b9a4"/><stop offset=".55" stop-color="#f8d6bf"/><stop offset="1" stop-color="#fbe9d2"/></linearGradient>
  <linearGradient id="in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9efd9"/><stop offset=".5" stop-color="#8cc3a4"/><stop offset="1" stop-color="#1f5a4a"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<g fill="#fdeedd"><path d="M-20 232Q40 196 96 212Q130 176 190 196Q240 194 262 232z"/><path d="M930 178Q968 140 1020 154Q1066 118 1118 148Q1170 146 1220 178z"/></g>
<path d="M-10 690V560Q30 520 70 545Q96 500 140 530Q190 520 200 690zM1210 690V548Q1170 520 1140 552Q1100 512 1066 548Q1030 550 1010 690z" fill="#dba58c"/>`);

// Leaves. All grow from (0,0) towards -y at length 100, then get placed.
const LEAF = {
  banana: () => { let a = "M0 0C-26 -20 -30 -60 0 -104", b = ""; const R = [-88, -70, -52, -34, -16]; for (const y of R) b += `M0 ${y + 12}L${f(r(14, 24))} ${y - 4}`; return [`${a}C30 -60 26 -20 0 0z`, `M0 6V-96${b}${R.map((y) => `M0 ${y + 12}L${f(-r(14, 24))} ${y - 4}`).join("")}`]; },
  palm: () => { let d = ""; for (let i = 0; i < 11; i++) { const y = -8 - i * 8.6, x = 7 * Math.sin(i / 7), L = 40 * Math.sin(((i + 2.2) / 13.6) * Math.PI) + 7; for (const s of [-1, 1]) d += `M${f(x)} ${f(y)}Q${f(x + s * L * 0.55)} ${f(y - 13)} ${f(x + s * L)} ${f(y + 6)}Q${f(x + s * L * 0.45)} ${f(y - 4)} ${f(x)} ${f(y + 5)}z`; } return [d, "M0 6Q4 -50 7 -104"]; },
  monstera: () => ["M0 0C-20 14 -46 -2 -48 -28L-26 -24L-49 -40Q-48 -56 -40 -64L-20 -46L-34 -74Q-24 -86 -14 -90L-8 -62L-4 -96Q0 -104 4 -96L8 -62L14 -90Q24 -86 34 -74L20 -46L40 -64Q48 -56 49 -40L26 -24L48 -28C46 -2 20 14 0 0z", "M0 0V-84M0 -14L-34 -10M0 -14L34 -10M0 -30L-38 -46M0 -30L38 -46M0 -48L-26 -74M0 -48L26 -74"],
  oval: () => ["M0 0C-34 -22 -30 -72 0 -100C30 -72 34 -22 0 0z", "M0 0V-88M0 -22L-17 -40M0 -22L17 -40M0 -44L-16 -62M0 -44L16 -62"],
  sword: () => ["M-7 0Q-14 -60 3 -106Q12 -50 7 0z", "M0 0Q-3 -60 3 -98"],
  fan: () => { let d = "", v = ""; for (let i = -6; i <= 6; i++) { const a = i * 0.235, x = Math.sin(a), y = -Math.cos(a), px = Math.cos(a), py = Math.sin(a); d += `M0 -30L${f(x * 60 - px * 7)} ${f(-30 + y * 60 - py * 7)}L${f(x * 84)} ${f(-30 + y * 84)}L${f(x * 60 + px * 7)} ${f(-30 + y * 60 + py * 7)}z`; v += `M0 -30L${f(x * 74)} ${f(-30 + y * 74)}`; } return [d, "M0 10V-30" + v]; },
};
for (const [k, fn] of Object.entries(LEAF)) { const [d, v] = fn(); push(`<symbol id="${k}" overflow="visible"><path d="${d}"/><path d="${v}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-opacity=".55" stroke-linecap="round"/></symbol>`); }
const leaf = (k, x, y, a, s, c) => push(`<use href="#${k}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s * 100) / 100})" fill="${c}" ${s > 0.6 ? `stroke="${INK}" stroke-width="1.2"` : ""}/>`);
const DARK = ["#1d5445", "#24614c", "#1a4a40"], MID = ["#2f7d55", "#3c8d5b", "#287260"], LIGHT = ["#6fb25f", "#8cc56a", "#57a36b", "#a9d17a"], ODD = ["#c9d86f", "#d98a6b", "#7f3f55"];
// a clump: leaves fanning from one crown
function clump(k, x, y, n, s, pal, spread = 150, tilt = 0) { const o = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); for (const i of o) leaf(k, x + r(-4, 4), y + r(-3, 3), tilt + (n > 1 ? -spread / 2 + (spread * i) / (n - 1) : 0) + r(-7, 7), s * r(0.82, 1.12), pick(pal)); }
const trunk = (x, y0, y1, w, bend = 0) => { push(`<path d="M${x - w} ${y0}Q${x - w * 0.7 + bend} ${(y0 + y1) / 2} ${x + bend - w * 0.55} ${y1}h${f(w * 1.1)}Q${x + w * 0.7 + bend} ${(y0 + y1) / 2} ${x + w} ${y0}z" fill="#8a5a3c" stroke="${INK}" stroke-width="1.2"/>`); let d = ""; for (let y = y0 - 8; y > y1 + 6; y -= 12) { const t = (y0 - y) / (y0 - y1); d += `M${f(x + bend * t * (2 - t) - w * 0.8)} ${f(y)}q${f(w * 0.8)} 6 ${f(w * 1.6)} 0`; } push(`<path d="${d}" fill="none" stroke="#5f3a2a" stroke-width="2"/>`); };
const bloom = (x, y, s, c) => { let d = ""; for (let i = 0; i < 6; i++) { const a = i * 1.047; d += `M${f(x)} ${f(y)}Q${f(x + s * 1.1 * Math.cos(a - 0.5))} ${f(y + s * 1.1 * Math.sin(a - 0.5))} ${f(x + s * 1.35 * Math.cos(a))} ${f(y + s * 1.35 * Math.sin(a))}Q${f(x + s * 1.1 * Math.cos(a + 0.5))} ${f(y + s * 1.1 * Math.sin(a + 0.5))} ${f(x)} ${f(y)}z`; } push(`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="1"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.28)}" fill="#ffd45e"/>`); };

// Wings
push(`<path d="${WL}${WR}" fill="url(#in)"/><g clip-path="url(#cw)">`);
for (const [a, b] of [[60, 395], [805, 1140]]) {
  for (let i = 0; i < 9; i++) clump(pick(["palm", "banana", "fan"]), r(a, b), r(500, 610), 5, r(0.9, 1.35), DARK, 170);
  for (let i = 0; i < 6; i++) clump(pick(["banana", "monstera", "oval", "sword"]), a + ((b - a) * (i + 0.5)) / 6, r(560, 640), 6, r(0.8, 1.15), MID, 160);
}
trunk(150, 650, 440, 11, 12); clump("palm", 162, 442, 9, 1.35, MID, 250);
trunk(330, 650, 470, 9, -8); clump("fan", 322, 472, 7, 0.95, LIGHT, 220);
trunk(1052, 650, 430, 12, -14); clump("banana", 1038, 436, 9, 1.3, LIGHT, 250);
clump("monstera", 880, 470, 7, 1.05, MID, 230); trunk(880, 650, 474, 7);
for (const [x, k, c] of [[90, "sword", ODD], [215, "monstera", LIGHT], [285, "oval", ODD], [385, "sword", LIGHT], [835, "sword", LIGHT], [945, "monstera", LIGHT], [1000, "oval", ODD], [1110, "sword", MID]]) clump(k, x, 650, 7, r(0.8, 1.05), c, 130);
for (const [x, y, c] of [[205, 560, "#ff6b7d"], [232, 588, "#ff8f6b"], [300, 548, "#ffd0d6"], [960, 556, "#ff6b7d"], [925, 590, "#ffd0d6"], [1090, 560, "#ff8f6b"], [118, 548, "#ffd0d6"]]) bloom(x, y, 13, c);
push(`</g>`);

// Dome
push(`<path d="${DOME}" fill="url(#in)"/><g clip-path="url(#cd)">`);
for (let i = 0; i < 12; i++) clump(pick(["palm", "banana", "fan"]), r(410, 790), r(330, 590), 5, r(1.1, 1.6), DARK, 170);
trunk(598, 660, 292, 17, 10); clump("palm", 608, 296, 13, 2.05, [...MID, "#4a9a5e"], 290);
trunk(470, 660, 420, 10, -10); clump("banana", 460, 424, 9, 1.6, MID, 250);
trunk(738, 660, 398, 11, 12); clump("fan", 750, 402, 9, 1.35, LIGHT, 270);
for (let i = 0; i < 6; i++) clump(pick(["monstera", "oval", "banana"]), 410 + i * 76, r(560, 620), 6, r(1, 1.25), MID, 170);
clump("monstera", 432, 640, 7, 1.25, LIGHT, 150); clump("monstera", 772, 646, 7, 1.3, LIGHT, 150); clump("sword", 520, 652, 7, 1.15, ODD, 90); clump("oval", 690, 652, 7, 1, ["#7f3f55", "#a04f5f"], 130);
for (const [x, y, s, c] of [[452, 520, 17, "#ff6b7d"], [484, 548, 14, "#ffd0d6"], [742, 520, 17, "#ff8f6b"], [772, 552, 14, "#ff6b7d"], [708, 560, 13, "#ffd0d6"], [430, 400, 12, "#ffd0d6"]]) bloom(x, y, s, c);
// hanging baskets
for (const [x, y] of [[505, 300], [700, 290]]) { push(`<path d="M${x} 130V${y}M${x} ${y - 30}L${x - 20} ${y}M${x} ${y - 30}L${x + 20} ${y}" stroke="${INK}" stroke-width="1.5"/>`); for (let k = -4; k <= 4; k++) { let d = `M${x + k * 5} ${y}q${k * 5} 6 ${k * 6} ${f(r(40, 84))}`; push(`<path d="${d}" fill="none" stroke="#a9d17a" stroke-width="5" stroke-dasharray="1 7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#6fb25f" stroke-width="1.6"/>`); } push(`<path d="M${x - 24} ${y}h48q-4 20 -24 20t-24 -20z" fill="#c96a4a" stroke="${INK}" stroke-width="1.4"/>`); }
push(`</g>`);

// Reflections: long slanted bands across the glass
push(`<g clip-path="url(#cd)" fill="#fff" opacity=".17"><path d="M392 520L640 100H700L392 620z"/><path d="M392 660L735 100H752L410 660z"/><path d="M600 660L820 300V400L660 660z"/></g><g clip-path="url(#cw)" fill="#fff" opacity=".17"><path d="M100 660L300 310H350L150 660z"/><path d="M880 660L1080 310H1098L898 660z"/><path d="M960 660L1150 330V420L1010 660z"/></g>`);

// Glazing bars
let thin = "", bold = "";
const halfW = (y) => { if (y >= EAVE) return 208; let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (bez(EAVE, 214, 128, 112, m) > y) lo = m; else hi = m; } return 600 - bez(392, 392, 480, 566, lo); };
for (let k = -7; k <= 7; k++) { let d = ""; for (let y = 112; y <= EAVE; y += 12) d += `${d ? "L" : "M"}${f(600 + (halfW(y) * k) / 7.999)} ${y}`; if (k % 2 === 0) bold += d; else thin += d; }
for (const y of [160, 212, 280]) { const w = halfW(y); thin += `M${f(600 - w)} ${y}H${f(600 + w)}`; }
const wingX = (y) => { if (y >= WEAVE) return 58; let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (bez(WEAVE, 376, 326, 320, m) > y) lo = m; else hi = m; } return bez(58, 58, 110, 184, lo); };
for (const s of [-1, 1]) {
  const X = (x) => (s < 0 ? x : W - x);
  for (let k = 0; k < 8; k++) { let d = ""; for (let y = 320; y <= WEAVE; y += 11.5) { const l = wingX(y); d += `${d ? "L" : "M"}${f(X(l + ((392 - l) * k) / 8))} ${f(y)}`; } if (k % 2) thin += d; else bold += d; }
  for (const y of [356, 404]) thin += `M${f(X(wingX(y)))} ${y}H${X(392)}`;
  for (let k = 0; k <= 8; k++) { const x = 58 + k * 41.75; (0, k % 2 ? (thin += `M${f(X(x))} ${WEAVE}V${BASE}`) : (bold += `M${f(X(x))} ${WEAVE}V${BASE}`)); if (k < 8) thin += `M${f(X(x))} 494Q${f(X(x + 20.9))} 462 ${f(X(x + 41.75))} 494`; }
  thin += `M${X(58)} 494H${X(392)}M${X(58)} 570H${X(392)}`;
}
for (let k = 0; k <= 8; k++) { const x = 392 + k * 52; if (k > 2 && k < 6) { thin += `M${x} ${EAVE}V440`; } else if (k % 2) thin += `M${x} ${EAVE}V${BASE}`; else bold += `M${x} ${EAVE}V${BASE}`; if (k < 8) thin += `M${x} 396Q${x + 26} 358 ${x + 52} 396`; }
thin += `M392 396H808M392 470H548M652 470H808M392 556H548M652 556H808`;
push(`<g fill="none" stroke-linejoin="round"><path d="${thin}" stroke="${INK}" stroke-width="4.2" opacity=".35"/><path d="${bold}" stroke="${INK}" stroke-width="7" opacity=".45"/><path d="${thin}" stroke="${IRON}" stroke-width="2.4"/><path d="${bold}" stroke="${IRON}" stroke-width="4.6"/>
<path d="${WL}${WR}" stroke="${INK}" stroke-width="11"/><path d="${WL}${WR}" stroke="${IRON}" stroke-width="7.500"/><path d="${DOME}" stroke="${INK}" stroke-width="13"/><path d="${DOME}" stroke="${IRON}" stroke-width="9"/></g>`);
// eaves gutters and cresting
const gut = (x0, x1, y, h) => push(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="${IRON}" stroke="${INK}" stroke-width="1.8"/>`);
gut(48, 392, WEAVE - 6, 12); gut(808, 1152, WEAVE - 6, 12); gut(380, 820, EAVE - 7, 14);
let crest = ""; for (let x = 190; x < 440; x += 15) for (const X of [x, W - x - 15]) if (x < 396) crest += `M${X} 317q7.500 -20 15 0M${f(X + 7.5)} 307v-7`;
push(`<path d="${crest}" fill="none" stroke="${INK}" stroke-width="4.5"/><path d="${crest}" fill="none" stroke="${IRON}" stroke-width="2.4"/>`);
// lantern
push(`<g stroke="${INK}" stroke-width="2"><path d="M562 112V72H638V112z" fill="#a6d3b5"/><path d="M554 72Q560 30 600 24Q640 30 646 72z" fill="#8cc3a4"/><path d="M600 24V72M578 72Q580 40 600 24Q620 40 622 72M581 72V112M600 72V112M619 72V112" fill="none" stroke="${INK}" stroke-width="5"/><path d="M600 24V72M578 72Q580 40 600 24Q620 40 622 72M581 72V112M600 72V112M619 72V112" fill="none" stroke="${IRON}" stroke-width="2.600"/><rect x="548" y="68" width="104" height="8" fill="${IRON}"/><rect x="552" y="108" width="96" height="9" fill="${IRON}"/><path d="M597 24L600 -2L603 24z" fill="${IRON}"/><circle cx="600" cy="14" r="5" fill="#ffd45e"/></g>`);
// two open vents, and what took the chance
for (const [x, y, s] of [[500, 176, -1], [724, 218, 1]]) {
  clump("banana", x, y + 10, 4, 0.72, LIGHT, 90, s * 42);
  push(`<g transform="translate(${x} ${y}) rotate(${s * 42})"><path d="M-22 -6H22V-46H-22z" transform="skewX(${s * -14}) translate(${s * 6} -16)" fill="#e6f5e6" fill-opacity=".72" stroke="${INK}" stroke-width="5"/><path d="M-22 -6H22V-46H-22zM0 -6V-46" transform="skewX(${s * -14}) translate(${s * 6} -16)" fill="none" stroke="${IRON}" stroke-width="3"/></g>`);
}

// Brick plinth, ground, path
push(`<path d="M-10 690H1210V810H-10z" fill="#93ad6a"/><path d="M-10 690H1210V702H-10z" fill="#6f9159"/><path d="M548 690H652L820 810H380z" fill="#f6dfbd"/><path d="M548 690L380 810M652 690L820 810" stroke="${INK}" stroke-width="1.6" opacity=".6"/>`);
const plinth = (x0, x1) => { push(`<rect x="${x0}" y="${BASE}" width="${x1 - x0}" height="50" fill="#c96a4a" stroke="${INK}" stroke-width="2"/>`); let d = ""; for (let j = 0; j < 5; j++) { d += `M${x0} ${BASE + 10 * j}H${x1}`; for (let x = x0 + (j % 2 ? 11 : 22); x < x1; x += 22) d += `M${x} ${BASE + 10 * j}v10`; } push(`<path d="${d}" stroke="#f0a988" stroke-width="1.3"/><rect x="${x0 - 5}" y="${BASE - 5}" width="${x1 - x0 + 10}" height="10" fill="#f9e3cb" stroke="${INK}" stroke-width="1.8"/>`); };
plinth(52, 392); plinth(808, 1148); plinth(388, 540); plinth(660, 812);
// Doorway
push(`<path d="M540 692V446Q600 388 660 446V692z" fill="#123b34" stroke="${INK}" stroke-width="2"/><g clip-path="url(#cd)">`);
clump("palm", 562, 560, 4, 1, MID, 110, 28); clump("banana", 644, 560, 4, 0.95, MID, 100, -30); clump("monstera", 556, 690, 4, 0.72, LIGHT, 90, 15); clump("oval", 646, 692, 4, 0.72, LIGHT, 90, -15);
push(`</g><path d="M540 692V446Q600 388 660 446V692" fill="none" stroke="${INK}" stroke-width="11"/><path d="M540 692V446Q600 388 660 446V692" fill="none" stroke="${IRON}" stroke-width="7"/>`);
for (const s of [-1, 1]) { const a = 600 + s * 58, b = 600 + s * 100; push(`<path d="M${a} 446L${b} 430V712L${a} 692z" fill="#cfe9d6" fill-opacity=".6" stroke="${INK}" stroke-width="7"/><path d="M${a} 446L${b} 430V712L${a} 692zM${(a + b) / 2} 438V702M${a} 530L${b} 526M${a} 612L${b} 622" fill="none" stroke="${IRON}" stroke-width="4"/>`); }
push(`<path d="M520 692H680V702H520zM506 702H694V714H506z" fill="#f9e3cb" stroke="${INK}" stroke-width="1.8"/>`);

// The gardener, 150 tall, with a can
push(`<g transform="translate(604 706)" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">
<ellipse cx="16" cy="3" rx="46" ry="6" fill="#d9b48c" stroke="none"/>
<path d="M-15 -62L-16 -8H-24V2H-3L-1 -52L6 -8H4V2H24V-8H16L15 -62z" fill="#34506b"/><path d="M-24 -10h22v12h-24zM4 -10h16q6 4 6 12H4z" fill="#ffd45e"/>
<path d="M-19 -112Q0 -122 19 -112L18 -56H-18z" fill="#ff8f6b"/>
<path d="M-12 -100H12L17 -34Q0 -28 -17 -34z" fill="#f9e3cb"/><path d="M-9 -66H9V-52H-9z" fill="#efcfae"/><path d="M-12 -100L-8 -115M12 -100L8 -115" fill="none"/>
<path d="M-18 -110Q-32 -92 -30 -68L-22 -68Q-20 -84 -12 -94z" fill="#ff8f6b"/><circle cx="-26" cy="-63" r="5.500" fill="#c98560"/>
<path d="M18 -110Q34 -96 40 -78L33 -73Q24 -86 13 -92z" fill="#ff8f6b"/><circle cx="39" cy="-73" r="5.500" fill="#c98560"/>
<path d="M-7 -118H7V-128H-7z" fill="#c98560"/><path d="M-12 -138Q-13 -120 0 -118Q13 -120 12 -138z" fill="#c98560"/><path d="M-26 -136Q0 -146 26 -136Q14 -131 0 -131T-26 -136z" fill="#e9bd62"/><path d="M-13 -139Q-11 -156 0 -156T13 -139Q0 -143 -13 -139z" fill="#f3d07e"/>
<path d="M30 -52H56L58 -26H28z" fill="#5c9fb0"/><path d="M57 -34L78 -56M73 -60L84 -53" fill="none" stroke-width="5"/><path d="M57 -34L78 -56" fill="none" stroke="#5c9fb0" stroke-width="2.500"/><path d="M32 -52Q40 -84 54 -52" fill="none" stroke-width="3"/></g>`);
// Pots on both sides, and the cat
const pot = (x, y, s, c) => push(`<ellipse cx="${x + 8 * s}" cy="${y}" rx="${40 * s}" ry="${6 * s}" fill="#6f9159"/><path d="M${x - 24 * s} ${y - 44 * s}H${x + 24 * s}L${x + 17 * s} ${y}H${x - 17 * s}z" fill="${c}" stroke="${INK}" stroke-width="1.8"/><path d="M${x - 28 * s} ${y - 54 * s}H${x + 28 * s}V${y - 42 * s}H${x - 28 * s}z" fill="${c}" stroke="${INK}" stroke-width="1.8"/><path d="M${x - 16 * s} ${y - 36 * s}L${x - 12 * s} ${y - 8 * s}" stroke="#fff" stroke-opacity=".5" stroke-width="${4 * s}" stroke-linecap="round"/>`);
const potted = (x, y, s, c, k, pal, n, sz, sp) => { clump(k, x, y - 50 * s, n, sz, pal, sp); pot(x, y, s, c); };
potted(448, 736, 1, "#e98a63", "sword", LIGHT, 9, 1.05, 110); potted(752, 736, 1, "#e98a63", "sword", LIGHT, 9, 1.05, 110);
potted(320, 746, 1.15, "#4f8f93", "monstera", MID, 7, 0.85, 170); potted(878, 748, 1.2, "#f3d07e", "fan", LIGHT, 7, 0.9, 170);
potted(226, 738, 0.8, "#f9e3cb", "oval", ["#a04f5f", "#7f3f55"], 7, 0.6, 140); potted(985, 742, 0.85, "#c96a4a", "banana", MID, 7, 0.85, 140);
push(`<g transform="translate(700 762)" stroke="${INK}" stroke-width="1.500"><ellipse cx="6" cy="1" rx="26" ry="4" fill="#dcbd93" stroke="none"/><path d="M-16 0Q-20 -26 -6 -34L-10 -50L-3 -45H5L12 -50L10 -34Q22 -20 18 0z" fill="#3c3a3f"/><path d="M18 -3Q42 0 38 -20" fill="none" stroke-width="6" stroke-linecap="round" stroke="#3c3a3f"/><path d="M-3 -38h2M5 -38h2" stroke="#ffd45e" stroke-width="2.400"/></g>`);
let grass = ""; for (let i = 0; i < 120; i++) { const x = r(0, W), y = r(708, 796); if (Math.abs(x - 600) < 70 + (y - 690) * 1.5) continue; grass += `M${f(x)} ${f(y)}l3 -8l3 8`; }
push(`<path d="${grass}" fill="none" stroke="#5f844f" stroke-width="1.600"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 127</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
