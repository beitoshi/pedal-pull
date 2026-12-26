const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document;const c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
// the puzzle of December 25, the same one as in the picture before
for(let i=0;i<30&&!d.querySelector("#mpGo");i++)await z(200);d.querySelector("#mpGo").click();await z(500);const R=c.S.mp.run;R.ids[0]="rv-bluesky";R.opts[0]=["rv-rv3","rv-rv2","rv-hg","rv-bluesky"];await z(700);
for(let i=0;i<4;i++){d.querySelector("#mpClue").click();await z(1200)}document.activeElement.blur();await z(900);
