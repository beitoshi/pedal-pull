// frame times with and without phone readings, the page made to behave as on a phone (hover:none, coarse)
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];
for(const s of d.styleSheets){const walk=rs=>{for(const r of rs){if(r.media&&/hover: ?none|pointer: ?coarse/.test(r.media.mediaText))r.media.mediaText=r.media.mediaText.replace(/\((any-)?hover: ?none\)|\((any-)?pointer: ?coarse\)/g,"(min-width:1px)");else if(r.media&&/hover: ?hover|pointer: ?fine/.test(r.media.mediaText))r.media.mediaText="not all";if(r.cssRules&&!(r instanceof CSSStyleRule))walk(r.cssRules)}};try{walk(s.cssRules)}catch(e){o.push("css "+e.message)}}
const mm=window.matchMedia.bind(window);window.matchMedia=q=>/pointer: ?coarse/.test(q)?{matches:true,addEventListener(){}}:mm(q);{const v=d.querySelector("#tiltVal");if(v&&v.textContent==="Off"){d.querySelector("#tiltSet").click();await z(200);o.push("row says "+v.textContent)}}
await z(500);
let feed=false,t0=0;const say=()=>{const t=(performance.now()-t0)/1000;dispatchEvent(new DeviceOrientationEvent("deviceorientation",{alpha:0,beta:45+12*Math.sin(t*2.1),gamma:15*Math.sin(t*3)}))};
const iv=setInterval(()=>feed&&say(),16);
const run=async(name,ms=3500,move)=>{t0=performance.now();const a=[];let last=0,on=true,wr=0;const mo=new MutationObserver(m=>wr+=m.length);mo.observe(d,{subtree:true,attributes:true,attributeFilter:["style"]});
 await new Promise(r=>{const f=n=>{if(last)a.push(n-last);last=n;if(move)move(n-t0);if(n-t0>ms)r();else requestAnimationFrame(f)};requestAnimationFrame(f)});mo.disconnect();
 a.sort((x,y)=>x-y);const s=a.reduce((x,y)=>x+y,0);o.push(name+": "+(1000*a.length/s).toFixed(1)+" fps, slowest 5% "+a[Math.floor(a.length*.95)].toFixed(0)+" ms, worst "+a[a.length-1].toFixed(0)+" ms, style writes/s "+Math.round(wr/ms*1000))};
const up=()=>scrollBy(0,6);
o.push("foil cards on the page "+d.querySelectorAll(".foil").length+", moving layers "+d.getAnimations().length);
await run("shelf, phone still");scrollTo(0,300);await run("shelf, scrolling",3500,up);scrollTo(0,0);
feed=true;await z(400);o.push("tilt class "+d.documentElement.classList.contains("tilt"));
await run("shelf, tilting");scrollTo(0,300);await run("shelf, tilting and scrolling",3500,up);
feed=false;scrollTo(0,0);const c=d.querySelector("#grid [data-id=ts808]");c.scrollIntoView({block:"center"});c.click();await z(1200);
await run("open card, still");feed=true;await run("open card, tilting");feed=false;clearInterval(iv);
if(performance.memory)o.push("js memory "+(performance.memory.usedJSHeapSize/1e6).toFixed(0)+" MB");
return o.join("\n")
