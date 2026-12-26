// 112 — What the Boat Doesn't Know
// A cut-paper section through the sea: strata of blue card stacked like a lightbox, a white whale
// with slits cut along its body, and a very small red boat. Shadows are stacked offsets, not blurs.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1121;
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const out = [];
const push = (s) => out.push(s);

// Catmull-Rom through control points, n samples per span
function spline(p, n = 12, closed = false) {
  const m = p.length, res = [], at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      res.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  if (!closed) res.push(p[m - 1].slice());
  return res;
}
// The same curve written as cubic Beziers
function smooth(p, closed = false) {
  const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
}


push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>What the Boat Doesn't Know</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbe9c6"/><stop offset="1" stop-color="#f7d3a4"/></linearGradient>
  <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eafff6" stop-opacity="0"/><stop offset=".12" stop-color="#eafff6" stop-opacity=".42"/><stop offset="1" stop-color="#eafff6" stop-opacity="0"/></linearGradient>
  <filter id="paper" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="9" result="n"/>
    <feDiffuseLighting in="n" lighting-color="#fff" surfaceScale="0.9"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>`);

// One sheet of card: stacked soft shadow (light from the upper left), a bright cut edge, the face
let uid = 0;
function card(d, fill, lift = 1, edge = "#ffffff", extra = "") {
  const id = `c${uid++}`;
  push(`<defs><path id="${id}" d="${d}" ${extra}/></defs><g fill="#04182b" opacity=".13">`);
  for (const k of [3, 6, 10, 15]) push(`<use href="#${id}" transform="translate(${f(k * 0.55 * lift)} ${f(k * lift)})"/>`);
  push(`</g><use href="#${id}" fill="${edge}" opacity=".55" transform="translate(-.9 -1.4)"/><use href="#${id}" fill="${fill}"/>`);
}

// sun and two paper clouds
card("M228 104a66 66 0 1 0 132 0a66 66 0 1 0 -132 0Z", "#f4a259", 0.7);
card("M0 92C40 60 84 70 104 96C140 78 186 92 196 122C230 118 258 134 262 152L0 152Z", "#fff6e2", 0.8);
card("M930 74C948 48 990 44 1012 66C1040 46 1086 56 1094 82C1130 74 1160 88 1168 108L884 108C888 90 906 76 930 74Z", "#fff6e2", 0.8);

// water strata; the first three carry real wave crests
function swell(y, amp, len, ph) {
  const pts = [];
  for (let x = -40; x <= W + 60; x += len / 2) pts.push([x + ph, y + (Math.round((x + 40) / (len / 2)) % 2 ? amp : -amp) + r(-amp, amp) * 0.4]);
  return smooth([[-60, y], ...pts, [W + 90, y]]) + `L${W + 90} ${H + 30}L-60 ${H + 30}Z`;
}
function crests(y, len, h, ph) {
  let d = `M-80 ${H + 30}L-80 ${y}`;
  for (let x = -80 + ph; x < W + 80; x += len) d += `C${f(x + len * 0.4)} ${y + 6} ${f(x + len * 0.62)} ${y - h * 0.5} ${f(x + len * 0.72)} ${y - h}C${f(x + len * 0.74)} ${y - h * 0.4} ${f(x + len * 0.84)} ${y} ${f(x + len)} ${y}`;
  return d + `L${W + 120} ${H + 30}Z`;
}
card(crests(178, 118, 24, 0), "#bfe6dc", 0.8);
card(crests(202, 150, 28, -60), "#93d2cd", 0.9);

// the boat: hull, mast, sail, one rower; sits behind the nearest crest
push(`<g transform="translate(806 192) rotate(-4) scale(.86)">`);
card("M-4 -86L-4 -14L-46 -14C-34 -34 -20 -58 -4 -86Z", "#fff9ec", 0.45);
card("M3 -78L3 -14L30 -14C26 -36 16 -58 3 -78Z", "#f4a259", 0.45);
push(`<path d="M-1.4 -94h3v92h-3z" fill="#5d3322"/><path d="M34 -14C34 -25 38 -30 42 -30C46 -30 50 -25 50 -14Z" fill="#23415c"/><circle cx="42" cy="-35" r="5.4" fill="#e9b98c"/><path d="M33 -37L42 -45L51 -37Z" fill="#fff3d2"/>`);
card("M-64 -14L70 -14C62 8 46 20 28 20L-32 20C-48 18 -60 4 -64 -14Z", "#d8412f", 0.6);
push(`<path d="M-60 -6L66 -6" stroke="#fff3df" stroke-width="3.4"/></g>`);

card(crests(230, 190, 26, 40), "#62b7bf", 1);
card(swell(318, 13, 420, 0), "#3f9cb0", 1);
// light through the water
push(`<g fill="url(#ray)"><path d="M430 236L520 236L400 700L190 700Z"/><path d="M590 236L640 236L610 640L500 640Z"/><path d="M730 236L850 236L960 720L720 720Z"/><path d="M930 236L970 236L1130 640L1050 640Z"/></g>`);
card(swell(430, 16, 520, -60), "#2b7d9b", 1);
card(swell(548, 18, 460, 40), "#1d5f84", 1);

// ---------- whale, drawn level and facing right, then tipped up towards the boat
push(`<g transform="translate(560 474) rotate(-15) scale(1.06)">`);
// far flipper
card(smooth([[214, 84], [196, 130], [160, 178], [122, 206], [116, 192], [132, 150], [150, 96]], true), "#a9c6cd", 0.8);
// flukes, behind the tail stock
card("M-318 -14C-346 -24 -374 -58 -396 -98C-410 -122 -432 -134 -462 -136C-450 -110 -446 -80 -424 -48C-416 -34 -402 -20 -388 -8C-412 -8 -444 6 -466 30C-480 48 -496 56 -514 58C-488 78 -440 80 -404 62C-370 46 -338 28 -318 18Z", "#f6f0e2", 1);
const back = [[-326, -14], [-250, -32], [-176, -56], [-132, -82], [-112, -92], [-108, -74], [-60, -88], [40, -104], [150, -102], [250, -80], [332, -46], [378, -12], [388, 14]];
const under = [[388, 14], [384, 40], [340, 78], [260, 112], [160, 126], [40, 118], [-80, 90], [-200, 52], [-326, 16]];
const body = smooth(back) + smooth(under).replace(/^M[^C]*/, "") + "Z";
card(body, "#f6f0e2", 1.5);
push(`<clipPath id="bd"><path d="${body}"/></clipPath>`);
// throat and belly: a second sheet with pleats cut through it
const jaw = [[390, 20], [330, 26], [262, 20], [214, 26], [192, 50], [150, 66], [60, 72], [-60, 66], [-190, 47]];
push(`<g clip-path="url(#bd)">`);
card(smooth(jaw) + "L-190 200L420 200Z", "#bcd6d8", 0.35);
let pl = "";
for (let i = 1; i <= 8; i++) {
  const t = i / 9, a = [], b = [];
  const n = 16;
  for (let k = 0; k <= n; k++) {
    const x = lerp(372 - i * 7, -10 - i * 12 + 60 * Math.abs(t - 0.5), k / n);
    const top = x > 262 ? lerp(20, 23, (x - 262) / 130) : x > 192 ? lerp(50, 20, (x - 192) / 70) : lerp(72, 52, clamp(x / 192));
    const bot = x > 340 ? lerp(78, 30, (x - 340) / 48) : x > 160 ? lerp(126, 78, Math.pow((x - 160) / 180, 1.4)) : lerp(112, 126, clamp(x / 160));
    const y = lerp(top + 3, bot, t), w = 1.9 * Math.sin((k / n) * Math.PI) + 0.2;
    a.push([x, y - w]); b.unshift([x, y + w]);
  }
  pl += smooth([...a.filter((_, k) => k % 4 === 0), ...b.filter((_, k) => k % 4 === 0)], true);
}
push(`<path d="${pl}" fill="#2b6d8d"/></g>`);
// slits cut along the back, following the body
let sl = "";
for (let row = 0; row < 5; row++) for (let i = 0; i < 24; i++) {
  const x = 168 - i * 20 - row * 9, u = (x + 326) / 500;
  if (x < -300 + row * 24) continue;
  const top = -104 * Math.pow(clamp(u + 0.06), 0.72), y = top + 20 + row * 23 * clamp(u + 0.25, 0.25, 1), lim = 40 * clamp(u + 0.2);
  if (y > lim) continue;
  const w = (4.4 - row * 0.45) * clamp(0.45 + u), L = 8.6 - row * 0.5, a = -8 * (1 - u) - 4;
  sl += `<path d="M${f(-L)} 0Q0 ${f(-w)} ${f(L)} 0Q0 ${f(w)} ${f(-L)} 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"/>`;
}
push(`<g fill="#2b7d9b">${sl}</g>`);
// head: knobs, blowhole, mouth, eye
push(`<path d="M388 16C340 22 300 14 262 14C226 14 206 26 196 50" fill="none" stroke="#174b6b" stroke-width="4" stroke-linecap="round"/>
<path d="M176 20C186 8 204 8 212 18C202 27 186 28 176 20Z" fill="#fff"/><circle cx="195" cy="17.5" r="6" fill="#0c2a44"/><circle cx="197" cy="15.4" r="1.8" fill="#fff"/>
<path d="M172 10C184 -2 206 -2 218 10" fill="none" stroke="#174b6b" stroke-width="2.4" stroke-linecap="round"/>`);
push(`<g fill="#bcd6d8">${[[356, -10], [336, -24], [312, -32], [288, -44], [262, -50], [330, -4], [304, -12], [276, -20], [248, -28], [350, 6], [320, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6"/>`).join("")}</g>
<path d="M196 -93C202 -100 214 -98 218 -89" stroke="#174b6b" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
// near flipper: long, with a knobbed leading edge
push(`<g transform="rotate(24 100 62)">`);
card(smooth([[132, 56], [118, 96], [98, 122], [92, 142], [72, 164], [64, 186], [42, 208], [30, 228], [2, 250], [-26, 262], [-34, 252], [-18, 222], [2, 182], [22, 138], [44, 96], [74, 58], [104, 44]], true), "#f6f0e2", 1.1);
push(`<g fill="none" stroke="#9cc0c8" stroke-width="2.6" stroke-linecap="round"><path d="M98 74C78 116 48 176 6 228"/><path d="M80 80C62 116 38 160 12 200"/></g></g></g>`);

// a school of small fish turning under the flipper
const fish = (x, y, s, a, c) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s)})" d="M12 0C6 -6 -4 -6 -11 -1L-18 -6L-16 0L-18 6L-11 1C-4 6 6 6 12 0Z" fill="${c}"/>`;
let sh = "", fs = "";
for (let i = 0; i < 34; i++) {
  const t = i / 33, a = lerp(2.5, 0.35, t), R0 = 212 + r(-30, 30);
  const x = 868 + Math.cos(a) * R0 * 1.15, y = 452 + Math.sin(a) * R0 * 0.82, ang = (Math.atan2(-Math.cos(a) * 0.82, Math.sin(a) * 1.15) * 180) / Math.PI, s = r(0.8, 1.3);
  sh += fish(x + 5, y + 9, s, ang, "#04182b"); fs += fish(x, y, s, ang, i % 5 ? "#ffd27a" : "#f4a259");
}
push(`<g opacity=".28">${sh}</g>${fs}`);

// ---------- foreground sheets: sea bed, kelp, coral; darker towards the eye
card("M-30 690C60 640 130 668 210 690C330 722 420 700 520 716C640 734 760 700 860 704C980 706 1070 650 1230 640L1230 840L-30 840Z", "#164a6e", 1.1);
function kelp(x, y, h, lean, s, n) {
  // stem with alternating blades, one closed outline each
  let d = "";
  const at = (t) => [x + lean * t * t + 16 * s * Math.sin(t * 5 + x), y - h * t];
  const st = Array.from({ length: 9 }, (_, i) => at(i / 8));
  d += smooth([...st.map(([a, b], i) => [a - (4 - i * 0.4) * s, b]), ...st.slice().reverse().map(([a, b], i) => [a + (0.8 + i * 0.4) * s, b])], true);
  for (let i = 1; i <= n; i++) {
    const t = i / n, [a, b] = at(t), k = i % 2 ? 1 : -1, L = 62 * s * (1 - 0.45 * t), up = 40 * s;
    d += `M${f(a)} ${f(b)}C${f(a + k * L * 0.3)} ${f(b - up * 0.1)} ${f(a + k * L * 0.9)} ${f(b - up * 0.4)} ${f(a + k * L)} ${f(b - up * 1.3)}C${f(a + k * L * 0.5)} ${f(b - up * 1.1)} ${f(a + k * L * 0.1)} ${f(b - up * 0.7)} ${f(a)} ${f(b)}Z`;
  }
  return d;
}
card(kelp(1090, 710, 380, -46, 1, 13), "#1f6f7e", 1, "#9fe0d5");
card(kelp(1018, 730, 230, 20, 0.75, 9), "#2a8a8c", 1, "#9fe0d5");
// fan coral: recursive branches
function coral(x, y, len, a, w) {
  if (len < 9) return `M${f(x)} ${f(y)}h.1`;
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  let d = `M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}`;
  for (const k of [-0.42, 0.36]) d += coral(x2, y2, len * r(0.68, 0.82), a + k + r(-0.12, 0.12), w);
  return d;
}
for (const [x, y, l, w, c] of [[318, 742, 34, 7, "#d8412f"], [884, 742, 28, 6, "#f4a259"]]) {
  const d = coral(x, y, l, -Math.PI / 2, w);
  push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}"><path d="${d}" stroke="#04182b" opacity=".2" transform="translate(9 15)"/><path d="${d}" stroke="#04182b" opacity=".25" transform="translate(4 7)"/><path d="${d}" stroke="${c}"/></g>`);
}
card("M-30 560C10 548 44 580 58 626C76 684 130 690 170 716C250 764 360 742 460 758C600 780 700 742 830 752C930 758 1000 740 1060 716C1120 690 1130 610 1180 572C1200 556 1216 556 1230 560L1230 840L-30 840Z", "#0f3557", 1.3, "#7fb8d0");
card(kelp(20, 830, 250, -26, 1.1, 8), "#0d4a5c", 1.1, "#7fc8c8");
card("M-30 700C20 690 60 730 120 750C220 782 330 772 480 786C640 800 800 776 940 782C1050 786 1130 760 1230 700L1230 840L-30 840Z", "#08243f", 1.4, "#5c93b4");

push(`<rect width="${W}" height="${H}" filter="url(#paper)" style="mix-blend-mode:multiply" opacity=".55"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 112</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
