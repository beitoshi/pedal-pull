// TEST COPY ONLY: with ?log, names each sound the game plays on screen, for my own check
if (new URLSearchParams(location.search).has("log")) {
  const { SFX } = await import("./js/sound.js"), box = document.createElement("div"), l = [], u = SFX.ui, p = SFX.play;
  box.setAttribute("role", "log"); box.id = "heard"; box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:9999;background:#000;color:#fff;font:12px monospace;padding:3px;pointer-events:none";
  document.body.append(box);
  const say = n => { l.push(n + (SFX.ctx?.state === "running" ? "" : "?")); box.textContent = l.slice(-9).join(" | "); };
  SFX.ui = function (r) { say(r); return u.call(this, r); };
  SFX.play = function (n, o) { say("#" + n); return p.call(this, n, o); };
}
