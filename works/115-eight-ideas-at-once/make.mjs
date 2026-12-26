// 115 — Eight Ideas at Once
// A hand-tinted copperplate octopus. Every limb is a tapering tube cut by curved burin strokes that
// swell on the side away from the light; painter's order lets one arm throw its shade on the next.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 1151;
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


const INK = "#182234", SKIN = "#f6c3a0";
const L3 = [-0.52, -0.62, 0.59]; // light: upper left, towards us
const q1 = (n) => Math.round(n * 10) / 10;
const P = (p) => `${q1(p[0])} ${q1(p[1])}`;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Eight Ideas at Once</title>
<defs>
  <pattern id="sh" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(52)"><path d="M0 1.2H4.4" stroke="${INK}" stroke-width="2.3"/></pattern>
  <g id="s"><circle r="10" fill="#fdeeda" stroke="${INK}" stroke-width="1.7"/><circle r="6.4" fill="none" stroke="${INK}"/><circle r="3.7" fill="${INK}"/></g>
  <radialGradient id="sea" cx=".45" cy=".42" r=".8"><stop offset="0" stop-color="#d8e2cf"/><stop offset="1" stop-color="#9dbdb4"/></radialGradient>
  <filter id="plate" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="11"/>
    <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 -1.6 0.95"/>
  </filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sea)"/>`);

// ---------- ruled water: long strokes that thicken towards the edges of the plate
let thin = "", mid = "", fat = "";
for (let y = 4; y < H; y += 5.2) {
  const ph = y * 0.021, pts = [];
  for (let x = -20; x <= W + 20; x += 155) pts.push([x, y + 5 * Math.sin(x * 0.008 + ph) + 2.5 * Math.sin(x * 0.021 - ph * 2)]);
  const d = smooth(pts);
  const e = Math.abs(y - 360) / 400;
  if (e > 0.7) fat += d; else if (e > 0.32) mid += d; else thin += d;
}
push(`<g fill="none" stroke="${INK}"><path d="${thin}" stroke-width="1.5"/><path d="${mid}" stroke-width="2.1"/><path d="${fat}" stroke-width="2.8"/></g>`);

// ---------- a limb: [x, y, radius] spine; side = which flank carries suckers (0 = none)
function limb(ctrl, side, opt = {}) {
  const raw = spline(ctrl, 40), s = [raw[0]];
  // resample evenly
  let acc = 0;
  for (let i = 1; i < raw.length; i++) { acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); if (acc >= 3) { s.push(raw[i]); acc = 0; } }
  const n = s.length, fr = s.map((p, i) => {
    const a = s[Math.max(0, i - 2)], b = s[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { x: p[0], y: p[1], r: Math.max(1.5, p[2]), t, n: [-t[1], t[0]] };
  });
  const at = (q, v, u = 0) => [q.x + q.n[0] * v * q.r + q.t[0] * u, q.y + q.n[1] * v * q.r + q.t[1] * u];
  const shade = (q, v) => { const z = Math.sqrt(1 - v * v); return q.n[0] * v * L3[0] + q.n[1] * v * L3[1] + z * L3[2]; };
  // cast shade, all of it under this limb
  const poly = (a, b) => { const l = [], w = []; for (let i = a; i <= b; ) { l.push(at(fr[i], 1)); w.unshift(at(fr[i], -1)); const st = fr[i].r < 9 ? 2 : fr[i].r < 24 ? 4 : 6; i = i < b ? Math.min(b, i + st) : b + 1; } return [l, w]; };
  const [lw, rw] = poly(0, n - 1);
  push(`<path d="M${[...lw, ...rw].map(P).join("L")}Z" fill="url(#sh)" transform="translate(${opt.cast ?? 11} ${(opt.cast ?? 11) * 1.35})"/>`);
  {
    const a = 0, b = n - 1, l = lw, w = rw;
    push(`<path d="M${[...lw, ...rw].map(P).join("L")}Z" fill="${SKIN}"/>`);
    let d = "", next = 0, x = "";
    for (let i = a; i < b; i++) {
      if (i < next) continue;
      const q = fr[i], bow = q.r * (opt.bow ?? 0.34), step = clamp(q.r * 0.085, 2.5, opt.step ?? 4.6);
      next = i + Math.max(1, Math.round(step / 3 + r(-0.2, 0.2)));
      // dark flank: walk in from the edge until the surface turns to the light
      const dark = shade(q, 0.95) < shade(q, -0.95) ? 1 : -1;
      const curve = (v) => at(q, v, bow * Math.sqrt(1 - v * v) - bow * 0.5);
      let v0 = 1; const lim = (opt.lim ?? 0.6) + 0.09 * Math.sin(i * 0.23) + r(-0.06, 0.06);
      while (v0 > -0.9 && shade(q, dark * v0) < lim) v0 -= 0.06;
      if (v0 < 0.94) {
        const p0 = curve(dark * v0), p1 = curve(dark), vm = (v0 + 1) / 2, m = curve(dark * vm), c = [2 * m[0] - (p0[0] + p1[0]) / 2, 2 * m[1] - (p0[1] + p1[1]) / 2];
        const th = clamp(step * 0.62 * (0.75 - shade(q, dark * 0.95)), 0.8, step * 0.8), o = [q.t[0] * th, q.t[1] * th];
        d += `M${P(p0)}Q${P(c)} ${P(p1)}l${P(o)}Q${P([c[0] + o[0] * 1.15, c[1] + o[1] * 1.15])} ${P(p0)}Z`;
      }
      // lit flank: a short light tick
      if (q.r > 9 && shade(q, -dark * 0.9) < 0.75) {
        const p0 = curve(-dark), p1 = curve(-dark * r(0.62, 0.8));
        x += `M${P(p0)}L${P(p1)}`;
      }
      // second, crossing cut in the deepest shade
      if (q.r > 15 && shade(q, dark * 0.9) < 0.12) { const e = at(q, dark * 0.98, 0), g = at(q, dark * 0.5, -q.r * 0.42); x += `M${P(e)}L${P(g)}`; }
    }
    push(`<path d="${d}" fill="${INK}"/><path d="${x}" stroke="${INK}" stroke-width=".9" fill="none"/>`);
    push(`<path d="M${l.map(P).join("L")}L${w.map(P).join("L")}" fill="none" stroke="${INK}" stroke-width="${opt.line ?? 2.2}" stroke-linejoin="round"/>`);
    // suckers: two rows, shrinking to the tip
    if (side) {
      let sk = "", last = 0;
      for (let i = a; i < b; i++) {
        const q = fr[i];
        if (i < last || i < (opt.from ?? 14)) continue;
        const R = Math.max(1.6, q.r * 0.25);
        last = i + Math.max(2, Math.round((R * 2.25) / 3));
        for (const [v, k] of [[0.9, 0.86], [0.4, 1]]) {
          const c = at(q, side * v, (v > 0.5 ? 0 : R) + q.r * 0.05), ang = (Math.atan2(q.n[1], q.n[0]) * 180) / Math.PI, rx = R * k * (v > 0.5 ? 0.72 : 0.95), ry = R * k;
          sk += `<use href="#s" transform="translate(${P(c)})rotate(${Math.round(ang)})scale(${(rx / 10).toFixed(2)} ${(ry / 10).toFixed(2)})"/>`;
        }
      }
      push(sk);
    }
  }
}

// ---------- the animal, back to front
limb([[620, 430, 50], [760, 410, 48], [900, 340, 42], [990, 230, 36], [1060, 130, 30], [1140, 120, 24], [1166, 190, 18], [1118, 226, 13], [1086, 192, 9], [1102, 172, 5], [1116, 184, 2]], 1);
limb([[510, 400, 52], [456, 300, 48], [470, 190, 41], [430, 90, 34], [340, 30, 28], [220, -30, 22]], -1);
limb([[500, 430, 58], [390, 372, 52], [280, 340, 45], [180, 270, 38], [150, 160, 31], [220, 90, 25], [310, 120, 19], [312, 196, 14], [254, 206, 9], [246, 174, 5], [262, 168, 2]], -1 * -1);
limb([[610, 455, 58], [730, 486, 53], [850, 470, 46], [960, 410, 39], [1060, 400, 33], [1150, 450, 27], [1230, 440, 22]], -1);
limb([[480, 450, 58], [360, 480, 52], [240, 450, 45], [120, 450, 38], [48, 540, 31], [84, 636, 25], [172, 640, 19], [186, 574, 13], [136, 560, 8], [126, 582, 3], [142, 592, 2]], -1);
limb([[590, 490, 60], [680, 580, 54], [790, 636, 47], [900, 610, 40], [1000, 560, 34], [1100, 590, 28], [1120, 680, 22], [1050, 716, 16], [1004, 676, 11], [1026, 652, 6], [1042, 668, 3]], 1);
limb([[500, 490, 60], [420, 590, 53], [330, 680, 46], [220, 724, 38], [110, 730, 31], [-40, 700, 25]], -1);
limb([[545, 500, 62], [530, 620, 55], [580, 720, 46], [690, 756, 38], [780, 722, 31], [776, 650, 24], [706, 640, 18], [682, 688, 12], [716, 706, 7], [726, 690, 3]], -1);
// mantle and head
limb([[846, 26, 8], [830, 48, 62], [784, 100, 116], [724, 178, 142], [664, 264, 128], [610, 344, 104], [566, 412, 112], [540, 462, 92], [526, 492, 44], [522, 502, 10]], 0, { bow: 0.42, step: 5.2, lim: 0.66, line: 2.8, cast: 18 });
// warts and wrinkles on the mantle
let wart = "";
for (let i = 0; i < 46; i++) { const t = r(0.02, 0.8), v = r(-0.72, 0.35), x = lerp(812, 600, t) + v * 104, y = lerp(76, 350, t) + v * 78, q = r(2.2, 6.2); wart += `<path d="M${P([x - q, y])}a${f(q)} ${f(q)} 0 1 1 ${f(q * 2)} 0" fill="#fdeeda" stroke="none"/><path d="M${P([x + q * 0.7, y - q * 0.7])}a${f(q)} ${f(q)} 0 0 1 ${f(-q * 1.5)} ${f(q * 1.4)}"/>`; }
push(`<g fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round">${wart}</g>`);
// brow ridges and eyes
function eye(x, y, R, rot) {
  let h = "", lid = "";
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, k = 0.5 + 0.5 * Math.cos(a - 0.9), q = R * (1.36 - 0.24 * k); h += `M${P([x + Math.cos(a) * R * 1.4, y + Math.sin(a) * R * 1.4])}L${P([x + Math.cos(a + 0.1) * lerp(R * 1.32, R * 1.02, k), y + Math.sin(a + 0.1) * lerp(R * 1.32, R * 1.02, k)])}`; }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; lid += `M${P([x + Math.cos(a) * R * 0.95, y + Math.sin(a) * R * 0.95])}L${P([x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6])}`; }
  push(`<circle cx="${x}" cy="${y}" r="${f(R * 1.42)}" fill="${SKIN}" stroke="${INK}" stroke-width="2.4"/><path d="${h}" stroke="${INK}" stroke-width="1.9"/>
<circle cx="${x}" cy="${y}" r="${R}" fill="#f3c33f" stroke="${INK}" stroke-width="3"/><path d="${lid}" stroke="${INK}" stroke-width="1.2"/>
<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${f(-R * 0.72)} ${f(-R * 0.1)}C${f(-R * 0.4)} ${f(-R * 0.4)} ${f(R * 0.4)} ${f(-R * 0.4)} ${f(R * 0.72)} ${f(-R * 0.1)}C${f(R * 0.6)} ${f(R * 0.32)} ${f(-R * 0.6)} ${f(R * 0.32)} ${f(-R * 0.72)} ${f(-R * 0.1)}Z" fill="${INK}"/></g><circle cx="${f(x - R * 0.36)}" cy="${f(y - R * 0.42)}" r="${f(R * 0.17)}" fill="#fff"/>`);
}
eye(504, 372, 27, -14); eye(652, 428, 31, 24);

push(`<rect width="${W}" height="${H}" filter="url(#plate)" opacity=".16"/>
<path d="M0 0H${W}V${H}H0ZM20 20V780H1180V20Z" fill="#f4ead2" fill-rule="evenodd"/><path d="M20 20H1180V780H20Z" fill="none" stroke="${INK}" stroke-width="2"/><path d="M14.5 14.5H1185.5V785.5H14.5Z" fill="none" stroke="${INK}" stroke-width=".8"/>`);
push(`<path d="M1040 752H1172V772H1040Z" fill="#f4ead2"/><text x="${W - 38}" y="${H - 34}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.6">thira-gallery · 115</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
