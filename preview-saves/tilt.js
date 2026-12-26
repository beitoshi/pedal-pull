// what a wrist tilt does to the shine: feeds the page made-up phone readings
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,o=[];
const say=(a,b,g)=>dispatchEvent(new DeviceOrientationEvent("deviceorientation",{alpha:a,beta:b,gamma:g}));
const c=[...d.querySelectorAll("#grid [data-id=ts808]")][0]||d.querySelector("#shelf [data-id=ts808]");c.scrollIntoView({block:"center"});await z(300);
const read=f=>{const cs=getComputedStyle(f);return "shine "+cs.getPropertyValue("--fx").trim()+" "+cs.getPropertyValue("--fy").trim()};
const hold=async(b,g,ms=500)=>{for(let t=0;t<ms;t+=16){say(0,b,g);await z(16)}};
const g=()=>d.querySelector("#grid .foil");
await hold(45,0,800);o.push("shelf at rest: "+read(g()));await hold(45,15);o.push("shelf tilted 15 right: "+read(g()));await hold(45,-15);o.push("shelf 15 left: "+read(g()));
await hold(20,0,600);o.push("held flatter (20): "+read(g()));await hold(80,0,600);o.push("held upright (80): "+read(g()));
c.click();await z(700);const I=d.querySelector("#inspect .icard"),ic=()=>{const cs=getComputedStyle(I);return read(I.querySelector(".foil")||I)+" card turned "+cs.getPropertyValue("--ry").trim()+" / "+cs.getPropertyValue("--rx").trim()};
await hold(45,0,1500);o.push("card view at rest: "+ic());await hold(45,15,700);o.push("card view 15 right: "+ic());await hold(45,-15,700);o.push("card view 15 left: "+ic());await hold(60,0,700);o.push("card view 15 back: "+ic());
if(window.__shot){}return o.join("\n")
