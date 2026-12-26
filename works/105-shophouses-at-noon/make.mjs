// 105 — Shophouses at Noon
// A row of old wooden shophouses in straight elevation: each house is ruled from its own bay plan, washed with
// layered transparent colour that never quite meets the pencil line, and lit from straight above so every eave drops a shadow.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 10511;
const W = 1200, H = 800, ST = 668; // ST: pavement line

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
const INK = "#3a2f2a", TH = "Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif";

// Three stacks: washes (bled by one filter), shadows (one multiplied colour), ink (one line filter)
const wash = [], dark = [], line = [], text = [];
const box = (x, y, w, h, c, o = 1) => wash.push(`<path d="M${f(x + r(-1.5, 1.5))} ${f(y + r(-1.5, 1.5))}L${f(x + w + r(-1.5, 1.5))} ${f(y + r(-1.5, 1.5))}L${f(x + w + r(-1.5, 1.5))} ${f(y + h + r(-1.5, 1.5))}L${f(x + r(-1.5, 1.5))} ${f(y + h + r(-1.5, 1.5))}Z" fill="${c}"${o < 1 ? ` opacity="${f(o * 100) / 100}"` : ""}/>`);
const fillP = (d, c, o = 1) => wash.push(`<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`);
const sh = (x, y, w, h, o = 0.42) => dark.push(`<path d="M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z" opacity="${o}"/>`);
const shP = (d, o = 0.42) => dark.push(`<path d="${d}" opacity="${o}"/>`);
let acc = { 0.7: "", 1: "", 1.5: "", 2.4: "" };
const L = (d, w = 1) => { acc[w] += d; };
const rect = (x, y, w, h, k = 1) => L(`M${f(x - 1)} ${f(y)}H${f(x + w + 1)}M${f(x + w)} ${f(y - 1)}V${f(y + h + 1)}M${f(x + w + 1)} ${f(y + h)}H${f(x - 1)}M${f(x)} ${f(y + h + 1)}V${f(y - 1)}`, k);

// mottled plank wall, boards run horizontally or vertically
function planks(x, y, w, h, c, step, vertical, tones) {
  box(x, y, w, h, c);
  const n = Math.round((vertical ? w : h) / step), s = (vertical ? w : h) / n;
  for (let i = 0; i < n; i++) {
    if (rand() < 0.62) vertical ? box(x + i * s, y, s, h, pick(tones), r(0.25, 0.6)) : box(x, y + i * s, w, s, pick(tones), r(0.25, 0.6));
    if (i) { const p = (vertical ? x : y) + i * s; L(vertical ? `M${f(p)} ${f(y)}V${f(y + h)}` : `M${f(x)} ${f(p)}H${f(x + w)}`, 0.7); }
  }
}
// shutter pair, louvred, optionally folded open
function shutters(x, y, w, h, c, dk, open) {
  if (open) {
    box(x, y, w, h, "#4b4a4c"); box(x + 4, y + h * 0.45, w - 8, h * 0.55 - 3, "#7f8a86", 0.5); sh(x, y, w, 14, 0.5);
    for (const s of [-1, 1]) { const lx = s < 0 ? x - w * 0.27 : x + w; box(lx, y - 1, w * 0.27, h + 2, c); for (let q = y + 8; q < y + h - 4; q += 6) L(`M${f(lx + 4)} ${f(q)}h${f(w * 0.27 - 8)}`, 0.7); rect(lx, y - 1, w * 0.27, h + 2); }
    L(`M${f(x + w / 2)} ${f(y)}v${f(h)}M${f(x)} ${f(y + h * 0.3)}h${f(w)}`, 1.5);
  } else {
    box(x, y, w, h, c);
    for (let i = 0; i < 2; i++) { const lx = x + (i * w) / 2; for (const [a, b] of [[0.06, 0.46], [0.54, 0.94]]) { box(lx + 5, y + h * a, w / 2 - 10, h * (b - a), dk, 0.45); rect(lx + 5, y + h * a, w / 2 - 10, h * (b - a), 0.7); for (let q = y + h * a + 5; q < y + h * b - 2; q += 5.5) L(`M${f(lx + 6)} ${f(q)}h${f(w / 2 - 12)}`, 0.7); } }
    L(`M${f(x + w / 2)} ${f(y)}v${f(h)}`, 1.5);
  }
  rect(x, y, w, h, 1.5); box(x - 5, y + h, w + 10, 6, "#c9a77d"); rect(x - 5, y + h, w + 10, 6);
}
// fretwork vent
function fret(x, y, w, h, c) {
  box(x, y, w, h, c); const n = Math.max(2, Math.round(w / h)), s = w / n;
  for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * s, cy = y + h / 2, q = Math.min(s, h) * 0.4; let d = ""; for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + TAU / 8, X = cx + Math.cos(a) * q * 0.55, Y = cy + Math.sin(a) * q * 0.55; d += `M${f(cx)} ${f(cy)}Q${f(X + Math.sin(a) * q * 0.6)} ${f(Y - Math.cos(a) * q * 0.6)} ${f(cx + Math.cos(a) * q * 1.25)} ${f(cy + Math.sin(a) * q * 1.25)}Q${f(X - Math.sin(a) * q * 0.6)} ${f(Y + Math.cos(a) * q * 0.6)} ${f(cx)} ${f(cy)}Z`; } fillP(d, "#4a3a33", 0.8); L(d, 0.7); if (i) L(`M${f(x + i * s)} ${f(y)}v${h}`, 1); }
  rect(x, y, w, h, 1.5);
}
// roofs seen square on: tile courses or rusted corrugated iron
function tileRoof(x, y, w, h, c, tones, inset = 0) {
  const d = `M${f(x + inset)} ${y}H${f(x + w - inset)}L${x + w} ${y + h}H${x}Z`; fillP(d, c);
  const rows = Math.round(h / 9);
  for (let j = 0; j < rows; j++) { const t0 = j / rows, i0 = inset * (1 - t0), yy = y + j * (h / rows), hh = h / rows, x0 = x + i0, ww = w - 2 * i0, n = Math.round(ww / 12); for (let i = 0; i < n; i++) if (rand() < 0.35) box(x0 + (i * ww) / n, yy, ww / n, hh, pick(tones), r(0.3, 0.7)); let s = `M${f(x0)} ${f(yy + hh)}`; for (let i = 0; i < n; i++) s += `q${f(ww / n / 2)} 4 ${f(ww / n)} 0`; L(s, 0.7); }
  L(d, 1.5);
}
function zincRoof(x, y, w, h, c, tones) {
  const d = `M${x} ${y}H${x + w}V${y + h}H${x}Z`; fillP(d, c);
  for (let i = 0; i < w / 26; i++) { const xx = x + r(0, w - 30), hh = r(0.3, 1) * h; box(xx, y + (rand() < 0.5 ? 0 : h - hh), r(16, 44), hh, pick(tones), r(0.25, 0.6)); }
  for (let q = x + 7; q < x + w; q += 7) L(`M${f(q)} ${y}v${h}`, 0.7);
  L(`M${x} ${f(y + h * 0.52)}h${w}`, 1); L(d, 1.5);
}
const sign = (x, y, w, h, c, s, col, size) => { box(x, y, w, h, c); rect(x, y, w, h, 1.5); rect(x + 4, y + 4, w - 8, h - 8, 0.7); sh(x + 2, y + h, w, 6, 0.35); text.push(`<text x="${f(x + w / 2)}" y="${f(y + h / 2 + size * 0.34)}" text-anchor="middle" font-family="${TH}" font-size="${size}" font-weight="700" fill="${col}">${s}</text>`); };
// folding plank doors closed across a bay
function folding(x, y, w, h, c, tones, n) {
  box(x, y, w, h, c); const s = w / n;
  for (let i = 0; i < n; i++) { box(x + i * s, y, s, h, pick(tones), r(0.3, 0.65)); for (const [a, b] of [[0.05, 0.3], [0.35, 0.93]]) rect(x + i * s + 4, y + h * a, s - 8, h * (b - a), 0.7); L(`M${f(x + i * s)} ${f(y)}v${h}`, i % 2 ? 1 : 1.5); }
  L(`M${f(x + w / 2 - 6)} ${f(y + h * 0.5)}h12`, 2.4); rect(x, y, w, h, 1.5);
}
function pot(x, y, s, kind, c = "#b8623e") {
  fillP(`M${f(x - 12 * s)} ${f(y - 22 * s)}H${f(x + 12 * s)}L${f(x + 9 * s)} ${y}H${f(x - 9 * s)}Z`, c); L(`M${f(x - 12 * s)} ${f(y - 22 * s)}H${f(x + 12 * s)}L${f(x + 9 * s)} ${y}H${f(x - 9 * s)}ZM${f(x - 13 * s)} ${f(y - 17 * s)}H${f(x + 13 * s)}`, 1); sh(x - 15 * s, y, 30 * s, 5, 0.35);
  const n = kind === "fern" ? 13 : 9;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * (kind === "fern" ? 3 : 1.9), q = r(26, 44) * s, ex = x + Math.cos(a) * q, ey = y - 24 * s + Math.sin(a) * q + (kind === "fern" ? 9 * s : 0), wd = (kind === "fern" ? 4 : 7) * s, nx = -Math.sin(a) * wd, ny = Math.cos(a) * wd, mx = x + Math.cos(a) * q * 0.55, my = y - 26 * s + Math.sin(a) * q * 0.7; const d = `M${f(x)} ${f(y - 22 * s)}Q${f(mx + nx)} ${f(my + ny)} ${f(ex)} ${f(ey)}Q${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y - 22 * s)}Z`; fillP(d, pick(["#6f9a5a", "#88ad62", "#4f7f56", "#a3b968"])); L(d, 0.7); }
}

// ---- House A: tall teak house, green shutters, tiled hip roof ----
{ const x = 96, w = 226; const T = ["#8a5a3c", "#b17a4c", "#9c6a48", "#c2905f"];
  tileRoof(x - 18, 168, w + 20, 78, "#c4765a", ["#a8543f", "#d99a78", "#8f4c40", "#b8a08a"], 46);
  box(x - 4, 156, w - 52 + 8, 12, "#a8543f"); wash.pop();
  fillP(`M${x + 26} 158H${x + w - 26}V169H${x + 26}Z`, "#b86a52"); rect(x + 26, 158, w - 52, 11);
  planks(x, 246, w, 178, "#a9754b", 13, false, T);
  fret(x + 14, 262, w - 28, 26, "#d2b184");
  shutters(x + 24, 304, 74, 92, "#6fa08c", "#3f7468", false); shutters(x + 128, 304, 74, 92, "#6fa08c", "#3f7468", false);
  L(`M${x} 246V424M${x + w} 246V424`, 1.5); sh(x, 246, w, 30, 0.45);
  zincRoof(x - 12, 424, w + 10, 42, "#c7b8a4", ["#b06a45", "#8f8d88", "#c98a5a", "#e2d6c0"]);
  folding(x + 8, 484, w - 16, ST - 484, "#a06a44", T, 8); box(x, 466, w, 18, "#8a5a3c"); rect(x, 466, w, 18, 1.5);
  box(x, 466, 9, ST - 466, "#7a4d34"); box(x + w - 9, 466, 9, ST - 466, "#7a4d34"); rect(x, 466, 9, ST - 466); rect(x + w - 9, 466, 9, ST - 466); sh(x, 466, w, 40, 0.5);
}
// ---- House B: narrow two-bay with balcony, faded blue ----
{ const x = 322, w = 176, T = ["#7fa3b5", "#a9c3c8", "#6b8fa3", "#c6d3cc"];
  zincRoof(x + 3, 214, w - 18, 62, "#b9744f", ["#8f4d38", "#d29a6a", "#a7a39a", "#7d4637"]);
  planks(x, 276, w, 176, "#94b3bf", 16, true, T); fret(x + 10, 292, w - 20, 22, "#e6dcc4");
  shutters(x + 52, 326, 72, 100, "#e8ddc4", "#b9a98a", true); L(`M${x} 276V452M${x + w} 276V452`, 1.5); sh(x, 276, w, 28, 0.42);
  // balcony rail with washing
  box(x - 6, 446, w + 12, 9, "#caa679"); rect(x - 6, 446, w + 12, 9, 1.5); box(x - 6, 398, w + 12, 6, "#caa679"); rect(x - 6, 398, w + 12, 6);
  for (let q = x; q < x + w; q += 11) { box(q, 404, 4, 42, "#e2c79c"); L(`M${f(q)} 404v42M${f(q + 4)} 404v42`, 0.7); }
  for (const [q, ww, hh, c] of [[8, 34, 42, "#d8604a"], [48, 26, 34, "#f0d27a"], [118, 40, 46, "#e9eef0"]]) { const d = `M${x + q} 396h${ww}v${hh}q${-ww / 4} 6 ${-ww / 2} 0t${-ww / 2} 0Z`; fillP(d, c); fillP(`M${x + q} 420h${ww}v6h${-ww}Z`, "#7d3a34", 0.35); L(d, 1); L(`M${x + q + ww * 0.3} 402v${hh - 10}M${x + q + ww * 0.68} 404v${hh - 14}`, 0.7); }
  sh(x, 455, w, 34, 0.5);
  sign(x + 14, 470, w - 28, 38, "#d9b24e", "ร้านขายยา", "#7a2d22", 21);
  folding(x + 8, 520, 78, ST - 520, "#7898a5", T, 3);
  box(x + 86, 520, w - 94, ST - 520, "#3f4346"); // medicine cabinet in the gloom
  for (let j = 0; j < 4; j++) { box(x + 92, 532 + j * 32, w - 106, 25, "#6d5a47", 0.9); for (let i = 0; i < 8; i++) { const hh = r(12, 20); box(x + 95 + i * 8.6, 557 + j * 32 - hh, 6, hh, pick(["#cfa15a", "#8fb3a0", "#d9d2bc", "#a65a43", "#6d8fa8"])); L(`M${f(x + 95 + i * 8.6)} ${f(557 + j * 32)}v${f(-hh)}h6v${f(hh)}`, 0.7); } rect(x + 92, 532 + j * 32, w - 106, 25); }
  rect(x + 86, 520, w - 94, ST - 520, 1.5); sh(x + 86, 520, w - 94, 40, 0.4);
}
// ---- House C: the open coffee shop, centre of the picture, cream boards and big striped awning ----
{ const x = 498, w = 306, T = ["#e9d3a4", "#f3e3bf", "#d9bd8a", "#f7ecd2"];
  // stepped gable with sunburst
  const g = `M${x - 14} 232L${x + w / 2} 104L${x + w + 14} 232Z`; fillP(g, "#ecd9ae"); L(g, 1.5);
  for (let i = 1; i < 15; i++) { const a = Math.PI + (i / 15) * Math.PI; const X = x + w / 2 + Math.cos(a) * 200, Y = 232 + Math.sin(a) * 200, k = Math.min(1, 1 / (Math.abs(Math.cos(a)) * 200 / 160 + Math.abs(Math.sin(a)) * 200 / 124)); L(`M${f(x + w / 2 + Math.cos(a) * 34)} ${f(232 + Math.sin(a) * 34)}L${f(x + w / 2 + (X - x - w / 2) * k * 0.95)} ${f(232 + (Y - 232) * k * 0.95)}`, 0.7); if (i % 2) { const b = Math.PI + ((i + 1) / 15) * Math.PI, kk = (q) => Math.min(1, 1 / (Math.abs(Math.cos(q)) * 200 / 160 + Math.abs(Math.sin(q)) * 200 / 124)) * 190; fillP(`M${f(x + w / 2 + Math.cos(a) * 34)} ${f(232 + Math.sin(a) * 34)}L${f(x + w / 2 + Math.cos(a) * kk(a))} ${f(232 + Math.sin(a) * kk(a))}L${f(x + w / 2 + Math.cos(b) * kk(b))} ${f(232 + Math.sin(b) * kk(b))}L${f(x + w / 2 + Math.cos(b) * 34)} ${f(232 + Math.sin(b) * 34)}Z`, "#d98c5f", 0.6); } }
  const hub = `M${x + w / 2 - 34} 232a34 34 0 0 1 68 0Z`; fillP(hub, "#c4573f"); L(hub, 1.5);
  const barge = `M${x - 26} 236L${x + w / 2} 92L${x + w + 26} 236L${x + w + 12} 236L${x + w / 2} 108L${x - 12} 236Z`; fillP(barge, "#8f4c3c"); L(barge, 1.5);
  box(x - 6, 232, w + 12, 12, "#b0714f"); rect(x - 6, 232, w + 12, 12, 1.5);
  planks(x, 244, w, 188, "#efdcb2", 13, false, T); fret(x + 18, 258, w - 36, 24, "#cf9a66");
  for (const q of [22, 118, 214]) shutters(x + q, 298, 70, 98, "#c4573f", "#8f3429", q === 118);
  L(`M${x} 244V432M${x + w} 244V432`, 1.5); sh(x, 244, w, 26, 0.36);
  sign(x + 38, 410, w - 76, 44, "#3f6f63", "กาแฟโบราณ", "#fbe9bd", 27);
  // shop interior
  box(x + 6, 486, w - 12, ST - 486, "#4a3c38"); box(x + 14, 500, w - 28, 60, "#6a5244", 0.8);
  for (let j = 1; j < 2; j++) { L(`M${x + 20} ${530 + j * 34}h82`, 1.5); for (let i = 0; i < 6; i++) { const hh = r(13, 22), c = pick(["#d9a04e", "#b8513c", "#8fb09a", "#e8dcc0", "#5d7f8a"]); box(x + 24 + i * 13, 530 + j * 34 - hh, 10, hh, c); L(`M${f(x + 24 + i * 13)} ${530 + j * 34}v${f(-hh)}h10v${f(hh)}`, 0.7); } }
  { const cx = x + 236, cy = 560; fillP(`M${cx - 17} ${cy}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z`, "#f3ead2"); L(`M${cx - 17} ${cy}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0ZM${cx} ${cy}v-12M${cx} ${cy}l1 -9`, 1.5); } // noon
  // counter with kettles
  box(x + 14, 606, 156, ST - 606, "#b9855a"); for (let i = 1; i < 6; i++) L(`M${x + 14 + i * 26} 612V${ST}`, 0.7); rect(x + 14, 606, 156, ST - 606, 1.5); box(x + 8, 598, 168, 9, "#e3d2b4"); rect(x + 8, 598, 168, 9, 1.5);
  for (const [q, s] of [[36, 1], [74, 0.85]]) { const X = x + q, d = `M${X - 13 * s} 598L${X - 9 * s} ${598 - 30 * s}H${X + 9 * s}L${X + 13 * s} 598Z`; fillP(d, "#c3cacb"); L(d + `M${f(X + 11 * s)} ${f(598 - 16 * s)}L${f(X + 25 * s)} ${f(598 - 34 * s)}M${f(X - 10 * s)} ${f(598 - 24 * s)}Q${f(X - 24 * s)} ${f(598 - 20 * s)} ${f(X - 12 * s)} ${f(598 - 8 * s)}M${f(X - 9 * s)} ${f(598 - 30 * s)}Q${X} ${f(598 - 44 * s)} ${f(X + 9 * s)} ${f(598 - 30 * s)}`, 1); }
  for (let i = 0; i < 5; i++) { const X = x + 106 + i * 12; fillP(`M${X} 586h9l-1 12h-7Z`, i % 2 ? "#e6a55c" : "#8a4a30"); L(`M${X} 586h9l-1 12h-7Z`, 0.7); }
  // shopkeeper behind the counter
  { const X = x + 136, d1 = `M${X - 20} 598C${X - 22} 570 ${X - 12} 562 ${X} 562C${X + 12} 562 ${X + 22} 570 ${X + 20} 598Z`; fillP(d1, "#f6f0e2"); L(d1, 1); fillP(`M${X - 8} 562v-7h16v7q-8 6 -16 0Z`, "#c98f68"); const hd = `M${X - 10} 545a10 12 0 1 0 20 0a10 12 0 1 0 -20 0Z`; fillP(hd, "#d49c74"); fillP(`M${X - 11} 544q-1 -15 11 -15t11 15q-6 -7 -11 -7t-11 7Z`, "#e8e4dc"); L(hd + `M${X - 11} 544q-1 -15 11 -15t11 15q-6 -7 -11 -7t-11 7ZM${X - 4} 547h.5M${X + 4} 547h.5M${X - 3} 552q3 2 6 0`, 1); }
  // table, stool, customer reading
  const tx = x + 236; box(tx - 32, 618, 64, 7, "#f1ede2"); rect(tx - 32, 618, 64, 7, 1.5); L(`M${tx - 24} 625L${tx - 28} ${ST}M${tx + 24} 625L${tx + 28} ${ST}M${tx - 26} 648H${tx + 26}`, 2.4);
  fillP(`M${tx - 14} 604h10l-1 14h-8Z`, "#7d4630"); L(`M${tx - 14} 604h10l-1 14h-8ZM${tx - 9} 604l3 -9`, 1);
  box(x, 466, 9, ST - 466, "#c9a06c"); box(x + w - 9, 466, 9, ST - 466, "#c9a06c"); rect(x, 466, 9, ST - 466, 1.5); rect(x + w - 9, 466, 9, ST - 466, 1.5);
  sh(x + 9, 520, w - 18, 26, 0.4);
  // awning
  const n = 13, s = (w + 28) / n, x0 = x - 14;
  for (let i = 0; i < n; i++) { const a = x0 + i * s, t = (q) => x + 6 + ((q - x0) / (w + 28)) * (w - 12), d = `M${f(t(a))} 462L${f(t(a + s))} 462L${f(a + s)} 506v10q${f(-s / 2)} 13 ${f(-s)} 0v-10Z`; fillP(d, i % 2 ? "#f7efdc" : "#d2583f"); L(d, 1); L(`M${f(a)} 506h${f(s)}`, 0.7); }
  shP(`M${x0} 517H${x0 + w + 28}L${x + w - 9} 540H${x + 9}Z`, 0.45);
}
// ---- House D: low, dark, tailor, long tiled roof ----
{ const x = 804, w = 196, T = ["#7a5a4a", "#94705a", "#6b4c42", "#a98468"];
  tileRoof(x + 14, 246, w - 16, 70, "#a99a86", ["#8a7a6a", "#c4b8a2", "#7f8a70", "#b0866a"], 0);
  planks(x, 316, w, 128, "#8c6853", 14, true, T); for (const q of [16, 108]) shutters(x + q, 340, 70, 76, "#c9b27c", "#94804e", false);
  L(`M${x} 316V444M${x + w} 316V444`, 1.5); sh(x, 316, w, 28, 0.45);
  zincRoof(x + 14, 444, w - 16, 34, "#b98a68", ["#8f5240", "#d2b08a", "#9a9a94", "#c26f48"]);
  sign(x + 26, 490, w - 52, 34, "#f2e7cb", "ตัดเสื้อ", "#2f4f6b", 21);
  box(x + 8, 534, w - 16, ST - 534, "#4d433f"); 
  // cloth rolls and a dress form
  for (let i = 0; i < 7; i++) { const c = ["#c4573f", "#e0b154", "#5f8f8a", "#d98ca0", "#6a7fae", "#efe3c6", "#8aa65e"][i], X = x + 18 + i * 13; box(X, 560, 10, ST - 562, c); L(`M${X} 560h10v${ST - 562}h-10ZM${X + 3} 562v${ST - 570}`, 0.7); }
  { const X = x + 148, d = `M${X - 5} 552q-14 6 -20 14q8 12 6 26q-6 14 -8 28h54q-2 -14 -8 -28q-2 -14 6 -26q-6 -8 -20 -14Z`; fillP(d, "#d98ca0"); L(d + `M${X} 552V620M${X} 620V${ST - 4}M${X - 16} ${ST - 2}L${X} ${ST - 12}L${X + 16} ${ST - 2}`, 1.5); }
  rect(x + 8, 534, w - 16, ST - 534, 1.5); box(x, 478, 9, ST - 478, "#6b4c42"); box(x + w - 9, 478, 9, ST - 478, "#6b4c42"); rect(x, 478, 9, ST - 478); rect(x + w - 9, 478, 9, ST - 478); sh(x, 478, w, 26, 0.45); sh(x + 8, 534, w - 16, 28, 0.4);
}
// ---- House E: runs off the page, unfinished pencil at its edge ----
{ const x = 1000, w = 176, T = ["#a3a77e", "#c0c096", "#8f9670", "#d2cfa8"];
  zincRoof(x, 190, w + 12, 74, "#a9aaa4", ["#b5714e", "#8a8f90", "#cfcabb", "#c98f65"]);
  planks(x, 264, w, 184, "#b3b68c", 13, false, T); fret(x + 12, 280, w - 24, 24, "#ece1c2"); shutters(x + 50, 320, 76, 96, "#8a5a44", "#5f3a2e", true); L(`M${x} 264V448M${x + w} 264V448`, 1.5); sh(x, 264, w, 26, 0.4);
  zincRoof(x + 2, 448, w + 12, 36, "#c08a62", ["#94543c", "#dcc09a", "#8f8d88"]);
  folding(x + 9, 500, w - 18, ST - 500, "#9c8f63", T, 6); box(x, 484, w, 16, "#8a7f58"); rect(x, 484, w, 16, 1.5); sh(x, 484, w, 40, 0.48);
}
// ---- Pavement, street, things standing on it ----
box(60, ST, 1140, 13, "#d8cdb8"); L(`M52 ${ST}H1192M40 ${ST + 13}H1200`, 1.5); for (let q = 90; q < 1180; q += 46) L(`M${q} ${ST}l-3 13`, 0.7);
fillP(`M20 ${ST + 14}C300 ${ST + 10} 900 ${ST + 12} 1210 ${ST + 14}C1190 730 1120 752 900 748C700 746 420 764 160 748C60 742 24 716 20 ${ST + 14}Z`, "#e9dcc2"); fillP(`M120 712C400 700 860 716 1080 706C900 742 420 740 120 712Z`, "#d9c6a4", 0.55);
sh(70, ST + 13, 1110, 7, 0.28);
pot(112, ST, 1.05, "leaf", "#4f7f8a"); pot(146, ST, 0.8, "fern"); pot(302, ST, 1.1, "fern", "#7d6a5a"); pot(826, ST, 0.95, "leaf"); pot(990, ST, 1.15, "fern", "#4f7f8a"); pot(1022, ST, 0.8, "leaf"); pot(520, ST, 0.85, "leaf", "#6d5a4e");
// water jar with a lid
{ const X = 1130, d = `M${X - 16} ${ST - 52}H${X + 16}C${X + 32} ${ST - 40} ${X + 30} ${ST - 10} ${X + 16} ${ST}H${X - 16}C${X - 30} ${ST - 10} ${X - 32} ${ST - 40} ${X - 16} ${ST - 52}Z`; fillP(d, "#8f5a3e"); fillP(`M${X + 4} ${ST - 52}H${X + 16}C${X + 32} ${ST - 40} ${X + 30} ${ST - 10} ${X + 16} ${ST}H${X + 4}Q${X + 20} ${ST - 26} ${X + 4} ${ST - 52}Z`, "#5f382a", 0.6); L(d + `M${X - 22} ${ST - 36}H${X + 24}M${X - 20} ${ST - 52}h40M${X - 4} ${ST - 57}h8M${X - 20} ${ST - 52}q20 -10 40 0`, 1.5); }
// bicycle: wheels touch the road, frame, basket and all
{ const y = 728, R = 33, a = 366, b = 470; const c = (x, q) => `M${x - q} ${y - R}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0Z`;
  shP(`M${a - 38} ${y - 2}Q${(a + b) / 2} ${y - 8} ${b + 40} ${y - 2}Q${(a + b) / 2} ${y + 8} ${a - 38} ${y - 2}Z`, 0.42);
  L(c(a, R) + c(b, R), 2.4); L(c(a, R - 4) + c(b, R - 4), 0.7); for (const q of [a, b]) for (let i = 0; i < 12; i++) L(`M${q} ${y - R}L${f(q + Math.cos((i / 12) * TAU) * (R - 4))} ${f(y - R + Math.sin((i / 12) * TAU) * (R - 4))}`, 0.7);
  const hub = y - R, sx = a + 34, bbx = a + 46;
  wash.push(`<path d="M${bbx} ${hub + 4}L${sx} ${y - 78}M${bbx} ${hub + 4}L${b - 14} ${y - 72}M${sx + 3} ${y - 72}L${b - 15} ${y - 80}M${a} ${hub}L${bbx} ${hub + 4}M${a} ${hub}L${sx + 3} ${y - 72}M${b} ${hub}L${b - 18} ${y - 92}" stroke="#2f7f86" stroke-width="5" stroke-linecap="round" fill="none"/>`);
  L(`M${b - 18} ${y - 92}q-3 -9 -16 -8M${sx} ${y - 78}l-3 -9M${bbx - 2} ${hub + 4}l5 13h8M${bbx - 6} ${hub + 4}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z`, 2.4); L(`M${a + 1} ${hub - 5}L${bbx} ${hub - 3}M${a + 1} ${hub + 5}L${bbx} ${hub + 11}`, 0.7);
  fillP(`M${sx - 17} ${y - 91}q14 -6 30 0q-8 8 -14 7q-12 1 -16 -7Z`, "#5a3628"); L(`M${sx - 17} ${y - 91}q14 -6 30 0q-8 8 -14 7q-12 1 -16 -7Z`, 1.5);
  const bk = `M${b - 8} ${y - 94}h36l-5 28h-26Z`; fillP(bk, "#d9b06a"); L(bk + `M${b} ${y - 94}l3 28M${b + 10} ${y - 94}v28M${b + 20} ${y - 94}l-3 28M${b - 6} ${y - 84}h32M${b - 4} ${y - 75}h28`, 1); fillP(`M${b - 4} ${y - 94}q2 -14 10 -10q4 -12 12 -4q10 -4 8 14Z`, "#7fa25a"); L(`M${b - 4} ${y - 94}q2 -14 10 -10q4 -12 12 -4q10 -4 8 14`, 1);
}
// a dog flat out in its own small shadow
{ const X = 700, y = 724; shP(`M${X - 60} ${y - 2}Q${X} ${y - 12} ${X + 66} ${y - 2}Q${X} ${y + 9} ${X - 60} ${y - 2}Z`, 0.45);
  const p = (dx, dy) => `${f(X + dx)} ${f(y + dy)}`;
  const d = `M${p(-66, 0)}C${p(-74, -4)} ${p(-72, -10)} ${p(-62, -12)}C${p(-56, -14)} ${p(-54, -24)} ${p(-44, -28)}C${p(-32, -32)} ${p(-24, -28)} ${p(-18, -26)}C${p(4, -33)} ${p(28, -36)} ${p(46, -28)}C${p(62, -20)} ${p(64, -4)} ${p(54, 0)}Z`;
  fillP(d, "#c98a4e"); fillP(`M${p(-30, -8)}Q${p(6, -4)} ${p(22, -10)}Q${p(34, -2)} ${p(54, -1)}L${p(-40, 0)}Z`, "#7d4c2c", 0.5); fillP(`M${p(-42, -28)}C${p(-32, -30)} ${p(-28, -22)} ${p(-30, -10)}C${p(-38, -10)} ${p(-42, -18)} ${p(-42, -28)}Z`, "#7d4c2c", 0.75);
  L(d + `M${p(-42, -28)}C${p(-32, -30)} ${p(-28, -22)} ${p(-30, -10)}C${p(-38, -10)} ${p(-42, -18)} ${p(-42, -28)}M${p(-56, -16)}q4 3 8 0M${p(-66, -4)}q8 3 16 -1M${p(18, -2)}C${p(14, -20)} ${p(32, -26)} ${p(44, -16)}M${p(-30, -2)}L${p(-58, -1)}M${p(20, -1)}h-14M${p(56, -6)}C${p(72, -2)} ${p(80, 4)} ${p(66, 7)}`, 1.5); fillP(`M${p(-72, -9)}h5v4h-5Z`, "#3a2f2a"); }
// power pole and sagging lines tie the row together
fillP(`M806 120h11V${ST + 6}h-13Z`, "#a89c8c"); fillP(`M812 120h5V${ST + 6}h-6Z`, "#7c7268", 0.6); L(`M806 120V${ST + 6}M817 120V${ST + 6}M806 120h11`, 1.5);
fillP("M764 140h96v8h-96Z", "#8a6a52"); L("M764 140h96v8h-96ZM770 140v-9h6v9M790 140v-9h6v9M828 140v-9h6v9M848 140v-9h6v9", 1.5);
for (const [q, s] of [[773, 46], [793, 60], [831, 70], [851, 40]]) L(`M${q} 131Q${q - 420} ${131 + s * 1.9} -10 ${100 + s * 0.4}M${q} 131Q${q + 200} ${131 + s} 1210 ${86 + s * 0.4}`, 1);
for (const [q, y] of [[640, 175], [656, 172], [952, 158]]) { const d = `M${q - 7} ${y + 3}q2 -9 8 -10q5 0 5 5q-1 7 -13 5ZM${q - 7} ${y + 3}l-8 5`; void d; }

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Shophouses at Noon</title>
<defs>
  <filter id="bleed" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="6" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.011 0.016" numOctaves="4" seed="19"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 1.4 0 0 0.3" result="m"/>
    <feComposite in="d" in2="m" operator="in"/>
  </filter>
  <filter id="sky" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="4" seed="31"/><feDisplacementMap in="SourceGraphic" scale="90"/><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="pen" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>
  <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.35  0 0 0 0.26 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#fbf6ea"/>`);
// Sky wash left loose, and the crown of a rain tree behind the roofs
push(`<g filter="url(#sky)"><path d="M-40 40C200 -20 420 60 640 10C860 -30 1080 30 1260 -10V210C1060 260 940 180 760 210C560 250 300 190 120 250C40 270 -20 240 -40 220Z" fill="#a9d2de" opacity=".75"/><path d="M-40 60C160 20 300 90 470 60C420 130 220 150 -40 170Z" fill="#7fb9cf" opacity=".5"/>
<path d="M850 250C800 190 850 120 910 130C930 60 1030 50 1060 110C1130 90 1190 140 1170 200C1200 240 1160 270 1120 262H880Z" fill="#8fb077" opacity=".9"/><path d="M880 255C850 210 900 170 940 190C970 140 1040 150 1060 190C1110 180 1150 210 1130 255Z" fill="#5f8a63" opacity=".65"/><path d="M60 250C30 210 60 170 100 180C120 140 180 150 190 190L180 250Z" fill="#9dba7e" opacity=".7"/></g>`);
push(`<g filter="url(#bleed)">${wash.join("\n")}</g>`);
push(`<g fill="#4a4f7a" filter="url(#pen)">${dark.join("")}</g>`);
push(text.join(""));
push(`<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" filter="url(#pen)">${Object.entries(acc).filter((e) => e[1]).map(([w, d]) => `<path d="${d}" stroke-width="${w}" opacity="${w === "0.7" ? 0.62 : 0.9}"/>`).join("")}</g>`);
// loose spatters of the same pigments
let sp = ""; for (let i = 0; i < 34; i++) sp += `<circle cx="${f(r(30, 1170))}" cy="${f(rand() < 0.3 ? r(30, 120) : r(735, 785))}" r="${f(r(0.8, 3.2))}" fill="${pick(["#c4765a", "#6fa08c", "#a9754b", "#7fb9cf"])}" opacity="${f(r(0.3, 0.7))}"/>`;
push(sp);
push(`<rect width="${W}" height="${H}" filter="url(#paper)"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.5">thira-gallery · 105</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
