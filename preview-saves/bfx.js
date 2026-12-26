const z=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<30&&!document.querySelector(".bbband");i++)await z(300);
document.querySelector(".bbband").click();await z(2200);document.querySelector("#bbStart").click();await z(2000);
const q=s=>document.querySelector("#bbArena "+s);
for(let i=0,n=0;i<150&&n<4;i++){if(q("#bbNext")||q("#bbAgain"))break;const p=q("#bbPass");if(p&&!p.disabled){const c=document.querySelectorAll("#bbArena .bbh1");if(!c.length)break;c[0].click();await z(150);const b=q("#bbPlay");if(b&&!b.disabled){b.click();n++}await z(900)}else await z(250)}
await z(2500);for(let i=0;i<20;i++){const p=q("#bbPass");if(p&&!p.disabled)break;await z(300)}const h=q(".bbh1");if(h)h.click();await z(700);
const o=[];document.querySelectorAll("#bbArena .bbrow").forEach(r=>{const R=r.getBoundingClientRect();r.querySelectorAll(".bbv").forEach(v=>{const V=v.getBoundingClientRect();o.push(Math.round(10*(V.top-R.top))/10)})});return "row h "+[...document.querySelectorAll("#bbArena .bbrow")].map(r=>Math.round(r.offsetHeight)).join(",")+" badge gap to row top "+o.join(",")
