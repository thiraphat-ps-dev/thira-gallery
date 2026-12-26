// 123 — Four Hundred Steps
// A harbour town stacked up a hill, painted like naive gouache: houses are laid row by row from the
// chapel down to the quay, with one stairway kept clear, then the whole sheet is pushed through one brushy wobble.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12306;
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
const f = (n) => Math.round(n);
const g1 = (n) => Math.round(n * 10) / 10;
const pick = (a) => a[Math.floor(rand() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, "0")).join("");

const out = [];
const push = (s) => out.push(s);
const P = (d, c, x = "") => push(`<path d="${d}" fill="${c}"${x}/>`);
const L = (d, c, w, x = "") => push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${g1(w)}"${x}/>`);

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Four Hundred Steps</title>
<defs>
  <filter id="g" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".045 .32" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .86  0 1.7 0 0 -.78"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#f3dc9a"/>
<g filter="url(#g)" stroke-linecap="round" stroke-linejoin="round">`);

// Sky: broad flat strokes of butter and pale mint
for (let i = 0; i < 90; i++) {
  const x = r(-100, W), y = r(-10, 480);
  L(`M${f(x)} ${f(y)}q${f(r(60, 140))} ${f(r(-16, 10))} ${f(r(160, 340))} ${f(r(-14, 14))}`, pick(["#f6e3ac", "#efd58c", "#f8e9bd", "#e9dca4", "#f4d793"]), r(16, 40), ' opacity=".6"');
}
// one long cloud
P("M40 178Q52 140 104 146Q128 104 186 122Q232 92 270 132Q330 122 346 160Q392 158 398 182Q300 196 214 190Q110 198 40 178Z", "#fff6df");
P("M70 180Q180 166 398 182Q300 196 214 190Q120 197 70 180Z", "#f1cfa2");

// Hill: profile of the ground
const top = (x) => 306 - 112 * Math.exp(-(((x - 770) / 210) ** 2)) + 200 * Math.exp(-(((x + 60) / 260) ** 2)) + 60 * Math.max(0, (x - 960) / 240) - 20 * Math.sin(x / 90);
const SHORE = 640;
let hill = `M-20 ${SHORE + 30}`; for (let x = -20; x <= W + 20; x += 20) hill += `L${x} ${f(top(x))}`;
P(hill + `L${W + 20} ${SHORE + 30}Z`, "#7f8f4b");

// Stairway: one bright ribbon swinging from the chapel to the quay
const ROWS = 11;
const pathX = (t) => 772 - 150 * Math.sin(t * 5.6) * (0.25 + 0.75 * t) - 170 * t;
const base = (x, t) => lerp(top(x) + 26, SHORE - 4, t ** 1.05);

const WALL = ["#e98f7a", "#f2b8a0", "#f0c05a", "#f7e6c4", "#fbf1dc", "#d9694f", "#8fc0b4", "#6fa7b5", "#e7a9b4", "#cfd8b0", "#f4cf86", "#b9a3c4", "#fbeedb", "#ee9f4f"];
const ROOF = ["#b8492f", "#c95b3a", "#a33f30", "#d06f45", "#8e3a30"];
const SHUT = ["#2d6a70", "#3f7a4e", "#8a3230", "#274c6b", "#c9772f", "#4f8f93"];

function tree(x, y, s) {
  const c = pick(["#2f5a3c", "#3c6b3f", "#25493a"]);
  if (rand() < 0.55) { // cypress
    P(`M${f(x)} ${f(y - 74 * s)}q${f(15 * s)} ${f(30 * s)} ${f(11 * s)} ${f(66 * s)}q${f(-11 * s)} ${f(12 * s)} ${f(-22 * s)} 0q${f(-4 * s)} ${f(-36 * s)} ${f(11 * s)} ${f(-66 * s)}z`, c);
    L(`M${f(x - 5 * s)} ${f(y - 48 * s)}v${f(30 * s)}`, "#6d9155", 3 * s);
  } else {
    L(`M${f(x)} ${f(y)}v${f(-24 * s)}`, "#5c3b2a", 5 * s);
    P(`M${f(x - 24 * s)} ${f(y - 26 * s)}q${f(-8 * s)} ${f(-22 * s)} ${f(14 * s)} ${f(-28 * s)}q${f(14 * s)} ${f(-14 * s)} ${f(26 * s)} ${f(2 * s)}q${f(18 * s)} ${f(6 * s)} ${f(8 * s)} ${f(26 * s)}q${f(-24 * s)} ${f(12 * s)} ${f(-48 * s)} 0z`, c);
    L(`M${f(x - 15 * s)} ${f(y - 38 * s)}q${f(8 * s)} ${f(-10 * s)} ${f(16 * s)} ${f(-9 * s)}`, "#7fa35c", 5 * s);
    for (let k = 0; k < 4; k++) push(`<circle cx="${f(x + r(-16, 18) * s)}" cy="${f(y - r(24, 46) * s)}" r="${g1(2.8 * s)}" fill="#f0a030"/>`);
  }
}

function house(x, y, w, h, s) {
  const wall = pick(WALL), dark = mix(wall, "#4a3a63", 0.42), roof = pick(ROOF), sh = pick(SHUT);
  const dx = f(w * 0.22), dy = f(-w * 0.1);                       // side wall recedes right, light comes from the left
  const X = f(x), Y = f(y), T = f(y - h), R = f(x + w);
  P(`M${R} ${Y}V${T}l${dx} ${dy}V${Y + dy + 20}z`, dark);
  P(`M${X} ${Y + 22}V${T}H${R}V${Y + 22}z`, wall);
  L(`M${f(x + w * 0.14)} ${f(y - h * 0.8)}v${f(h * 0.6)}M${f(x + w * 0.86)} ${f(y - h * 0.7)}v${f(h * 0.4)}`, mix(wall, "#ffffff", 0.35), w * 0.12, ' opacity=".55"');
  const kind = rand();
  const e = f(4 * s);
  if (kind < 0.42) { // gable to the front
    const p = f(w * r(0.3, 0.42));
    P(`M${X} ${T}L${f(x + w / 2)} ${T - p}L${R} ${T}z`, wall);
    P(`M${f(x + w / 2)} ${T - p - e}l${dx} ${dy}L${R + dx + e} ${T + dy + e}l${-dx} ${-dy}z`, mix(roof, "#3a2140", 0.3));
    L(`M${X - e} ${T + e}L${f(x + w / 2)} ${T - p - 1}L${R + e} ${T + e}`, roof, 7 * s);
    if (rand() < 0.7) push(`<circle cx="${f(x + w / 2)}" cy="${f(T - p * 0.34)}" r="${g1(4.5 * s)}" fill="#3b3550"/>`);
  } else if (kind < 0.86) { // tiled slope to the front
    const p = f(w * r(0.26, 0.36));
    P(`M${X - e} ${T + e}L${f(x + w * 0.14)} ${T - p}H${f(x + w * 0.92 + dx * 0.4)}L${R + e} ${T + e}z`, roof);
    P(`M${R + e} ${T + e}L${f(x + w * 0.92 + dx * 0.4)} ${T - p}L${R + dx + e} ${T + dy + e}z`, mix(roof, "#3a2140", 0.4));
    let t = ""; const n = Math.max(4, Math.round(w / 11));
    for (let k = 1; k < n; k++) t += `M${f(x + w * 0.14 + (w * 0.8 * k) / n)} ${T - p + 3}L${f(x + (w * k) / n)} ${T + e - 2}`;
    L(t, mix(roof, "#f7c08a", 0.4), 2 * s);
    L(`M${X - e} ${T + e + 2}H${R + e}`, mix(roof, "#3a2140", 0.45), 2.6 * s);
  } else { // roof terrace
    P(`M${X} ${T}l${dx} ${dy}H${R + dx}L${R} ${T}z`, mix(wall, "#fff3d8", 0.5));
    L(`M${X} ${T}H${R}l${dx} ${dy}`, mix(wall, "#4a3a63", 0.25), 4 * s);
    const n = 4; L(`M${X + 6} ${T - 2}v${f(-24 * s)}M${R - 6} ${T - 2}v${f(-24 * s)}M${X + 6} ${f(T - 24 * s)}Q${f(x + w / 2)} ${f(T - 17 * s)} ${R - 6} ${f(T - 24 * s)}`, "#5b4a4a", 1.8 * s);
    for (let k = 0; k < n; k++) P(`M${f(x + 10 + (k * (w - 24)) / n)} ${f(T - 21 * s)}h${f((w - 34) / n)}v${f(r(12, 17) * s)}h${f(-(w - 34) / n)}z`, pick(["#fdf6e6", "#d9503f", "#5c9fb0", "#fdf6e6", "#f0b840"]));
  }
  if (rand() < 0.4 && kind < 0.86) { const cx = x + w * r(0.62, 0.8), ch = w * 0.42; P(`M${f(cx)} ${T - 6}v${f(-ch)}h${f(9 * s)}v${f(ch)}z`, mix(wall, "#ffffff", 0.3)); P(`M${f(cx - 2)} ${f(T - ch - 9)}h${f(13 * s)}v${f(4 * s)}h${f(-13 * s)}z`, roof); }
  // windows with shutters
  const cols = w > 78 * s ? 3 : 2, fl = Math.max(1, Math.floor(h / (34 * s)));
  const ww = 8.5 * s, wh = 14 * s;
  for (let a = 0; a < fl; a++) for (let c = 0; c < cols; c++) {
    if (rand() < 0.08) continue;
    const cx = x + (w * (c + 0.5)) / cols, cy = y - h + 11 * s + a * 32 * s;
    if (cy > y - 6) continue;
    P(`M${f(cx - ww / 2)} ${f(cy)}h${f(ww)}v${f(wh)}h${f(-ww)}z`, rand() < 0.1 ? "#fbe08a" : "#3a3653");
    if (rand() < 0.8) P(`M${f(cx - ww / 2 - 1)} ${f(cy - 1)}v${f(wh + 2)}h${f(-5 * s)}v${f(-wh - 2)}zM${f(cx + ww / 2 + 1)} ${f(cy - 1)}v${f(wh + 2)}h${f(5 * s)}v${f(-wh - 2)}z`, sh);
    if (rand() < 0.16) { L(`M${f(cx - 9 * s)} ${f(cy + wh + 3 * s)}h${f(18 * s)}`, "#4f7a3f", 5 * s); L(`M${f(cx - 8 * s)} ${f(cy + wh + 1)}h${f(16 * s)}`, pick(["#e2483d", "#f07fa0", "#fbf1dc"]), 4 * s, ` stroke-dasharray=".1 ${g1(5 * s)}"`); }
  }
  P(`M${R + f(dx * 0.35)} ${f(y - h * 0.62)}l${f(dx * 0.35)} ${f(dy * 0.35)}v${f(13 * s)}l${f(-dx * 0.35)} ${f(-dy * 0.35)}z`, "#2c2745");
}

// Chapel on the crown of the hill
function chapel(x, y) {
  P(`M${x + 44} ${y}V${y - 60}l26 -10V${y}z`, "#a99fb5");
  P(`M${x - 44} ${y + 10}V${y - 60}L${x} ${y - 92}L${x + 44} ${y - 60}V${y + 10}z`, "#fff8e8");
  P(`M${x} ${y - 98}l26 -10L${x + 76} ${y - 68}L${x + 50} ${y - 57}z`, "#a33f30");
  L(`M${x - 50} ${y - 56}L${x} ${y - 95}L${x + 50} ${y - 56}`, "#c95b3a", 8);
  P(`M${x - 11} ${y + 10}V${y - 18}q11 -16 22 0V${y + 10}z`, "#2d6a70");
  push(`<circle cx="${x}" cy="${y - 52}" r="9" fill="#3a3653"/><circle cx="${x}" cy="${y - 52}" r="5" fill="#f0c05a"/>`);
  // bell tower
  P(`M${x - 48} ${y + 12}V${y - 132}h-36V${y + 12}z`, "#fff8e8"); P(`M${x - 48} ${y - 132}h-9V${y + 12}h9z`, "#c3b7c4");
  P(`M${x - 74} ${y - 96}v-16q8 -10 16 0v16z`, "#3a3653"); P(`M${x - 71} ${y - 98}q5 -14 10 0z`, "#f0b840");
  L(`M${x - 87} ${y - 88}h42M${x - 87} ${y - 134}h42`, "#e3b27a", 5);
  P(`M${x - 88} ${y - 136}Q${x - 82} ${y - 172} ${x - 66} ${y - 178}Q${x - 50} ${y - 172} ${x - 44} ${y - 136}z`, "#2f8f94");
  L(`M${x - 78} ${y - 144}q2 -18 9 -26`, "#8fd0c4", 5); L(`M${x - 66} ${y - 178}v-16`, "#5b3a2e", 3);
}

// Rows of houses, back to front
const rows = [];
for (let k = 0; k < ROWS; k++) {
  const t = k / (ROWS - 1), s = lerp(0.62, 1.18, t);
  if (k === 1) chapel(772, f(base(772, 0) - 6));
  for (let i = 0; i < 5; i++) { const x = r(0, W); if (Math.abs(x - pathX(t)) > 60 * s) tree(x, base(x, t) - r(6, 30) * s, s * r(0.8, 1.15)); }
  // stairs of this row
  if (k > 0) {
    const t0 = (k - 1) / (ROWS - 1), x0 = pathX(t0), x1 = pathX(t), y0 = base(x0, t0), y1 = base(x1, t) + 16, w0 = 15 * s, w1 = 18 * s;
    P(`M${f(x0 - w0)} ${f(y0)}L${f(x0 + w0)} ${f(y0)}L${f(x1 + w1)} ${f(y1)}L${f(x1 - w1)} ${f(y1)}z`, "#fdf3dc");
    const n = 7; let d = ""; for (let j = 0; j <= n; j++) { const q = j / n, xx = lerp(x0, x1, q), yy = lerp(y0, y1, q), ww = lerp(w0, w1, q); d += `M${f(xx - ww)} ${f(yy)}h${f(ww * 2)}`; }
    L(d, "#c08e7c", 2.4 * s);
    L(`M${f(x0 + w0)} ${f(y0)}L${f(x1 + w1)} ${f(y1)}`, "#8f6f86", 4 * s);
  }
  let x = r(-70, -10);
  const list = [];
  while (x < W + 20) {
    const w = r(46, 88) * s, mid = x + w / 2, px = pathX(Math.min(1, t + 0.05)), px0 = pathX(Math.max(0, t - 0.09));
    const lo = Math.min(px, px0) - 22 * s, hi = Math.max(px, px0) + 20 * s;
    if (x + w * 1.22 > lo && x < hi) { x = hi; list.push(null); continue; }
    if (!(k <= 1 && Math.abs(mid - 745) < 110)) list.push([x, base(mid, t) + r(-8, 8) * s, w, r(44, 88) * s * (rand() < 0.12 ? 1.35 : 1), s]);
    x += w * r(1.12, 1.24) + (rand() < 0.13 ? 28 * s : 0);
  }
  for (const h of list.filter(Boolean).sort((a, b) => b[0] - a[0])) house(...h);
}

// Quay with boat arches
P(`M-20 ${SHORE + 6}H${W + 20}V${SHORE + 50}H-20z`, "#d8b48a");
L(`M-20 ${SHORE + 8}H${W + 20}`, "#fbeccb", 9);
let arches = ""; for (let x = 30; x < W; x += 74) if (Math.abs(x + 20 - pathX(1)) > 60) arches += `M${x} ${SHORE + 50}v-14q18 -26 36 0v14z`;
P(arches, "#5a3f52");
{ const x = f(pathX(1)); P(`M${x - 30} ${SHORE + 6}h60l22 54h-104z`, "#fdf3dc"); L([0, 1, 2, 3, 4].map((k) => `M${f(x - 32 - k * 4)} ${SHORE + 14 + k * 10}h${64 + k * 8}`).join(""), "#c08e7c", 3); }

// Sea: deep teal, broken by strokes of the colours above it
P(`M-20 ${SHORE + 48}H${W + 20}V${H + 20}H-20z`, "#1d6672");
for (let i = 0; i < 230; i++) {
  const y = SHORE + 54 + rand() ** 1.5 * 110, d = (y - SHORE - 50) / 110, x = r(-30, W);
  const c = d < 0.42 && rand() < 0.75 ? pick([...WALL, "#fdf3dc"]) : pick(["#2f8790", "#134c5b", "#3f9c9c", "#17566a", "#77bfb3"]);
  L(`M${f(x)} ${f(y)}q${f(r(8, 20))} ${f(r(-3, 3))} ${f(r(18, 60) * (0.6 + d))} 0`, c, r(3, 6) * (0.7 + d), ` opacity="${g1(r(0.5, 0.95))}"`);
}

// Boats
function boat(x, y, s, hull, stripe, sail) {
  const q = (n) => f(n * s);
  L(`M${x - q(60)} ${y + q(14)}h${q(118)}M${x - q(40)} ${y + q(22)}h${q(84)}`, "#0f3f4e", 7 * s, ' opacity=".8"');
  if (sail) {
    L(`M${x} ${y - q(8)}V${y - q(150)}`, "#6b4632", 5 * s);
    P(`M${x + q(5)} ${y - q(148)}Q${x + q(66)} ${y - q(80)} ${x + q(70)} ${y - q(24)}Q${x + q(36)} ${y - q(16)} ${x + q(5)} ${y - q(22)}z`, sail);
    P(`M${x + q(34)} ${y - q(114)}Q${x + q(66)} ${y - q(76)} ${x + q(70)} ${y - q(24)}Q${x + q(54)} ${y - q(20)} ${x + q(42)} ${y - q(20)}Q${x + q(52)} ${y - q(70)} ${x + q(34)} ${y - q(114)}z`, mix(sail, "#7a3a5a", 0.25));
    P(`M${x - q(5)} ${y - q(134)}Q${x - q(18)} ${y - q(70)} ${x - q(52)} ${y - q(22)}L${x - q(5)} ${y - q(24)}z`, "#fff6df");
  }
  P(`M${x - q(66)} ${y - q(12)}Q${x} ${y - q(2)} ${x + q(70)} ${y - q(18)}Q${x + q(60)} ${y + q(14)} ${x + q(40)} ${y + q(16)}H${x - q(40)}Q${x - q(58)} ${y + q(12)} ${x - q(66)} ${y - q(12)}z`, hull);
  L(`M${x - q(64)} ${y - q(9)}Q${x} ${y + q(1)} ${x + q(68)} ${y - q(15)}`, stripe, 5 * s);
}
boat(884, 716, 0.72, "#fbf1dc", "#d9503f", "");
boat(1010, 742, 1, "#d9503f", "#fdf3dc", "#f0b840");
boat(700, 712, 0.6, "#8fc0b4", "#fdf3dc", "");
boat(258, 752, 1.12, "#274c6b", "#f0c05a", "#fbeedb");
boat(96, 708, 0.6, "#f0c05a", "#8a3230", "");

// Gulls over the empty sky
for (const [x, y, s] of [[452, 92, 1], [500, 120, 0.7], [420, 140, 0.6]]) L(`M${x - 20 * s} ${y - 6 * s}q${12 * s} ${-8 * s} ${20 * s} ${6 * s}q${8 * s} ${-14 * s} ${22 * s} ${-8 * s}`, "#fffdf4", 5 * s);
push(`</g>`);

// dry-brush catch over everything
push(`<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".28"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 123</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
