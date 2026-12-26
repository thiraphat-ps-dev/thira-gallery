// 194 — Mended with Gold
// A mended celadon bowl. The bowl is a real surface of revolution: shading comes from the normal
// at each patch, and the fracture lines are drawn in the bowl's own coordinates (angle round it,
// distance down from the rim) and then projected, so the gold bends with the clay, runs over the
// lip and turns up again on the inside.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19404;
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
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Mended with Gold</title>`);

const CX = 640, RIM = 268, TILT = 0.42, ct = Math.cos(TILT), st = Math.sin(TILT);
const DG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgb = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");

// Profile: s from 0 at the rim to 1 at the foot (outside) or the centre of the floor (inside)
const PO = [[404, 0], [402, 26], [394, 84], [372, 154], [326, 224], [252, 280], [166, 312], [140, 320]];
const PI_ = [[396, 0], [392, 30], [382, 84], [356, 148], [304, 208], [216, 254], [100, 276], [0, 280]];
const prof = (P, s) => { // Catmull-Rom through the profile points
  const x = clamp(s, 0, 0.9999) * (P.length - 1), i = Math.floor(x), t = x - i, g = (k) => P[clamp(k, 0, P.length - 1)];
  return [0, 1].map((k) => { const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); });
};
const proj = (rad, h, th) => [CX + rad * Math.cos(th), RIM + h * ct + rad * Math.sin(th) * st];
const at = (P, s, th) => { const [a, h] = prof(P, s); return proj(a, h, th); };
// outward normal of the outside (dir=1) or inward normal of the inside (dir=-1); y up, z to the viewer
const normal = (P, s, th, dir) => {
  const [a, b] = [prof(P, clamp(s - 0.02)), prof(P, clamp(s + 0.02))];
  const dr = b[0] - a[0], dh = b[1] - a[1], L = Math.hypot(dr, dh) || 1; // tangent (dr, -dh); normal (dh, dr) in (radial, up)
  return [(dh / L) * Math.cos(th) * dir, (dr / L) * dir, (dh / L) * Math.sin(th) * dir];
};
const V = [0, st, ct], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const LT = unit([-0.62, 0.62, 0.5]), HV = unit(LT.map((v, i) => v + V[i]));

const DEEP = [24, 52, 50], MIDC = [112, 156, 140], PALE = [220, 233, 214];
const shade = (n, inside, s, th) => {
  let d = clamp(dot(n, LT)) * 1.02 + 0.1;
  if (inside) { // the near-left wall throws its shadow down into the bowl
    d *= lerp(1, 0.5, clamp(0.5 - 0.5 * Math.cos(th - 215 * DG)) * 0 + clamp(Math.cos(th - 200 * DG)) * (1 - s * 0.5));
    d = d * 0.8 + 0.12;
  }
  const c = d < 0.5 ? mixc(DEEP, MIDC, d * 2) : mixc(MIDC, PALE, (d - 0.5) * 2);
  const rim = Math.pow(1 - clamp(dot(n, V)), 3);
  return mixc(c, [70, 98, 100], rim * 0.35);
};
function mesh(P, dir, a0, a1, na, ns) {
  let s = "";
  for (let j = 0; j < ns; j++) for (let i = 0; i < na; i++) {
    const t0 = lerp(a0, a1, i / na), t1 = lerp(a0, a1, (i + 1.25) / na), s0 = j / ns, s1 = Math.min(1, (j + 1.3) / ns);
    const n = normal(P, (s0 + s1) / 2, (t0 + t1) / 2, dir);
    if (dot(n, V) < -0.12) continue;
    const q = [at(P, s0, t0), at(P, s0, t1), at(P, s1, t1), at(P, s1, t0)];
    s += `<path d="M${q.map((p) => p.map(Math.round).join(" ")).join("L")}Z" fill="${rgb(shade(n, dir < 0, (s0 + s1) / 2, (t0 + t1) / 2))}"/>`;
  }
  return s;
}
// silhouette of the outside: convex hull of its projected rings
const hull = (pts) => {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [[], []];
  [pts, pts.slice().reverse()].forEach((p, k) => { for (const q of p) { const l = h[k]; while (l.length > 1 && cr(l[l.length - 2], l[l.length - 1], q) <= 0) l.pop(); l.push(q); } l_pop(h[k]); });
  return h[0].concat(h[1]);
};
const l_pop = (a) => a.pop();
const ring = [];
for (let j = 0; j <= 40; j++) for (let i = 0; i < 90; i++) ring.push(at(PO, j / 40, (i / 90) * 2 * Math.PI));
const sil = "M" + hull(ring).map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
const RO = 404, RI = 394;
const ell = (rad, dy = 0) => `M${CX - rad} ${f(RIM + dy)}A${rad} ${f(rad * st)} 0 1 1 ${CX + rad} ${f(RIM + dy)}A${rad} ${f(rad * st)} 0 1 1 ${CX - rad} ${f(RIM + dy)}Z`;
const footY = RIM + 320 * ct;

push(`<defs>
<radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="330" cy="120" r="1000"><stop offset="0" stop-color="#5a2f25"/><stop offset=".45" stop-color="#2d1715"/><stop offset="1" stop-color="#0e0809"/></radialGradient>
<linearGradient id="tb" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#4a211b"/><stop offset=".4" stop-color="#25110f"/><stop offset="1" stop-color="#090506"/></linearGradient>
<linearGradient id="au" gradientUnits="userSpaceOnUse" x1="300" y1="200" x2="352" y2="262" spreadMethod="reflect"><stop offset="0" stop-color="#b87a1c"/><stop offset=".35" stop-color="#e9b748"/><stop offset=".6" stop-color="#ffe9a0"/><stop offset="1" stop-color="#c98d2a"/></linearGradient>
<linearGradient id="clay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8744f"/><stop offset=".35" stop-color="#83523a"/><stop offset="1" stop-color="#2a1613"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="rf" maskUnits="userSpaceOnUse" x="0" y="${f(footY + 60)}" width="${W}" height="300"><rect x="0" y="${f(footY + 60)}" width="${W}" height="300" fill="url(#fade)"/></mask>
<filter id="sm" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="b" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .8  0 0 0 -3 1.6"/></filter>
<clipPath id="so"><path d="${sil}"/></clipPath><clipPath id="si"><path d="${ell(RI, 2)}"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/><rect y="500" width="${W}" height="300" fill="url(#tb)"/><rect y="499" width="${W}" height="2" fill="#7a4032" opacity=".55"/>`);

// ---- fractures, in (angle in degrees, s) ----
const crackPts = (P, a, b, amp, seedlen = 26) => {
  const n = seedlen, p = [];
  let w = 0;
  const j = Array.from({ length: n + 1 }, () => { w = w * 0.72 + r(-1, 1); return w; });
  for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * t); p.push([lerp(a[0], b[0], t) + j[i] * e * amp * 3.2, clamp(lerp(a[1], b[1], t) + j[(i * 7) % n] * e * amp * 0.012)]); }
  return p;
};
// ribbon of changing width along projected points, dropping anything on the hidden side
function seam(P, dir, a, b, w0, amp = 1) {
  const pts = crackPts(P, a, b, amp), runs = [[]];
  for (const [th, s] of pts) {
    const n = normal(P, s, th * DG, dir), v = dot(n, V);
    if (v < 0.02) { if (runs[runs.length - 1].length) runs.push([]); continue; }
    runs[runs.length - 1].push([...at(P, s, th * DG), 0.45 + 0.55 * Math.sqrt(clamp(v * 1.3)), n]);
  }
  const res = [];
  for (const q of runs) {
    if (q.length < 3) continue;
    const l = [], rr = [], hi = [];
    q.forEach((p, i) => {
      const A = q[Math.max(0, i - 1)], B = q[Math.min(q.length - 1, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      const nx = -(B[1] - A[1]) / d, ny = (B[0] - A[0]) / d, w = w0 * p[2] * (0.75 + 0.35 * Math.sin(i * 1.7) + r(-0.12, 0.2));
      l.push([p[0] + nx * w, p[1] + ny * w]); rr.push([p[0] - nx * w, p[1] - ny * w]);
      hi.push([p[0] - w * 0.28, p[1] - w * 0.3]);
    });
    res.push({ o: smooth(l.concat(rr.reverse()), true), h: smooth(hi, false) });
  }
  return res;
}
function smooth(p, close) {
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = (a) => `${f(a[0])} ${f(a[1])}`;
  let s = `M${q(close ? m(p[p.length - 1], p[0]) : p[0])}`;
  for (let i = 0; i < p.length - (close ? 0 : 1); i++) s += `Q${q(p[i])} ${q(m(p[i], p[(i + 1) % p.length]))}`;
  return s + (close ? "Z" : "");
}
const pool = (P, th, s, R) => { const [x, y] = at(P, s, th * DG); const p = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; p.push([x + Math.cos(a) * R * r(0.75, 1.25), y + Math.sin(a) * R * 0.85 * r(0.75, 1.25)]); } return { o: smooth(p, true), h: `M${f(x - R * 0.5)} ${f(y - R * 0.1)}q${f(R * 0.2)} ${f(-R * 0.4)} ${f(R * 0.7)} ${f(-R * 0.4)}` }; };
const gold = (list) => {
  const each = list.map((l) => `<path d="${l.o}"/>`).join(""), h = list.map((l) => l.h).join("");
  return `<g fill="#1b0d08" opacity=".5" transform="translate(2.2 3)">${each}</g><g fill="#7d4b10" stroke="#7d4b10" stroke-width="2">${each}</g><g fill="url(#au)">${each}</g><path d="${h}" fill="none" stroke="#fffbe0" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="34 9 12 14" opacity=".9"/>`;
};
// crazing: a fine cracked net in the glaze
function craze(P, dir, a0, a1, na, ns, op) {
  const g = [];
  for (let j = 0; j <= ns; j++) { g.push([]); for (let i = 0; i <= na; i++) g[j].push([lerp(a0, a1, (i + r(-0.42, 0.42) + (j % 2) * 0.5) / na), clamp((j + r(-0.4, 0.4)) / ns)]); }
  let s = "";
  const seg = (a, b) => { if (dot(normal(P, (a[1] + b[1]) / 2, a[0] * DG, dir), V) < 0.05) return; const p = at(P, a[1], a[0] * DG), q = at(P, b[1], b[0] * DG); s += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`; };
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= na; i++) { if (i < na && rand() < 0.72) seg(g[j][i], g[j][i + 1]); if (j < ns && rand() < 0.8) seg(g[j][i], g[j + 1][i]); if (j < ns && i < na && rand() < 0.16) seg(g[j][i], g[j + 1][i + 1]); }
  return `<path d="${s}" fill="none" stroke="#3b5148" stroke-width=".7" opacity="${op}"/>`;
}

const SO = [], SI = [];
const I = [104, 0.46], J = [58, 0.4], K = [142, 0.6];
const E = (a, b, w, k) => SO.push(...seam(PO, 1, a, b, w, k));
E(I, [86, 0], 5.6); E(I, J, 5.2); E(J, [40, 0], 4.6); E(I, K, 5.6); E(K, [166, 0.02], 4.8); E(J, [66, 1], 4.8); E(K, [118, 1], 4.8); E(J, [8, 0.62], 4); E(K, [176, 0.78], 4); E([124, 0.16], [104, 0.46], 4.4);
SO.push(pool(PO, ...I, 13), pool(PO, ...J, 10), pool(PO, ...K, 11));
const N = [262, 0.5], M = [296, 0.86], Q = [214, 0.78];
const G = (a, b, w, k) => SI.push(...seam(PI_, -1, a, b, w, k));
G([246, 0], N, 4.6); G(N, [318, 0], 4.4); G(N, M, 4.8); G([208, 0], Q, 4.2); G(Q, N, 4); G(Q, M, 4.2, 0.5);
SI.push(pool(PI_, ...N, 9), pool(PI_, ...M, 9), pool(PI_, ...Q, 8));
// the lost chip at the lip, remade wholly in gold: between 100 and 128 degrees
const chip = [];
for (let a = 98; a <= 130; a += 4) chip.push(at(PO, 0, a * DG));
for (const [a, s] of [[131, 0.05], [127, 0.1], [125, 0.17], [119, 0.15], [113, 0.19], [106, 0.12], [101, 0.08]]) chip.push(at(PO, s, a * DG));

// cast shadow and the reflection in the lacquer
push(`<ellipse cx="${CX + 150}" cy="${f(footY + 80)}" rx="420" ry="62" fill="#000" opacity=".62" filter="url(#b)"/><ellipse cx="${CX + 20}" cy="${f(footY + 84)}" rx="190" ry="34" fill="#000" opacity=".8" filter="url(#b)"/>`);
const foot = (() => { const a = 136, y0 = footY - 14, y1 = footY + 36; return `M${CX - a - 4} ${f(y0)}L${CX - a} ${f(y1)}A${a} ${f(a * st)} 0 0 0 ${CX + a} ${f(y1)}L${CX + a + 4} ${f(y0)}Z`; })();
push(`<g mask="url(#rf)"><g transform="translate(0 ${f(2 * (footY + 36 + 136 * st))}) scale(1 -1)"><path d="${foot}" fill="url(#clay)"/><path d="${sil}" fill="#4f7468"/>${`<path d="${SO.map((l) => l.o).join("")}" fill="#e9b748"/>`}</g></g>`);
push(`<path d="${foot}" fill="url(#clay)"/>`);
// outside
push(`<g clip-path="url(#so)"><path d="${sil}" fill="#38564f"/><g filter="url(#sm)">${mesh(PO, 1, 0, Math.PI, 40, 13)}</g>${craze(PO, 1, 0, 180, 40, 13, 0.34)}`);
// window light on the glaze, bent with the wall
const win = (a0, a1, s0, s1) => { const p = []; for (let i = 0; i <= 6; i++) p.push(at(PO, s0, lerp(a0, a1, i / 6) * DG)); for (let i = 6; i >= 0; i--) p.push(at(PO, s1, lerp(a0, a1, i / 6) * DG)); return "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z"; };
push(`<g fill="#fff"><path d="${win(134, 143, 0.13, 0.27)}${win(145, 153, 0.13, 0.27)}${win(135, 143.5, 0.29, 0.4)}${win(145.5, 153, 0.29, 0.4)}" opacity=".62"/></g>`);
push(gold(SO));
push(`<path d="${smooth(chip, true)}" fill="#1b0d08" opacity=".5" transform="translate(2 3)"/><path d="${smooth(chip, true)}" fill="url(#au)" stroke="#7d4b10" stroke-width="1.2"/></g>`);
// lip and inside
push(`<path d="${ell(RO)}" fill="#8f6d4a"/><path d="${ell(RO - 3, -1)}" fill="#d9d3b4"/>`);
push(`<g clip-path="url(#si)"><path d="${ell(RI, 2)}" fill="#24423d"/><g filter="url(#sm)">${mesh(PI_, -1, Math.PI * 0.86, Math.PI * 2.14, 40, 12)}</g>${craze(PI_, -1, 150, 390, 46, 11, 0.36)}${gold(SI)}
<path d="${ell(RI + 5, 12)}" fill="none" stroke="#0b1c1a" stroke-width="16" opacity=".28"/></g>`);
// gold crosses the lip where each seam does
let lip = "";
for (const [a, w] of [[86, 8], [40, 7], [166, 7], [246, 6], [318, 6], [208, 6]]) { const c = Math.cos(a * DG), s = Math.sin(a * DG), P = (rad, o) => `${f(CX + rad * c - o * s)} ${f(RIM + (rad * s + o * c) * st)}`; lip += `M${P(RO + 1, w)}L${P(RI - 3, w * 0.8)}L${P(RI - 3, -w * 0.8)}L${P(RO + 1, -w)}Z`; }
{ const A = (rad, a) => `${f(CX + rad * Math.cos(a * DG))} ${f(RIM + rad * Math.sin(a * DG) * st)}`; lip += `M${A(RO + 1, 98)}A${RO + 1} ${f((RO + 1) * st)} 0 0 1 ${A(RO + 1, 130)}L${A(RI - 2, 128)}A${RI} ${f(RI * st)} 0 0 0 ${A(RI - 2, 100)}Z`; }
push(`<path d="${lip}" fill="url(#au)" stroke="#7d4b10" stroke-width=".9"/>`);
push(`<path d="M${f(CX + (RO - 4) * Math.cos(150 * DG))} ${f(RIM + (RO - 4) * st * Math.sin(150 * DG))}A${RO - 4} ${f((RO - 4) * st)} 0 0 1 ${f(CX + (RO - 4) * Math.cos(226 * DG))} ${f(RIM + (RO - 4) * st * Math.sin(226 * DG))}" fill="none" stroke="#fffbe8" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
// spilled gold dust on the lacquer
let du = ["", ""];
for (let i = 0; i < 190; i++) { const t = Math.pow(rand(), 1.6), a = r(0, 6.283), x = 214 + Math.cos(a) * t * 170, y = 690 + Math.sin(a) * t * 34, q = r(0.5, 1.9) * (1.2 - t * 0.6); du[i % 2] += `M${f(x)} ${f(y)}h${f(q)}`; }
push(`<g stroke-linecap="round"><path d="${du[0]}" stroke="#e9b748" stroke-width="1.8"/><path d="${du[1]}" stroke="#fff0b4" stroke-width="1.3"/></g>`);
push(`<rect width="${W}" height="${H}" filter="url(#gr)" opacity=".1"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 194</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
