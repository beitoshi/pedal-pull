const z=ms=>new Promise(r=>setTimeout(r,ms));let s=11;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647*.08};
document.querySelector("#openBtn").click();
for(let i=0;i<40&&document.querySelector("#revealWrap").hidden;i++)await z(250);await z(2500);
document.querySelector(".stack .slot.cur .flip").click();await z(1800);
return "foil cards "+document.querySelectorAll("#revealWrap .foil").length;
