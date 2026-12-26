// 173 — Side C
// A wall of cassettes in a five-colour retro palette. Every label is an invented tape with its own
// graphic; one has been pulled off the wall and its tape has run away as a computed, twisting ribbon.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 17303;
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

const C = { cream: "#f6e7c6", red: "#e04a2f", gold: "#f2ac27", teal: "#1c7f7c", pink: "#f3a08f", ink: "#2a1a1c", brown: "#4a2a24" };
const out = [], defs = [];
const push = (s) => out.push(s);

// ---- Cassette, in millimetres (100 x 64). Hubs sit 42.5 mm apart, as on the real thing.
const HX = [28.8, 71.2], HY = 29;
defs.push(`
<path id="shell" d="M3 0H97Q100 0 100 3V61Q100 64 97 64H3Q0 64 0 61V3Q0 0 3 0z"/>
<g id="lower"><path d="M19 64L22.5 48.5H77.5L81 64z" fill="#000" opacity=".2"/><path d="M19 64L22.5 48.5H77.5" fill="none" stroke="#fff" stroke-width=".5" opacity=".35"/>
<circle cx="32" cy="57.5" r="2.1" fill="${C.ink}"/><circle cx="68" cy="57.5" r="2.1" fill="${C.ink}"/><rect x="41" y="55" width="3.4" height="3.4" fill="${C.ink}"/><rect x="55.6" y="55" width="3.4" height="3.4" fill="${C.ink}"/>
${[[4.4, 4.4], [95.6, 4.4], [4.4, 59.6], [95.6, 59.6], [50, 52.4]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#000" opacity=".32"/><path d="M${x - 1} ${y - (i % 2 ? 0.6 : -0.5)}L${x + 1} ${y + (i % 2 ? 0.6 : -0.5)}" stroke="#fff" stroke-width=".45" opacity=".6"/>`).join("")}</g>
<g id="hub"><circle r="6" fill="${C.cream}"/><circle r="4.1" fill="${C.ink}"/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-.65" y="-4.5" width="1.3" height="2.3" fill="${C.cream}" transform="rotate(${a})"/>`).join("")}</g>
<path id="pill" d="M28.8 21.4H71.2A7.6 7.6 0 0 1 71.2 36.6H28.8A7.6 7.6 0 0 1 28.8 21.4z"/>
<clipPath id="cp"><use href="#pill"/></clipPath>
<clipPath id="cl"><rect x="7" y="7" width="86" height="38.5" rx="2"/></clipPath>
<filter id="sh" x="-10%" y="-10%" width="125%" height="130%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .1  0 0 0 0 .08  0 0 0 -1.3 .78"/></filter>`);

const c = (x, y, q, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="${fill}"/>`;
const ln = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
// Label artwork: each returns the picture for the 86 x 38.5 field that starts at (7,7), below a title strip
const ART = {
  bands: (a, b, d) => [a, b, d].map((k, i) => `<rect x="7" y="${20 + i * 8.6}" width="86" height="8.6" fill="${k}"/>`).join(""),
  sun: (a, b) => Array.from({ length: 11 }, (_, i) => { const t = Math.PI + (i * Math.PI) / 11, u = t + Math.PI / 22; return `<path d="M50 46L${f(50 + 70 * Math.cos(t))} ${f(46 + 70 * Math.sin(t))}L${f(50 + 70 * Math.cos(u))} ${f(46 + 70 * Math.sin(u))}z" fill="${a}"/>`; }).join("") + c(50, 46, 14, b),
  waves: (a, b) => Array.from({ length: 6 }, (_, i) => ln(`M3 ${22 + i * 4.6}` + "q4 -4.5 8 0t8 0".repeat(6), i % 2 ? b : a, 2.4)).join(""),
  diag: (a, b) => Array.from({ length: 9 }, (_, i) => `<path d="M${-14 + i * 14} 46L${8 + i * 14} 18h6.5L${-7.5 + i * 14} 46z" fill="${i % 3 ? a : b}"/>`).join(""),
  rings: (a, b) => [30, 25, 20, 15, 10].map((q, i) => c(83, 40, q, i % 2 ? b : a)).join(""),
  dots: (a, b) => Array.from({ length: 48 }, (_, i) => c(11 + (i % 12) * 7.1, 22.5 + Math.floor(i / 12) * 6.6, 1.1 + ((i % 12) / 11) * 1.9, (i + Math.floor(i / 12)) % 5 ? a : b)).join(""),
  steps: (a, b, d) => Array.from({ length: 12 }, (_, i) => `<rect x="${7 + i * 7.17}" y="${f(41 - [6, 12, 9, 17, 21, 14, 19, 11, 16, 8, 13, 5][i])}" width="5.6" height="40" fill="${[a, b, d][i % 3]}"/>`).join(""),
  hills: (a, b, d) => c(76, 27, 7, d) + `<path d="M7 38Q22 20 40 33T93 28V46H7z" fill="${a}"/><path d="M7 43Q30 32 52 40T93 38V46H7z" fill="${b}"/>`,
  moon: (a, b) => `<rect x="7" y="18" width="86" height="28" fill="${a}"/>` + c(16, 31, 6.4, b) + c(19, 29.4, 5.6, a) + [[84, 23], [88, 34], [81, 41], [36, 41], [58, 42], [46, 19.6]].map(([x, y]) => c(x, y, 0.8, b)).join(""),
  half: (a, b) => `<path d="M7 46V19H50z" fill="${a}"/><path d="M93 46V19H50z" fill="${b}"/>`,
  grid: (a, b) => ln(Array.from({ length: 13 }, (_, i) => `M${7 + i * 7.17} 19V46`).join("") + Array.from({ length: 5 }, (_, i) => `M7 ${21 + i * 6}H93`).join(""), a, 0.7) + c(15, 39, 5, b) + `<path d="M80 45L86 34L92 45z" fill="${b}"/>`,
  arcs: (a, b, d) => [[22, a], [17.5, b], [13, d], [8.5, a]].map(([q, k]) => `<path d="M${7} ${46 - q}A${q * 1.6} ${q} 0 0 1 ${7 + q * 1.6} 46" fill="none" stroke="${k}" stroke-width="3.6"/><path d="M93 ${46 - q}A${q * 1.6} ${q} 0 0 0 ${93 - q * 1.6} 46" fill="none" stroke="${k}" stroke-width="3.6"/>`).join(""),
};
let n = 0;
function cassette({ shell, paper, ink, title, side = "A", art, fillA = 0.5, len = 60 }, tf, big = false) {
  const R = (q) => Math.sqrt(8 * 8 + q * (23 * 23 - 64)); // tape pack radius for the share of tape on that reel
  const id = `t${n++}`;
  return `<g transform="${tf}"><use href="#shell" fill="${shell}"/><path d="M3 .4H97Q99.6 .4 99.6 3" fill="none" stroke="#fff" stroke-width=".8" opacity=".4"/><path d="M99.6 3V61Q99.6 63.6 97 63.6H3" fill="none" stroke="#000" stroke-width=".9" opacity=".28"/>
<use href="#lower"/><g clip-path="url(#cl)"><rect x="7" y="7" width="86" height="39" fill="${paper}"/>${art}<rect x="7" y="7" width="86" height="11.2" fill="${paper}"/><path d="M7 18.2H93" stroke="${ink}" stroke-width=".7"/></g>
<text x="17.4" y="15.3" font-size="6.6" fill="${ink}" class="t"${title.length > 13 ? ` textLength="${62}" lengthAdjust="spacingAndGlyphs"` : ""}>${title}</text><rect x="9" y="9.2" width="6.2" height="7" fill="${ink}"/><text x="12.1" y="14.7" font-size="5.6" fill="${paper}" class="t" text-anchor="middle">${side}</text><text x="90.8" y="15" font-size="4.6" fill="${ink}" class="t" text-anchor="end">${len}</text>
<use href="#pill" fill="${paper}" stroke="${ink}" stroke-width="1.1"/><g clip-path="url(#cp)"><rect x="20" y="20" width="60" height="18" fill="${big ? "#8f7a68" : "#6d5548"}"/>${c(HX[0], HY, R(fillA), C.ink)}${c(HX[1], HY, R(1 - fillA), C.ink)}<path d="M38 20L46 20L38 38H30z" fill="#fff" opacity=".13"/></g>
<use href="#hub" transform="translate(${HX[0]} ${HY}) rotate(${f(r(0, 60))})"/><use href="#hub" transform="translate(${HX[1]} ${HY}) rotate(${f(r(0, 60))})"/></g>`;
}

const { cream, red, gold, teal, pink, ink, brown } = C;
const T = [
  { shell: teal, paper: cream, ink, title: "MANGO SEASON", art: ART.sun(gold, red), fillA: 0.9 },
  { shell: ink, paper: gold, ink, title: "NIGHT BUS 44", art: ART.bands(red, cream, teal), fillA: 0.3, len: 90 },
  { shell: cream, paper: red, ink: cream, title: "HUMID DISCO", art: ART.dots(gold, cream), fillA: 0.6 },
  { shell: gold, paper: cream, ink: brown, title: "TIN ROOF RAIN", art: ART.diag(teal, pink), fillA: 0.75 },
  { shell: red, paper: cream, ink, title: "LAST FERRY", art: ART.waves(teal, red), fillA: 0.12, len: 46 },
  { shell: red, paper: pink, ink: brown, title: "SLOW FAN", art: ART.rings(red, cream), fillA: 0.45 },
  { shell: gold, paper: teal, ink: cream, title: "GECKO HOUR", art: ART.half(gold, pink), fillA: 0.8 },
  { shell: teal, paper: cream, ink: teal, title: "KITCHEN RADIO", art: ART.steps(red, gold, teal), fillA: 0.25, len: 90 },
  null,
  { shell: cream, paper: teal, ink: cream, title: "LOW TIDE DUB", art: ART.arcs(cream, gold, pink), fillA: 0.55 },
  { shell: cream, paper: gold, ink: brown, title: "LONG WEEKEND", art: ART.hills(teal, brown, red), fillA: 0.5 },
  { shell: brown, paper: cream, ink: red, title: "NO SIGNAL", art: ART.grid(red, teal), fillA: 0.95 },
  { shell: red, paper: ink, ink: gold, title: "CITY WITH FEVER", art: ART.moon(brown, gold), fillA: 0.35 },
  { shell: teal, paper: pink, ink, title: "WARM BATTERIES", art: ART.bands(cream, red, gold), fillA: 0.7 },
  { shell: gold, paper: cream, ink, title: "RADIO FERN", art: ART.arcs(teal, gold, red), fillA: 0.2, len: 90 },
  { shell: pink, paper: cream, ink: red, title: "PHONE OFF HOOK", art: ART.waves(pink, gold), fillA: 0.65 },
  { shell: teal, paper: gold, ink: brown, title: "MONSOON MATHS", art: ART.dots(red, teal), fillA: 0.4 },
  { shell: ink, paper: cream, ink, title: "ELEVATOR JAZZ", art: ART.steps(ink, red, pink), fillA: 0.85, len: 90 },
  { shell: gold, paper: red, ink: cream, title: "NOODLE FUNK", art: ART.rings(gold, brown), fillA: 0.15 },
  { shell: red, paper: cream, ink: teal, title: "SUNDAY STATIC", art: ART.sun(pink, teal), fillA: 0.6 },
];

// ---- The rack: a dark case, one slot per tape, light from the upper left
push(`<rect width="${W}" height="${H}" fill="#3a211e"/>`);
const S = 2.22, CW = 100 * S, CH = 64 * S, GX = 18, GY = 46, X0 = (W - (5 * CW + 4 * GX)) / 2, Y0 = 26;
const slot = (i) => [X0 + (i % 5) * (CW + GX), Y0 + Math.floor(i / 5) * (CH + GY)];
for (let k = 0; k < 4; k++) {
  const y = Y0 + k * (CH + GY) + CH;
  push(`<rect y="${f(y - CH - GY + 18)}" width="${W}" height="${f(CH + GY - 18)}" fill="#2c1716"/><rect y="${f(y - CH - GY + 18)}" width="${W}" height="16" fill="#1d0e0e"/><rect y="${f(y)}" width="${W}" height="18" fill="#a8623c"/><rect y="${f(y)}" width="${W}" height="3" fill="#d98f5c"/><rect y="${f(y + 15)}" width="${W}" height="3" fill="#6d3a26"/>`);
}
T.forEach((t, i) => {
  const [x, y] = slot(i);
  if (!t) { push(`<path d="M${f(x)} ${f(y + CH)}h${CW}" stroke="#6d3a26" stroke-width="0"/>`); return; }
  push(`<path d="M${f(x + CW)} ${f(y + 5)}l9 9V${f(y + CH)}H${f(x + CW - 2)}z" fill="#120707" opacity=".75"/>`);
  push(cassette(t, `translate(${f(x)} ${f(y)}) scale(${S})`));
});

// ---- The one that got out. Its tape leaves the two bottom corners and wanders.
const BS = 5.05, ANG = -13, BX = 516, BY = 268;
const loc = (x, y) => { const a = (ANG * Math.PI) / 180; return [BX + BS * (x * Math.cos(a) - y * Math.sin(a)), BY + BS * (x * Math.sin(a) + y * Math.cos(a))]; };
function spline(P, step = 7) {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
    const m = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / step);
    for (let k = 0; k < m; k++) { const t = k / m, h = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); o.push([h(0), h(1)]); }
  }
  o.push(P.at(-1)); return o;
}
// A flat ribbon that rolls about its own length: half width follows cos(roll), the shiny side shows when it is negative
function ribbon(P, w, roll0, turns) {
  const Q = spline(P), m = Q.length, E = [];
  let len = 0; const L = Q.map((p, i) => (i ? (len += Math.hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1])) : 0));
  for (let i = 0; i < m; i++) {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const co = Math.cos(roll0 + (L[i] / len) * turns * Math.PI * 2 + 0.9 * Math.sin(L[i] / 130)), h = w * (Math.sign(co) || 1) * Math.max(0.1, Math.abs(co));
    E.push([Q[i][0] - ((b[1] - a[1]) / l) * h, Q[i][1] + ((b[0] - a[0]) / l) * h, Q[i][0] + ((b[1] - a[1]) / l) * h, Q[i][1] - ((b[0] - a[0]) / l) * h, co]);
  }
  push(`<path d="M${Q.filter((_, i) => i % 3 === 0 || i === m - 1).map((p) => `${f(p[0] + 9)} ${f(p[1] + 14)}`).join("L")}" fill="none" stroke="#0c0404" stroke-width="${w * 1.7}" opacity=".5" filter="url(#sh)" stroke-linejoin="round"/>`);
  // merge neighbouring quads of the same tone into one outline; keep runs short so the ribbon can cross itself
  const tone = (co) => (co > 0 ? ["#5a2f22", "#74402c", "#94573a"][Math.min(2, Math.floor(Math.abs(co) * 3))] : ["#26171a", "#3b272b", "#6b5359"][Math.min(2, Math.floor(Math.abs(co) * 3))]);
  for (let i = 0; i < m - 1;) {
    const k = tone(E[i][4]); let j = i + 1;
    while (j < m - 1 && tone(E[j][4]) === k && j - i < 14) j++;
    const e = E.slice(i, j + 1);
    push(`<path d="M${e.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}L${e.reverse().map((p) => `${f(p[2])} ${f(p[3])}`).join("L")}z" fill="${k}" stroke="${k}" stroke-width="1"/>`);
    i = j;
  }
  // light edge
  for (let i = 0; i < m - 1; i += 1) if (E[i][4] < -0.55 && i % 14 === 0) { const e = E.slice(i, i + 9); push(`<path d="M${e.map((p) => `${f((p[0] * 2 + p[2]) / 3)} ${f((p[1] * 2 + p[3]) / 3)}`).join("L")}" fill="none" stroke="#e9cfc4" stroke-width="2" opacity=".5" stroke-linecap="round"/>`); }
}
const [ax, ay] = loc(17, 62), [bx, by] = loc(83, 62);
ribbon([[ax, ay], [ax - 40, ay + 44], [430, 742], [270, 640], [330, 470], [470, 520], [420, 690], [230, 742], [90, 610], [150, 400], [300, 330], [330, 210], [190, 120], [60, 210], [96, 330], [40, 460], [-40, 500]], 10, 0.4, 3.2);
ribbon([[bx, by], [bx + 34, by + 40], [1130, 640], [1160, 760], [1010, 770], [940, 660], [800, 640], [700, 740], [760, 850]], 10, 2.4, 1.6);

push(`<g transform="translate(${BX + 20} ${BY + 32}) rotate(${ANG}) scale(${BS})"><use href="#shell" fill="#0c0404" opacity=".62" filter="url(#sh)"/></g>`);
push(`<g transform="translate(${BX + 3} ${BY + 9}) rotate(${ANG}) scale(${BS})"><use href="#shell" fill="#c8ab78"/></g>`);
{
  // its label: a big sun over stripes, and the side that should not exist
  let art = "";
  const cols = [red, gold, cream, teal];
  for (let i = 0; i < 4; i++) art += `<rect x="7" y="${19 + i * 7}" width="86" height="7" fill="${cols[i]}"/>`;
  art += `<path d="M7 46V33H20L33 46zM93 46V33H80L67 46z" fill="${ink}"/>`;
  push(cassette({ shell: cream, paper: cream, ink, title: "SONGS I NEVER SENT", side: "C", art, fillA: 0.42, len: 60 }, `translate(${BX} ${BY}) rotate(${ANG}) scale(${BS})`, true));
  // glossy sweep of light on the shell
  push(`<g transform="translate(${BX} ${BY}) rotate(${ANG}) scale(${BS})"><path d="M60 0H74L52 64H38z" fill="#fff" opacity=".13"/><path d="M78 0H81L59 64H56z" fill="#fff" opacity=".13"/></g>`);
}
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".28"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.5">thira-gallery · 173</text>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Side C</title>
<style>.t{font-family:"Arial Narrow",Arial,Helvetica,sans-serif;font-weight:700}</style>
<defs>${defs.join("\n")}</defs>
${out.join("\n")}
</svg>`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
