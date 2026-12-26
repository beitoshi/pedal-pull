// the Settings row with a phone that asks first, whose first reading comes late; then the import keeps the answer
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];const c=await import(performance.getEntriesByType("resource").find(e=>/js\/core\.js/.test(e.name)).name);
const mm=window.matchMedia;window.matchMedia=q=>/coarse/.test(q)?{matches:true}:mm.call(window,q);let asked=0;DeviceOrientationEvent.requestPermission=async()=>{asked++;setTimeout(()=>setInterval(()=>dispatchEvent(new DeviceOrientationEvent("deviceorientation",{alpha:0,beta:45,gamma:0})),16),1800);return "granted"};
d.querySelector("#tiltSet").hidden=false;d.querySelector("#tiltSet").click();await z(2600);
o.push("asked "+asked+" row "+d.querySelector("#tiltVal").textContent+" saved "+c.S.tiltOk+" toast "+(d.querySelector("#toast,.toast")||{}).textContent);return o.join("\n")
