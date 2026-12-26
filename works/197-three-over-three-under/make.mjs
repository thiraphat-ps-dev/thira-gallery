// 197 — Three Over, Three Under
// Split bamboo close up: every strip goes over three and under three, and the order turns back on itself
// at regular intervals so the twill folds into nested diamonds. Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const W = 1200, H = 800, P = 44, SW = 41, N = 15, NR = 10, TURN = 9;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(19701);
const r = (a, b) => a + rand() * (b - a);
const f = (n) => Math.round(n * 10) / 10;
const pick = (a) => a[Math.floor(rand() * a.length)];

// the draft: which set is on top where column i meets row j
const tri = (i) => { const m = ((i % (2 * TURN)) + 2 * TURN) % (2 * TURN); return m > TURN ? 2 * TURN - m : m; };
const colOnTop = (i, j) => ((((tri(i) + tri(j)) % 6) + 6) % 6) < 3;

// the upright strips were smoked dark and the cross strips left pale, so the weave itself draws the pattern
const PALE = ["#d9b373", "#cfa463", "#e0bd80", "#c99d5c", "#d6ad6c"], DARK = ["#84492a", "#763f23", "#8f5530"];
const tone = (set) => { const t = []; for (let i = -N; i <= N; i++) t[i] = pick(set); return t; };
const colC = tone(DARK), rowC = tone(PALE);
const wob = () => { const t = []; for (let i = -N; i <= N; i++) t[i] = [r(-1.4, 1.4), r(0, 6.3), r(-1.5, 1.5)]; return t; };
const colW = wob(), rowW = wob();
const off = (w, u) => w[0] + w[2] * Math.sin(u / 170 + w[1]);

// a strip segment in local coordinates (u along, v across), mapped to columns or rows
const xy = (dir, u, v) => dir ? `${f(v)} ${f(u)}` : `${f(u)} ${f(v)}`;
function strip(dir, k, w, u0, u1, half, bulge = 0) {
  const c = k * P, top = [], bot = [], n = Math.max(2, Math.ceil((u1 - u0) / 55));
  for (let s = 0; s <= n; s++) {
    const t = s / n, u = u0 + (u1 - u0) * t, h = half + bulge * Math.sin(Math.PI * t), o = c + off(w, u);
    top.push(xy(dir, u, o - h)); bot.unshift(xy(dir, u, o + h));
  }
  return `M${top.join("L")}L${bot.join("L")}Z`;
}
const line = (dir, k, w, u0, u1, v, j) => {
  const c = k * P + v, n = Math.max(2, Math.ceil((u1 - u0) / 70));
  let d = "";
  for (let s = 0; s <= n; s++) { const u = u0 + ((u1 - u0) * s) / n; d += (s ? "L" : "M") + xy(dir, u, c + off(w, u) + r(-j, j)); }
  return d;
};

const under = [], shadows = [], over = [];
for (const dir of [0, 1]) for (let k = -(dir ? N : NR); k <= (dir ? N : NR); k++) { const M = dir ? NR : N;
  const C = dir ? colC[k] : rowC[k], w = dir ? colW[k] : rowW[k];
  under.push(`<path d="${strip(dir, k, w, -M * P - P, M * P + P, SW / 2)}" fill="${C}"/>`);
}
for (const dir of [0, 1]) for (let k = -(dir ? N : NR); k <= (dir ? N : NR); k++) { const M = dir ? NR : N;
  const C = dir ? colC[k] : rowC[k], w = dir ? colW[k] : rowW[k];
  const up = (m) => dir ? colOnTop(k, m) : !colOnTop(m, k);
  for (let m = -M; m <= M; m++) {
    if (!up(m) || (m > -M && up(m - 1))) continue;
    let e = m; while (e < M && up(e + 1)) e++;
    const u0 = (m - 0.5) * P - 5, u1 = (e + 0.5) * P + 5, d = strip(dir, k, w, u0, u1, SW / 2, 1.6);
    shadows.push(`<path d="${strip(dir, k, w, u0 + 7, u1 - 7, SW / 2 + 3)}" transform="translate(4 6)"/>`);
    const id = `s${over.length}`;
    let g = `<defs><path id="${id}" d="${d}"/></defs><use href="#${id}" fill="${C}"/><use href="#${id}" fill="url(#across${dir})"/><use href="#${id}" fill="url(#along${dir})"/>`;
    // fibres: fine dark vessels and a few pale ones, running with the strip
    let dk = "", lt = "";
    for (let q = 0; q < 6; q++) {
      const v = -SW / 2 + 4 + q * ((SW - 8) / 5) + r(-2.5, 2.5), a = u0 + r(3, 40), b = Math.min(u1 - r(3, 30), a + r(30, 110));
      if (b - a < 14) continue;
      if (q % 3 === 1) lt += line(dir, k, w, a, b, v, 0.5); else dk += line(dir, k, w, a, b, v, 0.7);
    }
    let pores = "";
    for (let q = 0; q < (e - m + 1) * 2; q++) {
      const u = r(u0 + 8, u1 - 16), v = k * P + r(-SW / 2 + 3, SW / 2 - 3) + off(w, u);
      pores += `M${xy(dir, u, v)}L${xy(dir, u + r(2, 8), v)}`;
    }
    g += `<path d="${dk}" stroke="#4a2410" stroke-opacity=".36" stroke-width=".9" fill="none"/><path d="${lt}" stroke="#fff0c8" stroke-opacity=".17" stroke-width="1.6" fill="none"/><path d="${pores}" stroke="#40200d" stroke-opacity=".45" stroke-width="1.1" fill="none"/>`;
    if (rand() < 0.07 && e > m) { // a growth node in the cane
      const u = r(u0 + 25, u1 - 25), o = k * P + off(w, u);
      g += `<path d="M${xy(dir, u, o - SW / 2 + 1)}Q${xy(dir, u + 5, o)} ${xy(dir, u, o + SW / 2 - 1)}" stroke="#4d2711" stroke-opacity=".6" stroke-width="4" fill="none"/><path d="M${xy(dir, u + 4, o - SW / 2 + 2)}Q${xy(dir, u + 9, o)} ${xy(dir, u + 4, o + SW / 2 - 2)}" stroke="#ffe8b8" stroke-opacity=".5" stroke-width="2" fill="none"/>`;
    }
    over.push(g);
  }
}

const grad = (id, x2, y2, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const across = [[0, "#fff1cc", 0.5], [0.16, "#fff1cc", 0.16], [0.55, "#3a1805", 0], [0.86, "#3a1805", 0.3], [1, "#2a0f02", 0.62]];
const along = [[0, "#1e0a02", 0.72], [0.16, "#1e0a02", 0.22], [0.36, "#1e0a02", 0], [0.5, "#fff0c4", 0.14], [0.64, "#1e0a02", 0], [0.84, "#1e0a02", 0.22], [1, "#1e0a02", 0.72]];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Three Over, Three Under</title>
<defs>
${grad("across0", 0, 1, across)}${grad("across1", 1, 0, across)}${grad("along0", 1, 0, along)}${grad("along1", 0, 1, along)}
<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.6"/></filter>
<radialGradient id="light" gradientUnits="userSpaceOnUse" cx="420" cy="250" r="950"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".22"/><stop offset=".35" stop-color="#ffe2a8" stop-opacity="0"/><stop offset=".65" stop-color="#1c0b03" stop-opacity=".22"/><stop offset="1" stop-color="#120601" stop-opacity=".74"/></radialGradient>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 0 0.02  0 0 0 -1.5 0.9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#1b0c05"/>
<g transform="translate(600 400) rotate(0)">
<g>${under.join("")}</g>
<rect x="-800" y="-800" width="1600" height="1600" fill="#1b0a02" opacity=".5"/>
<g fill="#160701" opacity=".68" filter="url(#soft)">${shadows.join("")}</g>
${over.join("\n")}
</g>
<rect width="${W}" height="${H}" fill="url(#light)"/>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".22"/>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.45">thira-gallery · 197</text>
</svg>
`;
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "art.svg"), svg);
console.log("wrote art.svg");
