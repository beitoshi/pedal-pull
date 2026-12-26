const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];let n=0;const A=window.addEventListener,R=window.removeEventListener,L=new Set();
window.addEventListener=function(t,f,x){if(t==="deviceorientation")L.add(f);return A.call(this,t,f,x)};window.removeEventListener=function(t,f,x){if(t==="deviceorientation")L.delete(f);return R.call(this,t,f,x)};
const mm=window.matchMedia.bind(window);window.matchMedia=q=>/pointer: ?coarse/.test(q)?{matches:true,addEventListener(){}}:mm(q);
let asks=0;DeviceOrientationEvent.requestPermission=async()=>{asks++;return "granted"};
const v=d.querySelector("#tiltVal"),b=d.querySelector("#tiltSet"),say=(a,g)=>dispatchEvent(new DeviceOrientationEvent("deviceorientation",{alpha:0,beta:a,gamma:g}));
const st=()=>{const m={};for(const a of d.getAnimations()){const k=(a.animationName||a.transitionProperty||"js")+" "+a.playState;m[k]=(m[k]||0)+1}return JSON.stringify(m)};
if(v.textContent==="On")b.click();o.push("start "+v.textContent+" listeners "+L.size);
const c=d.querySelector("#grid [data-id=ts808]");c.scrollIntoView({block:"center"});c.click();await z(300);o.push("off, card open: listeners "+L.size+" asks "+asks);d.querySelector("#iClose").click();await z(900);
b.click();await z(100);o.push("switched "+v.textContent+", asks "+asks+", listeners "+L.size+", kept "+localStorage.getItem("pedalpull.tilt"));o.push("shelf "+st());
c.click();await z(1000);o.push("card open: listeners "+L.size);for(let i=0;i<30;i++){say(45,0);await z(16)}for(let i=0;i<50;i++){say(45,15);await z(16)}o.push("tilted 15: "+d.querySelector("#inspect .icard").style.transform);o.push("open "+st());
Object.defineProperty(d,"hidden",{value:true,configurable:true});d.dispatchEvent(new Event("visibilitychange"));o.push("page hidden: listeners "+L.size);Object.defineProperty(d,"hidden",{value:false,configurable:true});d.dispatchEvent(new Event("visibilitychange"));o.push("back: listeners "+L.size);
d.querySelector("#iClose").click();await z(900);o.push("closed: listeners "+L.size+" "+d.documentElement.className);
c.click();await z(300);location.hash="play";await z(900);o.push("left by tab: listeners "+L.size);location.hash="collection";await z(500);
b.click();o.push("switched "+v.textContent+", kept "+localStorage.getItem("pedalpull.tilt"));window.scrollTo(0,3000);await z(500);o.push("scrolled "+st());
return o.join("\n")
