// 092 — Corrupted Sunset
// A calm vector lake-sunset, then broken on purpose: RGB channels split, scan bands torn sideways,
// macroblocks smeared downward like a datamoshed video frame, and pixel-sort streaks. Generates art.svg.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 9202;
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
const W = 1200, H = 800, HZ = 520;

// ---- the scene, defined once as functions so it can be both drawn and sampled
const SKY = [[0, [27, 15, 58]], [220, [92, 31, 110]], [380, [224, 69, 123]], [470, [255, 140, 90]], [HZ, [255, 196, 120]]];
const SUN = { x: 640, y: 430, r: 140 };
const m1 = (x) => 420 - 70 * Math.exp(-(((x - 260) / 170) ** 2)) - 30 * Math.sin(x * 0.011) - 12 * Math.sin(x * 0.05);
const m2 = (x) => 470 - 90 * Math.exp(-(((x - 980) / 150) ** 2)) - 20 * Math.sin(x * 0.017 + 1) - 8 * Math.sin(x * 0.09);
const m3 = (x) => 505 - 25 * Math.exp(-(((x - 520) / 220) ** 2)) - 6 * Math.sin(x * 0.07);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function skyAt(y) {
  for (let i = 0; i < SKY.length - 1; i++) if (y <= SKY[i + 1][0]) return lerp(SKY[i][1], SKY[i + 1][1], (y - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]));
  return SKY[SKY.length - 1][1];
}
function upper(x, y) {
  if (y > m3(x)) return [40, 14, 50];
  if (y > m2(x)) return [70, 24, 78];
  if (y > m1(x)) return [118, 40, 104];
  const d = Math.hypot(x - SUN.x, y - SUN.y);
  if (d < SUN.r) return lerp([255, 244, 170], [255, 110, 70], (y - (SUN.y - SUN.r)) / (2 * SUN.r));
  const c = skyAt(y);
  return d < SUN.r * 1.8 ? lerp(c, [255, 200, 140], 0.35 * (1 - (d - SUN.r) / (SUN.r * 0.8))) : c;
}
function sample(x, y) {
  if (y < HZ) return upper(x, y);
  const c = upper(x, 2 * HZ - y);
  return lerp(c, [30, 40, 110], 0.35 + 0.3 * ((y - HZ) / (H - HZ)));
}
const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const ridge = (f, base) => { let d = `M0 ${base}`; for (let x = 0; x <= W; x += 10) d += `L${x} ${f(x).toFixed(1)}`; return d + `L${W} ${base}Z`; };

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Corrupted Sunset</title>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse">${SKY.map(([o, c]) => `<stop offset="${(o / HZ).toFixed(3)}" stop-color="${hex(c)}"/>`).join("")}</linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4aa"/><stop offset="1" stop-color="#ff6e46"/></linearGradient>
<radialGradient id="halo"><stop offset="0.55" stop-color="#ffc88c" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc88c" stop-opacity="0"/></radialGradient>
<g id="upper">
<rect width="${W}" height="${HZ}" fill="url(#sky)"/>
<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r * 1.8}" fill="url(#halo)"/>
<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#sun)"/>
<path d="${ridge(m1, HZ)}" fill="#762868"/><path d="${ridge(m2, HZ)}" fill="#46184e"/><path d="${ridge(m3, HZ)}" fill="#280e32"/>
</g>
<linearGradient id="lake" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1e286e" stop-opacity="0.35"/><stop offset="1" stop-color="#1e286e" stop-opacity="0.65"/></linearGradient>
<clipPath id="below"><rect y="${HZ}" width="${W}" height="${H - HZ}"/></clipPath>
<g id="scene">
<use href="#upper"/>
<g clip-path="url(#below)"><use href="#upper" transform="matrix(1 0 0 -1 0 ${2 * HZ})"/><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#lake)"/></g>
<g stroke="#ffd9a0" stroke-linecap="round" opacity="0.6">${Array.from({ length: 22 }, (_, i) => { const y = HZ + 8 + i * i * 0.55; const w = 160 - i * 5 + rr(-20, 20); const x = SUN.x + rr(-20, 20); return `<line x1="${(x - w / 2).toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x + w / 2).toFixed(0)}" y2="${y.toFixed(0)}" stroke-width="${(1 + i * 0.12).toFixed(1)}"/>`; }).join("")}</g>
</g>
<filter id="fR" color-interpolation-filters="sRGB"><feColorMatrix values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter>
<filter id="fG" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter>
<filter id="fB" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"/></filter>
<g id="rgb" style="isolation:isolate">
<use href="#scene" filter="url(#fR)" x="-9" style="mix-blend-mode:screen"/>
<use href="#scene" filter="url(#fG)" style="mix-blend-mode:screen"/>
<use href="#scene" filter="url(#fB)" x="9" y="2" style="mix-blend-mode:screen"/></g>
<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" opacity="0.28"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="#000"/><use href="#rgb"/>`);

// ---- torn bands
let y = 0, n = 0;
const clips = [], bands = [];
while (y < H) {
  const h = Math.round(rand() < 0.7 ? rr(3, 18) : rr(20, 70));
  if (rand() < 0.32) {
    const dx = Math.round((rand() < 0.5 ? -1 : 1) * (rand() < 0.75 ? rr(8, 40) : rr(60, 220)));
    clips.push(`<clipPath id="b${n}"><rect y="${y}" width="${W}" height="${h}"/></clipPath>`);
    bands.push(`<g clip-path="url(#b${n})"><use href="#rgb" x="${dx}"/><use href="#rgb" x="${dx - Math.sign(dx) * W}"/></g>`);
    n++;
  }
  y += h;
}
out.push(`<defs>${clips.join("")}</defs>`, ...bands);

// ---- datamosh: macroblocks dragged downward from a source row
const B = 16;
const mosh = [];
for (const [cx0, cx1, srcRow, len] of [[18, 31, 14, 14], [52, 63, 24, 18], [4, 11, 31, 10], [38, 44, 8, 9]]) {
  for (let bx = cx0; bx < cx1; bx++) {
    if (rand() < 0.12) continue;
    const sx = bx * B + B / 2, sy = srcRow * B + rr(0, B);
    const src = sample(sx, sy);
    const L = Math.round(len * rr(0.5, 1.1));
    for (let k = 0; k < L; k++) {
      const by = srcRow + k; if (by * B >= H) break;
      const here = sample(sx, by * B + B / 2);
      const t = Math.pow(k / L, 1.6);
      let c = lerp(src, here, t);
      if (rand() < 0.08) c = lerp(c, [rr(0, 255), rr(0, 255), rr(0, 255)], 0.6);
      mosh.push(`<rect x="${bx * B}" y="${by * B}" width="${B}" height="${B}" fill="${hex(c)}"/>`);
      // smeared inner sub-blocks
      if (rand() < 0.35) mosh.push(`<rect x="${bx * B + 8}" y="${by * B}" width="8" height="8" fill="${hex(lerp(c, here, 0.5))}"/>`);
    }
  }
}
out.push(`<g opacity="0.96">${mosh.join("")}</g>`);

// ---- pixel-sort streaks (bright run sorted to the left)
const streaks = [];
for (let i = 0; i < 34; i++) {
  const yy = Math.round(rr(120, 760)), x0 = Math.round(rr(150, 900)), len = Math.round(rr(120, 420)), h = Math.round(rr(1, 5));
  const a = sample(x0, yy), b = sample(Math.min(W - 1, x0 + len), yy);
  const id = `s${i}`;
  streaks.push(`<linearGradient id="${id}"><stop offset="0" stop-color="${hex(lerp(a, [255, 255, 255], 0.25))}"/><stop offset="1" stop-color="${hex(b)}" stop-opacity="0"/></linearGradient><rect x="${x0}" y="${yy}" width="${len}" height="${h}" fill="url(#${id})"/>`);
}
out.push(streaks.join(""));

// ---- noise lines, dropout, scanlines, OSD
const noise = [];
for (let i = 0; i < 60; i++) {
  const yy = rr(0, H), x0 = rr(0, W), w = rr(4, 160);
  noise.push(`<rect x="${x0.toFixed(0)}" y="${yy.toFixed(0)}" width="${w.toFixed(0)}" height="1" fill="${rand() < 0.5 ? "#fff" : rand() < 0.5 ? "#0ff" : "#f0f"}" opacity="${rr(0.3, 0.9).toFixed(2)}"/>`);
}
out.push(noise.join(""));
// a block of digital snow
for (let i = 0; i < 3; i++) {
  const x0 = Math.round(rr(100, 1000) / 4) * 4, y0 = Math.round(rr(60, 700) / 4) * 4;
  let d = "";
  for (let j = 0; j < 10; j++) for (let k = 0; k < 40; k++) if (rand() < 0.45) d += `M${x0 + k * 4} ${y0 + j * 4}h4v4h-4z`;
  out.push(`<path d="${d}" fill="#e8e8f0" opacity="0.55"/>`);
}
out.push(`<rect width="${W}" height="${H}" fill="url(#scan)"/>`);
out.push(`<g font-family="ui-monospace, Menlo, monospace" font-size="26" fill="#f4f4f4" opacity="0.85" letter-spacing="2">
<text x="48" y="70">▶ PLAY</text><text x="48" y="748">SP  00:04:51:17</text><text x="1150" y="70" text-anchor="end">CH 07</text></g>
<g font-family="ui-monospace, Menlo, monospace" font-size="26" fill="#0ff" opacity="0.5" letter-spacing="2"><text x="52" y="72">▶ PLAY</text></g>`);
out.push(`<text x="1188" y="790" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#fff" opacity="0.4">thira-gallery · 092</text>`);
out.push(`</svg>`);
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
