// 182 — The Last Lamplighter
// Storybook night: a street set out in true one-point perspective, its cobbles and walls coloured by
// distance to the lamps. The lamps are moons; the ones lit first have already waxed to full.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18202;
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
const pick = (a) => a[Math.floor(rand() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const out = [];
const push = (s) => out.push(s);

// Camera: vanishing point at (VX, VY), focal length F, eye 1.9 m above the road
const VX = 400, VY = 470, F = 700, EYE = 1.9;
const P = (x, y, z) => [VX + (F * x) / z, VY - (F * (y - EYE)) / z];
const quad = (...p) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, "0")).join(""); };

// Lamps: side, depth, phase (0 new .. 1 full). Lit in order from the far end of the street.
const lamps = [[-3.6, 44, 1], [3.9, 38, 1], [-3.6, 28, 0.95], [3.9, 25, 0.85], [-3.6, 18, 0.72], [3.9, 16.5, 0.6], [-3.6, 12, 0.48], [-3.6, 8, 0.36]].map(([x, z, ph]) => ({ x, z, ph, y: 5.1 }));
const HERO = { x: 5.1, y: 4.45, z: 6.5, ph: 0.3 };
const glow = (x, y, z) => {
  let s = 0;
  for (const l of [...lamps, HERO]) s += (0.35 + l.ph) * 7 / ((l.x - x) ** 2 + (l.y - y) ** 2 * 0.7 + (l.z - z) ** 2 + 6);
  return s;
};

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>The Last Lamplighter</title>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1d38"/><stop offset="0.35" stop-color="#143a5c"/><stop offset="0.62" stop-color="#2f7089"/></linearGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.75"/><stop offset="0.25" stop-color="#ffb352" stop-opacity="0.32"/><stop offset="0.6" stop-color="#f59a3e" stop-opacity="0.09"/><stop offset="1" stop-color="#f59a3e" stop-opacity="0"/></radialGradient>
  <radialGradient id="lit" cx="0.35" cy="0.6" r="0.75"><stop offset="0" stop-color="#fffbe2"/><stop offset="0.55" stop-color="#ffe49a"/><stop offset="1" stop-color="#ffc15c"/></radialGradient>
  <radialGradient id="dark" cx="0.3" cy="0.68" r="0.85"><stop offset="0" stop-color="#7e97a6"/><stop offset="0.5" stop-color="#486b84"/><stop offset="1" stop-color="#294b68"/></radialGradient>
  <linearGradient id="coat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c2f4a"/><stop offset="0.6" stop-color="#3a4a5e"/><stop offset="1" stop-color="#b9743c"/></linearGradient>
  <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.8  0 0 0 1.5 -0.72"/></filter>
  <filter id="hand" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="9"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
</defs>
<g filter="url(#hand)">
<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="url(#sky)"/>`);
let stars = "";
for (let i = 0; i < 120; i++) { const x = r(60, 1000), y = r(0, 330), s = r(0.6, 1.9); stars += `M${f(x - s)} ${f(y)}a${f(s)} ${f(s)} 0 1 0 ${f(2 * s)} 0a${f(s)} ${f(s)} 0 1 0 ${f(-2 * s)} 0`; }
push(`<path d="${stars}" fill="#cfe6e6" opacity=".75"/>`);
// long night clouds
for (const [x, y, w, o] of [[250, 150, 330, 0.35], [520, 82, 260, 0.28], [380, 250, 240, 0.4], [640, 205, 220, 0.3]])
  push(`<path d="M${x - w / 2} ${y}q${w * 0.1} -16 ${w * 0.24} -12q${w * 0.08} -20 ${w * 0.24} -8q${w * 0.14} -10 ${w * 0.22} 6q${w * 0.2} 0 ${w * 0.3} 14Z" fill="#4c8aa0" opacity="${o}"/>`);
// the end of the street: a hill with a clock tower
push(`<path d="M250 498V486Q340 420 440 432T560 486V498Z" fill="#1d4a66"/><path d="M392 440v-74l13-30l13 30v74Z" fill="#163c58"/><circle cx="405" cy="382" r="6.5" fill="#ffd98a"/>`);

// ---- road: every cobble tinted by the light that reaches it ----
const bins = {};
const put = (c, d) => { bins[c] = (bins[c] || "") + d; };
push(`<path d="${quad(P(-9, 0, 60), P(9, 0, 60), P(9, 0, 3.6), P(-9, 0, 3.6))}" fill="#12304a"/>`);
for (let z = 3.8, row = 0; z < 42; row++) {
  const dz = 0.3 + z * 0.022, w = 0.42 + z * 0.012;
  for (let x = -3.1 + (row % 2) * w * 0.5; x < 3.3; x += w) {
    const g = 0.035 * Math.min(1, 9 / z) + 0.02, j = r(-0.02, 0.02);
    const a = P(x + g + j, 0, z + g), b = P(x + w - g + j, 0, z + g), c = P(x + w - g + j, 0, z + dz - g), d = P(x + g + j, 0, z + dz - g);
    if (b[0] < -10 || a[0] > W + 10 || a[1] > H + 90) continue;
    const L = Math.round(clamp(glow(x, 0, z) * 0.46 - 0.06 + r(-0.07, 0.07)) * 9) / 9;
    const m = (p, q) => `${Math.round((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
    put(L < 0.5 ? mix("#1c4460", "#8a6f58", L * 2) : mix("#8a6f58", "#ffc877", L * 2 - 1), z < 17
      ? `M${m(a, b)}Q${Math.round(b[0])} ${f(b[1])} ${m(b, c)}Q${Math.round(c[0])} ${f(c[1])} ${m(c, d)}Q${Math.round(d[0])} ${f(d[1])} ${m(d, a)}Q${Math.round(a[0])} ${f(a[1])} ${m(a, b)}`
      : quad(a, b, c, d));
  }
  z += dz;
}
push(`<g>` + Object.entries(bins).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join("\n") + `</g>`);
// pavements with a lit kerb
for (const s of [-1, 1]) {
  push(`<path d="${quad(P(s * 3.3, 0.16, 60), P(s * 9, 0.16, 60), P(s * 9, 0.16, 3.4), P(s * 3.3, 0.16, 3.4))}" fill="#1f4a64"/>`);
  push(`<path d="${quad(P(s * 3.3, 0.16, 60), P(s * 3.3, 0, 60), P(s * 3.3, 0, 3.4), P(s * 3.3, 0.16, 3.4))}" fill="${s < 0 ? "#6f7470" : "#5f6d70"}"/>`);
  let j = "";
  for (let z = 4; z < 30; z *= 1.17) j += `M${P(s * 3.3, 0.16, z).map(f).join(" ")}L${P(s * 6, 0.16, z).map(f).join(" ")}`;
  push(`<path d="${j}" stroke="#143750" stroke-width="2" fill="none"/>`);
}

// ---- houses, far to near ----
const walls = ["#1f6a80", "#31508a", "#2f7a78", "#4a4a80", "#1c5a7c", "#5a4668"];
const rows = [];
for (const s of [-1, 1]) for (let z = 4.2, i = 0; z < 56; i++) { const w = r(3.2, 4.8); rows.push({ s, z0: z, z1: z + w, h: r(5.2, 8.2), c: walls[(i * 2 + (s > 0 ? 1 : 0)) % 6], g: rand() < 0.55, i }); z += w; }
rows.sort((a, b) => b.z0 - a.z0);
for (const h of rows) {
  const X = h.s * 6, { z0, z1, h: T } = h, zm = (z0 + z1) / 2, D = clamp((z0 - 5) / 60), L = clamp(glow(X, 2.2, zm) * 0.42);
  const wall = mix(mix(mix(h.c, "#0e2741", 0.3), "#3f7f93", D * 0.8), "#ee9a4e", L * 0.45), roof = mix("#12304c", "#2f6a84", D), dk = mix("#0e2741", "#2f6a84", D);
  const R = X + h.s * 2.2;
  // gable end that faces us, then roof, then the street wall
  push(`<path d="${quad(P(X, 0, z0), P(X, T, z0), P(X + h.s * 2.6, T + 2.4, z0), P(X + h.s * 5, T, z0), P(X + h.s * 5, 0, z0))}" fill="${mix(wall, "#0e2741", 0.62)}"/>`);
  if (h.g) { // stepped street gable
    push(`<path d="${quad(P(X, T, z0), P(X + h.s * 2.6, T + 2.4, z0), P(X + h.s * 2.6, T + 2.4, z1), P(X, T, z1))}" fill="${roof}"/>`);
    push(`<path d="${quad(P(X, 0.16, z0), P(X, T, z0), P(X, T, lerp(z0, z1, 0.14)), P(X, T + 0.7, lerp(z0, z1, 0.14)), P(X, T + 0.7, lerp(z0, z1, 0.3)), P(X, T + 1.5, lerp(z0, z1, 0.3)), P(X, T + 1.5, lerp(z0, z1, 0.7)), P(X, T + 0.7, lerp(z0, z1, 0.7)), P(X, T + 0.7, lerp(z0, z1, 0.86)), P(X, T, lerp(z0, z1, 0.86)), P(X, T, z1), P(X, 0.16, z1))}" fill="${wall}"/>`);
  } else {
    push(`<path d="${quad(P(X, 0.16, z0), P(X, T, z0), P(X, T, z1), P(X, 0.16, z1))}" fill="${wall}"/>`);
    push(`<path d="${quad(P(X - h.s * 0.35, T - 0.15, z0 - 0.1), P(X + h.s * 2.6, T + 2.6, z0 - 0.1), P(X + h.s * 2.6, T + 2.6, z1), P(X - h.s * 0.35, T - 0.15, z1))}" fill="${roof}"/>`);
    let t = ""; for (let k = 1; k < 7; k++) { const u = k / 7; t += "M" + P(X + h.s * lerp(-0.35, 2.6, u), lerp(T - 0.15, T + 2.6, u), z0).map(f).join(" ") + "L" + P(X + h.s * lerp(-0.35, 2.6, u), lerp(T - 0.15, T + 2.6, u), z1).map(f).join(" "); }
    push(`<path d="${t}" stroke="#3a7690" stroke-width="1.5" opacity="${f(0.6 - D)}" fill="none"/>`);
  }
  // warm wash low on the wall, then openings
  const op = (a, b, y0, y1, c, x = X) => `<path d="${quad(P(x, y0, lerp(z0, z1, a)), P(x, y1, lerp(z0, z1, a)), P(x, y1, lerp(z0, z1, b)), P(x, y0, lerp(z0, z1, b)))}" fill="${c}"/>`;
  let o = "";
  const door = h.i % 2 ? 0.12 : 0.66, trim = mix(wall, "#f3d9a4", 0.35 + L * 0.3);
  o += op(door - 0.03, door + 0.25, 0.16, 2.75, trim) + op(door, door + 0.22, 0.16, 2.6, mix(pick(["#7a3b34", "#21685f", "#6a5a2c"]), dk, 0.35));
  for (let fl = 0; fl < Math.floor((T + (h.g ? 0.8 : -0.4)) / 2.5); fl++) for (const a of [0.16, 0.44, 0.7]) {
    const y0 = 0.95 + fl * 2.5; if (fl === 0 && Math.abs(a - door) < 0.26) continue; if (y0 + 1.4 > T + 0.3) continue;
    o += op(a - 0.02, a + 0.19, y0 - 0.12, y0 + 1.5, trim) + op(a, a + 0.17, y0, y0 + 1.4, mix("#0f2b45", "#ffd98a", rand() < 0.06 ? 0.8 : 0.04));
    const mz = lerp(z0, z1, a + 0.085); o += `<path d="M${P(X, y0, mz).map(f).join(" ")}L${P(X, y0 + 1.4, mz).map(f).join(" ")}M${P(X, y0 + 0.8, lerp(z0, z1, a)).map(f).join(" ")}L${P(X, y0 + 0.8, lerp(z0, z1, a + 0.17)).map(f).join(" ")}" stroke="${trim}" stroke-width="${f(F * 0.045 / zm)}" fill="none"/>`;
  }
  push(o);
}

// ---- moons ----
// Lit region of a globe with phase ph, light coming from angle a
const phase = (R, ph) => `M0 ${f(-R)}A${f(R)} ${f(R)} 0 0 0 0 ${f(R)}A${f(Math.abs(1 - 2 * ph) * R)} ${f(R)} 0 0 ${ph > 0.5 ? 0 : 1} 0 ${f(-R)}Z`;
const craters = [[-0.35, 0.1, 0.2], [0.1, -0.45, 0.14], [0.3, 0.25, 0.24], [-0.1, 0.55, 0.13], [-0.55, -0.35, 0.12], [0.55, -0.2, 0.1], [0.02, 0.02, 0.09], [-0.62, 0.4, 0.08], [0.35, 0.68, 0.09]];
function moon(x, y, R, ph, rot) {
  push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * (2.4 + ph * 2.4))}" fill="url(#halo)" opacity="${f(0.45 + ph * 0.5)}"/>`);
  push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><circle r="${f(R)}" fill="url(#dark)"/><path d="${phase(R, ph)}" fill="url(#lit)"/>`);
  if (R > 12) push(craters.map(([a, b, c]) => `<circle cx="${f(a * R)}" cy="${f(b * R)}" r="${f(c * R)}" fill="#b5762f" opacity=".2"/><path d="M${f((a - c) * R)} ${f(b * R)}a${f(c * R)} ${f(c * R)} 0 0 0 ${f(c * R)} ${f(c * R)}" stroke="#fff3c4" stroke-width="${f(R * 0.022)}" fill="none" opacity=".45"/>`).join(""));
  push(`</g>`);
}
for (const l of lamps) {
  const k = F / l.z, [x, yb] = P(l.x, 0.16, l.z), [, yt] = P(l.x, l.y, l.z), R = 0.62 * k, c = mix("#0c2038", "#2a5d78", clamp(l.z / 60));
  push(`<ellipse cx="${f(x)}" cy="${f(yb)}" rx="${f(2.6 * k)}" ry="${f(0.55 * k)}" fill="url(#halo)" opacity="${f(0.4 + l.ph * 0.5)}"/>`);
  push(`<path d="M${f(x)} ${f(yb)}V${f(yt + R)}" stroke="${c}" stroke-width="${f(0.15 * k)}"/><path d="M${f(x - 0.2 * k)} ${f(yb)}l${f(0.08 * k)} ${f(-0.7 * k)}h${f(0.24 * k)}l${f(0.08 * k)} ${f(0.7 * k)}Z" fill="${c}"/>`);
  moon(x, yt, R, l.ph, -24);
  push(`<path d="M${f(x - R * 1.02)} ${f(yt + R * 0.2)}Q${f(x - R * 0.9)} ${f(yt + R * 1.12)} ${f(x)} ${f(yt + R * 1.12)}T${f(x + R * 1.02)} ${f(yt + R * 0.2)}" fill="none" stroke="${c}" stroke-width="${f(0.07 * k)}" stroke-linecap="round"/>`);
}

// ---- foreground lamp: post, scrolled arm, the last moon ----
const mx = 952, my = 200, MR = 92;
push(`<ellipse cx="850" cy="700" rx="420" ry="74" fill="url(#halo)" opacity=".8"/>`);
moon(mx, my, MR, 0.3, -52);
push(`<g fill="none" stroke="#0b1b31" stroke-linecap="round">
<path d="M800 690V66" stroke-width="17"/><path d="M800 92Q812 34 880 32T952 74V104" stroke-width="10"/><path d="M800 168Q858 160 862 108Q862 78 838 80Q820 84 826 102Q834 112 842 102" stroke-width="7"/>
<path d="M${mx - MR * 0.72} ${my - MR * 0.72}Q${mx} ${my - MR * 1.42} ${mx + MR * 0.72} ${my - MR * 0.72}" stroke-width="7"/>
<path d="M${mx - MR * 0.66} ${my - MR * 0.76}q-14 14-20 34M${mx + MR * 0.66} ${my - MR * 0.76}q14 14 20 34" stroke-width="6"/></g>
<path d="M764 706l8-34q2-60 18-92h20q16 32 18 92l8 34Z" fill="#0b1b31"/><path d="M784 580h32M776 640h48M768 676h64" stroke="#28506c" stroke-width="5"/><path d="M800 66l-9-14l9-24l9 24Z" fill="#0b1b31"/>
<path d="M807 690V170M811 580q12 32 15 92" stroke="#e09a4f" stroke-width="3" fill="none" opacity=".75"/>`);

// ladder: two rails and rungs, leaning on the post
const LA = [600, 742], LB = [778, 214], off = [34, 10];
const at = (t) => [lerp(LA[0], LB[0], t), lerp(LA[1], LB[1], t)];
push(`<path d="M590 752Q700 726 790 706L800 716Q700 742 640 762Z" fill="#0a1a2e" opacity=".5"/>`);
let rung = "", rl = "";
for (let k = 1; k < 15; k++) { const p = at(k / 15); rung += `M${f(p[0])} ${f(p[1])}l${off[0]} ${off[1]}`; }
push(`<g stroke-linecap="round" fill="none"><path d="${rung}" stroke="#6b4a30" stroke-width="7"/><path d="${rung}" stroke="#d08d4b" stroke-width="2.4" transform="translate(0 -2)"/>
<path d="M${LA}L${LB}" stroke="#4c3526" stroke-width="10"/><path d="M${LA[0] + off[0]} ${LA[1] + off[1]}L${LB[0] + off[0]} ${LB[1] + off[1]}" stroke="#5d4029" stroke-width="10"/>
<path d="M${LA[0] + off[0] + 3} ${LA[1] + off[1]}L${LB[0] + off[0] + 3} ${LB[1] + off[1]}" stroke="#e39e58" stroke-width="3"/></g>`);

// ---- the lamplighter ----
push(`<g stroke-linecap="round" stroke-linejoin="round">
<path d="M668 440Q700 466 688 500T682 548" stroke="#17273f" stroke-width="23" fill="none"/>
<path d="M664 549q4 -10 12 -14l18 2q14 6 22 10q3 7-2 9l-48 0Z" fill="#2b1d18"/>
<path d="M676 440Q724 454 722 474T703 513" stroke="#223650" stroke-width="24" fill="none"/><path d="M733 470Q728 490 716 510" stroke="#d58a48" stroke-width="3.5" fill="none"/>
<path d="M688 514q2-10 12-14l16 4q14 6 20 9q3 7-2 9l-44 0Z" fill="#38261d"/><path d="M716 503q14 5 20 9" stroke="#e39e58" stroke-width="3" fill="none"/>
<path d="M664 360Q640 400 634 452Q618 494 594 516Q632 530 676 512Q694 496 700 474Q716 452 712 420Q718 384 706 358Q686 346 664 360Z" fill="url(#coat)"/>
<path d="M650 420Q640 474 622 508M672 440Q668 480 652 512" stroke="#101f36" stroke-width="3" fill="none" opacity=".7"/>
<path d="M640 432Q676 446 712 432" stroke="#2b1d18" stroke-width="9" fill="none"/><path d="M684 436h13v10h-13Z" fill="#ffc665"/>
<path d="M690 372Q716 398 752 372" stroke="#2a3f5a" stroke-width="19" fill="none"/><path d="M700 377Q722 388 748 366" stroke="#d58a48" stroke-width="3" fill="none"/>
<path d="M746 380q-4-14 8-18q14-2 14 8q-2 14-14 14Z" fill="#a4643c"/>
<path d="M678 336Q636 330 606 350Q590 358 566 350Q584 374 616 368Q648 356 684 360Z" fill="#c8452f"/><path d="M680 350Q640 372 628 398Q622 414 604 420Q630 432 644 408Q656 384 692 362Z" fill="#a33425"/>
<path d="M672 352Q690 370 716 354L712 336L676 334Z" fill="#dc573a"/>
<circle cx="696" cy="318" r="24" fill="#e9ac7c"/><path d="M676 304Q670 330 682 340Q690 330 688 306Z" fill="#e8e4da"/>
<path d="M717 308q15 7 12 15q-6 5-14 2Z" fill="#f5bd87"/><path d="M700 326Q714 320 726 328Q724 344 716 354Q700 356 694 342Q692 332 700 326Z" fill="#fff3dc"/><path d="M684 322q6 6 5 14" stroke="#b87a54" stroke-width="3" fill="none"/>
<path d="M708 310q5-4 9 0" stroke="#2b1d18" stroke-width="3.5" fill="none"/><path d="M704 303q8-6 15-2" stroke="#fff3dc" stroke-width="4" fill="none"/>
<path d="M666 306Q694 286 730 300L727 307Q696 296 670 313Z" fill="#101f36"/><path d="M674 302L666 238Q692 224 716 236L720 296Q696 288 674 302Z" fill="#1b2e49"/><path d="M673 290Q694 278 719 285L720 296Q696 288 675 302Z" fill="#c8452f"/><path d="M714 238L718 286M722 298l7 3" stroke="#e39e58" stroke-width="3.5" fill="none"/>
<path d="M690 372Q738 372 746 344T766 290" stroke="#35495f" stroke-width="21" fill="none"/><path d="M708 378Q748 376 755 346T774 294" stroke="#eda55a" stroke-width="4" fill="none"/>
<path d="M742 288L874 252" stroke="#7a5230" stroke-width="6"/><path d="M746 285L874 250" stroke="#f3bf74" stroke-width="2"/>
<circle cx="768" cy="281" r="11.5" fill="#c37b49"/><path d="M761 275l15-4" stroke="#f3bf87" stroke-width="4"/>
<path d="M864 249l12 -6l8 14l-12 6Z" fill="#c98a3f"/></g>
<circle cx="884" cy="240" r="70" fill="url(#halo)"/><path d="M876 256Q862 238 878 222Q884 212 882 200Q900 214 898 234Q900 250 888 256Z" fill="#ff9a38"/><path d="M880 254Q872 242 882 230Q890 236 890 246Q888 254 882 255Z" fill="#fff6cf"/>`);

// basket of spare moons, and a cat who has seen it all before
push(`<ellipse cx="452" cy="750" rx="96" ry="14" fill="#0a1a2e" opacity=".55"/>`);
for (const [x, y, R] of [[424, 672, 26], [480, 668, 30], [452, 684, 25]]) push(`<g transform="translate(${x} ${y})"><circle r="${R}" fill="url(#dark)"/>${craters.slice(0, 5).map(([a, b, c]) => `<circle cx="${f(a * R)}" cy="${f(b * R)}" r="${f(c * R)}" fill="#24435e" opacity=".55"/>`).join("")}<path d="M${f(R * 0.3)} ${f(-R * 0.95)}A${R} ${R} 0 0 1 ${f(R * 0.95)} ${f(R * 0.3)}" stroke="#ffcf83" stroke-width="3" fill="none"/></g>`);
push(`<path d="M380 684H526L510 752H396Z" fill="#7a4f2e"/>`);
let wk = ""; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const y = 692 + j * 13, a = lerp(382, 395, j / 5), b = lerp(524, 511, j / 5), w = (b - a) / 9; wk += `M${f(a + i * w + (j % 2) * 4)} ${y}q${f(w / 2)} ${i % 2 === j % 2 ? 7 : -5} ${f(w - 3)} 0`; }
push(`<path d="${wk}" stroke="#c88a4c" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M376 684H530" stroke="#d99a5a" stroke-width="10" stroke-linecap="round"/><path d="M400 684Q452 560 508 684" stroke="#8f5e36" stroke-width="7" fill="none"/>`);
push(`<g transform="translate(300 742)"><ellipse cx="4" cy="4" rx="46" ry="8" fill="#0a1a2e" opacity=".55"/>
<path d="M-26 4Q-34 -34-8 -58Q-14 -74-10 -92L2 -80H18L30 -92Q36 -74 26 -60Q34 -30 30 4Z" fill="#0d1d33"/><path d="M-20 2Q-60 6-64 -20Q-64 -36-52 -36" stroke="#0d1d33" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M30 -92Q36 -74 26 -60Q34 -30 30 2" stroke="#e39e58" stroke-width="3" fill="none"/><path d="M4 2V-22M14 2V-22" stroke="#24405c" stroke-width="2.5"/></g>`);
push(`</g><rect width="${W}" height="${H}" filter="url(#paper)" opacity=".16"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 182</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
