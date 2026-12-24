/* Pedal Pull: TESTER ONLY. Delete this file, its line in main.js and the #tester panel in index.html before launch.
   The buttons show only with ?debug=1 in the address. */
import {
  $,
  byId,
  flush,
  fresh,
  P,
  parseYmd,
  PITY,
  S,
  save,
  saveDoc,
  setState,
  stats,
  toast,
  today,
  writeTimer,
  ymd
} from "./core.js";
import { SFX } from "./sound.js";
import {
  dailyWaiting,
  famQueue,
  forgetNextBox,
  renderPacks,
  resetBoxForTester,
  setTestAllFoil,
  setTestEveryTier
} from "./box.js";
import { clearQuiz, dayChal, rotById, weekChal } from "./challenges.js";
import { earnPick, PICKS, pickSay, renderPicks } from "./picks.js";
import { openEntry } from "./pedal-page.js";
import { maybeWelcome, renderView } from "./shell.js";

/* ---------- TESTER ONLY: remove this block and the #tester panel in index.html before launch ---------- */
$("#testBoxes").addEventListener("click", () => {
  S.packs += 5;
  save();
  SFX.click();
  toast("5 test boxes added.");
  renderPacks();
});
// Start over: wipes this player's progress (here and in the account save). Needs a second tap within 4s.
$("#testReset").addEventListener("click", e => {
  const b = e.currentTarget;
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = "Tap again to wipe your collection";
    clearTimeout(b._t);
    b._t = setTimeout(() => {
      b.classList.remove("armed");
      b.textContent = "Start over as a new player";
    }, 4000);
    return;
  }
  clearTimeout(b._t);
  b.classList.remove("armed");
  b.textContent = "Start over as a new player";
  setState(fresh());
  window.resetGigs && window.resetGigs();
  window.resetBattle && window.resetBattle();
  window.resetBoard && window.resetBoard();
  resetBoxForTester();
  famQueue.length = 0;
  clearQuiz(true);
  save();
  if (saveDoc) {
    clearTimeout(writeTimer);
    flush();
  }
  toast("Progress wiped. You're a new player.");
  if (location.hash && location.hash !== "#packs") location.hash = "#packs";
  else renderView();
  scrollTo({ top: 0 });
  setTimeout(maybeWelcome, 300);
});
// Add every pedal: puts one copy of each missing pedal in the collection, to look at every card and pedal page.
// Pedals already owned keep their copies. Finished families are marked done quietly (no bonus boxes, no
// celebration),
// the pity meter is left alone, and a pinned wishlist pedal is cleared as if it had been pulled. Needs a second tap
// within 4s.
$("#testAll").addEventListener("click", e => {
  const b = e.currentTarget,
    label = "Add every pedal";
  const missing = P.pedals.filter(p => !S.owned[p.id]);
  if (!missing.length) {
    toast("You already have every pedal.");
    return;
  }
  if (!b.classList.contains("armed")) {
    b.classList.add("armed");
    b.textContent = `Tap again to add ${missing.length} pedals`;
    clearTimeout(b._t);
    b._t = setTimeout(() => {
      b.classList.remove("armed");
      b.textContent = label;
    }, 4000);
    return;
  }
  clearTimeout(b._t);
  b.classList.remove("armed");
  b.textContent = label;
  const now = Date.now();
  missing.forEach((p, i) => {
    S.owned[p.id] = { n: 1, foil: false, at: now - (missing.length - i) };
  });
  for (const f of P.families) if (P.pedals.filter(p => p.f === f.id).every(p => S.owned[p.id])) S.famDone[f.id] = 1;
  if (S.wish && S.owned[S.wish]) S.wish = "";
  forgetNextBox();
  clearQuiz();
  save();
  stats();
  SFX.click();
  toast(`${missing.length} pedals added. Start over to go back to a new player.`);
  renderView();
});
$("#testParts").addEventListener("click", () => {
  S.parts += 1000;
  save();
  stats();
  SFX.click();
  toast(`1,000 parts added. You have ${S.parts.toLocaleString()}.`);
  renderView();
});
// Foils, all but one per family: owns every pedal, makes all foil except one common in each unfinished foil family,
// so one foil pull or one Make it foil finishes that family. Families already done in foil stay done. No boxes are
// paid out here.
$("#testFoilSets").addEventListener("click", () => {
  const now = Date.now();
  S.foilDone = S.foilDone || {};
  P.pedals.forEach((p, i) => {
    if (!S.owned[p.id]) S.owned[p.id] = { n: 1, foil: false, at: now - i };
  });
  for (const f of P.families) {
    if (P.pedals.filter(p => p.f === f.id).every(p => S.owned[p.id])) S.famDone[f.id] = 1;
    if (S.foilDone[f.id]) continue;
    const all = P.pedals.filter(p => p.f === f.id),
      left = all.filter(p => p.t === 0).pop() || all[all.length - 1];
    all.forEach(p => {
      S.owned[p.id].foil = p.id !== left.id;
    });
  }
  if (S.wish && S.owned[S.wish]) S.wish = "";
  forgetNextBox();
  clearQuiz();
  save();
  stats();
  SFX.click();
  toast("Every foil set is one card short. Make the last one foil from its pedal page, or pull it in foil.");
  renderView();
});
$("#testRarity").addEventListener("click", () => {
  if (S.packs < 1) {
    S.packs += 1;
  }
  setTestEveryTier(true);
  forgetNextBox();
  save();
  SFX.click();
  renderPacks();
  toast("Your next box holds one pedal of every rarity.");
});
$("#testFoil").addEventListener("click", () => {
  if (S.packs < 1) {
    S.packs += 1;
  }
  setTestAllFoil(true);
  forgetNextBox();
  save();
  SFX.click();
  renderPacks();
  toast("Every card in your next box is foil.");
});
// Skip a day: moves the last daily claim and today's quiz back a day, to try saved boxes and new questions.
$("#testDay").addEventListener("click", () => {
  const back = d => {
    const x = parseYmd(d);
    x.setDate(x.getDate() - 1);
    return ymd(x);
  };
  if (S.lastDaily) S.lastDaily = back(S.lastDaily);
  if (S.dq) S.dq.d = back(S.dq.d);
  if (S.dc) S.dc.d = back(S.dc.d);
  if (S.gig && S.gig.d) S.gig.d = back(S.gig.d);
  for (const x of [S.cd, S.mp, S.sl, S.bb && S.bb.pd]) if (x && x.d) x.d = back(x.d);
  if (S.bb && S.bb.tour) for (const k of ["ld", "ed"]) if (S.bb.tour[k]) S.bb.tour[k] = back(S.bb.tour[k]);
  clearQuiz();
  save();
  SFX.click();
  renderView();
  const w = dailyWaiting();
  toast(`A day has passed: ${w} daily box${w === 1 ? "" : "es"} waiting.`);
});
$("#testRot").addEventListener("click", () => {
  const off = (S.rotOff || 0) + 1;
  S.rotOff = off;
  S.dc = null;
  S.wc = null;
  dayChal();
  weekChal();
  save();
  SFX.click();
  renderView();
  toast(`New challenges: ${rotById[dayChal().id].n} today, and ${weekChal().ids.length} for the week.`);
});
$("#testBattle").addEventListener("click", () => {
  S.bb = null;
  window.resetBattle && window.resetBattle();
  save();
  SFX.click();
  toast("Battle ranks and deck reset.");
  if (location.hash === "#battle") window.renderBattle();
});
$("#testGigs").addEventListener("click", () => {
  if (!S.gig) S.gig = { d: "", f: {} };
  const r = (S.gig.r || 0) + 1;
  S.gig = { d: today(), r, best: [0, 0, 0], stars: [0, 0, 0], ch: [[], [], []], enc: 0, f: S.gig.f || {} };
  window.resetGigs && window.resetGigs();
  save();
  SFX.click();
  renderView();
  toast("Three new gigs for testing.");
});
$("#testSecrets").addEventListener("click", () => {
  if (S.gig) S.gig.f = {};
  save();
  SFX.click();
  renderView();
  toast("Gig Night secret combos hidden again.");
});
$("#testPity").addEventListener("click", () => {
  S.dry = PITY;
  if (S.packs < 1) S.packs += 1;
  forgetNextBox();
  save();
  SFX.click();
  renderPacks();
  toast("Legendary meter filled. Your next box holds a legendary.");
});
$("#testCopies").addEventListener("click", () => {
  const l = Object.entries(S.owned).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
  if (!l) {
    toast("Open a box first.");
    return;
  }
  l[1].n += 4;
  save();
  SFX.click();
  toast(`Your ${byId[l[0]].n} now has ${l[1].n} copies.`);
  openEntry(l[0]);
});

$("#testPick").addEventListener("click", () => {
  const x = earnPick("test");
  save();
  renderPicks();
  SFX.click();
  toast(pickSay(x));
});
$("#testPicks").addEventListener("click", () => {
  for (const p of PICKS) if (!S.picks[p.id]) S.picks[p.id] = { n: 1, at: Date.now() };
  if (!S.carry) S.carry = PICKS[0].id;
  save();
  renderPicks();
  SFX.click();
  toast("Every pick added to your Pick case.");
});
