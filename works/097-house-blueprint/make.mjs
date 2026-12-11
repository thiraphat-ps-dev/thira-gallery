// 097 — House for a Slow Afternoon (blueprint)
// An architectural blueprint of an imaginary single-storey house: ground-floor plan with walls,
// door swings, windows and furniture, a south elevation, dimension strings and a title block. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9707;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const rr = (a, b) => a + rand() * (b - a);
const W = 1200, H = 800, BG = "#1d4f8c", LN = "#eaf2ff";
const U = 20, OX = 90, OY = 150; // 1 unit = 20 px = 0.4 m at 1:100 → we call it 400 mm
const X = (u) => OX + u * U, Y = (v) => OY + v * U;
const MONO = `font-family="ui-monospace, Menlo, Consolas, monospace"`;

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>House for a Slow Afternoon</title>
<defs>
<pattern id="g1" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.09"/></pattern>
<pattern id="g5" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.14"/></pattern>
<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="${LN}" stroke-width="1"/></pattern>
<radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#001030" stop-opacity="0.45"/></radialGradient>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.25 -0.05"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${BG}"/><rect width="${W}" height="${H}" fill="url(#g1)"/><rect width="${W}" height="${H}" fill="url(#g5)"/>
<rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="${LN}" stroke-width="2"/><rect x="30" y="30" width="${W - 60}" height="${H - 60}" fill="none" stroke="${LN}" stroke-width="0.6"/>
<g stroke="${LN}" fill="none" stroke-linecap="square">`);

// ---- plan walls: outer 30×22 units, interior walls as segments [x1,y1,x2,y2]
const OW = 30, OH = 22;
out.push(`<rect x="${X(0)}" y="${Y(0)}" width="${OW * U}" height="${OH * U}" fill="url(#hatch)" stroke="none" opacity="0"/>`);
// thick outer wall: hatched band
out.push(`<path d="M${X(0) - 8} ${Y(0) - 8}h${OW * U + 16}v${OH * U + 16}h${-(OW * U + 16)}Z M${X(0)} ${Y(0)}v${OH * U}h${OW * U}v${-OH * U}Z" fill="url(#hatch)" fill-rule="evenodd" stroke-width="1.6"/>`);
const inner = [[14, 0, 14, 12], [24, 0, 24, 22], [0, 12, 24, 12], [11, 12, 11, 22], [11, 17, 16, 17], [16, 12, 16, 22]];
for (const [a, b, c, d] of inner) {
  const horiz = b === d;
  out.push(horiz ? `<rect x="${X(a)}" y="${Y(b) - 3}" width="${(c - a) * U}" height="6" fill="url(#hatch)" stroke-width="1.2"/>` : `<rect x="${X(a) - 3}" y="${Y(b)}" width="6" height="${(d - b) * U}" fill="url(#hatch)" stroke-width="1.2"/>`);
}
// openings: knock out wall with background, then draw door leaf and swing
function door(x, y, len, dir, hinge, swing) {
  // dir: 'h' wall horizontal, 'v' vertical. hinge at (x,y) in px. swing: +1/-1 side.
  const t = 10;
  let s = dir === "h" ? `<rect x="${x}" y="${y - t}" width="${len}" height="${2 * t}" fill="${BG}" stroke="none"/>` : `<rect x="${x - t}" y="${y}" width="${2 * t}" height="${len}" fill="${BG}" stroke="none"/>`;
  if (hinge === "start") {
    if (dir === "h") s += `<path d="M${x} ${y}v${swing * len}" stroke-width="2"/><path d="M${x + len} ${y}A${len} ${len} 0 0 ${swing > 0 ? 1 : 0} ${x} ${y + swing * len}" stroke-width="0.8" stroke-dasharray="3 3"/>`;
    else s += `<path d="M${x} ${y}h${swing * len}" stroke-width="2"/><path d="M${x} ${y + len}A${len} ${len} 0 0 ${swing > 0 ? 0 : 1} ${x + swing * len} ${y}" stroke-width="0.8" stroke-dasharray="3 3"/>`;
  }
  return s;
}
function windowH(x, y, len) { return `<rect x="${x}" y="${y - 9}" width="${len}" height="18" fill="${BG}" stroke="none"/><path d="M${x} ${y - 8}h${len}M${x} ${y}h${len}M${x} ${y + 8}h${len}M${x} ${y - 8}v16M${x + len} ${y - 8}v16" stroke-width="1"/>`; }
function windowV(x, y, len) { return `<rect x="${x - 9}" y="${y}" width="18" height="${len}" fill="${BG}" stroke="none"/><path d="M${x - 8} ${y}v${len}M${x} ${y}v${len}M${x + 8} ${y}v${len}M${x - 8} ${y}h16M${x - 8} ${y + len}h16" stroke-width="1"/>`; }
out.push(windowH(X(2), Y(0) - 4, 160), windowH(X(16), Y(0) - 4, 100), windowH(X(25), Y(0) - 4, 80), windowV(X(0) - 4, Y(3), 120), windowV(X(0) - 4, Y(14), 100), windowH(X(2), Y(22) + 4, 140), windowH(X(18), Y(22) + 4, 90), windowV(X(30) + 4, Y(3), 120));
out.push(door(X(6), Y(22) + 4, 36, "h", "start", -1).replace(/fill="#1d4f8c"/, `fill="${BG}"`)); // front door
out.push(door(X(14), Y(9), 36, "v", "start", -1), door(X(3), Y(12), 32, "h", "start", 1), door(X(11), Y(13), 30, "v", "start", 1), door(X(16), Y(18), 32, "v", "start", 1), door(X(19), Y(12), 32, "h", "start", 1), door(X(24), Y(4), 36, "v", "start", 1), door(X(12), Y(17), 30, "h", "start", 1));
// terrace: sliding doors from bedroom 2 and studio
out.push(`<rect x="${X(24) - 4}" y="${Y(14)}" width="8" height="${U * 5}" fill="${BG}" stroke="none"/><path d="M${X(24) - 2} ${Y(14)}v60M${X(24) + 2} ${Y(16)}v60" stroke-width="1.6"/>`);
// furniture
const F = [];
F.push(`<rect x="${X(1)}" y="${Y(1)}" width="${7 * U}" height="${2 * U}" rx="6"/><rect x="${X(1)}" y="${Y(1)}" width="${7 * U}" height="10" rx="4"/>`); // sofa
F.push(`<rect x="${X(3)}" y="${Y(4.5)}" width="${3 * U}" height="${1.6 * U}" rx="3"/>`); // coffee table
F.push(`<rect x="${X(1)}" y="${Y(8)}" width="${4 * U}" height="${3 * U}" stroke-dasharray="4 3"/>`); // rug
F.push(`<circle cx="${X(11)}" cy="${Y(3)}" r="22"/><circle cx="${X(11)}" cy="${Y(3)}" r="2"/>`); // armchair-ish
F.push(`<rect x="${X(14.3)}" y="${Y(0.3)}" width="${9.4 * U}" height="${1.6 * U}"/><circle cx="${X(16.5)}" cy="${Y(1.1)}" r="9"/><rect x="${X(19)}" y="${Y(0.5)}" width="44" height="26"/>` + [0, 1, 2, 3].map((i) => `<circle cx="${X(19) + 11 + (i % 2) * 22}" cy="${Y(0.5) + 7 + Math.floor(i / 2) * 13}" r="4.5"/>`).join("")); // kitchen run
F.push(`<rect x="${X(16.5)}" y="${Y(4)}" width="${4.5 * U}" height="${2 * U}" rx="2"/>`); // island
F.push(`<rect x="${X(16)}" y="${Y(9)}" width="${6 * U}" height="${2 * U}" rx="2"/>` + [0, 1, 2].map((i) => `<rect x="${X(16.6 + i * 2)}" y="${Y(8.35)}" width="18" height="10" rx="3"/><rect x="${X(16.6 + i * 2)}" y="${Y(11.15)}" width="18" height="10" rx="3"/>`).join("")); // dining
F.push(`<rect x="${X(1)}" y="${Y(14)}" width="${4.5 * U}" height="${5 * U}" rx="3"/><rect x="${X(1.4)}" y="${Y(14.3)}" width="34" height="18" rx="5"/><rect x="${X(3.3)}" y="${Y(14.3)}" width="34" height="18" rx="5"/><path d="M${X(1)} ${Y(16)}h${4.5 * U}"/>`); // double bed
F.push(`<rect x="${X(7)}" y="${Y(20.5)}" width="${3.5 * U}" height="${1.2 * U}"/>`); // wardrobe
F.push(`<rect x="${X(11.4)}" y="${Y(12.4)}" width="${4.2 * U}" height="${1.8 * U}" rx="14"/><ellipse cx="${X(14.5)}" cy="${Y(15.6)}" rx="9" ry="12"/><rect x="${X(11.5)}" y="${Y(15.5)}" width="26" height="18" rx="5"/>`); // bath, wc, basin
F.push(`<rect x="${X(18)}" y="${Y(17)}" width="${3.5 * U}" height="${4.5 * U}" rx="3"/><rect x="${X(18.4)}" y="${Y(17.3)}" width="56" height="16" rx="5"/><rect x="${X(16.4)}" y="${Y(13)}" width="${2 * U}" height="${1.2 * U}"/>`); // single bed + desk
// studio: drafting table and spiral stair
F.push(`<rect x="${X(25)}" y="${Y(7)}" width="${4 * U}" height="${2.5 * U}"/><circle cx="${X(27)}" cy="${Y(2.8)}" r="40"/><circle cx="${X(27)}" cy="${Y(2.8)}" r="7"/>` + Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${(X(27) + 7 * Math.cos(a)).toFixed(1)} ${(Y(2.8) + 7 * Math.sin(a)).toFixed(1)}L${(X(27) + 40 * Math.cos(a)).toFixed(1)} ${(Y(2.8) + 40 * Math.sin(a)).toFixed(1)}"/>`; }).join("") + `<path d="M${X(27) + 30} ${Y(2.8) - 22}l6 -8 4 10" stroke-width="1"/>`);
// terrace deck boards and planters
let deck = "";
for (let v = 12.5; v < 22; v += 0.5) deck += `M${X(24.3)} ${Y(v)}H${X(29.8)}`;
F.push(`<path d="${deck}" stroke-width="0.5" opacity="0.6"/>`);
out.push(`<g stroke-width="1.1">${F.join("")}</g>`);

// labels
const rooms = [["LIVING", 7, 6.6, "21.5"], ["KITCHEN", 19, 3.4, "12.8"], ["STUDIO", 27, 10.8, "11.5"], ["DINING", 19, 7.2, ""], ["BEDROOM", 5.5, 19.6, "17.6"], ["BATH", 13.5, 14.8, ""], ["HALL", 13.5, 20.2, ""], ["ROOM 2", 20, 16.2, "12.8"], ["TERRACE", 27, 18, "open"]];
out.push(`</g><g fill="${LN}" ${MONO} text-anchor="middle">${rooms.map(([n, u, v, a]) => `<text x="${X(u)}" y="${Y(v)}" font-size="13" letter-spacing="2">${n}</text>` + (a ? `<text x="${X(u)}" y="${Y(v) + 15}" font-size="10" opacity="0.8">${a === "open" ? "timber deck" : a + " m²"}</text>` : "")).join("")}</g>`);

// dimension strings
function dimH(u0, u1, v, label) {
  const y = Y(v);
  return `<path d="M${X(u0)} ${y}H${X(u1)}M${X(u0)} ${y - 6}v12M${X(u1)} ${y - 6}v12M${X(u0) - 4} ${y + 4}l8 -8M${X(u1) - 4} ${y + 4}l8 -8" stroke="${LN}" stroke-width="0.8"/><text x="${(X(u0) + X(u1)) / 2}" y="${y - 5}" text-anchor="middle" font-size="10" fill="${LN}" ${MONO}>${label}</text>`;
}
function dimV(v0, v1, u, label) {
  const x = X(u);
  return `<path d="M${x} ${Y(v0)}V${Y(v1)}M${x - 6} ${Y(v0)}h12M${x - 6} ${Y(v1)}h12M${x - 4} ${Y(v0) + 4}l8 -8M${x - 4} ${Y(v1) + 4}l8 -8" stroke="${LN}" stroke-width="0.8"/><text transform="translate(${x - 6} ${(Y(v0) + Y(v1)) / 2}) rotate(-90)" text-anchor="middle" font-size="10" fill="${LN}" ${MONO}>${label}</text>`;
}
const mm = (u) => (u * 400).toLocaleString("en-US").replace(/,/g, " ");
out.push(dimH(0, 14, -2.2, mm(14)), dimH(14, 24, -2.2, mm(10)), dimH(24, 30, -2.2, mm(6)), dimH(0, 30, -3.6, mm(30)));
out.push(dimV(0, 12, -2.2, mm(12)), dimV(12, 22, -2.2, mm(10)), dimV(0, 22, -3.4, mm(22)));
// section marker
out.push(`<g stroke="${LN}" fill="none" stroke-width="1.4"><path d="M${X(-1.5)} ${Y(10)}H${X(31.5)}" stroke-dasharray="14 4 3 4" stroke-width="0.8"/><circle cx="${X(-1.5) - 12}" cy="${Y(10)}" r="11"/><circle cx="${X(31.5) + 12}" cy="${Y(10)}" r="11"/></g><g fill="${LN}" ${MONO} font-size="11" text-anchor="middle"><text x="${X(-1.5) - 12}" y="${Y(10) + 4}">A</text><text x="${X(31.5) + 12}" y="${Y(10) + 4}">A</text></g>`);
out.push(`<text x="${X(0)}" y="${Y(22) + 46}" fill="${LN}" ${MONO} font-size="15" letter-spacing="3">GROUND FLOOR PLAN  1:100</text><path d="M${X(0)} ${Y(22) + 52}h300" stroke="${LN}" stroke-width="1.4"/>`);

// ---- south elevation (right)
const EX = 750, EY = 360, EW = 330;
const el = [];
el.push(`<path d="M${EX - 20} ${EY}H${EX + EW + 20}" stroke-width="2.4"/>`);
el.push(`<rect x="${EX - 20}" y="${EY}" width="${EW + 40}" height="14" fill="url(#hatch)" stroke="none" opacity="0.6"/>`);
el.push(`<path d="M${EX} ${EY}V${EY - 110}H${EX + EW}V${EY}" stroke-width="1.6"/>`);
el.push(`<path d="M${EX - 16} ${EY - 106}L${EX + EW * 0.38} ${EY - 200}L${EX + EW + 16} ${EY - 106}" stroke-width="1.6"/>`);
let shingle = "";
for (let k = 1; k < 6; k++) { const t = k / 6; shingle += `M${(EX - 16 + (EW * 0.38 + 16) * t).toFixed(1)} ${(EY - 106 - 94 * t).toFixed(1)}L${(EX + EW + 16 - (EW * 0.62 + 16) * t).toFixed(1)} ${(EY - 106 - 94 * t).toFixed(1)}`; }
el.push(`<path d="${shingle}" stroke-width="0.5" opacity="0.6"/>`);
el.push(`<rect x="${EX + EW * 0.62}" y="${EY - 190}" width="26" height="60" stroke-width="1.2"/>`); // chimney
el.push(`<rect x="${EX + 30}" y="${EY - 80}" width="90" height="56"/><path d="M${EX + 75} ${EY - 80}v56M${EX + 30} ${EY - 52}h90"/>`);
el.push(`<rect x="${EX + 160}" y="${EY - 86}" width="40" height="86"/><circle cx="${EX + 193}" cy="${EY - 42}" r="2.5"/>`);
el.push(`<rect x="${EX + 236}" y="${EY - 80}" width="70" height="56"/><path d="M${EX + 271} ${EY - 80}v56"/><rect x="${EX + 320}" y="${EY - 70}" width="40" height="40"/><circle cx="${EX + 140}" cy="${EY - 150}" r="14"/><path d="M${EX + 126} ${EY - 150}h28M${EX + 140} ${EY - 164}v28"/>`);
// trees in elevation
for (const [tx, s] of [[EX - 6, 1], [EX + EW + 10, 0.8]]) el.push(`<path d="M${tx} ${EY}v${-40 * s}" /><circle cx="${tx}" cy="${EY - 70 * s}" r="${34 * s}" stroke-dasharray="2 3"/>`);
// figure for scale
el.push(`<circle cx="${EX + 222}" cy="${EY - 62}" r="6"/><path d="M${EX + 222} ${EY - 56}v28M${EX + 222} ${EY - 28}l-7 28M${EX + 222} ${EY - 28}l7 28M${EX + 210} ${EY - 46}h24"/>`);
out.push(`<g stroke="${LN}" fill="none" stroke-width="1">${el.join("")}</g>`);
out.push(`<text x="${EX - 20}" y="${EY + 44}" fill="${LN}" ${MONO} font-size="15" letter-spacing="3">SOUTH ELEVATION  1:100</text><path d="M${EX - 20} ${EY + 50}h280" stroke="${LN}" stroke-width="1.4"/>`);
// level markers
out.push(`<g fill="${LN}" stroke="${LN}" ${MONO} font-size="10">${[[0, "±0.00"], [110, "+2.80"], [200, "+5.10"]].map(([d, t]) => `<path d="M${EX + EW + 30} ${EY - d}h40" stroke-width="0.7"/><path d="M${EX + EW + 30} ${EY - d}l6 -8h-12Z" stroke="none"/><text x="${EX + EW + 40}" y="${EY - d - 4}" stroke="none">${t}</text>`).join("")}</g>`);

// north arrow
out.push(`<g transform="translate(${EX + 330} 470)" stroke="${LN}" fill="none" stroke-width="1.2"><circle r="30"/><path d="M0 -26L9 14L0 6L-9 14Z" fill="${LN}"/><text y="-36" text-anchor="middle" fill="${LN}" stroke="none" ${MONO} font-size="14">N</text></g>`);
// scale bar
out.push(`<g transform="translate(${EX} 470)" stroke="${LN}" stroke-width="1" fill="none">${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 40}" y="0" width="40" height="8" ${i % 2 ? "" : `fill="${LN}"`}/>`).join("")}<g fill="${LN}" stroke="none" ${MONO} font-size="10"><text x="-3" y="24">0</text><text x="77" y="24">4</text><text x="157" y="24">8</text><text x="200" y="12">m</text></g></g>`);

// title block
const TX = 760, TY = 560, TW = 410, TH = 200;
out.push(`<g stroke="${LN}" fill="none" stroke-width="1.2"><rect x="${TX}" y="${TY}" width="${TW}" height="${TH}"/><path d="M${TX} ${TY + 70}h${TW}M${TX} ${TY + 120}h${TW}M${TX} ${TY + 160}h${TW}M${TX + 205} ${TY + 120}v80M${TX + 300} ${TY + 160}v40"/></g>
<g fill="${LN}" ${MONO}>
<text x="${TX + 12}" y="${TY + 20}" font-size="9" opacity="0.75">PROJECT</text>
<text x="${TX + 12}" y="${TY + 44}" font-size="19" letter-spacing="2">HOUSE FOR A SLOW</text><text x="${TX + 12}" y="${TY + 64}" font-size="19" letter-spacing="2">AFTERNOON</text>
<text x="${TX + 12}" y="${TY + 88}" font-size="9" opacity="0.75">DRAWING</text><text x="${TX + 12}" y="${TY + 108}" font-size="12">GROUND FLOOR PLAN · SOUTH ELEVATION</text>
<text x="${TX + 12}" y="${TY + 136}" font-size="9" opacity="0.75">SCALE</text><text x="${TX + 12}" y="${TY + 152}" font-size="13">1:100 @ A3</text>
<text x="${TX + 217}" y="${TY + 136}" font-size="9" opacity="0.75">DATE</text><text x="${TX + 217}" y="${TY + 152}" font-size="13">2026-12-11</text>
<text x="${TX + 12}" y="${TY + 176}" font-size="9" opacity="0.75">NOTES</text><text x="${TX + 12}" y="${TY + 192}" font-size="10">imaginary site · not for construction</text>
<text x="${TX + 312}" y="${TY + 176}" font-size="9" opacity="0.75">SHEET</text><text x="${TX + 312}" y="${TY + 195}" font-size="20">A-097</text>
</g>`);
out.push(`<rect width="${W}" height="${H}" filter="url(#paper)"/><rect width="${W}" height="${H}" fill="url(#vig)"/>`);
out.push(`<text x="1160" y="786" text-anchor="end" ${MONO} font-size="11" fill="#fff" opacity="0.4">thira-gallery · 097</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
