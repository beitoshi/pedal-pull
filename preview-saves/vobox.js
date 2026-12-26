const d=document,w=window,out=[],wt=ms=>new Promise(r=>setTimeout(r,ms)),$q=s=>d.querySelector(s);
const line=$q("#rSay"),t0=Date.now();new w.MutationObserver(()=>{if(line.textContent)out.push(((Date.now()-t0)/1000).toFixed(1)+"s "+line.textContent)}).observe(line,{childList:true});
await wt(2500);if($q("#welcome").open){$q("#wGo").click();await wt(1500)}
if($q("#revealWrap").hidden){$q("#boxbtn").click()}
for(let i=0;i<30&&$q("#revealWrap").hidden;i++)await wt(200);await wt(1500);
// what iPhone's VoiceOver does on a double tap (WebKit's AccessibilityObject::press): pointer and touch events in the middle, then a click unless the touch was kept
const dt=el=>{const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,tg=d.elementFromPoint(x,y)||el;
const P=t=>tg.dispatchEvent(new w.PointerEvent(t,{bubbles:true,cancelable:true,pointerId:77,pointerType:"touch",clientX:x,clientY:y,width:0,height:0,isPrimary:true}));
const Q=(t,l)=>{const e=new w.Event(t,{bubbles:true,cancelable:true});Object.defineProperty(e,"touches",{value:l});tg.dispatchEvent(e);return e.defaultPrevented};
P("pointerdown");const a=Q("touchstart",[{clientX:x,clientY:y}]);P("pointerup");const b2=Q("touchend",[]);if(!a&&!b2){el.click();return "pressed"}return "kept"};
out.push("ring "+w.getComputedStyle($q(".slot.cur .flip .face")).outlineStyle);
for(let i=0;i<10;i++){const a=d.activeElement,l=a.getAttribute("aria-label");const s=dt(a);out.push(l+" ["+a.getAttribute("role")+"] "+s);await wt(i%2?1700:2600);if(self.__stop&&i===2)return out.join("\n")}
await wt(2500);const a=d.activeElement;out.push("end on "+a.id+" ("+a.textContent.trim()+"), summary "+$q("#revealWrap").classList.contains("summary"));
return out.join("\n")
