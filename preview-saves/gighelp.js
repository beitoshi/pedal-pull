const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,q=s=>d.querySelector(s);for(let i=0;i<30&&!q(".gticket");i++)await z(150);q(".gticket").click();await z(500);
for(let i=0;i<2;i++){q("#gigArena .gtile:not(.used)")?.click();await z(300)}await z(400);q("#gHelp").click();await z(500);const A=q("#gigArena"),h=A.scrollHeight-A.clientHeight;if(h>1)return "scrolls "+h;
