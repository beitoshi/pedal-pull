const z=ms=>new Promise(r=>setTimeout(r,ms));const g=document.querySelector("#grid");scrollTo(0,g.getBoundingClientRect().top+scrollY-(innerWidth>760?86:64));await z(1500);
