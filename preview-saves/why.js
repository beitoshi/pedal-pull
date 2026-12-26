const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];
for(const s of d.styleSheets){const walk=rs=>{for(const r of rs){if(r.media&&/hover: ?none/.test(r.media.mediaText))r.media.mediaText=r.media.mediaText.replace(/\((any-)?hover: ?none\)/g,"(min-width:1px)");if(r.cssRules&&!(r instanceof CSSStyleRule))walk(r.cssRules)}};try{walk(s.cssRules)}catch(e){}}
const c=d.querySelector("#grid [data-id=ts808]");c.scrollIntoView({block:"center"});await z(300);c.click();await z(1500);
const st=d.createElement("style");d.head.append(st);
const run=async(n,css)=>{st.textContent=css;await z(350);let k=0,t0=performance.now();await new Promise(r=>{const f=t=>{k++;t-t0>2600?r():requestAnimationFrame(f)};requestAnimationFrame(f)});o.push(n+": "+(k/(performance.now()-t0)*1000).toFixed(0)+" fps")};
await run("as built","");
await run("shelf sweeps paused","main .shine::after{animation-play-state:paused!important}");
await run("shelf sweeps off","main .shine::after{animation:none!important}");
await run("page behind hidden","main{visibility:hidden!important}");
await run("no light layer","#inspect .iglare{display:none}");
await run("no rainbow","#inspect .shine{display:none}");
await run("neither","#inspect .shine,#inspect .iglare{display:none}");
await run("hint still","#inspect #iHint.tip{animation:none!important}");
await run("no shadow","#inspect .icard,#inspect .icard .card{box-shadow:none!important}");
await run("no art blends","#inspect .card *,#inspect .card *::after,#inspect .card *::before{mix-blend-mode:normal!important}");
await run("as built again","");
return o.join("\n")
