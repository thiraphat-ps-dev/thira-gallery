// 124 — The Long Reading Room
// An invented library drawn as an etching. The hall is a small 3D model: a ray caster works out sun,
// shade and visibility, then lines that follow the walls, vault and floor are bitten only where it is dark.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12411;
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hash = (a, b, c = 0) => { let t = Math.imul(a * 374761 + b * 668265 + c * 94261 + 12411, 1274126177); t ^= t >>> 15; t = Math.imul(t, 2246822519); return ((t ^ (t >>> 13)) >>> 0) / 4294967296; };

// Plate and camera
const X0 = 46, Y0 = 40, X1 = 1154, Y1 = 752;
const F = 640, CX = 548, CY = 548, EYE = 2.1, EX = -0.7;
const proj = (x, y, z) => [CX + (F * (x - EX)) / z, CY - (F * (y - EYE)) / z];

// Hall: half width 6, walls to 13, barrel vault above, end wall far away
const HW = 6, WH = 13, ZE = 62, BAY = 6, Z0 = 4;
const boxes = []; // x0 y0 z0 x1 y1 z1 kind
for (let z = Z0; z < ZE + 1; z += BAY) for (const s of [-1, 1]) {
  boxes.push([s < 0 ? -HW : HW - 0.75, 0, z - 0.5, s < 0 ? -HW + 0.75 : HW, WH, z + 0.5, "pil"]);
  boxes.push([s < 0 ? -HW : HW - 1, 0, z - 0.7, s < 0 ? -HW + 1 : HW, 0.7, z + 0.7, "pil"]);
  boxes.push([s < 0 ? -HW : HW - 1.05, WH - 0.7, z - 0.75, s < 0 ? -HW + 1.05 : HW, WH, z + 0.75, "pil"]);
}
for (const s of [-1, 1]) {
  boxes.push([s < 0 ? -HW : HW - 1.7, 5.7, 1, s < 0 ? -HW + 1.7 : HW, 6.15, ZE, "slab"]);
  boxes.push([s < 0 ? -HW : HW - 0.6, WH, 1, s < 0 ? -HW + 0.6 : HW, WH + 0.35, ZE, "slab"]);
}
const tables = [];
for (let k = 0; k < 6; k++) {
  const z = 13 + k * 8, x = 1.1;
  tables.push([x, z]);
  boxes.push([x, 0.86, z, x + 2.3, 1, z + 5, "obj"], [x + 0.2, 0, z + 0.3, x + 0.36, 0.86, z + 0.46, "obj"], [x + 1.94, 0, z + 0.3, x + 2.1, 0.86, z + 0.46, "obj"], [x + 0.2, 0, z + 4.54, x + 0.36, 0.86, z + 4.7, "obj"], [x + 1.94, 0, z + 4.54, x + 2.1, 0.86, z + 4.7, "obj"]);
  boxes.push([x + 0.3, 1, z + 1.2, x + 0.75, 1.12, z + 1.8, "obj"], [x + 1.4, 1, z + 0.7, x + 1.9, 1.2, z + 1.3, "obj"]);
}
const GL = [-3.75, 1.62, 9.2, 1.02]; // the great globe
const RIB = 0.55, RR = HW - 0.45;

// Sun through tall windows in the upper right wall
const SUN = (() => { const v = [0.72, 0.6, 0.34]; const l = Math.hypot(...v); return v.map((c) => c / l); })();
const inWindow = (y, z) => { const k = Math.floor((z - Z0) / BAY), u = z - (Z0 + BAY * (k + 0.5)); if (k % 2 !== 0 || Math.abs(u) > 1.5) return false; return y > 6.9 && y < 10.6 + Math.sqrt(Math.max(0, 2.25 - u * u)); };
const sunlit = (p) => { const t = (HW - p[0]) / SUN[0]; return t > 0.05 && inWindow(p[1] + SUN[1] * t, p[2] + SUN[2] * t); };

function trace(o, d, shadow) {
  let best = 1e9, h = null;
  const put = (t, n, kind, q) => { if (t > 1e-3 && t < best) { best = t; h = { t, n, kind, q }; } };
  if (d[1] < 0) put(-o[1] / d[1], [0, 1, 0], "floor");
  if (d[2] > 0) put((ZE - o[2]) / d[2], [0, 0, -1], "end");
  for (const s of [-1, 1]) if (d[0] * s > 0) { const t = (s * HW - o[0]) / d[0]; if (o[1] + d[1] * t <= WH) put(t, [-s, 0, 0], "case"); }
  if (!shadow) {
    const a = d[0] * d[0] + d[1] * d[1], oy = o[1] - WH, b = o[0] * d[0] + oy * d[1];
    for (const [R, kind] of [[HW, "vault"], [RR, "rib"]]) {
      const D = b * b - a * (o[0] * o[0] + oy * oy - R * R); if (D < 0) continue;
      const t = (-b + Math.sqrt(D)) / a, y = oy + d[1] * t, z = o[2] + d[2] * t; if (y < 0) continue;
      if (kind === "rib") { const u = ((z - Z0) % BAY + BAY) % BAY; if (u > RIB && u < BAY - RIB) continue; }
      put(t, [-(o[0] + d[0] * t) / R, -y / R, 0], kind);
    }
  }
  for (const q of boxes) {
    let t0 = 1e-3, t1 = best, ax = -1;
    for (let k = 0; k < 3; k++) { let a = (q[k] - o[k]) / d[k], c = (q[k + 3] - o[k]) / d[k]; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; ax = k; } if (c < t1) t1 = c; if (t0 > t1) { ax = -1; break; } }
    if (ax >= 0) { const n = [0, 0, 0]; n[ax] = d[ax] > 0 ? -1 : 1; put(t0, n, q[6], q); }
  }
  { const p = [o[0] - GL[0], o[1] - GL[1], o[2] - GL[2]], b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], c = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - GL[3] ** 2, a = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, D = b * b - a * c;
    if (D > 0) { const t = (-b - Math.sqrt(D)) / a; put(t, [0, 1, 2].map((k) => (p[k] + d[k] * t) / GL[3]), "globe"); } }
  return h;
}

// Books: brightness of the case at a point, shelf by shelf
function bookTone(side, y, z) {
  const k = Math.floor((z - Z0) / BAY), u = (z - Z0) - k * BAY - 0.5; // 0..5 between pilasters
  if (u < 0.12 || u > 4.88) return 0.9;
  if (Math.abs(u - 2.5) < 0.08) return 0.95;
  const low = y < 5.7, yy = low ? y - 0.35 : y - 6.4, sh = 0.72, row = Math.floor(yy / sh), v = yy / sh - row;
  if (yy < 0) return 0.7;
  if (v > 0.9) return 1.15; // shelf edge
  const id = Math.floor(u / 0.17), hgt = 0.6 + 0.24 * hash(id >> 1, row, k * 2 + side), lean = hash(id >> 2, row, k + 9);
  if (v > hgt || lean < 0.05) return 0.06; // the dark over the books
  if (v > hgt * 0.7 && v < hgt * 0.78) return 1.05; // label band
  return 0.42 + 0.62 * hash(id, row, k * 5 + side);
}

const tone = new Float32Array(W * H).fill(2), depth = new Float32Array(W * H), kindOf = new Array(W * H);
for (let j = Y0; j < Y1; j++) for (let i = X0; i < X1; i++) {
  const o = [EX, EYE, 0], d = [(i + 0.5 - CX) / F, (CY - j - 0.5) / F, 1].map((c) => c || 1e-6);
  const h = trace(o, d), p = [EX + d[0] * h.t, EYE + d[1] * h.t, h.t], n = h.n, z = p[2], a = j * W + i;
  // light from the great end window, plus a little bounce
  const L = [0 - p[0], 9 - p[1], ZE - z], l = Math.hypot(...L), nl = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l);
  let e = 0.13 + 1.15 * nl * (0.3 + 0.7 * (z / ZE)) + 0.05 * Math.max(0, n[1]) + 0.32 * (z / ZE) ** 1.6;
  if (h.kind === "pil" && n[2] < 0) e = 0.1 + 0.4 * (z / ZE);
  if (h.kind === "slab" && n[1] < 0) e *= 0.35;
  if (h.kind === "case") {
    const s = n[0] > 0 ? 0 : 1;
    if (s && inWindow(p[1], z)) { const u = (z - Z0) % BAY - 3; e = Math.abs(u) < 0.07 || Math.abs((p[1] - 6.9) % 1.25) < 0.06 ? 0.3 : 2; }
    else { e = (e + 0.16) * bookTone(s, p[1], z); if (p[1] > 4.2 && p[1] < 5.7) e *= 0.45; }
  }
  if (h.kind === "floor") { const c = (Math.floor(p[0] / 1.5 + 50) + Math.floor(z / 1.5)) % 2; e = (0.2 + 0.75 * (z / ZE) + 0.22 * Math.exp(-(((p[0]) / 2) ** 2))) * (c ? 1.25 : 0.62); for (const [x, tz] of tables) if (p[0] > x - 0.3 && p[0] < x + 2.2 && z > tz && z < tz + 5) e *= 0.35; if (Math.hypot(p[0] - GL[0], z - GL[2]) < 0.95) e *= 0.35; }
  if (h.kind === "vault") { const g = ((Math.atan2(p[1] - WH, p[0]) / Math.PI) * 12 + 0.5) % 1, u = ((z - Z0) % BAY + BAY) % BAY, w = (u / 1.5) % 1; if (g > 0.14 && g < 0.86 && w > 0.12 && w < 0.88) e *= g < 0.3 || w > 0.74 ? 0.22 : 0.5; else e *= 0.95; }
  if (h.kind === "rib") e = e * 1.05 + 0.06;
  if (h.kind === "end") { const x = p[0], y = p[1]; const inn = Math.abs(x) < 3.4 && y > 3.6 && y < 13 + Math.sqrt(Math.max(0, 3.4 ** 2 - x * x)); e = inn ? 2 : 0.34; }
  if (h.kind === "globe") { e = 0.12 + 0.85 * Math.max(0, n[0] * 0.55 + n[1] * 0.62 - n[2] * 0.25) + 0.18 * Math.max(0, n[2] * -1); const la = Math.asin(clamp(n[1], -1, 1)), lo = Math.atan2(n[0], -n[2]); if (Math.sin(lo * 2.3 + 1) + Math.sin(la * 4 + lo * 1.7) + 0.5 * Math.sin(lo * 7 + la * 5) > 0.55) e *= 0.5; }
  // direct sun
  if (h.kind !== "vault" && h.kind !== "end" && h.kind !== "rib" && !(h.kind === "case" && n[0] < 0)) {
    const s = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
    if (s > 0 && sunlit(p) && !(h.kind === "floor" && p[0] < 3.4 && tables.some(([x, tz]) => { const q = 0.93 / SUN[1]; const sx = p[0] + SUN[0] * q, sz = z + SUN[2] * q; return sx > x && sx < x + 2.3 && sz > tz && sz < tz + 5; }))) e = e * 1.1 + (h.kind === "case" ? 0.55 : 0.85) * (0.4 + s);
  }
  // dust in the sunbeams
  let b = 0; const M = 40, far = Math.min(h.t, 46);
  for (let k = 0; k < M; k++) { const t = (far * (k + hash(i, j, 3) * 0.9)) / M; if (sunlit([EX + d[0] * t, EYE + d[1] * t, t])) b += far / M; }
  e = e * (h.kind === "vault" ? 0.46 : h.kind === "rib" ? 0.62 : h.kind === "end" ? 1 : 0.72) + (1 - Math.exp(-b * 0.12)) * (h.kind === "vault" ? 0.2 : 0.66);
  tone[a] = e; depth[a] = h.t; kindOf[a] = h.kind;
}
const at = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < X0 || j < Y0 || i >= X1 || j >= Y1 ? -1 : j * W + i; };

// Line groups by weight; coordinates are tenths of a pixel, relative
const ink = { a: "", b: "", c: "" };
const last = { a: [0, 0], b: [0, 0], c: [0, 0] };
function stroke(pts, g) {
  let s = ""; let [px, py] = last[g];
  pts.forEach((p, k) => { const x = Math.round(p[0] * 10), y = Math.round(p[1] * 10), dx = x - px, dy = y - py; if (k && !dx && !dy) return; s += k === 0 ? `m${dx} ${dy}` : dx === 0 ? `v${dy}` : dy === 0 ? `h${dx}` : `l${dx} ${dy}`; px = x; py = y; });
  last[g] = [px, py]; ink[g] += s.replace(/ -/g, "-");
}
// Walk along a curve and lay ink wherever `test` allows; break into runs of one weight
function bite(curve, n, test, keep = 1) {
  let run = null, g = null, prev = null;
  const flush = () => { if (run && Math.hypot(run[0][0] - prev[0], run[0][1] - prev[1]) > 2) { const q = run.filter((_, i) => i % keep === 0); q.push(prev); stroke(q.length < 2 ? [run[0], prev] : q, g); } run = null; };
  for (let i = 0; i <= n; i++) {
    const p = curve(i / n), w = p && test(p);
    if (!w) { flush(); prev = p; continue; }
    if (w !== g && run) { const q = p; prev = q; flush(); run = [q]; g = w; prev = q; continue; }
    if (!run) { run = [p]; g = w; } else run.push(p);
    prev = p;
  }
  flush();
}
const weight = (t) => (t < 0.2 ? "c" : t < 0.42 ? "b" : "a");
const near = (a, z, tol = 0.035) => Math.abs(depth[a] - z) < z * tol + 0.05;

// 1. Verticals on the walls, rings on the vault: evenly spaced on the plate, constant depth in the hall
for (const s of [-1, 1]) {
  let k = 0;
  for (let q = 58; q < 700; q += q < 160 ? 2.2 : 2.7) {
    k++; const x = CX + s * q, zw = (F * (s * HW - EX)) / (s * q); if (zw > ZE) continue;
    if (x < X0 || x > X1) continue;
    const jit = (rand() - 0.5) * 0.5, lim = [0.95, 0.5, 0.72, 0.36][k % 4];
    bite((t) => [x + jit, Y0 + (Y1 - Y0) * t], 330, (p) => { const a = at(...p); if (a < 0) return 0; const kd = kindOf[a]; if (kd !== "case" && kd !== "pil" && kd !== "slab") return 0; return tone[a] < lim ? weight(tone[a]) : 0; }, 1e9);
  }
}
{
  let k = 0;
  for (let q = 52; q < 1500; q += 3) {
    k++; const z = (F * HW) / q; if (z > ZE) continue; const lim = [0.72, 0.3, 0.5, 0.2][k % 4];
    for (const R of [HW, RR]) bite((t) => { const a = Math.PI * (1 - t); return proj(R * Math.cos(a), WH + R * Math.sin(a), z); }, Math.round(clamp(q / 3.2, 40, 330)), (p) => { const a = at(...p); return a >= 0 && kindOf[a] === (R === HW ? "vault" : "rib") && near(a, z) && tone[a] < lim ? weight(tone[a] + 0.12) : 0; }, 5);
  }
}
// 2. Long lines running to the vanishing point on vault and floor
for (let k = 0; k < 120; k++) {
  const a = (Math.PI * (k + 0.5)) / 120, far = [60, 17, 28, 17][k % 4];
  bite((t) => { const z = 8 * (far / 8) ** t; return proj(HW * Math.cos(a), WH + HW * Math.sin(a), z); }, 200, (p) => { const q = at(...p); return q >= 0 && kindOf[q] === "vault" && tone[q] < 0.33 ? weight(tone[q] + 0.14) : 0; }, 1e9);
}
for (let q = 21; q < 220; q += 2.7) {
  const y = CY + q; const k = Math.round(q / 2.7), lim = [0.8, 0.42, 0.62, 0.3][k % 4];
  bite((t) => [X0 + (X1 - X0) * t, y + Math.sin(t * 30 + k) * 0.25], 420, (p) => { const a = at(...p); return a >= 0 && kindOf[a] === "floor" && tone[a] < lim ? weight(tone[a] + 0.06) : 0; }, 1e9);
}
// 3. Diagonals: objects and end wall, then a second bite across everything really dark
for (let k = 0; k < 760; k++) {
  const c = k * 2.7 - 720;
  bite((t) => [X0 + c + 760 * t * 0.94, Y1 - 760 * t], 360, (p) => {
    const a = at(...p); if (a < 0) return 0; const t = tone[a], kd = kindOf[a];
    if (kd === "obj" || kd === "globe" || kd === "end") return t < [0.85, 0.42, 0.62, 0.3][k % 4] ? weight(t + 0.05) : 0;
    return k % 2 === 0 && t < 0.115 ? "b" : 0;
  }, 1e9);
  if (k % 2) bite((t) => [X1 - c - 760 * t * 0.5, Y1 - 760 * t], 360, (p) => { const a = at(...p); return a >= 0 && (kindOf[a] === "obj" || kindOf[a] === "globe") && tone[a] < 0.24 ? "b" : 0; }, 1e9);
}
// 4. Clean edges of everything built
const edge = (p, q, g, tol = 0.02) => { const n = 70; bite((t) => { const w = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t); if (w[2] < 0.8) return [-99, -99]; const s = proj(...w); s.z = w[2]; return s; }, n, (s) => { let ok = 0; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = at(s[0] + i, s[1] + j); if (a >= 0 && depth[a] > s.z * (1 - tol) - 0.05) ok = 1; } return ok && at(...s) >= 0 ? g : 0; }, 1e9); };
for (const b of boxes) {
  if (b[2] > 50) continue;
  const g = b[2] < 24 ? "b" : "a", [a0, b0, c0, a1, b1, c1, kd] = b;
  for (const x of [a0, a1]) for (const y of [b0, b1]) edge([x, y, Math.max(c0, 1)], [x, y, c1], g);
  if (kd !== "slab") for (const z of [c0, c1]) { for (const x of [a0, a1]) edge([x, b0, z], [x, b1, z], g); for (const y of [b0, b1]) edge([a0, y, z], [a1, y, z], g); }
}
for (let z = Z0; z < ZE; z += BAY) for (const e of [-RIB, RIB]) for (const R of [RR, RR + 0.22]) bite((t) => { const a = Math.PI * t; return proj(R * Math.cos(a), WH + R * Math.sin(a), z + e); }, 120, (p) => { const a = at(...p); return a >= 0 && near(a, z + e, 0.06) ? "b" : 0; }, 4);
// gallery railing
for (const s of [-1, 1]) {
  const x = s * (HW - 1.65);
  for (const y of [6.3, 7.15, 7.25]) edge([x, y, 5], [x, y, 58], y > 7 ? "c" : "a", 0.2);
  for (let z = 6; z < 46; z += z < 20 ? 0.4 : 0.8) edge([x, 6.15, z], [x, 7.15, z], z < 24 ? "b" : "a", 0.2);
}

const out = [];
const push = (s) => out.push(s);
const INK = "#2b1c16";
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Long Reading Room</title>
<defs>
  <radialGradient id="tone" gradientUnits="userSpaceOnUse" cx="${CX + 6}" cy="430" r="760"><stop offset="0" stop-color="#fff6dd"/><stop offset=".22" stop-color="#f6e4bf"/><stop offset=".6" stop-color="#e3c795"/><stop offset="1" stop-color="#c79f69"/></radialGradient>
  <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".6 .5" numOctaves="3" seed="6"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .1  0 0 0 -1.2 .66"/></filter>
  <filter id="bite" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#efe5cf"/>
<rect x="${X0 - 9}" y="${Y0 - 9}" width="${X1 - X0 + 18}" height="${Y1 - Y0 + 18}" rx="5" fill="#e2d3b3"/>
<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="url(#tone)"/>
<g filter="url(#bite)">
<g transform="scale(.1)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"><path d="${ink.a}" stroke-width="7"/><path d="${ink.b}" stroke-width="11"/><path d="${ink.c}" stroke-width="17"/></g>`);

// Tracery of the end window
{
  const q = (x, y) => proj(x, y, ZE).map((n) => Math.round(n * 10) / 10).join(" "), R = (3.4 * F) / ZE;
  let d = `M${q(-3.4, 3.6)}L${q(-3.4, 13)}A${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${q(3.4, 13)}L${q(3.4, 3.6)}z`;
  push(`<path d="${d}" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>`);
  let m = ""; for (const x of [-2.04, -0.68, 0.68, 2.04]) m += `M${q(x, 3.6)}L${q(x, 13 + Math.sqrt(3.4 ** 2 - x * x) - 0.1)}`; for (const y of [5.5, 7.4, 9.3, 11.2, 13]) m += `M${q(-3.4, y)}L${q(3.4, y)}`;
  push(`<path d="${m}" stroke="${INK}" stroke-width=".9" opacity=".8"/>`);
}
// Globe stand, rolling ladder, lamps and the one reader
{
  const q = (x, y, z) => proj(x, y, z).map((n) => Math.round(n * 10) / 10), S = (p) => p.join(" "), k = F / GL[2], [gx, gy] = q(GL[0], GL[1], GL[2]), R = GL[3] * k;
  const n1 = (v) => Math.round(v * 10) / 10;
  push(`<circle cx="${gx}" cy="${gy}" r="${n1(R * 1.005)}" fill="none" stroke="${INK}" stroke-width="1.8"/><ellipse cx="${gx}" cy="${gy}" rx="${n1(R * 1.2)}" ry="${n1(R * 0.16)}" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="${gx}" cy="${n1(gy - 1)}" rx="${n1(R * 1.2)}" ry="${n1(R * 0.16)}" fill="none" stroke="#e9d3a4" stroke-width="2"/>`);
  push(`<path d="M${n1(gx - R * 1.2)} ${gy}Q${n1(gx - R * 0.95)} ${n1(gy + R * 1.02)} ${n1(gx - R * 0.5)} ${n1(gy + R * 1.55)}M${n1(gx + R * 1.2)} ${gy}Q${n1(gx + R * 0.95)} ${n1(gy + R * 1.02)} ${n1(gx + R * 0.5)} ${n1(gy + R * 1.55)}M${gx} ${n1(gy + R)}V${n1(gy + R * 1.5)}M${n1(gx - R * 0.62)} ${n1(gy + R * 1.27)}H${n1(gx + R * 0.62)}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`);
  // ladder leaning on the left cases
  const a0 = [4.95, 0, 17], a1 = [5.9, 5.2, 17], w = 0.75; let d = "";
  for (const z of [17, 17 + w]) d += `M${S(q(a0[0], 0, z))}L${S(q(a1[0], a1[1], z))}`;
  for (let i = 1; i < 14; i++) { const t = i / 14; d += `M${S(q(a0[0] + (a1[0] - a0[0]) * t, 5.2 * t, 17))}L${S(q(a0[0] + (a1[0] - a0[0]) * t, 5.2 * t, 17 + w))}`; }
  push(`<path d="${d}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="${d}" stroke="#f3dfb4" stroke-width="2" stroke-linecap="round"/>`);
  for (const [x, z] of tables.slice(0, 5)) for (const dz of [2.4]) { // reading lamps
    const b = q(x + 1.15, 1, z + dz), s = F / (z + dz);
    push(`<path d="M${S(b)}v${n1(-0.55 * s)}" stroke="${INK}" stroke-width="${n1(0.06 * s)}"/><path d="M${n1(b[0] - 0.13 * s)} ${b[1]}h${n1(0.26 * s)}" stroke="${INK}" stroke-width="${n1(0.07 * s)}"/><path d="M${n1(b[0] - 0.36 * s)} ${n1(b[1] - 0.5 * s)}Q${n1(b[0] - 0.3 * s)} ${n1(b[1] - 0.82 * s)} ${b[0]} ${n1(b[1] - 0.84 * s)}Q${n1(b[0] + 0.3 * s)} ${n1(b[1] - 0.82 * s)} ${n1(b[0] + 0.36 * s)} ${n1(b[1] - 0.5 * s)}z" fill="#fff3cf" stroke="${INK}" stroke-width="1.3"/>`);
  }
  const b = q(-0.75, 0, 15.5), s = (1.72 * F) / 15.5 / 100;
  push(`<path d="M${b[0]} ${b[1]}l${n1(-46 * s)} ${n1(9 * s)}l${n1(-62 * s)} ${n1(3 * s)}l${n1(70 * s)} ${n1(-20 * s)}z" fill="${INK}" opacity=".8"/>`);
  push(`<g transform="translate(${b[0]} ${b[1]}) scale(${s.toFixed(3)})"><path d="M-11 -46L-14 -1h9L0 -38L7 -1h9L12 -46z" fill="${INK}"/><path d="M-13 -83Q0 -90 13 -83L20 -34Q0 -28 -20 -34z" fill="${INK}"/><path d="M13 -80Q24 -62 14 -52L2 -54" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cy="-94" r="8" fill="${INK}"/><path d="M7 -82L17 -38M8 -99a8 8 0 0 1 1 8" stroke="#f6e4bf" stroke-width="3" fill="none"/><path d="M-6 -62l16 -4 3 9 -15 4z" fill="#fff6dd" stroke="${INK}" stroke-width="1.5"/></g>`);
}
push(`</g>
<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="${INK}" stroke-width="1.6"/>
<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".22"/>`);
push(`<text x="${W - 46}" y="${H - 17}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 124</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
