// 171 — Seventeen Jewels
// The back of a mechanical watch movement. The going train is computed: every wheel and pinion that
// touch share a tooth module, sit exactly one pair of pitch radii apart and are phased tooth-to-gap.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 17117;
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
const TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180;
const P = (R, a) => `${f(R * Math.cos(a))} ${f(R * Math.sin(a))}`;

const defs = [], out = [];
const push = (s) => out.push(s);
const grad = (id, stops, extra = `x1="0" y1="0" x2="1" y2="1"`) =>
  defs.push(`<linearGradient id="${id}" ${extra}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`);

grad("gold", [[0, "#ffe9b4"], [0.35, "#e2b366"], [0.7, "#a9762f"], [1, "#e8bd72"]]);
grad("steel", [[0, "#f6f8fa"], [0.4, "#b3bbc3"], [0.72, "#717b86"], [1, "#c3cad1"]]);
grad("bevel", [[0, "#ffffff"], [0.45, "#e6ebef"], [0.62, "#8b949d"], [1, "#4a525b"]]);
grad("blue", [[0, "#9cc4ff"], [0.4, "#3566c4"], [1, "#0e2360"]]);
grad("stripe", [[0, "#e9eaea"], [0.1, "#dcdedf"], [0.55, "#c3c7ca"], [0.92, "#aab0b5"], [1, "#9aa1a7"]], `x1="0" y1="0" x2="1" y2="0"`);
defs.push(`<pattern id="geneva" width="42" height="42" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="42.5" height="42.5" fill="url(#stripe)"/></pattern>
<radialGradient id="pearl"><stop offset="0" stop-color="#59626c"/><stop offset=".45" stop-color="#363d46"/><stop offset=".8" stop-color="#4d5660"/><stop offset="1" stop-color="#262c33"/></radialGradient>
<pattern id="perlage" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#2b3138"/>${[[0, 0], [26, 0], [0, 26], [26, 26], [13, 13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12.5" fill="url(#pearl)"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#7b8590" stroke-width=".6" opacity=".5"/>`).join("")}</pattern>
<radialGradient id="ruby" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ff9db4"/><stop offset=".3" stop-color="#e2204f"/><stop offset=".75" stop-color="#8d0a2f"/><stop offset="1" stop-color="#d73a62"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#05070a" stop-opacity="0"/><stop offset="1" stop-color="#05070a" stop-opacity=".62"/></radialGradient>
<filter id="sh" x="-20%" y="-20%" width="150%" height="150%"><feGaussianBlur stdDeviation="7"/></filter>`);

// A conic sheen, as turned metal shows it: bright and dark lobes, each a stack of ever narrower sectors.
{
  let s = "";
  for (const [c, half, col, o] of [[-128, 44, "#fff", 0.055], [52, 38, "#fff", 0.05], [-38, 42, "#1a1204", 0.05], [142, 44, "#1a1204", 0.055], [-92, 12, "#fff", 0.04], [96, 12, "#1a1204", 0.04]])
    for (let k = 1; k <= 12; k++) { const h = rad((half * k) / 12); s += `<path d="M0 0L${P(100, rad(c) - h)}A100 100 0 0 1 ${P(100, rad(c) + h)}z" fill="${col}" opacity="${o}"/>`; }
  defs.push(`<g id="sheen">${s}</g>`);
}

// Toothed outline with rounded, slightly narrowed tips. ph is the angle of the middle of tooth 0.
function teeth(N, m, ph) {
  const R = (N * m) / 2, p = TAU / N;
  let d = "";
  for (let i = 0; i < N; i++) {
    const a = ph + i * p;
    for (const [k, h] of [[-0.29, -1.15], [-0.235, 0], [-0.1, 0.86], [0.1, 0.86], [0.235, 0], [0.29, -1.15]])
      d += (d ? "L" : "M") + P(R + h * m, a + k * p);
  }
  return d + "z";
}
// Spoke windows: rounded sector holes between rO and rI, leaving n tapered arms.
function windows(n, rI, rO, arm, ph) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a0 = ph + (i / n) * TAU, a1 = a0 + TAU / n;
    const o0 = a0 + arm / rO, o1 = a1 - arm / rO, i0 = a0 + (arm * 1.25) / rI, i1 = a1 - (arm * 1.25) / rI, c = 9 / rO;
    d += `M${P(rO, o0 + c)}A${rO} ${rO} 0 0 1 ${P(rO, o1 - c)}Q${P(rO, o1)} ${P(rO - 9, o1)}L${P(rI + 5, i1)}Q${P(rI, i1)} ${P(rI, i1 - 5 / rI)}A${rI} ${rI} 0 0 0 ${P(rI, i0 + 5 / rI)}Q${P(rI, i0)} ${P(rI + 5, i0)}L${P(rO - 9, o0)}Q${P(rO, o0)} ${P(rO, o0 + c)}z`;
  }
  return d;
}
let gid = 0;
function wheel(x, y, d, R, fill, { rings = [], shadow = 9, sheen = 1, edge = "#5b3c12" } = {}) {
  const id = `w${gid++}`;
  defs.push(`<path id="${id}" d="${d}" fill-rule="evenodd"/><clipPath id="c${id}"><use href="#${id}" clip-rule="evenodd"/></clipPath>`);
  push(`<use href="#${id}" x="${f(x + shadow)}" y="${f(y + shadow * 1.35)}" fill="#04060a" opacity=".62" filter="url(#sh)"/>`);
  push(`<g transform="translate(${f(x)} ${f(y)})"><use href="#${id}" y="2.2" x="1.4" fill="#2a1a06"/><use href="#${id}" fill="url(#${fill})"/><g clip-path="url(#c${id})"><use href="#sheen" transform="scale(${f((R + 12) / 100 * 10) / 10})" opacity="${sheen}"/>${rings.map(([q, w, c, o]) => `<circle r="${f(q)}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`).join("")}</g><use href="#${id}" fill="none" stroke="${edge}" stroke-width=".9"/></g>`);
}
function jewel(x, y, R) {
  push(`<g transform="translate(${f(x)} ${f(y)})"><circle r="${f(R * 1.62)}" fill="#3a2508"/><circle r="${f(R * 1.52)}" fill="url(#gold)"/><circle r="${f(R * 1.14)}" fill="#6b4413"/><circle r="${R}" fill="url(#ruby)"/><circle r="${f(R * 0.42)}" fill="#4d041a"/><circle r="${f(R * 0.27)}" fill="url(#steel)"/><path d="M${P(R * 0.74, rad(200))}A${f(R * 0.74)} ${f(R * 0.74)} 0 0 1 ${P(R * 0.74, rad(275))}" fill="none" stroke="#fff" stroke-width="${f(R * 0.15)}" stroke-linecap="round" opacity=".85"/></g>`);
}
function screw(x, y, R, a = r(0, 180)) {
  push(`<g transform="translate(${x} ${y}) rotate(${f(a)})"><circle r="${f(R * 1.28)}" fill="#1b2027"/><circle r="${f(R * 1.28)}" fill="none" stroke="#fff" stroke-width="1" opacity=".55"/><g transform="rotate(${f(-a)})"><circle r="${R}" fill="url(#blue)"/><circle r="${f(R * 0.8)}" fill="#2c56ae" opacity=".55"/></g><path d="M${-R} 0H${R}" stroke="#060d2a" stroke-width="${f(R * 0.27)}"/><path d="M${-R} ${f(R * 0.17)}H${R}" stroke="#a9c8ff" stroke-width=".9" opacity=".75"/></g>`);
}
// Bridge: Geneva stripes, polished bevel (a stroke clipped to the inside), drop shadow.
function bridge(d, extra = "") {
  const id = `b${gid++}`;
  defs.push(`<path id="${id}" d="${d}"/><clipPath id="c${id}"><use href="#${id}"/></clipPath>`);
  push(`<use href="#${id}" x="12" y="17" fill="#030508" opacity=".7" filter="url(#sh)"/><use href="#${id}" x="1.5" y="3" fill="#20262c"/><g clip-path="url(#c${id})"><use href="#${id}" fill="url(#geneva)"/>${extra}<use href="#${id}" fill="none" stroke="#59626b" stroke-width="15"/><use href="#${id}" fill="none" stroke="url(#bevel)" stroke-width="13"/></g><use href="#${id}" fill="none" stroke="#1c2228" stroke-width="1"/>`);
}

// ---- Train geometry: next centre = previous + (R wheel + R pinion) in the chosen direction
const at = (o, d, a) => ({ x: o.x + d * Math.cos(rad(a)), y: o.y + d * Math.sin(rad(a)) });
const mate = (NA, phA, NB, a) => { // phase of B so that a gap of B faces the tooth of A on the line of centres
  const A = rad(a), pA = TAU / NA, pB = TAU / NB;
  let off = ((A - phA) % pA + pA) % pA;           // how far the line of centres is past a tooth of A
  return A + Math.PI + pB / 2 + (off / pA) * pB;  // B turns the other way
};
const B0 = { x: 236, y: 226 }, N0 = 86, m0 = 5, ph0 = 0.02;
const C = at(B0, ((86 + 14) * 5) / 2, 17), pC = mate(N0, ph0, 14, 17);
const T = at(C, ((76 + 10) * 4.3) / 2, -27), phC = 0.03, pT = mate(76, phC, 10, -27);
const Q = at(T, ((70 + 10) * 3.7) / 2, 24), phT = 0.05, pQ = mate(70, phT, 10, 24);
const E = at(Q, ((68 + 8) * 3.4) / 2, 38), phQ = 0.02, pE = mate(68, phQ, 8, 38);
const BAL = { x: 668, y: 604 };
const dirEB = Math.atan2(BAL.y - E.y, BAL.x - E.x), Re = 70;
const PAL = { x: E.x + 88 * Math.cos(dirEB), y: E.y + 88 * Math.sin(dirEB) };

// ---- Case and main plate
push(`<rect width="${W}" height="${H}" fill="#0b0e12"/>
<circle cx="600" cy="400" r="690" fill="#8a6a35"/><circle cx="600" cy="400" r="686" fill="url(#gold)"/><circle cx="600" cy="400" r="652" fill="#15191e"/>
<circle cx="600" cy="400" r="642" fill="url(#perlage)"/><circle cx="600" cy="400" r="640" fill="none" stroke="#aeb7c0" stroke-width="3" opacity=".6"/>`);
// Sinks turned into the plate under each wheel
for (const [o, R] of [[B0, 236], [C, 180], [T, 145], [Q, 131], [E, 90], [BAL, 206]])
  push(`<circle cx="${f(o.x)}" cy="${f(o.y)}" r="${R}" fill="#1a1f25"/><circle cx="${f(o.x)}" cy="${f(o.y)}" r="${R - 1}" fill="none" stroke="#89939d" stroke-width="1.6" opacity=".55"/>`);
for (const [o, R] of [[C, 180], [T, 145], [Q, 131], [E, 90], [BAL, 206]]) {
  let d = ""; for (let q = R - 8; q > 20; q -= 7) d += `M${f(o.x - q)} ${f(o.y)}a${q} ${q} 0 1 1 ${2 * q} 0a${q} ${q} 0 1 1 ${-2 * q} 0`;
  push(`<path d="${d}" fill="none" stroke="#56606a" stroke-width=".9" opacity=".6"/>`);
}

// ---- Wheels, lowest first
const goldRings = (R) => [[R - 14, 1, "#6b4413", 0.7], [R - 12.5, 1, "#fff0c8", 0.7]];
wheel(E.x, E.y, teeth(8, 3.4, pE), 14, "steel", { shadow: 2, edge: "#333" });
wheel(Q.x, Q.y, teeth(68, 3.4, phQ) + windows(4, 27, 95, 6, 0.5), 116, "gold", { rings: goldRings(114) });
wheel(T.x, T.y, teeth(10, 4.3, pT), 21, "steel", { shadow: 2, edge: "#333" });
wheel(T.x, T.y, teeth(70, 3.7, phT) + windows(5, 34, 108, 6.5, 0.2), 130, "gold", { rings: goldRings(127) });
wheel(C.x, C.y, teeth(76, 4.3, phC) + windows(5, 50, 138, 8, 0.75), 163, "gold", { rings: goldRings(160) });
wheel(Q.x, Q.y, teeth(10, 3.7, pQ), 18, "steel", { shadow: 3, edge: "#333" });
wheel(T.x, T.y, teeth(10, 4.3, pT), 21, "steel", { shadow: 3, edge: "#333" });
wheel(B0.x, B0.y, teeth(N0, m0, ph0) + "", 215, "gold", { rings: [[196, 1.4, "#6b4413", 0.8], [194, 1.2, "#fff0c8", 0.8], [150, 60, "#fff3cf", 0.12], [120, 1.4, "#6b4413", 0.6]] });
wheel(C.x, C.y, teeth(14, 5, pC), 35, "steel", { shadow: 4, edge: "#333" });

// ---- Escapement: 15 club teeth, lever with two ruby pallets, fork reaching for the roller
{
  let d = "";
  const pal0 = dirEB + rad(30); // entry stone sits 30 degrees off the line, so a tooth tip rests there
  for (let i = 0; i < 15; i++) {
    const a = pal0 + (i / 15) * TAU, p = TAU / 15;
    d += (d ? "L" : "M") + P(Re - 17, a - p * 0.52) + "Q" + P(Re - 18, a - p * 0.2) + " " + P(Re - 3, a - p * 0.1) + "L" + P(Re + 1, a + p * 0.03) + "L" + P(Re - 3, a + p * 0.13) + "L" + P(Re - 17, a + p * 0.14);
  }
  wheel(E.x, E.y, d + "z" + windows(4, 17, 43, 4, 0.9), 70, "steel", { edge: "#2a3036", shadow: 6 });
  wheel(E.x, E.y, teeth(8, 3.4, pE), 14, "steel", { shadow: 2, edge: "#333" });
}

// ---- Bridges under the balance
// left plate: carries the barrel and the centre wheel's jewel on a finger
bridge(`M-60 262 L150 262 C196 262 196 316 236 316 C300 316 322 262 372 262 C410 262 430 268 ${f(C.x - 4)} ${f(C.y - 34)} A34 34 0 0 1 ${f(C.x + 10)} ${f(C.y + 33)} C446 352 428 372 422 420 C414 486 452 520 446 590 C440 668 486 726 548 772 C572 790 590 812 600 860 L-60 860 Z`,
  `<g font-family="Georgia, 'Times New Roman', serif" fill="#4c3a16" text-anchor="middle"><text x="222" y="566" font-size="31" letter-spacing="7">THIRA</text><text x="222" y="596" font-size="13" letter-spacing="2.6">SEVENTEEN JEWELS</text></g>`);
// right plate: fingers to third, fourth and escape pivots
bridge(`M560 -60 L596 40 C606 92 602 130 ${f(T.x - 29)} ${f(T.y - 8)} A30 30 0 0 0 ${f(T.x + 27)} ${f(T.y + 14)} C688 180 676 120 704 78 C734 36 800 30 824 74 C846 118 800 176 ${f(Q.x - 26)} ${f(Q.y - 12)} A28 28 0 0 0 ${f(Q.x + 24)} ${f(Q.y + 16)} C826 246 850 190 902 188 C962 188 980 236 968 288 C960 326 922 336 ${f(E.x - 20)} ${f(E.y - 15)} A25 25 0 0 0 ${f(E.x + 14)} ${f(E.y + 21)} C940 392 988 398 1016 440 C1040 478 1080 506 1300 500 L1300 -60 Z`);

// ---- Lever
{
  const u = { x: Math.cos(dirEB), y: Math.sin(dirEB) }, v = { x: -u.y, y: u.x };
  const L = (a, b) => `${f(PAL.x + a * u.x + b * v.x)} ${f(PAL.y + a * u.y + b * v.y)}`;
  const len = Math.hypot(BAL.x - PAL.x, BAL.y - PAL.y) - 24;
  const arm = (s) => `M${L(10, s * 4)}C${L(6, s * 24)} ${L(-8, s * 44)} ${L(-26, s * 45)}L${L(-26, s * 34)}C${L(-12, s * 32)} ${L(-8, s * 20)} ${L(-9, s * 2)}Z`;
  const body = `M${L(8, 8)}L${L(len - 34, 5)}C${L(len - 20, 6)} ${L(len - 16, 14)} ${L(len + 4, 15)}L${L(len, 5)}L${L(len - 12, 4)}L${L(len - 12, -4)}L${L(len, -5)}L${L(len + 4, -15)}C${L(len - 16, -14)} ${L(len - 20, -6)} ${L(len - 34, -5)}L${L(8, -8)}Z`;
  const stone = (s) => `M${L(-20, s * 35.5)}L${L(-36, s * 34)}L${L(-38, s * 41)}L${L(-20, s * 44)}Z`;
  const all = arm(1) + arm(-1) + body;
  push(`<path d="${all}" transform="translate(6 9)" fill="#04060a" opacity=".6" filter="url(#sh)"/>
<path d="${stone(1)}${stone(-1)}" fill="#e2204f" stroke="#5d0620" stroke-width=".8"/>
<path d="${all}" fill="url(#steel)" stroke="#2a3036" stroke-width="1"/><circle cx="${f(PAL.x)}" cy="${f(PAL.y)}" r="15" fill="url(#steel)" stroke="#2a3036"/>`);
  jewel(PAL.x, PAL.y, 7.5);
}

// ---- Balance: rim with gold timing screws, two pairs of arms, blued hairspring
{
  const R = 172;
  let sc = "";
  for (let i = 0; i < 20; i++) {
    const a = 0.16 + (i / 20) * TAU;
    sc += `<g transform="rotate(${f((a * 360) / TAU)})"><path d="M${R - 2} -4.2h8v8.4h-8z" fill="#8a5a1b"/><rect x="${R + 4}" y="-7" width="13" height="14" rx="2.2" fill="url(#gold)" stroke="#5b3c12" stroke-width=".9"/><path d="M${R + 17} 0h-5" stroke="#5b3c12" stroke-width="1.6"/></g>`;
  }
  push(`<circle cx="${BAL.x + 12}" cy="${BAL.y + 17}" r="${R}" fill="none" stroke="#04060a" stroke-width="30" opacity=".6" filter="url(#sh)"/><g transform="translate(${BAL.x} ${BAL.y})">${sc}</g>`);
  const ring = `M${-R} 0a${R} ${R} 0 1 1 ${2 * R} 0a${R} ${R} 0 1 1 ${-2 * R} 0z`;
  wheel(BAL.x, BAL.y, ring + windows(3, 30, 150, 7, rad(-62)), R, "gold", { shadow: 5, rings: [[R - 5, 1.2, "#fff0c8", 0.9], [R - 11, 1, "#6b4413", 0.7]] });
  let d = "", d2 = "";
  const turns = 11.4, r0 = 21, r1 = 104;
  for (let i = 0; i <= turns * 30; i++) {
    const t = i / (turns * 30), a = t * turns * TAU + 0.6, q = r0 + (r1 - r0) * t;
    d += (d ? "L" : "M") + P(q, a);
  }
  push(`<g transform="translate(${BAL.x} ${BAL.y})" fill="none" stroke-linejoin="round"><path d="${d}" transform="translate(4 6)" stroke="#04060a" stroke-width="2.6" opacity=".5"/><path d="${d}" stroke="#143a94" stroke-width="3"/><path d="${d}" transform="translate(-.6 -.8)" stroke="#7fb0ff" stroke-width="1"/><circle r="22" fill="url(#gold)" stroke="#5b3c12"/></g>`);
}
// Balance cock, with an engraved plume and the regulator index
bridge(`M1240 860 L1240 604 C1150 566 1080 560 1010 596 C940 632 884 560 806 562 C756 564 726 566 ${BAL.x + 8} ${BAL.y - 35} A36 36 0 1 0 ${BAL.x + 4} ${BAL.y + 36} C730 646 768 640 806 664 C860 700 868 756 872 860 Z`);
{
  // engraving: an acanthus stem; each tendril leaves it on the tangent and winds up tighter and tighter
  const stem = (t) => [806 + 352 * t, 640 + 44 * t + 14 * Math.sin(t * 9.2) * Math.min(1, t * 3)];
  let d = "";
  for (let i = 0; i <= 40; i++) d += (i ? "L" : "M") + stem(i / 40).map(f).join(" ");
  for (const [t, s, k] of [[0.1, 1, 5], [0.22, -1, 5], [0.34, 1, 8.5], [0.47, -1, 5.2], [0.58, 1, 9], [0.72, -1, 6.5], [0.84, 1, 7.5]]) {
    let [x, y] = stem(t); const [x2, y2] = stem(t + 0.01);
    let a = Math.atan2(y2 - y, x2 - x), n = 46; d += "M" + f(x) + " " + f(y);
    for (let i = 0; i < n; i++) { a += s * (0.045 + 0.3 * (i / n) ** 1.7); x += Math.cos(a) * k * 0.42; y += Math.sin(a) * k * 0.42; d += "L" + f(x) + " " + f(y); }
    // a small leaf on the outside of the curl
    const [lx, ly] = stem(t + 0.05), up = -s; d += `M${f(lx)} ${f(ly)}q${6} ${f(up * 16)} ${24} ${f(up * 19)}q-2 ${f(-up * 14)} -24 ${f(-up * 19)}`;
  }
  push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="2.6" transform="translate(1.1 1.4)" opacity=".8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3f4851" stroke-width="2" stroke-linecap="round"/>`);
  push(`<g transform="translate(${BAL.x} ${BAL.y}) rotate(-24)"><path d="M0 -26A26 26 0 0 1 24 -10L112 -3L116 0L112 3L24 10A26 26 0 1 1 0 -26z" fill="#04060a" opacity=".5" transform="translate(4 6)"/><path d="M0 -26A26 26 0 0 1 24 -10L112 -3L116 0L112 3L24 10A26 26 0 1 1 0 -26z" fill="url(#steel)" stroke="#2a3036"/></g>`);
}

// ---- Winding: ratchet wheel over the barrel, crown wheel meshing with it
{
  const Nr = 52, mr = 5.4, Nk = 26, ang = 118, RW = { x: B0.x, y: B0.y }, K = at(RW, ((Nr + Nk) * mr) / 2, ang);
  const phK = mate(Nr, 0.01, Nk, ang);
  const snail = (R0, R1) => { const g = []; for (let q = R0; q < R1; q += 7) g.push([q, 1, q % 2 ? "#fff" : "#2a3036", 0.35]); return g; };
  wheel(RW.x, RW.y, teeth(Nr, mr, 0.01), 140, "steel", { rings: snail(48, 126), edge: "#2a3036", sheen: 1 });
  wheel(K.x, K.y, teeth(Nk, mr, phK), 70, "steel", { rings: snail(30, 60), edge: "#2a3036" });
  push(`<circle cx="${f(RW.x)}" cy="${f(RW.y)}" r="40" fill="url(#steel)" stroke="#2a3036"/>`);
  screw(f(RW.x), f(RW.y), 27, 35); screw(f(K.x), f(K.y), 18, 100);
  // click: a sprung pawl resting in the ratchet's teeth
  push(`<path d="M414 292C396 286 384 282 ${f(RW.x + 141)} ${f(RW.y + 42)}L${f(RW.x + 134)} ${f(RW.y + 54)}C384 304 392 316 408 318Z" fill="url(#steel)" stroke="#2a3036" transform="translate(-1 0)"/>`);
  screw(410, 304, 11, 60);
}

// ---- Jewels and screws
jewel(C.x, C.y, 15); jewel(T.x, T.y, 12.5); jewel(Q.x, Q.y, 12); jewel(E.x, E.y, 10.5); jewel(BAL.x, BAL.y, 14);
screw(60, 640, 19); screw(392, 706, 19); screw(372, 420, 13); screw(756, 66, 15); screw(906, 238, 14); screw(1090, 440, 18); screw(1112, 90, 18); screw(918, 756, 17);

push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#10151a" opacity="0.55">thira-gallery · 171</text>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Seventeen Jewels</title>
<defs>${defs.join("\n")}</defs>
${out.join("\n")}
</svg>`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
