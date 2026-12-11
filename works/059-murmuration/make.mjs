// 059 — Murmuration
// Reynolds boids (separation, alignment, cohesion) chasing a wandering roost point; each bird leaves a fading trail across a dusk sky.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 5909;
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

const N = 210;
const boids = Array.from({ length: N }, () => {
  const a = r(0, Math.PI * 2);
  return { x: r(450, 750), y: r(250, 400), vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, side: rand() < 0.5, trail: [] };
});
const MAXV = 5.2, MINV = 2.6;
const WARM = 260, RUN = 260, EVERY = 3;
for (let t = 0; t < WARM + RUN; t++) {
  // the roost point loops on a lissajous so the flock folds and stretches
  const gx = 660 + Math.sin(t * 0.011) * 330, gy = 330 + Math.sin(t * 0.017 + 1) * 150;
  for (const b of boids) {
    let ax = 0, ay = 0, cx = 0, cy = 0, vx = 0, vy = 0, n = 0;
    for (const o of boids) {
      if (o === b) continue;
      const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 42 * 42) {
        n++; cx += o.x; cy += o.y; vx += o.vx; vy += o.vy;
        if (d2 < 16 * 16) { const d = Math.sqrt(d2) + 0.01; ax -= (dx / d) * (16 - d) * 0.09; ay -= (dy / d) * (16 - d) * 0.09; }
      }
    }
    if (n) {
      ax += (cx / n - b.x) * 0.006 + (vx / n - b.vx) * 0.035;
      ay += (cy / n - b.y) * 0.006 + (vy / n - b.vy) * 0.035;
    }
    // each bird follows one of two roosts, which splits and rejoins the flock; plus a little gusting noise
    const k = b.side ? 1 : -1;
    ax += (gx + k * Math.cos(t * 0.02) * 140 - b.x) * 0.0011 + r(-0.25, 0.25);
    ay += (gy + k * Math.sin(t * 0.023) * 90 - b.y) * 0.0011 + r(-0.25, 0.25);
    b.vx += ax; b.vy += ay;
    const s = Math.hypot(b.vx, b.vy), cl = Math.max(MINV, Math.min(MAXV, s));
    b.vx *= cl / s; b.vy *= cl / s;
  }
  for (const b of boids) {
    b.x += b.vx; b.y += b.vy;
    if (t >= WARM && t % EVERY === 0) b.trail.push([b.x, b.y]);
  }
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Murmuration</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3b3f6b"/><stop offset="0.45" stop-color="#9c7a9e"/><stop offset="0.78" stop-color="#f0b48a"/><stop offset="1" stop-color="#f7d6a0"/>
  </linearGradient>
  <radialGradient id="sun" cx="0.72" cy="0.92" r="0.35"><stop offset="0" stop-color="#fff1c9" stop-opacity="0.9"/><stop offset="1" stop-color="#fff1c9" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>`);

// Trails split into four age buckets: oldest faintest
const AGES = 4;
const buckets = Array.from({ length: AGES }, () => []);
for (const b of boids) {
  const T = b.trail, len = T.length, seg = Math.ceil(len / AGES);
  for (let k = 0; k < AGES; k++) {
    const part = T.slice(k * seg, Math.min(len, (k + 1) * seg + 1));
    if (part.length < 2) continue;
    let d = `M${f(part[0][0])} ${f(part[0][1])}l`;
    for (let i = 1; i < part.length; i++) d += `${f(part[i][0] - part[i - 1][0])} ${f(part[i][1] - part[i - 1][1])} `;
    buckets[k].push(d.trimEnd());
  }
}
buckets.forEach((ds, k) => out.push(`<path d="${ds.join("")}" fill="none" stroke="#1d1a2b" stroke-width="${f(0.5 + k * 0.25)}" stroke-linecap="round" stroke-linejoin="round" opacity="${f((0.12 + k * 0.12) * 100) / 100}"/>`));

// the birds themselves: small chevrons at their final positions
let birds = "";
for (const b of boids) {
  const a = Math.atan2(b.vy, b.vx), c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => `${f(b.x + u * c - v * s)} ${f(b.y + u * s + v * c)}`;
  birds += `M${P(-5, -5)}L${P(2, 0)}L${P(-5, 5)}L${P(-2, 0)}Z`;
}
out.push(`<path d="${birds}" fill="#161322"/>`);

// treeline silhouette: rounded crowns over a low hill
const trees = Array.from({ length: 110 }, () => ({ x: r(-20, W + 20), rad: r(6, 22) * (rand() < 0.15 ? 1.6 : 1) }));
let ridge = `M0 ${H}`;
for (let x = 0; x <= W; x += 4) {
  const base = 770 + Math.sin(x / 170) * 10 + Math.sin(x / 53) * 3;
  let top = base;
  for (const t of trees) { const dx = x - t.x; if (Math.abs(dx) < t.rad) top = Math.min(top, base - Math.sqrt(t.rad * t.rad - dx * dx) * 1.15); }
  ridge += `L${x} ${f(top)}`;
}
out.push(`<path d="${ridge}L${W} ${H}Z" fill="#1a1626"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 059</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
