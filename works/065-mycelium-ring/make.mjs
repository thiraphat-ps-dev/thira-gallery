// 065 — Mycelium Ring
// Space colonisation: thousands of food points pull hyphae out from a few spores; each attractor steers its nearest tip until reached.
// Thickness follows how many tips a strand feeds.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 6515;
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

const CX = 600, CY = 400;
const INFL = 70, KILL = 9, STEP = 5;
// food: denser in a ring (the fairy ring), thinner inside, ragged outer edge
const food = [];
while (food.length < 3200) {
  const x = r(-40, W + 40), y = r(-40, H + 40);
  const d = Math.hypot((x - CX) / 1.25, y - CY);
  const ring = Math.exp(-(((d - 270) / 70) ** 2));
  if (rand() < 0.08 + ring * 0.9 && d < 380 + Math.sin(Math.atan2(y - CY, x - CX) * 7) * 20) food.push({ x, y, alive: true });
}
const nodes = []; // {x, y, p}
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2 + r(-0.3, 0.3);
  nodes.push({ x: CX + Math.cos(a) * r(10, 40), y: CY + Math.sin(a) * r(10, 40), p: -1 });
}
// spatial hash on nodes for nearest-node lookups
const CELL = INFL, gw = Math.ceil((W + 200) / CELL), grid = new Map();
const key = (x, y) => Math.floor((x + 100) / CELL) + Math.floor((y + 100) / CELL) * gw;
const addNode = (n) => { nodes.length; const k = key(n.x, n.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(nodes.length - 1); };
for (let i = 0; i < nodes.length; i++) { const k = key(nodes[i].x, nodes[i].y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }

for (let it = 0; it < 400; it++) {
  const pull = new Map();
  let alive = 0;
  for (const a of food) {
    if (!a.alive) continue;
    alive++;
    let best = -1, bd = INFL * INFL;
    const cx = Math.floor((a.x + 100) / CELL), cy = Math.floor((a.y + 100) / CELL);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const list = grid.get(cx + dx + (cy + dy) * gw);
      if (!list) continue;
      for (const i of list) {
        const n = nodes[i], d2 = (n.x - a.x) ** 2 + (n.y - a.y) ** 2;
        if (d2 < bd) { bd = d2; best = i; }
      }
    }
    if (best < 0) continue;
    if (bd < KILL * KILL) { a.alive = false; continue; }
    const n = nodes[best], d = Math.sqrt(bd);
    const v = pull.get(best) ?? [0, 0];
    v[0] += (a.x - n.x) / d; v[1] += (a.y - n.y) / d;
    pull.set(best, v);
  }
  if (!alive || !pull.size) break;
  for (const [i, v] of pull) {
    const m = Math.hypot(v[0], v[1]) || 1, n = nodes[i];
    const nn = { x: n.x + (v[0] / m) * STEP + r(-0.8, 0.8), y: n.y + (v[1] / m) * STEP + r(-0.8, 0.8), p: i };
    nodes.push(nn); addNode(nn);
  }
}

// thickness from descendant tip counts
const N = nodes.length, load = new Float64Array(N).fill(1);
for (let i = N - 1; i >= 0; i--) if (nodes[i].p >= 0) load[nodes[i].p] += load[i];
const widths = [0.5, 0.8, 1.2, 1.8, 2.6, 3.6];
const cols = ["#f6ecd6", "#ecd9b0", "#e1bf86", "#d29e5c", "#b97a3b", "#965a26"];
const buckets = widths.map(() => []);
for (let i = 0; i < N; i++) {
  const n = nodes[i];
  if (n.p < 0) continue;
  const q = nodes[n.p];
  const wi = Math.min(widths.length - 1, Math.floor(Math.log(load[i]) / Math.log(4.5)));
  buckets[wi].push(`M${f(q.x)} ${f(q.y)}L${f(n.x)} ${f(n.y)}`);
}
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Mycelium Ring</title>
<defs>
  <radialGradient id="soil" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#2a1d14"/><stop offset="1" stop-color="#0c0806"/></radialGradient>
  <filter id="glow"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#soil)"/>`);
// soil specks
let sp = "";
for (let i = 0; i < 700; i++) sp += `M${f(r(0, W))} ${f(r(0, H))}h0`;
out.push(`<path d="${sp}" stroke="#4a3626" stroke-width="2" stroke-linecap="round" opacity="0.6"/>`);
out.push(`<g fill="none" stroke-linecap="round">`);
// glow under the thick strands only
out.push(`<path d="${buckets.slice(2).flat().join("")}" stroke="#ffb45c" stroke-width="7" opacity="0.18" filter="url(#glow)"/>`);
buckets.forEach((ds, wi) => out.push(`<path d="${ds.join("")}" stroke="${cols[wi]}" stroke-width="${widths[wi]}" opacity="${wi ? 0.95 : 0.7}"/>`));
out.push(`</g>`);
// tips
let tips = "";
const hasChild = new Uint8Array(N);
for (const n of nodes) if (n.p >= 0) hasChild[n.p] = 1;
for (let i = 0; i < N; i++) if (!hasChild[i] && rand() < 0.5) tips += `M${f(nodes[i].x)} ${f(nodes[i].y)}h0`;
out.push(`<path d="${tips}" stroke="#fff6e0" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>`);
out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 065</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${N} nodes)`);
