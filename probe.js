// test copies only: counts taps on the family buttons, and how often the phone closed the page by itself
(()=>{const K="probe."+(location.pathname.includes("/old/")?"old":"new"),g=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return{}}},s=o=>{try{localStorage.setItem(K,JSON.stringify(Object.assign(g(),o)))}catch(e){}};
const p=g();s({crash:(p.crash||0)+(p.open?1:0),open:1,taps:p.taps||0});
addEventListener("pagehide",()=>s({open:0}));addEventListener("pageshow",()=>s({open:1}));
addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#sets .plate"))s({taps:(g().taps||0)+1})},true)})();
