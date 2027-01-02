/* Pedal Pull: the offline cache (a service worker). It keeps a copy of the game in the phone so a home-screen
   launch opens at once, with or without a connection, and it is written so a new deploy is never held back:
   - the page itself (index.html) comes from the network first, and from the copy only when the network fails or
     takes longer than NAV_TIMEOUT_MS, so the next launch after a push shows the new version when online;
   - every file index.html links with ?v= is kept by its full address, so a bumped ?v= is a new file and the old one
     is never served for it. After each fresh index.html, copies whose ?v= it no longer uses are deleted;
   - files without ?v= (sounds, pictures, the manifest) are served from the copy and refreshed in the background;
   - Google Fonts are kept the first time they load, since their addresses never change;
   - anything else (other sites, anything but GET) is left alone, straight to the network.
   Change CACHE_VERSION only when this file's caching rules change: every cache with another name is deleted. Normal
   deploys need only the ?v= bump in index.html (see CONTRIBUTING.md). */
const CACHE_VERSION = 1;
const APP = `pedalpull-app-${CACHE_VERSION}`,
  FONTS = `pedalpull-fonts-${CACHE_VERSION}`;
// how long a launch waits for a fresh index.html before opening the kept copy (the fresh one still lands in the copy)
const NAV_TIMEOUT_MS = 3000;
// font files kept at most; the oldest go first past this (a few hundred small woff2 files at most)
const FONT_MAX = 300;
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

const SCOPE = self.registration.scope; // e.g. https://beitoshi.github.io/pedal-pull/
const ROOT = new URL(SCOPE);
// the one key index.html is kept under, whatever query or hash the launch used
const PAGE_KEY = SCOPE;

// same-origin addresses index.html links to: stylesheets, scripts, the import map, preloads, icons, manifest
function linked(html) {
  const out = new Set();
  const re = /(?:href|src)\s*=\s*"([^"]+)"|"(\.\/js\/[^"]+\?v=[^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1] || m[2];
    try {
      const u = new URL(raw, SCOPE);
      if (u.origin === ROOT.origin && u.pathname.startsWith(ROOT.pathname) && !u.hash) out.add(u.href);
      else if (FONT_HOSTS.includes(u.hostname) && u.pathname.startsWith("/css")) out.add(u.href);
    } catch (e) {}
  }
  return [...out];
}
// the ?v= values a page uses, to tell current copies from old ones
const versions = html => new Set([...html.matchAll(/[?&]v=([\w.-]+)/g)].map(m => m[1]));

const isPage = u =>
  u.origin === ROOT.origin && (u.pathname === ROOT.pathname || u.pathname === ROOT.pathname + "index.html");
const inScope = u => u.origin === ROOT.origin && u.pathname.startsWith(ROOT.pathname) && !u.pathname.endsWith("/sw.js");

async function put(cacheName, key, res) {
  // keep only complete, good answers (fonts may be opaque when a stylesheet was linked without crossorigin)
  if (!res || res.status === 206 || !(res.ok || res.type === "opaque")) return;
  try {
    const c = await caches.open(cacheName);
    await c.put(key, res);
  } catch (e) {}
}

// delete kept files whose ?v= the current index.html no longer uses
async function prune(html) {
  const keep = versions(html);
  if (!keep.size) return;
  const c = await caches.open(APP);
  for (const req of await c.keys()) {
    const v = new URL(req.url).searchParams.get("v");
    if (v && !keep.has(v)) await c.delete(req);
  }
}

async function trimFonts() {
  const c = await caches.open(FONTS);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - FONT_MAX; i++) await c.delete(keys[i]);
}

// a Google Fonts stylesheet lists one file per alphabet; keep the Latin ones (all the game's text), so cards drawn for
// the first time offline still get their lettering. Other alphabets load when online, as before.
async function keepLatin(css) {
  const files = new Set();
  for (const m of css.matchAll(/\/\* latin \*\/\s*@font-face\s*{([^}]*)}/g))
    for (const u of m[1].matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+)\)/g)) files.add(u[1]);
  const c = await caches.open(FONTS);
  await Promise.all(
    [...files].map(async u => {
      if (await c.match(u)) return;
      try {
        await put(FONTS, u, await fetch(u, { mode: "cors" }));
      } catch (e) {}
    })
  );
}

/* Keep a new index.html only once every ?v= file it names is kept too, and only then delete the old version's files:
   the kept copy is always one whole version, so an offline launch never gets a new page without its scripts. If a file
   can't be fetched the old copy stays, and the next launch tries again. */
async function keepPage(html, res, tidy = true) {
  const app = await caches.open(APP),
    need = linked(html).filter(u => u.startsWith(SCOPE) && new URL(u).searchParams.has("v"));
  await Promise.all(need.map(async u => (await app.match(u)) || put(APP, u, await fetch(u))));
  for (const u of need) if (!(await app.match(u))) return;
  await put(APP, PAGE_KEY, res);
  if (tidy) await prune(html);
}

// copy the page and everything it links to, so a launch after one visit works offline
async function keepShell() {
  const res = await fetch(SCOPE, { cache: "no-cache" });
  if (!res.ok) return;
  const html = await res.clone().text();
  const app = await caches.open(APP),
    fonts = await caches.open(FONTS);
  // images that only the stylesheets use, so the first card and guitar case drawn offline still have their paper and paint
  const art = [
    "assets/paper-grain.png",
    "assets/paper-grain-flat.png",
    ...[0, 1, 2, 3].flatMap(n => [`assets/case-${n}.webp`, `assets/prize-${n}.webp`]),
    "assets/burst.webp",
    "assets/tweed.webp",
    "assets/maple.webp",
    "assets/brushed.webp",
    "assets/engrave.webp"
  ];
  // sounds index.html doesn't preload (js/sound.js fetches them), so a short first visit still keeps every one
  const sounds = ["chord", "deal", "fan", "next", "uncommon-strum", "rare-strum", "epic-strum", "legendary"].map(
    n => `sfx/${n}.mp3`
  );
  const more = [...art, ...sounds].map(u => new URL(u, SCOPE).href);
  await Promise.all(
    [...linked(html), ...more].map(async href => {
      const font = FONT_HOSTS.includes(new URL(href).hostname);
      const c = font ? fonts : app;
      if (await c.match(href)) return;
      try {
        const r = await fetch(href, font ? { mode: "cors" } : {});
        if (font && r.ok) await keepLatin(await r.clone().text());
        await put(font ? FONTS : APP, href, r);
      } catch (e) {}
    })
  );
  await keepPage(html, res);
}

self.addEventListener("install", e => {
  // a failed copy must not block the install: the runtime rules below fill the cache as the game is used
  e.waitUntil(
    keepShell()
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("pedalpull-") && k !== APP && k !== FONTS) await caches.delete(k);
      await self.clients.claim();
    })()
  );
});

// the page sends the files it already loaded before this worker was in charge (sounds, crate.js, fonts, pictures)
self.addEventListener("message", e => {
  const d = e.data;
  if (!d || d.type !== "keep" || !Array.isArray(d.urls)) return;
  e.waitUntil(
    Promise.all(
      d.urls.slice(0, 400).map(async raw => {
        let u;
        try {
          u = new URL(raw);
        } catch (err) {
          return;
        }
        const font = FONT_HOSTS.includes(u.hostname);
        if (!font && (!inScope(u) || isPage(u))) return;
        const name = font ? FONTS : APP;
        if (await caches.match(u.href, { cacheName: name })) return;
        try {
          await put(
            name,
            u.href,
            await fetch(u.href, font && u.hostname === "fonts.gstatic.com" ? { mode: "cors" } : {})
          );
        } catch (err) {}
      })
    ).then(trimFonts)
  );
});

// index.html: network first, the kept copy after NAV_TIMEOUT_MS or on failure
function page(e) {
  const net = fetch(e.request);
  let servedKept = false;
  // the fresh copy is kept (and old ?v= files deleted) after the page is answered, so this never slows a launch
  e.waitUntil(
    net
      .then(async res => {
        if (!res.ok || !(res.headers.get("content-type") || "").includes("html")) return;
        // both copies are taken at once, before the page starts reading the answer
        const keep = res.clone(),
          html = await res.clone().text();
        // while the old copy is on screen its files stay, as it may still ask for them; the next launch tidies up
        await keepPage(html, keep, !servedKept);
      })
      .catch(() => {})
  );
  const kept = () => caches.match(PAGE_KEY, { cacheName: APP });
  return new Promise(resolve => {
    let done = false;
    const finish = r => {
      if (!done && r) {
        done = true;
        resolve(r);
      }
    };
    const t = setTimeout(
      () =>
        kept().then(r => {
          if (r && !done) servedKept = true;
          finish(r);
        }),
      NAV_TIMEOUT_MS
    );
    net.then(
      async r => {
        clearTimeout(t);
        // a server error (not a normal answer) opens the kept copy when there is one
        finish(r.status >= 500 ? (await kept()) || r : r);
      },
      async () => {
        clearTimeout(t);
        finish((await kept()) || Response.error());
      }
    );
  });
}

// a ?v= file never changes at its address: the kept copy, or the network once
async function versioned(req) {
  const hit = await caches.match(req.url, { cacheName: APP });
  if (hit) return hit;
  const res = await fetch(req);
  await put(APP, req.url, res.clone());
  return res;
}

// files without ?v=: the kept copy at once, refreshed in the background for next time
async function refreshed(e) {
  const req = e.request;
  const hit = await caches.match(req.url, { cacheName: APP });
  const net = fetch(req).then(async res => {
    await put(APP, req.url, res.clone());
    return res;
  });
  if (hit) {
    e.waitUntil(net.catch(() => {}));
    return hit;
  }
  return net;
}

async function font(req) {
  const hit = await caches.match(req.url, { cacheName: FONTS });
  if (hit) return hit;
  const res = await fetch(req);
  await put(FONTS, req.url, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url);
  if (FONT_HOSTS.includes(u.hostname)) return e.respondWith(font(req));
  if (!inScope(u)) return; // other sites: untouched
  if (req.mode === "navigate") {
    if (isPage(u)) e.respondWith(page(e));
    return;
  }
  if (isPage(u)) return;
  e.respondWith(u.searchParams.has("v") ? versioned(req) : refreshed(e));
});
