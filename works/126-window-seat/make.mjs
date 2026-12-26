// 126 — Window Seat
// A city at night from a banking aircraft. Street lamps are laid out on a flat map (districts, ring roads,
// a river, bridges, an airfield) and projected to the ground far below; dots of one colour and size share one path.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 12609;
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
const TAU = Math.PI * 2;
const pick = (a) => a[Math.floor(rand() * a.length)];

// Map (x, z) in units of flying height -> screen, with the horizon tilted by the bank of the aircraft
const HY = 158, K = 640, CX = 560, BANK = -0.085, cb = Math.cos(BANK), sb = Math.sin(BANK);
const P = (x, z) => { const u = (K * x) / z, v = K / z; return [CX + u * cb - v * sb, HY + u * sb + v * cb]; };

// River: a slow double bend through the middle
const riverX = (z) => -0.12 + 0.42 * Math.sin(z * 1.55 + 0.4) + 0.16 * Math.sin(z * 3.4) + 0.05 * z;
const riverW = (z) => 0.052 + 0.012 * Math.sin(z * 5);
const wet = (x, z) => Math.abs(x - riverX(z)) < riverW(z) || (z > 6.4 + 0.5 * Math.sin(x * 0.9) + 0.25 * Math.sin(x * 2.3) && x > -1.5);
// Where people live
const hubs = [[-0.62, 2.35, 0.5, 1], [0.62, 1.75, 0.34, 0.75], [1.5, 3.1, 0.6, 0.8], [-1.9, 4.2, 0.7, 0.7], [0.35, 4.6, 0.8, 0.8], [-0.7, 1.15, 0.22, 0.5], [2.9, 5.2, 0.8, 0.7], [-3.4, 6.6, 1.2, 0.7]];
const dens = (x, z) => { let d = 0.045; for (const [a, b, s, w] of hubs) d += w * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s)); return d * (0.6 + 0.4 * Math.sin(x * 5.1 + Math.sin(z * 4)) * Math.sin(z * 4.3 + 1)); };

const groups = new Map();
function dot(x, z, c, s, o) {
  if (z < 0.86 || (!o && wet(x, z))) return;
  const [px, py] = P(x, z); if (px < 90 || px > W + 5 || py > 780) return;
  const w = Math.max(0.9, Math.min(5.2, (s * 3.1) / z ** 0.72));
  const k = c + "|" + [0.9, 1.3, 1.8, 2.5, 3.4, 4.6].reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push([Math.round(px * 10), Math.round(py * 10)]);
}
const SOD = "#ffb35c", WARM = "#ffe2b0", COOL = "#d5e9ff", AMB = "#f08a35", RED = "#ff5a45", GRN = "#7dffc4";

// Local streets: each district has its own grid and its own lamps
const seeds = []; for (let i = 0; i < 64; i++) seeds.push([r(-5, 5), r(0.8, 8), r(0, 1.57), pick([SOD, SOD, SOD, WARM, WARM, COOL])]);
const district = (x, z) => { let b = 1e9, q; for (const s of seeds) { const d = (s[0] - x) ** 2 + ((s[1] - z) * 1.1) ** 2; if (d < b) { b = d; q = s; } } return q; };
for (const s of seeds) {
  const step = 0.03 * Math.max(1, s[1] / 2.6), pitch = step * 3.1, ca = Math.cos(s[2]), sa = Math.sin(s[2]);
  for (let i = -46; i <= 46; i++) for (let j = -46; j <= 46; j++) for (const [u, v] of [[i * pitch, (j * step)], [j * step, i * pitch]]) {
    if (Math.abs(u) > 1.3 || Math.abs(v) > 1.3) continue;
    const x = s[0] + u * ca - v * sa, z = s[1] + u * sa + v * ca;
    if (z < 0.86 || Math.abs(x / z) > 1.15 || district(x, z) !== s) continue;
    if (rand() > dens(x, z) * 1.15) continue;
    dot(x + r(-0.004, 0.004), z + r(-0.004, 0.004), rand() < 0.86 ? s[3] : pick([WARM, COOL, AMB, SOD]), r(0.55, 0.95));
  }
}
// Roads: strings of closer, brighter lamps, with a glow underneath
let glow = "";
function road(pts, c, s, gap, o) {
  let left = 0, d = "";
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < L; left += gap * Math.max(0.8, a[1] / 2.4)) { const t = left / L; dot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, c, s, o); }
    left -= L;
  }
  for (const p of pts) if (p[1] > 0.9 && (o || !wet(...p))) { const q = P(...p); d += `${d ? "L" : "M"}${Math.round(q[0])} ${Math.round(q[1])}`; }
  glow += d;
}
const seg = (a, b, n = 30, bend = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = Math.sin(t * Math.PI) * bend; return [a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) * m, a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) * m]; });
const ring = (h, R, n = 70, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [h[0] + R * Math.cos(a) * 1.1, h[1] + R * Math.sin(a)]; });
road(ring(hubs[0], 0.24), WARM, 1.1, 0.014); road(ring(hubs[0], 0.52), SOD, 1.25, 0.016); road(ring(hubs[1], 0.24), SOD, 1.1, 0.015);
for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + 0.3; road(seg([hubs[0][0] + 0.07 * Math.cos(a), hubs[0][1] + 0.07 * Math.sin(a)], [hubs[0][0] + r(0.8, 1.2) * Math.cos(a), hubs[0][1] + r(0.8, 1.2) * Math.sin(a)], 30, r(-0.12, 0.12)), k % 3 ? SOD : WARM, 1.15, 0.016); }
for (const [a, b, m] of [[0, 1, 0.08], [1, 2, -0.1], [0, 3, 0.1], [0, 4, -0.08], [2, 4, 0.12], [1, 5, 0.1], [2, 6, 0.05], [3, 7, -0.05], [4, 6, 0.1], [5, 0, -0.2]]) road(seg(hubs[a], hubs[b], 40, m), AMB, 1.35, 0.017);
// Motorway: headlamps one way, tail lamps the other
{ const p = seg([2.2, 0.7], [-3.6, 3.4], 80, -0.16), q = p.map(([x, z]) => [x + 0.012, z + 0.02]); road(p, WARM, 1.2, 0.013, 1); road(q, RED, 1, 0.022, 1); }
// Bridges
for (const z of [1.32, 1.78, 2.12, 2.42, 2.86, 3.5]) road(seg([riverX(z) - 0.12, z - 0.02], [riverX(z) + 0.12, z + 0.02], 8), z === 2.12 ? COOL : WARM, 1.5, 0.0095, 1);
// Riverside promenade
for (const s of [-1, 1]) road(Array.from({ length: 90 }, (_, i) => { const z = 0.9 + i * 0.045; return [riverX(z) + s * (riverW(z) + 0.012), z]; }), COOL, 0.85, 0.02);
// Airfield on the right
{ const a = [0.95, 2.35], b = [1.75, 2.2], n = [0.012, 0.03]; for (const k of [-1, 1]) road(seg([a[0] + k * n[0], a[1] + k * n[1]], [b[0] + k * n[0], b[1] + k * n[1]], 10), WARM, 1.1, 0.018, 1); road(seg([a[0], a[1] - 0.09], [b[0], b[1] - 0.09], 10), "#5fa8ff", 0.9, 0.02, 1); for (let k = 0; k < 7; k++) dot(a[0] - 0.03 - k * 0.022, a[1] + k * 0.004, RED, 1.2, 1); }
// Downtown towers: a tight fistful of brighter windows
for (let i = 0; i < 420; i++) { const a = r(0, TAU), q = Math.abs(r(-1, 1) * r(0, 1)) * 0.22; dot(hubs[0][0] + q * Math.cos(a), hubs[0][1] + q * Math.sin(a), pick([WARM, WARM, COOL, SOD, "#ffffff"]), r(0.9, 1.7)); }
// Stadium
road(ring([0.22, 1.42], 0.045, 30), GRN, 1.3, 0.008);
// farms and villages in the dark
for (let i = 0; i < 260; i++) dot(r(-6, 6), r(0.9, 9), pick([SOD, WARM, COOL]), r(0.7, 1.2));

const out = [];
const push = (s) => out.push(s);
// Window outline: a tall superellipse
const pane = (cx, cy, a, b, n = 3.1) => { let d = ""; for (let i = 0; i < 72; i++) { const t = (i / 72) * TAU, c = Math.cos(t), s = Math.sin(t); d += `${i ? "L" : "M"}${f(cx + a * Math.sign(c) * Math.abs(c) ** (2 / n))} ${f(cy + b * Math.sign(s) * Math.abs(s) ** (2 / n))}`; } return d + "z"; };
const WIN = [[408, 392], [1082, 392]], A = 262, B = 340;

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Window Seat</title>
<defs>
  <clipPath id="glass">${WIN.map(([x, y]) => `<path d="${pane(x, y, A, B)}"/>`).join("")}</clipPath>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b14"/><stop offset=".6" stop-color="#0c2130"/><stop offset=".88" stop-color="#2a4a50"/><stop offset="1" stop-color="#8a7a52"/></linearGradient>
  <linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a33"/><stop offset=".08" stop-color="#1a2227"/><stop offset=".35" stop-color="#0a1218"/><stop offset="1" stop-color="#060b11"/></linearGradient>
  <linearGradient id="wall" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#566069"/><stop offset=".4" stop-color="#39424c"/><stop offset="1" stop-color="#1b222b"/></linearGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2129"/><stop offset=".55" stop-color="#4a545e"/><stop offset="1" stop-color="#97a0a4"/></linearGradient>
  <linearGradient id="lip2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1116"/><stop offset=".6" stop-color="#252d36"/><stop offset="1" stop-color="#5d666c"/></linearGradient>
  <radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="745" cy="-60" r="620"><stop offset="0" stop-color="#ffcf8f" stop-opacity=".62"/><stop offset=".45" stop-color="#f0a860" stop-opacity=".2"/><stop offset="1" stop-color="#f0a860" stop-opacity="0"/></radialGradient>
  <linearGradient id="wing" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#3d4c57"/><stop offset="1" stop-color="#0b1117"/></linearGradient>
  <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>
<g clip-path="url(#glass)">
<g transform="rotate(${f((BANK * 180) / Math.PI)} ${CX} ${HY})"><rect x="-100" y="-120" width="1500" height="${HY + 121}" fill="url(#sky)"/><rect x="-100" y="${HY}" width="1500" height="800" fill="url(#land)"/>`);
let stars = ""; for (let i = 0; i < 70; i++) stars += `M${Math.round(r(100, 1250))} ${Math.round(r(-20, 110))}h0`;
push(`<path d="${stars}" stroke="#dfe9f2" stroke-width="1.3" stroke-linecap="round" opacity=".6"/></g>`);

// river catches a little sky
let rl = [], rr = []; for (let z = 0.86; z < 6.6; z *= 1.03) { rl.push(P(riverX(z) - riverW(z), z)); rr.push(P(riverX(z) + riverW(z), z)); }
push(`<path d="M${[...rl, ...rr.reverse()].map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}z" fill="#15303c"/>`);

// Light spilled into the air: districts first, then the roads
push(`<g filter="url(#soft)">`);
for (const [x, z, s, w] of hubs) { const [px, py] = P(x, z); push(`<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f((K * s * 0.95) / z)}" ry="${f((K * s * 0.95) / z / z)}" fill="#e08a3a" opacity="${f(0.26 * w + 0.05)}"/>`); }
push(`</g><g filter="url(#glow)" fill="none" stroke-linejoin="round"><path d="${glow}" stroke="#ff9d45" stroke-width="7" opacity=".5"/><ellipse cx="${f(P(...hubs[0])[0])}" cy="${f(P(...hubs[0])[1])}" rx="58" ry="26" fill="#ffdca0" opacity=".55"/></g>`);
for (const [k, pts] of [...groups].sort()) {
  const [c, w] = k.split("|"); pts.sort((a, b) => Math.floor(a[1] / 60) - Math.floor(b[1] / 60) || a[0] - b[0]);
  let px = 0, py = 0, d = ""; for (const [x, y] of pts) { d += `m${x - px}${y - py < 0 ? "" : " "}${y - py}h0`; px = x; py = y; }
  push(`<path transform="scale(.1)" d="${d}" fill="none" stroke="${c}" stroke-width="${f(w * 10)}" stroke-linecap="round" opacity="${w < 1.2 ? 0.75 : 0.95}"/>`);
}
// lamps doubled in the river under the bridges
let ref = ""; for (const z of [1.32, 1.78, 2.12, 2.42, 2.86]) for (let k = -3; k <= 3; k++) { const p = P(riverX(z) + k * 0.013, z - 0.03 - 0.01 * z); ref += `M${f(p[0])} ${f(p[1])}v${f(r(9, 20) / z)}`; }
push(`<path d="${ref}" stroke="#ffdca0" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`);
// thin cloud below us
push(`<g filter="url(#soft)" fill="#8d9aa0"><path d="M120 610Q260 560 420 598Q560 622 690 590Q560 660 400 646Q240 652 120 610z" opacity=".2"/><path d="M800 300Q930 270 1060 292Q1150 300 1220 284Q1150 326 1040 322Q900 330 800 300z" opacity=".26"/><path d="M130 268Q260 246 380 262Q300 286 130 268z" opacity=".24"/></g>`);

// Wing, seen past the second window
push(`<path d="M1230 520L932 405Q914 398 906 376L896 340Q893 330 901 331L914 338Q926 372 944 384L1230 452z" fill="url(#wing)"/>
<path d="M896 334Q908 382 934 398L1230 470" fill="none" stroke="#9fb4bd" stroke-width="2" opacity=".7"/>
<path d="M1010 435L1002 455M1090 466L1084 485M1160 492L1154 512" stroke="#05090d" stroke-width="2"/>
<circle cx="899" cy="336" r="26" fill="#6dffbf" opacity=".22"/><circle cx="899" cy="336" r="12" fill="#6dffbf" opacity=".4"/><circle cx="899" cy="336" r="4.500" fill="#eafff6"/>`);

// Frost around the breather hole, cabin reflected in the pane
for (const [x, y] of WIN) {
  let d = "";
  const branch = (px, py, a, L, k) => { const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L; d += `M${f(px)} ${f(py)}L${f(ex)} ${f(ey)}`; if (k) for (let i = 1; i < 4; i++) for (const s of [-1, 1]) branch(px + Math.cos(a) * L * i * 0.27, py + Math.sin(a) * L * i * 0.27, a + s * 1.05, L * (0.42 - i * 0.07), k - 1); };
  for (let i = 0; i < 9; i++) branch(x, y + 282, (i / 9) * TAU + r(-0.2, 0.2), r(16, 36), 1);
  push(`<path d="${d}" stroke="#d9ecf5" stroke-width="1" fill="none" stroke-linecap="round" opacity=".42"/><circle cx="${x}" cy="${y + 282}" r="3.4" fill="#04080c" stroke="#b9ccd6" stroke-width="1.2"/>`);
  push(`<path d="M${x + 130} ${y - B}Q${x + 210} ${y - 60} ${x + 150} ${y + 190}L${x + 214} ${y + 190}Q${x + 268} ${y - 60} ${x + 214} ${y - B}z" fill="#ffd9a6" opacity=".055"/>`);
}
push(`</g>`);

// Frames: recessed lips lit from the reading lamp above, shadow at the top, light on the lower inside edge
for (const [x, y] of WIN) {
  const hole = pane(x, y, A, B);
  push(`<path d="${pane(x, y + 5, A + 62, B + 62, 3)}" fill="#0d1218" opacity=".32" filter="url(#glow)"/>`);
  push(`<path fill-rule="evenodd" d="${pane(x, y, A + 52, B + 50, 3)}${hole}" fill="url(#lip)"/>`);
  push(`<path d="${pane(x, y, A + 52, B + 50, 3)}" fill="none" stroke="#a7b1b5" stroke-width="1.6" opacity=".55"/>`);
  push(`<path fill-rule="evenodd" d="${pane(x, y, A + 24, B + 24)}${hole}" fill="url(#lip2)"/>`);
  push(`<path d="${pane(x, y, A + 24, B + 24)}" fill="none" stroke="#0a0e13" stroke-width="2.4" opacity=".8"/>`);
  push(`<path d="${pane(x, y, A + 3, B + 3)}" fill="none" stroke="#04070a" stroke-width="9"/><path d="${pane(x, y, A + 9, B + 9)}" fill="none" stroke="#7b878d" stroke-width="1.2" opacity=".5"/>`);
}
// Half-drawn shade on the first window
{
  const [x, y] = WIN[0], id = "sh", top = y - B - 6;
  push(`<clipPath id="${id}"><path d="${pane(x, y, A + 2, B + 2)}"/></clipPath><g clip-path="url(#${id})"><rect x="${x - A - 5}" y="${top}" width="${2 * A + 10}" height="82" fill="#6f777b"/><rect x="${x - A - 5}" y="${top}" width="${2 * A + 10}" height="30" fill="#20272e" opacity=".7"/><path d="M${x - A} ${top + 46}H${x + A}M${x - A} ${top + 60}H${x + A}" stroke="#596267" stroke-width="2"/><rect x="${x - A - 5}" y="${top + 74}" width="${2 * A + 10}" height="12" fill="#a4a9a8"/><rect x="${x - A - 5}" y="${top + 86}" width="${2 * A + 10}" height="5" fill="#000" opacity=".45"/><rect x="${x - 34}" y="${top + 66}" width="68" height="15" rx="7" fill="#c9ccc7"/><path d="M${x - 24} ${top + 78}h48" stroke="#6d7476" stroke-width="2.4" stroke-linecap="round"/></g>`);
}
push(`<path d="M745 -10V${H + 10}" stroke="#12181f" stroke-width="3" opacity=".55"/><path d="M748.500 -10V${H + 10}" stroke="#8d979b" stroke-width="1.2" opacity=".4"/>`);
push(`<rect width="${W}" height="${H}" fill="url(#lamp)"/>`);

// The passenger, forehead almost on the pane
push(`<g>
<path d="M560 810Q566 742 616 716Q640 700 642 676Q600 668 586 640Q576 636 573 626Q568 624 571 616Q566 610 570 603Q558 602 557 595Q560 584 568 570Q564 520 604 492Q656 462 712 486Q764 512 764 574Q764 628 738 660Q744 692 790 710Q860 736 884 810z" fill="#0b0f15"/>
<path d="M604 492Q612 462 648 446Q646 414 682 408Q722 408 724 440Q722 462 702 472Q764 500 766 574Q766 628 738 662Q716 668 704 652Q690 620 668 606Q640 588 634 556Q610 540 594 532Q584 510 604 492z" fill="#12171e"/>
<path d="M640 600Q652 586 662 598Q668 612 654 626Q644 624 640 600z" fill="#1a1412"/>
<path d="M648 446Q646 414 682 408Q722 408 724 440M702 472Q764 500 766 574Q766 628 740 660M744 692Q752 702 790 712Q860 738 882 806" fill="none" stroke="#f0ad68" stroke-width="3.200" stroke-linecap="round" opacity=".85"/>
<path d="M660 428Q676 416 700 420M690 478Q740 500 748 560M676 484Q722 512 728 580M716 496Q756 530 756 590M660 482Q700 506 708 560" fill="none" stroke="#a86f45" stroke-width="1.600" stroke-linecap="round" opacity=".5"/>
<path d="M568 570Q560 584 557 595Q558 602 570 603Q566 610 571 616Q568 624 573 626Q576 636 586 640" fill="none" stroke="#ffc98a" stroke-width="2" stroke-linecap="round" opacity=".55"/>
</g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 126</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg", [...groups.values()].reduce((a, b) => a + b.length, 0));
