// every pedal drawn as a Showcase card and as a card from a box: does its name fit two lines, is the art line the same?
const {card}=await import("./js/pedal-art.js"),{shortName}=await import("./js/core.js");const P=window.PP||window.PEDALS;const list=P.pedals;const out=[];
for(const [wrap,w] of [["shelfrow",0],["mcard",0]]){const h=document.createElement("div");document.querySelector("#shelf").append(h);
 h.className=wrap==="shelfrow"?"shelfrow":"";if(wrap==="mcard")h.style.cssText="display:grid;grid-template-columns:repeat(3,1fr);gap:12px";
 h.innerHTML=list.map(p=>wrap==="mcard"?`<div><span class="mcard">${card(p,{force:true,foil:true,short:true})}</span></div>`:`<button class="cardbtn" style="border:0;background:none;padding:0">${card(p,{force:true,foil:true,short:true})}</button>`).join("");
 await new Promise(r=>setTimeout(r,500));const lines={},bad=[];const cs=[...h.querySelectorAll(".card")];const k=cs[0].getBoundingClientRect();
 cs.forEach((c,i)=>{const n=c.querySelector(".nm"),y=Math.round((n.getBoundingClientRect().bottom-c.getBoundingClientRect().top)*10)/10;lines[y]=(lines[y]||0)+1;if(n.getBoundingClientRect().height>(+getComputedStyle(n).minHeight.replace("px","")+1)*(wrap==="mcard"?.64:1))bad.push(shortName(list[i]));if(n.scrollWidth>n.clientWidth+1)bad.push("wide "+shortName(list[i]))});
 out.push(innerWidth+" "+wrap+" card "+Math.round(k.width)+"x"+Math.round(k.height)+" art line at "+JSON.stringify(lines)+" over: "+bad.length+" "+bad.join(" / "));h.remove()}
return out.join("\n")
