const {S,P}=await import(new URL("js/core.js",location.href).href);
const own=P.pedals.filter(p=>S.owned[p.id]).map(p=>p.id);let seed=5;const rnd=n=>(seed=(seed*16807)%2147483647)%n;const wait=ms=>new Promise(r=>setTimeout(r,ms));
let checked=0,cut=0,half=0,small=0;const ex=[];
const test=()=>{const b=document.querySelector(".pbib");if(!b)return;checked++;const box=b.getBoundingClientRect();const it=document.createTreeWalker(b,4);let clipped=false,bad=null,vis=0;
 while(it.nextNode()){if(!it.currentNode.data.trim())continue;const r=document.createRange();r.selectNodeContents(it.currentNode);for(const q of r.getClientRects()){if(q.top>=box.bottom-1.5){clipped=true;continue}if(q.bottom>box.bottom+1.5)bad=it.currentNode.data.slice(0,30)+" "+(q.bottom-box.bottom).toFixed(1);else vis++}}
 if(clipped||bad)cut++;if(bad){half++;ex.push(bad)}if(!vis)small++;const more=document.querySelector("#pbMore");if((clipped||bad)&&more.hidden)ex.push("no Read full note")};
for(let k=0;k<24;k++){const n=2+rnd(4);const ids=[];while(ids.length<n){const x=own[rnd(own.length)];if(!ids.includes(x))ids.push(x)}
 if(Array.isArray(S.board))S.board=ids;else S.board.ids=ids;location.hash="#play";await wait(60);location.hash="#board";await wait(90);test();
 const m=document.querySelectorAll(".pblink,[data-link],.pbcab").length;for(let i=0;i<m;i++){const c=document.querySelectorAll(".pblink,[data-link],.pbcab")[i];if(!c)break;c.click();await wait(40);test()}}
return innerWidth+"x"+innerHeight+": "+checked+" notes, "+cut+" cut short, "+half+" half erased, "+small+" empty "+ex.slice(0,4).join(" / ");
