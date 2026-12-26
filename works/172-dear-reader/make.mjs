// 172 — Dear Reader
// A portable typewriter modelled in centimetres: extruded profiles, cylinders and discs are pushed
// through one small perspective camera, and every face gets a flat tone from the angle to the lamp.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 17201;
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
const f3 = (n) => Math.round(n * 1000) / 1000;
const rad = (d) => (d * Math.PI) / 180;

// ---- Camera: x right, y away from the typist, z up
const YAW = rad(27), PIT = rad(27), DIST = 118, SC = 17, OX = 628, OY = 596, CX = 17, CY = 15;
function pr([x, y, z]) {
  const a = x - CX, b = y - CY;
  const u = a * Math.cos(YAW) - b * Math.sin(YAW), v = a * Math.sin(YAW) + b * Math.cos(YAW);
  const s = DIST / (DIST + v * Math.cos(PIT) - z * Math.sin(PIT));
  return [OX + u * SC * s, OY - (z * Math.cos(PIT) + v * Math.sin(PIT)) * SC * s];
}
const pt = (p) => pr(p).map(f).join(" ");
const poly = (pts) => "M" + pts.map(pt).join("L") + "z";
const line = (pts) => "M" + pts.map(pt).join("L");

// ---- Tones
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const SUN = norm([0.5, -0.42, 0.82]);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((c, i) => Math.round(c + (hex(b)[i] - c) * t).toString(16).padStart(2, "0")).join("");
const ramp = (cols) => (n) => {
  let k = Math.max(0, Math.min(1, (norm(n).reduce((s, c, i) => s + c * SUN[i], 0) + 0.45) / 1.4));
  k = Math.round(k * 9) / 9 * (cols.length - 1);
  const i = Math.min(cols.length - 2, Math.floor(k));
  return mix(cols[i], cols[i + 1], k - i);
};
const TEAL = ramp(["#0b3f45", "#14606a", "#1f8589", "#3aa9a3", "#86d3c3"]);
const DARK = ramp(["#14191d", "#1c2328", "#2a3339", "#434e55", "#6c7a80"]);
const CHROME = ramp(["#55636b", "#7f8e96", "#adbac0", "#dbe3e5", "#ffffff"]);
const CREAM = ramp(["#b08f6c", "#cfb18b", "#ead3ae", "#f8e9cc", "#fffaf0"]);
const RUBBER = ramp(["#16181b", "#22262a", "#33393e", "#4c545a", "#78838a"]);

const out = [];
const face = (pts, fill, extra = "") => out.push(`<path d="${poly(pts)}" fill="${fill}" stroke="${fill}" stroke-width=".7" stroke-linejoin="round"${extra}/>`);
const stroke = (pts, c, w, extra = "") => out.push(`<path d="${line(pts)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`);

// Round the corners of a (y,z) profile. Entry: [y, z, radius]
function rounded(P) {
  const o = [];
  P.forEach(([y, z, q], i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    if (!q) return o.push([y, z]);
    const da = Math.hypot(a[0] - y, a[1] - z), db = Math.hypot(b[0] - y, b[1] - z);
    const s = [y + ((a[0] - y) / da) * q, z + ((a[1] - z) / da) * q], e = [y + ((b[0] - y) / db) * q, z + ((b[1] - z) / db) * q];
    for (let k = 0; k <= 7; k++) { const t = k / 7; o.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * y + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * z + t * t * e[1]]); }
  });
  return o;
}
// Extrude a clockwise-from-front profile along x, with a chamfer at the near (left) end.
function extrude(P, x0, x1, tone, ch = 0.7) {
  const n = P.length;
  const N = P.map((p, i) => { const q = P[(i + 1) % n]; return norm([0, -(q[1] - p[1]), q[0] - p[0]]); }); // outward normal of edge i
  const V = P.map((_, i) => { const a = N[(i + n - 1) % n], b = N[i]; return norm([0, a[1] + b[1], a[2] + b[2]]); });
  const inn = P.map((p, i) => [p[0] - V[i][1] * ch, p[1] - V[i][2] * ch]);
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n];
    // only faces turned to the camera
    const A = pr([x0, ...p]), B = pr([x1, ...p]), C = pr([x1, ...q]);
    if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) >= 0) continue;
    face([[x0 + ch, ...p], [x1, ...p], [x1, ...q], [x0 + ch, ...q]], tone(N[i]));
  }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([[x0 + ch, ...P[i]], [x0 + ch, ...P[j]], [x0, ...inn[j]], [x0, ...inn[i]]], tone([-0.8, N[i][1], N[i][2]])); }
  face(inn.map((p) => [x0, ...p]), tone([-1, 0, 0]));
}
const circ = (x, y, z, R, n = 40, a0 = 0, a1 = 360) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [x + R * Math.cos(a), y + R * Math.sin(a), z]; });
// Upright disc: wall as the hull of two rings, then the lid
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
  return half(p).concat(half(p.reverse()));
}
const flat = (pts, fill, extra = "") => out.push(`<path d="M${pts.map((p) => p.map(f).join(" ")).join("L")}z" fill="${fill}"${extra}/>`);
function disc(x, y, z, R, h, wall, lid, n = 26) {
  flat(hull([...circ(x, y, z, R, n), ...circ(x, y, z + h, R, n)].map(pr)), wall);
  out.push(`<path d="${poly(circ(x, y, z + h, R, n))}" fill="${lid}"/>`);
}
// Cylinder lying along x
function roller(x0, x1, y, z, R, tone, cap, seg = 28) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 2 * Math.PI, b = ((i + 1) / seg) * 2 * Math.PI, m = (a + b) / 2;
    const p = (x, t) => [x, y + R * Math.cos(t), z + R * Math.sin(t)];
    const A = pr(p(x0, a)), B = pr(p(x1, a)), C = pr(p(x1, b));
    if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) <= 0) continue;
    face([p(x0, a), p(x1, a), p(x1, b), p(x0, b)], tone([0, Math.cos(m), Math.sin(m)]));
  }
  const ring = (q) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 2 * Math.PI; return [x0, y + q * Math.cos(a), z + q * Math.sin(a)]; });
  out.push(`<path d="${poly(ring(R))}" fill="${cap}"/>`);
  return ring;
}
// Text laid on a plane: origin o, unit vectors ex (reading direction) and ey (down the glyph)
function label(o, ex, ey, size, str, fill, extra = "") {
  const e = 0.5, O = pr(o), X = pr(o.map((c, i) => c + ex[i] * e)), Y = pr(o.map((c, i) => c + ey[i] * e));
  const k = size / 10 / e;
  out.push(`<text transform="matrix(${f3((X[0] - O[0]) * k)} ${f3((X[1] - O[1]) * k)} ${f3((Y[0] - O[0]) * k)} ${f3((Y[1] - O[1]) * k)} ${f(O[0])} ${f(O[1])})" font-size="10" fill="${fill}"${extra}>${str}</text>`);
}

// ---- Room: a blush wall and a coral desk, and a block of light from a window
out.push(`<rect width="${W}" height="${H}" fill="#f6cfc0"/>
<path d="M812 0H1070L936 330H678zM1102 0H1200V330H968z" fill="#fce3d3"/>
<rect y="330" width="${W}" height="${H - 330}" fill="#e98a72"/><rect y="330" width="${W}" height="5" fill="#d2705b"/>
<path d="M678 335H936L748 800H490zM968 335H1200V552L1100 800H780z" fill="#f29c82"/>`);

// ---- Shadows on the desk: every solid's points slid down the lamp direction
const drop = ([x, y, z]) => pr([x - (SUN[0] / SUN[2]) * z, y - (SUN[1] / SUN[2]) * z, 0]);
const SH = "#b94f45";
const body = rounded([[0, 0.7, 0.4], [0, 3.6, 1.1], [13.4, 7.4, 0], [15.4, 12.2, 1.5], [32, 12.8, 1.6], [33.5, 0.7, 0.6]]);
const deck = (y) => 3.6 + (y / 13.4) * 3.8;
{
  const pts = []; for (const x of [0, 34]) for (const [y, z] of body) pts.push([x, y, z]);
  flat(hull(pts.map(drop)), SH);
  const car = []; for (const x of [-4.6, 38]) for (const [y, z] of [[23, 13], [28, 13], [23, 18], [28, 18]]) car.push([x, y, z]);
  flat(hull(car.map(drop)), SH);
  const pap = []; for (const x of [7, 27]) for (const [y, z] of [[24, 16], [33, 31]]) pap.push([x, y, z]);
  flat(hull(pap.map(drop)), SH);
}
// feet
for (const [x, y] of [[2, 2], [32, 2], [2, 31]]) disc(x, y, 0, 1, 0.8, "#101417", "#22292e", 16);

// ---- Body
extrude(body, 0, 34, TEAL, 0.8);
stroke([[0.8, 14, 7.6], [0.8, 32.9, 4.6]].map(([x, y, z]) => [0, y, z]), "#0a353b", 2);
// vents on the side
for (let i = 0; i < 6; i++) stroke([[0, 23 + i * 1.25, 6.8], [0, 23 + i * 1.25, 10.2]], "#0a353b", 3);
// a pale trim line along the base
stroke([[0.8, 0.02, 1.7], [34, 0.02, 1.7]], "#f8e9cc", 3);

// keyboard well
const well = [[2, 0.9], [32, 0.9], [32, 13.1], [2, 13.1]].map(([x, y]) => [x, y, deck(y)]);
face(well, "#1b2226");
face([[2, 13.1, deck(13.1)], [32, 13.1, deck(13.1)], [32, 12.2, deck(12.2)], [2, 12.2, deck(12.2)]], "#11171a");
stroke([well[0], well[1], well[2]], "#6fc6ba", 1.6); stroke([well[2], well[3], well[0]], "#0a353b", 1.6);

// keys: back row first
const rows = [["23456789-=", 11.3, 3.9], ["QWERTYUIOP", 8.9, 4.7], ["ASDFGHJKL;", 6.5, 5.4], ["ZXCVBNM,./", 4.1, 6.5]];
const keyAt = (x, y, wall, lid, ch, col) => {
  const z = deck(y) + 0.5;
  out.push(`<path d="${poly(circ(x - 0.45, y + 0.38, deck(y), 0.95, 18))}" fill="#0b0f11"/>`);
  disc(x, y, z, 0.98, 0.5, wall, lid, 22);
  out.push(`<path d="${poly(circ(x, y, z + 0.5, 0.74, 20))}" fill="none" stroke="${wall}" stroke-width=".9" opacity=".7"/>`);
  if (ch) label([x, y - 0.42, z + 0.5], [1, 0, 0], [0, -1, 0], 1.25, ch, col, ` text-anchor="middle" class="k"`);
};
rows.forEach(([s, y, x0], i) => {
  const step = 2.52;
  if (i === 2) keyAt(x0 - step * 0.98, y, "#8c2b25", "#dd5145");
  if (i === 3) { keyAt(x0 - step, y, "#8c2b25", "#dd5145"); }
  [...s].forEach((c, j) => keyAt(x0 + j * step, y, "#b8976f", "#fbeed3", c, "#2a2320"));
  if (i === 1) keyAt(x0 + 10 * step, y, "#8c2b25", "#dd5145");
  if (i === 2) keyAt(x0 + 10 * step, y, "#8c2b25", "#dd5145");
});
{ // space bar
  const a = rounded([[1.15, 0, 0], [1.15, 1.1, 0.3], [2.65, 1.45, 0.3], [2.65, 0.3, 0]]).map(([y, z]) => [y, z + deck(1.9) - 0.1]);
  extrude(a, 8.6, 25.4, CREAM, 0.15);
}

// ---- Front of the hood: maker's plate
{
  const y = (z) => 13.4 + ((z - 7.4) / 4.8) * 2, q = (x, z) => [x, y(z) - 0.05, z];
  face([q(12.4, 8.5), q(21.6, 8.5), q(21.6, 10.4), q(12.4, 10.4)], "#f8e9cc");
  stroke([q(12.4, 8.5), q(21.6, 8.5), q(21.6, 10.4)], "#0b3f45", 1.4);
  const dn = norm([0, -2, -4.8]);
  label(q(17, 9.0), [1, 0, 0], dn, 1.25, "MONSOON 72", "#14606a", ` text-anchor="middle" class="k" textLength="62" lengthAdjust="spacingAndGlyphs"`);
}

// ---- Hood top: the basket of typebars, two ribbon spools
const top = (y) => 12.2 + ((y - 15.4) / 16.6) * 0.6 + 0.02;
{
  const X = 17, Y = 23.6;
  const arc = (R, dz, a0 = 180, a1 = 360, n = 44) => circ(X, Y, 0, R, n, a0, a1).map(([x, y]) => [x, y, top(y) + dz]);
  const lip = arc(7.4, 0), hole = arc(6.9, 0);
  out.push(`<path d="${poly(lip)}" fill="${TEAL([0, 0.8, 0.6])}"/><path d="${poly(hole)}" fill="#0c1214"/>`);
  for (let i = 0; i <= 42; i++) {
    const a = rad(187 + (166 * i) / 42);
    const p = (R, dz) => [X + R * Math.cos(a), Y + R * Math.sin(a), 12.3 + dz];
    stroke([p(6.3, -0.7), p(3.1, -0.35)], i % 2 ? "#8b9aa1" : "#c9d3d6", 1.5);
    stroke([p(3.1, -0.35), p(2.55, -0.3)], "#eef3f3", 3);
  }
  // one letter on its way to the page
  stroke([[17.9, 18.4, 12.2], [17.5, 21, 14.7], [17.2, 22.2, 15.8]], "#dbe3e5", 3.6);
  stroke([[17.25, 22.1, 15.75], [17.15, 22.5, 16.2]], "#ffffff", 7.5);
}
for (const x of [6.2, 27.8]) {
  const y = 19.4, z = top(y);
  out.push(`<path d="${poly(circ(x - 0.5, y + 0.45, z, 3.35, 36))}" fill="#0b3f45"/>`);
  disc(x, y, z, 3.1, 0.25, "#55636b", "#93a1a8", 36);
  disc(x, y, z + 0.25, 2.5, 0.75, "#a42d2b", "#201b1c", 34);
  disc(x, y, z + 1.0, 3.1, 0.2, "#6c7a82", "#dbe3e5", 36);
  for (let i = 0; i < 5; i++) { const a = rad(i * 72 + 20); out.push(`<path d="${poly(circ(x + 1.85 * Math.cos(a), y + 1.85 * Math.sin(a), z + 1.2, 0.62, 16))}" fill="#33393e"/>`); }
  disc(x, y, z + 1.2, 0.55, 0.45, "#7f8e96", "#ffffff", 16);
}

// ---- Carriage
const PY = 26.2, PZ = 16.3, PR = 2.15;
extrude(rounded([[23.4, 13, 0.1], [23.4, 14.5, 0.3], [29.6, 14.8, 0.3], [29.6, 13, 0.1]]), -1.6, 35.6, CHROME, 0.25);
// Paper: up from behind the bail, tangent to the platen, then a gentle curl
const tA = rad(152), pEdge = [PY + PR * Math.cos(tA), PZ + PR * Math.sin(tA)];
const sheet = []; // [y, z] up the page
{ let y = pEdge[0], z = pEdge[1], a = tA - Math.PI / 2; for (let i = 0; i <= 34; i++) { sheet.push([y, z]); y += 0.5 * Math.cos(a); z += 0.5 * Math.sin(a); a -= i > 16 ? 0.021 : 0.002; } }
const X0 = 6.6, X1 = 27.4;
// platen, then page over it
roller(-2.2, 36.2, PY, PZ, PR, RUBBER, "#1c2024");
for (let i = 0; i < sheet.length - 1; i++) {
  const [y0, z0] = sheet[i], [y1, z1] = sheet[i + 1];
  face([[X0, y0, z0], [X1, y0, z0], [X1, y1, z1], [X0, y1, z1]], CREAM([0, -(z1 - z0), (y1 - y0) * 1.6]));
}
for (let i = 0; i < 9; i++) { // where it wraps the roller
  const a = tA + (i / 9) * rad(46), b = tA + ((i + 1) / 9) * rad(46), p = (x, t) => [x, PY + (PR + 0.04) * Math.cos(t), PZ + (PR + 0.04) * Math.sin(t)];
  face([p(X0, a), p(X1, a), p(X1, b), p(X0, b)], CREAM([0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)]));
}
// typing
{
  const lines = ["Dear reader,", "", "nobody typed this letter.", "It was worked out, line by", "line, with some room left", "for you to write back."];
  lines.forEach((s, i) => {
    if (!s) return;
    const k = 29.2 - i * 3.55, j = Math.floor(k), q = k - j, [y2, z2] = sheet[j + 2];
    const y = sheet[j][0] + (sheet[j + 1][0] - sheet[j][0]) * q, z = sheet[j][1] + (sheet[j + 1][1] - sheet[j][1]) * q;
    label([X0 + 2, y - 0.03, z], [1, 0, 0], norm([0, y - y2, z - z2]), 1.16, s, "#2b2a33", ` font-family="'Courier New', Courier, monospace" font-weight="700" textLength="${f(s.length * 5.6)}"`);
  });
}
// bail bar with its two small rollers, scale, type guide
{
  const by = 24.05, bz = 18.9;
  stroke([[3.2, 27, 16.6], [3.2, by, bz]], "#adbac0", 6); stroke([[30.8, 27, 16.6], [30.8, by, bz]], "#adbac0", 6);
  stroke([[3.2, by, bz - 0.12], [30.8, by, bz - 0.12]], "#6c7a82", 5.5); stroke([[3.2, by, bz], [30.8, by, bz]], "#f4f7f7", 3);
  for (const x of [10, 22.5]) roller(x, x + 1.5, by, bz, 0.52, RUBBER, "#101315", 16);
  // line scale in front of the platen
  face([[2, 23.9, 14.5], [32, 23.9, 14.5], [32, 23.7, 15.35], [2, 23.7, 15.35]], "#e9eef0");
  for (let i = 0; i <= 58; i++) stroke([[2.5 + i * 0.5, 23.68, 14.65], [2.5 + i * 0.5, 23.68, i % 5 ? 14.9 : 15.2]], "#33393e", i % 5 ? 0.7 : 1.1);
  // ribbon stretched past the type guide
  face([[13, 23.3, 15.3], [21, 23.3, 15.3], [21, 23.3, 15.75], [13, 23.3, 15.75]], "#c2352f");
  face([[13, 23.3, 15.75], [21, 23.3, 15.75], [21, 23.3, 16.2], [13, 23.3, 16.2]], "#17191b");
  stroke([[13, 23.3, 15.8], [6.6, 21.5, 13.2]], "#17191b", 5); stroke([[21, 23.3, 15.8], [27.4, 21.5, 13.2]], "#17191b", 5);
  for (const x of [15.9, 18.1]) stroke([[x, 23.2, 14.6], [x, 23.2, 16.7]], "#f4f7f7", 4.5);
}
// carriage ends and knobs
{
  roller(36.4, 37.2, PY, PZ, 0.7, CHROME, "#7f8e96", 18); roller(37.2, 39.4, PY, PZ, 1.75, RUBBER, "#22262a");
  extrude(rounded([[23.6, 13.4, 0.2], [23.9, 17.6, 1], [28.8, 17.6, 1], [29.2, 13.4, 0.2]]), -2.4, -0.4, TEAL, 0.3);
  extrude(rounded([[23.6, 13.4, 0.2], [23.9, 17.6, 1], [28.8, 17.6, 1], [29.2, 13.4, 0.2]]), 34.4, 36.4, TEAL, 0.3);
  roller(-3.2, -2.4, PY, PZ, 0.7, CHROME, "#7f8e96", 18);
  const ring = roller(-5.4, -3.2, PY, PZ, 1.75, RUBBER, "#2d3338");
  out.push(`<path d="${poly(ring(1.25))}" fill="#454e55"/><path d="${poly(ring(0.55))}" fill="#dbe3e5"/>`);
  for (let i = 0; i < 9; i++) { const a = rad(100 + i * 17); stroke([[-5.2, PY + 1.76 * Math.cos(a), PZ + 1.76 * Math.sin(a)], [-3.4, PY + 1.76 * Math.cos(a), PZ + 1.76 * Math.sin(a)]], "#0e1012", 1.6); }
  // return lever: a flat chrome blade sweeping forward and left
  const L = [[-1.4, 24.6, 17.7], [-2.6, 22.6, 18.5], [-4.8, 20.2, 19.2], [-8.2, 18.2, 19.5]];
  const crv = Array.from({ length: 21 }, (_, i) => { const t = i / 20, b = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]; return [0, 1, 2].map((k) => b.reduce((s, w, j) => s + w * L[j][k], 0)); });
  stroke(crv, "#4d5a62", 15); stroke(crv.map(([x, y, z]) => [x, y, z + 0.16]), "#c4cfd3", 11.5); stroke(crv.map(([x, y, z]) => [x, y, z + 0.33]), "#ffffff", 3.4);
  disc(-1.4, 24.6, 17.6, 0.85, 0.5, "#6c7a82", "#eef3f3", 18);
}

// ---- Desk: a pencil and a rejected draft
{
  const a = [24.5, -7.2], b = [40, -4.6], d = norm([b[0] - a[0], b[1] - a[1], 0]), n = [-d[1], d[0]], w = 0.42;
  const q = (t, s, z) => [a[0] + d[0] * t + n[0] * s, a[1] + d[1] * t + n[1] * s, z], len = 15;
  flat(hull([q(-1.9, 0, 0.4), q(0, w, 0.8), q(0, -w, 0.8), q(len, w, 0.8), q(len, -w, 0.8), q(len, -w, 0), q(0, -w, 0)].map(drop)), SH);
  face([q(0, -w, 0.05), q(len, -w, 0.05), q(len, -w * 0.5, 0.75), q(0, -w * 0.5, 0.75)], "#d99a25");
  face([q(0, -w * 0.5, 0.75), q(len, -w * 0.5, 0.75), q(len, w * 0.6, 0.75), q(0, w * 0.6, 0.75)], "#ffd05a");
  face([q(len - 1.4, -w, 0.05), q(len, -w, 0.05), q(len, -w * 0.5, 0.75), q(len, w * 0.6, 0.75), q(len - 1.4, w * 0.6, 0.75), q(len - 1.4, -w * 0.5, 0.75)], "#14606a");
  face([q(0, -w, 0.05), q(0, w * 0.6, 0.75), q(-2, 0, 0.35)], "#f3d3a4"); face([q(-1.35, -0.13, 0.27), q(-1.35, 0.15, 0.5), q(-2, 0, 0.35)], "#2a2320");
}
{
  // crumpled paper: a jittered ball cut into facets
  const c = [-11, 6.5, 2.6], R = 2.9, A = 11, B = 7, V = [];
  for (let i = 0; i <= B; i++) for (let j = 0; j < A; j++) { const t = (i / B) * Math.PI, a = ((j + (i % 2) / 2) / A) * 2 * Math.PI, q = R * (i % B ? r(0.74, 1.2) : 0.95); V.push([c[0] + q * Math.sin(t) * Math.cos(a), c[1] + q * Math.sin(t) * Math.sin(a), Math.max(0, c[2] - q * Math.cos(t))]); }
  flat(hull(V.map(drop)), SH);
  const tri = [];
  for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const g = (u, v) => V[u * A + ((v + A) % A)], o = i % 2; tri.push([g(i, j), g(i, j + 1), g(i + 1, j + o)], [g(i, j + 1), g(i + 1, j + o + 0), g(i + 1, j + 1 + o)]); }
  for (const front of [false, true]) for (const t of tri) { // far side first, so no gap shows the desk
    const m = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3 - c[k]);
    let n = [0, 1, 2].map((k) => { const u = t[1].map((v, q) => v - t[0][q]), v = t[2].map((w, q) => w - t[0][q]); return u[(k + 1) % 3] * v[(k + 2) % 3] - u[(k + 2) % 3] * v[(k + 1) % 3]; });
    if (Math.hypot(...n) < 1e-6) continue;
    if (n.reduce((s, v, k) => s + v * m[k], 0) < 0) n = n.map((v) => -v);
    const view = [-Math.sin(YAW) * Math.cos(PIT), -Math.cos(YAW) * Math.cos(PIT), Math.sin(PIT)];
    if (norm(n).reduce((s, v, k) => s + v * view[k], 0) > 0 === front) face(t, front ? CREAM(n) : "#c9a67f");
  }
}
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#5c1d1a" opacity="0.5">thira-gallery · 172</text>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Dear Reader</title>
<style>.k{font-family:Arial,Helvetica,sans-serif;font-weight:700}</style>
${out.join("\n")}
</svg>`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
