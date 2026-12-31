// Shortcuts the scripted sessions use to get a player somewhere quickly: more boxes, every pedal, a day later. They work from outside, on the save the game exposes to its own files (js/core.js), so the game itself ships
// without any of them. Each one leaves the page the way the game would draw it.
module.exports = async (w, mod) => {
  const core = await mod("core.js"), shell = await mod("shell.js");
  const P = w.PP, S = () => core.S;
  const show = () => { core.save(); core.stats(); shell.renderView(); };
  return {
    boxes(n) { S().packs += n; show(); },
    // one copy of each missing pedal, with finished families already marked, so no bonus boxes are paid
    all() {
      const missing = P.pedals.filter(p => !S().owned[p.id]), now = w.Date.now();
      missing.forEach((p, i) => { S().owned[p.id] = { n: 1, foil: false, at: now - (missing.length - i) }; });
      for (const f of P.families) S().famDone[f.id] = 1;
      show();
    },
    // everything dated today becomes yesterday's
    day() {
      const back = d => { const x = core.parseYmd(d); x.setDate(x.getDate() - 1); return core.ymd(x); };
      const s = S();
      if (s.lastDaily) s.lastDaily = back(s.lastDaily);
      for (const x of [s.dq, s.dc, s.gig, s.cd, s.mp, s.sl, s.bb && s.bb.pd]) if (x && x.d) x.d = back(x.d);
      if (s.bb && s.bb.tour) for (const k of ["ld", "ed"]) if (s.bb.tour[k]) s.bb.tour[k] = back(s.bb.tour[k]);
      show();
    }
  };
};
