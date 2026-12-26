// 195 — Twelve Matchboxes
// An uncut sheet of twelve matchbox labels for brands that never existed, printed in three inks.
// Everything is drawn onto three separate plates (yellow, red, navy) that multiply over buff paper;
// the yellow and red plates are each a little out of register, so edges leave slivers and overlaps.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 19505;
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
<title>Twelve Matchboxes</title>`);

const PAPER = "#efe2c4", YEL = "#f6b526", RED = "#e2432d", NAV = "#22305f";
const TH = `font-family="Leelawadee UI, Noto Sans Thai, Thonburi, sans-serif" font-weight="700"`;
const plate = { y: [], r: [], k: [] };
const INKS = { y: YEL, r: RED, k: NAV };
let ox = 0, oy = 0;
// put(ink, path, style): ink "y" "r" "k"; style "ko" knocks out to paper, "h" is a halftone tint, "s3" strokes 3px, "ks3" knocks out a line
function put(p, d, st = "") {
  const ko = st.startsWith("k"), col = ko ? "#fff" : INKS[p], m = st.match(/s([\d.]+)/);
  const fill = m ? "none" : st === "h" ? `url(#h${p})` : col;
  plate[p].push(`<path d="${d}" fill="${fill}"${m ? ` stroke="${st.includes("h") ? `url(#h${p})` : col}" stroke-width="${m[1]}" stroke-linecap="round" stroke-linejoin="round"` : ""}/>`);
}
const all = (d) => { put("y", d, "ko"); put("r", d, "ko"); put("k", d, "ko"); };          // clear every plate
const txt = (p, x, y, size, s, ko, sp = 0) => plate[p].push(`<text x="${x}" y="${y}" text-anchor="middle" ${TH} font-size="${size}"${sp ? ` letter-spacing="${sp}"` : ""} fill="${ko ? "#fff" : INKS[p]}">${s}</text>`);
const C = (x, y, q) => `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 0 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-2 * q)} 0Z`;
const B = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const star = (x, y, R, n = 5, k = 0.42, a0 = -Math.PI / 2) => { let d = ""; for (let i = 0; i < n * 2; i++) { const a = a0 + (i * Math.PI) / n, q = i % 2 ? R * k : R; d += `${i ? "L" : "M"}${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`; } return d + "Z"; };
const rays = (cx, cy, n, R, a0 = 0) => { let d = ""; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832, w = 1.5708 / n * 2 / 2; d += `M${cx} ${cy}L${f(cx + Math.cos(a - w) * R)} ${f(cy + Math.sin(a - w) * R)}L${f(cx + Math.cos(a + w) * R)} ${f(cy + Math.sin(a + w) * R)}Z`; } return d; };
const LW = 262, LH = 222, HW = 131, HH = 111;
const clipId = (i) => `c${i}`;

// frame(ground ink, band ink, title, small line)
function frame(g, band, name, sub) {
  put(g, B(-HW, -HH, LW, LH));
  put("k", B(-HW + 3, -HH + 3, LW - 6, LH - 6), "s2.4");
  return () => {
    all(B(-HW + 9, 62, LW - 18, 40)); put(band, B(-HW + 9, 62, LW - 18, 40));
    put("k", `M${-HW + 9} 62H${HW - 9}M${-HW + 9} 102H${HW - 9}`, "s1.6");
    txt(band, 0, 91, 25, name, true);
    if (sub) txt("k", 0, -86, 12.5, sub, g === "k", 1);
  };
}
const kink = "k";
const labels = [
  () => { // 1 rooster, crowing at the sun
    const end = frame("y", "r", "ไก่ขยัน", "ไม้ขีดไฟ ๔๐ ก้าน");
    put("r", rays(0, 10, 18, 220, 0.09)); put("r", B(-HW, 62, LW, 50)); put("r", B(-104, -100, 208, 20), "ko");
    all(C(0, -4, 68)); put("y", C(0, -4, 68), "h"); put("k", C(0, -4, 68), "s2.4");
    const body = "M-32 -42C-28 -54 -14 -54 -10 -42C-6 -26 4 -10 22 -8C30 -26 38 -44 58 -54C54 -42 58 -36 70 -40C60 -28 62 -20 74 -20C62 -12 62 -4 68 4C56 4 50 12 44 20C36 38 12 44 -8 38C-30 30 -40 8 -36 -12C-35 -24 -36 -32 -32 -42Z";
    all(body); put("r", "M22 -8C30 -26 38 -44 58 -54C54 -42 58 -36 70 -40C60 -28 62 -20 74 -20C62 -12 62 -4 68 4C56 4 50 12 44 20C34 14 26 4 22 -8Z"); put("k", body, "s2.6");
    put("k", "M-20 4C-8 -8 12 -4 26 8C16 28 -8 30 -18 18C-10 20 -4 18 0 14C-10 16 -18 12 -20 4ZM38 -26Q46 -34 54 -38M34 -14Q46 -22 58 -20M36 2Q46 -6 56 -2");
    put("k", "M38 -26Q46 -34 54 -38M34 -14Q46 -22 58 -20M36 0Q46 -8 56 -4M-30 -22l5 8l5 -8l5 8l4 -7", "s2.6");
    put("r", "M-32 -44C-42 -52 -38 -62 -31 -57C-33 -68 -22 -70 -20 -60C-14 -68 -5 -62 -10 -46C-16 -52 -26 -52 -32 -44ZM-34 -32C-42 -28 -42 -14 -35 -14C-28 -16 -28 -26 -30 -32Z");
    put("k", "M-33 -44L-54 -50L-37 -38L-50 -32L-33 -32Z"); put("k", C(-22, -40, 2.6));
    put("k", "M-4 40V56M-14 60L-4 54L6 60M12 38V54M2 58L12 52L22 58", "s3.2"); end();
  },
  () => { // 2 fish carrying a star
    const end = frame("k", "r", "ปลาคาบดาว", "ไม้ขีดไฟ");
    let w = ""; for (let j = 0; j < 4; j++) { w += `M-122 ${12 + j * 14}`; for (let i = 0; i < 9; i++) w += `q6.7 -8 13.5 0t13.5 0`; } put("k", w, "ks2");
    const body = "M-70 -10C-52 -42 -8 -52 34 -26C50 -36 64 -46 92 -50C82 -32 80 -20 80 -10C82 4 86 16 94 32C68 28 50 18 36 6C-6 32 -52 22 -70 -4L-60 -7Z";
    all(body); put("r", "M-38 -30C-16 -44 8 -42 34 -26C24 -14 24 -4 36 6C8 22 -20 22 -40 12C-26 0 -26 -16 -38 -30Z", "h"); put("r", "M34 -26C50 -36 64 -46 92 -50C82 -32 80 -20 80 -10C82 4 86 16 94 32C68 28 50 18 36 6C28 -4 28 -14 34 -26ZM-20 -42C-10 -62 14 -64 30 -52C22 -46 18 -40 18 -36C4 -44 -8 -44 -20 -42ZM-6 20C-2 32 8 38 20 38C16 30 16 22 18 15Z");
    all("M-20 -42C-10 -62 14 -64 30 -52C22 -46 18 -40 18 -36C4 -44 -8 -44 -20 -42Z"); put("r", "M-20 -42C-10 -62 14 -64 30 -52C22 -46 18 -40 18 -36C4 -44 -8 -44 -20 -42Z");
    let sc = ""; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i < 4 || (j > 0 && j < 3))) sc += `M${-22 + i * 11 + (j % 2) * 5} ${-28 + j * 11}q8 5.5 0 11`; put("k", sc, "s2");
    put("k", "M-40 -30Q-26 -10 -42 12", "s2.4"); put("k", C(-52, -14, 4.6)); put("k", C(-53, -15.4, 1.5), "ko");
    all(star(-92, -8, 25)); put("y", star(-92, -8, 25)); 
    for (const [x, y, q] of [[-100, -58, 4], [-60, -66, 3], [60, -68, 4], [106, -66, 3], [112, 0, 3.4], [-28, -72, 2.4]]) { put("k", star(x, y, q * 1.8, 4, 0.35), "ko"); } end();
  },
  () => { // 3 teapot
    const end = frame("r", "k", "กาน้ำเดือด", "ไม้ขีดไฟ ชั้นดี");
    put("r", C(0, -8, 70), "ko"); put("y", C(0, -8, 70)); put("k", C(0, -8, 70), "s2.4"); put("k", C(0, -8, 65), "s1.2");
    const pot = "M-36 -22C-52 -8 -54 26 -34 42H38C58 26 56 -8 38 -22Z", sp = "M-46 12C-66 8 -68 -14 -82 -20L-72 -30C-56 -22 -54 -8 -42 -8Z", hd = "M44 -12C76 -18 78 26 46 28L47 18C64 14 62 -6 45 -3Z";
    for (const d of [sp, hd, pot]) { all(d); put("r", d); }
    put("k", "M12 -22H38C56 -8 58 26 38 42H16C34 22 30 -4 12 -22Z", "h"); put("k", pot + sp + hd, "s2.6");
    const lid = "M-34 -24C-26 -40 28 -40 36 -24Z"; all(lid); put("k", lid); all(C(1, -42, 6.5)); put("r", C(1, -42, 6.5)); put("k", C(1, -42, 6.5), "s2.4"); put("k", B(-40, 42, 82, 5));
    all("M-30 -8Q-40 10 -30 30L-24 28Q-32 10 -24 -7Z");
    let fl = ""; for (let i = 0; i < 6; i++) { const a = i * 1.047; fl += C(4 + Math.cos(a) * 9, 12 + Math.sin(a) * 9, 6); } put("r", fl, "ko"); put("k", fl, "ko"); put("y", fl, "ko"); put("k", C(4, 12, 4.4));
    put("k", "M-84 -34q-9 -8 0 -16t0 -16M-72 -42q-7 -7 0 -13t0 -13", "s2.6"); end();
  },
  () => { // 4 cat asleep on the moon
    const end = frame("k", "y", "แมวเฝ้าจันทร์", "");
    const moon = "M-8 -92A74 74 0 1 0 62 14A62 62 0 1 1 -8 -92Z"; put("k", moon, "ko"); put("y", moon);
    put("k", C(-58, -10, 7) + C(-42, 26, 10) + C(-64, 16, 4), "h");
    const cat = "M-34 34C-32 6 -8 -8 22 -2C46 -2 62 10 60 30C60 42 54 47 46 48C24 57 -14 56 -34 34Z", hd = "M18 0C10 -10 11 -26 15 -42L29 -30C35 -32 43 -32 49 -30L62 -42C67 -26 67 -8 59 2C50 13 27 12 18 0Z";
    all(cat); put("r", cat); put("k", cat, "s2.6"); all(hd); put("r", hd); put("k", hd, "s2.6");
    put("k", "M-14 4q5 9 1 18M-3 -1q5 10 1 19M33 -29v8M39 -30v10M45 -29v8M20 34q14 9 30 2M60 34q-8 -4 -18 2", "s2.6"); put("k", "M23 -9q5 5 10 0M46 -9q5 5 10 0M36 -2l3 3l3 -3M39 1v3M18 0l-11 -2M18 4l-10 3M60 0l11 -2M59 4l11 3", "s2");
    all("M-34 34C-62 40 -72 58 -58 58C-48 58 -42 48 -24 48L-26 38Z"); put("r", "M-34 34C-62 40 -72 58 -58 58C-48 58 -42 48 -24 48L-26 38Z"); put("k", "M-24 48C-42 48 -48 58 -58 58C-72 58 -62 40 -34 34M-46 41l5 9M-57 48l5 8", "s2.6");
    for (const [x, y, q] of [[-108, -76, 5], [-96, 34, 4], [84, -82, 7], [108, -40, 4], [78, -44, 3], [104, 22, 6], [22, -88, 4], [-112, -20, 3]]) { const s = star(x, y, q * 1.7, 4, 0.32); put("k", s, "ko"); if (q > 4.5) put("y", s); } end();
    txt("k", 0, 91, 25, "แมวเฝ้าจันทร์");
  },
  () => { // 5 balloon
    const end = frame("r", "y", "ลอยลม", "ไม้ขีดไฟ");
    for (const [x, y, s] of [[-92, 20, 1], [84, -46, 0.8], [90, 38, 0.7]]) put("r", `M${x - 34 * s} ${y}a${10 * s} ${10 * s} 0 0 1 ${6 * s} ${-18 * s}a${18 * s} ${18 * s} 0 0 1 ${34 * s} ${-6 * s}a${12 * s} ${12 * s} 0 0 1 ${24 * s} ${24 * s}Z`, "ko");
    const env = "M0 -78C40 -78 60 -50 56 -22C52 2 24 14 14 32H-14C-24 14 -52 2 -56 -22C-60 -50 -40 -78 0 -78Z"; all(env); put("y", env);
    const g1 = "M0 -78C-30 -70 -34 -44 -32 -20C-30 4 -16 16 -9 32H-14C-24 14 -52 2 -56 -22C-60 -50 -40 -78 0 -78ZM0 -78C-10 -60 -12 -40 -11 -20C-10 4 -6 16 -4 32H4C6 16 10 4 11 -20C12 -40 10 -60 0 -78ZM0 -78C30 -70 34 -44 32 -20C30 4 16 16 9 32H14C24 14 52 2 56 -22C60 -50 40 -78 0 -78Z"; put("r", g1);
    put("k", "M30 -68C40 -50 40 -8 12 32H14C24 14 52 2 56 -22C59 -44 48 -62 30 -68Z", "h"); put("k", env + g1, "s2.2");
    all("M-55 -28Q0 -8 55 -28L54 -14Q0 6 -54 -14Z"); put("k", "M-55 -28Q0 -8 55 -28L54 -14Q0 6 -54 -14Z"); put("k", star(-28, -14, 5) + star(0, -11, 5) + star(28, -14, 5), "ko");
    put("k", "M-13 32L-8 44M13 32L8 44M0 32V44", "s2"); all("M-11 44H11L8 58H-8Z"); put("y", "M-11 44H11L8 58H-8Z"); put("k", "M-11 44H11L8 58H-8ZM-10 49H10M-5 45V57M5 45V57", "s2"); end();
    txt("k", 0, 91, 25, "ลอยลม"); 
  },
  () => { // 6 bicycle
    const end = frame("y", "k", "สองล้อ", "ไม้ขีดไฟ ๔๐ ก้าน");
    put("y", `M-122 52H122V-76H-122Z`, "ko"); put("y", "M-122 52V26Q-80 6 -30 22T122 8V52Z"); put("y", C(74, -44, 18)); put("k", "M-122 52H122", "s2.6");
    const wx = [-50, 52], wy = 18, q = 33;
    for (const x of wx) { let s = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2; s += `M${x} ${wy}L${f(x + Math.cos(a) * q)} ${f(wy + Math.sin(a) * q)}`; } put("k", s, "s.9"); put("k", C(x, wy, q), "s4"); put("k", C(x, wy, 4)); }
    put("r", "M-50 18L-22 -28L-6 20ZM-22 -28H32L-6 20M52 18L30 -40", "s6"); put("r", "M-27 -40L-6 20", "s5");
    put("k", "M-40 -42Q-28 -48 -14 -43", "s7"); put("k", "M30 -40L27 -50H40Q48 -48 44 -40M-6 20L2 34M-3 34H8M-6 20L-14 6M-20 6H-9", "s3.6"); put("k", C(-6, 20, 8), "s3"); put("k", "M-50 14L-6 12M-50 22L-6 28", "s1.6");
    const bk = "M42 -32H74L70 -12H46Z"; all(bk); put("y", bk, "h"); put("k", bk + "M43 -25H72M45 -18H71M52 -32L53 -12M60 -32V-12M67 -32L65 -12", "s2"); all(C(52, -40, 7) + C(64, -41, 7)); put("r", C(52, -40, 7) + C(64, -41, 7)); put("k", "M46 -34L42 -44M58 -34L58 -48M70 -34L75 -44", "s2.4"); end();
  },
  () => { // 7 hand striking a match
    const end = frame("k", "r", "ก้านเดียวติด", "");
    put("k", rays(20, -48, 20, 110, 0.1), "ko"); put("y", rays(20, -48, 20, 110, 0.1)); all(B(-122, 40, 244, 22)); put("k", B(-122, 40, 244, 22)); 
    const fl = "M20 -98C38 -76 52 -62 44 -40C38 -26 4 -26 -2 -42C-8 -58 6 -66 8 -78C14 -74 16 -70 16 -66C24 -74 24 -86 20 -98Z"; all(fl); put("y", fl); put("r", fl); put("k", fl, "s2.4"); const f2 = "M22 -70C32 -58 36 -50 32 -42C28 -34 14 -34 10 -42C8 -52 18 -54 22 -70Z"; put("r", f2, "ko");
    const st = "M17 -40H25L24 34H16Z"; all(st); put("k", st, "s2.2"); all(C(21, -38, 7)); put("r", C(21, -38, 7)); put("k", C(21, -38, 7), "s2.2");
    // fist from the left: cuff, back of the hand, thumb and forefinger on the stick
    const hand = "M-122 14L-66 0C-48 -10 -30 -14 -14 -14L22 -10C32 -8 32 4 22 5L6 5C16 6 22 10 20 17C19 22 14 23 8 22C14 26 14 34 6 36C0 37 -8 36 -14 34C-10 42 -16 50 -26 48L-62 44L-122 56Z";
    all(hand); put("y", hand, "h"); put("k", hand, "s2.6"); put("k", "M6 5C-4 6 -14 4 -20 2M8 22C-2 22 -12 20 -18 17M-14 34C-20 34 -26 32 -30 29", "s2.4");
    const th = "M-40 6C-26 -4 -8 -6 8 -4C18 -2 26 0 28 8C28 14 22 15 14 13C2 12 -8 14 -20 20"; put("k", th, "s2.6");
    const cf = "M-122 6L-76 -4L-68 46L-122 60Z"; all(cf); put("r", cf); put("k", cf, "s2.6"); all(C(-82, 34, 4.5)); end();
  },
  () => { // 8 pineapple
    const end = frame("y", "r", "สับปะรดทอง", "");
    put("y", C(0, -8, 84), "ko"); put("y", C(0, -8, 84), "h"); put("r", star(0, -8, 92, 28, 0.9) , "s2");
    const lv = [["M0 -28C-10 -46 -8 -74 0 -94C8 -74 10 -46 0 -28Z"], ["M-6 -28C-28 -40 -38 -60 -36 -82C-18 -72 -6 -50 -2 -28Z"], ["M6 -28C28 -40 38 -60 36 -82C18 -72 6 -50 2 -28Z"], ["M-10 -26C-34 -28 -50 -42 -56 -60C-34 -56 -14 -44 -4 -28Z"], ["M10 -26C34 -28 50 -42 56 -60C34 -56 14 -44 4 -28Z"]];
    for (const [d] of lv.reverse()) { all(d); put("k", d); put("k", d, "ks1.8"); }
    const pn = "M0 -30C28 -30 38 -8 38 14C38 40 24 57 0 57C-24 57 -38 40 -38 14C-38 -8 -28 -30 0 -30Z"; all(pn); put("y", pn); put("k", "M12 -28C32 -24 38 -8 38 14C38 40 24 57 0 57C26 44 28 0 12 -28Z", "h");
    plate.r.push(`<g clip-path="url(#pn)">`); let g = ""; for (let i = -7; i < 8; i++) g += `M${i * 15 - 60} -40l120 110M${i * 15 + 60} -40l-120 110`; put("r", g, "s2.6"); plate.r.push("</g>");
    let dt = ""; for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) { const x = i * 15 + (j % 2) * 7.5, y = -20 + j * 13.75; if ((x / 34) ** 2 + ((y - 13) / 40) ** 2 < 0.9) dt += C(x, y + 1.6, 1.8); } put("k", dt); put("k", pn, "s2.6"); end();
  },
  () => { // 9 lighthouse
    const end = frame("r", "k", "ประภาคาร", "");
    put("r", "M4 -60L-131 -104V-30ZM4 -60L131 -104V-30Z", "ko"); put("y", "M4 -60L-131 -104V-30ZM4 -60L131 -104V-30Z");
    put("k", "M-122 62V34Q-108 22 -94 34T-66 34T-38 34T-10 34T18 34T46 34T74 34T102 34T130 34V62Z"); put("r", "M-122 62V34H122V62Z", "ko");
    const rk = "M-46 62C-44 44 -30 34 -14 36H26C42 34 54 46 58 62Z"; all(rk); put("k", rk, "h"); put("k", rk, "s2.4");
    const tw = "M-12 -44H20L30 40H-22Z"; all(tw); put("r", "M-14 -28H22L24.5 -8H-16.500ZM-18.5 10H27L29 30H-21Z"); put("k", "M10 -44H20L30 40H14Z", "h"); put("k", tw, "s2.4");
    const gl = "M-9 -72H17V-50H-9Z"; all(gl); put("y", gl); put("k", gl + "M4 -72V-50", "s2.4"); put("k", B(-18, -50, 44, 6)); put("k", "M-14 -72H22L4 -90Z"); put("k", "M1 40V26Q5 20 9 26V40ZM2 -20h6v8h-6ZM2 0h6v8h-6Z"); 
    put("k", "M-122 48q8 -6 16 0t16 0t16 0M66 50q8 -6 16 0t16 0t16 0", "ks2.2"); end();
  },
  () => { // 10 swallow
    const end = frame("y", "k", "นางแอ่นมาเยือน", "ไม้ขีดไฟ ชั้นดี");
    put("y", "M-122 58H122V-72H-122Z", "ko"); put("r", C(-46, 14, 42)); put("k", "M-122 40H-4M24 40H122M-122 50H-40M-20 50H122", "s2");
    const bd = "M-64 -8C-54 -20 -38 -22 -24 -14C-22 -40 6 -66 56 -74C44 -50 34 -34 18 -20C40 -10 62 4 96 6C70 14 54 14 44 12C62 24 80 34 104 52C66 44 36 28 16 14C8 36 -12 50 -46 56C-34 40 -28 24 -26 10C-40 12 -52 6 -56 0Z"; all(bd); put("k", bd);
    const bl = "M-56 0C-50 -6 -40 -6 -32 -2C-14 4 0 8 16 14C0 14 -14 14 -26 10C-40 12 -52 6 -56 0Z"; put("k", bl, "ko"); const thr = "M-60 -5C-54 -10 -46 -10 -40 -4C-46 0 -52 2 -57 1Z"; put("k", thr, "ko"); put("r", thr); put("k", C(-48, -12, 1.9), "ko");
    put("k", "M-10 -14C-6 -36 14 -54 40 -64M0 -14C8 -32 20 -44 34 -52M-18 16C-18 30 -24 40 -34 48", "ks1.8"); end();
  },
  () => { // 11 snail express
    const end = frame("k", "y", "หอยทากด่วน", "");
    put("k", B(-122, -76, 244, 138), "ko"); put("k", B(-122, -76, 244, 138), "h"); put("k", "M-122 50H122V62H-122Z", ""); 
    const bd = "M-92 50C-80 36 -56 34 -30 36H44C54 30 56 8 60 -10C64 -26 88 -26 92 -8C96 10 88 26 82 36C78 46 72 50 62 50Z"; all(bd); put("y", bd); put("k", bd, "s2.6");
    put("k", "M70 -22L64 -46M82 -21L90 -44", "s3"); all(C(64, -48, 5) + C(90, -46, 5)); put("k", C(64, -48, 5) + C(90, -46, 5)); put("k", C(80, -6, 2.8)); put("k", "M80 6q6 4 10 -2", "s2.2");
    const sh = C(-2, -8, 46); all(sh); put("r", sh); put("k", sh, "s2.8");
    let sp = ""; for (let i = 0; i <= 90; i++) { const a = i * 0.165 + 0.6, q = 2 + i * 0.475; sp += `${i ? "L" : "M"}${f(-2 + Math.cos(a) * q)} ${f(-8 + Math.sin(a) * q)}`; } put("k", sp, "s3"); put("r", "M-36 -28Q-28 -42 -12 -46", "ks4");
    put("k", "M-60 -34H-104M-58 -16H-116M-60 2H-98M-64 20H-112", "s3.4"); end(); txt("k", 0, 91, 25, "หอยทากด่วน");
  },
  () => { // 12 umbrella
    const end = frame("r", "k", "ร่มเย็น", "ไม้ขีดไฟ ๔๐ ก้าน");
    let rn = ""; for (let i = 0; i < 26; i++) { const x = -116 + i * 9.3, y = -70 + ((i * 37) % 60); rn += `M${f(x)} ${y}l-5 16`; if (Math.abs(x) > 74) rn += `M${f(x)} ${y + 62}l-5 16`; } put("r", rn, "ks2.2");
    const cn = "M0 -66C-46 -66 -78 -36 -82 4Q-68 -10 -54 4Q-41 -10 -27 4Q-14 -10 0 4Q14 -10 27 4Q41 -10 54 4Q68 -10 82 4C78 -36 46 -66 0 -66Z"; all(cn); put("y", cn);
    const pl = "M0 -66C-30 -60 -52 -30 -54 4Q-41 -10 -27 4C-26 -30 -14 -56 0 -66ZM0 -66C14 -56 26 -30 27 4Q41 -10 54 4C52 -30 30 -60 0 -66Z"; put("k", pl); put("k", cn + "M0 -66C-46 -60 -80 -26 -82 4M0 -66V4", "s2.4"); put("k", "M0 -66V-76", "s4");
    put("k", "M0 2V44Q0 56 11 56T22 46", "s5"); end();
  },
];

push(`<defs>
<pattern id="hy" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="2.5" cy="2.5" r="1.6" fill="${YEL}"/></pattern>
<pattern id="hr" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="1.5" fill="${RED}"/></pattern>
<pattern id="hk" width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2.2" cy="2.2" r="1.1" fill="${NAV}"/></pattern>
<clipPath id="lb"><path d="${B(-HW, -HH, LW, LH)}"/></clipPath>
<clipPath id="pn"><path d="M0 -30C28 -30 38 -8 38 14C38 40 24 57 0 57C-24 57 -38 40 -38 14C-38 -8 -28 -30 0 -30Z"/></clipPath>
<filter id="wear" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="4" seed="12"/><feColorMatrix values="0 0 0 0 .94  0 0 0 0 .89  0 0 0 0 .77  0 0 0 -9 3.1"/></filter>
<filter id="age" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .36  0 0 0 0 .14  0 0 0 1.5 -.62"/></filter>
</defs><rect width="${W}" height="${H}" fill="${PAPER}"/>`.replace(/(\.\d)00/g, "$1"));

const GX = 20, X0 = (W - 4 * LW - 3 * GX) / 2 + HW, Y0 = (H - 3 * LH - 2 * GX) / 2 + HH - 4;
const order = [0, 1, 4, 5, 2, 7, 3, 11, 6, 8, 9, 10];
order.forEach((k, i) => {
  const x = X0 + (i % 4) * (LW + GX), y = Y0 + Math.floor(i / 4) * (LH + GX);
  for (const p of "yrk") plate[p].push(`<g transform="translate(${x} ${y})" clip-path="url(#lb)">`);
  labels[k]();
  for (const p of "yrk") plate[p].push("</g>");
});
// crop marks and registration targets, on the key plate and, out of place, on the others
const marks = [];
for (let i = 0; i < 4; i++) for (const s of [-HW, HW]) { const x = X0 + i * (LW + GX) + s; marks.push(`M${x} 12V28M${x} ${H - 28}V${H - 12}`); }
for (let j = 0; j < 3; j++) for (const s of [-HH, HH]) { const y = Y0 + j * (LH + GX) + s; marks.push(`M12 ${y}H28M${W - 28} ${y}H${W - 12}`); }
for (const p of "yrk") {
  put(p, `${C(600, 20, 7)}M588 20H612M600 8V32`, "s1.2");
  if (p === "k") put(p, marks.join(""), "s1");
  const [dx, dy] = { y: [2.6, -1.8], r: [-2, 1.6], k: [0, 0] }[p];
  push(`<g style="mix-blend-mode:multiply;isolation:isolate" transform="translate(${dx} ${dy})">${plate[p].join("\n")}</g>`);
}
push(`<rect width="${W}" height="${H}" filter="url(#wear)" opacity=".6"/><rect width="${W}" height="${H}" filter="url(#age)" opacity=".34"/>`);
push(`<text x="${W - 62}" y="${H - 14}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="${NAV}" opacity="0.4">thira-gallery · 195</text>`);

push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
