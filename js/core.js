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

/* Odds, fixed for the season */
export const ODDS = [60, 25, 10, 4, 1]; // slots 1 to 4
export const GUARANTEE = [0, 0, 75, 20, 5]; // slot 5: rare or better
export const DUP_PARTS = [5, 10, 25, 60, 150];
export const CRAFT_COST = [40, 80, 200, 500, 1200];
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
export const UNLOCKS = [
  { n: 2, k: "file", t: "Collector's file" },
  { n: 3, k: "trail", t: "Lineage trail" },
  { n: 5, k: "worn", t: "Road-worn art" }
];
export const KEY = "pedalpull.v1";
export const SALES_KEY = "pedalpull.sales.v1";
export const CURRENCIES = ["USD", "SGD", "GBP", "EUR", "JPY", "AUD"];
export const CONDITIONS = ["Mint", "Excellent", "Good", "Fair", "Needs work"];

export const $ = s => document.querySelector(s);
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

/* ---------- state ---------- */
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
  bb: null,
  season: 0,
  dc: null,
  wc: null,
  foilDone: {},
  board: []
});
export let S = fresh();
// only this file can replace S; everyone else changes it in place, or calls setState with a whole new save
export function setState(next) {
  S = next;
}
try {
  const j = JSON.parse(localStorage.getItem(KEY) || "null");
  if (j && j.v === 1) S = Object.assign(fresh(), j);
} catch (e) {}

export let saveDoc = null;
export function setSaveDoc(doc) {
  saveDoc = doc;
}

export let writing = false,
  pendingWrite = false,
  writeTimer = 0;
export function save() {
  S.savedAt = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
  if (saveDoc) {
    clearTimeout(writeTimer);
    writeTimer = setTimeout(flush, 700);
  }
  stats();
  navDot();
}
// a dot on the Collection tab while any new pull hasn't been looked at
export function navDot() {
  const a = document.querySelector('.seg a[href="#collection"]');
  if (!a) return;
  const n = Object.values(S.owned).filter(o => o && o.nw).length;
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
export async function flush() {
  if (!saveDoc) return;
  if (writing) {
    pendingWrite = true;
    return;
  }
  writing = true;
  try {
    await saveDoc.set(JSON.parse(JSON.stringify(S)));
  } catch (e) {
    note("Saving to your account failed just now, so progress is kept in this browser.");
  }
  writing = false;
  if (pendingWrite) {
    pendingWrite = false;
    flush();
  }
}
export const note = t => {
  $("#saveNote").textContent = t;
};
let toastT = 0;
export function toast(t) {
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("on"), 3200);
}
function setStat(sel, v) {
  const el = $(sel),
    s = String(v);
  if (el.textContent === s) return;
  const first = el.textContent === "0" && !el.dataset.seen;
  el.dataset.seen = 1;
  el.textContent = s;
  if (first) return;
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 260);
}
export function stats() {
  setStat("#sPacks", S.packs);
  setStat("#sParts", S.parts);
  setStat("#sOwned", `${Object.keys(S.owned).length}/${P.pedals.length}`);
  const m = $("#mute");
  m.textContent = S.mute ? "Sound off" : "Sound on";
  m.setAttribute("aria-pressed", String(S.mute));
}

/* with a mouse, dragging a card, the tin's lid or the big card selects nothing on the page */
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
