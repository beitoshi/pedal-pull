const scheme=document.documentElement.dataset.theme==="dark"?"dark":"light";for(let i=0;i<30&&!document.querySelector("#grid .card");i++)await new Promise(r=>setTimeout(r,200));
  const get = id => document.querySelector(`#grid .cardbtn[data-id="${id}"] .card`).outerHTML.replace(/ hasdot/, '');
  const dark = scheme === 'dark';
  const cards = [get('ts-od855'), get('bm-ram'), get('ts808')];
  const css = `
  html,body{margin:0;height:640px;overflow:hidden}
  body{background:${dark ? '#17130f' : '#f4ecdf'};font-family:"Libre Franklin",system-ui,sans-serif}
  #bn{position:fixed;inset:0;width:1280px;height:640px;overflow:hidden;
    background:radial-gradient(circle,${dark ? 'rgba(255,240,220,.07)' : 'rgba(90,60,30,.12)'} 1.2px,transparent 1.6px) 0 0/22px 22px}
  .blob{position:absolute;border-radius:50%;background:${dark ? '#2a2018' : '#f3dcc0'}}
  .ic{position:absolute;left:80px;top:186px;width:120px;height:120px;border-radius:28px;box-shadow:0 6px 16px rgba(0,0,0,.18)}
  h1{position:absolute;left:232px;top:178px;margin:0;font:800 88px/1.2 "Libre Franklin",sans-serif;letter-spacing:-.02em;color:${dark ? '#f4ead8' : '#221a12'}}
  .t1{position:absolute;left:80px;top:358px;font:700 31px/1.2 "Libre Franklin";color:${dark ? '#f4ead8' : '#221a12'}}
  .t2{position:absolute;left:80px;top:404px;font:400 23px/1.3 "Libre Franklin";color:${dark ? '#bba892' : '#6d5b49'}}
  .pills{position:absolute;left:80px;top:478px;display:flex;gap:14px}
  .pills span{font:600 18px/1 "Libre Franklin";padding:13px 20px;border-radius:999px}
  .p1{background:${dark ? '#4a2417' : '#f8d6c3'};color:${dark ? '#ffc7ad' : '#8a2f12'}}
  .p2{background:${dark ? '#463715' : '#f1e1ae'};color:${dark ? '#f2d98a' : '#6e5208'}}
  .p3{background:${dark ? '#1f3b22' : '#d8e8d0'};color:${dark ? '#a9dba2' : '#245a22'}}
  .fan{position:absolute;left:0;top:0}
  .fan .card{position:absolute;width:244px;margin:0}
  .fan .cnt,.fan .sfam,.fan .wear{display:none!important}
  .fan .card:nth-child(1){left:760px;top:146px;rotate:-14deg}
  .fan .card:nth-child(2){left:968px;top:138px;rotate:11deg}
  .fan .card:nth-child(3){left:860px;top:112px;rotate:-1deg;z-index:2}
  .fan .card{box-shadow:0 18px 30px -12px rgba(30,15,5,.45)!important}
  .fan .card.t4{box-shadow:0 0 0 1px #6b4412,0 0 26px -2px rgba(233,190,90,.6),0 18px 30px -12px rgba(30,15,5,.5)!important}`;
  document.body.innerHTML = `<style>${css}</style><div id="bn">
    <div class="blob" style="right:-90px;top:-150px;width:400px;height:400px"></div>
    <div class="blob" style="left:-110px;bottom:-140px;width:260px;height:260px"></div>
    <div class="blob" style="right:60px;bottom:-230px;width:380px;height:380px;opacity:.8"></div>
    <img class="ic" src="assets/icon-512.png">
    <h1>Pedal Pull</h1>
    <div class="t1">Open the box. Learn the pedal.</div>
    <div class="t2">A gamified collector’s database for guitar pedals.</div>
    <div class="pills"><span class="p1">Box openings</span><span class="p2">Pedal lineage</span><span class="p3">Card battles</span></div>
    <div class="fan">${cards.join('')}</div></div>`;
  document.documentElement.style.background = 'none';
  await document.fonts.ready; await new Promise(r => setTimeout(r, 600));
