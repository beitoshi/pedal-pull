// Scripted sessions. Every step is recorded by snap(); both builds must record the same pages.
const setups = require("./setups.cjs");
const url = "https://x.test/pedal-pull/";
function tools(w, tick) {
  const d = w.document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const ev = (el, type, o = {}) => el.dispatchEvent(new w.MouseEvent(type, { bubbles: true, cancelable: true, ...o }));
  const click = async (s, ms = 40) => { const el = typeof s === "string" ? $(s) : s; if (el) ev(el, "click"); await tick(ms); return !!el; };
  const go = async (h, ms = 200) => { w.location.hash = h; w.dispatchEvent(new w.HashChangeEvent("hashchange")); await tick(ms); };
  const key = async (k, ms = 40) => { d.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true })); await tick(ms); };
  return { d, $, $$, click, go, key };
}
async function openBox(t, tick, snap, w, label, oneByOne) {
  await t.click("#openBtn", 2600); snap(w, label + " opened");
  if (oneByOne) {
    for (let i = 0; i < 5; i++) { await t.click("#reveal .slot.cur", 900); await t.click("#reveal .slot.cur", 900); }
    snap(w, label + " flipped one by one");
  }
  await t.click("#revealAll", 2500); snap(w, label + " all shown");
  await t.click("#doneBtn", 2500); snap(w, label + " done");
}
module.exports.main = async ({ load, tick, snap, mod }) => {
  // a new player
  let w = await load(url);
  let t = tools(w, tick);
  const set = await setups(w, mod);
  snap(w, "first load");
  await tick(2000); snap(w, "welcome shown");
  await t.click("#wGo", 600); snap(w, "welcome closed");
  await openBox(t, tick, snap, w, "box 1", true);
  await openBox(t, tick, snap, w, "box 2", false);
  await t.click("#oddsBtn", 300); snap(w, "odds"); await t.click("#closeOdds", 300);
  for (const h of ["#collection", "#families", "#challenges", "#play", "#gigs", "#battle", "#board", "#boxes"]) { await t.go(h, 400); snap(w, "tab " + h); }
  // a pedal page and the big card view
  await t.go("#collection", 300);
  const first = t.$("#grid [data-id]");
  if (first) {
    await t.click(first, 900); snap(w, "inspect");
    await t.click("#iShare", 900); snap(w, "share sheet"); await t.key("Escape", 600);
    await t.click("#iRead", 900); snap(w, "pedal page"); await t.key("Escape", 900); snap(w, "pedal page closed");
  }
  // every pedal, then every screen again
  await tick(40); set.all(); await tick(400); snap(w, "every pedal");
  for (const h of ["#collection", "#families", "#challenges", "#play", "#boxes"]) { await t.go(h, 400); snap(w, "full " + h); }
  // family trees: open each family
  await t.go("#families", 300);
  for (const b of t.$$("#fams [data-f]")) { await t.click(b, 200); snap(w, "family " + b.dataset.f); }
  // pedal pages for a spread of pedals
  await t.go("#collection", 300);
  const ids = t.$$("#grid [data-id]");
  for (let i = 0; i < ids.length; i += 9) { await t.click(ids[i], 900); snap(w, "page " + ids[i].dataset.id); await t.key("Escape", 900); }
  // quiz and challenges
  await t.go("#challenges", 300);
  for (let i = 0; i < 4; i++) { const o = t.$("#quiz [data-o]"); if (o) await t.click(o, 600); snap(w, "quiz " + i); await t.click("#nextQ", 300); }
  snap(w, "quiz answered");
  for (const b of t.$$("[data-pin]").map(b => b.dataset.pin)) { await t.click(`[data-pin="${b}"]`, 50); snap(w, "pin " + b); }
  const claim = t.$$("[data-claim], [data-rot]"); for (const c of claim) await t.click(c, 300); snap(w, "claims");
  // Gig Night
  await t.go("#gigs", 300); await t.click('[data-gig="0"]', 200); snap(w, "gig open");
  await t.click('[data-fam="all"]', 100);
  for (let i = 0; i < 4; i++) { const g = t.$(".gtile:not(.used)"); if (g) await t.click(g, 100); }
  snap(w, "gig board"); await t.click("#gPlay", 6000); snap(w, "gig played");
  await t.click("#gAgain", 100); await t.click("#gBack", 200); snap(w, "gig back");
  // Board
  await t.go("#board", 300);
  for (let i = 0; i < 5; i++) { const b = t.$(".pbtile:not(.used)"); if (b) await t.click(b, 100); }
  snap(w, "board built");
  await t.click('.pbslot[data-slot="0"]', 60); await t.click('.pbslot[data-slot="2"]', 60); snap(w, "board swapped");
  const cable = t.$(".pblink, [data-link]"); if (cable) { await t.click(cable, 200); snap(w, "board cable"); }
  // Battle of the Bands: a whole match against the first band, always playing the first card
  await t.go("#battle", 400); snap(w, "battle home");
  for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60);
  const band = t.$("[data-band]"); if (band) await t.click(band, 400);
  for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60);
  await tick(3000); if (t.$("#bbStart")) await t.click("#bbStart", 3000);
  snap(w, "battle start");
  for (let turn = 0; turn < 80; turn++) {
    const card = t.$("#bbArena [data-card]");
    if (t.$("#bbNext")) { await t.click("#bbNext", 3500); snap(w, "battle next round " + turn); continue; }
    if (t.$("#bbAgain")) break;
    if (!card || !t.$("#bbPass.myturn")) { await tick(1500); continue; }
    if (turn % 7 === 6) { await t.click("#bbPass", 2500); continue; }
    await t.click(card, 120);
    for (const r of [0, 1, 2]) { const row = t.$(`#bbArena [data-row="${r}"]`); if (row && t.$("#bbArena [data-card].sel, #bbArena [data-card].on, #bbArena [data-card][aria-pressed=true]")) await t.click(row, 60); }
    await tick(2500);
    if (turn % 4 === 0) snap(w, "battle turn " + turn);
  }
  snap(w, "battle end");
  // share sheet and inspect from the shelf
  await t.go("#collection", 300);
  const leg = t.$("#grid .t4[data-id], #grid [data-id]"); if (leg) { await t.click(leg, 900); snap(w, "inspect full"); await t.click("#iShare", 900); snap(w, "share full"); await t.key("Escape", 600); await t.click("#iClose", 900); }
  // more boxes
  await t.go("#boxes", 300); set.boxes(5); await tick(100);
  for (let i = 0; i < 6; i++) await openBox(t, tick, snap, w, "box " + (i + 3), i === 0);
  // a day passes
  set.day(); await tick(300); snap(w, "a day passed");
};
// an existing player comes back with an older save
module.exports.returning = async ({ load, tick, snap }) => {
  const save = require("fs").readFileSync(__dirname + "/oldsave.json", "utf8");
  const w = await load(url, { "pedalpull.v1": save, "pedalpull.theme": "dark" });
  const t = tools(w, tick);
  await tick(2000); snap(w, "returning load");
  for (const h of ["#collection", "#families", "#challenges", "#play", "#gigs", "#battle", "#board", "#boxes"]) { await t.go(h, 400); snap(w, "ret " + h); }
  await openBox(t, tick, snap, w, "ret box", true);
};

// every pedal drawing, in every look, as text
module.exports.art = async ({ load, fn, rec }) => {
  const w = await load(url);
  const P = w.PP, art = await fn("art"), scene = await fn("scene"), card = await fn("card");
  for (const p of P.pedals) {
    rec("art " + p.id, art(p) + "\n" + art(p, true) + "\n" + art(p, false, true) + "\n" + scene(p) + "\n" + card(p, { force: true }) + "\n" + card(p, { force: true, foil: true, dot: true, count: true }) + "\n" + card(p));
  }
};

// every pedal in every family tree pressed for real, first as a new player and then with every pedal owned: each
// press must open that pedal's own page and the close button must close it again. A press that does nothing fails.
module.exports.presses = async ({ load, tick, snap, fail, mod }) => {
  const w = await load(url);
  const t = tools(w, tick);
  await tick(2000); await t.click("#wGo", 600);
  const openPage = () => t.$$("dialog").find(x => x.open);
  for (const who of ["new player", "every pedal"]) {
    if (who === "every pedal") { const set = await setups(w, mod); await tick(40); set.all(); await tick(400); }
    await t.go("#families", 300);
    let n = 0;
    for (const key of t.$$("#fams [data-f]")) {
      await t.click(key, 60);
      for (const id of t.$$("#tree [data-id]").map(b => b.dataset.id)) {
        const b = t.$(`#tree [data-id="${id}"]`), name = b.querySelector("b").textContent;
        await t.click(b.querySelector("svg *") || b, 200);
        const title = openPage()?.querySelector(".pptag h2")?.textContent;
        if (title !== name) fail(`${who}: pressing ${id} in Family trees opened ${title || "nothing"}`);
        await t.click("#closeEntry", 700);
        if (openPage()) fail(`${who}: the page of ${id} didn't close`);
        n++;
      }
    }
    if (n !== w.PP.pedals.length) fail(`${who}: ${n} of ${w.PP.pedals.length} pedals are in the family trees`);
    snap(w, "pressed every pedal, " + who);
  }
};

// things that once broke, each played again: leaving a screen part way, midnight with a game open, odd saves.
module.exports.snags = async ({ load, tick, snap, rec, fail, setNow, mod }) => {
  const anim = () => { const a = { cancel() {}, finished: null }; a.finished = new Promise(r => w.setTimeout(() => { r(a); a.onfinish?.(); }, 300)); return a; };
  const old = { v: 1, welcomed: true, packs: 3, opened: 5, owned: {}, dc: { d: "2026-12-21", id: "gone", c: {}, seen: {}, got: 0 }, wc: { w: "2026-12-21", ids: ["gone"], c: {}, seen: {}, got: 0 } };
  const w = await load(url, { "pedalpull.v1": JSON.stringify(old) });
  const t = tools(w, tick), S = () => JSON.parse(w.localStorage.getItem("pedalpull.v1"));
  w.Element.prototype.animate = anim;
  const locked = () => w.document.documentElement.classList.contains("locked");
  const midnight = async day => { setNow(new Date(2026, 11, day, 23, 59, 50).getTime()); await tick(0); };
  await tick(2000);
  if (!w.PP || !t.$("#rot").innerHTML) { await t.go("#challenges", 300); if (!t.$("#rot").innerHTML) fail("a challenge that no longer exists leaves Challenges blank"); }
  // leaving Boxes during a reveal must not leave the next screen stuck
  await t.go("#packs", 300); await t.click("#openBtn", 2600);
  if (!locked()) fail("the page behind an open reveal can scroll");
  await t.go("#collection", 300); if (locked()) fail("Collection can't scroll after leaving a reveal part way");
  await t.go("#packs", 300); if (!locked()) fail("coming back to the reveal lets the page behind scroll");
  await t.click("#revealAll", 2500); await t.click("#doneBtn", 2500); if (locked()) fail("Boxes stays stuck after a reveal");
  // going back takes an open sheet with it
  await t.click("#gear", 300); await t.go("#play", 300);
  if (t.$$("dialog").some(x => x.open)) fail("a sheet stays open over the next screen");
  const set = await setups(w, mod); await tick(40); set.all(); await tick(400);
  // a curly quote from a phone's keyboard finds the same pedals as a straight one
  await t.go("#collection", 300);
  const find = async q => { t.$("#fq").value = q; t.$("#fq").dispatchEvent(new w.Event("input", { bubbles: true })); await tick(500); return t.$$("#grid [data-id]:not([hidden])").length; };
  const a = await find("ram's"), b = await find("ram\u2019s"); await find("");
  if (!a || a !== b) fail(`searching ram's finds ${a}, with a curly quote ${b}`);
  // midnight part way through each daily game
  await midnight(21); await t.go("#crate", 200); await t.click("#cdGo", 400);
  await tick(20000);
  for (let i = 0; i < 12 && S().cd.run && !S().cd.run.over; i++) await t.click(".cdslot", 1500);
  if (!S().cd?.run?.over || !t.$("#cdPractice")) fail("a crate that runs past midnight never ends");
  await t.go("#play", 200); await midnight(22); await t.go("#mystery", 200); await t.click("#mpGo", 400);
  await tick(20000);
  for (let i = 0; i < 30 && !S().mp.run?.over; i++) {
    const next = t.$("#mpNext"); if (next) { await t.click(next, 900); continue; }
    const R = S().mp.run; await t.click(t.$(`[data-guess="${R.ids[R.i]}"]`), 1200);
  }
  if (!S().mp?.run?.over) fail("a mystery set that runs past midnight never ends");
  await t.go("#play", 200); await midnight(23); await t.go("#gigs", 200); await t.click('[data-gig="0"]', 200); await t.click(".gtile", 100);
  await tick(20000);
  if (!t.$("#gigArena").hidden) await t.click("#gPlay", 300);
  if (!t.$("#gigArena").hidden || !t.$("[data-gig]")) fail("Gig Night left open past midnight doesn't bring tonight's gigs");
  // a busy phone may never report the end of the open card's flight home: Close still closes it, and a second Close lands it at once
  w.Element.prototype.animate = () => ({ cancel() {}, finished: new Promise(() => {}) });
  await t.go("#collection", 300);
  const open = () => !t.$("#inspect").hidden, pick = t.$("#grid [data-id]");
  await t.click(pick, 900); if (!open()) fail("a card in Collection doesn't open");
  await t.click("#iClose", 700); if (open()) fail("Close leaves the card open when the end of its flight is never reported");
  await t.click(pick, 900); await t.click("#iClose", 60); await t.click("#iClose", 20); if (open()) fail("a second press on Close doesn't close the card");
  await tick(1500);
  if (t.$(".asleep, main.still")) fail("the shelf's foils or red dots stay asleep after a card closes");
  // straight on to the next card: a quick tap just after Close opens it as the finger lifts, even if the phone sends no click
  await t.click(pick, 900); await t.click("#iClose", 60);
  const finger = type => { const e = new w.Event(type, { bubbles: true, cancelable: true }), p = { clientX: 40, clientY: 40 }; e.touches = type === "touchend" ? [] : [p]; e.changedTouches = [p]; t.$$("#grid [data-id]")[1].dispatchEvent(e); };
  finger("touchstart"); await tick(60); finger("touchend"); await tick(60);
  if (!open() || t.$("#inspect").classList.contains("leaving")) fail("a quick tap on the next card, just after Close, is lost");
  await tick(900); await t.click("#iClose", 1500);
  snap(w, "snags");
  // Read the story opens the page at its story, whichever part was read last, and a scroll the phone makes by itself is
  // put back: only the papers under the knob scroll, never the page
  const page = t.$("#entry"), part = () => t.$("#entry [data-pane]:not([hidden])")?.dataset.pane;
  await t.click('#grid [data-id="ts808"]', 900); await t.click("#iRead", 100);
  if (part() !== "story") fail(`Read the story opens the page at ${part()}`);
  page.scrollTop = 100; page.dispatchEvent(new w.Event("scroll"));
  if (page.scrollTop !== 0) fail("a scroll the phone makes as the page opens moves the whole page");
  for (const k of ["sound", "circuit", "details", "family", "play"]) { await t.click(`#ppt-${k}`, 40); if (part() !== k) fail(`the knob's ${k} opens ${part()}`); }
  await t.click("#ppt-circuit", 40);
  if (!t.$("#ppp-circuit [data-copen]")) fail("Circuit stop missing one-tap Open it up button");
  await t.click("[data-copen]", 80);
  await tick(1900);
  if (!t.$(".ppstage.case-open") || !t.$(".ppstage .cg-shelf-svg"))
    fail("One-tap open did not reveal real internal wiring on the shelf");
  if (t.$(".ppstage .ppopen-bar")) fail("Tiny shelf buttons should be removed from .ppstage");
  await t.click("[data-cexpand]", 60);
  if (!t.$("#workbench[open]") || !t.$("#workbench .cg-svg"))
    fail("Expand did not open full-screen workbench");
  await t.click("[data-wbxray]", 40);
  if (!t.$("#workbench .cg-xray")) fail("X-Ray toggle did not render schematic overlay in workbench");
  await t.click("[data-wbclose]", 40);
  await t.click("#entry .ppped", 60);
  if (!t.$("#workbench[open]") || t.$("#entry .pprig"))
    fail("Pressing the open pedal on Circuit should expand workbench, never run make/foil");
  await t.click("[data-wbclose]", 40);
  await t.click('[data-cmode="flow"]', 40);
  if (!t.$("#ppp-circuit .ccflow")) fail("Circuit Flow toggle did not render signal flow strip");
  await t.click('[data-cmode="schem"]', 40);
  if (!t.$("#ppp-circuit .ccschem")) fail("Circuit Blueprint toggle did not render schematic SVG");
  await t.click('[data-cstep="1"]', 40);
  const sl = t.$("#ppp-circuit [data-cslider]");
  if (sl) { sl.value = "0.9"; sl.dispatchEvent(new w.Event("input", { bubbles: true })); }
  await t.click('[data-cmode="inside"]', 40);
  await t.click("[data-cclose]", 40);
  if (t.$(".ppstage.case-open")) fail("Close did not re-seal the case on the shelf");
  if (!t.$("#ppp-circuit [data-copen]")) fail("Close did not restore Open it up button");
  await t.click("#entry [data-go]", 100); if (part() !== "story") fail("another pedal's page doesn't open at its story");
  await t.click("#closeEntry", 900);
  rec("read the story", "opens at the story, and the page stays put");
};

// Battle's borrowed cards. This player owns all but 8 commons and has taken every pedal but 7 out of the deck at some
// point, so an empty deck has to be lent just those 8 and 7: pedals you don't own first, taken-out ones last.
module.exports.loans = async ({ load, tick, snap, fail }) => {
  global.window = {}; require("../data.js");
  const all = global.window.PP.pedals.map(p => p.id), commons = global.window.PP.pedals.filter(p => p.t === 0).map(p => p.id);
  delete global.window;
  const free = commons.slice(0, 8), kept = commons.slice(8, 15), last = commons[15], may = free.concat(kept);
  const owned = Object.fromEntries(all.filter(id => !free.includes(id)).map((id, k) => [id, { n: 1, foil: false, at: k }]));
  const out = Object.keys(owned).filter(id => !kept.includes(id) && id !== last);
  const save = { v: 1, welcomed: true, packs: 3, opened: 5, owned, bb: { rank: 0, w: 0, won: 0, played: 1, deck: [last], out } };
  const w = await load(url, { "pedalpull.v1": JSON.stringify(save) });
  const t = tools(w, tick), bb = () => JSON.parse(w.localStorage.getItem("pedalpull.v1")).bb;
  await tick(500); await t.go("#battle", 400);
  const closeGuide = async () => { for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60); };
  await closeGuide(); await t.click("#bbDeck", 100);
  // take the last pedal out, put it back, and take it out again
  const tap = async () => { await t.click(`[data-pick="${last}"]`, 60); return bb().out.includes(last); };
  if (!(await tap()) || (await tap()) || !(await tap())) fail("the deck doesn't remember which pedal you took out");
  if (bb().deck.length) fail("the deck isn't empty");
  snap(w, "loans deck");
  await t.click("#bbBack", 100); await t.click("[data-band]", 400); await closeGuide(); await tick(3000);
  const dealt = t.$$(".bbloan").map(e => e.closest("[data-id]").dataset.id), wrong = dealt.filter(id => !may.includes(id));
  if (dealt.length < 8) fail(`only ${dealt.length} borrowed cards dealt from an empty deck`);
  if (wrong.length) fail(`Battle lends back pedals you took out: ${wrong.join(", ")}`);
  snap(w, "loans dealt");
};

// A battle outlives the game being closed: after each kind of moment the save is loaded into a fresh page, and the same
// match has to be there, with the same cards, whoever's move it was, and play on to its end. A broken one is dropped.
module.exports.resume = async ({ load, tick, snap, fail }) => {
  const want = (ok, what) => { if (!ok) fail(what); };
  let w, t;
  const run = () => JSON.parse(w.localStorage.getItem("pedalpull.v1")).bb.run;
  const open = async save => {
    w = await load(url, { "pedalpull.v1": JSON.stringify(save) }); t = tools(w, tick);
    await tick(500); await t.go("#play", 300);
  };
  const closed = async (what, ms = 1500) => {
    const was = JSON.stringify(run()); await open(JSON.parse(w.localStorage.getItem("pedalpull.v1")));
    want(/Resume/.test(t.$(".pbattle").textContent), `after ${what}, the Play poster doesn't say Resume`);
    want(JSON.stringify(run()) === was, `after ${what}, the saved match changes by itself`);
    const r = JSON.parse(was); await t.go("#battle", 60);
    want(!t.$("#bbArena").hidden, `after ${what}, the battle isn't on screen`);
    const ids = (q, a = "data-id") => t.$$(q).map(e => e.getAttribute(a)).sort().join();
    want(ids("#bbArena .bbh1") === r.hand.me.toSorted().join(), `after ${what}, the hand is different`);
    want(ids('#bbArena [data-side="me"] .bbc') === r.board.me.flat().map(c => c.id).sort().join(), `after ${what}, your cards are different`);
    want(ids('#bbArena [data-side="ai"] .bbc') === r.board.ai.flat().map(c => c.id).sort().join(), `after ${what}, the band's cards are different`);
    await tick(ms);
  };
  const owned = Object.fromEntries(["ts808", "ts9", "bm-ram", "dly-dm2", "wah-gcb95"].map(id => [id, { n: 1, foil: false, at: 1 }]));
  await open({ v: 1, welcomed: true, packs: 3, opened: 5, owned, bb: { rank: 0, w: 0, won: 5, played: 5, tut: true } });
  await t.go("#battle", 300); await t.click("[data-band]", 400);
  await t.click("#bbArena [data-card]", 60); await t.click("#bbSwap", 60); await closed("a swap"); want(run().swaps === 1, "the swap is given back");
  await t.click("#bbStart", 100); await closed("the round's opening"); await tick(3000);
  const play = async ms => { await t.click("#bbArena [data-card]:not([aria-disabled])", 60); if (t.$("#bbPlay")) await t.click("#bbPlay", ms); };
  await play(100); want(run().turn === "ai", "the band's turn isn't saved"); await closed("your card", 3000);
  want(run().board.ai.flat().length || run().passed.ai, "the band doesn't play on after the game was closed on its turn");
  snap(w, "resume in a round");
  let between = 0;
  for (let i = 0; i < 60 && run(); i++) {
    if (t.$("#bbNext")) { if (!between++) await closed("a round"); await t.click("#bbNext", 3500); continue; }
    if (!t.$("#bbPass.myturn")) { await tick(1200); continue; }
    if (i % 5 === 4 || !t.$("#bbArena [data-card]:not([aria-disabled])")) await t.click("#bbPass", 2500); else await play(2500);
  }
  want(between && !run() && t.$("#bbAgain"), "a battle that was closed can't be finished");
  await t.click("#bbAgain", 300); want(run(), "a new battle isn't saved"); await t.click("#bbQuit", 60); await t.click("#bbQuit", 300);
  want(!run(), "a battle that was given up comes back"); snap(w, "resume over");
  await t.click("[data-band]", 400); const bad = JSON.parse(w.localStorage.getItem("pedalpull.v1"));
  for (const break1 of [r => (r.band = "x"), r => (r.hand.me[0] = "nope"), r => (r.board.me = 3), r => (r.day = "<b>"), r => delete r.wins, r => (r.pick = { id: "constructor" })]) {
    const s = JSON.parse(JSON.stringify(bad)); break1(s.bb.run); await open(s); await t.go("#battle", 200);
    want(t.$("[data-band]") || !t.$("#bbArena").hidden, "a broken battle in the save stops Battle from opening");
    if (!s.bb.run.pick) want(!run() && t.$("#bbArena").hidden, "a broken battle in the save is played on");
  }
};

// The open card following the phone's tilt (js/tilt.js), with a made-up phone: tilt has to turn itself off when the phone
// can't keep up, and at the next start when the game was stopped while a card followed it.
module.exports.tilt = async ({ load, tick, snap, fail }) => {
  const owned = { "ts-od855": { n: 1, at: 1 }, ts808: { n: 1, foil: true, at: 2 } };
  const w = await load(url, { "pedalpull.v1": JSON.stringify({ v: 1, welcomed: true, packs: 9, opened: 5, owned }), "pedalpull.tilt": "1", "pedalpull.tilt.running": "1" });
  const t = tools(w, tick), ls = k => w.localStorage.getItem(k), want = (ok, what) => { if (!ok) fail(what); };
  const isOn = () => ls("pedalpull.tilt") === "1" && t.$("#tiltVal").textContent === "On", said = () => t.$("#toast").classList.contains("on") && t.$("#toast").textContent;
  w.matchMedia = q => ({ matches: /coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {} });
  globalThis.DeviceOrientationEvent = { requestPermission: async () => "granted" };
  await tick(1500);
  want(!isOn() && /stopped while a card followed/.test(said()), "tilt stays on after the game was stopped with a card following the phone");
  want(!ls("pedalpull.tilt.running"), "the note that a card was following the phone is never cleared");
  await tick(4000); await t.go("#collection", 400);
  const phone = async ms => { for (let i = 0; i < ms; i += 32) { const e = new w.Event("deviceorientation"); Object.assign(e, { alpha: 0, beta: 45 + 15 * Math.sin(i / 300), gamma: 15 * Math.sin(i / 400) }); w.dispatchEvent(e); await tick(32); } };
  const start = async () => { await t.click("#tiltSet", 100); want(isOn(), "the Settings row doesn't turn tilt on"); await t.click('#grid [data-id="ts808"]', 100); };
  // a phone that keeps up
  await start(); await phone(8000);
  want(isOn() && ls("pedalpull.tilt.running") === "1" && /rotateY\(-?\d/.test(t.$("#inspect .icard").style.transform), "a phone that keeps up loses tilt");
  want(t.$("main").classList.contains("still"), "the shelf's red dots keep moving behind the open card");
  await t.click("#iClose", 2500);
  want(isOn() && !ls("pedalpull.tilt.running"), "closing a card turns tilt off, or leaves the note behind");
  await t.click("#tiltSet", 100);
  // one that draws only a few frames a second, then one that stops drawing
  const raf = globalThis.requestAnimationFrame;
  for (const [what, slow] of [["is far too slow", fn => setTimeout(() => fn(performance.now()), 150)], ["draws nothing any more", () => 0]]) {
    await start(); globalThis.requestAnimationFrame = slow; await phone(5000); globalThis.requestAnimationFrame = raf;
    want(!isOn() && !ls("pedalpull.tilt.running") && /slowing the game down/.test(said()), `tilt stays on when the phone ${what}`);
    await t.click("#iClose", 2500); await tick(3000);
  }
  snap(w, "tilt");
};

// The phone's own page zoom (js/zoom.js). There is no real zoom without a phone, so this looks at which touches are
// kept from the phone, that the swipes still work, and what happens when a zoom gets through all the same.
module.exports.zoom = async ({ load, tick, snap, fail }) => {
  const w = await load(url, { "pedalpull.v1": JSON.stringify({ v: 1, welcomed: true, packs: 9, opened: 5, owned: {} }) });
  const t = tools(w, tick), vv = w.visualViewport, held = () => /maximum-scale=1/.test(t.$('meta[name="viewport"]').content);
  for (const m of ["setPointerCapture", "releasePointerCapture"]) w.Element.prototype[m] = () => {};
  // true when the touch was kept from the phone
  const touch = (el, type, n) => { const e = new w.Event(type, { bubbles: true, cancelable: true }); e.touches = Array(n).fill({ clientX: 100, clientY: 100 }); el.dispatchEvent(e); return e.defaultPrevented; };
  const pinch = el => touch(el, "gesturestart", 2);
  const point = (el, type, x) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: 300 }); Object.defineProperty(e, "pointerId", { value: 1 }); el.dispatchEvent(e); };
  const want = (ok, what) => { if (!ok) fail(what); };
  await tick(2000);
  want(!held() && !pinch(w.document.body), "the Boxes screen can't be zoomed with two fingers");
  // the case: a tap opens it, and only a second quick one is dropped
  want(!touch(t.$("#boxbtn"), "touchend", 0), "the first tap on the case is dropped"); await tick(150);
  want(touch(t.$("#boxbtn"), "touchend", 0), "a double tap on the case reaches the phone"); await tick(1000);
  want(!touch(t.$("#boxbtn"), "touchend", 0), "a later tap on the case is dropped");
  await t.click("#boxbtn", 2600);
  want(held(), "the page isn't held during a reveal");
  const face = () => t.$("#reveal .slot.cur .flip *");
  want(touch(face(), "touchstart", 1) && touch(face(), "touchstart", 2), "a touch on the card reaches the phone");
  want(!touch(t.$("#revealAll"), "touchstart", 1) && touch(t.$("#revealAll"), "touchstart", 2), "taps on the reveal's buttons are stopped, or two fingers aren't");
  want(pinch(face()), "two fingers zoom the page during a reveal");
  // the swipe still turns the card, and the next one takes it away
  const swipe = async () => {
    const el = face();
    point(el, "pointerdown", 80); await tick(16);
    for (let x = 100; x <= 340; x += 40) { point(el, "pointermove", x); await tick(16); }
    point(el, "pointerup", 340); await tick(1500);
  };
  await swipe(); want(t.$("#reveal .slot.cur").dataset.state === "done", "a swipe doesn't flip the card");
  const n = t.$(".rcount")?.textContent; await swipe(); want(t.$(".rcount")?.textContent !== n, "a swipe doesn't take the card away");
  // a zoom that gets through: the page is let go and held again, which puts a phone back
  let let_go = 0; const seen = new w.MutationObserver(() => { if (!held()) { let_go++; vv.scale = 1; } });
  seen.observe(t.$('meta[name="viewport"]'), { attributes: true });
  vv.scale = 1.6; vv.dispatchEvent(new w.Event("resize")); await tick(1000);
  want(let_go === 1 && held() && !w.document.documentElement.classList.contains("zoomed"), "a zoom during a reveal isn't undone");
  seen.disconnect();
  // and one the phone won't undo can be pinched back
  vv.scale = 1.6; vv.dispatchEvent(new w.Event("resize")); await tick(1000);
  want(w.document.documentElement.classList.contains("zoomed") && !pinch(face()) && !touch(face(), "touchstart", 2), "a zoom that stays can't be pinched back");
  // a phone that answers every try with a new size must not keep the game laying the page out for ever
  vv.scale = 1; vv.dispatchEvent(new w.Event("resize")); await tick(1000);
  let laid = 0; const again = new w.MutationObserver(() => { laid++; vv.dispatchEvent(new w.Event("resize")); });
  again.observe(t.$('meta[name="viewport"]'), { attributes: true });
  vv.scale = 1.6; vv.dispatchEvent(new w.Event("resize")); await tick(10000);
  const first = laid; await tick(10000); again.disconnect();
  want(first > 0 && first <= 8 && laid === first, `a zoom that stays has the page laid out again ${laid} times`);
  want(held() && w.document.documentElement.classList.contains("zoomed"), "after its last try the game doesn't leave the zoom to two fingers");
  vv.scale = 1; vv.dispatchEvent(new w.Event("resize")); await tick(1000);
  want(!w.document.documentElement.classList.contains("zoomed") && pinch(face()), "the reveal isn't held again after pinching back");
  await t.click("#revealAll", 2500);
  want(!touch(t.$("#revealWrap"), "touchstart", 1), "the summary can't be scrolled");
  await t.click("#doneBtn", 2500); want(!held(), "the page stays held after a reveal");
  // the games hold it too, and let go on the way out
  await t.go("#battle", 400);
  for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60);
  want(!held(), "Battle's front page is held"); await t.click("[data-band]", 400);
  for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60);
  await tick(3000); want(held() && pinch(t.$("#bbArena")), "a battle can be zoomed");
  await t.go("#gigs", 400); want(!held(), "Gig Night's list is held"); await t.click('[data-gig="0"]', 400); want(held() && pinch(t.$("#gigArena")), "a gig can be zoomed");
  await t.go("#crate", 400); await t.click("#cdGo", 400); want(held() && pinch(t.$("#cdArena")), "a crate can be zoomed");
  await t.go("#mystery", 400); await t.click("#mpGo", 400); want(held() && pinch(t.$("#mpArena")), "a mystery can be zoomed");
  await t.go("#collection", 400); want(!held() && !pinch(w.document.body), "Collection can't be zoomed with two fingers");
  snap(w, "zoom");
};

// Export and Import save (js/backup.js): a backup made here comes back whole, the player is asked first, and a file that
// isn't a backup, or was made to do harm, changes nothing or loses only its bad parts.
module.exports.backup = async ({ load, tick, snap, fail, mod }) => {
  const old = require("fs").readFileSync(__dirname + "/oldsave.json", "utf8");
  const w = await load(url, { "pedalpull.v1": old });
  const t = tools(w, tick), b = await mod("backup.js"), saved = () => JSON.parse(w.localStorage.getItem("pedalpull.v1"));
  const want = (ok, what) => { if (!ok) fail(what); };
  let reloads = 0, code = ""; b.page.reload = () => reloads++;
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: async s => { code = s; } } });
  await tick(500); await t.click("#gear", 300);
  want(t.$("#bkWhen").textContent === "Not backed up yet", "a new device says it was backed up");
  await t.click("#bkCode", 300);
  want(code.length > 1000 && /^[\w+/=]+$/.test(code), "Copy as a code doesn't copy a code");
  want(t.$("#bkWhen").textContent === "Last backed up today", "the row doesn't say it was backed up today");
  const before = (await mod("core.js")).S, kept = JSON.stringify(before.owned);
  // what comes back is the same collection, fields and all
  const back = b.readBackup(code);
  for (const k of Object.keys(before)) if (JSON.stringify(back[k]) !== JSON.stringify(before[k])) fail(`a backup changes ${k}`);
  // it asks first, and No changes nothing
  const paste = async s => { t.$("#bkText").value = s; await t.click("#bkRead", 100); };
  const mine = JSON.parse(JSON.stringify(before)); mine.parts = 77; delete mine.owned[Object.keys(mine.owned)[0]];
  await paste(JSON.stringify(mine));
  want(!t.$("#bkAsk").hidden && /and 77 parts/.test(t.$("#bkSum").textContent), "Import doesn't say what is in the backup");
  want(JSON.stringify(saved().owned) === kept, "Import changes the save before the player says yes"); snap(w, "backup asks");
  await t.click("#bkNo", 100); want(t.$("#bkAsk").hidden && !reloads && JSON.stringify(saved().owned) === kept, "No doesn't keep the save");
  // things that aren't backups
  for (const bad of ["", "hello", "{}", "{\"v\":2,\"owned\":{}}", "{\"v\":1,\"owned\":[]}", "[1]", "null", "e30=", "{\"v\":1,\"owned\":{\"nope\":{\"n\":1}}}"]) {
    await paste(bad); want(t.$("#bkAsk").hidden && !t.$("#bkBad").hidden, `Import accepts ${bad || "nothing"}`);
  }
  // one made to do harm keeps only what is safe
  const id = Object.keys(before.owned)[0], evil = '<img src=x onerror=alert(1)>';
  const e = b.readBackup(JSON.stringify({ v: 1, parts: -5, packs: 1e99, season: evil, wish: evil, carry: evil, board: [evil, id], show: [id, evil], bb: { rank: evil }, gig: { d: evil }, dc: "x", tiltOk: evil,
    owned: { [id]: { n: "2", foil: evil, at: evil, nw: evil }, ts9: { n: 3, x: evil } }, picks: { constructor: { n: 1 } } }).replace('"parts"', '"__proto__":{"polluted":1},"parts"'));
  want(e === null || !JSON.stringify(e).includes("<"), "a harmful backup gets page code through"); want(!{}.polluted, "a backup reaches every object");
  const e2 = b.readBackup(JSON.stringify({ v: 1, parts: -5, packs: 2, wish: evil, board: ["nope", id], owned: { [id]: { n: 2 }, nope: { n: 1 } }, bb: { rank: evil }, extra: evil }));
  want(e2 && e2.parts === 0 && e2.packs === 2 && e2.wish === "" && e2.bb === null && !("extra" in e2) && Object.keys(e2.owned).join() === id && e2.board.join() === id, "a backup with bad parts doesn't keep the good ones");
  // Yes puts it in and starts the page again
  await paste(b64(JSON.stringify(mine))); await t.click("#bkYes", 100);
  want(reloads === 1 && saved().parts === 77 && JSON.stringify(saved().owned) === JSON.stringify(mine.owned), "Replace doesn't put the backup in");
  snap(w, "backup back in");
  // a backup taken in the middle of every game, with all 195 pedals and the ones whose names hold quotes and an "&" in
  // each place a pedal can be saved, comes back whole (only the quiz question on screen is asked afresh)
  const core = await mod("core.js"), set = await setups(w, mod), odd = ["bm-ram", "bm-tri", "ch-scf"];
  want(odd.every(i => /["“”&']/.test(core.byId[i].n)), "the pedals with quotes in their names have changed");
  w.Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {} }); // the test page can't animate
  set.all(); const S = core.S; S.wish = odd[2]; S.show = [...odd]; S.board = [...odd]; S.clean = { [odd[0]]: 1 }; S.read = Object.fromEntries(odd.map(i => [i, 1])); S.dq = S.gig = null;
  want(Object.keys(S.owned).length === w.PP.pedals.length, "the test doesn't own every pedal");
  await t.go("#challenges", 300);
  await t.go("#crate", 300); await t.click("#cdGo", 1500); await t.click("#cdArena .cdslot", 1500); await t.click("#cdArena .cdslot", 1500);
  await t.go("#mystery", 300); await t.click("#mpGo", 1500); await t.click("#mpClue", 1200); await t.click("#mpArena [data-guess]", 1200);
  await t.go("#gigs", 300); await t.click('[data-gig="0"]', 200); await t.click('[data-fam="all"]', 100); for (let i = 0; i < 3; i++) await t.click(".gtile:not(.used)", 100);
  await t.go("#battle", 400); await t.click("[data-band]", 400); for (let i = 0; i < 8 && t.$("#bbGuideNext"); i++) await t.click("#bbGuideNext", 60);
  await tick(3000); await t.click("#bbStart", 3000); await t.click("#bbArena [data-card]", 120); await t.click("#bbPlay", 2500);
  if (S.bb) { S.bb.deck = [...odd, ...Object.keys(S.owned).slice(0, 15)]; S.bb.out = [...odd]; }
  if (S.cd?.run) S.cd.run.hand.push(...odd.filter(i => !S.cd.run.hand.includes(i) && !S.cd.run.shelf.includes(i)));
  if (S.mp?.run) S.mp.run.opts[2] = [...odd, S.mp.run.ids[2]];
  if (S.gig) S.gig.ch[1] = [...odd];
  for (const [what, ok] of Object.entries({ quiz: S.dq?.q, "Crate Dig": S.cd?.run?.shelf.length === 3, "Mystery Pedal": S.mp?.run?.rev[0] > 0, "Gig Night": S.gig?.ch[0].length === 3, Battle: S.bb && t.$("#bbArena .bbc") }))
    want(ok, `the backup in the middle of the games has no ${what} in play`);
  await t.click("#bkCode", 300);
  const mid = b.readBackup(code), now = JSON.parse(JSON.stringify(S)); now.dq.q = null;
  for (const k of Object.keys(now)) if (JSON.stringify(mid[k]) !== JSON.stringify(now[k])) fail(`a backup in the middle of the games changes ${k}: ${JSON.stringify(now[k]).slice(0, 160)}`);
  snap(w, "backup in the middle of the games");
};
const b64 = s => Buffer.from(s, "utf8").toString("base64");

// Taps and a screen reader in a box. A tap flips a card and then goes on to the next, but never before the card has been
// seen, and a short swipe is still no tap. iPhone's VoiceOver sends its double tap to the card as a touch with no length
// or width and no click after it, so a player's whole first box is played with just those. #rSay is what gets read out:
// there is no screen reader here, so this keeps every line and checks that each card is read once, when it is face up.
module.exports.spoken = async ({ load, tick, snap, fail }) => {
  const w = await load(url), t = tools(w, tick), line = t.$("#rSay"), said = [];
  for (const m of ["setPointerCapture", "releasePointerCapture"]) w.Element.prototype[m] = () => {};
  const S = () => JSON.parse(w.localStorage.getItem("pedalpull.v1"));
  const cur = () => t.$("#reveal .slot.cur"), now = () => w.document.activeElement, done = () => cur()?.dataset.state === "done", nth = () => +cur()?.dataset.i;
  const point = (type, x, y = 300) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y }); Object.defineProperty(e, "pointerId", { value: 1 }); cur().querySelector(".flip").dispatchEvent(e); };
  const tap = async (ms, held = 0, dx = 0, dy = 0) => { point("pointerdown", 200); await tick(held); if (dx || dy) point("pointermove", 200 + dx, 300 + dy); point("pointerup", 200 + dx, 300 + dy); await tick(ms); };
  new w.MutationObserver(() => { if (line.textContent) said.push({ text: line.textContent, up: done(), box: t.$("#revealWrap").classList.contains("summary") }); }).observe(line, { childList: true, characterData: true, subtree: true });
  const took = () => said.splice(0), live = t.$$("#revealWrap [aria-live], #revealWrap [role=status], #revealWrap [role=alert]");
  if (live.length !== 1 || live[0] !== line) fail("something besides #rSay is read out by itself during a box");
  const only = (got, what, ok) => { if (got.length !== 1 || !ok(got[0])) fail(`${what} is read out as ${JSON.stringify(got)}`); return got[0]?.text || ""; };
  // the very first box, from the welcome to the summary, with VoiceOver's double taps alone
  await tick(2000); await t.click("#wGo", 600); if (t.$("#revealWrap").hidden) await t.click("#boxbtn", 2600);
  let best = "";
  for (let i = 0; i < 5; i++) {
    await tick(1000);
    const f = cur().querySelector(".flip"), name = `Card ${i + 1} of 5${i === 4 ? ", the best pull" : ""}`;
    if (now() !== f || f.getAttribute("role") !== "button") fail(`card ${i + 1} isn't a button in focus`);
    if (f.getAttribute("aria-label") !== name + ", face down") fail(`card ${i + 1} is called ${f.getAttribute("aria-label")} before it is turned`);
    await tap(100); if (took().length) fail(`card ${i + 1} is read out before it is face up`);
    await tick(3000);
    best = only(took(), `card ${i + 1}`, x => x.up && /, (Common|Uncommon|Rare|Epic|Legendary)(, foil)?\. (New to your collection|Duplicate, \d+ parts)\./.test(x.text));
    if (f.getAttribute("aria-label") !== name + ", face up") fail(`card ${i + 1} isn't called face up`);
    if (i === 4) snap(w, "spoken last card");
    await tap(i < 4 ? 0 : 4000);
  }
  best = best.split(".")[0].replace(", foil", "");
  only(took(), "the end of the box", x => x.box && x.text.startsWith(`Best pull: ${best}. `) && x.text.includes(`You have ${Object.keys(S().owned).length} of 195.`));
  snap(w, "spoken box");
  // box 2 with a finger: hurried taps can't skip a card, a wobble is still a tap, and a short swipe or a long press isn't
  if (!now().matches("#nextPack")) fail("the summary's button isn't in focus"); await t.click(now(), 5000); took();
  w.Element.prototype.getBoundingClientRect = () => ({ left: 85, top: 180, right: 355, bottom: 558, width: 270, height: 378, x: 85, y: 180 }); // jsdom lays nothing out
  await tap(80, 60); if (cur().dataset.state !== "going") fail("a tap doesn't flip the card");
  for (let k = 0; k < 40 && !done(); k++) await tap(20, 10);
  await tap(20, 60); if (nth() !== 0) fail("a hurried tap takes the card away before it has been seen");
  await tick(1200); await tap(60, 60); if (nth() !== 1) fail("a tap on a face-up card doesn't go on to the next");
  await tap(400, 60); if (cur().dataset.state) fail("a quick double tap flips the next card as well");
  await tap(700, 60, 30); if (cur().dataset.state) fail("a short swipe flips the card");
  await tap(700, 900); if (cur().dataset.state) fail("a long press flips the card");
  await tap(3000, 90, 7, 6); if (!done() || nth() !== 1) fail("a tap with a wobble doesn't flip the card");
  await tap(600, 90, 8, -5); if (nth() !== 2 || t.$$("#reveal .slot")[1].style.transform) fail("a tap with a wobble doesn't go on to the next card");
  await tap(3000, 60); await tap(1000, 60); await tap(3000, 60); await tap(100, 60);
  await tap(100, 60); await tick(700); if (nth() !== 4 || cur().dataset.state) fail("the best pull is flipped before its moment");
  await tap(100, 60); for (let k = 0; k < 200 && !done(); k++) await tick(20);
  await tick(500); await tap(20, 60); if (t.$("#revealWrap").classList.contains("summary") || nth() !== 4) fail("a hurried tap cuts the best pull's landing short");
  await tick(1200); await tap(3000, 60); if (!t.$("#revealWrap").classList.contains("summary")) fail("a tap on the best pull doesn't end the box");
  // box 3 with Reveal all: only the end is read out, and more presses on the way change nothing
  await t.click("#nextPack", 5000); took();
  await t.key("Escape", 100); await t.key("Escape", 100); await t.key("ArrowRight", 5000);
  only(took(), "Reveal all", x => x.text.startsWith("Best pull: "));
  if (t.$$("#rTray .thumb").length !== 5) fail("Reveal all doesn't end with five cards");
  snap(w, "spoken reveal all");
  await t.click("#doneBtn", 2500);
};

// A new player at a computer, with a mouse and a keyboard.
module.exports.mouse = async ({ load, tick, rec, fail }) => {
  const MOUSE = /hover:hover/, KEY = "pedalpull.v1", seen = [];
  const save = w => JSON.parse(w.localStorage.getItem(KEY) || "{}");
  // the welcome is open before the game's code is here, and "Let's go" pressed that early is kept
  let w = await load(url, null, { media: MOUSE, before: w => {
    const d = w.document.querySelector("#welcome"); if (!d.open) fail("the welcome waits for the game's code");
    w.document.querySelector("#wGo").click(); if (!d.open || !d.dataset.early) fail("Let's go pressed early isn't kept");
  } });
  await tick(600);
  if (w.document.querySelector("#welcome").open || !save(w).welcomed) fail("Let's go pressed early doesn't close the welcome once the game is ready");
  for (const [what, hash, s] of [["a player who has opened boxes", "", { v: 1, opened: 5, packs: 3, owned: {} }], ["a link to Collection", "#collection", null]])
    await load(url + hash, s && { [KEY]: JSON.stringify(s) }, { before: w => { if (w.document.querySelector("#welcome").open) fail(`the welcome opens for ${what}`); } });
  w = await load(url, null, { media: MOUSE }); const t = tools(w, tick);
  await tick(50); if (!t.$("#welcome").open) fail("no welcome for a new player"); await t.click("#wGo", 600);

  // a box: what a screen reader can find in it, apart from what is hidden from it
  for (const m of ["setPointerCapture", "releasePointerCapture"]) w.Element.prototype[m] = () => {};
  const found = el => el.nodeType === 3 ? el.data : el.nodeType !== 1 || el.getAttribute("aria-hidden") === "true" || el.hidden ? "" :
    ["aria-label", "title", "alt"].map(a => el.getAttribute(a) || "").join(" ") + [...el.childNodes].map(found).join(" ");
  const cur = () => t.$("#reveal .slot.cur"), nth = () => +cur()?.dataset.i, up = () => cur()?.dataset.state === "done", btn = t.$("#flipBtn");
  const point = (type, x) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: 300 }); Object.defineProperty(e, "pointerId", { value: 1 }); Object.defineProperty(e, "pointerType", { value: "mouse" }); cur().querySelector(".flip").dispatchEvent(e); };
  const press = async (held, ms, dx = 0) => { point("pointerdown", 200); await tick(held); if (dx) point("pointermove", 200 + dx); point("pointerup", 200 + dx); await tick(ms); };
  // a face-down card's words are out of the page altogether, not only hidden from a screen reader
  const back = "Pedal PullStompbox collector's card", all = w.PP.pedals.map(p => p.n);
  const secret = what => {
    const down = t.$$("#reveal .slot").slice(nth() + (up() ? 1 : 0));
    for (const s of down) {
      if (s.textContent !== back) fail(`${what}: the page holds the words of a card that is face down: ${s.textContent.slice(0, 80)}`);
      const said = [s, ...s.querySelectorAll("*")].flatMap(e => ["aria-label", "title", "alt", "aria-description", "data-id", "data-read"].map(a => e.getAttribute(a) || "")).join(" ").trim();
      if (said !== s.querySelector(".flip").getAttribute("aria-label") || !/^Card \d of 5(, the best pull)?, face down$/.test(said)) fail(`${what}: a card that is face down is called ${said}`);
    }
    if (!up() && /Common|Uncommon|Rare|Epic|Legendary/.test(found(t.$("#revealWrap")).replace(/rTray.*/, "")) && !nth()) fail(`${what}: a screen reader finds the rarity of a card that is face down`);
  };
  w.Element.prototype.getBoundingClientRect = () => ({ left: 85, top: 180, right: 355, bottom: 558, width: 270, height: 378, x: 85, y: 180 }); // jsdom lays nothing out
  await t.click("#openBtn", 2600);
  if (btn.hidden || t.$("#revealAll").hidden) fail("a first box with a mouse has no Flip card or Reveal all");
  seen.push(t.$("#rHint").textContent, btn.textContent); secret("card 1");
  // the face-down card turns after the pointer and lies flat again once it has gone, or once the card turns
  const leans = () => cur().querySelector(".spin").style.rotate;
  point("pointermove", 340); await tick(400); if (!/^-?[\d.]+ [\d.-]+ 0 [1-9][\d.]*deg$/.test(leans())) fail(`a card under the pointer stays flat: ${leans()}`);
  t.$("#reveal").dispatchEvent(new w.MouseEvent("pointerleave")); await tick(1500); if (leans()) fail("a card stays turned after the pointer has left it"); point("pointermove", 340); await tick(200);
  const read = t.$("#rRead"), row = () => t.$$("#revealWrap .ractions .btn").filter(b => !b.hidden).map(b => b.id).join(" "), down = row();
  if (down !== "rRead flipBtn revealAll" || !read.disabled) fail(`the buttons under a face-down card are ${down}, Read the story ${read.disabled ? "off" : "on"}`);
  await press(60, 2000); if (!up() || leans()) fail("a click doesn't flip the card");
  if (row() !== down || read.disabled) fail("the row of buttons changes when the card turns, or Read the story stays off");
  const name = () => cur().querySelector(".nm").textContent.replace(/\u2060/g, "");
  if (!all.includes(name()) || !found(cur()).replace(/\u2060/g, "").includes(name())) fail("a card that is face up is still hidden from a screen reader");
  seen.push(t.$("#rHint").textContent, btn.textContent); secret("card 1, face up");
  await press(900, 500); if (nth() !== 1) fail("a slow click doesn't go on to the next card");
  seen.push(t.$("#rHint").textContent); secret("card 2");
  await press(1500, 2000); if (!up()) fail("a slow click doesn't flip the card");
  await press(60, 700, 40); if (nth() !== 1 && !cur()) fail("a drag ends the box"); // thrown or sprung back: both are swipes
  while (nth() < 2) await t.click(btn, 900);
  secret("card 3"); await t.click(btn, 30); if (cur().dataset.state !== "going" || btn.textContent !== "Flip card") fail("Flip card doesn't flip the card");
  await tick(2000); if (!up() || btn.textContent !== "Next card") fail("Flip card doesn't become Next card");
  await t.click(btn, 20); await t.click(btn, 600); if (nth() !== 3 || cur().dataset.state) fail("a double click on Next card flips the next one as well");
  cur().querySelector(".flip").focus(); await t.key("ArrowRight", 2000); if (!up()) fail("the right arrow doesn't flip the card in focus");
  await t.click(btn, 1500); secret("card 5"); seen.push(t.$("#rHint").textContent);
  await t.click(btn, 5000); seen.push(t.$("#rHint").textContent, btn.textContent);
  await t.click(btn, 4000); if (!t.$("#revealWrap").classList.contains("summary") || !btn.hidden) fail("See all five doesn't end the box");
  // box 2: Space, then Enter, on the card itself, and a swipe; a swipe let go too soon leaves the card down and its words out
  await t.click("#nextPack", 5000); secret("box 2");
  const keyOn = async (k, ms) => { const e = new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }); cur().querySelector(".flip").dispatchEvent(e); if (!e.defaultPrevented) fail(`${k} on the card scrolls the page`); await tick(ms); };
  for (const k of [" ", "Enter"]) { const n = nth(); await keyOn(k, 2500); if (!up() || nth() !== n) fail(`${k} doesn't flip the card`); secret(`after ${k}`); await keyOn(k, 1200); if (nth() !== n + 1) fail(`${k} doesn't go on to the next card`); }
  const swipe = async (to, ms) => { point("pointerdown", 200); for (let x = 20; x <= to; x += 20) { await tick(60); point("pointermove", 200 + x); } await tick(200); point("pointerup", 200 + to); await tick(ms); };
  await swipe(80, 900); if (cur().dataset.state) fail("a swipe let go too soon flips the card"); secret("a swipe let go too soon");
  await swipe(240, 2500); if (!up() || !all.includes(name())) fail("a swipe doesn't flip the card");
  // Reveal all: the words under the cards keep still, and the figures at the end are the final ones from their first moment
  const before = t.$("#rHint").textContent; await t.click("#revealAll", 30);
  if (!btn.hidden || !t.$("#revealWrap").classList.contains("swept")) fail("Flip card stays while every card turns");
  for (let k = 0; k < 200 && !t.$("#jNum"); k++) { if (t.$("#rHint").textContent !== before) fail("the hint changes while the cards fly over it"); await tick(10); }
  const owned = Object.keys(save(w).owned), fams = () => t.$$("#rJoin .jfam").every(c => +c.querySelector(".jfn").textContent === w.PP.pedals.filter(p => p.f === c.dataset.f && owned.includes(p.id)).length);
  if (+t.$("#jNum").textContent !== owned.length || !fams()) fail(`the summary opens on ${t.$("#jNum").textContent} pedals, with ${owned.length} in the collection`);
  await tick(4000); if (+t.$("#jNum").textContent !== owned.length || !fams()) fail("the summary's count changes after it opens");
  if (!t.$("#sCount").textContent.startsWith(`${owned.length} / `)) fail(`the case still says ${t.$("#sCount").textContent} behind the summary`);
  await t.click("#doneBtn", 2500);

  // an epic or a legendary shakes the desk once, a moment after it lands, and nothing else does; nobody who asked for less
  // motion gets that, or a card that turns after the pointer
  for (const calm of [false, true]) {
    w = await load(url, { [KEY]: JSON.stringify({ v: 1, welcomed: true, opened: 5, packs: 30, owned: {} }) }, { media: calm ? /hover:hover|reduced-motion/ : MOUSE });
    const t = tools(w, tick), RW = t.$("#revealWrap"), slot = () => t.$("#reveal .slot.cur"), tiers = new Set(); let jolts = 0, was = false;
    w.Element.prototype.getBoundingClientRect = () => ({ left: 85, top: 180, right: 355, bottom: 558, width: 270, height: 378, x: 85, y: 180 });
    new w.MutationObserver(() => { const on = RW.classList.contains("jolt"); if (on && !was) jolts++; was = on; }).observe(RW, { attributes: true });
    await tick(500); await t.click("#openBtn", 2600);
    for (let box = 0; box < 12 && !(tiers.has(true) && tiers.has(false)); box++) {
      for (let i = 0; i < 5; i++) {
        const big = slot().querySelector(".flip").classList.contains("hot"), had = jolts;
        const e = new w.MouseEvent("pointermove", { bubbles: true, clientX: 340, clientY: 300 }); Object.defineProperty(e, "pointerType", { value: "mouse" }); slot().querySelector(".flip").dispatchEvent(e); await tick(300);
        if (!slot().querySelector(".spin").style.rotate !== calm) fail(calm ? "a card turns after the pointer with reduced motion on" : "a card doesn't turn after the pointer");
        await t.key("ArrowRight", 3000); tiers.add(big);
        if (big !== /^(Epic|Legendary)/.test(slot().querySelector(".tier").textContent)) fail("the glow before the flip doesn't match the card");
        if (jolts - had !== (big && !calm ? 1 : 0) || was) fail(`${big ? "an epic or legendary" : "a smaller card"} shakes the desk ${jolts - had} times${calm ? " with reduced motion on" : ""}`);
        await t.key("ArrowRight", i < 4 ? 1200 : 4000);
      }
      await t.click("#nextPack", 5000);
    }
    if (tiers.size !== 2) fail("no epic or legendary turned up to look at");
  }
  w = await load(url, null, { media: MOUSE }); const t2 = tools(w, tick); await tick(50); await t2.click("#wGo", 600); Object.assign(t, t2);

  // the season's name, count and case change in one go, also in a page that isn't being drawn, where no animation ever ends
  const box = t.$("#boxbtn"), E = w.Element.prototype, old = E.animate; let running = 0;
  const looks = () => [box.dataset.case, t.$("#sName").textContent, t.$("#seasonLabel").textContent].join(" ");
  E.animate = () => { running++; return { finished: new Promise(() => {}), cancel() { running--; } }; };
  await t.click("#sNext", 20); if (looks() !== "0 All seasons All seasons") fail(`the words change before the case: ${looks()}`);
  await tick(2500); if (looks() !== "1 Season 1 Season 1" || running) fail(`the case waits for an animation that never ends: ${looks()}, ${running} still running`);
  E.animate = old;

  // the words in a popup's lit window: dark on light at every moment, also while the light comes on
  const css = ["1-tokens", "2-parts"].map(f => require("fs").readFileSync(`${__dirname}/../css/${f}.css`, "utf8")).join("\n");
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const dim = (h, b) => "#" + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * b)).toString(16).padStart(2, "0")).join("");
  const ink = /\.twin\{[^}]*color:(#\w{6})/.exec(css)[1], fills = [...css.matchAll(/--lit:([^;]+);/g), ...css.matchAll(/\.twin\.foil\{background:([^;]+);/g)].map(m => m[1].match(/#\w{6}/g));
  const moves = [...css.matchAll(/(\.toast\.on[^{]*)\{animation:(\w+)/g)].filter(m => !/\.lamp[^,]*$/.test(m[1])).map(m => new RegExp(`@keyframes ${m[2]} \\{([\\s\\S]*?)\\n\\}`).exec(css)[1]);
  const low = Math.min(1, ...moves.flatMap(k => [...k.matchAll(/brightness\(([\d.]+)\)/g)].map(m => +m[1])));
  const worst = Math.min(...fills.flat().map(f => { const [a, b] = [lum(dim(f, low)), lum(dim(ink, low))]; return (a + 0.05) / (b + 0.05); }));
  if (fills.length !== 3 || !moves.length || worst < 4.5) fail(`the words in a popup's window have a contrast of ${worst.toFixed(1)} at their darkest moment`);
  rec("a computer", seen.join("\n"));
};

// One sound for each menu press (tests/menu-sounds.cjs), with some pedals still to find so every kind of page is opened.
module.exports.sounds = async ({ load, tick, rec, fail, mod }) => {
  const w = await load(url), t = tools(w, tick), set = await setups(w, mod);
  await tick(2000); await t.click("#wGo", 600);
  const core = await mod("core.js"), { SFX } = await mod("sound.js");
  set.all();
  const S = () => core.S, last = Object.keys(S().owned).slice(-40);
  for (const id of last) delete S().owned[id];
  S().bb = { ...(S().bb || {}), tut: true }; core.save();
  // a box's rarity sounds: each card once, and never again once every card is face up
  const tiers = [], tier = SFX.tier; SFX.tier = n => tiers.push(n);
  S().packs = Math.max(S().packs, 2); await t.go("#packs", 300);
  await t.click("#openBtn", 2600);
  for (let i = 0; i < 4; i++) { await t.click("#reveal .slot.cur", 900); await t.click("#reveal .slot.cur", 900); }
  await t.click("#reveal .slot.cur", 1200); const one = tiers.length;
  await t.click("#revealAll", 2500);
  if (one !== 5 || tiers.length !== 5) fail(`five cards turned one by one play ${one} rarity sounds, then ${tiers.length - one} more on Reveal all`);
  tiers.length = 0; await t.click("#nextPack", 2600); await t.click("#revealAll", 2500);
  if (tiers.length !== 1) fail(`Reveal all on a new box plays ${tiers.length} rarity sounds`);
  await t.click("#doneBtn", 2500); SFX.tier = tier;
  // the recordings: every take in js/gear.js is a whole sound in sfx/menu.wav, with silence on both sides of it
  const { MENU, MENU_RATE } = await mod("gear.js"), wav = require("fs").readFileSync(__dirname + "/../sfx/menu.wav");
  const at = i => Math.abs(wav.readInt16LE(44 + i * 2)) / 32768, total = (wav.length - 44) / 2;
  if (wav.readUInt16LE(22) !== 1 || wav.readUInt32LE(24) !== MENU_RATE || wav.readUInt16LE(34) !== 16) fail("sfx/menu.wav isn't one channel of 16 bits at the rate js/gear.js names");
  for (const role in MENU) for (const [from, long] of MENU[role]) {
    let top = 0; for (let i = from; i < from + long && i < total; i++) top = Math.max(top, at(i));
    if (from < 1 || from + long >= total || at(from - 1) || at(from + long) || top < 0.3) fail(`the take of "${role}" at ${from} isn't a whole sound in sfx/menu.wav`);
  }
  rec("menu sounds", (await require("./menu-sounds.cjs")({ ...t, tick, SFX, S, fail })).join("\n"));
};

// Every plug on the Board sits on its jack. jsdom has no layout, so each drawing gets a box here: square, squeezed narrow
// as on a tall phone, and low. A browser fits the drawing of 200 by 200 inside its box and centers it. Each of the 195
// pedals takes each spot of a full board, and the start of every plug may be a pixel at most from the jack it is for.
module.exports.cables = async ({ load, tick, rec, fail, mod }) => {
  const w0 = await load(url); await tick(2000);
  const { P } = await mod("core.js"), { sockets } = await mod("pedal-art.js"), { runCables } = await mod("patch-cables.js");
  const box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top });
  const root = w0.document.createElement("div"); let plugs = 0;
  for (const [w, h] of [[70, 70], [54, 54], [51.4, 70], [47, 54], [70, 50]])
    for (let i = 0; i < P.pedals.length; i++) {
      const ps = [0, 1, 2, 3, 4].map(k => P.pedals[(i + k * 39) % P.pedals.length]);
      root.innerHTML = ps.map((_, k) => `<button class="pbslot full"><span class="gart"><svg></svg></span></button>` + (k < 4 ? `<button class="pbcab" data-link="${k}"></button>` : "")).join("");
      const at = k => box(300 - k * 69, 24, w, h), cab = k => box(at(k).left - 16, 36, 14, 44);
      root.querySelectorAll(".gart svg").forEach((e, k) => (e.getBoundingClientRect = () => at(k)));
      root.querySelectorAll(".pbcab").forEach((e, k) => (e.getBoundingClientRect = () => cab(k)));
      runCables(root, ps);
      root.querySelectorAll(".pbcab").forEach((e, k) => {
        const ends = [...e.querySelectorAll("svg > g")]; if (ends.length !== 2) return fail(`the cable from ${ps[k].id} to ${ps[k + 1].id} has ${ends.length} plugs`);
        ends.forEach((g, q) => {
          const p = ps[k + q], a = at(k + q), [, jx, jy] = sockets(p)[q ? "in" : "out"], z = Math.min(w, h) / 200, m = g.getAttribute("transform").match(/-?[\d.]+/g).map(Number);
          const off = Math.hypot(cab(k).left + m[4] - (a.left + w / 2 + (jx - 100) * z), cab(k).top + m[5] - (a.top + h / 2 + (jy - 100) * z));
          plugs++; if (off > 1) fail(`${p.id}'s ${q ? "input" : "output"} plug is ${off.toFixed(1)} px from its jack in a box of ${w} by ${h}`);
        });
      });
    }
  rec("cables", `${plugs} plugs, each on its jack`);
};

// Every pedal made and turned to foil on its page (js/make.js), in a page where nothing really moves: each movement is one a browser
// takes, the shelf is left as it was drawn, and a page closed or changed halfway loses nothing.
module.exports.making = async ({ load, tick, rec, fail, mod }) => {
  const w = await load(url); await tick(2000);
  const t = tools(w, tick), { P, S, CRAFT_COST, FOIL_MAKE } = await mod("core.js"), { openEntry } = await mod("pedal-page.js"), { MENU, MENU_RATE } = await mod("gear.js");
  const E = w.Element.prototype, old = E.animate; let on = 0, moves = 0, last = {}, who = "";
  E.animate = function (frames, o) {
    moves++; on++; let at = 0;
    frames.forEach((f, i) => { if (f.offset === undefined) return; if (!(f.offset >= at && f.offset <= 1)) fail(`${who}: step ${i} of a movement is at ${f.offset}`); at = f.offset; });
    if (/NaN|undefined|Infinity/.test(JSON.stringify(frames)) || !(o.duration > 0) || !(o.delay >= 0)) fail(`${who}: a movement can't be worked out: ${JSON.stringify([frames, o]).slice(0, 200)}`);
    const role = who.split(" ")[1]; last[role] = Math.max(last[role] || 0, o.delay + o.duration);
    return { pause() {}, play() {}, cancel() { on--; }, currentTime: 0 };
  };
  const G = w.SVGElement.prototype;
  G.getBBox = () => ({ x: 40, y: 20, width: 120, height: 150 }); G.getScreenCTM = () => ({ a: 1.2, d: 1.2, e: 10, f: 10 });
  Object.defineProperty(w.document, "timeline", { value: { get currentTime() { return w.performance.now(); } }, configurable: true });
  S.parts = 1e7; S.owned = {};
  const shelf = () => t.$("#entry .ppped").innerHTML.replace(/\bg\d+/g, "g");
  for (const p of P.pedals) {
    for (const [role, btn, cost] of [["make", "#craft", CRAFT_COST[p.t]], ["foil", "#foilBtn", FOIL_MAKE[p.t]]]) {
      who = p.id + " " + role; openEntry(p.id);
      const parts = S.parts; await t.click(btn, 200);
      if (!t.$("#entry .pprig")) fail(`${who}: nothing moves`);
      if (S.parts !== parts - cost || !S.owned[p.id] || !!S.owned[p.id].foil !== (role === "foil")) fail(`${who}: not saved as it starts`);
      if (t.$(btn)) fail(`${who}: its button is still there`);
      await tick(1500);
      if (t.$("#entry .pprig") || on) fail(`${who}: still moving after 1.7 s`);
      const now = shelf(); openEntry(p.id); if (shelf() !== now) fail(`${who}: the shelf isn't left as it is drawn`);
    }
  }
  // left halfway: closed, another pedal opened, or skipped with a tap on the shelf
  const [a, b, c] = P.pedals; for (const p of [a, b, c]) delete S.owned[p.id];
  who = a.id + " make"; openEntry(a.id); await t.click("#craft", 300); await t.click("#closeEntry", 900);
  if (t.$("#entry").open || on || !S.owned[a.id]) fail("closing halfway");
  who = b.id + " make"; openEntry(b.id); await t.click("#craft", 300); openEntry(a.id); await tick(1500);
  if (on || t.$("#entry .pprig") || !S.owned[b.id]) fail("another pedal halfway");
  who = c.id + " make"; openEntry(c.id); await t.click("#craft", 300); await t.click("#entry .ppstage", 20);
  if (on || t.$("#entry .pprig") || !S.owned[c.id]) fail("a tap on the shelf doesn't skip to the end");
  // a tap on a pedal you have shows it again and changes nothing; a foil one gets its foil too, and a second tap ends it
  const [d, e] = P.pedals.slice(3), kept = () => JSON.stringify(S); S.owned[d.id].foil = false; S.owned[a.id].foil = true; delete S.owned[e.id];
  for (const [p, ms] of [[d, 1500], [a, 2900]]) {
    who = p.id + " again"; openEntry(p.id); const was = kept(), look = shelf(), said = t.$("#toast").textContent;
    await t.click("#entry .ppped", 200); if (!t.$("#entry .pprig")) fail(`${who}: nothing moves`);
    if (p === a) { await tick(1400); if (!t.$("#entry .msheet")) fail(`${who}: no foil after the making`); await tick(1500); } else await tick(ms);
    if (on || t.$("#entry .pprig") || shelf() !== look) fail(`${who}: the shelf isn't as it was`);
    await t.click("#entry .ppped", 200); await t.click("#entry .ppped", 20); if (on || t.$("#entry .pprig")) fail(`${who}: a second tap doesn't end it`);
    if (kept() !== was || t.$("#toast").textContent !== said) fail(`${who}: it changed the save or said something`);
  }
  who = e.id + " again"; openEntry(e.id); await t.click("#entry .ppped", 50); if (on || t.$("#entry .pprig")) fail(`${who}: a pedal you don't have was made`);
  for (const r of ["make", "foil"]) if (last[r] / 1000 < MENU[r][0][1] / MENU_RATE) fail(`${r}: the picture is over before its sound`);
  E.animate = old;
  rec("making", `${P.pedals.length} pedals made and turned to foil`);
};

/* the showcase button on the open card and on a pedal's page, and the Spoiler-free shelf: no name of a pedal that hasn't been
   pulled is anywhere in Collection, its search, its family trees or the pedal's own page */
module.exports.shelf = async ({ load, tick, snap, fail }) => {
  const want = (ok, what) => { if (!ok) fail(what); };
  const owned = Object.fromEntries(["ts808", "ts9", "bm-ram", "dly-dm2"].map((id, k) => [id, { n: 1, foil: false, at: k }]));
  const w = await load(url, { "pedalpull.v1": JSON.stringify({ v: 1, welcomed: true, packs: 3, opened: 5, owned }) });
  const t = tools(w, tick), S = () => JSON.parse(w.localStorage.getItem("pedalpull.v1")), names = w.PP.pedals.filter(p => !owned[p.id]).map(p => p.n);
  await tick(500); await t.go("#collection", 300);
  const toggle = async id => {
    await t.click(`#grid [data-id="${id}"]`, 900); await t.click("#iShow", 60);
    const on = t.$("#iShow").textContent.startsWith("On showcase");
    await t.click("#iClose", 1500); return on;
  };
  for (const id of ["ts808", "ts9", "bm-ram"]) want(await toggle(id), `${id} doesn't go on the showcase from its card`);
  want(!(await toggle("dly-dm2")) && S().show.length === 3, "a full showcase takes a fourth pedal");
  want(t.$$("#shelf [data-id]").length === 3, "the showcase doesn't show what was added");
  want(!(await toggle("ts9")), "a pedal can't be taken off the showcase from its card");
  await t.click('#grid [data-id="dly-dm2"]', 900); await t.click("#iRead", 900); await t.click("#showBtn", 60);
  want(S().show.includes("dly-dm2") && t.$("#showBtn").classList.contains("on"), "a pedal's page doesn't put it on the showcase");
  await t.click("#closeEntry", 900);
  await t.click("#gear", 300); await t.click("#spoilSet", 300); want(S().spoilerFree === true, "the Spoiler-free shelf isn't saved");
  await t.click("#settings [data-close]", 600);
  const told = el => {
    const at = new Set([...el.querySelectorAll("*")].flatMap(e => [e.getAttribute("aria-label"), e.children.length ? "" : e.textContent]));
    return names.filter(n => at.has(n));
  };
  want(!told(t.$("#grid")).length, `Collection still names ${told(t.$("#grid")).slice(0, 3).join(", ")}`);
  const find = async q => {
    t.$("#fq").value = q; t.$("#fq").dispatchEvent(new w.Event("input", { bubbles: true }));
    await tick(500); return t.$$("#grid [data-id]").length;
  };
  want(!(await find(names[0])) && (await find("#001")) === 1, "a hidden name can be searched for, or its number can't"); await find("");
  await t.click('#grid [data-id="ts-od855"]', 900);
  want(t.$(".pptag h2").textContent === "#001" && !told(t.$("#entry")).length, "the page of a pedal not pulled yet gives its name away");
  await t.click("#closeEntry", 900); await t.go("#families", 300);
  for (const b of t.$$("#fams [data-f]")) { await t.click(b, 60); if (told(t.$("#tree")).length) fail(`the ${b.dataset.f} tree names ${told(t.$("#tree"))[0]}`); }
  snap(w, "spoiler-free shelf");
  await t.click("#gear", 300); await t.click("#spoilSet", 300); await t.click("#settings [data-close]", 600);
  want(told(t.$("#tree")).length, "names don't come back when the setting is switched off");
};
