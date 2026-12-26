// 175 — After the Walk
// A pair of worn boots in thick paint. Each boot is an outline inflated into a height field, with
// creases and leather panels pressed into it; the surface is lit, then hatched by thousands of short
// strokes that follow the form. A single relief pass makes the strokes stand up like oil.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 17502;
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- Colour
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (cols) => (t) => { const k = clamp(t) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(k)); return hex(cols[i]).map((c, j) => c + (hex(cols[i + 1])[j] - c) * (k - i)); };
const css = (c) => "#" + c.map((v) => Math.round(clamp(v / 17, 0, 15)).toString(16)).join(""); // 12-bit colour: few enough values to group strokes
const LEATHER = ramp(["#1b1326", "#3a1c22", "#6b2f1c", "#a4521f", "#d0823a", "#f0b765", "#fde6b0"]);
const CAP = ramp(["#17111f", "#30191f", "#582a1e", "#8d4a24", "#c08246", "#e8bb7c", "#fff0cc"]);
const SOLE = ramp(["#120e18", "#231a22", "#43302a", "#6f5136", "#a58050", "#d8b67a"]);
const LINING = ramp(["#0d0a14", "#1a1220", "#33202a", "#5c3b34"]);
const TONGUE = ramp(["#22162a", "#4a2526", "#7d4527", "#b87b3f", "#e6b878"]);
const WALL = ramp(["#0c2c3a", "#12424c", "#1c5d62", "#2f7a78", "#549a8d"]);
const FLOOR = ramp(["#2a2f55", "#3c4c70", "#6f8d92", "#a4bda3", "#cfd9ac", "#f3ecc2"]);

// ---- Value noise
const G = Array.from({ length: 4096 }, () => rand());
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (a, b) => G[((a & 63) * 64 + (b & 63))], s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; };

// ---- Geometry helpers
function flat(d, n = 12) { // "M x y C ... L ..." to points
  const t = d.match(/[MCL]|-?[\d.]+/g), o = []; let i = 0, k = "", c = [0, 0];
  while (i < t.length) {
    if (/[MCL]/.test(t[i])) k = t[i++];
    if (k === "C") { const p = [0, 1, 2].map((j) => [+t[i + j * 2], +t[i + j * 2 + 1]]); i += 6; for (let q = 1; q <= n; q++) { const u = q / n, v = 1 - u; o.push([0, 1].map((a) => v ** 3 * c[a] + 3 * v * v * u * p[0][a] + 3 * v * u * u * p[1][a] + u ** 3 * p[2][a])); } c = p[2]; }
    else { c = [+t[i], +t[i + 1]]; i += 2; o.push(c); }
  }
  return o;
}
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const distTo = (P, x, y, closed = true) => { let m = 1e9; for (let i = closed ? 0 : 1; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); const q = (a[0] + dx * t - x) ** 2 + (a[1] + dy * t - y) ** 2; if (q < m) m = q; } return Math.sqrt(m); };

// ---- The boot, toe to the left, ground at y = 0
const BOOT = {
  upper: "M4 -36C-14 -92 18 -138 84 -144C126 -148 156 -154 182 -180C208 -208 216 -252 214 -300C212 -352 202 -396 192 -436C240 -452 330 -462 396 -446C406 -396 394 -336 392 -286C391 -230 420 -180 426 -122C429 -88 428 -60 422 -36",
  sole: "M-10 -42L430 -42C438 -34 438 -10 434 0L316 0C312 -8 306 -15 294 -16L262 -15C240 -4 214 0 190 0L66 0C36 0 8 -8 -4 -22C-10 -28 -12 -36 -10 -42",
  cap: "M4 -36C-14 -92 18 -138 84 -144L104 -146C130 -118 138 -74 130 -36",
  quarter: "M178 -36C170 -84 168 -130 184 -182C208 -208 216 -252 214 -300C212 -352 202 -396 192 -436C240 -452 330 -462 396 -446C406 -396 394 -336 392 -286C391 -230 420 -180 426 -122C429 -88 428 -60 422 -36",
  facing: "M166 -166C172 -172 178 -176 182 -180C208 -208 216 -252 214 -300C212 -352 202 -396 192 -436L236 -446C246 -400 256 -350 256 -300C256 -240 244 -190 214 -150",
  counter: "M322 -36C318 -84 338 -130 402 -166C416 -150 424 -140 426 -122C429 -88 428 -60 422 -36",
  collar: "M192 -436C240 -452 330 -462 396 -446C400 -430 401 -416 400 -404C340 -420 256 -412 199 -400",
  tongue: "M196 -420C178 -456 160 -486 166 -506C186 -522 226 -520 246 -506C252 -480 262 -462 268 -440",
  mouth: "M192 -436C230 -474 356 -484 396 -446C340 -432 250 -424 192 -436",
};
const CREASE = [["M128 -140C146 -112 150 -92 146 -66", 10, 9], ["M146 -150C168 -122 172 -96 168 -60", 11, 10], ["M112 -146C124 -126 128 -112 126 -96", 6, 6], ["M170 -168C192 -140 198 -112 194 -76", 8, 8], ["M262 -214C300 -198 346 -204 390 -230", 12, 12], ["M258 -262C300 -240 350 -246 392 -276", 11, 12], ["M268 -330C310 -318 350 -322 388 -342", 7, 11], ["M240 -170C262 -150 300 -146 330 -152", 8, 11]];
const EYES = [[190, -170], [212, -204], [225, -242], [230, -282], [228, -322], [222, -362], [214, -402]];

const LIGHT = (() => { const l = [-0.62, -0.56, 0.55], n = Math.hypot(...l); return l.map((v) => v / n); })();
const STEP = 2, GW = W / STEP + 1, GH = H / STEP + 1;

function build(T, seed) {
  const P = Object.fromEntries(Object.entries(BOOT).map(([k, d]) => [k, flat(d).map(T)]));
  const cr = CREASE.map(([d, w, a]) => [flat(d).map(T), w, a]);
  const hgt = new Float32Array(GW * GH), id = new Uint8Array(GW * GH);
  const infl = (d, R) => { const t = clamp(d / R); return Math.sqrt(1 - (1 - t) ** 2); };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = i * STEP, y = j * STEP, q = j * GW + i;
    if (inside(P.tongue, x, y)) { id[q] = 5; hgt[q] = 30 * infl(distTo(P.tongue, x, y), 30) - 6 * Math.exp(-(((x - T([214, 0])[0]) / 7) ** 2)); }
    if (inside(P.mouth, x, y)) { id[q] = 4; hgt[q] = -40 * infl(distTo(P.mouth, x, y), 60); }
    if (inside(P.upper, x, y)) {
      let h = 104 * infl(distTo(P.upper, x, y), 112), k = 1;
      for (const [nm, up, ed] of [["quarter", 5, 7], ["facing", 4, 6], ["counter", 5, 7], ["cap", 5, 8], ["collar", 11, 17]]) if (inside(P[nm], x, y)) { h += up * infl(distTo(P[nm], x, y), ed); if (nm === "cap") k = 2; }
      for (const [c, w, a] of cr) { const d = distTo(c, x, y, false); if (d < w * 3) h -= a * Math.exp(-((d / w) ** 2)) - a * 0.45 * Math.exp(-(((d - w * 1.7) / w) ** 2)); }
      h += 5 * vn(x / 34 + seed, y / 34) + 2.2 * vn(x / 11, y / 11 + seed);
      hgt[q] = h; id[q] = k;
    }
    if (inside(P.sole, x, y)) { id[q] = 3; hgt[q] = 16 * infl(distTo(P.sole, x, y), 11); }
  }
  return { P, hgt, id, T };
}
const shade = (B, x, y) => {
  const i = clamp(Math.round(x / STEP), 1, GW - 2), j = clamp(Math.round(y / STEP), 1, GH - 2), q = j * GW + i;
  const gx = (B.hgt[q + 1] - B.hgt[q - 1]) / (2 * STEP), gy = (B.hgt[q + GW] - B.hgt[q - GW]) / (2 * STEP);
  const n = Math.hypot(gx, gy, 1), d = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / n;
  const bounce = clamp((-gx * 0.75 - gy * -0.5) / n) ** 2; // cool light coming back off the floor
  return { gx, gy, d, bounce, id: B.id[q] };
};

const mirror = (sx, sc, ox, oy, rot = 0) => ([x, y]) => { const a = x - 210, c = Math.cos(rot), s = Math.sin(rot); return [ox + sx * sc * (a * c - y * s), oy + sc * (a * s + y * c)]; };
const A = build(mirror(1, 1.13, 430, 716), 3), Bk = build(mirror(-1, 1.06, 836, 634), 11);

// Shadow: every outline point at height h slides right and slightly back along the floor
const cast = (B, gy, sx, sy) => ["upper", "sole", "tongue"].map((k) => B.P[k].map(([x, y]) => [x + (gy - y) * sx, gy - 6 - (gy - y) * sy]));
const shA = cast(A, 712, 0.8, 0.36), shB = cast(Bk, 630, 0.8, 0.36);
const HZ = 306;

// ---- Strokes. Passes run from wide to fine; inside a pass strokes of one colour share a path.
const out = [];
const passes = [];
function pass(w) { const m = new Map(); passes.push({ w, m }); return (x, y, a, len, col, bend = 0) => { const k = css(col), dx = Math.cos(a) * len, dy = Math.sin(a) * len; const d = `M${Math.round(x - dx / 2)} ${Math.round(y - dy / 2)}q${Math.round(dx / 2 - dy * bend)} ${Math.round(dy / 2 + dx * bend)} ${Math.round(dx)} ${Math.round(dy)}`; m.set(k, (m.get(k) || "") + d); }; }
const jit = (c, a) => { const q = r(-a, a), w = r(-a, a) * 0.5; return [c[0] + q + w, c[1] + q, c[2] + q - w]; };

function ground(x, y) {
  if (y < HZ) { // wall: light falls in from the left
    const t = 0.62 - x / 2300 - (HZ - y) / 1500 + (vn(x / 90, y / 60) - 0.5) * 0.42;
    return [WALL(t), -0.62 + (vn(x / 150 + 9, y / 150) - 0.5) * 1.5];
  }
  const depth = (y - HZ) / (H - HZ);
  let t = 0.6 + 0.32 * Math.exp(-(((x - 210) / 420) ** 2) - ((depth - 0.62) / 0.6) ** 2) - 0.12 * (1 - depth) + (vn(x / 120, y / 26) - 0.5) * 0.26;
  if ([...shA, ...shB].some((P) => inside(P, x, y))) t = 0.13 + (vn(x / 60, y / 20) - 0.5) * 0.2;
  return [FLOOR(t), depth < 0.02 ? 0 : Math.atan2(y - HZ + 210, x - 520) + (vn(x / 70, y / 40) - 0.5) * 0.5];
}
let put = pass(21);
for (let i = 0; i < 1500; i++) { const x = r(-20, W + 20), y = r(-20, H + 26), [c, a] = ground(x, y); put(x, y, a, r(30, 64), jit(c, 9), r(-0.12, 0.12)); }
put = pass(10);
for (let i = 0; i < 2500; i++) { const x = r(-20, W + 20), y = r(-20, H + 26), [c, a] = ground(x, y); put(x, y, a + r(-0.2, 0.2), r(16, 40), jit(c, 17), r(-0.12, 0.12)); }
put = pass(5);
for (let k = -7; k < 9; k++) for (let y = HZ + 6; y < H + 20; y += r(16, 34)) { // gaps between the boards, all running to one point
  const u = (k + 0.4) / 4.6, x = 520 + u * (y - HZ + 210); if (x < -10 || x > W + 10 || rand() < 0.15) continue;
  const [c] = ground(x, y); put(x, y, Math.atan2(1, u), r(22, 38), c.map((v, q) => v * 0.6 + [60, 76, 104][q] * 0.3)); }
for (let i = 0; i < 900; i++) { const x = r(-10, W + 10), y = r(HZ - 200, H + 10), [c, a] = ground(x, y); put(x, y, a + r(-0.2, 0.2), r(10, 26), jit(c, 26)); }

const RAMP = [null, LEATHER, CAP, SOLE, LINING, TONGUE];
function paint(B, dim) {
  const xs = B.P.upper.concat(B.P.sole, B.P.tongue), x0 = Math.min(...xs.map((p) => p[0])), x1 = Math.max(...xs.map((p) => p[0])), y0 = Math.min(...xs.map((p) => p[1])), y1 = Math.max(...xs.map((p) => p[1]));
  const col = (s, x, y) => {
    let t = clamp(0.12 + 0.86 * Math.max(0, s.d) ** 1.25 + (vn(x / 16, y / 16) - 0.5) * 0.12) * dim;
    if (s.id === 4) t = 0.2 + s.d * 0.3;
    if (s.id === 3) t *= 0.86;
    const c = RAMP[s.id](t), b = s.id === 4 ? 0 : s.bounce * 0.55 * (1 - t);
    return [c[0] + (70 - c[0]) * b, c[1] + (120 - c[1]) * b, c[2] + (150 - c[2]) * b];
  };
  for (const [w, n, lo, hi, j] of [[15, 1000, 18, 34, 4], [8, 2600, 12, 26, 10], [4, 3400, 7, 18, 15]]) {
    const put = pass(w);
    for (let i = 0; i < n; i++) {
      const x = r(x0, x1), y = r(y0, y1), s = shade(B, x, y);
      if (!s.id) continue;
      const g = Math.hypot(s.gx, s.gy);
      let a = g > 0.12 ? Math.atan2(s.gx, -s.gy) : -0.5; // along the contour
      if (s.id === 3) a = 0;
      a += r(-0.28, 0.28);
      const len = r(lo, hi) * (w === 15 ? 0.8 : 1);
      // keep wide strokes from spilling over the outline
      const ex = Math.cos(a) * len * 0.5, ey = Math.sin(a) * len * 0.5;
      if (w > 4 && (!shade(B, x + ex, y + ey).id || !shade(B, x - ex, y - ey).id)) continue;
      if (w === 4 && s.d < 0.2 && rand() < 0.4) continue;
      put(x, y, a, len, jit(col(s, x, y), j), r(-0.1, 0.1));
    }
  }
}
const flush = () => { let s = ""; for (const { w, m } of passes) { s += `<g stroke-width="${w}">`; for (const [k, d] of m) s += `<path stroke="${k}" d="${d}"/>`; s += "</g>"; } passes.length = 0; return s; };
const pl = (P) => "M" + P.map((p) => p.map(f).join(" ")).join("L");
const under = (B) => `<path d="${pl(B.P.tongue)}z" fill="#4a2526" stroke="none"/><path d="${pl(B.P.mouth)}z" fill="#150e1a" stroke="none"/><path d="${pl(B.P.upper)}z" fill="#4c231c" stroke="none"/><path d="${pl(B.P.sole)}z" fill="#241a20" stroke="none"/>`;

// Seams, welt stitches, eyelets and laces, laid on after the body
function details(B, lite) {
  const T = B.T, tr = (d) => pl(flat(d).map(T)), sx = Math.sign(T([1, 0])[0] - T([0, 0])[0]);
  let s = "";
  const seam = (d, off = 5) => { s += `<path d="${tr(d)}" stroke="#1d1220" stroke-width="3.4" opacity=".8"/><path d="${tr(d)}" transform="translate(${off * sx} 1)" stroke="#e8b56c" stroke-width="2" stroke-dasharray="6 6" opacity="${lite}"/>`; };
  seam("M104 -146C130 -118 138 -74 130 -40", -9); seam("M178 -40C170 -84 168 -130 184 -176"); seam("M214 -150C244 -190 256 -240 256 -300C256 -350 246 -396 237 -416", 6); seam("M322 -40C318 -84 338 -130 402 -166", 7); seam("M200 -399C256 -411 340 -419 399 -403", 0);
  // welt: a lit ledge with stitches, and lugs under the sole
  s += `<path d="${tr("M-8 -39L428 -39")}" stroke="#c99a5c" stroke-width="6"/><path d="${tr("M-4 -40L426 -40")}" stroke="#4a2c20" stroke-width="2.4" stroke-dasharray="8 6"/><path d="${tr("M2 -29L430 -29")}" stroke="#120e18" stroke-width="3"/>`;
  for (let x = 24; x < 190; x += 21) s += `<path d="${tr(`M${x} -9L${x + 4} 1`)}" stroke="#0c0911" stroke-width="7"/>`;
  for (let x = 332; x < 430; x += 21) s += `<path d="${tr(`M${x} -9L${x} 1`)}" stroke="#0c0911" stroke-width="7"/>`;
  // pull loop
  s += `<path d="${tr("M382 -436C392 -486 414 -482 404 -416")}" stroke="#2a1822" stroke-width="13"/><path d="${tr("M382 -436C392 -486 414 -482 404 -416")}" stroke="#a86a36" stroke-width="7"/>`;
  return s;
}
function lace(d, w = 9) { // cord: dark edge, body, broken highlight
  return `<path d="${d}" stroke="#4a0d1c" stroke-width="${w + 4}"/><path d="${d}" stroke="#c22a24" stroke-width="${w}"/><path d="${d}" stroke="#f0653a" stroke-width="${f(w * 0.42)}" stroke-dasharray="7 5" transform="translate(-1.6 -1.8)"/><path d="${d}" stroke="#ffc08a" stroke-width="${f(w * 0.2)}" stroke-dasharray="3 16" transform="translate(-2.2 -2.6)"/>`;
}
function lacing(B, upTo) {
  const T = B.T; let s = "";
  EYES.forEach(([x, y], i) => {
    const e = T([x + 12, y]), front = flat(BOOT.upper).filter((p) => p[0] < 217 && p[1] < y - 6 && p[1] > y - 30 && p[0] > 160);
    s += `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="8" fill="#e7c074" stroke="#3a1c22" stroke-width="2.4"/><circle cx="${f(e[0])}" cy="${f(e[1])}" r="3.6" fill="#150e1a" stroke="none"/>`;
    if (i < upTo) { const q = front.length ? front[Math.floor(front.length / 2)] : [x - 12, y - 16]; s += lace(pl([T([x + 12, y]), T([x + 2 + (q[0] - x) * 0.4, y - 10]), T([q[0] - 3, y - 19])]), 8); }
  });
  return s;
}
const open = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`;
out.push(open + flush() + "</g>");
out.push(open + under(Bk)); paint(Bk, 0.86); out.push(flush() + details(Bk, 0.6) + lacing(Bk, 5));
{ // the far boot's lace has come out of its top holes and hangs down the side
  const t = Bk.T, p = (x, y) => t([x, y]).map(f).join(" ");
  out.push(lace(`M${p(234, -362)}C${p(276, -350)} ${p(286, -300)} ${p(272, -236)}C${p(262, -190)} ${p(296, -160)} ${p(288, -112)}`, 8) + "</g>");
}
out.push(open + under(A)); paint(A, 1); out.push(flush() + details(A, 0.85) + lacing(A, 7));
{
  const t = A.T, p = (x, y) => t([x, y]).map(f).join(" ");
  const fl = `M${p(226, -402)}C${p(150, -470)} ${p(120, -380)} ${p(132, -300)}C${p(142, -230)} ${p(60, -210)} ${p(-14, -120)}C${p(-70, -50)} ${p(-20, 34)} ${p(-104, 40)}C${p(-170, 42)} ${p(-176, -20)} ${p(-116, -14)}C${p(-60, -8)} ${p(-90, 62)} ${p(-150, 58)}`;
  const gr = `M${p(-34, -4)}C${p(-28, 30)} ${p(-50, 46)} ${p(-94, 48)}C${p(-160, 50)} ${p(-166, -12)} ${p(-106, -6)}C${p(-50, 0)} ${p(-80, 70)} ${p(-140, 66)}`;
  out.push(`<path d="${gr}" stroke="#2a2f55" stroke-width="11" opacity=".75" transform="translate(9 3)"/>`);
  out.push(lace(fl, 9));
  const e = t([-150, 58]); out.push(`<path d="M${f(e[0])} ${f(e[1])}l-22 -4" stroke="#1b1326" stroke-width="9"/><path d="M${f(e[0])} ${f(e[1] - 1)}l-20 -4" stroke="#e7c074" stroke-width="5"/>`);
  out.push(lace(`M${p(226, -402)}C${p(290, -400)} ${p(306, -340)} ${p(292, -290)}C${p(284, -262)} ${p(300, -240)} ${p(312, -232)}`, 9));
}
out.push("</g>");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>After the Walk</title>
<defs><filter id="oil" x="-.05" y="-.05" width="1.1" height="1.1" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".05 .06" numOctaves="2" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="p"/>
<feColorMatrix in="p" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .45 .7 .35 0 0" result="b"/>
<feDiffuseLighting in="b" surfaceScale="3.2" diffuseConstant="1.05" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="56"/></feDiffuseLighting>
<feComposite in="p" in2="l" operator="arithmetic" k1="1.12" k2=".04" k3="0" k4="0"/></filter></defs>
<g filter="url(#oil)"><path d="M-60 -60H1260V860H-60z" fill="#1c5d62"/><path d="M-60 ${HZ}H1260V860H-60z" fill="#a4bda3"/>
${out.join("\n")}</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#1b1326" opacity="0.55">thira-gallery · 175</text>
</svg>`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
