// 098 — Circuit Garden
// A printed circuit board for a device that does not exist: octilinear traces routed on a 10 px grid
// (no two traces share a cell or cross diagonally), ending in vias, around a QFP, SOICs and passives,
// under green solder mask with gold pads and white silkscreen. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9808;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const ri = (a, b) => Math.floor(a + rand() * (b - a + 1));
const W = 1200, H = 800, S = 10, GW = W / S, GH = H / S;
const occ = new Uint8Array(GW * GH);
const diag = new Set();
const free = (i, j) => i >= 3 && j >= 3 && i < GW - 3 && j < GH - 3 && !occ[j * GW + i];
const mark = (i, j) => { if (i >= 0 && j >= 0 && i < GW && j < GH) occ[j * GW + i] = 1; };
const keepout = (x0, y0, x1, y1) => { for (let j = Math.floor(y0 / S); j <= Math.ceil(y1 / S); j++) for (let i = Math.floor(x0 / S); i <= Math.ceil(x1 / S); i++) mark(i, j); };
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

const pads = [], silk = [], bodies = [], vias = [], traces = [];
const C = (i) => i * S + S / 2;

// --- components
// QFP-48 in the middle
const Q = { x: 500, y: 290, w: 180, h: 180 };
keepout(Q.x - 30, Q.y - 30, Q.x + Q.w + 30, Q.y + Q.h + 30);
bodies.push(`<rect x="${Q.x}" y="${Q.y}" width="${Q.w}" height="${Q.h}" rx="4" fill="#1b1b1e"/><circle cx="${Q.x + 20}" cy="${Q.y + 20}" r="6" fill="#2a2a2e"/><text x="${Q.x + Q.w / 2}" y="${Q.y + Q.h / 2 - 4}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15" fill="#8d8d93">LT-4807</text><text x="${Q.x + Q.w / 2}" y="${Q.y + Q.h / 2 + 16}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="#6a6a70">2652 A1</text>`);
silk.push(`<rect x="${Q.x - 26}" y="${Q.y - 26}" width="${Q.w + 52}" height="${Q.h + 52}" fill="none"/><text x="${Q.x - 26}" y="${Q.y - 34}">U1</text><circle cx="${Q.x - 34}" cy="${Q.y - 14}" r="3" fill="#f2f2ea"/>`);
const starts = [];
for (let k = 0; k < 12; k++) {
  const p = Q.x + 15 + k * 15;
  const q = Q.y + 15 + k * 15;
  pads.push([p - 3, Q.y - 22, 6, 20], [p - 3, Q.y + Q.h + 2, 6, 20], [Q.x - 22, q - 3, 20, 6], [Q.x + Q.w + 2, q - 3, 20, 6]);
}
// pin-exit fanouts on the grid: every pin gets a short stub to the grid, then routes outward
for (let k = 0; k < 12; k++) {
  const gi = Math.round((Q.x + 15 + k * 15 - S / 2) / S), gj = Math.round((Q.y + 15 + k * 15 - S / 2) / S);
  if (k % 3 === 2) continue; // not every pin is connected
  starts.push({ i: gi, j: Math.floor((Q.y - 30) / S) - 1, d: 6, from: [Q.x + 15 + k * 15, Q.y - 22] });
  starts.push({ i: gi, j: Math.ceil((Q.y + Q.h + 30) / S) + 1, d: 2, from: [Q.x + 15 + k * 15, Q.y + Q.h + 22] });
  starts.push({ i: Math.floor((Q.x - 30) / S) - 1, j: gj, d: 4, from: [Q.x - 22, Q.y + 15 + k * 15] });
  starts.push({ i: Math.ceil((Q.x + Q.w + 30) / S) + 1, j: gj, d: 0, from: [Q.x + Q.w + 22, Q.y + 15 + k * 15] });
}
// SOIC-8 ×3
function soic(x, y, name, rot) {
  keepout(x - 20, y - 20, x + 90, y + 70);
  bodies.push(`<rect x="${x}" y="${y}" width="70" height="50" rx="3" fill="#1b1b1e"/><circle cx="${x + 10}" cy="${y + 40}" r="3" fill="#2a2a2e"/>`);
  silk.push(`<text x="${x}" y="${y - 22}">${name}</text>`);
  for (let k = 0; k < 4; k++) {
    pads.push([x + 6 + k * 17, y - 16, 8, 14], [x + 6 + k * 17, y + 52, 8, 14]);
    const gi = Math.round((x + 10 + k * 17 - S / 2) / S);
    starts.push({ i: gi, j: Math.floor((y - 20) / S) - 1, d: 6, from: [x + 10 + k * 17, y - 16] });
    starts.push({ i: gi, j: Math.ceil((y + 70) / S) + 1, d: 2, from: [x + 10 + k * 17, y + 66] });
  }
}
soic(200, 150, "U2"); soic(900, 160, "U3"); soic(880, 560, "U4");
// passives (0805): pad pairs
const passives = [[250, 420, "R1", 0], [250, 480, "R2", 0], [330, 600, "C1", 1], [370, 600, "C2", 1], [760, 120, "R7", 0], [1000, 400, "C9", 1], [1040, 400, "R12", 1], [420, 140, "R4", 0], [140, 620, "C5", 0], [720, 640, "R9", 0]];
for (const [x, y, n, v] of passives) {
  keepout(x - 14, y - 14, x + (v ? 14 : 44), y + (v ? 44 : 14));
  if (v) { pads.push([x - 6, y - 6, 12, 10], [x - 6, y + 26, 12, 10]); bodies.push(`<rect x="${x - 5}" y="${y + 4}" width="10" height="22" fill="${n[0] === "C" ? "#b89568" : "#1b1b1e"}"/>`); silk.push(`<text x="${x + 12}" y="${y + 20}" font-size="11">${n}</text>`); starts.push({ i: Math.round((x - S / 2) / S), j: Math.floor((y - 14) / S) - 1, d: 6, from: [x, y - 6] }, { i: Math.round((x - S / 2) / S), j: Math.ceil((y + 44) / S), d: 2, from: [x, y + 36] }); }
  else { pads.push([x - 6, y - 6, 10, 12], [x + 26, y - 6, 10, 12]); bodies.push(`<rect x="${x + 4}" y="${y - 5}" width="22" height="10" fill="${n[0] === "C" ? "#b89568" : "#1b1b1e"}"/>`); silk.push(`<text x="${x}" y="${y - 12}" font-size="11">${n}</text>`); starts.push({ i: Math.floor((x - 14) / S) - 1, j: Math.round((y - S / 2) / S), d: 4, from: [x - 6, y] }, { i: Math.ceil((x + 44) / S), j: Math.round((y - S / 2) / S), d: 0, from: [x + 36, y] }); }
}
// electrolytic capacitor + crystal
keepout(1030, 210, 1130, 310);
bodies.push(`<circle cx="1080" cy="260" r="42" fill="#20303f"/><circle cx="1080" cy="260" r="36" fill="#2b4256"/><path d="M1080 230v60M1050 260h60" stroke="#3c5870" stroke-width="2"/>`);
silk.push(`<circle cx="1080" cy="260" r="48" fill="none"/><path d="M1032 230h10M1037 225v10"/><text x="1036" y="200">C3  470µ</text>`);
keepout(380, 470, 470, 530);
bodies.push(`<rect x="388" y="482" width="74" height="34" rx="17" fill="#c9c9c4"/><rect x="394" y="487" width="62" height="24" rx="12" fill="#e2e2dc"/>`);
silk.push(`<text x="390" y="472">Y1 16M</text>`);
pads.push([380, 492, 10, 14], [460, 492, 10, 14]);
// pin header
keepout(140, 300, 190, 410);
for (let k = 0; k < 5; k++) for (let m = 0; m < 2; m++) pads.push(["ring", 150 + m * 25, 310 + k * 22, k === 0 && m === 0]);
silk.push(`<rect x="137" y="297" width="51" height="111" fill="none"/><text x="136" y="290">J1</text>`);
// edge connector fingers at the bottom
const fingers = [];
for (let k = 0; k < 18; k++) { const x = 330 + k * 30; fingers.push(`<rect x="${x}" y="712" width="18" height="70" rx="2"/>`); keepout(x - 4, 700, x + 22, 800); starts.push({ i: Math.round((x + 9 - S / 2) / S), j: 68, d: 6, from: [x + 9, 712] }); }
// mounting holes
for (const [x, y] of [[60, 60], [1140, 60], [60, 740], [1140, 740]]) keepout(x - 40, y - 40, x + 40, y + 40);

keepout(70, 670, 340, 735); keepout(890, 680, 1110, 735); keepout(1030, 185, 1120, 205);
// --- routing
function route(st, maxLen) {
  let { i, j, d } = st;
  if (!free(i, j)) return;
  const pts = [[st.from[0], st.from[1]], [C(i), C(j)]];
  mark(i, j);
  let run = 0, len = 0;
  while (len < maxLen) {
    const opts = [];
    if (run >= 2) opts.push((d + 1) % 8, (d + 7) % 8);
    opts.sort(() => rand() - 0.5);
    const order = rand() < 0.86 ? [d, ...opts] : [...opts, d];
    let moved = false;
    for (const nd of order) {
      const [dx, dy] = DIRS[nd];
      const ni = i + dx, nj = j + dy;
      if (!free(ni, nj)) continue;
      if (dx && dy) {
        const key = `${Math.min(i, ni)},${Math.min(j, nj)}`;
        if (diag.has(key)) continue;
        if (!free(i + dx, j) && !free(i, j + dy) && false) continue;
        diag.add(key);
      }
      if (nd !== d) { pts.push([C(i), C(j)]); run = 0; }
      d = nd; i = ni; j = nj; mark(i, j); run++; len++; moved = true; break;
    }
    if (!moved) break;
  }
  pts.push([C(i), C(j)]);
  if (len > 3) {
    traces.push("M" + pts.map((p) => `${p[0]} ${p[1]}`).join("L"));
    vias.push([C(i), C(j)]);
    for (const [dx, dy] of DIRS) mark(i + dx, j + dy);
  }
}
starts.sort(() => rand() - 0.5);
for (const st of starts) route(st, ri(8, 46));
// extra nets between vias, to fill the quiet areas
for (let n = 0; n < 260; n++) {
  const i = ri(4, GW - 5), j = ri(4, GH - 5);
  if (!free(i, j)) continue;
  let ok = true; for (const [dx, dy] of DIRS) if (!free(i + dx, j + dy)) ok = false;
  if (!ok) continue;
  vias.push([C(i), C(j)]);
  route({ i, j, d: ri(0, 3) * 2, from: [C(i), C(j)] }, ri(10, 40));
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Circuit Garden</title>
<defs>
<radialGradient id="mask" cx="0.45" cy="0.4" r="0.8"><stop offset="0" stop-color="#18603a"/><stop offset="1" stop-color="#0b3a22"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d27c"/><stop offset="0.5" stop-color="#c99a3c"/><stop offset="1" stop-color="#e8c066"/></linearGradient>
<filter id="tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0.1 0 0 0 0 0.05 0 0 0 0.25 0"/></filter>
<filter id="lift" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-opacity="0.45"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#mask)"/>
<rect width="${W}" height="${H}" filter="url(#tex)"/>`);
// copper under mask: shadow, body, highlight
const T = traces.join("");
out.push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${T}" stroke="#062614" stroke-width="5" transform="translate(1 1.5)" opacity="0.55"/><path d="${T}" stroke="#2f9358" stroke-width="4"/><path d="${T}" stroke="#5cc785" stroke-width="1.1" opacity="0.6" transform="translate(-0.6 -0.6)"/></g>`);
// vias
out.push(`<g>${vias.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="url(#gold)"/><circle cx="${x}" cy="${y}" r="2.3" fill="#081a10"/>`).join("")}</g>`);
// pads
out.push(`<g fill="url(#gold)">${pads.map((p) => (p[0] === "ring" ? (p[3] ? `<rect x="${p[1] - 8}" y="${p[2] - 8}" width="16" height="16"/><circle cx="${p[1]}" cy="${p[2]}" r="4" fill="#081a10"/>` : `<circle cx="${p[1]}" cy="${p[2]}" r="8"/><circle cx="${p[1]}" cy="${p[2]}" r="4" fill="#081a10"/>`) : `<rect x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" rx="1"/>`)).join("")}</g>`);
out.push(`<g fill="url(#gold)">${fingers.join("")}</g>`);
// pin header plastic + pins
out.push(`<g filter="url(#lift)">${bodies.join("")}</g>`);
// silkscreen
out.push(`<g fill="#f2f2ea" stroke="#f2f2ea" stroke-width="1.3" font-family="ui-monospace, Menlo, monospace" font-size="13" opacity="0.92"><g stroke="none">${silk.filter((s) => s.startsWith("<text")).join("")}</g><g fill="none">${silk.filter((s) => !s.startsWith("<text")).join("")}</g>
<g stroke="none"><text x="80" y="700" font-size="22" letter-spacing="3">LANTERN-CTRL</text><text x="80" y="724" font-size="13">rev B · 2026 · 4-layer · 1.6 mm</text><text x="900" y="700" font-size="13">↑ THIS SIDE UP</text><text x="900" y="724" font-size="13">thira-gallery fab lot 098</text></g></g>`);
for (const [x, y] of [[60, 60], [1140, 60], [60, 740], [1140, 740]]) out.push(`<circle cx="${x}" cy="${y}" r="26" fill="url(#gold)"/><circle cx="${x}" cy="${y}" r="16" fill="#0a0d0b"/><circle cx="${x}" cy="${y}" r="32" fill="none" stroke="#f2f2ea" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.8"/>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#fff" opacity="0.4">thira-gallery · 098</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${traces.length} traces)`);
