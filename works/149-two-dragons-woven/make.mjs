// 149 — Two Dragons, Woven
// Two dragon curves, each folded ten times from one straight strip. The second is turned half way
// round and set half a cell off the first, so wherever they overlap every crossing falls exactly
// in the middle of an edge. Horizontal pieces always go over and vertical ones under, and because
// the curve turns at every step this gives a true over-and-under weave.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14901;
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

const ORDER = 10;
const turns = []; for (let i = 0; i < ORDER; i++) { const n = turns.length; turns.push(1); for (let k = n - 1; k >= 0; k--) turns.push(-turns[k]); }
const curve = (x, y, dir) => { const p = [[x, y]], D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let d = dir; for (let i = 0; i <= turns.length; i++) { x += D[d][0]; y += D[d][1]; p.push([x, y]); if (i < turns.length) d = (d + (turns[i] > 0 ? 1 : 3)) % 4; } return p; };
const A0 = curve(0, 0, 0);
const box = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
const SHIFT = [20.5, 5.5];
const bA = box(A0), B0 = A0.map(([x, y]) => [bA[0] + bA[2] - x + SHIFT[0], bA[1] + bA[3] - y + SHIFT[1]]);
const b = box([...A0, ...B0]);
const C = Math.min(1120 / (b[2] - b[0]), 720 / (b[3] - b[1])), ox = 600 - (C * (b[0] + b[2])) / 2, oy = 400 - (C * (b[1] + b[3])) / 2;
console.log("cell", C, b);
const P = ([x, y]) => [ox + x * C, oy + y * C];
const mid = (p, i) => [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
// whole ribbon: quarter circles from edge middle to edge middle
const ribbon = (p) => {
  const s = P(p[0]), m = P(mid(p, 0)); let d = `M${f(s[0])} ${f(s[1])}L${f(m[0])} ${f(m[1])}`;
  for (let i = 0; i < p.length - 2; i++) { const q = P(mid(p, i + 1)); d += `A${f(C / 2)} ${f(C / 2)} 0 0 ${turns[i] > 0 ? 1 : 0} ${f(q[0])} ${f(q[1])}`; }
  const e = P(p[p.length - 1]); return d + `L${f(e[0])} ${f(e[1])}`;
};
// the short piece of ribbon around the middle of edge i
const PHI = 0.62;
const piece = (p, i) => {
  const m = mid(p, i), dir = [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]], end = (sgn, turn) => { const along = Math.sin(PHI) / 2, off = ((1 - Math.cos(PHI)) / 2) * turn; return P([m[0] + sgn * dir[0] * along - dir[1] * off, m[1] + sgn * dir[1] * along + dir[0] * off]); };
  const t0 = i > 0 ? turns[i - 1] : 0, t1 = i < turns.length ? turns[i] : 0, a = end(-1, t0), c = end(1, t1), q = P(m), R = f(C / 2);
  return `M${f(a[0])} ${f(a[1])}A${R} ${R} 0 0 ${t0 > 0 ? 1 : 0} ${f(q[0])} ${f(q[1])}A${R} ${R} 0 0 ${t1 > 0 ? 1 : 0} ${f(c[0])} ${f(c[1])}`;
};
const PAPER = "#f4ecd9", INK = [["#16324f", "#2f6690", "#a9cfe0"], ["#8f1d2c", "#e0453a", "#ffc9a8"]];
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Two Dragons, Woven</title>
<defs>
<filter id="pp" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.5 0.7" numOctaves="3" seed="12"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 -1.2 0.72"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>`);
const edges = new Map(); B0.slice(0, -1).forEach((_, i) => edges.set(mid(B0, i).join(), i));
const over = ["", ""]; let count = 0;
for (let i = 0; i < A0.length - 1; i++) { const k = edges.get(mid(A0, i).join()); if (k === undefined) continue; count++; if (A0[i][1] === A0[i + 1][1]) over[0] += piece(A0, i); else over[1] += piece(B0, k); }
console.log("crossings", count);
const dA = ribbon(A0), dB = ribbon(B0);
const lay = (d, k, cap = "butt") => { const w = C * 0.44; return [[INK[k][0], w], [INK[k][1], w * 0.74], [INK[k][2], w * 0.2]].map(([c, q]) => `<path d="${d}" stroke="${c}" stroke-width="${f(q)}" stroke-linecap="${cap}"/>`).join(""); };
push(`<g fill="none" stroke-linejoin="round">`);
push(`<g transform="translate(${f(C * 0.2)} ${f(C * 0.28)})" opacity="0.2"><path d="${dA}" stroke="#4a3520" stroke-width="${f(C * 0.44)}"/><path d="${dB}" stroke="#4a3520" stroke-width="${f(C * 0.44)}"/></g>`);
push(lay(dA, 0)); push(lay(dB, 1));
for (const k of [0, 1]) push(`<path d="${over[k]}" stroke="${PAPER}" stroke-width="${f(C * 0.62)}"/>${lay(over[k], k)}`);
push(`</g>`);
push(`<rect width="${W}" height="${H}" filter="url(#pp)" opacity="0.25"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#2a2320" opacity="0.4">thira-gallery · 149</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
