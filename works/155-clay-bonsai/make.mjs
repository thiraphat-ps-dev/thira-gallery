// 155 — Clay Bonsai
// A bonsai in modelling clay. Foliage pads are balls packed on flattened domes, each ball toned by
// how much its spot on the dome faces the light; the trunk is a stack of offset, shrinking tubes.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 15501;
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Blend two #rrggbb colours
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
// Smooth path through points (Catmull-Rom turned into cubic beziers)
const curve = (pts, close = false) => {
  const n = pts.length, at = (i) => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (close ? "Z" : "");
};
// Sample a smooth open curve through points at t in 0..1
const spline = (pts, t) => {
  const n = pts.length - 1, u = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(u), k = u - i;
  const at = (j) => pts[Math.max(0, Math.min(n, j))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3));
};

const out = [];
const push = (s) => out.push(s);
push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Clay Bonsai</title>`);

const TONES = [["#1f6b63", "#0f4a4a", "#0a3538"], ["#2f8a74", "#1b645b", "#0f4a47"], ["#4aa883", "#2b8069", "#175a52"], ["#70c596", "#419a78", "#23705f"], ["#a2deac", "#64b88a", "#368a6c"]];
const PINK = ["#ffd9d2", "#f79a92", "#cf5f62"], MOSS = [["#c9dc7c", "#9dbb52", "#6c8a38"], ["#dfe996", "#b4cc62", "#7f9c42"]];
const clay = (id, [a, b, c]) => `<radialGradient id="${id}" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
push(`<defs>
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3cc"/><stop offset="0.55" stop-color="#fbc9ab"/><stop offset="1" stop-color="#f0a98d"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3af92" stop-opacity="0"/><stop offset="0.35" stop-color="#f6b99d"/><stop offset="1" stop-color="#ffd2b8"/></linearGradient>
<radialGradient id="spot" cx="0.3" cy="0.15" r="0.7"><stop offset="0" stop-color="#fff6ea" stop-opacity="0.9"/><stop offset="1" stop-color="#fff6ea" stop-opacity="0"/></radialGradient>
<linearGradient id="pot" x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stop-color="#6f86d8"/><stop offset="0.22" stop-color="#8ea3ec"/><stop offset="0.6" stop-color="#5467bd"/><stop offset="1" stop-color="#33408a"/></linearGradient>
<linearGradient id="potv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2660" stop-opacity="0.55"/><stop offset="0.28" stop-color="#1d2660" stop-opacity="0"/><stop offset="0.75" stop-color="#1d2660" stop-opacity="0.05"/><stop offset="1" stop-color="#1d2660" stop-opacity="0.6"/></linearGradient>
${TONES.map((t, i) => clay("t" + i, t)).join("")}${clay("p", PINK)}${MOSS.map((t, i) => clay("m" + i, t)).join("")}
${clay("stone", ["#f4ece4", "#cdbfb8", "#8d7b80"])}${clay("shell", ["#ffe08a", "#f2ae3d", "#b56a1e"])}
<filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="b2" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/><rect y="560" width="${W}" height="240" fill="url(#floor)"/><rect width="${W}" height="${H}" fill="url(#spot)"/>`);

// Pads: [x, y, half-width, half-height]. The tree leans right, as if the wind always came from the left.
const pads = [[690, 142, 118, 62], [520, 226, 122, 56], [850, 262, 142, 60], [402, 356, 142, 58], [676, 300, 112, 52], [905, 428, 124, 50]];

// ---- soft shadow of the whole tree on the backdrop, and the contact shadow of the tray
push(`<g filter="url(#b1)" fill="#b4564a" opacity="0.34">${pads.map(([x, y, a, b]) => `<ellipse cx="${x + 104}" cy="${y + 70}" rx="${a}" ry="${b}"/>`).join("")}<path d="M690 700Q760 520 720 420T800 240" stroke="#b4564a" stroke-width="60" fill="none"/></g>
<ellipse cx="650" cy="742" rx="330" ry="26" fill="#8f3f3c" opacity="0.45" filter="url(#b2)"/>`);

// Tube of clay along a spline: shrinking copies slide toward the light and get paler
function tube(pts, width, cols, n = 9, steps = 20) {
  for (let k = 0; k < n; k++) {
    const q = 1 - k / n * 0.94, L = [], R = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = spline(pts, t), a = spline(pts, Math.max(0, t - 0.03)), b = spline(pts, Math.min(1, t + 0.03)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const w = width(t) / 2, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = (nx * -0.8 + ny * -0.6), off = (1 - q) * w * 0.62 * s;
      L.push([p[0] + nx * (off + w * q), p[1] + ny * (off + w * q)]); R.unshift([p[0] + nx * (off - w * q), p[1] + ny * (off - w * q)]);
    }
    const u = k / (n - 1) * (cols.length - 1), j = Math.min(cols.length - 2, Math.floor(u));
    push(`<path d="${curve([...L, ...R], true)}" fill="${mix(cols[j], cols[j + 1], u - j)}"/>`);
  }
}
const BARK = ["#5a2f33", "#7c4540", "#a8674f", "#d0906a", "#eab58c"];
const trunk = [[572, 640], [596, 582], [668, 520], [690, 440], [612, 380], [590, 316], [650, 250], [690, 170]];

// Dome of balls. back = the shaded underside drawn before the branch, front = the lit crown
function pad([x, y, a, b], n) {
  const balls = [];
  for (let i = 0; i < n; i++) {
    const z = 1 - (i + 0.5) / n * 1.28, q = Math.sqrt(Math.max(0, 1 - z * z)), t = i * 2.39996 + r(-0.12, 0.12); // fibonacci cap, a little past the equator
    const nx = Math.cos(t) * q, nd = Math.sin(t) * q; // nd: toward the viewer
    if (nd < -0.35) continue;
    const lit = nx * -0.5 + z * 0.72 + nd * 0.42 + r(-0.12, 0.12);
    balls.push([x + nx * a, y - z * b + nd * b * 0.34, r(19, 27) * (0.82 + a / 700), clamp(Math.round(lit * 3.4 + 1.1), 0, 4), nd - z * 0.35]);
  }
  balls.sort((p, q) => p[4] - q[4]);
  return balls;
}
const drawBalls = (l) => push(l.map(([x, y, q, t]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="url(#t${t})"/>`).join(""));

// ---- tray: feet, body, rim, soil
for (const x of [430, 742]) push(`<path d="M${x - 40} 706H${x + 52}L${x + 40} 744Q${x + 6} 752 ${x - 28} 744Z" fill="#3a488f"/><path d="M${x - 34} 708H${x + 10}L${x + 4} 742Q${x - 12} 744 ${x - 24} 740Z" fill="#6f84d6" opacity="0.8"/>`);
push(`<path id="tb" d="M326 634C330 672 352 708 392 718C470 736 706 736 784 718C824 708 846 672 850 634Z" fill="url(#pot)"/><path d="M326 634C330 672 352 708 392 718C470 736 706 736 784 718C824 708 846 672 850 634Z" fill="url(#potv)"/>
<path d="M372 684Q386 702 420 706" stroke="#c4d0fb" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.55"/>`);
for (let k = 0; k < 7; k++) push(`<ellipse cx="${f(588 - k * 0.7)}" cy="${f(632 - k * 1.1)}" rx="${f(262)}" ry="${f(42)}" fill="none" stroke="${mix("#3a4a9c", "#b9c8fb", k / 6)}" stroke-width="${f(24 - k * 3.4)}"/>`);
push(`<ellipse cx="588" cy="632" rx="250" ry="33" fill="#5b3431"/><ellipse cx="600" cy="640" rx="226" ry="24" fill="#7a4a3c"/>`);
// moss mounds inside the rim, back to front
const moss = [];
for (let i = 0; i < 118; i++) { const t = r(0, 6.283), q = Math.sqrt(rand()); const x = 588 + Math.cos(t) * q * 234, d = Math.sin(t) * q; moss.push([x, 634 + d * 25 - 16 * Math.cos((x - 560) / 180) * (1 - d * 0.5), r(12, 19), d]); }
moss.sort((p, q) => p[3] - q[3]);
const mossOut = (l) => push(l.map(([x, y, q]) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(q * 1.15)}" ry="${f(q * 0.82)}" fill="url(#m${rand() < 0.5 ? 0 : 1})"/>`).join(""));
mossOut(moss.filter((m) => m[3] < 0.32));

// ---- roots, branches and trunk with pads threaded between them
const P = pads.map((p, i) => pad(p, [120, 118, 140, 134, 104, 112][i]));
const under = ([x, y, a, b]) => push(`<ellipse cx="${x + 4}" cy="${y + b * 0.26}" rx="${f(a * 0.9)}" ry="${f(b * 0.42)}" fill="#0a3538"/>`);
const taper = (a, b) => (t) => lerp(a, b, t) * Math.min(1, 0.12 + Math.sqrt(t * 9)); // rounded where it is pressed on
push(`<ellipse cx="596" cy="646" rx="104" ry="15" fill="#4a5a24" opacity="0.5" filter="url(#b2)"/>`);
under(pads[4]); under(pads[2]); under(pads[5]);
tube([[684, 456], [758, 470], [826, 446], [900, 440]], taper(30, 12), BARK, 8, 14);
drawBalls(P[5]);
tube([[614, 306], [700, 322], [770, 300], [850, 276]], taper(26, 10), BARK, 8, 14);
drawBalls(P[2]);
under(pads[0]); under(pads[1]);
tube(trunk, (t) => lerp(92, 16, Math.pow(t, 0.62)) + 34 * Math.pow(1 - t, 9), BARK, 11, 34);
// bark: soft grooves pressed in with a tool, a dark line with a pale lip
let g1 = "";
for (let i = 0; i < 17; i++) {
  const t0 = r(0.02, 0.7), o = r(-0.32, 0.34), pts = [0, 0.03, 0.06, 0.09].map((d) => { const t = t0 + d, p = spline(trunk, t), q = spline(trunk, t + 0.02), l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = lerp(92, 16, Math.pow(t, 0.62)); return [p[0] - (q[1] - p[1]) / l * w * o + r(-1.5, 1.5), p[1] + (q[0] - p[0]) / l * w * o]; });
  g1 += curve(pts);
}
push(`<path d="${g1}" transform="translate(1.8 2)" fill="none" stroke="#ffd9b4" stroke-width="3" stroke-linecap="round" opacity="0.5"/><path d="${g1}" fill="none" stroke="#6b3a36" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`);
push(`<ellipse cx="672" cy="505" rx="12" ry="16" fill="#6b3a36" transform="rotate(38 672 505)"/><ellipse cx="674" cy="507" rx="7.500" ry="10.500" fill="#d99a72" transform="rotate(38 674 507)"/>`);
drawBalls(P[4]);
under(pads[3]);
tube([[618, 388], [560, 400], [492, 386], [410, 372]], taper(34, 12), BARK, 8, 14);
drawBalls(P[3]);
tube([[600, 306], [576, 268], [536, 246]], taper(22, 12), BARK, 7, 8);
drawBalls(P[1]); drawBalls(P[0]);
// a few blossoms pressed onto the lit side
for (const [i, u, v] of [[0, -0.5, -0.5], [0, 0.35, -0.8], [0, 0.15, 0.05], [1, -0.6, -0.35], [1, 0.1, -0.75], [2, 0.5, -0.5], [2, -0.25, -0.75], [2, 0.75, 0.05], [3, -0.7, -0.1], [3, -0.1, -0.7], [3, 0.4, -0.2], [4, 0.15, -0.2], [5, 0.45, -0.45], [5, -0.2, -0.1]]) {
  const x = pads[i][0] + u * pads[i][2], y = pads[i][1] + v * pads[i][3], a0 = r(0, 1.2);
  push(`<g transform="translate(${f(x)} ${f(y)})"><ellipse cx="4" cy="6" rx="17" ry="14" fill="#0a3538" opacity="0.4"/>${[0, 1, 2, 3, 4].map((k) => `<circle cx="${f(Math.cos(a0 + k * 1.257) * 9.5)}" cy="${f(Math.sin(a0 + k * 1.257) * 8.5)}" r="8" fill="url(#p)"/>`).join("")}<circle r="5" fill="url(#shell)"/></g>`);
}
// surface roots gripping the soil, half buried by the front moss
tube([[560, 606], [524, 622], [486, 628], [450, 640]], taper(36, 8), BARK, 7, 12);
tube([[606, 604], [636, 622], [668, 630], [694, 644]], taper(36, 8), BARK, 7, 12);
tube([[584, 606], [580, 624], [590, 638], [584, 650]], taper(34, 12), BARK, 7, 12);
mossOut(moss.filter((m) => m[3] >= 0.32));

// ---- things on the moss and floor: two stones, a snail making the climb
push(`<ellipse cx="742" cy="640" rx="46" ry="12" fill="#4a5a24" opacity="0.5"/><path d="M700 636C698 604 722 586 748 590C776 592 792 612 786 636C770 648 716 648 700 636Z" fill="url(#stone)"/><path d="M770 640C768 622 782 614 796 616C812 618 818 632 812 642C800 650 780 650 770 640Z" fill="url(#stone)"/>`);
push(`<ellipse cx="300" cy="752" rx="82" ry="11" fill="#8f3f3c" opacity="0.5" filter="url(#b2)"/>`);
tube([[228, 748], [268, 742], [318, 744], [348, 730], [356, 704]], (t) => t < 0.75 ? lerp(8, 28, Math.sqrt(t / 0.75)) : lerp(28, 24, (t - 0.75) * 4), ["#b98a72", "#d9ab8c", "#f0cbaa", "#ffe6cc"], 7, 18);
push(`<path d="M352 696Q350 678 342 668M362 696Q368 680 376 672" stroke="#e2b795" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="341" cy="666" r="6" fill="#4a2c30"/><circle cx="377" cy="670" r="6" fill="#4a2c30"/><circle cx="339" cy="664" r="1.800" fill="#fff"/><circle cx="375" cy="668" r="1.800" fill="#fff"/><path d="M360 712q7 4 9 -3" stroke="#a5604f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<circle cx="286" cy="706" r="37" fill="url(#shell)"/>`);
const sp = []; for (let i = 0; i <= 26; i++) { const u = i / 26, t = 2.2 + u * 12.2; sp.push([286 + Math.cos(t) * 33 * (1 - u * 0.92), 706 + Math.sin(t) * 33 * (1 - u * 0.92)]); }
push(`<path d="${curve(sp)}" transform="translate(-1.5 -2)" fill="none" stroke="#ffedb0" stroke-width="4" opacity="0.6" stroke-linecap="round"/><path d="${curve(sp)}" fill="none" stroke="#a85c1a" stroke-width="4" stroke-linecap="round" opacity="0.75"/>`);

push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#5a4038" opacity="0.4">thira-gallery · 155</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
