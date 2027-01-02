// Pedal Pull's checks: plays sixteen scripted sessions in a browser page without a screen and makes sure every
// screen and every save looks exactly as recorded in tests/expected.json.
//
//   npm test             compare with tests/expected.json (this is what runs on every pull request)
//   npm run test:base    before you change anything: keep a full copy of today's pages in tests/out/ (not committed)
//   npm test             after your change: on a difference it also shows the page text before and after,
//                        if you ran test:base first
//   npm run test:update  when you meant to change what the game shows: record the new pages in expected.json
//
// The sessions are in scenario.cjs: "main" (a new player opens boxes, visits every tab, plays Gig Night, the Board
// and a whole Battle, with every pedal and a day passing by tests/setups.cjs), "returning" (an older save from tests/oldsave.json comes back)
// "art" (every pedal drawing in every look) and "presses" (every pedal in every family tree
// opens), "snags" (things that once broke: leaving part way, midnight, odd saves), "loans" (which pedals Battle
// lends a deck with empty places), "resume" (a battle is still there after the game is closed), "tilt" (tilt turns itself off when a phone can't keep up), "zoom" (the phone's own page zoom stays out of the games), "backup" (Export and Import save)
// "spoken" (taps in a box, and a first box played with a screen reader) "mouse" (a new player at a computer) "sounds" (one sound for each menu press, by tests/menu-sounds.cjs) "cables" (every plug on the Board on its jack) "making" (every pedal made and turned to foil) and "shelf" (the showcase button and the Spoiler-free shelf). The clock and the dice are fixed, so a run only changes when the game does.
const { spawn } = require("child_process");
const crypto = require("crypto");
const fs = require("fs"), path = require("path");

const SCENARIOS = ["main", "returning", "art", "presses", "snags", "loans", "resume", "tilt", "zoom", "backup", "spoken", "mouse", "sounds", "cables", "making", "shelf"];
const here = __dirname, outDir = path.join(here, "out"), expectedFile = path.join(here, "expected.json");
const mode = process.argv[2] || "";
if (!["", "--update", "--base"].includes(mode)) { console.log("usage: node tests/check.cjs [--update|--base]"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });

// the same clean-up cmp.cjs does: comments and the gaps between tags don't count
const tidy = h => h.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim();
const stepHash = s => crypto.createHash("sha256").update(JSON.stringify([s.label, s.hash, tidy(s.html), s.root, s.ls])).digest("hex").slice(0, 16);

const run = scen => new Promise(res => {
  const file = path.join(outDir, (mode === "--base" ? "base-" : "now-") + scen + ".json");
  const p = spawn(process.execPath, ["--no-warnings", path.join(here, "harness.cjs"), scen, file], { stdio: ["ignore", "pipe", "inherit"] });
  let log = ""; p.stdout.on("data", d => (log += d));
  p.on("close", code => res({ scen, file, code, log: log.trim() }));
});

(async () => {
  const results = await Promise.all(SCENARIOS.map(run));
  let bad = 0;
  const expected = fs.existsSync(expectedFile) ? JSON.parse(fs.readFileSync(expectedFile, "utf8")) : {};
  const record = {};
  for (const r of results) {
    console.log(r.log);
    if (r.code !== 0) { console.log(`FAILED: the ${r.scen} session stopped with an error`); bad++; continue; }
    const snaps = JSON.parse(fs.readFileSync(r.file, "utf8"));
    const errs = snaps.filter(s => s.errors.length);
    for (const s of errs.slice(0, 3)) console.log(`ERROR in ${r.scen}, step "${s.label}":\n  ${s.errors[0].split("\n").slice(0, 4).join("\n  ")}`);
    if (errs.length) bad++;
    record[r.scen] = snaps.map(s => ({ step: s.label, hash: stepHash(s) }));
    if (mode) continue;
    const want = expected[r.scen] || [];
    const got = record[r.scen];
    const diffs = [];
    for (let i = 0; i < Math.max(want.length, got.length); i++) {
      const a = want[i], b = got[i];
      if (!a || !b || a.step !== b.step || a.hash !== b.hash) diffs.push(i);
    }
    if (!diffs.length) { console.log(`${r.scen}: all ${got.length} steps match`); continue; }
    bad++;
    console.log(`${r.scen}: ${diffs.length} of ${Math.max(want.length, got.length)} steps differ, first at step ${diffs[0]} "${(got[diffs[0]] || want[diffs[0]]).step}"`);
    const base = path.join(outDir, "base-" + r.scen + ".json");
    if (fs.existsSync(base)) {
      await new Promise(res => spawn(process.execPath, [path.join(here, "cmp.cjs"), base, r.file], { stdio: "inherit" }).on("close", res));
    } else {
      console.log("  To see what changed: stash your change, run npm run test:base, put your change back and run npm test again.");
    }
  }
  if (mode === "--update" || mode === "--base") {
    if (mode === "--update") {
      if (bad) { console.log("Not updating expected.json: fix the errors above first."); process.exit(1); }
      // one line per step, so a pull request shows which steps changed
      fs.writeFileSync(expectedFile, "{\n" + Object.entries(record).map(([k, v]) => ` ${JSON.stringify(k)}: [\n` + v.map(x => "  " + JSON.stringify(x)).join(",\n") + "\n ]").join(",\n") + "\n}\n");
      console.log("Recorded the new pages in tests/expected.json. Commit it with your change.");
    } else console.log("Kept today's pages in tests/out/base-*.json. Make your change, then run npm test.");
    process.exit(bad ? 1 : 0);
  }
  console.log(bad ? "\nSomething changed. If you meant it, run npm run test:update and commit tests/expected.json." : "\nEverything matches.");
  process.exit(bad ? 1 : 0);
})();
