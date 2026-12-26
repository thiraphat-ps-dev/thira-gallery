// 134 — The Household Sky
// An antique celestial map of constellations that never were: a kettle, a sleeping cat, a kite, an umbrella.
// Figures are engraved in cream over hand-tinted blue hemispheres; the grids are true polar projections.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13409;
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
const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
const out = [];
const push = (s) => out.push(s);

const TAU = Math.PI * 2, R = 268, CY = 408, HX = [324, 876];
const INK = "#3b2618", GOLD = "#c8952f", CREAM = "#f2e3bd";
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Household Sky</title>
<defs>
  <radialGradient id="paper" cx="0.5" cy="0.48" r="0.75"><stop offset="0" stop-color="#f3e2b8"/><stop offset="0.6" stop-color="#e8cf9a"/><stop offset="0.9" stop-color="#cfa869"/><stop offset="1" stop-color="#a97c43"/></radialGradient>
  <radialGradient id="sea" cx="0.45" cy="0.42" r="0.6"><stop offset="0" stop-color="#2f5f7c"/><stop offset="0.6" stop-color="#1f4663"/><stop offset="1" stop-color="#132f49"/></radialGradient>
  <filter id="stain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.25  0 0 0 0 0.08  0 0 0 2.6 -1.25"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7 0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.05  0 0 0 -1.2 0.66"/></filter>
  <filter id="press" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="1.5"/></filter>
  <clipPath id="hc"><circle r="${R}"/></clipPath>
  ${[["arcT", 0], ["arcB", 1]].map(([id, b]) => `<path id="${id}" d="${b ? `M${-R - 27} 0A${R + 27} ${R + 27} 0 0 0 ${R + 27} 0` : `M${-R - 15} 0A${R + 15} ${R + 15} 0 0 1 ${R + 15} 0`}"/>`).join("")}
</defs>
<rect width="${W}" height="${H}" fill="url(#paper)"/><rect width="${W}" height="${H}" filter="url(#stain)" opacity="0.5"/>
<g filter="url(#press)">`);

// ---- engraved border, divided like a map scale
push(`<g fill="none" stroke="${INK}"><rect x="26" y="26" width="1148" height="748" stroke-width="3"/><rect x="33" y="33" width="1134" height="734"/><rect x="45" y="45" width="1110" height="710" stroke-width="1.6"/></g>`);
let chk = "";
for (let i = 0; i < 56; i += 2) { const w = 1110 / 56; chk += `M${f(45 + i * w)} 34h${f(w)}v11h-${f(w)}ZM${f(45 + (i + 1) * w)} 755h${f(w)}v11h-${f(w)}Z`; }
for (let i = 0; i < 36; i += 2) { const w = 710 / 36; chk += `M34 ${f(45 + i * w)}v${f(w)}h11v-${f(w)}ZM1155 ${f(45 + (i + 1) * w)}v${f(w)}h11v-${f(w)}Z`; }
push(`<path d="${chk}" fill="${INK}"/>`);

// ---- figures. s: outline, h: inner engraving, p: stars as [x, y, magnitude], drawn about a local origin
const F = {
  cat: { n: "FELIS DORMIENS", s: "M-84 22C-92 -12 -62 -46 -14 -48C36 -52 80 -28 86 10C90 40 62 56 20 56C-10 58 -58 58 -84 44C-104 34 -106 6 -92 -8L-94 -28L-76 -16Q-66 -19 -56 -15L-42 -28L-40 -6C-30 10 -36 30 -52 36",
    h: "M-82 10q6 6 12 0M-60 10q6 6 12 0M-69 17l4 4l4 -4M-65 21v5M-84 20l-20 -4M-84 25l-19 3M-48 21l18 -6M-48 26l19 0M86 12C100 44 60 76 10 72C-14 70 -30 64 -34 56C-20 62 10 62 34 56M30 18C10 20 2 38 14 54M-10 -47q4 10 2 18M8 -49q5 10 3 20M26 -47q6 10 5 19M44 -42q6 9 6 18M60 -32q6 8 7 16",
    p: [[-94, -28, 2], [-42, -28, 2], [-65, 21, 1], [-14, -48, 1], [50, -40, 3], [86, 10, 2], [20, 56, 1], [-34, 56, 1]], l: [[2, 0], [2, 1], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 2]] },
  kettle: { n: "CUCUMA MAIOR", s: "M-46 -22C-66 4 -66 40 -40 54H40C66 40 66 4 46 -22ZM-50 0C-72 -2 -78 -22 -92 -36L-78 -42C-66 -30 -62 -18 -52 -20M-46 -22Q0 -42 46 -22M-7 -33a8 8 0 1 1 14 0M-42 -26C-46 -88 46 -88 42 -26M-34 -26C-36 -76 36 -76 34 -26",
    h: "M-52 34Q0 46 52 34M-55 26Q0 38 55 26M30 -10C46 10 46 30 34 46M22 -12C36 8 36 28 26 48M38 -12C52 6 54 26 44 42M-98 -46q-10 -8 -2 -18t-2 -18M-86 -50q-8 -8 0 -16",
    p: [[-85, -39, 3], [-50, 0, 1], [-46, -22, 1], [0, -72, 2], [46, -22, 2], [40, 54, 2], [-40, 54, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]] },
  kite: { n: "MILVUS LUDENS", s: "M0 -62L44 -8L0 58L-44 -8ZM0 -62V58M-44 -8H44M0 58C20 74 -20 86 2 104S30 122 12 140", h: "M-9 78l18 8l-16 8ZM4 110l18 4l-12 12ZM-30 -8L0 -44M-16 -8L0 -26M10 -8L0 6M22 -8L0 22M34 -8L0 40", p: [[0, -62, 3], [44, -8, 2], [0, 58, 2], [-44, -8, 1], [2, 104, 1], [12, 140, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]] },
  umbrella: { n: "UMBELLA", s: "M-80 6C-74 -48 -34 -70 0 -70C34 -70 74 -48 80 6Q64 -8 52 4Q38 -10 26 4Q12 -10 0 4Q-12 -10 -26 4Q-38 -10 -52 4Q-64 -8 -80 6ZM0 -70V-84M3 0V66C3 86 -24 86 -24 68M-3 0V66C-3 78 -17 78 -18 68", h: "M0 -70C-20 -50 -28 -20 -26 4M0 -70C20 -50 28 -20 26 4M0 -70C-40 -52 -54 -24 -52 4M0 -70C40 -52 54 -24 52 4M58 -30q8 10 11 24M50 -36q8 12 10 28M42 -42q9 14 10 32", p: [[0, -84, 1], [-80, 6, 2], [80, 6, 3], [0, 4, 1], [0, 66, 2], [-22, 72, 1], [0, -70, 2]], l: [[6, 1], [6, 2], [6, 3], [3, 4], [4, 5], [0, 6]] },
  snail: { n: "COCHLEA TARDA", s: "M-78 46C-60 50 40 50 84 44C70 34 60 34 54 28M-78 46C-94 30 -88 8 -72 4C-58 2 -52 14 -46 26M-80 6L-92 -18M-68 4L-66 -22M54 28C66 -20 32 -52 -2 -46C-40 -40 -54 -4 -46 26C-20 36 30 36 54 28", h: "M42 6C44 -22 18 -38 -6 -30C-32 -22 -34 10 -12 18C10 24 28 4 18 -10C8 -22 -14 -14 -10 0C-6 8 6 4 4 -4M-60 42q50 6 110 2M36 -34l8 -6M46 -20l9 -3M50 0l8 2M22 -42l3 -6", p: [[-92, -18, 1], [-66, -22, 1], [-74, 6, 2], [-78, 46, 1], [84, 44, 2], [54, 28, 1], [-2, -46, 3], [4, -4, 2]], l: [[0, 2], [1, 2], [2, 3], [3, 5], [5, 4], [5, 6], [6, 7]] },
  key: { n: "CLAVIS PERDITA", s: "M-60 -20a26 26 0 1 0 0.1 0ZM-60 -8a14 14 0 1 0 0.1 0ZM-34 1H72V12H-34M44 12V32H52V24H58V36H70V12", h: "M-34 9H72M-82 20q8 14 24 13M-79 24q8 12 22 12", p: [[-86, 6, 1], [-60, -20, 2], [-34, 6, 3], [20, 6, 1], [72, 6, 2], [64, 34, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  boat: { n: "NAVIS CHARTACEA", s: "M-88 0L-52 44H52L88 0L36 12L0 -56L-36 12ZM-36 12Q0 30 36 12M0 -56V20", h: "M8 -36L34 10M8 -22L26 14M8 -8L18 17M64 12L46 40M54 14L38 40M44 14L30 40M34 18L22 40M-90 56q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0", p: [[-88, 0, 2], [-52, 44, 1], [52, 44, 2], [88, 0, 1], [0, -56, 3], [-36, 12, 1], [36, 12, 1]], l: [[0, 1], [1, 2], [2, 3], [0, 5], [5, 4], [4, 6], [6, 3]] },
  spoon: { n: "COCHLEAR", s: "M0 -72C-26 -72 -28 -24 -5 -14L-4 62Q0 72 4 62L5 -14C28 -24 26 -72 0 -72Z", h: "M0 -64C-18 -62 -18 -28 0 -22M10 -60q8 14 0 32M14 -56q6 12 0 24", p: [[0, -72, 2], [-19, -42, 1], [0, -16, 1], [0, 66, 3]], l: [[0, 1], [1, 2], [2, 3]] },
  lantern: { n: "LUCERNA", s: "M-26 -34H26L34 40H-34ZM-34 40H34V50H-34ZM-18 -34L-10 -50H10L18 -34M-12 -52C-24 -84 24 -84 12 -52", h: "M-13 -34L-17 40M13 -34L17 40M0 30C-12 18 -4 8 0 -8C6 6 12 18 0 30M-46 -20l-14 -6M-48 4h-16M46 -20l14 -6M48 4h16", p: [[0, -76, 2], [-26, -34, 1], [26, -34, 2], [34, 45, 1], [-34, 45, 2], [0, 16, 3]], l: [[0, 1], [0, 2], [1, 4], [2, 3], [4, 3], [5, 0]] },
  fish: { n: "PISCIS CENAE", s: "M-78 4C-56 -32 6 -40 46 -6L84 -32C76 -8 76 12 86 34L46 10C8 40 -54 36 -78 4ZM-20 -28C-8 -50 16 -46 26 -20M-6 28L6 44L16 24", h: "M-44 -20C-32 -8 -32 14 -44 24M-60 -4a3 3 0 1 0 0.1 0M-20 -12q8 8 0 16M-4 -14q8 9 0 18M12 -14q8 9 0 18M28 -10q6 8 0 14M-12 8q8 6 0 14M4 8q8 6 0 14M56 -4l18 -12M58 2h18M56 8l18 12", p: [[-78, 4, 2], [-60, -1, 1], [6, -40, 1], [46, 0, 2], [84, -32, 1], [86, 34, 1], [6, 38, 3]], l: [[0, 2], [2, 3], [3, 4], [3, 5], [3, 6], [6, 0]] },
  boot: { n: "CALCEUS UNICUS", s: "M-34 -58H10C8 -30 10 -10 22 0C46 8 68 14 70 38H-38C-32 6 -30 -28 -34 -58ZM-38 38V50H-8V44H70V38", h: "M-32 -46H9M8 -34l-14 4M9 -20l-15 5M13 -8l-15 7M22 2l-12 9M50 14q-8 10 -6 24M-30 -4q14 4 14 40", p: [[-34, -58, 2], [10, -58, 1], [22, 0, 2], [70, 38, 3], [-38, 46, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  bird: { n: "GALLINA", s: "M-50 -34C-48 -52 -26 -54 -20 -38C-14 -18 10 -14 26 -26C34 -40 46 -48 62 -46C54 -38 60 -34 66 -26C56 -24 60 -14 58 -4C52 26 26 38 4 36C-26 36 -46 14 -46 -14L-60 -24ZM-46 -47q-2 -14 8 -10q4 -10 10 0q10 -2 5 12M-4 36V56M12 36V56M-14 58L-4 54L6 58M2 58L12 54L22 58", h: "M-37 -37h0.1M-14 -2C-2 24 30 20 40 0C22 8 0 6 -14 -2ZM-4 6q14 8 30 4M-50 -18q-6 8 0 12q6 -4 2 -12M30 -30q10 8 12 20M42 -38q8 8 10 20", p: [[-60, -24, 1], [-36, -50, 2], [-10, -20, 1], [62, -46, 2], [58, -4, 1], [4, 36, 2], [-46, -14, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
};
const star = (x, y, m) => { let d = ""; const n = m > 2 ? 8 : m > 1 ? 6 : 5, a0 = -Math.PI / 2, s = [0, 4.2, 6.4, 9.4][m]; for (let i = 0; i < n * 2; i++) { const a = a0 + (i / (n * 2)) * TAU, q = i % 2 ? s * 0.42 : s; d += `${i ? "L" : "M"}${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`; } return d + "Z"; };
const place = [
  [["cat", 8, 14, 1.12, -6], ["kettle", -138, -108, 0.86, -8], ["umbrella", 112, -138, 0.82, 14], ["key", -146, 118, 0.74, -34], ["snail", 92, 186, 0.76, 0], ["spoon", 206, 14, 0.7, 18]],
  [["boat", -10, 26, 1.14, 4], ["kite", 118, -122, 0.92, 24], ["bird", -116, -114, 0.98, -4], ["snail", 0, 0, 0, 0], ["lantern", -206, 24, 0.66, -8], ["fish", 124, 160, 0.86, -14], ["boot", -92, 172, 0.84, 6]],
];
const names = [["HEMISPHAERIUM DOMESTICUM", "ซีกฟ้าในบ้าน"], ["HEMISPHAERIUM VAGUM", "ซีกฟ้านอกบ้าน"]];
HX.forEach((hx, k) => {
  push(`<g transform="translate(${hx} ${CY + 2}) scale(0.905)"><circle r="${R + 32}" fill="#ecd7a4" stroke="${INK}" stroke-width="2.4"/><circle r="${R + 5}" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/><circle r="${R}" fill="url(#sea)" stroke="${INK}" stroke-width="1.4"/>`);
  let tk = ""; for (let i = 0; i < 180; i++) { const a = (i / 180) * TAU, l = i % 15 ? (i % 5 ? 4 : 7) : 0; if (l) tk += `M${f(Math.cos(a) * (R + 32))} ${f(Math.sin(a) * (R + 32))}L${f(Math.cos(a) * (R + 32 - l))} ${f(Math.sin(a) * (R + 32 - l))}`; }
  push(`<path d="${tk}" stroke="${INK}"/><text font-family="Georgia, 'Times New Roman', serif" font-size="15" letter-spacing="5" fill="${INK}"><textPath href="#arcT" startOffset="50%" text-anchor="middle">${names[k][0]}</textPath></text><text font-family="Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif" font-size="14" letter-spacing="1" fill="${INK}"><textPath href="#arcB" startOffset="50%" text-anchor="middle">${names[k][1]}</textPath></text>`);
  push(`<g clip-path="url(#hc)">`);
  // milky way: stippled band along a curve
  let mw = ""; for (let i = 0; i < 850; i++) { const t = r(-1.1, 1.1), g = (rand() + rand() + rand() - 1.5) * 62; mw += `M${f(t * R)} ${f((k ? 1 : -1) * (t * 120 + 60 * Math.sin(t * 2.4)) + g)}h0`; }
  push(`<path d="${mw}" stroke="${CREAM}" stroke-width="1.5" stroke-linecap="round" opacity="0.42"/>`);
  let grid = ""; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = i % 6 ? 24 : 0; grid += `M${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}L${f(Math.cos(a) * R)} ${f(Math.sin(a) * R)}`; }
  push(`<path d="${grid}" stroke="${CREAM}" stroke-width="0.7" opacity="0.32"/><g fill="none" stroke="${CREAM}" stroke-width="0.8" opacity="0.4">${[0.166, 0.333, 0.5, 0.667, 0.833].map((q) => `<circle r="${f(R * q)}"/>`).join("")}</g><circle cx="${k ? -48 : 48}" cy="30" r="${R * 0.8}" fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-dasharray="9 5"/>`);
  let bg = ""; for (let i = 0; i < 150; i++) { const a = r(0, TAU), q = Math.sqrt(rand()) * R * 0.98; bg += star(Math.cos(a) * q, Math.sin(a) * q, 1).replace(/Z$/, "Z"); if (i > 38) { bg = bg.slice(0, bg.lastIndexOf("M")) + `M${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}h1.6v1.6h-1.6Z`; } }
  push(`<path d="${bg}" fill="${CREAM}" opacity="0.75"/>`);
  for (const [id, x, y, s, rot] of place[k]) {
    if (!s) continue; const q = F[id], c = Math.cos(rot / 57.3), n = Math.sin(rot / 57.3), T = ([a, b]) => [x + (a * c - b * n) * s, y + (a * n + b * c) * s];
    push(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke="${CREAM}" stroke-linecap="round" stroke-linejoin="round"><path d="${q.s}" fill="${CREAM}" fill-opacity="0.16" stroke-width="${f(2.1 / s)}"/><path d="${q.h}" stroke-width="${f(1.1 / s)}" opacity="0.8"/></g>`);
    push(`<path d="${q.l.map(([a, b]) => `${poly([T(q.p[a]), T(q.p[b])])}`).join("")}" stroke="#f0b63c" stroke-width="1.5" stroke-dasharray="5 3"/><path d="${q.p.map((p) => star(...T(p), p[2])).join("")}" fill="#ffd35e" stroke="#5a3a10" stroke-width="0.7"/>`);
  }
  push(`</g>`);
  for (const [id, x, y, s, rot] of place[k]) if (s) { const dy = { cat: 98, kettle: 64, umbrella: 84, key: 58, snail: 62, spoon: 66, boat: 82, kite: 60, bird: 76, lantern: 64, fish: 56, boot: 62 }[id] * (id === "cat" || id === "boat" ? 1.08 : s) + 9, off = { kite: -74, spoon: x > 0 ? -26 : 26 }[id] || 0; push(`<text x="${x + off}" y="${f(y + dy)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${id === "cat" || id === "boat" ? 13 : 10.5}" letter-spacing="1.6" fill="#ffe9b4">${F[id].n}</text>`); }
  push(`</g>`);
});

// ---- between and around the hemispheres
const moonAt = (x, y, ph, s) => { const w = s * Math.cos(ph * TAU), wax = ph < 0.5; return `<circle cx="${x}" cy="${y}" r="${s}" fill="#1f4663" stroke="${INK}" stroke-width="1.4"/><path d="M${x} ${y - s}A${s} ${s} 0 0 ${wax ? 1 : 0} ${x} ${y + s}A${f(Math.abs(w))} ${s} 0 0 ${(w > 0) === wax ? 0 : 1} ${x} ${y - s}Z" fill="${CREAM}"/>`; };
push([0.06, 0.16, 0.25, 0.36, 0.5, 0.64, 0.75, 0.84, 0.94].map((p, i) => moonAt(440 + i * 40, 738, p, 11 + (i === 4 ? 3 : 0))).join(""));
// sun face above, compass star below the title
push(`<text x="600" y="84" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" letter-spacing="9" fill="${INK}">THE HOUSEHOLD SKY</text><text x="600" y="108" text-anchor="middle" font-family="Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif" font-size="15" letter-spacing="1" fill="${INK}">แผนที่ดาวประจำบ้าน</text><path d="M262 72h80M858 72h80M262 77h80M858 77h80" stroke="${INK}"/>`);
const sun = (x, y, s) => { let a = "", b = ""; for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU, L = i % 2 ? 1.55 : 1.95, P = (an, l) => [x + Math.cos(an) * s * l, y + Math.sin(an) * s * l]; const t = P(q, L), u = P(q - 0.17, 1.06), v = P(q + 0.17, 1.06), m = P(q, 1.06); a += poly([u, t, m]) + "Z"; b += poly([v, t, m]) + "Z"; } return `<path d="${a}" fill="#e9b944" stroke="${INK}" stroke-width="0.8"/><path d="${b}" fill="#a8701f" stroke="${INK}" stroke-width="0.8"/><circle cx="${x}" cy="${y}" r="${s}" fill="#efc65a" stroke="${INK}" stroke-width="1.6"/><g transform="translate(${x} ${y}) scale(${s / 30})" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"><path d="M-16 -5q6 -5 12 0M4 -5q6 -5 12 0M-16 -4q6 5 12 0M4 -4q6 5 12 0M-1 -8q-3 9 -3 13q4 3 7 0M-9 14q9 7 18 0M-16 -13q6 -5 12 -1M4 -14q6 -4 12 1"/><path d="M14 8q6 -5 8 -12M10 14q8 -4 12 -10M5 20q9 -3 15 -9" stroke-width="0.9"/></g>`; };
push(sun(600, 178, 24));
push(sun(92, 92, 16) + sun(1108, 92, 16));
// lower corners: dividers and a small telescope, engraved
push(`<g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M92 640L70 726M100 640L128 724M92 640a7 7 0 1 1 8 0ZM96 627v-10M76 702q22 10 44 -2M88 660l-14 56M104 660l18 54"/><path d="M1060 716L1116 672L1124 682L1068 726ZM1116 670L1128 660L1138 672L1126 684ZM1056 716L1066 728M1096 702L1084 738M1096 702L1110 738M1096 702V740"/><path d="M1072 716L1116 681M1076 720L1120 685" stroke-width="1"/></g>`);
push(`</g><rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.28"/>`);
push(`<text x="${W - 60}" y="${H - 9}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.5">thira-gallery · 134</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
