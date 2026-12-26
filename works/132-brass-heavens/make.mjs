// 132 — Brass Heavens
// A table orrery seen from slightly above. Everything is turned metal: cylinders and discs share one side-lit
// brass gradient, the gears have real teeth in perspective, and the arms are sorted from far to near.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 13204;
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
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], t)));
const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
const out = [];
const push = (s) => out.push(s);

const TAU = Math.PI * 2, CX = 590, K = 0.3; // K: how flat the horizontal circles look
const ringPt = (rx, a, y, k = K) => [CX + Math.cos(a) * rx, y + Math.sin(a) * rx * k];

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Brass Heavens</title>
<defs>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="380" cy="250" r="900"><stop offset="0" stop-color="#2c4a44"/><stop offset="0.4" stop-color="#172b2a"/><stop offset="0.8" stop-color="#0a1414"/><stop offset="1" stop-color="#060b0c"/></radialGradient>
  <linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1610"/><stop offset="0.2" stop-color="#4b2616"/><stop offset="1" stop-color="#1c0c08"/></linearGradient>
  <radialGradient id="pool" cx="0.42" cy="0.4" r="0.6"><stop offset="0" stop-color="#d9833f" stop-opacity="0.6"/><stop offset="0.6" stop-color="#8a4420" stop-opacity="0.2"/><stop offset="1" stop-color="#8a4420" stop-opacity="0"/></radialGradient>
  <linearGradient id="br" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b3a10"/><stop offset="0.1" stop-color="#b98228"/><stop offset="0.24" stop-color="#ffeeb0"/><stop offset="0.33" stop-color="#e9b850"/><stop offset="0.55" stop-color="#9a6618"/><stop offset="0.78" stop-color="#3d240a"/><stop offset="0.9" stop-color="#7d5520"/><stop offset="1" stop-color="#2a1706"/></linearGradient>
  <linearGradient id="top" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="#8d5f1a"/><stop offset="0.28" stop-color="#ffe9a2"/><stop offset="0.45" stop-color="#d9a13a"/><stop offset="0.7" stop-color="#8a5a18"/><stop offset="0.86" stop-color="#d1a04a"/><stop offset="1" stop-color="#6a4312"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d1107"/><stop offset="0.24" stop-color="#7a5220"/><stop offset="0.6" stop-color="#2d1a09"/><stop offset="1" stop-color="#120a04"/></linearGradient>
  <filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="soft3" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
push(`<rect y="520" width="${W}" height="280" fill="url(#table)"/><path d="M0 521H${W}" stroke="#a5643a" stroke-width="2" opacity="0.6"/><ellipse cx="470" cy="668" rx="640" ry="170" fill="url(#pool)"/>`);
let wood = "";
for (let i = 0; i < 46; i++) { const y = 524 + 270 * rand() ** 1.4, x = r(-60, W); wood += `M${f(x)} ${f(y)}q${f(r(60, 160))} ${f(r(-3, 3))} ${f(r(180, 420))} ${f(r(-2, 2))}`; }
push(`<path d="${wood}" stroke="#120603" stroke-width="1.6" fill="none" opacity="0.45"/>`);

// ---- small metal parts
let gid = 0;
const ell = (cx, cy, rx, ry, fill, x = "") => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${x}/>`;
// a turned drum: side wall with the lit gradient, then its top face
const drum = (cx, yTop, yBot, rx, side = "url(#br)", top = "url(#top)") => {
  const ry = rx * K;
  return `<path d="M${f(cx - rx)} ${f(yTop)}V${f(yBot)}A${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(yBot)}V${f(yTop)}Z" fill="${side}"/>${ell(cx, yTop, rx, ry, top, ' stroke="#fff0b8" stroke-opacity="0.55" stroke-width="1"')}`;
};
// a turned profile (half outline given as [radius, y]) filled with the same gradient
const lathe = (cx, prof, side = "url(#br)") => {
  const L = prof.map(([x, y]) => [cx - x, y]), R = prof.map(([x, y]) => [cx + x, y]).reverse(), b = prof[prof.length - 1];
  return `<path d="${poly(L)}A${f(b[0])} ${f(b[0] * K)} 0 0 0 ${f(cx + b[0])} ${f(b[1])}L${R.slice(1).map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z" fill="${side}"/>`;
};
function gear(cx, cy, R, teeth, thick, spokes, turnBy = 0) {
  const pts = [], td = R * 0.075;
  for (let i = 0; i < teeth; i++) for (const [o, d] of [[-0.27, 0], [-0.15, td], [0.15, td], [0.27, 0]]) { const a = ((i + o) / teeth) * TAU + turnBy; pts.push([cx + Math.cos(a) * (R + d), cy + Math.sin(a) * (R + d) * K]); }
  let holes = "";
  for (let s = 0; s < spokes; s++) {
    const a0 = (s / spokes) * TAU + 0.16 + turnBy, a1 = ((s + 1) / spokes) * TAU - 0.16 + turnBy, o = [], q = [];
    for (let k = 0; k <= 7; k++) { const a = lerp(a0, a1, k / 7); o.push([cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8 * K]); const b = lerp(a0 + 0.12, a1 - 0.12, k / 7); q.unshift([cx + Math.cos(b) * R * 0.42, cy + Math.sin(b) * R * 0.42 * K]); }
    holes += poly(o.concat(q)) + "Z";
  }
  const body = poly(pts) + "Z";
  let side = "";
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (p[1] < cy - 2 && q[1] < cy - 2) continue; side += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}v${thick}L${f(p[0])} ${f(p[1] + thick)}Z`; }
  return `<path d="${body}${holes}" transform="translate(0 ${thick})" fill="#2b1808" fill-rule="evenodd"/><path d="${side}" fill="url(#br)" stroke="#2a1706" stroke-width="0.5"/><path d="${body}${holes}" fill="url(#top)" fill-rule="evenodd" stroke="#fff0b8" stroke-opacity="0.5" stroke-width="0.8"/>${ell(cx, cy, R * 0.92, R * 0.92 * K, "none", ' stroke="#5b3a10" stroke-opacity="0.6"')}`;
}
const bar = (a, b, w) => { // round rod: dark, body, highlight
  const l = `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`, up = -w * 0.2;
  return `<path d="${l}" stroke="#2a1706" stroke-width="${f(w + 1.6)}"/><path d="${l}" stroke="#a87222" stroke-width="${f(w)}"/><path d="${l}" stroke="#ffe7a0" stroke-width="${f(w * 0.3)}" transform="translate(${f(Math.abs(b[0] - a[0]) < 2 ? up * 1.2 : 0)} ${f(Math.abs(b[0] - a[0]) < 2 ? 0 : up)})"/>`;
};
const sphere = (x, y, rad, c, deco = "", glow = "") => {
  const id = `s${gid++}`;
  return `<defs><radialGradient id="${id}" cx="0.33" cy="0.3" r="0.76"><stop offset="0" stop-color="${mix(c, "#fff8e0", 0.75)}"/><stop offset="0.2" stop-color="${mix(c, "#fff1cc", 0.25)}"/><stop offset="0.52" stop-color="${c}"/><stop offset="0.82" stop-color="${mix(c, "#0c0a10", 0.7)}"/><stop offset="1" stop-color="${mix(c, "#0c0a10", 0.88)}"/></radialGradient><clipPath id="c${id}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}"/></clipPath><radialGradient id="h${id}" cx="0.33" cy="0.3" r="0.76"><stop offset="0.3" stop-color="#0c0a10" stop-opacity="0"/><stop offset="0.8" stop-color="#0c0a10" stop-opacity="0.66"/><stop offset="1" stop-color="#0c0a10" stop-opacity="0.85"/></radialGradient></defs>${glow}<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="url(#${id})"/>${deco ? `<g clip-path="url(#c${id})">${deco}</g><circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="url(#h${id})"/>` : ""}${ell(x - rad * 0.36, y - rad * 0.42, rad * 0.2, rad * 0.12, "#fffdf2", ` opacity="0.85" transform="rotate(-35 ${f(x - rad * 0.36)} ${f(y - rad * 0.42)})"`)}<path d="M${f(x + rad * 0.25)} ${f(y + rad * 0.93)}A${f(rad * 0.96)} ${f(rad * 0.96)} 0 0 0 ${f(x + rad * 0.93)} ${f(y + rad * 0.25)}" fill="none" stroke="#e9a45a" stroke-width="${f(Math.max(1, rad * 0.05))}" opacity="0.6"/>`;
};

// ---- the zodiac ring, split so that the far half sits behind the machine
const RY = 556, R1 = 484, R0 = 432, RT = 13;
function zodiac(front) {
  const a0 = front ? 0 : Math.PI, s = [], t = [];
  for (let i = 0; i <= 60; i++) { const a = a0 + (i / 60) * Math.PI; s.push(ringPt(R1, a, RY)); t.unshift(ringPt(R0, a, RY)); }
  let o = "";
  if (front) o += `<path d="${poly(s)}L${s.slice().reverse().map((p) => `${f(p[0])} ${f(p[1] + RT)}`).join("L")}Z" fill="url(#br)"/>`;
  else o += `<path d="${poly(t)}L${t.slice().reverse().map((p) => `${f(p[0])} ${f(p[1] + RT)}`).join("L")}Z" fill="url(#dark)"/>`;
  o += `<path d="${poly(s.concat(t))}Z" fill="url(#top)"/>`;
  let fine = "", bold = "", gem = "";
  for (let i = 0; i <= 90; i++) {
    const a = a0 + (i / 90) * Math.PI, major = i % 15 === 0, p = ringPt(R1 - 5, a, RY), q = ringPt(R1 - (i % 5 ? 12 : 18), a, RY);
    if (major) { const m = ringPt(R1 - 5, a, RY), n = ringPt(R0 + 5, a, RY); bold += `M${f(m[0])} ${f(m[1])}L${f(n[0])} ${f(n[1])}`; } else fine += `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
    if (i % 15 === 7) for (let k = 0; k < 5; k++) { const g = ringPt(R0 + 10 + r(0, 20), a + r(-0.09, 0.09), RY); gem += `M${f(g[0])} ${f(g[1])}h0`; }
  }
  const mid = (R) => poly(Array.from({ length: 41 }, (_, i) => ringPt(R, a0 + (i / 40) * Math.PI, RY)));
  o += `<path d="${fine}${mid(R1 - 5)}${mid(R0 + 5)}" stroke="#4a2c0a" stroke-width="1.1" fill="none"/><path d="${bold}" stroke="#4a2c0a" stroke-width="2.2"/><path d="${gem}" stroke="#4a2c0a" stroke-width="3.6" stroke-linecap="round"/>`;
  o += `<path d="${poly(s)}" fill="none" stroke="#fff3c4" stroke-width="1.4" opacity="0.8"/>`;
  return o;
}
// ring legs: from under the ring down to a bun foot on the table
const leg = (a) => { const p = ringPt(R1 - 26, a, RY + RT); return `${ell(p[0] + 10, p[1] + 66, 30, 8, "#080302", ' opacity="0.7" filter="url(#soft3)"')}${lathe(p[0], [[9, p[1]], [12, p[1] + 5], [6, p[1] + 12], [5, p[1] + 22], [11, p[1] + 34], [13, p[1] + 42], [6, p[1] + 50], [16, p[1] + 57], [17, p[1] + 63]])}`; };

// shadows on the table
push(ell(660, 726, 420, 66, "#080302", ' opacity="0.75" filter="url(#soft)"'));
push(leg(Math.PI * 1.22) + leg(Math.PI * 1.78));
push(zodiac(false));

// ---- plinth and gear train
push(drum(CX, 694, 722, 190, "url(#dark)", "#2b180a") + drum(CX, 676, 694, 172));
push(ell(CX, 676, 150, 150 * K, "none", ' stroke="#5b3a10" stroke-width="2"') + drum(CX, 652, 672, 120));
// crank shaft and its pinion, on the right
push(lathe(CX, [[40, 560], [40, 654]], "url(#dark)"));
push(gear(CX + 118, 640, 44, 18, 9, 0, 0.1));
push(gear(CX, 628, 132, 54, 11, 6, 0.2));
push(drum(CX, 604, 628, 40) + gear(CX, 600, 98, 44, 10, 5, 0.5) + drum(CX, 578, 598, 32) + gear(CX, 574, 68, 34, 9, 5, 0.1));
push(gear(CX - 104, 604, 40, 18, 9, 4, 0.12) + drum(CX - 104, 590, 602, 9) + lathe(CX - 104, [[4, 560], [4, 592]]) + sphere(CX - 104, 557, 7, "#c9912f"));

// ---- arms, collars and planets. Each arm leaves the column at its own height
const PY = 262; // height of the planets' common plane
const planets = [
  { n: "mercury", R: 116, a: 2.75, y: 372, s: 12, c: "#a79c8e" }, { n: "venus", R: 172, a: 5.5, y: 396, s: 19, c: "#e2b56a" },
  { n: "earth", R: 236, a: 0.95, y: 420, s: 22, c: "#2f78a8" }, { n: "mars", R: 262, a: 3.95, y: 444, s: 17, c: "#b8492b" },
  { n: "jupiter", R: 362, a: 2.2, y: 470, s: 47, c: "#d9a878" }, { n: "saturn", R: 440, a: -0.3, y: 496, s: 36, c: "#dcc084" }, { n: "neptune", R: 512, a: 3.42, y: 522, s: 25, c: "#2f7f8f" },
];
function planet(p) {
  const far = 1 + 0.12 * Math.sin(p.a), e = ringPt(p.R, p.a, p.y), t = ringPt(p.R, p.a, PY), R = p.s * far, st = ringPt(20, p.a, p.y);
  let o = `<g stroke-linecap="round" fill="none">${bar(st, e, 7 * far)}</g>`;
  const back = [CX - Math.cos(p.a) * 62, p.y - Math.sin(p.a) * 62 * K]; // counterweight on the short end
  const cw = `<g stroke-linecap="round" fill="none">${bar([CX, p.y], back, 6)}</g>${sphere(back[0], back[1], 9, "#b98228")}`;
  o = Math.sin(p.a) > 0 ? cw + "@" + o : o + "@" + cw;
  let up = `${lathe(e[0], [[4, e[1] - 16], [9, e[1] - 10], [10, e[1] - 2], [6, e[1] + 6], [8, e[1] + 10], [3, e[1] + 16]])}<g fill="none">${bar([e[0], e[1] - 14], [t[0], t[1] + R - 2], 3.6 * far)}</g>${lathe(t[0], [[3, t[1] + R - 3], [6, t[1] + R + 3], [3, t[1] + R + 9]])}`;
  const [x, y] = t; let deco = "";
  if (p.n === "earth") deco = `<path d="M${f(x - 20)} ${f(y - 14)}q10 -10 20 -6q4 6 -4 10q-2 8 -8 10q2 6 -2 12q-8 -4 -8 -14Z M${f(x + 5)} ${f(y - 12)}q12 -4 20 4l-2 14q-8 6 -10 14q-8 -4 -8 -14q-6 -8 0 -18Z" fill="#7f9b4d"/><path d="M${f(x - 14)} ${f(y - 21)}q14 -5 28 0" stroke="#f2f4ea" stroke-width="5" fill="none"/>`;
  if (p.n === "jupiter") { const B = [[-0.72, "#8c5a3c", 7], [-0.4, "#f1d9b4", 10], [-0.12, "#a4583a", 10], [0.14, "#f3dcb6", 8], [0.36, "#b9744c", 8], [0.62, "#e4c39a", 8], [0.86, "#7d5138", 8]]; deco = B.map(([v, c, w]) => `<path d="M${f(x - R)} ${f(y + v * R)}q${f(R)} ${f(13)} ${f(2 * R)} 0" stroke="${c}" stroke-width="${w}" fill="none"/>`).join("") + ell(x + 14, y + 24, 9, 5, "#a53f27"); }
  if (p.n === "saturn") deco = [-0.5, -0.1, 0.3, 0.7].map((v, i) => `<path d="M${f(x - R)} ${f(y + v * R)}q${f(R)} 10 ${f(2 * R)} 0" stroke="${i % 2 ? "#f0dca6" : "#b8935a"}" stroke-width="7" fill="none"/>`).join("");
  if (p.n === "mars") deco = `<path d="M${f(x - 12)} ${f(y + 1)}q8 -7 14 -1q8 5 12 -2l3 7q-14 9 -29 3Z" fill="#6f2516"/><path d="M${f(x - 7)} ${f(y - 16)}q7 -3 14 0" stroke="#f4e6d6" stroke-width="4" fill="none"/>`;
  if (p.n === "neptune") deco = `<path d="M${f(x - R)} ${f(y - 4)}q${f(R)} 9 ${f(2 * R)} 0" stroke="#7cc4c4" stroke-width="4" fill="none" opacity="0.7"/>`;
  const ringArc = (sw, rx, c, w) => `<path d="M${f(-rx)} 0A${rx} ${f(rx * 0.3)} 0 0 ${sw} ${rx} 0" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const rs = (sw) => `<g transform="translate(${f(x)} ${f(y)}) rotate(-16)">${ringArc(sw, 56, "#8a6a34", 5)}${ringArc(sw, 64, "#f0d488", 7)}${ringArc(sw, 74, "#b98a3c", 5)}${ringArc(sw, 78, "#ffedb4", 1.2)}</g>`;
  if (p.n === "saturn") up += rs(1);
  up += sphere(x, y, R, p.c, deco);
  if (p.n === "saturn") up += rs(0);
  const moon = (rr, a, s, c) => { const q = [x + Math.cos(a) * rr, y + Math.sin(a) * rr * K]; return { near: Math.sin(a) > 0, d: `${sphere(q[0], q[1], s, c)}` }; };
  const orbit = (rr, near) => `<path d="M${f(x - rr)} ${f(y)}A${rr} ${f(rr * K)} 0 0 ${near ? 0 : 1} ${f(x + rr)} ${f(y)}" fill="none" stroke="#d6a344" stroke-width="1.6"/>`;
  if (p.n === "earth" || p.n === "jupiter") {
    const ms = p.n === "earth" ? [[40, 0.6, 7, "#d9d2c4"]] : [[64, 2.6, 6, "#e6cf8a"], [76, 0.5, 7, "#cfc4b2"], [90, 4.4, 6, "#a78f74"]];
    const M = ms.map((m) => [m[0], moon(...m)]);
    up = M.map(([rr, m]) => orbit(rr, false) + (m.near ? "" : m.d)).join("") + up + M.map(([rr, m]) => orbit(rr, true) + (m.near ? m.d : "")).join("");
  }
  return { o, up, z: Math.sin(p.a) * p.R };
}
const built = planets.map((p) => ({ ...p, ...planet(p) }));
// far arms first, then column, then near arms
const far = built.filter((p) => p.z < 0).sort((a, b) => a.z - b.z), near = built.filter((p) => p.z >= 0).sort((a, b) => a.z - b.z);
for (const p of far) push(p.o.split("@")[0] + p.up);
for (const p of near) push(p.o.split("@")[0]);
push(lathe(CX, [[13, 300], [13, 566]]));
push(built.sort((a, b) => b.y - a.y).map((p) => lathe(CX, [[17, p.y - 9], [22, p.y - 6], [22, p.y + 6], [17, p.y + 9]]) + ell(CX, p.y - 9, 17, 5, "url(#top)")).join(""));
for (const p of far) push(p.o.split("@")[1]);
for (const p of near.slice().sort((a, b) => a.y - b.y).reverse()) push(p.o.split("@")[1]);

// ---- the Sun: a gilt globe with turned rays
push(lathe(CX, [[5, 262], [8, 268], [18, 276], [20, 284], [9, 292], [11, 300], [16, 306], [16, 312]]));
let rays = "";
for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, L = i % 2 ? 84 : 108, b = 0.075, q = [[Math.cos(a - b) * 62, Math.sin(a - b) * 62], [Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a + b) * 62, Math.sin(a + b) * 62]]; rays += `<path d="${poly([q[0], q[1], [Math.cos(a) * 60, Math.sin(a) * 60]].map((p) => [p[0] + CX, p[1] + 196]))}Z" fill="${Math.cos(a - 1) < 0 ? "#ffe08a" : "#c08a2c"}"/><path d="${poly([q[2], q[1], [Math.cos(a) * 60, Math.sin(a) * 60]].map((p) => [p[0] + CX, p[1] + 196]))}Z" fill="${Math.cos(a - 1) < 0 ? "#b98028" : "#6d4512"}"/>`; }
push(rays + sphere(CX, 196, 64, "#d89a2b"));
for (const p of near) push(p.up);

// crank on the right, in front of the plinth
push(`<g stroke-linecap="round" fill="none">${bar([CX + 150, 672], [CX + 262, 694], 9)}${bar([CX + 262, 694], [CX + 262, 654], 8)}</g>${lathe(CX + 262, [[4, 604], [9, 608], [11, 622], [8, 640], [10, 652]], "url(#dark)")}${sphere(CX + 262, 695, 10, "#c9912f")}`);
push(zodiac(true));
push(leg(Math.PI * 0.2) + leg(Math.PI * 0.8));
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 132</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
