// 185 — How Deep Does a Carrot Go
// Flat colour, no outlines and no filters. Everything on the planet is drawn upright in its own little
// frame, then stood on the ground by rotating that frame round the planet's centre; the soil is cut open.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18505;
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

// Curve helpers: Catmull-Rom through points, either as an SVG path or as a dense polyline
const spline = (p, closed = true, n = 12) => {
  const q = [], N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      q.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (!closed) q.push(p[N - 1]);
  return q;
};
const smooth = (p, closed = true) => {
  const N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
};
const line = (p, closed = false) => "M" + p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + (closed ? "Z" : "");
const inside = (p, x, y) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
const box = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
const C = [600, 868], R = 440;
const SKY = "#ee6548", CREAM = "#fff0d6", SOIL = "#43244e", SUN = "#ffc845", ORANGE = "#ff8b2b", TEAL = "#1f9c86", DK = "#2a1638";
const stand = (deg, s, sc = 1, dy = 0) => push(`<g transform="translate(${C[0]} ${C[1]}) rotate(${deg}) translate(0 ${-R + dy})${sc === 1 ? "" : ` scale(${sc})`}">${s}</g>`);
const polar = (deg, rad) => { const a = ((deg - 90) * Math.PI) / 180; return [C[0] + Math.cos(a) * rad, C[1] + Math.sin(a) * rad]; };
const ring = (rad, amp, k, ph) => { const p = []; for (let d = 0; d < 360; d += 5) p.push(polar(d, rad + amp * Math.sin((d * k * Math.PI) / 180 + ph) + amp * 0.5 * Math.sin((d * (k + 4) * Math.PI) / 180))); return smooth(p); };

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>How Deep Does a Carrot Go</title>
<defs><clipPath id="pl"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="${SKY}"/>`);

// ---- sky: orbits, a ringed neighbour, a moon with one tree, stars ----
push(`<g fill="none" stroke="#f98a62" stroke-width="2"><circle cx="${C[0]}" cy="${C[1]}" r="610"/><circle cx="${C[0]}" cy="${C[1]}" r="760" stroke-dasharray="3 13" stroke-width="4" stroke-linecap="round"/></g>`);
let s1 = "", s2 = "";
for (let i = 0; i < 90; i++) { const x = r(0, W), y = r(0, 620); if (Math.hypot(x - C[0], y - C[1]) < 520) continue; const q = r(1.2, 3); s1 += `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 0 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-2 * q)} 0`; }
for (const [x, y, q] of [[392, 66, 13], [742, 74, 10], [1118, 330, 14], [66, 410, 12], [905, 58, 8], [300, 210, 7], [1010, 455, 8]]) s2 += `M${x} ${y - q}Q${x} ${y} ${x + q} ${y}Q${x} ${y} ${x} ${y + q}Q${x} ${y} ${x - q} ${y}Q${x} ${y} ${x} ${y - q}Z`;
push(`<path d="${s1}" fill="#ffb58a"/><path d="${s2}" fill="${CREAM}"/>`);
push(`<g transform="translate(168 146) rotate(-16)"><path d="M-182 0A182 40 0 0 1 182 0L160 0A160 26 0 0 0 -160 0Z" fill="#b83a3f"/><circle r="102" fill="${SUN}"/><path d="M-98 -28Q0 -6 98 -28L101 -8Q0 16-101 -8ZM-96 34Q0 58 96 34L86 54Q0 76-86 54Z" fill="#f7a23a"/><path d="M40 -94A102 102 0 0 1 40 94A124 124 0 0 0 40 -94Z" fill="#e8812f"/><path d="M-182 0A182 40 0 0 0 182 0L160 0A160 26 0 0 1 -160 0Z" fill="${CREAM}"/></g>`);
push(`<g transform="translate(1028 176)"><circle r="56" fill="#f7c9a0"/><path d="M20 -52A56 56 0 0 1 20 52A70 70 0 0 0 20 -52Z" fill="#dd9477"/><circle cx="-18" cy="6" r="13" fill="#e6a986"/><circle cx="12" cy="30" r="8" fill="#e6a986"/><circle cx="-6" cy="-28" r="6" fill="#e6a986"/><g transform="rotate(24) translate(0 -54)"><path d="M-4 4L-2 -26H3L5 4Z" fill="${DK}"/><path d="M0 -84Q22 -58 20 -40Q16 -20 0 -20T-20 -40Q-22 -58 0 -84Z" fill="${TEAL}"/><path d="M0 -84Q22 -58 20 -40Q16 -20 0 -20Q12 -44 0 -84Z" fill="#14705f"/></g></g>`);
// comet
push(`<path d="M690 176L884 104L694 194Z" fill="#f98a62"/><path d="M684 180L800 142L690 198Z" fill="#ffb58a"/><circle cx="688" cy="188" r="11" fill="${CREAM}"/>`);

// ---- the planet, cut open ----
push(`<circle cx="${C[0]}" cy="${C[1]}" r="${R + 9}" fill="${TEAL}"/><g clip-path="url(#pl)"><rect x="150" y="400" width="900" height="420" fill="${SOIL}"/>
<path d="${ring(392, 7, 9, 1)}" fill="#5b2f5c"/><path d="${ring(318, 9, 7, 2)}" fill="#7a3a5f"/><path d="${ring(236, 9, 6, 0.4)}" fill="#a04a5c"/><path d="${ring(150, 8, 5, 3)}" fill="#cf6a4e"/><path d="${ring(78, 5, 4, 1)}" fill="${SUN}"/>`);
// stones, bones, small lives in the soil
let st = "", st2 = "";
for (let i = 0; i < 150; i++) { const d = r(-85, 85), q = polar(d, r(90, 425)), a = r(2.5, 7); if (Math.abs(q[0] - 600) < 120) continue; const p = `M${f(q[0] - a)} ${f(q[1])}q${f(a * 0.3)} ${f(-a)} ${f(a)} ${f(-a * 0.8)}t${f(a)} ${f(a)}q${f(-a * 0.6)} ${f(a * 0.7)} ${f(-2 * a)} ${f(-a * 0.2)}Z`; i % 2 ? (st += p) : (st2 += p); }
push(`<path d="${st}" fill="${DK}" opacity=".45"/><path d="${st2}" fill="#ffb58a" opacity=".45"/></g>`);
// grass fringe
let g1 = "", g2 = "";
for (let d = -80; d < 80; d += 0.85) { const a = polar(d - 0.42, R + 5), b = polar(d + 0.42, R + 5), t = polar(d + r(-0.8, 0.8), R + r(12, 24)); (rand() < 0.6 ? 1 : 0) ? (g1 += `M${a.map(f).join(" ")}L${t.map(f).join(" ")}L${b.map(f).join(" ")}Z`) : (g2 += `M${a.map(f).join(" ")}L${t.map(f).join(" ")}L${b.map(f).join(" ")}Z`); }
push(`<path d="${g1}" fill="${TEAL}"/><path d="${g2}" fill="#5cc48c"/>`);

// roots: a proper row of vegetables under their own leaves
const leafUp = (h, c) => `<path d="M0 6Q-4 ${-h * 0.5}-${f(h * 0.5)} ${-h * 0.8}Q-2 ${-h * 0.7} 0 0ZM0 6Q-6 ${-h * 0.6} 1 ${-h}Q8 ${-h * 0.6} 0 6ZM0 6Q4 ${-h * 0.5} ${f(h * 0.5)} ${-h * 0.8}Q2 ${-h * 0.7} 0 0Z" fill="${c}"/>`;
const radish = leafUp(40, "#5cc48c") + `<path d="M0 8Q30 8 28 34Q24 58 4 66Q2 80 6 96Q-4 82-4 66Q-26 56-28 34Q-30 8 0 8Z" fill="#f0476a"/><path d="M12 10Q30 12 28 34Q24 58 4 66Q24 36 12 10Z" fill="#b92a55"/><path d="M-18 24Q-22 36-14 46" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-4 66Q-2 82 6 96Q2 80 4 66Z" fill="${CREAM}"/>`;
const turnip = leafUp(50, "#5cc48c") + `<path d="M0 6Q42 6 40 36Q34 64 4 72Q0 90 4 108Q-6 90-5 72Q-36 64-40 36Q-42 6 0 6Z" fill="${CREAM}"/><path d="M0 6Q42 6 40 32Q0 46-40 32Q-42 6 0 6Z" fill="#a24a96"/><path d="M22 10Q42 12 40 36Q34 64 4 72Q34 40 22 10Z" fill="#c9a08f"/><path d="M22 10Q42 12 40 32Q34 35 29 36Q30 22 22 10Z" fill="#7a3078"/>`;
const smallCar = leafUp(42, "#5cc48c") + `<path d="M-18 8Q0 0 18 8Q16 60 0 104Q-16 60-18 8Z" fill="${ORANGE}"/><path d="M8 5Q18 6 18 8Q16 60 0 104Q14 50 8 5Z" fill="#d65f1e"/><path d="M-14 28h12M-12 50h9M4 40h9" stroke="#d65f1e" stroke-width="3" stroke-linecap="round"/>`;
stand(-20, turnip); stand(-29.5, radish); stand(-38, smallCar); stand(37, radish); stand(47, turnip); 
// potatoes and a sleeping mole with a helmet of its own
const pot = polar(23.5, 338); push(`<g transform="translate(${f(pot[0])} ${f(pot[1])}) rotate(18)"><ellipse rx="26" ry="19" fill="#d9a15e"/><path d="M8 -18Q26 -14 26 0Q24 18 0 19Q20 6 8 -18Z" fill="#b0743f"/><circle cx="-8" cy="-4" r="2.6" fill="#7a4a2e"/><circle cx="6" cy="6" r="2.6" fill="#7a4a2e"/><ellipse cx="34" cy="26" rx="19" ry="14" fill="#d9a15e"/><circle cx="32" cy="24" r="2.2" fill="#7a4a2e"/></g>`);
push(`<g transform="translate(838 712) rotate(-6)"><path d="M-84 24Q-92 -44-20 -52Q74 -58 86 0Q90 40 30 44Q-70 50-84 24Z" fill="${DK}"/><path d="M-30 34Q-44 -16 8 -28Q58 -30 62 12Q62 34 42 36Z" fill="#8a6a86"/><path d="M34 -24Q60 -18 62 12Q62 34 42 36Q54 8 34 -24Z" fill="#6a4a6c"/><circle cx="-34" cy="10" r="31" fill="#ffd9b0" opacity=".28"/><path d="M-8 26Q-14 -8-32 -8Q-50 -4-60 16Q-56 28-34 30Z" fill="#8a6a86"/><path d="M-60 16q-8-2-7 5q3 6 9 2Z" fill="#f0476a"/><path d="M-44 8q6 6 12 1" stroke="${DK}" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="-34" cy="10" r="31" fill="none" stroke="${CREAM}" stroke-width="5"/><path d="M-52 -10q8-10 20-10" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0 34q-6-14 6-14q12 2 10 14Z" fill="#f7c9a0"/><path d="M-52 -60h11l-11 13h11M-36 -82h15l-15 17h15" stroke="${CREAM}" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`);
// ammonite and a bone on the left
push(`<g transform="translate(338 716)"><circle r="40" fill="#f7c9a0"/><path d="M6 -40A40 40 0 0 1 6 40A56 56 0 0 0 6 -40Z" fill="#dd9477"/><path d="M0 0q6-8 12 0t-8 14t-20-12t18-24t30 20t-24 34" stroke="#7a3a5f" stroke-width="5" fill="none" stroke-linecap="round"/></g><g transform="translate(292 634) rotate(-32)" fill="${CREAM}"><rect x="-26" y="-5" width="52" height="10"/><circle cx="-28" cy="-6" r="8"/><circle cx="-28" cy="6" r="8"/><circle cx="28" cy="-6" r="8"/><circle cx="28" cy="6" r="8"/></g>
<path d="M432 668q12-16 24 0t24 0t22-4" stroke="#ff9d9a" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="500" cy="661" r="1.8" fill="${DK}"/>`);

// ---- THE carrot ----
const car = [[600, 424], [648, 420], [694, 440], [704, 494], [690, 566], [664, 650], [636, 730], [618, 790], [612, 840], [596, 840], [582, 780], [556, 712], [526, 632], [506, 560], [496, 490], [508, 440], [554, 420]];
push(`<path d="${smooth(car)}" fill="${ORANGE}"/><path d="M648 421Q706 434 704 494Q692 610 636 730Q618 780 612 840H604Q668 640 662 500Q660 440 648 421Z" fill="#d65f1e"/><path d="M536 446Q518 470 522 520Q526 566 540 604Q532 540 540 500Q544 466 556 444Z" fill="#ffb45c"/>`);
push(`<g stroke-linecap="round" fill="none" stroke="#d65f1e" stroke-width="6"><path d="M501 520q30 9 56 2M509 578q18 6 34 3M530 642q26 8 48 0M554 704q14 4 26 0M586 548q22 6 40 0M596 616q14 4 28 0M592 762q8 3 18 0"/><path d="M696 540q-22 8-40 4M678 610q-14 5-26 2M652 688q-12 4-22 2" stroke="#a8431a"/></g><g stroke="${ORANGE}" stroke-width="4" stroke-linecap="round"><path d="M514 590l-24 14M694 560l26 14M548 690l-20 16M656 672l20 12"/></g>`);
// modest little leaves above ground
stand(0, `<path d="M-52 2Q0 -18 52 2Q0 16-52 2Z" fill="#d65f1e"/><path d="M0 0Q-6 -34-34 -48M0 0Q-2 -40 2 -66M0 0Q8 -34 34 -46" stroke="${TEAL}" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#5cc48c"><path d="M-34 -48q-20 2-26-12q16-6 26 12q-10-14 2-26q12 10-2 26q12-10 20 0q-6 12-20 0Z"/><path d="M2 -66q-20-4-20-20q16 0 20 20q-6-20 2-32q12 12-2 32q6-18 20-18q0 16-20 18Z"/><path d="M34 -46q-16-6-12-20q14 4 12 20q0-18 12-24q8 14-12 24q14-8 24 2q-10 12-24-2Z"/></g>`, 1, -4);

// ---- greenhouse ----
stand(-31, `<path d="M-92 4V-34Q-92 -128 0 -128Q92 -128 92 -34V4Z" fill="#ffb58a"/><path d="M34 -120Q92 -104 92 -34V4H60V-34Q60 -96 34 -120Z" fill="#f98a62"/>
<path d="M-58 4V-60Q-62 -84-46 -92M-58 -40q-18-4-20-18q18 0 20 18q14-4 18-18q-18 0-18 18" stroke="${TEAL}" stroke-width="5" fill="${TEAL}"/><circle cx="-46" cy="-92" r="12" fill="${CREAM}"/><circle cx="-46" cy="-92" r="5" fill="#f0476a"/>
<path d="M-18 4V-70" stroke="${TEAL}" stroke-width="6"/><path d="M-18 -20q-22-2-24-20q20 0 24 20ZM-18 -34q22-2 24-20q-20 0-24 20ZM-18 -54q-20-2-20-18q18 0 20 18ZM-18 -66q18-4 16-20q-16 4-16 20Z" fill="${TEAL}"/><circle cx="-34" cy="-14" r="8" fill="#f0476a"/><circle cx="0" cy="-26" r="8" fill="#f0476a"/><circle cx="-34" cy="-44" r="7" fill="${SUN}"/>
<path d="M50 4Q36 -20 48 -44Q54 -60 46 -74M48 -30q18-2 22-18q-18 0-22 18M48 -10q-18-4-20-20q18 2 20 20" stroke="#14705f" stroke-width="6" fill="#14705f"/><path d="M34 -80q12-16 24 0q-2 14-12 14t-12-14Z" fill="#f0476a"/>
<path d="M-92 4V-34Q-92 -128 0 -128Q92 -128 92 -34V4M0 -128V4M-90 -48H90M-46 -118V4M46 -118V4" stroke="${CREAM}" stroke-width="6" fill="none"/><path d="M-98 -4H98V8H-98Z" fill="${CREAM}"/><path d="M60 -4H98V8H60Z" fill="#dcb99a"/><path d="M-78 -58Q-74 -92-52 -104" stroke="${CREAM}" stroke-width="7" stroke-linecap="round" fill="none"/>`);
// ---- robot scarecrow far left ----
stand(-55, `<path d="M-3 4V-70H4V4Z" fill="${DK}"/><path d="M-46 -58H48V-50H-46Z" fill="${DK}"/><path d="M-24 -70H26L32 -22H-30Z" fill="${SUN}"/><path d="M12 -70H26L32 -22H14Z" fill="#e8812f"/><path d="M-22 -110H24V-74H-22Z" fill="${CREAM}"/><path d="M10 -110H24V-74H10Z" fill="#dcb99a"/><circle cx="-9" cy="-94" r="5" fill="${DK}"/><circle cx="9" cy="-94" r="5" fill="${DK}"/><path d="M-10 -82H12" stroke="${DK}" stroke-width="3"/><path d="M-34 -110H36L16 -118L10 -138H-10L-14 -118Z" fill="#b83a3f"/><path d="M-52 -72q-8 0-8 10q10 10 16-4M50 -72q10 0 8 12q-10 8-14-6" fill="${CREAM}"/>`);
// ---- tomatoes on canes, then the rocket ----
stand(32, `<path d="M-34 6L-22 -124M34 6L22 -124M-30 -30H31M-26 -76H27" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/><path d="M0 6Q-14 -30 2 -60T0 -118" stroke="${TEAL}" stroke-width="7" fill="none"/><path d="M-4 -24q-30 4-34-16q24-8 34 16ZM2 -46q30 2 34-18q-26-6-34 18ZM2 -76q-28 2-32-18q24-6 32 18ZM4 -96q22-2 24-20q-20-2-24 20ZM0 -114q-14-8-10-22q14 6 10 22Z" fill="#5cc48c"/>${[[-20, -18], [20, -26], [-16, -56], [22, -80], [-14, -86], [14, -52]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 10 : 12}" fill="#f0476a"/><path d="M${x + 3} ${y - (i % 2 ? 9 : 11)}q9 4 6 14q-4 7-10 6q8-8 4-20Z" fill="#b92a55"/><path d="M${x - 5} ${y - 9}l5 3l5-4" stroke="${TEAL}" stroke-width="3" fill="none"/>`).join("")}`);
stand(56, `<path d="M-30 -26L-52 6H-30L-18 -10ZM30 -26L52 6H30L18 -10Z" fill="#b83a3f"/><path d="M0 -178Q38 -136 36 -76Q35 -36 24 -12H-24Q-35 -36-36 -76Q-38 -136 0 -178Z" fill="${CREAM}"/><path d="M0 -178Q38 -136 36 -76Q35 -36 24 -12H8Q18 -100 0 -178Z" fill="#dcb99a"/><path d="M0 -178Q19 -158 28 -130H-28Q-19 -158 0 -178Z" fill="#b83a3f"/><path d="M0 -178Q19 -158 28 -130H13Q10 -156 0 -178Z" fill="#8a2438"/><circle cy="-92" r="18" fill="${TEAL}"/><circle cy="-92" r="18" fill="none" stroke="${SUN}" stroke-width="6"/><path d="M-9 -98q4-8 11-7" stroke="${CREAM}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-5 -34H5V8H-5Z" fill="#b83a3f"/><path d="M-18 -12H18L12 0H-12Z" fill="${DK}"/>`);
// washing line between rocket and canes
const la = polar(38.5, R + 116), lb = polar(51, R + 122);
push(`<path d="M${la.map(f).join(" ")}Q${f((la[0] + lb[0]) / 2 - 8)} ${f((la[1] + lb[1]) / 2 + 22)} ${lb.map(f).join(" ")}" stroke="${CREAM}" stroke-width="3" fill="none"/>`);
push(`<g transform="translate(${f((la[0] + lb[0]) / 2 - 22)} ${f((la[1] + lb[1]) / 2 - 2)}) rotate(38)"><path d="M-12 0H12V24Q20 34 34 32V46Q8 50-4 38Q-12 30-12 0Z" fill="${SUN}"/><path d="M-12 4H12V10H-12Z" fill="#b83a3f"/></g><g transform="translate(${f((la[0] + lb[0]) / 2 + 22)} ${f((la[1] + lb[1]) / 2 + 30)}) rotate(42)"><path d="M-12 0H12V24Q20 34 34 32V46Q8 50-4 38Q-12 30-12 0Z" fill="${SUN}"/><path d="M-12 4H12V10H-12Z" fill="#b83a3f"/></g>`);

// ---- astronaut with the can, facing the leaves ----
stand(18, `<path d="M-52 8Q0 -4 58 8Q0 20-52 8Z" fill="#14705f"/>
<path d="M26 -118H56Q64 -118 64 -108V-52Q64 -44 56 -44H26Z" fill="#dcb99a"/><path d="M34 -118H56Q64 -118 64 -108V-94H34Z" fill="#b83a3f"/>
<path d="M-26 -46L-30 -6H-4L0 -40L6 -6H32L28 -46Z" fill="${CREAM}"/><path d="M10 -46H28L32 -6H18Z" fill="#dcb99a"/><path d="M-38 6Q-40 -12-26 -12H-2V6ZM2 6Q0 -12 12 -12H36V6Z" fill="#b83a3f"/><path d="M-38 2H-2V8H-38ZM2 2H36V8H2Z" fill="${DK}"/>
<path d="M-30 -112Q0 -126 32 -112Q38 -74 32 -42H-28Q-34 -74-30 -112Z" fill="${CREAM}"/><path d="M14 -118Q24 -116 32 -112Q38 -74 32 -42H16Q24 -80 14 -118Z" fill="#dcb99a"/><path d="M-22 -88H4V-66H-22Z" fill="${TEAL}"/><circle cx="-15" cy="-81" r="3" fill="${SUN}"/><circle cx="-5" cy="-81" r="3" fill="#f0476a"/><path d="M-18 -72H0" stroke="${CREAM}" stroke-width="3"/><path d="M-30 -54H34V-46H-30Z" fill="${SUN}"/>
<path d="M22 -100Q28 -70 -8 -72Q-30 -72-48 -84" stroke="#c99f84" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M20 -101Q24 -74-8 -75Q-30 -75-46 -86" stroke="${CREAM}" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="-52" cy="-88" r="12" fill="#b83a3f"/>
<circle cx="-2" cy="-152" r="45" fill="${CREAM}"/><path d="M14 -194A45 45 0 0 1 14 -110A58 58 0 0 0 14 -194Z" fill="#dcb99a"/><path d="M-46 -152Q-46 -184-16 -184Q14 -182 14 -152Q14 -124-16 -122Q-44 -124-46 -152Z" fill="${DK}"/><path d="M-36 -150Q-36 -172-14 -172Q4 -170 6 -152Q6 -134-14 -132Q-34 -134-36 -150Z" fill="#f7c9a0"/><path d="M-36 -152Q-36 -174-14 -173Q2 -172 6 -156Q-10 -154-16 -164Q-24 -154-36 -152Z" fill="#7a3a2e"/><circle cx="-27" cy="-148" r="3" fill="${DK}"/><circle cx="-11" cy="-148" r="3" fill="${DK}"/><path d="M-24 -140q5 4 9 0" stroke="${DK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="-32" cy="-141" r="3.6" fill="#f0476a" opacity=".6"/><circle cx="-5" cy="-141" r="3.6" fill="#f0476a" opacity=".6"/><path d="M-40 -160Q-36 -176-22 -179" stroke="${CREAM}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-6 -197V-214" stroke="${CREAM}" stroke-width="4"/><circle cx="-6" cy="-217" r="6" fill="${SUN}"/><path d="M-26 -112Q0 -104 26 -112L24 -102Q0 -94-24 -102Z" fill="${SUN}"/>
<g transform="translate(-72 -92) rotate(-24)"><path d="M-20 -14H22L26 30H-24Z" fill="${SUN}"/><path d="M6 -14H22L26 30H10Z" fill="#e8812f"/><path d="M22 -6Q46 -10 40 12Q36 22 26 22" stroke="#e8812f" stroke-width="6" fill="none"/><path d="M-14 -14Q2 -34 18 -14" stroke="${SUN}" stroke-width="6" fill="none"/><path d="M-22 18L-52 -14L-46 -20L-20 2Z" fill="${SUN}"/><path d="M-60 -12L-44 -28L-38 -22L-54 -6Z" fill="#e8812f"/></g>`);
// water: arcs that fall towards the planet, not down the page
let wat = "";
for (let i = 0; i < 5; i++) { const a = [634 - i * 2.4, 338 + i * 4.6], b = polar(1.4 - i * 1.7, R + 14); wat += `M${a.map(f).join(" ")}Q${f(b[0] + 3)} ${f(a[1] + 4)} ${b.map(f).join(" ")}`; }
push(`<path d="${wat}" stroke="#a9ecdd" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-dasharray="13 9"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 185</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
