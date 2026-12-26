// 192 — Forty-Four Consonants
// Type specimen of the 44 Thai consonants. The giant kho khwai is not a font glyph: it is one
// continuous stroke of constant width, looped at the head, with its construction left showing.
// On the right the whole set runs in dictionary order, inked by tone class.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19202;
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
<title>Forty-Four Consonants</title>`);

const C = { red: "#e5381f", ink: "#191b33", blue: "#1f52c4", pink: "#f6cfcb", pale: "#fbeee6" };
const TH = `font-family="Leelawadee UI, Noto Sans Thai Looped, Noto Sans Thai, Thonburi, sans-serif"`;
const LA = `font-family="Futura, Century Gothic, Trebuchet MS, sans-serif"`;
const SPLIT = 600;

push(`<defs>
<filter id="press" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.8 0.5" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.86  0 0 0 -7 3.1"/></filter>
<marker id="ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${C.red}"/></marker>
</defs>
<rect width="${W}" height="${H}" fill="${C.pale}"/>
<rect width="${SPLIT}" height="${H}" fill="${C.red}"/>`);

push(`<rect width="${SPLIT}" height="${H}" filter="url(#press)" opacity=".26"/>`);

// Construction, under the letter
const TOP = 128, BASE = 700, SW = 92;
push(`<g stroke="${C.ink}" stroke-width="1.4" fill="none" opacity=".8">
<path d="M0 ${TOP}H${SPLIT}M0 ${BASE}H${SPLIT}"/><path d="M0 454H${SPLIT}M322 60V760" stroke-dasharray="2 7"/>
<circle cx="322" cy="${TOP + 212}" r="212" stroke-dasharray="8 6"/><path d="M110 60V760M534 60V760" stroke-dasharray="2 7"/></g>`);

// The letter: foot, up the thin join, round the head; then foot, waist, arch, right stem
const head = `M176 ${BASE}C176 590 206 510 236 460C256 424 296 396 336 392A62 62 0 1 1 274 454C274 420 304 392 336 392`;
const body = `M176 ${BASE}V640C176 560 156 500 156 400C156 260 220 174 322 174C432 174 488 240 488 352V${BASE}`;
push(`<g fill="none" stroke="${C.pale}" stroke-width="${SW}" stroke-linejoin="round"><path d="${body}"/><path d="${head}" stroke-width="${SW - 24}"/></g>`);
// centre line of the pen, with its order and direction
push(`<g fill="none" stroke="${C.red}" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"><path d="M336 516A62 62 0 1 1 398 454"/></g>
<g fill="none" stroke="${C.red}" stroke-width="3" stroke-linecap="round">
<path d="M322 396Q262 402 232 470Q206 520 192 590" marker-end="url(#ar)"/>
<path d="M160 480Q152 430 157 372Q168 228 270 184" marker-end="url(#ar)"/>
<path d="M488 420V600" marker-end="url(#ar)"/></g>`);
const num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="15" fill="${C.ink}"/><text x="${x}" y="${y + 6}" text-anchor="middle" ${LA} font-size="16" font-weight="700" fill="${C.pale}">${n}</text>`;
push(num(398, 454, 1) + num(160, 520, 2) + num(488, 380, 3));
// labels on the construction lines
const lab = (x, y, th, en, a = "start") => `<text x="${x}" y="${y}" text-anchor="${a}" ${TH} font-size="19" font-weight="700" fill="${C.ink}">${th}<tspan dx="8" ${LA} font-size="13" font-weight="400" letter-spacing="1">${en}</tspan></text>`;
push(lab(28, BASE + 28, "เส้นฐาน", "baseline") + lab(28, TOP - 14, "เส้นบน", "top line"));
push(`<path d="M352 470L352 566" stroke="${C.ink}" stroke-width="1.6"/><circle cx="352" cy="466" r="4" fill="${C.ink}"/>` + lab(352, 590, "หัว", "loop", "middle"));

// Right side: heading
push(`<text x="644" y="112" ${TH} font-size="58" font-weight="700" fill="${C.ink}">พยัญชนะไทย</text>
<text x="1156" y="112" text-anchor="end" ${LA} font-size="62" font-weight="700" fill="${C.red}">44</text>
<rect x="644" y="138" width="512" height="6" fill="${C.ink}"/>`);

// The set in order; class decides the ink
const ALL = [..."กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ"];
const MID = new Set("กจฎฏดตบปอ"), HIGH = new Set("ขฃฉฐถผฝศษสห");
const cols = 8, cw = 64, ch = 82, gx = 644, gy = 144;
ALL.forEach((c, i) => {
  const x = gx + (i % cols) * cw + cw / 2, y = gy + Math.floor(i / cols) * ch;
  const col = MID.has(c) ? C.red : HIGH.has(c) ? C.blue : C.ink;
  if (c === "ค") push(`<rect x="${x - cw / 2}" y="${y}" width="${cw}" height="${ch}" fill="${C.pink}"/>`);
  push(`<text x="${x}" y="${y + 58}" text-anchor="middle" ${TH} font-size="50" fill="${col}">${c}</text>`);
  if (c === "ฃ" || c === "ฅ") push(`<circle cx="${x + 24}" cy="${y + 14}" r="4" fill="none" stroke="${col}" stroke-width="1.6"/>`);
});
let grid = "";
for (let k = 1; k <= 6; k++) grid += `M${gx} ${gy + k * ch}h512`;
push(`<path d="${grid}" stroke="${C.ink}" stroke-width="1" opacity=".35"/>`);
// the four cells left over hold the note about the two retired letters
push(`<circle cx="${gx + 4 * cw + 16}" cy="${gy + 5 * ch + 34}" r="4" fill="none" stroke="${C.ink}" stroke-width="1.6"/>
<text x="${gx + 4 * cw + 30}" y="${gy + 5 * ch + 40}" ${TH} font-size="17" fill="${C.ink}">ปัจจุบันเลิกใช้แล้ว</text>
<text x="${gx + 4 * cw + 30}" y="${gy + 5 * ch + 62}" ${LA} font-size="12" letter-spacing="1" fill="${C.ink}">no longer in use</text>`);
// legend: bars whose lengths are the counts
let lx = 644;
for (const [th, n, col] of [["กลาง", 9, C.red], ["สูง", 11, C.blue], ["ต่ำ", 24, C.ink]]) {
  const w = (n / 44) * 512 - 5;
  push(`<rect x="${f(lx)}" y="664" width="${f(w)}" height="16" fill="${col}"/><text x="${f(lx)}" y="712" ${TH} font-size="22" font-weight="700" fill="${col}">${th} <tspan ${LA} font-size="19">${n}</tspan></text>`);
  lx += w + 5;
}
push(`<text x="644" y="750" ${TH} font-size="17" fill="${C.ink}">อักษรสามหมู่ ช่วยกำหนดเสียงวรรณยุกต์</text>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${C.ink}" opacity="0.4">thira-gallery · 192</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
