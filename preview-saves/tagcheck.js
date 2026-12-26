// every foil tag against the rarity and year beside it, on whatever is on screen
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];
const hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
const inkOf=e=>{const r=d.createRange();r.selectNodeContents(e);return [...r.getClientRects()].filter(x=>x.width>1&&x.height>1)};
const scan=(name)=>{let n=0,bad=[];d.querySelectorAll(".card.foil").forEach(c=>{const t=c.querySelector(".foiltag");if(!t||!t.offsetWidth)return;n++;const T=t.getBoundingClientRect(),tier=c.querySelector(".tier"),yr=c.querySelector(".meta > span:last-child"),fs=parseFloat(getComputedStyle(tier).fontSize);
 const boxes=[];if(tier.offsetWidth&&fs>0){const b=inkOf(tier)[0];if(b){const mid=(b.top+b.bottom)/2;boxes.push({left:b.left,right:b.right,top:mid-fs*.36,bottom:mid+fs*.36})}}
 if(yr&&yr.offsetWidth)inkOf(yr).forEach(b=>boxes.push({left:b.left,right:b.right,top:b.top+3,bottom:b.bottom-3}));
 const C=c.getBoundingClientRect();if(boxes.some(b=>hit(T,b))||T.bottom>C.bottom||T.left<C.left)bad.push(Math.round(C.width)+"w "+c.querySelector(".nm").textContent.slice(0,24))});o.push(name+": "+n+" foil, bad "+bad.length+(bad.length?" "+bad.slice(0,3).join("; "):""))};
const c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name),P=window.PP;const A=await import(performance.getEntriesByType("resource").find(e=>/js\/pedal-art\.js/.test(e.name)).name);
P.pedals.forEach(p=>{c.S.owned[p.id].foil=true});
// Crate Dig: every pedal in the hand card, at each phone size
location.hash="crate";for(let i=0;i<30&&!d.querySelector("#cdGo");i++)await z(100);d.querySelector("#cdGo").click();await z(900);
for(const [w,H] of [[320,568],[360,640],[375,667],[360,740],[375,812],[390,844],[440,956],[768,1024],[1280,720],[1440,900]]){frameElement.width=w;frameElement.height=H;await z(120);const h=d.querySelector(".cdcard");const keep=h.innerHTML;h.innerHTML=P.pedals.filter((p,i)=>p.t===4||i%9===0).map(p=>A.card(p)).join("");await z(120);scan("crate "+w+"x"+H+" card "+h.offsetWidth);h.innerHTML=keep}
const lv=d.querySelector("#cdArena a,#cdArena button");if(lv)lv.click();await z(400);
for(const [w,H] of [[320,568],[375,667],[440,956],[1280,720]]){frameElement.width=w;frameElement.height=H;location.hash="collection";await z(700);scan("collection "+w)}
return o.join("\n")
