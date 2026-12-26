// 156 — Lit from Behind
// Mushrooms from the height of the moss, low sun straight behind them. Gills are drawn one at a
// time from stem to rim; their brightness follows how close each is to the sun behind the cap.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15601;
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Blend two #rrggbb colours
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
// Scale, rotate (degrees) and move a list of points
const place = (pts, x, y, s = 1, deg = 0) => {
  const c = Math.cos(deg * Math.PI / 180) * s, n = Math.sin(deg * Math.PI / 180) * s;
  return pts.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c]);
};
// Smooth path through points (Catmull-Rom turned into cubic beziers)
const curve = (pts, close = false) => {
  const n = pts.length, at = (i) => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (close ? "Z" : "");
};
// Sample a smooth open curve through points at t in 0..1
const spline = (pts, t) => {
  const n = pts.length - 1, u = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(u), k = u - i;
  const at = (j) => pts[Math.max(0, Math.min(n, j))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3));
};

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Lit from Behind</title>`);

const SX = 800, SY = 250; // the sun, hidden behind the big cap
push(`<defs>
<radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="${SX}" cy="${SY}" r="860"><stop offset="0" stop-color="#fff3b8"/><stop offset="0.16" stop-color="#e9cf62"/><stop offset="0.4" stop-color="#8f9a35"/><stop offset="0.7" stop-color="#38501f"/><stop offset="1" stop-color="#121f10"/></radialGradient>
<linearGradient id="low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c160a" stop-opacity="0"/><stop offset="1" stop-color="#0a1208" stop-opacity="0.92"/></linearGradient>
<filter id="far" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="near" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.7  0 0 0 -1 0.6"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

// ---- out-of-focus forest: trunks, then discs of light
push(`<g filter="url(#far)">`);
for (const [x, w, o] of [[60, 90, 0.75], [230, 46, 0.5], [420, 70, 0.55], [1080, 60, 0.5], [1190, 80, 0.7]]) push(`<path d="M${x - w / 2} -40L${x - w * 0.6} 700H${x + w * 0.6}L${x + w / 2} -40Z" fill="#1d2b12" opacity="${o}"/>`);
push(`<ellipse cx="300" cy="640" rx="420" ry="90" fill="#2a3d16" opacity="0.8"/><ellipse cx="1010" cy="660" rx="360" ry="80" fill="#4a5a1e" opacity="0.7"/></g>`);
for (let i = 0; i < 62; i++) {
  const x = r(-20, W + 20), y = 560 * Math.pow(rand(), 1.15) - 10, d = Math.hypot(x - SX, y - SY), q = r(12, 46) * (d < 320 ? 1.15 : 0.9), c = mix("#fff0a0", "#a9bd3e", clamp(d / 700));
  push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="${c}" fill-opacity="${f(r(0.1, 0.32))}" stroke="${c}" stroke-width="1.6" stroke-opacity="${f(r(0.15, 0.45))}"/>`);
}
// shafts of light fanning from the sun
let rays = "";
for (let i = 0; i < 9; i++) { const a = 1.0 + i * 0.27 + r(-0.05, 0.05), w = r(0.02, 0.055); rays += `M${SX} ${SY}L${f(SX + Math.cos(a - w) * 900)} ${f(SY + Math.sin(a - w) * 900)}L${f(SX + Math.cos(a + w) * 900)} ${f(SY + Math.sin(a + w) * 900)}Z`; }
push(`<path d="${rays}" fill="#fff2ac" opacity="0.1" filter="url(#near)"/>`);

// ---- moss: capsule-tipped strands, lit yellow at the tips where the light gets through
const ground = (x) => 682 + 26 * Math.sin(x / 170 + 0.8) + 12 * Math.sin(x / 61) - 46 * Math.exp(-(((x - 730) / 240) ** 2));
function moss(y0, n, tall, dark, tip, w, o = 1) {
  let a = "", b = "", c = "";
  for (let i = 0; i < n; i++) {
    const x = r(-20, W + 20), y = ground(x) + y0 + r(-6, 16), h = r(0.5, 1) * tall, k = r(-0.4, 0.4) * h, e = [x + k, y - h];
    a += `M${f(x)} ${f(y + 20)}Q${f(x + k * 0.2)} ${f(y - h * 0.6)} ${f(e[0])} ${f(e[1])}`;
    for (let j = 0; j < 4; j++) { const t = 0.4 + j * 0.15, px = x + k * t * t, py = y - h * t, q = h * 0.17 * (1.2 - t); b += `M${f(px - q)} ${f(py - q)}L${f(px)} ${f(py)}L${f(px + q)} ${f(py - q)}`; }
    if (i % 9 === 0) { const s = h * r(0.7, 1); c += `M${f(e[0])} ${f(e[1])}q${f(s * 0.1)} ${f(-s * 0.7)} ${f(s * 0.24)} ${f(-s)}`; push(`<ellipse cx="${f(e[0] + s * 0.27)}" cy="${f(e[1] - s - 3)}" rx="${f(w * 1.5)}" ry="${f(w * 2.7)}" transform="rotate(24 ${f(e[0] + s * 0.27)} ${f(e[1] - s - 3)})" fill="#e8a83c" opacity="${o}"/>`); }
  }
  push(`<g fill="none" stroke-linecap="round" opacity="${o}"><path d="${a}" stroke="${dark}" stroke-width="${w}"/><path d="${b}" stroke="${tip}" stroke-width="${f(w * 0.7)}"/><path d="${c}" stroke="#c98a34" stroke-width="${f(w * 0.45)}"/></g>`);
}
const bank = (dy, fill) => { const p = []; for (let x = -20; x <= W + 20; x += 30) p.push([x, ground(x) + dy]); push(`<path d="${curve(p)}L${W + 20} ${H + 10}H-20Z" fill="${fill}"/>`); };

// ---- a mushroom seen from just below the rim
// (x, y) rim centre, a/b rim half axes, top = cap height, foot = [x, y] where the stem meets the moss
function mushroom(x, y, a, b, top, foot, sw, deg, id) {
  const inv = (p) => place(p, x, y, 1, deg), glow = (px, py) => clamp(1 - Math.hypot(px - SX, py - SY - 60) / (a * 2.1 + 130));
  const [sx, sy] = place([[SX - x, SY - y]], 0, 0, 1, -deg)[0]; // sun in the cap's own frame
  push(`<defs><radialGradient id="c${id}" gradientUnits="userSpaceOnUse" cx="${f(sx * 0.5)}" cy="${f(-top * 0.35)}" r="${f(a * 1.25)}"><stop offset="0" stop-color="#e8893a"/><stop offset="0.45" stop-color="#b4481f"/><stop offset="1" stop-color="#4d1a12"/></radialGradient>
<radialGradient id="u${id}" gradientUnits="userSpaceOnUse" cx="${f(clamp(sx, -a * 0.5, a * 0.5))}" cy="${f(-b * 0.5)}" r="${f(a * 1.35)}"><stop offset="0" stop-color="#fff6c4"/><stop offset="0.35" stop-color="#ffd466"/><stop offset="0.75" stop-color="#e58a2a"/><stop offset="1" stop-color="#8a3d18"/></radialGradient>
<linearGradient id="s${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe39a"/><stop offset="0.14" stop-color="#d99a4a"/><stop offset="0.45" stop-color="#8a5228"/><stop offset="0.82" stop-color="#c27a34"/><stop offset="1" stop-color="#fff0b0"/></linearGradient></defs>`);
  // the dome behind the rim: irregular bell with a thin lit edge
  const dome = [[-a, 0], [-a * 0.985, -top * 0.24], [-a * 0.8, -top * 0.62], [-a * 0.42, -top * 0.93], [0, -top * 1.02], [a * 0.44, -top * 0.9], [a * 0.82, -top * 0.58], [a * 0.985, -top * 0.22], [a, 0]];
  const T = `translate(${f(x)} ${f(y)}) rotate(${deg})`;
  const rim = (t) => { const w = 1 + 0.018 * Math.sin(5 * t + x) + 0.012 * Math.sin(9 * t); return [Math.cos(t) * a * w, Math.sin(t) * b * (w + 0.05 * Math.sin(3 * t + 1))]; };
  push(`<g transform="${T}"><path d="${curve(dome)}Q0 ${f(b * 0.6)} ${-a} 0Z" fill="url(#c${id})"/>`);
  let st = ""; // fibres running over the cap
  for (let i = 0; i < 46; i++) { const u = -0.95 + 1.9 * i / 45, k = r(0.2, 0.6), pt = (h) => [a * u * Math.sqrt(Math.max(0.02, 1 - h * h * 0.94)), -top * h * 0.98 * Math.sqrt(1 - u * u * 0.5)]; st += curve([pt(k * 0.2), pt(k * 0.7 + 0.1), pt(Math.min(0.97, k + 0.35))]); }
  push(`<path d="${st}" fill="none" stroke="#ffb35a" stroke-width="1.2" opacity="0.28"/><path d="${curve(dome)}" fill="none" stroke="#fff1a8" stroke-width="${f(a * 0.022)}" opacity="0.95"/><path d="${curve(dome)}" fill="none" stroke="#ffd36a" stroke-width="${f(a * 0.07)}" opacity="0.3"/>`);
  // underside: lit membrane, then every gill as a thin wedge
  const ring = Array.from({ length: 40 }, (_, i) => rim(i / 40 * 6.283));
  push(`<path d="${curve(ring, true)}" fill="url(#u${id})"/>`);
  const n = Math.round(a * 0.62), tones = [[], [], [], []], hx = 0, hy = -b * 0.12; // gills converge a little up, at the stem top
  for (let i = 0; i < n * 2; i++) {
    const t = i / (n * 2) * 6.283, short = i % 2, e = rim(t), k0 = short ? r(0.5, 0.68) : 0.13, s = [lerp(hx, e[0], k0), lerp(hy, e[1], k0)];
    const w = (short ? 0.42 : 0.72) * (a > 200 ? 1.15 : 1), tx = -Math.sin(t) * w, ty = Math.cos(t) * w * b / a;
    const m = [lerp(s[0], e[0], 0.55), lerp(s[1], e[1], 0.55) + b * 0.05], g = place([m], x, y, 1, deg)[0];
    const d = `M${f(s[0])} ${f(s[1])}Q${f(m[0] + tx * 2)} ${f(m[1] + ty * 2)} ${f(e[0] + tx * 1.4)} ${f(e[1] + ty * 1.4)}L${f(e[0] - tx * 1.4)} ${f(e[1] - ty * 1.4)}Q${f(m[0] - tx)} ${f(m[1] - ty)} ${f(s[0])} ${f(s[1])}Z`;
    tones[Math.min(3, Math.floor(glow(...g) * 4))].push(d);
  }
  ["#6f2810", "#8f3a10", "#a84e12", "#bf6a18"].forEach((c, i) => tones[i].length && push(`<path d="${tones[i].join("")}" fill="${c}" opacity="0.72"/>`));
  push(`<path d="${curve(ring, true)}" fill="none" stroke="#fff3b4" stroke-width="${f(a * 0.018)}" opacity="0.9"/><path d="${curve(ring.slice(1, 20))}" fill="none" stroke="#b4481f" stroke-width="${f(a * 0.03)}" opacity="0.55" transform="translate(0 ${f(a * 0.018)})"/></g>`);
  // stem: leans from the hub to the foot, swelling at the base, a torn ring near the top
  const h0 = inv([[hx, hy]])[0], L = [], R = [], sp = [h0, [lerp(h0[0], foot[0], 0.3) + sw * 0.22, lerp(h0[1], foot[1], 0.35)], [lerp(h0[0], foot[0], 0.75), lerp(h0[1], foot[1], 0.72)], foot];
  const wd = (t) => sw * (0.4 + 0.16 * Math.pow(1 - t, 6) * 3 + 0.34 * t * t * t);
  for (let i = 0; i <= 12; i++) { const t = i / 12, p = spline(sp, t); L.push([p[0] - wd(t), p[1]]); R.unshift([p[0] + wd(t), p[1]]); }
  push(`<path d="${curve([...L, ...R], true)}" fill="url(#s${id})"/>`);
  let fb = "", fl = ""; for (let i = 0; i < 15; i++) { const o = r(-0.85, 0.85), t0 = r(0, 0.5), t1 = t0 + r(0.2, 0.5); (i % 2 ? (fb += curve([0, 0.5, 1].map((u) => { const t = lerp(t0, t1, u), p = spline(sp, t); return [p[0] + wd(t) * o, p[1]]; }))) : (fl += curve([0, 0.5, 1].map((u) => { const t = lerp(t0, t1, u), p = spline(sp, t); return [p[0] + wd(t) * o, p[1]]; })))); }
  push(`<path d="${fb}" fill="none" stroke="#5a2e16" stroke-width="${f(sw * 0.05)}" opacity="0.5" stroke-linecap="round"/><path d="${fl}" fill="none" stroke="#ffd98a" stroke-width="${f(sw * 0.045)}" opacity="0.5" stroke-linecap="round"/>`);
  if (sw > 34) {
    const c = spline(sp, 0.3), q = wd(0.3), k = q * 1.75;
    push(`<path d="${curve([[c[0] - k, c[1] + q * 0.95], [c[0] - q * 0.95, c[1] - q * 0.2], [c[0], c[1] - q * 0.42], [c[0] + q * 0.95, c[1] - q * 0.24], [c[0] + k, c[1] + q * 0.8], [c[0] + q * 0.95, c[1] + q * 0.72], [c[0] + q * 0.4, c[1] + q * 1.15], [c[0] - q * 0.2, c[1] + q * 0.86], [c[0] - q * 0.9, c[1] + q * 1.2]], true)}" fill="#ffdf8c" stroke="#fff6cc" stroke-width="1.6"/><path d="${curve([[c[0] - q * 0.9, c[1] + q * 0.02], [c[0] - q * 1.2, c[1] + q * 0.8]])}${curve([[c[0] - q * 0.3, c[1] - q * 0.12], [c[0] - q * 0.4, c[1] + q * 0.7]])}${curve([[c[0] + q * 0.4, c[1] - q * 0.14], [c[0] + q * 0.5, c[1] + q * 0.8]])}${curve([[c[0] + q * 0.95, c[1]], [c[0] + q * 1.25, c[1] + q * 0.6]])}" fill="none" stroke="#c27a2c" stroke-width="1.8" opacity="0.8"/>`);
  }
}

// far, soft companions
push(`<g filter="url(#near)" opacity="0.9">`); mushroom(196, 520, 74, 17, 54, [204, 690], 18, -4, "f1"); mushroom(1090, 470, 88, 20, 60, [1076, 700], 22, 5, "f2"); push(`</g>`);
moss(-14, 150, 46, "#4d6420", "#9fae3a", 2.2, 0.85);
bank(10, "#26360f");
mushroom(470, 470, 128, 34, 104, [496, 700], 34, -7, "b"); 
mushroom(960, 566, 82, 20, 78, [944, 710], 24, 8, "d");
mushroom(748, 330, 288, 82, 236, [726, 706], 70, 3, "a");
mushroom(604, 572, 60, 15, 62, [614, 690], 18, -5, "e");
moss(16, 200, 56, "#33470f", "#c3c640", 2.8);
bank(44, "#26380d");
moss(58, 170, 70, "#22330b", "#97a531", 3.6);
bank(84, "#18260a");
// fallen birch leaf leaning on the moss
push(`<g transform="translate(6 -4)"><path d="M206 724C230 668 296 640 366 652C352 710 290 752 214 742Z" fill="#c9681f"/><path d="M206 724C260 704 310 676 366 652C296 640 230 668 206 724Z" fill="#f0a23c"/><path d="M192 738C250 712 310 678 366 652M238 706L246 676M268 692L282 658M302 676L322 648M244 710L272 730M276 694L308 716M308 678L336 694" stroke="#7a3512" stroke-width="2" fill="none"/></g>`);
moss(112, 95, 96, "#142007", "#61751f", 5.2);
bank(150, "#0d1605");

// ---- spores falling from the gills, caught in the light
let sp = "";
for (let i = 0; i < 230; i++) { const a = r(0, 6.28), q = Math.sqrt(rand()), x = 748 + Math.cos(a) * q * 330 + r(-30, 60), y = 400 + rand() * 260, d = Math.hypot(x - SX, y - SY); sp += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r(0.8, 2.3))}" opacity="${f(clamp(1.15 - d / 520, 0.15, 1))}"/>`; }
push(`<g fill="#fff6c8">${sp}</g>`);
// foreground blades, dark and out of focus
push(`<g filter="url(#near)" fill="#0b1406"><path d="M-20 820C40 640 60 520 40 380C96 520 100 680 60 820Z"/><path d="M60 820C130 700 190 640 260 610C200 680 150 760 130 820Z"/><path d="M1130 820C1150 660 1120 520 1160 400C1190 540 1200 680 1190 820Z"/><path d="M1010 830C1050 740 1090 690 1150 660C1110 720 1080 780 1070 830Z"/></g>`);
push(`<rect y="560" width="${W}" height="240" fill="url(#low)" opacity="0.7"/><rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.1"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#ffffff" opacity="0.4">thira-gallery · 156</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
