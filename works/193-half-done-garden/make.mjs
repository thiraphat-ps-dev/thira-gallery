// 193 — Half-Done Garden
// Embroidery in progress. Every stitch is its own line: petals are long-and-short satin stitch
// running from the heart to the tip, leaves are fishbone stitch slanting off a midrib, stems are
// stem stitch and the hearts are French knots. The shade of each thread comes from the angle it
// makes with the light, which is what gives satin stitch its sheen.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19303;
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
<title>Half-Done Garden</title>`);

const CX = 500, CY = 408, R = 336;
const DEG = Math.PI / 180, LIGHT = -128 * DEG;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");

push(`<defs>
<pattern id="wv" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#214a47"/><path d="M0 1.2H2.4M2.6 3.7H5" stroke="#34655f" stroke-width="1.7"/><path d="M3.8 0V2.4M1.3 2.6V5" stroke="#2a5651" stroke-width="1.7"/><path d="M0 2.5H5M2.5 0V5" stroke="#17332f" stroke-width=".5"/></pattern>
<radialGradient id="tb" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#f3dcc4"/><stop offset="1" stop-color="#d9b093"/></radialGradient>
<linearGradient id="wood" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#f0cc94"/><stop offset=".5" stop-color="#d09c5c"/><stop offset="1" stop-color="#9a6533"/></linearGradient>
<radialGradient id="dish" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#04110f" stop-opacity=".5"/></radialGradient>
<linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7a6"/><stop offset=".45" stop-color="#c8963b"/><stop offset="1" stop-color="#7c5317"/></linearGradient>
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13"/></filter>
<filter id="b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
<clipPath id="in"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
</defs>
<rect width="${W}" height="${H}" fill="url(#tb)"/>`);
// table grain
let tg = "";
for (let i = 0; i < 70; i++) { const y = r(0, H), x = r(-200, W); tg += `M${f(x)} ${f(y)}q${f(r(90, 200))} ${f(r(-5, 5))} ${f(r(240, 500))} ${f(r(-4, 4))}`; }
push(`<path d="${tg}" fill="none" stroke="#b98a68" stroke-width="1.2" opacity=".3"/>`);

// Cloth outside the hoop: a square of linen, pulled into scallops, with folds and a frayed edge
const edge = [];
for (let i = 0; i < 160; i++) {
  const a = (i / 160) * Math.PI * 2 + 0.2, q = Math.max(Math.abs(Math.cos(a - 0.2)), Math.abs(Math.sin(a - 0.2)));
  const rr = Math.min(R + 118, (R + 48) / q) + 7 * Math.sin(a * 13) + 4 * Math.sin(a * 29 + 1);
  edge.push([CX + Math.cos(a) * rr, CY + Math.sin(a) * rr, a, rr]);
}
const ep = "M" + edge.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
push(`<path d="${ep}" fill="#6b3f26" opacity=".55" transform="translate(16 24)" filter="url(#b)"/><path d="${ep}" fill="url(#wv)"/>`);
let fray = "", fd = "", fl = "";
for (const p of edge) for (let k = 0; k < 3; k++) { const a = p[2] + r(-0.02, 0.02), l = r(3, 9); fray += `M${f(CX + Math.cos(a) * (p[3] - 3))} ${f(CY + Math.sin(a) * (p[3] - 3))}l${f(Math.cos(a) * l + r(-2, 2))} ${f(Math.sin(a) * l + r(-2, 2))}`; }
for (let i = 0; i < 44; i++) {
  const a = (i / 44) * 6.283 + r(-0.05, 0.05), q = Math.max(Math.abs(Math.cos(a - 0.2)), Math.abs(Math.sin(a - 0.2))), rr = Math.min(R + 112, (R + 42) / q);
  const w = 0.02, a1 = a + r(-0.03, 0.03), P = (t, s) => `${f(CX + Math.cos(t) * s)} ${f(CY + Math.sin(t) * s)}`;
  const s = `M${P(a - w, R + 10)}Q${P(a1, (R + rr) / 2 + 20)} ${P(a1, rr)}Q${P(a1 + 0.03, (R + rr) / 2)} ${P(a + w, R + 10)}Z`;
  if (i % 2) fd += s; else fl += s;
}
push(`<path d="${fray}" stroke="#34655f" stroke-width="1.1" fill="none"/><path d="${fd}" fill="#0b211f" opacity=".5"/><path d="${fl}" fill="#6fa096" opacity=".28"/>`);
push(`<circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#wv)"/><circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#dish)"/>`);

// ---- thread ----
// A batch of stitches is bucketed into 6 shades so that each shade is one path.
function sew(st, dark, light, w = 2.7) {
  const B = Array.from({ length: 6 }, () => ""), hi = [];
  let hs = "";
  for (const [x1, y1, x2, y2, tone] of st) {
    const a = Math.atan2(y2 - y1, x2 - x1), sheen = Math.abs(Math.sin(a - LIGHT));
    const s = Math.max(0, Math.min(0.999, 0.62 * tone + 0.38 * sheen + r(-0.07, 0.07)));
    B[Math.floor(s * 6)] += `M${f(x1)} ${f(y1)}l${f(x2 - x1)} ${f(y2 - y1)}`;
    if (sheen > 0.45 && rand() < 0.75) { const p = r(0.3, 0.42), q = r(0.55, 0.7); hs += `M${f(x1 + (x2 - x1) * p)} ${f(y1 + (y2 - y1) * p)}l${f((x2 - x1) * (q - p))} ${f((y2 - y1) * (q - p))}`; }
  }
  let s = `<g fill="none" stroke-linecap="round" stroke-width="${w}">`;
  B.forEach((d, i) => { if (d) s += `<path d="${d}" stroke="${mix(dark, light, i / 5)}"/>`; });
  return s + `<path d="${hs}" stroke="#fff" stroke-width=".9" opacity=".42"/></g>`;
}
// Long-and-short petal: u runs across, v from base to tip
function petal(bx, by, ang, len, wid, dark, light, bend = 0, notch = 0) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => {
    const pr = v < 0.62 ? 0.16 + 0.84 * Math.pow(Math.sin((v / 0.62) * Math.PI / 2), 1.1) : Math.sqrt(1 - 0.62 * Math.pow((v - 0.62) / 0.38, 2.2));
    const along = len * v * (1 - 0.2 * Math.pow(Math.abs(u), 2.4) - notch * Math.exp(-u * u * 18) * v), ac = u * wid * pr + bend * v * v;
    return [bx + c * along - s * ac, by + s * along + c * ac];
  };
  const st = [], n = Math.round((wid * 2) / 2.35);
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const cut = [0.02, 0.36 + (i % 2) * 0.12 + r(-0.04, 0.04), 0.7 + (i % 2) * 0.1 + r(-0.04, 0.04), 1];
    for (let k = 0; k < 3; k++) {
      if (k === 0 && Math.abs(u) > 0.5 && i % 2) continue; // fewer threads crowd the base
      const a = P(u, Math.max(0, cut[k] - (k ? 0.05 : 0))), b = P(u, cut[k + 1]);
      st.push([a[0], a[1], b[0], b[1], [0.12, 0.5, 0.92][k] - 0.12 * Math.abs(u)]);
    }
  }
  let o = "M"; const e = [];
  for (let v = 0; v <= 1; v += 0.1) e.push(P(-1, v)); for (let u = -1; u <= 1; u += 0.25) e.push(P(u, 1)); for (let v = 1; v >= 0; v -= 0.1) e.push(P(1, v));
  o += e.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
  return `<path d="${o}" fill="${mix(dark, "#081513", 0.55)}" stroke="#081513" stroke-width="5" stroke-opacity=".38" transform="translate(2 3)"/>` + sew(st, dark, light);
}
// Fishbone leaf: slanted stitches off a curved midrib
function leaf(bx, by, ang, len, wid, dark, light, bend = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), T = (x, y) => [bx + c * x - s * y, by + s * x + c * y];
  const rib = (v) => T(len * v, bend * Math.sin(v * Math.PI)), st = [], e1 = [], e2 = [];
  const n = Math.round(len / 2.5);
  for (let i = 0; i <= n; i++) {
    const v = i / n, pr = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.85) * wid, a = rib(v * 0.9);
    for (const k of [-1, 1]) {
      const vv = Math.min(1, v * 0.9 + 0.1 + 0.05 * Math.sin(v * 3)), b = T(len * vv, bend * Math.sin(vv * Math.PI) + k * pr);
      (k < 0 ? e1 : e2).push(b); st.push([a[0], a[1], b[0], b[1], k < 0 ? 0.75 : 0.22]);
    }
  }
  const o = "M" + [rib(0), ...e1, ...e2.reverse()].map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
  let rb = ""; for (let v = 0; v < 0.93; v += 0.09) { const a = rib(v), b = rib(v + 0.1); rb += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }
  return `<path d="${o}" fill="${mix(dark, "#081513", 0.5)}" stroke="#081513" stroke-width="5" stroke-opacity=".35" transform="translate(2 3)"/>` + sew(st, dark, light, 2.6) + `<path d="${rb}" stroke="${mix(light, "#ffffff", 0.35)}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
}
const bez = (p, t) => { const m = 1 - t; return [0, 1].map((i) => m * m * m * p[0][i] + 3 * m * m * t * p[1][i] + 3 * m * t * t * p[2][i] + t * t * t * p[3][i]); };
function stem(p, dark, light, w = 3.4) {
  let L = 0, q = p[0]; for (let i = 1; i <= 30; i++) { const a = bez(p, i / 30); L += Math.hypot(a[0] - q[0], a[1] - q[1]); q = a; }
  const n = Math.round(L / 9), st = [];
  let sh = "";
  for (let i = 0; i < n; i++) {
    const a = bez(p, Math.max(0, (i - 0.35) / n)), b = bez(p, Math.min(1, (i + 1.35) / n)), d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, o = 2.1;
    st.push([a[0] + Math.cos(d) * o, a[1] + Math.sin(d) * o, b[0] - Math.cos(d) * o, b[1] - Math.sin(d) * o, i % 2 ? 0.7 : 0.4]);
    sh += `${i ? "L" : "M"}${f(a[0])} ${f(a[1])}`;
  }
  return `<path d="${sh}" stroke="#081513" stroke-width="9" opacity=".35" fill="none" transform="translate(2 3)"/>` + sew(st, dark, light, w);
}
function knots(cx, cy, rad, n, cols, size = 4.6) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, d = rad * Math.sqrt((i + 0.4) / n), x = cx + Math.cos(a) * d + r(-1, 1), y = cy + Math.sin(a) * d + r(-1, 1), c = cols[Math.floor(rand() * cols.length)], z = size * r(0.85, 1.12);
    s += `<circle cx="${f(x + 1.4)}" cy="${f(y + 2)}" r="${f(z)}" fill="#081513" opacity=".4"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(z)}" fill="${c}"/><path d="M${f(x - z * 0.6)} ${f(y + z * 0.2)}a${f(z * 0.6)} ${f(z * 0.6)} 0 0 1 ${f(z)} ${f(-z * 0.6)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.1" fill="none"/>`;
  }
  return s;
}
const flower = (x, y, R0, n, wid, dark, light, a0, { inner, nx = 0 } = {}) => {
  let s = "";
  for (const pass of [0, 1]) for (let i = 0; i < n; i++) if (i % 2 === pass) {
    const a = a0 + (i / n) * 6.283 + r(-0.05, 0.05), k = 1 - 0.16 * Math.cos(a - 1.2);
    s += petal(x + Math.cos(a) * R0 * 0.12, y + Math.sin(a) * R0 * 0.12, a, R0 * k * r(0.94, 1.02), wid * r(0.94, 1.05), pass ? dark : mix(dark, "#2a0c14", 0.22), pass ? light : mix(light, dark, 0.22), r(-6, 6), nx);
  }
  return s;
};

push(`<g clip-path="url(#in)">`);
const GD = "#2e5a34", GL = "#b9cf7d", SD = "#4b7467", SL = "#cfe3cf";
// stems gather low on the left and fan up to the right
const J = [372, 690];
push(stem([J, [388, 610], [404, 520], [430, 420]], GD, GL));
push(stem([J, [420, 610], [560, 590], [640, 500]], GD, GL));
push(stem([J, [370, 560], [300, 420], [290, 260]], GD, GL, 3));
push(stem([[420, 600], [470, 480], [600, 330], [610, 190]], SD, SL, 3));
push(stem([[520, 566], [600, 604], [690, 612], [738, 560]], SD, SL, 3));
push(stem([J, [340, 640], [280, 610], [240, 530]], SD, SL, 3));
push(stem([J, [368, 710], [356, 726], [340, 736]], GD, GL) + stem([J, [378, 712], [384, 726], [386, 742]], GD, GL));
// leaves
for (const a of [[388, 640, 200, 118, 30, 1, 10], [398, 610, -18, 128, 30, 1, -10], [330, 470, 205, 112, 27, 1, 8], [298, 330, -150, 84, 21, 1, 6], [300, 372, -52, 88, 21, 1, -6], [560, 578, 118, 96, 25, 1, 8], [470, 620, 50, 110, 27, 1, -8]]) push(leaf(a[0], a[1], a[2] * DEG, a[3], a[4], GD, GL, a[6]));
for (const [x, y, a, l] of [[600, 262, -160, 58], [604, 238, -22, 60], [586, 304, -170, 60], [593, 290, -14, 64], [608, 212, -140, 48], [610, 206, -44, 48], [610, 194, -92, 52], [694, 598, -100, 50], [716, 584, 42, 50], [734, 566, 0, 50], [738, 560, -58, 52], [724, 576, -118, 50], [290, 606, 150, 48], [264, 578, 165, 46], [248, 550, -170, 44], [240, 530, -108, 50], [262, 574, -52, 48]]) push(leaf(x, y, a * DEG, l, 11, SD, SL, 0));
// bud at the top of the left stem
push(petal(290, 262, -112 * DEG, 74, 20, "#a3242f", "#ff9d86") + petal(290, 262, -64 * DEG, 74, 20, "#a3242f", "#ff9d86") + petal(290, 266, -88 * DEG, 84, 24, "#c23a3a", "#ffc0a4"));
push(leaf(288, 278, -130 * DEG, 46, 10, GD, GL) + leaf(292, 278, -48 * DEG, 46, 10, GD, GL) + leaf(290, 282, -90 * DEG, 44, 10, GD, GL));
// middle flower, mustard; then the large one, coral, in front
push(flower(658, 462, 104, 9, 30, "#b8641a", "#ffe08a", 0.3));
push(knots(658, 462, 24, 26, ["#5a2a1e", "#7a3a22", "#3e1c18"], 4.4));
push(flower(438, 398, 164, 9, 50, "#b02a35", "#ffb49a", 0.1, { nx: 0.07 }));
push(flower(438, 398, 92, 8, 27, "#8e1d33", "#f9806f", 0.5));
push(knots(438, 398, 33, 44, ["#f7c948", "#ffe08a", "#e8a02c"], 4.8));
// small cream five-petal flowers
for (const [x, y, s, a] of [[560, 642, 42, 0.4], [506, 222, 40, 1.1], [700, 330, 36, 0.2]]) { push(flower(x, y, s, 5, 15, "#b9a58c", "#fffaf0", a)); push(knots(x, y, 8, 7, ["#f2a93b", "#e07b2a"], 3.6)); }
push(stem([[506, 256], [512, 290], [520, 300], [534, 330]], SD, SL, 2.6) + stem([[704, 364], [708, 390], [704, 400], [696, 412]], SD, SL, 2.6));
// scattered seed stitches
push(knots(356, 186, 26, 5, ["#fff1d8", "#f7c948"], 3.6) + knots(772, 440, 24, 5, ["#fff1d8", "#f7c948"], 3.6) + knots(676, 236, 22, 4, ["#ff9d86", "#f7c948"], 3.6));

// an unfinished leaf: the drawn guide line, half filled, the thread still on the needle
push(`<path d="M700 662q-46 -34 -92 -18q30 40 92 18" fill="none" stroke="#bfe0da" stroke-width="1.6" stroke-dasharray="5 4"/>`);
{ const st = []; for (let i = 0; i < 17; i++) { const x = 696 - i * 2.6, h = Math.sin((i + 2) / 19 * 1.6) * 17; st.push([x - 5, 660 - i * 0.45, x - 12, 660 - i * 0.75 - h * 0.6, 0.8], [x - 5, 661 - i * 0.45, x - 13, 661 - i * 0.1 + h * 0.3, 0.3]); } push(sew(st, GD, GL, 2.6)); }
push(`</g>`);

// Hoop: inner lip shadow, wooden ring with grain, brass clamp at the top
push(`<circle cx="${CX + 5}" cy="${CY + 8}" r="${R + 2}" fill="none" stroke="#04110f" stroke-width="16" opacity=".55" filter="url(#b2)" clip-path="url(#in)"/>
<circle cx="${CX}" cy="${CY}" r="${R + 12}" fill="none" stroke="url(#wood)" stroke-width="26"/>
<circle cx="${CX}" cy="${CY}" r="${R + 24.5}" fill="none" stroke="#6d4320" stroke-width="1.6"/><circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#7c4f26" stroke-width="2"/>
<circle cx="${CX}" cy="${CY}" r="${R + 6}" fill="none" stroke="#8a5a2c" stroke-width="1" opacity=".6"/>`);
let wg = "";
for (let i = 0; i < 90; i++) { const a = r(0, 6.28), l = r(0.08, 0.4), q = R + r(2, 23), A = (t) => `${f(CX + Math.cos(t) * q)} ${f(CY + Math.sin(t) * q)}`; wg += `M${A(a)}A${f(q)} ${f(q)} 0 0 1 ${A(a + l)}`; }
push(`<path d="${wg}" stroke="#7a4b20" stroke-width=".9" opacity=".4" fill="none"/><path d="M${f(CX + Math.cos(3.4) * (R + 19))} ${f(CY + Math.sin(3.4) * (R + 19))}A${R + 19} ${R + 19} 0 0 1 ${f(CX + Math.cos(4.5) * (R + 19))} ${f(CY + Math.sin(4.5) * (R + 19))}" stroke="#fff3d6" stroke-width="3.4" opacity=".7" fill="none" stroke-linecap="round"/>`);
push(`<g transform="translate(${CX} ${CY - R - 14})"><rect x="-3" y="-13" width="6" height="28" fill="#3b2411"/><path d="M-34 14V-20Q-34 -26 -28 -26H-16V14ZM16 14V-26H28Q34 -26 34 -20V14Z" fill="url(#brass)" stroke="#6b4713" stroke-width="1"/><rect x="-46" y="-19" width="104" height="8" rx="3" fill="url(#brass)" stroke="#6b4713" stroke-width=".8"/><rect x="56" y="-28" width="26" height="26" rx="4" fill="url(#brass)" stroke="#6b4713"/><path d="M61 -27V-3M66 -27V-3M71 -27V-3M76 -27V-3" stroke="#7c5317" stroke-width="1.4"/><circle cx="-25" cy="4" r="3" fill="#7c5317"/><circle cx="25" cy="4" r="3" fill="#7c5317"/></g>`);

// Skeins of thread on the table: bundles of long loops held by two paper bands
function skein(x, y, a, dark, light) {
  const st = [];
  let s = `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-110 -20Q-60 -30 0 -20Q60 -30 110 -20Q130 0 110 20Q60 30 0 20Q-60 30 -110 20Q-130 0 -110 -20Z" fill="#6b3f26" opacity=".5" transform="translate(6 10)" filter="url(#b2)"/><path d="M-112 -20Q-60 -30 0 -18Q60 -30 112 -20Q132 0 112 20Q60 30 0 18Q-60 30 -112 20Q-132 0 -112 -20Z" fill="${dark}"/><g fill="none" stroke-width="2.6" stroke-linecap="round">`;
  for (let i = -8; i <= 8; i++) { const v = i / 8, e = 116 + 10 * Math.sqrt(1 - v * v); s += `<path d="M${f(-e)} ${f(v * 15)}Q-60 ${f(v * 27 + r(-1, 1))} -34 ${f(v * 17)}T34 ${f(v * 17)}Q60 ${f(v * 27 + r(-1, 1))} ${f(e)} ${f(v * 15)}" stroke="${mix(dark, light, Math.max(0, Math.min(1, 0.72 - 0.6 * v + r(-0.14, 0.14))))}"/>`; }
  return s + `</g><path d="M-46 -19Q-34 -22 -22 -19V19Q-34 22 -46 19ZM22 -19Q34 -22 46 -19V19Q34 22 22 19Z" fill="#fbf3e6"/><path d="M-46 8Q-34 11 -22 8V19Q-34 22 -46 19ZM22 8Q34 11 46 8V19Q34 22 22 19Z" fill="#cdb9a2"/><path d="M-42 -4h16M-42 1h11M26 -4h16M26 1h11" stroke="#8d6a4d" stroke-width="1.6"/></g>`;
}
push(skein(1070, 118, 74, "#a3242f", "#ff9d86") + skein(1136, 180, 84, "#b8641a", "#ffe08a") + skein(1010, 172, 66, "#2e5a34", "#b9cf7d"));

// Small scissors, open a little, points towards the hoop
push(`<g transform="translate(1058 520) rotate(38)"><g opacity=".45" fill="#6b3f26" stroke="#6b3f26" filter="url(#b2)" transform="translate(6 12)"><path d="M-6 0L-20 -170L6 -6ZM6 0L20 -170L-6 -6Z"/><circle cx="-28" cy="84" r="28" fill="none" stroke-width="12"/><circle cx="28" cy="84" r="28" fill="none" stroke-width="12"/></g>
<path d="M-9 6L10 -170Q16 -100 12 4Q10 30 -14 52L-24 46Q-8 28 -9 6Z" fill="#c9cfd2" stroke="#6b7378" stroke-width="1"/>
<path d="M9 6L-10 -170Q-16 -100 -12 4Q-10 30 14 52L24 46Q8 28 9 6Z" fill="#eef1f1" stroke="#6b7378" stroke-width="1"/>
<path d="M-10 -164Q-13 -90 -9 0" stroke="#fff" stroke-width="2" fill="none"/>
<circle cx="-30" cy="78" r="28" fill="none" stroke="url(#brass)" stroke-width="11"/><circle cx="30" cy="78" r="28" fill="none" stroke="url(#brass)" stroke-width="11"/>
<circle cx="-30" cy="78" r="33" fill="none" stroke="#6b4713" stroke-width=".8"/><circle cx="30" cy="78" r="33" fill="none" stroke="#6b4713" stroke-width=".8"/>
<circle r="6" fill="url(#brass)" stroke="#6b4713"/><path d="M-4 -2L4 2" stroke="#6b4713" stroke-width="1.6"/></g>`);

// Working thread: from the half-done leaf, over the wood, looping to the needle on the table
const th = "M652 652C700 690 760 640 830 660C920 690 900 772 980 758C1046 746 1030 690 1092 696";
push(`<path d="${th}" transform="translate(4 7)" stroke="#5a3420" stroke-width="4" opacity=".4" fill="none" filter="url(#b2)"/><path d="${th}" stroke="${GD}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${th}" stroke="${GL}" stroke-width="2.2" stroke-dasharray="4 3.4" fill="none"/>
<g transform="translate(1092 696) rotate(-14)"><path d="M-6 6L90 10" stroke="#5a3420" stroke-width="4" opacity=".4" filter="url(#b2)"/><path d="M-10 0Q-10 -4 -4 -4L70 -1.6L92 0L70 1.6L-4 4Q-10 4 -10 0Z" fill="#dfe4e6" stroke="#6b7378" stroke-width=".8"/><path d="M-5 0H9" stroke="#4a5156" stroke-width="2.4" stroke-linecap="round"/><path d="M10 -1.6L70 -.8" stroke="#fff" stroke-width="1"/></g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#4a2a18" opacity="0.4">thira-gallery · 193</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
