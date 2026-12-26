// 142 — Inside-Out Disk
// The hyperbolic plane tiled by triangles with angles of 90, 60 and 180/7 degrees, drawn in the
// Poincare disk. Every triangle is a mirror image of its neighbours, so all of them are the same
// size in that geometry. The gold ring is infinity, and outside it the same tiling is reflected
// back out in the opposite colours.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14201;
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

const out = [];
const push = (s) => out.push(s);

const INK = "#0f2f2c", BONE = "#efe3c8";
const CX = 600, CY = 400, R = 292;
// complex helpers and geodesic reflections
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const conj = (a) => [a[0], -a[1]], abs2 = (a) => a[0] * a[0] + a[1] * a[1];
const div = (a, b) => { const d = abs2(b), q = mul(a, conj(b)); return [q[0] / d, q[1] / d]; };
const mob = (z, a) => div(sub(z, a), sub([1, 0], mul(conj(a), z)));      // a -> 0
const bom = (z, a) => div([z[0] + a[0], z[1] + a[1]], [1 + mul(conj(a), z)[0], mul(conj(a), z)[1]]);
// reflect z in the geodesic through p and q: move p to 0, reflect in the line, move back
const mirror = (z, p, q) => {
  const w = mob(z, p), u = mob(q, p), m = abs2(u), u2 = mul(u, u);
  const t = mul(conj(w), [u2[0] / m, u2[1] / m]);
  return bom(t, p);
};
const geo = (p, q, n) => {
  const u = mob(q, p), d = Math.atanh(Math.sqrt(abs2(u))), e = Math.sqrt(abs2(u)), pts = [];
  for (let i = 0; i < n; i++) { const t = Math.tanh((d * i) / n) / e; pts.push(bom([u[0] * t, u[1] * t], p)); }
  return pts;
};
// fundamental (2,3,7) triangle: O at the 7-fold centre, V the 3-fold corner, M the edge midpoint
const A = Math.PI / 7, B = Math.PI / 3;
const cosh = (x) => Math.acosh(x);
const dV = cosh(1 / (Math.tan(A) * Math.tan(B))), dM = cosh(Math.cos(B) / Math.sin(A));
const at = (d, t) => { const e = Math.tanh(d / 2); return [e * Math.cos(t), e * Math.sin(t)]; };
const shift = [0.2, -0.13], rot = 0.3;
const place = (z) => mob(mul(z, [Math.cos(rot), Math.sin(rot)]), shift);
const first = [[0, 0], at(dV, 0), at(dM, A)].map(place);

const seen = new Set(), tris = [];
let layer = [{ t: first, s: 0 }];
const key = (t) => { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3; return `${Math.round(x * 3e4)},${Math.round(y * 3e4)}`; };
seen.add(key(first));
while (layer.length) {
  const next = [];
  for (const T of layer) {
    tris.push(T);
    for (let i = 0; i < 3; i++) {
      const p = T.t[(i + 1) % 3], q = T.t[(i + 2) % 3], t = T.t.slice();
      t[i] = mirror(T.t[i], p, q);
      const size = Math.max(Math.hypot(...sub(t[0], t[1])), Math.hypot(...sub(t[1], t[2]))) * R;
      if (size < 4.2) continue;
      const k = key(t);
      if (seen.has(k)) continue;
      seen.add(k); next.push({ t, s: 1 - T.s });
    }
  }
  layer = next;
}
const P = ([x, y]) => `${f(CX + x * R)} ${f(CY + y * R)}`;
const inv = (z) => { const m = abs2(z) || 1e-9; return [z[0] / m, z[1] / m]; };
const line = (pts) => {                                                    // relative path, rounded without drift
  let px = f(CX + pts[0][0] * R), py = f(CY + pts[0][1] * R), d = `M${px} ${py}`, first = true;
  for (const [x, y] of pts.slice(1)) { const a = f(CX + x * R), b = f(CY + y * R), u = f(a - px), v = f(b - py); if (u || v) { d += `${first ? "l" : u < 0 ? "" : " "}${u}${v < 0 ? "" : " "}${v}`; first = false; } px = a; py = b; }
  return d.replace(/([ l-])0\./g, "$1.");
};
const poly = (pts) => line(pts) + "z";
const edge = (p, q, k = 1) => { const len = Math.hypot(...sub(p, q)) * R * k; return geo(p, q, Math.max(1, Math.min(12, Math.round(len / 16)))); };
const onScreen = (pts) => pts.some(([x, y]) => Math.abs(x * R) < 640 && Math.abs(y * R) < 440);

let ins = "", outs = "";
const gold = {}, stars = [], starsOut = [];
const seenV = new Set();
const addGold = (w, s) => { const k = w < 0.35 ? 0.3 : w < 0.7 ? 0.5 : w < 1.2 ? 0.9 : w < 2 ? 1.5 : w < 3 ? 2.4 : 3.4; gold[k] = (gold[k] ?? "") + s; };
let innerHolds = 0;
for (const { t, s } of tris) {
  const [o, v, m] = t;
  const loop = (k) => [...edge(o, v, k), ...edge(v, m, k), ...edge(m, o, k)];
  const mid = [(o[0] + v[0] + m[0]) / 3, (o[1] + v[1] + m[1]) / 3], depth = 1 - abs2(mid);
  if (s === 0) ins += poly(loop(1));
  const big = loop(3).map(inv);
  const holds = (() => { const c = (a, b) => a[0] * b[1] - a[1] * b[0]; const l = loop(1); let k = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; k += Math.atan2(c(a, b), a[0] * b[0] + a[1] * b[1]); } return Math.abs(k) > 3; })();
  if (holds) innerHolds = s;
  if (s === 1 && onScreen(big)) outs += poly(big);
  const k = `${Math.round(o[0] * 1e4)},${Math.round(o[1] * 1e4)}`;
  if (!seenV.has(k)) { seenV.add(k); stars.push({ o, v, m }); }
  // gold along the heptagon sides (V to M), thinning towards infinity
  if (s) continue;
  const side = [...edge(v, m), m], sideO = [...edge(v, m, 3), m].map(inv);
  addGold(depth * 3, line(side));
  if (onScreen(sideO)) addGold(depth * 3 / abs2(mid), line(sideO));
}
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Inside-Out Disk</title>
<defs>
<linearGradient id="au" gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="1000" y2="800"><stop offset="0" stop-color="#f7dd92"/><stop offset="0.35" stop-color="#c9962f"/><stop offset="0.55" stop-color="#f3d27a"/><stop offset="0.8" stop-color="#a87420"/><stop offset="1" stop-color="#e8c264"/></linearGradient>
<radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="730"><stop offset="0.4" stop-color="#061412" stop-opacity="0.75"/><stop offset="0.52" stop-color="#061412" stop-opacity="0.32"/><stop offset="0.75" stop-color="#061412" stop-opacity="0.1"/><stop offset="1" stop-color="#061412" stop-opacity="0.35"/></radialGradient>
<radialGradient id="lens" cx="0.4" cy="0.34" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#03110f" stop-opacity="0.3"/></radialGradient>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 -1 0.62"/></filter>
</defs>`);
// outside: the triangle that contains the centre is turned inside out and becomes the background
push(`<rect width="${W}" height="${H}" fill="${innerHolds === 1 ? INK : BONE}"/>`);
push(`<path d="${outs}" fill="${innerHolds === 1 ? BONE : INK}" fill-rule="evenodd"/>`);
push(`<path fill-rule="evenodd" d="M0 0H${W}V${H}H0ZM${CX - R} ${CY}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z" fill="url(#vig)"/>`);
push(`<circle cx="${CX}" cy="${CY}" r="${R}" fill="${BONE}"/><path d="${ins}" fill="${INK}"/>`);
push(`<circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#lens)"/>`);
push(`<g fill="none" stroke="url(#au)" stroke-linecap="round" stroke-linejoin="round">${Object.entries(gold).map(([w, d]) => `<path stroke-width="${w}" d="${d}"/>`).join("\n")}</g>`);
// a gold flower set at every seven-fold centre that is big enough to hold it
let fl = "", eye = "";
for (const { o, v, m } of stars) {
  for (const side of [0, 1]) {
    const ring = [];
    const u = mob(v, o), e = Math.sqrt(abs2(u)), a0 = Math.atan2(u[1], u[0]);
    for (let i = 0; i < 84; i++) { const a = a0 + (i / 84) * Math.PI * 2, q = 0.075 + 0.075 * Math.abs(Math.cos(3.5 * (a - a0))) ** 0.8; ring.push(bom([q * Math.cos(a), q * Math.sin(a)], o)); }
    const g = side ? ring.map(inv) : ring;
    if (side && abs2(o) < 0.1) continue;
    const xs = g.map((p) => p[0] * R), w = Math.max(...xs) - Math.min(...xs);
    if (w < 6 || !onScreen(g)) continue;
    const st = w > 60 ? 1 : w > 25 ? 2 : w > 9 ? 3 : 6;
    fl += poly(g.filter((_, i) => i % st === 0));
    if (w > 14) { const c = side ? inv(o) : o; eye += `<circle cx="${f(CX + c[0] * R)}" cy="${f(CY + c[1] * R)}" r="${f(w * 0.1)}"/>`; }
  }
}
push(`<path d="${fl}" fill="url(#au)" stroke="#5b3a0c" stroke-width="0.6"/><g fill="${INK}">${eye}</g>`);
push(`<circle cx="${CX}" cy="${CY}" r="${R + 3}" fill="none" stroke="#5b3a0c" stroke-width="12"/><circle cx="${CX}" cy="${CY}" r="${R + 3}" fill="none" stroke="url(#au)" stroke-width="9"/><circle cx="${CX}" cy="${CY}" r="${R + 5}" fill="none" stroke="#fff3c8" stroke-width="1.2" opacity="0.7"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.16"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#f0e6cf" opacity="0.4">thira-gallery · 142</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
