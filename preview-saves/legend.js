const z=ms=>new Promise(r=>setTimeout(r,ms));const c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
const id=Object.keys(c.S.owned).find(i=>c.byId[i].t===4);document.querySelector('#grid [data-id="'+id+'"]').click();await z(900);return document.querySelector("#iHint").className
