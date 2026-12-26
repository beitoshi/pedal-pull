// open the card and hold it at a set turn, to compare how it looks
const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document;const id=(window.__id||"ts808");const c=d.querySelector("#grid [data-id="+id+"]");c.scrollIntoView({block:"center"});const now=performance.now.bind(performance);
c.click();await z(900);const st=d.querySelector("#inspect .istage"),r=st.getBoundingClientRect(),ev=(t,x,y)=>st.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x,clientY:y,bubbles:true,button:0}));
st.setPointerCapture=()=>{};ev("pointerdown",r.left+r.width/2,r.top+r.height/2);ev("pointermove",r.left+r.width*.72,r.top+r.height*.4);await z(1200);
