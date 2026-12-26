// 198 — Salt at First Light
// A Samut Sakhon salt farm at sunrise, built with one pinhole camera: dikes, salt cones, windmill and worker are
// placed on a ground plane, and every reflection is the same shape mirrored about its own waterline.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const W = 1200, H = 800, HZ = 430, FL = 900, EYE = 2.6, VX = 600, SX = 772, SY = 372;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(19801);
const r = (a, b) => a + rand() * (b - a);
const f = (n) => Math.round(n * 10) / 10;
// ground point (X metres right, Z metres ahead, Y metres up) to the sheet
const P = (X, Z, Y = 0) => [VX + (FL * X) / Z, HZ + (FL * (EYE - Y)) / Z];
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (ps) => `M${ps.map(pt).join("L")}Z`;
const haze = (Z) => Math.min(0.82, Math.max(0, (Z - 9) / 75));
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const AIR = "#d99b98";

// ---- sky, drawn once and mirrored about the horizon for the water
const sky = [];
sky.push(`<rect x="0" y="-60" width="${W}" height="${HZ + 60}" fill="url(#sky)"/>`);
sky.push(`<circle cx="${SX}" cy="${SY}" r="230" fill="url(#glow)"/><circle cx="${SX}" cy="${SY}" r="34" fill="#fff3cf"/>`);
// cloud bars: long flat lenses, lit from below
for (const [x, y, len, th, o] of [[170, 92, 420, 13, 0.75], [330, 120, 260, 7, 0.6], [930, 66, 380, 11, 0.7], [1050, 150, 300, 9, 0.8], [760, 232, 330, 8, 0.85], [640, 262, 190, 5, 0.8], [240, 282, 300, 8, 0.8], [940, 318, 270, 6, 0.9], [690, 364, 210, 4, 0.9], [110, 344, 230, 5, 0.75], [860, 384, 260, 3.5, 0.9], [520, 188, 140, 4, 0.55], [190, 196, 520, 30, 0.55], [1090, 262, 420, 24, 0.65]]) {
  const lens = (cx, cy, l, t) => `M${f(cx - l / 2)} ${f(cy)}C${f(cx - l / 5)} ${f(cy - t * 1.5)} ${f(cx + l / 6)} ${f(cy - t)} ${f(cx + l / 2)} ${f(cy)}C${f(cx + l / 6)} ${f(cy + t * 0.55)} ${f(cx - l / 4)} ${f(cy + t * 0.45)} ${f(cx - l / 2)} ${f(cy)}Z`;
  let body = lens(x, y, len, th), lit = lens(x + len * 0.04, y + th * 0.22, len * 0.82, th * 0.34);
  for (let i = 0; i < 4; i++) body += lens(x + r(-0.3, 0.3) * len, y - r(0, th * 0.8), len * r(0.25, 0.5), th * r(0.6, 1));
  const near = Math.max(0, 1 - Math.hypot(x - SX, (y - SY) * 1.6) / 600);
  sky.push(`<path d="${body}" fill="${mix("#56609a", "#c06a78", y / 400)}" opacity="${o}"/><path d="${lit}" fill="${mix("#f2a092", "#ffdf9c", near)}"/>`);
}

// ---- far shore: nipa palms, mangrove, two roofs
let tree = `M0 ${HZ}`;
for (let x = 0; x <= W; x += 9) tree += `Q${f(x + 4)} ${f(HZ - r(9, 24) - (x < 260 ? 10 : 0) - (x > 960 ? 8 : 0) + (Math.abs(x - SX) < 130 ? 7 : 0))} ${f(x + 9)} ${f(HZ - r(4, 10))}`;
const far = [`<path d="${tree}L${W} ${HZ}Z" fill="#8a5c78"/>`];
for (const [x, h] of [[58, 66], [92, 48], [190, 40], [1006, 46], [1108, 70], [1142, 52]]) {
  let d = `M${x - 2} ${HZ}Q${x} ${HZ - h * 0.6} ${x + 3} ${HZ - h}l2 1Q${x + 3} ${HZ - h * 0.5} ${x + 2} ${HZ}Z`;
  for (const [dx, dy] of [[-22, 6], [-18, -6], [-6, -13], [9, -12], [21, -3], [20, 10]]) d += `M${x + 4} ${HZ - h}q${f(dx * 0.5)} ${f(dy - 7)} ${dx} ${dy}q${f(-dx * 0.5)} ${f(-7 - dy * 0.3)} ${-dx} ${-dy}Z`;
  far.push(`<path d="${d}" fill="#7a4d6c"/>`);
}
for (const [x, w, h] of [[268, 62, 16], [346, 36, 12]]) far.push(`<path d="M${x} ${HZ}v${-h}l-6 0l${w / 2 + 6} -13l${w / 2 + 6} 13h-6v${h}Z" fill="#6c4262"/>`);

// ---- one object on the water: drawn upright, then the same drawing flipped about its waterline
const reflect = [], stand = [];
const place = (base, art, Z) => {
  reflect.push(`<g transform="matrix(1 0 0 -1 0 ${f(2 * base)})">${art}</g>`);
  stand.push({ Z, art });
};

// salt cones: two files of them running away to the vanishing point, evenly spaced on the ground
function cone(X, Z, R, Hc) {
  const [cx, by] = P(X, Z), ax = cx + r(-0.03, 0.03) * (FL * R) / Z, ay = P(X, Z, Hc)[1];
  const rx = (FL * R) / Z, ry = (FL * EYE * R) / (Z * Z), h = haze(Z);
  const c = (k) => mix(k, AIR, h);
  const L = [cx - rx, by], Rr = [cx + rx, by];
  const flank = (p, t) => [p[0] + (ax - p[0]) * t, p[1] + (ay - p[1]) * t];
  const bulge = (p, t, s) => { const q = flank(p, t); return [q[0] + s * rx * 0.05, q[1]]; };
  const side = SX > cx ? 1 : -1; // the edge facing the sun catches it
  const body = `M${pt(L)}Q${pt(bulge(L, 0.5, -1))} ${pt(flank(L, 0.93))}Q${f(ax)} ${f(ay - rx * 0.03)} ${pt(flank(Rr, 0.93))}Q${pt(bulge(Rr, 0.5, 1))} ${pt(Rr)}C${f(cx + rx * 0.7)} ${f(by + ry * 1.3)} ${f(cx - rx * 0.7)} ${f(by + ry * 1.3)} ${pt(L)}Z`;
  const near = side > 0 ? Rr : L, ridge = [cx + side * rx * 0.34, by + ry * 0.8];
  const lit = `M${pt(near)}Q${pt(bulge(near, 0.5, side))} ${pt(flank(near, 0.93))}L${f(ax)} ${f(ay)}C${f(ax + side * rx * 0.16)} ${f(ay + (by - ay) * 0.35)} ${f(ridge[0] - side * rx * 0.1)} ${f(by - (by - ay) * 0.3)} ${pt(ridge)}Q${f(cx + side * rx * 0.8)} ${f(by + ry)} ${pt(near)}Z`;
  let art = `<path d="${body}" fill="${c("#b3a0c4")}"/><path d="${body}" fill="url(#coneShade)" opacity="${f(1 - h)}"/><path d="${lit}" fill="${c("#ffd9bd")}"/>`;
  art += `<path d="M${pt(flank(near, 0.02))}Q${pt(bulge(near, 0.5, side))} ${pt(flank(near, 0.93))}" stroke="${c("#fff6dd")}" stroke-width="${f(Math.max(1, rx * 0.035))}" fill="none"/>`;
  if (rx > 30) { // grains and slip lines
    let g = "", s = "";
    for (let i = 0; i < rx * 1.4; i++) { const t = Math.pow(rand(), 1.3) * 0.9, u = r(-0.92, 0.92) * (1 - t); g += `M${f(cx + u * rx)} ${f(by - t * (by - ay))}h${f(r(1, 2.4))}`; }
    for (let i = 0; i < 9; i++) { const u = r(-0.7, 0.5), t = r(0.3, 0.8); s += `M${f(cx + u * rx * (1 - t))} ${f(by - t * (by - ay))}l${f(u * rx * 0.22)} ${f((by - ay) * r(0.1, 0.25))}`; }
    art += `<path d="${g}" stroke="#fff4ee" stroke-width="1.4" opacity=".55"/><path d="${s}" stroke="#8f7aa8" stroke-width="1.6" opacity=".45" fill="none" stroke-linecap="round"/>`;
  }
  place(by, art, Z);
}
for (let k = 9; k >= 0; k--) cone(-4.3, 10 + k * 4.6, 1.25, 1.35);
for (let k = 7; k >= 0; k--) cone(-9.4, 12.3 + k * 4.6, 1.2, 1.25);
for (let k = 5; k >= 0; k--) cone(9.6, 19 + k * 5.5, 1.2, 1.3);

// wooden windmill that drives the water paddle: A-frame, six cloth sails
{
  const Z = 13.5, X = 4.6, at = (dx, y) => P(X + dx, Z, y), s = FL / Z, [hx, hy] = at(0, 2.75), [, by] = at(0, 0);
  const ln = (a, b, w, c = "#4a2a3c") => `<path d="M${pt(a)}L${pt(b)}" stroke="${c}" stroke-width="${f(w * s)}" stroke-linecap="round"/>`;
  let art = ln(at(-0.85, 0), at(-0.08, 2.75), 0.11) + ln(at(0.85, 0), at(0.08, 2.75), 0.11) + ln(at(-0.62, 0.72), at(0.62, 0.72), 0.07) + ln(at(-0.36, 1.5), at(0.36, 1.5), 0.07) + ln(at(-0.62, 0.72), at(0.36, 1.5), 0.045) + ln(at(0, 2.75), at(0, 0), 0.08);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + 0.26 + (i * Math.PI) / 3, q = (rr, da) => [hx + Math.cos(a + da) * rr * s, hy + Math.sin(a + da) * rr * s];
    art += `<path d="${poly([q(0.32, 0.02), q(1.55, 0.0), q(1.3, 0.42), q(0.34, 0.5)])}" fill="${i % 2 ? "#e9b7a0" : "#f4cdb0"}"/>` + ln([hx, hy], q(1.66, 0), 0.055);
  }
  art += `<circle cx="${f(hx)}" cy="${f(hy)}" r="${f(0.13 * s)}" fill="#3a1f30"/>` + ln(at(0.5, 0.18), at(2.3, 0.18), 0.09) + ln(at(2.3, 0.18), at(2.3, 0), 0.07) + ln(at(1.4, 0.18), at(1.4, 0), 0.07);
  place(by, art, Z);
}
// a salt worker drawing the crust together with a long rake
{
  const Z = 11.5, X = 1.0, s = FL / Z, [x, by] = P(X, Z);
  const q = (dx, y) => `${f(x + dx * s)} ${f(by - y * s)}`;
  const art = `<g fill="#43263d" stroke="#43263d" stroke-linecap="round" stroke-linejoin="round">
<path d="M${q(-0.16, 0)}L${q(-0.14, 0.45)}L${q(-0.1, 0.86)}M${q(0.2, 0)}L${q(0.12, 0.46)}L${q(0.04, 0.86)}" fill="none" stroke-width="${f(0.13 * s)}"/>
<path d="M${q(-0.19, 0.82)}C${q(-0.22, 1.2)} ${q(-0.1, 1.45)} ${q(0.1, 1.5)}C${q(0.27, 1.5)} ${q(0.3, 1.3)} ${q(0.24, 1.15)}L${q(0.14, 0.82)}Z" stroke="none"/>
<path d="M${q(0.14, 1.44)}L${q(0.22, 1.6)}" stroke-width="${f(0.11 * s)}" fill="none"/>
<circle cx="${f(x + 0.23 * s)}" cy="${f(by - 1.62 * s)}" r="${f(0.13 * s)}" stroke="none"/>
<path d="M${q(-0.12, 1.66)}Q${q(0.12, 1.95)} ${q(0.25, 1.96)}Q${q(0.42, 1.9)} ${q(0.62, 1.63)}Q${q(0.25, 1.72)} ${q(-0.12, 1.66)}Z" stroke="none"/>
<path d="M${q(0.18, 1.35)}L${q(0.34, 1.02)}L${q(0.55, 1.0)}M${q(0.06, 1.3)}L${q(0.16, 0.98)}L${q(0.36, 1.12)}" fill="none" stroke-width="${f(0.085 * s)}"/>
<path d="M${q(0.22, 1.16)}L${q(1.35, 0.07)}" fill="none" stroke-width="${f(0.038 * s)}"/>
<path d="M${q(1.14, 0.03)}L${q(1.62, 0.03)}L${q(1.6, 0.14)}L${q(1.18, 0.14)}Z" stroke="none"/></g>
<path d="M${q(0.17, 1.47)}Q${q(0.3, 1.38)} ${q(0.24, 1.16)}" stroke="#ffc98f" stroke-width="2" fill="none"/>`;
  place(by, art, Z);
}

// ---- pans: earth dikes between them, long ones to the vanishing point and cross ones
const dikes = [];
const bank = (ps, Z) => dikes.push(`<path d="${poly(ps)}" fill="${mix("#6d3f4c", AIR, haze(Z))}"/>`);
for (const X of [-12, -6.9, -1.7, 2.6, 7.4, 13]) {
  bank([P(X - 0.13, 4.5), P(X + 0.13, 4.5), P(X + 0.13, 140), P(X - 0.13, 140)], 25);
  dikes.push(`<path d="M${pt(P(X + (X < 0 ? 0.13 : -0.13), 4.5))}L${pt(P(X + (X < 0 ? 0.13 : -0.13), 140))}" stroke="#f3a889" stroke-width="1.6" opacity=".8"/>`);
}
for (const Z of [7.6, 16.5, 27, 41, 62, 100]) {
  bank([P(-60, Z - 0.16), P(60, Z - 0.16), P(60, Z + 0.16), P(-60, Z + 0.16)], Z);
  dikes.push(`<path d="M0 ${f(P(0, Z + 0.16)[1])}H${W}" stroke="#f7b492" stroke-width="${f(Math.max(0.8, 14 / Z))}" opacity=".85"/>`);
}
// salt crust and clods along the dikes, ripples on the pans
let crust = "", clod = "", rip = "";
for (const Z of [7.6, 16.5, 27]) for (let i = 0; i < 26; i++) {
  const X = r(-13, 13), n = 3 + Math.floor(rand() * 7);
  for (let k = 0; k < n; k++) {
    const [x, y] = P(X + r(-0.35, 0.35), Z + r(-0.14, 0.14)), w = (FL * r(0.04, 0.11)) / Z;
    if (i % 3) clod += `M${f(x - w)} ${f(y + 1)}q${f(w)} ${f(-w * 0.7)} ${f(2 * w)} 0z`; else crust += `M${f(x - w)} ${f(y)}q${f(w)} ${f(-w)} ${f(2 * w)} 0z`;
  }
}
for (let i = 0; i < 90; i++) { const y = HZ + 6 + Math.pow(rand(), 1.6) * (H - HZ - 6), x = r(0, W), l = 8 + (y - HZ) * r(0.15, 0.5); rip += `M${f(x)} ${f(y)}h${f(l)}`; }
// the sun's glitter on the water, directly under the sun
let glit = "";
for (let i = 0; i < 90; i++) { const t = i / 90, y = HZ + 4 + Math.pow(t, 1.5) * 300, l = r(4, 14) + t * 36; glit += `M${f(SX + r(-1, 1) * (10 + t * 50) - l / 2)} ${f(y)}h${f(l * r(0.4, 1))}`; }

// a near bank with a rake left on it and a woven basket of salt
const near = [`<path d="M0 800V752C110 742 190 770 300 778C370 783 420 794 450 800Z" fill="#3f2235"/><path d="M0 752C110 742 190 770 300 778C370 783 420 794 450 800" stroke="#e99a80" stroke-width="3" fill="none"/>`];
let weave = "";
for (let i = 0; i < 7; i++) weave += `M${f(92 + i * 2)} ${f(712 + i * 8)}Q150 ${f(728 + i * 8)} ${f(208 - i * 2)} ${f(712 + i * 8)}`;
for (let i = 0; i <= 9; i++) weave += `M${f(92 + i * 12.9)} ${f(714 + Math.sin((i / 9) * Math.PI) * 9)}L${f(105 + i * 10)} ${f(764 + Math.sin((i / 9) * Math.PI) * 6)}`;
near.push(`<path d="M90 708L106 764Q150 780 194 764L210 708Z" fill="#6b3a3c"/><path d="${weave}" stroke="#c07864" stroke-width="2" fill="none"/><ellipse cx="150" cy="708" rx="60" ry="11" fill="#7a4440"/><path d="M95 708C120 690 135 662 152 660C172 664 182 692 205 708Q150 720 95 708Z" fill="#c9b2cc"/><path d="M152 660C172 664 182 692 205 708Q180 716 164 715C170 695 164 672 152 660Z" fill="#ffdcc0"/><path d="M90 708Q150 730 210 708" stroke="#e99a80" stroke-width="4" fill="none"/>`);

stand.sort((a, b) => b.Z - a.Z);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Salt at First Light</title>
<defs>
<linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${HZ}"><stop offset="0" stop-color="#4a5590"/><stop offset=".34" stop-color="#8a78ac"/><stop offset=".62" stop-color="#d88f9c"/><stop offset=".84" stop-color="#f7ae86"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff0c2" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd08c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb07a" stop-opacity="0"/></radialGradient>
<linearGradient id="water" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ}" x2="0" y2="${H}"><stop offset="0" stop-color="#5a3060" stop-opacity="0"/><stop offset="1" stop-color="#2c2455" stop-opacity=".5"/></linearGradient>
<linearGradient id="coneShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd2c4" stop-opacity=".55"/><stop offset=".5" stop-color="#b3a0c4" stop-opacity="0"/><stop offset="1" stop-color="#6c5a94" stop-opacity=".6"/></linearGradient>
<clipPath id="ground"><rect x="0" y="${HZ}" width="${W}" height="${H - HZ}"/></clipPath>
<filter id="wob" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.13" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.2  0 0 0 -1.5 0.9"/></filter>
</defs>
<g id="skyg">${sky.join("")}</g>
<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="#a4718f"/>
<g clip-path="url(#ground)"><g filter="url(#wob)">
<use href="#skyg" transform="matrix(1 0 0 -1 0 ${2 * HZ})"/>
<g transform="matrix(1 0 0 -1 0 ${2 * HZ})">${far.join("")}</g>
${reflect.join("\n")}
</g>
<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#water)"/>
<path d="${glit}" stroke="#fff0c0" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
<path d="${rip}" stroke="#ffd3c0" stroke-width="1" opacity=".32"/>
${dikes.join("")}
<path d="${clod}" fill="#5a3246"/><path d="${crust}" fill="#ffe3d6"/>
</g>
${far.join("")}
<path d="M0 ${HZ}H${W}" stroke="#7c4b66" stroke-width="3"/>
${stand.map((s) => s.art).join("\n")}
${near.join("")}
<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".2"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.55">thira-gallery · 198</text>
</svg>
`;
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "art.svg"), svg);
console.log("wrote art.svg");
