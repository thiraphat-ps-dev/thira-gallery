// 131 — Shadow of the Moons
// A ringed gas giant, close up. The clouds are brush strokes that follow the contours of a warped
// latitude field, so bands curl and storms close on themselves; ring, moon and planet shadows are ray-cast.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13107;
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

// ---- geometry: x right, y up, z to the viewer; planet radius 1, everything then rolled on screen
const CX = 452, CY = 424, R = 344, OPEN = 0.27, ROLL = -17;
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const N = [0, Math.cos(OPEN), Math.sin(OPEN)];
const L = unit([-0.74, 0.42, 0.52]);
const surf = (lat, lon) => {
  const c = Math.cos(lat), s = Math.sin(lat), cl = c * Math.cos(lon);
  return [c * Math.sin(lon), s * Math.cos(OPEN) - cl * Math.sin(OPEN), s * Math.sin(OPEN) + cl * Math.cos(OPEN)];
};
const ringPt = (rad, a) => [rad * Math.cos(a), -rad * Math.sin(a) * Math.sin(OPEN), rad * Math.sin(a) * Math.cos(OPEN)];
const scr = (p) => [p[0] * R, -p[1] * R];
// where does a ray from q, travelling away from the sun, land on the planet?
const cast = (q) => {
  const b = dot(q, L), c = dot(q, q) - 1, d = b * b - c;
  if (d < 0) return null;
  const t = b - Math.sqrt(d);
  return t < 0 ? null : q.map((v, i) => v - t * L[i]);
};

// ---- value noise
const G = Array.from({ length: 4096 }, () => rand());
const nz = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = (t) => t * t * (3 - 2 * t);
  const g = (a, b) => G[((a & 63) << 6) | (b & 63)];
  return lerp(lerp(g(xi, yi), g(xi + 1, yi), s(u)), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), s(u)), s(v)) * 2 - 1;
};
const storms = [
  { lat: 0.42, lon: 0.12, a: 0.2, w: 0.25, h: 0.115 },
  { lat: 0.16, lon: -0.72, a: 0.055, w: 0.12, h: 0.045 },
];
const field = (lat, lon) => {
  let t = lat + 0.05 * nz(lon * 3.2 + 9, lat * 9) + 0.03 * nz(lon * 8 + 3, lat * 22 + 5) + 0.012 * nz(lon * 19, lat * 50);
  for (const s of storms) t += s.a * Math.exp(-(((lon - s.lon) / s.w) ** 2) - ((lat - s.lat) / s.h) ** 2);
  return t;
};
const bands = [
  [-1.6, "#36595a"], [-1.0, "#4d7a76"], [-0.78, "#86a899"], [-0.66, "#d9cdaa"], [-0.52, "#b9694a"], [-0.42, "#f0d9ae"],
  [-0.3, "#d98d5b"], [-0.2, "#f6e6c3"], [-0.08, "#fbf0d6"], [0.03, "#e9b27c"], [0.1, "#a94f38"], [0.17, "#7f3630"], [0.24, "#c76f47"],
  [0.31, "#f3d7a6"], [0.44, "#f8e8c6"], [0.52, "#dba774"], [0.58, "#b1583d"], [0.64, "#e8c493"], [0.76, "#a9b59c"], [0.9, "#5f8f88"], [1.15, "#3c6a6b"], [1.7, "#274c52"],
];
const colour = (t) => {
  let i = 0; while (i < bands.length - 2 && t > bands[i + 1][0]) i++;
  return mix(bands[i][1], bands[i + 1][1], clamp((t - bands[i][0]) / (bands[i + 1][0] - bands[i][0])));
};

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Shadow of the Moons</title>
<defs>
  <radialGradient id="space" cx="0.2" cy="0.1" r="1.1"><stop offset="0" stop-color="#1d2b2f"/><stop offset="0.5" stop-color="#0f171c"/><stop offset="1" stop-color="#07090d"/></radialGradient>
  <radialGradient id="shade" gradientUnits="userSpaceOnUse" cx="${f(L[0] * R * 0.62)}" cy="${f(-L[1] * R * 0.62)}" r="${f(R * 1.56)}">
    <stop offset="0" stop-color="#fff1cf" stop-opacity="0.2"/><stop offset="0.3" stop-color="#ffe6bb" stop-opacity="0"/><stop offset="0.52" stop-color="#2a1420" stop-opacity="0.18"/>
    <stop offset="0.72" stop-color="#170d18" stop-opacity="0.7"/><stop offset="0.88" stop-color="#0a0a10" stop-opacity="0.96"/><stop offset="1" stop-color="#07090d"/>
  </radialGradient>
  <radialGradient id="limb" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R}"><stop offset="0.86" stop-color="#1c2c30" stop-opacity="0"/><stop offset="0.975" stop-color="#1c2c30" stop-opacity="0.42"/><stop offset="1" stop-color="#1c2c30" stop-opacity="0.7"/></radialGradient>
  <radialGradient id="moon" cx="0.3" cy="0.27" r="0.8"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.4" stop-color="#cfc3ae"/><stop offset="0.66" stop-color="#5d5450"/><stop offset="0.86" stop-color="#15151a"/></radialGradient>
  <radialGradient id="moon2" cx="0.3" cy="0.27" r="0.8"><stop offset="0" stop-color="#ffe9c4"/><stop offset="0.4" stop-color="#cf8a58"/><stop offset="0.66" stop-color="#5a3328"/><stop offset="0.86" stop-color="#15151a"/></radialGradient>
  <clipPath id="disc"><circle r="${R}"/></clipPath>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="pen" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.8"/></filter>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfeadd" stop-opacity="0.8"/><stop offset="0.6" stop-color="#cfeadd" stop-opacity="0.5"/><stop offset="1" stop-color="#cfeadd" stop-opacity="0"/></linearGradient>
  <filter id="paint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
  <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.9  0 0 0 0 0.8  0 0 0 0 0.65  0 0 0 -1.1 0.62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#space)"/>`);
let faint = "", bright = "";
for (let i = 0; i < 330; i++) {
  const s = `M${f(r(0, W))} ${f(r(0, H))}h0`;
  if (rand() < 0.86) faint += s; else bright += s;
}
push(`<path d="${faint}" stroke="#cfd8d4" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/><path d="${bright}" stroke="#fff4dc" stroke-width="2.1" stroke-linecap="round" opacity="0.85"/>`);

push(`<g transform="translate(${CX} ${CY}) rotate(${ROLL})">`);

// ---- rings: many thin ringlets, split into lit arcs and the arc inside the planet's shadow
const shadowed = (q) => { const b = dot(q, L); return b < 0 && dot(q, q) - b * b < 1; };
const ringlets = [];
for (let rad = 1.26; rad < 2.3; rad += 0.0102) {
  if (rad > 1.93 && rad < 1.995) continue; // the wide gap
  if (rad > 2.17 && rad < 2.185) continue;
  const inner = clamp((rad - 1.26) / 0.24), n = nz(rad * 31, 2) * 0.5 + nz(rad * 90, 7) * 0.35;
  const den = rad < 1.5 ? lerp(0.1, 0.42, inner) + n * 0.15 : rad < 1.93 ? 0.86 + n * 0.3 : 0.62 + n * 0.25;
  const col = mix(mix("#8d7a68", "#f3dfb9", clamp(0.62 + n * 0.9 - (rad < 1.5 ? 0.25 : 0))), "#a9b7ae", rad > 1.99 ? 0.4 : 0);
  ringlets.push({ rad, den: clamp(den, 0.06, 1), col });
}
const arc = (g, a0, a1) => {
  const p = scr(ringPt(g.rad, a0)), q = scr(ringPt(g.rad, a1)), rx = g.rad * R;
  return `M${f(p[0])} ${f(p[1])}A${f(rx)} ${f(rx * Math.sin(OPEN))} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f(q[0])} ${f(q[1])}`;
};
const edge = [[], []], front = [];
function drawRings(a0, a1) {
  for (const g of ringlets) {
    const wdt = 0.0108 * R;
    // walk the half ring and find where the planet's shadow starts and stops
    let runs = [], cur = null;
    for (let i = 0; i <= 720; i++) {
      const a = lerp(a0, a1, i / 720), s = shadowed(ringPt(g.rad, a));
      if (!cur || cur.s !== s) { if (cur) cur.b = a; cur = { s, a, b: a }; runs.push(cur); } else cur.b = a;
    }
    if (a0 < 3 && runs.length === 2 && runs[0].s) front.push(scr(ringPt(g.rad, runs[0].b)));
    if (a0 > 3) { if (runs.length === 3) { edge[0].push(scr(ringPt(g.rad, runs[1].a))); edge[1].push(scr(ringPt(g.rad, runs[1].b))); } else if (runs.length === 2) edge[1].push(scr(ringPt(g.rad, runs[1].s ? runs[1].a : runs[0].b))); }
    // stroke gets thinner where the ring runs across the view, so ringlets are drawn as ellipses of fixed vertical width
    for (const q of runs) if (q.b - q.a > 0.002) push(`<path d="${arc(g, q.a, q.b)}" stroke="${q.s ? "#1a1c20" : g.col}" stroke-opacity="${Math.round(g.den * (q.s ? 60 : 100)) / 100}" stroke-width="${f(wdt * 0.62)}"/>`);
  }
}
push(`<g fill="none">`); drawRings(Math.PI, Math.PI * 2); push(`</g>`);
for (const e of edge) if (e.length > 2) push(`<path d="${poly(e)}" fill="none" stroke="#10171b" stroke-width="8" filter="url(#pen)"/>`);

// ---- the planet
push(`<g clip-path="url(#disc)"><circle r="${R}" fill="#345e61"/><g fill="none" stroke-linecap="round" filter="url(#paint)">`);
for (let i = 0; i < 64; i++) {
  const lat = lerp(-1.4, 1.5, i / 63), pts = [];
  for (let k = 0; k <= 12; k++) { const p = surf(lat, lerp(-1.75, 1.75, k / 12)); if (p[2] > -0.15) pts.push(scr(p)); }
  if (pts.length > 1) push(`<path d="${poly(pts)}" stroke="${colour(lat)}" stroke-width="21"/>`);
}
for (let layer = 0; layer < 4; layer++) {
  const groups = new Map(), count = [760, 1000, 1150, 900][layer], wid = [11, 6.5, 3.6, 1.7][layer];
  for (let i = 0; i < count; i++) {
    let lat = Math.asin(r(-0.98, 1)), lon = r(-1.6, 1.6);
    if (layer > 1 && rand() < 0.3) { const s = storms[rand() < 0.6 ? 0 : Math.floor(rand() * storms.length)]; lat = s.lat + r(-2, 2) * s.h; lon = s.lon + r(-1.8, 1.8) * s.w; }
    if (surf(lat, lon)[2] < 0.03) continue;
    const t = field(lat, lon), jit = r(-1, 1) * [0.012, 0.022, 0.03, 0.045][layer];
    let c = colour(t + jit);
    c = mix(c, jit > 0 ? "#fff3d6" : "#5a2a2c", Math.abs(r(0, 1)) * [0.05, 0.12, 0.2, 0.3][layer]);
    c = "#" + hex(c).map((v) => Math.min(15, Math.round(v / 17)).toString(16)).join("");
    let prev = null, first = null, len = 0, d = "", n = 0;
    const inStorm = ((lon - storms[0].lon) / storms[0].w) ** 2 + ((lat - storms[0].lat) / storms[0].h) ** 2 < 5;
    const steps = layer < 2 ? 6 : 8, h = [0.045, 0.036, 0.026, 0.024][layer] * r(0.7, 1.3);
    for (let k = 0; k < steps; k++) {
      const p = surf(lat, lon); if (p[2] < 0) break;
      const s = scr(p), q = [Math.round(s[0]), Math.round(s[1])];
      if (layer > 1) { q[0] = f(s[0]); q[1] = f(s[1]); }
      d += prev ? `l${f(q[0] - prev[0])} ${f(q[1] - prev[1])}` : `M${q[0]} ${q[1]}`; if (prev) len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); else first = q;
      prev = q; n++;
      // step along the contour of the field
      const e = 0.004, gy = (field(lat + e, lon) - field(lat - e, lon)) / (2 * e), gx = (field(lat, lon + e) - field(lat, lon - e)) / (2 * e) / Math.cos(lat);
      const m = Math.hypot(gx, gy) || 1;
      lon += (h * gy / m) / Math.max(0.3, Math.cos(lat)); lat -= h * gx / m;
    }
    const tight = !inStorm && Math.hypot(prev[0] - first[0], prev[1] - first[1]) < len * 0.8; // lone curls read as scribbles
    if (n > 2 && !tight) groups.set(c, (groups.get(c) || "") + d.replace(/ -/g, "-"));
  }
  for (const [c, d] of groups) push(`<path d="${d}" stroke="${c}" stroke-width="${wid}"${layer < 2 ? ' opacity=".8"' : ""}/>`);
}
push(`</g>`);

// ---- shadow of the rings on the cloud tops
// (for each meridian, bisect for the latitude whose sunward ray crosses the ring plane at radius rad)
const cross = (rad, lon) => {
  let hi = 0, lo = -1.5;
  const d = (lat) => { const p = surf(lat, lon), t = -dot(N, p) / dot(N, L); return Math.hypot(...p.map((c, i) => c + t * L[i])); };
  for (let i = 0; i < 24; i++) { const m = (hi + lo) / 2; if (d(m) < rad) hi = m; else lo = m; }
  return hi;
};
const strip = (ra, rb, op) => {
  const A = [], B = [];
  for (let i = 0; i <= 60; i++) {
    const lon = lerp(-1.75, 1.75, i / 60);
    A.push(scr(surf(cross(ra, lon), lon))); B.unshift(scr(surf(cross(rb, lon), lon)));
  }
  push(`<path d="${poly(A.concat(B))}Z" fill="#23121c" opacity="${op}"/>`);
};
push(`<g filter="url(#soft)">`);
strip(1.36, 1.5, 0.3); strip(1.5, 1.7, 0.72); strip(1.705, 1.93, 0.66); strip(1.995, 2.17, 0.5); strip(2.185, 2.29, 0.4);
push(`</g>`);

// ---- moons and the shadows they drop
const moons = [
  { lat: 0.84, lon: 0.34, t: 0.62, s: 0.062, g: "moon" },
  { lat: 0.2, lon: -0.36, t: 1.05, s: 0.034, g: "moon2" },
];
for (const m of moons) {
  const p = surf(m.lat, m.lon), pts = [];
  const u = unit([L[1], -L[0], 0]), v = [L[1] * u[2] - L[2] * u[1], L[2] * u[0] - L[0] * u[2], L[0] * u[1] - L[1] * u[0]];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, q = p.map((c, k) => c + m.t * L[k] + m.s * (Math.cos(a) * u[k] + Math.sin(a) * v[k]));
    const h = cast(q); if (h) pts.push(scr(h));
  }
  push(`<path d="${poly(pts)}Z" fill="#160a12" opacity="0.93" stroke="#160a12" stroke-opacity="0.35" stroke-width="5"/>`);
}
push(`<circle r="${R + 1}" fill="url(#shade)"/><circle r="${R + 1}" fill="url(#limb)"/></g>`);
push(`<path d="M${f(-R * 0.42)} ${f(R * 0.907)}A${R} ${R} 0 0 1 ${f(R * 0.35)} ${f(-R * 0.937)}" fill="none" stroke="url(#rim)" stroke-width="2"/>`);

push(`<g fill="none">`); drawRings(0, Math.PI); push(`</g>`);
if (front.length > 2) push(`<path d="${poly(front)}" fill="none" stroke="#10171b" stroke-width="7" filter="url(#pen)"/>`);
for (const m of moons) {
  const p = surf(m.lat, m.lon), c = scr(p.map((q, k) => q + m.t * L[k]));
  push(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(m.s * R)}" fill="url(#${m.g})"/>`);
}
push(`</g>`);
// a far moon on its own, upper right
push(`<g transform="translate(1042 640) scale(1.25) rotate(${ROLL})"><circle r="27" fill="url(#moon)"/><g fill="#7d7468" opacity="0.45"><circle cx="-9" cy="-3" r="4.4"/><circle cx="2" cy="-13" r="2.6"/><circle cx="-4" cy="10" r="3.2"/><circle cx="-16" cy="6" r="2"/></g></g>`);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.13"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 131</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
