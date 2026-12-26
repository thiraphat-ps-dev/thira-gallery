// 122 — Concrete Noon
// Brutalist housing towers in hard sun. A small ray caster fires one ray at each half pixel and a second
// one at the sun, so every balcony shadow is true; the result is cut into four flat inks and traced to paths.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12207;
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
const f = (n) => Math.round(n * 10) / 10;

const SKY = "#ee5a36", LIT = "#fbead0", SHADE = "#7c2f4a", DEEP = "#2a1230", ACC = "#ffc23d";

// Camera: level lens with a raised horizon, so verticals stay vertical
const F = 800, HY = 690, EYE = 7, YAW = 0.66;
const fwd = [Math.sin(YAW), 0, Math.cos(YAW)], rgt = [Math.cos(YAW), 0, -Math.sin(YAW)];
const world = (xc, zc) => [rgt[0] * xc + fwd[0] * zc, rgt[2] * xc + fwd[2] * zc]; // camera ground coords -> world x,z
const project = (x, y, z) => {
  const zc = fwd[0] * x + fwd[2] * z, xc = rgt[0] * x + rgt[2] * z;
  return [600 + (F * xc) / zc, HY - (F * (y - EYE)) / zc];
};
const norm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const SUN = norm([0.62, 0.8, -0.56]);

// Scene: groups of boxes [x0,y0,z0,x1,y1,z1,material] and upright cylinders {c:[x,z,r,y0,y1]}
const groups = [];
const FL = 3; // floor height
function group(items) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const q of items) {
    const a = q.c ? [q.c[0] - q.c[2], q.c[3], q.c[1] - q.c[2], q.c[0] + q.c[2], q.c[4], q.c[1] + q.c[2]] : q;
    for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], a[k]); b[k + 3] = Math.max(b[k + 3], a[k + 3]); }
  }
  groups.push({ b, items });
}
// Slab tower with deep balconies on the sun side and a blind, slotted flank
function tower(x, z, wx, wz, floors, o = {}) {
  const t = [], h = floors * FL, d = o.d ?? 1.7, bay = o.bay ?? 4.2, n = Math.round(wx / bay), bw = wx / n;
  t.push([x, 0, z, x + wx, h, z + wz, 1]);
  for (let k = 0; k <= n; k++) t.push([x + k * bw - 0.22, 5, z - d, x + k * bw + 0.22, h + 1, z, 0]);
  for (let i = 1; i <= floors; i++) {
    const y = 5 + (i - 1) * FL; if (y > h) break;
    t.push([x - 0.2, y, z - d, x + wx + 0.2, y + 0.35, z, 0]);
    for (let k = 0; k < n; k++) if ((k + i * (o.skip ?? 1)) % 3 !== 0) t.push([x + k * bw, y, z - d - 0.12, x + (k + 1) * bw, y + 1.25, z - d + 0.12, 0]);
  }
  // flank: stacked hoods over slot windows
  for (let i = 2; i < floors; i++) for (let k = 0; k < (o.slots ?? 2); k++) {
    const zz = z + wz * ((k + 0.5) / (o.slots ?? 2)), y = 5 + (i - 1) * FL;
    t.push([x - 0.9, y + 1.9, zz - 1.3, x, y + 2.25, zz + 1.3, 0]);
  }
  t.push([x - 0.5, h, z - d - 0.3, x + wx + 0.5, h + 1.4, z + wz + 0.5, 0]);
  t.push([x + wx * 0.25, h, z + wz * 0.25, x + wx * 0.7, h + 6, z + wz * 0.75, 0]);
  if (o.tank) t.push({ c: [x + wx * 0.48, z + wz * 0.5, 3.1, h + 6, h + 10.5] });
  group(t);
}
function drum(x, z, r, floors) {
  const t = [], h = floors * FL + 5;
  t.push({ c: [x, z, r, 0, h], m: 2 });
  for (let i = 0; i <= floors; i++) t.push({ c: [x, z, r + 1.5, 5 + i * FL, 6.35 + i * FL] });
  t.push({ c: [x, z, r * 0.55, h, h + 9] });
  group(t);
}
const at = (xc, zc) => world(xc, zc);
{ const [x, z] = at(-8, 44); tower(x, z, 16.8, 17, 30, { slots: 3 }); }
{ const [x, z] = at(13, 86); tower(x, z, 21, 13, 21, { bay: 4.2, skip: 2, tank: 1 }); }
{ const [x, z] = at(67, 109); drum(x, z, 9, 26); }
{ const [x, z] = at(-96, 215); tower(x, z, 64, 13, 10, { bay: 4.6, slots: 2 }); }
{ const t = []; for (let k = 0; k < 26; k++) { const [x, z] = at(-330 + k * 27 + rand() * 9, 420 + rand() * 60); t.push([x, 0, z, x + 12 + rand() * 16, 12 + rand() * 26, z + 14, 1]); } group(t); }
{ const [x, z] = at(-95, 150); tower(x, z, 20, 16, 25, { slots: 3, tank: 1 }); }
// Street in the air, on splayed piers, joining the first two towers
{
  const [ax, az] = at(-8, 44), [bx, bz] = at(13, 86), y = 26, t = [];
  const x0 = ax + 16.8, z0 = az + 5;
  t.push([x0, y, z0, x0 + 74, y + 0.6, z0 + 4, 0], [x0, y + 0.6, z0, x0 + 74, y + 1.9, z0 + 0.25, 0], [x0, y + 3.6, z0 - 0.4, x0 + 74, y + 4.1, z0 + 4.4, 0]);
  for (let k = 0; k < 15; k++) t.push([x0 + k * 5, y, z0, x0 + k * 5 + 0.4, y + 3.8, z0 + 0.4, 0]);
  for (const k of [18, 46]) t.push([x0 + k, 0, z0 + 0.6, x0 + k + 2.4, y, z0 + 3.4, 0]);
  group(t);
}
// Low podium with stairs, and one tower off to the right that only its shadow gives away
{ const [x, z] = at(24, 60); const t = []; for (let k = 0; k < 6; k++) t.push([x + k * 0.8, 0, z + k * 0.8, x + 40, 0.5 + k * 0.5, z + 14, 0]); group(t); }

function hitBox(b, o, d, best) {
  let t0 = 1e-4, t1 = best, ax = -1;
  for (let k = 0; k < 3; k++) {
    const inv = 1 / d[k]; let a = (b[k] - o[k]) * inv, c = (b[k + 3] - o[k]) * inv;
    if (a > c) { const s = a; a = c; c = s; }
    if (a > t0) { t0 = a; ax = k; }
    if (c < t1) t1 = c;
    if (t0 > t1) return null;
  }
  return ax < 0 ? null : [t0, ax];
}
function hitCyl(q, o, d, best) {
  const [cx, cz, r, y0, y1] = q, ox = o[0] - cx, oz = o[2] - cz;
  const a = d[0] * d[0] + d[2] * d[2], b = ox * d[0] + oz * d[2], c = ox * ox + oz * oz - r * r, D = b * b - a * c;
  let res = null;
  if (D > 0) { const t = (-b - Math.sqrt(D)) / a, y = o[1] + d[1] * t; if (t > 1e-4 && t < best && y > y0 && y < y1) { res = [t, 3, (ox + d[0] * t) / r, (oz + d[2] * t) / r]; best = t; } }
  for (const y of [y0, y1]) { const t = (y - o[1]) / d[1]; if (t > 1e-4 && t < best) { const x = ox + d[0] * t, z = oz + d[2] * t; if (x * x + z * z < r * r) { res = [t, 1]; best = t; } } }
  return res;
}
function cast(o, d, any) {
  let best = 1e6, hit = null;
  for (const g of groups) {
    const inside = g.b[0] < o[0] && o[0] < g.b[3] && g.b[1] < o[1] && o[1] < g.b[4] && g.b[2] < o[2] && o[2] < g.b[5];
    if (!inside && !hitBox(g.b, o, d, best)) continue;
    for (const q of g.items) {
      const h = q.c ? hitCyl(q.c, o, d, best) : hitBox(q, o, d, best);
      if (h) { if (any) return true; best = h[0]; hit = { t: h[0], ax: h[1], nx: h[2], nz: h[3], q }; }
    }
  }
  return any ? false : hit;
}

// 0 sky, 1 lit, 2 shade, 3 deep
const SS = 3, gw = W * SS, gh = H * SS, grid = new Uint8Array(gw * gh);
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
  const u = (i + 0.5) / SS - 600, v = HY - (j + 0.5) / SS;
  const d = [fwd[0] * F + rgt[0] * u + 1e-7, v + 1e-7, fwd[2] * F + rgt[2] * u + 1e-7], o = [0, EYE, 0];
  let h = cast(o, d), c = 0;
  const tg = v < 0 ? -EYE / v : 1e9;
  if (h && h.t < tg) {
    const p = [d[0] * h.t, EYE + d[1] * h.t, d[2] * h.t];
    let n = [0, 0, 0], deep = false;
    if (h.ax === 3) {
      n = [h.nx, 0, h.nz];
      if (h.q.m === 2) { const a = Math.atan2(h.nz, h.nx) * 9 / Math.PI * 2; if (((a % 1) + 1) % 1 < 0.72) deep = true; }
    } else {
      n[h.ax] = d[h.ax] > 0 ? -1 : 1;
      if (n[1] < 0) deep = true;
      if (h.q[6] === 1 && p[1] > 5) {
        const y = (p[1] - 5) % FL, g = h.q;
        if (h.ax === 2) { const x = ((p[0] - g[0]) % 2.1 + 2.1) % 2.1; if (y > 0.6 && y < 2.6 && x > 0.35) deep = true; }
        if (h.ax === 0) { const L = g[5] - g[2], s = L / Math.round(L / 6); const z = ((p[2] - g[2]) % s); if (y > 0.9 && y < 1.95 && Math.abs(z - s / 2) < 1.2 && p[1] < g[4] - 3) deep = true; }
      } else if (h.q[6] === 1 && p[1] < 4.4 && h.ax === 2) deep = true;
    }
    if (deep) c = 3;
    else {
      const l = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
      c = l > 0.02 && !cast([p[0] + n[0] * 0.01, p[1] + n[1] * 0.01, p[2] + n[2] * 0.01], SUN, true) ? 1 : 2;
    }
  } else if (tg < 1e8) {
    const p = [d[0] * tg, 0.001, d[2] * tg];
    c = cast(p, SUN, true) ? 2 : 1;
  }
  grid[j * gw + i] = c;
}

// Trace the edges of a mask into closed loops, then simplify them (Douglas-Peucker)
function trace(test) {
  const on = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && test(grid[y * gw + x]);
  const next = new Map(), K = (x, y) => y * (gw + 1) + x;
  const add = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (on(x, y)) {
    if (!on(x, y - 1)) add(K(x, y), K(x + 1, y));
    if (!on(x + 1, y)) add(K(x + 1, y), K(x + 1, y + 1));
    if (!on(x, y + 1)) add(K(x + 1, y + 1), K(x, y + 1));
    if (!on(x - 1, y)) add(K(x, y + 1), K(x, y));
  }
  let d = "";
  for (const [s] of next) {
    while (next.get(s)?.length) {
      const pts = []; let c = s;
      do { pts.push([c % (gw + 1), Math.floor(c / (gw + 1))]); const l = next.get(c); c = l.pop(); } while (c !== s && next.get(c)?.length);
      let area = 0; for (let k = 0; k < pts.length; k++) { const [a, b] = [pts[k], pts[(k + 1) % pts.length]]; area += a[0] * b[1] - b[0] * a[1]; }
      if (Math.abs(area) < 40) continue;
      const q = simplify(pts); if (q.length < 3) continue;
      let px = 0, py = 0; d += "M";
      q.forEach((p, k) => { const x = Math.round(p[0] * 10 / SS), y = Math.round(p[1] * 10 / SS); d += k ? `${k > 1 || x - px < 0 ? "" : ""}${k === 1 ? "l" : " "}${x - px} ${y - py}` : `${x} ${y}`; px = x; py = y; });
      d += "z";
    }
  }
  return d;
}
function simplify(pts, eps = 1.45) {
  let far = 0, fd = 0; pts.forEach((p, i) => { const q = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (q > fd) { fd = q; far = i; } });
  const run = (a) => {
    const keep = new Uint8Array(a.length); keep[0] = keep[a.length - 1] = 1; const st = [[0, a.length - 1]];
    while (st.length) {
      const [s, e] = st.pop(); const [x0, y0] = a[s], [x1, y1] = a[e], L = Math.hypot(x1 - x0, y1 - y0) || 1; let m = 0, k = -1;
      for (let i = s + 1; i < e; i++) { const q = Math.abs((a[i][0] - x0) * (y1 - y0) - (a[i][1] - y0) * (x1 - x0)) / L; if (q > m) { m = q; k = i; } }
      if (m > eps) { keep[k] = 1; st.push([s, k], [k, e]); }
    }
    return a.filter((_, i) => keep[i]);
  };
  return [...run(pts.slice(0, far + 1)).slice(0, -1), ...run([...pts.slice(far), pts[0]]).slice(0, -1)];
}

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Concrete Noon</title>
<defs><filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .07  0 0 0 0 .18  0 0 0 -1.3 .74"/></filter></defs>
<rect width="${W}" height="${H}" fill="${SKY}"/>
<g transform="scale(.1)">
<path d="${trace((c) => c > 0)}" fill="${SHADE}" fill-rule="evenodd"/>
<path d="${trace((c) => c === 1)}" fill="${LIT}" fill-rule="evenodd"/>
<path d="${trace((c) => c === 3)}" fill="${DEEP}" fill-rule="evenodd"/>
</g>`);

// People crossing the plaza, each with the shadow the same sun gives them
function person(xc, zc, col, s = 1) {
  const [x, z] = world(xc, zc), base = project(x, 0, z), head = project(x, 1.75 * s, z), h = base[1] - head[1];
  const k = 1.75 * s / SUN[1], tip = project(x - SUN[0] * k, 0, z - SUN[2] * k);
  push(`<path d="M${f(base[0] - h * 0.1)} ${f(base[1])}L${f(tip[0])} ${f(tip[1])}L${f(base[0] + h * 0.12)} ${f(base[1])}z" fill="${SHADE}"/>`);
  push(`<g transform="translate(${f(base[0])} ${f(base[1])}) scale(${f(h) / 100})"><path d="M-12 -45L-20 0h11l9 -34l8 34h11L12 -45z" fill="${DEEP}"/><path d="M-15 -80Q0 -88 15 -80L18 -38H-18z" fill="${col}"/><circle cy="-93" r="9" fill="${DEEP}"/></g>`);
}
person(-24, 66, ACC); person(-36, 68, DEEP); person(30, 68, DEEP); person(31.6, 68.4, ACC, 0.62); person(-52, 92, DEEP);
// Swifts
const bird = (x, y, s) => push(`<path d="M${x} ${y}q${-9 * s} ${-9 * s} ${-22 * s} ${-7 * s}q${13 * s} ${3 * s} ${21 * s} ${13 * s}q${10 * s} ${-9 * s} ${24 * s} ${-9 * s}q${-15 * s} ${-4 * s} ${-23 * s} ${3 * s}z" fill="${DEEP}"/>`);
bird(205, 150, 1.1); bird(262, 112, 0.75); bird(150, 205, 0.6);

push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".2"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${DEEP}" opacity="0.4">thira-gallery · 122</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
