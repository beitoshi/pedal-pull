const d=document,w=window,out=[],stop=self.__stop;const wt=ms=>new Promise(r=>setTimeout(r,ms)),$q=s=>d.querySelector(s);
const line=$q("#rSay"),t0=Date.now();let g=[];
const rc=s=>{const e=$q(s);if(!e)return "-";const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join(",")};
if(line)new w.MutationObserver(()=>{if(line.textContent)out.push(((Date.now()-t0)/1000).toFixed(1)+"s: "+line.textContent)}).observe(line,{childList:true});
$q("#openBtn").click();await wt(3500);
const en=()=>$q("#reveal .slot.cur .flip").dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
g.push(["#revealTitle","#rCount","#reveal","#rLore","#rTray",".ractions"].map(rc).join(" "));
for(let i=0;i<5;i++){en();await wt(3000);if(i==1){g.push(["#revealTitle","#rCount","#reveal","#rTray",".ractions"].map(rc).join(" "));if(stop)break}en();await wt(1500)}
if(!stop){await wt(2500);g.push(["#revealTitle","#rCount",".ractions"].map(rc).join(" "))}
out.push(...g);out.push("focus "+d.activeElement.id+" "+d.activeElement.className);return out.join("\n")
