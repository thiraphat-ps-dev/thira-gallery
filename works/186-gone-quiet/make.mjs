// 186 — Gone Quiet
// Atmospheric painting in dabs. The robot is a set of plain metal volumes; moss is then grown on it by
// walking every outline and planting short strokes wherever the surface faces the sky.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18606;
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

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Gone Quiet</title>
<defs>
  <linearGradient id="air" x1="1" y1="0" x2="0.1" y2="1"><stop offset="0" stop-color="#f6f3cf"/><stop offset="0.45" stop-color="#cfe0bd"/><stop offset="1" stop-color="#7fa995"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7d9b90"/><stop offset="0.5" stop-color="#5c7c74"/><stop offset="1" stop-color="#34524f"/></linearGradient>
  <linearGradient id="metalR" x1="1" y1="0" x2="0" y2="0.7"><stop offset="0" stop-color="#c9d5b8"/><stop offset="0.35" stop-color="#83a094"/><stop offset="1" stop-color="#46665f"/></linearGradient>
  <linearGradient id="far" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f8179"/><stop offset="1" stop-color="#4a6f68"/></linearGradient>
  <linearGradient id="ray" x1="1" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#fffbd8" stop-opacity="0.75"/><stop offset="1" stop-color="#fffbd8" stop-opacity="0"/></linearGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9c9" stop-opacity="0"/><stop offset="1" stop-color="#dfe9c9" stop-opacity="0.85"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="12"/><feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.2  0 0 0 0 0.16  0 0 0 1.3 -0.62"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#air)"/><g filter="url(#paint)">`);

// ---- forest in fog, four planes ----
const planes = [["#bdd3b1", 9, 14, 30, 640], ["#9dbda2", 7, 24, 46, 660], ["#789f8e", 5, 40, 66, 690]];
for (const [c, n, w0, w1, base] of planes) {
  let d = "", b = "";
  for (let i = 0; i < n; i++) {
    const x = ((i + r(0.15, 0.85)) / n) * 1300 - 40, w = r(w0, w1), k = r(-24, 24);
    if (x > 600 && x < 740 && w > 40) continue;
    d += `M${f(x)} -20Q${f(x + k)} 330 ${f(x - w * 0.5)} ${base + 40}H${f(x + w * 1.5)}Q${f(x + w + k)} 330 ${f(x + w * 0.8)} -20Z`;
    for (let q = 0; q < 3; q++) { const y = r(20, 330), s = rand() < 0.5 ? -1 : 1; b += `M${f(x + w / 2)} ${f(y + 40)}q${f(s * r(40, 70))} -14 ${f(s * r(90, 160))} ${f(-r(50, 90))}`; }
  }
  push(`<path d="${d}" fill="${c}"/><path d="${b}" stroke="${c}" stroke-width="${f(w0 * 0.35)}" fill="none"/><rect y="${base - 260}" width="${W}" height="300" fill="url(#mist)" opacity=".7"/>`);
}
// canopy: leaf dabs hanging in from the top, paler where the light comes through
function leaves(cx, cy, rx, ry, n, pal, s) {
  const d = pal.map(() => "");
  for (let i = 0; i < n; i++) { const a = r(0, 6.283), q = Math.sqrt(rand()), x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q; d[Math.floor(rand() * pal.length)] += `M${Math.round(x)} ${Math.round(y)}l${f(r(-s, s))} ${f(r(0, s))}`; }
  push(d.map((p, i) => `<path d="${p}" stroke="${pal[i]}" stroke-width="${f(s * 0.95)}" stroke-linecap="round"/>`).join(""));
}
leaves(980, 0, 260, 90, 260, ["#c9dca6", "#b3cf9a", "#dfe9b4"], 11);
leaves(640, -20, 300, 90, 260, ["#8fb48c", "#a6c598", "#7aa384"], 12);
// the great tree the robot leans on
push(`<path d="M-20 -20H250Q214 200 236 420Q252 600 340 760H-20Z" fill="#2f544a"/><path d="M160 -20H250Q214 200 236 420Q252 600 340 760H240Q170 560 176 360Q176 150 160 -20Z" fill="#477266"/>`);
let tb = "", tl = ""; for (let i = 0; i < 44; i++) { const x = r(-10, 236), y = r(-20, 560), l = r(60, 200), k = (x / 240) * 12; const s = `M${f(x)} ${f(y)}q${f(-k + r(-7, 7))} ${f(l / 2)} ${f(r(-8, 8))} ${f(l)}`; i % 3 ? (tb += s) : (tl += s); }
push(`<path d="${tb}" stroke="#1d3a35" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/><path d="${tl}" stroke="#7fa38c" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`);
push(`<g filter="url(#soft)"><path d="M1010 -40L1130 -40L700 720L470 720ZM1180 -40L1260 -20L1010 720L880 720Z" fill="url(#ray)"/></g>`);

// ---- ground ----
const gy = (x) => 716 + 14 * Math.sin(x / 140 + 1) - 30 * Math.exp(-(((x - 330) / 200) ** 2));
const g = []; for (let x = -20; x <= 1220; x += 20) g.push([x, gy(x)]);
push(`<path d="${line([...g, [1220, 820], [-20, 820]], true)}" fill="#3f6e55"/>`);

// ---- moss: strokes along sky-facing edges, dark roots first, light tips last ----
const GREENS = ["#2f5a41", "#44784a", "#689b50", "#97bf5e", "#cfdc86"];
const noise = (x) => 0.5 + 0.28 * Math.sin(x / 23) + 0.22 * Math.sin(x / 9.7 + 2);
function moss(poly, depth, dens, min = 0.3, hang = 0) {
  const d = GREENS.map(() => ""), n = poly.length;
  let area = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1, drop = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (sg * (b[1] - a[1])) / L, ny = (-sg * (b[0] - a[0])) / L;
    const up = clamp((-ny - min) / (1 - min)); if (!up) continue;
    for (let k = rand(); k < L * dens * (0.35 + up); k++) {
      const t = rand(), e = rand() ** 1.5, x0 = lerp(a[0], b[0], t), y0 = lerp(a[1], b[1], t), D = depth * noise(x0 + y0 * 0.4) * (0.3 + up) * 1.5;
      const x = x0 - nx * D * e, y = y0 + 5 - ny * D * e * 0.6 + D * e * 0.5 - 6;
      const c = clamp(Math.floor((1 - e + 0.12 * nx + r(-0.18, 0.18)) * 5), 0, 4);
      d[c] += `M${Math.round(x)} ${Math.round(y)}l${Math.round(r(-4, 4))} ${-Math.round(r(3, 8))}`;
    }
    if (hang && rand() < hang * L * up) drop.push([lerp(a[0], b[0], 0.5) - nx * depth * 0.7, lerp(a[1], b[1], 0.5) + depth * 0.7]);
  }
  if (drop.length) push(`<path d="${drop.map(([x, y]) => `M${f(x)} ${f(y)}q${f(r(-6, 6))} ${f(r(12, 24))} ${f(r(-4, 4))} ${f(r(28, 66))}`).join("")}" stroke="#44784a" stroke-width="4.5" stroke-linecap="round" fill="none"/>`);
  push(`<g stroke-width="5" stroke-linecap="round">` + d.map((p, i) => (p ? `<path d="${p}" stroke="${GREENS[i]}"/>` : "")).join("") + `</g>`);
}
// a limb segment between two joints with its own widths
const limb = (a, b, w0, w1, bow = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, p = [], q = []; for (let i = 0; i <= 12; i++) { const t = i / 12, w = lerp(w0, w1, t) + bow * Math.sin(t * Math.PI), x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); p.push([x + uy * w, y - ux * w]); q.unshift([x - uy * w, y + ux * w]); } return [...p, ...q]; };
const disc = (x, y, q) => Array.from({ length: 36 }, (_, i) => [x + Math.cos((i / 36) * 6.283) * q, y + Math.sin((i / 36) * 6.283) * q]);
const part = (p, fill, w = 3) => push(`<path d="${line(p, true)}" fill="${fill}" stroke="#1d3a35" stroke-width="${w}" stroke-linejoin="round"/>`);
const joint = (x, y, q) => { part(disc(x, y, q), "url(#metalR)"); push(`<circle cx="${x}" cy="${y}" r="${f(q * 0.66)}" fill="none" stroke="#2b4843" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${f(q * 0.3)}" fill="#34524f"/><path d="M${f(x + q * 0.2)} ${f(y - q * 0.86)}A${q} ${q} 0 0 1 ${f(x + q * 0.88)} ${f(y + q * 0.1)}" stroke="#eef0c8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`); let b = ""; for (let i = 0; i < 6; i++) b += `<circle cx="${f(x + Math.cos(i * 1.047 + 0.3) * q * 0.48)}" cy="${f(y + Math.sin(i * 1.047 + 0.3) * q * 0.48)}" r="${f(q * 0.065)}" fill="#1d3a35"/>`; push(b); };
const rust = (list) => push(`<path d="${list.map(([x, y, l]) => `M${x} ${y}q${f(r(-3, 3))} ${f(l / 2)} ${f(r(-2, 2))} ${l}`).join("")}" stroke="#a8683d" stroke-width="7" stroke-linecap="round" fill="none" opacity=".5"/><path d="${list.map(([x, y, l]) => `M${x + 4} ${y}v${f(l * 0.6)}`).join("")}" stroke="#d08a4e" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/>`);

push(`<ellipse cx="620" cy="726" rx="430" ry="22" fill="#1d3a35" opacity=".45" filter="url(#soft)"/>`);
// far leg and far arm, half lost in haze
const fThigh = limb([470, 620], [800, 556], 52, 42), fShin = limb([800, 556], [930, 684], 36, 44);
part(fThigh, "url(#far)", 2); part(fShin, "url(#far)", 2); part(disc(800, 556, 46), "url(#far)", 2);
const fFoot = spline([[886, 712], [892, 664], [930, 640], [972, 650], [1010, 684], [1034, 700], [1034, 726], [900, 730]], true, 8); part(fFoot, "url(#far)", 2);
push(`<path d="M892 690H1024M836 590l36-34" stroke="#34524f" stroke-width="3"/>`);
moss(fThigh, 24, 0.5); moss(disc(800, 556, 46), 26, 0.55); moss(fFoot, 24, 0.55);

// torso
const torso = spline([[292, 350], [330, 288], [400, 262], [480, 272], [530, 320], [552, 420], [540, 540], [506, 640], [440, 690], [350, 688], [296, 620], [276, 480]], true, 10);
push(`<clipPath id="tc"><path d="${line(torso, true)}"/></clipPath>`);
part(torso, "url(#metal)", 3.5);
push(`<g clip-path="url(#tc)"><path d="M470 250Q540 330 536 460T470 710H640V250Z" fill="#c3d2b4" opacity=".55"/><path d="M270 330Q300 520 330 700H240V330Z" fill="#1d3a35" opacity=".4"/>
<path d="M280 560Q420 600 560 556M286 582Q420 622 552 578M300 402Q420 430 560 392" stroke="#2b4843" stroke-width="4" fill="none"/><path d="M300 407Q420 435 560 397M280 565Q420 605 560 561" stroke="#dfe6c4" stroke-width="2" fill="none" opacity=".6"/></g>`);
// open chest hatch with ferns inside, door ajar
push(`<path d="M430 446L520 436Q526 490 516 540L434 552Q424 500 430 446Z" fill="#182f2b" stroke="#1d3a35" stroke-width="4"/><path d="M440 548q-2-40 12-70M452 550q4-30 24-54M470 546q14-18 34-22M462 548q-2-46-6-84" stroke="#689b50" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M448 500q-10-4-12-14M452 484q12-4 14-14M470 508q12 0 18-10M458 480q-8-6-6-16" stroke="#97bf5e" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="488" cy="520" r="6" fill="#fff6e0"/><circle cx="488" cy="520" r="2.4" fill="#f0a83c"/><circle cx="466" cy="532" r="5" fill="#fff6e0"/><circle cx="466" cy="532" r="2" fill="#f0a83c"/>`);
rust([[320, 440, 70], [342, 432, 46], [376, 592, 60], [536, 410, 30], [402, 596, 40], [306, 610, 40]]);
let rv = ""; for (let i = 0; i < 9; i++) rv += `<circle cx="${f(300 + i * 30)}" cy="${f(388 + 18 * Math.sin((i / 8) * 3) - i * 1.4)}" r="3.6" fill="#22403b"/>`; push(rv);

// neck bellows
for (let i = 0; i < 5; i++) push(`<path d="${smooth([[418 + i * 13, 288 - i * 13], [450 + i * 13, 262 - i * 10], [500 + i * 9, 270 - i * 8], [524 + i * 7, 296 - i * 7], [500 + i * 9, 306 - i * 10], [440 + i * 13, 308 - i * 12]])}" fill="${i % 2 ? "#5c7c74" : "#3f5f58"}" stroke="#1d3a35" stroke-width="2.5"/>`);
moss(torso, 46, 0.75, 0.25, 0.012);

// head, bowed towards the light
const head = spline([[424, 196], [440, 128], [500, 84], [580, 72], [650, 96], [694, 148], [706, 214], [694, 268], [640, 296], [560, 300], [480, 284], [436, 250]], true, 10);
push(`<clipPath id="hc"><path d="${line(head, true)}"/></clipPath>`);
part(head, "url(#metalR)", 3.5);
push(`<g clip-path="url(#hc)"><path d="M420 200Q470 290 640 270T720 230V320H410Z" fill="#2b4843" opacity=".5"/><path d="M560 60Q600 180 566 310" stroke="#2b4843" stroke-width="4" fill="none"/><path d="M566 60Q606 180 572 310" stroke="#eef0c8" stroke-width="2.4" fill="none" opacity=".7"/><path d="M586 262Q640 274 712 246" stroke="#2b4843" stroke-width="5" fill="none"/><path d="M600 266v28M620 267v28M640 266v28M660 262v28M680 257v26" stroke="#2b4843" stroke-width="3.5"/></g>`);
rust([[590, 236, 34], [470, 232, 40], [664, 226, 26]]);
// eye: a big lens with the shutter nearly closed, one ember left
push(`<circle cx="646" cy="186" r="43" fill="#34524f" stroke="#1d3a35" stroke-width="3.5"/><circle cx="646" cy="186" r="33" fill="#142925"/><path d="M618 200Q646 220 675 200A33 33 0 0 1 618 200Z" fill="#f0a83c"/><path d="M628 206Q646 216 664 207" stroke="#fff0b8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M613 186A33 33 0 0 1 679 186L678 196Q646 214 614 196Z" fill="#7d9b90" stroke="#1d3a35" stroke-width="2.5"/><path d="M616 176Q646 190 677 176M621 166Q646 176 671 165" stroke="#34524f" stroke-width="2.6" fill="none"/><path d="M646 143A43 43 0 0 1 689 186" stroke="#fbf8d6" stroke-width="4" fill="none" stroke-linecap="round"/>`);
joint(502, 192, 38);
// bent aerial with a bird on it
push(`<path d="M500 90L480 34L522 6" stroke="#2b4843" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`);
moss(head, 42, 0.95, 0.35, 0.012);

// near leg
const thigh = limb([428, 622], [700, 452], 62, 50, 6), shin = limb([704, 452], [738, 664], 42, 56, 4);
const foot = spline([[672, 726], [676, 668], [716, 636], [772, 640], [820, 676], [868, 694], [880, 716], [872, 736], [690, 740]], true, 8);
part(shin, "url(#metalR)"); push(`<path d="M672 560L770 546M676 580L774 566" stroke="#2b4843" stroke-width="4"/><path d="M754 480L786 650" stroke="#eef0c8" stroke-width="4" opacity=".7"/>`);
part(foot, "url(#metalR)"); push(`<path d="M676 712Q780 722 878 712M790 660Q776 684 786 716M822 678Q812 694 820 716" stroke="#2b4843" stroke-width="4" fill="none"/>`);
part(thigh, "url(#metal)"); push(`<path d="M510 494L566 604M526 484L582 594" stroke="#2b4843" stroke-width="4"/>`);
rust([[600, 552, 30], [700, 600, 50], [728, 590, 36], [540, 580, 34]]);
moss(thigh, 32, 0.6, 0.3, 0.012); moss(foot, 26, 0.7);
joint(702, 456, 56); joint(430, 624, 46); moss(disc(702, 456, 56), 26, 0.7, 0.45);

// near arm rests across the knee, hand hanging loose
const upper = limb([392, 372], [530, 520], 46, 38, 4), fore = limb([530, 520], [738, 402], 38, 32, 7);
const finger = (p, w) => { push(`<path d="${smooth(p, false)}" stroke="#1d3a35" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${smooth(p, false)}" stroke="#6d8d82" stroke-width="${w}" stroke-linecap="round" fill="none"/><path d="${smooth(p.map(([x, y]) => [x + w * 0.24, y - w * 0.16]), false)}" stroke="#c9d5b8" stroke-width="${f(w * 0.3)}" stroke-linecap="round" fill="none"/>`); };
finger([[790, 392], [832, 414], [846, 462]], 17);
part(upper, "url(#metal)"); part(fore, "url(#metalR)");
push(`<path d="M598 440L634 502M612 432L648 494" stroke="#2b4843" stroke-width="4"/>`);
part(spline([[728, 370], [770, 360], [806, 374], [816, 404], [796, 430], [752, 438], [726, 420]], true, 8), "url(#metalR)");
finger([[790, 410], [814, 438], [816, 486]], 18); finger([[766, 420], [784, 452], [780, 500]], 18); finger([[744, 424], [756, 450], [748, 484]], 16);
rust([[660, 440, 30], [470, 470, 40]]);
moss(fore, 28, 0.75, 0.35, 0.015); joint(530, 520, 42); joint(396, 372, 62);
moss(disc(396, 372, 62), 40, 1, 0.3, 0.02); moss(upper, 16, 0.4, 0.5);
moss(spline([[728, 370], [770, 360], [806, 374], [816, 404]], true, 6), 14, 0.7, 0.4);

// ---- birds ----
const bird = (x, y, s, flip, c = "#e8603a", rot = 0) => push(`<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${rot})"><path d="M-4 12v9M4 12v9" stroke="#2a2320" stroke-width="2"/><path d="M-14 4L-40 14L-34 4L-14 -6Z" fill="#40372f"/><path d="M-20 4Q-18 -12 0 -18Q4 -32 17 -32Q30 -30 30 -17Q30 2 16 11Q-4 20-20 4Z" fill="#5b4b3d"/><path d="M30 -17Q30 2 16 11Q4 16-6 12Q10 4 10 -10Q10 -24 22 -27Q30 -24 30 -17Z" fill="${c}"/><path d="M-20 4Q-10 -10 6 -8Q4 6-14 8Z" fill="#40372f"/><path d="M29 -21L40 -17L29 -14Z" fill="#e8b84a"/><circle cx="20" cy="-22" r="2.8" fill="#14100e"/><circle cx="21" cy="-23" r="0.9" fill="#fff"/></g>`);
// nest in the hollow between neck and shoulder
let ns = "", ns2 = "";
for (let i = 0; i < 90; i++) { const a = r(-0.3, 3.4), q = r(0.65, 1.12), x = 398 + Math.cos(a) * 50 * q, y = 276 + Math.sin(a) * 26 * q; const s = `M${f(x)} ${f(y)}q${f(r(-14, 14))} ${f(r(-6, 6))} ${f(r(-30, 30))} ${f(r(-7, 7))}`; i % 2 ? (ns += s) : (ns2 += s); }
push(`<path d="M350 270Q352 308 398 310Q446 308 448 270Z" fill="#4c3523"/>`);
for (const x of [378, 400, 421]) push(`<path d="M${x - 10} 272Q${x - 12} 248 ${x} 247Q${x + 12} 248 ${x + 10} 272Z" fill="#8a7460"/><path d="M${x - 5} 252l5-15l7 13Z" fill="#f2b13c"/><path d="M${x - 1} 250l2-8l3 8Z" fill="#c4402c"/><circle cx="${x - 5}" cy="257" r="1.8" fill="#14100e"/><circle cx="${x + 6}" cy="257" r="1.8" fill="#14100e"/>`);
push(`<path d="${ns}" stroke="#6b4a2e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="${ns2}" stroke="#b98a55" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
bird(340, 250, 1.15, false); bird(522, -12 + 0, 0.01, false); bird(524, -16, 0.01, false);
bird(484, 18, 0.95, false, "#e8603a", 6); bird(770, 338, 1.1, false); 
// one coming in to land
push(`<g transform="translate(872 262) rotate(8)"><path d="M-6 -4Q10 -52 54 -66Q44 -28 18 4Z" fill="#40372f"/><path d="M-30 4Q-22 -10 0 -10Q26 -8 48 10L40 14Q14 20-10 16Q-26 14-30 4Z" fill="#5b4b3d"/><path d="M-30 4Q-26 -6-14 -9Q-10 8 14 17Q-26 20-30 4Z" fill="#e8603a"/><path d="M4 -4Q30 -40 78 -38Q58 -4 22 8Z" fill="#6d5a48"/><path d="M-29 2L-40 6L-28 9Z" fill="#e8b84a"/><circle cx="-20" cy="0" r="2.4" fill="#14100e"/><path d="M46 8L74 14L44 18Z" fill="#40372f"/></g>`);

// ---- a fawn looks up ----
push(`<ellipse cx="1034" cy="722" rx="78" ry="9" fill="#1d3a35" opacity=".4"/><g transform="translate(1040 716)" stroke-linejoin="round">
<path d="M34 -66L40 -34L34 2H42L50 -36L52 -70ZM-26 -62L-22 -32L-28 2H-20L-12 -32L-8 -60Z" fill="#7a4f33"/>
<path d="M22 -70L26 -32L18 4H27L36 -34L44 -76ZM-40 -66L-36 -32L-44 4H-35L-26 -32L-20 -60Z" fill="#9c6640"/>
<path d="M-44 -100Q-10 -108 30 -102Q58 -98 56 -74Q50 -54 20 -56Q-10 -52-32 -56Q-50 -66-44 -100Z" fill="#b87a4a"/><path d="M-36 -60Q0 -50 40 -58Q20 -46-10 -50Q-28 -52-36 -60Z" fill="#f0dcb4"/>
<path d="M-48 -76Q-66 -112-72 -140L-50 -146Q-40 -118-22 -100Q-26 -70-48 -76Z" fill="#b87a4a"/><path d="M-52 -84Q-64 -112-70 -134L-62 -138Q-54 -108-42 -86Z" fill="#f0dcb4"/>
<path d="M-54 -146Q-46 -168-26 -170Q-30 -152-48 -142Z" fill="#8a5a38"/><path d="M-60 -148Q-60 -172-44 -184Q-38 -164-50 -146Z" fill="#b87a4a"/><path d="M-56 -150Q-56 -168-46 -176Q-44 -162-52 -148Z" fill="#e8b890"/>
<path d="M-48 -138Q-54 -156-72 -156Q-92 -158-106 -168Q-114 -168-113 -160Q-108 -148-94 -142Q-80 -130-62 -130Q-50 -130-48 -138Z" fill="#b87a4a"/><path d="M-108 -156Q-100 -146-94 -142Q-80 -130-66 -131Q-84 -144-108 -156Z" fill="#f0dcb4"/><path d="M-114 -164q0-6 7-5q3 4-1 7q-5 1-6-2Z" fill="#2a1a14"/><circle cx="-76" cy="-149" r="3.6" fill="#1a100c"/><circle cx="-77" cy="-150" r="1.1" fill="#fff"/>
<path d="M54 -92Q68 -92 70 -78Q62 -74 54 -80Z" fill="#f0dcb4"/><path d="M-20 -92h.1M-6 -96h.1M8 -92h.1M22 -96h.1M36 -90h.1M0 -82h.1M16 -80h.1M30 -78h.1M-14 -80h.1" stroke="#f6e6c4" stroke-width="6" stroke-linecap="round"/><path d="M-44 -100Q-10 -108 30 -102" stroke="#f3d9a0" stroke-width="3" fill="none"/></g>`);

// ---- ground cover, ferns at the frame ----
moss([...g, [1220, 860], [-20, 860]], 90, 0.95, 0.2);
let fl = ""; for (let i = 0; i < 46; i++) { const x = r(20, 1180), y = gy(x) + r(18, 74), s = r(2.4, 4.6); fl += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}"/><circle cx="${f(x + s * 1.5)}" cy="${f(y + s * 0.6)}" r="${f(s * 0.8)}"/>`; }
push(`<g fill="#fdf8e0">${fl}</g>`);
const fern = (x, y, len, a, c) => { let d = "", s = ""; for (let i = 0; i <= 15; i++) { const u = i / 15, px = x + Math.cos(a) * len * u, py = y + Math.sin(a) * len * u + 50 * u * u, l = len * 0.23 * Math.sin((1 - u) * 1.5 + 0.1), t = a + u * 0.35 * Math.sign(Math.cos(a)); s += `${i ? "L" : "M"}${f(px)} ${f(py)}`; for (const q of [-1, 1]) d += `M${f(px)} ${f(py)}l${f(Math.cos(t + q) * l)} ${f(Math.sin(t + q) * l + 3)}`; } push(`<path d="${d}" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="${s}" stroke="${c}" stroke-width="4" fill="none"/>`); };
for (const a of [-2.3, -1.8, -1.35, -0.95, -0.55]) fern(70, 812, r(150, 210), a, "#1c3d33");
for (const a of [-2.5, -2.1, -1.7, -1.3]) fern(1170, 820, r(120, 170), a, "#1c3d33");
push(`</g><g filter="url(#soft)" opacity=".5"><path d="M1040 -40L1100 -40L820 560L700 560Z" fill="url(#ray)"/></g>`);
let mo = ""; for (let i = 0; i < 70; i++) { const y = r(40, 640), x = 1060 - y * 0.55 + r(-150, 130), q = r(1, 2.8); mo += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}"/>`; }
push(`<g fill="#fffbdc" opacity=".8">${mo}</g><rect width="${W}" height="${H}" filter="url(#grain)" opacity=".22"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 186</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
