/* Pedal Pull: turns on the offline cache (sw.js), so a home-screen launch opens at once and works with no connection.
   Only on http(s) in a browser that has service workers; on file:// and in the tests nothing happens.
   On this computer's own server (localhost) it stays off unless the page is opened once with ?sw=1, so files being
   edited are never served from a kept copy. ?sw=0 turns it off on this device (anywhere) and deletes the copies. */
const K = "pedalpull.sw";

function wanted() {
  let pref = null;
  try {
    const m = /[?&]sw=([01])/.exec(location.search);
    if (m) localStorage.setItem(K, m[1]);
    pref = localStorage.getItem(K);
  } catch (e) {}
  if (pref === "0") return false;
  if (pref === "1") return true;
  return !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
}

// the files this page loaded before the worker was in charge, for it to keep (it skips what it already has)
function handOver(sw) {
  const urls = performance
    .getEntriesByType("resource")
    .map(e => e.name)
    .filter(u => /^https?:/.test(u));
  if (urls.length) sw.postMessage({ type: "keep", urls });
}

async function off() {
  try {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    const clear = async () => {
      for (const k of await caches.keys()) if (k.startsWith("pedalpull-")) await caches.delete(k);
    };
    await clear();
    // the worker that was in charge can still copy files during this load, so clear once more after it
    addEventListener("load", () => setTimeout(clear, 2000), { once: true });
  } catch (e) {}
}

if (/^https?:$/.test(location.protocol) && "serviceWorker" in navigator) {
  if (!wanted()) off();
  else {
    // after the page has loaded, so the worker never competes with the first paint; it never reloads the page
    const go = () =>
      navigator.serviceWorker
        .register("sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(r => r.active && handOver(r.active))
        .catch(() => {});
    if (document.readyState === "complete") setTimeout(go, 1500);
    else addEventListener("load", () => setTimeout(go, 1500), { once: true });
  }
}
