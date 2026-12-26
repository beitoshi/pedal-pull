const w=window,d=document;const els=[...d.querySelectorAll("body *")].filter(e=>e.getClientRects().length);
const snap=()=>els.map(e=>[null,"::before","::after"].map(p=>{const c=w.getComputedStyle(e,p);let s="";for(const k of c)s+=k+":"+c.getPropertyValue(k)+"\n";return s}));
const a=snap();const ls=[...d.querySelectorAll("link[href*='css/5-'],link[href*='css/6-']")];ls.forEach(l=>l.disabled=true);await new Promise(r=>setTimeout(r,300));const b=snap();ls.forEach(l=>l.disabled=false);
const out=[];els.forEach((e,i)=>a[i].forEach((s,j)=>{if(s!==b[i][j]){const x=s.split("\n"),y=b[i][j].split("\n");const df=x.filter((l,k)=>l!==y[k]).slice(0,4);out.push((e.id||e.className||e.tagName)+["","::b","::a"][j]+" "+df.join(","))}}));
return ls.length+" sheets, "+els.length+" elements, "+out.length+" differ\n"+out.slice(0,40).join("\n")
