// 128 — Sailom Underground
// The network map of an invented city, Nakhon Sailom, on a folded pocket sheet. Six lines run only at 0, 45 and
// 90 degrees; every crossing is a real interchange worked out on one coordinate grid. All names are made up.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const W = 1200, H = 800;
const f = (n) => Math.round(n * 10) / 10;
const TH = "Noto Sans Thai, Leelawadee UI, Thonburi, sans-serif", EN = "Helvetica Neue, Arial, sans-serif";
const NAVY = "#10243f", CREAM = "#fdf4e0";

// Lines: way points, corners are rounded when drawn
const LINES = [
  { n: 1, c: "#ff5a4f", th: "สายชบา", en: "Hibiscus", p: [[100, 440], [800, 440], [880, 360], [975, 360]] },
  { n: 2, c: "#3cc3f0", th: "สายวงแหวน", en: "Ring", p: [[420, 240], [660, 240], [740, 320], [740, 520], [660, 600], [420, 600], [340, 520], [340, 320]], loop: 1 },
  { n: 3, c: "#5fd38a", th: "สายใบตอง", en: "Banana Leaf", p: [[480, 104], [480, 670], [405, 745], [300, 745]] },
  { n: 4, c: "#ffb02e", th: "สายดาวเรือง", en: "Marigold", p: [[100, 190], [310, 190], [770, 650], [975, 650]] },
  { n: 5, c: "#c08bff", th: "สายอัญชัน", en: "Butterfly Pea", p: [[820, 100], [820, 180], [330, 670], [100, 670]] },
  { n: 6, c: "#ff8fb8", th: "สายกลีบบัว", en: "Lotus Petal", p: [[900, 120], [900, 745]] },
];
// Stations: x, y, thai, english, label side (l r a b, plus corners), line, big = interchange
const ST = [
  [100, 440, "ท่าเกวียน", "Tha Kwian", "b", 1], [185, 440, "ไร่ส้ม", "Rai Som", "a", 1], [262, 440, "คลองบัว", "Khlong Bua", "b", 1], [340, 440, "ประตูลม", "Pratu Lom", "al", 1, 1], [410, 440, "หอนาฬิกา", "Ho Nalika", "b", 1],
  [480, 440, "ตลาดเก่า", "Talat Kao", "al", 1, 1], [560, 440, "กลางเวียง", "Klang Wiang", "hub", 1, 2], [655, 440, "โรงละคร", "Rong Lakhon", "b", 1], [740, 440, "สะพานแก้ว", "Saphan Kaeo", "br", 1, 1], [900, 360, "สวนกวาง", "Suan Kwang", "ar2", 1, 1], [975, 360, "บ้านหอย", "Ban Hoi", "b", 1],
  [600, 240, "ท่าดอกไม้", "Tha Dok Mai", "a", 2], [710, 290, "เนินนกยูง", "Noen Nok Yung", "l", 2, 1], [740, 368, "ลานกีฬา", "Lan Kila", "r", 2], [690, 570, "วงเวียนปลา", "Wongwian Pla", "r3", 2, 1], [580, 600, "บ้านช่างทอ", "Ban Chang Tho", "b", 2], [340, 515, "โรงน้ำชา", "Rong Nam Cha", "l", 2], [340, 362, "สวนมะม่วง", "Suan Mamuang", "l", 2],
  [480, 104, "เขาหมอก", "Khao Mok", "r", 3], [480, 172, "ป่าสน", "Pa Son", "r", 3], [480, 240, "ศาลาริมน้ำ", "Sala Rim Nam", "ar", 3, 1], [480, 360, "โรงเรียนดนตรี", "Rongrian Dontri", "r", 3, 1], [480, 520, "ตรอกแมว", "Trok Maeo", "r", 3, 1], [480, 600, "ถนนตะเกียง", "Thanon Takiang", "ar2", 3, 1], [480, 662, "บ่อเงิน", "Bo Ngoen", "r", 3], [395, 745, "ลานว่าว", "Lan Wao", "b2", 3], [300, 745, "นาบัวหลวง", "Na Bua Luang", "l", 3],
  [100, 190, "ทุ่งหิ่งห้อย", "Thung Hinghoi", "b", 4], [195, 190, "บ้านร่ม", "Ban Rom", "a", 4], [285, 190, "หัวสะพาน", "Hua Saphan", "b", 4], [390, 270, "สามแยกไผ่", "Sam Yaek Phai", "l", 4, 1], [625, 505, "สวนหนังสือ", "Suan Nangsue", "r2", 4], [815, 650, "เกาะกลาง", "Ko Klang", "b", 4], [900, 650, "ท่าเรือใหม่", "Tha Ruea Mai", "al", 4, 1], [975, 650, "ประภาคาร", "Praphakhan", "b", 4],
  [820, 100, "ดอยสายลม", "Doi Sailom", "l", 5], [820, 165, "ไร่ชา", "Rai Cha", "l", 5], [765, 235, "สวนผีเสื้อ", "Suan Phisuea", "r", 5], [635, 365, "พิพิธภัณฑ์เมือง", "City Museum", "r", 5], [410, 590, "โรงหนังเก่า", "Rong Nang Kao", "l", 5, 1], [280, 670, "โรงเกลือ", "Rong Kluea", "a", 5], [190, 670, "ปากคลอง", "Pak Khlong", "b", 5], [100, 670, "ท่าทราย", "Tha Sai", "a", 5],
  [900, 120, "สนามบินเมฆ", "Mek Airport", "r", 6], [900, 200, "ทุ่งกังหัน", "Thung Kanghan", "r", 6], [900, 280, "บึงนกเป็ด", "Bueng Nok Pet", "r", 6], [900, 455, "มหาวิทยาลัย", "University", "r", 6], [900, 550, "โรงพยาบาล", "Hospital", "r", 6], [900, 745, "หาดเปลือกหอย", "Hat Plueak Hoi", "r", 6],
];

function rounded(p, R, loop) {
  const n = p.length, P = (i) => p[(i + n) % n], toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
  let d = "";
  for (let i = 0; i < n; i++) {
    if (!loop && (i === 0 || i === n - 1)) { d += `${i ? "L" : "M"}${p[i].join(" ")}`; continue; }
    const a = toward(P(i), P(i - 1), R), b = toward(P(i), P(i + 1), R);
    d += `${d ? "L" : "M"}${a.map(f).join(" ")}Q${P(i).join(" ")} ${b.map(f).join(" ")}`;
  }
  return d + (loop ? "z" : "");
}
const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Sailom Underground</title>
<defs>
  <linearGradient id="fold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c4a6e"/><stop offset="1" stop-color="#215a80"/></linearGradient>
  <filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .85  0 0 0 1.2 -.58"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${NAVY}"/>
<g stroke="#1a3454" stroke-width="1">${Array.from({ length: 29 }, (_, i) => `<path d="M${20 + i * 40} 0V${H}"/>`).join("")}${Array.from({ length: 20 }, (_, i) => `<path d="M0 ${40 * i}H${W}"/>`).join("")}</g>`);

// River with a mid-stream island, city centre, park, airport ground
const RIV = [[600, -30], [600, 330], [850, 580], [850, 840]];
push(`<path d="${rounded(RIV, 60)}" fill="none" stroke="url(#sea)" stroke-width="58"/><path d="${rounded(RIV, 60)}" fill="none" stroke="#3d7ba3" stroke-width="1.400" stroke-dasharray="26 18" opacity=".7"/>`);
push(`<path d="${rounded(LINES[1].p, 34, 1)}" fill="#fff" opacity=".07"/>`);
push(`<path d="M960 395h60l22 22v26l-22 22h-26l-34 -34z" fill="#1d5a4c" opacity=".0"/>`);
const tree = (x, y, s = 1) => `<path d="M${x} ${y - 20 * s}l${8 * s} ${13 * s}h-${16 * s}zM${x} ${y - 12 * s}l${10 * s} ${14 * s}h-${20 * s}z" fill="#2f8a68"/><path d="M${x} ${y + 2 * s}v${5 * s}" stroke="#2f8a68" stroke-width="${2.4 * s}"/>`;
push(tree(566, 176) + tree(586, 190, 0.8) + tree(430, 136, 1.1) + tree(410, 152, 0.8) + tree(1060, 372) + tree(1078, 384, 0.8));

// Lines: dark casing first so crossings read as over and under
const ORDER = [1, 5, 3, 4, 2, 0];
for (const i of ORDER) { const L = LINES[i], d = rounded(L.p, 30, L.loop); push(`<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="19" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${L.c}" stroke-width="11.500" stroke-linejoin="round" stroke-linecap="round"/>`); }
// planned extension
push(`<path d="M900 745V830" stroke="#ff8fb8" stroke-width="7" stroke-dasharray="7 7"/>`);

// Stations and labels
const label = (x, y, th, en, side, big) => {
  const o = big ? 17 : 13; let a = "middle", tx = x, ty = y;
  if (side === "a") ty = y - o - 14; else if (side === "b") ty = y + o + 12; else if (side === "b2") { ty = y + o + 12; }
  else if (side === "l") { a = "end"; tx = x - o; ty = y + 0; } else if (side === "l2") { a = "end"; tx = x - 10; ty = y - 13; } else if (side === "r") { a = "start"; tx = x + o; ty = y; }
  else if (side === "al") { a = "end"; tx = x - 11; ty = y - 27; } else if (side === "ar") { a = "start"; tx = x + 11; ty = y - 27; } else if (side === "ar2") { a = "start"; tx = x + 12; ty = y - 27; }
  else if (side === "r2") { a = "start"; tx = x + 12; ty = y - 10; } else if (side === "r3") { a = "start"; tx = x + 20; ty = y - 1; }
  else if (side === "bl") { a = "end"; tx = x - 12; ty = y + 24; } else if (side === "br") { a = "start"; tx = x + 13; ty = y + 21; }
  push(`<g text-anchor="${a}" stroke="${NAVY}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"><text x="${tx}" y="${ty + 1}" font-family="${TH}" font-size="${big ? 14 : 12.5}" font-weight="600" fill="${CREAM}">${th}</text><text x="${tx}" y="${ty + 13}" font-family="${EN}" font-size="9.500" fill="#b9cbe0">${en}</text></g>`);
};
const termini = new Set(["100,440", "975,360", "480,104", "300,745", "100,190", "975,650", "820,100", "100,670", "900,120", "900,745"]);
for (const [x, y, th, en, side, ln, big] of ST) {
  if (side !== "hub") label(x, y, th, en, side, big);
  const c = LINES[ln - 1].c;
  if (big === 1) push(`<circle cx="${x}" cy="${y}" r="11.500" fill="${NAVY}"/><circle cx="${x}" cy="${y}" r="9" fill="${CREAM}"/><circle cx="${x}" cy="${y}" r="4.200" fill="${NAVY}"/>`);
  else if (big !== 2) push(termini.has(`${x},${y}`) ? `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="5" fill="${CREAM}" stroke="${NAVY}" stroke-width="2"/><rect x="${x - 4.5}" y="${y - 4.5}" width="9" height="9" rx="2" fill="${c}"/>` : `<circle cx="${x}" cy="${y}" r="7.500" fill="${CREAM}" stroke="${NAVY}" stroke-width="2.500"/>`);
}
// Klang Wiang, where three lines meet
push(`<circle cx="560" cy="440" r="27" fill="${NAVY}"/><circle cx="560" cy="440" r="23" fill="${CREAM}"/>`);
[LINES[0], LINES[3], LINES[4]].forEach((L, i) => { const a0 = -Math.PI / 2 + i * 2.0944 + 0.08, a1 = a0 + 1.93, R = 17; push(`<path d="M${f(560 + R * Math.cos(a0))} ${f(440 + R * Math.sin(a0))}A${R} ${R} 0 0 1 ${f(560 + R * Math.cos(a1))} ${f(440 + R * Math.sin(a1))}" fill="none" stroke="${L.c}" stroke-width="6"/>`); });
push(`<path d="M553 447V436L560 429L567 436V447M550 447H570" fill="none" stroke="${NAVY}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>`);
push(`<g text-anchor="middle" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"><text x="560" y="484" font-family="${TH}" font-size="17" font-weight="700" fill="${CREAM}">กลางเวียง</text><text x="560" y="498" font-family="${EN}" font-size="11" font-weight="700" fill="#b9cbe0">Klang Wiang</text></g>`);
// airport and harbour marks
push(`<path transform="translate(868 121) rotate(45)" d="M0 -12Q3 -10 3 -4L13 3V6L3 3L2 9L5 12V14L0 12L-5 14V12L-2 9L-3 3L-13 6V3L-3 -4Q-3 -10 0 -12z" fill="${CREAM}"/>`);
push(`<text transform="translate(855 770) rotate(-90)" font-family="${TH}" font-size="13" font-style="italic" fill="#8fc3e6">แม่น้ำสายลม</text><text transform="translate(622 60) rotate(-90)" text-anchor="middle" font-family="${EN}" font-size="11" font-style="italic" letter-spacing="1.500" fill="#8fc3e6">Sailom River</text>`);

// Title block
push(`<g transform="translate(46 50)"><circle cx="24" cy="24" r="24" fill="${CREAM}"/><path d="M6 27H42M12 18H30Q36 18 36 13T31 9M12 36H27Q32 36 32 40" fill="none" stroke="#ff5a4f" stroke-width="4.500" stroke-linecap="round"/>
<text x="62" y="22" font-family="${TH}" font-size="26" font-weight="700" fill="${CREAM}">รถไฟใต้ดินนครสายลม</text><text x="63" y="44" font-family="${EN}" font-size="14" letter-spacing="1.200" fill="#b9cbe0">NAKHON SAILOM UNDERGROUND</text></g>`);

// Key
push(`<g transform="translate(1034 470)">`);
LINES.forEach((L, i) => push(`<g transform="translate(0 ${i * 43})"><rect x="0" y="-14" width="28" height="28" rx="8" fill="${L.c}"/><text x="14" y="5.500" text-anchor="middle" font-family="${EN}" font-size="16" font-weight="700" fill="${NAVY}">${L.n}</text><text x="38" y="0" font-family="${TH}" font-size="14" font-weight="600" fill="${CREAM}">${L.th}</text><text x="38" y="13" font-family="${EN}" font-size="10" fill="#b9cbe0">${L.en}</text></g>`));
push(`</g>`);
// north arrow
push(`<g transform="translate(1140 72)"><circle r="25" fill="none" stroke="#b9cbe0" stroke-width="1.500"/><path d="M0 -19L8 12L0 6z" fill="${CREAM}"/><path d="M0 -19L-8 12L0 6z" fill="#ff5a4f"/><text y="-31" text-anchor="middle" font-family="${EN}" font-size="12" font-weight="700" fill="${CREAM}">N</text></g>`);

// Folds and paper
for (let k = 0; k < 4; k++) push(`<rect x="${k * 300}" width="300" height="${H}" fill="url(#fold)"${k % 2 ? ` transform="matrix(-1 0 0 1 ${k * 600 + 300} 0)"` : ""}/>`);
push(`<rect y="400" width="${W}" height="400" fill="#000" opacity=".07"/><path d="M300 0V${H}M600 0V${H}M900 0V${H}M0 400H${W}" stroke="#fff" stroke-width="1.200" opacity=".16"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".2"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 128</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
