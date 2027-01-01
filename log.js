// TEST COPY ONLY: with ?log, names each recording the game plays, its length, and whether the audio is running, for my own check
if (new URLSearchParams(location.search).has("log")) {
  const { SFX } = await import("./js/sound.js"), box = document.createElement("div"), l = [], p = SFX.play, t = SFX.settle;
  box.setAttribute("role", "log"); box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:9999;background:#000;color:#fff;font:11px monospace;padding:3px;pointer-events:none";
  document.body.append(box);
  const say = n => { l.push(n); box.textContent = l.slice(-16).join(" | "); };
  SFX.play = function (n, o) { const r = p.call(this, n, o); say(n + (r ? " " + r.s.buffer.duration.toFixed(2) : " none") + (SFX.ctx?.state === "running" ? "" : "?")); return r; };
  SFX.settle = function (s) { if (this.ring) say("(let go)"); return t.call(this, s); };
}
