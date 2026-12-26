const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
for(let i=0;i<30&&!d.querySelector("#cdGo");i++)await z(200);d.querySelector("#cdGo").click();await z(1200);
for(let n=0;n<8;n++){const R=c.S.cd.run;if(!R||R.over||!R.hand.length)break;const p=c.byId[R.hand[0]];const ys=R.shelf.map(i=>c.byId[i].y);let k=ys.findIndex(y=>y>p.y);if(k<0)k=ys.length;const L=ys.length;if(n===7)k=k===0?L:0;d.querySelector('#cdArena .cdslot[data-slot="'+k+'"]').click();await z(1300)}
const o=[];const b=d.querySelector(".cdhtxt > b"),s=d.querySelector(".cdsay");const long="TC Electronic Stereo Chorus + Pitch Modulator & Flanger";
for(const t of [0,1]){if(t){b.textContent=long;s.lastChild.textContent=" "+long+" (1976), now in its right place"}
for(const [w,H] of [[320,568],[360,640],[375,667],[390,844],[440,956],[768,1024],[1280,720]]){frameElement.width=w;frameElement.height=H;await z(250);const A=d.querySelector("#cdArena"),h=d.querySelector(".cdhand"),r=d.querySelector(".cdrows");o.push((t?"long ":"")+w+"x"+H+" hand "+h.offsetHeight+" text "+d.querySelector(".cdhtxt").offsetHeight+" shelf over "+(r.scrollHeight-r.clientHeight)+" row "+d.querySelector(".cdrow").offsetHeight+" arena "+(A.scrollHeight-A.clientHeight)+","+(A.scrollWidth-A.clientWidth))}}
return o.join("\n")
