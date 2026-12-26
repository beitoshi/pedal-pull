// test copies only: a line at the bottom with what the phone manages, kept each second so it is still there after a freeze
(()=>{const K="probe."+(location.pathname.includes("/old/")?"old":"fix"),v=window.visualViewport;let n=0,last=performance.now(),gap=0,tilt=0,page=0,err="",log=[];
const el=document.createElement("div");el.style.cssText="position:fixed;left:0;right:0;bottom:0;z-index:99999;pointer-events:none;background:#000c;color:#fff;font:11px/1.5 ui-monospace,monospace;padding:2px 8px max(2px,env(safe-area-inset-bottom))";
const f=()=>{const t=performance.now();gap=Math.max(gap,t-last);last=t;n++;requestAnimationFrame(f)};requestAnimationFrame(f);
addEventListener("deviceorientation",()=>tilt++);addEventListener("error",e=>err=String(e.message).slice(0,80));
document.addEventListener("DOMContentLoaded",()=>{document.body.append(el);const m=document.querySelector('meta[name="viewport"]');if(m)new MutationObserver(l=>page+=l.length).observe(m,{attributes:true});
let was=performance.now();setInterval(()=>{const t=performance.now(),s=(t-was)/1000;was=t;const open=!document.querySelector("#inspect").hidden,row=document.querySelector("#tiltVal");
const x=`${Math.round(n/s)} frames a second, longest stop ${Math.round(Math.max(gap,t-last))} ms, ${open?"card open":"no card"}, tilt ${row?row.textContent:"?"} ${Math.round(tilt/s)}, zoom ${v?v.scale.toFixed(2):"?"}, relaid ${page}, ${innerWidth}x${innerHeight}${err?", "+err:""}`;
el.textContent=x;log.push(x);log=log.slice(-12);try{localStorage.setItem(K,JSON.stringify(log))}catch(e){}n=0;gap=0;tilt=0;page=0},1000)})})();
