const z=ms=>new Promise(r=>setTimeout(r,ms));let s=11;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647*.08};
document.querySelector("#openBtn").click();
for(let i=0;i<40&&document.querySelector("#revealWrap").hidden;i++)await z(250);await z(1800);
for(let i=0;i<14&&!document.querySelector("#revealWrap").classList.contains("summary");i++){const b=document.querySelector("#revealAll");if(!b.hidden)b.click();await z(900)}await z(2600);
return "foil thumbs "+document.querySelectorAll("#rTray .foil").length;
