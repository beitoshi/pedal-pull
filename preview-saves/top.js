const set=(q,v)=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))};
set("#ff","ph");set("#fo","own");await new Promise(r=>setTimeout(r,1500));
document.querySelector("#grid").scrollIntoView({block:"start"});scrollBy(0,-90);await new Promise(r=>setTimeout(r,500));
const f=document.querySelector("#grid .foil");document.getAnimations().forEach(a=>{if(/foilsweep/.test(a.animationName)){a.pause();a.currentTime=2300}});

