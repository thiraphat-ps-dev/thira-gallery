// 147 — Three Near Starts
// A long exposure of three double pendulums let go together, their starting angles only a few
// thousandths of a degree apart. Each carries a red, a green or a blue lamp, so while they still
// agree the light adds up to white. Then chaos pulls them apart and the colours separate.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 14701;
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

const L = 184, PX = 600, PY = 398, g = 9.81;
const deriv = ([a, b, u, v]) => {                                  // equal masses, unit rods
  const d = a - b, den = 3 - Math.cos(2 * d);
  return [u, v,
    (-3 * g * Math.sin(a) - g * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (v * v + u * u * Math.cos(d))) / den,
    (2 * Math.sin(d) * (2 * u * u + 2 * g * Math.cos(a) + v * v * Math.cos(d))) / den];
};
const rk = (s, h) => {
  const add = (p, q, k) => p.map((v, i) => v + q[i] * k);
  const k1 = deriv(s), k2 = deriv(add(s, k1, h / 2)), k3 = deriv(add(s, k2, h / 2)), k4 = deriv(add(s, k3, h));
  return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
};
const T = 9.2, DT = 0.0025;
const run = (a0) => { let s = [a0, 2.55, 0, 0]; const p = []; for (let t = 0; t <= T; t += DT) { p.push([PX + L * Math.sin(s[0]), PY + L * Math.cos(s[0]), PX + L * (Math.sin(s[0]) + Math.sin(s[1])), PY + L * (Math.cos(s[0]) + Math.cos(s[1]))]); s = rk(s, DT); } return p; };
const lamps = ["#ff3a2e", "#21c95a", "#2d6bff"];
const runs = [2.05, 2.0501, 2.0502].map(run);
{ let q = 0; while (q < runs[0].length && Math.hypot(runs[0][q][2] - runs[2][q][2], runs[0][q][3] - runs[2][q][3]) < 12) q++; console.log("split at", q * DT); }

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Three Near Starts</title>
<defs>
<radialGradient id="bg" cx="0.5" cy="0.48" r="0.72"><stop offset="0" stop-color="#232a36"/><stop offset="0.5" stop-color="#12161f"/><stop offset="1" stop-color="#06070b"/></radialGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2029"/><stop offset="1" stop-color="#050609"/></linearGradient>
<linearGradient id="pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0d12"/><stop offset="0.35" stop-color="#59616f"/><stop offset="1" stop-color="#0b0d12"/></linearGradient>
<filter id="glow" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="noise" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0.7  0 0 0 0 0.75  0 0 0 0 0.9  0 0 0 -1.2 0.75"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
// the stand: a dark pole on a round foot
push(`<ellipse cx="${PX}" cy="792" rx="150" ry="14" fill="#040508"/><path d="M${PX - 5} ${PY}H${PX + 5}L${PX + 8} 786H${PX - 8}Z" fill="url(#pole)"/><path d="M${PX - 120} 790Q${PX - 110} 776 ${PX - 10} 772H${PX + 10}Q${PX + 110} 776 ${PX + 120} 790Z" fill="#1a1f29"/><path d="M${PX - 108} 781Q${PX - 60} 774 ${PX - 10} 772.6H${PX + 10}" fill="none" stroke="#6b7585" stroke-width="1.2" opacity="0.7"/>`);
// Light: slow lamp = more exposure, so the trace is thicker and brighter there
const smooth = (q) => q.map((p, i) => (i ? "L" : "M") + f(p[2]) + " " + f(p[3])).join("");
const levels = [[0.9, 0.55], [1.5, 0.75], [2.3, 0.95], [3.4, 1]];
const light = runs.map((run, k) => {
  const parts = levels.map(() => []); let cur = -1, seg = [], last = run[0];
  for (let i = 1; i < run.length; i++) {
    const v = Math.hypot(run[i][2] - run[i - 1][2], run[i][3] - run[i - 1][3]) / DT;     // px per second
    const lv = v > 1500 ? 0 : v > 1000 ? 1 : v > 520 ? 2 : 3;
    if (lv !== cur) { if (seg.length > 1) { seg.push(run[i - 1]); parts[cur].push(seg); } seg = [run[i - 1]]; cur = lv; last = run[i - 1]; }
    if (Math.hypot(run[i][2] - last[2], run[i][3] - last[3]) > 4.5) { seg.push(run[i]); last = run[i]; }
  }
  seg.push(run[run.length - 1]); parts[cur].push(seg);
  return `<g stroke="${lamps[k]}">` + parts.map((q, j) => `<path stroke-width="${levels[j][0]}" opacity="${levels[j][1]}" d="${q.map(smooth).join("")}"/>`).join("") + `</g>`;
});
// inner joints leave a faint arc of their own
push(`<circle cx="${PX}" cy="${PY}" r="${L}" fill="none" stroke="#8fa0b8" stroke-width="1" opacity="0.16"/>`);
push(`<style>.l{fill:none;stroke-linecap:round;stroke-linejoin:round;isolation:isolate}.l>g{mix-blend-mode:screen}</style>`);
push(`<g style="mix-blend-mode:screen" filter="url(#glow)" opacity="0.95"><g id="t" class="l">${light.join("\n")}</g></g>`);
push(`<use href="#t" style="mix-blend-mode:screen"/>`);
// where the exposure ended: strobe ghosts of the rods, then the pendulums themselves
runs.forEach((run, k) => {
  for (let i = 7; i >= 0; i--) {
    const [x1, y1, x2, y2] = run[run.length - 1 - i * 9], o = i ? 0.12 - i * 0.012 : 1;
    push(`<path d="M${PX} ${PY}L${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" fill="none" stroke="${i ? lamps[k] : "#0a0c11"}" stroke-width="${i ? 5 : 8}" stroke-linejoin="round" stroke-linecap="round" opacity="${f(o * 100) / 100}"/>`);
    if (!i) push(`<path d="M${PX} ${PY}L${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" fill="none" stroke="#8d98aa" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M${PX} ${PY}L${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" fill="none" stroke="#e8eef8" stroke-width="1" transform="translate(-0.8 -0.9)"/>
<circle cx="${f(x1)}" cy="${f(y1)}" r="10" fill="#2a303c" stroke="#aab4c4" stroke-width="1.6"/><circle cx="${f(x1 - 2)}" cy="${f(y1 - 2)}" r="3" fill="#dfe6f0"/>
<circle cx="${f(x2)}" cy="${f(y2)}" r="26" fill="${lamps[k]}" opacity="0.28"/><circle cx="${f(x2)}" cy="${f(y2)}" r="13" fill="${lamps[k]}"/><circle cx="${f(x2)}" cy="${f(y2)}" r="7" fill="#fff"/>`);
  }
});
push(`<circle cx="${PX}" cy="${PY}" r="13" fill="#1a1f29" stroke="#98a3b5" stroke-width="2"/><circle cx="${PX - 2}" cy="${PY - 2}" r="4" fill="#dfe6f0"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#noise)" opacity="0.1"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 147</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
