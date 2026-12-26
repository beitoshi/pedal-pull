const r=e=>e.getBoundingClientRect();const bad=[];
const kids=[...document.querySelectorAll("header .brand,header nav,header .stats > *")].filter(e=>e.offsetWidth&&getComputedStyle(e).position!=="fixed"&&!(e.tagName==="NAV"&&getComputedStyle(e).position==="fixed"));
kids.forEach((a,i)=>{if(a.id!=="gear"&&a.scrollWidth>a.clientWidth+1)bad.push((a.id||a.className||a.tagName)+" overflows "+a.scrollWidth+">"+a.clientWidth);kids.slice(i+1).forEach(b=>{const x=r(a),y=r(b);if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)bad.push("overlap "+(a.id||a.className)+"/"+(b.id||b.className))})});
return innerWidth+": page "+document.documentElement.scrollWidth+" "+(bad.join(", ")||"top bar fine")
