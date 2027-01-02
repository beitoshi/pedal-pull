/* Pedal Pull: the game's rules and the player's save.
   The odds, costs and bonuses are named here, with what each one does. The pedals themselves are in data.js.
   Also small helpers every screen uses: $, esc, dates, toast and the counters in the header. */

export const P = window.PP;
export const TIERS = P.tiers;
export const byId = Object.fromEntries(P.pedals.map(p => [p.id, p]));
export const famById = Object.fromEntries(P.families.map(f => [f.id, f]));
// each pedal belongs to its family's season; tiers are fixed within a season
export const seasonOf = p => "Season " + (famById[p.f]?.season || 1);
export const kids = {};
for (const p of P.pedals) if (p.p) (kids[p.p] = kids[p.p] || []).push(p.id);

/* Odds, fixed for the season. Every list below is by rarity: Common, Uncommon, Rare, Epic, Legendary.
   The odds are percentages and each list adds up to 100; box.js rolls a rarity, then a pedal of that rarity. */
export const ODDS = [60, 25, 10, 4, 1]; // cards 1 to 4 of a box
export const GUARANTEE = [0, 0, 75, 20, 5]; // card 5: always rare or better, so every box has a highlight
export const DUP_PARTS = [5, 10, 25, 60, 150]; // parts paid for a copy of a pedal you already own
export const CRAFT_COST = [40, 80, 200, 500, 1200]; // parts to make a pedal you don't own
export const FOIL_CHANCE = 1 / 12;
export const FOIL_DUP_X = 2; // a foil duplicate pays this many times the usual parts
const FAMILY_BONUS = 3;
/* finishing a family pays by its size: up to 12 pedals 2 boxes, up to 20 pedals 3, bigger 4 (Klon 2, Big Muff 4,
   the rest 3) */
export const famBonus = fid => {
  const n = P.pedals.filter(p => p.f === fid).length;
  return n <= 12 ? 2 : n <= 20 ? FAMILY_BONUS : 4;
};
/* Foil sets: every family has a second set to finish in foil. Foils still come from boxes (1 in 12 cards),
   and a pedal you own can be made foil for half what it costs to make. A finished foil family pays FOIL_BONUS
   boxes. */
export const FOIL_MAKE = CRAFT_COST.map(c => c / 2);
export const FOIL_BONUS = 3;
export const PITY = 19; // boxes in a row with no legendary; card 5 of the next box is then legendary
export const DAILY_BANK = 2; // daily boxes that wait for you if you miss days
export const BONUS_EVERY = 3; // every third daily box claimed brings a bonus box
export const QUIZ_DAILY = 3,
  QUIZ_PARTS = 5;
export const MISSING_FIRST = 0.5; // card 5 picks from the pedals you don't own yet half the time
export const DAY_PARTS = 15,
  WEEK_BOXES = 1; // today's challenge pays parts; the week's three together pay a box
// what extra copies of one pedal unlock on its page, by number of copies pulled (owned[id].n)
export const UNLOCKS = [
  { n: 2, k: "file", t: "Collector's file" },
  { n: 3, k: "trail", t: "Lineage trail" },
  { n: 5, k: "worn", t: "Road-worn art" }
];
// localStorage keys. Never change these without moving the old data across: see docs/save-format.md
export const KEY = "pedalpull.hapticstest";
export const SALES_KEY = "pedalpull.sales.v1";
export const CURRENCIES = ["USD", "SGD", "GBP", "EUR", "JPY", "AUD"];
export const CONDITIONS = ["Mint", "Excellent", "Good", "Fair", "Needs work"];

export const $ = s => document.querySelector(s);
// makers left off the front of a pedal's name, so short labels fit (dots in "J. Rockett" match only a dot)
const MAKERS = [
  "Electro-Harmonix",
  "Ibanez",
  "Dunlop",
  "Boss",
  "Vox",
  "Maestro",
  "Roland",
  "Klon",
  "Sovtek",
  "Arbiter",
  "Dallas-Arbiter",
  "Thomas Organ",
  "Morley",
  "Fender",
  "Strymon",
  "Danelectro",
  "DOD",
  "Arion",
  "Grampian",
  "Premier",
  "Pro Co",
  "Watkins",
  "Binson",
  "MXR",
  "Wampler",
  "Behringer",
  "NUX",
  "DigiTech",
  "J. Rockett",
  "Way Huge",
  "Analogman",
  "Fulltone",
  "Colorsound",
  "Ace Tone",
  "Sola Sound",
  "Maxon",
  "EarthQuaker Devices",
  "Blackout Effectors",
  "Jen",
  "Marshall",
  "Analog Man",
  "Chase Bliss",
  "JHS",
  "Keeley",
  "Snouse",
  "Roger Mayer",
  "Tycobrahe",
  "Univox",
  "Foxx",
  "Ampeg",
  "TC Electronic",
  "Mu-Tron",
  "Pearl"
];
const MAKER_RE = new RegExp("^(" + MAKERS.join("|").replace(/\./g, "\\.") + ")\\s+");
export const shortName = p => p.n.replace(/\s*\([^)]*\)\s*$/, "").replace(MAKER_RE, "");
export const esc = s =>
  String(s ?? "").replace(
    /[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
export const pad = n => String(n).padStart(2, "0");
export const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const today = () => ymd(new Date());
export const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
export const parseYmd = s => {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

/* ---------- state ----------
   S is the whole save. fresh() is a new player's save, and also the defaults for any field an older save lacks,
   because a loaded save is laid over it. Every field is described in docs/save-format.md: add a new field here with
   its default, and never rename or remove one without moving the old value across. */
export const fresh = () => ({
  v: 1,
  packs: 3,
  parts: 0,
  owned: {},
  read: {},
  opened: 0,
  lastDaily: "",
  streak: 0,
  claimed: {},
  quiz: 0,
  famDone: {},
  mute: false,
  show: [],
  welcomed: false,
  savedAt: 0,
  dry: 0,
  wish: "",
  clean: {},
  dq: null,
  gig: null,
  cd: null,
  mp: null,
  bb: null,
  season: 0,
  dc: null,
  wc: null,
  sl: null,
  tips: {},
  foilDone: {},
  board: [],
  picks: {},
  carry: "",
  pickDone: false,
  pkSeed: 0,
  pkN: 0,
  spoilerFree: false
});
export let S = fresh();
// only this file can replace S; everyone else changes it in place, or calls setState with a whole new save
export function setState(next) {
  S = next;
}
// load the save once, at start. A save with another version (v) is ignored and the player starts over, so a change
// of v needs a migration here first
try {
  const j = JSON.parse(localStorage.getItem(KEY) || "null");
  if (j && j.v === 1) S = Object.assign(fresh(), j);
} catch (e) {}

// Spoiler-free shelf (Settings): a pedal not pulled yet keeps its name to itself in Collection and on its own page
export const secret = p => !!S.spoilerFree && !S.owned[p.id];
/* write the save after any change, to this browser. Also refreshes the header counters and the Collection dot. */
let saveFailed = false;
export function save() {
  S.savedAt = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    if (saveFailed) note("Progress is saved in this browser.");
    saveFailed = false;
  } catch (e) {
    // storage full or switched off: say it once, so nobody plays on thinking it is kept
    if (!saveFailed) {
      saveFailed = true;
      note("This browser isn't letting Pedal Pull save, so progress is lost when you close it.");
      toast("Your progress can't be saved in this browser right now.", { no: true });
    }
  }
  stats();
  navDot();
}
/* The Collection tab's lamp is lit while there is a pull or pick from after your last visit there. A visit turns it
   off, and the red dot on each new card stays until that card is opened: nw is 1 before the visit and 2 after. */
const news = () => [...Object.values(S.owned), ...Object.values(S.picks || {})].filter(o => o && o.nw === 1);
export function visited() {
  const n = news();
  if (!n.length) return;
  n.forEach(o => (o.nw = 2));
  save();
}
export function navDot() {
  const a = document.querySelector('.seg a[href="#collection"]');
  if (!a) return;
  const n = news().length;
  a.classList.toggle("dotted", n > 0);
  a.setAttribute("aria-label", n ? `Collection, ${n} new` : "Collection");
}
export function markSeen(id) {
  const o = S.owned[id];
  if (!o || !o.nw) return;
  delete o.nw;
  save();
  document.querySelectorAll(`#grid [data-id="${id}"] .ndot`).forEach(d => {
    d.classList.add("out");
    setTimeout(() => {
      const c = d.parentNode;
      d.remove();
      if (c) c.classList.remove("hasdot");
    }, 320);
  });
  document.querySelectorAll(`#grid [data-id="${id}"]`).forEach(b => b.setAttribute("aria-label", byId[id].n));
}
export const note = t => {
  $("#saveNote").textContent = t;
};
/* A message at the foot of the screen. win: what was won, for its lit window ("+25 parts"); foil: the window is foil;
   no: it can't be done; off: something was switched off or taken away. While a sheet or a pedal's page is open the message
   goes inside it: outside it would lie behind the sheet, and a screen reader would never say it */
const plate = $("#toast");
let toastT = 0;
export function toast(t, { win = "", foil, no, off } = {}) {
  const open = document.querySelectorAll("dialog[open]:not(.leaving)"),
    at = open[open.length - 1] || document.body;
  plate.classList.remove("kept");
  if (plate.parentNode !== at) {
    plate.classList.remove("on");
    at.append(plate);
    void plate.offsetWidth;
  }
  plate.innerHTML =
    (win
      ? `<b class="twin${foil ? " foil" : ""}">${esc(win)}</b> `
      : `<i class="lamp${no ? " on no" : off ? "" : " on"}" aria-hidden="true"></i>`) + `<span>${esc(t)}</span>`;
  plate.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => plate.classList.remove("on"), 3200);
}
// a sheet that closes leaves its message on the screen behind it, and its lamp doesn't come on a second time
export function keepToast(sheet) {
  if (!sheet.contains(plate)) return;
  plate.classList.add("kept");
  document.body.append(plate);
}
document.addEventListener("close", e => keepToast(e.target), true);
/* The page behind stops scrolling only while something covers it: the reveal (while the Boxes screen shows), the
   family celebration or the share view. Worked out afresh each time, so leaving a screen part way never leaves the
   next one stuck. */
export function syncLock() {
  const up = id => $(id) && !$(id).hidden;
  document.documentElement.classList.toggle(
    "locked",
    !!((up("#revealWrap") && up("#v-packs")) || up("#famDone") || up("#share"))
  );
}
/* A game fades in over its own page (css/6-games.css), so what changes on that page waits until it is covered. Going back from it to that page, the page comes in with the same
   short fade as a change of tab. */
const GAME_IN = 320; // ms: a little over --dur-2
export const onceCovered = fn => setTimeout(fn, QUIET.matches ? 0 : GAME_IN);
export function fadeBack(id) {
  const v = $(id);
  if (!v || v.hidden) return;
  v.style.animation = "none";
  void v.offsetWidth;
  v.style.animation = "";
}
/* Views drawn over the page that aren't <dialog>s (the reveal, the card view, the share view, a finished family, a
   Board note and the four games): Tab stays inside the top one, and closing one puts the focus back on what opened it. The
   browser already does both for a <dialog>. */
const layers = [], // the open ones, last opened on top
  cameFrom = new Map(),
  trail = []; // the last few things pressed or focused, newest last
const shown = x => x.isConnected && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== "hidden";
const FOCUSABLE = "a[href],button,input,select,textarea,summary,[tabindex]";
["focusin", "click"].forEach(t =>
  document.addEventListener(
    t,
    e => {
      const x = e.target.closest?.(FOCUSABLE);
      if (!x || x === trail.at(-1)) return;
      trail.push(x);
      if (trail.length > 6) trail.shift();
    },
    true
  )
);
// a screen drawn again since then has a new copy of the same button
export function again(x) {
  if (!x || (shown(x) && !x.disabled)) return x;
  const data = Object.entries(x.dataset).map(([k, v]) => {
    const name = "data-" + k.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
    return `[${name}=${JSON.stringify(v)}]`;
  });
  const href = x.getAttribute("href"),
    same = x.id
      ? "#" + CSS.escape(x.id)
      : data.length
        ? x.localName + data.join("")
        : href
          ? `a[href=${JSON.stringify(href)}]`
          : "";
  return same ? [...document.querySelectorAll(same)].find(e => shown(e) && !e.disabled) : null;
}
export function focusBack(el) {
  const from = cameFrom.get(el) || [],
    now = document.activeElement;
  cameFrom.delete(el);
  if (layers.includes(el)) layers.splice(layers.indexOf(el), 1);
  // whatever closed it may have moved the focus on already
  if (now && now !== document.body && !el.contains(now)) return;
  // the newest of them that is on the screen now: leaving a game for Play skips its Start button, for its poster
  let to = null;
  for (const x of from) if ((to = again(x))) break;
  to?.focus({ preventScroll: true });
}
/* A game draws its whole screen again after every move. The focus stays on the same button; when that one is gone,
   it goes to the first that matches next, or to the game itself. */
export function redraw(el, html, next = "") {
  const at = el.contains(document.activeElement) ? document.activeElement : null;
  el.innerHTML = html;
  if (!at) return;
  const same = at !== el && again(at);
  ((same && el.contains(same) && !same.closest("[inert]") && same) || (next && el.querySelector(next)) || el).focus({
    preventScroll: true
  });
}
export function keepFocus(el) {
  new MutationObserver(() => {
    if (!el.hidden && !layers.includes(el)) {
      layers.push(el);
      cameFrom.set(el, trail.filter(x => !el.contains(x)).reverse());
    } else if (el.hidden && layers.includes(el)) focusBack(el);
  }).observe(el, { attributes: true, attributeFilter: ["hidden"] });
}
["#revealWrap", "#inspect", "#share", "#famDone"].forEach(id => keepFocus($(id)));
document.addEventListener("keydown", e => {
  if (e.key !== "Tab" || document.querySelector("dialog[open]")) return;
  const el = layers.findLast(shown);
  if (!el) return;
  const all = [...el.querySelectorAll(FOCUSABLE)].filter(
      x => !x.disabled && x.tabIndex >= 0 && !x.closest("[inert]") && shown(x)
    ),
    i = all.indexOf(document.activeElement);
  if (!all.length) e.preventDefault();
  else if (i < 0 || i === (e.shiftKey ? 0 : all.length - 1)) {
    e.preventDefault();
    all[e.shiftKey ? all.length - 1 : 0].focus();
  }
});
/* Closing a sheet or the pedal page: it slides or fades out in about 200ms (css/3-shell.css, .leaving) instead of
   vanishing. Opening it again in that time keeps it open (every opener removes .leaving, and the wait below then does
   nothing). Reduced motion closes at once. A dialog can set d.playExit to play its own exit: it returns how long that
   takes in ms, or 0 for the usual one. */
export const QUIET = matchMedia("(prefers-reduced-motion: reduce)");
export const EXIT_MS = 210;
function finishClose(d) {
  clearTimeout(d._exitT);
  d._exitT = 0;
  d.classList.remove("leaving");
  if (!d.classList.length) d.removeAttribute("class");
  if (d.open) d.close();
}
export function closeAnimated(d) {
  if (!d || !d.open) return;
  if (QUIET.matches) {
    d.close();
    return;
  }
  if (d.classList.contains("leaving")) return;
  d.classList.add("leaving");
  keepToast(d);
  const ms = (typeof d.playExit === "function" && d.playExit()) || EXIT_MS;
  clearTimeout(d._exitT);
  d._exitT = setTimeout(() => {
    if (d.classList.contains("leaving")) finishClose(d);
  }, ms);
}
/* A tap during that exit is not lost. The closing dialog still covers the page (and keeps it inert), so a tap on its
   backdrop finishes the exit at once and goes through to what is under the finger, such as the gear that opened it.
   A tap on the closing sheet itself (a second tap on Close) is ignored. */
let passTap = null;
document.addEventListener(
  "pointerdown",
  e => {
    passTap = null;
    const d = document.querySelector("dialog.leaving[open]:not(#welcome)");
    if (!d) return;
    const r = (d.id === "entry" && d.querySelector(".entry")) || d,
      b = r.getBoundingClientRect(),
      inside = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
    finishClose(d);
    if (!inside) passTap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  },
  true
);
document.addEventListener(
  "click",
  e => {
    const p = passTap;
    passTap = null;
    if (!p || e.timeStamp - p.t > 1000) return;
    // the browser sends this click to the page itself, as the press began on the dialog; hand it to what is there
    if (e.target !== document.documentElement && e.target !== document.body) return;
    let el = document.elementFromPoint(e.clientX || p.x, e.clientY || p.y);
    while (el && !(el instanceof HTMLElement)) el = el.parentElement; // an icon's svg has no click()
    if (!el || el === document.documentElement || el === document.body) return;
    e.stopImmediatePropagation();
    el.click();
  },
  true
);
// Escape on a sheet, the pedal page or the odds plays the same exit
document.addEventListener(
  "cancel",
  e => {
    const d = e.target;
    if (d instanceof HTMLDialogElement && (d.classList.contains("sheet") || d.id === "entry" || d.id === "odds")) {
      e.preventDefault();
      closeAnimated(d);
    }
  },
  true
);
/* Numbers that change count to their new value, for the eye only. The element's own text is the final number from the first
   moment, for screen readers and for anything that reads it; the number on its way there is drawn over it from data-roll
   (css/2-parts.css). Reduced motion shows the final number at once. */
const ROLL_MS = 360;
// calls step with 0 to 1, easing out, after wait ms. step returns false to stop early
export function tween(wait, step) {
  const t0 = performance.now() + wait;
  const go = () => {
    const x = Math.max(0, Math.min(1, (performance.now() - t0) / ROLL_MS));
    if (step(1 - (1 - x) ** 2) !== false && x < 1) requestAnimationFrame(go);
  };
  go();
}
const LEAD = /\d[\d.,]*/, // the number that rolls: the first one, so "12/195" counts up to 12
  lead = s => +(LEAD.exec(s)?.[0] ?? "").replace(/\D/g, "");
export function roll(el, from, wait = 0) {
  const text = el.textContent,
    a = lead(from),
    b = lead(text),
    me = (el.rolling = {});
  delete el.dataset.roll;
  if (QUIET.matches || a === b || !LEAD.test(from) || !LEAD.test(text)) return;
  const chip = el.closest(".chip");
  chip?.classList.remove("bump");
  tween(wait, x => {
    if (el.rolling !== me) return false; // it has changed again since
    if (x) chip?.classList.add("bump");
    if (x === 1) delete el.dataset.roll;
    else el.dataset.roll = text.replace(LEAD, Math.round(a + (b - a) * x).toLocaleString());
  });
}
/* what changes behind the reveal rolls once the reveal is on its way out (playRolls, from js/box.js) */
const due = new Map();
export const covered = () => !$("#revealWrap").hidden && !$("#revealWrap").classList.contains("leaving");
export function setNum(el, text) {
  const was = el.dataset.roll || el.textContent;
  if (el.textContent === text) return;
  el.textContent = text;
  if (!covered()) roll(el, was);
  else if (!due.has(el)) due.set(el, was);
}
export function playRolls(wait) {
  due.forEach((was, el) => roll(el, was, wait));
  due.clear();
}
function setStat(sel, v) {
  const el = $(sel),
    s = String(v);
  if (el.textContent === s) return;
  const first = el.textContent === "0" && !el.dataset.seen;
  el.dataset.seen = 1;
  if (first) el.textContent = s;
  else setNum(el, s);
}
// while the reveal fades in over the page, the counters behind it wait until it covers them (js/box.js)
let statsHeld = false;
export function holdStats(on) {
  statsHeld = on;
  if (!on) stats();
}
export function stats() {
  if (statsHeld) return;
  setStat("#sPacks", S.packs);
  setStat("#sParts", S.parts.toLocaleString());
  // "Parts 0" says nothing to a new player, so the badge waits for the first ones
  $("#partsBtn").hidden = !S.parts;
  setStat("#sOwned", `${Object.keys(S.owned).length}/${P.pedals.length}`);
  const m = $("#mute");
  // a row in the settings sheet: the name on the left, on or off on the right
  m.innerHTML = `<span>Sound</span><span class="setval">${S.mute ? "Off" : "On"}</span>`;
  m.setAttribute("aria-label", S.mute ? "Sound off" : "Sound on");
  m.setAttribute("aria-pressed", String(S.mute));
}

/* with a mouse, dragging a card, the case's lid or the big card selects nothing on the page */
const DRAG_ZONES = "#reveal .slot.cur, #inspect .istage, #boxbtn";
document.addEventListener(
  "pointerdown",
  e => {
    if (e.pointerType !== "mouse" || e.button > 0 || !e.target.closest || !e.target.closest(DRAG_ZONES)) return;
    e.preventDefault();
    document.documentElement.classList.add("nosel");
    try {
      getSelection().removeAllRanges();
    } catch (err) {}
  },
  true
);
const selEnd = () => {
  if (document.documentElement.classList.contains("nosel")) {
    document.documentElement.classList.remove("nosel");
    try {
      getSelection().removeAllRanges();
    } catch (err) {}
  }
};
addEventListener("pointerup", selEnd, true);
addEventListener("pointercancel", selEnd, true);
document.addEventListener(
  "dragstart",
  e => {
    if (e.target.closest && e.target.closest(DRAG_ZONES)) e.preventDefault();
  },
  true
);
document.addEventListener("selectstart", e => {
  if (document.documentElement.classList.contains("nosel")) e.preventDefault();
});
