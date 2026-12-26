// 157 — Twelve Thai Desserts
// Twelve Thai sweets as flat icons on a full-bleed grid. Each icon is drawn around its own origin
// with the light at the upper left, two or three tones per surface and one flat cast shadow.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15701;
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
// Scale, rotate (degrees) and move a list of points
const place = (pts, x, y, s = 1, deg = 0) => {
  const c = Math.cos(deg * Math.PI / 180) * s, n = Math.sin(deg * Math.PI / 180) * s;
  return pts.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c]);
};
// Smooth path through points (Catmull-Rom turned into cubic beziers)
const curve = (pts, close = false) => {
  const n = pts.length, at = (i) => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (close ? "Z" : "");
};

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Twelve Thai Desserts</title>`);

const CW = W / 4, CH = H / 3;
let g = [];
const add = (s) => g.push(s);
const P = (d, fill, extra = "") => add(`<path d="${d}" fill="${fill}" ${extra}/>`);
const S = (d, stroke, w, extra = "") => add(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
const E = (x, y, rx, ry, fill, extra = "") => add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`);
const cast = (x, y, rx, ry, o = 0.2) => E(x, y, rx, ry, "#1a0f1e", `opacity="${o}"`);

// ---- layered steamed cake: nine layers, two cut diamonds on a square of banana leaf
function khanomChan() {
  P("M-124 34L0 -26L124 34L0 94Z", "#1a0f1e", `opacity="0.16" transform="translate(6 8)"`);
  P("M-124 34L0 -26L124 34L0 94Z", "#2f8f4e"); P("M-124 34L0 -26L6 -23L-112 40Z", "#5fb568");
  let v = ""; for (let i = 1; i < 12; i++) v += `M${f(-124 + i * 10.3)} ${f(34 + i * 5)}l124 -60`; S(v, "#247a41", 1.6);
  const block = (x, y, a, h, cols, top, topL) => {
    P(`M${x} ${y + a / 2}l${a} ${-a / 2}l22 13l${-a} ${a / 2}Z`, "#1a0f1e", `opacity="0.22"`);
    for (let i = 0; i < 9; i++) {
      const q = h / 9, y0 = y - i * q, c = cols[i % 2];
      P(`M${x - a} ${f(y0)}L${x} ${f(y0 + a / 2)}V${f(y0 + a / 2 - q - 0.6)}L${x - a} ${f(y0 - q - 0.6)}Z`, c[0]);
      P(`M${x + a} ${f(y0)}L${x} ${f(y0 + a / 2)}V${f(y0 + a / 2 - q - 0.6)}L${x + a} ${f(y0 - q - 0.6)}Z`, c[1]);
    }
    P(`M${x - a} ${y - h}L${x} ${y - h - a / 2}L${x + a} ${y - h}L${x} ${y - h + a / 2}Z`, top);
    P(`M${x - a + 14} ${y - h}L${x} ${y - h - a / 2 + 7}L${x + 16} ${y - h - a / 2 + 15}L${x - a + 30} ${y - h + 8}Z`, topL);
  };
  block(-40, 18, 52, 78, [["#f06a93", "#cc3f6e"], ["#fbd3dc", "#eca9ba"]], "#e34d7f", "#f79ab8");
  block(44, 44, 52, 78, [["#4fae5b", "#2f8546"], ["#dff0c4", "#b9d99a"]], "#3f9c50", "#8fd08a");
}
// ---- pinched egg-yolk flowers in little cups
function thongYip() {
  cast(8, 48, 118, 34); E(0, 38, 118, 36, "#f7efe2"); E(0, 34, 104, 29, "#e5d6c2"); E(2, 36, 100, 26, "#fbf5ea");
  const one = (x, y, s) => {
    cast(x + 6, y + s * 0.62, s * 0.95, s * 0.38, 0.25);
    const out = [], n = 60; for (let i = 0; i < n; i++) { const t = i / n * 6.283, q = 0.78 + 0.24 * Math.pow(Math.abs(Math.cos(2.5 * t + 0.4)), 0.7); out.push([x + Math.cos(t) * q * s, y + Math.sin(t) * q * s * 0.8]); }
    P(curve(out.map(([a, b]) => [x + (a - x) * 0.9, b + s * 0.26]), true), "#c46a08"); P(curve(out, true), "#f6a81c");
    for (let k = 0; k < 5; k++) { // five pleats: valley, lit wall, dark wall
      const c = (k * Math.PI - 0.4) / 2.5 , v = c + Math.PI / 5, at = (t, q) => [x + Math.cos(t) * q * s, y + Math.sin(t) * q * s * 0.8];
      P(curve([at(c, 0.96), at(c + 0.32, 0.8), at(v, 0.62), at(v, 0.2), at(c, 0.3)], true), "#ffcf4d"); P(curve([at(c, 0.9), at(c - 0.3, 0.78), at(c - Math.PI / 5, 0.6), at(c - Math.PI / 5, 0.2), at(c, 0.3)], true), "#e98a10");
      S(curve([at(v, 0.74), at(v, 0.45), at(v, 0.18)]), "#a95406", 2.4);
    }
    E(x, y + 2, s * 0.24, s * 0.18, "#a95406"); E(x + 1, y + 4, s * 0.16, s * 0.1, "#d97a0c");
  };
  one(0, -26, 48); one(-54, 18, 50); one(54, 20, 50);
}
// ---- coconut-rice pancakes in their dimpled pan, from above
function khanomKhrok() {
  E(8, 6, 100, 100, "#1a0f1e", `opacity="0.24"`); P("M-126 -34q18 -8 30 0v44q-14 8 -30 0Z", "#22262e"); P("M126 -34q-18 -8 -30 0v44q14 8 30 0Z", "#22262e");
  E(0, -8, 100, 100, "#22262e"); E(0, -10, 94, 94, "#3a404c"); S("M-80 -44A88 88 0 0 1 -30 -90", "#6d7686", 5);
  const holes = [[0, 0]]; for (let i = 0; i < 6; i++) holes.push([Math.cos(i * 1.0472 + 0.52) * 60, Math.sin(i * 1.0472 + 0.52) * 60]);
  holes.forEach(([x, y0], i) => {
    const y = y0 - 10; E(x, y, 29, 29, "#1a1d24"); E(x, y, 26, 26, "#d99a4e"); E(x, y, 23.5, 23.5, "#fff3dc"); E(x + 2, y + 2, 18, 18, "#ffffff");
    if (i === 3) { E(x, y, 26, 26, "#1a1d24"); E(x + 2, y + 3, 22, 22, "#2c313b"); S(`M${f(x - 16)} ${f(y + 8)}A18 18 0 0 0 ${f(x + 14)} ${f(y + 11)}`, "#59616f", 3); return; }
    for (let k = 0; k < 7; k++) { const a = r(0, 6.28), q = r(2, 13), px = f(x + Math.cos(a) * q), py = f(y + Math.sin(a) * q);
      if (i % 3 === 0) add(`<circle cx="${px}" cy="${py}" r="3.600" fill="#8fd05e" stroke="#2f8f3c" stroke-width="2"/>`); else if (i % 3 === 1) add(`<rect x="${f(px - 3.5)}" y="${f(py - 3.5)}" width="7" height="7" rx="2.500" fill="#f7c325" stroke="#d9940f" stroke-width="1"/>`); else add(`<rect x="${f(px - 3.5)}" y="${f(py - 3.5)}" width="7.500" height="7.500" rx="1.500" fill="#a274c9" stroke="#6f479b" stroke-width="1"/>`); }
  });
}
// ---- mango with sticky rice
function mangoRice() {
  cast(8, 46, 126, 40); E(0, 34, 126, 42, "#ffffff"); E(0, 30, 112, 34, "#d5e4e2"); E(1, 32, 108, 31, "#f4faf8");
  P("M-104 34C-104 -18 -76 -52 -46 -52C-14 -52 8 -20 8 30C-20 48 -78 48 -104 34Z", "#fffdf4"); P("M-46 -52C-14 -52 8 -20 8 30C-12 42 -40 45 -62 43C-22 30 -14 -14 -46 -52Z", "#dfd7c0");
  let gr = "", gs = ""; for (let i = 0; i < 90; i++) { const t = r(0.1, 3.04), q = Math.sqrt(rand()), x = -48 - Math.cos(t) * q * 50, y = 32 - Math.sin(t) * q * 76, a = r(0, 3.14); const s = `M${f(x)} ${f(y)}l${f(Math.cos(a) * 7)} ${f(Math.sin(a) * 6)}`; if (i % 2) gr += s; else gs += s; }
  S(gr, "#e9e1ca", 3.6); S(gs, "#ffffff", 3.4);
  let se = ""; for (let i = 0; i < 20; i++) se += `M${f(-48 + r(-32, 30))} ${f(-34 + r(-10, 34))}l${f(r(-3, 3))} ${f(r(1, 3))}`; S(se, "#d9a32a", 3.2);
  for (let i = 0; i < 6; i++) { // fanned slices, back one first
    const x = 8 + i * 12, y = 42 - Math.abs(i - 2) * 1.5, a = -20 + i * 11, T = (p) => curve(place(p, x, y, 1, a), true);
    P(T([[-13, 4], [-16, -40], [-6, -84], [8, -92], [17, -50], [13, 4], [0, 9]]), "#d97f0a"); P(T([[-13, 3], [-15, -40], [-6, -81], [5, -88], [11, -48], [7, 4], [-3, 8]]), i % 2 ? "#ffc72e" : "#ffd24a"); S(curve(place([[-8, -14], [-9, -42], [-3, -70]], x, y, 1, a)), "#ffeb9e", 3.6);
  }
}
// ---- mung-bean marzipan fruit, glossy with jelly
function lukChup() {
  const leaf = (x, y, a, s = 1) => add(`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C4 -12 18 -16 30 -10C24 2 10 6 0 0Z" fill="#2f8f4e"/><path d="M0 0C10 -2 20 -6 30 -10C24 2 10 6 0 0Z" fill="#1f6e3b"/></g>`);
  cast(-68, -12, 38, 9); cast(8, -10, 34, 9); cast(82, -10, 32, 9); cast(-66, 72, 38, 9); cast(12, 72, 36, 9); cast(84, 72, 34, 9);
  // orange
  E(-72, -44, 33, 32, "#f58a1f"); P("M-72 -76A33 32 0 0 1 -72 -12A60 60 0 0 0 -58 -74Z", "#d96a0d"); let d = ""; for (let i = 0; i < 16; i++) d += `M${f(-72 + r(-24, 18))} ${f(-42 + r(-22, 22))}h.1`; S(d, "#ffb85e", 3); leaf(-70, -75, 6); S("M-92 -58Q-88 -66 -80 -68", "#ffe3b8", 5);
  // chilli
  P("M-14 -66C-20 -40 -8 -14 32 -14C40 -14 40 -20 32 -22C14 -26 12 -46 14 -66Z", "#e3262e"); P("M2 -66C2 -40 12 -20 32 -14C40 -14 40 -20 32 -22C14 -26 12 -46 14 -66Z", "#b3151f"); P("M-18 -66C-14 -76 14 -76 18 -66C10 -60 -10 -60 -18 -66Z", "#2f8f4e"); S("M0 -72Q0 -84 8 -88", "#2f8f4e", 6); S("M-7 -54Q-8 -40 -1 -30", "#ff9a94", 5);
  // mangosteen
  E(82, -42, 33, 31, "#6a2456"); P("M82 -73A33 31 0 0 1 82 -11A62 62 0 0 0 96 -70Z", "#491640"); for (const a of [-150, -115, -65, -30]) add(`<ellipse cx="82" cy="-58" rx="15" ry="8.500" transform="rotate(${a} 82 -64)" fill="${a < -90 ? "#8fc05a" : "#5e9a3e"}"/>`); S("M82 -70V-82", "#5b4a2a", 7); S("M60 -42Q60 -34 66 -28", "#b9709e", 5);
  // cherries
  S("M-82 38Q-74 12 -58 2M-50 40Q-52 18 -58 2", "#2f7a3c", 4); leaf(-58, 3, 20); E(-84, 52, 20, 19, "#d91e3c"); P("M-84 33A20 19 0 0 1 -84 71A36 36 0 0 0 -76 35Z", "#a50f2a"); E(-48, 54, 20, 19, "#e8294a"); P("M-48 35A20 19 0 0 1 -48 73A36 36 0 0 0 -40 37Z", "#b3122e"); S("M-95 46Q-93 41 -88 40M-59 48Q-57 43 -52 42", "#ffb3bf", 4.4);
  // green mango
  P("M-16 24C6 8 40 18 46 44C50 64 30 76 8 72C-16 68 -34 42 -16 24Z", "#8fc04a"); P("M30 20C48 34 50 64 30 71C22 75 12 73 6 71C36 64 40 40 30 20Z", "#5f9632"); P("M-18 26C-10 18 4 16 12 18C6 30 -8 38 -22 38C-22 33 -21 29 -18 26Z", "#f2cf4a", `opacity="0.75"`); S("M-12 22Q-18 14 -16 8", "#6b4a24", 5); leaf(-15, 12, 14); S("M-10 48Q-6 56 2 60", "#dcf0a4", 5);
  // rose apple
  P("M84 14C96 14 100 28 112 46C120 62 104 74 84 74C64 74 48 62 56 46C68 28 72 14 84 14Z", "#f05c7c"); P("M84 14C96 14 100 28 112 46C120 62 104 74 84 74C104 62 100 36 84 14Z", "#c93458"); P("M66 69Q74 60 80 70Q86 60 92 70Q98 62 104 68Q94 77 84 77Q74 77 66 69Z", "#8fc05a"); S("M84 15V6", "#5b7a2a", 5); S("M68 48Q70 38 76 32", "#ffd0da", 5);
}
// a bowl from slightly above: returns the opening ellipse to fill
function bowl(col, dark, light, rim = "#ffffff") {
  cast(10, 72, 84, 14, 0.3); P("M-104 -14C-102 34 -62 70 0 70C62 70 102 34 104 -14Z", col); P("M104 -14C102 34 62 70 0 70C44 60 72 24 74 -4Z", dark); P("M-40 66H40V74Q0 82 -40 74Z", dark);
  S("M-88 10Q-78 36 -56 50", light, 6); E(0, -14, 104, 34, rim); E(0, -13, 96, 29, dark);
}
// ---- taro, pumpkin and pandan rice balls in warm coconut milk
function buaLoi() {
  bowl("#e2574c", "#b23a38", "#ff9d8c", "#f7c9b8"); E(0, -9, 94, 25, "#fff8ea");
  const c = [["#f48fb0", "#d5638b", "#ffd0de"], ["#8fc866", "#5f9f42", "#d6f0b4"], ["#f9bb3c", "#dc8f14", "#ffe6a0"], ["#a884d6", "#7c57b0", "#dcc8f4"], ["#ffffff", "#d9d2ea", "#ffffff"]];
  const b = []; for (let i = 0; i < 40; i++) { const t = i * 2.39996, q = Math.sqrt((i + 0.5) / 40); b.push([Math.cos(t) * q * 78, -13 + Math.sin(t) * q * 19 - 9 * (1 - q), i]); }
  b.sort((p, q) => p[1] - q[1]); for (const [x, y, i] of b) { const k = c[i % 5]; E(x, y, 11, 10, k[1]); E(x - 1.4, y - 1.4, 9, 8, k[0]); E(x - 4, y - 4, 2.6, 2, k[2]); }
  S("M-96 26Q-50 62 0 62Q50 62 92 30", "#ffd9a8", 3, `stroke-dasharray="1 11"`); 
  S("M-34 -56q-10 -14 0 -26M6 -60q-10 -14 0 -26M44 -56q-10 -14 0 -26", "#ffffff", 5, `opacity="0.55"`);
}
// ---- crisp folded pancakes with cream and golden threads
function khanomBueang() {
  cast(8, 66, 122, 14, 0.26);
  const one = (x, y, a, kind) => {
    g.push(`<g transform="translate(${x} ${y}) rotate(${a})">`);
    P("M-62 6C-62 -48 -34 -76 4 -76C42 -76 66 -46 64 6Z", "#a85a1e"); P("M-60 8C-56 -40 -30 -66 2 -66C36 -66 58 -40 60 8Z", "#fff8ea"); 
    let th = ""; for (let i = 0; i < 26; i++) { const t = -2.75 + i * 0.09, x0 = Math.cos(t) * 54, y0 = 4 + Math.sin(t) * 64; th += `M${f(x0)} ${f(y0)}q${f(r(-14, 14))} ${f(r(-16, 2))} ${f(r(-16, 16))} ${f(r(-6, 10))}`; }
    S(th, kind ? "#c2410c" : "#d98508", 5); S(th, kind ? "#f97a2e" : "#ffc02e", 3);
    P("M-66 12C-66 -28 -40 -52 -4 -52C32 -52 58 -28 60 12C40 18 -46 18 -66 12Z", "#e9a24a"); P("M60 12C58 -28 32 -52 -4 -52C22 -40 38 -14 36 15C46 15 54 14 60 12Z", "#c97a2a"); S("M-56 0Q-50 -26 -28 -38", "#ffdc9a", 5);
    let d = ""; for (let i = 0; i < 26; i++) { const t = r(0.2, 2.9), q = r(0.1, 0.9); d += `M${f(-4 - Math.cos(t) * q * 52)} ${f(10 - Math.sin(t) * q * 52)}h.1`; } S(d, "#b8691f", 3.4); S("M-66 12Q-3 20 60 12", "#b8691f", 4); g.push("</g>");
  };
  one(-54, 44, -12, 0); one(56, 42, 10, 0); one(2, 52, -2, 1);
}
// ---- water-chestnut "rubies" in a stemmed glass
function thapthim() {
  cast(8, 76, 52, 9, 0.26); P("M-7 38H7L9 68H-9Z", "#d6eef5"); P("M1 38H7L9 68H2Z", "#8dbccc"); E(0, 70, 42, 9, "#ffffff"); E(4, 71, 32, 6, "#b9d9e4");
  P("M-84 -58C-84 4 -50 42 0 42C50 42 84 4 84 -58Z", "#ffffff", `opacity="0.75"`); P("M-76 -40C-72 6 -42 34 0 34C42 34 72 6 76 -40Z", "#fff6ee"); P("M76 -40C72 6 42 34 0 34C34 20 50 -8 52 -40Z", "#ecd9d6"); E(0, -40, 76, 17, "#ffffff");
  const b = []; for (let i = 0; i < 34; i++) { const t = i * 2.4, q = Math.sqrt((i + 0.5) / 34); b.push([Math.cos(t) * q * 58, Math.sin(t) * q * 32 - 8 + (q < 0.5 ? -28 : 0)]); } for (let i = 0; i < 9; i++) b.push([-60 + i * 15, -44 + 6 * Math.sin(i)]);
  b.sort((p, q) => p[1] - q[1]); b.forEach(([x, y], i) => { if (y > 22) return; const a = i * 47 % 90, z = 10; g.push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${a})">`); P(`M-${z} -5L-4 -${z}L6 -9L${z} -2L7 8L-5 ${z}Z`, "#d3123a"); P(`M-${z} -5L-4 -${z}L1 -1L-5 ${z}Z`, "#ff5a78"); P(`M1 -1L${z} -2L7 8L-5 ${z}Z`, "#9c0a2c"); g.push("</g>"); });
  for (const [x, y, a] of [[-34, -56, 12], [26, -60, -16], [2, -50, 34]]) { g.push(`<g transform="translate(${x} ${y}) rotate(${a})">`); P("M-15 -13H15V13H-15Z", "#eafaff", `opacity="0.85"`); P("M-15 -13H15L9 -7H-9Z", "#ffffff"); P("M15 -13V13L9 7V-7Z", "#a9d6e6"); g.push("</g>"); }
  E(0, -58, 84, 17, "none", `stroke="#ffffff" stroke-width="4"`); S("M-70 -30Q-62 2 -42 18", "#ffffff", 6); S("M66 -66L100 -92", "#d9a63a", 7); S("M66 -66L100 -92", "#ffe39a", 2.4);
}
// ---- pumpkin steamed with coconut custard: the whole one, its lid, and a slice
function sangkhaya() {
  cast(12, 70, 120, 15);
  P("M-112 12C-114 -36 -78 -54 -32 -54C16 -54 50 -36 48 12C46 50 14 68 -32 68C-78 68 -110 50 -112 12Z", "#2f7d46"); P("M20 -42C40 -34 50 -14 48 12C46 50 14 68 -32 68C10 52 30 4 20 -42Z", "#1d5c33");
  S("M-86 -30Q-104 14 -78 54M-58 -34Q-70 20 -52 64M-6 -34Q4 20 -12 64", "#1d5c33", 4); S("M-98 0Q-98 -18 -90 -28", "#74bb74", 6);
  E(-32, -36, 58, 19, "#f28a1e"); E(-32, -35, 47, 14, "#c9620f"); E(-32, -33, 45, 13, "#ffe08a"); E(-42, -36, 16, 4, "#fff3c4");
  g.push(`<g transform="translate(-86 -58) rotate(-34)">`); E(0, 6, 42, 14, "#d9700f"); P("M-42 4C-38 -16 38 -16 42 4C30 14 -30 14 -42 4Z", "#2f7d46"); P("M42 4C38 -16 14 -14 6 -12C22 -6 26 4 22 11C32 9 38 7 42 4Z", "#1d5c33"); P("M-6 -8L-4 -28Q4 -34 10 -26L7 -8Z", "#b08a4a"); g.push("</g>");
  g.push(`<g transform="translate(66 28) rotate(-8)">`); P("M-62 -14C-58 26 -30 48 2 48C34 48 60 26 62 -14Z", "#1d5c33"); P("M-57 -14C-52 22 -28 42 2 42C30 42 54 22 57 -14Z", "#f28a1e"); P("M57 -14C54 22 30 42 2 42C28 30 38 8 38 -14Z", "#d9700f"); P("M-38 -14C-34 8 -18 20 2 20C20 20 34 8 38 -14Z", "#ffe08a"); P("M38 -14C34 8 20 20 2 20C16 10 22 -2 22 -14Z", "#f3c556"); E(0, -14, 62, 9, "#ffab45"); E(0, -14, 38, 5.5, "#fff0b8"); let b = ""; for (const [x, y] of [[-16, -4], [-6, 8], [6, -2], [12, 8], [-22, -6]]) b += `M${x} ${y}h.1`; S(b, "#d9a63a", 4); g.push("</g>");
}
// ---- pandan noodles, palm syrup and coconut milk in a tall glass
function lotChong() {
  cast(12, 78, 58, 9, 0.26); add(`<clipPath id="gl"><path d="M-50 -66L-38 66Q0 82 38 66L50 -66Z"/></clipPath>`);
  P("M-56 -76L-43 70Q0 88 43 70L56 -76Z", "#ffffff", `opacity="0.7"`); g.push(`<g clip-path="url(#gl)">`); P("M-60 -58H60V90H-60Z", "#fffaf0"); P("M-60 34Q-20 24 0 36T60 32V90H-60Z", "#9c5218"); P("M-60 24Q-20 14 4 26T60 22V38Q20 48 0 38T-60 40Z", "#d9a56a");
  let a = "", b = ""; for (let i = 0; i < 46; i++) { const x = r(-44, 38), y = r(-40, 46), s = `M${f(x)} ${f(y)}q${f(r(-10, 10))} ${f(r(6, 14))} ${f(r(-10, 10))} ${f(r(18, 30))}`; if (i % 2) a += s; else b += s; }
  S(a, "#1f7a3c", 9); S(a, "#3fa352", 6); S(b, "#2b8c47", 9); S(b, "#6cc46a", 6); S(b, "#c4eca4", 1.8, `transform="translate(-1.5 0)"`); P("M20 -70L52 -70L42 90H14Q30 20 20 -70Z", "#1a0f1e", `opacity="0.13"`); g.push("</g>");
  for (const [x, y, q] of [[-26, -58, 10], [16, -62, -14], [-4, -48, 30]]) { g.push(`<g transform="translate(${x} ${y}) rotate(${q})">`); P("M-15 -13H15V13H-15Z", "#ffffff", `opacity="0.9"`); P("M15 -13V13L9 7V-7Z", "#bfe0e4"); P("M-15 13H15L9 7H-9Z", "#d9eef0"); g.push("</g>"); }
  E(0, -76, 56, 11, "none", `stroke="#ffffff" stroke-width="4"`); S("M-40 -50L-31 44", "#ffffff", 6, `opacity="0.9"`); S("M24 -64L52 -100", "#e4572e", 9); S("M24 -64L52 -100", "#ffffff", 9, `stroke-dasharray="1 17"`);
}
// ---- golden threads folded into skeins
function foiThong() {
  cast(8, 52, 122, 32, 0.28); E(0, 42, 122, 34, "#e9e2f5"); E(0, 38, 108, 27, "#c9bfe0"); E(1, 40, 104, 25, "#f7f3fd");
  const skein = (x, y, a, s) => {
    g.push(`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">`); P("M-66 8C-70 -26 -40 -34 0 -24C40 -34 70 -26 66 8C60 32 34 28 0 20C-34 28 -60 32 -66 8Z", "#c96f06");
    const L = ["", "", ""]; for (let i = 0; i < 26; i++) { const v = -1 + 2 * i / 25, w = r(-3, 3); L[i % 3] += curve([[-62 + 8 * v * v * 2, 1 + v * 14], [-40, v * 25 + w], [0, -2 + v * 19 + w * 0.4], [40, v * 25 - w], [62 - 8 * v * v * 2, 1 + v * 14]]); }
    S(L[0], "#e98f0c", 3.2); S(L[1], "#ffb91f", 3); S(L[2], "#ffdc66", 2.4); let e = ""; for (let i = 0; i < 9; i++) e += `M${f(r(-56, -40))} ${f(r(12, 22))}q${f(r(-14, 4))} ${f(r(6, 14))} ${f(r(-4, 14))} ${f(r(12, 20))}`; S(e, "#ffb91f", 2.4); g.push("</g>");
  };
  skein(2, -28, 4, 0.98); skein(-46, 16, -12, 1); skein(48, 20, 10, 1);
}
// ---- boiled rice balls rolled in fresh coconut, one opened on its palm-sugar heart
function khanomTom() {
  P("M-126 30C-80 -14 70 -22 128 20C84 78 -70 88 -126 30Z", "#1a0f1e", `opacity="0.3" transform="translate(6 10)"`); P("M-126 30C-80 -14 70 -22 128 20C84 78 -70 88 -126 30Z", "#5cb05a"); P("M-126 30C-60 26 60 20 128 20C84 78 -70 88 -126 30Z", "#3f9048"); let v = ""; for (let i = 0; i < 13; i++) v += `M${-96 + i * 16} 28q10 14 6 ${f(30 - Math.abs(i - 6) * 3)}`; S(v, "#2f7a3c", 2); S("M-122 30Q0 24 124 20", "#a5dc8a", 4);
  const ball = (x, y, s, c, d, open) => {
    cast(x + 8, y + s * 0.8, s, s * 0.34, 0.3); E(x, y, s, s * 0.94, d); E(x - s * 0.1, y - s * 0.1, s * 0.86, s * 0.8, c);
    if (open) { E(x + 2, y + 1, s * 0.74, s * 0.68, "#fff6e8"); E(x + 3, y + 3, s * 0.54, s * 0.49, "#8a4512"); E(x + 1, y, s * 0.42, s * 0.36, "#b5651d"); S(`M${x - 8} ${y - 4}q6 -6 12 -4`, "#f0b060", 3.4); }
    let a = "", b = ""; for (let i = 0; i < 54; i++) { const t = r(0, 6.28), q = open ? r(0.84, 1.02) : Math.sqrt(rand()) * 1.02, l = r(5, 10), k = r(0, 6.28), m = `M${f(x + Math.cos(t) * q * s)} ${f(y + Math.sin(t) * q * s * 0.94)}l${f(Math.cos(k) * l)} ${f(Math.sin(k) * l)}`; if (i % 3) a += m; else b += m; } S(b, d, 3); S(a, "#ffffff", 2.8);
  };
  ball(-6, -44, 33, "#f7a6bd", "#d3728f"); ball(-68, 2, 34, "#c7e59a", "#8db964"); ball(62, -8, 34, "#c9b3ea", "#9478c4"); ball(0, 26, 36, "#ffe3a0", "#dcae52", true);
}

// ---- the grid
const cells = [
  ["ขนมชั้น", "#ffd596", "#5a2036", khanomChan], ["ทองหยิบ", "#8a1c4c", "#ffe3a0", thongYip], ["ขนมครก", "#f27f2f", "#fff6e2", khanomKhrok], ["ข้าวเหนียวมะม่วง", "#12949c", "#fff6e2", mangoRice],
  ["ลูกชุบ", "#d3ead0", "#1f4a38", lukChup], ["บัวลอย", "#21356b", "#ffe3a0", buaLoi], ["ขนมเบื้อง", "#1f7f58", "#fff6e2", khanomBueang], ["ทับทิมกรอบ", "#8ccbe2", "#5e0f28", thapthim],
  ["สังขยาฟักทอง", "#f9bdb8", "#1f4a38", sangkhaya], ["ลอดช่อง", "#f5b829", "#123f2a", lotChong], ["ฝอยทอง", "#472a7a", "#ffe3a0", foiThong], ["ขนมต้ม", "#dd4a38", "#fff6e2", khanomTom],
];
cells.forEach(([name, bg, ink, draw], i) => {
  const x = (i % 4) * CW, y = Math.floor(i / 4) * CH;
  g = []; draw(); if (i === 2) g = [`<g transform="scale(0.9)">${g.join("")}</g>`];
  push(`<g><rect x="${x}" y="${f(y)}" width="${CW + 0.5}" height="${f(CH + 0.5)}" fill="${bg}"/><g transform="translate(${x + CW / 2} ${f(y + (i === 2 ? 110 : 116))})">${g.join("")}</g>
<text x="${x + CW / 2}" y="${f(y + 231)}" text-anchor="middle" font-family="'Noto Sans Thai', 'Leelawadee UI', Thonburi, sans-serif" font-weight="700" font-size="25" fill="${ink}">${name}</text></g>`);
});

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 157</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
