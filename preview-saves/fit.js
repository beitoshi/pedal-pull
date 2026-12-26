const d=document,W=innerWidth,H=innerHeight,o=[];await new Promise(r=>setTimeout(r,700));
if(d.documentElement.scrollWidth>W+1)o.push("PAGE WIDE "+d.documentElement.scrollWidth);
const vis=e=>e.checkVisibility&&e.checkVisibility({opacityProperty:true,visibilityProperty:true});
const nm=e=>(e.id?"#"+e.id:"."+(e.className.baseVal??e.className).toString().split(" ").slice(0,2).join("."));
const S=new Set();for(const e of d.body.querySelectorAll("*")){if(e.closest("svg,[hidden],script,style,.vh,#seasonNote,#packTitle"))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height||!vis(e))continue;const s=getComputedStyle(e);
 if(r.right>W+2&&r.left<W&&s.position!=="fixed"&&!e.closest(".boxbtn,.boxstage,.pickCase,.stack"))S.add("wide "+nm(e));
 const own=[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim());
 if(own&&e.scrollWidth>e.clientWidth+2&&s.overflow!=="visible"&&s.textOverflow!=="ellipsis")S.add("cutx "+nm(e)+" "+e.textContent.trim().slice(0,16));
 if(own&&e.scrollHeight>e.clientHeight+3&&/hidden|clip/.test(s.overflowY)&&s.webkitLineClamp==="none")S.add("cuty "+nm(e)+" "+e.scrollHeight+">"+e.clientHeight+" "+e.textContent.trim().slice(0,16));
 if(e.matches("button,a[href]:not(.gback)")&&r.height<24&&!e.closest("p,li,footer,small"))S.add("small "+nm(e)+" "+Math.round(r.width)+"x"+Math.round(r.height))}
o.push(...[...S].slice(0,9));return W+"x"+H+" "+location.hash+" "+(d.documentElement.scrollHeight>H+1?"scroll"+(d.documentElement.scrollHeight-H)+" ":"")+(o.join("; ")||"ok")
