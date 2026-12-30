/* Remakes js/lettering.js: draws every pedal once, notes which letters and names the drawings ask for, and turns those
   into outlines. Needs Python with fonttools and uharfbuzz, and a folder of the fonts as <name>-<weight>.ttf (all are
   open fonts from Fontsource, see the list at the top of js/lettering.js).
   node scripts/lettering.mjs <folder of fonts> */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, ".."),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "letters-"));
fs.writeFileSync(path.join(tmp, "package.json"), '{"type":"module"}');
for (const f of fs.readdirSync(path.join(root, "js")))
  if (/^draw-/.test(f)) fs.copyFileSync(path.join(root, "js", f), path.join(tmp, f));
// with no letters at hand, every one asked for is noted as missing
fs.writeFileSync(path.join(tmp, "lettering.js"), "export const GLYPHS = {}, WORDS = {};\n");
const kit = await import(pathToFileURL(path.join(tmp, "draw-kit.js")));
let count = 0;
for (const f of fs.readdirSync(tmp).filter(f => /^draw-(?!kit)/.test(f)))
  for (const set of Object.values(await import(pathToFileURL(path.join(tmp, f)))))
    for (const [id, draw] of Object.entries(set)) {
      draw(kit.sheet("x", false));
      count++;
    }
fs.writeFileSync(path.join(tmp, "want.json"), JSON.stringify([...kit.missed].sort()));
execFileSync(
  "python3",
  [
    path.join(root, "scripts/lettering.py"),
    path.join(tmp, "want.json"),
    path.resolve(process.argv[2]),
    path.join(root, "js/lettering.js")
  ],
  { stdio: "inherit" }
);
console.log(count, "drawings,", kit.missed.size, "letters and names");
