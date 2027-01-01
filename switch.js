// test copy only: three tab bars to choose from
(()=>{const K="pp.test.bar",B=["a","b","c"],box=document.createElement("div");
box.style.cssText="position:fixed;z-index:25;right:8px;top:calc(68px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:5px;padding:4px 5px 4px 9px;border-radius:8px;background:rgba(20,16,12,.86);color:#f6ecda;font:700 12px/1 system-ui,sans-serif";
box.innerHTML="Bar"+B.map((b,i)=>`<button data-b="${b}" style="width:32px;height:32px;border:0;border-radius:6px;font:800 15px system-ui,sans-serif">${i+1}</button>`).join("");
const set=b=>{document.documentElement.dataset.bar=b;localStorage.setItem(K,b);box.querySelectorAll("button").forEach(x=>{const on=x.dataset.b===b;x.style.background=on?"#ffc25a":"#4a4038";x.style.color=on?"#1d1006":"#f6ecda"});dispatchEvent(new Event("resize"));document.querySelector(".seg").style.paddingRight="";};
box.onclick=e=>{const b=e.target.dataset.b;b&&set(b)};document.body.append(box);set(localStorage.getItem(K)||"a")})();
