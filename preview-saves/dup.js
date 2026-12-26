const z=ms=>new Promise(r=>setTimeout(r,ms));const c=await import(new URL("./js/core.js",document.baseURI));
Object.keys(c.S.owned).forEach(k=>delete c.S.owned[k]);c.S.parts=0;c.P.pedals.forEach(p=>{if(p.t<3)c.S.owned[p.id]={n:1,foil:false,at:1}});c.S.opened=3;c.S.packs=3;c.S.welcomed=true;c.save();await z(300);
const w=document.querySelector("#welcome");if(w.open)w.close();
document.querySelector("#openBtn").click();
for(let i=0;i<40&&document.querySelector("#revealWrap").hidden;i++)await z(250);await z(1800);
for(let i=0;i<14&&!document.querySelector("#revealWrap").classList.contains("summary");i++){const b=document.querySelector("#revealAll");if(!b.hidden)b.click();await z(900)}await z(2600);
return document.querySelector("#rJoin").textContent.slice(0,200)
