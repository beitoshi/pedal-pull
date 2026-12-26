const z=ms=>new Promise(r=>setTimeout(r,ms)),d=document,run=await(await fetch("preview-saves/con.js")).text(),o=[];const A=async n=>{const v=await window.eval("(async()=>{"+run+"})()");o.push("["+n+"] "+v)};
const $=s=>d.querySelector(s);
$("#gear").click();await A("settings");$("#settings").close();
location.hash="#collection";await z(900);const c=[...d.querySelectorAll("#grid .cardbtn")].find(x=>x.querySelector(".t4:not(.miss)"))||$("#grid .cardbtn");c.click();await z(900);await A("card");$("#iRead").click();await A("story");$("dialog[open]").close();
const m=[...d.querySelectorAll("#grid .cardbtn")].find(x=>x.querySelector(".miss"));if(m){m.click();await z(900);await A("missing")}d.querySelector("dialog[open]")?.close();
location.hash="#board";await z(1000);[...d.querySelectorAll("#pbFit button")].filter(x=>/cable|link|pbl/.test(x.className)).slice(0,1).forEach(x=>x.click());await A("board note");
location.hash="#packs";await z(700);$("#openBtn").click();for(let i=0;i<40&&$("#revealWrap").hidden;i++)await z(250);await z(2000);await A("reveal");$("#revealAll").click();await z(4500);await A("summary");return o.join("\n")
