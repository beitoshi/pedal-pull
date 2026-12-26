const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,m=s=>import(performance.getEntriesByType("resource").find(e=>e.name.includes("js/"+s+".js")).name),c=await m("core"),A=await m("pedal-art");
for(let i=0;i<30&&!d.querySelector("#cdGo");i++)await z(200);d.querySelector("#cdGo").click();await z(1600);
const k=d.querySelector("#cdArena .cdhand .card,#cdArena .cdcard .card");k.outerHTML=A.card(c.byId["rat-bud"]).replace(/(<span class="tier">[^<]*<\/span><span>)\d{4}/,'$1<i class="cdq">????</i>');await z(600);
