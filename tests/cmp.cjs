const [a, b] = process.argv.slice(2).map(f => require(require("path").resolve(f)));
let bad = 0;
const n = Math.max(a.length, b.length);
for (let i = 0; i < n; i++) {
  const x = a[i], y = b[i];
  if (!x || !y) { console.log("MISSING step", i, x && x.label, y && y.label); bad++; continue; }
  const ws = h => h.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim(); x.html = ws(x.html); y.html = ws(y.html);
  for (const k of ["label", "hash", "html", "root"]) if (x[k] !== y[k]) {
    bad++;
    let j = 0; while (j < x[k].length && x[k][j] === y[k][j]) j++;
    console.log(`DIFF step ${i} "${x.label}" ${k} at ${j}:\n  was: ${x[k].slice(Math.max(0, j - 120), j + 160)}\n  now: ${y[k].slice(Math.max(0, j - 120), j + 160)}`);
    break;
  }
  if (JSON.stringify(x.ls) !== JSON.stringify(y.ls)) { bad++; console.log(`DIFF step ${i} "${x.label}" saved data`); }
  if (y.errors.length) { bad++; console.log(`ERRORS step ${i} "${y.label}":`, y.errors.slice(0, 3).join("\n")); }
  if (bad > 6) break;
}
console.log(bad ? `${bad} differences` : `all ${n} steps identical`);
process.exit(bad ? 1 : 0);
