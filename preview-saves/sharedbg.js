const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,q=s=>d.querySelector(s),o=[];
const tb=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,...a){try{return tb.call(this,b=>{o.push("blob "+(b&&b.size));cb(b)},...a)}catch(e){o.push("toBlob "+e.message);throw e}};
const cu=URL.createObjectURL;URL.createObjectURL=function(b){try{return cu.call(URL,b)}catch(e){o.push("url "+e.message);throw e}};
const I=window.Image;window.Image=function(){const i=new I();i.addEventListener("error",()=>o.push("img error "+i.src.slice(0,90)));return i};
const di=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){try{return di.apply(this,a)}catch(e){o.push("draw "+e.message);throw e}};
location.hash="#collection";await z(900);
let c=[...d.querySelectorAll("#grid .cardbtn")].find(x=>!x.disabled&&x.getClientRects().length);c.click();await z(900);q("#iShare").click();await z(3000);
o.push("open "+!q("#share").hidden+" img "+(q("#shImg").src||"").slice(0,30)+" toast "+(q("#toast")||{}).textContent);return o.join("\n")
