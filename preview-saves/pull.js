// open a box and stop on its legendary (dry is 19, so the last card is one)
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document;let s=+(new URLSearchParams(parent.location.search).get("rs")||11);Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};
d.querySelector("#openBtn").click();for(let i=0;i<40&&d.querySelector("#revealWrap").hidden;i++)await z(200);await z(2300);
for(let i=0;i<12;i++){const c=d.querySelector(".stack .slot.cur");if(!c)break;const f=c.querySelector(".flip");const last=c.querySelector(".card.t4");f.focus();f.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));f.click();await z(last?2600:1900);if(last)break;f.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));await z(700)}
return d.querySelector(".stack .slot.cur .card")?.className
