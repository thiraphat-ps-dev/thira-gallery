// 183 — The Whale Comes In to Dock
// A coloured engraving: flat tints first, then ink lines whose width swells and thins with the tone.
// The whale is a surface of (length, angle) coordinates, so seams, ribs and engraving all wrap its body.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18303;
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
const pick = (a) => a[Math.floor(rand() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const out = [];
const push = (s) => out.push(s);

// Curve helpers: Catmull-Rom through points, either as an SVG path or as a dense polyline
const spline = (p, closed = true, n = 12) => {
  const q = [], N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      q.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (!closed) q.push(p[N - 1]);
  return q;
};
const smooth = (p, closed = true) => {
  const N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
};
const line = (p, closed = false) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + (closed ? "Z" : "");
const inside = (p, x, y) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
const box = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
const INK = "#23303a";

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Whale Comes In to Dock</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c987"/><stop offset="0.45" stop-color="#f3dfb0"/><stop offset="1" stop-color="#f8efd6"/></linearGradient>
  <linearGradient id="hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc4b4"/><stop offset="0.45" stop-color="#4d9a90"/><stop offset="1" stop-color="#2f6f70"/></linearGradient>
  <linearGradient id="belly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e4bd"/><stop offset="1" stop-color="#c79a63"/></linearGradient>
  <filter id="plate" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.5" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.08  0 0 0 1.6 -0.78"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// ---- sky: ruled lines that break around the clouds ----
const clouds = [[120, 90, 90], [215, 70, 70], [290, 100, 60], [40, 110, 60], [1010, 60, 60], [1090, 85, 80], [1180, 70, 70], [60, 470, 70], [150, 490, 80], [250, 500, 50], [1150, 250, 45], [1200, 240, 60]];
const inCloud = (x, y) => clouds.some(([a, b, c]) => ((x - a) / c) ** 2 + ((y - b) / (c * (y > b ? 0.36 : 0.62))) ** 2 < 1);
let ruled = ["", "", ""];
for (let y = 6, i = 0; y < 640; y += 6.5, i++) {
  let on = false, k = Math.min(2, Math.floor(y / 230));
  for (let x = 0; x <= W; x += 6) {
    const s = !inCloud(x + Math.sin(i * 2.1) * 4, y) && x < W;
    if (s && !on) ruled[k] += `M${x} ${f(y)}`;
    if (!s && on) ruled[k] += `H${x}`;
    on = s;
  }
}
push(ruled.map((d, i) => `<path d="${d}" stroke="#a8722f" stroke-width="${[1.5, 1.1, 0.7][i]}" opacity=".45" fill="none"/>`).join(""));

// An engraved line of changing width through points [x, y, w]
const swell = (p) => {
  let up = "", dn = "", d = "", run = [];
  const flush = () => { if (run.length > 1) d += "M" + run.map((q) => `${f(q[0])} ${f(q[1] - q[2] / 2)}`).join("L") + "L" + run.reverse().map((q) => `${f(q[0])} ${f(q[1] + q[2] / 2)}`).join("L") + "Z"; run = []; };
  for (const q of p) q[2] > 0.25 ? run.push(q) : flush();
  flush();
  return d;
};

// ---- small airships far off: a sardine and a puffer ----
const tiny = (x, y, s) => push(`<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"><path d="M-46 0Q-10 -24 40 -4Q46 0 40 5Q-10 24-46 0L-66 -14Q-60 0-66 15Z" fill="#d9775a"/><path d="M-30 6Q0 16 38 5M-20 -9Q10 -13 34 -5M-10 -13q-6 13 0 27M12 -13q-5 13 0 25" fill="none" stroke-width="1"/><path d="M-14 24h30l-4 9h-22Z" fill="#8a5a36"/><path d="M-10 24l-2-12M12 24l2-12" stroke-width="1"/></g>`);
tiny(1128, 160, 0.8); tiny(150, 444, 0.7);

// ---- far town ----
let farT = "M0 800V610";
for (let x = 0; x < W;) { const w = r(18, 44), h = r(560, 612) - (rand() < 0.1 ? 40 : 0); farT += `L${f(x)} ${f(h + 14)}L${f(x + w / 2)} ${f(h)}L${f(x + w)} ${f(h + 14)}`; x += w; }
push(`<path d="${farT}L1200 800Z" fill="#dfc391"/>`);
let fh = ""; for (let x = 4; x < W; x += 5) fh += `M${x} ${f(622 + 10 * Math.sin(x))}v60`;
push(`<path d="${fh}" stroke="#a8722f" stroke-width=".9" opacity=".5"/>`);

// ---- the whale ----
const top = spline([[176, 268], [262, 240], [370, 190], [500, 140], [650, 108], [800, 108], [930, 142], [1016, 206], [1046, 290]], false, 16);
const bot = spline([[176, 290], [262, 304], [370, 340], [500, 392], [650, 436], [800, 444], [930, 418], [1016, 366], [1046, 290]], false, 16);
const n = top.length - 1;
const S = (u, a) => { const i = clamp(u) * n, k = Math.min(n - 1, Math.floor(i)), t = i - k, T = [0, 1].map((j) => lerp(top[k][j], top[k + 1][j], t)), B = [0, 1].map((j) => lerp(bot[k][j], bot[k + 1][j], t)); const v = (Math.sin(a) + 1) / 2, bul = Math.cos(a) * (B[1] - T[1]) * 0.09; return [lerp(T[0], B[0], v) + bul, lerp(T[1], B[1], v)]; };
const shell = [...top, ...[...bot].reverse()];
const etch = (d) => push(`<path d="${d}" fill="${INK}"/>`);
// flukes: the far one lifted, the near one sweeping down towards us
const fluke = (o, c, hs) => {
  push(`<path d="${o}" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${hs}" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`);
};
fluke("M196 270Q150 262 128 222Q112 178 62 142Q58 204 82 238Q104 268 138 284L196 290Z", "#3f8580", "M186 276Q140 262 114 216T68 152M178 282Q126 266 100 222T64 170M160 284Q112 262 88 220T62 188M132 276Q96 252 80 220");
fluke("M198 272Q150 270 116 292Q68 312 24 372Q74 376 112 350Q150 322 198 292Z", "#6fb3a4", "M190 282Q130 292 92 320T36 368M192 288Q138 304 104 332T56 370M178 278Q130 282 96 306T46 352M168 304Q130 330 96 352");
push(`<path d="${line(shell, true)}" fill="url(#hide)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>`);
// cream belly gore, from the chin back to the tail
const bellyTop = (u) => lerp(1.2, 0.34, clamp((u - 0.12) / 0.62) ** 0.8) - clamp((u - 0.86) / 0.14) * 0.12;
const by = []; for (let i = 6; i <= 60; i++) by.push(S(i / 60, bellyTop(i / 60))); for (let i = 60; i >= 6; i--) by.push(S(i / 60, 1.5708));
push(`<path d="${line(by, true)}" fill="url(#belly)" stroke="${INK}" stroke-width="2.2"/>`);
// engraving that runs the length of the body
let eg = "";
for (let k = 0; k < 58; k++) {
  const a = lerp(-1.5, 1.52, k / 57), p = [];
  for (let i = 0; i <= 70; i++) {
    const u = i / 70, q = S(u, a), on = a > bellyTop(u);
    let t = 0.5 + 0.62 * Math.sin(a - 0.12) + 0.22 * (u - 0.5) + 0.07 * Math.sin(u * 40);
    if (on) t = (t - 0.62) * 1.25;
    const hgt = (S(u, 1.57)[1] - S(u, -1.57)[1]) / 340;
    p.push([...q, k % 2 && hgt < 0.45 ? 0 : clamp(t, 0, 1.05) * 3.1 * Math.min(1, hgt * 1.3)]);
  }
  eg += swell(p);
}
etch(eg);
// throat pleats, panel seams, ribs, stitches
let pl = "";
for (let k = 0; k < 8; k++) { const p = []; for (let i = 0; i <= 36; i++) { const u = lerp(0.5 + k * 0.008, 0.985, i / 36); p.push([...S(u, lerp(bellyTop(u), 1.5, (k + 0.6) / 8.4)), 1 + 2.6 * Math.sin((i / 36) * Math.PI)]); } pl += swell(p); }
etch(pl);
let seam = "", st = "", hi = "";
for (const u of [0.12, 0.2, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74]) {
  const p = [], q = [], e = bellyTop(u); for (let i = 0; i <= 14; i++) { const a = lerp(-1.57, e, i / 14); p.push(S(u, a)); q.push(S(u + 0.008, a)); }
  seam += line(p); hi += line(q);
  for (let i = 0; i < 26; i++) { const a = lerp(-1.4, e, i / 26), c = S(u - 0.006, a), d = S(u + 0.006, a); st += `M${f(c[0])} ${f(c[1])}L${f(d[0])} ${f(d[1])}`; }
}
for (const a of [-0.95, -0.42, 0.05]) { const p = []; for (let i = 6; i <= 52; i++) p.push(S(i / 64, a)); seam += line(p); hi += line(p.map((q) => [q[0], q[1] + 3])); }
push(`<path d="${hi}" stroke="#d8f0dc" stroke-width="2.4" fill="none" opacity=".65"/><path d="${seam}" stroke="${INK}" stroke-width="2.2" fill="none"/><path d="${st}" stroke="${INK}" stroke-width="1.3"/>`);
// two patched panels
for (const [u, a, c] of [[0.42, -0.7, "#e3a64c"], [0.24, -0.2, "#d9775a"]]) { const q = [S(u, a), S(u + 0.055, a - 0.02), S(u + 0.055, a + 0.32), S(u, a + 0.3)]; push(`<path d="${line(q, true)}" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="${line(q.map((p, i) => [p[0] + [4, -4, -4, 4][i], p[1] + [4, 4, -4, -4][i]]), true)}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-dasharray="5 4"/>`); }
// mouth, eye like a brass porthole with a heavy lid
push(`<path d="M1043 300Q990 318 938 312Q900 306 872 330" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M1040 306Q990 325 938 319Q904 314 880 334" fill="none" stroke="#f6e4bd" stroke-width="2"/>
<circle cx="862" cy="288" r="27" fill="#d99a3c" stroke="${INK}" stroke-width="3"/><circle cx="862" cy="288" r="18" fill="#1f2b34" stroke="${INK}" stroke-width="2.5"/><circle cx="868" cy="284" r="5.5" fill="#fdf3d8"/><circle cx="857" cy="294" r="2.6" fill="#8cc4b4"/>
<path d="M834 284Q846 258 868 262Q888 266 892 286Q864 272 834 284Z" fill="#4d9a90" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/><path d="M842 305Q862 322 886 306" fill="none" stroke="${INK}" stroke-width="2"/>`);
let riv = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (Math.sin(a) > -0.1) riv += `<circle cx="${f(862 + Math.cos(a) * 22.5)}" cy="${f(288 + Math.sin(a) * 22.5)}" r="1.7" fill="${INK}"/>`; }
push(riv);
// barnacle bumps on the snout
push([[1000, 226], [980, 206], [1014, 250], [955, 188], [986, 238], [962, 214]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${5 + (i % 3) * 1.5}" fill="#cfe6cf" stroke="${INK}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="1.6" fill="${INK}"/>`).join(""));
// dorsal fin with battens
push(`<path d="M396 180Q410 128 386 104Q446 112 498 141Z" fill="#6fb3a4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M412 173Q424 138 404 113M432 165Q436 138 420 117M454 157Q452 136 438 120" fill="none" stroke="${INK}" stroke-width="1.6"/>`);

// steam from the blowhole: scrolled engraver's cloud
const puffs = [[838, 74, 20], [862, 52, 25], [828, 42, 24], [894, 32, 25], [800, 22, 24], [858, 14, 30], [922, 8, 24], [768, 6, 18]];
push(`<path d="M828 108L824 92H854L850 108Z" fill="#d99a3c" stroke="${INK}" stroke-width="2.6"/><path d="M820 92H858" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
push(`<g stroke="${INK}" stroke-width="5.4">${puffs.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}"/>`).join("")}</g><g fill="#fdf6e3">${puffs.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}"/>`).join("")}</g>`);
push(`<path d="${puffs.map(([x, y, q]) => [0.72, 0.5, 0.28].map((s, i) => `M${f(x + q * s)} ${f(y - q * s * 0.3)}A${f(q * s)} ${f(q * s)} 0 0 1 ${f(x - q * s * 0.1)} ${f(y + q * s)}`).join("")).join("")}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>`);

// ---- gondola, slung on ropes ----
const gx = 410, gy = 494;
let rope = "";
for (let i = 0; i < 9; i++) { const u = lerp(0.285, 0.475, i / 8), q = S(u, 1.45), t = gx + 14 + i * 29; rope += `M${f(q[0])} ${f(q[1])}L${t} ${gy - 34}M${f(q[0])} ${f(q[1])}L${t + 16} ${gy - 34}`; }
push(`<path d="${rope}" stroke="${INK}" stroke-width="1.6"/>`);
push(`<g stroke="${INK}" stroke-linejoin="round" stroke-width="2.6"><path d="M${gx} ${gy - 20}Q${gx + 130} ${gy - 48} ${gx + 262} ${gy - 20}L${gx + 268} ${gy - 12}H${gx - 6}Z" fill="#c4553a"/>
<path d="M${gx + 6} ${gy - 12}H${gx + 256}V${gy + 34}H${gx + 6}Z" fill="#eac684"/><path d="M${gx - 22} ${gy + 34}H${gx + 306}Q${gx + 292} ${gy + 74} ${gx + 240} ${gy + 80}H${gx + 34}Q${gx - 6} ${gy + 74} ${gx - 22} ${gy + 34}Z" fill="#9a5f38"/></g>`);
let gd = ""; for (let i = 0; i < 6; i++) { const x = gx + 18 + i * 40; gd += `<path d="M${x} ${gy + 26}V${gy + 6}Q${x + 13} ${gy - 10} ${x + 26} ${gy + 6}V${gy + 26}Z" fill="${i === 2 ? "#ffe9a8" : "#3a6a72"}" stroke="${INK}" stroke-width="2.2"/><path d="M${x + 13} ${gy - 1}V${gy + 26}M${x + 4} ${gy + 20}l8-14" stroke="${i === 2 ? INK : "#d8f0dc"}" stroke-width="1.4"/>`; }
push(gd + `<path d="M${gx - 14} ${gy + 48}H${gx + 299}M${gx - 2} ${gy + 60}H${gx + 288}M${gx + 14} ${gy + 71}H${gx + 270}" stroke="${INK}" stroke-width="1.6"/>`);
let hh = ""; for (let i = 0; i < 40; i++) hh += `M${gx + 90 + i * 5} ${f(gy + 78 - i * 0.05)}l${f(5 + i * 0.05)} -${f(6 + i * 0.62)}`;
push(`<path d="${hh}" stroke="${INK}" stroke-width="1.1"/><path d="M${gx + 8} ${gy - 8}H${gx + 255}" stroke="${INK}" stroke-width="4" opacity=".5"/>`);
// propeller at the stern
push(`<path d="M${gx - 20} ${gy + 50}H${gx - 44}" stroke="${INK}" stroke-width="7"/><g transform="translate(${gx - 46} ${gy + 50})" fill="#d99a3c" stroke="${INK}" stroke-width="2.2"><path d="M0 0Q-10 -26-4 -50Q8 -46 7 -24ZM0 0Q10 26 4 50Q-8 46-7 24Z"/><ellipse rx="6" ry="8"/></g><ellipse cx="${gx - 46}" cy="${gy + 50}" rx="13" ry="54" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="14 9" opacity=".6"/>`);
// near fin over everything, ribbed like a sail
push(`<path d="M838 384Q876 396 868 422Q842 508 742 566Q714 578 712 562Q732 520 742 474Q760 402 838 384Z" fill="#5da698" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`);
let fr = ""; for (let i = 0; i < 13; i++) { const t = i / 12; fr += swell(Array.from({ length: 15 }, (_, k) => { const s = k / 14; return [lerp(lerp(806, 862, t), lerp(716, 744, t), s) + Math.sin(s * 3) * lerp(-16, 22, t), lerp(lerp(398, 408, t), 562, s), (0.5 + 2.6 * t) * Math.sin(lerp(0.3, 2.9, s))]; })); }
etch(fr);
push(`<path d="M742 566Q842 508 868 422" fill="none" stroke="#d8f0dc" stroke-width="2.4" transform="translate(-5 -4)"/>`);

// ---- roofs ----
// A house in oblique view: lit gable to the left, tiled slope and shaded wall running back to the right
function house(x, yb, gw, rw, ye, hp, c, roof, o = {}) {
  const s = rw * 0.1, yp = ye - hp, A = x + gw / 2;
  push(`<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M${f(x + gw)} ${ye}L${f(x + gw + rw)} ${f(ye - s)}V${yb}H${f(x + gw)}Z" fill="${o.side || "#c48a55"}"/><path d="M${x} ${yb}V${ye}L${f(A)} ${f(yp)}L${f(x + gw)} ${ye}V${yb}Z" fill="${c}"/><path d="M${f(A - 3)} ${f(yp - 5)}L${f(A + rw)} ${f(yp - s - 5)}L${f(x + gw + rw + 9)} ${f(ye - s + 7)}L${f(x + gw + 9)} ${ye + 8}Z" fill="${roof}"/><path d="M${x - 9} ${ye + 8}L${f(A - 3)} ${f(yp - 5)}L${f(x + gw + 9)} ${ye + 8}L${f(x + gw + 1)} ${ye + 9}L${f(A - 2)} ${f(yp + 6)}L${x - 1} ${ye + 9}Z" fill="#f8efd6"/></g>`);
  // tiles: rows of small scallops
  const rowsN = Math.max(4, Math.round(hp / 10)); let t = "", wh = "";
  for (let k = 1; k <= rowsN; k++) {
    const v = k / (rowsN + 0.4), x0 = lerp(A - 3, x + gw + 9, v), y0 = lerp(yp - 5, ye + 8, v), m = Math.floor(rw / 12);
    t += `M${f(x0)} ${f(y0)}`; for (let j = 0; j < m; j++) t += `q${f(rw / m / 2)} 6 ${f(rw / m)} ${f(-s / m)}`;
  }
  for (let q = x + gw + 5; q < x + gw + rw; q += 5) { const e = ye + 10 - ((q - x - gw) / rw) * s; if (e < yb) wh += `M${f(q)} ${f(e)}V${yb}`; }
  push(`<path d="${t}" fill="none" stroke="${INK}" stroke-width="1.3"/><path d="${wh}" stroke="${INK}" stroke-width="1.1" opacity=".8"/>`);
  if (o.win !== false) {
    const wx = A - 9, wy = ye - hp * 0.32;
    push(`<path d="M${f(wx)} ${f(wy + 30)}V${f(wy + 8)}Q${f(wx + 9)} ${f(wy - 4)} ${f(wx + 18)} ${f(wy + 8)}V${f(wy + 30)}Z" fill="#3a5a66" stroke="${INK}" stroke-width="2"/><path d="M${f(A)} ${f(wy + 2)}v28M${f(wx)} ${f(wy + 16)}h18" stroke="#f8efd6" stroke-width="1.5"/>`);
    for (let y = ye + 40; y < yb - 20; y += 46) for (const q of [0.2, 0.62]) push(`<rect x="${f(x + gw * q)}" y="${y}" width="${f(gw * 0.2)}" height="26" fill="#3a5a66" stroke="${INK}" stroke-width="1.8"/>`);
  }
}
const chim = (x, y, w, h, smoke) => {
  push(`<path d="M${x} ${y}V${y - h}h${w}V${y}Z" fill="#c4553a" stroke="${INK}" stroke-width="2.2"/><path d="M${f(x + w * 0.6)} ${y - h}h${f(w * 0.4)}V${y}h${f(-w * 0.4)}Z" fill="${INK}" opacity=".45"/><path d="M${x - 3} ${y - h}h${w + 6}v-6h${-w - 6}Z" fill="#eac684" stroke="${INK}" stroke-width="2"/>${[0.15, 0.6].map((q) => `<path d="M${f(x + w * q)} ${y - h - 6}v-10h${f(w * 0.26)}v10Z" fill="#d9775a" stroke="${INK}" stroke-width="1.6"/>`).join("")}`);
  if (smoke) push(`<path d="M${x + w / 2} ${y - h - 20}q-10 -12 0 -22t2 -24q-8 -8 0 -18" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".6"/><path d="M${x + w / 2 + 6} ${y - h - 20}q-10 -12 0 -22t2 -22" fill="none" stroke="${INK}" stroke-width="1" opacity=".6"/>`);
};
// middle row
house(-30, 800, 74, 96, 652, 44, "#f1d79f", "#c97a52", {}); chim(100, 616, 20, 34, true);
house(150, 800, 66, 110, 668, 40, "#eec98c", "#b96a4a"); 
house(330, 800, 80, 90, 690, 46, "#f1d79f", "#6d8f86", { side: "#b98a5c" }); chim(446, 652, 18, 30, false);
house(720, 800, 70, 100, 676, 42, "#f1d79f", "#c97a52"); chim(818, 640, 20, 30, true);
house(500, 800, 84, 120, 700, 48, "#eec98c", "#c97a52"); chim(676, 664, 18, 26, false);
// the mooring tower at the nose
push(`<g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><path d="M1062 800V470H1118V800Z" fill="#eec98c"/><path d="M1118 470H1146V800H1118Z" fill="#b9814f"/><path d="M1050 470H1156V456H1050Z" fill="#f8efd6"/><path d="M1068 456L1090 372H1112L1136 456Z" fill="#6d8f86"/></g>`);
let tw = ""; for (let y = 476; y < 800; y += 5) tw += `M1120 ${y}H1144`; for (let k = 0; k < 9; k++) tw += `M${f(1104 + k)} 376L${f(1110 + k * 2.9)} 454`;
push(`<path d="${tw}" stroke="${INK}" stroke-width="1.4"/><circle cx="1090" cy="508" r="21" fill="#fdf6e3" stroke="${INK}" stroke-width="3"/><path d="M1090 508V494M1090 508L1100 513" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
<path d="M1078 580V560Q1090 546 1102 560V580ZM1078 640V620Q1090 606 1102 620V640Z" fill="#3a5a66" stroke="${INK}" stroke-width="2.2"/>
<path d="M1101 372V286" stroke="${INK}" stroke-width="7"/><path d="M1101 300L1076 372M1101 300L1128 372M1086 344H1117M1080 358L1117 344" stroke="${INK}" stroke-width="2.4" fill="none"/>
<circle cx="1101" cy="286" r="9" fill="#d99a3c" stroke="${INK}" stroke-width="2.6"/><path d="M1045 292Q1070 304 1093 288" stroke="${INK}" stroke-width="3.4" fill="none"/><circle cx="1047" cy="291" r="6.5" fill="none" stroke="#d99a3c" stroke-width="4"/>
<path d="M1101 277V238" stroke="${INK}" stroke-width="3"/><path d="M1102 238Q1122 230 1136 242T1166 240V258Q1150 264 1136 258T1102 256Z" fill="#c4553a" stroke="${INK}" stroke-width="2.2"/>`);
house(860, 800, 84, 120, 708, 50, "#f1d79f", "#b0523a"); chim(1000, 668, 22, 34, false);

// landing stage under the gondola: posts, deck, rail, travellers
push(`<path d="M452 800V642M520 800V642M590 800V642M660 800V642M452 700L520 642M520 700L452 642M590 700L660 642M660 700L590 642" stroke="${INK}" stroke-width="8"/><path d="M452 800V642M520 800V642M590 800V642M660 800V642M452 700L520 642M520 700L452 642M590 700L660 642M660 700L590 642" stroke="#a8693f" stroke-width="4"/>
<path d="M424 630H700V646H424Z" fill="#c98f56" stroke="${INK}" stroke-width="2.6"/>`);
let pk = ""; for (let x = 440; x < 700; x += 16) pk += `M${x} 630v16`; push(`<path d="${pk}" stroke="${INK}" stroke-width="1.2"/>`);
push(`<path d="M540 ${gy + 78}L592 630M556 ${gy + 78}L608 630" stroke="${INK}" stroke-width="3"/>`);
let lad = ""; for (let i = 1; i < 6; i++) lad += `M${f(540 + i * 8.6)} ${f(gy + 78 + i * 9.6)}h16`; push(`<path d="${lad}" stroke="${INK}" stroke-width="2.4"/>`);
const man = (x, y, coat, o = "") => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"><path d="M-4 -12L-5 0M4 -12L5 0" stroke-width="3.6"/><path d="M-6 -30Q0 -36 6 -30L9 -9H-9Z" fill="${coat}"/><circle cy="-38" r="5.6" fill="#f0c394"/>${o}</g>`;
const hat = `<path d="M-9 -41H9M-5 -42V-52H5V-42Z" fill="${INK}" stroke-width="2"/>`, bon = `<path d="M-7 -38Q-8 -47 1 -46Q8 -45 6 -40Z" fill="#c4553a"/>`;
push(man(452, 630, "#c4553a", hat + `<path d="M6 -28L16 -44" stroke-width="3"/>`) + man(476, 630, "#4d9a90", bon + `<path d="M-6 -27L-15 -40" stroke-width="3"/>`) + `<path d="M494 630v-15h22v15Z" fill="#9a5f38" stroke="${INK}" stroke-width="2"/><path d="M500 615q5-7 10 0M494 621h22" stroke="${INK}" stroke-width="1.6" fill="none"/>` + man(640, 630, "#d99a3c", hat) + man(664, 630, "#3a5a66", `<path d="M-7 -40Q0 -48 7 -40Z" fill="${INK}"/><path d="M6 -28L18 -36" stroke-width="3"/>`));
push(`<path d="M682 594Q700 560 690 ${gy + 40}" stroke="${INK}" stroke-width="2" fill="none"/>`);

// front row, biggest and darkest
house(-60, 800, 120, 150, 742, 62, "#f1d79f", "#a9482f"); chim(150, 700, 28, 46, false);
house(250, 800, 100, 130, 764, 50, "#eec98c", "#4f7d78", { side: "#a87448" });
house(690, 800, 110, 150, 760, 56, "#f1d79f", "#a9482f"); chim(880, 716, 26, 40, false);
house(980, 830, 110, 190, 764, 54, "#eec98c", "#7d4a5a");
// the whale's shade falls across the town, laid as slanting lines
let sh = ""; for (let i = 0; i < 120; i++) { const x = 380 + i * 6, k = Math.sin((i / 119) * Math.PI); sh += `M${x} ${f(728 - 34 * k)}l${f(-22 * k)} ${f(66 * k)}`; }
push(`<path d="${sh}" stroke="${INK}" stroke-width="1.8" opacity=".3"/>`);
// swifts and one cat on a ridge
push(`<path d="M300 440q9-9 14 0q6-8 15-2M340 462q7-7 11 0q5-6 12-1M262 400q6-6 9 0q4-5 10-1M990 520q9-9 14 0q6-8 15-2" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M86 672Q82 650 94 644L93 632L99 638L105 633Q109 642 104 648Q114 660 111 672ZM111 670Q124 668 122 654" fill="${INK}" stroke="${INK}" stroke-width="2"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#plate)" opacity=".4"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 183</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
