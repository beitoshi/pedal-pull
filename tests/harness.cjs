// Plays one scripted session of Pedal Pull in jsdom (a browser page without a screen), with a fake clock
// and seeded dice so every run is the same, and records the page and the save after every step.
// You normally run it through check.cjs (npm test), which runs every session and compares the results.
// usage: node tests/harness.cjs <scenario: main|returning|art|presses|snags|loans|resume|tilt|zoom|backup|spoken|sounds|cables|making> <out.json>
const { JSDOM, VirtualConsole } = require("jsdom");
const crypto = require("crypto"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const [scen = "main", outFile = "out.json"] = process.argv.slice(2);
const dir = path.join(__dirname, ".."); // the game's folder: the repo root
const realSetImmediate = setImmediate;
const flushMicro = () => new Promise(r => realSetImmediate(r));

// ---------- fake clock ----------
const T0 = Date.UTC(2026, 11, 21, 2, 0, 0); // 10:00 in Singapore
let now = T0, seq = 0; const q = [];
const RealDate = Date;
function mkDate(Base) {
  return class FakeDate extends Base {
    constructor(...a) { if (a.length === 0) super(now); else super(...a); }
    static now() { return now; }
  };
}
function addTimer(fn, ms, args, every) { const id = ++seq; q.push({ id, t: now + Math.max(0, +ms || 0), fn, args, every }); return id; }
const clock = {
  setTimeout: (fn, ms, ...a) => addTimer(fn, ms, a, 0),
  setInterval: (fn, ms, ...a) => addTimer(fn, ms, a, Math.max(1, +ms || 1)),
  clearTimeout: id => { const i = q.findIndex(x => x.id === id); if (i >= 0) q.splice(i, 1); },
  requestAnimationFrame: fn => addTimer(() => fn(now - T0), 16 - ((now - T0) % 16) || 16, [], 0),
  cancelAnimationFrame: id => clock.clearTimeout(id),
};
clock.clearInterval = clock.clearTimeout;
async function tick(ms) {
  const end = now + ms;
  for (;;) {
    q.sort((a, b) => a.t - b.t || a.id - b.id);
    const x = q[0]; if (!x || x.t > end) break;
    q.shift(); now = x.t;
    if (x.every) q.push({ ...x, id: ++seq, t: now + x.every });
    try { typeof x.fn === "function" ? x.fn(...x.args) : 0; } catch (e) { errors.push("timer " + (e.stack || e)); }
    await flushMicro();
  }
  now = end; await flushMicro();
}
// ---------- seeded dice ----------
let seed = 12345;
const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const errors = [];
function prepare(w) {
  Object.assign(w, clock);
  w.Date = mkDate(w.Date);
  w.Math.random = rand;
  w.performance.now = () => now - T0;
  w.innerWidth = 390; w.innerHeight = 844;
  w.matchMedia = qq => ({ matches: !!media && media.test(qq), media: qq, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.AudioContext = w.webkitAudioContext = undefined;
  w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {}; w.HTMLMediaElement.prototype.load = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.Element.prototype.scrollIntoView = function () {}; w.scrollTo = () => {}; w.scrollBy = () => {};
  if (w.HTMLDialogElement) { w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; }; }
  w.visualViewport = Object.assign(new w.EventTarget(), { scale: 1 }); // jsdom has none; a session can set its scale
  w.navigator.vibrate = () => true;
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.fetch = () => Promise.reject(new Error("no net"));
}

function pageHtml() {
  let html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  // the harness has no network: inline local styles and classic scripts; module scripts are imported by hand
  html = html.replace(/<link rel="stylesheet" href="([^"?]+)(\?[^"]*)?"[^>]*>/g, (m, href) => "<style>" + fs.readFileSync(path.join(dir, href), "utf8").replace(/url\(\.\.\//g, "url(") + "</style>");
  html = html.replace(/<script src="([^"?]+)(\?[^"]*)?"( defer)?><\/script>/g, (m, src) => "<script>" + fs.readFileSync(path.join(dir, src), "utf8").replace(/<\/script>/g, "<\\/script>") + "</script>");
  html = html.replace(/<script type="module"[^>]*><\/script>/g, "");
  return html;
}

// node keeps every file it has imported, so a page loaded a second time (the game closed and opened again) gets its own
// copy of the js folder, to start as fresh as the browser would
let loads = 0, jsDir = path.join(dir, "js");
async function load(url) {
  if (loads++) {
    const to = fs.mkdtempSync(path.join(require("os").tmpdir(), "pedal-pull-"));
    for (const f of ["js", "board-notes.js", "package.json"]) fs.cpSync(path.join(dir, f), path.join(to, f), { recursive: true });
    jsDir = path.join(to, "js"); q.length = 0; // and the closed page's timers go with it
  }
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(String(e && (e.stack || e.message) || e)));
  vc.on("error", e => errors.push("console.error " + e));
  const dom = new JSDOM(pageHtml(), { url, runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) { prepare(w); if (store) for (const k in store) w.localStorage.setItem(k, store[k]); } });
  const w = dom.window;
  if (before) await before(w);
  {
    // module code reads browser globals as bare names: point node's globals at the page's window
    const skip = new Set(Object.getOwnPropertyNames(globalThis).filter(k => /^[A-Z]/.test(k) && !/^(HTML|SVG|Event|MouseEvent|KeyboardEvent|PointerEvent|CustomEvent|DOM|Node|Element|Text|Document|CSS|Touch|Storage|Navigator|Location|History|Screen|Window|Device|Media|Intersection|Resize|Mutation|Dialog|File|Blob|URL|Image|Audio)/.test(k)));
    for (const k of ["Math", "Date", "JSON", "Object", "Array", "Promise", "Intl", "Number", "String", "Symbol", "Error", "Map", "Set", "WeakMap", "RegExp", "Reflect", "Proxy", "Boolean", "Function", "BigInt", "atob", "btoa"]) skip.add(k); // jsdom's atob and btoa call node's
    for (const k of Object.getOwnPropertyNames(w)) {
      if (skip.has(k) || k === "globalThis" || k === "console" || k === "undefined" || k === "NaN" || k === "Infinity") continue;
      try { Object.defineProperty(globalThis, k, { configurable: true, get: () => { const v = w[k]; return typeof v === "function" && !/^[A-Z]/.test(k) ? v.bind(w) : v; }, set: v => { w[k] = v; } }); } catch (e) {}
    }
    for (const k of ["addEventListener", "removeEventListener", "dispatchEvent"]) globalThis[k] = w[k].bind(w);
    Object.assign(globalThis, clock);
    globalThis.Date = mkDate(RealDate);
    Math.random = rand;
    try { await import(pathToFileURL(path.join(jsDir, "main.js")).href); } catch (e) { errors.push("import " + (e.stack || e)); }
    // the games come after the first drawing; have them ready in the module cache, so the clock's next steps find them
    await tick(20);
    try { await import(pathToFileURL(path.join(jsDir, "games.js")).href); } catch (e) { errors.push("import games " + (e.stack || e)); }
    await new Promise(r => setImmediate(r));
  }
  await tick(50);
  return w;
}

let store = null, media = null, before = null; // a session can answer some media queries with yes, and act before the game's code is here
const snaps = [];
function norm(html) {
  let n = 0; const map = {};
  html = html.replace(/<script\b[\s\S]*?<\/script>/g, "");
  // ids made with a running counter differ by how many drawings came before: renumber them in order of use
  return html.replace(/\b(g|s)(\d+)\b/g, (m, p, d) => { const k = p + d; if (!(k in map)) map[k] = p + "#" + (++n); return map[k]; });
}
// a pedal drawing is some 20,000 characters and a page can show dozens: a snapshot keeps a fingerprint of each instead
// (the "art" session records every drawing whole)
const brief = html => html.replace(/<svg [^>]*><defs>[\s\S]*?<\/svg>/g, d => (d.length < 4000 ? d : `<svg drawing="${crypto.createHash("sha256").update(d).digest("hex").slice(0, 16)}"></svg>`));
function snap(w, label) {
  const d = w.document;
  const ls = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); ls[k] = w.localStorage.getItem(k); }
  if (ls["pedalpull.v1"]) { const s = JSON.parse(ls["pedalpull.v1"]); ls["pedalpull.v1"] = s; }
  snaps.push({ label, hash: w.location.hash, html: brief(norm(d.body.innerHTML)), root: d.documentElement.className + "|" + JSON.stringify({ ...d.documentElement.dataset }) + "|" + d.documentElement.getAttribute("style"), ls, errors: errors.splice(0) });
}

(async () => {
  const scenario = require("./scenario.cjs")[scen];
  let W = null;
  const fn = async name => {
    for (const f of fs.readdirSync(jsDir).filter(x => x.endsWith(".js"))) { const m = await import(pathToFileURL(path.join(jsDir, f)).href); if (typeof m[name] === "function") return m[name]; }
  };
  // one of the game's own files, for a session that needs something it exports
  const mod = f => import(pathToFileURL(path.join(jsDir, f)).href);
  const rec = (label, data) => snaps.push({ label, hash: "", html: norm(data), root: "", ls: {}, errors: errors.splice(0) });
  await scenario({ load: async (url, s, o = {}) => { store = s || null; media = o.media || null; before = o.before || null; return (W = await load(url)); }, tick, snap, fn, mod, rec, fail: m => errors.push(m), setNow: t => { now = t; } });
  fs.writeFileSync(outFile, JSON.stringify(snaps));
  console.log(scen, snaps.length, "snapshots; errors:", snaps.reduce((a, s) => a + s.errors.length, 0));
  process.exit(0);
})().catch(e => { console.log("FAIL", e.stack, errors.slice(0, 4).join("\n")); fs.writeFileSync(outFile, JSON.stringify(snaps)); process.exit(1); });
