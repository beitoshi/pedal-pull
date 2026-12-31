// test copy only: three buttons at the foot of a pedal's page switch the knob strip
import { plate, turnTo, openAt } from "./js/shop-page.js";
const N = { a: "1", b: "2", c: "3" }, L = { a: "Painted lid", b: "Lit windows", c: "Brushed metal" }, H = document.documentElement;
H.dataset.strip = localStorage.getItem("strip-look") || "a";
const st = document.createElement("style");
st.textContent = `.tcsw{position:absolute;z-index:9;left:50%;bottom:9px;transform:translateX(-50%);display:flex;gap:5px}.tcsw button{width:32px;height:30px;border:0;border-radius:7px;font:700 15px system-ui,sans-serif;color:#f6eedd;background:#5a4a3a}.tcsw button[aria-pressed=true]{color:#1b1712;background:#ffc861}`;
document.head.append(st);
const dlg = document.querySelector("#entry");
const add = () => {
  const shop = dlg.querySelector(".shop");
  if (!shop || shop.querySelector(".tcsw")) return;
  const d = document.createElement("div");
  d.className = "tcsw";
  const paint = () => (d.innerHTML = Object.keys(N).map(k => `<button type="button" data-k="${k}" aria-label="Knob strip ${N[k]}, ${L[k]}" aria-pressed="${H.dataset.strip === k}">${N[k]}</button>`).join(""));
  paint();
  d.addEventListener("click", e => {
    const k = e.target.dataset.k;
    if (!k) return;
    e.stopPropagation();
    localStorage.setItem("strip-look", (H.dataset.strip = k));
    shop.querySelector(".ppplate").outerHTML = plate();
    const pane = shop.querySelector("[data-pane]:not([hidden])").dataset.pane;
    turnTo(shop, openAt());
    if (pane === "sources") turnTo(shop, pane);
    paint();
  });
  shop.append(d);
};
new MutationObserver(add).observe(dlg, { childList: true, subtree: true });
add();
