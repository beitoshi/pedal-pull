document.querySelector("#tiltSet").hidden=false;[...document.querySelectorAll("button")].find(b=>/Settings/.test(b.getAttribute("aria-label")||"")).click();await new Promise(r=>setTimeout(r,700));
