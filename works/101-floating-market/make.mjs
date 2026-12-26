// 101 — Floating Market
// A canal seen from straight above in gouache: sampans nose together around one fruit boat, every
// hat, basket and umbrella placed in plan and lit from the upper left, with shadows sinking into the water.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10103;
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

// Fruit and goods are symbols drawn once, all lit from the upper left, then stamped with <use>.
const ball = (id, R, base, shade, light, extra = "") => `<g id="${id}"><circle r="${R}" fill="${shade}"/><circle cx="${f(-R * 0.14)}" cy="${f(-R * 0.16)}" r="${f(R * 0.8)}" fill="${base}"/><path d="M${f(-R * 0.62)} ${f(-R * 0.1)}Q${f(-R * 0.55)} ${f(-R * 0.6)} ${f(-R * 0.05)} ${f(-R * 0.62)}" fill="none" stroke="${light}" stroke-width="${f(R * 0.2)}" stroke-linecap="round"/>${extra}</g>`;
const hairs = (R, c) => { let d = ""; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; d += `M${f(Math.cos(a) * R * 0.75)} ${f(Math.sin(a) * R * 0.75)}L${f(Math.cos(a + 0.2) * R * 1.32)} ${f(Math.sin(a + 0.2) * R * 1.32)}`; } return `<path d="${d}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`; };

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Floating Market</title>
<defs>
  <filter id="g" x="-2%" y="-2%" width="104%" height="104%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="11"/>
    <feDisplacementMap in="SourceGraphic" scale="4.5"/>
  </filter>
  <filter id="w" x="-2%" y="-2%" width="104%" height="104%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="5"/>
    <feDisplacementMap in="SourceGraphic" scale="26"/>
  </filter>
  <filter id="grain" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.46  0 0 0 0 0.36  0 0 0 0.24 0"/>
  </filter>
  <radialGradient id="pool" gradientUnits="userSpaceOnUse" cx="330" cy="230" r="900"><stop offset="0" stop-color="#3f8a68"/><stop offset="0.45" stop-color="#256650"/><stop offset="1" stop-color="#123f38"/></radialGradient>
  ${ball("orange", 13, "#f08a24", "#bb5313", "#ffd08a", `<circle cx="1" cy="1" r="1.8" fill="#6b5a1e"/>`)}
  ${ball("lime", 11, "#7fb23a", "#457a22", "#d5ec92")}
  ${ball("coconut", 19, "#8fbf55", "#4d7f33", "#d8efa4", `<circle cx="2" cy="3" r="5" fill="#e9dcae"/><circle cx="2" cy="3" r="2.2" fill="#8a7440"/>`)}
  ${ball("mangosteen", 13, "#6b2b52", "#3b1430", "#b9789d", `<path d="M0 -6L3 -1L8 1L3 4L1 9L-2 4L-7 2L-3 -1Z" fill="#8fae4e"/>`)}
  ${ball("tomato", 12, "#e2452f", "#9c2418", "#ffb09a", `<path d="M0 -5L2 -1L6 0L2 2L0 6L-2 2L-6 0L-2 -1Z" fill="#56822f"/>`)}
  <g id="rambutan">${hairs(12, "#c8d25a")}${hairs(11, "#e4483f")}<circle r="10.5" fill="#b02331"/><circle cx="-2" cy="-2" r="8" fill="#dc3b3c"/><path d="M-6 -2Q-5 -6 -1 -6" stroke="#ff9d8a" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
  <g id="mango"><path d="M-19 3C-20 -10 -6 -15 6 -12C17 -9 22 0 18 7C13 14 -2 13 -9 12C-15 11 -19 9 -19 3Z" fill="#cf8a12"/><path d="M-17 1C-17 -9 -6 -13 5 -10.500C14 -8 18 -2 14 3C9 9 -3 8 -9 8C-14 8 -17 6 -17 1Z" fill="#f9bd2b"/><path d="M-12 -2Q-8 -8 2 -8" stroke="#fff0a6" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  <g id="dragon"><path d="M-20 0L-27 -7L-15 -8L-14 -17L-4 -12L4 -19L9 -11L20 -11L17 -2L26 4L15 8L12 17L2 12L-7 17L-11 9L-24 9Z" fill="#8fb44a"/><ellipse rx="19" ry="13" fill="#b81f63"/><ellipse cx="-2" cy="-2" rx="15.500" ry="9.500" fill="#ea4488"/><path d="M-12 -3Q-8 -9 1 -9" stroke="#ffb6cf" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-6 3l6 -5l6 5M6 -1l5 -4l5 5" stroke="#9fc25a" stroke-width="3" fill="none" stroke-linejoin="round"/></g>
  <g id="melon"><path d="M-30 -8A31 31 0 0 0 30 -8Z" fill="#2f6b34"/><path d="M-26 -8A26 26 0 0 0 26 -8Z" fill="#f1efcf"/><path d="M-23 -8A23 23 0 0 0 23 -8Z" fill="#e8473f"/><path d="M-12 -2l1.500 3M-3 1l0 4M7 0l-1 4M14 -3l-1.500 3M-7 7l1 2M4 8l0 2" stroke="#3a1716" stroke-width="2.400" stroke-linecap="round"/></g>
  <g id="pine"><path d="M0 -24L-9 -44L-3 -34L-1 -50L4 -34L12 -43L7 -24Z" fill="#4f8a3e"/><path d="M-5 -24L-17 -34L-5 -30ZM8 -24L20 -33L9 -30Z" fill="#6da64c"/><ellipse rx="15" ry="25" fill="#a9661a"/><ellipse cx="-2" cy="-2" rx="12" ry="21" fill="#dd9a2c"/><path d="M-12 -12L10 12M-14 -1L4 19M-6 -20L14 2M12 -12L-10 12M14 -1L-4 19M6 -20L-14 2" stroke="#9a5b17" stroke-width="1.500"/></g>
  <g id="banana"><path d="M-26 8C-22 -8 -6 -18 14 -17L16 -12C4 -10 -8 -4 -18 12Z" fill="#c8941c"/><path d="M-24 6C-19 -8 -6 -16 13 -15.500C2 -12 -10 -6 -19 8Z" fill="#fbd648"/><path d="M-22 16C-14 2 0 -8 16 -11L19 -6C8 -3 -4 4 -13 19Z" fill="#c8941c"/><path d="M-20 14C-12 2 0 -7 16 -9.500C6 -4 -6 3 -14 16Z" fill="#fbd648"/><path d="M-13 23C-6 11 6 1 19 -5L23 0C13 5 4 12 -4 25Z" fill="#c8941c"/><path d="M-11 21C-5 11 7 2 19 -3C10 4 1 11 -6 22Z" fill="#fde070"/><path d="M12 -19L24 -10L27 -16L18 -23Z" fill="#7d6a24"/></g>
  <g id="lotus"><path d="M0 16C-16 12 -18 -4 0 -20C18 -4 16 12 0 16Z" fill="#d8578f"/><path d="M-3 15C-19 6 -16 -8 -9 -15C-6 -6 -4 4 -3 15Z" fill="#f28db5"/><path d="M3 15C19 6 16 -8 9 -15C6 -6 4 4 3 15Z" fill="#f07ba8"/><path d="M0 15C-9 6 -8 -9 0 -20C8 -9 9 6 0 15Z" fill="#fbc0d5"/></g>
  <g id="mari"><circle r="10" fill="#c96a0c"/><circle r="8" fill="#f39a1c"/><circle cx="-1" cy="-1" r="5" fill="#ffc648"/><circle cx="-1" cy="-1" r="2" fill="#e0860f"/></g>
</defs>
<rect width="${W}" height="${H}" fill="url(#pool)"/>`);

// ---- Water: broad opaque strokes, darker beneath, then broken pale reflections ----
push(`<g filter="url(#w)" fill="none" stroke-linecap="round">`);
for (let i = 0; i < 150; i++) {
  const x = r(-60, W), y = r(-20, H + 20), l = r(80, 260);
  push(`<path d="M${f(x)} ${f(y)}q${f(l / 2)} ${f(r(-16, 16))} ${f(l)} ${f(r(-10, 10))}" stroke="${pick(["#1d5747", "#2c7159", "#184a40", "#34805f", "#205f4b"])}" stroke-width="${f(r(9, 26))}" opacity="${f(r(0.3, 0.6))}"/>`);
}
// quiet rings pushed out from the hulls
for (let i = 0; i < 46; i++) {
  const x = r(-20, 560), y = r(-10, 420), l = r(30, 130);
  push(`<path d="M${f(x)} ${f(y)}q${f(l / 2)} ${f(r(5, 13))} ${f(l)} 0" stroke="${pick(["#8fcaa0", "#a9d8a9", "#69b08b"])}" stroke-width="${f(r(1.6, 4))}" opacity="${f(r(0.3, 0.65))}"/>`);
}
push(`</g>`);

// ---- Boats, in plan ----
const rot = (b, x, y) => { const c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + x * c - y * s, b.y + x * s + y * c]; };
const half = (b, x, k = 1) => { const t = Math.min(1, Math.abs(x) / (b.L / 2)); return (b.W / 2) * k * Math.pow(1 - Math.pow(t, 2.5), 0.8); };
function hull(b, k, trim) {
  const X = b.L / 2 - trim, pts = [];
  for (let i = 0; i <= 26; i++) { const x = -X + (2 * X * i) / 26; pts.push([x, -Math.max(0, half(b, x * (b.L / 2) / X, k))]); }
  const all = pts.concat(pts.slice(1, -1).reverse().map(([x, y]) => [x, -y])).map(([x, y]) => rot(b, x, y));
  return "M" + all.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
}
const line = (b, x0, y0, x1, y1) => { const p = rot(b, x0, y0), q = rot(b, x1, y1); return `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`; };
const use = (id, x, y, a = 0, s = 1) => push(`<use href="#${id}" transform="translate(${f(x)} ${f(y)})${a ? ` rotate(${f(a)})` : ""}${s !== 1 ? ` scale(${f(s * 100) / 100})` : ""}"/>`);

let cid = 0;
function boat(b) {
  b.a = (b.deg * Math.PI) / 180;
  const id = `c${cid++}`, [c0, c1, c2] = b.wood;
  push(`<path d="${hull(b, 1, 0)}" transform="translate(16 20)" fill="#0b2d29" opacity="0.62"/>`);
  push(`<path d="${hull(b, 1, 0)}" fill="${c2}"/><path d="${hull(b, 0.93, 5)}" fill="${c0}"/><path d="${hull(b, 0.8, 24)}" fill="${c2}"/>`);
  push(`<clipPath id="${id}"><path d="${hull(b, 0.8, 24)}"/></clipPath><g clip-path="url(#${id})"><path d="${hull(b, 0.8, 24)}" transform="translate(7 9)" fill="${c1}"/>`);
  let d = "";
  for (const k of [-0.27, -0.09, 0.09, 0.27]) d += line(b, -b.L / 2, k * b.W, b.L / 2, k * b.W);
  push(`<path d="${d}" stroke="${c2}" stroke-width="2.4" opacity="0.7"/>`);
  d = ""; for (let x = -b.L / 2 + 60; x < b.L / 2 - 40; x += 62) d += line(b, x, -b.W, x, b.W);
  push(`<path d="${d}" stroke="${c2}" stroke-width="9" opacity="0.55" transform="translate(3 4)"/><path d="${d}" stroke="${c0}" stroke-width="7"/></g>`);
  // small decks fore and aft
  for (const s of [-1, 1]) {
    const X = b.L / 2, pts = [];
    for (let i = 0; i <= 6; i++) { const x = X - 8 - i * (b.L * 0.022); pts.push([x * s, -half(b, x, 0.86)]); }
    const all = pts.concat(pts.slice().reverse().map(([x, y]) => [x, -y])).map(([x, y]) => rot(b, x, y));
    push(`<path d="M${all.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z" fill="${c0}"/><path d="${line(b, s * (X - 14 - b.L * 0.132), -half(b, X - 14 - b.L * 0.132, 0.8), s * (X - 14 - b.L * 0.132), half(b, X - 14 - b.L * 0.132, 0.8))}" stroke="${c2}" stroke-width="4"/>`);
  }
}
// round woven tray heaped with fruit
function tray(b, lx, ly, R, kind, step = 20, o = {}) {
  const [x, y] = rot(b, lx, ly);
  push(`<circle cx="${f(x + 7)}" cy="${f(y + 9)}" r="${R}" fill="#1f1610" opacity="0.5"/><circle cx="${f(x)}" cy="${f(y)}" r="${R}" fill="#8b5a28"/><circle cx="${f(x)}" cy="${f(y)}" r="${R - 3}" fill="none" stroke="#d9a75c" stroke-width="5" stroke-dasharray="6 3.500"/><circle cx="${f(x)}" cy="${f(y)}" r="${R - 7}" fill="#4d2f16"/>`);
  for (let q = R - 7 - step * 0.45; q > -step * 0.3; q -= step * 0.86) {
    const n = Math.max(1, Math.round((TAU * Math.max(0, q)) / step)), o0 = r(0, 6);
    for (let i = 0; i < n; i++) { const a = o0 + (i / n) * TAU; use(kind, x + Math.cos(a) * q, y + Math.sin(a) * q, o.spin ? r(-60, 60) : 0, r(0.94, 1.08) * (o.s || 1)); }
  }
}
function crate(b, lx, ly, w, h, kind, nx, ny, o = {}) {
  const c = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([p, q]) => rot(b, lx + p, ly + q));
  const P = "M" + c.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
  push(`<path d="${P}" transform="translate(6 8)" fill="#1f1610" opacity="0.5"/><path d="${P}" fill="${o.floor || "#5f3c1c"}" stroke="${o.rim || "#c98f49"}" stroke-width="6" stroke-linejoin="round"/>`);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = rot(b, lx + ((i + 0.5) / nx - 0.5) * (w - 6), ly + ((j + 0.5) / ny - 0.5) * (h - 6)); use(kind, x + r(-2, 2), y + r(-2, 2), (o.turn ? b.deg + o.turn : 0) + r(-10, 10), (o.s || 1) * r(0.95, 1.05)); }
}
// person from above: legs, shoulders, arms, then the wide palm-leaf hat
function person(b, lx, ly, face, shirt, dark, hat = 46, reach = 1, paddle = 0) {
  const at = (u, v) => rot(b, lx + face * u, ly + v);
  const P = (l) => l.map((p) => { const q = at(p[0], p[1]); return `${f(q[0])} ${f(q[1])}`; });
  const [s1, s2, k1, k2, e1, e2, h1, h2] = P([[2, -33], [2, 33], [48, -20], [48, 20], [34, -43], [34, 43], [68 * reach, -22], [68 * reach, 22]]);
  const [cx, cy] = at(0, 0); hat *= 0.8;
  if (paddle) {
    const a = at(66, -42 * paddle), c = at(14, 96 * paddle), e = at(-2, 126 * paddle);
    push(`<path d="M${f(a[0])} ${f(a[1])}L${f(c[0])} ${f(c[1])}" stroke="#d6a05a" stroke-width="7" stroke-linecap="round"/><path d="M${f(c[0])} ${f(c[1])}L${f(e[0])} ${f(e[1])}" stroke="#d6a05a" stroke-width="19" stroke-linecap="round"/>`);
  }
  push(`<path d="M${s1}L${k1}M${s2}L${k2}" stroke="${dark}" stroke-width="23" stroke-linecap="round"/>`);
  push(`<path d="M${s1}L${s2}" stroke="${dark}" stroke-width="36" stroke-linecap="round"/><path d="M${s1}L${s2}" stroke="${shirt}" stroke-width="30" stroke-linecap="round" transform="translate(-2 -2)"/>`);
  push(`<path d="M${s1}L${e1}M${s2}L${e2}" stroke="${shirt}" stroke-width="16" stroke-linecap="round"/><path d="M${e1}L${h1}M${e2}L${h2}" stroke="#a9663c" stroke-width="11" stroke-linecap="round"/><path d="M${h1}h.1M${h2}h.1" stroke="#c98455" stroke-width="15" stroke-linecap="round"/>`);
  strawHat(cx, cy, hat);
}
function strawHat(cx, cy, R) {
  push(`<circle cx="${f(cx + 11)}" cy="${f(cy + 14)}" r="${R}" fill="#1a120c" opacity="0.42"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${R}" fill="#b98438"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R - 3)}" fill="#e3b866"/>`);
  const A = (a, q = R - 3) => `${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)}`;
  push(`<path d="M${f(cx)} ${f(cy)}L${A(-0.35)}A${R - 3} ${R - 3} 0 0 1 ${A(2)}Z" fill="#c08a3f"/><path d="M${f(cx)} ${f(cy)}L${A(2.9)}A${R - 3} ${R - 3} 0 0 1 ${A(4.6)}Z" fill="#f8dc98"/>`);
  let d = ""; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; d += `M${A(a, R * 0.36)}L${A(a)}`; }
  push(`<path d="${d}" stroke="#9a692a" stroke-width="1.300" opacity="0.65"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.7)}" fill="none" stroke="#9a692a" stroke-width="1.600" opacity="0.6"/>`);
  push(`<circle cx="${f(cx + 2)}" cy="${f(cy + 3)}" r="${f(R * 0.36)}" fill="#a87330"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.34)}" fill="#edc67a"/><path d="M${A(3.1, R * 0.22)}A${f(R * 0.22)} ${f(R * 0.22)} 0 0 1 ${A(4.6, R * 0.22)}" stroke="#fff0c0" stroke-width="4" fill="none" stroke-linecap="round"/>`);
}
function bowl(b, lx, ly, R, soup) {
  const [x, y] = rot(b, lx, ly);
  push(`<circle cx="${f(x + 5)}" cy="${f(y + 6)}" r="${R}" fill="#1f1610" opacity="0.45"/><circle cx="${f(x)}" cy="${f(y)}" r="${R}" fill="#f4eee0"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.86)}" fill="none" stroke="#3a69a5" stroke-width="2"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.72)}" fill="${soup}"/>`);
  if (soup !== "#e5dcc8") push(`<path d="M${f(x - R * 0.5)} ${f(y)}q${f(R * 0.3)} ${f(-R * 0.4)} ${f(R * 0.5)} 0t${f(R * 0.5)} 0M${f(x - R * 0.35)} ${f(y + R * 0.25)}q${f(R * 0.3)} ${f(-R * 0.3)} ${f(R * 0.6)} 0" stroke="#f6e6ba" stroke-width="2.600" fill="none"/><circle cx="${f(x + 3)}" cy="${f(y - R * 0.38)}" r="3" fill="#5f9a3a"/><circle cx="${f(x - R * 0.25)}" cy="${f(y - R * 0.3)}" r="3.600" fill="#c96a4a"/>`);
}

const teak = ["#c07a3c", "#8a5226", "#4e2b14"], pale = ["#d9a868", "#a87440", "#5f3b1d"], blue = ["#4f8fa8", "#8a5a30", "#23495a"], red = ["#c4523a", "#8a5226", "#5c2118"];

push(`<g filter="url(#g)">`);
// landing stage, right edge, planks running across
push(`<path d="M1096 -20L1220 -20L1220 820L1130 820Z" transform="translate(-18 16)" fill="#0b2d29" opacity="0.6"/>`);
for (let i = 0; i < 22; i++) { const y = -20 + i * 38.500, x = 1094 + i * 1.700 + r(-7, 5); push(`<path d="M${f(x)} ${f(y)}L1220 ${f(y - 3)}L1220 ${f(y + 32)}L${f(x + 2)} ${f(y + 35)}Z" fill="${pick(["#a98a63", "#b99a70", "#9a7b56", "#c2a57c"])}"/><path d="M${f(x + 14)} ${f(y + 12)}l${f(r(30, 80))} -2" stroke="#7a5d3e" stroke-width="1.800" opacity="0.6"/>`); }

// 1. lotus boat arriving alone in open water, with a wake
const lotus = { x: 236, y: 168, deg: 24, L: 372, W: 92, wood: blue };
push(`<g fill="none" stroke="#b9e3bd" stroke-linecap="round" opacity="0.7"><path d="M60 78Q-10 60 -60 70" stroke-width="4"/><path d="M84 66Q20 8 -30 -16" stroke-width="5"/><path d="M58 118Q0 150 -50 196" stroke-width="5"/><path d="M52 98Q0 100 -40 124" stroke-width="3"/><path d="M424 262Q380 300 300 300M428 232Q418 170 356 128" stroke-width="4"/><path d="M400 300Q340 340 250 338M440 210Q432 140 380 96" stroke-width="2.600"/></g>`);
boat(lotus);
crate(lotus, 78, 0, 108, 56, "lotus", 5, 2, { floor: "#3e6a3c", rim: "#6f9a4a", turn: 90, s: 1.05 });
crate(lotus, -4, 0, 42, 56, "mari", 2, 3, { floor: "#7a4a14", rim: "#c98f49" });
person(lotus, -86, 0, 1, "#f0e6d2", "#6d5a86", 40, 0.8, 1);

// 2. right-hand boats moored against the stage
const citrus = { x: 984, y: 88, deg: 68, L: 470, W: 112, wood: pale };
boat(citrus);
tray(citrus, -128, 0, 42, "lime", 18); tray(citrus, -44, 0, 45, "orange", 22); crate(citrus, 44, 0, 74, 72, "tomato", 3, 3, { floor: "#6f4520" });
person(citrus, 128, 0, -1, "#d8643c", "#7a2f22", 44);

// 3. banana and coconut boat, lower left
const banana = { x: 238, y: 688, deg: -20, L: 560, W: 122, wood: red };
boat(banana);
crate(banana, 150, 0, 116, 72, "banana", 3, 2, { floor: "#4f6b2f", rim: "#87a24b", s: 0.95 });
crate(banana, 42, 0, 84, 80, "coconut", 2, 2, { floor: "#5f3c1c" });
person(banana, -58, 0, 1, "#e7b73c", "#8a5a1c", 48, 0.85);
crate(banana, -156, 0, 68, 62, "pine", 2, 1, { floor: "#5f3c1c", turn: 90, s: 0.8 });

// 4. noodle boat, lower right
const noodle = { x: 806, y: 694, deg: -11, L: 620, W: 128, wood: teak };
boat(noodle);
{
  const [px, py] = rot(noodle, -52, 0);
  push(`<circle cx="${f(px + 9)}" cy="${f(py + 11)}" r="46" fill="#1f1610" opacity="0.5"/><circle cx="${f(px)}" cy="${f(py)}" r="46" fill="#8f9a9c"/><circle cx="${f(px)}" cy="${f(py)}" r="42" fill="#d9e0de"/><circle cx="${f(px)}" cy="${f(py)}" r="36" fill="#5a2c14"/><circle cx="${f(px - 3)}" cy="${f(py - 3)}" r="31" fill="#8d4a1e"/><path d="M${f(px)} ${f(py - 36)}V${f(py + 36)}M${f(px)} ${f(py)}H${f(px + 36)}" stroke="#d9e0de" stroke-width="4"/><path d="M${f(px - 26)} ${f(py - 8)}q4 -14 16 -16" stroke="#d99a55" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${f(px + 20)} ${f(py + 18)}L${f(px + 58)} ${f(py + 40)}" stroke="#c9b089" stroke-width="7" stroke-linecap="round"/>`);
}
bowl(noodle, 36, -22, 21, "#b5622a"); bowl(noodle, 36, 24, 21, "#b5622a"); bowl(noodle, 84, -20, 20, "#c9772f"); bowl(noodle, 84, 24, 20, "#e5dcc8"); bowl(noodle, 130, 2, 20, "#e5dcc8");
tray(noodle, 196, 0, 36, "lime", 18);
person(noodle, -150, 0, 1, "#3f7fb0", "#1f3f63", 47, 1.1);

// 5. the fruit boat at the heart of it
const fruit = { x: 640, y: 404, deg: -21, L: 760, W: 152, wood: teak };
boat(fruit);
tray(fruit, 268, 0, 46, "mangosteen", 22);
tray(fruit, 172, 0, 56, "rambutan", 24);
tray(fruit, 56, 0, 61, "mango", 29, { spin: 1, s: 0.98 });
crate(fruit, -52, 0, 88, 104, "dragon", 2, 3, { floor: "#4f6b2f", rim: "#c98f49", s: 0.93 });
person(fruit, -150, 0, 1, "#e24f77", "#8f2347", 56, 1.05);
crate(fruit, -252, 0, 74, 76, "melon", 1, 2, { floor: "#5f3c1c", s: 0.95 });

// 6. customer's small boat nosing in from top
const small = { x: 640, y: 92, deg: 12, L: 330, W: 88, wood: red };
boat(small);
tray(small, -72, 0, 31, "mangosteen", 21);
person(small, 34, 0, -1, "#7fb8a4", "#2e6a60", 42, 0.85, -1);

// 7. sunshade on the stage: the one big flat shape
{
  const cx = 1106, cy = 456, R = 150, n = 12, P = (a, q) => `${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)}`;
  let base = "M"; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, m = a + Math.PI / n; base += `${i ? "" : P(a, R)}Q${P(m, R * 0.93)} ${P(a + TAU / n, R)}`; }
  push(`<path d="${base}Z" transform="translate(-0 0) translate(30 38)" fill="#0d201c" opacity="0.5"/>`);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b2 = a + TAU / n, m = (a + b2) / 2, lit = Math.cos(m - 3.9);
    const c = i % 2 ? (lit > 0.4 ? "#fbf1d8" : lit > -0.4 ? "#ead9b4" : "#cdb88e") : (lit > 0.4 ? "#ee5b3d" : lit > -0.4 ? "#d5432c" : "#a92e20");
    push(`<path d="M${cx} ${cy}L${P(a, R)}Q${P(m, R * 0.93)} ${P(b2, R)}Z" fill="${c}"/>`);
  }
  push(`<circle cx="${cx}" cy="${cy}" r="${R * 0.72}" fill="none" stroke="#8c2417" stroke-width="2" opacity="0.35"/><circle cx="${cx + 3}" cy="${cy + 4}" r="11" fill="#6d1f14"/><circle cx="${cx}" cy="${cy}" r="9" fill="#f7d070"/>`);
}
strawHat(1160, 690, 45);
push(`</g>`);

push(`<rect width="${W}" height="${H}" filter="url(#grain)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 101</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
