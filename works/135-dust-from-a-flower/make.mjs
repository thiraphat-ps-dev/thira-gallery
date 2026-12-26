// 135 — Dust From a Flower
// Pollen on a petal, in the manner of a tinted scanning electron micrograph. Every grain is a small 3D model:
// spines are faceted cones on a sphere, nets are spherical Voronoi cells, and edges glow as they do under a beam.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13541;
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
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], t)));
const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
const out = [];
const push = (s) => out.push(s);

const TAU = Math.PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const add = (a, b, k = 1) => a.map((c, i) => c + b[i] * k);
const frame = (n) => { const u = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)); return [u, cross(n, u)]; };
const LIGHT = unit([-0.55, -0.6, 0.58]); // screen axes: y down
const turn = (ax, ay, az) => (p) => {
  let [x, y, z] = p;
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
  return [x, y, z];
};
const sites = (n, jit, rot) => Array.from({ length: n }, (_, i) => {
  const z = 1 - (2 * i + 1) / n, a = i * 2.399963, s = Math.sqrt(1 - z * z);
  return rot(unit([s * Math.cos(a) + r(-jit, jit), s * Math.sin(a) + r(-jit, jit), z + r(-jit, jit)]));
});
// SEM light: steep faces give off more electrons, so they look brighter than flat ones
const sem = (n) => clamp(0.2 + 0.42 * Math.max(0, dot(n, LIGHT)) + 0.62 * (1 - Math.max(0, n[2])) ** 1.7);
const ramp = (pal, t) => { const k = clamp(t) * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(k)); return mix(pal[i], pal[i + 1], k - i); };

const PAL = {
  sun: ["#2b1503", "#7d4a08", "#cf930f", "#f3cf3d", "#fff6bd", "#ffffff"],
  coral: ["#2d0712", "#86202c", "#d9503f", "#f59268", "#ffdcb8", "#ffffff"],
  sea: ["#032025", "#0a5560", "#1b9a98", "#6cd3bf", "#dcf8e4", "#ffffff"],
  bone: ["#1c1518", "#5a4a4a", "#a8928a", "#dccbb9", "#f8efe0", "#ffffff"],
  lilac: ["#1a1031", "#4a357c", "#8b72c4", "#c4b0ea", "#f0e6ff", "#ffffff"],
};
let gid = 0;
const ball = (pal, lo = 0) => {
  const id = `b${gid++}`;
  push(`<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5" fx="0.42" fy="0.4">${[0, 0.45, 0.72, 0.88, 0.96, 1].map((o) => `<stop offset="${o}" stop-color="${ramp(pal, lo + 0.26 + 0.6 * o ** 4.2)}"/>`).join("")}</radialGradient>`);
  return `url(#${id})`;
};

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Dust From a Flower</title>
<defs>
  <radialGradient id="cell" cx="0.5" cy="0.5" r="0.5" fx="0.42" fy="0.36"><stop offset="0" stop-color="#96406f"/><stop offset="0.35" stop-color="#6d2a57"/><stop offset="0.75" stop-color="#4a1c44"/><stop offset="0.93" stop-color="#9a4b7c"/><stop offset="1" stop-color="#3a1436"/></radialGradient>
  <linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0512" stop-opacity="0.86"/><stop offset="0.3" stop-color="#0f0616" stop-opacity="0.62"/><stop offset="0.7" stop-color="#170820" stop-opacity="0.2"/><stop offset="1" stop-color="#170820" stop-opacity="0.1"/></linearGradient>
  <radialGradient id="occ" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#08020c" stop-opacity="0.92"/><stop offset="0.6" stop-color="#08020c" stop-opacity="0.66"/><stop offset="1" stop-color="#08020c" stop-opacity="0"/></radialGradient>
  <radialGradient id="lee" cx="0.36" cy="0.3" r="0.78"><stop offset="0.45" stop-color="#0a0310" stop-opacity="0"/><stop offset="0.8" stop-color="#0a0310" stop-opacity="0.42"/><stop offset="1" stop-color="#0a0310" stop-opacity="0.6"/></radialGradient>
  <filter id="far" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 1  0 0 0 -1.3 0.72"/></filter>
  <g id="pap"><circle r="1" fill="url(#cell)"/><path d="${Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU + 0.2; return `M${f(Math.cos(a) * 3) / 10} ${f(Math.sin(a) * 3) / 10}Q${Math.round(Math.cos(a + 0.12) * 60) / 100} ${Math.round(Math.sin(a + 0.12) * 60) / 100} ${Math.round(Math.cos(a) * 90) / 100} ${Math.round(Math.sin(a) * 90) / 100}`; }).join("")}" stroke="#c479a4" stroke-width="0.045" opacity="0.5" fill="none"/></g>
</defs>
<rect width="${W}" height="${H}" fill="#12061a"/>`);

// ---- the petal: rows of dome cells running away from the viewer
const cells = [[], []];
let y = -6, row = 0;
while (y < 860) {
  const s = lerp(17, 62, clamp((y - 30) / 760) ** 1.15);
  for (let x = (row % 2) * s * 0.93 - 40; x < W + 60; x += s * 1.86) cells[y < 330 ? 0 : 1].push(`<use href="#pap" transform="translate(${f(x + r(-3, 3))} ${f(y + r(-3, 3))}) rotate(${Math.round(r(-25, 25))}) scale(${f(s * r(0.96, 1.06))} ${f(s * 0.72)})"/>`);
  y += s * 1.12; row++;
}
push(`<g filter="url(#far)">${cells[0].join("")}</g>${cells[1].join("")}<rect width="${W}" height="${H}" fill="url(#deep)"/>`);

// ---- grain builders
const shadow = (cx, cy, rx, ry) => push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#occ)"/>`);
function spike(c, R, n, h, b, sides, pal, dim) { // a flared cone, facets sorted by nothing but their own facing
  const [u, v] = frame(n), base = add([0, 0, 0], n, R * 0.985), ring = (rad, up) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * TAU; return add(add(add(base, n, up), u, rad * Math.cos(a)), v, rad * Math.sin(a)); });
  const A = ring(b, 0), B = ring(b * 0.52, h * 0.3), T = ring(b * 0.13, h), P = (p) => [c[0] + p[0], c[1] + p[1]];
  const quad = [];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    for (const q of [[A[i], A[j], B[j], B[i]], [B[i], B[j], T[j], T[i]]]) {
      let m = unit(cross(add(q[1], q[0], -1), add(q[3], q[0], -1)));
      if (m[2] <= 0) continue;
      quad.push([q[0][2] + q[2][2], `<path d="${poly(q.map(P))}Z" fill="${ramp(pal, sem(m) * dim)}"/>`]);
    }
  }
  if (n[2] > 0) quad.push([1e9, `<path d="${poly(T.map(P))}Z" fill="${ramp(pal, 0.97 * dim)}"/>`]);
  return quad.sort((p, q) => p[0] - q[0]).map((q) => q[1]).join("");
}
function spiny(cx, cy, R, n, h, b, pal, sides) {
  const rot = turn(0.7, 0.4, 0.3), S = sites(n, 0.035, rot).sort((p, q) => p[2] - q[2]);
  let back = "", front = "";
  for (const s of S) if (s[2] > -0.42 && s[2] < 0) back += spike([cx, cy], R, s, h * r(0.9, 1.08), b, sides, pal, 0.62);
  for (const s of S) if (s[2] >= 0) front += spike([cx, cy], R, s, h * r(0.9, 1.08), b, sides, pal, 1 - 0.42 * Math.max(0, s[0] * 0.55 + s[1] * 0.62));
  push(back);
  push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="${ball(pal)}"/>`);
  let g1 = "", g2 = ""; // fine warts between the spines
  for (let i = 0; i < R * 2.8; i++) { const q = unit([r(-1, 1), r(-1, 1), r(0, 1)]); if (q[2] < 0.12) continue; const p = [cx + q[0] * R, cy + q[1] * R]; g1 += `M${f(p[0])} ${f(p[1])}h0`; g2 += `M${f(p[0] + 1.1)} ${f(p[1] + 1.2)}h0`; }
  push(`<path d="${g2}" stroke="${pal[1]}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/><path d="${g1}" stroke="${ramp(pal, 0.62)}" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>`);
  push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#lee)" opacity="0.8"/>`);
  push(front);
}
const voro = (S, i) => { // cell of site i, clipped in the tangent plane
  const n = S[i], [u, v] = frame(n);
  let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => add(add(n, u, q[0]), v, q[1]));
  S.forEach((m, j) => {
    if (j === i || dot(m, n) < 0.2) return;
    const g = add(m, n, -1), Q = [];
    P.forEach((p, k) => { const q = P[(k + 1) % P.length], a = dot(p, g), b = dot(q, g); if (a <= 0) Q.push(p); if (a * b < 0) Q.push(add(p, add(q, p, -1), a / (a - b))); });
    P = Q;
  });
  return P.map(unit);
};
const inset = (P, k) => { const c = P.reduce((a, p) => add(a, p), [0, 0, 0]).map((q) => q / P.length); return P.map((p) => unit(add(c, add(p, c, -1), k))); };
const round = (p) => { // closed smooth outline through edge midpoints
  const m = p.map((q, i) => [(q[0] + p[(i + 1) % p.length][0]) / 2, (q[1] + p[(i + 1) % p.length][1]) / 2]);
  return `M${f(m[0][0])} ${f(m[0][1])}` + m.map((_, i) => { const c = p[(i + 1) % p.length], q = m[(i + 1) % p.length]; return `Q${f(c[0])} ${f(c[1])} ${f(q[0])} ${f(q[1])}`; }).join("") + "Z";
};
function netted(cx, cy, rx, ry, tilt, n, k, pal, spines) { // reticulate grain: bright walls, sunken cells
  const S = sites(n, 0.06, turn(0.5, 0.9, 0.2)), ct = Math.cos(tilt), st = Math.sin(tilt);
  const P = (p, s = 1) => { const x = p[0] * rx * s, yy = p[1] * ry * s; return [cx + x * ct - yy * st, cy + x * st + yy * ct]; };
  const spikes = [];
  push(`<g transform="translate(${cx} ${cy}) rotate(${f(tilt * 57.2958)})"><ellipse rx="${rx}" ry="${ry}" fill="${ball(pal, 0.2)}"/></g>`);
  const D = [], E = [];
  S.forEach((s, i) => {
    if (s[2] < -0.12) return;
    const C = voro(S, i), I = inset(C, k); if (I.some((p) => p[2] < -0.02)) return;
    D.push(round(I.map((p) => P(p))));
    E.push(round(inset(C, k * 0.86).map((p) => P(add(p, [0.022, 0.03, 0]), 0.985)))); // floor, shifted away from the light
    if (spines) C.forEach((p, q) => { const m = C[(q + 1) % C.length]; for (const w of [p, unit(add(p, m))]) if (w[2] > 0.02 && !spikes.some((z) => dot(z, w) > 0.9985)) spikes.push(w); });
  });
  const id = `n${gid++}`;
  push(`<defs><path id="${id}" d="${D.join("")}"/></defs><use href="#${id}" fill="${pal[0]}"/><path d="${E.join("")}" fill="${ramp(pal, 0.27)}"/><use href="#${id}" fill="none" stroke="${pal[4]}" stroke-width="${f(rx / 90)}" opacity="0.75"/>`);
  if (spines) push(spikes.sort((p, q) => p[2] - q[2]).map((s) => spike([cx, cy], rx, s, rx * 0.13, rx * 0.036, 4, pal, 1)).join(""));
  push(`<g transform="translate(${cx} ${cy}) rotate(${f(tilt * 57.2958)})"><ellipse rx="${rx}" ry="${ry}" fill="url(#lee)"/></g>`);
}
function furrowed(cx, cy, rx, ry, tilt, pal) { // three long furrows, two of them in view
  push(`<g transform="translate(${cx} ${cy}) rotate(${tilt})"><ellipse rx="${rx}" ry="${ry}" fill="${ball(pal, 0.12)}"/>`);
  let a = "", b = "";
  for (let i = 0; i < rx * 5; i++) { const q = unit([r(-1, 1), r(-1, 1), r(0, 1)]); a += `M${f(q[0] * rx)} ${f(q[1] * ry)}h0`; b += `M${f(q[0] * rx + 0.9)} ${f(q[1] * ry + 1)}h0`; }
  push(`<path d="${b}" stroke="${pal[1]}" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/><path d="${a}" stroke="${pal[4]}" stroke-width="1.7" stroke-linecap="round" opacity="0.6"/>`);
  const lens = (y0, bow, w) => `M${f(-rx * 0.86)} ${f(y0 * 0.55)}Q0 ${f(y0 + bow - w)} ${f(rx * 0.86)} ${f(y0 * 0.55)}Q0 ${f(y0 + bow + w)} ${f(-rx * 0.86)} ${f(y0 * 0.55)}Z`;
  for (const [y0, bow, w] of [[-ry * 0.42, -ry * 0.2, ry * 0.24], [ry * 0.5, ry * 0.3, ry * 0.2]]) push(`<path d="${lens(y0, bow, w)}" fill="${pal[0]}" stroke="${pal[4]}" stroke-width="2.4"/><path d="${lens(y0 + 2, bow + 1, w * 0.35)}" fill="${pal[1]}"/>`);
  push(`<ellipse rx="${rx}" ry="${ry}" fill="url(#lee)"/></g>`);
}
function winged(cx, cy, s, tilt, pal) { // body with two air sacs
  push(`<g transform="translate(${cx} ${cy}) rotate(${tilt}) scale(${s})">`);
  for (const q of [-1, 1]) {
    push(`<ellipse cx="${q * 48}" cy="14" rx="34" ry="30" fill="${ball(pal, 0.18)}"/>`);
    let d = ""; for (let i = 0; i < 46; i++) { const a = r(0, TAU), m = Math.sqrt(rand()) * 0.88; d += `M${f(q * 48 + Math.cos(a) * 34 * m)} ${f(14 + Math.sin(a) * 30 * m)}h0`; }
    push(`<path d="${d}" stroke="${pal[1]}" stroke-width="4.4" stroke-linecap="round" opacity="0.6"/>`);
  }
  push(`<path d="M-46 -4Q-40 -40 0 -42Q40 -40 46 -4Q30 26 0 28Q-30 26 -46 -4Z" fill="${ball(pal, 0.08)}"/><path d="M-34 8Q0 26 34 8" fill="none" stroke="${pal[0]}" stroke-width="3" opacity="0.6"/></g>`);
}

// ---- the arrangement, back to front
shadow(138, 206, 118, 34); winged(128, 176, 0.95, -14, PAL.bone);
shadow(626, 128, 84, 24); spiny(606, 96, 34, 50, 9, 5, PAL.sea, 4);
shadow(1096, 152, 74, 24); furrowed(1092, 120, 60, 44, -28, PAL.sun);
shadow(738, 214, 66, 20); netted(722, 184, 37, 37, 0, 44, 0.66, PAL.lilac, false);
shadow(884, 392, 190, 60); netted(880, 262, 128, 128, 0, 58, 0.74, PAL.coral, true);
shadow(420, 664, 330, 92); spiny(392, 402, 226, 150, 62, 23, PAL.sun, 6);
shadow(1130, 560, 110, 34); netted(1120, 488, 76, 72, 0.3, 74, 0.44, PAL.bone, false);
shadow(908, 690, 230, 58); netted(886, 588, 196, 124, -0.2, 210, 0.7, PAL.sea, false);
shadow(150, 716, 128, 34); furrowed(140, 666, 98, 64, 18, PAL.lilac);
shadow(668, 742, 70, 20); spiny(662, 704, 37, 54, 8, 6, PAL.coral, 4);

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.2"/>`);
// instrument strip, as such pictures carry
push(`<rect y="764" width="${W}" height="36" fill="#07040a"/><g font-family="Consolas, Menlo, monospace" font-size="14" fill="#e9e2ee"><text x="24" y="787">HV 5.0 kV</text><text x="136" y="787">WD 9.8 mm</text><text x="250" y="787">MAG 1 400x</text><text x="372" y="787">DET SE</text><text x="470" y="787">TINTED BY HAND</text><text x="852" y="787">20 µm</text></g><path d="M700 776v12M700 782h140M840 776v12" stroke="#e9e2ee" stroke-width="2" fill="none"/>`);
push(`<text x="${W - 22}" y="787" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 135</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
