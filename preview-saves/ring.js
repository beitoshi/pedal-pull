const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,q=s=>d.querySelector(s);
location.hash="#packs";await z(500);q("#openBtn").click();for(let i=0;i<40&&q("#revealWrap").hidden;i++)await z(250);await z(2500);
const f=[...d.querySelectorAll(".stack .flip")].find(x=>x.tabIndex>=0&&!x.closest(".gone"))||q(".stack .flip");f.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",bubbles:true}));f.focus({focusVisible:true});await z(300)
