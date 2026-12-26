// 181 — The Cloud That Purred
// Storybook crayon drawing: every shape is a flat undercoat with thousands of short wax strokes laid
// along its form, toned by the light, then one filter rubs the whole sheet so the paper tooth shows.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18101;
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

// Fill a shape with crayon strokes. dir(x,y) gives the angle, tone(x,y) a 0..1 value into the palette.
function crayon(poly, n, dir, tone, pal, len, w, op = 0.75) {
  const [x0, y0, x1, y1] = box(poly), d = pal.map(() => "");
  for (let i = 0, g = 0; i < n && g < n * 8; g++) {
    const x = r(x0, x1), y = r(y0, y1);
    if (!inside(poly, x, y)) continue;
    const a = dir(x, y) + r(-0.22, 0.22), l = r(len * 0.6, len * 1.3) / 2;
    const c = Math.cos(a) * l, s = Math.sin(a) * l;
    if (!inside(poly, x - c, y - s) || !inside(poly, x + c, y + s)) { i += 0.3; continue; }
    const k = clamp(Math.floor((tone(x, y) + r(-0.13, 0.13)) * pal.length), 0, pal.length - 1);
    d[k] += `M${Math.round(x - c)} ${Math.round(y - s)}q${f(c + r(-3, 3))} ${f(s + r(-3, 3))} ${Math.round(2 * c)} ${Math.round(2 * s)}`;
    i++;
  }
  push(`<g fill="none" stroke-linecap="round" stroke-width="${w}" opacity="${op}">` + d.map((s, i) => (s ? `<path d="${s}" stroke="${pal[i]}"/>` : "")).join("") + `</g>`);
}
// Turn an outline into a cloud edge: round lobes pushed out along the normal
function lobes(p, size, amp, from = 0, to = 1) {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = L[L.length - 1], n = Math.round(T / size);
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    const u = L[i] / T, k = u >= from && u <= to ? 1 : 0;
    const h = amp * k * Math.abs(Math.sin((u + 0.02 * Math.sin(u * 19)) * n * Math.PI)) * (0.75 + 0.35 * Math.sin(u * 23));
    return [q[0] + (dy / m) * h, q[1] - (dx / m) * h];
  });
}

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Cloud That Purred</title>
<defs>
  <filter id="wax" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="3" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/>
    <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4.5 0 0 0 -0.98" result="m"/>
    <feComposite in="d" in2="m" operator="in"/>
  </filter>
  <linearGradient id="low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e7b4" stop-opacity="0"/><stop offset="0.7" stop-color="#f4e7b4"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#fbf3e0"/>
<g filter="url(#wax)">`);

// Sky: teal above, warming to straw at the horizon, scribbled in broad diagonal swings
const sky = [[-40, -40], [1240, -40], [1240, 700], [-40, 700]];
push(`<rect width="${W}" height="720" fill="#a9d8d0"/><rect y="300" width="${W}" height="420" fill="url(#low)"/>`);
crayon(sky, 1500, (x, y) => -0.45 + Math.sin(x / 260) * 0.2, (x, y) => y / 690, ["#5fb3b3", "#74bfba", "#8dcdc2", "#a6d8c8", "#c3e2c6", "#dfe9bd", "#f6e6a8", "#fbd996"], 95, 9, 0.6);

// ---- the cat ----
const cat = ["#fffef6", "#fdf6e6", "#f3ece2", "#dfe3e6", "#bfd0dc", "#9bb4cb", "#7f9abb"];
// tail first: it hangs from the rump towards the child
const tailMid = spline([[960, 350], [1062, 400], [1108, 480], [1080, 560], [1006, 588], [952, 566], [944, 528]], false, 10);
const tailW = (u) => lerp(58, 25, u ** 1.3);
const tl = [], tr = [];
tailMid.forEach((q, i) => {
  const a = tailMid[Math.max(0, i - 1)], b = tailMid[Math.min(tailMid.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]), w = tailW(i / (tailMid.length - 1));
  tl.push([q[0] + ((b[1] - a[1]) / m) * w, q[1] - ((b[0] - a[0]) / m) * w]);
  tr.unshift([q[0] - ((b[1] - a[1]) / m) * w, q[1] + ((b[0] - a[0]) / m) * w]);
});
const e = tailMid[tailMid.length - 1], tip = [];
for (let k = 1; k < 8; k++) { const a = Math.PI - (k / 8) * -Math.PI + 0.1; tip.push([e[0] + Math.cos(a) * -25 * -1, e[1] + Math.sin(a) * 25]); }
const tail = lobes([...tl, ...tip, ...tr], 58, 11);
push(`<path d="${line(tail, true)}" fill="#e6e8e6" stroke="#8fa9c4" stroke-width="6" stroke-linejoin="round"/>`);
crayon(tail, 420, (x, y) => Math.atan2(y - 480, x - 1000) + 1.57, (x, y) => clamp((x - 930) / 300 * 0.35 + (y - 380) / 260 * 0.75), cat, 30, 7);

// body mound, clockwise from behind the head
const body = lobes(spline([[330, 470], [300, 380], [380, 235], [520, 130], [690, 88], [860, 118], [990, 215], [1040, 340], [1000, 440], [860, 486], [680, 496], [480, 492]]).concat([[330, 470]]), 128, 46);
push(`<path d="${line(body, true)}" fill="#e9e6e0" stroke="#8fa9c4" stroke-width="7" stroke-linejoin="round"/>`);
const flow = (x, y) => Math.atan2(y - 620, x - 690) + 1.57 + 0.35 * Math.sin(x / 70) * Math.sin(y / 60);
crayon(body, 2100, flow, (x, y) => clamp(((x - 690) / 420) * 0.22 + (y - 120) / 380 * 1.05 - 0.03 + 0.09 * Math.sin(x / 45) * Math.sin(y / 38)), cat, 40, 8);
// haunch and puffs: a shaded underside with a lit rim
for (const [p, w] of [[[[770, 470], [742, 390], [775, 300], [862, 262], [950, 298], [985, 372]], 9], [[[560, 230], [590, 196], [636, 196], [660, 228]], 7], [[[690, 180], [726, 152], [772, 160], [792, 194]], 7], [[[600, 380], [634, 350], [676, 356], [694, 388]], 7], [[[474, 300], [500, 276], [536, 282], [552, 312]], 6], [[[850, 200], [880, 184], [912, 198], [922, 226]], 6]]) {
  push(`<path d="${smooth(p, false)}" fill="none" stroke="#8fa9c4" stroke-width="${w}" stroke-linecap="round" opacity=".75"/>`);
  push(`<path d="${smooth(p.map((q) => [q[0] + 3, q[1] + w + 2]), false)}" fill="none" stroke="#fffef6" stroke-width="${w + 3}" stroke-linecap="round" opacity=".9"/>`);
}
// hind paw and front paws
const paw = (cx, cy, rx, ry) => {
  const p = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry * (Math.sin(a) > 0 ? 0.85 : 1)]); }
  push(`<path d="${line(p, true)}" fill="#f7f1e4" stroke="#8fa9c4" stroke-width="5"/>`);
  crayon(p, 90, () => 0.1, (x, y) => clamp((y - cy + ry) / (2 * ry) * 0.75), cat, 24, 6);
  push(`<path d="M${cx - rx * 0.62} ${cy + ry * 0.05}q-6 14 2 ${f(ry * 0.6)}M${cx - rx * 0.28} ${cy + ry * 0.1}q-5 14 2 ${f(ry * 0.62)}" fill="none" stroke="#6f8bab" stroke-width="5" stroke-linecap="round"/>`);
};
paw(770, 474, 88, 34);
paw(420, 474, 92, 36);
paw(262, 480, 86, 34);

// head: ears, then a wide sleepy face
const ear = (p, q) => {
  const e = spline(p, true, 8);
  push(`<path d="${line(e, true)}" fill="#f4eee2" stroke="#8fa9c4" stroke-width="6" stroke-linejoin="round"/>`);
  crayon(e, 90, () => -1.2, (x, y) => (x - box(e)[0]) / 220, cat, 24, 7);
  push(`<path d="${smooth(q)}" fill="#f3a99a"/><path d="${smooth(q)}" fill="none" stroke="#e08a80" stroke-width="5" opacity=".6"/>`);
};
ear([[168, 300], [160, 230], [176, 152], [190, 148], [250, 190], [290, 238]], [[190, 262], [184, 214], [192, 184], [232, 214], [250, 240]]);
ear([[352, 232], [398, 176], [452, 140], [464, 146], [470, 222], [462, 300]], [[392, 232], [418, 200], [446, 178], [450, 214], [444, 256]]);
const head = spline([[132, 372], [150, 290], [216, 236], [318, 220], [418, 236], [482, 292], [500, 374], [466, 440], [388, 474], [314, 480], [238, 472], [164, 438]], true, 10);
push(`<path d="${line(head, true)}" fill="#fbf5e8" stroke="#8fa9c4" stroke-width="6"/>`);
crayon(head, 850, (x, y) => Math.atan2(y - 560, x - 316) + 1.57, (x, y) => clamp((y - 235) / 300 * 0.85 + (x - 316) / 600), cat, 32, 8);
// forehead marks, blush, closed eyes, nose, mouth, whiskers
push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M316 236l-1 42M282 242q3 18 5 30M350 242q-4 18-6 30" stroke="#a9bdd0" stroke-width="13"/>
<path d="M190 408q20 10 44 4M194 422q18 6 34 3M402 412q22 8 44-4M408 425q18 4 32-3" stroke="#f3a08f" stroke-width="10" opacity=".75"/>
<path d="M196 352q34 38 78 8M362 360q42 32 78-6" stroke="#3f5573" stroke-width="10"/>
<path d="M206 366l-12 13M228 376l-6 15M428 370l12 12M406 380l6 14" stroke="#3f5573" stroke-width="6"/>
<path d="M318 414v12q-4 20-30 14M318 426q6 20 32 13" stroke="#3f5573" stroke-width="7"/>
<path d="M170 396L78 380M172 412L76 422M464 398L556 380M462 414L560 424" stroke="#fffef6" stroke-width="6"/>
<path d="M170 398L78 382M172 414L76 424M464 400L556 382M462 416L560 426" stroke="#7f9abb" stroke-width="2.5"/></g>
<path d="M300 396q18-9 37 0q-4 18-19 22q-15-5-18-22Z" fill="#ec7f7c"/>`);

// ---- warm rain, falling only from the cat ----
let rain = "", rain2 = "";
for (let i = 0; i < 150; i++) { const x = r(210, 930), y = r(530, 735), l = r(12, 30); const s = `M${f(x)} ${f(y)}l${f(-l * 0.16)} ${f(l)}`; if (i % 3) rain += s; else rain2 += s; }

// ---- land ----
const hillY = (x) => 676 + 40 * Math.cos((x - 850) / 300) * -1 + 18 * Math.sin(x / 190);
const far = spline([[-40, 690], [120, 636], [300, 622], [470, 652], [640, 640], [900, 626], [1080, 602], [1240, 630], [1240, 760], [-40, 760]], true, 10);
push(`<path d="${line(far, true)}" fill="#7fb98a"/>`);
crayon(far, 520, (x) => -0.2 + Math.sin(x / 150) * 0.3, (x, y) => (y - 610) / 110, ["#a5cf8e", "#8cc08a", "#6fae86", "#5a9d80"], 34, 7);
// little village for scale
const house = (x, y, s, wall, roof) => push(`<path d="M${x} ${y}v${-20 * s}h${30 * s}v${20 * s}Z" fill="${wall}"/><path d="M${x - 5 * s} ${y - 19 * s}l${20 * s} ${-19 * s}l${20 * s} ${19 * s}Z" fill="${roof}"/><path d="M${x + 11 * s} ${y}v${-10 * s}h${7 * s}v${10 * s}Z" fill="#7a4a3a"/>`);
house(92, 652, 1, "#fdf0d0", "#d9603f"); house(134, 645, 0.85, "#f7d9a8", "#4f7f94"); house(174, 646, 1.05, "#fdf0d0", "#c94f3a"); house(60, 664, 0.8, "#f7d9a8", "#e0913f");
push(`<path d="M222 646q-20-14-8-30q4-18 18-6q18 6 8 24q-4 12-18 12Z" fill="#3f8a6a"/><path d="M224 650v-22" stroke="#6b4a34" stroke-width="4"/>`);

const near = []; for (let x = -40; x <= 1240; x += 20) near.push([x, hillY(x) + 28]);
near.push([1240, 860], [-40, 860]);
push(`<path d="${line(near, true)}" fill="#3f9266"/>`);
crayon(near, 1000, (x) => -1.35 + Math.sin(x / 120) * 0.25, (x, y) => clamp((y - hillY(x) - 20) / 130), ["#8fc75e", "#6db35f", "#4f9f62", "#3a8a63", "#2b7460"], 30, 7);
push(`<path d="${rain}" stroke="#4f9fb8" stroke-width="4" stroke-linecap="round"/><path d="${rain2}" stroke="#fffef6" stroke-width="4" stroke-linecap="round"/>`);
// flowers that drink the rain
for (let i = 0; i < 34; i++) {
  const x = r(20, 1060), y = r(hillY(x) + 55, 785), s = r(3.8, 8), c = pick(["#fbd14b", "#f2694f", "#fff6e0", "#f59fb0"]);
  push(`<path d="M${f(x)} ${f(y)}v${f(s * 3)}" stroke="#23604f" stroke-width="3"/><g fill="${c}"><circle cx="${f(x - s)}" cy="${f(y)}" r="${f(s)}"/><circle cx="${f(x + s)}" cy="${f(y)}" r="${f(s)}"/><circle cx="${f(x)}" cy="${f(y - s)}" r="${f(s)}"/><circle cx="${f(x)}" cy="${f(y + s)}" r="${f(s)}"/></g><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.6)}" fill="#8a4a2a"/>`);
}

// ---- the child, on tiptoe, one hand up to the tail ----
const cx = 838, cy = hillY(838) + 62;
push(`<g transform="translate(${cx} ${f(cy)}) scale(1.22)" stroke-linecap="round" stroke-linejoin="round">
<path d="M-60 6Q0 -4 46 8Q0 20-60 6Z" fill="#1f5a50"/>
<path d="M-12 -34L-14 -4M10 -34L12 -6" stroke="#35506e" stroke-width="12"/>
<path d="M-23 4q-1-20 4-22h12q1 12 1 22ZM5 2q0-18 2-20h12q8 8 8 20Z" fill="#e2492f"/>
<path d="M-14 -88Q-30 -52-28 -28Q0 -18 28 -30Q26 -56 14 -88Z" fill="#fbc52f"/>
<path d="M10 -84Q24 -56 27 -30Q16 -24 8 -24Q12 -50 4 -80Z" fill="#e39a1f"/>
<path d="M0 -80V-26" stroke="#c97f18" stroke-width="3" fill="none"/>
<path d="M12 -80Q38 -92 66 -118" stroke="#fbc52f" stroke-width="15" fill="none"/>
<circle cx="71" cy="-123" r="7.5" fill="#f0bd95"/>
<path d="M-12 -78Q-34 -66-37 -92" stroke="#e8ab25" stroke-width="14" fill="none"/>
<path d="M-38 -92L-22 -168" stroke="#6b4a34" stroke-width="5"/>
<circle cx="-37" cy="-95" r="7.5" fill="#f0bd95"/>
<circle cx="4" cy="-104" r="22" fill="#f0bd95"/>
<path d="M-19 -98Q-26 -130 2 -130Q18 -131 24 -118Q8 -120 2 -108Q-2 -92-8 -86Q-18 -88-19 -98Z" fill="#5a3526"/>
<path d="M15 -110v5" stroke="#3a2a2a" stroke-width="4.5"/><path d="M16 -95q5 1 7-4" stroke="#b0503c" stroke-width="3" fill="none"/>
<circle cx="10" cy="-98" r="4.5" fill="#ee8f77" opacity=".8"/></g>`);
// umbrella, tipped back so the child can see
push(`<g transform="translate(${cx - 26} ${f(cy - 208)}) rotate(-14) scale(1.2)" stroke-linejoin="round">
<path d="M-92 14Q-82 -56 0 -62Q82 -56 92 14Q76 2 60 12Q44 0 28 12Q14 1 0 12Q-14 1-28 12Q-44 0-60 12Q-76 2-92 14Z" fill="#e2492f"/>
<path d="M0 -62Q-26 -40-28 12Q-44 0-60 12Q-50 -40 0 -62ZM0 -62Q26 -40 28 12Q44 0 60 12Q50 -40 0 -62Z" fill="#fff1d6"/>
<path d="M0 -62Q82 -56 92 14Q76 2 60 12Q50 -40 0 -62Z" fill="#b93426"/>
<path d="M0 -62v-13" stroke="#6b4a34" stroke-width="6" stroke-linecap="round"/></g>`);
push(`</g>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 181</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
