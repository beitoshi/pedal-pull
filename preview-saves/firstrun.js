const z=ms=>new Promise(r=>setTimeout(r,ms)),t0=performance.now(),L=[],q=s=>document.querySelector(s),T=n=>L.push(n+" "+((performance.now()-t0)/1000).toFixed(1));
const w=async f=>{for(let i=0;i<200;i++){const v=f();if(v)return v;await z(100)}throw Error("stuck after "+L.join("; "))};
let taps=0;const tap=e=>{taps++;e.click()};
tap(await w(()=>q("#welcome[open] .btn")));T("welcome closed");await z(600);
if(q("#revealWrap").hidden)tap(q("#openBtn"));
await w(()=>!q("#revealWrap").hidden);await z(1500);
await w(()=>q("#revealWrap").classList.contains("summary")||(()=>{const b=q("#reveal .slot.cur"),n=performance.now();if(b&&n-(window._l||0)>900){window._l=n;tap(b)}return false})());T("5 cards out");await z(3000);
const d=[...document.querySelectorAll("#revealWrap .btn")].filter(b=>b.offsetWidth).map(b=>b.textContent);L.push("["+d+"]");
const c=[...document.querySelectorAll("#revealWrap .btn")].find(b=>/done|close|collection/i.test(b.textContent)&&b.offsetWidth);tap(c);await z(900);
tap(q('nav a[href="#board"]'));await w(()=>q("#board .pbtile"));await z(400);tap(q("#board .pbtile:not(.used)"));await z(500);
for(let i=0;i<8&&!q("#board .pbtile:not(.used)");i++){tap(document.querySelectorAll("#board .fkey")[i]);await z(300)}tap(q("#board .pbtile:not(.used)"));await w(()=>q(".pbib"));T("cable note: "+q(".pbib").textContent.slice(0,60));await z(500);
tap(q('nav a[href="#play"]'));await z(500);tap(await w(()=>q('#playHub a[href="#battle"]')));tap(await w(()=>q(".bbband")));T("battle");await z(1500);
const intro=q("#bbIntro,#bbGuideX");if(intro){L.push("guide: "+intro.textContent);tap(intro)}
tap(await w(()=>q("#bbStart")));await w(()=>{const p=q("#bbPass");return p&&!p.disabled});tap(q(".bbh1"));await z(300);tap(q("#bbArena .bbrow.target"));T("first card played");
return taps+" taps: "+L.join("; ")
