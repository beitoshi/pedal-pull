const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];const ce=console.error,cw=console.warn;console.error=(...a)=>{o.push("error "+a.join(" ").slice(0,140))};console.warn=(...a)=>{o.push("warn "+a.join(" ").slice(0,140))};
addEventListener("unhandledrejection",e=>o.push("rejection "+(e.reason&&e.reason.message)));addEventListener("error",e=>o.push("err "+(e.message||(e.target.src||e.target.href))),true);
let n=0;for(const h of ["packs","collection","families","picks","board","play","challenges","crate","mystery","gigs","battle"]){location.hash="#"+h;await z(900);n++}
d.querySelector("#gear").click();await z(400);d.querySelector("#settings").close();
location.hash="#collection";await z(600);d.querySelector("#grid .cardbtn").click();await z(800);d.querySelector("#iRead").click();await z(700);d.querySelector("dialog[open]").close();
location.hash="#packs";await z(500);d.querySelector("#openBtn").click();for(let i=0;i<40&&d.querySelector("#revealWrap").hidden;i++)await z(250);await z(1500);d.querySelector("#revealAll").click();await z(5000);
const bad=performance.getEntriesByType("resource").filter(e=>e.responseStatus>=400).map(e=>e.name.split("/").pop());
const pg=[...new Set([...d.querySelectorAll("img")].filter(i=>i.src&&i.complete&&!i.naturalWidth&&!i.closest("[hidden]")).map(i=>i.src.slice(-40)))];
return n+" screens, "+performance.getEntriesByType("resource").length+" files, failed "+(bad.join(",")||0)+", broken images "+(pg.join(",")||0)+", messages "+(o.join(" | ")||0)
