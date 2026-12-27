// test copies only: a line on the screen with what the phone manages, and a list of the last returns to Collection, kept so it is still there after a freeze
(()=>{const K="probe."+(location.pathname.includes("/old/")?"old":"new"),now=()=>performance.now();let n=0,last=now(),gap=0,err="",back="",log=[];try{log=JSON.parse(localStorage.getItem(K)||"[]")}catch(e){}
const el=document.createElement("div");el.style.cssText="position:fixed;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));z-index:99999;pointer-events:none;background:#000c;color:#fff;font:11px/1.45 ui-monospace,monospace;padding:2px 8px";
const keep=()=>{log=log.slice(-14);try{localStorage.setItem(K,JSON.stringify(log))}catch(e){}};
let watch=null,from="start",here=location.hash.slice(1)||"packs";
const f=()=>{const t=now(),d=t-last;gap=Math.max(gap,d);last=t;n++;
 if(watch){watch.worst=Math.max(watch.worst,d);watch.f++;if(watch.f===2)watch.first=t-watch.t;if(t-watch.t>1500){const v=[...document.querySelectorAll("#grid .cardbtn")].filter(b=>{const r=b.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}),miss=v.filter(b=>!b.querySelector(".card")).length;
  back=`from ${watch.from}: drawn after ${Math.round(watch.first)} ms, longest stop ${Math.round(watch.worst)} ms${miss?", MISSING "+miss:""}`;log.push(back);keep();watch=null}}
 requestAnimationFrame(f)};requestAnimationFrame(f);
let tap=0;addEventListener("click",()=>tap=now(),true);
addEventListener("hashchange",()=>{const to=location.hash.slice(1);if(to==="collection"){const t=tap&&now()-tap<1500?tap:now();watch={t,from:here||"?",worst:0,f:0,first:0}}else watch=null;here=to},true);
addEventListener("error",e=>{err=String(e.message).slice(0,80);log.push("error "+err);keep()});
document.addEventListener("DOMContentLoaded",()=>{document.body.append(el);let was=now();setInterval(()=>{const t=now(),s=(t-was)/1000,g=Math.max(gap,t-last);was=t;if(g>1000){log.push(`stopped for ${Math.round(g)} ms on ${here}`);keep()}
el.textContent=`${K.endsWith("old")?"NOW LIVE":"NEW"} · ${Math.round(n/s)} frames/s, longest stop ${Math.round(g)} ms${back?" · back "+back:""}${err?" · "+err:""}`;n=0;gap=0},1000)})})();
