// how much of each sticker sits over the pedal itself (its shadow left out), over every card on the page
const out={foiltag:[],cnt:[]};let n=0;
for(const b of document.querySelectorAll("#grid .card"))b.style.contentVisibility="visible";await new Promise(r=>setTimeout(r,500));
for(const c of document.querySelectorAll("#grid .card.full,.shelfrow .card.full")){const a=c.querySelector(".art > svg:not(.scene-art)");n++;let L=1e9,T=1e9,R=-1e9,B=-1e9;
 for(const e of a.children){if(e.tagName==="defs"||e.classList.contains("fs"))continue;const r=e.getBoundingClientRect();if(!r.width||r.width>a.getBoundingClientRect().width*1.2)continue;L=Math.min(L,r.left);T=Math.min(T,r.top);R=Math.max(R,r.right);B=Math.max(B,r.bottom)}
 for(const k of ["foiltag","cnt"]){const t=c.querySelector("."+k);if(!t)continue;const r=t.getBoundingClientRect();const w=Math.min(R,r.right)-Math.max(L,r.left),h=Math.min(B,r.bottom)-Math.max(T,r.top);if(w>1&&h>1)out[k].push([c.querySelector(".nm").textContent.slice(0,22),Math.round(w)+"x"+Math.round(h)])}}
return innerWidth+": "+n+" cards; foil sticker over pedal "+out.foiltag.length+", copy sticker over pedal "+out.cnt.length+"\n"+out.foiltag.slice(0,6).join(" / ")+"\n"+out.cnt.slice(0,6).join(" / ");
