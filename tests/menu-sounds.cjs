// One press, one sound. Presses its way through the menus and checks which sound each press asks for (js/gear.js, MENU):
// one role for a menu press, nothing for a press that changes nothing or for a screen left by the browser's Back, and only the
// bigger sound where one answers the press. It takes the page's own helpers, so it runs in jsdom (tests/scenario.cjs) and in a browser.
module.exports = async ({ $, $$, click, go, tick, SFX, S, fail }) => {
  const heard = [], ui = SFX.ui, play = SFX.play, seen = [];
  SFX.ui = function (r) { heard.push(r); return ui.call(this, r); };
  SFX.play = function (n, o) { heard.push("#" + n + (o && o.delay ? "+" : "")); return play.call(this, n, o); };
  const event = (el, type, o) => el.dispatchEvent(new ($("body").ownerDocument.defaultView.Event)(type, o));
  const want = async (what, press, sounds) => {
    heard.length = 0;
    if ((await press()) === false) return fail(`${what}: nothing to press`);
    const got = heard.join(" "); seen.push(`${what}: ${got || "silent"}`);
    if (got !== sounds) fail(`${what} plays "${got || "nothing"}", not "${sounds || "nothing"}"`);
  };
  const on = (s, ms = 350) => () => click(s, ms);
  const esc = s => async () => { event($(s), "cancel", { cancelable: true }); await tick(600); };
  // a link's own step to the next screen is done by hand, as jsdom doesn't follow it
  const link = (s, h) => async () => { const ok = await click(s, 20); await go(h, 300); return ok; };
  await go("#packs", 300);
  // tabs, and what isn't a press
  await want("the Collection tab", link('nav a[href="#collection"]', "#collection"), "tab");
  await want("the tab you are on", on('nav a[href="#collection"]'), "");
  await want("Family trees", link('#v-collection .colseg a[href="#families"]', "#families"), "tab");
  await want("the browser's Back", () => go("#collection", 300), "");
  // Collection
  await want("a family plate", on("#sets [data-set]", 600), "#stomp #shelf+");
  await want("the same plate again", on("#sets [data-set]", 600), "#stomp #shelf+");
  await want("a drop-down", async () => { $("#fs").value = "name"; event($("#fs"), "input", { bubbles: true }); await tick(600); }, "detent #shelf+");
  const own = $$("#grid [data-id]").find(b => S().owned[b.dataset.id]), miss = $$("#grid [data-id]").find(b => !S().owned[b.dataset.id]);
  await want("a card you own", on(own, 900), "open");
  // where the picture can't be drawn (jsdom has no canvas) the share view shuts itself, with "no" after "open"
  const drawn = async () => { const ok = await click("#iShare", 1500); if ($("#share").hidden && heard[1] === "no") heard.pop(); return ok; };
  await want("Share", drawn, "open");
  if (!$("#share").hidden) await want("closing Share", on("#shClose"), "close");
  await want("closing the card", on("#iClose", 900), "close");
  await click(own, 900);
  await want("Read the story", on("#iRead", 900), "open");
  await want("Add to showcase", on("#showBtn"), "on");
  await want("Remove from showcase", on("#showBtn"), "off");
  await want("a lineage link", on("#entry [data-go]"), "press");
  await want("closing the page", on("#closeEntry", 20), "close");
  await want("Close again on its way out", on("#closeEntry", 600), "");
  if (miss) { await want("a card you don't own", on(miss, 900), "open"); 
    S().parts = 1e5; await want("Make it for parts", on("#craft", 1600), "#make");
    await want("the knob", on('#entry [data-stop="play"]'), "detent"); await want("Make it foil", on("#foilBtn", 1600), "#foil");
    await want("Escape on a page", esc("#entry"), "close"); }
  const others = Object.keys(S().owned).filter(id => id !== own.dataset.id).slice(0, 3);
  if (others.length === 3) {
    S().show = others;
    await click(own, 900); await click("#iRead", 900); await want("a full showcase", on("#showBtn"), "no"); await click("#closeEntry", 600);
    S().show = [];
  }
  await go("#picks", 300);
  if ($("#pickCase [data-pick]")) {
    await want("a pick", on("#pickCase [data-pick]"), "open");
    if ($("#psCarry")) await want("carrying it", on("#psCarry"), "on");
    await want("closing the pick", on("#pickSheet [data-close]", 600), "close");
  }
  // Settings and the sheets
  await go("#packs", 400);
  await want("the gear", on("#gear"), "open");
  await want("Look", on("#theme"), "detent"); await click("#theme"); await click("#theme");
  await want("a row that opens", on(".setabout summary", 100), "open");
  await want("a code that isn't a backup", async () => { $("#bkText").value = "nonsense"; return click("#bkRead", 100); }, "no");
  await want("Sound off", on("#mute"), "");
  await want("Sound on", on("#mute"), "on");
  await want("What's in a box", on("#setOdds"), "open");
  await want("closing the odds", on("#closeOdds", 600), "close");
  await click("#gear", 300); await want("Close on a sheet", on("#settings [data-close]", 600), "close");
  await click("#gear", 300); await want("Escape on a sheet", esc("#settings"), "close");
  await want("the next season", on("#sNext", 900), "detent");
  await want("the season it is on", on('#seasons [aria-checked="true"]'), "");
  await want("the Legendary dial", on('[data-dial="goals"]'), "open");
  const inside = $('#goalsSheet a[href^="#"]');
  if (inside) await want("a link inside a sheet", on(inside, 600), "press");
  else await click("#goalsSheet [data-close]", 600);
  await go("#packs", 300);
  await want("a dial that goes to Challenges", link('[data-dial="quiz"]', "#challenges"), "press");
  // Board
  S().board = []; await go("#board", 400);
  for (const f of $$("#v-board [data-fam]")) { if ($$(".pbtile:not(.used)").length > 5) break; await click(`#v-board [data-fam="${f.dataset.fam}"]`, 60); }
  await want("a family plate here", on("#v-board [data-fam][aria-pressed=true]"), "#stomp");
  await want("a pedal onto the board", on(".pbtile:not(.used)"), "#plug");
  await want("a second pedal", on(".pbtile:not(.used)"), "#plug");
  await want("picking one", on('.pbslot[data-slot="0"]'), "detent");
  await want("swapping it", on('.pbslot[data-slot="1"]'), "press");
  for (let n = -1; $(".pbtile:not(.used)") && S().board.length !== n; ) { n = S().board.length; await click(".pbtile:not(.used)", 60); }
  if ($(".pbtile:not(.used)")) await want("a full board", on(".pbtile:not(.used)"), "no");
  S().board = [];
  // games: the menus around them, and one sound at the start of a match
  await go("#play", 300);
  await want("a poster", link('.poster[href="#gigs"]', "#gigs"), "press");
  await want("a gig", on("[data-gig]"), "open");
  if ($(".gtile:not(.used)")) { await want("a pedal for the gig", on(".gtile:not(.used)"), "#plug"); await want("taking it off", on(".gtile.used"), "#unplug"); }
  await want("the rules", on("#gHelp"), "open");
  await want("closing them", on("#gHelpX"), "close");
  await want("back to the gigs", on("#gBack"), "close");
  await want("back to Play", link('#v-gigs a[href="#play"]', "#play"), "close");
  await go("#battle", 400);
  await want("How to play", on("#bbHow"), "open");
  await want("its next page", on("#bbGuideNext"), "detent");
  await want("closing it", on("#bbGuideX"), "close");
  if ($("[data-band]")) {
    await want("starting a match", on("[data-band]", 60), "#stomp");
    await want("ending the swaps", on("#bbStart", 100), "#stomp");
  }
  // claims, and the answers in the quiz and the two games like it: right or wrong is up to the draw, so either will do
  const answer = async (what, press, before = "") => {
    heard.length = 0;
    if ((await press()) === false) return fail(`${what}: nothing to press`);
    const got = heard.join(" "), all = ["#right", "#wrong"].map(x => (before + " " + x).trim());
    seen.push(`${what}: answered`);
    if (!all.some(x => got === x)) fail(`${what} plays "${got || "nothing"}", not "${all.join('" or "')}"`);
  };
  const E = $("body").ownerDocument.defaultView.Element.prototype, still = !E.animate;
  if (still) E.animate = () => ({ finished: Promise.resolve(), cancel() {} }); // jsdom can't animate
  S().lastDaily = "2020-01-01"; await go("#play", 200); await go("#packs", 400);
  await want("the daily box", $("#ctaClaim") ? on("#ctaClaim") : async () => { await click('[data-dial="goals"]', 300); return click("#claimDaily"); }, "#claim");
  S().claimed = {}; await go("#challenges", 400);
  if ($("[data-claim]:not([disabled])")) await want("a challenge claimed", on("[data-claim]:not([disabled])", 1500), "#claim");
  await want("a pin pressed", on("[data-pin]"), "detent");
  await answer("the quiz", on("#quiz [data-o]"));
  await want("its next question", on("#nextQ"), "press");
  await go("#crate", 400);
  await want("starting Crate Dig", on("#cdGo"), "#stomp");
  await answer("a pedal shelved", on(".cdslot", 900), "press");
  await go("#mystery", 400);
  await want("starting Mystery Pedal", on("#mpGo"), "#stomp");
  await want("another clue", on("#mpClue"), "on");
  await answer("a guess", on("[data-guess]:not([disabled])"));
  if (still) delete E.animate;
  SFX.ui = ui; SFX.play = play;
  return seen;
};
