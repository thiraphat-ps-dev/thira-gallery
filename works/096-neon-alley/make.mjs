// 096 — Neon Alley
// Invented neon signs on a night brick wall: each tube is drawn three times — a wide coloured bloom,
// the coloured glass and a hot white core — and the light spills back onto the bricks. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9606;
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
const W = 1200, H = 800;
const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Neon Alley</title>
<defs>
<filter id="bloom" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="14" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feMerge><feMergeNode in="a"/><feMergeNode in="a"/><feMergeNode in="b"/></feMerge></filter>
<filter id="soft"><feGaussianBlur stdDeviation="0.6"/></filter>
<filter id="rough" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.55 -0.1"/></filter>
<radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#120a0c"/>`);

// brick wall, running bond
const BW = 66, BH = 26, MO = 4;
const bricks = [];
for (let row = 0; row * (BH + MO) < H; row++) {
  const off = row % 2 ? -(BW + MO) / 2 : 0;
  for (let x = off; x < W; x += BW + MO) {
    const base = [rr(70, 96), rr(30, 42), rr(30, 40)];
    const k = rand();
    const c = k < 0.08 ? [base[0] * 0.7, base[1] * 0.8, base[2] * 0.9] : k < 0.14 ? [base[0] * 1.15, base[1] * 1.1, base[2]] : base;
    bricks.push(`<rect x="${x.toFixed(0)}" y="${row * (BH + MO)}" width="${BW}" height="${BH}" rx="1.5" fill="${hex(c)}"/>`);
  }
}
out.push(`<rect width="${W}" height="${H}" fill="#2a2224"/>`, `<g>${bricks.join("")}</g>`, `<rect width="${W}" height="${H}" filter="url(#rough)"/>`, `<rect width="${W}" height="${H}" fill="#0a0408" opacity="0.42"/>`);

// --- signs. Each: { id, color, glyph markup (strokes), x, y }
const signs = [];
const F = (fam, size, weight = 400, style = "normal") => `font-family="${fam}" font-size="${size}" font-weight="${weight}" font-style="${style}"`;
signs.push({ color: "#ff3fa4", pool: [330, 250, 330], body: `<text x="330" y="290" text-anchor="middle" ${F("Georgia, serif", 150, 400, "italic")} stroke-width="5">ราตรี</text>` });
signs.push({ color: "#3ff0ff", pool: [880, 200, 300], body: `<text x="880" y="235" text-anchor="middle" ${F("Helvetica Neue, Helvetica, Arial, sans-serif", 86, 700)} letter-spacing="8" stroke-width="4">SOUP</text><text x="880" y="318" text-anchor="middle" ${F("Helvetica Neue, Helvetica, Arial, sans-serif", 46, 400)} letter-spacing="12" stroke-width="3">TILL·DAWN</text>` });
// bowl icon with steam
signs.push({ color: "#ffd23f", pool: [880, 480, 240], body: `<path d="M790 460h180a90 70 0 0 1 -180 0Z" stroke-width="5"/><path d="M820 545h120" stroke-width="5"/><path d="M835 440c-12-20 12-30 0-52M880 440c-12-20 12-30 0-52M925 440c-12-20 12-30 0-52" stroke-width="4.5"/><path d="M930 380l70-60M945 392l70-58" stroke-width="4"/>` });
// arrow with dots
let dots = "";
for (let i = 0; i < 9; i++) dots += `<circle cx="${130 + i * 34}" cy="560" r="5" stroke-width="3"/>`;
signs.push({ color: "#7dff6a", pool: [300, 560, 250], body: `<path d="M120 520h290l-20-30 80 70-80 70 20-30H120Z" stroke-width="4.5"/>${dots}<text x="270" y="660" text-anchor="middle" ${F("Helvetica Neue, Helvetica, Arial, sans-serif", 40, 700)} letter-spacing="10" stroke-width="2.5">ALLEY 9</text>` });
// crescent moon + star
signs.push({ color: "#b38bff", pool: [600, 560, 160], body: `<path d="M640 500a70 70 0 1 0 0 130a54 54 0 1 1 0-130Z" stroke-width="4.5"/><text x="690" y="540" ${F("Helvetica Neue, Helvetica, Arial, sans-serif", 34, 700)} stroke-width="2.5">z</text><text x="712" y="512" ${F("Helvetica Neue, Helvetica, Arial, sans-serif", 24, 700)} stroke-width="2">z</text>` });

// light pools on the wall
for (const s of signs) out.push(`<circle cx="${s.pool[0]}" cy="${s.pool[1]}" r="${s.pool[2]}" fill="${s.color}" opacity="0.24" filter="url(#bloomwide)"/>`);
out.push(`<defs><filter id="bloomwide" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter></defs>`);

// mounting: backing rails and wires
out.push(`<g stroke="#0c0809" stroke-width="3" fill="none" opacity="0.85">
<path d="M150 330h360M720 350h330M760 600h240M110 690h330M530 650h150"/>
<path d="M480 330c10 120-40 200 10 470M1000 350c20 130 120 150 90 450M580 650c-20 50 10 100-10 150"/></g>
<rect x="1060" y="600" width="60" height="80" rx="4" fill="#1b1416" stroke="#3a2e30"/><text x="1090" y="645" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="#6a5a5c">15kV</text>`);

// tubes: bloom, glass, core
signs.forEach((s, i) => {
  out.push(`<g fill="none" stroke="${s.color}" stroke-linecap="round" stroke-linejoin="round" filter="url(#bloom)" opacity="0.9">${s.body}</g>`);
  out.push(`<g fill="none" stroke="${s.color}" stroke-linecap="round" stroke-linejoin="round">${s.body}</g>`);
  out.push(`<g fill="none" stroke="#fff" stroke-opacity="0.75" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 0)" style="stroke-width:1.4px">${s.body}</g>`);
});
// one dead tube segment: the last dot of the arrow, dark glass
out.push(`<circle cx="${130 + 8 * 34}" cy="560" r="5" fill="none" stroke="#3a3040" stroke-width="3.5"/>`);

// rain-wet ground reflection hint at the bottom
out.push(`<rect y="740" width="${W}" height="60" fill="#070405" opacity="0.6"/>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#fff" opacity="0.4">thira-gallery · 096</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
