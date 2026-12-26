const z=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<30&&!document.querySelector(".bbband");i++)await z(300);
document.querySelector(".bbband").click();await z(2200);const a=document.querySelector("#bbArena");a.querySelector("#bbStart").click();await z(2600);document.querySelector(".bbh1").click();await z(500);
const b=await import(new URL("./js/battle.js",document.baseURI));const s=document.querySelector(".bbinfo .bbit small"),box=document.querySelector(".bbinfo"),bad=[];const keep=s.innerHTML;
for(const x of Object.values(b.BB_ABS)){s.innerHTML="<b>"+x.n+":</b> "+x.t;const i=document.querySelector(".bbit");if(s.scrollHeight>s.clientHeight+1||i.scrollHeight>i.clientHeight+1||s.getBoundingClientRect().bottom>box.getBoundingClientRect().bottom)bad.push(x.n+" "+s.scrollHeight+"/"+s.clientHeight+" "+i.scrollHeight+"/"+i.clientHeight)}
s.innerHTML=keep;return innerWidth+"x"+innerHeight+" "+(bad.join(", ")||"all fit")+" sw "+document.documentElement.scrollWidth
