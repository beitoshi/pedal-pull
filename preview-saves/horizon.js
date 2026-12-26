const rows={};let n=0;const long=[];
for(const b of document.querySelectorAll("#grid .cardbtn")){const c=b.querySelector(".card");c.style.contentVisibility="visible";}
await new Promise(r=>setTimeout(r,300));
for(const b of document.querySelectorAll("#grid .cardbtn")){const c=b.querySelector(".card"),k=c.getBoundingClientRect(),m=c.querySelector(".nm").getBoundingClientRect(),t=c.querySelector(".meta").getBoundingClientRect();n++;
 const y=Math.round(k.top+scrollY);(rows[y]=rows[y]||[]).push([Math.round((m.bottom-k.top)*2)/2,Math.round((t.top-k.top)*2)/2,c.classList.contains("miss")]);if(m.height>46.5)long.push(c.querySelector(".nm").textContent+" "+m.height)}
let jag=0,mixed=0;for(const r of Object.values(rows)){const own=r.filter(x=>!x[2]);if(new Set(own.map(x=>x[0])).size>1||new Set(own.map(x=>x[1])).size>1)jag++;if(new Set(r.map(x=>x[0])).size>1)mixed++}
return innerWidth+"px: "+n+" cards, "+Object.keys(rows).length+" shelves, jagged "+jag+", with missing cards "+mixed+", long names: "+long.slice(0,6).join(" / ");
