const {SFX}=await import(new URL("./js/sound.js",location.href).href);const {S}=await import(new URL("./js/core.js",location.href).href);
for(let i=0;i<40&&!SFX.rec.chord;i++)await new Promise(r=>setTimeout(r,250));
const o=[];const b=SFX.rec.chord;let p=0;if(b)for(const x of b.getChannelData(0))p=Math.max(p,Math.abs(x));
let on=0;for(let i=0;b&&i<b.length;i++)if(Math.abs(b.getChannelData(0)[i])>.05){on=i/b.sampleRate;break}
o.push("chord "+(b?b.duration.toFixed(2)+"s peak "+p.toFixed(2)+" starts "+on.toFixed(3)+"s":"MISSING"));
const n=[];const P=AudioBufferSourceNode.prototype.start;let c=0;const W=location;AudioBufferSourceNode.prototype.start=function(){c++;return P.apply(this,arguments)};
S.mute=true;SFX.stars(3);o.push("muted plays "+c);S.mute=false;c=0;SFX.stars(3);o.push("sound on plays "+c);AudioBufferSourceNode.prototype.start=P;return o.join(" | ")
