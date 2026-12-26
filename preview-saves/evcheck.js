const z=ms=>new Promise(r=>setTimeout(r,ms));const o=[];let errs=0;window.addEventListener("error",e=>{errs++;o.push("ERR "+e.message)});window.addEventListener("unhandledrejection",e=>{errs++;o.push("REJ "+e.reason)});
const c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
for(const h of ["packs","collection","families","picks","board","play","battle","gigs","crate","mystery","challenges"]){location.hash=h;await z(450);const M=document.querySelector("main");const t=M.innerText.replace(/\s+/g," ").trim();o.push(h+" ["+t.length+"] sideways "+(document.documentElement.scrollWidth-innerWidth)+" : "+t.slice(0,130))}
o.push("header "+document.querySelector("header").innerText.replace(/\s+/g," "),"owned "+Object.keys(c.S.owned).length+" packs "+c.S.packs+" picks "+Object.keys(c.S.picks).length+" errs "+errs);
return o.join("\n")
