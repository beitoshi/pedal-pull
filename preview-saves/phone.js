for(const s of document.styleSheets){let R;try{R=s.cssRules}catch(e){continue}for(const r of R)if(r.media&&/hover:\s*none/.test(r.media.mediaText))r.media.mediaText="(min-width:1px)"}
