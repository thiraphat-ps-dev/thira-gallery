// 184 — Chapter Nine, With Rain Outside
// Cutaway of a hollow oak. The room is built in layers from the back wall forward, then lit twice from
// one lantern: a warm pool added over the furniture, and a dark falloff that closes in at the bark.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 18404;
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

push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Chapter Nine, With Rain Outside</title>
<defs>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4146"/><stop offset="0.7" stop-color="#2f5f5b"/><stop offset="1" stop-color="#16302f"/></linearGradient>
  <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1d1a"/><stop offset="0.2" stop-color="#5a3e2f"/><stop offset="0.5" stop-color="#4a3127"/><stop offset="0.85" stop-color="#5a3e2f"/><stop offset="1" stop-color="#221715"/></linearGradient>
  <radialGradient id="room" gradientUnits="userSpaceOnUse" cx="585" cy="230" r="470"><stop offset="0" stop-color="#f7c36a"/><stop offset="0.35" stop-color="#dd9247"/><stop offset="0.75" stop-color="#a55a33"/><stop offset="1" stop-color="#6d3826"/></radialGradient>
  <radialGradient id="pool" gradientUnits="userSpaceOnUse" cx="572" cy="198" r="340"><stop offset="0" stop-color="#fff0b8" stop-opacity="0.9"/><stop offset="0.12" stop-color="#ffdf8e" stop-opacity="0.5"/><stop offset="0.5" stop-color="#ffc766" stop-opacity="0.17"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>
  <radialGradient id="shade" gradientUnits="userSpaceOnUse" cx="620" cy="330" r="440"><stop offset="0.45" stop-color="#2a0f14" stop-opacity="0"/><stop offset="1" stop-color="#2a0f14" stop-opacity="0.62"/></radialGradient>
  <linearGradient id="fur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9481f"/><stop offset="1" stop-color="#ee8333"/></linearGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="6"/><feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 1.4 -0.7"/></filter>
  <filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#night)"/>`);

// ---- wet forest ----
let t1 = "", t2 = "";
for (const [x, w] of [[30, 26], [118, 16], [205, 30], [1040, 20], [1110, 34], [1185, 18]]) t1 += `M${x} 0Q${x + 8} 300 ${x - 4} 640H${x + w + 6}Q${x + w - 6} 300 ${x + w} 0Z`;
for (const [x, w] of [[-20, 60], [150, 34], [1068, 26], [1150, 70]]) t2 += `M${x} 0Q${x + 10} 330 ${x - 14} 690H${x + w + 18}Q${x + w - 8} 330 ${x + w} 0Z`;
push(`<path d="${t1}" fill="#2a5350"/><path d="${t2}" fill="#1c3f40"/>`);
let rain = ""; for (let i = 0; i < 420; i++) { const x = r(-20, 1220), y = r(-20, 660), l = r(18, 60); rain += `M${f(x)} ${f(y)}l${f(-l * 0.14)} ${f(l)}`; }
push(`<path d="${rain}" stroke="#9fc9bd" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>`);
// ferns and ground
push(`<path d="M-10 640Q180 610 330 660T700 690T1000 655T1210 640V810H-10Z" fill="#132a28"/>`);
const fern = (x, y, len, a, c) => { let d = "", s = ""; for (let i = 0; i <= 14; i++) { const u = i / 14, px = x + Math.cos(a) * len * u + Math.cos(a) * 0, py = y + Math.sin(a) * len * u + 34 * u * u, l = len * 0.24 * Math.sin((1 - u) * 1.5 + 0.12); s += `${i ? "L" : "M"}${f(px)} ${f(py)}`; for (const q of [-1, 1]) d += `M${f(px)} ${f(py)}q${f(Math.cos(a + q * 1.0) * l * 0.6)} ${f(Math.sin(a + q * 1.0) * l * 0.6 - 3)} ${f(Math.cos(a + q * 0.9) * l)} ${f(Math.sin(a + q * 0.9) * l + 4)}`; } push(`<path d="${d}" stroke="${c}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="${s}" stroke="${c}" stroke-width="3" fill="none"/>`); };
for (const [x, y, c] of [[60, 690, "#2f6a58"], [1130, 690, "#2f6a58"], [190, 720, "#3c7d60"], [1010, 725, "#3c7d60"]]) for (const a of [-2.7, -2.2, -1.6, -1.0, -0.5]) fern(x, y, r(80, 125), a, c);

// ---- the oak: trunk flares into roots, breaks into boughs above ----
const trunkL = [[262, -20], [286, 60], [262, 170], [240, 300], [246, 430], [232, 560], [176, 660], [70, 730], [-20, 762]];
const trunkR = [[1220, 772], [1130, 736], [1040, 670], [986, 570], [978, 440], [988, 300], [964, 160], [946, 60], [980, -20]];
push(`<path d="${smooth(trunkL, false)}L-20 820H1220L1220 772${smooth(trunkR, false).slice(smooth(trunkR, false).indexOf("C"))}Z" fill="url(#bark)"/>`);
// bark: long broken fissures that follow the trunk outline
const TL = spline(trunkL, false, 10), TR = spline([...trunkR].reverse(), false, 10);
let bk = "", bl = "";
for (let i = 0; i < 210; i++) {
  const u = rand(), s = Math.floor(r(0, 60)), n = Math.floor(r(6, 20)), p = [];
  for (let k = s; k < Math.min(s + n, 80); k += 2) p.push([lerp(TL[k][0], TR[k][0], u) + 5 * Math.sin(k * 0.8 + i), lerp(TL[k][1], TR[k][1], u) + 0]);
  if (p.length > 2) (i % 5 ? (bk += smooth(p, false)) : (bl += smooth(p, false)));
}
push(`<path d="${bk}" stroke="#1d1212" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/><path d="${bl}" stroke="#8a6246" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".6"/>`);
// moss on the wet shoulders
let ms = ["", "", ""];
for (let i = 0; i < 1100; i++) { const side = rand() < 0.5, T = side ? TL : TR, k = Math.floor(r(46, 79)), q = T[k], e = rand() ** 2, x = q[0] + (side ? 1 : -1) * r(-3, 40) * e, y = q[1] + (k - 40) * 1.7 * e + r(-2, 8); ms[i % 3] += `M${f(x)} ${f(y)}l${f(r(-5, 5))} ${f(-r(5, 13))}`; }
push(ms.map((d, i) => `<path d="${d}" stroke="${["#3f7a4a", "#6a9d4f", "#28563f"][i]}" stroke-width="5" stroke-linecap="round"/>`).join(""));

// ---- the hollow ----
const hol = spline([[336, 640], [312, 500], [318, 350], [356, 210], [440, 112], [560, 62], [690, 60], [806, 104], [880, 200], [914, 340], [914, 500], [892, 640], [760, 664], [600, 668], [450, 662]], true, 14);
const cx0 = 612, cy0 = 370, grow = (k) => hol.map(([x, y], i) => [cx0 + (x - cx0) * k + 3 * Math.sin(i * 0.4), cy0 + (y - cy0) * k + 3 * Math.cos(i * 0.31)]);
push(`<path d="${line(grow(1.085), true)}" fill="#2a1815"/><path d="${line(grow(1.07), true)}" fill="#c98d56"/>`);
for (const k of [1.056, 1.042, 1.026, 1.012]) push(`<path d="${line(grow(k), true)}" fill="none" stroke="#8a5633" stroke-width="2.2"/>`);
push(`<clipPath id="in"><path d="${line(hol, true)}"/></clipPath><g clip-path="url(#in)"><rect x="280" y="40" width="660" height="660" fill="url(#room)"/>`);
// inside of the trunk: vertical wood grain curving with the wall
let wg = ""; for (let i = 0; i < 34; i++) { const x = lerp(300, 930, i / 33), b = (x - 612) * 0.16; wg += `M${f(x)} 40Q${f(x + b)} 320 ${f(x + r(-8, 8))} 660`; }
push(`<path d="${wg}" stroke="#7a3f28" stroke-width="2.4" fill="none" opacity=".4"/>`);

// round window with the rain in it
push(`<circle cx="452" cy="262" r="66" fill="#7a4526"/><circle cx="452" cy="262" r="60" fill="#c58145"/><circle cx="452" cy="262" r="50" fill="#1d4146"/><path d="M430 300q-4-44 6-84M474 306q6-50 0-92" stroke="#2a5b58" stroke-width="14"/><path d="M420 240l-4 22M440 224l-4 26M462 246l-4 24M482 236l-4 24M446 274l-4 22M470 282l-3 18" stroke="#9fc9bd" stroke-width="2" stroke-linecap="round"/><path d="M452 212V312M402 262H502" stroke="#c58145" stroke-width="7"/><path d="M394 324H510V334H394Z" fill="#8f5229"/>
<path d="M408 324l3-22h20l3 22Z" fill="#c4553a"/><path d="M421 302q-16-10-14-26q12 6 14 26q-2-22 8-32q8 14-8 32q8-14 20-12q-4 12-20 12Z" fill="#4f8a55"/>`);

// bookshelves carved into the wall on the right
const shelfY = [212, 292, 372];
push(`<path d="M752 146Q812 146 850 214V452H752Z" fill="#5f2f20"/>`);
for (const [i, y] of shelfY.entries()) {
  let x = 758; const end = [826, 842, 846][i];
  while (x < end - 6) {
    const w = r(8, 16), h = r(38, 58), c = pick(["#b8412c", "#2f6f6a", "#e0a541", "#40506e", "#8c3a4a", "#efdcb2", "#6a8a4a"]);
    if (rand() < 0.1 && x < end - 30) { push(`<path d="M${f(x)} ${y}l12-${f(h)}l${f(w)} 4l-12 ${f(h - 4)}Z" fill="${c}"/>`); x += w + 14; continue; }
    push(`<path d="M${f(x)} ${y}v${f(-h)}h${f(w)}v${f(h)}Z" fill="${c}"/><path d="M${f(x)} ${f(y - h + 8)}h${f(w)}M${f(x)} ${y - 10}h${f(w)}" stroke="#fbe3a6" stroke-width="2" opacity=".75"/><path d="M${f(x + w)} ${y}v${f(-h)}" stroke="#3a1a16" stroke-width="1.6" opacity=".6"/>`);
    x += w + 1;
  }
  push(`<path d="M744 ${y}H${end + 14}v9H744Z" fill="#b8713a"/><path d="M744 ${y + 9}H${end + 14}v7H744Z" fill="#4a231a" opacity=".6"/>`);
}
push(`<path d="M762 452V388H842V452Z" fill="#7a4326"/><path d="M766 392H838V416H766ZM766 422H838V448H766Z" fill="#9a5b30"/><circle cx="802" cy="404" r="4" fill="#fbe3a6"/><circle cx="802" cy="435" r="4" fill="#fbe3a6"/>`);

// iron stove with a kettle, left; pipe up through the wood
push(`<path d="M372 640V480Q372 440 400 432V120" stroke="#2a2226" stroke-width="0" fill="none"/><path d="M394 470V370Q394 350 374 346L330 338" stroke="#2f282e" stroke-width="20" fill="none"/><path d="M400 470V372" stroke="#6e5a55" stroke-width="3" fill="none"/>
<path d="M344 476H452L446 606H350Z" fill="#332b31"/><path d="M336 466H460V480H336Z" fill="#473a3e"/><path d="M354 606l-8 30h12l8-30ZM430 606l8 30h12l-6-30Z" fill="#231c21"/><path d="M366 504H430V574H366Z" fill="#1c1518"/><path d="M372 510H424V568H372Z" fill="#ff9a3a"/><path d="M376 568Q372 540 388 526Q388 542 398 534Q404 522 400 512Q420 528 420 568Z" fill="#ffe08a"/><path d="M385 510V568M398 510V568M411 510V568M372 538H424" stroke="#1c1518" stroke-width="3.5"/><path d="M448 480L443 604" stroke="#d98a4a" stroke-width="3"/>
<path d="M362 466Q354 420 396 418Q438 420 430 466Z" fill="#3a7a78"/><path d="M428 448Q448 444 452 424L442 424Q438 434 426 436Z" fill="#3a7a78"/><path d="M366 430Q396 378 428 430" stroke="#5a3524" stroke-width="5" fill="none"/><circle cx="396" cy="414" r="5" fill="#e0a541"/><path d="M424 424Q434 440 428 462" stroke="#a9d8bf" stroke-width="4" fill="none"/>
<path d="M456 414q12-12 2-26t6-30M468 404q10-12 2-24" stroke="#fff0c8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`);

// floor boards and rug
push(`<path d="M280 612Q612 590 950 612V700H280Z" fill="#8a4c2a"/><path d="M280 628Q612 606 950 628M280 646Q612 626 950 646" stroke="#5f2f20" stroke-width="3" fill="none"/>
<ellipse cx="640" cy="634" rx="196" ry="24" fill="#a8352c"/><ellipse cx="640" cy="633" rx="174" ry="19" fill="none" stroke="#f0c56c" stroke-width="4"/><ellipse cx="640" cy="633" rx="140" ry="13" fill="none" stroke="#2f6f6a" stroke-width="5" stroke-dasharray="12 8"/>`);
// firewood
push([[474, 624], [496, 624], [485, 606]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#e0ab6a"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#6a3b24" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="4.5" fill="none" stroke="#a86a3c" stroke-width="1.6"/>`).join(""));

// ---- armchair (three-quarter, facing left) ----
push(`<ellipse cx="650" cy="634" rx="122" ry="12" fill="#3a1210" opacity=".5"/>
<path d="M566 622l6-26h12l2 26ZM722 624l-6-28h16l4 28Z" fill="#4a231a"/>
<path d="M640 380Q650 332 700 334Q756 338 756 396Q760 500 744 596H636Q648 480 640 380Z" fill="#2c6a68"/><path d="M656 388Q664 352 700 352Q738 354 738 398Q740 480 728 540H650Q660 460 656 388Z" fill="#3f8a80"/>
<path d="M680 372v3M714 372v3M698 404v3M680 440v3M716 440v3M698 476v3" stroke="#1d4a4c" stroke-width="7" stroke-linecap="round"/>
<path d="M556 540H720V602H556Z" fill="#235655"/><path d="M550 520Q552 506 570 506H706V546H562Q550 546 550 520Z" fill="#4a9a8c"/>`);

// ---- the fox ----
// brush curling round the side of the seat, legs, jumper, near arm, book, head
push(`<path d="M690 548Q790 556 808 494Q826 440 794 398Q848 424 852 486Q856 584 770 604Q712 612 680 584Z" fill="#cf5d25"/><path d="M794 398Q848 424 850 474Q832 470 826 446Q814 452 808 440Q806 420 794 398Z" fill="#fbe9c9"/><path d="M704 590Q790 596 830 524" stroke="#8f3517" stroke-width="4" fill="none" opacity=".6"/>`);
push(`<path d="M672 470Q706 520 676 542L592 546Q574 550 572 572L566 606H540L546 560Q552 520 588 512Z" fill="#7d3218"/><path d="M566 598L540 598Q536 612 514 616Q508 628 520 630H566Q572 616 566 598Z" fill="#2b1614"/>
<path d="M690 480Q722 536 690 552L610 556Q594 560 594 580L592 610H564L566 568Q568 530 606 522L640 510Z" fill="#c9571f"/><path d="M594 600L564 600Q560 616 536 620Q528 632 542 634H592Q600 618 594 600Z" fill="#331a16"/>
<path d="M640 396Q612 420 616 470Q620 516 640 540H704Q724 500 716 444Q708 402 684 388Z" fill="#e6b04a"/><path d="M640 396Q612 420 616 470Q620 516 640 540H658Q640 480 652 420Z" fill="#f8d47c"/>
<path d="M626 450Q664 462 716 450M622 476Q664 490 720 476M626 502Q664 514 716 502M632 526Q670 536 708 526" stroke="#b9772a" stroke-width="4" fill="none"/>
<path d="M636 402Q660 424 696 398L690 382H646Z" fill="#f4c964"/><path d="M640 410Q664 428 694 408" stroke="#b9772a" stroke-width="3" fill="none"/>`);
// far paw behind the book, then the open book tilted to the light
push(`<path d="M628 430Q596 452 580 470" stroke="#d09433" stroke-width="22" stroke-linecap="round" fill="none"/>`);
push(`<path d="M500 420L560 462L574 516L514 476Z" fill="#7c241f"/><path d="M560 462Q590 430 630 440L642 494Q604 486 574 516Z" fill="#a8352c"/><path d="M504 414L561 455L572 506L516 468Z" fill="#fff3d0"/><path d="M561 455Q592 424 626 434L637 486Q602 478 572 506Z" fill="#f1d9a2"/>
<path d="M514 430l40 30M517 440l40 30M519 450l40 30M522 461l34 26" stroke="#b9986a" stroke-width="2.4"/><path d="M574 460q22-20 48-16M577 471q22-20 48-16M579 482q22-20 48-16M581 492q18-16 40-14" stroke="#a8804f" stroke-width="2.4" fill="none"/><path d="M561 455L572 506" stroke="#a8804f" stroke-width="3"/><path d="M566 480q-4 30 6 46l5-8l6 6q-10-22-10-46Z" fill="#2f6f6a"/>`);
// near arm: sleeve, dark paw holding the book's edge
push(`<path d="M690 418Q712 470 684 494Q664 506 636 494" stroke="#b9772a" stroke-width="31" stroke-linecap="round" fill="none"/><path d="M688 418Q710 468 682 491Q664 502 638 491" stroke="#eebb55" stroke-width="25" stroke-linecap="round" fill="none"/><path d="M644 480l-5 24M652 482l-4 24" stroke="#b9772a" stroke-width="3"/>
<path d="M642 480Q622 470 612 478Q604 486 614 494Q624 506 640 504Z" fill="#331a16"/><path d="M612 482l9 3M613 490l9 1" stroke="#7a4a3a" stroke-width="2"/>`);
// near chair arm in front of the hip
push(`<path d="M668 526Q668 506 690 506H748Q768 508 766 530L758 604H676Z" fill="#2c6a68"/><path d="M668 526Q668 506 690 506H748Q768 508 766 530Q766 540 752 540H682Q668 540 668 526Z" fill="#5aab98"/><path d="M684 548L688 600" stroke="#1d4a4c" stroke-width="3"/>`);
// head in profile-three-quarter looking down at the page
push(`<g transform="translate(652 338) rotate(-13)"><path d="M12 -34Q14 -84 40 -104Q58 -74 52 -26Z" fill="#a53f1a"/><path d="M22 -38Q24 -72 38 -86Q46 -64 42 -32Z" fill="#3a1a18"/>
<path d="M-24 -38Q-20 -92 -2 -112Q26 -86 24 -36Z" fill="url(#fur)"/><path d="M-12 -44Q-10 -80 -1 -94Q14 -74 13 -42Z" fill="#4a2019"/>
<path d="M52 -28Q74 4 50 40Q26 66 -8 52Q-26 44 -44 42Q-74 44 -98 32Q-104 24 -94 18Q-62 4 -50 -16Q-34 -46 4 -48Q34 -50 52 -28Z" fill="url(#fur)"/>
<path d="M-94 27Q-62 24 -44 14Q-24 6 -8 20Q12 34 44 18L62 14Q62 26 50 40Q26 66 -8 52Q-26 44 -44 42Q-74 44 -98 32Z" fill="#fdeccb"/>
<path d="M50 40q10 6 22 4q-8-8-10-20Z" fill="#fdeccb"/><path d="M-104 24Q-104 14 -92 15Q-84 18 -88 26Q-96 34 -104 24Z" fill="#231214"/>
<path d="M-90 31Q-70 38 -48 34Q-40 32 -36 28" stroke="#7d3218" stroke-width="2.6" fill="none"/>
<path d="M-40 2Q-28 10 -14 2" stroke="#231214" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-39 4l-6 5M-31 8l-3 6" stroke="#231214" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="-27" cy="3" r="19" fill="#fff3d0" fill-opacity=".28" stroke="#5a3a1a" stroke-width="3.4"/><path d="M-8 1Q18 -6 40 -8M-46 5q-6-6-12-3" stroke="#5a3a1a" stroke-width="3" fill="none"/></g>`);

// side table made from a stump, cup and biscuits
push(`<ellipse cx="858" cy="636" rx="60" ry="8" fill="#3a1210" opacity=".5"/><path d="M826 632Q838 590 832 556H890Q884 590 896 632Z" fill="#6a3b24"/><path d="M842 564Q846 596 840 626M860 564V628M876 564Q872 596 880 624" stroke="#3f2018" stroke-width="3" fill="none"/><ellipse cx="861" cy="554" rx="44" ry="11" fill="#e0ab6a"/><ellipse cx="861" cy="554" rx="28" ry="6.5" fill="none" stroke="#a86a3c" stroke-width="2"/><ellipse cx="861" cy="554" rx="14" ry="3" fill="none" stroke="#a86a3c" stroke-width="2"/>
<path d="M834 524H866Q866 552 850 554Q834 552 834 524Z" fill="#fdeccb"/><path d="M834 530Q822 528 824 538T838 546" stroke="#fdeccb" stroke-width="4" fill="none"/><ellipse cx="850" cy="524" rx="16" ry="4" fill="#8a4c2a"/><path d="M835 536H865" stroke="#b8412c" stroke-width="4"/><path d="M846 514q6-8 0-14t4-14" stroke="#fff0c8" stroke-width="3" fill="none" opacity=".7"/><circle cx="884" cy="548" r="8" fill="#c98544"/><circle cx="878" cy="546" r="8" fill="#e0a55c"/>`);

// strings of drying mushrooms and herbs along the ceiling
push(`<path d="M392 160Q470 170 540 96" stroke="#5f2f20" stroke-width="2.6" fill="none"/>`);
for (const [x, y] of [[415, 161], [446, 157], [475, 146], [504, 128]]) push(`<path d="M${x} ${y}v12" stroke="#5f2f20" stroke-width="2"/><path d="M${x - 11} ${y + 22}q0-13 11-13t11 13q-11 5-22 0Z" fill="${pick(["#b8412c", "#c98544", "#e8c98c"])}"/><path d="M${x - 4} ${y + 23}h8l1 10h-10Z" fill="#fdeccb"/>`);

// light added, dark closed in
push(`<rect x="280" y="40" width="660" height="660" fill="url(#shade)"/><rect x="280" y="0" width="660" height="700" fill="url(#pool)"/>`);
// the lantern itself
push(`<g transform="translate(-118 -92)"><path d="M690 100V214" stroke="#2b1614" stroke-width="4"/><path d="M668 246Q668 212 690 212T712 246" stroke="#2b1614" stroke-width="4.5" fill="none"/><path d="M664 248Q690 228 716 248Z" fill="#2b1614"/><path d="M668 248H712L718 312H662Z" fill="#fff2b4"/><path d="M690 306Q672 294 682 274Q690 262 689 254Q706 270 703 290Q700 304 690 306Z" fill="#ffb03c"/><path d="M690 304Q682 294 690 280Q698 292 690 304Z" fill="#fffdf0"/><path d="M668 248L662 312M712 248L718 312M690 248v5" stroke="#2b1614" stroke-width="4"/><path d="M656 312H724V322H656Z" fill="#2b1614"/><path d="M664 280H716" stroke="#2b1614" stroke-width="2.4"/></g></g>`);
// rim light on the cut edge of the wood
push(`<path d="${line(hol, true)}" fill="none" stroke="#3a1c16" stroke-width="5"/><path d="${line(hol.slice(0, 118), false)}" fill="none" stroke="#ffd98c" stroke-width="2.4" opacity=".7"/>`);

// ---- cellar pantry between the roots, and small neighbours ----
push(`<path d="M470 752Q462 700 540 698H700Q776 700 768 752Q700 772 620 770T470 752Z" fill="#8a5633"/><path d="M480 748Q474 708 542 706H698Q766 708 758 748Q700 764 620 762T480 748Z" fill="#5a2e20"/><path d="M482 744H757" stroke="#b8713a" stroke-width="5"/>`);
for (const [x, c, w] of [[506, "#d9772c", 22], [534, "#a8352c", 24], [562, "#e8b84a", 20], [588, "#6a8a4a", 24], [640, "#b8412c", 22], [666, "#e8b84a", 24], [694, "#7a4460", 20], [720, "#d9772c", 22]]) push(`<path d="M${x} 742v-20q0-4 3-5v-4h${w - 6}v4q3 1 3 5v20Z" fill="${c}"/><path d="M${x + 2} 712h${w - 4}v-5h${-(w - 4)}Z" fill="#fbe3a6"/><path d="M${x + 4} 738v-14" stroke="#fff3d0" stroke-width="2.4" opacity=".7"/>`);
push(`<path d="M206 706q-3-18 6-18v-34q6-6 12 0v34q9 0 6 18Z" fill="#e9dcc0"/><path d="M182 664Q188 628 218 626Q250 628 254 664Q218 676 182 664Z" fill="#b8412c"/><circle cx="204" cy="650" r="5" fill="#fdeccb"/><circle cx="224" cy="640" r="6" fill="#fdeccb"/><circle cx="240" cy="656" r="4.5" fill="#fdeccb"/><path d="M262 712v-22q4-5 9 0v22Z" fill="#e9dcc0"/><path d="M246 694Q250 672 267 671Q286 673 288 694Q266 701 246 694Z" fill="#c9503a"/>`);
// a snail reading along outside
push(`<path d="M930 716Q960 722 1000 716Q1006 700 1012 694Q1020 688 1024 696Q1026 712 1008 724H936Z" fill="#c9b48a"/><circle cx="964" cy="694" r="23" fill="#b9744a"/><path d="M964 694q8-6 10 4q-2 12-14 9q-14-8-6-22q14-14 28 2q8 20-8 32" stroke="#6a3b24" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M1016 692l4-16M1022 694l9-13" stroke="#c9b48a" stroke-width="3" stroke-linecap="round"/><circle cx="1020" cy="675" r="3" fill="#231214"/><circle cx="1032" cy="680" r="3" fill="#231214"/>`);
push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".28"/>`);
push(`<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="Georgia, serif" font-size="13" fill="#fff" opacity="0.4">thira-gallery · 184</text>`);
push(`</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log("wrote art.svg");
