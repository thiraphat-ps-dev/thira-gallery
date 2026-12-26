// 191 — Ko Lom Huan
// Travel poster for an invented island, laid out like a four-ink screenprint: mustard, turquoise,
// coral and deep navy on cream paper. Inks multiply where they overlap, so the greens and the
// dark reef are overprints; depth in the water is a halftone screen that grows towards the bottom.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19101;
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
<title>Ko Lom Huan</title>`);

const INK = { sun: "#f7b733", sea: "#3fb8ad", coral: "#f2583e", navy: "#12395a", paper: "#f7ecd6" };
const WL = 452; // waterline
const P = { x: 34, y: 34, w: 1132, h: 732 };

// Rough up a hand-placed polyline by midpoint displacement
function rough(pts, amp, depth = 3) {
  let p = pts;
  for (let k = 0; k < depth; k++) {
    const q = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], L = Math.hypot(bx - ax, by - ay);
      const o = r(-1, 1) * Math.min(amp, L * 0.16);
      q.push([(ax + bx) / 2 - ((by - ay) / L) * o, (ay + by) / 2 + ((bx - ax) / L) * o], p[i]);
    }
    p = q; amp *= 0.55;
  }
  return p;
}
const line = (p) => p.map((a) => `${f(a[0])} ${f(a[1])}`).join("L");
const poly = (p) => `M${line(p)}Z`;

push(`<defs>
<clipPath id="pr"><rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}"/></clipPath>
<clipPath id="sea"><rect x="${P.x}" y="${WL}" width="${P.w}" height="${P.y + P.h - WL}"/></clipPath>
<filter id="ink" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0.97  0 0 0 0 0.93  0 0 0 0 0.84  0 0 0 -5 2.05"/></filter>
<style>.m{mix-blend-mode:multiply}</style>
</defs>
<rect width="${W}" height="${H}" fill="${INK.paper}"/>
<g clip-path="url(#pr)">`);

// Ink 1, mustard: the sky, leaving paper for the clouds and the lit rock
const cloud = (x, y, s) => `M${f(x)} ${y}h${f(330 * s)}a${f(17 * s)} ${f(17 * s)} 0 0 0 0 ${f(-34 * s)}h${f(-40 * s)}a${f(38 * s)} ${f(38 * s)} 0 0 0 ${f(-66 * s)} ${f(-26 * s)}a${f(58 * s)} ${f(58 * s)} 0 0 0 ${f(-108 * s)} ${f(-6 * s)}a${f(34 * s)} ${f(34 * s)} 0 0 0 ${f(-56 * s)} ${f(32 * s)}h${f(-60 * s)}a${f(17 * s)} ${f(17 * s)} 0 0 0 0 ${f(34 * s)}Z`;
push(`<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${WL - P.y}" fill="${INK.sun}"/>`);
push(`<path d="${cloud(226, 424, 0.62)}${cloud(985, 250, 0.8)}${cloud(500, 388, 0.42)}" fill="${INK.paper}"/>`);

// Ink 2, turquoise: water
push(`<rect x="${P.x}" y="${WL}" width="${P.w}" height="400" fill="${INK.sea}"/>`);

// Distant islets, coral on mustard
push(`<path class="m" d="${poly(rough([[60, WL], [74, 418], [104, 392], [140, 398], [158, 430], [186, 436], [204, WL]], 8))}${poly(rough([[1030, WL], [1040, 396], [1066, 350], [1100, 344], [1122, 384], [1150, 404], [1180, WL]], 8))}" fill="${INK.coral}"/>`);

// The rock: one outline that carries on below the water. Paper lit side, coral flush, navy shade.
const L = [[722, 806], [700, 742], [716, 690], [688, 640], [706, 590], [694, 540], [716, 500], [742, WL + 6], [736, 436], [704, 414], [690, 372], [702, 318], [694, 262], [716, 212], [742, 176], [764, 124], [800, 88], [836, 76]];
const Rr = [[836, 76], [874, 92], [896, 132], [926, 154], [938, 204], [966, 232], [972, 292], [994, 336], [988, 388], [1000, 420], [964, 440], [958, WL + 6], [990, 500], [1012, 560], [996, 612], [1030, 668], [1018, 720], [1040, 806]];
const left = rough(L, 13), right = rough(Rr, 13);
const rock = left.concat(right.slice(1));
push(`<path d="${poly(rock)}" fill="${INK.paper}"/>`);
push(`<clipPath id="rk"><path d="${poly(rock)}"/></clipPath><g clip-path="url(#rk)">`);
push(`<rect x="600" y="${WL}" width="500" height="400" fill="#7fcfc2"/>`);
// coral mid tone: broad flutes that hang down the face
const flute = (x, y, w, h) => {
  const k = r(-10, 14);
  return `M${f(x)} ${f(y)}Q${f(x + w * 0.2)} ${f(y - w * 0.7)} ${f(x + w)} ${f(y - w * 0.3)}Q${f(x + w * 1.05 + k)} ${f(y + h * 0.45)} ${f(x + w * 0.62 + k)} ${f(y + h)}Q${f(x + w * 0.35 + k)} ${f(y + h * 0.75)} ${f(x + w * 0.3)} ${f(y + h * 0.5)}Q${f(x - w * 0.1)} ${f(y + h * 0.25)} ${f(x)} ${f(y)}Z`;
};
let mid = "";
for (const [x, y, w, h] of [[728, 250, 26, 150], [764, 180, 24, 130], [770, 322, 30, 104], [808, 140, 30, 180], [812, 340, 24, 90], [716, 330, 18, 76], [846, 130, 40, 230], [746, 540, 30, 160], [800, 520, 26, 190], [720, 640, 24, 120], [840, 500, 40, 260]]) mid += flute(x, y, w, h);
push(`<path d="${mid}" fill="${INK.coral}"/>`);
// navy shade: everything right of a ridge, with a ragged dripping edge
const ridge = rough([[850, 60], [858, 130], [882, 176], [872, 232], [898, 290], [886, 352], [906, 410], [884, 470], [902, 540], [880, 610], [906, 690], [890, 820]], 16);
push(`<path d="${poly([...ridge, [1100, 820], [1100, 60]])}" fill="${INK.navy}"/>`);
let nf = "", lit = "";
for (const [x, y, w, h] of [[742, 212, 12, 90], [790, 200, 11, 120], [832, 250, 16, 150], [760, 372, 12, 66], [856, 390, 14, 60], [736, 380, 9, 50], [772, 560, 12, 120], [826, 600, 16, 130], [742, 650, 10, 90], [850, 180, 12, 80]]) nf += flute(x, y, w, h);
push(`<path d="${nf}" fill="${INK.navy}"/>`);
for (const [x, y, w, h] of [[908, 210, 12, 110], [936, 262, 10, 120], [914, 350, 12, 70], [962, 330, 10, 70], [926, 540, 12, 120], [966, 580, 12, 130]]) lit += flute(x, y, w, h);
push(`<path d="${lit}" fill="${INK.coral}"/>`);
// the sea-worn notch at the waterline
push(`<path d="M690 ${WL}Q760 420 850 432Q940 424 1010 ${WL}Z" fill="${INK.navy}"/></g>`);

// Trees: overprint of turquoise on mustard makes the green; navy leaves on top
const clumps = [[836, 82, 40], [800, 100, 30], [878, 104, 30], [772, 136, 22], [912, 150, 26], [742, 184, 20], [946, 214, 20], [980, 300, 17], [706, 282, 15], [992, 352, 14], [700, 380, 14]];
let bush = "", dark = "";
for (const [x, y, s] of clumps) {
  const n = 13; let d = "";
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI, R = s * r(0.86, 1.2);
    d += `${i ? "Q" + f(x + Math.cos(a - 0.12) * R * 1.3) + " " + f(y + Math.sin(a - 0.12) * R * 1.15) + " " : "M"}${f(x + Math.cos(a) * R)} ${f(y + Math.sin(a) * R * 0.8)}`;
  }
  bush += d + `Q${x} ${f(y + s * 0.7)} ${f(x - s)} ${f(y)}Z`;
  for (let i = 0; i < s * 0.9; i++) {
    const a = r(0, 6.28), R = s * Math.sqrt(rand()) * 0.85, px = x + s * 0.18 + Math.cos(a) * R, py = y - s * 0.12 + Math.sin(a) * R * 0.55;
    dark += `M${f(px)} ${f(py)}q${f(r(3, 6))} ${f(r(-7, -3))} ${f(r(8, 12))} ${f(r(-1, 3))}q${f(-4)} 5 ${f(-9)} 1Z`;
  }
}
push(`<path d="${bush}" fill="#3f9a5c"/><path d="${dark}" fill="${INK.navy}"/>`);

// Reef on the sea floor, coral ink then navy
const floor = rough([[20, 800], [20, 700], [90, 676], [170, 690], [250, 716], [360, 726], [470, 712], [560, 730], [660, 700], [740, 716], [850, 742], [980, 720], [1080, 680], [1180, 660], [1180, 800]], 9);
const branch = (x, y, h, a, d) => {
  const x2 = x + Math.sin(a) * h, y2 = y - Math.cos(a) * h;
  let s = `M${f(x)} ${f(y)}Q${f(x + Math.sin(a) * h * 0.3)} ${f(y - h * 0.6)} ${f(x2)} ${f(y2)}`;
  if (d) for (const k of [-1, 0, 1]) s += branch(x2, y2, h * r(0.55, 0.8), a + k * r(0.35, 0.6), d - 1);
  return s;
};
const fan = (x, y, s) => { let d = ""; for (let i = -5; i <= 5; i++) d += `M${x} ${y}Q${f(x + i * s * 0.05)} ${f(y - s * 0.5)} ${f(x + i * s * 0.14)} ${f(y - s + Math.abs(i) * s * 0.06)}`; return d; };
push(`<g fill="none" stroke-linecap="round"><path d="${branch(120, 690, 40, 0.05, 2)}${branch(1098, 690, 44, -0.1, 2)}${branch(640, 712, 30, 0, 2)}" stroke="${INK.coral}" stroke-width="8"/>
<path d="${fan(214, 716, 92)}${fan(1012, 730, 70)}" stroke="${INK.sun}" stroke-width="7"/></g>`);

// Ink 4 halftone: navy dots that swell with depth, on a 45 degree screen
let dots = "";
for (let j = 0; j < 46; j++) for (let i = 0; i < 82; i++) {
  const x = P.x + i * 14 + (j % 2) * 7, y = WL + 60 + j * 7;
  const t = (y - WL - 60) / 250, R = 0.6 + 4.6 * Math.pow(Math.max(0, t), 1.25);
  if (y > 770 || R < 1) continue;
  dots += `M${x} ${f(y - R)}a${f(R)} ${f(R)} 0 1 0 .1 0Z`;
}
push(`<path class="m" d="${dots}" fill="${INK.navy}" opacity=".9"/>`);
push(`<path d="${poly(floor)}" fill="${INK.navy}"/>`);

// Shafts of light from the surface
push(`<path d="M150 ${WL}L330 ${WL}L244 650L18 650ZM400 ${WL}L452 ${WL}L396 670L306 670ZM560 ${WL}L660 ${WL}L640 620L500 620Z" fill="${INK.paper}" opacity=".16"/>`);
// Waterline: a paper-coloured meniscus with chop
let wl = `M${P.x} ${WL}`;
for (let x = P.x; x < P.x + P.w; x += 38) wl += `q9.5 ${f(r(-9, -5))} 19 0t19 0`;
push(`<path d="${wl}V${WL + 9}H${P.x}Z" fill="${INK.paper}"/><path d="${wl}" fill="none" stroke="${INK.navy}" stroke-width="3"/>`);
let chop = "";
for (let i = 0; i < 26; i++) { const x = r(50, 1100), y = WL + r(18, 52); if (x > 660 && x < 1020) continue; chop += `M${f(x)} ${f(y)}q12 -7 24 0t24 0`; }
push(`<path d="${chop}" fill="none" stroke="${INK.paper}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`);

// Manta from above, wings spread, gliding up to the right; squashed so it lies flat in the water
const half = (k) => `M0 -56C${k * 10} -56 ${k * 18} -58 ${k * 23} -62C${k * 19} -78 ${k * 20} -92 ${k * 33} -104C${k * 45} -94 ${k * 47} -78 ${k * 44} -64C${k * 92} -58 ${k * 150} -34 ${k * 196} 14C${k * 216} 36 ${k * 230} 62 ${k * 234} 92C${k * 200} 58 ${k * 150} 44 ${k * 104} 52C${k * 72} 58 ${k * 48} 76 ${k * 34} 100C${k * 24} 112 ${k * 10} 114 0 114Z`;
push(`<g transform="translate(352 584) rotate(-10) scale(.84 .6) rotate(48)">
<path d="M-6 108C-10 170 2 230 34 290C20 228 14 170 7 108Z" fill="${INK.navy}"/>
<path d="${half(1)}${half(-1)}" fill="${INK.navy}" stroke="${INK.navy}" stroke-width="2"/>
<path d="M196 14C216 36 230 62 234 92C214 72 190 60 164 53C184 44 194 30 196 14ZM-196 14C-216 36 -230 62 -234 92C-214 72 -190 60 -164 53C-184 44 -194 30 -196 14Z" fill="${INK.coral}"/>
<path d="M22 -34C44 -44 74 -40 104 -22C80 -20 62 -12 50 6C46 -12 36 -24 22 -34ZM-22 -34C-44 -44 -74 -40 -104 -22C-80 -20 -62 -12 -50 6C-46 -12 -36 -24 -22 -34Z" fill="${INK.paper}"/>
<path d="M0 -20V84" stroke="${INK.sea}" stroke-width="3" stroke-linecap="round"/>
<path d="M66 28q34 -8 62 0M58 42q24 -8 40 -4M-66 28q-34 -8 -62 0M-58 42q-24 -8 -40 -4" stroke="${INK.sea}" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="40" cy="-60" r="4.5" fill="${INK.paper}"/><circle cx="-40" cy="-60" r="4.5" fill="${INK.paper}"/>
</g>`);

// Snorkeller at the surface, seen from the side, looking down at it
push(`<g transform="translate(606 ${WL + 14})">
<path d="M-32 0C-18 -10 6 -11 26 -6C38 -4 46 -2 54 4C44 10 24 10 6 9C-10 10 -24 8 -32 0Z" fill="${INK.coral}"/>
<path d="M-24 3C-46 0 -62 6 -84 2L-112 14L-116 4L-86 -4C-64 -6 -44 -8 -24 -5ZM-24 6C-44 12 -58 22 -78 26L-102 42L-108 34L-82 18C-62 12 -44 4 -24 0Z" fill="${INK.navy}"/>
<path d="M22 4C28 20 40 30 54 38L50 44C32 38 18 24 12 8Z" fill="${INK.navy}"/>
<circle cx="60" cy="6" r="12" fill="${INK.navy}"/><path d="M58 9L74 8L73 18L62 19Z" fill="${INK.sun}"/>
<path d="M50 2C46 -10 46 -20 42 -32" stroke="${INK.sun}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`);

// Small reef fish, all turning the same way
const fish = (x, y, s, c) => `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" d="M-16 0C-8 -11 8 -11 18 0C8 11 -8 11 -16 0ZM-14 0L-27 -9L-23 0L-27 9Z" fill="${c}"/>`;
for (let i = 0; i < 13; i++) push(fish(1062 + (i % 4) * 30 - Math.floor(i / 4) * 12 + r(-6, 6), 520 + Math.floor(i / 4) * 24 + r(-7, 7), r(0.6, 0.85), i % 5 === 2 ? INK.coral : INK.sun));
for (const [x, y] of [[590, 640], [622, 660], [652, 634]]) push(fish(x, y, 0.8, INK.paper));

// Title block, set in the empty sky
const TH = `font-family="Leelawadee UI, Noto Sans Thai, Thonburi, sans-serif"`;
push(`<g fill="${INK.navy}"><text x="72" y="206" ${TH} font-size="124" font-weight="700">เกาะลมหวน</text>
<text x="80" y="262" font-family="Futura, Century Gothic, Trebuchet MS, sans-serif" font-size="30" font-weight="700" letter-spacing="13">KO LOM HUAN</text>
<rect x="80" y="282" width="92" height="7" fill="${INK.coral}"/>
<text x="80" y="326" ${TH} font-size="25" font-weight="700">ลงเรือเที่ยวเช้า กลับเมื่อลมหวน</text></g>`);
// Terns
push(`<path d="M1040 112q20 -20 40 -2q16 -20 42 -10q-24 2 -40 22q-18 -14 -42 -10ZM1108 166q12 -12 24 -1q10 -12 26 -6q-15 1 -25 13q-11 -8 -25 -6Z" fill="${INK.navy}"/>`);
push(`</g>`);
push(`<rect width="${W}" height="${H}" filter="url(#ink)" opacity=".32"/>`);
push(`<text x="${W - 46}" y="${H - 46}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK.paper}" opacity="0.4">thira-gallery · 191</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
