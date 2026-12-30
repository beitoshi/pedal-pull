/* Pedal Pull: Crate Dig, a daily game about when each pedal first came out.
   A crate of pedals arrives each day, the same crate for everyone that day. One pedal is already on the shelf;
   shelve each of the other 10 in order of its first year, oldest at the top, by tapping the shelf where it goes.
   - Only pedals whose first year is confirmed (yearSure) are dealt, so every answer is a year already in data.js.
   - Pedals from the same year can go either way round, so a tie is always right.
   - A miss costs one of 3 picks, and the card slides to where it belongs with its year stamped on.
   - Stars: 1 at 4 right, 2 at 7, 3 at 9 or more (CD_STAR_AT). The day's first crate pays parts by its stars
     (CD_PARTS, the same table as one gig) and a pick for 3 stars. Practice crates are dealt at random and pay nothing.
   - Kept in S.cd (see docs/save-format.md), with the crate in progress, so a reload never deals a hard card again. */
import { $, byId, esc, fadeBack, famById, keepFocus, P, redraw, S, save, stats, today } from "./core.js";
import { SFX, buzz } from "./sound.js";
import { art, card, famColour, rng, seedOf } from "./pedal-art.js";
import { burst, RM } from "./box.js";
import { bump, renderPlay } from "./challenges.js";
import { earnPick, pickGot } from "./picks.js";
import { openEntry, yearSure } from "./pedal-page.js";

const CD_SIZE = 10; // pedals to shelve (one more starts on the shelf)
const CD_LIVES = 3; // picks; a miss costs one
const CD_STAR_AT = [4, 7, 9]; // right placements for 1, 2 and 3 stars
const CD_PARTS = [0, 5, 10, 20]; // parts for 0 to 3 stars, paid once a day
const CD_YEAR_MAX = 2; // at most this many pedals from one year in a crate
const CD_DECADES = 4; // a crate spans at least this many decades (tried up to 20 deals)

/* ---------- the rules ---------- */
// the pedals of one crate, from a key: today's date for the daily crate, anything else for practice
export function crateDeal(key) {
  const r = rng(seedOf("crate:" + key)),
    all = P.pedals.filter(yearSure);
  let out = [];
  for (let t = 0; t < 20; t++) {
    const a = all.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    const per = {};
    out = [];
    for (const p of a) {
      if ((per[p.y] || 0) >= CD_YEAR_MAX) continue;
      per[p.y] = (per[p.y] || 0) + 1;
      out.push(p.id);
      if (out.length > CD_SIZE) break;
    }
    if (new Set(out.map(id => Math.floor(byId[id].y / 10))).size >= CD_DECADES) break;
  }
  return out;
}
// the slots a pedal may go in: from lo to hi (a range when the shelf holds pedals from its own year)
export function crateRange(shelf, id) {
  const y = byId[id].y,
    ys = shelf.map(x => byId[x].y);
  return [ys.filter(v => v < y).length, ys.filter(v => v <= y).length];
}
export const crateFits = (shelf, slot, id) => {
  const [lo, hi] = crateRange(shelf, id);
  return slot >= lo && slot <= hi;
};
// where a pedal really goes: the nearest right slot to the one tapped
export const crateTruePos = (shelf, slot, id) => {
  const [lo, hi] = crateRange(shelf, id);
  return Math.min(hi, Math.max(lo, slot));
};
const starsFor = n => CD_STAR_AT.filter(x => n >= x).length;

// today's record; a new day clears it (and any crate left unfinished)
function cdDay() {
  const d = today();
  if (!S.cd || typeof S.cd !== "object" || S.cd.d !== d) S.cd = { d, best: 0, stars: 0, paid: 0, done: 0, run: null };
  const R = S.cd.run;
  // a crate saved by another version keeps only the pedals this one knows
  if (R && (!Array.isArray(R.shelf) || !Array.isArray(R.hand) || !R.shelf.some(id => byId[id]))) S.cd.run = null;
  else if (R) {
    R.shelf = R.shelf.filter(id => byId[id]);
    R.hand = R.hand.filter(id => byId[id]);
    R.miss = Array.isArray(R.miss) ? R.miss : [];
    if (!R.over && !R.hand.length) S.cd.run = null;
  }
  return S.cd;
}
function newRun(prac) {
  const D = cdDay(),
    ids = crateDeal(prac ? "practice:" + Date.now() : D.d);
  D.run = { prac: prac ? 1 : 0, shelf: ids.slice(0, 1), hand: ids.slice(1), miss: [], lives: CD_LIVES, ok: 0, over: 0 };
  save();
  return D.run;
}
function place(slot) {
  const R = S.cd && S.cd.run;
  if (!R || R.over || !R.hand.length) return null;
  const id = R.hand[0],
    ok = crateFits(R.shelf, slot, id),
    at = crateTruePos(R.shelf, slot, id);
  R.shelf.splice(at, 0, id);
  R.hand.shift();
  if (ok) R.ok++;
  else {
    R.miss.push(id);
    R.lives--;
  }
  R.last = { id, ok: ok ? 1 : 0 };
  if (!R.hand.length || R.lives <= 0) finish(R);
  save();
  return { id, ok, at, slot };
}
// the end of a crate: the day's first one pays parts, and a pick for 3 stars
function finish(R) {
  R.over = 1;
  // the crate's own day, not a new one: a crate that runs past midnight still ends and pays for its day
  const D = S.cd,
    stars = starsFor(R.ok);
  R.stars = stars;
  R.res = { pay: 0, pick: null };
  if (R.prac || D.done) return;
  D.done = 1;
  D.best = R.ok;
  D.stars = stars;
  D.paid = CD_PARTS[stars];
  S.parts += D.paid;
  R.res.pay = D.paid;
  bump("crate");
  if (stars === 3) {
    R.res.pick = earnPick("crate");
    bump("crate3");
  }
}

/* ---------- drawing ---------- */
const PICK_SVG =
  `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 27C8 22 2 15 1.4 8.6 1 4 5.4 1 12 1s11 3 10.6 7.6` +
  `C22 15 16 22 12 27z"/></svg>`;
const stars3 = n =>
  `<span class="gstars" aria-label="${n} of 3 stars">` +
  [0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("") +
  `</span>`;
// the picks left; the one just lost drops away (fresh: drawn straight after the miss)
const lives = (R, fresh) =>
  `<span class="cdlives" aria-label="${R.lives} of ${CD_LIVES} picks left">` +
  Array.from(
    { length: CD_LIVES },
    (_, i) =>
      `<i class="${i < R.lives ? "" : "lost"}${fresh && R.last && !R.last.ok && i === R.lives ? " drop" : ""}">` +
      `${PICK_SVG}</i>`
  ).join("") +
  `</span>`;
// the card in your hand, with its year hidden: the year is the answer
const handCard = p =>
  card(p).replace(
    /(<span class="tier">[^<]*<\/span><span>)\d{4}/,
    '$1<i class="cdq" aria-label="year hidden">????</i>'
  );
const pedalName = p => esc(p.n);
function row(R, id, i, o = {}) {
  const p = byId[id],
    miss = R.miss.includes(id),
    own = !!S.owned[id],
    stamp = o.stamp === id;
  return (
    `<${o.tap ? `button type="button" data-open="${id}"` : "div"} class="cdrow${miss ? " miss" : ""}` +
    `${i === 0 && !o.tap && R.shelf.length === 1 ? " first" : ""}${stamp ? " stamp" : ""}" data-id="${id}" ` +
    `style="--fc:${famColour(p)}">` +
    `<span class="cdart${own ? "" : " dim"}">${art(p, !own)}</span>` +
    `<span class="cdnm">${pedalName(p)}${o.tap ? `<small>${esc(p.yr || p.y)}</small>` : ""}</span>` +
    `<b class="cdyr">${p.y}</b>${miss ? `<i class="cdx" role="img" aria-label="missed"></i>` : ""}` +
    `</${o.tap ? "button" : "div"}>`
  );
}
function shelfHTML(R, o = {}) {
  let h = "";
  const slot = i =>
    `<button type="button" class="cdslot" data-slot="${i}" aria-label="Shelve here, ` +
    (i === 0
      ? "at the top"
      : i === R.shelf.length
        ? "at the bottom"
        : `between ${esc(byId[R.shelf[i - 1]].n)} and ${esc(byId[R.shelf[i]].n)}`) +
    `"><span>Shelve here</span></button>`;
  R.shelf.forEach((id, i) => {
    if (!o.tap) h += slot(i);
    h += row(R, id, i, o);
  });
  if (!o.tap) h += slot(R.shelf.length);
  // while you play, the shelf is full height from the first card: a faint empty place for each card still in the
  // crate, half above and half below the labels, and each one goes as a card is shelved (taps there still count)
  if (!o.tap && R.hand.length) {
    const g = n => `<i class="cdgap" aria-hidden="true"></i>`.repeat(n),
      up = Math.floor(R.hand.length / 2);
    h = g(up) + h + g(R.hand.length - up);
  }
  return (
    `<div class="cdshelf${o.tap ? " done" : ""}${R.shelf.length > 7 ? " dense" : ""}" style="--n:${R.shelf.length}">` +
    `<span class="cdend">Oldest</span><div class="cdrows">${h}</div><span class="cdend">Newest</span></div>`
  );
}
function sayLine(R) {
  if (!R.last) return `Tap the shelf where it goes. ${esc(byId[R.shelf[0]].n)} is already on it.`;
  // the next card is already in your hand above this, so it says first that it is about the one before
  const p = byId[R.last.id],
    mark = R.last.ok ? ["right", "\u2713"] : ["missed", "\u2717"];
  return (
    `<b>Last card <i role="img" aria-label="${mark[0]}">${mark[1]}</i></b> ${pedalName(p)} (${p.y})` +
    (R.last.ok ? "" : ", now in its right place")
  );
}
function runHTML(R, stamp) {
  const p = byId[R.hand[0]],
    done = CD_SIZE - R.hand.length,
    say = `<p class="cdsay${R.last ? (R.last.ok ? " last ok" : " last bad") : ""}" aria-live="polite">${sayLine(R)}</p>`;
  return (
    `<div class="cdtop"><a class="btn small ghost" href="#play">‹ Play</a>${lives(R, !!stamp)}` +
    `<span class="cdcount">${R.prac ? "Practice · " : ""}${done} of ${CD_SIZE} shelved</span></div>` +
    // the hand: the next card, or once the crate is done, the last word on the last card
    (p && !R.over
      ? `<div class="cdhand"><div class="cdcard" id="cdCard">${handCard(p)}</div><div class="cdhtxt">` +
        `<small>${S.owned[p.id] ? "From your collection" : "Not in your collection yet"}</small>` +
        `<b>${pedalName(p)}</b><span class="cdfam" style="--fc:${famColour(p)}">${esc(famById[p.f]?.n || "")}</span>` +
        `${say}</div></div>`
      : `<div class="cdhand last"><div class="cdhtxt"><small>${R.lives > 0 ? "The crate is empty" : "Out of picks"}</small>` +
        `${say}</div></div>`) +
    shelfHTML(R, { stamp })
  );
}
const END_SAY = [
  "A tough crate. Every miss now shows where it belongs.",
  "You got a few in order. The years on the shelf are the ones to remember.",
  "A good dig. Most of the crate is in order.",
  "Sharp ears for history."
];
function endHTML(R) {
  const res = R.res || {},
    missing = R.shelf.filter(id => !S.owned[id]);
  return (
    `<div class="cdtop"><a class="btn small ghost" href="#play">‹ Play</a>` +
    `<span class="cdcount">${R.prac ? "Practice crate" : "Today's crate"}</span></div>` +
    `<div class="cdres${R.stars === 3 ? " win" : ""}"><div class="cdresb">${stars3(R.stars)}` +
    `<b>${R.ok} of ${CD_SIZE}</b></div><p>${END_SAY[R.stars]}` +
    (res.pay ? ` <b>+${res.pay} parts.</b>` : R.prac ? " Practice crates pay nothing." : "") +
    `</p>${pickGot(res.pick)}</div>` +
    shelfHTML(R, { tap: 1 }) +
    (missing.length
      ? `<div class="cdwish"><span class="small"><b>${esc(byId[missing[0]].n)}</b>` +
        (missing.length > 1 ? ` and ${missing.length - 1} more aren't` : " isn't") +
        ` in your collection yet.</span>` +
        (S.wish === missing[0]
          ? `<span class="tag dup">On your wishlist</span>`
          : `<button type="button" class="btn small ghost" data-wish="${missing[0]}">Pin to wishlist</button>`) +
        `</div>`
      : "") +
    `<div class="cdbtns"><button type="button" class="btn" id="cdPractice">Practice crate</button>` +
    `<a class="btn ghost" href="#play">Back to Play</a></div>`
  );
}
function introHTML() {
  const D = cdDay(),
    R = D.run,
    live = R && !R.over,
    ids = crateDeal(D.d);
  const lip = ids
    .slice(1)
    .map(
      (id, i) =>
        `<i style="--fc:${famColour(byId[id])};--i:${i};--r:${(((seedOf(id) % 9) - 4) * 0.8).toFixed(1)}deg"></i>`
    )
    .join("");
  const dayNo = Math.round((new Date(D.d) - new Date("2026-01-01")) / 864e5) + 1;
  return (
    `<a class="gback small" href="#play">‹ Play</a><p class="eyebrow">Daily history</p>` +
    `<div class="sechead"><h2>Crate Dig</h2><p class="muted">Shelve 10 pedals in the order they first came out, ` +
    `oldest at the top. You have three picks, and each miss costs one.</p></div>` +
    `<div class="cdcrate" aria-hidden="true"><div class="cdlip">${lip}</div><div class="cdbox">` +
    `<span class="cdstencil">Crate No. ${dayNo}<small>Handle with care</small></span></div></div>` +
    `<div class="cdtoday">${stars3(D.stars)}<span>` +
    (D.done
      ? `<b>${D.best} of ${CD_SIZE}</b> today · ${D.paid} parts earned`
      : live && !R.prac
        ? `<b>${CD_SIZE - R.hand.length} of ${CD_SIZE}</b> shelved so far`
        : `<b>Today's crate</b> is waiting`) +
    `</span></div>` +
    `<div class="cdbtns">` +
    (live
      ? `<button type="button" class="btn" id="cdGo">${R.prac ? "Resume practice" : "Carry on"}</button>`
      : D.done
        ? `<button type="button" class="btn" id="cdPractice">Practice crate</button>` +
          (R ? `<button type="button" class="btn ghost" id="cdSee">See the shelf</button>` : "")
        : `<button type="button" class="btn" id="cdGo">Dig in</button>`) +
    `</div><p class="small muted cdnote">Stars pay parts once a day: 5 for one, 10 for two, 20 for three. ` +
    `Three stars also earns a pick. A new crate comes at midnight.</p>`
  );
}

/* ---------- the screens ---------- */
let A = null; // the full-screen shelf, made on first use
let view = "intro";
function arena(on) {
  if (!A) {
    A = document.createElement("div");
    A.id = "cdArena";
    A.hidden = true;
    A.tabIndex = -1;
    A.setAttribute("role", "region");
    A.setAttribute("aria-label", "Crate Dig");
    document.body.appendChild(A);
    keepFocus(A);
    // Escape goes back to Play, like the button at the top; the game is kept as it stands
    A.addEventListener("keydown", e => {
      if (e.key === "Escape") A.querySelector('a[href="#play"]')?.click();
    });
    A.addEventListener("click", onArena);
    A.addEventListener("pointermove", onHover);
    A.addEventListener("pointerleave", () => hoverSlot(null));
  }
  const opening = on && A.hidden;
  if (!on && !A.hidden) fadeBack("#v-crate");
  A.hidden = !on;
  if (opening) A.focus({ preventScroll: true });
  document.body.classList.toggle("cdon", on);
}
export function renderCrate() {
  const el = $("#crate");
  if (!el) return;
  const D = cdDay();
  if (view === "run" && D.run && !D.run.over) return drawRun();
  if (view === "end" && D.run && D.run.over) return drawEnd();
  view = "intro";
  arena(false);
  el.innerHTML = introHTML();
}
function drawRun(stamp) {
  view = "run";
  arena(true);
  redraw(A, `<div class="cdin">${runHTML(S.cd.run, stamp)}</div>`);
}
function drawEnd() {
  view = "end";
  arena(true);
  redraw(A, `<div class="cdin end">${endHTML(S.cd.run)}</div>`);
}
// the nearest slot to a point on the shelf, so a tap on a row still lands between rows
function nearestSlot(y) {
  let best = null,
    bd = 1e9;
  A.querySelectorAll(".cdslot").forEach(s => {
    const r = s.getBoundingClientRect(),
      d = Math.abs(r.top + r.height / 2 - y);
    if (d < bd) {
      bd = d;
      best = s;
    }
  });
  return best;
}
function hoverSlot(s) {
  if (!A) return;
  A.querySelectorAll(".cdslot.hov").forEach(x => x !== s && x.classList.remove("hov"));
  if (s) s.classList.add("hov");
}
function onHover(e) {
  if (view !== "run" || e.pointerType !== "mouse") return;
  const sh = e.target.closest(".cdrows");
  hoverSlot(sh ? nearestSlot(e.clientY) : null);
}
let busy = false,
  placedAt = -1e4;
function onArena(e) {
  if (e.target.closest("#cdPractice")) {
    newRun(true);
    SFX.deal();
    return drawRun();
  }
  const w = e.target.closest("[data-wish]");
  if (w) {
    S.wish = w.dataset.wish;
    save();
    SFX.ui("on");
    const had = w === document.activeElement;
    w.outerHTML = `<span class="tag dup">On your wishlist</span>`;
    if (had) A.querySelector(".cdbtns button").focus({ preventScroll: true });
    return;
  }
  const o = e.target.closest("[data-open]");
  if (o) {
    SFX.ui("open");
    return openEntry(o.dataset.open, o);
  }
  // a second tap while the card is still landing would shelve the next one unseen
  if (view !== "run" || busy || performance.now() - placedAt < 300) return;
  const rows = e.target.closest(".cdrows");
  if (!rows) return;
  const s = e.target.closest(".cdslot") || nearestSlot(e.clientY);
  if (s) shelve(+s.dataset.slot, s);
}
/* one placement: the card leaves your hand for the slot you tapped and the shelf opens to take it. A miss lands in
   the tapped slot first, then slides on to where it really goes, with its year stamped on. */
function shelve(slot, slotEl) {
  const R = S.cd.run,
    from = $("#cdCard")?.getBoundingClientRect(),
    tapped = slotEl.getBoundingClientRect(),
    before = {};
  A.querySelectorAll(".cdrow").forEach(r => (before[r.dataset.id] = r.getBoundingClientRect().top));
  const res = place(slot);
  if (!res) return;
  placedAt = performance.now();
  SFX.deal();
  if (!res.ok) buzz(15);
  if (R.over) {
    busy = true;
    drawRun(res.id); // the last card goes on the shelf, then the result follows
  } else drawRun(res.id);
  const moved = [];
  A.querySelectorAll(".cdrow").forEach(r => {
    const id = r.dataset.id;
    if (id === res.id || before[id] == null) return;
    const dy = before[id] - r.getBoundingClientRect().top;
    if (dy) moved.push([r, dy]);
  });
  const el = A.querySelector(`.cdrow[data-id="${res.id}"]`);
  const settle = () => {
    if (res.ok) SFX.pop();
    else SFX.wrong();
  };
  if (RM.matches || !el || !from) {
    settle();
    after(R);
    return;
  }
  for (const [r, dy] of moved)
    r.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
      duration: 260,
      easing: "cubic-bezier(.2,.8,.2,1)"
    });
  const to = el.getBoundingClientRect(),
    sx = from.width / to.width,
    hx = from.left - to.left,
    hy = from.top + from.height / 2 - (to.top + to.height / 2),
    ty = tapped.top + tapped.height / 2 - (to.top + to.height / 2);
  const frames = res.ok
    ? [
        { transform: `translate(${hx}px,${hy}px) scale(${sx},1.6)`, opacity: 0.4 },
        { transform: "translate(0,-3px) scale(1.02)", opacity: 1, offset: 0.75 },
        { transform: "none" }
      ]
    : [
        { transform: `translate(${hx}px,${hy}px) scale(${sx},1.6)`, opacity: 0.4 },
        { transform: `translate(0,${ty}px)`, opacity: 1, offset: 0.45 },
        { transform: `translate(0,${ty}px)`, offset: 0.62 },
        { transform: "none" }
      ];
  el.animate(frames, { duration: res.ok ? 320 : 640, easing: "cubic-bezier(.2,.8,.2,1)" }).finished.then(() => {
    settle();
    after(R);
  });
}
function after(R) {
  if (!R.over) return;
  setTimeout(
    () => {
      busy = false;
      if (location.hash !== "#crate") return;
      drawEnd();
      stats();
      renderPlay();
      if (R.stars) {
        SFX.stars(R.stars);
        buzz(R.stars === 3 ? [20, 40, 20] : 15);
      }
      if (R.stars === 3 && !R.prac && !RM.matches) burst("var(--t4)");
    },
    RM.matches ? 200 : 700
  );
}
document.addEventListener("click", e => {
  if (!e.target.closest("#crate")) return;
  if (e.target.closest("#cdGo")) {
    const D = cdDay();
    if (!D.run || D.run.over) newRun(D.done);
    SFX.deal();
    drawRun();
  } else if (e.target.closest("#cdPractice")) {
    newRun(true);
    SFX.deal();
    drawRun();
  } else if (e.target.closest("#cdSee")) {
    SFX.ui("press");
    drawEnd();
  }
});
addEventListener("hashchange", () => {
  if (location.hash !== "#crate") {
    view = "intro";
    busy = false;
    if (A) arena(false);
  }
});
window.renderCrate = renderCrate;
// for the Play poster: today's stars, and whether the day's crate is done
window.crateSummary = () => {
  // read only, so the Play tab leaves the save as it is until Crate Dig is opened
  const D = S.cd && S.cd.d === today() ? S.cd : { stars: 0, best: 0, done: 0, run: null };
  return { stars: D.stars, best: D.best, done: !!D.done, live: !!(D.run && !D.run.over && !D.run.prac) };
};
if (location.hash === "#crate") renderCrate();
if (location.hash === "#play") renderPlay();
