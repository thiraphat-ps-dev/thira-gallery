// Collects works/*/meta.json into works.json (newest first) and refreshes the README works table.
// Run: node tools/build.mjs            (index only)
//      node tools/build.mjs --render   (also re-run every make.mjs first)
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const worksDir = join(root, "works");
const render = process.argv.includes("--render");

const works = [];
const problems = [];
for (const dir of readdirSync(worksDir).sort()) {
  const d = join(worksDir, dir);
  if (!statSync(d).isDirectory()) continue;
  if (render) execFileSync("node", [join(d, "make.mjs")], { stdio: "ignore" });
  const metaPath = join(d, "meta.json");
  if (!existsSync(metaPath)) { problems.push(`${dir}: no meta.json`); continue; }
  if (!existsSync(join(d, "art.svg"))) { problems.push(`${dir}: no art.svg`); continue; }
  const m = JSON.parse(readFileSync(metaPath, "utf8"));
  for (const k of ["id", "slug", "title", "titleTh", "date", "series", "style", "notes"]) if (!m[k]) problems.push(`${dir}: missing ${k}`);
  if (m.slug !== dir) problems.push(`${dir}: slug says ${m.slug}`);
  m.kb = Math.round(statSync(join(d, "art.svg")).size / 1024);
  works.push(m);
}
works.sort((a, b) => b.id.localeCompare(a.id));
writeFileSync(join(root, "works.json"), JSON.stringify(works, null, 1) + "\n");

const readme = join(root, "README.md");
const table = ["| # | Title | Series | Style |", "|---|---|---|---|",
  ...[...works].reverse().map((w) => `| ${w.id} | ${w.title} | ${w.series} | ${w.style} |`)].join("\n");
const text = readFileSync(readme, "utf8").replace(/<!-- works:start -->[\s\S]*<!-- works:end -->/, `<!-- works:start -->\n${table}\n<!-- works:end -->`);
writeFileSync(readme, text);

const bySeries = works.reduce((acc, w) => ((acc[w.series] = (acc[w.series] || 0) + 1), acc), {});
console.log(`${works.length} works`, bySeries);
if (problems.length) { console.log("problems:\n  " + problems.join("\n  ")); process.exitCode = 1; }
