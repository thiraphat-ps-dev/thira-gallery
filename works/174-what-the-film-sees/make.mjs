// 174 — What the Film Sees
// Section through a single-lens reflex camera at six pixels to the millimetre. Two bundles of light are
// traced from a flower: through the glass, off the 45 degree mirror, twice round the prism, to the eye.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 17404;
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

const INK = "#1b2a35", CUT = "#e2502c", PAPER = "#e4eae6", DARK = "#12202a", AMB = "#ffb629", BLU = "#46c3e8";
const out = [], push = (s) => out.push(s);
const M = (pts) => "M" + pts.map((p) => p.map(f).join(" ")).join("L");

// ---- Optical layout. Film to mirror centre = mirror centre to focusing screen, or nothing would be in focus.
const AX = 440, FILM = 924, MX = 792, ARM = FILM - MX, SCR = AX - ARM; // SCR: screen height
const fold = ([x, y]) => [MX + AX - y, MX + AX - x];                   // reflection in the 45 degree mirror line
const PB = SCR - 12, PS = 156, PL = 714, PR = PL + PS, T = Math.tan(Math.PI / 8);
// pentaprism: right angle at the lower rear corner, the two silvered faces lean 22.5 degrees
const prism = [[PL, PB], [PR, PB], [PR, PB - PS], [702, PB - PS - T * (PR - 702)], [650.5, PB - PS + 2], [PL, PB]];

const defs = `
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8f4fb"/><stop offset=".5" stop-color="#8fcfe2"/><stop offset="1" stop-color="#c9eef7"/></linearGradient>
<linearGradient id="pris" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9e4ee"/><stop offset="1" stop-color="#5f9fb4"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7c86"/><stop offset=".25" stop-color="#b5c2c7"/><stop offset=".6" stop-color="#7a8b94"/><stop offset="1" stop-color="#3e4d57"/></linearGradient>
<linearGradient id="inside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f323e"/><stop offset=".5" stop-color="${DARK}"/><stop offset="1" stop-color="#1c2d38"/></linearGradient>
<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="${CUT}"/><path d="M0 0H7" stroke="#8f2410" stroke-width="1.8"/></pattern>
<pattern id="hatch2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="6" height="6" fill="#f0a03c"/><path d="M0 0H6" stroke="#9a4d12" stroke-width="1.5"/></pattern>
<pattern id="mm" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 0H60M0 0V60" stroke="#9fb5b3" stroke-width=".7" opacity=".6"/><path d="M12 0V60M24 0V60M36 0V60M48 0V60M0 12H60M0 24H60M0 36H60M0 48H60" stroke="#9fb5b3" stroke-width=".4" opacity=".38"/></pattern>
<filter id="glow" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>`;

push(`<rect width="${W}" height="${H}" fill="${PAPER}"/><rect width="${W}" height="${H}" fill="url(#mm)"/>`);

// ---- The subject: a sunflower with a blue butterfly on its top petal
const FX = 112;
function flower() {
  let s = `<path d="M0 40C6 130 -8 210 4 330L5 372" stroke="#3f7d4c" stroke-width="9" fill="none"/><path d="M1 190C-34 150 -72 158 -92 186C-64 214 -26 214 1 196z" fill="#4f9459"/><path d="M1 196C-30 186 -60 182 -92 186" stroke="#2f6340" stroke-width="2" fill="none"/><path d="M0 250C30 204 66 206 84 226C68 262 30 270 1 258z" fill="#3f7d4c"/><path d="M1 257C28 240 56 230 84 226" stroke="#28573a" stroke-width="2" fill="none"/>`;
  for (const [n, len, w, c, o] of [[17, 77, 13, "#e08a14", 0.1], [17, 72, 12, "#ffc02e", 0.285]])
    for (let i = 0; i < n; i++) s += `<path d="M0 -24C${-w} -40 ${f(-w * 0.8)} ${-len + 16} 0 ${-len}C${f(w * 0.8)} ${-len + 16} ${w} -40 0 -24z" fill="${c}" transform="rotate(${f(((i + o * 1.6) / n) * 360 + r(-3, 3))})"/>`;
  s += `<circle r="32" fill="#4a2412"/>`;
  for (let i = 1; i < 105; i++) { const a = i * 2.39996, q = 2.95 * Math.sqrt(i); s += `<circle cx="${f(q * Math.cos(a))}" cy="${f(q * Math.sin(a))}" r="${f(1 + i / 105)}" fill="${i < 34 ? "#8a5a22" : "#c98a2c"}"/>`; }
  return s;
}
const fly = `<g transform="translate(2 -96)"><path d="M0 0C-10 -34 -48 -42 -50 -20C-51 -4 -26 6 0 4C-26 8 -36 24 -24 30C-12 34 -2 18 0 6z" fill="#2f9fd0"/><path d="M0 0C10 -34 48 -42 50 -20C51 -4 26 6 0 4C26 8 36 24 24 30C12 34 2 18 0 6z" fill="${BLU}"/><path d="M-50 -20C-48 -42 -10 -34 0 0M50 -20C48 -42 10 -34 0 0" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="-36" cy="-20" r="4" fill="#fff"/><circle cx="36" cy="-20" r="4" fill="#fff"/><path d="M0 -10V22" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M0 -10q-4 -14 -12 -18M0 -10q4 -14 12 -18" stroke="${INK}" stroke-width="1.6" fill="none"/></g>`;
push(`<g id="subj" transform="translate(${FX} ${AX})">${flower()}${fly}</g>`);

// ---- Camera: far wall, seen in the opened body
const outer = `M664 604V300C664 262 640 250 628 206C614 156 618 118 642 86C660 60 684 44 716 44H842C880 44 900 66 908 104L916 128H944V150H962Q976 150 976 166V636Q976 654 958 654H684Q664 654 664 634z`;
const inner = `M690 570V300C690 262 664 246 648 200C636 158 640 128 660 100C674 78 694 64 720 64H836C866 64 878 80 886 112L892 148H914V268H948V630H694z`;
push(`<path d="${outer}" transform="translate(9 12)" fill="#51646a" opacity=".35"/><path d="${inner}" fill="url(#inside)"/>`);
// lens tube interior
push(`<path d="M322 344H640V316H700V564H640V536H322z" fill="url(#inside)"/>`);

// ---- Light
const bundle = (up, lo, col, op = 0.5) => push(`<path d="${M(up.concat([...lo].reverse()))}z" fill="${col}" opacity="${op}"/><path d="${M(up)}M${M(lo).slice(1)}" fill="none" stroke="${col}" stroke-width="1.6"/>`);
const mirrorHit = (a, b) => { const k = MX + AX, t = (k - a[0] - a[1]) / (b[0] - a[0] + b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
// heights of the bundle's two edge rays at each surface plane: [x, centre height, half width]
const stations = (y0, c, img) => {
  const st = [[332, 60], [374, 55], [392, 52], [441, 34], [481, 27], [521, 31], [566, 39], [606, 42]];
  const cen = c;
  return [1, -1].map((s) => [[FX + 14, AX + y0], ...st.map(([x, h], i) => [x, AX + cen[i] - s * h * (c[0] ? 0.62 : 1)]), [FILM, AX + img]]);
};
const onAx = stations(0, [0, 0, 0, 0, 0, 0, 0, 0], 0);
const offAx = stations(-96, [-34, -26, -21, -9, 0, 8, 17, 24], 62);

// ray through the prism: reflect in the roof, then in the front face
function prismTrace(p, ang) {
  let d = [Math.sin(ang), -Math.cos(ang)];
  const hit = (q, v, a, n) => { const t = ((a[0] - q[0]) * n[0] + (a[1] - q[1]) * n[1]) / (v[0] * n[0] + v[1] * n[1]); return [q[0] + v[0] * t, q[1] + v[1] * t]; };
  const refl = (v, n) => { const k = 2 * (v[0] * n[0] + v[1] * n[1]); return [v[0] - k * n[0], v[1] - k * n[1]]; };
  const c = Math.cos(Math.PI / 8), s = Math.sin(Math.PI / 8);
  const nr = [-s, c], nf = [c, -s]; // roof rises towards the front; front face leans out as it rises
  const a = hit(p, d, [PR, PB - PS], nr); d = refl(d, nr);
  const b = hit(a, d, [PL, PB], nf); d = refl(d, nf);
  const e = hit(b, d, [918, 0], [1, 0]);
  return [p, a, b, e];
}
const aim = (p, y) => { let a = -0.5, b = 0.5; const g = (t) => prismTrace(p, t)[3][1] - y, s = Math.sign(g(a)); for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.sign(g(m)) === s) a = m; else b = m; } return prismTrace(p, a); };
const EY = PB - PS / 2, EYE = 1046; // eyepiece axis
const views = [[onAx, AMB, 0, 17], [offAx, BLU, 62, 12]].map(([b, col, img, hw]) => {
  const scr = fold([FILM, AX + img]);
  const c = img ? 11 : 0;
  const tr = [1, -1].map((s) => aim(scr, EY + c + s * hw));
  return { b, col, scr, tr, c, hw };
});
// glow underlay
push(`<g filter="url(#glow)" opacity=".55">${views.map((v) => { const [u, l] = v.b; const uu = u.slice(0, -1), ll = l.slice(0, -1); return `<path d="${M([...uu.slice(1), mirrorHit(u.at(-2), u.at(-1)), v.scr, mirrorHit(l.at(-2), l.at(-1)), ...ll.slice(1).reverse()])}z" fill="${v.col}"/>`; }).join("")}</g>`);

// prism glass
push(`<path d="${M(prism)}z" fill="url(#pris)" opacity=".62"/>`);
for (const v of views) {
  const [u, l] = v.b, mu = mirrorHit(u.at(-2), u.at(-1)), ml = mirrorHit(l.at(-2), l.at(-1));
  bundle([...u.slice(0, -1), mu, v.scr], [...l.slice(0, -1), ml, v.scr], v.col, 0.5);
  // ghost path straight on to the film, for when the mirror is up
  push(`<path d="${M([mu, u.at(-1), ml])}" fill="${v.col}" fill-opacity=".13" stroke="${v.col}" stroke-width="1.4" stroke-dasharray="6 5"/>`);
  bundle([...v.tr[0], [EYE, EY - (v.c ? 5 : -7)]], [...v.tr[1], [EYE, EY - (v.c ? 12 : 7)]], v.col, 0.5);
}
push(`<path d="${M(prism)}z" fill="none" stroke="#dff5fa" stroke-width="2"/><path d="${M([prism[2], prism[3]])}" stroke="#f4fbfd" stroke-width="6"/><path d="${M([prism[4], prism[5]])}" stroke="#f4fbfd" stroke-width="6"/>`);
// screen, with its fresnel teeth, and the mirror with its raised ghost
{
  let t = `M716 ${SCR}`; for (let i = 0; i < 24; i++) t += `l3 4l3.2 -4`;
  push(`<rect x="710" y="${SCR - 7}" width="164" height="7" fill="#eafaff"/><path d="${t}z" fill="#bfe6f0"/><path d="M704 ${SCR - 10}h8v18h-8zM872 ${SCR - 10}h8v18h-8z" fill="#7a8b94"/>`);
  const a = [712, 520], b = [872, 360];
  push(`<path d="M${b[0]} ${b[1]}m0 -4H${b[0] - 226}v8H${b[0]}" fill="none" stroke="#a9c4cc" stroke-width="1.5" stroke-dasharray="5 4" transform="translate(0 -38)"/><path d="M${a[0] + 4} ${a[1] - 24}A226 226 0 0 1 700 340" fill="none" stroke="#a9c4cc" stroke-width="1.5" stroke-dasharray="5 4"/><path d="M700 330l-5 13l11 -2z" fill="#a9c4cc"/>`);
  push(`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}l9 9L${a[0] + 9} ${a[1] + 9}z" fill="#53656f"/><path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#fff" stroke-width="4.5"/><circle cx="${b[0] + 9}" cy="${b[1] - 1}" r="7" fill="url(#metal)" stroke="${INK}"/>`);
}

// ---- Lens glass: a six element double Gauss. Bulge is positive when the face swells outwards.
function elem(xl, sl, xr, sr, h) {
  const arc = (x0, y0, x1, y1, sag, out1) => { if (!sag) return `L${x1} ${y1}`; const s = Math.abs(sag), R = (h * h + s * s) / (2 * s); return `A${f(R)} ${f(R)} 0 0 ${(sag > 0) === out1 ? 1 : 0} ${f(x1)} ${y1}`; };
  const L = xl + sl, Rr = xr - sr; // edge x of each face
  return `M${f(L)} ${AX + h}${arc(L, 0, f(L), AX - h, sl, true)}L${f(Rr)} ${AX - h}${arc(Rr, 0, f(Rr), AX + h, sr, true)}z`;
}
const E = [elem(332, 17, 374, 1, 74), elem(384, 17, 424, -2, 64), elem(422, 2, 441, -17, 64), elem(521, -17, 540, 1, 52), elem(540, -1, 573, 12, 52), elem(579, 4, 607, 12, 56)];
push(E.map((d) => `<path d="${d}" fill="url(#glass)" fill-opacity=".5" stroke="#eafaff" stroke-width="2"/>`).join(""));
// iris blades
push([1, -1].map((s) => `<path d="M476 ${AX + s * 72}L478 ${AX + s * 31}L484 ${AX + s * 29}L485 ${AX + s * 72}z" fill="#93a5ad" stroke="#dbe6e9" stroke-width="1"/>`).join(""));

// ---- Cut metal. Lens parts are drawn once above the axis and mirrored below it.
{
  const up = `<path d="M300 ${AX - 122}H470V${AX - 104}H346V${AX - 76}H378V${AX - 66}H346V${AX - 58}L330 ${AX - 76}L318 ${AX - 96}H300z" fill="url(#hatch)"/>
<path d="M350 ${AX - 102}H640V${AX - 90}H452V${AX - 64}H442V${AX - 76}H380V${AX - 90}H350z" fill="url(#hatch2)"/>
<path d="M510 ${AX - 88}H640V${AX - 72}H612V${AX - 56}H600V${AX - 62}H586V${AX - 52}H512z" fill="url(#hatch)"/>
<path d="M474 ${AX - 126}H556V${AX - 104}H474z" fill="url(#hatch)"/><path d="M560 ${AX - 122}H646V${AX - 104}H560z" fill="url(#hatch2)"/>
<path d="M640 ${AX - 132}H664V${AX - 78}H650V${AX - 104}H640z" fill="url(#hatch)"/>`;
  // knurling that shows past the cut edge
  const grip = (x0, x1, y, st) => { let d = ""; for (let x = x0; x < x1; x += st) d += `M${x} ${y}v-7h${f(st * 0.55)}v7z`; return `<path d="${d}" fill="${INK}"/>`; };
  const half = up + grip(312, 462, AX - 122, 7) + grip(480, 552, AX - 126, 9) + grip(566, 640, AX - 122, 12);
  push(`<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round">${half}</g><g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" transform="matrix(1 0 0 -1 0 ${2 * AX})">${half}</g>`);
}
// Body casting
push(`<path d="${outer}${inner}M646 322H700V558H646z" fill="url(#hatch)" fill-rule="evenodd" stroke="${INK}" stroke-width="2" stroke-linejoin="round" clip-path="url(#nolens)"/>`);
// shutter curtains, film, pressure plate, back
push(`<rect x="906" y="330" width="8" height="222" fill="#7a8b94"/><rect x="906" y="368" width="8" height="144" fill="${INK}" stroke="#7a8b94" stroke-width="1"/>
<path d="M914 336h8v30h-8zM914 514h8v30h-8z" fill="url(#hatch2)" stroke="${INK}"/>
<rect x="${FILM - 1}" y="335" width="5" height="210" fill="#c98a4b"/><path d="M${FILM - 0.5} 368V512" stroke="#ffe9b8" stroke-width="2.4"/>
<rect x="930" y="342" width="7" height="196" fill="url(#metal)" stroke="${INK}"/><path d="M938 390q10 6 0 14q10 6 0 14M938 456q10 6 0 14q10 6 0 14" fill="none" stroke="#dbe6e9" stroke-width="2"/>`);
// image points
push(views.map((v) => `<circle cx="${f(v.scr[0])}" cy="${f(v.scr[1])}" r="5" fill="#fff" stroke="${v.col}" stroke-width="2.4"/>`).join("") + `<circle cx="${FILM}" cy="${AX}" r="5" fill="#fff" stroke="${AMB}" stroke-width="2.4"/><circle cx="${FILM}" cy="${AX + 62}" r="5" fill="#fff" stroke="${BLU}" stroke-width="2.4"/>`);
// lower bay: mirror spring, gears, battery, tripod bush
{
  const gear = (x, y, R, n, c) => { let d = ""; for (let i = 0; i < n * 4; i++) { const a = ((i + 0.5) / (n * 4)) * Math.PI * 2, q = R + (i % 4 < 2 ? 3 : -3); d += (d ? "L" : "M") + `${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`; } return `<path d="${d}z" fill="${c}" stroke="${INK}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${f(R * 0.55)}" fill="none" stroke="${INK}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>`; };
  push(gear(884, 598, 24, 18, "#d7a13a") + gear(845.5, 584, 17, 13, "#b5c2c7") + gear(815, 603, 19, 14, "#d7a13a"));
  push(`<rect x="716" y="584" width="66" height="34" rx="3" fill="#b5c2c7" stroke="${INK}" stroke-width="1.5"/><rect x="716" y="584" width="18" height="34" rx="3" fill="#d7a13a" stroke="${INK}" stroke-width="1.5"/><path d="M752 594v14M745 601h14" stroke="${INK}" stroke-width="2"/>`);
  push(`<path d="M690 566H948V574H690z" fill="url(#hatch2)" stroke="${INK}" stroke-width="1.4"/><path d="M790 628h34v26h-34z" fill="url(#metal)" stroke="${INK}" stroke-width="1.5"/><path d="M797 632h20M797 638h20M797 644h20M797 650h20" stroke="${INK}" stroke-width="1.4"/>`);
  push(`<path d="M744 44V34H734V28H826V34H816V44z" fill="url(#hatch)" stroke="${INK}" stroke-width="1.6"/>`);
}
// eyepiece lens and cup
{
  const y0 = EY - 46, y1 = EY + 46;
  push(`<path d="M916 ${y0}A110 110 0 0 0 916 ${y1}H922A110 110 0 0 0 922 ${y0}z" fill="url(#glass)" fill-opacity=".6" stroke="#eafaff" stroke-width="2"/>
<path d="M914 128H960V${y0 - 2}H914zM914 ${y1 + 2}H976V${y1 + 20}H914z" fill="url(#hatch)" stroke="${INK}" stroke-width="1.6"/><path d="M960 124H982Q994 126 994 140V${y0 + 14}H980V${y0}H960zM976 ${y1 + 22}H982Q994 ${y1 + 20} 994 ${y1 + 6}V${y1 - 14}H980V${y1}H962V${y1 + 4}H976z" fill="${INK}"/>`);
}
// the eye, in profile
push(`<g transform="translate(${EYE + 38} ${EY})"><circle r="37" fill="#fbf7f0" stroke="${INK}" stroke-width="2"/><path d="M-31 -20Q-54 0 -31 20" fill="#cfeaf2" stroke="${INK}" stroke-width="2"/><path d="M-31 -20Q-24 0 -31 20L-27 6V-6z" fill="#2f7d74" stroke="${INK}" stroke-width="1.4"/><path d="M-27 -13Q-15 0 -27 13Q-33 0 -27 -13z" fill="#e8f6fa" stroke="${INK}" stroke-width="1.4"/><path d="M-26 -5L30 6L35 0L30 -4L-26 5z" fill="${AMB}" opacity=".5"/><path d="M34 -13L56 -9V9L34 13Q39 0 34 -13z" fill="#e9c49a" stroke="${INK}" stroke-width="1.8"/>
<path d="M18 -50C-10 -56 -40 -44 -47 -19C-49 -14 -43 -13 -40 -17C-30 -36 -8 -43 18 -38z" fill="#e9b48c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M18 50C-10 56 -36 46 -43 22C-44 17 -39 16 -36 20C-28 36 -8 43 18 38z" fill="#e9b48c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-46 -19C-54 -20 -62 -26 -66 -35M-43 -27C-51 -29 -58 -36 -61 -45M-38 -35C-45 -39 -50 -46 -51 -54M-42 23q-9 2 -14 9M-37 32q-7 3 -11 10" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M12 -70C-14 -78 -38 -72 -52 -60C-36 -66 -14 -66 12 -58z" fill="${INK}"/></g>`);

// ---- Two small frames: upside down on film, right way up in the finder
{
  const box = (x, y, t, inner) => `<g transform="translate(${x} ${y})"><rect x="5" y="7" width="150" height="100" fill="#51646a" opacity=".35"/><rect width="150" height="100" fill="#f8fbf6" stroke="${INK}" stroke-width="2"/><svg width="150" height="100" viewBox="0 0 150 100">${inner}</svg><text x="75" y="121" text-anchor="middle" class="l" font-size="15">${t}</text></g>`;
  push(`<defs><g id="mini"><use href="#subj" transform="translate(${-FX} ${-AX})"/></g></defs>`);
  push(box(1022, 352, "in the finder", `<rect width="150" height="100" fill="#cfe5e4"/><use href="#mini" transform="translate(75 54) scale(.36)"/>`));
  push(box(1022, 512, "on the film", `<rect width="150" height="100" fill="#f3d9a6"/><use href="#mini" transform="translate(75 46) scale(.36) rotate(180)"/>`));
}

// ---- Dimensions and labels
const lab = (x, y, tx, ty, s, anchor = "start") => { const e = anchor === "start" ? tx - 6 : anchor === "end" ? tx + 6 : tx; const d = `M${x} ${y}L${e} ${anchor === "middle" ? ty + (ty > y ? -15 : 5) : ty - 5}`; push(`<path d="${d}" stroke="${PAPER}" stroke-width="3.4"/><path d="${d}" stroke="${INK}" stroke-width="1.3"/><circle cx="${x}" cy="${y}" r="3.4" fill="${INK}" stroke="${PAPER}" stroke-width="1.4"/><text x="${tx}" y="${ty}" text-anchor="${anchor}" class="l" font-size="16">${s}</text>`); };
lab(352, 372, 352, 262, "front element", "middle"); lab(481, 372, 481, 232, "iris", "middle"); lab(593, 392, 593, 262, "rear group", "middle");
lab(660, 170, 556, 128, "roof prism", "end"); lab(722, 303, 556, 184, "focusing screen", "end");
lab(741, 499, 741, 706, "mirror", "middle"); lab(910, 500, 890, 706, "shutter", "middle"); lab(927, 530, 990, 706, "film", "middle");
push(`<g stroke="${INK}" stroke-width="1.2" fill="none"><path d="M648 666V734M${FILM} 666V734M648 728H${FILM}"/></g><path d="M648 728l10 -4v8zM${FILM} 728l-10 -4v8z" fill="${INK}"/><rect x="742" y="718" width="88" height="20" fill="${PAPER}"/><text x="786" y="734" text-anchor="middle" class="l" font-size="16">46 mm</text>`);
push(`<text x="236" y="690" class="h" font-size="34">What the film sees</text><text x="237" y="716" class="l" font-size="16">Single-lens reflex, section on the optical axis</text><text x="237" y="738" class="l" font-size="16">Solid: mirror down. Dashed: the moment of exposure</text>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${INK}" opacity="0.45">thira-gallery · 174</text>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>What the Film Sees</title>
<style>.l{font-family:Georgia,serif;font-style:italic;fill:${INK}}.h{font-family:Georgia,serif;fill:${INK}}</style>
<defs>${defs}
<clipPath id="nolens"><path d="M0 0H1200V${AX - 118}H0zM0 ${AX + 118}H1200V800H0zM940 0H1200V800H940z"/></clipPath></defs>
${out.join("\n")}
</svg>`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), svg);
console.log("wrote art.svg");
