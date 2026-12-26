const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];window.addEventListener("error",e=>o.push("ERR "+e.message));
d.querySelector("#openBtn").click();for(let i=0;i<40&&d.querySelector("#revealWrap").hidden;i++)await z(200);await z(1500);
for(let i=0;i<14&&!d.querySelector("#revealWrap").classList.contains("summary");i++){const b=d.querySelector("#revealAll");if(!b.hidden)b.click();await z(700)}await z(1800);
o.push("box: "+d.querySelector("#revealWrap").innerText.replace(/\s+/g," ").slice(0,300));
const f=[...d.querySelectorAll("#revealWrap button")].filter(b=>b.offsetParent);o.push("buttons "+f.map(b=>b.id+":"+b.textContent.trim().slice(0,20)).join(" | "));
const done=f.find(b=>/done|close|collection/i.test(b.textContent));if(done)done.click();await z(2500);
const F=d.querySelector("#famDone");o.push("family: "+(F.hidden?"not shown":F.innerText.replace(/\s+/g," ").slice(0,200)));o.push("boxdone");return o.join("\n")
