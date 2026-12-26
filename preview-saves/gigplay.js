const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document;for(let i=0;i<30&&!d.querySelector(".gticket");i++)await z(200);d.querySelector(".gticket").click();await z(1500);
const pick=async re=>{const t=[...d.querySelectorAll(".gagrid .gtile:not(.used)")].find(x=>re.test(x.getAttribute("aria-label")||x.textContent));if(t){t.click();await z(500)}};
const fam=async re=>{const b=[...d.querySelectorAll("#gigArena button")].find(x=>re.test(x.getAttribute("aria-label")||""));if(b){b.click();await z(500)}};
await fam(/^All/);await pick(/Wah/i);await pick(/TS-?808|Tube Screamer/);await pick(/Centaur/);await z(900);
