const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,q=s=>d.querySelector(s),o=[];
const nm=()=>{const a=d.activeElement;return a===d.body?"BODY":(a.id||a.className||a.getAttribute("href")||a.localName)+(Object.keys(a.dataset||{}).length?":"+Object.values(a.dataset)[0]:"")};
const key=(k,s)=>{const e=new KeyboardEvent("keydown",{key:k,shiftKey:!!s,bubbles:true,cancelable:true});(d.activeElement||d).dispatchEvent(e);return e.defaultPrevented};
const F="a[href],button,input,select,textarea,summary,[tabindex]";
const ends=el=>{const was=d.activeElement,a=[...el.querySelectorAll(F)].filter(x=>!x.disabled&&x.tabIndex>=0&&!x.closest("[inert]")&&x.getClientRects().length);a.at(-1).focus();key("Tab");const f=d.activeElement===a[0];a[0].focus();key("Tab",1);const l=d.activeElement===a.at(-1);was.focus();return a.length+(f&&l?" wraps":" LEAKS")};
const go=async(s,t=350)=>{const x=typeof s==="string"?q(s):s;if(!x)return o.push("no "+s);x.focus();x.click();await z(t)};
const wait=async s=>{for(let i=0;i<30&&!q(s);i++)await z(150)};
for(const [h,start,A] of [["mystery","#mpGo","#mpArena"],["crate","#cdGo","#cdArena"]]){
 location.hash="#play";await z(500);await go('.poster[href="#'+h+'"]',500);await wait(start);await go(start,500);
 o.push(h+" open: "+nm()+" "+ends(q(A)));
 if(h==="mystery"){await go("#mpClue");o.push(" clue: "+nm());
  for(let i=0;i<3;i++){for(let g=0;g<4&&!q("#mpNext");g++){await go("#mpArena .mpname:not([disabled])");if(g===0)o.push(" guess: "+nm()+" solved="+!!q("#mpNext"))}o.push(" solved: "+nm());await go("#mpNext",600);o.push(" next: "+nm())}
 }else{for(let i=0;i<10&&q("#cdArena .cdslot");i++){await go('#cdArena .cdslot[data-slot="1"]',800);if(i<2)o.push(" shelved: "+nm())}await z(1200)}
 o.push(" end: "+nm()+" "+ends(q(A)));const op=q(A+" [data-open]");await go(op,600);o.push(" page: open="+!!q("dialog[open]")+" "+(q("dialog[open]")?.contains(d.activeElement)));q("dialog[open]")?.close();await z(300);o.push(" page closed: "+(d.activeElement===op)+" "+nm()+" op in page "+op.isConnected);
 key("Escape");await z(600);o.push(" left: "+location.hash+" hidden="+q(A).hidden+" "+nm());
}
location.hash="#play";await z(400);await go('.poster[href="#gigs"]',600);await wait(".gticket");await go(".gticket",600);const A=q("#gigArena");o.push("gig open: "+nm()+" "+ends(A));
await go("#gHelp");o.push(" help: "+nm()+" "+ends(A));key("Escape");await z(300);o.push(" help closed: "+nm()+" open="+!!q("#gHelpBox"));
await go("#gigArena .gtile:not(.used)");o.push(" add: "+nm());await go("#gigArena [data-fam=all]");o.push(" all: "+nm());await go("#gigArena .gslot");o.push(" slot: "+nm());await go("#gClear");o.push(" clear: "+nm());await go("#gigArena .gtile:not(.used)");
await go("#gPlay",300);o.push(" playing: "+nm());await z(3500);o.push(" result: "+nm()+" "+ends(A));key("Escape");await z(300);o.push(" again: "+nm()+" result="+!!q(".gares"));
key("Escape");await z(500);o.push(" left: hidden="+A.hidden+" "+nm());
location.hash="#play";await z(400);return o.join("\n");
