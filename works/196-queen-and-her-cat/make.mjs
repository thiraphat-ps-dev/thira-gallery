// 196 — The Queen and Her Cat
// The Queen of Hearts with her cat: an original court card. Only the upper half of the figure is
// drawn; the lower half is the same group turned 180 degrees, and a sash covers the join, so the
// card reads the same either way up. The brocades are line patterns, the backs a guilloche rosette.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19606;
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
<title>The Queen and Her Cat</title>`);

const CR = "#f8efdc", RD = "#c8202f", GD = "#e6a92c", NV = "#1c2a63", BK = "#17131f", SK = "#f6d3b8", PK = "#ee9c93";
const heart = (x, y, s) => `M${f(x)} ${f(y + s * 0.95)}C${f(x - s * 0.35)} ${f(y + s * 0.5)} ${f(x - s)} ${f(y + s * 0.15)} ${f(x - s)} ${f(y - s * 0.35)}C${f(x - s)} ${f(y - s * 0.95)} ${f(x - s * 0.2)} ${f(y - s)} ${f(x)} ${f(y - s * 0.4)}C${f(x + s * 0.2)} ${f(y - s)} ${f(x + s)} ${f(y - s * 0.95)} ${f(x + s)} ${f(y - s * 0.35)}C${f(x + s)} ${f(y + s * 0.15)} ${f(x + s * 0.35)} ${f(y + s * 0.5)} ${f(x)} ${f(y + s * 0.95)}Z`;
const C = (x, y, q) => `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 0 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-2 * q)} 0Z`;
const p = (d, fill, sw = 0, st = BK) => `<path d="${d}" fill="${fill}"${sw ? ` stroke="${st}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : ""}/>`;
const ln = (d, sw = 1.6, st = BK) => p(d, "none", sw, st);

push(`<defs>
<radialGradient id="tb" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#3565c9"/><stop offset=".6" stop-color="#2148a0"/><stop offset="1" stop-color="#122a68"/></radialGradient>
<pattern id="br" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><rect width="22" height="22" fill="${RD}"/><path d="M0 11L11 0L22 11L11 22Z" fill="none" stroke="${GD}" stroke-width="2"/><path d="M11 6L13 11L11 16L9 11ZM6 11L11 9.500L16 11L11 12.500Z" fill="${CR}"/><circle r="2.2" fill="${GD}"/><circle cx="22" r="2.2" fill="${GD}"/><circle cy="22" r="2.2" fill="${GD}"/><circle cx="22" cy="22" r="2.2" fill="${GD}"/></pattern>
<pattern id="bn" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect width="26" height="26" fill="${NV}"/><path d="M13 5C16 9 16 9 21 13C16 17 16 17 13 21C10 17 10 17 5 13C10 9 10 9 13 5Z" fill="${GD}"/><circle cx="13" cy="13" r="2.3" fill="${RD}"/><path d="M0 0L5 5M26 26L21 21M26 0L21 5M0 26L5 21" stroke="${CR}" stroke-width="1.4"/></pattern>
<pattern id="dt" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r=".9" fill="${GD}"/></pattern>
<pattern id="lat" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H16M0 0V16" stroke="${CR}" stroke-width="1.6"/><circle cx="8" cy="8" r="2.6" fill="${CR}"/></pattern>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .1  0 0 0 -3 1.5"/></filter>
<clipPath id="hf"><path d="M-182 46L182 -46V-306H-182Z"/></clipPath>
<path id="card" d="M-222 -350H222A22 22 0 0 1 244 -328V328A22 22 0 0 1 222 350H-222A22 22 0 0 1 -244 328V-328A22 22 0 0 1 -222 -350Z"/>
</defs>
<rect width="${W}" height="${H}" fill="url(#tb)"/>`);

// ---- card back ----
let ros = "";
for (let k = 0; k < 24; k++) { const a = (k * 15); ros += `<ellipse rx="92" ry="30" transform="rotate(${a})"/>`; }
let sm = ""; for (let k = 0; k < 12; k++) sm += `<ellipse rx="34" ry="11" transform="rotate(${k * 15})"/>`;
const back = `<use href="#card" fill="${CR}"/><rect x="-222" y="-328" width="444" height="656" rx="10" fill="${RD}"/><rect x="-222" y="-328" width="444" height="656" rx="10" fill="url(#lat)"/><rect x="-206" y="-312" width="412" height="624" rx="6" fill="none" stroke="${CR}" stroke-width="5"/>
<path d="M0 -190C70 -170 128 -100 128 0C128 100 70 170 0 190C-70 170 -128 100 -128 0C-128 -100 -70 -170 0 -190Z" fill="${RD}" stroke="${CR}" stroke-width="6"/><g fill="none" stroke="${CR}" stroke-width="1.5">${ros}<g transform="translate(0 -138)">${sm}</g><g transform="translate(0 138)">${sm}</g></g><circle r="26" fill="${RD}" stroke="${CR}" stroke-width="4"/>${p(heart(0, 1, 13), CR)}`;

const place = (x, y, a, inner, sx = 12, sy = 18) => `<g transform="translate(${x} ${y}) rotate(${a})"><use href="#card" fill="#050b24" opacity=".6" transform="rotate(${-a}) translate(${sx} ${sy}) rotate(${a})" filter="url(#sh)"/>${inner}</g>`;
push(`<defs><g id="back">${back}</g></defs>`);
push(place(196, 452, -23, `<use href="#back"/>`) + place(1016, 430, 27, `<use href="#back"/>`));

// ---- the figure, upper half ----
const q = [];
const a = (s) => q.push(s);
a(`<rect x="-182" y="-306" width="364" height="380" fill="${CR}"/><rect x="-182" y="-306" width="364" height="380" fill="url(#dt)"/>`);
// arch behind the head
a(p("M-96 40V-196A96 96 0 0 1 96 -196V40Z", GD, 2.4) + p("M-84 40V-196A84 84 0 0 1 84 -196V40Z", PK, 1.8));
{ let d = ""; for (let i = -12; i <= 12; i++) { const t = -Math.PI / 2 + i * 0.13; d += `M${f(Math.cos(t) * 58)} ${f(-196 + Math.sin(t) * 58)}L${f(Math.cos(t) * 81)} ${f(-196 + Math.sin(t) * 81)}`; } a(ln(d, 2.2, RD)); let b = ""; for (let i = -9; i <= 9; i++) { const t = -Math.PI / 2 + i * 0.172; b += C(Math.cos(t) * 90, -196 + Math.sin(t) * 90, 2.3); } a(p(b, BK)); }
// hair, falling behind the shoulders in rolled waves
for (const k of [1, -1]) {
  a(`<g transform="scale(${k} 1)">` + p("M0 -222C46 -226 64 -198 58 -172C54 -154 74 -146 72 -122C70 -106 84 -98 80 -80C76 -62 52 -62 44 -78C34 -70 18 -78 20 -100L10 -130Z", BK, 1.6)
    + ln("M28 -206C48 -198 48 -180 46 -166C44 -148 62 -140 60 -122C58 -106 72 -98 68 -84M36 -196C42 -180 34 -162 38 -146C42 -132 50 -126 48 -110C48 -96 58 -90 56 -78M50 -196C54 -186 52 -176 50 -168", 1.5, GD) + `</g>`);
}
// shoulders: red brocade on her right, navy on her left
a(p("M-30 -100C-88 -100 -150 -84 -200 -18V130H0V-90Z", "url(#br)", 2.4) + p("M30 -100C88 -100 150 -84 200 -18V130H0V-90Z", "url(#bn)", 2.4));
// folds and gold trim following the shoulder
a(p("M-54 -99C-82 -58 -92 -8 -92 60L-72 60C-72 -10 -62 -58 -36 -98Z", GD, 2) + p("M54 -99C82 -58 92 -8 92 60L72 60C72 -10 62 -58 36 -98Z", GD, 2));
{ let d = ""; for (let i = 0; i < 9; i++) { const t = i / 8, x = 44 + 40 * Math.pow(t, 0.62), y = -92 + t * 130; d += C(x, y, 3.4) + C(-x, y, 3.4); } a(p(d, RD, 1.2)); }
// bodice
a(p("M-36 -98C-60 -56 -70 -10 -72 60H72C70 -10 60 -56 36 -98Z", CR, 2.2));
{ let d = "", h = ""; for (let j = 0; j < 6; j++) { const y = -62 + j * 22, w = 22 + j * 5; d += `M${-w - 18} ${y - 6}Q${-w * 0.5} ${y + 12} 0 ${y + 8}Q${w * 0.5} ${y + 12} ${w + 18} ${y - 6}`; h += heart(0, y - 3, 6.5); } a(ln(d, 1.8, NV) + p("M-9 -92L9 -92L11 60H-11Z", NV, 1.8) + p(h, RD) + ln("M-9 -80V60M9 -80V60", 1, GD)); }
// neck and ruff
a(p("M-14 -140V-100Q0 -90 14 -100V-140Z", SK, 2));
{ let o = "M", l = "", n = 15; const R1 = [70, 33], c = -118; for (let i = 0; i <= n; i++) { const t = Math.PI * (1.06 - 1.12 * (i / n)), x = Math.cos(t) * R1[0], y = c + Math.sin(t) * R1[1] + 4; if (i) { const tm = Math.PI * (1.06 - 1.12 * ((i - 0.5) / n)); o += `Q${f(Math.cos(tm) * R1[0] * 1.17)} ${f(c + Math.sin(tm) * R1[1] * 1.3 + 4)} ${f(x)} ${f(y)}`; } else o += `${f(x)} ${f(y)}`; l += `M${f(Math.cos(t) * 17)} ${f(c + 2 + Math.sin(t) * 8)}L${f(x)} ${f(y)}`; } a(p(o + `L16 ${c - 2}Q0 ${c + 14} -16 ${c - 2}Z`, "#fffaf0", 2) + ln(l, 1.3)); }
a(p(C(0, -103, 6.5), GD, 1.8) + p(heart(0, -88, 8), RD, 1.6));
// face
a(p("M-35 -190C-37 -160 -29 -136 -12 -126Q0 -119 12 -126C29 -136 37 -160 35 -190C31 -216 -31 -216 -35 -190Z", SK, 2.2));
a(p("M0 -210C-20 -206 -34 -192 -36 -162C-48 -178 -46 -212 -14 -218H14C46 -212 48 -178 36 -162C34 -192 20 -206 0 -210Z", BK, 1.4) + ln("M-6 -211C-24 -206 -36 -194 -39 -178M6 -211C24 -206 36 -194 39 -178", 1.3, GD));
a(`<g fill="${RD}" opacity=".3"><circle cx="-20" cy="-154" r="7"/><circle cx="20" cy="-154" r="7"/></g>`);
for (const k of [-1, 1]) a(p(`M${k * 7} -170Q${k * 14} -180 ${k * 24} -171Q${k * 15} -164 ${k * 7} -170Z`, "#fff", 1.5) + p(C(k * 14.5, -171.5, 3.6), NV) + ln(`M${k * 6} -171Q${k * 14} -181 ${k * 26} -172`, 2.4) + ln(`M${k * 6} -184Q${k * 16} -192 ${k * 27} -184`, 2.2) + ln(`M${k * 9} -164Q${k * 15} -161 ${k * 21} -164`, 1));
a(ln("M-6 -182C-3 -174 -5 -164 -8 -156Q-4 -151 3 -154", 1.6) + p("M-10 -142Q-5 -147 0 -144Q5 -147 10 -142Q0 -132 -10 -142Z", RD, 1.2) + ln("M-10 -142Q0 -139 10 -142M-3 -130H3", 1.1));
a(p(C(-37, -154, 4.5) + C(37, -154, 4.5) + `M-37 -149L-41 -139H-33ZM37 -149L41 -139H33Z`, GD, 1.4));
// crown
a(p("M-52 -212L-68 -262L-40 -240L-30 -278L-13 -244L0 -288L13 -244L30 -278L40 -240L68 -262L52 -212Q0 -232 -52 -212Z", GD, 2.4) + ln("M-52 -222L-58 -246L-38 -230ZM-30 -232L-28 -258L-15 -236ZM30 -232L28 -258L15 -236ZM52 -222L58 -246L38 -230ZM-7 -238L0 -264L7 -238Z", 1.4, RD));
a(p("M-54 -206Q0 -228 54 -206L55 -219Q0 -241 -55 -219Z", RD, 2.2) + p([[-40, -217], [-20, -223], [0, -225], [20, -223], [40, -217]].map(([x, y]) => C(x, y, 3.6)).join(""), CR, 1.2) + p([[-68, -265], [-30, -281], [0, -291], [30, -281], [68, -265]].map(([x, y]) => C(x, y, 5)).join(""), CR, 2));

// her right hand, holding a carnation
a(ln("M-130 10C-128 -40 -132 -100 -134 -176", 6.5) + ln("M-130 10C-128 -40 -132 -100 -134 -176", 3.4, "#3f8a55"));
a(p("M-132 -118C-152 -120 -166 -136 -166 -158C-148 -154 -134 -140 -132 -118ZM-132 -104C-116 -108 -106 -122 -106 -140C-120 -136 -131 -124 -132 -104Z", "#3f8a55", 1.8) + ln("M-134 -120Q-148 -134 -160 -150M-130 -108Q-118 -120 -110 -134", 1, CR));
a(p("M-134 -172C-160 -176 -174 -196 -168 -214L-158 -206L-154 -222L-144 -210L-134 -228L-124 -210L-114 -222L-110 -206L-100 -214C-94 -196 -108 -176 -134 -172Z", RD, 2.2) + p("M-134 -174C-150 -180 -156 -194 -152 -204L-143 -196L-134 -210L-125 -196L-116 -204C-112 -194 -118 -180 -134 -174Z", PK, 1.6) + ln("M-134 -178V-198M-142 -182L-146 -194M-126 -182L-122 -194", 1.4) + p("M-146 -177Q-134 -186 -122 -177L-128 -160H-140Z", "#3f8a55", 1.8));
// sleeve, lace cuff, then the fist round the stem
a(p("M-200 92C-190 40 -178 0 -156 -30L-108 -12C-108 30 -112 60 -104 96Z", RD, 2.4) + ln("M-150 -22C-164 10 -170 40 -172 80M-128 -14C-134 20 -140 50 -138 84", 1.8, BK) + p("M-162 -30Q-134 -52 -104 -30L-100 -14Q-134 -34 -168 -14Z", "#fffaf0", 2) + ln("M-158 -31L-162 -17M-148 -37L-151 -22M-137 -41V-26M-125 -40L-123 -25M-113 -35L-109 -20", 1.2) + p("M-168 -14Q-134 -34 -100 -14L-102 -4Q-134 -24 -168 -4Z", GD, 1.8));
a(p("M-154 -36C-160 -54 -156 -74 -146 -80C-138 -84 -126 -84 -118 -80C-110 -78 -108 -70 -113 -66C-107 -63 -107 -55 -113 -53C-108 -49 -110 -42 -117 -41C-116 -36 -118 -34 -120 -32Q-138 -44 -154 -36Z", SK, 2) + ln("M-113 -66C-121 -64 -130 -66 -135 -68M-113 -53C-121 -51 -130 -53 -135 -55M-117 -41C-124 -40 -131 -42 -135 -44M-146 -80C-148 -72 -144 -64 -134 -62", 1.5) + p(C(-117, -60, 3), GD, 1.2));

// the cat, sitting along her left arm
a(p("M150 34C176 20 184 -20 166 -40C158 -50 146 -44 150 -34C160 -18 150 4 134 14Z", BK, 1.6, CR));
a(p("M84 40C76 0 80 -34 96 -52H138C156 -30 162 10 150 44Z", BK, 1.6, CR));
a(p("M86 -58C80 -74 80 -92 84 -112L100 -98C108 -102 122 -102 130 -98L146 -112C150 -92 150 -74 144 -58C134 -42 96 -42 86 -58Z", BK, 1.6, CR));
a(p("M88 -103L97 -95L89 -88ZM142 -103L133 -95L141 -88Z", PK) + p("M94 -74Q102 -84 110 -74Q102 -68 94 -74ZM120 -74Q128 -84 136 -74Q128 -68 120 -74Z", GD) + p("M101 -79h2v9h-2ZM127 -79h2v9h-2Z", BK) + p("M111 -65H119L115 -60Z", PK) + ln("M115 -60V-56M115 -56Q110 -52 106 -55M115 -56Q120 -52 124 -55M92 -62L74 -66M92 -58L75 -56M138 -62L156 -66M138 -58L155 -56", 1.3, CR));
a(p("M92 -48Q115 -34 138 -48L140 -40Q115 -26 90 -40Z", RD, 1.4) + p(C(115, -29, 5), GD, 1.4) + ln("M104 -12C102 4 104 16 106 26M124 -12C128 4 126 16 124 26", 1.4, CR));
// her left sleeve and hand under it
a(p("M200 86C196 40 186 20 160 8C130 6 100 14 74 22L78 50C100 60 130 70 160 96Z", NV, 2.4) + ln("M184 40C160 24 130 26 100 34M176 62C156 46 130 42 104 44", 1.6, GD) + p("M84 14L70 18L74 54L90 56Q80 34 84 14Z", "#fffaf0", 2) + ln("M80 22L72 24M80 32L73 33M81 42L74 44", 1.2) + p("M96 12L84 14Q80 34 90 56L102 54Q92 34 96 12Z", GD, 1.8));
a(p("M72 20C58 14 46 14 38 20C34 24 38 29 44 28C36 30 34 37 41 39C37 42 40 48 47 47C46 52 52 54 58 52C64 52 70 52 74 50Z", SK, 2) + ln("M44 28C50 27 56 28 60 30M41 39C48 37 54 38 58 40M47 47C52 45 56 46 59 47", 1.5));
push(`<defs><g id="half" clip-path="url(#hf)">${q.join("\n")}</g></defs>`);

// ---- the face-up card ----
const L = Math.atan2(-92, 364) * 180 / Math.PI;
let sash = "";
for (let i = -8; i <= 8; i++) sash += heart(i * 25, 0, 7.5);
let tri = ""; for (let i = -16; i <= 16; i++) tri += `M${i * 13 - 6} -15l6 6l6 -6ZM${i * 13 - 6} 15l6 -6l6 6Z`;
const idx = `<g><path d="M-215 -318C-229 -318 -231 -308 -231 -295C-231 -282 -229 -272 -215 -272C-201 -272 -199 -282 -199 -295C-199 -308 -201 -318 -215 -318Z" fill="none" stroke="${RD}" stroke-width="7.5"/><path d="M-213 -284L-199 -266" stroke="${RD}" stroke-width="7.5" stroke-linecap="round"/>${p(heart(-214, -238, 15), RD)}</g>`;
const corner = p("M-182 -306H-146C-146 -286 -162 -270 -182 -270Z", GD, 1.8) + ln("M-182 -306L-155 -279M-182 -306L-148 -290M-182 -306L-166 -272", 1.4) + p("M182 -306H146C146 -286 162 -270 182 -270Z", GD, 1.8) + ln("M182 -306L155 -279M182 -306L148 -290M182 -306L166 -272", 1.4);
const top = `${corner}${p(heart(142, -236, 21), RD, 0)}`;
push(place(602, 400, 6, `<use href="#card" fill="${CR}"/><use href="#half"/><use href="#half" transform="rotate(180)"/>
<clipPath id="fr"><rect x="-182" y="-306" width="364" height="612"/></clipPath>
<g clip-path="url(#fr)"><g transform="rotate(${f(L)})"><rect x="-230" y="-17" width="460" height="34" fill="${GD}" stroke="${BK}" stroke-width="2.4"/>${p(tri, RD)}<rect x="-230" y="-10.5" width="460" height="21" fill="${CR}" stroke="${BK}" stroke-width="1.4"/>${p(sash, RD)}</g></g>
${top}<g transform="rotate(180)">${top}</g>
<rect x="-182" y="-306" width="364" height="612" fill="none" stroke="${NV}" stroke-width="3"/><rect x="-188" y="-312" width="376" height="624" fill="none" stroke="${NV}" stroke-width="1.2"/>${idx}<g transform="rotate(180)">${idx}</g>`, 10, 20));
push(`<rect width="${W}" height="${H}" filter="url(#gr)" opacity=".16"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 196</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
