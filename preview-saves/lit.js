const {S,today}=await import(new URL("js/core.js",location.href).href);const wait=ms=>new Promise(r=>setTimeout(r,ms));
const t=today();location.hash="#challenges";await wait(200);
for(const k of ["dc","wc"])if(S[k]){S[k].c=new Proxy({}, {get:(o,p)=>typeof p==="string"?9:undefined});}
S.dc.c={open:9,quiz:9,read:9,gig:9,win:9,craft:9,rare:9,foil:9,crate:9,board:9,myst:9,dig:9,share:9,star:9,news:9,neu:9};
S.gig={...(S.gig||{}),d:t,best:[1,0,0]};S.cd={...(S.cd||{}),d:t,done:1};S.dq={...(S.dq||{}),d:t,n:3,ok:3};S.dry=19;S.packs=1;S.lastDaily=t;
location.hash="#packs";await wait(500);
