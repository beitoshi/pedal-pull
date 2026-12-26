const d=document,cv=d.createElement("canvas").getContext("2d",{willReadFrequently:true});
await new Promise(r=>setTimeout(r,900));
const cache={};const rgba=c=>{if(cache[c])return cache[c];cv.canvas.width=cv.canvas.height=1;cv.clearRect(0,0,1,1);cv.fillStyle="rgba(0,0,0,0)";cv.fillStyle=c;cv.fillRect(0,0,1,1);const p=cv.getImageData(0,0,1,1).data;return cache[c]=[p[0],p[1],p[2],p[3]/255]};
const over=(a,b)=>{const k=a[3];return [0,1,2].map(i=>a[i]*k+b[i]*(1-k)).concat(1)};
const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const stops=s=>[...s.matchAll(/rgba?\([^)]*\)|#[0-9a-f]{3,8}|color\([^)]*\)|oklab\([^)]*\)/gi)].map(m=>rgba(m[0]));
const split=t=>{const o=[];let k=0,c="";for(const ch of t){if(ch==="(")k++;if(ch===")")k--;if(ch===","&&!k){o.push(c.trim());c=""}else c+=ch}if(c.trim())o.push(c.trim());return o};
const thin=set=>{set=set.sort((a,b)=>L(a)-L(b));return set.length>4?[set[0],set[set.length>>1],set.at(-1)]:set};
const paint=(set,s)=>{const c=rgba(s.backgroundColor);if(c[3])set=set.map(b=>over(c,b));if(s.backgroundImage!=="none")for(const l of split(s.backgroundImage).reverse()){if(/^url|repeating|radial/.test(l))continue;const g=stops(l);if(!g.length)continue;const n=[];for(const b of set)for(const x of g)n.push(over(x,b));set=thin(n)}return set};
const bases=el=>{const ch=[];for(let e=el;e&&e.nodeType===1;e=e.parentElement)ch.push(e);let set=[[128,128,128,1]];
 for(const e of ch.reverse()){const s=getComputedStyle(e);set=paint(set,s);for(const ps of ["::before","::after"]){const p=getComputedStyle(e,ps);if(p.content==="none"||p.content==="normal"||p.position!=="absolute"||p.display==="none"||+p.opacity<.9)continue;if(parseFloat(p.width)<e.clientWidth*.9||parseFloat(p.height)<e.clientHeight*.9)continue;if(p.mixBlendMode!=="normal"||(p.maskImage&&p.maskImage!=="none"))continue;set=paint(set,p)}}return set};
const seen={},w=d.createTreeWalker(d.body,NodeFilter.SHOW_TEXT);let n;
while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t)continue;const el=n.parentElement;if(!el||el.closest("svg,script,style,[hidden]"))continue;if(!el.checkVisibility||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;const r=el.getBoundingClientRect();if(!r.width||r.width<3)continue;
 const top=d.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)));
 const s=getComputedStyle(el),fs=parseFloat(s.fontSize),big=fs>=24||(fs>=18.66&&+s.fontWeight>=700);let op=1;for(let e=el;e;e=e.parentElement)op*=+getComputedStyle(e).opacity;
 const bs=bases(el);let worst=99;for(const b of bs){let c=rgba(s.color).slice();c[3]*=op;worst=Math.min(worst,cr(over(c,b),b))}
 const need=big?3:4.5;if(worst<need&&!el.closest(".boxbtn,.seasons,.pbboard,.gboard,.bbmarq,.cdstencil,nav .seg,.art>.cnt")&&!(op<1&&el.closest(".bbrow"))){const path=(el.closest("[id]")?.id||"")+" "+(el.parentElement?.className||el.parentElement?.localName||"")+">"+(el.className||el.localName);if(!seen[path]||seen[path].w>worst)seen[path]={w:worst,fs,t:t.slice(0,18),op}}}
return Object.entries(seen).map(([k,v])=>v.w.toFixed(1)+" "+v.fs+"px "+(v.op<1?"op"+v.op.toFixed(2)+" ":"")+k.slice(0,60)+" «"+v.t+"»").join("\n")||"ok"
