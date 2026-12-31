// TEST COPY ONLY: opens the pedal that try.html asked for, not made yet (or made, but not foil), with plenty of parts
import { S, save, byId } from "./js/core.js";
import { openEntry, dlg } from "./js/pedal-page.js";
import { turnTo } from "./js/shop-page.js";
const q = new URLSearchParams(location.search), id = q.get("try");
if (byId[id]) {
  const foil = q.get("role") === "foil";
  S.parts = Math.max(S.parts, 60000);
  if (foil) S.owned[id] = { n: 1, foil: false, at: Date.now() }; else delete S.owned[id];
  save();
  setTimeout(() => { openEntry(id); if (foil) turnTo(dlg, "play"); }, 500);
}
if (q.has("log")) {
  const { SFX } = await import("./js/sound.js"), old = SFX.build, box = document.createElement("div");
  box.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:999;background:#000;color:#fff;font:13px monospace;padding:4px"; 
  SFX.build = function (r, l) {
    const v = old.call(this, r, l), t0 = performance.now(), fr = [], dr = [], ends = []; let last = t0;
    const f = () => {
      const n = performance.now(); fr.push(n - last); last = n;
      const a = document.querySelector(".mwas")?.getAnimations()[0], c = SFX.ctx;
      if (a && v && a.startTime !== null) {
        const h = (c.currentTime - v.at - (c.outputLatency || c.baseLatency || 0)) * 1000 + 80, d = Math.round(document.timeline.currentTime - a.startTime - h);
        dr.push(d); if (Math.abs(d) > 20) ends.push(Math.round(h) + ":" + d + "(" + Math.round(fr.at(-1)) + ")");
      }
      if (n - t0 < 1700) return requestAnimationFrame(f);
      box.textContent = `${r}: sound ${v ? "on" : "off"} ${c?.state} latency ${((c?.outputLatency || 0) * 1000).toFixed(0)} | frames ${fr.length} longest ${Math.max(...fr.slice(1)).toFixed(0)} | first drift ${dr.slice(0, 6)} ... range ${Math.min(...dr)} to ${Math.max(...dr)} | over 20: ${ends.join(" ")}`;
      dlg.append(box);
    };
    requestAnimationFrame(f); return v;
  };
}
