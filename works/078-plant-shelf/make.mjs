// 078 — Plant Shelf
// Line art over off-register colour: a single-weight ink line draws every pot and leaf,
// while loose flat colour shapes sit underneath, shifted as if printed separately.
// Which plant stands where, and its leaf count and lean, comes from the seed.
// Generates art.svg. Run: node make.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEED = 7808;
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

const INK = "#1f2b2b";
const C = { green: "#8fb996", deep: "#4f8a6b", sage: "#c4d6a8", terra: "#e08e6d", mustard: "#efc760", blush: "#f2c2b5", blue: "#9cc3d5", wood: "#dcb98c" };
const colour = [], ink = [];
const OFF = "translate(9 7)";
const blob = (d, c) => colour.push(`<path d="${d}" fill="${c}"/>`);
const line = (d, w = 2.6) => ink.push(`<path d="${d}" stroke-width="${w}"/>`);

// Shelves
const shelves = [330, 610];
for (const y of shelves) {
  blob(`M90 ${y}H1110V${y + 22}H90Z`, C.wood);
  line(`M90 ${y}H1110V${y + 22}H90Z`);
  line(`M180 ${y + 22}v40l40 -40M1020 ${y + 22}v40l-40 -40`);
}

// Pots
function pot(cx, base, w, h, kind, col) {
  const t = base - h;
  if (kind === "taper") {
    const d = `M${cx - w / 2} ${t}H${cx + w / 2}L${cx + w * 0.38} ${base}H${cx - w * 0.38}Z`;
    blob(d, col); line(d); line(`M${cx - w / 2 - 4} ${t}H${cx + w / 2 + 4}v12H${cx - w / 2 - 4}Z`);
  } else if (kind === "round") {
    const d = `M${cx - w / 2} ${t}H${cx + w / 2}Q${cx + w / 2} ${base} ${cx} ${base}Q${cx - w / 2} ${base} ${cx - w / 2} ${t}Z`;
    blob(d, col); line(d);
    for (let k = 1; k < 4; k++) line(`M${cx - w * 0.42} ${t + k * h * 0.2}h${w * 0.84}`, 1.4);
  } else {
    const d = `M${cx - w / 2} ${t}H${cx + w / 2}V${base}H${cx - w / 2}Z`;
    blob(d, col); line(d);
    for (let k = 0; k < 5; k++) line(`M${cx - w / 2 + 8 + k * (w - 16) / 4} ${t + 10}v${h - 20}`, 1.4);
  }
  return t;
}

const plants = {
  monstera(cx, top) {
    for (let k = 0; k < 4; k++) {
      const a = -90 + (k - 1.5) * 38 + r(-8, 8), len = r(85, 125);
      const ex = cx + Math.cos((a * Math.PI) / 180) * len, ey = top + Math.sin((a * Math.PI) / 180) * len;
      line(`M${cx} ${top}Q${f((cx + ex) / 2)} ${f(top - len * 0.2)} ${f(ex)} ${f(ey + 30)}`);
      const s = r(0.65, 0.85), rot = a + 90;
      const leaf = `M0 0C-60 -10 -70 -80 0 -100C70 -80 60 -10 0 0Z`;
      colour.push(`<path transform="translate(${f(ex)} ${f(ey + 30)}) rotate(${f(rot)}) scale(${f(s)})" d="${leaf}" fill="${C.deep}"/>`);
      ink.push(`<g transform="translate(${f(ex)} ${f(ey + 30)}) rotate(${f(rot)}) scale(${f(s)})"><path d="${leaf}" stroke-width="2.6"/><path d="M0 0V-92M0 -30l-34 -14M0 -55l-38 -12M0 -30l34 -14M0 -55l38 -12M0 -78l-22 -8M0 -78l22 -8" stroke-width="1.8"/></g>`);
    }
  },
  snake(cx, top) {
    const n = 5 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const x = cx + (k - (n - 1) / 2) * 12, h = r(110, 210), lean = r(-24, 24), w = r(14, 20);
      const d = `M${f(x - w / 2)} ${top}Q${f(x - w + lean / 2)} ${f(top - h / 2)} ${f(x + lean)} ${f(top - h)}Q${f(x + w + lean / 2)} ${f(top - h / 2)} ${f(x + w / 2)} ${top}`;
      blob(d + "Z", k % 2 ? C.green : C.sage); line(d, 2.2);
      line(`M${f(x - w / 4)} ${f(top - h * 0.3)}q4 -6 8 0M${f(x - w / 4 + lean / 3)} ${f(top - h * 0.55)}q4 -6 8 0`, 1.3);
    }
  },
  pothos(cx, top) {
    for (let v = 0; v < 4; v++) {
      let x = cx + r(-30, 30), y = top, d = `M${f(x)} ${f(y)}`;
      const dir = v % 2 ? 1 : -1, len = r(5, 9);
      for (let s = 0; s < len; s++) {
        const nx = x + dir * r(4, 22), ny = y + r(22, 34);
        d += `Q${f(x + dir * 24)} ${f((y + ny) / 2)} ${f(nx)} ${f(ny)}`;
        const side = s % 2 ? 1 : -1;
        const leaf = `M0 0C${side * 10} -14 ${side * 30} -10 ${side * 34} 6C${side * 22} 14 ${side * 6} 10 0 0Z`;
        colour.push(`<path transform="translate(${f(nx)} ${f(ny)})" d="${leaf}" fill="${pick([C.green, C.sage, C.mustard])}"/>`);
        ink.push(`<path transform="translate(${f(nx)} ${f(ny)})" d="${leaf}" stroke-width="2"/>`);
        x = nx; y = ny;
      }
      line(d, 1.8);
    }
  },
  cactus(cx, top) {
    const body = `M${cx - 26} ${top}V${top - 120}Q${cx - 26} ${top - 150} ${cx} ${top - 150}Q${cx + 26} ${top - 150} ${cx + 26} ${top - 120}V${top}Z`;
    const armL = `M${cx - 26} ${top - 50}H${cx - 50}Q${cx - 66} ${top - 50} ${cx - 66} ${top - 70}V${top - 100}Q${cx - 66} ${top - 112} ${cx - 54} ${top - 112}Q${cx - 44} ${top - 112} ${cx - 44} ${top - 100}V${top - 72}H${cx - 26}`;
    const armR = `M${cx + 26} ${top - 80}H${cx + 44}V${top - 120}Q${cx + 44} ${top - 132} ${cx + 55} ${top - 132}Q${cx + 66} ${top - 132} ${cx + 66} ${top - 120}V${top - 76}Q${cx + 66} ${top - 60} ${cx + 50} ${top - 60}H${cx + 26}`;
    blob(body, C.deep); blob(armL + "Z", C.deep); blob(armR + "Z", C.deep);
    line(body); line(armL); line(armR);
    line(`M${cx} ${top - 140}V${top - 6}M${cx - 13} ${top - 132}V${top - 6}M${cx + 13} ${top - 132}V${top - 6}`, 1.2);
    blob(`M${cx - 10} ${top - 152}a10 8 0 1 0 20 0a10 8 0 1 0 -20 0`, C.blush);
    line(`M${cx - 10} ${top - 156}q10 -14 20 0q-10 10 -20 0`, 1.8);
  },
  fern(cx, top) {
    for (let k = 0; k < 7; k++) {
      const a = (-160 + k * 23 + r(-6, 6)) * Math.PI / 180, len = r(110, 150);
      const ex = cx + Math.cos(a) * len, ey = top + Math.sin(a) * len * 0.8;
      const mx = cx + Math.cos(a) * len * 0.5, my = top + Math.sin(a) * len * 0.8 * 0.5 - 30;
      line(`M${cx} ${top}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`, 1.8);
      for (let t = 0.15; t < 0.95; t += 0.09) {
        const px = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * mx + t * t * ex, py = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * my + t * t * ey;
        const sz = 18 * (1 - t) + 5;
        colour.push(`<ellipse cx="${f(px)}" cy="${f(py - sz * 0.4)}" rx="${f(sz * 0.32)}" ry="${f(sz * 0.6)}" fill="${C.green}" transform="rotate(-30 ${f(px)} ${f(py)})"/>`);
        colour.push(`<ellipse cx="${f(px)}" cy="${f(py + sz * 0.4)}" rx="${f(sz * 0.32)}" ry="${f(sz * 0.6)}" fill="${C.green}" transform="rotate(30 ${f(px)} ${f(py)})"/>`);
        ink.push(`<path d="M${f(px)} ${f(py)}l${f(-sz * 0.4)} ${f(-sz * 0.7)}M${f(px)} ${f(py)}l${f(sz * 0.4)} ${f(sz * 0.7)}" stroke-width="1.3"/>`);
      }
    }
  },
  rosette(cx, top) {
    for (let ring = 3; ring >= 1; ring--) {
      const n = ring * 4 + 2;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI + Math.PI + (ring % 2) * 0.2, len = ring * 22;
        const ex = cx + Math.cos(a) * len, ey = top + Math.sin(a) * len * 0.7 - 4;
        const d = `M${f(cx - 6)} ${top - 4}Q${f(ex - 8)} ${f(ey + 6)} ${f(ex)} ${f(ey)}Q${f(ex + 8)} ${f(ey + 10)} ${f(cx + 6)} ${top - 4}`;
        blob(d + "Z", ring === 1 ? C.blush : ring === 2 ? C.sage : C.blue);
        line(d, 1.8);
      }
    }
  },
};

const potKinds = ["taper", "round", "ribbed"], potCols = [C.terra, C.mustard, C.blush, C.blue, "#f4efe6"];
const slots = [
  [190, 330], [400, 330], [810, 330], [1010, 330],
  [210, 610], [440, 610], [690, 610], [930, 610],
];
const names = Object.keys(plants);
const shuffle = (a) => a.slice().sort(() => rand() - 0.5);
const order = shuffle(names).concat(shuffle(names));
slots.forEach(([x, y], i) => {
  const name = order[i];
  const w = name === "rosette" || name === "cactus" ? r(70, 90) : r(90, 120), h = r(70, 100);
  const top = pot(x, y, w, h, pick(potKinds), pick(potCols));
  plants[name](x, top);
});

// Small objects: a book stack and a watering can
blob(`M560 330V300H640V330ZM565 300V280H630V300Z`, C.blue);
line(`M560 330V300H640V330ZM565 300V280H630V300Z`);
blob(`M1060 610V560Q1060 540 1090 540H1120Q1140 540 1140 560V610Z`, C.mustard);
line(`M1060 610V560Q1060 540 1090 540H1120Q1140 540 1140 560V610ZM1060 570L1020 530l-8 6M1110 540q0 -30 20 -30q20 0 14 40`);

// Hanging planter from the top
line(`M600 0V40M600 40L560 110M600 40L640 110`, 1.6);
pot(600, 160, 90, 50, "round", C.terra);
for (let v = 0; v < 5; v++) {
  let x = 560 + v * 20, y = 112, d = `M${x} ${y}`;
  for (let s = 0; s < 4 + v % 3; s++) {
    const nx = x + r(-12, 12), ny = y + r(18, 26);
    d += `L${f(nx)} ${f(ny)}`;
    colour.push(`<circle cx="${f(nx + 6)}" cy="${f(ny)}" r="7" fill="${C.sage}"/>`);
    ink.push(`<circle cx="${f(nx + 6)}" cy="${f(ny)}" r="7" stroke-width="1.6"/>`);
    x = nx; y = ny;
  }
  line(d, 1.4);
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<title>Plant Shelf</title>
<rect width="${W}" height="${H}" fill="#f6f1e7"/>
<rect y="700" width="${W}" height="100" fill="#ece3d3"/>
<path d="M0 700H${W}" stroke="${INK}" stroke-width="2"/>
<g transform="${OFF}" opacity="0.92">${colour.join("")}</g>
<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${ink.join("")}</g>
<text x="${W - 22}" y="${H - 18}" text-anchor="end" font-family="'Helvetica Neue', Arial, sans-serif" font-size="13" fill="${INK}" opacity="0.4">thira-gallery · 078</text>
</svg>`);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "art.svg"), out.join("\n"));
console.log(`wrote art.svg (${order.slice(0, slots.length).join(", ")})`);
