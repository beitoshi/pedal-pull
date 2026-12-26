const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,q=s=>d.querySelector(s),o=[];
const nm=()=>{const a=d.activeElement;return a===d.body?"BODY":(a.id||a.className||a.localName)+(a.dataset?.id?":"+a.dataset.id:"")};
const key=(k,s)=>{const e=new KeyboardEvent("keydown",{key:k,shiftKey:!!s,bubbles:true,cancelable:true});(d.activeElement||d).dispatchEvent(e);return e.defaultPrevented};
const F="a[href],button,input,select,textarea,summary,[tabindex]";
const ends=el=>{const a=[...el.querySelectorAll(F)].filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length&&getComputedStyle(x).visibility!=="hidden");if(!a.length)return "NONE hidden="+el.hidden+" toast "+(d.querySelector("#toast")||{}).textContent;a.at(-1).focus();key("Tab");const f=d.activeElement===a[0];a[0].focus();key("Tab",1);const l=d.activeElement===a.at(-1);return a.length+(f&&l?" wraps":" LEAKS")};
location.hash="#collection";await z(900);
let c=[...d.querySelectorAll("#grid .cardbtn")].find(x=>!x.disabled&&x.getClientRects().length);c.focus();c.click();await z(900);o.push("card open: "+nm()+" "+ends(q("#inspect")));
q("#iShare").focus();q("#iShare").click();await z(60);o.push("share at once: "+nm()+" "+ends(q("#share")));await z(2500);o.push("share: "+nm()+" "+ends(q("#share")));key("Escape");await z(400);o.push("share closed: "+q("#share").hidden+" "+nm()+" inspect open "+!q("#inspect").hidden);
key("Escape");await z(1200);o.push("card closed: "+q("#inspect").hidden+" same card "+(d.activeElement===c)+" "+nm());
c.click();await z(900);q("#iRead").click();await z(700);const ent=d.querySelector("dialog[open]");o.push("story: "+!!ent);ent.close();await z(500);o.push("story closed: "+(d.activeElement===c)+" "+nm());
location.hash="#packs";await z(700);q("#boxbtn").focus();q("#openBtn").click();for(let i=0;i<40&&q("#revealWrap").hidden;i++)await z(250);await z(2500);o.push("reveal: "+nm()+" "+ends(q("#revealWrap")));key("Escape");for(let i=0;i<40&&!q("#revealWrap").classList.contains("summary");i++)await z(250);await z(1500);o.push("esc: summary "+q("#revealWrap").classList.contains("summary")+" "+nm()+" "+ends(q("#revealWrap")));
if(!q("#famDone").hidden){o.push("fam: "+nm()+" "+ends(q("#famDone")));key("Escape");await z(600);o.push("fam closed "+nm())}
key("Escape");await z(900);o.push("reveal closed: "+q("#revealWrap").hidden+" "+nm());return o.join("\n")
