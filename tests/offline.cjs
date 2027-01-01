// The first launch with no connection. Runs sw.js the way a browser would on a player's very first visit (install only,
// before the page hands over anything), cuts the connection, then asks it for every file the page needs to draw itself:
// the page, its styles and scripts, every sound, and each picture the styles and the page name. One that isn't there fails.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), scope = "https://x.test/pedal-pull/";
let online = true;
const stores = new Map();
class Cache {
  constructor() { this.m = new Map(); }
  async match(r) { const x = this.m.get(r.url || String(r)); return x && x.clone(); }
  async put(r, res) { this.m.set(r.url || String(r), res); }
  async delete(r) { return this.m.delete(r.url || String(r)); }
  async keys() { return [...this.m.keys()].map(url => ({ url })); }
}
const caches = {
  async open(n) { if (!stores.has(n)) stores.set(n, new Cache()); return stores.get(n); },
  async match(r, { cacheName }) { return (await this.open(cacheName)).match(r); },
  async keys() { return [...stores.keys()]; },
  async delete(n) { return stores.delete(n); }
};
const types = { html: "text/html", css: "text/css", js: "text/javascript", png: "image/png", webmanifest: "application/json", mp3: "audio/mpeg", wav: "audio/wav" };
async function fetchFile(r) {
  if (!online) throw new TypeError("no connection");
  const u = new URL(r.url || r);
  if (u.origin !== "https://x.test") return new Response("", { headers: { "content-type": "text/css" } }); // fonts
  const f = path.join(root, decodeURIComponent(u.pathname.replace("/pedal-pull/", "")) || "index.html");
  if (!fs.existsSync(f)) return new Response("", { status: 404 });
  return new Response(fs.readFileSync(f), { headers: { "content-type": types[f.split(".").pop()] || "" } });
}
const on = {};
const self = { registration: { scope }, addEventListener: (t, f) => (on[t] = f), skipWaiting() {}, clients: { async claim() {} } };
vm.runInNewContext(fs.readFileSync(path.join(root, "sw.js"), "utf8"), { self, caches, fetch: fetchFile, URL, Response, Set, Map, Promise, setTimeout, clearTimeout, console });

async function fire(type, e = {}) {
  const wait = [];
  let answer = null;
  on[type]({ ...e, waitUntil: p => wait.push(p), respondWith: p => (answer = p) });
  const res = await answer;
  await Promise.all(wait);
  return res;
}
const get = (url, mode = "cors") => fire("fetch", { request: { url, mode, method: "GET", headers: new Headers() } }).catch(() => null);

(async () => {
  await fire("install");
  await fire("activate");
  online = false;
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const need = new Set(["", ...fs.readdirSync(path.join(root, "sfx")).filter(f => f.endsWith(".mp3")).map(f => "sfx/" + f)]);
  for (const m of html.matchAll(/(?:href|src)="([^"#:]+)"|"\.\/(js\/[^"]+\?v=[^"]+)"/g)) need.add((m[1] || m[2]).replace(/^\.\//, ""));
  for (const f of [...need].filter(f => /^css\//.test(f)))
    for (const m of fs.readFileSync(path.join(root, f.split("?")[0]), "utf8").matchAll(/url\(["']?\.\.\/([^"')]+)["']?\)/g)) need.add(m[1]);
  need.delete("");
  // a picture named through a variable is asked for again at every change of style in Safari, and is empty until the offline copy answers
  for (const f of fs.readdirSync(path.join(root, "css"))) {
    const m = /(--[\w-]+)\s*:\s*[^;{}]*url\(["']?(?!["']?(?:data:|#))/.exec(fs.readFileSync(path.join(root, "css", f), "utf8"));
    if (m) { console.log(`offline: css/${f} names a picture in ${m[1]}; name it in the rule that draws it instead`); process.exit(1); }
  }
  const missing = [];
  const page = await get(scope, "navigate");
  if (!page || !page.ok) missing.push("the page itself");
  for (const f of need) { const r = await get(scope + f); if (!r || !r.ok) missing.push(f); }
  // the kept page has to be the whole one, so its lines are all there
  if (page && (await page.text()) !== html) missing.push("the page's text");
  if (missing.length) { console.log("offline: a first launch with no connection is missing " + missing.join(", ")); process.exit(1); }
  console.log(`offline: the page and all ${need.size} files it needs open with no connection`);
})();
