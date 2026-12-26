// test copy only: shows what reaches the cards, so one screenshot tells what VoiceOver sent
(() => {
  const box = document.createElement("div"), rows = [];
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;z-index:9999;top:env(safe-area-inset-top,0);left:0;right:0;background:rgba(0,0,0,.86);color:#9fe8a0;font:11px/1.25 ui-monospace,Menlo,monospace;padding:4px 8px;pointer-events:none;white-space:pre;overflow:hidden";
  document.body.append(box);
  let t0 = 0, last = 0, n = 0;
  const draw = () => (box.textContent = "What arrived (newest last)\n" + rows.slice(-11).map(r => r.s + (r.kept ? "  kept" : "")).join("\n"));
  const add = s => { const r = { s }; rows.push(r); draw(); return r; };
  const name = el => { if (!el || !el.closest) return "page"; const s = el.closest(".slot"); if (s) return "card " + (+s.dataset.i + 1); const b = el.closest("button,a"); return b ? (b.id || b.textContent.trim().slice(0, 14)) : el.id || el.localName; };
  draw();
  ["pointerdown", "pointermove", "pointerup", "pointercancel", "touchstart", "touchend", "mousedown", "click"].forEach(type =>
    addEventListener(type, e => {
      if (document.querySelector("#revealWrap").hidden) return;
      const now = performance.now();
      if (type === "pointermove") { const r = rows[rows.length - 1]; if (r && r.move) { r.s = `   +${Math.round(now - t0)} move x${++r.move}`; return draw(); } if (now - last > 1500) return; const q = add(`   +${Math.round(now - t0)} move x1`); q.move = 1; return; }
      if (now - last > 700) { n++; t0 = now; }
      last = now;
      const size = "width" in e && type.startsWith("pointer") ? ` ${e.pointerType || "-"} ${(+e.width).toFixed(1)}x${(+e.height).toFixed(1)}` : type === "click" ? ` detail ${e.detail}${e.pointerType !== undefined ? " " + (e.pointerType || "-") : ""}` : "";
      const r = add(`${t0 === now ? n + "." : " "} +${Math.round(now - t0)} ${type} ${name(e.target)}${size}`);
      setTimeout(() => { r.kept = e.defaultPrevented; draw(); }, 0);
    }, { capture: true, passive: true }));
  document.addEventListener("focusin", e => { if (!document.querySelector("#revealWrap").hidden) add("  focus " + name(e.target)); });
  new MutationObserver(ms => ms.forEach(m => { const s = m.target.dataset && m.target.dataset.state; if (s) add(`  > card ${+m.target.dataset.i + 1} ${s === "done" ? "face up" : "turning"}`); })).observe(document.querySelector("#reveal"), { attributes: true, subtree: true, attributeFilter: ["data-state"] });
})();
