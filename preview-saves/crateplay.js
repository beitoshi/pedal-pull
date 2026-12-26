const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
for(let i=0;i<30&&!d.querySelector("#cdGo");i++)await z(200);d.querySelector("#cdGo").click();await z(1600);
for(let n=0;n<5;n++){const id=d.querySelector("#cdArena .cdhand [data-id],#cdArena .cdcard [data-id],#cdArena [data-hand]")?.dataset.id;const nm=d.querySelector("#cdArena .cdhtxt b")?.textContent.replace(/\u2060/g,"");
 const p=(id&&c.byId[id])||c.P.pedals.find(x=>x.n===nm);if(!p)return "no pedal "+nm;const ys=[...d.querySelectorAll("#cdArena .cdrow")].map(r=>c.byId[r.dataset.id].y);let k=ys.findIndex(y=>y>p.y);if(k<0)k=ys.length;d.querySelector('#cdArena .cdslot[data-slot="'+k+'"]').click();await z(1500)}
await z(1200);
