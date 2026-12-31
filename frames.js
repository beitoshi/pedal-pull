import { S, P, byId } from "./js/core.js";
import { openEntry } from "./js/pedal-page.js";
import { showMake, showFoil, endMake, paperOf } from "./js/make.js";
const q = new URLSearchParams(location.search), role = q.get("role") || "make", w = +(q.get("w") || 366), h = +(q.get("h") || 215), cols = +(q.get("cols") || 4);
const ids = (q.get("ids") || "ts808").split(","), ts = (q.get("t") || "-60,-20,0,60,120,145,310,470,640,762,820,1000").split(",").map(Number);
window.PP_THEME.set(q.get("theme") || "light");
if (q.has("bare")) document.head.insertAdjacentHTML("beforeend", "<style>.lbl{display:none}</style>");
const dlg = document.querySelector("#entry"), out = document.createElement("div");
S.mute = true;
out.setAttribute("aria-hidden", "true");
out.style.cssText = `zoom:${q.get("z") || 0.5};display:grid;grid-template-columns:repeat(${cols},${w}px);gap:6px;position:absolute;inset:0 auto auto 0;z-index:99;background:#777;padding:4px`;
for (const id of ids) for (const t of ts) {
  S.owned[id] = { n: 1, foil: role === "foil", at: 1 };
  openEntry(id);
  dlg.style.width = dlg.style.maxWidth = w + "px";
  const st = dlg.querySelector(".ppstage"); st.style.height = h + "px"; dlg.querySelector(".shop").style.setProperty("--stage", h + "px");
  let frozen = t < 5000;
  if (frozen) {
    role === "foil" ? showFoil(dlg, paperOf(dlg), byId[id], false, () => {}) : showMake(dlg, paperOf(dlg), byId[id]);
    document.getAnimations().forEach(a => { if (st.contains(a.effect.target)) a.currentTime = t + 80; });
    const els = [...st.querySelectorAll("*")], cs = els.map(e => { const c = getComputedStyle(e); return [c.transform, c.opacity]; });
    els.forEach((e, i) => { if (e.closest(".pprig,.pplit,.ppmarks")) { e.style.transform = cs[i][0]; e.style.opacity = cs[i][1]; } });
  }
  const c = document.createElement("div"); c.className = "shop"; c.style.cssText = dlg.querySelector(".shop").style.cssText + `;display:block;height:${h}px;width:${w}px;position:relative`;
  c.innerHTML = st.outerHTML + `<b class="lbl" style="position:absolute;z-index:9;left:3px;top:2px;font:700 13px sans-serif;color:#fff;background:#000a;padding:0 4px">${id} ${frozen ? t : "end"}</b>`;
  out.append(c);
}
endMake(true); dlg.close();
document.body.innerHTML = ""; document.body.append(out); document.body.style.cssText = "margin:0;height:" + out.offsetHeight + "px;overflow:auto;display:block";
document.documentElement.style.overflow = "auto";
document.title = "frames ready";
