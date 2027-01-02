/* Pedal Pull: the case and the card reveal.
   Rolling a box, lifting the lid, flipping and throwing cards, the end-of-box summary, family complete,
   daily boxes, goals and the odds sheet. */
import {
  $,
  BONUS_EVERY,
  byId,
  closeAnimated,
  covered,
  CRAFT_COST,
  DAILY_BANK,
  DAY_PARTS,
  DUP_PARTS,
  esc,
  famBonus,
  famById,
  FOIL_BONUS,
  FOIL_CHANCE,
  FOIL_DUP_X,
  FOIL_MAKE,
  GUARANTEE,
  holdStats,
  MISSING_FIRST,
  ODDS,
  ordinal,
  P,
  pad,
  parseYmd,
  PITY,
  playRolls,
  QUIZ_DAILY,
  QUIZ_PARTS,
  roll,
  S,
  save,
  setNum,
  stats,
  syncLock,
  TIERS,
  toast,
  today,
  tween,
  UNLOCKS,
  WEEK_BOXES
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, card, sayName } from "./pedal-art.js";
import { earnPick, PICK_ERA_OF, pickGot } from "./picks.js";
import { renderFamilies, setCurFam } from "./collection.js";
import {
  bump,
  CHALLENGES,
  claimChallenge,
  dailyQuiz,
  dayChal,
  dayReady,
  quizNext,
  rotById,
  rotVal,
  SET_PARTS,
  setNow,
  weekChal,
  weekReady
} from "./challenges.js";
import { dlg, drawingOn, openEntry, unlockName } from "./pedal-page.js";

/* ---------- packs ---------- */
function pickTier(w) {
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r < 0) return i;
  }
  return 0;
}
/* Season cases: 0 opens every season, a number opens only that season's pedals. The odds stay the same.
   Mixed seasons: each season has a family for every Battle row, so any case gives a playable deck. */
const seasonNum = p => famById[p.f]?.season || 1;
const inTin = p => !S.season || seasonNum(p) === S.season;
/* Missing first: half the time, card 5 picks from the pedals of its rarity you don't own yet.
   Cards 1 to 4 stay fully random. If you own every pedal of that rarity in the case, it picks from all of them. */
/* Missing foils: once you own every pedal of that rarity in the case, a foil card 5 looks among the ones you don't
   have in foil yet, the same half of the time. */
function pickPedal(t, missingFirst, foil) {
  let pool = P.pedals.filter(p => p.t === t && inTin(p));
  if (!pool.length) pool = P.pedals.filter(p => p.t === t);
  if (missingFirst && Math.random() < MISSING_FIRST) {
    const miss = pool.filter(p => !S.owned[p.id]);
    if (miss.length) pool = miss;
    else if (foil) {
      const nofoil = pool.filter(p => !S.owned[p.id].foil);
      if (nofoil.length) pool = nofoil;
    }
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
function rollPack() {
  const tiers = [pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(GUARANTEE)];
  // the legendary guarantee: after PITY boxes in a row with no legendary, card 5 is legendary
  if ((S.dry || 0) >= PITY && !tiers.includes(4)) tiers[4] = 4;
  return tiers
    .map((t, i) => {
      const foil = Math.random() < FOIL_CHANCE;
      return { id: pickPedal(t, i === 4, foil).id, foil };
    })
    .sort((a, b) => byId[a.id].t - byId[b.id].t);
}
const SEASONS = Math.max(...P.families.map(f => f.season || 1)); // two mixed seasons
// a case saved as a season that no longer exists opens every season (saved with the next save)
if ((S.season || 0) > SEASONS) S.season = 0;
const seasonCounts = {};
for (let n = 1; n <= SEASONS; n++) seasonCounts[n] = P.pedals.filter(p => seasonNum(p) === n).length;
const famList = n =>
  P.families
    .filter(f => (f.season || 1) === n)
    .map(f => f.n)
    .join(", ");
const tinName = () => (S.season ? "Season " + S.season : "All seasons");
/* Each season has its own guitar case, in the looks of its legendary pedal (drawn by scripts/cases.js, one picture per
   case, and stood up in 3D by css/3-shell.css, which goes by data-case on the case's button). The other cases' pictures
   are fetched once the page has settled, so each is there by the time you turn to it. */
const casePics = [];
const casePic = n => (casePics[n] ||= Object.assign(new Image(), { src: `assets/case-${n}.webp` }));
// done when the picture can be drawn at once; a picture that can't be had never holds a slide up
const caseReady = n => Promise.resolve(casePic(n).decode?.()).catch(() => {});
(window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => {
  for (let n = 0; n <= SEASONS; n++) casePic(n);
});
const ownedIn = n => P.pedals.filter(p => (!n || seasonNum(p) === n) && S.owned[p.id]).length,
  allIn = n => (n ? seasonCounts[n] : P.pedals.length);
export function renderSeason() {
  const el = $("#seasons");
  if (!el) return;
  el.querySelectorAll("[data-season]").forEach(b => {
    const n = +b.dataset.season,
      on = (S.season || 0) === n;
    b.setAttribute("aria-checked", on);
    b.tabIndex = on ? 0 : -1;
    b.disabled = tearing;
  });
  const n = S.season || 0;
  $("#seasonNote").textContent =
    `${n ? `Season ${n}: ${famList(n)}.` : "Every pedal from every season."} You have ${ownedIn(n)} of ${allIn(n)}.`;
  // while the case slides to the next season, the new case's look and name wait until the old one is out of view
  if (!slide) applyCase(n);
  // the arrows either side of the case name the case they go to
  const nm = k => (k ? "Season " + k : "All seasons");
  [
    ["#sPrev", -1],
    ["#sNext", 1]
  ].forEach(([id, k]) => {
    const b = $(id);
    if (!b) return;
    b.disabled = tearing;
    b.setAttribute("aria-label", `${k < 0 ? "Previous" : "Next"} case: ${nm((n + k + SEASONS + 1) % (SEASONS + 1))}`);
  });
}
/* which season's case it is: its picture and colours, and everywhere its name and count stand. They change in one go, so
   the words never name a case that isn't there yet */
let countOf; // the case whose count is showing
function applyCase(n) {
  if (boxbtn.dataset.case !== String(n)) boxbtn.dataset.case = n;
  const put = (id, text) => {
    const el = $(id);
    if (el && el.textContent !== text) el.textContent = text;
  };
  put("#sName", tinName());
  // the count rolls when this case's own number changes; another case simply shows its own
  const count = $("#sCount"),
    text = `${ownedIn(n)} / ${allIn(n)} collected`;
  if (countOf === n) setNum(count, text);
  else {
    put("#sCount", text);
    roll(count, text);
  }
  countOf = n;
  put("#seasonLabel", tinName());
  put("#packEyebrow", tinName() + " · Box opening");
}
/* Switching season slides the case off to one side and the next season's case in from the other, turning a little as
   it goes, like cases along a shelf: a later season comes in from the right, an earlier one from the left. The case
   changes while it is out of view, and the case's area clips it at its sides (css/3-shell.css), so it slides
   out of sight rather than over the page. Only the scene and its shadow move (translate and rotate), so the case stays
   3D, and nothing else on the case changes for a slide (switching a mask on for it made the page shake on iPhone).
   Opening the case, or switching again, ends a slide at once. Reduced motion swaps the case with no slide.
   A page that isn't being drawn (a tab behind another window, a computer under load) can hold an animation back for as long
   as it likes, so a timer goes along with each half: late ms after it should have ended, the slide goes on without it. */
const SLIDE = { out: 230, in: 430, turn: 18, wait: 700, late: 150 };
let slide = null;
function endSlide() {
  if (!slide) return;
  slide.anims.forEach(a => a.cancel());
  slide = null;
  applyCase(S.season || 0);
}
function slideTin(dir) {
  endSlide();
  const scene = boxbtn.querySelector(".scene"),
    shadow = boxbtn.querySelector(".boxshadow");
  if (RM.matches || !scene || !scene.animate) return applyCase(S.season || 0);
  const d = Math.round(boxbtn.clientWidth / 2 + 150),
    me = (slide = { anims: [] });
  const go = (from, to, ms, easing) =>
    [scene, shadow].filter(Boolean).map((el, i) => {
      const k = [from, to].map(([x, r]) =>
        i ? { translate: `${x}px 0` } : { translate: `${x}px 0`, rotate: `y ${r}deg` }
      );
      const a = el.animate(k, { duration: ms, easing, fill: "forwards" });
      a.finished.catch(() => {}); // a cancelled slide is not an error
      me.anims.push(a);
      return a;
    });
  const wait = ms => new Promise(r => setTimeout(r, ms)),
    ended = (anims, ms) => Promise.race([anims[0].finished, wait(ms + SLIDE.late)]);
  // the next case waits out of view until its picture is ready to draw, though not for long
  const pic = Promise.race([caseReady(S.season || 0), wait(SLIDE.wait)]);
  const gone = ended(go([0, 0], [-dir * d, -dir * SLIDE.turn], SLIDE.out, "cubic-bezier(.55,0,.8,.3)"), SLIDE.out);
  Promise.all([gone, pic]).then(
    () => {
      if (slide !== me) return;
      me.anims.forEach(a => a.cancel());
      me.anims = [];
      applyCase(S.season || 0);
      ended(go([dir * d, dir * SLIDE.turn], [0, 0], SLIDE.in, "cubic-bezier(.2,.85,.3,1.08)"), SLIDE.in).then(
        () => {
          if (slide === me) endSlide();
        },
        () => {}
      );
    },
    () => {}
  );
}
// dir: 1 when the new season comes after the old one (it slides in from the right), -1 when it comes before
function setSeason(n, dir) {
  if (tearing || (S.season || 0) === n) return;
  dir = dir || (n > (S.season || 0) ? 1 : -1);
  endSlide(); // a slide still running finishes first, so the case that slides out is the one you were looking at
  S.season = n;
  pendingPulls = null;
  save();
  SFX.ui("detent");
  slideTin(dir);
  renderSeason();
}
$("#seasons").addEventListener("click", e => {
  const b = e.target.closest("[data-season]");
  if (b) setSeason(+b.dataset.season);
});
/* the arrows either side of the case go round the cases in order: All, Season 1, 2, 3 and back to All */
const stepSeason = k => setSeason(((S.season || 0) + k + SEASONS + 1) % (SEASONS + 1), k);
$("#sPrev").addEventListener("click", () => stepSeason(-1));
$("#sNext").addEventListener("click", () => stepSeason(1));
// a mouse or the focus on an arrow or a dot fetches the case it goes to, so its picture is ready before the press
const headFor = e => {
  const b = e.target.closest?.("#sPrev, #sNext, #seasons [data-season]");
  if (!b) return;
  const k = { sPrev: -1, sNext: 1 }[b.id];
  caseReady(k ? ((S.season || 0) + k + SEASONS + 1) % (SEASONS + 1) : +b.dataset.season);
};
["pointerover", "focusin"].forEach(t => $(".boxstage").addEventListener(t, headFor));
$("#seasons").addEventListener("keydown", e => {
  const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (!k) return;
  e.preventDefault();
  const n = ((S.season || 0) + k + SEASONS + 1) % (SEASONS + 1);
  setSeason(n, k);
  $(`#seasons [data-season="${n}"]`)?.focus();
});
export let current = [],
  before = null;
/* the next box is rolled a moment early, as the lid starts to lift, so the case's light can hint at the best card
   inside */
let pendingPulls = null,
  wishFound = "";
function nextPulls() {
  if (!pendingPulls) pendingPulls = [0, 1, 2, 3, 4].map(t => { const a = P.pedals.filter(p => p.t === t); return { id: a[Math.floor(Math.random() * a.length)].id, foil: false }; }); // test copy
  return pendingPulls;
}
function openPack() {
  if (S.packs < 1) return false;
  const pulls = nextPulls();
  pendingPulls = null;
  before = { own: Object.keys(S.owned).length };
  S.packs--;
  S.opened++;
  current = pulls.map(x => {
    const p = byId[x.id],
      had = S.owned[x.id];
    if (had) {
      const pay = DUP_PARTS[p.t] * (x.foil ? FOIL_DUP_X : 1); // a foil duplicate pays double
      had.n++;
      if (x.foil) had.foil = true;
      S.parts += pay;
      const un = UNLOCKS.find(u => u.n === had.n);
      return { ...x, dup: true, parts: pay, unlock: un ? { n: had.n, t: unlockName(p, un) } : null };
    }
    S.owned[x.id] = { n: 1, foil: x.foil, at: Date.now(), nw: 1 };
    return { ...x, dup: false };
  });
  S.dry = pulls.some(x => byId[x.id].t === 4) ? 0 : (S.dry || 0) + 1;
  bump("open");
  bump("unc", current.filter(x => byId[x.id].t === 1).length);
  bump("newp", current.filter(x => !x.dup).length);
  if (S.wish && S.owned[S.wish]) {
    wishFound = S.wish;
    S.wish = "";
  }
  checkFamilies();
  save();
  return true;
}
const famPick = {}; // the pick each family finished this visit gave, shown when it is celebrated
export function checkFamilies() {
  S.foilDone = S.foilDone || {};
  for (const f of P.families) {
    const all = P.pedals.filter(p => p.f === f.id);
    if (!S.famDone[f.id] && all.every(p => S.owned[p.id])) {
      S.famDone[f.id] = 1;
      S.packs += famBonus(f.id);
      // and a pick from the era the family's sound comes from, by its first pedal's year
      famPick[f.id] = earnPick("fam", { era: PICK_ERA_OF(Math.min(...all.map(p => p.y || 9999))) });
      famQueue.push(f.id); // celebrated once the cards are out (see celebrate)
    }
    // the foil set: every pedal of the family owned in foil
    if (!S.foilDone[f.id] && all.every(p => S.owned[p.id]?.foil)) {
      S.foilDone[f.id] = 1;
      S.packs += FOIL_BONUS;
      famQueue.push("foil:" + f.id);
    }
  }
}
export const famFoil = fid => {
  const all = P.pedals.filter(p => p.f === fid);
  return { got: all.filter(p => S.owned[p.id]?.foil).length, all: all.length };
};
export const allFoils = () => P.pedals.filter(p => S.owned[p.id]?.foil).length;

/* Family complete: finishing a family gets its own moment once the box's cards are out:
   the whole family fans out, then the bonus boxes drop in. It waits while a pedal sheet is open or a box is
   mid-reveal. */
export const famQueue = [],
  FD = $("#famDone");
let famTimer = 0;
export function celebrateSoon(ms) {
  clearTimeout(famTimer);
  famTimer = setTimeout(celebrate, ms);
}
function celebrate() {
  if (!famQueue.length || !FD.hidden) return;
  if ($("#entry").open || tearing || (!RW.hidden && !RW.classList.contains("summary"))) return; // tried again later
  const q = famQueue.shift(),
    isFoil = q.startsWith("foil:"),
    f = famById[isFoil ? q.slice(5) : q];
  if (!f) return;
  const list = P.pedals.filter(p => p.f === f.id),
    n = list.length,
    bonus = isFoil ? FOIL_BONUS : famBonus(f.id);
  const spread = Math.min(76, (n - 1) * 12),
    step = n > 1 ? spread / (n - 1) : 0;
  const fanEnd = 250 + n * 45 + 500,
    tinsAt = fanEnd + 50,
    doneAt = tinsAt + bonus * 150 + 450;
  const sec = ms => (RM.matches ? 0 : ms / 1000).toFixed(2) + "s";
  FD.innerHTML =
    `<p class="eyebrow">${isFoil ? "Foil set complete" : "Family complete"}</p><h2 id="fdTitle">${esc(f.n)}</h2>` +
    `<div class="ffan" aria-hidden="true">` +
    list
      .map(
        (p, i) =>
          `<div class="fcard${isFoil ? " foil" : ""}" style="--i:${i};--r:${(-spread / 2 + i * step).toFixed(1)}` +
          `deg;--g:var(--t${p.t})">${art(p)}</div>`
      )
      .join("") +
    `</div>` +
    `<p class="fstory" style="--sd:${sec(fanEnd - 200)}">` +
    (isFoil
      ? `All ${n} ${esc(f.n)} pedals are foil now, so the family gets a gold foil badge.`
      : `You found all ${n} pedals, so the family's full story is unlocked.`) +
    `</p>` +
    `<div class="ftins" aria-hidden="true" style="--td:${sec(tinsAt)}">` +
    Array.from({ length: bonus }, (_, i) => `<span class="ftin" style="--i:${i}"></span>`).join("") +
    `</div>` +
    `<p class="fplus" style="--pd:${sec(doneAt - 250)}">+${bonus} boxes</p>` +
    (!isFoil && famPick[f.id]
      ? `<div class="fpick" style="--pd:${sec(doneAt - 250)}">${pickGot(famPick[f.id])}</div>`
      : "") +
    `<div class="row" style="--pd:${sec(doneAt - 250)}"><button class="btn" id="fdRead">${isFoil ? "See the family" : "Read the story"}` +
    `</button><button class="btn ghost" id="fdOk">Keep going</button></div>`;
  FD.classList.remove("leaving");
  FD.hidden = false;
  FD.dataset.f = f.id;
  syncLock();
  SFX.tier(3);
  buzz([20, 40, 30]);
  if (!RM.matches) {
    setTimeout(() => {
      if (!FD.hidden) {
        SFX.fan();
        burst("var(--gold)");
      }
    }, 300);
    for (let i = 0; i < bonus; i++)
      setTimeout(
        () => {
          if (!FD.hidden) {
            SFX.clank(0.55);
            buzz(10);
          }
        },
        tinsAt + i * 150 + 340
      );
  }
  stats();
  try {
    $("#fdOk").focus({ preventScroll: true });
  } catch (e) {}
}
function closeFam(toStory) {
  if (FD.hidden || FD.classList.contains("leaving")) return;
  const id = FD.dataset.f;
  const done = () => {
    FD.hidden = true;
    FD.classList.remove("leaving");
    FD.innerHTML = "";
    syncLock();
    if (toStory) {
      setCurFam(id);
      if (!RW.hidden) showStage();
      if (location.hash === "#families") renderFamilies();
      else location.hash = "#families";
      scrollTo({ top: 0 });
      // a card that finished the family and its foil set too: the foil moment follows once the story is on screen
      if (famQueue.length) celebrateSoon(1200);
    } else if (famQueue.length) celebrateSoon(250);
    else if (!RW.hidden) {
      try {
        ($("#nextPack").hidden ? $("#doneBtn") : $("#nextPack")).focus({ preventScroll: true });
      } catch (e) {}
    }
  };
  SFX.ui(toStory ? "open" : "press");
  if (RM.matches) done();
  else {
    FD.classList.add("leaving");
    setTimeout(done, 240);
  }
}
FD.addEventListener("click", e => {
  if (e.target.closest("#fdRead")) closeFam(true);
  else if (e.target.closest("#fdOk") || e.target === FD) closeFam(false);
});
document.addEventListener(
  "keydown",
  e => {
    if (e.key === "Escape" && !FD.hidden && !document.querySelector("dialog[open]")) {
      e.stopImmediatePropagation();
      closeFam(false);
    }
  },
  true
);

export const boxbtn = $("#boxbtn");
let tearing = false;
export const RM = matchMedia("(prefers-reduced-motion: reduce)");
/* every wait in the box and the reveal, in milliseconds, in one place.
   The turns and glows themselves are drawn by the stylesheet (--turn, --glow-in and the rest in :root),
   so a change to a beat here usually wants its partner there. */
export const TIMING = {
  // shake, lid, rise, reveal
  // again: "Open another" skips the shake, so a run of boxes gets to the cards sooner
  box: {
    tap: [0, 420, 1050, 1900],
    lifted: [0, 0, 620, 1480],
    again: [0, 0, 380, 1000],
    reduced: [0, 0, 0, 250],
    fadeBefore: 180, // the case starts fading this long before the reveal fades in over it, so the two overlap
    reset: 380 // the case goes back to shut once the reveal covers it
  },
  hush: 90, // lights out before an epic or legendary best pull lands
  // an epic or legendary hits: everything about the card holds still for `hold` (--impact in css/1-tokens.css), on the
  // first beat of its sound, then lets go as the desk shakes
  impact: { hold: 100, shake: 320 },
  // Done or Open another: what is on the reveal goes first (120 ms), then its background, so the Boxes screen never shows
  // through the cards (#revealWrap.leaving in css/4-cards.css). rolls: when the numbers that changed start to count
  leave: 240,
  rolls: 200,
  swipeWait: 0,
  tapWait: 120, // a tap waits a moment so nothing hints at the rarity early
  faceUp: { common: 300, normal: 480, best: 760 }, // turn finishes, then the glow, sound and story come in
  seen: { common: 400, normal: 650, best: 1000 }, // before a tap may go on: --glow-in, --best-land and best.flash
  springBack: 520,
  toSummary: 280,
  best: { lock: 650, shimmer: 180, flash: 900, goldBurst: 260 },
  revealAll: { step: 160, end: 200 },
  sayBox: 700, // after the summary's button has been read
  summary: { glide: 560, stagger: 28, fade: 420, fadeDelay: 160 },
  inspectClose: 420, // big card flies home and hands over to the grid card
  entryOpen: 480, // the pedal page grows out of the tapped card (growEntry)
  entryClose: 240 // and shrinks back into it when it closes (js/pedal-page.js)
};
/* Case hint: the light flickers in the colour of the best card's rarity as the lid comes up */
function caseHint() {
  if (S.packs < 1) return;
  const best = nextPulls().reduce((m, x) => Math.max(m, byId[x.id].t), 0);
  boxbtn.style.setProperty("--lc", `var(--t${best})`);
  // not "hint": .boxstage .hint is the line of text under the case, and the case took its absolute position
  boxbtn.classList.add("lchint");
}
function tear(lifted) {
  if (tearing || !FD.hidden) return;
  endSlide();
  if (S.packs < 1) {
    SFX.ui("no");
    toast("No boxes left. Claim your daily box or finish a challenge.");
    return;
  }
  caseHint();
  tearing = true;
  SFX.settle(0.6); // the last reveal may still be ringing
  boxbtn.disabled = true;
  $("#openBtn").disabled = true;
  renderSeason();
  const again = lifted === "again";
  lifted = lifted === true;
  // a lid lifted by hand skips the shake: it is already on its way open
  const steps = RM.matches
    ? TIMING.box.reduced
    : lifted
      ? TIMING.box.lifted
      : again
        ? TIMING.box.again
        : TIMING.box.tap;
  const at = (ms, fn) => setTimeout(fn, ms);
  if (again) boxbtn.classList.add("again"); // the cards rise faster too, so they fan out before the case fades
  if (!lifted && !again)
    at(steps[0], () => {
      boxbtn.classList.add("shake");
      SFX.latches();
      buzz(15);
    });
  at(steps[1], () => {
    boxbtn.classList.remove("shake");
    boxbtn.classList.add("open");
    if (!lifted) {
      SFX.lid();
      buzz(25);
    }
  });
  at(steps[2], () => {
    boxbtn.classList.add("rise");
    SFX.shimmer();
  });
  at(steps[3] - TIMING.box.fadeBefore, () => {
    if (!RM.matches) boxbtn.classList.add("fade");
  });
  at(steps[3], () => {
    tearing = false;
    // the reveal fades in over the fading case; the case shuts again only once it is covered
    const shut = () => {
      if (!tearing) boxbtn.className = "boxbtn";
    };
    if (RM.matches) shut();
    else setTimeout(shut, TIMING.box.reset);
    renderSeason();
    // the big button and the header's Parts stay as they are while they can still be seen behind the reveal
    const wake = () => {
      holdStats(false);
      if (tearing) return;
      boxbtn.disabled = S.packs < 1;
      $("#openBtn").disabled = S.packs < 1 && !dailyWaiting();
    };
    holdStats(true);
    try {
      openPack();
      showReveal();
    } finally {
      if (RM.matches) wake();
      else setTimeout(wake, TIMING.box.reset);
    }
  });
}
let liftNoClick = 0;
boxbtn.addEventListener("click", () => {
  if (Date.now() < liftNoClick) return;
  tear();
});
/* the one big button under the case: opens a box when the case has one, claims the daily box when the case is empty and
   today's box is waiting, and shows the time to the next box otherwise */
$("#openBtn").addEventListener("click", () => {
  if (S.packs >= 1) tear();
  else if (dailyWaiting()) claimDaily();
});
/* push the lid up with your thumb: stiff for the first LIFT.stiff px, then it pops free and follows.
   Past the line (or flicked up), it swings open; short of it, it drops shut. A tap still opens the case. */
const LIFT = { stiff: 18, pop: 7, travel: 150, open: 118, line: 0.45, flick: 0.7 };
const lift = { on: false };
// the parts that follow the thumb: only these are told the lid's angle, never the whole case (css/3-shell.css)
const LIFTS = [".hinge", ".scene", ".boxglow", ".boxshadow"].map(s => boxbtn.querySelector(s));
const liftTo = ang =>
  LIFTS.forEach(({ style }) => {
    if (ang === null) return (style.removeProperty("--lid"), style.removeProperty("--lp"));
    style.setProperty("--lid", ang.toFixed(1) + "deg");
    style.setProperty("--lp", (ang / LIFT.open).toFixed(3));
  });
boxbtn.addEventListener("pointerdown", e => {
  if (tearing || !FD.hidden || S.packs < 1 || e.button > 0 || !e.target.closest(".cube, .liftzone")) return;
  endSlide();
  Object.assign(lift, {
    on: true,
    x0: e.clientX,
    y0: e.clientY,
    y: e.clientY,
    t: performance.now(),
    v: 0,
    moved: false,
    popped: false,
    past: false,
    ang: 0,
    id: e.pointerId
  });
});
boxbtn.addEventListener("pointermove", e => {
  if (!lift.on || e.pointerId !== lift.id) return;
  const up = lift.y0 - e.clientY,
    dx = e.clientX - lift.x0,
    now = performance.now();
  lift.v = (lift.y - e.clientY) / Math.max(1, now - lift.t);
  lift.y = e.clientY;
  lift.t = now;
  if (!lift.moved) {
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(up)) {
      lift.on = false;
      return;
    } // sideways: not a lift
    if (up < 6) return;
    lift.moved = true;
    boxbtn.classList.remove("dropping", "lchint");
    void boxbtn.offsetWidth;
    caseHint();
    boxbtn.classList.add("lifting");
    SFX.latches();
    try {
      boxbtn.setPointerCapture(e.pointerId);
    } catch (err) {}
  }
  if (!lift.popped && up >= LIFT.stiff) {
    lift.popped = true;
    SFX.pop();
    buzz(12);
  }
  const ang = !lift.popped
    ? (Math.max(0, up) / LIFT.stiff) * LIFT.pop * 0.5
    : LIFT.pop + (LIFT.open - LIFT.pop) * Math.pow(Math.min(1, Math.max(0, up - LIFT.stiff) / LIFT.travel), 1.15);
  lift.ang = ang;
  liftTo(ang);
  const past = lift.popped && ang > LIFT.open * LIFT.line;
  if (past !== lift.past) {
    lift.past = past;
    if (past) {
      SFX.click();
      buzz(6);
    }
  }
});
function liftEnd(e) {
  if (!lift.on || (e && e.pointerId !== lift.id)) return;
  lift.on = false;
  if (!lift.moved) return;
  liftNoClick = Date.now() + 500;
  const go = e.type !== "pointercancel" && (lift.past || (lift.popped && lift.v > LIFT.flick));
  if (go) {
    // the lid keeps going from where the thumb left it and lands open with a small bounce
    boxbtn.classList.add("flung", "open");
    boxbtn.classList.remove("lifting");
    buzz(18);
    SFX.play("clank", { gain: 0.3, delay: 0.32 });
    tear(true);
  } else {
    // the lid falls back under its own weight and shuts with a clank
    boxbtn.classList.add("dropping");
    boxbtn.classList.remove("lifting");
    if (lift.ang > 2)
      setTimeout(() => {
        SFX.clank(Math.min(1, 0.45 + lift.ang / 80));
        SFX.latches(true);
        buzz(15);
      }, 230);
    setTimeout(() => boxbtn.classList.remove("dropping", "lchint"), 320);
  }
  liftTo(null);
}
// belt and braces for iPhone: while a lift is under way, the page must not scroll
boxbtn.addEventListener(
  "touchmove",
  e => {
    if (lift.on) e.preventDefault();
  },
  { passive: false }
);
boxbtn.addEventListener("pointerup", liftEnd);
boxbtn.addEventListener("pointercancel", liftEnd);

export const RW = $("#revealWrap");
let rIdx = 0,
  rBusy = false,
  rHold = false, // the hush before the best pull may turn: a swipe or tap made now is kept in rNext, not lost
  rNext = null;
let leaveT = 0;
function showStage() {
  // the reveal fades out before the Boxes screen comes in
  clearTimeout(leaveT);
  if (!RW.hidden && !RM.matches) {
    RW.classList.add("leaving");
    leaveT = setTimeout(() => {
      RW.hidden = true;
      RW.classList.remove("leaving", "summary");
    }, TIMING.leave);
  } else {
    RW.hidden = true;
    RW.classList.remove("summary");
  }
  // the reveal is on its way out (it fades), so the page behind may scroll already
  if (FD.hidden) document.documentElement.classList.remove("locked");
  if (famQueue.length && FD.hidden) celebrateSoon(150);
  $("#stage").hidden = false;
  renderPacks();
  playRolls(TIMING.rolls);
  try {
    boxbtn.focus({ preventScroll: true });
  } catch (e) {}
}
function showReveal() {
  rIdx = 0;
  rBusy = rHold = false;
  rNext = null;
  coach();
  SFX.deal();
  clearTimeout(leaveT);
  // where the cards left the case, so the stack is dealt up out of it rather than from below the screen
  const src = boxbtn.querySelector(".pc:nth-child(3)") || boxbtn.querySelector(".scene"),
    sr = src && !$("#stage").hidden ? src.getBoundingClientRect() : null;
  RW.classList.remove("summary", "leaving", "hush", "swept", "jolt");
  RW.hidden = false;
  syncLock();
  // a first box is turned card by card on a phone; with a mouse and a keyboard both buttons are there from the start
  $("#revealAll").hidden = S.opened <= 1 && !MOUSE.matches;
  $("#flipBtn").hidden = false;
  $("#nextPack").hidden = true;
  $("#doneBtn").hidden = true;
  $("#shareBest").hidden = true;
  nameTier(null);
  // the tray shows an empty slot for every card in the box, so each card flies to a place that is already there
  $("#rTray").innerHTML = current
    .map((x, i) => `<span class="tslot" data-s="${i}" aria-hidden="true"></span>`)
    .join("");
  $("#rJoin").hidden = true;
  $("#rJoin").innerHTML = "";
  RW.classList.remove("finale", "landed");
  $("#reveal").className = "stack";
  $("#reveal").innerHTML =
    `<div class="rays" aria-hidden="true"></div>` +
    current
      .map((x, i) => {
        const p = byId[x.id];
        const badge = x.unlock
          ? `<span class="tag new up">Copy ${x.unlock.n} unlocked</span>`
          : x.dup
            ? `<span class="tag dup new">+${x.parts} parts</span>`
            : `<span class="tag new">New</span>`;
        const tilt = ((i % 2 ? 1 : -1) * (0.8 + Math.random() * 1.4)).toFixed(2);
        return (
          `<div class="slot" data-i="${i}" style="--n:${i};--tilt:${tilt}deg"><div class="flip` +
          (p.t >= 2 ? " tease" : p.t === 1 ? " tease soft" : "") +
          (p.t >= 4 ? " hot hotter" : p.t === 3 ? " hot" : "") +
          `" role="button" tabindex="-1" aria-label="${where(i)}, face down" style="--g:var(--t${p.t})">` +
          `<div class="spin"><div class="face back"><i class="bkmark" aria-hidden="true"></i><span>Pedal Pull</span>` +
          `<small aria-hidden="true">Stompbox collector's card</small></div><div class="face front" aria-hidden="true">` +
          card(p, { force: true, foil: x.foil, badge }) +
          `</div></div></div></div>`
        );
      })
      .join("");
  setStack();
  const st = $("#reveal");
  st.style.removeProperty("--dx");
  st.style.removeProperty("--dy");
  st.style.removeProperty("--ds");
  // Reveal all stands in the middle while it is the only button: half of what Read the story takes up beside it
  const read = $("#rRead").offsetWidth;
  if (read) $(".ractions").style.setProperty("--solo", -(read + 10) / 2 + "px");
  const r = sr && sr.width && st.getBoundingClientRect();
  slots().forEach(hideWords);
  if (r && r.width) {
    st.style.setProperty("--dx", (sr.left + sr.width / 2 - (r.left + r.width / 2)).toFixed(0) + "px");
    st.style.setProperty("--dy", (sr.top + sr.height / 2 - (r.top + r.height / 2)).toFixed(0) + "px");
    st.style.setProperty("--ds", Math.max(0.3, Math.min(0.8, sr.width / r.width)).toFixed(3));
  }
  stats();
}
const where = i =>
  `Card ${i + 1} of ${current.length}` + (current.length > 1 && i === current.length - 1 ? ", the best pull" : "");

/* what a screen reader reads out during a box, besides the card in focus: each card once, as it turns face up, and the
   whole box at the end.
   The line is there for screen readers only, and it is emptied between cards so two alike are both read. */
let sayT = 0;
function say(text, wait = 0) {
  clearTimeout(sayT);
  const line = $("#rSay");
  line.textContent = "";
  if (text) sayT = setTimeout(() => (line.textContent = text), wait);
}
function sayCard(x) {
  const p = byId[x.id];
  return (
    `${p.n}, ${TIERS[p.t]}${x.foil ? ", foil" : ""}. ` +
    (x.dup ? `Duplicate, ${x.parts} parts.` : "New to your collection.") +
    (x.unlock ? ` It unlocked its ${x.unlock.t.toLowerCase()}.` : "")
  );
}
/* The words on a card (its name, rarity, year, family and number, and what you get for it) are out of the page until the
   card is turned, so nothing that reads the page finds them either: a screen reader, find in page, a tool. The rest of the
   card is there, drawn and ready, and its name strip and plate keep the height their words gave them, so that only the
   words are left to draw when it turns. */
const words = new WeakMap(); // by slot: its strips with their heights, its pieces of text
function hideWords(slot) {
  if (!words.has(slot)) {
    const front = slot.querySelector(".front"),
      text = [],
      walk = document.createTreeWalker(front, 4); // 4: text only
    while (walk.nextNode()) text.push([walk.currentNode, walk.currentNode.data]);
    words.set(slot, {
      text,
      strips: [...front.querySelectorAll(".nm, .meta")].map(el => [el, getComputedStyle(el).height])
    });
  }
  const { text, strips } = words.get(slot);
  strips.forEach(([el, h]) => (el.style.height = h));
  text.forEach(([node]) => (node.data = ""));
}
function showWords(slot) {
  const w = words.get(slot);
  if (!w || w.text[0][0].data) return;
  w.text.forEach(([node, data]) => (node.data = data));
  w.strips.forEach(([el]) => (el.style.height = ""));
}
function slots() {
  return [...$("#reveal").querySelectorAll(".slot")];
}
function setStack(focus = true) {
  say("");
  slots().forEach((s, i) => {
    const k = i - rIdx;
    s.classList.toggle("gone", k < 0);
    s.classList.toggle("cur", k === 0);
    s.classList.toggle("under", k > 0);
    s.style.setProperty("--k", Math.max(0, Math.min(k, 4)));
    s.querySelector(".flip").tabIndex = k === 0 ? 0 : -1;
    s.setAttribute("aria-hidden", String(k !== 0));
  });
  const n = current.length;
  RW.classList.toggle("finale", n > 1 && rIdx === n - 1);
  RW.classList.remove("landed");
  if (rIdx < n) nameTier(null);
  $("#rCount").textContent = rIdx < n ? `Card ${rIdx + 1} of ${n}` : `${n} of ${n}`;
  // once Reveal all has started, the line under the cards has gone and stays as it was
  const swept = RW.classList.contains("swept");
  if (!swept) hint(rIdx === n - 1 ? "last" : rIdx === 0 ? "first" : "more");
  $("#flipBtn").textContent = "Flip card";
  $("#rLore").classList.remove("on");
  // with a mouse Read the story is there from the start, switched off until the card turns, so the row of buttons is
  // centred and stays still under the pointer. On a phone it comes with the first card's face, Reveal all makes room for
  // it, and from then on both keep their places
  $("#rRead").hidden = swept || rIdx >= n || (!MOUSE.matches && rIdx === 0);
  $("#rRead").disabled = true;
  if (focus && rIdx < n) slots()[rIdx].querySelector(".flip").focus({ preventScroll: true });
}
/* the line under the card: swiping is the way on a phone, and with a mouse it is a click. CSS shows the Flip card button on
   the same screens (css/4-cards.css, #flipBtn) */
const MOUSE = matchMedia("(hover:hover) and (pointer:fine)");
const HINTS = {
  first: ["Swipe the card sideways to flip it", "Click, drag or press Space to flip the card"],
  more: ["Swipe to flip. Then swipe again for the next one", "Click to flip, then click again for the next one"],
  last: [
    "The best pull is always last. Swipe when you're ready.",
    "The best pull is always last. Click when you're ready."
  ],
  next: ["Swipe the card away for the next one", "Click the card for the next one"],
  end: ["Swipe the card away to see all five", "Click the card to see all five"]
};
const hint = k => ($("#rHint").textContent = HINTS[k][+MOUSE.matches]);
const hintOn = () => hint(rIdx === current.length - 1 ? "end" : "next"); // for a card that is face up
// the title over the card: the rarity that just landed, or the plain words again for the next card
function nameTier(p) {
  const head = $(".rhead");
  head.classList.toggle("banner", !!p);
  if (p) head.style.setProperty("--g", `var(--t${p.t})`);
  else head.style.removeProperty("--g");
  $("#revealTitle").textContent = p ? TIERS[p.t] + (p.t >= 3 ? "!" : "") : "Your pulls";
}
function flipTop(dir = 0, ms = 0) {
  const slot = slots()[rIdx];
  if (slot && rHold) rNext = [dir, ms];
  if (!slot || rBusy) return;
  if (slot.dataset.state === "done") {
    advance();
    return;
  }
  if (slot.dataset.state) return;
  rBusy = true;
  showWords(slot);
  slot.dataset.state = "going";
  slot.classList.remove("dragging");
  const x = current[rIdx],
    p = byId[x.id],
    f = slot.querySelector(".flip");
  const wait = dir ? TIMING.swipeWait : TIMING.tapWait; // nothing hints at the rarity until the card is face up
  const last = rIdx === current.length - 1 && current.length > 1;
  const quick = p.t === 0 && !last; // commons turn and settle faster, so the slow build is kept for the rarer pulls
  slot.classList.toggle("quick", quick);
  slot.classList.toggle("slow", last);
  // a swiped card finishes its turn at the speed of the thumb; the best pull keeps its slow turn
  const spin = f.querySelector(".spin"),
    swung = ms > 0 && !last && !RM.matches;
  if (swung) spin.style.transition = `transform ${ms}ms cubic-bezier(.2,.9,.3,1.12)`;
  // lights out for a moment before an epic or legendary best pull lands
  const hush = last && p.t >= 3 && !RM.matches ? TIMING.hush : 0;
  setTimeout(() => {
    if (dir) f.style.setProperty("--a", dir * 180);
    else f.style.removeProperty("--a");
    f.classList.add("flipped");
    SFX.flip();
    if (hush) setTimeout(() => RW.classList.add("hush"), TIMING.faceUp.best);
    setTimeout(
      () => {
        if (swung) spin.style.transition = "";
        RW.classList.remove("hush");
        f.classList.add("glow");
        SFX.tier(p.t);
        if (p.t >= 3) impact(spin, p);
        if (last) {
          payoff(p);
          RW.classList.add("landed"); // the buttons come back to full strength once the best pull is face up
        } else {
          // an epic or better that isn't the box's best still gets its name called and a small landing
          if (p.t >= 3) {
            nameTier(p);
            f.classList.add("beat");
          }
          if (p.t >= 2) buzz([20, 40, 20]);
        }
        slot.classList.add("done");
        slot.dataset.state = "done";
        // a swipe may take the card away now; a tap waits until its glow, or the best pull's landing, has been seen
        const seen = TIMING.seen[last ? "best" : quick ? "common" : "normal"];
        slot.dataset.ready = Math.round(performance.now() + seen);
        setTimeout(() => {
          if (slots()[rIdx] === slot) $("#flipBtn").textContent = last ? "See all five" : "Next card";
        }, seen);
        rBusy = false;
        // until now a screen reader found only the back of the card, so the pull stayed a surprise
        f.querySelector(".front").removeAttribute("aria-hidden");
        f.querySelector(".back").setAttribute("aria-hidden", "true");
        // the card's name is read out once, by the line below; some screen readers read a changed label too
        f.setAttribute("aria-label", `${where(rIdx)}, face up`);
        say(sayCard(x));
        $("#rLore").textContent = p.lore;
        $("#rLore").classList.add("on");
        $("#rRead").hidden = $("#rRead").disabled = false;
        $("#rRead").dataset.read = p.id;
        hintOn();
      },
      swung ? ms + 60 : quick ? TIMING.faceUp.common : last ? TIMING.faceUp.best + hush : TIMING.faceUp.normal
    );
  }, wait);
}
function thumb(i) {
  const x = current[i],
    p = byId[x.id];
  const slot = $(`#rTray .tslot[data-s="${i}"]`);
  (slot || $("#rTray")).insertAdjacentHTML(
    slot ? "afterend" : "beforeend",
    `<button class="thumb${x.dup ? (x.unlock ? " isup" : "") : " isnew"}" data-i="${i}" data-read="${esc(p.id)}` +
      `" style="--g:var(--t${p.t})" aria-label="${esc(p.n)}, ${esc(TIERS[p.t])}${x.dup ? "" : ", new"}` +
      `">${art(p)}<span class="tn">${esc(p.n)}</span></button>`
  );
  if (slot) slot.remove();
}
function advance() {
  thumb(rIdx);
  const home = flyHome(rIdx);
  SFX.next();
  rIdx++;
  setStack();
  if (rIdx >= current.length) {
    setTimeout(finished, TIMING.toSummary + home);
    return;
  }
  if (rIdx === current.length - 1 && current.length > 1) {
    rBusy = rHold = true;
    rNext = null;
    const best = slots()[rIdx];
    setTimeout(
      () => {
        if (slots()[rIdx] !== best || !rHold) return;
        rBusy = rHold = false;
        // a swipe made during the hush plays now
        if (rNext) flipTop(...rNext);
        rNext = null;
      },
      RM.matches ? 0 : TIMING.best.lock
    );
    setTimeout(() => SFX.shimmer(), TIMING.best.shimmer);
  }
}
/* a face-up card follows your thumb and is thrown off the way you swipe it */
const TOSS = { dist: 0.3, speed: 0.55 };
// a thrown card: its speed stays between vmin and vmax px per ms, its flight lasts min to max ms, and it rises arc
// px on the way
const THROW = { vmin: 1.1, vmax: 2.2, min: 340, max: 560, arc: 30 };
function tossMove(dx, dy) {
  const s = drag.slot,
    rot = Math.max(-28, Math.min(28, (dx / drag.w) * 22 * drag.grip));
  drag.rot = rot;
  s.style.transform = `translate(${dx.toFixed(1)}px,${(dy * 0.55).toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
  // the card underneath comes forward as the top one leaves
  // only its position moves; it stays behind the top card the whole time
  const next = slots()[rIdx + 1],
    pr = Math.min(1, Math.hypot(dx, dy) / (drag.w * 1.1)),
    e = 1 - (1 - pr) * (1 - pr);
  if (next) {
    next.style.transition = "none";
    next.classList.add("lifting");
    next.style.setProperty("--lift", e.toFixed(3));
  }
}
// a wobble during a tap leaves the card, and the one underneath, where they were
function settleBack(slot) {
  slot.style.transition = slot.style.transform = "";
  const next = slots()[rIdx + 1];
  if (!next) return;
  next.style.transition = "";
  next.classList.remove("lifting");
  next.style.removeProperty("--lift");
}
function tossEnd(dx, dy) {
  const s = drag.slot,
    next = slots()[rIdx + 1],
    d = Math.hypot(dx, dy);
  const vx = drag.v,
    vy = drag.vy,
    sp = Math.hypot(vx, vy);
  const far = d > drag.w * TOSS.dist,
    flick = sp > TOSS.speed && vx * dx + vy * dy > 0 && d > 16;
  if (next) {
    next.style.transition = "";
    next.classList.remove("lifting");
    next.style.removeProperty("--lift");
  }
  if (!far && !flick) {
    // not far enough: the card springs back onto the stack
    s.style.transition = "transform .5s var(--spring)";
    s.style.transform = "";
    setTimeout(() => {
      s.style.transition = "";
    }, TIMING.springBack);
    return;
  }
  // thrown: it keeps going the way you swiped, but never so fast that it just vanishes.
  // The speed is capped, the flight always lasts long enough to watch, and it spins and arcs a little on its way
  // out
  let ux = dx,
    uy = dy * 0.55;
  if (flick && sp > 0) {
    ux = vx * 0.7 + (dx / Math.max(d, 1)) * 0.3;
    uy = (vy * 0.7 + (dy / Math.max(d, 1)) * 0.3) * 0.55;
  }
  // fly just far enough to clear the screen edge, so the whole flight is on screen and none of it is wasted out of
  // sight
  const n = Math.hypot(ux, uy) || 1,
    nx = ux / n,
    ny = uy / n,
    r = s.getBoundingClientRect();
  const cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    cr = Math.hypot(r.width, r.height) / 2 + 12;
  const toX = nx > 0.01 ? (innerWidth + cr - cx) / nx : nx < -0.01 ? (cx + cr) / -nx : Infinity;
  const toY = ny > 0.01 ? (innerHeight + cr - cy) / ny : ny < -0.01 ? (cy + cr) / -ny : Infinity;
  const reach = Math.max(160, Math.min(toX, toY, Math.max(innerWidth, innerHeight) * 1.2));
  const x0 = dx,
    y0 = dy * 0.55,
    tx = x0 + nx * reach,
    ty = y0 + ny * reach;
  const turn = Math.sign(ux || 1) * (40 + Math.min(1, sp / THROW.vmax) * 50),
    spin = drag.rot + turn;
  const v = Math.min(THROW.vmax, Math.max(THROW.vmin, sp)); // px per ms, kept in a readable range
  const dur = Math.round(Math.max(THROW.min, Math.min(THROW.max, reach / (v / 1.5))));
  const from = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px) rotate(${drag.rot.toFixed(2)}deg)`;
  const mid =
    `translate(${(x0 + (tx - x0) * 0.42).toFixed(0)}px,` +
    (y0 + (ty - y0) * 0.42 - THROW.arc).toFixed(0) +
    `px) rotate(${(drag.rot + turn * 0.5).toFixed(1)}deg) scale(.96)`;
  const end = `translate(${tx.toFixed(0)}px,${ty.toFixed(0)}px) rotate(${spin.toFixed(1)}deg) scale(.88)`;
  s.classList.add("thrown");
  let fly = null;
  if (s.animate && !RM.matches) {
    // the whole out-and-back flight is one animation (see flyHome), so it never stops at the screen edge
    s.style.transition = "none";
    s.style.transform = end;
    fly = true;
  } else {
    s.style.transition = `transform ${dur}ms cubic-bezier(.25,.6,.35,1)`;
    s.style.transform = end;
  }
  SFX.play("deal", { gain: 0.45, vary: 0.06 });
  buzz(6);
  // remember where it left the screen, so its small copy can fly back from there into the row at the bottom
  lastThrow = fly && { s, from, mid, end, dur, bx: cx - x0, by: cy - y0, bw: s.offsetWidth };
  advance();
}
/* after a throw, the card comes back from wherever it left and shrinks into its place in the row at the bottom */
let lastThrow = null;
// the thrown card flies out, turns round just past the screen edge without stopping, and glides down into its spot
// in the row
const HOME = { out: [240, 360], back: 400 };
function flyHome(i) {
  const t = lastThrow;
  lastThrow = null;
  const th = $(`#rTray .thumb[data-i="${i}"]`);
  if (!t) return 0;
  const out = Math.max(HOME.out[0], Math.min(HOME.out[1], t.dur * 0.65)),
    total = out + HOME.back,
    at = out / total;
  let to = t.end;
  if (th) {
    th.classList.add("ghost", "homing");
    const r = th.getBoundingClientRect(),
      k = r.width / Math.max(t.bw, 1);
    to =
      `translate(${(r.left + r.width / 2 - t.bx).toFixed(0)}px,${(r.top + r.height / 2 - t.by).toFixed(0)}` +
      `px) rotate(0deg) scale(${k.toFixed(3)})`;
  }
  const a = t.s.animate(
    [
      { transform: t.from, easing: "cubic-bezier(.2,.65,.45,1)" },
      { transform: t.mid, offset: at * 0.42, easing: "cubic-bezier(.3,.5,.6,1)" },
      { transform: t.end, offset: at, easing: "cubic-bezier(.45,0,.25,1)" },
      { transform: to }
    ],
    { duration: total, easing: "linear" }
  );
  t.s.style.transform = to;
  a.onfinish = () => {
    t.s.style.opacity = "0";
    if (!th) return;
    th.classList.remove("homing");
    th.animate([{ transform: "scale(1.12)" }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    SFX.play("tick", { gain: 0.3, vary: 0.08 });
  };
  return total;
}
/* Opening a pedal: the sheet starts shrunk so its card sits exactly over the tapped card,
   then grows into place in one move, so the small card seems to become the page */
export function growEntry(fromEl) {
  const c = dlg.querySelector(".ppped .lip"),
    a = drawingOn(fromEl).getBoundingClientRect(),
    d = dlg.getBoundingClientRect();
  const b = c && c.getBoundingClientRect();
  if (!b || !b.width || !a.width || !d.width) return;
  const s = a.width / b.width,
    tx = a.left - d.left - s * (b.left - d.left),
    ty = a.top - d.top - s * (b.top - d.top);
  dlg.animate(
    [
      {
        transformOrigin: "0 0",
        transform: `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`,
        opacity: 0
      },
      { opacity: 1, offset: 0.22 },
      { transformOrigin: "0 0", transform: "none", opacity: 1 }
    ],
    { duration: TIMING.entryOpen, easing: "cubic-bezier(.2,.85,.25,1)" }
  );
}
/* An epic or legendary hits, wherever it lies in the box: on the first beat of its sound the card stops dead, a little too big
   (the "slam" in css/4-cards.css starts after the same wait), then it finishes its turn and settles while the desk, all
   that stands on the stage, takes the knock. The stage itself stays put, so nothing scrolls or shows at its edges. */
function impact(spin, p) {
  const colour = `var(--t${p.t})`;
  if (RM.matches) return burst(colour);
  const held = spin.getAnimations?.() || [];
  held.forEach(a => a.pause());
  setTimeout(() => {
    held.forEach(a => a.playState === "paused" && a.play());
    if (RW.hidden) return;
    burst(colour);
    RW.style.setProperty("--knock", p.t >= 4 ? 1.5 : 1);
    RW.classList.add("jolt");
    setTimeout(() => RW.classList.remove("jolt"), TIMING.impact.shake);
  }, TIMING.impact.hold);
}
/* the best pull lands bigger: the title names its tier, epic and legendary get light rays, a flash and a burst */
function payoff(p) {
  const st = $("#reveal");
  nameTier(p);
  if (p.t < 3) {
    // most boxes end on a rare: it lands with a small bounce
    if (p.t === 2) st.querySelector(".slot.cur .flip")?.classList.add("beat");
    buzz([20, 40, 20]);
    return;
  }
  st.style.setProperty("--g", `var(--t${p.t})`);
  st.classList.add("payoff", "t" + p.t);
  const fl = document.createElement("div");
  fl.className = "flash";
  fl.style.setProperty("--g", `var(--t${p.t})`);
  RW.appendChild(fl);
  setTimeout(() => fl.remove(), TIMING.best.flash);
  if (p.t >= 4) {
    setTimeout(() => burst("var(--gold)"), TIMING.best.goldBurst);
    buzz([30, 60, 30, 60, 90]);
  } else buzz([25, 50, 40]);
}
function finished() {
  const best = byId[current[current.length - 1].id];
  // note where each small card sits before the layout changes, so they can glide to their new places (no jumps or
  // re-wrapping mid-move)
  const thumbs = [...document.querySelectorAll("#rTray .thumb")],
    from = thumbs.map(t => t.getBoundingClientRect());
  // the small drawings in the tray become the printed cards themselves, for the shelf
  thumbs.forEach(t => {
    const x = current[t.dataset.i];
    t.innerHTML =
      `<span class="mcard">${card(byId[x.id], { force: true, foil: !!x.foil, short: true })}</span>` +
      (x.dup ? (x.unlock ? `<span class="mtape">Unlocked</span>` : "") : `<span class="mtape">New</span>`);
  });
  RW.classList.add("summary");
  SFX.fan();
  $("#revealTitle").textContent = `Best pull: ${TIERS[best.t]}`;
  $("#rCount").textContent = "Tap a pedal to read its story";
  $("#revealAll").hidden = $("#flipBtn").hidden = true;
  $("#nextPack").hidden = S.packs < 1;
  $("#doneBtn").hidden = false;
  $("#shareBest").hidden = false;
  RW.classList.remove("finale", "landed");
  try {
    ($("#nextPack").hidden ? $("#doneBtn") : $("#nextPack")).focus({ preventScroll: true });
  } catch (e) {}
  joinCollection();
  renderSeason(); // and the count under the case, for when this screen goes
  sayBox(best);
  RW.scrollTop = 0;
  // the family moment comes once the new pedals have flown into the collection bar
  if (famQueue.length) celebrateSoon(RM.matches ? 500 : 650 + current.filter(x => !x.dup).length * 240 + 650);
  if (!RM.matches && Element.prototype.animate) settleSummary(thumbs, from);
}
/* one line for the whole box, once the button that takes the focus has been read */
function sayBox(best) {
  const fresh = current.filter(x => !x.dup).length,
    parts = [...document.querySelectorAll("#rJoin .jparts")].map(p => p.textContent.replace(/\.?$/, ".")).join(" ");
  say(
    `Best pull: ${best.n}, ${TIERS[best.t]}. ` +
      (fresh ? `${fresh} new pedal${fresh === 1 ? "" : "s"}` : "Nothing new this time") +
      `. You have ${Object.keys(S.owned).length} of ${P.pedals.length}.` +
      (parts ? " " + parts : ""),
    TIMING.sayBox
  );
}
/* each card moves from where it was to where it now sits in one eased glide, and the title, bar and buttons fade in
   around them */
function settleSummary(thumbs, from) {
  const ease = "cubic-bezier(.2,.8,.2,1)";
  thumbs.forEach((t, k) => {
    const a = from[k],
      b = t.getBoundingClientRect();
    if (!a || !b.width) return;
    const dx = a.left - b.left,
      dy = a.top - b.top,
      sc = a.width / b.width;
    t.animate(
      [
        {
          transformOrigin: "0 0",
          transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(3)})`
        },
        { transformOrigin: "0 0", transform: "none" }
      ],
      { duration: TIMING.summary.glide, delay: k * TIMING.summary.stagger, easing: ease, fill: "backwards" }
    );
  });
  [$(".rhead"), $("#rJoin"), $(".ractions")].forEach(
    el =>
      el &&
      !el.hidden &&
      el.animate(
        [
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" }
        ],
        { duration: TIMING.summary.fade, delay: TIMING.summary.fadeDelay, easing: ease, fill: "backwards" }
      )
  );
}
/* the collection bar under the shelf. Its figures are the final ones from the start, the same as everywhere else in the game
   (the total is only drawn counting up to its own, roll in js/core.js); the bar fills up to them, and a copy of each New tape flies into it */
function joinCollection() {
  const box = $("#rJoin"),
    tot = P.pedals.length,
    b = before || { own: Object.keys(S.owned).length };
  const fresh = current.map((x, i) => ({ ...x, i })).filter(x => !x.dup),
    parts = current.filter(x => x.dup).reduce((a, x) => a + x.parts, 0);
  const ups = current.filter(x => x.unlock);
  // the very first duplicates (every spare in the collection came out of this box) say what parts are for, in place of
  // what they unlocked, which the tape on each card says too
  const first =
    parts > 0 && Object.values(S.owned).reduce((a, o) => a + o.n - 1, 0) <= current.filter(x => x.dup).length;
  const famIds = [...new Set(fresh.map(x => byId[x.id].f))];
  const n = Object.keys(S.owned).length,
    has = id => P.pedals.filter(p => p.f === id && S.owned[p.id]).length;
  box.innerHTML =
    `<div class="jtop"><b>` +
    (fresh.length
      ? `${fresh.length} new pedal${fresh.length === 1 ? "" : "s"} for your collection`
      : "Nothing new this time") +
    `</b><span class="jn"><span id="jNum">${n}</span> of ${tot}</span></div>` +
    `<div class="progress jbar"><i id="jFill" style="width:${(b.own / tot) * 100}%"></i></div>` +
    (famIds.length
      ? `<div class="jfams">${famIds
          .map(id => {
            const f = famById[id],
              all = P.pedals.filter(p => p.f === id).length;
            return (
              `<span class="jfam" data-f="${id}"><b>${esc(f.n)}</b> <span class="jfn">${has(id)}` +
              `</span> of ${all}</span>`
            );
          })
          .join("")}</div>`
      : "") +
    (parts
      ? `<p class="jparts">Duplicates gave you ${parts} parts` +
        (first
          ? `. <button class="jtip" data-parts="1">They make any pedal you're missing</button>`
          : ups.length
            ? `, and ` +
              (ups.length === 1
                ? `your ${esc(byId[ups[0].id].n)} unlocked its ${esc(ups[0].unlock.t.toLowerCase())}`
                : `${ups.length} pedals unlocked more of their story`)
            : "") +
        `</p>`
      : "") +
    (wishFound ? `<p class="jparts">Your wishlist pedal turned up: ${esc(byId[wishFound].n)}.</p>` : "");
  wishFound = "";
  box.hidden = false;
  const num = $("#jNum"),
    bar = $("#jFill");
  void bar.offsetWidth; // the bar starts from where it was
  bar.style.width = (n / tot) * 100 + "%";
  roll(num, String(b.own), TIMING.summary.fadeDelay + 100);
  const bump = x => {
    if (!num.isConnected) return; // the next box was opened while these were still flying
    const fid = byId[x.id].f,
      chip = box.querySelector(`.jfam[data-f="${fid}"]`);
    if (chip) {
      chip.classList.remove("tick");
      void chip.offsetWidth;
      chip.classList.add("tick");
    }
    const line = num.parentElement;
    line.classList.remove("tick");
    void line.offsetWidth;
    line.classList.add("tick");
    SFX.play("tick", { gain: 0.4, vary: 0.03 });
    buzz(5);
  };
  const markFiled = x => {
    const th = $(`#rTray .thumb[data-i="${x.i}"]`);
    if (th) {
      th.classList.add("filed");
      th.setAttribute("aria-label", th.getAttribute("aria-label").replace(/, new$/, ", added to your collection"));
    }
  };
  if (RM.matches || !fresh.length || !Element.prototype.animate) {
    fresh.forEach(x => {
      bump(x);
      markFiled(x);
    });
    return;
  }
  fresh.forEach((x, k) =>
    setTimeout(
      () => {
        if (RW.hidden || !RW.classList.contains("summary")) return;
        const th = $(`#rTray .thumb[data-i="${x.i}"]`),
          fill = $("#jFill");
        if (!th || !fill) {
          bump(x);
          markFiled(x);
          return;
        }
        // the card stays (it's what you tap to read), and so does the "New" tape on it: a copy of the tape lifts
        // off, shrinks into a dot and lands at the end of the bar
        const a = th.getBoundingClientRect(),
          f = fill.getBoundingClientRect();
        const tok = document.createElement("span");
        tok.className = "jtoken";
        tok.textContent = "New";
        tok.style.setProperty("--g", `var(--t${byId[x.id].t})`);
        const tp = th.querySelector(".mtape")?.getBoundingClientRect() || a;
        const sx = tp.left + tp.width / 2,
          sy = tp.top + tp.height / 2;
        Object.assign(tok.style, { left: sx + "px", top: sy + "px" });
        document.body.appendChild(tok);
        th.animate([{ transform: "none" }, { transform: "scale(.95)", offset: 0.3 }, { transform: "none" }], {
          duration: 380,
          easing: "cubic-bezier(.3,1.4,.5,1)"
        });
        const dx = Math.min(f.right, f.left + f.width) - sx,
          dy = f.top + f.height / 2 - sy;
        tok.animate(
          [
            { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
            {
              transform:
                `translate(calc(-50% + ${(dx * 0.3).toFixed(1)}px),calc(-50% + ${(Math.min(dy * 0.25, 0) - 46).toFixed(1)}` +
                `px)) scale(1.15)`,
              opacity: 1,
              offset: 0.32
            },
            {
              transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${dy.toFixed(1)}px)) scale(.3)`,
              opacity: 1,
              offset: 0.92
            },
            {
              transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${dy.toFixed(1)}px)) scale(.2)`,
              opacity: 0
            }
          ],
          { duration: 640, easing: "cubic-bezier(.55,0,.35,1)" }
        ).onfinish = () => {
          tok.remove();
          markFiled(x);
          bump(x);
        };
      },
      650 + k * 240
    )
  );
}
/* swipe to flip: the card turns with your thumb and only flips once it passes the halfway point */
const drag = { on: false };
$("#reveal").addEventListener("pointerdown", e => {
  const slot = e.target.closest(".slot.cur");
  clearTimeout(coachT);
  if (!slot || e.button > 0) return;
  if (rBusy && !rHold) {
    // the best pull is turning: it answers the touch, but stays until it has been seen
    if (slot.classList.contains("slow") && slot.dataset.state === "going") lean(slot);
    return;
  }
  if (rNext) return;
  const st = slot.dataset.state;
  if (st && st !== "done") return;
  const f = slot.querySelector(".flip"),
    w = f.getBoundingClientRect().width;
  const r = slot.getBoundingClientRect();
  Object.assign(drag, {
    on: true,
    slot,
    f,
    w,
    x0: e.clientX,
    y0: e.clientY,
    x: e.clientX,
    y: e.clientY,
    t: performance.now(),
    t0: performance.now(),
    far: 0,
    v: 0,
    vy: 0,
    moved: false,
    past: false,
    ang: 0,
    rot: 0,
    id: e.pointerId,
    toss: st === "done",
    grip: e.clientY > r.top + r.height / 2 ? -1 : 1
  });
  try {
    f.setPointerCapture(e.pointerId);
  } catch (err) {}
});
$("#reveal").addEventListener("pointermove", e => {
  if (!drag.on || e.pointerId !== drag.id) return;
  const now = performance.now(),
    dt = Math.max(1, now - drag.t),
    dx = e.clientX - drag.x0,
    dy = e.clientY - drag.y0;
  // smoothed speed, so a flick at the end of the swipe counts
  drag.v = drag.v * 0.4 + ((e.clientX - drag.x) / dt) * 0.6;
  drag.vy = drag.vy * 0.4 + ((e.clientY - drag.y) / dt) * 0.6;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.t = now;
  drag.far = Math.max(drag.far, Math.hypot(dx, dy));
  if (drag.toss) {
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.slot.classList.add("dragging");
      drag.slot.style.transition = "none";
    }
    tossMove(dx, dy);
    return;
  }
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.slot.classList.add("dragging");
  }
  const ang = Math.max(-180, Math.min(180, (dx / (drag.w * 0.9)) * 180));
  drag.ang = ang;
  if (rHold) {
    // during the hush the card leans after your thumb, but doesn't show its face yet
    drag.f.style.setProperty("--a", (Math.sign(ang) * Math.min(48, Math.abs(ang) * 0.5)).toFixed(1));
    return;
  }
  drag.f.style.setProperty("--a", ang.toFixed(1));
  if (Math.abs(ang) > 50) showWords(drag.slot); // its face is about to show
  const past = Math.abs(ang) > 90;
  if (past !== drag.past) {
    drag.past = past;
    drag.f.classList.toggle("past", past);
    if (past) {
      SFX.click();
      buzz(8);
    }
  }
});
/* A tap flips the card too, and once it is face up, a tap goes on to the next. Swiping is the main way; the tap is for
   anyone who doesn't, and for screen readers: iPhone's VoiceOver turns its double tap into a touch in the middle of the
   card (js/zoom.js keeps touches on a card from the phone, so no click follows). A finger may wobble a little, and one that
   rests on the card is no tap. A mouse button may be held for as long as you like: it is a click wherever else you press. */
const TAP = { slop: 12, ms: 600, gap: 300 };
let nextAt = 0; // when the last tap went on to the next card, so that a quick double tap doesn't flip that one as well
function tapTop(slot) {
  const now = performance.now();
  if (slot.dataset.state ? now < +slot.dataset.ready : now - nextAt < TAP.gap) return;
  if (slot.dataset.state) nextAt = now;
  flipTop();
}
function endDrag(e) {
  if (!drag.on || (e && e.pointerId !== drag.id)) return;
  drag.on = false;
  const { f, slot } = drag;
  const quick = e.pointerType === "mouse" || performance.now() - drag.t0 < TAP.ms;
  if (e.type === "pointerup" && drag.far <= TAP.slop && quick) {
    drag.tapped = performance.now();
    slot.classList.remove("dragging");
    if (drag.moved) settleBack(slot);
    if (!drag.toss) f.style.setProperty("--a", 0);
    tapTop(slot);
    return;
  }
  if (drag.toss) {
    drag.tapped = performance.now();
    slot.classList.remove("dragging");
    if (!drag.moved) {
      wiggle(slot); // held rather than tapped
      return;
    }
    // a pause before letting go means no flick
    if (performance.now() - drag.t > 90) {
      drag.v = 0;
      drag.vy = 0;
    }
    tossEnd(drag.x - drag.x0, drag.y - drag.y0);
    return;
  }
  if (!drag.moved) {
    nudge(slot);
    drag.tapped = performance.now();
    return;
  }
  drag.tapped = performance.now();
  const ang = drag.ang || 0,
    fling = Math.abs(drag.v) > 0.7 && Math.sign(drag.v) === Math.sign(ang) && Math.abs(ang) > 30;
  if (Math.abs(ang) > 90 || fling) {
    // the rest of the turn takes as long as the thumb's speed says, from 180 to 800ms
    const held = performance.now() - drag.t > 90,
      rate = held ? 0 : (Math.abs(drag.v) * 180) / (drag.w * 0.9), // degrees per ms
      rest = 180 - Math.min(180, Math.abs(ang)),
      ms = Math.round(Math.max(180, Math.min(800, (rest / 180) * 900, rate > 0.02 ? (rest * 2) / rate : 800)));
    flipTop(Math.sign(ang) || 1, ms);
    return;
  }
  slot.classList.remove("dragging");
  f.classList.remove("past");
  f.style.setProperty("--a", 0);
  hideWords(slot);
}
/* With a mouse, a card that is still face down answers the pointer: it turns a little after it, and the edge nearest to it lifts off
   the pile, as if a finger had got under it. Only the turning layer moves (rotate and translate, which leave the flip's own
   transform alone), eased here frame by frame, so the turn, a drag or the next card can take over at any moment. */
const PEEL = { deg: 9, far: 16, ms: 85 }; // how far it turns and comes forward at the very edge, and how fast it follows
const peel = { spin: null, now: [0, 0, 0], to: [0, 0, 0], t: 0, on: false };
function peelStep() {
  const { spin, now, to } = peel,
    t = performance.now(),
    k = 1 - Math.exp(-Math.min(50, t - peel.t) / PEEL.ms);
  peel.t = t;
  if (spin.closest(".slot").dataset.state) to.fill(0);
  now.forEach((v, i) => (now[i] += (to[i] - v) * k));
  const [x, y, up] = now,
    rest = !to.some(Boolean) && Math.hypot(x, y) < 0.05 && up < 0.01;
  peel.on = !rest && spin.isConnected && !RW.hidden;
  spin.style.rotate = rest ? "" : `${x.toFixed(3)} ${y.toFixed(3)} 0 ${Math.hypot(x, y).toFixed(2)}deg`;
  spin.style.translate = rest ? "" : `0 0 ${(up * PEEL.far).toFixed(1)}px`;
  spin.closest(".slot").style.setProperty("--up", rest ? 0 : up.toFixed(3));
  if (peel.on) requestAnimationFrame(peelStep);
}
function peelTo(slot, x = 0, y = 0, up = 0) {
  const spin = slot?.querySelector(".spin");
  if (spin && spin !== peel.spin) {
    if (!up) return;
    Object.assign(peel, { spin, now: [0, 0, 0] });
  }
  if (!peel.spin) return;
  peel.to = [y * PEEL.deg, -x * PEEL.deg, up];
  if (peel.on || !(up || peel.now[2])) return;
  Object.assign(peel, { on: true, t: performance.now() });
  requestAnimationFrame(peelStep);
}
$("#reveal").addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || RM.matches) return;
  const slot = e.target.closest(".slot.cur"),
    r = slot && $("#reveal").getBoundingClientRect();
  if (!slot || !r.width || slot.dataset.state || e.buttons) return peelTo();
  const at = (v, from, size) => Math.max(-1, Math.min(1, ((v - from) / size) * 2 - 1)),
    x = at(e.clientX, r.left, r.width),
    y = at(e.clientY, r.top, r.height);
  peelTo(slot, x, y, 0.35 + 0.65 * Math.max(Math.abs(x), Math.abs(y)));
});
$("#reveal").addEventListener("pointerleave", () => peelTo());
$("#reveal").addEventListener("pointerup", endDrag);
$("#reveal").addEventListener("pointercancel", endDrag);
// a long press on a face-up card only shows that it wants a swipe
function wiggle(slot) {
  hintOn();
  if (RM.matches || !slot.animate) return;
  slot.animate(
    [
      { transform: "none" },
      { transform: "translateX(14px) rotate(2deg)" },
      { transform: "translateX(-8px) rotate(-1deg)" },
      { transform: "none" }
    ],
    { duration: 420, easing: "ease-out" }
  );
}
function lean(slot) {
  if (RM.matches || !slot.animate) return;
  slot.animate(
    [{ transform: "none" }, { transform: "translateX(9px) rotate(1.2deg)", offset: 0.4 }, { transform: "none" }],
    { duration: 260, easing: "ease-out" }
  );
}
/* the first card of the first box shows the swipe itself: left alone for a few seconds, it leans to one side and back,
   up to three times, until it is touched */
const COACH = { wait: 3000, every: 4200, times: 3 };
let coachT = 0;
function coach(k = 0) {
  clearTimeout(coachT);
  if (S.opened > 1 || RM.matches || k >= COACH.times) return;
  coachT = setTimeout(
    () => {
      const slot = slots()[0];
      if (!slot || RW.hidden || rIdx || slot.dataset.state) return;
      if (!document.hidden && !document.querySelector("dialog[open]")) nudge(slot, 420);
      coach(k + 1);
    },
    k ? COACH.every : COACH.wait
  );
}
function nudge(slot, ms = 260) {
  const f = slot.querySelector(".flip");
  if (slot.dataset.state) return;
  f.style.setProperty("--a", -32);
  setTimeout(() => {
    if (!slot.dataset.state && !(drag.on && drag.moved)) f.style.setProperty("--a", 0);
  }, ms);
  hint("first");
}
$("#reveal").addEventListener("click", e => {
  const slot = e.target.closest(".slot.cur");
  if (!slot) return;
  // taps and swipes are done above; a press with no finger or mouse behind it (detail 0) comes from an assistive tool
  if (e.detail === 0) flipTop();
  else if (!(performance.now() - drag.tapped < 500)) tapTop(slot);
});
$("#reveal").addEventListener("keydown", e => {
  // the card is a div acting as a button, so Enter and Space flip it here
  if ((e.key === "Enter" || e.key === " ") && e.target.closest(".slot.cur .flip")) {
    e.preventDefault();
    flipTop();
  }
});
// the button for a mouse or a keyboard does what a tap on the card does, at the same pace
$("#flipBtn").addEventListener("click", () => {
  const slot = slots()[rIdx];
  if (slot) tapTop(slot);
});
$("#rRead").addEventListener("click", () => {
  SFX.ui("open");
  openEntry($("#rRead").dataset.read, null, true);
});
$("#rTray").addEventListener("click", e => {
  const r = e.target.closest("[data-read]");
  if (!r || !RW.classList.contains("summary")) return;
  SFX.ui("open");
  openEntry(r.dataset.read, r);
});
$("#revealAll").addEventListener("click", () => {
  if (rBusy || rIdx >= current.length) return;
  rBusy = true; // until the next box: nothing else may turn a card while they all turn
  $("#revealAll").hidden = $("#flipBtn").hidden = $("#rRead").hidden = true;
  // cards turned this fast get their light on the shelf at the end instead, and the words under the pile make way for them
  RW.classList.add("swept");
  const left = current.length - rIdx,
    seen = slots()[current.length - 1]?.dataset.state === "done"; // the best pull is face up and has had its moment
  for (let k = 0; k < left; k++)
    setTimeout(() => {
      const s = slots()[rIdx],
        up = s?.dataset.state === "done";
      if (s) {
        showWords(s);
        s.querySelector(".flip").classList.add("flipped");
      }
      thumb(rIdx);
      // a card that was already face up only moves to the tray
      if (up) SFX.next();
      else SFX.flip();
      rIdx++;
      setStack(false);
    }, k * TIMING.revealAll.step);
  setTimeout(
    () => {
      const p = byId[current[current.length - 1].id];
      if (!seen) {
        SFX.tier(p.t);
        if (p.t >= 3) burst(`var(--t${p.t})`);
      }
      finished();
    },
    left * TIMING.revealAll.step + TIMING.revealAll.end
  );
});
document.addEventListener("keydown", e => {
  if (RW.hidden || $("#v-packs").hidden || $("#entry").open) return;
  // Space on a focused button presses that button
  if (e.key === " " && document.activeElement?.closest?.("button,a")) return;
  // on the card itself Space is heard above
  if (
    (e.key === "ArrowRight" || (e.key === " " && !document.activeElement?.closest?.(".slot.cur"))) &&
    !RW.classList.contains("summary")
  ) {
    e.preventDefault();
    flipTop();
  }
  // Escape turns over whatever is left first, so no card goes unseen, then leaves
  if (e.key === "Escape" && !document.querySelector("dialog[open]"))
    (RW.classList.contains("summary") ? $("#doneBtn") : $("#revealAll")).click();
});
$("#nextPack").addEventListener("click", () => {
  showStage();
  setTimeout(() => tear("again"), 60);
});
$("#doneBtn").addEventListener("click", () => {
  SFX.ui("press");
  showStage();
});

export function burst(color) {
  const b = document.createElement("div");
  b.className = "burst";
  b.style.setProperty("--g", color);
  b.innerHTML = Array.from(
    { length: 32 },
    () =>
      `<i style="--dx:${Math.round((Math.random() - 0.5) * 700)}px;--dy:${Math.round((Math.random() - 0.7) * 600)}` +
      `px"></i>`
  ).join("");
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 1300);
}

/* Out of boxes: the empty case dims, the hint counts down to the next daily box,
   and the panel offers the challenges closest to earning a box now. */
const PACK_TEXT = $("#packText").textContent;
let wasEmpty = null;
function untilMidnight() {
  const n = new Date(),
    m = new Date(n);
  m.setHours(24, 0, 0, 0);
  return m - n;
}
function countdown(ms) {
  const mins = Math.max(1, Math.ceil(ms / 60000)),
    h = Math.floor(mins / 60),
    m = mins % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
}
function nearChallenges() {
  return CHALLENGES.filter(c => !S.claimed[c.id])
    .map(c => ({ c, v: Math.min(c.cur(), c.goal) }))
    .sort((a, b) => (b.v >= b.c.goal) - (a.v >= a.c.goal) || b.v / b.c.goal - a.v / a.c.goal || b.c.r - a.c.r)
    .slice(0, 3);
}
/* daily boxes: one a day, and missed days wait for you, up to DAILY_BANK. Claimed days add up and never reset. */
export function dailyWaiting() {
  if (!S.lastDaily) return 1;
  const days = Math.round((parseYmd(today()) - parseYmd(S.lastDaily)) / 864e5);
  return Math.max(0, Math.min(DAILY_BANK, days));
}
const toBonus = () => BONUS_EVERY - (S.streak % BONUS_EVERY);
export function renderPacks() {
  const empty = S.packs < 1,
    waiting = dailyWaiting(),
    ready = waiting > 0;
  const ob = $("#openBtn");
  ob.disabled = tearing || (empty && !ready);
  ob.classList.toggle("glow", empty && ready);
  ob.innerHTML = !empty
    ? `Open a box <span class="left">${S.packs} left</span>`
    : ready
      ? waiting > 1
        ? `Claim ${waiting} daily boxes`
        : "Claim today's box"
      : `Next box in <b class="cd">${countdown(untilMidnight())}</b>`;
  boxbtn.disabled = empty || tearing;
  if (!tearing) {
    boxbtn.classList.toggle("empty", empty);
    if (wasEmpty === true && !empty && !RM.matches) {
      boxbtn.classList.remove("refill");
      void boxbtn.offsetWidth;
      boxbtn.classList.add("refill");
      setTimeout(() => boxbtn.classList.remove("refill"), 900);
    }
    wasEmpty = empty;
  }
  // the tap hint is for a first box only: after that the case speaks for itself
  $("#packHint").textContent = !empty && !S.opened ? "Push the lid up with your thumb, or tap the case" : "";
  // one short line under the big button: today's free box, or when the next bonus box comes
  $("#ctaSub").textContent = ready
    ? !empty
      ? "Free daily case ready"
      : toBonus() <= waiting
        ? "This one brings a bonus box"
        : `Free box every day · bonus in ${toBonus() - waiting} day${toBonus() - waiting === 1 ? "" : "s"}`
    : empty
      ? "Or earn one now from a challenge"
      : `Bonus box in ${toBonus()} day${toBonus() === 1 ? "" : "s"}`;
  $("#packTitle").textContent = empty
    ? ready
      ? "Claim today's box"
      : "Out of boxes for today"
    : S.opened
      ? "Open a box"
      : "Your first box is waiting";
  $("#packText").textContent = empty
    ? ready
      ? "Your case is empty, but today's free box hasn't been claimed yet."
      : "A new box arrives at midnight. You can also earn one now by finishing a challenge."
    : PACK_TEXT;
  const streak =
    `Daily boxes claimed: ${S.streak}. ` +
    (toBonus() === 1 ? "The next one brings a bonus box." : `${toBonus()} more until a bonus box.`);
  let h;
  if (ready)
    h =
      `<b>` +
      (waiting > 1 ? `${waiting} daily boxes are waiting for you.` : "Your daily box is ready.") +
      `</b><p class="small muted" style="margin:4px 0 10px">` +
      (waiting > 1 ? "Missed days are saved, up to two boxes. " : "Miss a day and its box waits for you, up to two. ") +
      `Every third daily box comes with a bonus box.</p><button class="btn${empty ? " glow" : ""}` +
      `" id="claimDaily">` +
      (waiting > 1 ? `Claim ${waiting} daily boxes` : "Claim daily box") +
      `</button>`;
  else if (!empty)
    h =
      `<b>Daily box claimed.</b><p class="small muted" style="margin:4px 0 0">The next one is ready tomorrow. ${streak}` +
      `</p>`;
  else {
    const left = untilMidnight(),
      day = 864e5,
      near = nearChallenges();
    const next = toBonus() === 1 ? " Tomorrow's box brings a bonus box, so you'll get two." : "";
    h =
      `<div class="nextbox"><span class="eyebrow">Next daily box</span><b class="cd big">${countdown(left)}</b>` +
      `<div class="progress"><i style="width:${((1 - left / day) * 100).toFixed(1)}%"></i></div>` +
      `<p class="small muted" style="margin:8px 0 0">${streak}${next}</p></div>`;
    h += near.length
      ? `<div class="earn"><span class="eyebrow">Earn a box now</span>` +
        near
          .map(({ c, v }) => {
            const done = v >= c.goal;
            return (
              `<div class="erow${done ? " ready" : ""}"><div class="etext"><b>${c.n}</b><span class="small muted">${done ? "Done" : `${v} of ${c.goal}`}` +
              ` · ${c.r} box${c.r > 1 ? "es" : ""}</span>` +
              `<div class="progress"><i style="width:${(v / c.goal) * 100}%"></i></div></div>` +
              (done
                ? `<button class="btn small" data-earn="${c.id}">Claim</button>`
                : `<a class="btn ghost small" href="#challenges">Go</a>`) +
              `</div>`
            );
          })
          .join("") +
        `</div>`
      : `<p class="small muted" style="margin:14px 0 0">You've finished every challenge, so tomorrow's box is the next one.</p>`;
  }
  if (empty && !ready)
    $("#ctaSub").innerHTML = `Or <a class="linkbtn" href="#challenges">earn one now</a> from a challenge`;
  if (ready && !empty)
    $("#ctaSub").innerHTML =
      `Free daily case ready · <button class="linkbtn" type="button" id="ctaClaim">Claim +${waiting} now</button>`;
  $("#daily").innerHTML = h;
  $("#daily").classList.toggle("out", empty && !ready);
  renderGoals();
  renderSeason();
}
/* the three things that always move forward: the legendary guarantee, the wishlist and today's quiz */
function renderGoals() {
  const dry = Math.min(S.dry || 0, PITY),
    left = PITY + 1 - dry;
  let h =
    `<div class="goal"><div class="etext"><span class="eyebrow">Legendary guarantee</span>` +
    `<b>${left <= 1 ? "Your next box holds a legendary." : `A legendary within ${left} boxes.`}</b>` +
    `<span class="small muted">` +
    (dry
      ? `${dry} box${dry === 1 ? "" : "es"} since your last legendary.`
      : "The count starts again after each legendary.") +
    `</span>` +
    `<div class="progress pity"><i style="width:${((dry / PITY) * 100).toFixed(1)}%"></i></div></div></div>`;
  const w = S.wish && byId[S.wish] && !S.owned[S.wish] ? byId[S.wish] : null;
  if (w) {
    const cost = CRAFT_COST[w.t],
      have = Math.min(S.parts, cost);
    h +=
      `<div class="goal wish"><button class="wthumb" data-wish="${w.id}" style="--g:var(--t${w.t}` +
      `)" aria-label="Open the ${esc(sayName(w))} page">${art(w, true)}</button>` +
      `<div class="etext"><span class="eyebrow">Wishlist</span><b>${esc(sayName(w))}</b><span class="small muted">` +
      (S.parts >= cost ? `You have the ${cost} parts to make it.` : `${have} of ${cost} parts saved.`) +
      `</span>` +
      `<div class="progress${S.parts >= cost ? " full" : ""}"><i style="width:${((have / cost) * 100).toFixed(1)}` +
      `%"></i></div></div>` +
      `<button class="btn small${S.parts >= cost ? "" : " ghost"}" data-wish="${w.id}">${S.parts >= cost ? "Make it" : "View"}` +
      `</button></div>`;
  } else if (P.pedals.some(p => !S.owned[p.id])) {
    // with every pedal found there is nothing left to pin, so the row stays out
    h +=
      `<div class="goal"><div class="etext"><span class="eyebrow">Wishlist</span>` +
      `<span class="small muted">Pin a missing pedal from its page, and your parts will count toward it here.</span>` +
      `</div><a class="btn ghost small" href="#collection" data-miss="1">Pick one</a></div>`;
  }
  const dq = dailyQuiz(),
    qdone = dq.n >= QUIZ_DAILY;
  h +=
    `<div class="goal"><div class="etext"><span class="eyebrow">Daily lineage quiz</span><b>` +
    (qdone
      ? `Done for today: ${dq.ok} of ${QUIZ_DAILY} right.`
      : `${QUIZ_DAILY - dq.n} question${QUIZ_DAILY - dq.n === 1 ? "" : "s"} left today`) +
    `</b>` +
    `<span class="small muted">` +
    (qdone ? "Three new questions arrive at midnight." : `${QUIZ_PARTS} parts for each right answer.`) +
    `</span></div>` +
    (qdone ? "" : `<a class="btn ghost small" href="#challenges" data-quiz="1">Play</a>`) +
    `</div>`;
  const ds = dayChal(),
    dc = rotById[ds.id],
    dv = rotVal(ds, dc),
    ws = weekChal();
  const wn = ws.ids.filter(id => rotVal(ws, rotById[id]) >= rotById[id].goal).length;
  h +=
    `<div class="goal"><div class="etext"><span class="eyebrow">Today's challenge</span><b>` +
    (ds.got ? "Done for today." : `${esc(dc.n)}: ${esc(dc.d.replace(/\.$/, ""))}`) +
    `</b>` +
    `<span class="small muted">` +
    (ds.got
      ? `${DAY_PARTS} parts claimed. `
      : dv >= dc.goal
        ? `Done. ${DAY_PARTS} parts are ready to claim. `
        : `${dv} of ${dc.goal} · ${DAY_PARTS} parts. `) +
    `This week: ` +
    (ws.got ? "box claimed" : `${wn} of ${ws.ids.length} for a box`) +
    `.</span></div>` +
    (ds.got && ws.got
      ? ""
      : `<a class="btn ${dayReady() || weekReady() ? "" : "ghost "}small" href="#challenges">${dayReady() || weekReady() ? "Claim" : "View"}` +
        `</a>`) +
    `</div>`;
  h += `<button class="oddslink" id="oddsBtn" type="button">What's in a box: odds and guarantees</button>`;
  $("#goals").innerHTML = h;
  renderDials(left, dry, dq, qdone, ds, dc, dv);
}
/* Three small dials under the big button, drawn like knobs on a pedal: the legendary guarantee (it opens the
   progress sheet with the wishlist, the daily box and the odds), today's quiz and today's challenge (both open
   Challenges). A dial with something to do now is lit: a brass edge, its lamp on, its words in colour. */
function ring(frac, txt) {
  // drawn as an amp knob: a scale of ticks, a lit arc for how far along it is, and a cap whose pointer turns with it
  const f = Math.max(0, Math.min(1, frac)),
    pt = (r, d) => {
      const a = (d * Math.PI) / 180;
      return (24 + r * Math.sin(a)).toFixed(2) + " " + (24 - r * Math.cos(a)).toFixed(2);
    },
    arc = (r, d0, d1) => `M${pt(r, d0)}A${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${pt(r, d1)}`,
    end = -135 + 270 * f;
  let ticks = "";
  for (let i = 0; i <= 10; i++) ticks += `M${pt(20.6, -135 + 27 * i)}L${pt(23, -135 + 27 * i)}`;
  return (
    `<svg class="ring knob" viewBox="0 0 48 48" aria-hidden="true" focusable="false">` +
    `<path class="kk" d="${ticks}"/><path class="rt" d="${arc(17.5, -135, 135)}"/>` +
    (f ? `<path class="rf" d="${arc(17.5, -135, Math.max(end, -133))}"/>` : "") +
    `<circle class="kc" cx="24" cy="24" r="12.5"/>` +
    `<circle class="kp" cx="${pt(10.4, end).split(" ")[0]}" cy="${pt(10.4, end).split(" ")[1]}" r="1.4"/>` +
    `<text x="24" y="27.6" text-anchor="middle">${txt}</text></svg>`
  );
}
// the guarantee's knob as it stands with `left` boxes to go
const pityRing = left => ring((PITY + 1 - left) / PITY, String(Math.max(1, Math.round(left))));
let leftWas = null; // what the guarantee's knob last showed
function renderDials(left, dry, dq, qdone, ds, dc, dv) {
  const el = $("#dials");
  if (!el) return;
  const wReady = weekReady(),
    cReady = dayReady() || wReady,
    qLeft = QUIZ_DAILY - dq.n;
  const cv = ds.got ? dc.goal : Math.min(dv, dc.goal);
  const legSub = left <= 1 ? "In your next box" : `Within ${left} boxes`,
    qSub = qdone ? "Done today" : `${qLeft} left today`,
    cSub = cReady
      ? `Claim +${wReady ? WEEK_BOXES + (WEEK_BOXES === 1 ? " box" : " boxes") : DAY_PARTS + " parts"}`
      : ds.got
        ? "Done today"
        : `${cv} of ${dc.goal} done`;
  // lit: there is something to do here now. Its lamp is on and its words are in the signal colour
  const dial = (id, lit, done, open, face, name, sub, label) =>
    `<${open} class="dial${lit ? " lit" : ""}${done ? " done" : ""}" data-dial="${id}" aria-label="${esc(label)}">` +
    `<i class="lamp${lit ? " on" : ""}"></i>${face}<b>${name}</b><span>${sub}</span></${open.split(" ")[0]}>`;
  el.innerHTML =
    dial(
      "goals",
      left <= 1,
      false,
      'button type="button"',
      pityRing(left),
      "Legendary",
      legSub,
      `Legendary guarantee: ${left <= 1 ? "your next box holds a legendary" : `a legendary within ${left} boxes`}. Open your progress`
    ) +
    dial(
      "quiz",
      !qdone,
      qdone,
      'a href="#challenges"',
      ring(dq.n / QUIZ_DAILY, qdone ? "✓" : String(qLeft)),
      "Daily quiz",
      qSub,
      `Daily quiz: ${qSub}`
    ) +
    dial(
      "chal",
      cReady,
      cReady || ds.got,
      'a href="#challenges"',
      ring(cv / dc.goal, cReady || ds.got ? "✓" : `${cv}/${dc.goal}`),
      "Challenge",
      cSub,
      `Today's challenge: ${cSub}`
    );
  // the guarantee's knob turns to its new place, and its number counts there
  if (!covered()) {
    const was = leftWas,
      knob = el.querySelector("[data-dial=goals]");
    leftWas = left;
    if (was !== null && was !== left && !RM.matches)
      tween(RW.hidden ? 0 : TIMING.rolls, x => {
        if (!knob.isConnected) return false;
        knob.querySelector(".ring").outerHTML = pityRing(was + (left - was) * x);
      });
  }
  // tonight's set list in one line; its card on Challenges holds the five songs and the Claim
  const sl = setNow();
  const strip = $("#setStrip");
  strip.classList.toggle("lit", sl.ready);
  strip.innerHTML =
    `<span>Tonight's Set List: <b>${sl.n} / ${sl.of} done</b></span>` +
    `<b>${sl.paid ? `${SET_PARTS} parts paid ✓` : `${sl.ready ? "Claim " : ""}+${SET_PARTS} parts <i aria-hidden="true">→</i>`}</b>`;
}
// the Parts badge in the top bar: two lines on what parts are for
function openParts() {
  const span = c => `${c[0].toLocaleString()} to ${c[4].toLocaleString()} parts`;
  $("#partsText").innerHTML =
    `<li><b>Make a missing pedal</b><span>${span(CRAFT_COST)}, on the pedal's own page.</span></li>` +
    `<li><b>Turn a pedal you own to foil</b><span>${span(FOIL_MAKE)}, on its page too.</span></li>`;
  openSheet($("#partsSheet"));
}
$("#partsBtn").addEventListener("click", openParts);
$("#rJoin").addEventListener("click", e => {
  if (e.target.closest("[data-parts]")) openParts();
});
$("#dials").addEventListener("click", e => {
  const d = e.target.closest("[data-dial]");
  if (!d) return;
  if (d.dataset.dial === "goals") {
    openSheet($("#goalsSheet"));
    return;
  }
  if (d.dataset.dial === "quiz") quizNext();
});
/* the bottom sheets (progress and settings): Close, a tap on the backdrop, or following a link inside closes them */
export function openSheet(d) {
  if (!d) return;
  d.classList.remove("leaving");
  if (d.open) return;
  try {
    d.showModal();
  } catch (e) {
    d.setAttribute("open", "");
  }
  d.scrollTop = 0;
  SFX.ui("open");
}
document.querySelectorAll("dialog.sheet").forEach(d =>
  d.addEventListener("click", e => {
    const out = e.target === d || e.target.closest("[data-close]");
    if (!out && !e.target.closest('a[href^="#"]')) return;
    if (out && !d.classList.contains("leaving")) SFX.ui("close"); // a link has its own sound (js/shell.js)
    closeAnimated(d);
  })
);
// Escape sounds like Close. This runs before js/core.js starts the exit, so a second press adds nothing
addEventListener(
  "cancel",
  e => {
    const d = e.target;
    if (d.matches?.("dialog.sheet, #entry, #odds") && !d.classList.contains("leaving")) SFX.ui("close");
  },
  true
);
$("#setOdds").addEventListener("click", () => {
  $("#settings").close();
  openOdds();
});
$("#goals").addEventListener("click", e => {
  const w = e.target.closest("[data-wish]");
  if (w) {
    $("#goalsSheet").close();
    SFX.ui("open");
    openEntry(w.dataset.wish, w.classList.contains("wthumb") ? w : null);
    return;
  }
  if (e.target.closest("[data-miss]")) {
    // every pedal still to find, whatever was last picked or typed in Collection
    for (const id of ["#ff", "#ft", "#fq"]) $(id).value = "";
    $("#fo").value = "miss";
    return;
  }
  if (e.target.closest("[data-quiz]")) {
    quizNext();
    return;
  }
  if (e.target.closest("#oddsBtn")) {
    $("#goalsSheet").close();
    openOdds();
  }
});

/* ---------- what's in a box: every figure comes from the constants above, so the page can't drift from the game
   ---------- */
const OD = $("#odds");
function openOdds() {
  const counts = TIERS.map((_, t) => P.pedals.filter(p => p.t === t).length);
  const pct = v => (Number.isInteger(v) ? v : v.toFixed(1)) + "%";
  const noLeg = Math.pow(1 - ODDS[4] / 100, 4) * (1 - GUARANTEE[4] / 100),
    perBox = Math.round(1 / (1 - noLeg));
  const rows = TIERS.map(
    (t, i) =>
      `<tr><th scope="row"><span style="color:var(--t${i})">${t}</span></th><td>${counts[i]}` +
      `</td><td>${pct(ODDS[i])}</td><td>${pct(GUARANTEE[i])}</td><td>${DUP_PARTS[i]}</td><td>${CRAFT_COST[i].toLocaleString()}` +
      `</td></tr>`
  ).join("");
  OD.innerHTML =
    `<div class="entry"><div class="ebar">` +
    `<span class="ebt" aria-hidden="true">What's in a box</span>` +
    `<button class="ex" id="closeOdds" aria-label="Close">` +
    `<svg viewBox="0 0 16 16" aria-hidden="true">` +
    `<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>` +
    `</svg></button></div>` +
    `<div class="ebody odds"><div>` +
    `<p class="eyebrow" style="margin:0 0 4px">Odds and guarantees</p><h2 id="oTitle" style="margin:0 0 8px">What's in a box</h2>` +
    `<p style="margin:0">Every box holds five cards. ` +
    `Cards 1 to 4 roll on the main odds, and card 5 is always rare or better. ` +
    `Within a rarity, every pedal in the case you picked is equally likely, apart from the card 5 rule below.</p></div>` +
    `<div class="otable" role="region" aria-label="Odds table" tabindex="0"><table>` +
    `<thead><tr><th scope="col">Rarity</th><th scope="col">Pedals</th>` +
    `<th scope="col">Cards 1 to 4</th><th scope="col">Card 5</th>` +
    `<th scope="col">Parts per duplicate</th><th scope="col">Parts to make</th></tr>` +
    `</thead><tbody>${rows}</tbody></table></div>` +
    `<div><h3>Card 5 looks for what you're missing</h3>` +
    `<p style="margin:0">Half the time, card 5 picks from the pedals of its rarity that you don't own yet. ` +
    `The other half it picks from all of them. Cards 1 to 4 are always fully random. ` +
    `Once you own every pedal of a rarity, a foil card 5 looks among the ones you don't have in foil yet, the same half of the time.</p></div>` +
    `<div><h3>Choose your season</h3><p style="margin:0">The switch under the case picks which pedals can come out: all seasons, or only one season: ${Object.keys(
      seasonCounts
    )
      .map(n => `Season ${n} (${seasonCounts[n]} pedals: ${famList(+n)})`)
      .join(
        ", "
      )}. The odds for each rarity stay the same whichever you pick, and the legendary guarantee carries across all of them. You're opening ${S.season ? "Season " + S.season : "all seasons"} right now.</p></div>` +
    `<div><h3>Legendary guarantee</h3><p style="margin:0">About 1 box in ${perBox}` +
    ` holds a legendary. If ${PITY} boxes in a row hold none, card 5 of the next box is legendary, so you never open more than ${PITY + 1}` +
    ` boxes without one. You're at ${Math.min(S.dry || 0, PITY)} of ${PITY}.</p></div>` +
    `<div><h3>Foil</h3><p style="margin:0">Each card has a 1 in ${Math.round(1 / FOIL_CHANCE)}` +
    ` chance of being foil. ` +
    `Foil only changes the look, but every family has a foil set to finish as well. A pedal ` +
    `you own can be made foil for half its making cost (` +
    FOIL_MAKE.map((c, i) => `${c.toLocaleString()} for ${TIERS[i].toLowerCase()}`).join(", ") +
    `), and each finished foil family adds ${FOIL_BONUS} boxes. You have ${allFoils()} of ${P.pedals.length}` +
    ` in foil.</p></div>` +
    `<div><h3>Extra copies</h3>` +
    `<p style="margin:0">A duplicate pays the parts in the table, or double that if it's ` +
    `foil, and counts toward its pedal's unlocks: ` +
    `copy 2 opens its collector's file, copy 3 its lineage trail, and copy 5 a road-worn version of its card art. ` +
    `Epic and legendary pedals also get notes on how they sound and where you've heard them.</p></div>` +
    `<div><h3>Free boxes</h3><ul><li>One daily box. If you miss days, up to ${DAILY_BANK}` +
    ` wait for you.</li><li>Every ${ordinal(BONUS_EVERY)}` +
    ` daily box you claim brings a bonus box. Missing a day never resets the count.</li><li>2 to 4 ` +
    `boxes for each family you finish, more for bigger families (` +
    P.families.map(f => `${esc(f.n)} ${famBonus(f.id)}`).join(", ") +
    `), ${FOIL_BONUS}` +
    ` more for each family you finish in foil, and more for challenges.</li><li>One small challenge a day, worth ${DAY_PARTS}` +
    ` parts, and three a week that together earn ${WEEK_BOXES} box.</li><li>${QUIZ_DAILY} lineage questions a day, worth ${QUIZ_PARTS}` +
    ` parts for each right answer.</li></ul></div>` +
    `<p class="small muted" style="margin:0">Pedal Pull is free. ` +
    `Boxes can't be bought, and nothing here is ever for sale.</p></div></div>`;
  SFX.ui("open");
  OD.classList.remove("leaving");
  if (!OD.open) {
    try {
      OD.showModal();
    } catch (e) {
      OD.setAttribute("open", "");
    }
  }
  OD.scrollTop = 0;
  const en = OD.querySelector(".entry");
  if (en) {
    en.tabIndex = -1;
    try {
      en.focus({ preventScroll: true });
    } catch (e) {}
  }
}
OD.addEventListener("click", e => {
  if (e.target !== OD && !e.target.closest("#closeOdds")) return;
  if (!OD.classList.contains("leaving")) SFX.ui("close");
  closeAnimated(OD);
});
OD.addEventListener(
  "scroll",
  () => {
    const en = OD.querySelector(".entry");
    if (en) en.classList.toggle("scrolled", OD.scrollTop > 4);
  },
  { passive: true }
);
function tickCountdown() {
  if (S.packs >= 1 || $("#v-packs").hidden || !$("#revealWrap").hidden) return;
  if (S.lastDaily && S.lastDaily !== today()) {
    renderPacks();
    return;
  }
  const s = countdown(untilMidnight());
  document.querySelectorAll("#v-packs .cd, #daily .cd").forEach(e => {
    if (e.textContent !== s) e.textContent = s;
  });
}
setInterval(tickCountdown, 15000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tickCountdown();
});
$("#daily").addEventListener("click", e => {
  const eb = e.target.closest("[data-earn]");
  if (eb) {
    claimChallenge(eb.dataset.earn);
    renderPacks();
    return;
  }
  if (!e.target.closest("#claimDaily")) return;
  $("#goalsSheet").close();
  claimDaily();
});
$("#ctaSub").addEventListener("click", e => {
  if (e.target.closest("#ctaClaim")) claimDaily();
});
function claimDaily() {
  const n = dailyWaiting();
  if (!n) return;
  let bonus = 0;
  for (let i = 0; i < n; i++) {
    S.streak++;
    S.packs++;
    if (S.streak % BONUS_EVERY === 0) {
      S.packs++;
      bonus++;
    }
  }
  S.lastDaily = today();
  const all = n + bonus,
    msg =
      (n > 1 ? "Daily boxes claimed" : "Daily box claimed") +
      (bonus ? `, plus a bonus box for your ${ordinal(S.streak - (S.streak % BONUS_EVERY))} daily box.` : ".");
  save();
  SFX.claim(); // a box earned sounds the same here as on Challenges
  toast(msg, { win: `+${all} box${all > 1 ? "es" : ""}` });
  renderPacks();
}
