// Validates js/circuits.js, js/circuit-symbols.js, and js/circuit-scope.js:
// - 195 / 195 exact pedal ID match with data.js
// - All 15 canonical archetypes present with valid schematics & hotspots
// - Every compare.with resolves to a real pedal ID
// - Every pedal has >= 1 valid https:// citation across data.js + circuits.js
// - Zero NaN / undefined / Infinity in any rendered schematic or scope SVG
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { pathToFileURL } = require("url");

const root = path.join(__dirname, "..");

(async () => {
  const { JSDOM } = require("jsdom");
  const dom = new JSDOM(fs.readFileSync(path.join(root, "index.html"), "utf8"), { url: "https://x.test/pedal-pull/" });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.MutationObserver = dom.window.MutationObserver;
  globalThis.addEventListener = dom.window.addEventListener.bind(dom.window);
  globalThis.removeEventListener = dom.window.removeEventListener.bind(dom.window);
  dom.window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.matchMedia = dom.window.matchMedia;
  const ctx = { window: dom.window, globalThis: dom.window };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "data.js"), "utf8"), ctx);
  const PP = dom.window.PP;
  const repoIds = new Set(PP.pedals.map(p => p.id));

  const { CIRCUITS } = await import(pathToFileURL(path.join(root, "js/circuits.js")).href);
  const { renderSchematic } = await import(pathToFileURL(path.join(root, "js/circuit-symbols.js")).href);
  const { renderScopeSVG, scopeMeta } = await import(pathToFileURL(path.join(root, "js/circuit-scope.js")).href);
  const { backplateLayers, gutsSVG } = await import(pathToFileURL(path.join(root, "js/circuit-guts.js")).href);

  const errors = [];
  const archIds = Object.keys(CIRCUITS.archetypes);
  const pedalIds = Object.keys(CIRCUITS.pedals);
  if (archIds.length !== 15) errors.push(`Expected 15 archetypes, got ${archIds.length}`);
  if (pedalIds.length !== 195) errors.push(`Expected 195 pedals, got ${pedalIds.length}`);

  for (const id of repoIds) if (!CIRCUITS.pedals[id]) errors.push(`Missing pedal in circuits.js: ${id}`);
  for (const id of pedalIds) if (!repoIds.has(id)) errors.push(`Extra pedal in circuits.js: ${id}`);

  for (const p of PP.pedals) {
    const c = CIRCUITS.pedals[p.id];
    if (!c) continue;
    const arch = CIRCUITS.archetypes[c.a];
    if (!arch) errors.push(`${p.id}: invalid archetype '${c.a}'`);
    if (c.cmp && !repoIds.has(c.cmp.with)) errors.push(`${p.id}: invalid compare.with '${c.cmp.with}'`);
    if (c.sd && arch) {
      const stageIds = new Set(arch.stages.map(s => s.id));
      for (const sk of Object.keys(c.sd)) if (!stageIds.has(sk)) errors.push(`${p.id}: unknown stageDelta '${sk}'`);
    }
    const urls = [
      ...(p.s || []).map(sid => PP.sources[sid]?.[1]).filter(Boolean),
      ...(c.s || []).map(s => s.u).filter(Boolean)
    ];
    if (!urls.length) errors.push(`${p.id}: no source citations`);
    for (const u of urls) if (!/^https?:\/\//.test(u)) errors.push(`${p.id}: invalid URL '${u}'`);
    if (arch) {
      const hot0 = arch.schematic?.hotspots?.[0]?.id || "";
      const bp = backplateLayers(p, c, arch);
      if (!bp.plateSVG || !bp.screws?.length) errors.push(`${p.id}: invalid backplateLayers`);
      if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(bp.plateSVG + bp.screwsSVG))
        errors.push(`${p.id}: invalid SVG value in backplateLayers`);
      const sh = gutsSVG(p, c, arch, { hotId: hot0, idPrefix: "sh" });
      if (!sh.includes("data-chot=")) errors.push(`${p.id}: shelf gutsSVG missing data-chot hotspot`);
      if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(sh)) errors.push(`${p.id}: invalid SVG value in shelf gutsSVG`);
      const wb = gutsSVG(p, c, arch, { hotId: hot0, xray: true, large: true, showTray: true, idPrefix: "wb" });
      if (!wb.includes("<svg") || !wb.includes("cg-xray"))
        errors.push(`${p.id}: workbench X-Ray gutsSVG missing svg/xray layer`);
      if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(wb))
        errors.push(`${p.id}: invalid SVG value in workbench gutsSVG`);
    }
  }

  for (const [id, arch] of Object.entries(CIRCUITS.archetypes)) {
    const h0 = arch.schematic?.hotspots?.[0]?.id || "";
    const svg = renderSchematic(arch, h0, arch.name);
    if (!svg.includes("<svg")) errors.push(`archetype ${id}: schematic did not render <svg>`);
    if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(svg)) errors.push(`archetype ${id}: invalid SVG value (NaN/undefined/Infinity)`);
    if (!arch.schematic?.hotspots?.length) errors.push(`archetype ${id}: missing hotspots`);
  }

  const scopes = [
    "soft-clip",
    "asym-clip",
    "hard-clip",
    "blend-clip",
    "rectifier",
    "muff-scoop",
    "wah-bandpass",
    "phaser-comb",
    "delay-taps",
    "chorus-mod",
    "none"
  ];
  for (const sc of scopes) {
    for (const u of [0, 0.5, 1]) {
      const svg = renderScopeSVG(sc, u);
      if (sc !== "none" && !svg.includes("<svg")) errors.push(`scope ${sc} @ ${u}: missing <svg>`);
      if (/\bNaN\b|\bundefined\b|\bInfinity\b/.test(svg)) errors.push(`scope ${sc} @ ${u}: invalid SVG value`);
    }
    if (!scopeMeta(sc).label) errors.push(`scope ${sc}: missing meta label`);
  }

  if (errors.length) {
    console.error("circuits check FAILED:\n" + errors.join("\n"));
    process.exit(1);
  }
  console.log(
    `circuits: ${pedalIds.length}/195 pedals (backplate + gutshot + X-Ray), ${archIds.length} archetypes, and ${scopes.length} scope models passed`
  );
})();
