// 075 — Soi After Midnight
// Neon-noir flat vector: a Bangkok side street at night. Shophouses with seeded shutters,
// signs and AC units, a tangle of overhead wires, a tuk-tuk and a noodle cart, all lit by
// blurred-glow neon and mirrored in the wet road.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7505;
const W = 1200, H = 800, CURB = 540;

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

const NEON = ["#ff3d8b", "#29e3d8", "#ffcf3d", "#9d6bff", "#ff7a3d", "#5dff8f"];
const scene = []; // everything that is reflected in the road
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Soi After Midnight</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0a1f"/><stop offset="1" stop-color="#2b1647"/></linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1430"/><stop offset="1" stop-color="#0c0918"/></linearGradient>
  <linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.55"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.8" stop-color="#000"/></linearGradient>
  <mask id="refl"><rect y="${CURB}" width="${W}" height="${H - CURB}" fill="url(#fade)"/></mask>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5 14"/></filter>
  <filter id="steam"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<rect width="${W}" height="${CURB}" fill="url(#sky)"/>`);

// Distant tower silhouettes with sparse windows
for (let x = -20; x < W; x += r(60, 110)) {
  const h = r(160, 330), w = r(50, 90);
  scene.push(`<rect x="${f(x)}" y="${f(CURB - 200 - h)}" width="${f(w)}" height="${f(h + 200)}" fill="#22183a"/>`);
  for (let k = 0; k < 6; k++) scene.push(`<rect x="${f(x + r(6, w - 12))}" y="${f(CURB - 200 - h + r(10, h))}" width="5" height="7" fill="#ffcf8a" opacity="0.6"/>`);
}

// Shophouses: a row of narrow two-storey units
let x = -10;
const signs = ["ข้าวมันไก่", "ก๋วยเตี๋ยว", "เปิด 24 ชม.", "ร้านตัดผม", "โจ๊ก", "ชา กาแฟ", "ซ่อมมือถือ"];
let si = 0;
while (x < W) {
  const w = r(150, 200), top = r(150, 210);
  const wall = pick(["#3a2a55", "#33264d", "#412b52", "#2e2446"]);
  scene.push(`<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(CURB - top)}" fill="${wall}"/>`);
  scene.push(`<rect x="${f(x)}" y="${f(top - 10)}" width="${f(w)}" height="10" fill="#241a38"/>`);
  // upper windows with louvres; some lit
  for (let k = 0; k < 2; k++) {
    const wx = x + 18 + k * (w / 2 - 6), ww = w / 2 - 30;
    const lit = rand() < 0.55;
    scene.push(`<rect x="${f(wx)}" y="${f(top + 30)}" width="${f(ww)}" height="80" fill="${lit ? "#ffb56b" : "#1b1430"}"/>`);
    for (let y = top + 38; y < top + 108; y += 10) scene.push(`<rect x="${f(wx)}" y="${f(y)}" width="${f(ww)}" height="3" fill="${wall}" opacity="0.8"/>`);
    if (rand() < 0.4) scene.push(`<rect x="${f(wx + ww - 30)}" y="${f(top + 116)}" width="34" height="22" rx="2" fill="#8d86a3"/><circle cx="${f(wx + ww - 13)}" cy="${f(top + 127)}" r="7" fill="#5a5370"/>`);
  }
  // balcony rail
  scene.push(`<rect x="${f(x + 8)}" y="${f(top + 150)}" width="${f(w - 16)}" height="6" fill="#1e1632"/>`);
  for (let bx = x + 12; bx < x + w - 10; bx += 12) scene.push(`<rect x="${f(bx)}" y="${f(top + 150)}" width="3" height="30" fill="#1e1632"/>`);
  // ground floor: shutter or open shop
  const gy = top + 200;
  if (rand() < 0.45) {
    scene.push(`<rect x="${f(x + 10)}" y="${f(gy)}" width="${f(w - 20)}" height="${f(CURB - gy)}" fill="#5b5676"/>`);
    for (let y = gy + 6; y < CURB; y += 9) scene.push(`<rect x="${f(x + 10)}" y="${f(y)}" width="${f(w - 20)}" height="2" fill="#46415f"/>`);
  } else {
    scene.push(`<rect x="${f(x + 10)}" y="${f(gy)}" width="${f(w - 20)}" height="${f(CURB - gy)}" fill="#ffdc9e"/>`);
    scene.push(`<rect x="${f(x + 20)}" y="${f(gy + 40)}" width="${f(w - 40)}" height="8" fill="#c48a52"/>`);
    for (let k = 0; k < 4; k++) scene.push(`<rect x="${f(x + 24 + k * (w - 48) / 4)}" y="${f(gy + 22)}" width="14" height="18" rx="3" fill="${pick(["#e45b5b", "#5bb0e4", "#f0f0f0", "#6cc06c"])}"/>`);
  }
  // neon sign with Thai lettering
  const c = NEON[si % NEON.length], txt = signs[si++ % signs.length];
  const sw = Math.min(w - 30, 20 + txt.length * 15);
  const sy = gy - 36, scx = Math.min(x + w / 2, W - sw / 2 - 12);
  scene.push(`<g filter="url(#glow)"><rect x="${f(scx - sw / 2)}" y="${f(sy)}" width="${f(sw)}" height="30" rx="8" fill="#140d24" stroke="${c}" stroke-width="3"/>
<text x="${f(scx)}" y="${f(sy + 21)}" text-anchor="middle" font-family="Thonburi, 'Noto Sans Thai', sans-serif" font-size="17" font-weight="700" fill="${c}">${txt}</text></g>`);
  x += w + r(2, 8);
}

// Overhead wires sagging across the soi
const wires = [];
for (let i = 0; i < 9; i++) {
  const y0 = r(30, 140), y1 = r(30, 140), sag = r(30, 90);
  wires.push(`<path d="M-10 ${f(y0)} Q600 ${f((y0 + y1) / 2 + sag)} ${W + 10} ${f(y1)}" fill="none" stroke="#0a0714" stroke-width="${f(r(1.5, 3.5))}"/>`);
}
out.push(`<g>${scene.join("")}</g>`);

// Pole with a transformer and a cable bundle
out.push(`<rect x="1040" y="40" width="16" height="${CURB - 40}" fill="#120c22"/><rect x="1015" y="90" width="66" height="10" fill="#120c22"/><rect x="1024" y="110" width="22" height="40" rx="4" fill="#3d3554"/>`);
out.push(wires.join(""));
out.push(`<path d="M1048 160 q-36 50 -8 110 q10 24 -10 40" fill="none" stroke="#0a0714" stroke-width="8"/>`);

// Road + kerb + reflection of the whole street, blurred and faded
out.push(`<rect y="${CURB}" width="${W}" height="${H - CURB}" fill="url(#road)"/>
<rect y="${CURB}" width="${W}" height="8" fill="#4a3d66"/>
<g mask="url(#refl)" opacity="0.5"><g filter="url(#blur)" transform="translate(0 ${CURB * 2 + 16}) scale(1 -1)">${scene.join("")}</g></g>`);
// puddle glints
for (let i = 0; i < 26; i++) out.push(`<rect x="${f(r(0, W))}" y="${f(r(CURB + 30, H - 10))}" width="${f(r(20, 90))}" height="2" rx="1" fill="${pick(NEON)}" opacity="${f(r(0.15, 0.4))}"/>`);
out.push(`<path d="M0 ${CURB + 130} H${W}" stroke="#ffffff" stroke-width="4" stroke-dasharray="60 50" opacity="0.15"/>`);

// Noodle cart (left)
out.push(`<g>
<path d="M60 430 Q160 380 260 430 Z" fill="#e2463f"/><path d="M95 430 Q160 395 225 430" fill="#f3f0e6" opacity="0.9"/>
<rect x="156" y="430" width="6" height="70" fill="#1b1430"/>
<rect x="70" y="500" width="200" height="70" rx="6" fill="#c9d7e0"/><rect x="70" y="500" width="200" height="12" fill="#e6eef3"/>
<rect x="90" y="520" width="70" height="36" fill="#5f7d8e"/><rect x="175" y="520" width="80" height="36" fill="#ffe3a8"/>
<circle cx="90" cy="590" r="18" fill="#0f0b1a"/><circle cx="250" cy="590" r="18" fill="#0f0b1a"/><circle cx="90" cy="590" r="6" fill="#6a6380"/><circle cx="250" cy="590" r="6" fill="#6a6380"/>
<circle cx="170" cy="470" r="12" fill="#ffe08a" filter="url(#glow)"/>
</g>
<g filter="url(#steam)" fill="#fff" opacity="0.25"><circle cx="120" cy="480" r="16"/><circle cx="110" cy="450" r="20"/><circle cx="128" cy="414" r="18"/></g>`);

// Tuk-tuk (right of centre), with headlight beam
const T = 640, TY = 640;
out.push(`<path d="M${T - 110} ${TY - 40} L${T - 520} ${TY - 110} L${T - 520} ${TY + 60} Z" fill="url(#beam)"/>
<g>
<ellipse cx="${T + 40}" cy="${TY + 34}" rx="190" ry="14" fill="#000" opacity="0.4"/>
<path d="M${T - 40} ${TY - 170} H${T + 210} Q${T + 230} ${TY - 170} ${T + 230} ${TY - 150} V${TY - 140} H${T - 60} Z" fill="#ff3d8b"/>
<path d="M${T - 46} ${TY - 166} H${T + 220}" stroke="#ffd1e3" stroke-width="3"/>
<rect x="${T + 200}" y="${TY - 145}" width="10" height="120" fill="#1e1632"/>
<rect x="${T + 60}" y="${TY - 145}" width="8" height="110" fill="#1e1632"/>
<path d="M${T - 50} ${TY - 145} L${T - 100} ${TY - 60} L${T - 120} ${TY} H${T - 30} L${T - 20} ${TY - 145} Z" fill="#1fb8ae"/>
<path d="M${T - 46} ${TY - 140} L${T - 88} ${TY - 70} H${T - 34} Z" fill="#a8f0ff" opacity="0.55"/>
<path d="M${T - 30} ${TY - 40} H${T + 240} Q${T + 255} ${TY - 40} ${T + 255} ${TY - 20} V${TY + 10} H${T - 120} V${TY - 10} Z" fill="#1fb8ae"/>
<rect x="${T + 70}" y="${TY - 75}" width="130" height="38" rx="10" fill="#7a1f4f"/>
<rect x="${T - 120}" y="${TY - 4}" width="370" height="8" fill="#ffd34d"/>
<circle cx="${T - 116}" cy="${TY - 30}" r="11" fill="#fff6cf" filter="url(#glow)"/>
<rect x="${T + 247}" y="${TY - 30}" width="10" height="16" fill="#ff3030" filter="url(#glow)"/>
<path d="M${T - 20} ${TY - 70} q30 -10 40 10" stroke="#1e1632" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="${T + 10}" cy="${TY - 92}" r="14" fill="#1e1632"/><path d="M${T - 6} ${TY - 78} h34 v40 h-34 z" fill="#1e1632"/>
</g>`);
for (const [wx, wr] of [[T - 80, 30], [T + 190, 34]]) out.push(`<circle cx="${wx}" cy="${TY + 18}" r="${wr}" fill="#0b0814"/><circle cx="${wx}" cy="${TY + 18}" r="${wr * 0.45}" fill="#8d86a3"/><circle cx="${wx}" cy="${TY + 18}" r="${wr * 0.15}" fill="#0b0814"/>`);
// reflection of the tuk-tuk lights
out.push(`<g filter="url(#blur)" opacity="0.6"><rect x="${T - 124}" y="${TY + 50}" width="16" height="70" fill="#fff6cf"/><rect x="${T + 247}" y="${TY + 50}" width="10" height="60" fill="#ff3030"/><rect x="${T - 40}" y="${TY + 60}" width="260" height="20" fill="#ff3d8b" opacity="0.6"/></g>`);

// A street cat on the kerb
out.push(`<g fill="#0d0a18" transform="translate(940 ${CURB + 4})"><ellipse cx="0" cy="-16" rx="26" ry="16"/><circle cx="24" cy="-34" r="12"/><path d="M16 -42 l2 -14 l8 10 z M28 -44 l6 -12 l4 14 z"/><path d="M-24 -14 q-26 -6 -20 -36" stroke="#0d0a18" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="28" cy="-35" r="2.5" fill="#ffe14d"/></g>`);

out.push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 075</text>`);
out.push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
