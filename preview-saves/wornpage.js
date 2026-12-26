const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document;await z(300);
[...d.querySelectorAll("main button")].find(b=>/^Ibanez TS-808 Tube Screamer/.test(b.getAttribute("aria-label")||"")&&b.closest(".grid,#grid,.cards")||/^Ibanez TS-808 Tube Screamer/.test(b.getAttribute("aria-label")||"")).click();await z(900);
const r=[...d.querySelectorAll("#inspect button")].find(b=>/Read the story/.test(b.textContent));if(r){r.click();await z(900)}
const s=[...d.querySelectorAll("dialog[open]")].pop();return "page: "+(s?s.innerText.replace(/\s+/g," ").slice(0,500):"none")
