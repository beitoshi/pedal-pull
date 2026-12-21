/* Pedal Pull app, seasons 1 and 2. Data lives in data.js (window.PP). */
{
const P = window.PP;
const TIERS = P.tiers;
const byId = Object.fromEntries(P.pedals.map(p => [p.id, p]));
const famById = Object.fromEntries(P.families.map(f => [f.id, f]));
// each pedal belongs to its family's season; tiers are fixed within a season
const seasonOf = p => "Season " + (famById[p.f]?.season || 1);
const kids = {};
for (const p of P.pedals) if (p.p) (kids[p.p] = kids[p.p] || []).push(p.id);

/* Odds, fixed for the season */
const ODDS = [60, 25, 10, 4, 1];      // slots 1 to 4
const GUARANTEE = [0, 0, 75, 20, 5];  // slot 5: rare or better
const DUP_PARTS = [5, 10, 25, 60, 150];
const CRAFT_COST = [40, 80, 200, 500, 1200];
const FOIL_CHANCE = 1 / 12;
const FOIL_DUP_X = 2;       // a foil duplicate pays this many times the usual parts (2026-12-20)
const FAMILY_BONUS = 3;
/* 2026-12-20 (design review): finishing a family pays by its size: up to 12 pedals 2 boxes, up to 20 pedals 3, bigger 4 (Klon 2, Big Muff 4, the rest 3) */
const famBonus = fid => { const n = P.pedals.filter(p => p.f === fid).length; return n <= 12 ? 2 : n <= 20 ? FAMILY_BONUS : 4; };
/* Foil sets (2026-12-19): every family has a second set to finish in foil. Foils still come from boxes (1 in 12 cards),
   and a pedal you own can be made foil for half what it costs to make. A finished foil family pays FOIL_BONUS boxes. */
const FOIL_MAKE = CRAFT_COST.map(c => c / 2);
const FOIL_BONUS = 3;
const PITY = 19;            // boxes in a row with no legendary; card 5 of the next box is then legendary
const DAILY_BANK = 2;       // daily boxes that wait for you if you miss days
const BONUS_EVERY = 3;      // every third daily box claimed brings a bonus box
const QUIZ_DAILY = 3, QUIZ_PARTS = 5;
const MISSING_FIRST = 0.5;  // card 5 picks from the pedals you don't own yet half the time (2026-12-17)
const DAY_PARTS = 15, WEEK_BOXES = 1; // today's challenge pays parts; the week's three together pay a box
const UNLOCKS = [{ n: 2, k: "file", t: "Collector's file" }, { n: 3, k: "trail", t: "Lineage trail" }, { n: 5, k: "worn", t: "Road-worn art" }];
const KEY = "pedalpull.v1";
const SALES_KEY = "pedalpull.sales.v1";
const CURRENCIES = ["USD", "SGD", "GBP", "EUR", "JPY", "AUD"];
const CONDITIONS = ["Mint", "Excellent", "Good", "Fair", "Needs work"];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); };
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const parseYmd = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };

/* ---------- state ---------- */
const fresh = () => ({ v: 1, packs: 3, parts: 0, owned: {}, read: {}, opened: 0, lastDaily: "", streak: 0, claimed: {}, quiz: 0, famDone: {}, mute: false, show: [], welcomed: false, savedAt: 0, dry: 0, wish: "", clean: {}, dq: null, gig: null, bb: null, season: 0, dc: null, wc: null, foilDone: {}, board: [] });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j && j.v === 1) S = Object.assign(fresh(), j); } catch (e) {}

let DB = null, USER = null, saveDoc = null, CAN_WRITE = null, salesOnline = false;
let SALES = [];
try { const j = JSON.parse(localStorage.getItem(SALES_KEY) || "[]"); if (Array.isArray(j)) SALES = j; } catch (e) {}

let writing = false, pendingWrite = false, writeTimer = 0;
function save() {
  S.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (saveDoc) { clearTimeout(writeTimer); writeTimer = setTimeout(flush, 700); }
  stats(); navDot();
}
// a dot on the Collection tab while any new pull hasn't been looked at
function navDot() {
  const a = document.querySelector('.seg a[href="#collection"]'); if (!a) return;
  const n = Object.values(S.owned).filter(o => o && o.nw).length;
  a.classList.toggle("dotted", n > 0);
  a.setAttribute("aria-label", n ? `Collection, ${n} new` : "Collection");
}
function markSeen(id) {
  const o = S.owned[id]; if (!o || !o.nw) return;
  delete o.nw; save();
  document.querySelectorAll(`#grid [data-id="${id}"] .ndot`).forEach(d => { d.classList.add("out"); setTimeout(() => { const c = d.parentNode; d.remove(); if (c) c.classList.remove("hasdot"); }, 320); });
  document.querySelectorAll(`#grid [data-id="${id}"]`).forEach(b => b.setAttribute("aria-label", byId[id].n));
}
async function flush() {
  if (!saveDoc) return;
  if (writing) { pendingWrite = true; return; }
  writing = true;
  try { await saveDoc.set(JSON.parse(JSON.stringify(S))); }
  catch (e) { note("Saving to your account failed just now, so progress is kept in this browser."); }
  writing = false;
  if (pendingWrite) { pendingWrite = false; flush(); }
}
const note = t => { $("#saveNote").textContent = t; };

/* ---------- sound: every sound is a recording, from Kenney's Casino Audio and Freesound (all CC0), see sfx/CREDITS.txt ---------- */
const SFX = {
  ctx: null, out: null,
  rec: {}, raw: {},
  names: ["shake", "pop", "clank", "takeout", "deal", "flip", "fan", "next", "tick", "uncommon", "rare", "epic", "legendary"],
  // the sounds of opening a box load first and are decoded straight away, before any tap, so they are ready the moment the app is;
  // the bigger rarity sounds follow once those are in
  core: ["tick", "shake", "pop", "clank", "takeout", "flip", "deal", "next", "fan"],
  wait: {},
  load() {
    const get = (n, hi) => fetch(`sfx/${n}.mp3`, hi ? { priority: "high" } : {}).then(r => r.ok ? r.arrayBuffer() : null)
      .then(b => { if (b) { this.raw[n] = b; this.decode(n); } }).catch(() => {});
    const rest = this.names.filter(n => !this.core.includes(n));
    Promise.all(this.core.map(n => get(n, true))).then(() => rest.forEach(n => get(n)));
  },
  // decoding needs no tap: an offline context decodes before the real one exists, and its buffers play in either
  dec: null,
  decoder() {
    if (this.ctx) return this.ctx;
    if (!this.dec) { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; try { this.dec = O ? new O(1, 1, 44100) : null; } catch (e) { this.dec = null; } }
    return this.dec;
  },
  decode(n) {
    const b = this.raw[n], c = this.decoder(); if (!b || !c) return; delete this.raw[n];
    const done = d => {
      this.rec[n] = d;
      // a sound asked for a moment before it was ready still plays, as long as it is only a beat late
      const w = this.wait[n]; delete this.wait[n];
      if (w && performance.now() - w.t < 450) this.play(n, w.o);
    };
    // if the offline decode fails, keep the file so the real audio context decodes it instead
    const fail = () => { if (c !== this.ctx && !this.rec[n]) { this.raw[n] = b; if (this.ctx) this.decode(n); } };
    try { const pr = c.decodeAudioData(b.slice(0), done, fail); if (pr && pr.catch) pr.catch(fail); } catch (e) { this.raw[n] = b; }
  },
  a() {
    if (S.mute) return null;
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      const c = this.ctx, comp = c.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.out = c.createGain(); this.out.gain.value = 0.85; this.out.connect(comp).connect(c.destination);
      Object.keys(this.raw).forEach(n => this.decode(n));
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  // play a recording; stays silent if it hasn't loaded yet
  play(n, o = {}) {
    const { gain = 0.8, delay = 0, vary = 0 } = o;
    const c = this.a(); if (!c) return;
    const b = this.rec[n]; if (!b) { this.wait[n] = { t: performance.now(), o }; return; }
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; if (vary) s.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
    g.gain.value = gain; s.connect(g).connect(this.out);
    s.start(c.currentTime + 0.005 + delay);
  },
  click() { this.play("tick", { gain: 0.35, vary: 0.04 }); },
  thud() { this.play("shake", { gain: 0.75 }); },
  pop() { this.play("pop", { gain: 0.7, vary: 0.03 }); },
  clank(g = 1) { this.play("clank", { gain: 0.65 * g, vary: 0.03 }); },
  // a tapped tin: the lid pops free, swings over and settles open
  lid() { this.pop(); this.play("clank", { gain: 0.3, delay: 0.7 }); },
  shimmer() { this.play("takeout", { gain: 0.5 }); },
  flip() { this.play("flip", { gain: 0.85, vary: 0.04 }); },
  deal() { this.play("deal", { gain: 0.75 }); },
  fan() { this.play("fan", { gain: 0.55 }); },
  next() { this.play("next", { gain: 0.5, vary: 0.05 }); },
  fuzz() { this.tier(4); },
  // the rarer the pedal, the bigger the reveal (Freesound CC0 recordings, levelled to match)
  tier(t) {
    if (t <= 0) return;
    if (t === 1) this.play("uncommon", { gain: 0.5 });
    else if (t === 2) this.play("rare", { gain: 0.62 });
    else if (t === 3) this.play("epic", { gain: 0.75 });
    else this.play("legendary", { gain: 0.9 });
  }
};
SFX.load();
// iPhone only lets sound start from a real tap, so every touch, click or key wakes the audio until it is running,
// with a silent blip that unlocks it for good
const audioWake = () => {
  const c = SFX.a(); if (!c) return;
  if (!SFX.blip) { try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); SFX.blip = true; } catch (e) {} }
  if (c.state === "running") ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach(t => removeEventListener(t, audioWake, true));
};
["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach(t => addEventListener(t, audioWake, { capture: true, passive: true }));
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* with a mouse, dragging a card, the tin's lid or the big card selects nothing on the page */
const DRAG_ZONES = "#reveal .slot.cur, #inspect .istage, #boxbtn";
document.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse" || e.button > 0 || !e.target.closest || !e.target.closest(DRAG_ZONES)) return;
  e.preventDefault();
  document.documentElement.classList.add("nosel");
  try { getSelection().removeAllRanges(); } catch (err) {}
}, true);
const selEnd = () => { if (document.documentElement.classList.contains("nosel")) { document.documentElement.classList.remove("nosel"); try { getSelection().removeAllRanges(); } catch (err) {} } };
addEventListener("pointerup", selEnd, true); addEventListener("pointercancel", selEnd, true);
document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest(DRAG_ZONES)) e.preventDefault(); }, true);
document.addEventListener("selectstart", e => { if (document.documentElement.classList.contains("nosel")) e.preventDefault(); });

/* ---------- art: each pedal drawn from its shape, colour and knobs ---------- */
let uid = 0;
// 2026-12-19: typefaces for the Season 3 card faces, all loaded by the page: knob names in the app's sans, heavy logos in Archivo,
// and a serif, an engraved capital and a script for the vintage and boutique logos (each with a system fallback).
const F_LAB = "'Plus Jakarta Sans', Arial, sans-serif", F_HEAVY = "Archivo, 'Arial Black', Arial, sans-serif", F_SERIF = "'DM Serif Display', Georgia, serif",
  F_CAPS = "Cinzel, Georgia, serif", F_SCRIPT = "Pacifico, 'Brush Script MT', cursive", F_MONO = "'JetBrains Mono', 'Courier New', monospace";
/* 2026-12-14: rough printed width of a word, so names and knob labels can be fitted to the pedal they sit on.
   Widths are per character, in ems, a little generous for the bold sans so a fit never runs short. */
function textW(t, sz, kind, ls) {
  const k = kind === "serif" ? .6 : kind === "script" ? .46 : kind === "light" ? .58 : 1;
  let w = 0;
  for (const ch of String(t)) {
    const u = ch.toUpperCase() === ch && ch.toLowerCase() !== ch;
    w += (/[ ]/.test(ch) ? .3 : /[.,:'’!|iIl1]/.test(ch) ? .32 : /[MWmw]/.test(ch) ? .92 : /[0-9]/.test(ch) ? .64 : u ? .72 : .6) * (kind === "sans" || kind === "light" ? (kind === "light" ? .86 : 1) : 1);
  }
  return w * sz * (kind === "sans" || kind === "light" ? 1 : k / .6 * .9) + (ls || 0) * Math.max(0, [...String(t)].length - 1);
}
/* the left and right edge of each pedal's printed face at height y, in the 200-wide drawing */
function faceEdge(a) {
  const lerp = (y, y0, x0, y1, x1) => x0 + (x1 - x0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  switch (a.s) {
    case "ts": case "boss": return () => [55, 145];
    case "mini": return () => [68, 132];
    case "muff": return a.small ? () => [50, 150] : () => [38, 162];
    case "wide": case "tape": return () => [20, 180];
    case "dmm": return () => [22, 178];
    case "mmo": return () => [24, 176];
    case "dmmtt": return () => [25, 175];
    case "re20": return () => [22, 178];
    case "bossc": return () => [58, 142];
    case "tsbox": return a.v === "od808" ? () => [56, 144] : y => y < 90 ? [58, 142] : [55, 145];
    case "ts10": return () => [54, 146];
    case "ts5": return () => [40, 160];
    case "ts7": return () => [56, 144];
    case "tsmini": return () => [70, 130];
    case "dm1": case "re201": case "echorec": case "copicat": case "ep2": case "ep3": return () => [24, 176];
    case "cc": return () => [61, 139];
    case "klon": return () => [46, 154];
    case "kl": return ({ centaur: () => [28, 172], ktr: () => [30, 170], zen: () => [28, 172], sf: () => [63, 137], archer: () => [60, 140], ct: () => [58, 142], bm: () => [56, 144] })[a.v] || (() => [69, 131]);
    case "nano": return () => [63, 137];
    case "wedge": return () => [38, 162];
    case "rvbox": return a.v === "grampian" ? () => [14, 186] : a.v === "premier" ? () => [16, 184] : () => [20, 180];
    case "rvx": return ({ fx45: () => [52, 148], spking: () => [26, 174], hg: () => [48, 152], bluesky: () => [30, 170], bigsky: () => [14, 186], rv500: () => [16, 184] })[a.v] || (() => [20, 180]);
    case "plastic": return () => [52, 148];
    case "rat": return ["bud", "fringe", "metal", "filter"].includes(a.v) ? () => [36, 164] : a.v === "jug" || a.v === "deuce" ? () => [20, 180] : a.v === "lil" ? () => [62, 138] : () => [56, 144];
    case "bm": return ({ mf: () => [46, 150], ram: () => [36, 164], dlx: () => [20, 180], fm3: () => [24, 176], little: () => [54, 146], bass: () => [54, 146], hoof: () => [56, 144], musket: () => [56, 144], vd1: () => [44, 156] })[a.v] || (["triri", "ramri", "oari", "grri", "nano", "bm2", "supa"].includes(a.v) ? () => [63, 137] : () => [40, 160]);
    case "ff": if (a.v === "m173") return () => [54, 146]; if (a.v === "sun") return () => [62, 138]; if (a.v === "f69") return () => [60, 140];
      { const r = /^ffm/.test(a.v) ? 56 : 72; return y => { const h = Math.sqrt(Math.max(0, r * r - (y - 102) ** 2)); return [100 - h, 100 + h]; }; }
    case "round": { const r = a.small ? 56 : 72; return y => { const h = Math.sqrt(Math.max(0, r * r - (y - 102) ** 2)); return [100 - h, 100 + h]; }; }
    case "coffin": return y => y < 77 ? [lerp(y, 25, 67, 74, 44), lerp(y, 25, 133, 74, 156)] : [lerp(y, 80, 43, 172, 52), lerp(y, 80, 157, 172, 150)];
    case "wah": { const k = a.small ? .78 : 1, X = v => 100 + (v - 100) * k, Yi = v => 176 - (176 - v) * k;
      // above the heel plate: the dark treadle; on the plate: the chrome
      return y => y >= Yi(144) ? [X(a.flat ? 52 : 56), X(a.flat ? 148 : 144)] : a.flat ? [X(58), X(142)] : [X(lerp(176 - (176 - y) / k, 32, 71, 140, 63)), X(lerp(176 - (176 - y) / k, 32, 129, 140, 137))]; }
    default: return () => [58, 142];
  }
}
function art(p, dim, worn) {
  const a = p.a, id = "g" + (++uid);
  const c = dim ? "rgba(128,128,140,.22)" : a.c, kc = dim ? "rgba(128,128,140,.32)" : (a.kc || "#161616"), metal = dim ? "rgba(128,128,140,.32)" : "#c9ccd1";
  const kp = [];
  const knob = (x, y, r) => (kp.push([x, y, r]), "") + `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/>` + (dim ? "" : `<circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#fff" opacity=".18"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * .75}" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`);
  const sw = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${metal}"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}"/>`;
  const led = (x, y) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="7" fill="#ff3b3b" opacity=".25"/><circle class="led" cx="${x}" cy="${y}" r="3.5" fill="#ff3b3b"/>`;
  let body = "", parts = "", extra = "";
  const row = (n, y, x0, x1, r) => { let s = ""; for (let i = 0; i < n; i++) s += knob(n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1), y, r); return s; };
  switch (a.s) {
    case "ts":
      body = `<rect x="55" y="22" width="90" height="150" rx="10"/>`;
      parts = `<rect x="63" y="96" width="74" height="68" rx="6" fill="#000" opacity=".22"/>` +
        (a.k === 3 ? knob(76, 48, 11) + knob(124, 48, 11) + knob(100, 66, 7) : row(a.k, 52, 72, 128, a.k > 4 ? 6 : 8)) + led(100, 86);
      break;
    case "boss":
      body = `<path d="M55 24 H145 V172 H55 Z"/>`;
      parts = `<path d="M58 98 H142 V168 H58 Z" fill="#111" opacity=".55"/>` + row(a.k, 50, 72, 128, 9) + led(100, 80);
      break;
    case "mini":
      body = `<rect x="68" y="40" width="64" height="122" rx="8"/>`;
      parts = (a.k === 3 ? knob(85, 62, 8) + knob(115, 62, 8) + knob(100, 84, 6) : row(a.k, 66, 85, 115, 8)) + led(100, 104) + sw(100, 136, 10);
      break;
    case "muff": {
      // 2026-12-14: the real Big Muff box is a little taller than wide; small = the newer, smaller reissue box
      const sm = a.small, x = sm ? 50 : 38, w = sm ? 100 : 124, y = sm ? 40 : 24, h = sm ? 124 : 150, r = sm ? 9 : 11;
      body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
      parts = (a.lay === "tri" ? knob(sm ? 78 : 70, sm ? 64 : 56, r) + knob(sm ? 122 : 130, sm ? 64 : 56, r) + knob(100, sm ? 88 : 86, r) : row(a.k, sm ? 66 : 58, x + (sm ? 20 : 30), x + w - (sm ? 20 : 30), a.k > 3 ? 8 : r)) +
        sw(100, sm ? 146 : 146, sm ? 9 : 11) + led(x + w - 17, sm ? 146 : 146);
      break;
    }
    case "wide": {
      // a long, low box: big delays and the Deluxe Big Muff; fs = how many footswitches
      body = `<rect x="20" y="50" width="160" height="114" rx="8"/>`;
      parts = row(a.k, 78, 42, 158, a.k > 6 ? 6.5 : a.k > 4 ? 8 : 10) + (a.pad ? `<rect x="40" y="114" width="120" height="40" rx="5" fill="${dim ? "rgba(128,128,140,.3)" : "#1e1e1f"}"/>` + (dim ? "" : [122, 130, 138, 146].map(y => `<line x1="46" y1="${y}" x2="154" y2="${y}" stroke="#3a3a3d" stroke-width="1.2"/>`).join("")) + led(166, 66)
        : a.fs === 3 ? sw(52, 140, 9.5) + sw(100, 140, 9.5) + sw(148, 140, 9.5) + led(166, 112)
        : a.fs === 2 ? sw(64, 140, 10) + sw(136, 140, 10) + led(100, 140) : sw(100, 140, 11) + led(150, 140));
      break;
    }
    case "dmm": {
      // 2026-12-15: the five-knob Deluxe Memory Man, drawn from the user's photo of a real one: brushed steel box,
      // black diagonal panel lower left with the outlined name, red knob scales and labels, jacks and slide switches on top.
      // Maker's name and "made in" line left off on purpose (project rule).
      const red = "#e2231a", lt = "#e9e9e6";
      body = `<rect x="22" y="40" width="156" height="123" rx="5"/>`;
      const jack = x => `<rect x="${x - 5}" y="34" width="10" height="7" rx="1.5" fill="${metal}"/>` + (dim ? "" : `<rect x="${x - 3}" y="35.5" width="6" height="3.5" rx="1" fill="#4a4d52"/>`);
      const slide = x => `<rect x="${x - 4}" y="36" width="8" height="5" rx="1" fill="${metal}"/><rect x="${x - 1.8}" y="31.5" width="3.6" height="8" rx=".8" fill="${dim ? "rgba(128,128,140,.45)" : "#1a1a1a"}"/>`;
      const hw = jack(78) + jack(104) + jack(130) + slide(50) + slide(157);
      // a red scale round each knob, open at the bottom, with tick marks
      const scale = (x, y, R) => { if (dim) return ""; const pt = (d, r) => [x + r * Math.cos(d * Math.PI / 180), y + r * Math.sin(d * Math.PI / 180)].map(v => v.toFixed(1));
        const [sx, sy] = pt(135, R), [ex, ey] = pt(45, R); let t = `<path d="M${sx} ${sy} A${R} ${R} 0 1 1 ${ex} ${ey}" fill="none" stroke="${red}" stroke-width=".7"/>`;
        for (let i = 0; i <= 10; i++) { const d = 135 + i * 27, [a1, b1] = pt(d, R), [a2, b2] = pt(d, R + (i % 5 ? 1.6 : 2.6)); t += `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="${red}" stroke-width=".6"/>`; }
        return t; };
      const K = [[119, 70], [157, 70], [158, 104], [158, 140], [120, 140]];
      if (!dim) extra = `<pattern id="${id}b" width="37" height="3.4" patternUnits="userSpaceOnUse"><rect y=".5" width="37" height=".45" fill="#fff" opacity=".13"/><rect x="8" y="2.2" width="22" height=".4" fill="#000" opacity=".06"/></pattern>`;
      const L = (x, y, t, sz, col, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="700"'} fill="${col}" ${more || ""}>${t}</text>`;
      parts = hw + (dim ? "" : `<rect x="22" y="40" width="156" height="123" rx="5" fill="url(#${id}b)"/>` +
          [[40, 43.5], [60, 43.5], [146, 43.5], [168, 43.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#8e9196"/>`).join("") +
          `<path d="M28 56 Q28 51 32.5 53.6 L138 134 V154 Q138 158 134 158 H32 Q28 158 28 154 Z" fill="#141414"/>`) +
        K.map(([x, y]) => scale(x, y, 12.5)).join("") + K.map(([x, y]) => knob(x, y, 9.5)).join("") +
        sw(48, 140, 7) + led(50, 56) + led(119, 93.5);
      if (!dim) parts +=
        // top row labels
        L(51, 50.5, "Power", 3.6, red) + L(78, 50.5, "Echo Out", 3.6, red) + L(104, 50.5, "Direct Out", 3.6, red) + L(130, 50.5, "Input", 3.6, red) + L(157, 50.5, "Chorus Vibrato", 3.6, red) +
        // knob labels
        L(119, 86.5, "Level", 3.8, red) + L(157, 87, "Blend", 3.8, red) + L(158, 121, "Feedback", 3.8, red) + L(158, 157.5, "Delay", 3.8, red) + L(120, 157.5, "Chorus-Vibrato", 3.6, lt) + L(119, 102, "OverLoad", 3.6, red) +
        // the printed name: red DELUXE, outlined MEMORY MAN, the diagonal Echo/Chorus/Vibrato along the panel's edge
        L(80.5, 84, "Echo/Chorus/Vibrato", 5.4, red, 'transform="rotate(37 80.5 84)"') +
        `<text x="30.5" y="102.5" font-family="'Arial Black', Arial, Helvetica, sans-serif" font-size="13" font-weight="900" fill="${red}" stroke="#f0d8d4" stroke-width=".35" textLength="42" lengthAdjust="spacingAndGlyphs">DELUXE</text>` +
        `<text x="30.5" y="126.5" font-family="Arial, Helvetica, sans-serif" font-size="17.5" font-weight="700" fill="none" stroke="#d4d6d9" stroke-width=".85" textLength="72" lengthAdjust="spacingAndGlyphs">MEMORY</text>` +
        `<text x="61" y="140.5" font-family="Arial, Helvetica, sans-serif" font-size="17.5" font-weight="700" fill="none" stroke="#d4d6d9" stroke-width=".85" textLength="42" lengthAdjust="spacingAndGlyphs">MAN</text>`;
      break;
    }
    case "mmo": {
      // 2026-12-15: the first Memory Man (1976), drawn from a photo of a real one: plain grey box, a thin black frame round
      // the name on the left and another round the three stacked knobs on the right, jacks and the boost switch on top.
      // Maker's name and "made in" line left off on purpose (project rule).
      const ink = "#151515";
      body = `<rect x="24" y="46" width="152" height="120" rx="5"/>`;
      const jack = x => `<rect x="${x - 5}" y="40" width="10" height="7" rx="1.5" fill="${metal}"/>` + (dim ? "" : `<rect x="${x - 3}" y="41.5" width="6" height="3.5" rx="1" fill="#4a4d52"/>`);
      parts = jack(60) + jack(86) + jack(118) + `<rect x="148" y="41" width="9" height="6" rx="1" fill="${metal}"/><rect x="150.5" y="35" width="4" height="9" rx="1" fill="${dim ? "rgba(128,128,140,.45)" : "#1a1a1a"}"/>` +
        (dim ? "" : `<circle cx="136" cy="45" r="1.6" fill="#9a9ea3"/>` +
          `<rect x="30" y="62" width="106" height="98" rx="5" fill="none" stroke="${ink}" stroke-width=".9"/><rect x="141" y="62" width="30" height="98" rx="5" fill="none" stroke="${ink}" stroke-width=".9"/>`) +
        knob(156, 77, 9) + knob(156, 106, 9) + knob(156, 135, 9) + sw(46, 147, 6.5);
      if (!dim) {
        const L = (x, y, t, sz) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${ink}">${t}</text>`;
        parts += L(60, 54, "ECHO", 3.8) + L(86, 54, "DIRECT", 3.8) + L(118, 54, "INPUT", 3.8) + L(150, 54, "BOOST ▸▸", 3.8) +
          `<path d="M56 55.5 V58 H64.5 M81.5 58 H90 V55.5" fill="none" stroke="${ink}" stroke-width=".55"/>` + L(73, 59.3, "OUTPUT", 3.3) +
          L(156, 92, "BLEND", 3.9) + L(156, 121, "FEEDBACK", 3.9) + L(156, 150.5, "DELAY", 3.9) +
          `<text x="37" y="90" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="${ink}" textLength="88" lengthAdjust="spacingAndGlyphs">MEMORY</text>` +
          `<text x="37" y="113" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="${ink}" textLength="43" lengthAdjust="spacingAndGlyphs">MAN</text>` +
          `<text x="37.5" y="127" font-family="'Arial Narrow', Arial, sans-serif" font-size="5.6" font-weight="700" fill="${ink}" textLength="87" lengthAdjust="spacingAndGlyphs">SOLID STATE ECHO/ANALOG DELAY LINE</text>`;
      }
      break;
    }
    case "dmmtt": {
      // 2026-12-15: the Deluxe Memory Man 1100-TT, drawn from the maker's product photo: pale rim, blue face with a red and
      // navy line round it and a darker diagonal on the left, six knobs along the top, tap-divide and expression buttons,
      // the outlined name with a red model tag, two footswitches and jacks on both sides. Maker's name left off on purpose.
      const red = "#d6262b", navy = "#1c2c6e", wh = "#f4f6fa", amb = "#ffb21e";
      body = `<rect x="20" y="40" width="160" height="132" rx="6"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4}" width="6" height="8" rx="1" fill="${metal}"/>`;
      parts = sj(14, 74) + sj(14, 102) + sj(14, 130) + sj(180, 74) + sj(180, 102) + sj(180, 130) + `<rect x="95" y="35" width="10" height="6" rx="1.5" fill="${metal}"/>`;
      if (!dim) {
        extra = `<clipPath id="${id}f"><rect x="25" y="45" width="150" height="122" rx="3"/></clipPath>`;
        let traces = "";
        [[112, 108, 150, 108, 150, 96, 172, 96], [118, 150, 140, 150, 140, 122, 160, 122], [128, 160, 165, 160], [104, 82, 118, 82, 118, 70, 172, 70], [96, 160, 108, 160, 108, 142, 130, 142]]
          .forEach(p => { let d = "M" + p[0] + " " + p[1]; for (let i = 2; i < p.length; i += 2) d += " L" + p[i] + " " + p[i + 1]; traces += `<path d="${d}" fill="none" stroke="#8cc4ec" stroke-width=".7" opacity=".7"/><circle cx="${p[0]}" cy="${p[1]}" r="1.2" fill="#8cc4ec" opacity=".8"/>`; });
        parts += `<g clip-path="url(#${id}f)"><rect x="25" y="45" width="150" height="122" fill="#4f9ad6"/>${traces}<path d="M25 45 H92 L64 167 H25 Z" fill="#1f4fb4"/></g>` +
          `<rect x="26.5" y="46.5" width="147" height="119" rx="2.5" fill="none" stroke="${red}" stroke-width=".9"/><rect x="28.5" y="48.5" width="143" height="115" rx="2" fill="none" stroke="${navy}" stroke-width=".9"/>`;
      }
      parts += row(6, 62, 40, 160, 7.5);
      if (!dim) {
        const L = (x, y, t, sz, col, anc) => `<text x="${x}" y="${y}" text-anchor="${anc || "middle"}" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${col || wh}">${t}</text>`;
        const pill = (x, y, w, t) => `<rect x="${x - w / 2}" y="${y - 4}" width="${w}" height="8" rx="4" fill="${red}"/>` + L(x + 3, y + 1.3, t, 3.2) + `<circle cx="${x - w / 2 + 4.5}" cy="${y}" r="2.6" fill="${wh}"/>`;
        const dot = (x, y, col) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${col}"/>`;
        parts += ["BLEND", "GAIN", "RATE", "DEPTH", "FEEDBACK", "DELAY"].map((t, i) => L(40 + i * 24, 75, t, 3.4)).join("") +
          pill(50, 93, 30, "TAP DIVIDE") + pill(98, 93, 28, "EXP MODE") + dot(38, 84, amb) + dot(46, 84, amb) + dot(54, 84, amb) +
          ["RATE", "DEPTH", "FEEDBACK", "BLEND", "DELAY"].map((t, i) => dot(130, 83 + i * 5, amb) + L(133.5, 84.2 + i * 5, t, 3, wh, "start")).join("") +
          `<text x="100" y="117" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="6.5" font-weight="700" fill="none" stroke="${wh}" stroke-width=".5" textLength="30" lengthAdjust="spacingAndGlyphs">DELUXE</text>` +
          `<text x="100" y="131" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="700" fill="none" stroke="${wh}" stroke-width=".75" textLength="78" lengthAdjust="spacingAndGlyphs">MEMORY MAN</text>` +
          `<rect x="86" y="135" width="28" height="8" rx="4" fill="${red}"/>` + L(100, 140.8, "1100-TT", 4.6) +
          `<circle cx="48" cy="128" r="5.5" fill="#3cff6a" opacity=".22"/><circle cx="48" cy="128" r="2.6" fill="#3cff6a"/>` + L(48, 120.5, "BEAT", 3.2) +
          led(152, 128) + L(152, 120.5, "STATUS", 3.2) + L(48, 161.5, "TAP TEMPO", 3.3) + L(152, 161.5, "BYPASS", 3.3);
      }
      parts += sw(48, 147, 8.5) + sw(152, 147, 8.5);
      break;
    }
    case "re20": {
      // 2026-12-16: the twin-pedal RE-20, drawn from the user's photo of a real one: black textured box, a steel-framed
      // panel across the top with the model strip, olive-green knob panels (six knobs, then the big mode selector),
      // a black panel with the peak light and input knob, two big rubber pedals and the narrow strip between them.
      // Maker's names and the "COSM" mark left off on purpose (project rule).
      const steel = dim ? "rgba(128,128,140,.3)" : "#bfc2c5", olive = "#55653d", wh = "#f1f1ec", pad = dim ? "rgba(128,128,140,.2)" : "#262628";
      body = `<rect x="20" y="34" width="160" height="140" rx="5"/>`;
      const jack = (x, w) => `<rect x="${x - w / 2}" y="28.5" width="${w}" height="6" rx="1.5" fill="${metal}"/>` + (dim ? "" : `<rect x="${x - w / 2 + 2}" y="29.8" width="${w - 4}" height="3" rx="1" fill="#4a4d52"/>`);
      parts = jack(40, 7) + jack(68, 10) + jack(84, 10) + jack(100, 10) + jack(143, 10) + jack(157, 10);
      if (!dim) extra = `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.4" r=".55" fill="#fff" opacity=".07"/><circle cx="3.6" cy="3.7" r=".5" fill="#000" opacity=".25"/></pattern>` +
        `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6e8"/><stop offset=".5" stop-color="#b9bcc0"/><stop offset="1" stop-color="#d6d8db"/></linearGradient>`;
      // the steel frame and its panels
      parts += (dim ? "" : `<rect x="20" y="34" width="160" height="140" rx="5" fill="url(#${id}t)"/>`) +
        `<rect x="23" y="36" width="154" height="62" rx="2.5" fill="${dim ? steel : `url(#${id}s)`}"/>`;
      if (!dim) parts += `<rect x="28" y="38" width="144" height="8.5" rx="1" fill="#e9eaec" stroke="#8d9095" stroke-width=".4"/>` +
        `<rect x="28" y="49" width="77" height="45" rx="2" fill="${olive}"/><rect x="107" y="49" width="40" height="45" rx="2" fill="${olive}"/><rect x="149" y="49" width="23" height="45" rx="2" fill="#141414"/>` +
        [[25.5, 40], [174.5, 40], [25.5, 93], [174.5, 93]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#7d8186"/><line x1="${x - 1}" y1="${y}" x2="${x + 1}" y2="${y}" stroke="#3a3c40" stroke-width=".45"/>`).join("");
      // the two big rubber pedals with their ridges, and the strip between them
      const padd = x => `<rect x="${x}" y="102" width="62" height="70" rx="3" fill="${pad}"/>` + (dim ? "" :
        `<rect x="${x + 1.5}" y="104" width="59" height="66" rx="2" fill="#2e2e31" stroke="#1a1a1b" stroke-width=".6"/>` +
        [126, 148].map(y => `<line x1="${x + 2}" y1="${y}" x2="${x + 60}" y2="${y}" stroke="#151516" stroke-width=".9"/><line x1="${x + 2}" y1="${y + 1}" x2="${x + 60}" y2="${y + 1}" stroke="#48484c" stroke-width=".5"/>`).join(""));
      parts += padd(24) + padd(114);
      if (!dim) parts += `<rect x="88.5" y="102" width="23" height="56" rx="1.5" fill="#1c1c1e" stroke="#55575b" stroke-width=".7"/>` +
        `<path d="M93 145 Q100 141 107 145" fill="none" stroke="#6a6c70" stroke-width="1"/>` +
        `<circle cx="100" cy="111.5" r="1.3" fill="#3d5a3a"/>` +
        [[94, 122], [106, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="${y}" r="1.4" fill="#ff3b3b"/>`).join("");
      // knobs: black skirts with steel caps
      const K = [[42, 64.5], [66, 64.5], [90, 64.5], [42, 85], [66, 85], [90, 85]];
      const cap = (x, y, r) => dim ? "" : `<circle cx="${x}" cy="${y}" r="${(r * .58).toFixed(2)}" fill="#cfd2d6"/><circle cx="${x - r * .15}" cy="${y - r * .18}" r="${(r * .25).toFixed(2)}" fill="#fff" opacity=".45"/><line x1="${x}" y1="${y - r * .6}" x2="${x}" y2="${y - r * .95}" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
      parts += K.map(([x, y]) => knob(x, y, 5.5) + cap(x, y, 5.5)).join("") + knob(127, 72.5, 7.5) + cap(127, 72.5, 7.5) + knob(160.5, 84.5, 5.5) + cap(160.5, 84.5, 5.5);
      if (!dim) {
        // the mode selector's scale: twelve marks round the big knob
        let sc = "";
        for (let i = 0; i < 12; i++) { const d = (130 + i * 25) * Math.PI / 180, c1 = Math.cos(d), s1 = Math.sin(d);
          sc += `<line x1="${(127 + 10.5 * c1).toFixed(1)}" y1="${(72.5 + 10.5 * s1).toFixed(1)}" x2="${(127 + (i % 3 ? 12 : 13.2) * c1).toFixed(1)}" y2="${(72.5 + (i % 3 ? 12 : 13.2) * s1).toFixed(1)}" stroke="${wh}" stroke-width=".6"/>`; }
        parts += sc + `<circle cx="160.5" cy="62" r="5" fill="#ff3b3b" opacity=".22"/><circle cx="160.5" cy="62" r="2.2" fill="#ff3b3b"/>`;
        const L = (x, y, t, sz, col, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${col || wh}" ${more || ""}>${t}</text>`;
        parts += `<text x="31" y="44.6" font-family="Arial, Helvetica, sans-serif" font-size="6.6" font-weight="900" font-style="italic" fill="#141414">RE-20</text>` +
          `<text x="169" y="45" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="7" font-weight="700" font-style="italic" fill="#141414" textLength="50" lengthAdjust="spacingAndGlyphs">SPACE ECHO</text>` +
          L(42, 56, "BASS", 3.2) + L(66, 56, "TREBLE", 3.2) + L(90, 56, "REVERB VOLUME", 3, wh, 'textLength="23" lengthAdjust="spacingAndGlyphs"') +
          L(42, 76.5, "REPEAT RATE", 3, wh, 'textLength="20" lengthAdjust="spacingAndGlyphs"') + L(66, 76.5, "INTENSITY", 3.2) + L(90, 76.5, "ECHO VOLUME", 3, wh, 'textLength="21" lengthAdjust="spacingAndGlyphs"') +
          L(127, 55, "MODE SELECTOR", 3.2, wh, 'textLength="34" lengthAdjust="spacingAndGlyphs"') + L(127, 91.5, "REVERB ONLY", 2.8) +
          L(116, 64, "REPEAT", 2.3, wh, 'transform="rotate(-62 116 64)"') + L(139.5, 63.5, "REVERB ECHO", 2.3, wh, 'transform="rotate(60 139.5 63.5)"') +
          L(160.5, 55, "PEAK LEVEL", 2.9, wh, 'textLength="19" lengthAdjust="spacingAndGlyphs"') + L(160.5, 71.5, "INPUT", 3) + L(160.5, 75.3, "VOLUME", 3) +
          L(100, 108, "POWER", 2.9) + L(100, 115.5, "RE-20", 2.5, "#b9bcc0") + L(94, 128, "EFFECT", 2.3) + L(94, 131, "ON/OFF", 2.3) + L(106, 128, "TAP", 2.6);
      }
      break;
    }
    case "bossc": {
      // 2026-12-16: Boss compact delays drawn from photos of real ones; a.v picks the face (dm2, dm3, dm2w, dd2, dd3, re2).
      // Knobs and labels on top, the hinged pedal with the name and a black rubber pad, jacks on the sides, thumbscrew in front.
      // Maker's name and logo left off on purpose (project rule).
      const v = a.v, dd = v === "dd2" || v === "dd3", re = v === "re2", wh = "#f4f4f0";
      const ink = dd ? "#1d58c4" : v === "dm2" || v === "sd1" ? "#141414" : wh, pad = dim ? "rgba(128,128,140,.2)" : "#1c1c1d";
      body = `<rect x="55" y="24" width="90" height="148" rx="6"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
      parts = sj(49, 52) + sj(145, 52) + (v === "dm2" || v === "sd1" ? "" : sj(49, 76)) + (re ? sj(145, 76) : "");
      if (!dim) {
        if (dd) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="#121213"/>`;
        if (re) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="#2e5d3c"/>`;
        // the pedal's seam, its black rubber pad with ridges, and the thumbscrew
        parts += `<path d="M57 98.5 H143" stroke="#000" stroke-opacity=".45" stroke-width="1"/><path d="M57 99.6 H143" stroke="#fff" stroke-opacity=".18" stroke-width=".6"/>` +
          `<rect x="60" y="134" width="80" height="32" rx="3" fill="${pad}"/>` +
          [140, 145, 150, 155, 160].map(y => `<line x1="63" y1="${y}" x2="137" y2="${y}" stroke="#000" stroke-width="1"/><line x1="63" y1="${y + 1}" x2="137" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`).join("") +
          `<rect x="93" y="168" width="14" height="5.5" rx="1.5" fill="${metal}"/><line x1="96" y1="169.5" x2="96" y2="172" stroke="#6d7177" stroke-width=".6"/><line x1="100" y1="169.5" x2="100" y2="172" stroke="#6d7177" stroke-width=".6"/><line x1="104" y1="169.5" x2="104" y2="172" stroke="#6d7177" stroke-width=".6"/>`;
      }
      const cap = (x, y, r, col) => dim ? "" : `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * .85).toFixed(1)}" stroke="${col === wh || col === "#d3d6da" ? "#222" : "#fff"}" stroke-width="1.3" stroke-linecap="round"/>`;
      const led2 = (x, y) => dim ? "" : `<circle cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="${y}" r="2" fill="#ff3b3b"/>`;
      const T = (x, y, t, sz, col, more) => dim ? "" : `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="700"'} fill="${col}" ${more || ""}>${t}</text>`;
      if (dd) {
        // four knobs with blue caps on a black panel, and the delay range chart under them
        parts += [67, 89, 111, 133].map(x => knob(x, 54, 8) + cap(x, 54, 4.3, "#2f6fd6")).join("") + led2(100, 33.5) +
          T(67, 42.5, "E.LEVEL", 3.2, wh) + T(89, 42.5, "F.BACK", 3.2, wh) + T(111, 42.5, "D.TIME", 3.2, wh) + T(133, 42.5, "MODE", 3.2, wh) +
          T(63.5, 66.5, "MIN", 2.3, wh) + T(71, 66.5, "MAX", 2.3, wh) + T(133, 66.5, "HOLD", 2.4, wh);
        if (!dim) parts += `<rect x="64" y="71" width="72" height="19" rx="1" fill="none" stroke="${wh}" stroke-width=".45"/>` +
          [77, 81.5].map(y => `<line x1="64" y1="${y}" x2="136" y2="${y}" stroke="${wh}" stroke-width=".35"/>`).join("") +
          `<line x1="82" y1="71" x2="82" y2="90" stroke="${wh}" stroke-width=".35"/>` +
          T(73, 75.6, "MODE", 2.3, wh) + T(73, 80.4, "S", 2.3, wh) + T(73, 85.6, "M", 2.3, wh) + T(73, 89.3, "L", 2.3, wh) +
          T(109, 75.6, "DELAY TIME", 2.3, wh) + T(109, 80.4, "12.5 - 50ms", 2.3, wh) + T(109, 85.6, "50 - 200ms", 2.3, wh) + T(109, 89.3, "200 - 800ms", 2.3, wh) +
          T(100, 113, "Digital Delay", 7, ink, 'font-style="italic" textLength="58" lengthAdjust="spacingAndGlyphs"') + T(100, 126, v === "dd2" ? "DD-2" : "DD-3", 10, ink, 'font-weight="900"') +
          T(53, 64, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 64)"`) + T(147, 64, "INPUT", 2.4, "#555", `transform="rotate(90 147 64)"`);
      } else if (/^rv/.test(v)) {
        // 2026-12-19: Boss compact reverbs drawn from photos of real ones: the RV-2 dark grey with cream knobs on a black panel,
        // the RV-3 metallic grey with black knobs, the RV-5 dark grey, the RV-6 black with a silver panel. Check light, name on the pedal.
        const top = v === "rv6" ? "#c4c7ca" : "#121213", ti = v === "rv6" ? "#141414" : wh, cr = v === "rv2" ? 6.6 : 4.3,
          cc = v === "rv2" ? "#e9e2c8" : "#2a2b2e", lab = { rv2: ["E.LEVEL", "PRE EQ", "TIME", "MODE"], rv3: ["BALANCE", "TONE", "R.TIME", "MODE"] }[v] || ["E.LEVEL", "TONE", "TIME", "MODE"],
          nm = { rv2: ["Digital Reverb", "RV-2"], rv3: ["Digital Reverb", "/ Delay"], rv5: ["Digital Reverb", "RV-5"], rv6: ["Reverb", "RV-6"] }[v];
        if (!dim) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="${top}"/>`;
        parts += [67, 89, 111, 133].map(x => knob(x, 54, 8) + cap(x, 54, cr, cc)).join("") + led2(100, 36) + T(100, 31.2, "CHECK", 2.3, ti) +
          lab.map((t, i) => T(67 + 22 * i, 43.2, t, t.length > 6 ? 2.8 : 3.2, ti)).join("") +
          (v === "rv3" ? T(100, 108, nm[0], 7.4, wh, 'textLength="60" lengthAdjust="spacingAndGlyphs"') + T(84, 118, nm[1], 7.4, wh) + T(124, 119, "RV-3", 6.4, wh)
            : T(100, nm[0].length > 10 ? 112 : 114, nm[0], nm[0].length > 10 ? 8 : 9.5, wh, nm[0].length > 10 ? 'textLength="64" lengthAdjust="spacingAndGlyphs"' : "") + T(124, 124, nm[1], 6.4, wh)) +
          T(53, 64, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 64)"`) + T(147, 64, "INPUT", 2.4, "#555", `transform="rotate(90 147 64)"`);
      } else if (re) {
        // three double knobs (echo and reverb, intensity and tone, repeat rate and wow & flutter), then the mode knob
        parts += [71, 100, 129].map(x => knob(x, 52, 9.5) + (dim ? "" : `<circle cx="${x}" cy="52" r="5.6" fill="#3b3c3f"/><line x1="${x}" y1="52" x2="${x}" y2="47" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`)).join("") +
          knob(100, 82, 7) + led2(124, 82) +
          T(71, 39.5, "ECHO", 3.1, wh) + T(100, 39.5, "INTENSITY", 3.1, wh) + T(129, 39.5, "REPEAT RATE", 2.9, wh, 'textLength="21" lengthAdjust="spacingAndGlyphs"') +
          T(71, 66.5, "REVERB", 2.6, wh) + T(100, 66.5, "TONE", 2.6, wh) + T(129, 66.5, "WOW &amp; FLUTTER", 2.5, wh, 'textLength="23" lengthAdjust="spacingAndGlyphs"') +
          T(82, 83, "MODE", 3, wh) + T(124, 89.5, "CHECK", 2.4, wh) +
          T(100, 113, "Space Echo", 9.5, wh, 'font-style="italic" textLength="62" lengthAdjust="spacingAndGlyphs"') + T(100, 125, "RE-2", 8, wh, 'font-weight="900"') +
          T(100, 131, "SET TEMPO: HOLD", 2.5, "#bfc2c5");
      } else if (v === "sd1") {
        // the SD-1: Level and Drive either side of the small Tone knob, the check light above, the name in dark ink
        parts += knob(73, 52, 10.5) + knob(127, 52, 10.5) + knob(100, 66, 6.5) +
          cap(73, 52, 6, "#d3d6da") + cap(127, 52, 6, "#d3d6da") + cap(100, 66, 3.8, "#d3d6da") + led2(100, 35) +
          T(73, 38.5, "LEVEL", 3.4, ink) + T(127, 38.5, "DRIVE", 3.4, ink) + T(100, 56.5, "TONE", 3, ink) + T(100, 43.5, "CHECK", 2.4, ink) +
          T(100, 109, "SUPER", 6.5, ink, 'font-weight="900" letter-spacing=".6"') + T(100, 120, "OverDrive", 11, ink, 'font-style="italic" font-weight="900" textLength="56" lengthAdjust="spacingAndGlyphs"') +
          T(100, 130.5, "SD-1", 7.5, ink, 'font-weight="900"') +
          T(53, 52, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 52)"`) + T(147, 52, "INPUT", 2.4, "#555", `transform="rotate(90 147 52)"`);
      } else {
        // two big knobs either side of the small echo knob, the check light above
        const capc = v === "dm2w" ? "#d3d6da" : v === "dm3" ? wh : null;
        parts += knob(73, 52, 10.5) + knob(127, 52, 10.5) + knob(100, 66, 6.5) +
          (capc ? cap(73, 52, 6, capc) + cap(127, 52, 6, capc) + cap(100, 66, 3.8, capc) : "") + led2(100, 35) +
          T(73, 38.5, "REPEAT RATE", 3.1, ink, 'textLength="23" lengthAdjust="spacingAndGlyphs"') + T(127, 38.5, "INTENSITY", 3.1, ink) + T(100, 56.5, "ECHO", 3, ink) + T(100, 43.5, "CHECK", 2.4, ink) +
          T(100, 117, "Delay", 15, ink, 'font-style="italic" font-weight="900"') + T(100, 129.5, v === "dm2w" ? "DM-2w" : v === "dm3" ? "DM-3" : "DM-2", 8, ink, 'font-weight="900"') +
          T(53, 52, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 52)"`) + T(147, 52, "INPUT", 2.4, "#555", `transform="rotate(90 147 52)"`);
      }
      break;
    }
    case "dm1": {
      // 2026-12-16: the DM-1 Delay Machine, from photos of a real one: long black textured box, a cream control strip with the
      // input-level switch, three knobs with notched skirts and the power switch, two lamps, and the big rubber pad with one switch.
      const cream = dim ? "rgba(128,128,140,.25)" : "#e9e4d4", red = "#cf2a1f", ink = "#1b1b1b";
      body = `<rect x="20" y="42" width="160" height="126" rx="5"/>`;
      const jack = x => `<rect x="${x - 5}" y="36.5" width="10" height="6" rx="1.5" fill="${metal}"/>` + (dim ? "" : `<rect x="${x - 3}" y="37.8" width="6" height="3" rx="1" fill="#4a4d52"/>`);
      parts = jack(46) + jack(66) + jack(86) + jack(152);
      if (!dim) extra = `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.4" r=".55" fill="#fff" opacity=".07"/><circle cx="3.6" cy="3.7" r=".5" fill="#000" opacity=".25"/></pattern>`;
      parts += (dim ? "" : `<rect x="20" y="42" width="160" height="126" rx="5" fill="url(#${id}t)"/>`) + `<rect x="24" y="47" width="152" height="56" rx="2.5" fill="${cream}"/>`;
      const notch = (x, y) => dim ? "" : `<circle cx="${x}" cy="${y}" r="10.2" fill="none" stroke="#111" stroke-width="2.6" stroke-dasharray="1.7 1.5"/>`;
      parts += notch(78, 75) + knob(78, 75, 8.5) + notch(110, 75) + knob(110, 75, 8.5) + notch(142, 75) + knob(142, 75, 8.5);
      if (!dim) {
        const T = (x, y, t, sz, col, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${col || ink}" ${more || ""}>${t}</text>`;
        const tog = (x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${metal}"/><circle cx="${x}" cy="${y}" r="2.3" fill="#8b9096"/><rect x="${x - 1.2}" y="${y - 9}" width="2.4" height="9" rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>`;
        let sc = "";
        [78, 110, 142].forEach(x => { for (let i = 0; i < 11; i++) { const d = (135 + i * 27) * Math.PI / 180; sc += `<line x1="${(x + 12 * Math.cos(d)).toFixed(1)}" y1="${(75 + 12 * Math.sin(d)).toFixed(1)}" x2="${(x + 13.6 * Math.cos(d)).toFixed(1)}" y2="${(75 + 13.6 * Math.sin(d)).toFixed(1)}" stroke="${ink}" stroke-width=".5"/>`; } });
        parts += sc + tog(40, 79) + tog(164, 79) +
          T(46, 51.5, "DIRECT", 2.4) + T(66, 51.5, "OUTPUT", 2.4) + T(86, 51.5, "D+E", 2.4) + T(152, 51.5, "INPUT", 2.4) +
          T(40, 60, "INPUT LEVEL", 2.8, ink, 'textLength="20" lengthAdjust="spacingAndGlyphs"') + T(33, 72, "0", 2.4) + T(33, 80.5, "-15", 2.4) + T(33, 89, "-35", 2.4) +
          T(78, 60, "DELAY TIME", 3, ink, 'textLength="20" lengthAdjust="spacingAndGlyphs"') + T(110, 60, "INTENSITY", 3) + T(142, 60, "BALANCE", 3) +
          T(134, 91, "DIRECT", 2.2) + T(151, 91, "DELAY", 2.2) + T(142, 63.5, "MIX", 2.2) + T(164, 60, "POWER", 2.8) +
          `<text x="30" y="99" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="900" font-style="italic" fill="${red}">DM-1</text>` +
          `<rect x="58" y="92" width="44" height="8.5" rx="1" fill="none" stroke="${red}" stroke-width=".8"/>` + T(80, 98.5, "Delay Machine", 5, red, 'textLength="38" lengthAdjust="spacingAndGlyphs"') +
          [152, 164].map(x => `<circle cx="${x}" cy="110" r="4.5" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="110" r="2.2" fill="#ff3b3b"/>`).join("") +
          `<rect x="26" y="117" width="148" height="47" rx="3" fill="#121213" stroke="#2c2c2e" stroke-width=".6"/>` +
          [124, 130, 152, 158].map(y => `<line x1="30" y1="${y}" x2="170" y2="${y}" stroke="#2a2a2c" stroke-width=".6"/>`).join("") +
          T(76, 142.5, "EFFECT", 3.4, "#e6e6e2") + T(124, 142.5, "NORMAL", 3.4, "#e6e6e2");
      }
      parts += sw(100, 141, 10);
      break;
    }
    case "ep2": {
      // 2026-12-16: the tube Echoplex EP-2, from photos of real ones: dark wood frame round a brushed steel plate, the clear tape
      // cartridge in the middle with the heads above it, the long delay slider on the right and the controls along the bottom.
      const ink = "#1c1c1c";
      body = `<rect x="24" y="26" width="152" height="148" rx="7"/>`;
      if (!dim) extra = `<pattern id="${id}b" width="200" height="2" patternUnits="userSpaceOnUse"><rect width="200" height="1" fill="#fff" opacity=".12"/></pattern>` +
        `<linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dcdf"/><stop offset=".55" stop-color="#b4b8bd"/><stop offset="1" stop-color="#cfd2d6"/></linearGradient>`;
      parts = `<rect x="32" y="34" width="136" height="132" rx="2" fill="${dim ? "rgba(128,128,140,.25)" : `url(#${id}p)`}"/>`;
      const ch = (x, y) => (kp.push([x, y, 7]), "") + (dim ? `<circle cx="${x}" cy="${y}" r="6.5" fill="${kc}"/>` : `<circle cx="${x}" cy="${y}" r="6.5" fill="#151515"/><path d="M${x} ${y - 10} L${x + 3.6} ${y - 1} L${x - 3.6} ${y - 1} Z" fill="#151515"/><line x1="${x}" y1="${y - 1}" x2="${x}" y2="${y - 8}" stroke="#e8e8e8" stroke-width=".9"/>`);
      if (!dim) {
        const T = (x, y, t, sz, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${ink}" ${more || ""}>${t}</text>`;
        parts += `<rect x="32" y="34" width="136" height="132" rx="2" fill="url(#${id}b)"/>` +
          [[36, 38], [164, 38], [36, 162], [164, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#7d8186"/>`).join("") +
          // heads and tape posts above the cartridge
          [66, 84, 102].map(x => `<rect x="${x - 4.5}" y="42" width="9" height="8" rx="1.5" fill="#55595f"/><rect x="${x - 2.5}" y="49" width="5" height="2.5" fill="#2a2a2a"/>`).join("") +
          `<circle cx="52" cy="47" r="3" fill="#8b9096"/><circle cx="118" cy="47" r="3" fill="#8b9096"/>` +
          // the clear cartridge with its loop of brown tape
          `<rect x="44" y="56" width="84" height="56" rx="26" fill="#eef3f6" fill-opacity=".38" stroke="#7b8187" stroke-width="1"/>` +
          `<ellipse cx="86" cy="84" rx="32" ry="17" fill="none" stroke="#5a3b22" stroke-width="4.5" opacity=".85"/><ellipse cx="86" cy="84" rx="25" ry="11" fill="none" stroke="#6b4729" stroke-width="2" opacity=".7"/>` +
          `<path d="M54 84 L52 52 M118 84 L118 52" stroke="#5a3b22" stroke-width="1.6" opacity=".8"/>` +
          // the delay slider down the right side
          `<rect x="144" y="44" width="8" height="84" rx="4" fill="#222"/><rect x="138" y="76" width="20" height="8" rx="2" fill="#111"/><circle cx="158" cy="80" r="3.2" fill="#111"/>` +
          T(157, 92, "DELAY", 2.8, 'transform="rotate(90 157 92)"') +
          `<text x="86" y="124" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="10" font-style="italic" font-weight="700" fill="${ink}">Echoplex</text>` +
          T(122, 124, "EP-2", 4) +
          `<line x1="36" y1="132" x2="164" y2="132" stroke="#777b80" stroke-width=".6"/>` +
          [44, 58].map(x => `<circle cx="${x}" cy="149" r="4" fill="#2a2a2a"/><circle cx="${x}" cy="149" r="1.8" fill="#777"/>`).join("") +
          T(44, 140, "PLAYBACK", 2.2) + T(58, 158, "FOOT SW", 2.2) + T(80, 139, "ECHO REPEATS", 2.4) + T(122, 139, "VOLUME", 2.4) + T(101, 158, "RECORDING", 2.2) +
          `<circle cx="101" cy="149" r="5" fill="#ff3b3b" opacity=".25"/><circle cx="101" cy="149" r="2.8" fill="#e32a2a"/>` +
          `<circle cx="150" cy="150" r="3.8" fill="${metal}"/><rect x="148.8" y="141" width="2.4" height="9" rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>`;
      }
      parts += ch(80, 150) + ch(122, 150);
      break;
    }
    case "ep3": {
      // 2026-12-16: the solid-state Echoplex EP-3, from photos of real ones: black covered case with its lid edge and catches,
      // the black top with the round cartridge cover and the delay slider, and the burgundy front panel with the controls.
      body = `<rect x="24" y="34" width="152" height="136" rx="8"/>`;
      if (!dim) extra = `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#fff" opacity=".08"/><circle cx="3" cy="3" r=".5" fill="#000" opacity=".3"/></pattern>`;
      parts = "";
      if (!dim) parts += `<rect x="24" y="34" width="152" height="136" rx="8" fill="url(#${id}t)"/><rect x="24" y="34" width="152" height="9" rx="4" fill="#000" opacity=".4"/>` +
        [52, 148].map(x => `<rect x="${x - 6}" y="38" width="12" height="7" rx="1.5" fill="${metal}"/><rect x="${x - 3}" y="40" width="6" height="3" rx="1" fill="#6b6f75"/>`).join("") +
        `<rect x="32" y="50" width="136" height="72" rx="3" fill="#0d0d0e" stroke="#2b2b2e" stroke-width=".7"/>` +
        [27, 20, 12].map((r, i) => `<circle cx="84" cy="86" r="${r}" fill="${i === 2 ? "#18181a" : "none"}" stroke="#3a3a3e" stroke-width="${i ? 1 : 1.6}"/>`).join("") +
        `<circle cx="84" cy="86" r="3" fill="#55585d"/>` +
        `<rect x="134" y="58" width="8" height="56" rx="4" fill="#000" stroke="#333" stroke-width=".6"/><rect x="127" y="80" width="22" height="8" rx="2" fill="#2a2a2c"/><rect x="127" y="80" width="22" height="2" rx="1" fill="#55585d"/>` +
        `<text x="84" y="119" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="5.5" font-style="italic" font-weight="700" fill="#8f9297">Echoplex</text>` +
        `<rect x="32" y="128" width="136" height="36" rx="2.5" fill="#5c1e25"/><rect x="32" y="128" width="136" height="2" fill="#fff" opacity=".12"/>` +
        `<circle cx="46" cy="146" r="3.6" fill="${metal}"/><rect x="44.8" y="137" width="2.4" height="9" rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>` +
        [124, 140].map(x => `<circle cx="${x}" cy="146" r="4" fill="${metal}"/><circle cx="${x}" cy="146" r="1.8" fill="#2a2a2a"/>`).join("") +
        `<circle cx="157" cy="146" r="5.5" fill="#ff3b3b" opacity=".25"/><circle cx="157" cy="146" r="3.6" fill="#d42626"/><circle cx="156" cy="145" r="1.2" fill="#fff" opacity=".4"/>`;
      parts += knob(72, 146, 7) + knob(98, 146, 7);
      break;
    }
    case "re201": {
      // 2026-12-16: the RE-201 Space Echo, from photos of real ones: black covered head with a steel name strip, the meter and mic
      // knobs on the left, the green mode-selector panel, the green tone and echo panel, and the steel jack strip along the bottom.
      // Maker's name and logo left off on purpose (project rule).
      const green = "#3f6b45", wh = "#f1f1ec";
      body = `<rect x="18" y="48" width="164" height="118" rx="6"/>`;
      if (!dim) extra = `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#fff" opacity=".08"/><circle cx="3" cy="3" r=".5" fill="#000" opacity=".3"/></pattern>` +
        `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6e8"/><stop offset=".5" stop-color="#b9bcc0"/><stop offset="1" stop-color="#d6d8db"/></linearGradient>`;
      parts = "";
      if (!dim) {
        const T = (x, y, t, sz, col, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" font-weight="700" fill="${col || wh}" ${more || ""}>${t}</text>`;
        let dial = "";
        for (let i = 0; i < 12; i++) { const d = (130 + i * 25) * Math.PI / 180; dial += `<line x1="${(92 + 12 * Math.cos(d)).toFixed(1)}" y1="${(101 + 12 * Math.sin(d)).toFixed(1)}" x2="${(92 + (i % 3 ? 13.5 : 14.8) * Math.cos(d)).toFixed(1)}" y2="${(101 + (i % 3 ? 13.5 : 14.8) * Math.sin(d)).toFixed(1)}" stroke="${wh}" stroke-width=".6"/>`; }
        parts += `<rect x="18" y="48" width="164" height="118" rx="6" fill="url(#${id}t)"/>` +
          `<rect x="22" y="52" width="156" height="12" rx="1.5" fill="url(#${id}s)"/>` +
          `<text x="100" y="60.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="6.5" font-weight="700" font-style="italic" fill="#151515" textLength="62" lengthAdjust="spacingAndGlyphs">SPACE ECHO  RE-201</text>` +
          `<rect x="22" y="67" width="50" height="68" rx="2" fill="#151516"/><rect x="74" y="67" width="36" height="68" rx="2" fill="${green}"/><rect x="112" y="67" width="66" height="68" rx="2" fill="${green}"/>` +
          // the meter and the peak lamp
          `<rect x="27" y="74" width="26" height="17" rx="1.5" fill="#efe6c6" stroke="#777" stroke-width=".6"/><path d="M31 87 Q40 78 49 87" fill="none" stroke="#1b1b1b" stroke-width=".5"/><path d="M45 85 L40 89" stroke="#c0221b" stroke-width=".9"/><circle cx="40" cy="89" r="1" fill="#111"/>` +
          `<circle cx="63" cy="80" r="4.5" fill="#ff3b3b" opacity=".25"/><circle cx="63" cy="80" r="2.5" fill="#e32a2a"/>` + T(63, 73.5, "PEAK", 2.4) +
          T(34, 106, "MIC", 2.4) + T(48, 106, "MIC", 2.4) + T(62, 106, "INST", 2.4) + T(48, 129, "VOLUME", 2.6) +
          dial + T(92, 74, "MODE SELECTOR", 2.8, wh, 'textLength="30" lengthAdjust="spacingAndGlyphs"') + T(92, 124, "REVERB ONLY", 2.4) +
          T(124, 74, "BASS", 2.5) + T(142, 74, "TREBLE", 2.5) + T(160, 74, "REVERB", 2.5) +
          T(124, 103, "REPEAT RATE", 2.3, wh, 'textLength="15" lengthAdjust="spacingAndGlyphs"') + T(142, 103, "INTENSITY", 2.3, wh, 'textLength="15" lengthAdjust="spacingAndGlyphs"') + T(160, 103, "ECHO VOL", 2.3, wh, 'textLength="14" lengthAdjust="spacingAndGlyphs"') +
          `<circle cx="172" cy="125" r="3" fill="#ff3b3b" opacity=".25"/><circle cx="172" cy="125" r="1.6" fill="#e32a2a"/>` + T(160, 127, "POWER", 2.3) +
          // the jack strip
          `<rect x="22" y="138" width="156" height="23" rx="1.5" fill="url(#${id}s)"/>` +
          [32, 46, 60, 148].map(x => `<circle cx="${x}" cy="151" r="3.6" fill="#2a2a2a"/><circle cx="${x}" cy="151" r="1.5" fill="#777"/>`).join("") +
          `<circle cx="148" cy="151" r="5" fill="none" stroke="#d42626" stroke-width="1.2"/>` +
          `<rect x="70" y="149" width="22" height="4" rx="2" fill="#2a2a2a"/><rect x="77" y="146.5" width="5" height="9" rx="1" fill="#111"/>` +
          `<rect x="100" y="146" width="14" height="10" rx="1.5" fill="#2a2a2a"/><rect x="103" y="148" width="4" height="6" rx=".8" fill="#ccc"/>` +
          `<circle cx="126" cy="151" r="3.6" fill="#2a2a2a"/><circle cx="126" cy="151" r="1.5" fill="#777"/><circle cx="166" cy="151" r="3.6" fill="#2a2a2a"/><circle cx="166" cy="151" r="1.5" fill="#777"/>` +
          [[32, "MIC"], [46, "MIC"], [60, "INST"], [81, "LEVEL"], [107, "H M L"], [126, "P.A."], [148, "OUTPUT"], [166, "FOOT SW"]].map(([x, t]) => `<text x="${x}" y="143.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.3" font-weight="700" fill="#1b1b1b">${t}</text>`).join("");
      }
      parts += knob(34, 116, 5) + knob(48, 116, 5) + knob(62, 116, 5) + knob(92, 101, 9.5) +
        knob(124, 85, 5.5) + knob(142, 85, 5.5) + knob(160, 85, 5.5) + knob(124, 114, 5.5) + knob(142, 114, 5.5) + knob(160, 114, 5.5);
      break;
    }
    case "echorec": {
      // 2026-12-16: the Echorec, from photos of real ones: gold hammertone box with a vented lid, and the black front with the
      // name in spaced letters, the row of white push buttons and the knobs. The maker's name is left off on purpose (project rule).
      const wh = "#f1ece0";
      body = `<rect x="22" y="40" width="156" height="128" rx="6"/>`;
      if (!dim) extra = `<pattern id="${id}h" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="1.3" fill="#fff" opacity=".16"/><circle cx="4.6" cy="4.4" r="1.2" fill="#000" opacity=".14"/></pattern>`;
      parts = "";
      if (!dim) parts += `<rect x="22" y="40" width="156" height="128" rx="6" fill="url(#${id}h)"/>` +
        `<rect x="30" y="47" width="140" height="44" rx="4" fill="#000" opacity=".1"/>` +
        [56, 62, 68, 74, 80].map(y => `<rect x="62" y="${y}" width="76" height="2.4" rx="1.2" fill="#000" opacity=".35"/>`).join("") +
        `<rect x="26" y="98" width="148" height="66" rx="3" fill="#121212"/>` +
        `<text x="100" y="114" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="6.5" font-weight="700" letter-spacing="3" fill="${wh}">ECHOREC</text>` +
        [0, 1, 2, 3, 4, 5].map(i => `<rect x="${70 + i * 10.5}" y="101.5" width="8" height="5" rx="1" fill="#f3f3ef"/>`).join("");
      parts += row(6, 136, 44, 156, 7);
      break;
    }
    case "copicat": {
      // 2026-12-16: the valve Copicat, from photos of real ones: black case, silver top with the red tape loop running from
      // the roller over the heads to the post, a red-lined control strip with knobs, head buttons and input jacks, and the red name.
      const red = "#c8242b";
      body = `<rect x="22" y="38" width="156" height="132" rx="7"/>`;
      parts = `<rect x="29" y="45" width="142" height="118" rx="3" fill="${dim ? "rgba(128,128,140,.25)" : "#cfd2d5"}"/>`;
      if (!dim) parts += [[33, 49], [167, 49], [33, 159], [167, 159]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#7d8186"/>`).join("") +
        // the roller, the heads and the post, with the tape loop round them
        `<path d="M48 60 L148 60 Q156 60 156 68 Q156 76 148 76 L48 78" fill="none" stroke="${red}" stroke-width="2.2"/>` +
        `<circle cx="47" cy="69" r="10" fill="#2a2a2a"/><circle cx="47" cy="69" r="4" fill="#8b9096"/><circle cx="148" cy="68" r="4" fill="#8b9096"/>` +
        [74, 90, 106, 122].map(x => `<rect x="${x - 4}" y="56.5" width="8" height="7" rx="1.2" fill="#3b3e42"/>`).join("") +
        `<text x="100" y="90" text-anchor="middle" font-family="'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" font-size="13" font-style="italic" font-weight="700" fill="${red}">Copicat</text>` +
        `<rect x="35" y="95" width="130" height="62" rx="3" fill="none" stroke="${red}" stroke-width="1.1"/>` +
        [118, 127, 136, 145].map(x => `<rect x="${x - 3.2}" y="104" width="6.4" height="6.4" rx="1" fill="#1b1b1b"/><rect x="${x - 2}" y="105" width="4" height="2" fill="#fff" opacity=".25"/>`).join("") +
        [52, 72, 92, 112].map(x => `<circle cx="${x}" cy="148" r="3.6" fill="#2a2a2a"/><circle cx="${x}" cy="148" r="1.5" fill="#777"/>`).join("") +
        `<rect x="150" y="140" width="10" height="13" rx="1.5" fill="${red}"/><rect x="151.5" y="141.5" width="7" height="5" rx="1" fill="#fff" opacity=".25"/>`;
      parts += knob(48, 110, 6.5) + knob(66, 110, 6.5) + knob(84, 110, 6.5) + knob(102, 110, 6.5) + knob(130, 130, 6.5) + knob(150, 124, 6.5);
      break;
    }
    case "cc": {
      // 2026-12-16: the Carbon Copy, from photos of real ones: sparkly dark green box, three black knobs with white pointer lines,
      // the small mod button and light, the status light and the footswitch, the name in lowercase near the bottom.
      // The maker's badge is left off on purpose (project rule).
      const wh = "#f1f1ec";
      body = `<rect x="58" y="28" width="84" height="144" rx="8"/>`;
      if (!dim) extra = `<pattern id="${id}g" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.7" r=".5" fill="#fff" opacity=".35"/><circle cx="4.2" cy="4.6" r=".45" fill="#bdf5d2" opacity=".3"/><circle cx="4.8" cy="1.2" r=".35" fill="#fff" opacity=".2"/></pattern>`;
      const pk = (x, y, r) => knob(x, y, r) + (dim ? "" : `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - r}" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`);
      parts = (dim ? "" : `<rect x="58" y="28" width="84" height="144" rx="8" fill="url(#${id}g)"/>` +
          `<rect x="52" y="54" width="7" height="14" rx="2" fill="#2a2a2a"/><rect x="141" y="54" width="7" height="14" rx="2" fill="#2a2a2a"/>`) +
        pk(78, 66, 10) + pk(100, 50, 10) + pk(122, 66, 10) + sw(100, 132, 10.5);
      if (!dim) {
        const T = (x, y, t, sz, more) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="700"'} fill="${wh}" ${more || ""}>${t}</text>`;
        parts += `<circle cx="70" cy="40" r="3.2" fill="#1a1a1a" stroke="#888" stroke-width=".5"/>` + T(70, 47.5, "MOD", 3) +
          `<circle cx="70" cy="34" r="1.4" fill="#4cff7a" opacity=".9"/>` +
          T(78, 82.5, "REGEN", 3.6) + T(100, 66.5, "MIX", 3.6) + T(122, 82.5, "DELAY", 3.6) +
          T(63.5, 61, "OUTPUT", 2.6, 'transform="rotate(-90 63.5 61)"') + T(136.5, 61, "INPUT", 2.6, 'transform="rotate(90 136.5 61)"') +
          `<circle cx="100" cy="110" r="5.5" fill="#ff3b3b" opacity=".22"/><circle cx="100" cy="110" r="2.6" fill="#ff3b3b"/>` +
          `<text x="100" y="156" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="700" fill="${wh}" textLength="60" lengthAdjust="spacingAndGlyphs">carbon copy</text>` +
          T(100, 163, "analog delay", 4.2, 'font-weight="400" letter-spacing=".3"');
      }
      break;
    }
    case "tsbox": case "ts10": case "ts5": case "ts7": case "tsmini": {
      const led2ts = (x, y) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="2" fill="#ff3b3b"/>`;
      // printed words for these faces; a textLength squeezes the word with a horizontal scale, so it fits in every viewer
      const tsT = (x, y, t, sz, col, more) => { if (dim || t === "") return ""; more = more || ""; let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) { more = more.replace(/textLength="[\d.]+"/, "").replace(/lengthAdjust="[^"]*"/, ""); const k = Math.min(1, +m[1] / textW(String(t).replace(/&amp;/g, "&"), sz, "sans"));
          if (k < 1) { tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `; x = 0; y = 0; } }
        return `<text x="${x}" y="${y}" ${tf}${/text-anchor/.test(more) ? "" : 'text-anchor="middle"'} ${/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"'} font-size="${sz}" ${/font-weight/.test(more) ? "" : 'font-weight="700"'} fill="${col}" ${more}>${t}</text>`; };
      switch (a.s) {
    case "tsbox": {
      // 2026-12-16: the Tube Screamer box, drawn from photos of real ones. a.v picks the face:
      // 808 / 808ri (TS-808 and its reissue), hw (TS808HW), od855 (Overdrive II), od808 (the maker's own OD808),
      // nts (Nu Tube Screamer), ts9 (TS9, its reissue and the Keeley mod), dx (TS9DX), b (TS9B), st9 (ST9).
      // Knobs on the upper step, the hinged pedal below with the name; maker's name and logo left off on purpose (project rule).
      const v = a.v, nine = ["ts9", "dx", "b", "st9"].includes(v), flat = v === "od808";
      const lt = v === "st9" ? "#123b33" : v === "nts" ? "#1f6b45" : "#f1ead2", wh = "#f4f4ee";
      body = flat ? `<rect x="56" y="24" width="88" height="148" rx="6"/>` :
        `<path d="M66 22 H134 Q142 22 142 30 V94 H58 V30 Q58 22 66 22 Z M62 88 H138 Q145 88 145 95 V165 Q145 172 138 172 H62 Q55 172 55 165 V95 Q55 88 62 88 Z"/>`;
      const T = tsT;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
      // a ring of small dots or ticks round a knob, open at the bottom
      const scale = (x, y, R, col, tick) => { if (dim) return ""; let s = "";
        for (let i = 0; i <= 10; i++) { const d = (135 + i * 27) * Math.PI / 180, c1 = Math.cos(d), s1 = Math.sin(d);
          s += tick ? `<line x1="${(x + R * c1).toFixed(1)}" y1="${(y + R * s1).toFixed(1)}" x2="${(x + (R + (i % 5 ? 1.8 : 2.8)) * c1).toFixed(1)}" y2="${(y + (R + (i % 5 ? 1.8 : 2.8)) * s1).toFixed(1)}" stroke="${col}" stroke-width=".7"/>`
            : `<circle cx="${(x + R * c1).toFixed(1)}" cy="${(y + R * s1).toFixed(1)}" r=".75" fill="${col}"/>`; }
        return s; };
      // ridged black knob (808 style), or a black skirt with a chrome cap (9 series)
      const ridge = (x, y, r) => dim ? "" : `<circle cx="${x}" cy="${y}" r="${r - .6}" fill="none" stroke="#000" stroke-width="1.2" stroke-dasharray="1.1 1.1" opacity=".55"/>`;
      const cap = (x, y, r) => dim ? "" : `<circle cx="${x}" cy="${y}" r="${(r * .56).toFixed(2)}" fill="#cfd2d6"/><circle cx="${(x - r * .15).toFixed(1)}" cy="${(y - r * .18).toFixed(1)}" r="${(r * .22).toFixed(2)}" fill="#fff" opacity=".5"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * .9).toFixed(1)}" stroke="#1b1b1b" stroke-width="1.2" stroke-linecap="round"/>`;
      const led2 = (x, y) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="2" fill="#ff3b3b"/>`;
      const sqsw = (y) => `<rect x="87" y="${y}" width="26" height="19" rx="1.5" fill="${metal}"/>` + (dim ? "" : `<rect x="90" y="${y + 3}" width="20" height="13" rx="1" fill="#a9adb3"/><rect x="90" y="${y + 3}" width="20" height="5" rx="1" fill="#fff" opacity=".25"/>`);
      const hexsw = (x, y) => { let d = ""; for (let i = 0; i < 6; i++) { const t = (i * 60 + 30) * Math.PI / 180; d += (i ? " L" : "M") + (x + 10 * Math.cos(t)).toFixed(1) + " " + (y + 10 * Math.sin(t)).toFixed(1); }
        return `<path d="${d} Z" fill="${metal}"/><circle cx="${x}" cy="${y}" r="6.3" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}"/>` + (dim ? "" : `<circle cx="${x - 1.5}" cy="${y - 1.8}" r="2.4" fill="#fff" opacity=".3"/>`); };
      // the pedal's seam and the jacks on the sides
      parts = (flat ? sj(50, 70) + sj(144, 70) : sj(49, 104) + sj(145, 104)) +
        (dim || flat ? "" : `<path d="M56 88.6 H144" stroke="#000" stroke-opacity=".4" stroke-width="1"/><path d="M56 89.7 H144" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>`);
      if (v === "b" && !dim) {
        extra = `<pattern id="${id}sp" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".5" fill="#fff" opacity=".3"/><circle cx="4.4" cy="4" r=".4" fill="#fff" opacity=".2"/><circle cx="4" cy="1" r=".35" fill="#000" opacity=".2"/></pattern>`;
        parts += body.replace(/\/>$/, ` fill="url(#${id}sp)"/>`);
      }
      if (v === "hw" && !dim) {
        extra = `<pattern id="${id}sp" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.5" r=".45" fill="#fff" opacity=".16"/><circle cx="3.7" cy="3.6" r=".4" fill="#fff" opacity=".1"/></pattern>`;
        parts += body.replace(/\/>$/, ` fill="url(#${id}sp)"/>`);
      }
      const vert = (x, y, t, col, dn) => T(x, y, t, 3.4, col, `transform="rotate(${dn ? 90 : -90} ${x} ${y})"`);
      // a thin frame round the pedal, broken where OUTPUT and INPUT run down the sides
      const frame = (col, bottom, y0) => dim ? "" : `<path d="M62 103 V${y0} H138 V103 M62 125 V${bottom ? 165 : 160} ${bottom ? "H138" : "M138"} ${bottom ? "" : 160} V125" fill="none" stroke="${col}" stroke-width=".8"/>` +
        vert(63.2, 114, "OUTPUT", col) + vert(136.8, 114, "INPUT", col, 1);
      if (["808", "808ri", "hw", "od855"].includes(v)) {
        const k = v === "od855" ? ["DISTORTION", "LEVEL"] : ["OVERDRIVE", "LEVEL"];
        parts += scale(77, 44, 13.2, lt) + scale(123, 44, 13.2, lt) + scale(100, 62, 12.2, lt) +
          knob(77, 44, 10.5) + ridge(77, 44, 10.5) + knob(123, 44, 10.5) + ridge(123, 44, 10.5) + knob(100, 62, 9.5) + ridge(100, 62, 9.5) +
          (dim ? "" : `<circle cx="100" cy="31" r="2.9" fill="#9a9ea3"/>`) + led2(100, 31) +
          T(v === "od855" ? 75 : 77, 63.5, k[0], v === "od855" ? 3.7 : 4, lt) + T(124, 63.5, k[1], 4, lt) + (v === "hw" ? T(100, 49.5, "TONE", 3.4, lt) : "");
        if (v === "hw") {
          parts += vert(62, 114, "OUTPUT", lt) + vert(138, 114, "INPUT", lt, 1) +
            T(100, 116, "TUBE SCREAMER", 12, lt, 'textLength="66" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"') +
            T(100, 126, "TS808HW", 6, lt, 'font-weight="900"') + hexsw(100, 147);
        } else if (v === "od855") {
          parts += frame(lt, 1, 97) +
            T(69, 117, "OVERDRIVE", 11, lt, 'font-weight="900" text-anchor="start" textLength="50"') +
            T(127, 121, "II", 17, lt, `font-family="Georgia, 'Times New Roman', serif" textLength="10"`) +
            T(80, 125.5, "OD-855", 4.6, lt) + sqsw(135);
        } else {
          parts += frame(lt, 0, 97) +
            T(100, 116, "TUBE SCREAMER", 12, lt, 'textLength="66" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"') +
            T(84, 125, "Overdrive Pro", 4.8, lt, 'font-style="italic" font-weight="400"') + T(120, 125, v === "808" ? "TS-808" : "TS808", 5, lt, 'font-weight="900"') + sqsw(135);
        }
      } else if (v === "od808") {
        parts += knob(78, 48, 10) + knob(122, 48, 10) + knob(100, 67, 7) + led2(100, 34) +
          T(78, 65, "OVERDRIVE", 3.9, lt) + T(122, 65, "BALANCE", 3.9, lt) + T(100, 80, "TONE", 3.6, lt) +
          (dim ? "" : `<path d="M61 88 V166 M139 88 V166" stroke="${lt}" stroke-width=".8"/>`) +
          T(100, 100, "OD 808", 9, lt, 'font-weight="900"') +
          T(100, 117, "OVERDRIVE", 13, "none", `font-weight="900" stroke="${lt}" stroke-width=".75" textLength="70"`) +
          sw(100, 146, 8.5);
      } else if (v === "nts") {
        const gr = "#2f8a52";
        parts += knob(79, 43, 9.5) + knob(123, 43, 9.5) + knob(101, 62, 9) + knob(66, 66, 4.6) + led2(101, 30) +
          T(82, 60.5, "DRIVE", 3.8, gr) + T(123, 60.5, "LEVEL", 3.8, gr) + T(101, 77.5, "TONE", 3.8, gr) + T(66, 76, "MIX", 3, gr) + T(62, 58.5, "CL", 2.5, gr) + T(70.5, 58.5, "OD", 2.5, gr) +
          frame(gr, 0, 96) +
          T(100, 108, "TUBE SCREAMER", 10.5, gr, 'textLength="60" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"') +
          (dim ? "" : `<rect x="80" y="113" width="40" height="14" rx="4" fill="#121212"/>` +
            [93, 107].map(x => `<rect x="${x - 5}" y="117.5" width="10" height="5" rx="2.5" fill="#3fe0c8" opacity=".3"/><rect x="${x - 3.5}" y="119" width="7" height="2" rx="1" fill="#7ff5e2"/>`).join("")) +
          T(100, 133, "NTS", 4.2, gr, 'font-weight="900"') + sqsw(138);
      } else if (nine) {
        // the 9-series pedal: a black frame, the brushed nameplate on top, the ridged chrome foot pad below
        const ring = v === "ts9" ? "#d4f0c2" : v === "st9" ? "#123b33" : wh;
        const K = v === "ts9" ? [[77, 44, 10], [123, 44, 10], [100, 64, 7]] :
          v === "b" ? [[76, 43, 7.5], [124, 43, 7.5], [100, 58, 7], [78, 73, 7.5], [122, 73, 7.5]] :
          [[78, 42, 8.5], [122, 42, 8.5], [78, 70, 8.5], [122, 70, 8.5]];
        parts += K.map(([x, y, r]) => scale(x, y, r + 2.4, ring, 1)).join("") + K.map(([x, y, r]) => knob(x, y, r) + cap(x, y, r)).join("") + led2(100, v === "b" ? 31 : 30.5);
        const ink = v === "st9" ? "#123b33" : wh;
        if (v === "ts9") parts += T(77, 62, "DRIVE", 4, ink) + T(123, 62, "LEVEL", 4, ink) + T(100, 52.5, "TONE", 3.2, ink);
        if (v === "dx") parts += T(78, 55.5, "DRIVE", 3.6, ink) + T(122, 55.5, "LEVEL", 3.6, ink) + T(78, 83.5, "MODE", 3.6, ink) + T(122, 83.5, "TONE", 3.6, ink) +
          T(66.5, 78.5, "TS9", 2.2, ink) + T(66.5, 62.5, "+", 3, ink) + T(90, 62.5, "HOT", 2.2, ink) + T(91, 78.5, "TURBO", 2.2, ink);
        if (v === "b") parts += T(76, 33.5, "DRIVE", 3.6, ink) + T(124, 33.5, "LEVEL", 3.6, ink) + T(100, 69.5, "MIX", 3.4, ink) + T(78, 85, "BASS", 3.5, ink) + T(122, 85, "TREBLE", 3.5, ink);
        if (v === "st9") parts += T(78, 55.5, "DRIVE", 3.6, ink) + T(122, 55.5, "LEVEL", 3.6, ink) + T(78, 83.5, "MID BOOST", 3.4, ink) + T(122, 83.5, "TONE", 3.6, ink);
        if (!dim) {
          extra += `<linearGradient id="${id}np" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eceef0"/><stop offset=".55" stop-color="#b8bcc1"/><stop offset="1" stop-color="#dadcdf"/></linearGradient>`;
          let ridges = ""; for (let y = 131; y < 162; y += 3.2) ridges += `<line x1="66" y1="${y.toFixed(1)}" x2="134" y2="${y.toFixed(1)}" stroke="#7f8389" stroke-width=".9"/><line x1="66" y1="${(y + 1).toFixed(1)}" x2="134" y2="${(y + 1).toFixed(1)}" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/>`;
          const name = { ts9: ["TS9", "Tube Screamer"], dx: ["TS9DX", "Turbo Tube Screamer"], b: ["TS9B", "Bass Tube Screamer"], st9: ["ST9", "Super Tube Screamer"] }[v];
          const short = name[0].length <= 3;
          parts += `<rect x="60" y="95" width="80" height="71" rx="3" fill="#141414"/><rect x="63" y="98" width="74" height="27" rx="1.5" fill="url(#${id}np)"/>` +
            `<rect x="63" y="128" width="74" height="35" rx="1.5" fill="#c4c7cb"/>${ridges}` +
            T(70, 102.8, "◂OUT", 2.6, "#2a2a2a") + T(130, 102.8, "IN◂", 2.6, "#2a2a2a") +
            T(66, 117.5, name[0], short ? 12 : 8, "#151515", `font-weight="900" font-style="italic" text-anchor="start" textLength="${short ? 24 : 22}"`) +
            `<line x1="${short ? 93 : 91}" y1="110.5" x2="134" y2="110.5" stroke="#151515" stroke-width=".5"/><line x1="${short ? 93 : 91}" y1="120.5" x2="134" y2="120.5" stroke="#151515" stroke-width=".5"/>` +
            T(short ? 113.5 : 112.5, 118, name[1], short ? 6.5 : 5.8, "none", `font-style="italic" stroke="#151515" stroke-width=".42" textLength="${short ? 39 : 42}"`);
        }
      }
      break;
    }
    case "ts10": {
      // 2026-12-16: the TS10 in the Power Series box, from photos of a real one: light green case, three striped green knobs,
      // a dark banner with the name, the battery door on the left and the black rubber pedal on the right. No maker's name (project rule).
      const ink = "#163a16", wh = "#f2f2ee";
      body = `<rect x="54" y="24" width="92" height="148" rx="6"/>`;
      const T = tsT;
      const nums = (x, y, R) => { if (dim) return ""; let s = ""; for (let i = 0; i <= 10; i += 2) { const d = (135 + i * 27) * Math.PI / 180; s += `<text x="${(x + R * Math.cos(d)).toFixed(1)}" y="${(y + R * Math.sin(d) + .9).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.2" font-weight="700" fill="${ink}">${i}</text>`; } return s; };
      const gk = x => { kp.push([x, 54, 8.5]); return `<circle cx="${x}" cy="54" r="8.5" fill="${dim ? kc : "#57b04d"}"/>` + (dim ? "" : `<g opacity=".55">${[-4, 0, 4].map(o => `<line x1="${x - 6 + o}" y1="60" x2="${x + 6 + o}" y2="48" stroke="#d9f0c4" stroke-width="1.1"/>`).join("")}</g><circle cx="${x}" cy="54" r="8.5" fill="none" stroke="#1d4a1d" stroke-width=".8"/><line x1="${x}" y1="54" x2="${x}" y2="46.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`); };
      parts = `<rect x="48" y="58" width="6" height="9" rx="1" fill="${metal}"/><rect x="146" y="58" width="6" height="9" rx="1" fill="${metal}"/>` +
        T(68, 30.5, "▲OUT", 2.8, ink) + T(100, 30.5, "▼DC", 2.8, ink) + T(132, 30.5, "▼IN", 2.8, ink) + led2ts(100, 38) +
        [74, 100, 126].map(x => nums(x, 54, 12.5) + gk(x)).join("");
      parts += T(74, 72.5, "DRIVE", 3.6, ink) + T(100, 72.5, "TONE", 3.6, ink) + T(126, 72.5, "LEVEL", 3.6, ink);
      if (!dim) {
        let chev = ""; for (let y = 102; y < 164; y += 5) chev += `<path d="M99 ${y + 3} L119 ${y} L139 ${y + 3}" fill="none" stroke="#3a3a3d" stroke-width="1.1"/>`;
        parts += `<rect x="57" y="80" width="86" height="11" rx="1" fill="#3b3e42"/>` + T(100, 87.6, "TUBE SCREAMER CLASSIC", 4.6, wh, 'textLength="76" lengthAdjust="spacingAndGlyphs"') +
          `<rect x="57" y="95" width="36" height="72" rx="2" fill="#9ea3a8"/>` + T(75, 110, "TS10", 8, "#1c1c1c", 'font-weight="900"') +
          [118, 123, 128, 133].map(y => `<line x1="61" y1="${y}" x2="89" y2="${y}" stroke="#55595e" stroke-width=".6"/>`).join("") + T(75, 160, "◂OPEN", 3, "#1c1c1c") +
          `<rect x="96" y="95" width="46" height="74" rx="3" fill="#1c1c1d"/>${chev}`;
      }
      break;
    }
    case "ts5": {
      // 2026-12-16: the Soundtank TS5, from photos of a real one: wide black plastic body, three small knobs at the back,
      // the green label strip and the big rounded rubber pedal with round bumps. No maker's name (project rule).
      const wh = "#ececec";
      body = `<path d="M52 30 H148 Q160 30 160 42 V148 Q160 174 134 174 H66 Q40 174 40 148 V42 Q40 30 52 30 Z"/>`;
      const T = tsT;
      parts = [74, 100, 126].map(x => (dim ? "" : `<circle cx="${x}" cy="47" r="8" fill="#3a3a3d"/>`) + knob(x, 47, 6.3)).join("") +
        T(74, 38, "LEVEL", 3.4, wh) + T(100, 38, "TONE", 3.4, wh) + T(126, 38, "DIST.", 3.4, wh) +
        `<rect x="34" y="70" width="6" height="10" rx="1" fill="${metal}"/><rect x="160" y="70" width="6" height="10" rx="1" fill="${metal}"/>`;
      if (!dim) {
        const pd = "#2c2c2f";
        parts += `<rect x="46" y="60" width="108" height="22" rx="2" fill="#5fc046"/>` +
          T(91, 72, "TUBESCREAMER", 8.5, "#101010", 'font-weight="900" textLength="66" lengthAdjust="spacingAndGlyphs"') +
          T(91, 79, "SOUNDTANK", 3.6, "#101010", 'letter-spacing=".8"') + T(140, 76.5, "TS5", 9, "#101010", 'font-weight="900" font-style="italic"') +
          `<rect x="52" y="88" width="96" height="78" rx="16" fill="${pd}" stroke="#141414" stroke-width="1"/>` +
          [[76, 112], [100, 112], [124, 112], [76, 140], [100, 140], [124, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#3c3c40"/><circle cx="${x - 1.8}" cy="${y - 2}" r="2.6" fill="#fff" opacity=".1"/>`).join("");
      }
      break;
    }
    case "ts7": {
      // 2026-12-16: the Tone-Lok TS7, from photos of a real one: silver aluminium case, three recessed silver knobs, the TS9/HOT
      // mode switch, the green TS7 badge and the embossed pedal plate. No maker's name (project rule).
      const ink = "#2a2c2f";
      body = `<rect x="56" y="26" width="88" height="146" rx="6"/>`;
      const T = tsT;
      if (!dim) extra = `<pattern id="${id}br" width="40" height="2.4" patternUnits="userSpaceOnUse"><rect y=".4" width="40" height=".4" fill="#fff" opacity=".22"/><rect x="9" y="1.6" width="20" height=".3" fill="#000" opacity=".08"/></pattern>`;
      parts = `<rect x="50" y="60" width="6" height="9" rx="1" fill="${metal}"/><rect x="144" y="60" width="6" height="9" rx="1" fill="${metal}"/>` +
        (dim ? "" : `<rect x="56" y="26" width="88" height="146" rx="6" fill="url(#${id}br)"/>`) +
        [74, 100, 126].map(x => (dim ? "" : `<circle cx="${x}" cy="52" r="10.5" fill="#55585d"/><circle cx="${x}" cy="52" r="10.5" fill="none" stroke="#e8eaec" stroke-width=".6"/>`) + knob(x, 52, 8) +
          (dim ? "" : `<circle cx="${x}" cy="52" r="8" fill="#d2d5d9"/><circle cx="${x}" cy="52" r="5.5" fill="none" stroke="#9a9ea4" stroke-width=".6"/><line x1="${x}" y1="52" x2="${x}" y2="45" stroke="#1b1b1b" stroke-width="1.3" stroke-linecap="round"/>`)).join("") +
        T(100, 31.5, "DC9V", 2.6, ink) + T(74, 39, "DRIVE", 3.5, ink) + T(100, 39, "TONE", 3.5, ink) + T(126, 39, "LEVEL", 3.5, ink) +
        T(100, 70, "MODE", 3, ink) + T(86, 77.5, "TS9", 2.8, ink) + T(115, 77.5, "HOT", 2.8, ink) +
        (dim ? "" : `<rect x="92" y="72.5" width="16" height="6" rx="1" fill="#3a3c40"/><rect x="93.5" y="73.5" width="5.5" height="4" rx=".8" fill="#d9dbde"/>`) + led2ts(130, 75);
      if (!dim) {
        parts += `<path d="M57 85.5 H143" stroke="#000" stroke-opacity=".3" stroke-width="1"/>` +
          `<rect x="62" y="92" width="22" height="22" rx="1.5" fill="#8cd23c"/>` + T(73, 106.5, "TS7", 9, "#141414", 'font-weight="900"') +
          T(113, 106, "TUBESCREAMER", 7, ink, 'font-weight="900" textLength="50" lengthAdjust="spacingAndGlyphs"') +
          T(71, 123, "◂OUT", 3, ink) + T(129, 123, "IN◂", 3, ink) +
          `<rect x="64" y="128" width="72" height="38" rx="3" fill="#b5b8bc" stroke="#8a8e93" stroke-width=".8"/><rect x="68" y="132" width="64" height="30" rx="2" fill="none" stroke="#e6e8ea" stroke-width=".6"/>` +
          [[68, 132], [132, 132], [68, 162], [132, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#7d8186"/>`).join("");
      }
      break;
    }
    case "tsmini": {
      // 2026-12-16: the TS Mini, from photos of a real one: tall narrow green box, small Tone and Level knobs with the light between,
      // the big scalloped Overdrive knob, and the framed pedal with a round stomp switch. No maker's name (project rule).
      const lt = "#f1ead2";
      body = `<rect x="70" y="28" width="60" height="144" rx="5"/>`;
      const T = tsT;
      let fl = ""; for (let i = 0; i < 10; i++) { const t = i * 36 * Math.PI / 180; fl += `<circle cx="${(100 + 11 * Math.cos(t)).toFixed(1)}" cy="${(74 + 11 * Math.sin(t)).toFixed(1)}" r="3.6" fill="${kc}"/>`; }
      let hx = ""; for (let i = 0; i < 6; i++) { const t = (i * 60 + 30) * Math.PI / 180; hx += (i ? " L" : "M") + (100 + 9.5 * Math.cos(t)).toFixed(1) + " " + (147 + 9.5 * Math.sin(t)).toFixed(1); }
      parts = `<rect x="64" y="62" width="6" height="9" rx="1" fill="${metal}"/><rect x="130" y="62" width="6" height="9" rx="1" fill="${metal}"/>` +
        T(100, 33.5, "DC IN", 2.6, lt) + knob(84, 46, 5.5) + knob(116, 46, 5.5) + led2ts(100, 45) + T(84, 57, "TONE", 3, lt) + T(116, 57, "LEVEL", 3, lt) +
        fl + knob(100, 74, 11) + (dim ? "" : `<circle cx="100" cy="74" r="7" fill="#000" opacity=".25"/>`) + T(100, 93.5, "OVERDRIVE", 3.4, lt) +
        (dim ? "" : `<path d="M71 98.6 H129" stroke="#000" stroke-opacity=".4" stroke-width="1"/><path d="M71 99.7 H129" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>` +
          `<path d="M76 111 V104 H124 V111 M76 128 V165 H124 V128" fill="none" stroke="${lt}" stroke-width=".7"/>`) +
        T(76.8, 119.5, "OUTPUT", 2.6, lt, 'transform="rotate(-90 76.8 119.5)"') + T(123.2, 119.5, "INPUT", 2.6, lt, 'transform="rotate(90 123.2 119.5)"') +
        T(100, 117, "TUBE SCREAMER", 7.5, lt, 'textLength="40" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"') +
        (dim ? "" : `<line x1="82" y1="122.5" x2="92" y2="122.5" stroke="${lt}" stroke-width=".6"/><line x1="108" y1="122.5" x2="118" y2="122.5" stroke="${lt}" stroke-width=".6"/>`) + T(100, 124.2, "MINI", 4.2, lt, 'font-weight="900"') +
        `<path d="${hx} Z" fill="${metal}"/><circle cx="100" cy="147" r="6" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}"/>` + (dim ? "" : `<circle cx="98.5" cy="145.3" r="2.2" fill="#fff" opacity=".3"/>`);
      break;
    }
      }
      break;
    }
    case "bm": {
      // 2026-12-16: the Big Muff family, each drawn from photos of the real pedal. a.v picks the pedal:
      // mf (Muff Fuzz plug-in), tri (Triangle), triri, ram (Ram's Head), ramri, v3 (V3 and the Op-Amp), oari (Op-Amp reissue),
      // cw (Civil War), sovg (green bubble font), sovt (green tall font), sovb (black Russian), grri (green reissue), nyc,
      // little (XO Little), bass (XO Bass), nano, dlx (Deluxe), bm2, hoof, musket, vd1, supa (Supa Tonebender), fm3.
      // Makers' names, logos, the ram's head and the people's names on some faces are left off on purpose (project rule).
      const v = a.v, ink = "#151515", red = "#c8242b", wh = "#f3f2ee";
      const T = (x, y, t, sz, col, more) => { if (dim || t === "") return ""; more = more || ""; let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) { more = more.replace(/textLength="[\d.]+"/, "").replace(/lengthAdjust="[^"]*"/, ""); const k = Math.min(1, +m[1] / textW(String(t).replace(/&amp;/g, "&"), sz, "sans"));
          if (k < 1) { tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `; x = 0; y = 0; } }
        return `<text x="${x}" y="${y}" ${tf}${/text-anchor/.test(more) ? "" : 'text-anchor="middle"'} ${/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"'} font-size="${sz}" ${/font-weight/.test(more) ? "" : 'font-weight="700"'} fill="${col}" ${more}>${t}</text>`; };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`, SER = `font-family="Georgia, 'Times New Roman', serif"`;
      const bled = (x, y, col, r) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}"/>`;
      const scr = (x, y) => dim ? "" : `<circle cx="${x}" cy="${y}" r="1.7" fill="#9a9da2"/><line x1="${x - 1.1}" y1="${y}" x2="${x + 1.1}" y2="${y}" stroke="#55585c" stroke-width=".5"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
      const tog = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="${metal}"/>` + (dim ? "" : `<rect x="${x - .9}" y="${y - 7}" width="1.8" height="7" rx=".9" fill="#dfe1e4"/><circle cx="${x}" cy="${y - 7}" r="1.2" fill="#f2f3f4"/>`);
      // a black knob with a ridged skirt, a chicken-head pointer, a silver knurled knob, a pale knob with a dark pointer
      const rk = (x, y, r) => knob(x, y, r) + (dim ? "" : `<circle cx="${x}" cy="${y}" r="${(r + 1.3).toFixed(1)}" fill="none" stroke="#000" stroke-width="1.6" stroke-dasharray="1 1" opacity=".55"/>`);
      const ch = (x, y, r) => { kp.push([x, y, r]); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/><path d="M${x - r * .38} ${y + r * .15} L${x} ${y - r * 1.4} L${x + r * .38} ${y + r * .15} Z" fill="${kc}"/>` +
        (dim ? "" : `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".7"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * 1.25}" stroke="#fff" stroke-opacity=".8" stroke-width="1.3" stroke-linecap="round"/>`); };
      const kn = (x, y, r) => { kp.push([x, y, r]); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${metal}"/>` + (dim ? "" : `<circle cx="${x}" cy="${y}" r="${r - .5}" fill="none" stroke="#5c6066" stroke-width="1.4" stroke-dasharray=".9 .9"/><circle cx="${x}" cy="${y}" r="${(r * .62).toFixed(1)}" fill="#e6e8ea"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * .6}" stroke="#444" stroke-width="1.1" stroke-linecap="round"/>`); };
      const pk = (x, y, r) => { kp.push([x, y, r]); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/>` + (dim ? "" : `<circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#fff" opacity=".4"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * .8}" stroke="#222" stroke-width="1.4" stroke-linecap="round"/>`); };
      const brushed = () => { if (dim) return ""; extra += `<pattern id="${id}b" width="41" height="3.2" patternUnits="userSpaceOnUse"><rect y=".4" width="41" height=".45" fill="#fff" opacity=".16"/><rect x="9" y="2" width="24" height=".4" fill="#000" opacity=".07"/></pattern>`; return body.replace(/\/>$/, ` fill="url(#${id}b)"/>`); };
      const hammered = () => { if (dim) return ""; extra += `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/><circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`; return body.replace(/\/>$/, ` fill="url(#${id}h)"/>`); };
      // a dark lower panel with a round notch at the top that holds the π
      const notch = (x0, y0, w, y1, col, piCol, pr, psz) => dim ? "" : `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" rx="2.5" fill="${col}"/><circle cx="100" cy="${y0}" r="${pr}" fill="${col}"/>` +
        T(100, y0 + psz * .36, "π", psz, piCol, `${SER} font-weight="700"`);
      // the hammered Nano box with its printed face
      const nanoBox = (face, rim) => { body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
        return hammered() + (dim ? "" : `<rect x="52" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/><rect x="141" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/>` + (rim ? body.replace(/\/>$/, ` fill="${rim}"/>`) : "") +
          `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>`); };
      const nanoKnobs = (labs, col, kf) => { kf = kf || knob; return kf(80, 52, 9) + kf(120, 52, 9) + kf(100, 76, 8.5) + T(80, 67.5, labs[0], 3.8, col) + T(120, 67.5, labs[1], 3.8, col) + T(100, 91, labs[2], 3.8, col); };
      switch (v) {
        case "mf": {
          // a small plug-in box: the plug on its side goes straight into the amp
          body = `<rect x="46" y="66" width="104" height="78" rx="6"/>`;
          parts = brushed() + sj(40, 105) + `<rect x="150" y="97" width="11" height="16" rx="2" fill="${metal}"/><rect x="161" y="101.5" width="17" height="7" rx="3.5" fill="${metal}"/>` +
            (dim ? "" : `<rect x="174" y="102.8" width="4" height="4.4" rx="2" fill="#8b9096"/><line x1="168" y1="101.5" x2="168" y2="108.5" stroke="#8b9096" stroke-width=".8"/>`) +
            knob(76, 96, 11) + tog(122, 98) + T(54, 76, "INPUT", 3.6, ink, 'text-anchor="start"') + T(142, 76, "AMP", 3.6, ink, 'text-anchor="end"') +
            T(98, 131, "MUFF FUZZ", 13, ink, `${BLK} textLength="86"`);
          break;
        }
        case "tri": {
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          // the real Triangle has no light: the on glow sits round the OFF switch and only shows when it is switched on
          parts = brushed() + sj(34, 40) + sj(160, 40) + tog(62, 47) + (dim ? "" : `<circle class="ledg" cx="62" cy="44" r="6" fill="#ff7a4a" opacity="0"/>`) +
            T(48, 32, "AMPLIFIER", 3.6, ink, 'text-anchor="start"') + T(152, 32, "INPUT", 3.6, ink, 'text-anchor="end"') + T(62, 56, "OFF", 3.4, ink) +
            knob(100, 50, 11) + knob(68, 84, 11) + knob(132, 84, 11) +
            T(100, 68.5, "SUSTAIN", 4.2, ink) + T(68, 102.5, "VOLUME", 4.2, ink) + T(132, 102.5, "TONE", 4.2, ink) +
            T(100, 126, "BIG MUFF", 17, ink, `${SER} font-style="italic" textLength="94"`) + T(100, 142, "π", 15, ink, `${SER} font-weight="400"`) + sw(100, 157, 9.5);
          break;
        }
        case "triri": {
          parts = nanoBox("#d6d6d0") + nanoKnobs(["VOL", "SUSTAIN", "TONE"], ink) + T(68, 35, "OUT", 3, ink) + T(132, 35, "IN", 3, ink) +
            T(100, 102, "TRIANGLE", 4, ink, 'letter-spacing="1.3"') + T(100, 116, "BIG MUFF", 12, ink, `${SER} font-style="italic" textLength="64"`) + T(100, 130, "π", 11, ink, `${SER} font-weight="400"`) +
            sw(100, 148, 9) + bled(119, 148);
          break;
        }
        case "ram": {
          body = `<rect x="36" y="30" width="128" height="138" rx="6"/>`;
          const L = (x, y, t, sz, col, more) => T(x, y, t, sz, col, `${SER} font-style="italic" font-weight="400" ${more || ""}`);
          parts = brushed() + sj(30, 50) + sj(164, 50) + scr(43, 37) + scr(157, 37) + scr(43, 161) + scr(157, 161) +
            L(47, 45, "amplifier", 4.4, ink, 'text-anchor="start"') + L(153, 45, "input", 4.4, ink, 'text-anchor="end"') + L(100, 42, "on", 3.6, ink) +
            rk(66, 64, 11) + rk(100, 64, 11) + rk(134, 64, 11) + L(66, 86, "volume", 5.4, ink) + L(100, 86, "tone", 5.4, ink) + L(134, 86, "sustain", 5.4, ink) +
            T(100, 117, "BIG MUFF", 19, red, `${SER} font-weight="700" letter-spacing="1" textLength="104"`) + T(100, 139, "π", 19, red, `${SER} font-style="italic"`) + sw(100, 154, 9.5);
          break;
        }
        case "ramri": {
          const L = (x, y, t, sz, col, more) => T(x, y, t, sz, col, `${SER} font-style="italic" font-weight="400" ${more || ""}`);
          parts = nanoBox("#d8d8d2") + knob(80, 52, 9) + knob(120, 52, 9) + knob(100, 76, 8.5) +
            L(80, 68, "volume", 4.4, ink) + L(120, 68, "sustain", 4.4, ink) + L(100, 92, "tone", 4.4, ink) + L(68, 36, "amp", 3.4, ink) + L(132, 36, "input", 3.4, ink) +
            T(100, 110, "BIG MUFF", 12, red, `${SER} textLength="66"`) + T(100, 126, "π", 13, red, `${SER} font-style="italic"`) + sw(100, 147, 9) + bled(119, 147);
          break;
        }
        case "v3": case "nyc": {
          // the late-1970s look, also the NYC reissue: an outlined knob box, red name between red lines, π in the black panel's notch
          const nyc = v === "nyc";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts = brushed() + sj(34, 40) + sj(160, 40) + (dim ? "" : `<rect x="46" y="36" width="108" height="51" rx="3" fill="none" stroke="${ink}" stroke-width=".9"/>`) +
            T(48, 31.5, "AMPLIFIER", 3.4, ink, 'text-anchor="start"') + T(152, 31.5, "INPUT", 3.4, ink, 'text-anchor="end"') + (nyc ? "" : T(100, 31.5, "OFF ON", 3.4, ink)) +
            knob(68, 57, 10) + knob(100, 57, 10) + knob(132, 57, 10) + (nyc ? bled(84, 57) : "") +
            T(68, 79.5, "VOLUME", 4.2, ink) + T(100, 79.5, "TONE", 4.2, ink) + T(132, 79.5, "SUSTAIN", 4.2, ink) +
            (dim ? "" : `<rect x="46" y="92" width="108" height="1.6" fill="${red}"/><rect x="46" y="117" width="108" height="1.6" fill="${red}"/>`) +
            T(100, 113, "BIG MUFF", 20, "none", `${BLK} stroke="${red}" stroke-width="1" textLength="104"`) +
            notch(40, 132, 120, 172, "#141414", red, 11, 14) + sw(100, 156, 9);
          break;
        }
        case "oari": {
          const or = "#f08a24";
          parts = nanoBox(or, "#c9c9c4") + (dim ? "" : `<rect x="63" y="27" width="74" height="70" rx="3.5" fill="#141414"/><rect x="65.5" y="29.5" width="69" height="65" rx="2.5" fill="none" stroke="${or}" stroke-width=".8"/>`) +
            nanoKnobs(["VOL", "SUSTAIN", "TONE"], wh) + T(77, 92, "OpAMP", 4.4, wh) + tog(122, 90) + T(128, 87, "ON", 2.6, wh, 'text-anchor="start"') + T(128, 94.5, "OFF", 2.6, wh, 'text-anchor="start"') +
            T(100, 113, "BIG MUFF", 12, wh, `${BLK} textLength="64"`) + notch(100 - 1, 124, 2, 125, "#141414", or, 8.5, 11) + sw(100, 148, 9) + bled(119, 148);
          break;
        }
        case "cw": {
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts = sj(34, 40) + sj(160, 40) + knob(100, 45, 10) + knob(66, 70, 10) + knob(134, 70, 10) + bled(100, 72, null, 2) +
            T(100, 62, "SUSTAIN", 4, ink) + T(66, 87, "VOLUME", 4, ink) + T(134, 87, "TONE", 4, ink) +
            (dim ? "" : `<rect x="44" y="96" width="112" height="72" rx="3" fill="#3f5d86"/>`) +
            T(100, 121, "BIG MUFF", 17, "none", `font-family="Stencil, 'Arial Black', Arial, sans-serif" font-weight="900" stroke="#e7ebf0" stroke-width=".9" textLength="96"`) +
            T(100, 138, "π", 14, "none", `${SER} font-weight="700" stroke="#e7ebf0" stroke-width=".9"`) + sw(100, 155, 9);
          break;
        }
        case "sovg": case "sovt": {
          const tall = v === "sovt", dk = "#1e2a1a", nm = "#2e3a48";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts = sj(34, 40) + sj(160, 40) + knob(100, 45, 10) + knob(66, 70, 10) + knob(134, 70, 10) + bled(100, 72, null, 2) +
            (tall ? T(100, 62, "distortion", 4.4, dk, 'font-weight="400"') + T(66, 87, "volume", 4.4, dk, 'font-weight="400"') + T(134, 87, "tone", 4.4, dk, 'font-weight="400"')
              : T(100, 62, "DISTORTION", 4, dk) + T(66, 87, "VOLUME", 4, dk) + T(134, 87, "TONE", 4, dk)) +
            (tall ? T(100, 132, "BIG MUFF π", 30, nm, `font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-weight="400" textLength="100"`)
              : T(100, 118, "BIG MUFF", 18, nm, `font-family="'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="900" textLength="100"`) + T(100, 139, "-π", 17, nm, `font-family="'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="900"`)) +
            sw(100, 156, 9);
          break;
        }
        case "sovb": {
          const yl = "#f0c22e";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts = sj(34, 40) + sj(160, 40) + T(48, 31.5, "OUTPUT", 3.4, yl, 'text-anchor="start"') + T(152, 31.5, "INPUT", 3.4, yl, 'text-anchor="end"') +
            ch(100, 48, 9.5) + ch(66, 72, 9.5) + ch(134, 72, 9.5) + bled(100, 76, null, 2) +
            T(100, 66, "SUSTAIN", 4, yl) + T(66, 90, "VOLUME", 4, yl) + T(134, 90, "TONE", 4, yl) +
            T(100, 118, "BIG MUFF", 17, yl, `${BLK} textLength="98"`) + T(100, 138, "π", 16, yl, `${SER} font-weight="700"`) + sw(100, 156, 9);
          break;
        }
        case "grri": {
          parts = nanoBox(a.c) + nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink) + T(100, 100, "ОВЕРДРАЙВ", 3.8, ink, 'letter-spacing=".8"') +
            T(100, 113, "BIG MUFF", 12, ink, `${BLK} textLength="68"`) + T(100, 134, "π", 22, ink, `${SER} font-weight="700"`) + sw(100, 151, 8.5) + bled(119, 151);
          break;
        }
        case "little": case "bass": {
          // the small die-cast box
          body = `<rect x="54" y="30" width="92" height="140" rx="6"/>`;
          parts = hammered() + sj(48, 48) + sj(146, 48);
          if (v === "little") {
            parts += (dim ? "" : `<rect x="60" y="36" width="80" height="45" rx="3" fill="none" stroke="${ink}" stroke-width=".8"/>`) +
              knob(74, 53, 8.5) + knob(100, 53, 8.5) + knob(126, 53, 8.5) + T(74, 72.5, "SUSTAIN", 3.5, ink) + T(100, 72.5, "TONE", 3.5, ink) + T(126, 72.5, "VOLUME", 3.5, ink) +
              T(94, 93, "LITTLE", 6.5, red, `${BLK} textLength="30"`) + bled(118, 90.5) + T(100, 110, "BIG MUFF", 13, red, `${BLK} textLength="78"`) +
              notch(57, 121, 86, 167, "#141414", red, 9, 12) + sw(100, 148, 9);
          } else {
            const lime = "#b6e23c";
            parts += (dim ? "" : `<rect x="59" y="35" width="82" height="130" rx="3" fill="${lime}"/>`) +
              knob(74, 52, 8.5) + knob(100, 52, 8.5) + knob(126, 52, 8.5) + T(74, 70, "VOLUME", 3.4, ink) + T(100, 70, "TONE", 3.4, ink) + T(126, 70, "SUSTAIN", 3.4, ink) +
              tog(100, 87) + T(92, 88, "NORM", 3, ink, 'text-anchor="end"') + T(108, 88, "DRY", 3, ink, 'text-anchor="start"') + T(100, 78.5, "BASS BOOST", 2.8, ink) +
              T(78, 105, "bass", 9, ink, 'font-weight="700"') +
              T(89, 121, "BIG MUFF", 11, "#141414", `${BLK} textLength="54"`) + T(129, 124, "π", 24, ink, `${SER} font-weight="700"`) + sw(100, 149, 9) + bled(121, 149);
          }
          break;
        }
        case "nano": {
          parts = nanoBox("#f1efea", "#dcd9d2") + nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink) +
            T(65, 56, "AMP", 3, ink, 'transform="rotate(-90 65 56)"') + T(135, 56, "INPUT", 3, ink, 'transform="rotate(90 135 56)"') +
            T(100, 101, "Nano", 8, red, `${SER} font-style="italic"`) + T(100, 114, "BIG MUFF", 12, red, `${BLK} textLength="66"`) +
            notch(63, 124, 74, 171, "#141414", red, 8.5, 11) + sw(100, 148, 9) + bled(119, 148);
          break;
        }
        case "dlx": {
          body = `<rect x="20" y="44" width="160" height="122" rx="6"/>`;
          const K = [["VOLUME", 38], ["TONE", 62], ["SUSTAIN", 86], ["ATTACK", 110], ["GATE", 134]];
          parts = sj(14, 70) + sj(180, 70) + (dim ? "" : `<rect x="25" y="49" width="150" height="112" rx="3" fill="#141414"/><rect x="27.5" y="51.5" width="145" height="107" rx="2.5" fill="none" stroke="${red}" stroke-width=".9"/>`) +
            K.map(([t, x]) => knob(x, 69, 7.5) + T(x, 83, t, 3.3, wh)).join("") +
            T(160, 57.5, "LEVEL", 3, wh) + knob(160, 67, 7) + knob(160, 92, 7) + T(160, 105, "FREQ", 3.2, wh) + T(160, 80.5, "MIDS", 3, red) +
            tog(40, 103) + T(40, 94, "BASS BOOST", 2.8, wh) + T(40, 112, "NORMAL", 2.8, wh) +
            tog(136, 103) + T(136, 94, "HIGH", 2.8, wh) + T(136, 112, "LOW", 2.8, wh) + T(144, 104, "Q", 3.4, wh) +
            T(100, 100, "deluxe", 7, wh, 'font-weight="400"') + T(100, 117, "BIG MUFF", 13, "none", `${BLK} stroke="${red}" stroke-width=".9" textLength="58"`) + T(100, 132, "π", 12, red, `${SER} font-weight="700"`) +
            bled(64, 128, "#f4f4f4") + bled(136, 128) + sw(64, 145, 9) + sw(136, 145, 9) + T(64, 159, "MIDS", 3, wh) + T(136, 159, "BYPASS", 3, wh);
          break;
        }
        case "bm2": {
          parts = nanoBox("#c22a2e") + (dim ? "" : `<path d="M64 100 Q76 92 70 82 M136 104 Q124 96 131 86 M64 140 Q74 126 66 116 M136 136 Q126 124 134 114 M68 166 Q84 156 100 162 Q116 168 132 158" fill="none" stroke="#141414" stroke-width=".9"/>`) +
            nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink, rk) + T(100, 101, "DUAL OP-AMP", 4, ink) +
            T(100, 115, "BIG MUFF", 12.5, "none", `${BLK} stroke="#141414" stroke-width=".85" textLength="66"`) + T(100, 133, "2", 15, wh, `${BLK}`) + sw(100, 151, 8.5) + bled(119, 151, "#ffd23a");
          break;
        }
        case "hoof": {
          const dk = "#2a1d08";
          body = `<rect x="56" y="28" width="88" height="144" rx="6"/>`;
          parts = sj(50, 60) + sj(144, 60) + ch(78, 54, 9) + ch(122, 54, 9) + ch(100, 80, 8.5) + bled(100, 44, "#46e06a", 2) +
            T(78, 71, "level", 4.6, dk, `${SER} font-weight="400"`) + T(122, 71, "fuzz", 4.6, dk, `${SER} font-weight="400"`) + T(100, 96, "tone", 4.6, dk, `${SER} font-weight="400"`) +
            T(100, 121, "HOOF", 21, dk, `${SER} font-weight="700" letter-spacing="1.5" textLength="60"`) + T(100, 132, "fuzz", 7.5, dk, `${SER} font-style="italic" font-weight="400"`) + sw(100, 152, 9.5);
          break;
        }
        case "musket": {
          body = `<rect x="56" y="22" width="88" height="152" rx="10"/>`;
          parts = sj(50, 48) + sj(144, 48) +
            pk(72, 42, 7) + pk(100, 42, 7) + pk(128, 42, 7) + pk(72, 68, 7) + pk(100, 68, 7) + pk(128, 68, 7) +
            T(72, 54.5, "PRE", 3.2, wh) + T(100, 54.5, "MIDS", 3.2, wh) + T(128, 54.5, "FOCUS", 3.2, wh) + T(72, 80.5, "FUZZ", 3.2, wh) + T(100, 80.5, "TONE", 3.2, wh) + T(128, 80.5, "VOL", 3.2, wh) +
            (dim ? "" : `<path d="M61 130 V112 L73 98 L82 107 L97 88 L111 103 L121 94 L139 112 V130 Z" fill="#ecebe6"/><path d="M97 88 L101 93 L97 92 L93 95 Z M121 94 L124 98 L120 97 Z" fill="#fff"/>`) +
            T(100, 124, "MUSKET", 15, "#141414", `${SER} font-weight="700" textLength="70"`) +
            (dim ? "" : `<circle cx="84" cy="141" r="2.6" fill="none" stroke="#ecebe6" stroke-width=".9"/><circle cx="116" cy="141" r="2.6" fill="none" stroke="#ecebe6" stroke-width=".9"/>`) +
            bled(84, 141, "#ff3b3b", 1.3) + bled(116, 141, "#ff3b3b", 1.3) + sw(100, 156, 9);
          break;
        }
        case "vd1": {
          const vr = "#d3322c";
          body = `<rect x="44" y="24" width="112" height="148" rx="4"/>`;
          parts = brushed() + sj(38, 46) + sj(156, 46) + scr(48.5, 50) + scr(151.5, 50) + scr(48.5, 150) + scr(151.5, 150) +
            (dim ? "" : `<path d="M53 30 H84 L88 36 H112 L116 30 H147 V84 H53 Z" fill="#232427"/><rect x="62" y="128" width="76" height="40" rx="2" fill="#232427"/>`) +
            T(70, 36, "OUTPUT", 3.2, wh) + T(130, 36, "INPUT", 3.2, wh) + knob(70, 55, 9.5) + knob(100, 55, 9.5) + knob(130, 55, 9.5) + bled(85, 65, null, 1.8) +
            T(70, 77, "LEVEL", 4.2, wh) + T(100, 77, "TONE", 4.2, wh) + T(130, 77, "SUSTAIN", 4.2, wh) +
            T(100, 101, "VINTAGE", 14, vr, `${BLK} textLength="64"`) + T(100, 117, "DISTORTION", 14, vr, `${BLK} textLength="100"`) + T(100, 124.5, "DISTORTION / SUSTAINER", 4.2, vr) +
            sw(100, 142, 7.5) + T(100, 160, "MODEL VD1", 4.8, wh);
          break;
        }
        case "supa": {
          const pu = "#4c2a7c", pi = "#e2447a";
          body = `<rect x="58" y="22" width="84" height="154" rx="16"/>`;
          const tab = (x, y, t) => dim ? "" : `<rect x="${x - 13}" y="${y - 5}" width="26" height="7" rx="1.5" fill="${pu}"/>` + T(x, y, t, 3.6, pi);
          parts = sj(64, 18).replace('height="9"', 'height="6"') + sj(130, 18).replace('height="9"', 'height="6"') +
            T(78, 31, "INSTRUMENT", 3, pu) + T(122, 31, "AMPLIFIER", 3, pu) +
            kn(78, 48, 8) + kn(122, 48, 8) + kn(100, 78, 8) + tab(78, 64, "SUSTAIN") + tab(122, 64, "VOLUME") + tab(100, 94, "TONE") +
            T(78, 110, "SUPA", 7.5, pu, `${BLK} textLength="22"`) + T(78, 136, "TONE", 18, pi, `font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-weight="400" textLength="30"`) +
            (dim ? "" : `<text x="0" y="0" text-anchor="start" font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-size="12" fill="${pi}" transform="translate(97 136) rotate(-62) scale(.9 1)">BENDER</text>`) +
            sw(100, 156, 8);
          break;
        }
        case "fm3": {
          body = `<rect x="24" y="60" width="152" height="100" rx="5"/>`;
          const X = [52, 76, 100, 124, 148];
          parts = sj(176, 106) + sj(176, 128) + X.map(x => knob(x, 74, 7)).join("") +
            ["VOLUME", "TONE", "VOLUME", "TONE", "SUSTAIN"].map((t, i) => T(X[i], 88, t, 3, wh)).join("") +
            (dim ? "" : `<path d="M44 91.5 H84 M92 91.5 H156" stroke="${wh}" stroke-width=".5" opacity=".7"/><rect x="24" y="99" width="152" height="46" fill="#2b2c2f"/>`) +
            T(64, 95.5, "BOOSTER", 2.8, wh) + T(124, 95.5, "FUZZ", 2.8, wh) +
            T(60, 106, "BOOSTER/FUZZ", 3.4, wh, 'font-weight="400"') + sw(60, 119, 6.5) + T(140, 106, "NORMAL/EFFECT", 3.4, wh, 'font-weight="400"') + sw(140, 125, 6.5) +
            T(100, 121, "FM-3", 5, wh) + T(100, 136, "FUZZ MASTER", 10, wh, `${BLK} textLength="62"`) +
            T(172, 109, "IN PUT ▸", 3, wh, 'text-anchor="end"') + T(172, 131, "OUT PUT ▸", 3, wh, 'text-anchor="end"');
          break;
        }
      }
      break;
    }
    case "ff": {
      // 2026-12-16: the Fuzz Face family, each drawn from photos of the real pedal. a.v picks the pedal:
      // round full size: arb, dallas, crest, arb90, jdf2, jhf1, jbf3b, ejf1; round minis: ffm1, ffm2, ffm3, ffm4, ffm6;
      // boxes: m173 (Classic 108), sun (Sun Face), f69 ('69).
      // The real layout: jacks on a flat strip at the top, Volume on the left and Fuzz on the right like two eyes, the name curving
      // between them, a ribbed rubber pad over the lower half with the switch on it, and on the old ones a curved plate at the bottom.
      // Makers' names, the plate's wording and people's names on the faces are left off on purpose (project rule).
      const v = a.v, ink0 = "#151515", wh = "#f3f2ee";
      const T = (x, y, t, sz, col, more) => { if (dim || t === "") return ""; more = more || ""; let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) { more = more.replace(/textLength="[\d.]+"/, ""); const k = Math.min(1, +m[1] / textW(String(t), sz, "sans"));
          if (k < 1) { tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `; x = 0; y = 0; } }
        return `<text x="${x}" y="${y}" ${tf}${/text-anchor/.test(more) ? "" : 'text-anchor="middle"'} ${/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"'} font-size="${sz}" ${/font-weight/.test(more) ? "" : 'font-weight="700"'} fill="${col}" ${more}>${t}</text>`; };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`, SER = `font-family="Georgia, 'Times New Roman', serif"`;
      const bled = (x, y, col, r) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}"/>`;
      const hammered = (op) => { if (dim) return ""; extra += `<pattern id="${id}h" width="13" height="11" patternUnits="userSpaceOnUse">` + [[2, 2, 1.5, 1], [7.5, 1.2, 1.1, 0], [11, 4.5, 1.6, 1], [4.5, 6, 1.3, 0], [9, 8.8, 1.2, 1], [1.4, 9.5, 1, 0], [6.5, 4, .8, 1], [12, 9.8, .9, 0]]
        .map(([x, y, r, w]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${w ? "#fff" : "#000"}" opacity="${((w ? .13 : .1) * (op || 1)).toFixed(3)}"/>`).join("") + `</pattern>`; return body.replace(/\/>$/, ` fill="url(#${id}h)"/>`); };
      // a black knob top on a chrome skirt with number ticks, as on every Fuzz Face
      const sk = (x, y, r, top) => { kp.push([x, y, r + 3]); let t = "";
        if (!dim) for (let i = 0; i < 11; i++) { const g = (-135 + i * 27) * Math.PI / 180, r1 = r + 1.2, r2 = r + 2.8;
          t += `<line x1="${(x + Math.sin(g) * r1).toFixed(1)}" y1="${(y - Math.cos(g) * r1).toFixed(1)}" x2="${(x + Math.sin(g) * r2).toFixed(1)}" y2="${(y - Math.cos(g) * r2).toFixed(1)}" stroke="#55595e" stroke-width=".6"/>`; }
        const tc = dim ? kc : (top || kc);
        return `<circle cx="${x}" cy="${y}" r="${r + 3.4}" fill="${metal}"/>` + t + `<circle cx="${x}" cy="${y}" r="${r}" fill="${tc}"/>` +
          (dim ? "" : `<circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .32}" fill="#fff" opacity="${tc === "#f1efe8" ? .5 : .16}"/><line x1="${x}" y1="${y}" x2="${(x - r * .55).toFixed(1)}" y2="${(y - r * .55).toFixed(1)}" stroke="${tc === "#f1efe8" ? "#333" : "#fff"}" stroke-opacity=".8" stroke-width="1.4" stroke-linecap="round"/>`); };
      const round = { arb: { ink: ink0, plate: "#ece3c6", io: 1 }, dallas: { ink: ink0, plate: "#ece3c6", io: 1 }, crest: { ink: ink0, plate: "#ece3c6", io: 1 },
        arb90: { ink: wh, plate: "#c9ccd1", io: 1 }, jdf2: { ink: ink0 }, jhf1: { ink: ink0 }, jbf3b: { ink: "#d9b24a" }, ejf1: { ink: ink0 },
        ffm1: { ink: wh, mini: 1 }, ffm2: { ink: wh, mini: 1 }, ffm3: { ink: wh, mini: 1 }, ffm4: { ink: wh, mini: 1 }, ffm6: { ink: wh, mini: 1, top: "#f1efe8" } }[v];
      if (round) {
        const s = round.mini ? 56 / 72 : 1, X = x => +(100 + (x - 100) * s).toFixed(1), Y = y => +(102 + (y - 102) * s).toFixed(1), R = 72 * s, ink = round.ink;
        const pad = dim ? "rgba(128,128,140,.3)" : "#151515";
        body = `<circle cx="100" cy="102" r="${R.toFixed(1)}"/>`;
        // the ribbed rubber pad: a rounded wedge from between the eyes down to the rim, ribs fanning out from its top
        const padD = `M${X(92)} ${Y(90)} Q${X(100)} ${Y(81)} ${X(108)} ${Y(90)} L${X(156)} ${Y(160)} L${X(156)} ${Y(186)} L${X(44)} ${Y(186)} L${X(44)} ${Y(160)} Z`;
        extra += `<clipPath id="${id}c"><circle cx="100" cy="102" r="${(R - 1.2).toFixed(1)}"/></clipPath><clipPath id="${id}p"><path d="${padD}"/></clipPath>`;
        let ribs = "";
        if (!dim) for (let k = -13; k <= 13; k++) ribs += `<line x1="${X(100 + k * .6)}" y1="${Y(86)}" x2="${X(100 + k * 5)}" y2="${Y(186)}" stroke="#3a3a3a" stroke-width="${(1.1 * s).toFixed(2)}"/>`;
        const plate = round.plate ? `<path d="M${X(62)} ${Y(150)} Q${X(100)} ${Y(170)} ${X(138)} ${Y(150)} L${X(144)} ${Y(162)} Q${X(100)} ${Y(184)} ${X(56)} ${Y(162)} Z" fill="${dim ? "rgba(128,128,140,.35)" : round.plate}"/>` +
          (dim ? "" : `<path d="M${X(62)} ${Y(150)} Q${X(100)} ${Y(170)} ${X(138)} ${Y(150)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".8"/>`) : "";
        const jk = (x) => `<rect x="${X(x - 4.5)}" y="${Y(25)}" width="${(9 * s).toFixed(1)}" height="${(7 * s).toFixed(1)}" rx="1.2" fill="${metal}"/>` + (dim ? "" : `<circle cx="${X(x)}" cy="${Y(28.5)}" r="${(2 * s).toFixed(1)}" fill="#2a2a2a"/>`);
        const io = round.io ? ["IN", "OUT"] : ["OUT", "IN"];
        // the name curves over the gap between the two knobs; each letter is placed on the arc by hand
        const arcText = (str, sz, col, x0, x1, yE, yC) => { if (dim) return ""; const q = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * 100 + t * t * x1, (1 - t) ** 2 * yE + 2 * (1 - t) * t * yC + t * t * yE];
          const pts = [], N = 120; let L = 0; for (let n = 0; n <= N; n++) { const pt = q(n / N); if (n) L += Math.hypot(pt[0] - pts[n - 1][0], pt[1] - pts[n - 1][1]); pts.push([...pt, L]); }
          const ws = [...str].map(ch => textW(ch, sz, "sans") * 1.12 + sz * .06), W = ws.reduce((x, y) => x + y, 0);
          let at = (L - W) / 2, out = "";
          ws.forEach((w, n) => { const want = at + w / 2; at += w; const ch = str[n]; if (ch === " ") return;
            let m = pts.findIndex(pt => pt[2] >= want); if (m < 1) m = 1; const [ax, ay] = pts[m - 1], [bx, by] = pts[m], g = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
            out += `<text x="0" y="0" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${g.toFixed(1)})" text-anchor="middle" font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900" font-size="${sz.toFixed(2)}" fill="${col}">${ch}</text>`; });
          return out; };
        const name = a.v === "ffm6" ? arcText("BAND OF GYPSYS", 4.5 * s, ink, X(77), X(123), Y(66), Y(45)) : arcText("FUZZ FACE", 6.2 * s, ink, X(79), X(121), Y(67), Y(45));
        parts = hammered(round.mini ? .8 : 1) + (dim ? "" : `<circle cx="100" cy="102" r="${(R - .6).toFixed(1)}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>`) +
          jk(80) + jk(120) + (dim ? "" : `<path d="M${X(70)} ${Y(42)} H${X(130)}" stroke="#000" stroke-opacity=".18" stroke-width="${(.8 * s).toFixed(2)}"/>`) +
          T(X(80), Y(39.5), io[0], +(4 * s).toFixed(2), ink) + T(X(120), Y(39.5), io[1], +(4 * s).toFixed(2), ink) +
          `<g clip-path="url(#${id}c)"><path d="${padD}" fill="${pad}"/><g clip-path="url(#${id}p)">${ribs}</g>${plate}</g>` +
          sk(X(64), Y(77), +(9.5 * s).toFixed(1), round.top) + sk(X(136), Y(77), +(9.5 * s).toFixed(1), round.top) + name +
          T(X(57), Y(100), "VOLUME", +(4 * s).toFixed(2), ink) + T(X(143), Y(100), "FUZZ", +(4 * s).toFixed(2), ink) +
          (round.mini ? bled(X(100), Y(76), "#ff3b3b", 2.4) : "") +
          (dim ? "" : `<circle cx="100" cy="${Y(128)}" r="${(11 * s).toFixed(1)}" fill="#0c0c0c"/>`) + sw(100, Y(128), +(8 * s).toFixed(1)) +
          (v === "arb" && !dim ? `<circle class="ledg" cx="100" cy="${Y(128)}" r="15" fill="#ff7a4a" opacity="0"/>` : "");
      } else if (v === "m173") {
        // the larger hammertone box: two big knobs, the power light and Buffer button between them, the name along the bottom
        body = `<rect x="54" y="26" width="92" height="148" rx="7"/>`;
        const big = (x, y) => { kp.push([x, y, 13]); return `<circle cx="${x}" cy="${y}" r="13" fill="${kc}"/>` + (dim ? "" : `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#000" stroke-width="1.6" stroke-dasharray="1.2 1.2" opacity=".6"/><circle cx="${x - 4}" cy="${y - 4}" r="4.5" fill="#fff" opacity=".16"/><line x1="${x}" y1="${y - 2}" x2="${x}" y2="${y - 11}" stroke="#f2f2ee" stroke-width="1.8" stroke-linecap="round"/>`); };
        parts = hammered(1.2) + `<rect x="68" y="21" width="10" height="6" rx="1" fill="${metal}"/><rect x="122" y="21" width="10" height="6" rx="1" fill="${metal}"/>` +
          T(76, 44, "OUTPUT", 4, ink0) + T(124, 44, "INPUT", 4, ink0) + big(76, 61) + big(124, 61) + T(76, 82, "VOLUME", 4, ink0) + T(124, 82, "FUZZ", 4, ink0) +
          T(100, 44, "POWER", 3.6, ink0) + bled(100, 52, "#ff3b3b", 2) + (dim ? "" : `<circle cx="100" cy="62" r="3.6" fill="#d9eeea" stroke="#5c6066" stroke-width=".7"/>`) + T(100, 72, "BUFFER", 3.6, ink0) +
          (dim ? "" : `<circle cx="100" cy="128" r="2.6" fill="#c9ccd1"/>`) + sw(100, 146, 10) + T(100, 167, "CLASSIC 108 FUZZ", 7, ink0, `font-weight="400" textLength="78" font-family="'Arial Narrow', Arial, Helvetica, sans-serif"`);
      } else if (v === "sun") {
        // the small gold box: two knobs marked V and F, a red sunburst in the middle, the name in red low on the left
        const red = dim ? "rgba(128,128,140,.35)" : "#b3262a";
        body = `<rect x="62" y="28" width="76" height="144" rx="6"/>`;
        let rays = "";
        for (let i = 0; i < 16; i++) { const g = i * Math.PI / 8, x1 = 100 + Math.cos(g) * 9, y1 = 97 + Math.sin(g) * 9, x2 = 100 + Math.cos(g) * 26, y2 = 97 + Math.sin(g) * 26;
          rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${red}" stroke-width="${i % 2 ? 1.4 : 2.6}"/>`; }
        extra += `<clipPath id="${id}s"><rect x="76" y="73" width="48" height="48"/></clipPath>`;
        parts = `<rect x="70" y="22" width="9" height="7" rx="1" fill="${metal}"/><rect x="121" y="22" width="9" height="7" rx="1" fill="${metal}"/>` +
          knob(81, 50, 10) + knob(119, 50, 10) + T(70, 72, "V", 6, "#2a1d08", SER) + T(130, 72, "F", 6, "#2a1d08", SER) +
          `<rect x="76" y="73" width="48" height="48" fill="none" stroke="${red}" stroke-width="1.6"/><g clip-path="url(#${id}s)">${rays}</g>` +
          `<circle cx="100" cy="97" r="7.5" fill="${dim ? "rgba(128,128,140,.35)" : "#e9c25a"}" stroke="${red}" stroke-width="1.6"/>` +
          sw(108, 146, 9) + T(78, 141, "SUN", 7.5, "#b3262a", BLK) + T(78, 151, "FACE", 7.5, "#b3262a", `${BLK} textLength="21"`);
      } else if (v === "f69") {
        // the red box: four knobs in a row across the top, the big '69 in the middle, a light and the switch below
        body = `<rect x="60" y="28" width="80" height="144" rx="7"/>`;
        const X = [70, 90, 110, 130];
        parts = `<rect x="70" y="22" width="9" height="7" rx="1" fill="${metal}"/><rect x="121" y="22" width="9" height="7" rx="1" fill="${metal}"/>` +
          X.map(x => knob(x, 52, 7.2)).join("") + ["VOLUME", "BIAS", "CONTOUR", "FUZZ"].map((t, i) => T(X[i], 41, t, 3, wh, `textLength="17"`)).join("") +
          T(100, 106, "'69", 30, wh, `${SER} font-style="italic"`) + bled(100, 128, "#ff3b3b", 2.4) + sw(100, 150, 10);
      }
      break;
    }
    case "coffin": {
      // 2026-12-14: the early Tone Bender case, narrow at the top, widest by the knobs, long and tapering to the switch
      body = `<path d="M72 22 H128 Q131 22 133 25 L156 74 Q157 77 157 80 L150 172 Q150 176 146 176 H56 Q52 176 52 172 L43 80 Q43 77 44 74 L67 25 Q69 22 72 22 Z"/>`;
      parts = (dim ? "" : `<rect x="76" y="15" width="9" height="9" rx="2" fill="#151515"/><rect x="115" y="15" width="9" height="9" rx="2" fill="#151515"/>`) +
        knob(78, 98, 10) + knob(124, 76, 10) + sw(126, 150, 8);
      break;
    }
    case "round": {
      const r = a.small ? 56 : 72, s = r / 72;
      body = `<circle cx="100" cy="102" r="${r}"/>`;
      parts = knob(100 - 22 * s, 78, 10 * s + 2) + knob(100 + 22 * s, 78, 10 * s + 2) + sw(100, 102 + 26 * s, 9 * s + 3);
      break;
    }
    case "kl": {
      // 2026-12-16: the Klon family, each drawn from photos of the real pedal. a.v picks the pedal:
      // centaur (gold and silver), ktr, sf (Soul Food), archer, tumnus, ct (Conspiracy Theory), horse (Horseman), zen (Zentara), bm (Bad Monkey).
      // Makers' names and logos, the centaur, archer and horseman figures and people's names are left off on purpose (project rule).
      const v = a.v, ink = dim ? "" : (a.ink || "#151515");
      const T = (x, y, t, sz, col, more) => { if (dim || t === "") return ""; more = more || ""; let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) { more = more.replace(/textLength="[\d.]+"/, ""); const k = Math.min(1, +m[1] / textW(String(t), sz, /Georgia/.test(more) ? "serif" : "sans"));
          if (k < 1) { tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `; x = 0; y = 0; } }
        return `<text x="${x}" y="${y}" ${tf}${/text-anchor/.test(more) ? "" : 'text-anchor="middle"'} ${/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"'} font-size="${sz}" ${/font-weight/.test(more) ? "" : 'font-weight="700"'} fill="${col}" ${more}>${esc(String(t))}</text>`; };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`, SER = `font-family="Georgia, 'Times New Roman', serif"`, MONO = `font-family="'Courier New', Courier, monospace"`;
      const bled = (x, y, col, r) => dim ? "" : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}"/>`;
      const jack = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2" fill="${dim ? "rgba(128,128,140,.32)" : "#2a2a2a"}"/>`;
      // a knob with a pointer skirt (the Klon kind): top, a skirt a little wider, and a pointer tab on the skirt
      const ks = (x, y, r, top, ptr) => { kp.push([x, y, r + 2]); const tc = dim ? kc : (top || kc), g = -40 * Math.PI / 180;
        const px = x + Math.sin(g) * (r + 3.2), py = y - Math.cos(g) * (r + 3.2);
        return `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${tc}"/>` + (dim ? "" : `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="#000" opacity=".22"/>`) +
          `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${tc}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${tc}"/>` +
          (dim ? "" : `<circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .36}" fill="#fff" opacity="${top && /^#[ef]/i.test(top) ? .5 : .17}"/>` +
            `<line x1="${x}" y1="${y}" x2="${(x + Math.sin(g) * r * .8).toFixed(1)}" y2="${(y - Math.cos(g) * r * .8).toFixed(1)}" stroke="${ptr || "#f2efe6"}" stroke-width="1.4" stroke-linecap="round"/>`); };
      // a plain knob with a white pointer line, optionally fluted
      const kn = (x, y, r, top, flute) => { kp.push([x, y, r]); const tc = dim ? kc : (top || kc); let f = "";
        if (flute && !dim) for (let i = 0; i < 12; i++) { const g = i * Math.PI / 6; f += `<circle cx="${(x + Math.cos(g) * r).toFixed(1)}" cy="${(y + Math.sin(g) * r).toFixed(1)}" r="1.1" fill="${tc}"/>`; }
        return f + `<circle cx="${x}" cy="${y}" r="${r}" fill="${tc}"/>` + (dim ? "" : `<circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .34}" fill="#fff" opacity=".16"/><line x1="${x}" y1="${y}" x2="${(x - r * .5).toFixed(1)}" y2="${(y - r * .62).toFixed(1)}" stroke="#f2f2ee" stroke-width="1.3" stroke-linecap="round"/>`); };
      const brushed = (x0, x1, y0, y1, op) => { if (dim) return ""; let s = ""; for (let y = y0 + 2; y < y1; y += 2.6) s += `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" stroke="#fff" stroke-opacity="${((Math.round(y * 7) % 3 ? .05 : .1) * (op || 1)).toFixed(3)}" stroke-width=".7"/>`; return s; };
      if (v === "centaur") {
        // the cast case, wider than tall: three oxblood knobs across the top with the light beside Gain, engraved labels under them,
        // the switch low on the right with the name beside it (the centaur figure on the lower left is left off)
        body = `<rect x="28" y="56" width="144" height="114" rx="13"/>`;
        parts = (dim ? "" : `<rect x="31" y="59" width="138" height="108" rx="11" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>` +
            `<rect x="28" y="56" width="144" height="114" rx="13" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`) +
          jack(62, 51, 10, 6) + jack(128, 51, 10, 6) + jack(95, 51, 10, 6) +
          bled(42, 84, "#e8322c", 2.2) + ks(64, 84, 11, "#5b1d1f") + ks(100, 84, 11, "#5b1d1f") + ks(136, 84, 11, "#5b1d1f") +
          T(64, 110, "GAIN", 5.4, ink, SER) + T(100, 110, "TREBLE", 5.4, ink, SER) + T(136, 110, "OUTPUT", 5.4, ink, SER) +
          sw(112, 144, 8.5) + T(147, 147, "CENTAUR", 7, ink, `${SER} textLength="34"`);
      } else if (v === "ktr") {
        // the red folded box as it is usually shown: three cream knobs down the right edge, the switch top left,
        // the printed quote in the middle, a small light near the bottom
        const wh = "#f4f1ea";
        body = `<rect x="30" y="54" width="140" height="116" rx="8"/>`;
        parts = (dim ? "" : `<rect x="30" y="54" width="140" height="116" rx="8" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`) +
          jack(172, 76, 5, 10) + jack(172, 136, 5, 10) +
          sw(58, 80, 8.5) + ks(146, 76, 9.5, "#ece9e2", "#555") + ks(146, 112, 9.5, "#ece9e2", "#555") + ks(146, 148, 9.5, "#ece9e2", "#555") +
          T(128, 78, "GAIN", 3.6, wh, `${MONO} text-anchor="end"`) + T(128, 114, "TREBLE", 3.6, wh, `${MONO} text-anchor="end"`) + T(128, 150, "OUTPUT", 3.6, wh, `${MONO} text-anchor="end"`) +
          ["Kindly remember:", "the ridiculous hype", "that offends so many", "is not of my making."].map((t, i) => T(44, 112 + i * 9, t, 5.2, wh, `${MONO} text-anchor="start" textLength="70"`)).join("") +
          bled(110, 156, "#ff3b3b", 1.8);
      } else if (v === "sf") {
        // the cast silver Nano box with a cream face: Vol and Drive up top, Treble between them lower down, the red script name
        // over a black circle, the switch with the light beside it, Amp and Input along the sides
        const face = dim ? "rgba(128,128,140,.16)" : "#ece4cf", red = "#d0262b";
        body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
        if (!dim) extra += `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/><circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`;
        parts = (dim ? "" : `<rect x="58" y="22" width="84" height="154" rx="7" fill="url(#${id}h)"/>`) + jack(52, 88, 7, 16) + jack(141, 88, 7, 16) +
          `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>` +
          (dim ? "" : `<rect x="66" y="30" width="68" height="138" rx="1.5" fill="none" stroke="#1b1b1b" stroke-width=".8"/>` +
            `<circle cx="100" cy="118" r="21" fill="none" stroke="#1b1b1b" stroke-width="1.3"/>`) +
          T(100, 37, "9V", 4.4, "#1b1b1b") + kn(81, 52, 9.5) + kn(119, 52, 9.5) + kn(100, 77, 9) +
          T(81, 70, "VOL", 4.4, "#1b1b1b") + T(119, 70, "DRIVE", 4.4, "#1b1b1b") + T(100, 94, "TREBLE", 4.2, "#1b1b1b") +
          T(70, 115, "AMP", 3.6, "#1b1b1b", `transform="rotate(-90 70 115)"`) + T(130, 115, "INPUT", 3.6, "#1b1b1b", `transform="rotate(90 130 115)"`) +
          // the real logo is a red retro script with a darker red edge: plain red letters with a thin dark red outline behind them
          [["Soul", 94, 113], ["Food", 106, 128]].map(([w, x, y]) => {
            const f = `font-family="'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" font-style="italic" font-weight="800" stroke-linejoin="round"`;
            return T(x, y, w, 18, red, `${f} stroke="#7a161b" stroke-width="2" paint-order="stroke"`); }).join("") +
          sw(100, 145, 8.5) + bled(116, 146, "#ff3b3b", 2.2);
      } else if (v === "archer") {
        // the brushed steel box: three oxblood knobs in a triangle (Output, Treble, Gain), the light between them, the name by the switch
        // (the archer figure is left off)
        body = `<rect x="60" y="26" width="80" height="148" rx="5"/>`;
        parts = brushed(60, 140, 26, 174) + (dim ? "" : `<rect x="60" y="26" width="80" height="148" rx="5" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`) +
          jack(68, 21, 9, 6) + jack(123, 21, 9, 6) +
          ks(80, 50, 9, "#5b1d1f") + ks(121, 62, 9, "#5b1d1f") + ks(98, 84, 9, "#5b1d1f") + bled(111, 73, "#ff3b3b", 1.8) +
          T(77, 69, "OUTPUT", 4.2, ink, SER) + T(102, 68, "GAIN", 4.2, ink, SER) + T(122, 82, "TREBLE", 4.2, ink, SER) +
          T(112, 124, "ARCHER", 9, ink, `${SER} textLength="40"`) + (dim ? "" : `<circle cx="84" cy="144" r="10.5" fill="#151515"/>`) + sw(84, 144, 8);
      } else if (v === "tumnus" || v === "horse") {
        // the mini boxes: two knobs up top and one between them lower down, the name in the middle, the light, then the switch
        const tum = v === "tumnus";
        body = `<rect x="69" y="28" width="62" height="146" rx="6"/>`;
        if (tum && !dim) extra += `<pattern id="${id}g" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".6" fill="#fff" opacity=".18"/><circle cx="4.5" cy="4" r=".5" fill="#000" opacity=".08"/></pattern>`;
        parts = (tum && !dim ? `<rect x="69" y="28" width="62" height="146" rx="6" fill="url(#${id}g)"/>` : "") +
          (dim ? "" : `<rect x="69" y="28" width="62" height="146" rx="6" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`) +
          jack(64, 120, 6, 14) + jack(130, 120, 6, 14);
        if (tum) parts += (dim ? "" : `<rect x="73" y="40" width="54" height="120" fill="none" stroke="${ink}" stroke-width=".6"/>`) +
          kn(84, 50, 7.5, "", 1) + kn(116, 56, 7.5, "", 1) + kn(100, 72, 7.5, "", 1) +
          T(84, 64, "GAIN", 3.8, ink) + T(117, 70, "TREBLE", 3.8, ink) + T(100, 86, "VOLUME", 3.8, ink) +
          (dim ? "" : `<rect x="77" y="93" width="46" height="15" fill="none" stroke="${ink}" stroke-width=".9"/>`) + T(100, 104, "TUMNUS", 7.6, ink, `${SER} textLength="38"`) +
          bled(100, 120, "#3aa8ff", 2.6) + sw(100, 146, 8.5);
        else parts += kn(84, 48, 8, "", 1) + kn(116, 56, 8, "", 1) + kn(100, 72, 8, "", 1) +
          T(84, 63, "TREBLE", 3.8, ink) + T(117, 71, "OUTPUT", 3.8, ink) + T(100, 87, "GAIN", 3.8, ink) +
          (dim ? "" : `<circle cx="100" cy="37" r="1.2" fill="#2a2a2a"/>`) + T(100, 43, "SILVER", 2.8, ink) +
          bled(100, 100, "#ff3b3b", 2.4) + T(102, 118, "HORSEMAN", 7, ink, `font-family="Papyrus, 'Trebuchet MS', Arial, sans-serif" font-weight="600" textLength="44"`) + sw(100, 146, 8.5);
      } else if (v === "ct") {
        // the brushed orange-gold box: red knobs with dark red skirts (Output and Gain up top, Treble between), a blue light,
        // the stencil name across the middle over the switch
        const red = dim ? "" : "#7d1d22";
        const rk = (x, y) => (dim ? "" : `<circle cx="${x + 1.5}" cy="${y + 1.8}" r="11" fill="#7d1d22"/>`) + kn(x, y, 9, "#b3232e");
        body = `<rect x="58" y="28" width="84" height="146" rx="5"/>`;
        parts = brushed(58, 142, 28, 174, 1.3) + (dim ? "" : `<rect x="58" y="28" width="84" height="146" rx="5" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/>`) +
          jack(68, 23, 9, 6) + jack(123, 23, 9, 6) + T(100, 40, "+9VDC", 3.4, red) +
          rk(78, 52) + rk(122, 60) + rk(100, 80) + bled(100, 52, "#3ab8ff", 2.2) +
          T(77, 70, "OUTPUT", 3.8, red) + T(104, 66, "TREBLE", 3.8, red) + T(124, 78, "GAIN", 3.8, red) +
          T(100, 107, "CONSPIRACY", 9.5, red, `${BLK} textLength="70"`) + T(110, 118, "THEORY", 9.5, red, `${BLK} textLength="44"`) +
          T(80, 127, "PROFESSIONAL", 3.6, red, `${SER} font-weight="400"`) + T(122, 131, "OVERDRIVE", 3.6, red, `${SER} font-weight="400"`) + sw(98, 148, 8.5);
      } else if (v === "zen") {
        // the boxy cast case, wider than tall, with a raised lip along the front: three dark brown knobs stepping down to the right,
        // the light beside Gain, engraved labels, the name over the switch on the right (the centaur figure and logo are left off)
        body = `<rect x="28" y="50" width="144" height="120" rx="7"/>`;
        parts = (dim ? "" : `<rect x="28" y="50" width="144" height="120" rx="7" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>` +
            `<rect x="28" y="150" width="144" height="20" rx="4" fill="#000" opacity=".12"/><line x1="31" y1="150.5" x2="169" y2="150.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>`) +
          jack(62, 45, 10, 6) + jack(128, 45, 10, 6) +
          ks(64, 72, 10.5, "#4a2418") + ks(102, 78, 10.5, "#4a2418") + ks(140, 84, 10.5, "#4a2418") + bled(42, 92, "#ff3b3b", 2) +
          T(64, 97, "GAIN", 5, ink, SER) + T(102, 103, "TREBLE", 5, ink, SER) + T(140, 109, "OUTPUT", 5, ink, SER) +
          T(124, 125, "ZENTARA", 8.5, ink, `${SER} textLength="42"`) + T(124, 132, "OVERDRIVE", 4, ink, SER) + sw(138, 141, 6.5);
      } else if (v === "bm") {
        // the green stomp box with a rocker pad: four knobs in a row over their names, the light, the cartoon name on a black band
        const org = "#f2a24e";
        body = `<rect x="56" y="22" width="88" height="154" rx="6"/>`;
        const tick = (x, y, r) => { if (dim) return ""; let s = ""; for (let i = 0; i < 11; i++) { const g = (-135 + i * 27) * Math.PI / 180;
          s += `<line x1="${(x + Math.sin(g) * (r + 1)).toFixed(1)}" y1="${(y - Math.cos(g) * (r + 1)).toFixed(1)}" x2="${(x + Math.sin(g) * (r + 2.6)).toFixed(1)}" y2="${(y - Math.cos(g) * (r + 2.6)).toFixed(1)}" stroke="#0d2a08" stroke-width=".6"/>`; } return s; };
        const X = [69, 89.5, 110.5, 131];
        parts = (dim ? "" : `<rect x="56" y="22" width="88" height="154" rx="6" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>` +
            `<line x1="57" y1="94" x2="143" y2="94" stroke="#000" stroke-opacity=".2" stroke-width="1"/>`) +
          jack(51, 62, 6, 12) + jack(51, 98, 6, 12) + jack(143, 80, 6, 12) +
          X.map(x => tick(x, 48, 7.2) + kn(x, 48, 7.2)).join("") + ["LEVEL", "LOW", "HIGH", "GAIN"].map((t, i) => T(X[i], 64, t, 4, "#0d2a08", `textLength="17"`)).join("") +
          bled(100, 80, "#ff3b3b", 2.4) +
          (dim ? "" : `<rect x="61" y="108" width="78" height="7" fill="#151515"/>`) +
          T(100, 108, "BAD MONKEY", 11, org, `${BLK} textLength="76" stroke="#151515" stroke-width=".9" paint-order="stroke" stroke-linejoin="round"`) +
          T(100, 113.6, "TUBE OVERDRIVE", 4, org, `textLength="40"`) +
          `<rect x="62" y="122" width="76" height="48" rx="3" fill="${dim ? "rgba(128,128,140,.3)" : "#3a3d42"}"/>` + (dim ? "" : `<rect x="62" y="122" width="76" height="48" rx="3" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1"/>`);
      }
      break;
    }
    case "klon":
      body = `<rect x="46" y="30" width="108" height="140" rx="9"/>`;
      parts = `<rect x="58" y="40" width="84" height="34" rx="17" fill="#000" opacity=".12"/>` + row(3, 57, 72, 128, 10) + led(100, 108) + sw(100, 140, 11);
      break;
    case "wh": {
      // 2026-12-16: the wah family, each drawn from photos of the real pedal, seen from above with the toe at the top. a.v picks the look:
      // cb (Dunlop-style black Cry Baby; a.small = the mini; a.side = knobs on the left side; a.boost = red switch on the right),
      // cbc (an early Cry Baby with a chrome rocker), vx (the Vox kind: chrome rocker, grey base, raised plate in the middle of the rubber),
      // cm (the first wah: chrome rocker, plain rubber), sw (metallic red, distortion knobs on the right), zw (chrome rocker, bullseye rubber),
      // pw (the big chrome Morley box), bh (the switchless Morley box with a tapered treadle).
      // Makers' names and logos, people's names and faces and signature graphics are left off on purpose (project rule).
      const v = a.v, sm = !!a.small, sub = a.sub || "";
      const T = (x, y, t, sz, col, more) => { if (dim || t === "") return ""; more = more || ""; let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) { more = more.replace(/textLength="[\d.]+"/, ""); const k = Math.min(1, +m[1] / textW(String(t), sz, /Georgia/.test(more) ? "serif" : "sans"));
          if (k < 1) { tf = `scale(${k.toFixed(3)} 1)`; } }
        const rot = (more.match(/rot="(-?[\d.]+)"/) || [])[1]; more = more.replace(/rot="-?[\d.]+"/, "");
        const tr = rot || tf ? `transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ""}${tf ? " " + tf : ""}" ` : "", X0 = rot || tf ? 0 : x, Y0 = rot || tf ? 0 : y;
        return `<text x="${X0}" y="${Y0}" ${tr}${/text-anchor/.test(more) ? "" : 'text-anchor="middle"'} ${/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"'} font-size="${sz}" ${/font-weight/.test(more) ? "" : 'font-weight="700"'} fill="${col}" ${more}>${esc(String(t))}</text>`; };
      const SER = `font-family="Georgia, 'Times New Roman', serif"`, SCR = `font-family="'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" font-style="italic" font-weight="800"`;
      const D = x => dim ? "rgba(128,128,140,.3)" : x;
      const chrome = D(metal), rub = dim ? "rgba(128,128,140,.38)" : "#141414";
      if (!dim) extra = `<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a9ea4"/><stop offset=".18" stop-color="#eef0f2"/><stop offset=".5" stop-color="#b9bdc2"/><stop offset=".82" stop-color="#f3f4f5"/><stop offset="1" stop-color="#8f9399"/></linearGradient>` +
        `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.4" r=".9" fill="#fff" opacity=".07"/><circle cx="3.8" cy="3.6" r=".8" fill="#000" opacity=".18"/></pattern>`;
      const CH = dim ? chrome : `url(#${id}c)`;
      // the rubber pad with ribs running toe to heel
      const ribs = (x, y, w, h, op) => { if (dim) return ""; let s = ""; for (let i = x + 3.5; i < x + w - 2.5; i += 3.3) s += `<line x1="${i.toFixed(1)}" y1="${y + 3}" x2="${i.toFixed(1)}" y2="${y + h - 3}" stroke="#fff" stroke-opacity="${op || .08}" stroke-width="1.3" stroke-linecap="round"/>`; return s; };
      const pad = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${rub}"/>` + ribs(x, y, w, h);
      // the side tabs moulded into a Cry Baby's rubber: the name on the left, the model on the right
      const tabs = (x, y, w, h, l, r) => dim ? "" : [[x + 1.5, l, -90], [x + w - 8.5, r, 90]].map(([tx, t, rot]) => !t ? "" :
        `<rect x="${tx}" y="${y + h * .3}" width="7" height="${(h * .4).toFixed(1)}" rx="1.5" fill="#1b1b1b" stroke="#2c2c2c" stroke-width=".6"/>` +
        T(tx + 3.5 + (rot < 0 ? 1.8 : -1.8), y + h * .5, t, 4.6, "#a9a9a9", `rot="${rot}" letter-spacing=".5" textLength="${(h * .36).toFixed(1)}"`)).join("");
      const tex = (b) => dim ? "" : b.replace(/\/>$/, ` fill="url(#${id}t)"/>`);
      const sideKnob = (x, y) => { kp.push([x, y, 5]); return `<rect x="${x - 3}" y="${y - 4}" width="6" height="8" rx="1" fill="${D("#1d1d1d")}"/><circle cx="${x}" cy="${y}" r="4.6" fill="${D(a.kc || "#0f0f0f")}"/>` + (dim ? "" : `<circle cx="${x - 1.3}" cy="${y - 1.3}" r="1.6" fill="#fff" opacity=".2"/>`); };
      if (v === "cb" || v === "cbc") {
        // base, rocker, rubber; the mini is the same pedal, shorter
        const bx = sm ? 64 : 56, by = sm ? 80 : 32, bw = sm ? 72 : 88, bh = sm ? 98 : 146, tx = bx + 3, ty = sm ? 74 : 22, tw = bw - 6, th = sm ? 82 : 132;
        const side = a.side || [], L = side.length ? 12 : 0;
        body = `<rect x="${bx - L}" y="${by}" width="${bw + L + (a.boost ? 8 : 0)}" height="${bh}" rx="${sm ? 8 : 9}"/>`;
        const rock = v === "cbc" ? `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/>` : `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="${D(a.tc || "#232325")}"${dim ? "" : ' stroke="#47474b" stroke-width="1.1"'}/>` + tex(`<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7"/>`);
        const px = tx + 5, py = ty + 6, pw = tw - 10, ph = th - 12;
        parts = tex(body) + (dim ? "" : `<rect x="${bx - L}" y="${by + bh - 5}" width="${bw + L + (a.boost ? 8 : 0)}" height="5" rx="2.5" fill="#000" opacity=".3"/>`) +
          side.map((t, i) => sideKnob(bx - 6, (sm ? 96 : 64) + i * (side.length > 2 ? 24 : 30))).join("") +
          (a.boost ? `<rect x="${bx + bw}" y="96" width="6" height="11" rx="1.5" fill="${D("#c4231f")}"/>` : "") +
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="7" fill="#000" opacity=".35"/>`) + rock + pad(px, py, pw, ph) + tabs(px, py, pw, ph, a.name || "Cry Baby", sub) +
          (dim ? "" : `<circle cx="${bx + bw - 1}" cy="${ty + th - 30}" r="1.7" fill="#8a8d92"/>` + (L ? "" : `<circle cx="${bx + 1}" cy="${ty + th - 30}" r="1.7" fill="#8a8d92"/>`));
        // knob names for side knobs, printed on the heel of the base in order from the toe
        if (side.length && !dim) parts += side.map((t, i) => T(bx + bw / 2, by + bh - 16 + i * 5.2 - (side.length - 1) * 2.6, `${i + 1}. ${t}`, 3.9, "#cfcfcf", `letter-spacing=".3" textLength="${bw - 14}"`)).join("") +
          side.map((t, i) => T(bx - 6, (sm ? 96 : 64) + i * (side.length > 2 ? 24 : 30) + 9.5, `${i + 1}`, 3.6, "#cfcfcf")).join("");
      } else if (v === "vx" || v === "cm") {
        // chrome rocker over a grey hammered base, black ribbed rubber; the Vox kind has a raised plate in the middle where the badge sits
        const bx = 55, by = 34, bw = 90, bh = 144, tx = 58, ty = 22, tw = 84, th = 132, px = 64, py = 28, pw = 72, ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/>`;
        parts = tex(body) + (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="6" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/>` + pad(px, py, pw, ph) +
          (v === "vx" ? `<rect x="73" y="68" width="54" height="42" rx="3" fill="${D("#0c0c0c")}"/>` + (dim ? "" : `<rect x="73" y="68" width="54" height="42" rx="3" fill="none" stroke="#3a3a3a" stroke-width=".8"/>`) +
            T(100, 90, a.name || "Wah-Wah", 10, "#d9dadc", `${SER} font-weight="700" textLength="46"`) + T(100, 100, sub, 4.2, "#a9abae", `letter-spacing=".8" textLength="44"`) :
            T(100, 170, a.name || "Wah-Wah", 7, "#e2e3e5", `${SER} font-weight="700" textLength="60"`));
      } else if (v === "sw") {
        // metallic red base and rocker, black ribbed rubber with a separate toe block, distortion knobs on the right side, two lights
        const bx = 56, by = 32, bw = 88, bh = 146, tx = 59, ty = 22, tw = 82, th = 132, px = 64, py = 28, pw = 72, ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw + 10}" height="${bh}" rx="9"/>`;
        parts = (dim ? "" : `<rect x="${bx}" y="${by}" width="${bw + 10}" height="${bh}" rx="9" fill="#fff" opacity=".06"/>`) +
          sideKnob(bx + bw + 4, 70) + sideKnob(bx + bw + 4, 86) +
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="7" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="${D(a.c)}"/>` + (dim ? "" : `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="url(#${id})" opacity=".8"/>`) +
          `<rect x="${px}" y="${py}" width="${pw}" height="22" rx="4" fill="${rub}"/>` + pad(px, py + 25, pw, ph - 25) + tabs(px, py + 25, pw, ph - 25, a.name || "Cry Baby", sub) +
          (dim ? "" : `<line x1="${px + 4}" y1="${py + 23.5}" x2="${px + pw - 4}" y2="${py + 23.5}" stroke="#000" stroke-width="1.2"/>`) +
          led(68, 168).replace(/r="7"/, 'r="4"').replace(/r="3.5"/, 'r="2"') + (dim ? "" : `<circle class="ledg" cx="77" cy="168" r="4" fill="#3b7bff" opacity=".25"/><circle class="led" cx="77" cy="168" r="2" fill="#3b7bff"/>`);
      } else if (v === "zw") {
        // chrome rocker on a dark grey base; the rubber has rings spreading out from the toe
        const bx = 55, by = 34, bw = 90, bh = 144, tx = 58, ty = 22, tw = 84, th = 132, px = 64, py = 28, pw = 72, ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="9"/>`;
        let rings = "";
        if (!dim) { extra += `<clipPath id="${id}z"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="4"/></clipPath>`;
          for (let r = 5; r < 150; r += 7.5) rings += `<circle cx="100" cy="${py + 30}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2.2"/><circle cx="100" cy="${py + 31.5}" r="${r}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/>`; }
        parts = (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="6" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="4" fill="${rub}"/>` +
          (dim ? "" : `<g clip-path="url(#${id}z)">${rings}</g>`) +
          T(100, 166, (a.name || "Cry Baby").toUpperCase(), 5.4, "#d8d9db", `letter-spacing=".8" textLength="56"`) + T(100, 173, sub, 4, "#a9abae", `letter-spacing=".8"`);
      } else if (v === "pw") {
        // the big chrome box: a black treadle with ridges across it, the switch at the heel corner, the name printed on the chrome
        body = `<rect x="46" y="32" width="108" height="146" rx="4"/>`;
        let ridge = "";
        if (!dim) for (let y = 40; y < 157; y += 4.2) ridge += `<line x1="64" y1="${y.toFixed(1)}" x2="136" y2="${y.toFixed(1)}" stroke="#fff" stroke-opacity=".1" stroke-width="1.6"/>`;
        parts = (dim ? "" : `<rect x="46" y="32" width="108" height="146" rx="4" fill="url(#${id}c)" opacity=".85"/><rect x="46" y="32" width="108" height="146" rx="4" fill="none" stroke="#7d8187" stroke-width="1"/>`) +
          (dim ? "" : `<rect x="60" y="39" width="80" height="124" rx="3" fill="#000" opacity=".35"/>`) + `<rect x="60" y="36" width="80" height="124" rx="3" fill="${D("#151515")}"/>` + ridge +
          `<circle cx="141" cy="170" r="4.2" fill="${chrome}"/><circle cx="141" cy="170" r="2.4" fill="${D("#7a7e84")}"/>` +
          T(94, 172.5, (a.name || "Power Wah").toUpperCase(), 6, "#1d1d1d", `letter-spacing=".8" textLength="60"`);
      } else if (v === "bh") {
        // a wide grey box with a tapered treadle (wide at the toe), ridges across it, the name in red script above it, a red light at the heel
        body = `<rect x="44" y="24" width="112" height="154" rx="5"/>`;
        const at = y => { const t = (y - 42) / 128; return [60 + 12 * t, 140 - 12 * t]; };
        let ridge = "";
        if (!dim) for (let y = 46; y < 168; y += 3.6) { const [l, r] = at(y); ridge += `<line x1="${(l + 2).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(r - 2).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#fff" stroke-opacity=".13" stroke-width="1.4"/>`; }
        parts = tex(body) + (dim ? "" : `<path d="M60 45 H140 L128 173 H72 Z" fill="#000" opacity=".35"/>`) + `<path d="M60 42 H140 L128 170 H72 Z" fill="${D("#3a3b3f")}"/>` + ridge +
          T(100, 37, a.name || "Bad Horsie", 10.5, "#d1272c", `${SCR} textLength="56"`) + led(146, 166).replace(/r="7"/, 'r="4.5"').replace(/r="3.5"/, 'r="2.2"');
      }
      break;
    }
    case "wah": {
      // a rocker pedal seen from above: rubber treadle, chrome heel plate; small = mini wah
      const k = a.small ? .78 : 1, X = v => (100 + (v - 100) * k).toFixed(1), Y = v => (176 - (176 - v) * k).toFixed(1);
      const fl = a.flat;
      body = fl ? `<rect x="${X(50)}" y="${Y(24)}" width="${(100 * k).toFixed(1)}" height="${(152 * k).toFixed(1)}" rx="6"/>` : `<path d="M${X(66)} ${Y(24)} H${X(134)} L${X(148)} ${Y(176)} H${X(52)} Z"/>`;
      let ridges = "";
      for (let y = 44; y <= 130; y += 9) { const t = (y - 32) / 108, xl = fl ? 60 : 71 - 8 * t, xr = fl ? 140 : 129 + 8 * t; ridges += `<line x1="${X(xl + 4)}" y1="${Y(y)}" x2="${X(xr - 4)}" y2="${Y(y)}" stroke="#fff" stroke-opacity=".09" stroke-width="2.5" stroke-linecap="round"/>`; }
      parts = (fl ? `<rect x="${X(58)}" y="${Y(32)}" width="${(84 * k).toFixed(1)}" height="${(108 * k).toFixed(1)}" rx="3" fill="#000" opacity=".55"/>` : `<path d="M${X(71)} ${Y(32)} H${X(129)} L${X(137)} ${Y(140)} H${X(63)} Z" fill="#000" opacity=".55"/>`) + ridges +
        `<path d="M${X(57)} ${Y(146)} H${X(143)} L${X(147)} ${Y(172)} H${X(53)} Z" fill="${metal}" opacity=".92"/>` +
        (a.d && a.k ? "" : `<rect x="${X(86)}" y="${Y(153)}" width="${(28 * k).toFixed(1)}" height="${(8 * k).toFixed(1)}" rx="2" fill="#111" opacity=".45"/>`) +
        (a.k ? row(a.k, +Y(163), +X(70), +X(130), 5 * k) : "");
      break;
    }
    case "tape": {
      // a tabletop tape echo: a window with two reels over a row of knobs
      const tape = dim ? "rgba(128,128,140,.4)" : "#4a3524", reel = (x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="${metal}"/><circle cx="${x}" cy="${y}" r="5" fill="${dim ? "rgba(128,128,140,.5)" : "#2a2a2a"}"/>` +
        [0, 120, 240].map(d => { const r = d * Math.PI / 180; return `<line x1="${x}" y1="${y}" x2="${(x + Math.cos(r) * 13).toFixed(1)}" y2="${(y + Math.sin(r) * 13).toFixed(1)}" stroke="${dim ? "rgba(128,128,140,.5)" : "#5d6168"}" stroke-width="2"/>`; }).join("");
      body = `<rect x="20" y="58" width="160" height="104" rx="8"/>`;
      parts = `<rect x="30" y="66" width="140" height="46" rx="5" fill="#000" opacity=".35"/>` + (a.drum ? `<circle cx="100" cy="89" r="20" fill="${metal}"/><circle cx="100" cy="89" r="14" fill="none" stroke="${dim ? "rgba(128,128,140,.5)" : "#5d6168"}" stroke-width="1.5"/><circle cx="100" cy="89" r="4" fill="${dim ? "rgba(128,128,140,.5)" : "#2a2a2a"}"/>` : reel(66, 89) + reel(134, 89) +
        `<path d="M66 105 H134" stroke="${tape}" stroke-width="3"/>`) + row(a.k || 3, 136, 42, 150, (a.k || 3) > 4 ? 7 : 8) + led(166, 136);
      break;
    }
    case "nano": {
      // 2026-12-14: EHX Nano box drawn from the real pedal: hammered metal frame, printed face, three knobs over a footswitch.
      const d = a.d || {}, face = dim ? "rgba(128,128,140,.16)" : (d.face || "#e8e2d2");
      body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
      if (!dim) extra = `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/><circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`;
      parts = (dim ? "" : `<rect x="58" y="22" width="84" height="154" rx="7" fill="url(#${id}h)"/>` +
          `<rect x="52" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/><rect x="141" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/>`) +
        `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>` + (dim ? "" : `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="url(#${id})" opacity=".35"/>`) +
        knob(80, 56, 9.5) + knob(120, 56, 9.5) + knob(100, 80, 8.5) + sw(100, 136, 9.5) + led(115, 147);
      break;
    }
    case "rvbox": {
      // 2026-12-19: tabletop spring reverb boxes, drawn from photos of real ones. a.v picks the box:
      // fender: the 6G15 (brown, wheat grille, white knobs) and the '63 reissue (black, silver grille), controls along the top;
      // silver: the 1970s silver-panel box; vox: fawn cover, diamond grille, four cream knobs on top;
      // grampian: a long low box, white panel over a black strip, three white knobs and an overload lamp;
      // premier: a long low two-tone box with a tan band, a footswitch puck and a little brass control plate.
      // Makers' names and badges left off on purpose (project rule).
      const v = a.v, D = s => dim ? "" : s;
      const T = (x, y, t, sz, col, more, fam) => dim ? "" : `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)}" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="800"'} fill="${col}" ${more || ""}>${t}</text>`;
      const handle = (y, w, col) => `<path d="M${100 - w} ${y} V${y - 5} Q${100 - w} ${y - 9} ${100 - w + 4} ${y - 9} H${100 + w - 4} Q${100 + w} ${y - 9} ${100 + w} ${y - 5} V${y}" fill="none" stroke="${dim ? "rgba(128,128,140,.35)" : col}" stroke-width="3.2" stroke-linecap="round"/>`;
      const cup = (x, y, r, col) => dim ? knob(x, y, r) : (kp.push([x, y, r]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${col || "#efe9dc"}"/><circle cx="${x}" cy="${y}" r="${(r * .62).toFixed(2)}" fill="#fff" opacity=".45"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * .8).toFixed(2)}" stroke="#333" stroke-width="1.2" stroke-linecap="round"/>`);
      if (v === "fender" || v === "silver") {
        body = `<rect x="20" y="52" width="160" height="116" rx="7"/>`;
        const strip = v === "silver" ? "#c3c7cc" : "#1b1b1c", g = a.g || "#cbb98a";
        if (!dim) extra += `<pattern id="${id}gc" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${g}"/><path d="M0 1 H4 M0 3 H4" stroke="#000" stroke-opacity="${v === "silver" ? .14 : .22}" stroke-width=".8"/><path d="M1 0 V4" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/></pattern>`;
        parts = handle(52, 22, "#151515") + `<rect x="28" y="60" width="144" height="28" rx="3" fill="${dim ? "rgba(128,128,140,.2)" : strip}"/>` +
          D(v === "silver" ? `<path d="M30 85.5 H170" stroke="#2f6fd6" stroke-width=".8"/>` : "") +
          `<rect x="28" y="94" width="144" height="66" rx="3" fill="${dim ? "rgba(128,128,140,.25)" : `url(#${id}gc)`}"/>` + D(`<rect x="28" y="94" width="144" height="66" rx="3" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>`);
        const xs = [58, 100, 142], ink = v === "silver" ? "#1b1b1b" : "#e8e4da";
        parts += xs.map(x => v === "silver" ? knob(x, 74, 8.5) + D(`<circle cx="${x}" cy="74" r="3.4" fill="#c9ccd1"/>`) : cup(x, 74, 8.5)).join("") +
          ["DWELL", "MIXER", "TONE"].map((t, i) => T(xs[i] + 18, 76, t, 3.6, ink)).join("") + D(`<circle cx="164" cy="67" r="2.6" fill="#ff3b3b" opacity=".85"/>`);
      } else if (v === "vox") {
        body = `<rect x="18" y="54" width="164" height="114" rx="9"/>`;
        if (!dim) extra += `<pattern id="${id}fw" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="${a.c}"/><rect width="1.4" height="1" fill="#7d6a4f" opacity=".5"/><rect x="1.6" y="1.8" width="1" height="1" fill="#f1e5cc" opacity=".6"/></pattern>` +
          `<pattern id="${id}dm" width="12" height="9" patternUnits="userSpaceOnUse"><rect width="12" height="9" fill="#5b1f1b"/><path d="M0 0 L6 9 L12 0 M0 9 L6 0 L12 9" fill="none" stroke="#d6b46a" stroke-width=".6"/><path d="M0 1 L6 10 M12 1 L6 10" fill="none" stroke="#b2302a" stroke-width=".35"/></pattern>`;
        parts = D(`<rect x="18" y="54" width="164" height="114" rx="9" fill="url(#${id}fw)"/>`) +
          `<rect x="38" y="57" width="124" height="11" rx="1.5" fill="${dim ? "rgba(128,128,140,.3)" : "#232324"}"/>` +
          D(`<circle cx="48" cy="62.5" r="2.2" fill="#111"/><circle cx="57" cy="62.5" r="2.2" fill="#c0262b"/><path d="M28 76 H82 M118 76 H172" stroke="#c9a24a" stroke-width="1.6"/>`) +
          [122, 132, 142, 152].map(x => cup(x, 62.5, 3.6)).join("") + handle(60, 13, "#1a1a1a") +
          `<rect x="26" y="98" width="148" height="62" rx="4" fill="${dim ? "rgba(128,128,140,.25)" : `url(#${id}dm)`}"/>` +
          D(`<rect x="26" y="98" width="148" height="62" rx="4" fill="none" stroke="#efe3c6" stroke-width="1.6"/><rect x="27" y="95" width="146" height="2.6" fill="#d9b85e"/>`);
      } else if (v === "grampian") {
        body = `<rect x="14" y="76" width="172" height="78" rx="5"/>`;
        parts = handle(76, 26, "#b9bcc0") +
          `<rect x="22" y="84" width="156" height="40" rx="2" fill="${dim ? "rgba(128,128,140,.3)" : "#eceee8"}"/>` + `<rect x="22" y="124" width="156" height="22" rx="2" fill="${dim ? "rgba(128,128,140,.15)" : "#16171a"}"/>` +
          D(`<path d="M30 88 V120 H174" fill="none" stroke="#333" stroke-width=".5"/><path d="M84 88 V120" stroke="#333" stroke-width=".5"/>`) +
          D(`<circle cx="40" cy="106" r="3" fill="#8b9096"/><rect x="39" y="99.5" width="2" height="6.5" rx=".6" fill="#c9ccd1"/>`) + T(40, 96, "POWER", 2.6, "#222") +
          [100, 140, 164].map(x => cup(x, 107, 6, "#f3f3ef")).join("") +
          D(`<circle cx="120" cy="107" r="3.6" fill="#3a3326"/><circle cx="120" cy="107" r="2" fill="#e9b04a" opacity=".8"/>`) + T(120, 116.5, "OVERLOAD", 2.3, "#222") +
          T(100, 96, "REVERBERATE", 2.8, "#222") + T(140, 96, "AUX.", 2.8, "#222") + T(164, 96, "MIC.", 2.8, "#222") +
          T(57, 118, "REVERBERATION UNIT", 2.6, "#222");
      } else {
        // premier
        body = `<rect x="16" y="80" width="168" height="74" rx="6"/>`;
        parts = handle(80, 24, "#3a2618") +
          `<rect x="16" y="98" width="168" height="34" fill="${dim ? "rgba(128,128,140,.2)" : "#b59a55"}"/>` + D(`<path d="M16 98 H184 M16 132 H184" stroke="#000" stroke-opacity=".3" stroke-width="1"/>`) +
          `<ellipse cx="44" cy="85" rx="14" ry="5.5" fill="${dim ? "rgba(128,128,140,.35)" : "#a85f37"}"/>` + D(`<ellipse cx="44" cy="83.6" rx="10.5" ry="3.6" fill="#d08a5a"/>`) +
          `<rect x="144" y="83" width="28" height="12" rx="1.5" fill="${dim ? "rgba(128,128,140,.35)" : "#b8a05a"}"/>` +
          (dim ? "" : `<circle cx="152" cy="89" r="3.6" fill="#f1ede2"/><path d="M149 89 A3 3 0 0 1 155 89 Z" fill="#c4262b"/><circle cx="162" cy="89" r="1.6" fill="#2a2a2a"/><circle cx="167" cy="89" r="1.6" fill="#2a2a2a"/>`) +
          T(118, 120, "REVERBERATION", 7, "#b3262e", 'letter-spacing=".8" textLength="96" lengthAdjust="spacingAndGlyphs"', F_HEAVY);
      }
      break;
    }
    case "rvx": {
      // 2026-12-19: reverb pedals drawn from photos of real ones. a.v picks the pedal:
      // fx45: red box, three white knobs, black rubber treadle; spking: pale yellow box, three brown knobs and the round kick pad
      // you hit to crash the springs; hg: brushed steel box, one knob, a three-way slide switch, a blue halo over the name;
      // bluesky, bigsky: teal boxes, the big one with a display and a ring of lights round its type knob;
      // rv500: dark grey box with a screen, buttons and three footswitches. Makers' names and logos left off (project rule).
      const v = a.v, wh = "#f4f4f0", D = s => dim ? "" : s, pad = dim ? "rgba(128,128,140,.2)" : "#1c1c1d";
      const T = (x, y, t, sz, col, more, fam) => dim ? "" : `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)}" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="800"'} fill="${col}" ${more || ""}>${t}</text>`;
      const wk = (x, y, r, col) => dim ? knob(x, y, r) : (kp.push([x, y, r]), `<circle cx="${x}" cy="${y}" r="${r}" fill="${col || "#f1f1ec"}"/><circle cx="${x}" cy="${y}" r="${(r * .6).toFixed(2)}" fill="#fff" opacity=".5"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * .8).toFixed(2)}" stroke="#222" stroke-width="1.3" stroke-linecap="round"/>`);
      const jack = (x, y) => `<rect x="${x - 6}" y="${y}" width="12" height="7" rx="2" fill="${metal}"/>`;
      const ridges = (x0, x1, ys) => D(ys.map(y => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#000" stroke-width="1"/><line x1="${x0}" y1="${y + 1}" x2="${x1}" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`).join(""));
      if (v === "fx45") {
        body = `<rect x="52" y="24" width="96" height="148" rx="5"/>`;
        parts = [72, 100, 128].map(x => wk(x, 48, 9)).join("") + led(136, 70) +
          T(80, 92, "45", 17, wh, 'font-weight="900" font-style="italic"') + T(116, 85, "STEREO", 6, wh) + T(116, 93, "REVERB", 6, wh) +
          `<rect x="56" y="104" width="88" height="62" rx="4" fill="${pad}"/>` + ridges(60, 140, [112, 118, 124, 130, 136, 142, 148, 154, 160]);
      } else if (v === "spking") {
        body = `<rect x="26" y="40" width="148" height="128" rx="6"/>`;
        parts = D(`<path d="M28 102 H172" stroke="#000" stroke-opacity=".16" stroke-width="1.2"/><path d="M28 103.4 H172" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`) +
          [52, 80, 108].map(x => D(`<path d="M${x - 11} ${68} A11 11 0 1 1 ${x + 11} 68" fill="none" stroke="#3a2418" stroke-width=".7" stroke-dasharray="2 1.4"/>`) + knob(x, 64, 7.5)).join("") +
          ["Volume", "Tone", "Reverb"].map((t, i) => T(52 + 28 * i, 82, t, 4.4, "#3a2418", 'font-weight="400"', F_SERIF)).join("") + led(150, 52) +
          T(146, 72, "Spring", 11, "#3a2418", 'font-weight="400"', F_SERIF) + T(153, 84, "King", 11, "#3a2418", 'font-weight="400"', F_SERIF) + T(150, 91, "SPRING REVERB", 3.2, "#3a2418") +
          `<ellipse cx="74" cy="136" rx="26" ry="17" fill="${dim ? "rgba(128,128,140,.35)" : "#3a1a12"}"/>` + T(74, 161, "Kick Pad", 4, "#3a2418", 'font-weight="400"', F_SERIF) +
          sw(144, 134, 8);
      } else if (v === "hg") {
        body = `<rect x="48" y="26" width="104" height="148" rx="5"/>`;
        if (!dim) extra = `<pattern id="${id}br" width="40" height="2" patternUnits="userSpaceOnUse"><rect y=".4" width="40" height=".4" fill="#fff" opacity=".28"/><rect x="10" y="1.3" width="24" height=".35" fill="#000" opacity=".08"/></pattern>`;
        parts = D(`<rect x="48" y="26" width="104" height="148" rx="5" fill="url(#${id}br)"/><rect x="52.5" y="30.5" width="95" height="139" rx="3" fill="none" stroke="#3aa6dc" stroke-width=".9"/>`) +
          knob(100, 58, 11) + D(`<rect x="63" y="51" width="6" height="14" rx="1" fill="#1a1a1a"/><rect x="63.8" y="52" width="4.4" height="5" rx=".6" fill="#9a9ea4"/>`) +
          T(77, 53.5, "spring", 2.7, "#1b1b1b") + T(77, 58.8, "hall", 2.7, "#1b1b1b") + T(77, 64.1, "flerb", 2.7, "#1b1b1b") +
          T(100, 76, "reverb", 3.6, "#1b1b1b") + led(132, 58) + T(132, 67, "status", 2.7, "#1b1b1b") +
          D(`<ellipse cx="100" cy="86" rx="38" ry="3.6" fill="none" stroke="#3aa6dc" stroke-width="1.6"/>`) +
          T(100, 104, "HOLY GRAIL", 14, "#4fb4e6", 'font-weight="900" textLength="84" lengthAdjust="spacingAndGlyphs" stroke="#12324a" stroke-width=".5"') +
          D(`<rect x="64" y="110" width="72" height="18" rx="2" fill="#161616"/>`) + T(100, 123.2, "reverb", 9.5, "#e9e9e6", 'font-weight="400" letter-spacing="1"') +
          sw(100, 148, 9);
      } else if (v === "bluesky") {
        body = `<rect x="30" y="30" width="140" height="142" rx="7"/>`;
        const tg = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${metal}"/>` + D(`<rect x="${x - 1}" y="${y - 7}" width="2" height="7" rx="1" fill="#e2e4e7"/>`);
        parts = [58, 86, 114, 142].map(x => jack(x, 24)).join("") +
          knob(56, 62, 13) + knob(144, 62, 13) + knob(72, 100, 9.5) + knob(100, 92, 9.5) + knob(128, 100, 9.5) + tg(88, 66) + tg(112, 66) +
          T(56, 82.5, "DECAY", 3.6, wh) + T(144, 82.5, "MIX", 3.6, wh) + T(88, 54, "MODE", 3.2, wh) + T(112, 54, "TYPE", 3.2, wh) +
          T(72, 116, "LOW DAMP", 3.1, wh) + T(100, 108.5, "PRE-DELAY", 3.1, wh) + T(128, 116, "HIGH DAMP", 3.1, wh) +
          led(60, 134) + led(140, 134) + T(60, 127, "FAVORITE", 3, wh) + T(140, 127, "BYPASS", 3, wh) +
          T(100, 138, "blueSky", 12, wh, 'font-weight="400"', F_SCRIPT) + T(100, 143, "reverberator", 3.4, wh) +
          sw(62, 157, 8.5) + sw(138, 157, 8.5);
      } else if (v === "bigsky") {
        body = `<rect x="14" y="40" width="172" height="128" rx="7"/>`;
        const ring = dim ? "" : [...Array(12)].map((_, i) => { const r = (i * 27 + 125) * Math.PI / 180; return `<circle cx="${(46 + Math.cos(r) * 16).toFixed(1)}" cy="${(92 + Math.sin(r) * 16).toFixed(1)}" r="1.5" fill="${i === 4 ? "#9be36a" : "#1d5a4a"}"/>`; }).join("");
        parts = [112, 128, 144, 160, 176].map(x => jack(x, 34)).join("") +
          `<rect x="22" y="48" width="58" height="16" rx="1.5" fill="${dim ? "rgba(128,128,140,.35)" : "#0f1a14"}"/>` + T(51, 60, "HALL 1", 9, "#7fdc5a", 'font-weight="400" letter-spacing="1"', F_MONO) +
          [104, 126, 148, 170].map(x => knob(x, 56, 7.5)).join("") + [108, 130, 152, 174].map(x => knob(x, 84, 7.5)).join("") + ring + knob(46, 92, 10) +
          ["VALUE", "DECAY", "PRE-DELAY", "MIX"].map((t, i) => T(104 + 22 * i, 68.5, t, 3, wh)).join("") +
          ["TONE", "PARAM 1", "PARAM 2", "MOD"].map((t, i) => T(108 + 22 * i, 96.5, t, 3, wh)).join("") + T(46, 116, "TYPE", 3.6, wh) +
          T(126, 126, "BigSky", 14, wh, 'font-weight="400"', F_SCRIPT) +
          [44, 100, 156].map((x, i) => sw(x, 152, 8.5) + D(`<circle cx="${x - 9}" cy="136" r="1.6" fill="${i === 1 ? "#9be36a" : "#5f7f86"}"/>`) + T(x + 3, 138, "ABC"[i], 4.6, wh)).join("") +
          D(`<path d="M57 152 H87 M113 152 H143" stroke="#e8f4f6" stroke-width=".5" stroke-opacity=".7"/>`);
      } else {
        // rv500
        body = `<rect x="16" y="34" width="168" height="136" rx="5"/>`;
        parts = [128, 142, 156, 170].map(x => jack(x, 28)).join("") +
          D(`<path d="M17 114 H183" stroke="#000" stroke-opacity=".5" stroke-width="1"/><path d="M17 115.2 H183" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/>`) +
          T(152, 46.5, "REVERB RV-500", 7.5, wh, 'font-style="italic" font-weight="400" textLength="54" lengthAdjust="spacingAndGlyphs"', F_SERIF) +
          knob(40, 82, 11) + T(40, 65, "MODE", 3.6, wh) +
          `<rect x="58" y="60" width="48" height="36" rx="2" fill="${dim ? "rgba(128,128,140,.35)" : "#0d1218"}"/>` + D(`<rect x="61" y="63" width="42" height="30" fill="#1d2a38"/>`) + T(82, 82, "RV-500", 9, "#79b6e0", 'textLength="34" lengthAdjust="spacingAndGlyphs"') +
          D([[113, 70], [125, 70], [113, 86], [125, 86]].map(([x, y]) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1" fill="#111"/>`).join("")) + T(119, 97, "WRITE", 2.6, wh) +
          knob(141, 64, 7.5) + knob(160, 64, 7) + knob(176, 64, 6.5) + knob(160, 92, 7) + knob(176, 92, 6.5) +
          T(141, 53.5, "TIME", 2.6, wh) + T(160, 53.5, "PRE-DLY", 2.4, wh) + T(176, 53.5, "E.LEVEL", 2.4, wh) + T(160, 82, "LOW", 2.6, wh) + T(176, 82, "HIGH", 2.6, wh) +
          [46, 100, 154].map((x, i) => sw(x, 152, 9) + D(i === 1 ? `<rect x="${x - 1.4}" y="128" width="2.8" height="8" rx="1.4" fill="#0f0f10"/>` : `<rect x="${x - 1.4}" y="128" width="2.8" height="8" rx="1.4" fill="#2f7bff"/><rect x="${x - 3}" y="126.5" width="6" height="11" rx="3" fill="#2f7bff" opacity=".25"/>`) + T(x, 124, ["A", "B", "TAP/CTL"][i], 4.4, wh)).join("") +
          D(`<path d="M60 152 H86 M114 152 H140" stroke="${wh}" stroke-width=".5" stroke-opacity=".7"/>`);
      }
      break;
    }
    case "plastic": {
      // 2026-12-19: the black plastic pedal case of the Arion SRV-1 and the Roadkill, drawn from photos of real ones:
      // knobs along the top, a band with the name, the ribbed rubber pad below. srv1: red band, slide switch, four knobs;
      // roadkill: silver label, three knobs. Makers' names left off on purpose (project rule).
      const srv = a.v === "srv1", wh = "#f4f4f0", D = s => dim ? "" : s, pad = dim ? "rgba(128,128,140,.2)" : "#151516";
      const T = (x, y, t, sz, col, more, fam) => dim ? "" : `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)}" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="800"'} fill="${col}" ${more || ""}>${t}</text>`;
      body = `<path d="M60 22 H140 Q148 22 148 30 V166 Q148 174 140 174 H60 Q52 174 52 166 V30 Q52 22 60 22 Z"/>`;
      parts = D(`<path d="M54 74 H146" stroke="#000" stroke-opacity=".5" stroke-width="1"/><path d="M54 75.2 H146" stroke="#fff" stroke-opacity=".1" stroke-width=".6"/>`) +
        (srv ? [70, 90, 110, 130].map(x => knob(x, 52, 7.5)).join("") + `<rect x="94" y="27" width="12" height="5.5" rx="1" fill="${metal}"/>` + D(`<rect x="95.5" y="28" width="4" height="3.5" fill="#222"/>`) +
            ["LEVEL", "COLOR", "F.BACK", "D.TIME"].map((t, i) => T(70 + 20 * i, 41.5, t, 2.9, wh)).join("") +
            `<rect x="55" y="80" width="90" height="18" fill="${dim ? "rgba(128,128,140,.3)" : "#c4262b"}"/>` + T(100, 88, "STEREO REVERB", 5.2, wh, 'textLength="62" lengthAdjust="spacingAndGlyphs"') + T(100, 95.5, "SRV-1", 5, wh)
          : [72, 100, 128].map(x => knob(x, 52, 8.5)).join("") + ["LEVEL", "TONE", "DIST."].map((t, i) => T(72 + 28 * i, 39.5, t, 3.4, wh)).join("") +
            `<rect x="62" y="80" width="76" height="17" rx="2" fill="${dim ? "rgba(128,128,140,.3)" : "#c9ccd1"}"/>` + T(100, 92.5, "RoadKill", 10, "#151515", 'font-weight="900" font-style="italic" textLength="58" lengthAdjust="spacingAndGlyphs"')) +
        `<rect x="58" y="104" width="84" height="62" rx="5" fill="${pad}"/>` +
        D([111, 117, 123, 129, 135, 141, 147, 153, 159].map(y => `<line x1="62" y1="${y}" x2="138" y2="${y}" stroke="#000" stroke-width="1"/><line x1="62" y1="${y + 1}" x2="138" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`).join(""));
      break;
    }
    case "rat": {
      // 2026-12-19: every RAT drawn from photos of real ones; a.v picks the pedal.
      // bud: the hand-built prototype, a black box with orange ends and silver knobs; fringe, metal, filter: the big wrap-around box
      // with "The RAT" in an outlined box; jug: the long Juggernaut, five knobs and two switches; deuce: the two-channel Deucetone;
      // wf: the small box with the white name plate; black, rat2, rat2s: the black face (rat2 adds the light, rat2s the sloped box);
      // turbo, ydr: red-skirted knobs; fat: two toggles and a light; brat: the pink box; lil: the mini.
      // Makers' names, badges and the cartoon rat left off on purpose (project rule).
      const v = a.v || "black", wh = "#f2f2ee", red = "#d3272b", D = s => dim ? "" : s;
      const T = (x, y, t, sz, col, more, fam) => dim ? "" : `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)}" font-size="${sz}" ${/font-weight/.test(more || "") ? "" : 'font-weight="800"'} fill="${col}" ${more || ""}>${t}</text>`;
      const silver = (x, y, r) => dim ? knob(x, y, r) : (kp.push([x, y, r]), `<circle cx="${x}" cy="${y}" r="${r}" fill="#b9bdc2"/><circle cx="${x}" cy="${y}" r="${(r * .72).toFixed(2)}" fill="#e1e3e6"/><circle cx="${(x - r * .25).toFixed(2)}" cy="${(y - r * .25).toFixed(2)}" r="${(r * .22).toFixed(2)}" fill="#fff" opacity=".7"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * .8).toFixed(2)}" stroke="#333" stroke-width="1.3" stroke-linecap="round"/>`);
      const chrome = (x, y, r) => knob(x, y, r) + D(`<circle cx="${x}" cy="${y}" r="${(r * .58).toFixed(2)}" fill="#d9dcdf"/><circle cx="${(x - r * .15).toFixed(2)}" cy="${(y - r * .15).toFixed(2)}" r="${(r * .2).toFixed(2)}" fill="#fff" opacity=".7"/>`);
      const ribbed = (x, y, r) => knob(x, y, r) + D(`<circle cx="${x}" cy="${y}" r="${(r - .8).toFixed(2)}" fill="none" stroke="#3c3c3e" stroke-width="1.4" stroke-dasharray="1 1.1"/>`);
      const skirt = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${dim ? "rgba(128,128,140,.32)" : red}"/>` + knob(x, y, r) +
        D([...Array(9)].map((_, i) => { const d = (135 + i * 33.75) * Math.PI / 180, R = r + 3.2; return `<line x1="${(x + Math.cos(d) * R).toFixed(1)}" y1="${(y + Math.sin(d) * R).toFixed(1)}" x2="${(x + Math.cos(d) * (R + 1.6)).toFixed(1)}" y2="${(y + Math.sin(d) * (R + 1.6)).toFixed(1)}" stroke="${red}" stroke-width=".6"/>`; }).join(""));
      // the RAT name: black letters on a white plate, or white letters in a white-edged black box
      const plate = (cx, cy, w, h, white, txt) => D(`<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="${white ? wh : "#0e0e0e"}" stroke="${wh}" stroke-width="${white ? 0 : 1}"/>`) +
        T(cx, (cy + h * .3).toFixed(1), txt || "RAT", Math.min(h * .74, w * .8 / (.86 * (txt || "RAT").length)).toFixed(1), white ? "#111" : wh, 'font-weight="900" font-stretch="expanded"');
      // the knob names in a white-edged strip of three cells
      const strip = (x0, x1, y, labs, cw) => { if (dim) return ""; let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="8" fill="none" stroke="${wh}" stroke-width=".6"/>`, x = x0;
        labs.forEach((t, i) => { const w = (x1 - x0) * cw[i]; if (i) s += `<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y + 8}" stroke="${wh}" stroke-width=".6"/>`;
          s += T((x + w / 2).toFixed(1), y + 5.6, t, 3.5, wh, textW(t, 3.5, "sans", .2) > w - 2 ? `textLength="${(w - 2.4).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ""); x += w; });
        return s; };
      const DFV = ["DISTORTION", "FILTER", "VOLUME"], CW = [.42, .25, .33];
      if (["bud", "fringe", "metal", "filter"].includes(v)) {
        body = `<rect x="36" y="28" width="128" height="146" rx="${v === "bud" ? 7 : 5}"/>`;
        if (v === "bud") {
          const org = dim ? "rgba(128,128,140,.3)" : "#e8742a";
          parts = `<path d="M43 28 H157 Q164 28 164 35 V46 H36 V35 Q36 28 43 28 Z" fill="${org}"/><path d="M36 156 H164 V167 Q164 174 157 174 H43 Q36 174 36 167 Z" fill="${org}"/>` +
            D([[42, 33], [158, 33], [42, 169], [158, 169]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#7a3b12"/>`).join("")) +
            T(64, 40.5, "&#8592; AMP", 5, "#141414") + T(136, 40.5, "AXE &#8592;", 5, "#141414") +
            [64, 100, 136].map(x => silver(x, 72, 10)).join("") + ["DIST.", "TONE", "VOL."].map((t, i) => T(64 + 36 * i, 57.5, t, 5, "#e8742a")).join("") +
            T(100, 114, "THE RAT", 16, "#e8742a", 'font-weight="900" font-stretch="expanded" textLength="84" lengthAdjust="spacingAndGlyphs"') + sw(100, 138, 10.5);
        } else {
          const kn = v === "metal" ? silver : v === "fringe" ? chrome : ribbed;
          parts = D(`<path d="M36 34 H164" stroke="#fff" stroke-opacity=".14" stroke-width="1"/>`) +
            [62, 100, 138].map(x => kn(x, 66, 10.5)).join("") + ["DISTORTION", v === "filter" ? "FILTER" : "TONE", "VOLUME"].map((t, i) => T(62 + 38 * i, 50, t, 4.4, wh)).join("") +
            D(`<rect x="62" y="88" width="76" height="34" rx="6" fill="none" stroke="${wh}" stroke-width="1.4"/>`) + T(73, 100.5, "The", 8, wh, 'font-weight="400" font-style="italic"', F_SERIF) +
            T(106, 116, "RAT", 20, wh, 'font-weight="900" font-stretch="expanded"') + sw(100, 148, 11);
        }
      } else if (v === "jug" || v === "deuce") {
        body = `<rect x="20" y="50" width="160" height="114" rx="4"/>`;
        if (v === "jug") {
          parts = [40, 68, 96, 130, 160].map(x => chrome(x, 78, 8.5)).join("") +
            D(`<path d="M40 65 V61.5 H56 M80 61.5 H96 V65" fill="none" stroke="${wh}" stroke-width=".6"/>`) + T(68, 63, "DISTORTION", 4, wh) + T(130, 66, "MIX", 4, wh) + T(160, 66, "MASTER", 3.6, wh) +
            T(72, 102, "The", 9, wh, 'font-weight="500"', F_CAPS) + T(100, 119, "JUGGERNAUT", 13, wh, 'font-weight="500" letter-spacing="1.2" textLength="118" lengthAdjust="spacingAndGlyphs"', F_CAPS) +
            D(`<path d="M110 122.5 Q126 134 146 126.5" fill="none" stroke="${wh}" stroke-width=".9"/>`) +
            sw(60, 140, 8.5) + sw(140, 140, 8.5) + T(60, 156, "DISTORTION", 3.6, wh) + T(140, 156, "EFFECT", 3.6, wh);
        } else {
          parts = [36, 56, 76, 124, 144, 164].map(x => knob(x, 72, 7.5)).join("") +
            ["DIST", "FILTER", "VOL"].map((t, i) => T(36 + 20 * i, 61, t, 3, wh) + T(124 + 20 * i, 61, t, 3, wh)).join("") +
            T(100, 100, "DEUCETONE", 9, red, 'font-weight="900" textLength="68" lengthAdjust="spacingAndGlyphs"') + T(100, 119, "RAT", 17, wh, 'font-weight="900" font-stretch="expanded"') +
            led(56, 122) + led(144, 122) + sw(56, 144, 9) + sw(144, 144, 9);
        }
      } else if (v === "lil") {
        body = `<rect x="62" y="28" width="76" height="144" rx="5"/>`;
        parts = `<rect x="78" y="22" width="12" height="7" rx="2" fill="${metal}"/><rect x="110" y="22" width="12" height="7" rx="2" fill="${metal}"/>` +
          strip(66, 134, 35, DFV, CW) + knob(84, 59, 5.5) + knob(116, 59, 5.5) + knob(100, 77, 5.5) +
          T(76, 92, "LIL'", 5, wh, 'font-weight="400" font-style="italic"') + plate(100, 104, 54, 20, false) + sw(100, 140, 9.5);
      } else {
        body = `<rect x="56" y="24" width="88" height="148" rx="6"/>`;
        const slope = ["turbo", "rat2s", "fat", "ydr"].includes(v), xs = [74, 100, 126];
        parts = (slope ? D(`<path d="M56 30 H144 V46 H56 Z" fill="#000" opacity=".22"/><path d="M58 46.5 H142" stroke="#fff" stroke-opacity=".18" stroke-width=".7"/>`) : "") +
          (v === "brat" ? `<rect x="50" y="52" width="6" height="9" rx="1" fill="${metal}"/><rect x="144" y="52" width="6" height="9" rx="1" fill="${metal}"/>` : "");
        if (v === "brat") parts += xs.map(x => knob(x, 60, 8.5)).join("") + ["VOLUME", "TONE", "DISTORTION"].map((t, i) => T(xs[i], 46, t, 3.6, "#1b1b1b", t.length > 8 ? 'textLength="21" lengthAdjust="spacingAndGlyphs"' : "")).join("") +
          T(100, 100, "BRAT", 22, "#f5a623", 'font-weight="900" stroke="#3a1020" stroke-width="1" paint-order="stroke" textLength="62" lengthAdjust="spacingAndGlyphs"');
        else if (v === "turbo" || v === "ydr") parts += strip(60, 140, 33, DFV, CW) + xs.map(x => skirt(x, 62, 7.5)).join("") +
          (v === "turbo" ? T(84, 92, "Turbo", 13, red, 'font-weight="900" font-style="italic"') + T(112, 110, "RAT", 18, wh, 'font-weight="900" font-stretch="expanded"')
            : T(100, 92, "You Dirty", 11, wh, 'font-weight="900" font-style="italic" textLength="64" lengthAdjust="spacingAndGlyphs"') + T(100, 113, "RAT", 20, wh, 'font-weight="900" font-stretch="expanded"'));
        else if (v === "fat") parts += strip(60, 140, 33, DFV, CW) + xs.map(x => knob(x, 58, 8)).join("") +
          [84, 116].map(x => `<circle cx="${x}" cy="80" r="3.2" fill="${metal}"/>` + D(`<rect x="${x - .9}" y="73.5" width="1.8" height="6.5" rx=".9" fill="#e2e4e7"/>`)).join("") + led(100, 80) +
          plate(100, 103, 62, 18, true, "FATRAT");
        else parts += strip(60, 140, 33, DFV, CW) + (v === "wf" ? D(xs.map(x => `<path d="M${x - 10.5} 66 A11 11 0 1 1 ${x + 10.5} 66" fill="none" stroke="${wh}" stroke-width=".5"/>`).join("")) : "") +
          xs.map(x => knob(x, 60, 8.5)).join("") + plate(100, 96, 66, 24, v === "wf", v === "rat2" || v === "rat2s" ? "RAT2" : "RAT");
        if (["rat2", "rat2s", "turbo", "ydr"].includes(v)) parts += led(100, 124);
        parts += sw(100, 148, 10.5);
      }
      break;
    }
    case "wedge":
      body = `<path d="M38 72 L162 48 L166 162 L34 162 Z"/>`;
      parts = row(a.k, 82, 68, 132, 10) + sw(100, 132, 11);
      break;
    default:
      body = `<rect x="58" y="30" width="84" height="140" rx="8"/>`;
      parts = (a.k === 1 ? knob(100, 62, 12) : a.k === 2 ? knob(80, 58, 10) + knob(120, 58, 10) : a.k === 3 ? knob(78, 56, 10) + knob(122, 56, 10) + knob(100, 82, 8) : knob(80, 52, 9) + knob(120, 52, 9) + knob(80, 82, 9) + knob(120, 82, 9)) + led(100, 112) + sw(100, 140, 11);
  }
  if (a.d && a.d.worn && !dim) extra += `<pattern id="${id}w" width="11" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1.3" fill="#000" opacity=".14"/><circle cx="8" cy="7" r=".9" fill="#fff" opacity=".2"/><rect x="5" y="1" width="3" height=".8" fill="#000" opacity=".1"/></pattern>`;
  const shade = body.replace(/\/>$/, ` fill="url(#${id})"/>`);
  // 2026-12-14: printed face details from the real pedal (product name, knob labels, ring), only on owned cards.
  // Rule from the user: never print a maker's name or web address on a drawing.
  let face = "";
  if (a.d && !dim) {
    const d = a.d, ink = d.ink || "#1b1b1b", bg = d.face || a.c;
    const T = (x, y, t, sz, w, col, more) => t ? `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="${(+sz).toFixed(2)}" font-weight="${w}" fill="${col}" ${more || ""}>${esc(t)}</text>` : "";
    // 2026-12-14: every printed word is fitted inside the face it sits on, so nothing runs off the side
    const E = faceEdge(a), M = 3;
    const fitW = (lines, sz, kind, ls, y, lo, hi) => { // shrink to fit between lo and hi (defaults: the face edges at y)
      const [l, r] = E(y), L = Math.max(lo ?? -1e9, l + M), R = Math.min(hi ?? 1e9, r - M), w = Math.max(...lines.map(t => textW(t, sz, kind, ls)));
      return w > R - L ? sz * (R - L) / w : sz;
    };
    const below = d.below || [], LS = .4, lsz = kp.length >= 5 ? 4.2 : 5, MIN = 3.4;
    // knob names: each may use the room up to halfway to the next knob on its row, and up to the face's edge
    const lab = (d.labels || []).map((t, i) => { const k = kp[i]; if (!k || !t) return null; const dn = below.includes(i); return { t, i, x: k[0], dn, y: dn ? k[1] + k[2] + 6.5 : k[1] - k[2] - 3.2 }; }).filter(Boolean);
    lab.forEach(L => {
      const row = lab.filter(o => o !== L && o.dn === L.dn && Math.abs(o.y - L.y) < 4);
      const lo = Math.max(-1e9, ...row.filter(o => o.x < L.x).map(o => (o.x + L.x) / 2 + 1)), hi = Math.min(1e9, ...row.filter(o => o.x > L.x).map(o => (o.x + L.x) / 2 - 1));
      const [l, r] = E(L.y), left = Math.max(lo, l + M), right = Math.min(hi, r - M);
      let lines = [L.t], sz = lsz, w = textW(L.t, sz, "sans", LS);
      if (w > right - left && L.t.includes(" ") && textW(L.t, MIN, "sans", LS) > right - left) { // too long even when small: two lines
        const cut = L.t.lastIndexOf(" ", Math.ceil(L.t.length / 2)) > 0 ? L.t.lastIndexOf(" ", Math.ceil(L.t.length / 2)) : L.t.indexOf(" ");
        lines = [L.t.slice(0, cut), L.t.slice(cut + 1)];
      }
      w = Math.max(...lines.map(t => textW(t, sz, "sans", LS)));
      if (w > right - left) { sz = Math.max(MIN, sz * (right - left) / w); w = Math.max(...lines.map(t => textW(t, sz, "sans", LS))); }
      const x = Math.min(Math.max(L.x, left + w / 2), right - w / 2), gap = sz * 1.08;
      lines.forEach((t, j) => { const y = L.dn ? L.y + j * gap : L.y - (lines.length - 1 - j) * gap; face += T(x, y, t, sz, 800, ink, `letter-spacing="${LS}"`); });
    });
    if (a.s === "nano") {
      if (d.top) face += T(100, 36, d.top, 5.5, 700, ink);
      if (d.ring) face += `<circle cx="100" cy="134" r="24" fill="none" stroke="${d.ring}" stroke-width="4.5"/>`;
    }
    if (d.logo && d.smile && a.s === "round") {
      // the Fuzz Face's name curves under the switch like a mouth
      const k = a.small ? 56 / 72 : 1, y0 = a.small ? 136 : 146, L = d.logo[0].length, dy = 14 * k, sz = (a.small ? 8.5 : 11) * (L > 9 ? .76 : 1), w = Math.max(34 * k, L * sz * .36 + 4);
      extra += `<path id="${id}m" d="M${100 - w} ${y0} Q100 ${y0 + dy} ${100 + w} ${y0}" fill="none"/>`;
      face += `<text text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="${sz.toFixed(1)}" letter-spacing=".6" fill="${d.lc || ink}"><textPath href="#${id}m" startOffset="50%">${esc(d.logo[0].toUpperCase())}</textPath></text>`;
    } else if (d.logo && a.s === "wah") {
      // the name sits on the toe of the rubber treadle, the model line under it
      const k = a.small ? .78 : 1, Y = v => (176 - (176 - v) * k).toFixed(1), sz = fitW([d.logo[0]], 9 * k * (d.logo[0].length > 9 ? .82 : 1), d.font || "sans", .4, +Y(56));
      const fam = d.font === "script" ? "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" : d.font === "serif" ? "Georgia, 'Times New Roman', serif" : "Plus Jakarta Sans, Arial, sans-serif";
      face += `<text x="100" y="${Y(56)}" text-anchor="middle" font-family="${fam}" font-style="${d.font === "script" ? "italic" : "normal"}" font-weight="800" font-size="${sz.toFixed(1)}" letter-spacing=".4" fill="${d.lc || "#e9e6df"}">${esc(d.font ? d.logo[0] : d.logo[0].toUpperCase())}</text>`;
      if (d.sub) face += T(100, Y(65), d.sub.toUpperCase(), fitW([d.sub.toUpperCase()], 4.2 * k, "sans", .6, +Y(65)), 700, d.lc || "#e9e6df", 'letter-spacing=".6" opacity=".8"');
    } else if (d.logo) {
      // where the name sits on each body, between the knobs and the light or switch
      const spot = { nano: [92, 108, 15, d.font === "script" ? 19 : 13], klon: [100, 88, 0, 15], mini: [100, 119, 0, 10], boss: [100, 132, 0, 11], ts: [100, 126, 0, 11], muff: a.lay === "tri" ? [100, a.small ? 120 : 122, 0, a.small ? 10 : 12] : [100, a.small ? 104 : 100, 0, a.small ? 10 : 13], wide: [100, 110, 0, 12], coffin: [100, 44, 0, 14], wedge: [100, 112, 0, 11], round: [100, a.small ? 140 : 150, 0, a.small ? 8.5 : 11], tape: [100, d.sub ? 151 : 154, 0, 8], box: [100, a.k === 4 ? 104 : 101, 0, 12] }[a.s] || [100, a.k === 4 ? 104 : 101, 0, 12];
      const lines = [].concat(d.logo), script = d.font === "script", serif = d.font === "serif";
      const fam = script ? "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" : serif ? "Georgia, 'Times New Roman', serif" : "Plus Jakarta Sans, Arial, sans-serif";
      const kind = script ? "script" : serif ? "serif" : d.font === "light" ? "light" : "sans", shown = lines.map(t => serif || script || d.font === "light" ? t : t.toUpperCase());
      const n = lines.length, sz0 = (script ? spot[3] : spot[3] * (n > 1 ? .78 : 1)) * (lines.some(t => t.length > 8) ? .82 : 1), gap0 = script ? 15 : sz0 * .95;
      const ys = lines.map((t, i) => spot[1] - (a.s === "nano" || a.s === "coffin" ? 0 : (n - 1) * gap0 / 2) + i * gap0);
      // multi-line names that sit off-centre (Soul Food, Tone Bender) are checked one line at a time from their own x
      const xs = lines.map((t, i) => a.s === "nano" ? (n > 1 ? (i ? 106 : 92) : 100) : a.s === "coffin" ? (i ? 104 : 86) : spot[0]);
      const sz = Math.min(...shown.map((t, i) => { const [l, r] = E(ys[i]), half = Math.min(xs[i] - l, r - xs[i]) - M; const w = textW(t, sz0, kind, script || serif || kind === "light" ? 0 : .3); return w > half * 2 ? sz0 * half * 2 / w : sz0; })), gap = script ? 15 : sz * .95;
      face += lines.map((t, i) => `<text x="${a.s === "nano" ? (n > 1 ? (i ? 106 : 92) : 100) : a.s === "coffin" ? (i ? 104 : 86) : spot[0]}" y="${(spot[1] - (a.s === "nano" || a.s === "coffin" ? 0 : (n - 1) * gap / 2) + i * gap).toFixed(1)}" text-anchor="middle" font-family="${fam}" font-style="${script ? "italic" : "normal"}" font-weight="${serif ? 700 : d.font === "light" ? 500 : 800}" font-size="${sz.toFixed(1)}" ${script || serif || d.font === "light" ? "" : 'letter-spacing=".3"'} fill="${d.lc || ink}"${script ? ` stroke="${bg}" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round"` : ""}>${esc(serif || script || d.font === "light" ? t : t.toUpperCase())}</text>`).join("");
      if (d.sub) { const sy = spot[1] + (n - 1) * gap / 2 + 7.5; face += T(spot[0], sy, d.sub.toUpperCase(), fitW([d.sub.toUpperCase()], 3.8, "sans", .6, sy), 700, d.lc || ink, 'letter-spacing=".6"'); }
    }
    if (d.worn) face += body.replace(/\/>$/, ` fill="url(#${id}w)"/>`);
  }
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>${extra}</defs>` +
    `<ellipse cx="108" cy="186" rx="64" ry="9" fill="#000" opacity=".35"/>` +
    `<g fill="${c}">${body}</g>${shade}${parts}${face}` + (worn && !dim ? roadWorn(p, id, body) : "") +
    (dim ? `<text x="100" y="118" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="46" fill="rgba(128,128,140,.75)">?</text>` : "") + `</svg>`;
}

/* road-worn art: copy 5 of a pedal scuffs its paint, the way a pedal looks after years on a gigging board.
   The marks are seeded by the pedal's id, so the same pedal always wears the same way. */
const isWorn = id => (S.owned[id]?.n || 0) >= 5 && !(S.clean && S.clean[id]);
function roadWorn(p, id, body) {
  const r = rng(seedOf(p.id + ":worn")), f = n => n.toFixed(1);
  let s = `<defs><clipPath id="${id}rw">${body}</clipPath><radialGradient id="${id}rg" cx=".5" cy=".46" r=".62"><stop offset=".5" stop-color="#2a1c10" stop-opacity="0"/><stop offset="1" stop-color="#2a1c10" stop-opacity=".5"/></radialGradient></defs><g clip-path="url(#${id}rw)">`;
  s += `<rect width="200" height="200" fill="url(#${id}rg)"/>`;
  // a boot scuff low on the case
  s += `<ellipse cx="${f(70 + r() * 60)}" cy="${f(150 + r() * 22)}" rx="${f(22 + r() * 16)}" ry="${f(7 + r() * 5)}" fill="#1b130c" opacity=".2" transform="rotate(${f(-12 + r() * 24)} 100 160)"/>`;
  // fine scratches
  for (let i = 0; i < 16; i++) {
    const x = 18 + r() * 164, y = 18 + r() * 164, l = 5 + r() * 22, a = (r() < .7 ? -0.7 : 0.4) + (r() - .5) * .8;
    s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * l)}" y2="${f(y + Math.sin(a) * l)}" stroke="#fff" stroke-opacity="${(.22 + r() * .28).toFixed(2)}" stroke-width="${(.5 + r() * .8).toFixed(2)}" stroke-linecap="round"/>`;
  }
  // chipped paint showing bare metal, mostly near the edges
  for (let i = 0; i < 9; i++) {
    const edge = r() < .7, ang = r() * Math.PI * 2, rad = edge ? 62 + r() * 40 : r() * 55;
    const cx = 100 + Math.cos(ang) * rad, cy = 100 + Math.sin(ang) * rad * .95, k = 1.6 + r() * 3.6, pts = [];
    for (let j = 0; j < 6; j++) { const t = j / 6 * Math.PI * 2, q = k * (.55 + r() * .7); pts.push(f(cx + Math.cos(t) * q) + "," + f(cy + Math.sin(t) * q)); }
    s += `<polygon points="${pts.join(" ")}" fill="#c7c1b4" opacity=".9"/><polygon points="${pts.join(" ")}" fill="none" stroke="#3a2a1a" stroke-opacity=".35" stroke-width=".6"/>`;
  }
  return s + `</g>`;
}

/* full art: epic and legendary cards owned by the player get a whole-card scene behind the pedal */
const seedOf = id => { let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function scene(p) {
  const id = "s" + (++uid), r = rng(seedOf(p.id)), c = p.a.c, W = 200, H = 280;
  const kind = p.t >= 4 ? "burst" : ["stage", "amp", "board"][seedOf(p.id) % 3];
  let g = "", defs = "";
  const spark = (x, y, s, o) => `<path d="M${x} ${y - s}L${x + s * .28} ${y - s * .28}L${x + s} ${y}L${x + s * .28} ${y + s * .28}L${x} ${y + s}L${x - s * .28} ${y + s * .28}L${x - s} ${y}L${x - s * .28} ${y - s * .28}Z" fill="#fff" opacity="${o}" class="spk"/>`;
  if (kind === "burst") {
    defs = `<radialGradient id="${id}b" cx=".5" cy=".46" r=".75"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#f0b43a"/><stop offset="1" stop-color="#5a2e08"/></radialGradient>`;
    g = `<rect width="${W}" height="${H}" fill="url(#${id}b)"/>`;
    let rays = ""; const n = 28;
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI / n, R = 260; rays += `M100 130L${(100 + Math.cos(a0) * R).toFixed(1)} ${(130 + Math.sin(a0) * R).toFixed(1)}L${(100 + Math.cos(a1) * R).toFixed(1)} ${(130 + Math.sin(a1) * R).toFixed(1)}Z`; }
    g += `<path class="srays" d="${rays}" fill="#fff6d6" opacity=".22"/>`;
    g += `<circle cx="100" cy="130" r="78" fill="none" stroke="#fff3c4" stroke-opacity=".45" stroke-width="1.5"/><circle cx="100" cy="130" r="92" fill="none" stroke="#fff3c4" stroke-opacity=".25" stroke-width="1" stroke-dasharray="2 5"/>`;
    for (let i = 0; i < 14; i++) g += spark((r() * W).toFixed(1), (r() * H * .9).toFixed(1), (2 + r() * 5).toFixed(1), (.35 + r() * .55).toFixed(2));
  } else if (kind === "stage") {
    defs = `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1030"/><stop offset=".7" stop-color="#2a1747"/><stop offset="1" stop-color="#0c0814"/></linearGradient>` +
      `<linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    g = `<rect width="${W}" height="${H}" fill="url(#${id}b)"/>`;
    const xs = [30 + r() * 30, 100, 140 + r() * 30];
    xs.forEach((x, i) => { const sp = 34 + r() * 24, tx = 70 + i * 30 + (r() - .5) * 30; g += `<path d="M${x - 5} 0L${x + 5} 0L${tx + sp} 230L${tx - sp} 230Z" fill="url(#${id}l)" opacity="${i === 1 ? .55 : .32}"/>`; });
    g += `<rect x="18" y="120" width="44" height="96" rx="4" fill="#0d0b10" opacity=".85"/><rect x="22" y="126" width="36" height="40" rx="2" fill="#1e1a24"/><rect x="22" y="170" width="36" height="40" rx="2" fill="#1e1a24"/>` +
      `<rect x="138" y="132" width="46" height="84" rx="4" fill="#0d0b10" opacity=".85"/><rect x="142" y="138" width="38" height="72" rx="2" fill="#1e1a24"/>`;
    g += `<ellipse cx="100" cy="226" rx="120" ry="26" fill="${c}" opacity=".28"/><rect y="226" width="${W}" height="54" fill="#08060b" opacity=".75"/>`;
    for (let i = 0; i < 18; i++) g += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * 200).toFixed(1)}" r="${(.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(.12 + r() * .3).toFixed(2)}"/>`;
  } else if (kind === "amp") {
    defs = `<pattern id="${id}w" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#3b3226"/><path d="M0 3H6M3 0V6" stroke="#58493a" stroke-width="1.3"/></pattern>` +
      `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#191614"/><path d="M0 4L4 0" stroke="#262220" stroke-width="1"/></pattern>` +
      `<radialGradient id="${id}g" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    g = `<rect width="${W}" height="${H}" fill="url(#${id}t)"/>` +
      `<rect x="14" y="40" width="172" height="196" rx="10" fill="url(#${id}w)" stroke="#c9a45c" stroke-width="2.5"/>` +
      `<rect x="14" y="40" width="172" height="196" rx="10" fill="url(#${id}g)"/>` +
      `<rect x="78" y="14" width="44" height="14" rx="3" fill="#c9a45c"/><text x="100" y="24.5" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="9" fill="#2a2016">PP</text>` +
      `<rect x="0" y="246" width="${W}" height="34" fill="#0f0d0c"/>` + [30, 56, 82, 118, 144, 170].map(x => `<circle cx="${x}" cy="262" r="5" fill="#d8d3c8"/><circle cx="${x}" cy="262" r="2.2" fill="#1a1714"/>`).join("");
  } else {
    defs = `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26292e"/><stop offset="1" stop-color="#121418"/></linearGradient>`;
    g = `<rect width="${W}" height="${H}" fill="url(#${id}b)"/>`;
    for (let y = 18; y < H; y += 34) g += `<rect x="0" y="${y}" width="${W}" height="24" fill="#3a3e45"/><rect x="0" y="${y}" width="${W}" height="2" fill="#4c5159"/>`;
    const cols = ["#e8622a", "#6aa0ff", "#f0c14b", "#57c26e", "#e0e0e0", "#c08cff"];
    for (let i = 0; i < 4; i++) {
      const y0 = 30 + r() * 220, y1 = 30 + r() * 220, col = cols[Math.floor(r() * cols.length)];
      g += `<path d="M-10 ${y0.toFixed(0)}C${(40 + r() * 40).toFixed(0)} ${(y0 + 60).toFixed(0)},${(120 + r() * 40).toFixed(0)} ${(y1 - 60).toFixed(0)},210 ${y1.toFixed(0)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" opacity=".75"/>`;
    }
    g += `<rect x="10" y="40" width="42" height="64" rx="5" fill="#5b5f66" opacity=".7"/><rect x="150" y="190" width="40" height="60" rx="5" fill="#5b5f66" opacity=".7"/>` +
      `<circle cx="31" cy="58" r="5" fill="#222"/><circle cx="170" cy="206" r="5" fill="#222"/>`;
  }
  g += `<rect width="${W}" height="${H}" fill="url(#${id}v)"/>`;
  defs += `<radialGradient id="${id}v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`;
  return `<svg class="scene-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${g}</svg>`;
}

// each pedal's number in the set: families in order, oldest first, like 012/068
let SETNO = null;
function setNo(p) {
  if (!SETNO) {
    const fo = Object.fromEntries(P.families.map((f, i) => [f.id, i]));
    const l = P.pedals.slice().sort((a, b) => fo[a.f] - fo[b.f] || (a.y || 9999) - (b.y || 9999) || a.n.localeCompare(b.n));
    SETNO = Object.fromEntries(l.map((x, i) => [x.id, i + 1]));
  }
  const w = String(P.pedals.length).length < 3 ? 3 : String(P.pedals.length).length, pad = n => String(n).padStart(w, "0");
  return pad(SETNO[p.id]) + "/" + pad(P.pedals.length);
}
function card(p, o = {}) {
  const own = !!S.owned[p.id] || o.force;
  const foil = own && (o.foil ?? S.owned[p.id]?.foil);
  const full = own && p.t >= 3, worn = own && !o.force && isWorn(p.id);
  return `<div class="card t${p.t}${own ? "" : " miss"}${foil ? " foil" : ""}${full ? " full" : ""}${worn ? " worn" : ""}${o.dot ? " hasdot" : ""}">${o.dot ? `<i class="ndot" aria-hidden="true"></i>` : ""}<div class="nm">${esc(p.n)}</div><div class="art">${full ? scene(p) : ""}<span class="setno">${setNo(p)}</span>${o.badge || ""}${foil ? `<span class="foiltag">Foil</span>` : ""}${art(p, !own, worn)}</div>` +
    `<div class="meta"><span class="tier">${TIERS[p.t]}</span><span>${o.count && S.owned[p.id]?.n > 1 ? `<span class="cnt">x${S.owned[p.id].n}</span> ` : ""}${esc(p.y || "")}</span></div></div>`;
}

/* ---------- prices ----------
   Price history is switched off for now (beitoshi, 14 Dec 2026) until there is an automated source
   that sits within the source's terms. The sale log, chart and storage code stay below, so turning
   SHOW_PRICES back on brings it all back. Each pedal page links to Reverb instead. */
const SHOW_PRICES = false;
function reverbQuery(p) {
  if (p.rq) return p.rq;
  let q = p.n.replace(/\(([^)]*)\)/g, (m, x) => /\d/.test(x) ? " " + x : " ").replace(/[“”"]/g, "");
  const mk = (p.m || "").split(/,| \(| with /)[0].trim();
  const first = mk.split(" ")[0];
  if (first && !q.toLowerCase().includes(first.toLowerCase())) q = mk + " " + q;
  return q.replace(/\s+/g, " ").trim();
}
const reverbUrl = p => "https://reverb.com/marketplace?query=" + encodeURIComponent(reverbQuery(p));
const money = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v); } catch (e) { return cur + " " + Math.round(v); } };
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const salesFor = id => SALES.filter(s => s.pid === id && typeof s.amt === "number");
function mainCur(list) { const n = {}; list.forEach(s => n[s.cur] = (n[s.cur] || 0) + 1); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
function priceLine(id) {
  const all = salesFor(id); if (!all.length) return "No sales logged yet";
  const cur = mainCur(all), l = all.filter(s => s.cur === cur);
  return `${money(median(l.map(s => s.amt)), cur)} median of ${l.length} sale${l.length > 1 ? "s" : ""}`;
}

/* ---------- packs ---------- */
function pickTier(w) { let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return 0; }
/* Season tins (2026-12-17): 0 opens every season, a number opens only that season's pedals. The odds stay the same.
   Mixed seasons (2026-12-19): each season has a family for every Battle row, so any tin gives a playable deck. */
const seasonNum = p => famById[p.f]?.season || 1;
const inTin = p => !S.season || seasonNum(p) === S.season;
/* Missing first (2026-12-17): half the time, card 5 picks from the pedals of its rarity you don't own yet.
   Cards 1 to 4 stay fully random. If you own every pedal of that rarity in the tin, it picks from all of them. */
/* Missing foils (2026-12-20): once you own every pedal of that rarity in the tin, a foil card 5 looks among the ones you don't have in foil yet, the same half of the time. */
function pickPedal(t, missingFirst, foil) {
  let pool = P.pedals.filter(p => p.t === t && inTin(p));
  if (!pool.length) pool = P.pedals.filter(p => p.t === t);
  if (missingFirst && Math.random() < MISSING_FIRST) {
    const miss = pool.filter(p => !S.owned[p.id]);
    if (miss.length) pool = miss;
    else if (foil) { const nofoil = pool.filter(p => !S.owned[p.id].foil); if (nofoil.length) pool = nofoil; }
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
let testEveryTier = false, testAllFoil = false; // TESTER ONLY
function rollPack() {
  const tiers = testEveryTier ? [0, 1, 2, 3, 4] : [pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(GUARANTEE)];
  // the legendary guarantee: after PITY boxes in a row with no legendary, card 5 is legendary
  if (!testEveryTier && (S.dry || 0) >= PITY && !tiers.includes(4)) tiers[4] = 4;
  testEveryTier = false;
  const allFoil = testAllFoil; testAllFoil = false;
  return tiers.map((t, i) => { const foil = allFoil || Math.random() < FOIL_CHANCE; return { id: pickPedal(t, i === 4, foil).id, foil }; }).sort((a, b) => byId[a.id].t - byId[b.id].t);
}
const SEASONS = Math.max(...P.families.map(f => f.season || 1)); // 2026-12-19: two mixed seasons
if ((S.season || 0) > SEASONS) S.season = 0; // a tin saved as a season that no longer exists opens every season (saved with the next save)
const seasonCounts = {}; for (let n = 1; n <= SEASONS; n++) seasonCounts[n] = P.pedals.filter(p => seasonNum(p) === n).length;
const famList = n => P.families.filter(f => (f.season || 1) === n).map(f => f.n).join(", ");
const tinName = () => S.season ? "Season " + S.season : "All seasons";
function renderSeason() {
  const el = $("#seasons"); if (!el) return;
  const owned = n => P.pedals.filter(p => (!n || seasonNum(p) === n) && S.owned[p.id]).length;
  el.querySelectorAll("[data-season]").forEach(b => {
    const n = +b.dataset.season, on = (S.season || 0) === n;
    b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; b.disabled = tearing;
  });
  const n = S.season || 0, all = n ? seasonCounts[n] : P.pedals.length;
  $("#seasonNote").textContent = `${n ? `Season ${n}: ${famList(n)}.` : "Every pedal from every season."} You have ${owned(n)} of ${all}.`;
  document.querySelectorAll(".lid .pname small").forEach(x => x.textContent = tinName());
  const sl = $("#seasonLabel"); if (sl) sl.textContent = tinName();
  const eb = $("#packEyebrow"); if (eb) eb.textContent = tinName() + " · Box opening";
}
function setSeason(n) {
  if (tearing || (S.season || 0) === n) return;
  S.season = n; pendingPulls = null; save(); SFX.click(); renderSeason();
}
$("#seasons").addEventListener("click", e => { const b = e.target.closest("[data-season]"); if (b) setSeason(+b.dataset.season); });
$("#seasons").addEventListener("keydown", e => {
  const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!k) return;
  e.preventDefault(); const n = ((S.season || 0) + k + SEASONS + 1) % (SEASONS + 1); setSeason(n);
  $(`#seasons [data-season="${n}"]`)?.focus();
});
let current = [], before = null;
/* the next box is rolled a moment early, as the lid starts to lift, so the tin's light can hint at the best card inside */
let pendingPulls = null, wishFound = "";
function nextPulls() { if (!pendingPulls) pendingPulls = rollPack(); return pendingPulls; }
function openPack() {
  if (S.packs < 1) return false;
  const pulls = nextPulls(); pendingPulls = null;
  before = { own: Object.keys(S.owned).length, fam: Object.fromEntries(P.families.map(f => [f.id, P.pedals.filter(p => p.f === f.id && S.owned[p.id]).length])) };
  S.packs--; S.opened++;
  current = pulls.map(x => {
    const p = byId[x.id], had = S.owned[x.id];
    if (had) {
      const pay = DUP_PARTS[p.t] * (x.foil ? FOIL_DUP_X : 1); // 2026-12-20: a foil duplicate pays double
      had.n++; if (x.foil) had.foil = true; S.parts += pay;
      const un = UNLOCKS.find(u => u.n === had.n);
      return { ...x, dup: true, parts: pay, unlock: un ? { n: had.n, t: unlockName(p, un) } : null };
    }
    S.owned[x.id] = { n: 1, foil: x.foil, at: Date.now(), nw: 1 };
    return { ...x, dup: false };
  });
  S.dry = pulls.some(x => byId[x.id].t === 4) ? 0 : (S.dry || 0) + 1;
  bump("open"); bump("unc", current.filter(x => byId[x.id].t === 1).length); bump("newp", current.filter(x => !x.dup).length);
  if (S.wish && S.owned[S.wish]) { wishFound = S.wish; S.wish = ""; }
  checkFamilies(); save();
  return true;
}
function checkFamilies() {
  S.foilDone = S.foilDone || {};
  for (const f of P.families) {
    const all = P.pedals.filter(p => p.f === f.id);
    if (!S.famDone[f.id] && all.every(p => S.owned[p.id])) {
      S.famDone[f.id] = 1; S.packs += famBonus(f.id);
      famQueue.push(f.id); // celebrated once the cards are out (see celebrate)
    }
    // the foil set: every pedal of the family owned in foil
    if (!S.foilDone[f.id] && all.every(p => S.owned[p.id]?.foil)) {
      S.foilDone[f.id] = 1; S.packs += FOIL_BONUS;
      famQueue.push("foil:" + f.id);
    }
  }
}
const famFoil = fid => { const all = P.pedals.filter(p => p.f === fid); return { got: all.filter(p => S.owned[p.id]?.foil).length, all: all.length }; };
const allFoils = () => P.pedals.filter(p => S.owned[p.id]?.foil).length;

/* Family complete (2026-12-15): finishing a family gets its own moment once the box's cards are out:
   the whole family fans out, then the bonus boxes drop in. It waits while a pedal sheet is open or a box is mid-reveal. */
const famQueue = [], FD = $("#famDone");
let famTimer = 0;
function celebrateSoon(ms) { clearTimeout(famTimer); famTimer = setTimeout(celebrate, ms); }
function celebrate() {
  if (!famQueue.length || !FD.hidden) return;
  if ($("#entry").open || tearing || (!RW.hidden && !RW.classList.contains("summary"))) return; // tried again later
  const q = famQueue.shift(), isFoil = q.startsWith("foil:"), f = famById[isFoil ? q.slice(5) : q]; if (!f) return;
  const list = P.pedals.filter(p => p.f === f.id), n = list.length, bonus = isFoil ? FOIL_BONUS : famBonus(f.id);
  const spread = Math.min(76, (n - 1) * 12), step = n > 1 ? spread / (n - 1) : 0;
  const fanEnd = 250 + n * 45 + 500, tinsAt = fanEnd + 50, doneAt = tinsAt + bonus * 150 + 450;
  const sec = ms => (RM.matches ? 0 : ms / 1000).toFixed(2) + "s";
  FD.innerHTML = `<p class="eyebrow">${isFoil ? "Foil set complete" : "Family complete"}</p><h2 id="fdTitle">${esc(f.n)}</h2>` +
    `<div class="ffan" aria-hidden="true">${list.map((p, i) => `<div class="fcard${isFoil ? " foil" : ""}" style="--i:${i};--r:${(-spread / 2 + i * step).toFixed(1)}deg;--g:var(--t${p.t})">${art(p)}</div>`).join("")}</div>` +
    `<p class="fstory" style="--sd:${sec(fanEnd - 200)}">${isFoil ? `All ${n} ${esc(f.n)} pedals are foil now, so the family gets a gold foil badge.` : `You found all ${n} pedals, so the family's full story is unlocked.`}</p>` +
    `<div class="ftins" aria-hidden="true" style="--td:${sec(tinsAt)}">${Array.from({ length: bonus }, (_, i) => `<span class="ftin" style="--i:${i}"></span>`).join("")}</div>` +
    `<p class="fplus" style="--pd:${sec(doneAt - 250)}">+${bonus} boxes</p>` +
    `<div class="row" style="--pd:${sec(doneAt - 250)}"><button class="btn" id="fdRead">${isFoil ? "See the family" : "Read the story"}</button><button class="btn ghost" id="fdOk">Keep going</button></div>`;
  FD.classList.remove("leaving"); FD.hidden = false; FD.dataset.f = f.id;
  document.documentElement.classList.add("locked");
  SFX.tier(3); buzz([20, 40, 30]);
  if (!RM.matches) {
    setTimeout(() => { if (!FD.hidden) { SFX.fan(); burst("var(--gold)"); } }, 300);
    for (let i = 0; i < bonus; i++) setTimeout(() => { if (!FD.hidden) { SFX.clank(0.55); buzz(10); } }, tinsAt + i * 150 + 340);
  }
  stats();
  try { $("#fdOk").focus({ preventScroll: true }); } catch (e) {}
}
function closeFam(toStory) {
  if (FD.hidden || FD.classList.contains("leaving")) return;
  const id = FD.dataset.f;
  const done = () => {
    FD.hidden = true; FD.classList.remove("leaving"); FD.innerHTML = "";
    if (RW.hidden) document.documentElement.classList.remove("locked");
    if (toStory) { curFam = id; if (!RW.hidden) showStage(); if (location.hash === "#families") renderFamilies(); else location.hash = "#families"; scrollTo({ top: 0 }); }
    else if (famQueue.length) celebrateSoon(250);
    else if (!RW.hidden) { try { ($("#nextPack").hidden ? $("#doneBtn") : $("#nextPack")).focus({ preventScroll: true }); } catch (e) {} }
  };
  SFX.click();
  if (RM.matches) done(); else { FD.classList.add("leaving"); setTimeout(done, 240); }
}
FD.addEventListener("click", e => {
  if (e.target.closest("#fdRead")) closeFam(true);
  else if (e.target.closest("#fdOk") || e.target === FD) closeFam(false);
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !FD.hidden) { e.stopImmediatePropagation(); closeFam(false); } }, true);

const boxbtn = $("#boxbtn");
let tearing = false;
const RM = matchMedia("(prefers-reduced-motion: reduce)");
/* every wait in the box and the reveal, in milliseconds, in one place.
   The turns and glows themselves are drawn by the stylesheet (--turn, --glow-in and the rest in :root),
   so a change to a beat here usually wants its partner there. */
const TIMING = {
  box: { tap: [0, 420, 1050, 1900], lifted: [0, 0, 620, 1480], reduced: [0, 0, 0, 250], fadeBefore: 300 }, // shake, lid, rise, reveal
  swipeWait: 0, tapWait: 120,                      // a tap waits a moment so nothing hints at the rarity early
  faceUp: { common: 300, normal: 480, best: 760 }, // turn finishes, then the glow, sound and story come in
  springBack: 520, toSummary: 280,
  best: { lock: 650, shimmer: 180, flash: 900, goldBurst: 260 },
  revealAll: { step: 160, end: 200 },
  summary: { glide: 560, stagger: 28, fade: 420, fadeDelay: 160 },
  inspectClose: 420                                // big card flies home and hands over to the grid card
};
/* Tin hint (2026-12-15): the light flickers in the colour of the best card's rarity as the lid comes up */
function tinHint() {
  if (S.packs < 1) return;
  const best = nextPulls().reduce((m, x) => Math.max(m, byId[x.id].t), 0);
  boxbtn.style.setProperty("--lc", `var(--t${best})`); boxbtn.classList.add("lchint"); // not "hint": .boxstage .hint is the line of text under the tin, and the tin took its absolute position
}
function tear(lifted) {
  if (tearing || !FD.hidden) return;
  if (S.packs < 1) { toast("No boxes left. Claim your daily box or finish a challenge."); return; }
  tinHint();
  tearing = true; boxbtn.disabled = true; $("#openBtn").disabled = true; renderSeason();
  lifted = lifted === true;
  // a lid lifted by hand skips the shake: it is already on its way open
  const steps = RM.matches ? TIMING.box.reduced : lifted ? TIMING.box.lifted : TIMING.box.tap;
  const at = (ms, fn) => setTimeout(fn, ms);
  if (!lifted) at(steps[0], () => { boxbtn.classList.add("shake"); SFX.thud(); buzz(15); });
  at(steps[1], () => { boxbtn.classList.remove("shake"); boxbtn.classList.add("open"); if (!lifted) { SFX.lid(); buzz(25); } });
  at(steps[2], () => { boxbtn.classList.add("rise"); SFX.shimmer(); });
  at(steps[3] - TIMING.box.fadeBefore, () => { if (!RM.matches) boxbtn.classList.add("fade"); });
  at(steps[3], () => {
    tearing = false; boxbtn.className = "boxbtn"; renderSeason();
    try { openPack(); showReveal(); }
    finally { boxbtn.disabled = S.packs < 1; $("#openBtn").disabled = S.packs < 1; }
  });
}
let liftNoClick = 0;
boxbtn.addEventListener("click", () => { if (Date.now() < liftNoClick) return; tear(); });
$("#openBtn").addEventListener("click", () => tear());
/* push the lid up with your thumb: stiff for the first LIFT.stiff px, then it pops free and follows.
   Past the line (or flicked up), it swings open; short of it, it drops shut. A tap still opens the tin. */
const LIFT = { stiff: 18, pop: 7, travel: 150, open: 118, line: 0.45, flick: 0.7 };
const lift = { on: false };
boxbtn.addEventListener("pointerdown", e => {
  if (tearing || !FD.hidden || S.packs < 1 || e.button > 0 || !e.target.closest(".cube, .liftzone")) return;
  Object.assign(lift, { on: true, x0: e.clientX, y0: e.clientY, y: e.clientY, t: performance.now(), v: 0, moved: false, popped: false, past: false, ang: 0, id: e.pointerId });
});
boxbtn.addEventListener("pointermove", e => {
  if (!lift.on || e.pointerId !== lift.id) return;
  const up = lift.y0 - e.clientY, dx = e.clientX - lift.x0, now = performance.now();
  lift.v = (lift.y - e.clientY) / Math.max(1, now - lift.t); lift.y = e.clientY; lift.t = now;
  if (!lift.moved) {
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(up)) { lift.on = false; return; } // sideways: not a lift
    if (up < 6) return;
    lift.moved = true; boxbtn.classList.remove("dropping", "lchint"); void boxbtn.offsetWidth; tinHint(); boxbtn.classList.add("lifting");
    try { boxbtn.setPointerCapture(e.pointerId); } catch (err) {}
  }
  if (!lift.popped && up >= LIFT.stiff) { lift.popped = true; SFX.pop(); buzz(12); }
  const ang = !lift.popped ? Math.max(0, up) / LIFT.stiff * LIFT.pop * 0.5
    : LIFT.pop + (LIFT.open - LIFT.pop) * Math.pow(Math.min(1, Math.max(0, up - LIFT.stiff) / LIFT.travel), 1.15);
  lift.ang = ang;
  boxbtn.style.setProperty("--lid", ang.toFixed(1) + "deg");
  boxbtn.style.setProperty("--lp", (ang / LIFT.open).toFixed(3));
  const past = lift.popped && ang > LIFT.open * LIFT.line;
  if (past !== lift.past) { lift.past = past; if (past) { SFX.click(); buzz(6); } }
});
function liftEnd(e) {
  if (!lift.on || (e && e.pointerId !== lift.id)) return;
  lift.on = false; if (!lift.moved) return;
  liftNoClick = Date.now() + 500;
  const go = e.type !== "pointercancel" && (lift.past || (lift.popped && lift.v > LIFT.flick));
  if (go) {
    // the lid keeps going from where the thumb left it and lands open with a small bounce
    boxbtn.classList.add("flung", "open"); boxbtn.classList.remove("lifting");
    buzz(18); SFX.play("clank", { gain: 0.3, delay: 0.32 }); tear(true);
  } else {
    // the lid falls back under its own weight and shuts with a clank
    boxbtn.classList.add("dropping"); boxbtn.classList.remove("lifting");
    if (lift.ang > 2) setTimeout(() => { SFX.clank(Math.min(1, 0.45 + lift.ang / 80)); buzz(15); }, 230);
    setTimeout(() => boxbtn.classList.remove("dropping", "lchint"), 320);
  }
  boxbtn.style.removeProperty("--lid"); boxbtn.style.removeProperty("--lp");
}
// belt and braces for iPhone: while a lift is under way, the page must not scroll
boxbtn.addEventListener("touchmove", e => { if (lift.on) e.preventDefault(); }, { passive: false });
boxbtn.addEventListener("pointerup", liftEnd);
boxbtn.addEventListener("pointercancel", liftEnd);

const RW = $("#revealWrap");
let rIdx = 0, rBusy = false;
function showStage() {
  RW.hidden = true; RW.classList.remove("summary"); if (FD.hidden) document.documentElement.classList.remove("locked");
  if (famQueue.length && FD.hidden) celebrateSoon(150);
  $("#stage").hidden = false; renderPacks();
  try { boxbtn.focus({ preventScroll: true }); } catch (e) {}
}
function showReveal() {
  rIdx = 0; rBusy = false; SFX.deal();
  RW.classList.remove("summary"); RW.hidden = false; document.documentElement.classList.add("locked");
  $("#revealAll").hidden = S.opened <= 1;
  $("#nextPack").hidden = true; $("#doneBtn").hidden = true; $("#shareBest").hidden = true;
  $("#revealTitle").textContent = "Your pulls";
  $("#rTray").innerHTML = ""; $("#rJoin").hidden = true; $("#rJoin").innerHTML = "";
  RW.classList.remove("finale"); $("#reveal").className = "stack"; $(".rhead").classList.remove("banner"); $(".rhead").style.removeProperty("--g");
  $("#reveal").innerHTML = `<div class="rays" aria-hidden="true"></div>` + current.map((x, i) => {
    const p = byId[x.id];
    const badge = x.unlock ? `<span class="tag new up">Copy ${x.unlock.n} unlocked</span>` : x.dup ? `<span class="tag dup new">+${x.parts} parts</span>` : `<span class="tag new">New</span>`;
    const tilt = ((i % 2 ? 1 : -1) * (0.8 + Math.random() * 1.4)).toFixed(2);
    return `<div class="slot" data-i="${i}" style="--n:${i};--tilt:${tilt}deg"><div class="flip${p.t >= 2 ? " tease" : p.t === 1 ? " tease soft" : ""}" role="button" tabindex="-1" aria-label="Card ${i + 1} of ${current.length}, face down. Swipe or press Enter to flip." style="--g:var(--t${p.t})">` +
      `<div class="spin"><div class="face back"><span>Pedal Pull</span></div><div class="face front">${card(p, { force: true, foil: x.foil, badge })}</div></div></div></div>`;
  }).join("");
  setStack(); stats();
}
function slots() { return [...$("#reveal").querySelectorAll(".slot")]; }
function setStack() {
  slots().forEach((s, i) => {
    const k = i - rIdx;
    s.classList.toggle("gone", k < 0); s.classList.toggle("cur", k === 0); s.classList.toggle("under", k > 0);
    s.style.setProperty("--k", Math.max(0, Math.min(k, 4)));
    const f = s.querySelector(".flip"); f.tabIndex = k === 0 ? 0 : -1; s.setAttribute("aria-hidden", String(k !== 0));
  });
  const n = current.length, top = slots()[rIdx];
  RW.classList.toggle("finale", n > 1 && rIdx === n - 1);
  $("#rCount").textContent = rIdx < n ? `Card ${rIdx + 1} of ${n}` : `${n} of ${n}`;
  $("#rHint").textContent = rIdx === n - 1 ? "The best pull is always last. Swipe when you're ready." : rIdx === 0 ? "Swipe the card sideways to flip it" : "Swipe to flip. Then swipe again for the next one";
  $("#rLore").classList.remove("on"); $("#rRead").hidden = true;
  if (top) try { top.querySelector(".flip").focus({ preventScroll: true }); } catch (e) {}
}
function flipTop(dir = 0) {
  const slot = slots()[rIdx]; if (!slot || rBusy) return;
  if (slot.dataset.state === "done") { advance(); return; }
  if (slot.dataset.state) return;
  rBusy = true; slot.dataset.state = "going"; slot.classList.remove("dragging");
  const x = current[rIdx], p = byId[x.id], f = slot.querySelector(".flip");
  const wait = dir ? TIMING.swipeWait : TIMING.tapWait; // nothing hints at the rarity until the card is face up
  const last = rIdx === current.length - 1 && current.length > 1;
  const quick = p.t === 0 && !last; // commons turn and settle faster, so the slow build is kept for the rarer pulls
  slot.classList.toggle("quick", quick); slot.classList.toggle("slow", last);
  setTimeout(() => {
    if (dir) f.style.setProperty("--a", dir * 180); else f.style.removeProperty("--a");
    f.classList.add("flipped"); SFX.flip();
    setTimeout(() => {
      f.classList.add("glow"); SFX.tier(p.t);
      if (last) payoff(p); else { if (p.t >= 3) burst(`var(--t${p.t})`); if (p.t >= 2) buzz([20, 40, 20]); }
      slot.classList.add("done"); slot.dataset.state = "done"; rBusy = false;
      f.setAttribute("aria-label", `${p.n}, ${TIERS[p.t]}. Swipe it away for the next card.`);
      $("#rLore").textContent = p.lore; $("#rLore").classList.add("on");
      $("#rRead").hidden = false; $("#rRead").dataset.read = p.id;
      $("#rHint").textContent = rIdx === current.length - 1 ? "Swipe the card away to see all five" : "Swipe the card away for the next one";
    }, quick ? TIMING.faceUp.common : last ? TIMING.faceUp.best : TIMING.faceUp.normal);
  }, wait);
}
function thumb(i) {
  const x = current[i], p = byId[x.id];
  $("#rTray").insertAdjacentHTML("beforeend",
    `<button class="thumb${x.dup ? (x.unlock ? " isup" : "") : " isnew"}" data-i="${i}" data-read="${esc(p.id)}" style="--g:var(--t${p.t})" aria-label="${esc(p.n)}, ${esc(TIERS[p.t])}${x.dup ? "" : ", new"}">${art(p)}<span class="tn">${esc(p.n)}</span></button>`);
}
function advance() {
  thumb(rIdx); const home = flyHome(rIdx); SFX.next(); rIdx++; setStack();
  if (rIdx >= current.length) { setTimeout(finished, TIMING.toSummary + home); return; }
  if (rIdx === current.length - 1 && current.length > 1) {
    rBusy = true; setTimeout(() => { rBusy = false; }, RM.matches ? 0 : TIMING.best.lock);
    setTimeout(() => SFX.shimmer(), TIMING.best.shimmer);
  }
}
/* a face-up card follows your thumb and is thrown off the way you swipe it */
const TOSS = { dist: 0.3, speed: 0.55 };
// a thrown card: its speed stays between vmin and vmax px per ms, its flight lasts min to max ms, and it rises arc px on the way
const THROW = { vmin: 1.1, vmax: 2.2, min: 340, max: 560, arc: 30 };
function tossMove(dx, dy) {
  const s = drag.slot, rot = Math.max(-28, Math.min(28, dx / drag.w * 22 * drag.grip));
  drag.rot = rot;
  s.style.transform = `translate(${dx.toFixed(1)}px,${(dy * 0.55).toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
  // the card underneath comes forward as the top one leaves
  // only its position moves; it stays behind the top card the whole time
  const next = slots()[rIdx + 1], pr = Math.min(1, Math.hypot(dx, dy) / (drag.w * 1.1)), e = 1 - (1 - pr) * (1 - pr);
  if (next) { next.style.transition = "none"; next.classList.add("lifting"); next.style.setProperty("--lift", e.toFixed(3)); }
}
function tossEnd(dx, dy) {
  const s = drag.slot, next = slots()[rIdx + 1], d = Math.hypot(dx, dy);
  const vx = drag.v, vy = drag.vy, sp = Math.hypot(vx, vy);
  const far = d > drag.w * TOSS.dist, flick = sp > TOSS.speed && (vx * dx + vy * dy) > 0 && d > 16;
  if (next) { next.style.transition = ""; next.classList.remove("lifting"); next.style.removeProperty("--lift"); }
  if (!far && !flick) {
    // not far enough: the card springs back onto the stack
    s.style.transition = "transform .5s var(--spring)"; s.style.transform = "";
    setTimeout(() => { s.style.transition = ""; }, TIMING.springBack);
    return;
  }
  // thrown: it keeps going the way you swiped, but never so fast that it just vanishes.
  // The speed is capped, the flight always lasts long enough to watch, and it spins and arcs a little on its way out
  let ux = dx, uy = dy * 0.55;
  if (flick && sp > 0) { ux = vx * 0.7 + dx / Math.max(d, 1) * 0.3; uy = (vy * 0.7 + dy / Math.max(d, 1) * 0.3) * 0.55; }
  // fly just far enough to clear the screen edge, so the whole flight is on screen and none of it is wasted out of sight
  const n = Math.hypot(ux, uy) || 1, nx = ux / n, ny = uy / n, r = s.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, cr = Math.hypot(r.width, r.height) / 2 + 12;
  const toX = nx > 0.01 ? (innerWidth + cr - cx) / nx : nx < -0.01 ? (cx + cr) / -nx : Infinity;
  const toY = ny > 0.01 ? (innerHeight + cr - cy) / ny : ny < -0.01 ? (cy + cr) / -ny : Infinity;
  const reach = Math.max(160, Math.min(toX, toY, Math.max(innerWidth, innerHeight) * 1.2));
  const x0 = dx, y0 = dy * 0.55, tx = x0 + nx * reach, ty = y0 + ny * reach;
  const turn = Math.sign(ux || 1) * (40 + Math.min(1, sp / THROW.vmax) * 50), spin = drag.rot + turn;
  const v = Math.min(THROW.vmax, Math.max(THROW.vmin, sp)); // px per ms, kept in a readable range
  const dur = Math.round(Math.max(THROW.min, Math.min(THROW.max, reach / (v / 1.5))));
  const from = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px) rotate(${drag.rot.toFixed(2)}deg)`;
  const mid = `translate(${(x0 + (tx - x0) * .42).toFixed(0)}px,${(y0 + (ty - y0) * .42 - THROW.arc).toFixed(0)}px) rotate(${(drag.rot + turn * .5).toFixed(1)}deg) scale(.96)`;
  const end = `translate(${tx.toFixed(0)}px,${ty.toFixed(0)}px) rotate(${spin.toFixed(1)}deg) scale(.88)`;
  s.classList.add("thrown");
  let fly = null;
  if (s.animate && !RM.matches) {
    // the whole out-and-back flight is one animation (see flyHome), so it never stops at the screen edge
    s.style.transition = "none"; s.style.transform = end; fly = true;
  } else {
    s.style.transition = `transform ${dur}ms cubic-bezier(.25,.6,.35,1)`; s.style.transform = end;
  }
  SFX.play("deal", { gain: 0.45, vary: 0.06 }); buzz(6);
  // remember where it left the screen, so its small copy can fly back from there into the row at the bottom
  lastThrow = fly && { s, from, mid, end, dur, bx: cx - x0, by: cy - y0, bw: s.offsetWidth };
  advance();
}
/* after a throw, the card comes back from wherever it left and shrinks into its place in the row at the bottom */
let lastThrow = null;
// the thrown card flies out, turns round just past the screen edge without stopping, and glides down into its spot in the row
const HOME = { out: [240, 360], back: 400 };
function flyHome(i) {
  const t = lastThrow; lastThrow = null;
  const th = $(`#rTray .thumb[data-i="${i}"]`);
  if (!t) return 0;
  const out = Math.max(HOME.out[0], Math.min(HOME.out[1], t.dur * 0.65)), total = out + HOME.back, at = out / total;
  let to = t.end;
  if (th) {
    th.classList.add("ghost", "homing");
    const r = th.getBoundingClientRect(), k = r.width / Math.max(t.bw, 1);
    to = `translate(${(r.left + r.width / 2 - t.bx).toFixed(0)}px,${(r.top + r.height / 2 - t.by).toFixed(0)}px) rotate(0deg) scale(${k.toFixed(3)})`;
  }
  const a = t.s.animate([
    { transform: t.from, easing: "cubic-bezier(.2,.65,.45,1)" },
    { transform: t.mid, offset: at * .42, easing: "cubic-bezier(.3,.5,.6,1)" },
    { transform: t.end, offset: at, easing: "cubic-bezier(.45,0,.25,1)" },
    { transform: to }
  ], { duration: total, easing: "linear" });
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
/* the best pull lands bigger: the title names its tier, epic and legendary get light rays, a flash and a burst */
/* Opening a pedal (2026-12-15): the sheet starts shrunk so its card sits exactly over the tapped card,
   then grows into place in one move, so the small card seems to become the page */
function growEntry(fromEl) {
  const c = dlg.querySelector(".ehead .card"), a = fromEl.getBoundingClientRect(), d = dlg.getBoundingClientRect();
  const b = c && c.getBoundingClientRect(); if (!b || !b.width || !a.width || !d.width) return;
  const s = a.width / b.width, tx = a.left - d.left - s * (b.left - d.left), ty = a.top - d.top - s * (b.top - d.top);
  dlg.animate([
    { transformOrigin: "0 0", transform: `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`, opacity: 0 },
    { opacity: 1, offset: 0.22 },
    { transformOrigin: "0 0", transform: "none", opacity: 1 }
  ], { duration: 480, easing: "cubic-bezier(.2,.85,.25,1)" });
}
function payoff(p) {
  const st = $("#reveal"), head = $(".rhead");
  head.style.setProperty("--g", `var(--t${p.t})`); head.classList.add("banner");
  $("#revealTitle").textContent = TIERS[p.t] + (p.t >= 3 ? "!" : "");
  if (p.t < 3) { buzz([20, 40, 20]); return; }
  st.style.setProperty("--g", `var(--t${p.t})`); st.classList.add("payoff", "t" + p.t);
  const fl = document.createElement("div"); fl.className = "flash"; fl.style.setProperty("--g", `var(--t${p.t})`);
  RW.appendChild(fl); setTimeout(() => fl.remove(), TIMING.best.flash);
  burst(`var(--t${p.t})`);
  if (p.t >= 4) { setTimeout(() => burst("var(--gold)"), TIMING.best.goldBurst); buzz([30, 60, 30, 60, 90]); } else buzz([25, 50, 40]);
}
function finished() {
  const best = byId[current[current.length - 1].id];
  // note where each small card sits before the layout changes, so they can glide to their new places (no jumps or re-wrapping mid-move)
  const thumbs = [...document.querySelectorAll("#rTray .thumb")], from = thumbs.map(t => t.getBoundingClientRect());
  RW.classList.add("summary"); SFX.fan();
  $("#revealTitle").textContent = `Best pull: ${TIERS[best.t]}`;
  $("#rCount").textContent = "Tap a pedal to read its story";
  $("#revealAll").hidden = true;
  $("#nextPack").hidden = S.packs < 1; $("#doneBtn").hidden = false; $("#shareBest").hidden = false;
  RW.classList.remove("finale");
  try { ($("#nextPack").hidden ? $("#doneBtn") : $("#nextPack")).focus({ preventScroll: true }); } catch (e) {}
  joinCollection();
  RW.scrollTop = 0;
  // the family moment comes once the new pedals have flown into the collection bar
  if (famQueue.length) celebrateSoon(RM.matches ? 500 : 650 + current.filter(x => !x.dup).length * 240 + 650);
  if (!RM.matches && Element.prototype.animate) settleSummary(thumbs, from);
}
/* each card moves from where it was to where it now sits in one eased glide, and the title, bar and buttons fade in around them */
function settleSummary(thumbs, from) {
  const ease = "cubic-bezier(.2,.8,.2,1)";
  thumbs.forEach((t, k) => {
    const a = from[k], b = t.getBoundingClientRect(); if (!a || !b.width) return;
    const dx = a.left - b.left, dy = a.top - b.top, sc = a.width / b.width;
    t.animate([{ transformOrigin: "0 0", transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(3)})` },
               { transformOrigin: "0 0", transform: "none" }],
              { duration: TIMING.summary.glide, delay: k * TIMING.summary.stagger, easing: ease, fill: "backwards" });
  });
  [$(".rhead"), $("#rJoin"), $(".ractions")].forEach(el => el && !el.hidden && el.animate(
    [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
    { duration: TIMING.summary.fade, delay: TIMING.summary.fadeDelay, easing: ease, fill: "backwards" }));
}
/* new pulls fly from the summary into the collection bar, which fills one pedal at a time */
function joinCollection() {
  const box = $("#rJoin"), tot = P.pedals.length, b = before || { own: Object.keys(S.owned).length, fam: {} };
  const fresh = current.map((x, i) => ({ ...x, i })).filter(x => !x.dup), parts = current.filter(x => x.dup).reduce((a, x) => a + x.parts, 0);
  const ups = current.filter(x => x.unlock);
  const famIds = [...new Set(fresh.map(x => byId[x.id].f))];
  const famCount = Object.fromEntries(famIds.map(id => [id, b.fam[id] ?? 0]));
  let n = b.own;
  box.innerHTML = `<div class="jtop"><b>${fresh.length ? `${fresh.length} new pedal${fresh.length === 1 ? "" : "s"} for your collection` : "Nothing new this time"}</b><span class="jn"><span id="jNum">${n}</span> of ${tot}</span></div>` +
    `<div class="progress jbar"><i id="jFill" style="width:${n / tot * 100}%"></i></div>` +
    (famIds.length ? `<div class="jfams">${famIds.map(id => { const f = famById[id], all = P.pedals.filter(p => p.f === id).length;
      return `<span class="jfam" data-f="${id}"><b>${esc(f.n)}</b> <span class="jfn">${famCount[id]}</span> of ${all}</span>`; }).join("")}</div>` : "") +
    (parts ? `<p class="jparts">Duplicates gave you ${parts} parts${ups.length ? `, and ${ups.length === 1 ? `your ${esc(byId[ups[0].id].n)} unlocked its ${esc(ups[0].unlock.t.toLowerCase())}` : `${ups.length} pedals unlocked more of their story`}` : ""}</p>` : "") +
    (wishFound ? `<p class="jparts">Your wishlist pedal turned up: ${esc(byId[wishFound].n)}.</p>` : "");
  wishFound = "";
  box.hidden = false;
  const bump = x => {
    n++; $("#jNum").textContent = n; $("#jFill").style.width = (n / tot * 100) + "%";
    const fid = byId[x.id].f, chip = box.querySelector(`.jfam[data-f="${fid}"]`);
    famCount[fid]++; if (chip) { chip.querySelector(".jfn").textContent = famCount[fid]; chip.classList.remove("tick"); void chip.offsetWidth; chip.classList.add("tick"); }
    const num = $("#jNum").parentElement; num.classList.remove("tick"); void num.offsetWidth; num.classList.add("tick");
    SFX.play("tick", { gain: 0.4, vary: 0.03 }); buzz(5);
  };
  const markFiled = x => { const th = $(`#rTray .thumb[data-i="${x.i}"]`); if (th) { th.classList.add("filed"); th.setAttribute("aria-label", th.getAttribute("aria-label").replace(/, new$/, ", added to your collection")); } };
  if (RM.matches || !fresh.length || !Element.prototype.animate) { fresh.forEach(x => { bump(x); markFiled(x); }); return; }
  fresh.forEach((x, k) => setTimeout(() => {
    if (RW.hidden || !RW.classList.contains("summary")) return;
    const th = $(`#rTray .thumb[data-i="${x.i}"]`), fill = $("#jFill");
    if (!th || !fill) { bump(x); markFiled(x); return; }
    // 2026-12-14: the card stays (it's what you tap to read), so only its "New" tag travels: it lifts off the
    // card's corner, shrinks into a dot and lands at the end of the bar, and the card's corner turns to "Added".
    const a = th.getBoundingClientRect(), f = fill.getBoundingClientRect();
    const tok = document.createElement("span"); tok.className = "jtoken"; tok.textContent = "New";
    tok.style.setProperty("--g", `var(--t${byId[x.id].t})`);
    const sx = a.right - 8, sy = a.top + 2;
    Object.assign(tok.style, { left: sx + "px", top: sy + "px" });
    document.body.appendChild(tok);
    th.classList.add("filing");
    th.animate([{ transform: "none" }, { transform: "scale(.95)", offset: .3 }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,1.4,.5,1)" });
    const dx = Math.min(f.right, f.left + f.width) - sx, dy = (f.top + f.height / 2) - sy;
    tok.animate([
      { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${(dx * .3).toFixed(1)}px),calc(-50% + ${(Math.min(dy * .25, 0) - 46).toFixed(1)}px)) scale(1.15)`, opacity: 1, offset: .32 },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${dy.toFixed(1)}px)) scale(.3)`, opacity: 1, offset: .92 },
      { transform: `translate(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${dy.toFixed(1)}px)) scale(.2)`, opacity: 0 }
    ], { duration: 640, easing: "cubic-bezier(.55,0,.35,1)" }).onfinish = () => {
      tok.remove(); th.classList.remove("filing"); markFiled(x); bump(x);
    };
  }, 650 + k * 240));
}
/* swipe to flip: the card turns with your thumb and only flips once it passes the halfway point */
const drag = { on: false };
$("#reveal").addEventListener("pointerdown", e => {
  const slot = e.target.closest(".slot.cur"); if (!slot || rBusy || e.button > 0) return;
  const st = slot.dataset.state; if (st && st !== "done") return;
  const f = slot.querySelector(".flip"), w = f.getBoundingClientRect().width;
  const r = slot.getBoundingClientRect();
  Object.assign(drag, { on: true, slot, f, w, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), v: 0, vy: 0, moved: false, past: false, ang: 0, rot: 0,
    id: e.pointerId, toss: st === "done", grip: e.clientY > r.top + r.height / 2 ? -1 : 1 });
  try { f.setPointerCapture(e.pointerId); } catch (err) {}
});
$("#reveal").addEventListener("pointermove", e => {
  if (!drag.on || e.pointerId !== drag.id) return;
  const now = performance.now(), dt = Math.max(1, now - drag.t), dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  // smoothed speed, so a flick at the end of the swipe counts
  drag.v = drag.v * 0.4 + (e.clientX - drag.x) / dt * 0.6; drag.vy = drag.vy * 0.4 + (e.clientY - drag.y) / dt * 0.6;
  drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  if (drag.toss) {
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.slot.classList.add("dragging"); drag.slot.style.transition = "none"; }
    tossMove(dx, dy); return;
  }
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) { drag.moved = true; drag.slot.classList.add("dragging"); }
  const ang = Math.max(-180, Math.min(180, dx / (drag.w * 0.9) * 180));
  drag.ang = ang;
  drag.f.style.setProperty("--a", ang.toFixed(1));
  const past = Math.abs(ang) > 90;
  if (past !== drag.past) { drag.past = past; drag.f.classList.toggle("past", past); if (past) { SFX.click(); buzz(8); } }
});
function endDrag(e) {
  if (!drag.on || (e && e.pointerId !== drag.id)) return;
  drag.on = false;
  const { f, slot } = drag;
  if (drag.toss) {
    drag.tapped = performance.now(); slot.classList.remove("dragging");
    if (!drag.moved) { wiggle(slot); return; }
    // a pause before letting go means no flick
    if (performance.now() - drag.t > 90) { drag.v = 0; drag.vy = 0; }
    tossEnd(drag.x - drag.x0, drag.y - drag.y0); return;
  }
  if (!drag.moved) { nudge(slot); drag.tapped = performance.now(); return; }
  drag.tapped = performance.now();
  const ang = drag.ang || 0, fling = Math.abs(drag.v) > 0.7 && Math.sign(drag.v) === Math.sign(ang) && Math.abs(ang) > 30;
  if (Math.abs(ang) > 90 || fling) { flipTop(Math.sign(ang) || 1); return; }
  slot.classList.remove("dragging"); f.classList.remove("past");
  f.style.setProperty("--a", 0);
}
$("#reveal").addEventListener("pointerup", endDrag);
$("#reveal").addEventListener("pointercancel", endDrag);
// a tap on a face-up card only shows that it wants a swipe
function wiggle(slot) {
  $("#rHint").textContent = rIdx === current.length - 1 ? "Swipe the card away to see all five" : "Swipe the card away for the next one";
  if (RM.matches || !slot.animate) return;
  slot.animate([{ transform: "none" }, { transform: "translateX(14px) rotate(2deg)" }, { transform: "translateX(-8px) rotate(-1deg)" }, { transform: "none" }], { duration: 420, easing: "ease-out" });
}
function nudge(slot) {
  const f = slot.querySelector(".flip"); if (slot.dataset.state) return;
  f.style.setProperty("--a", -32);
  setTimeout(() => { if (!slot.dataset.state) f.style.setProperty("--a", 0); }, 260);
  $("#rHint").textContent = "Swipe the card sideways to flip it";
}
$("#reveal").addEventListener("click", e => {
  const slot = e.target.closest(".slot.cur"); if (!slot) return;
  if (e.detail === 0) { flipTop(); return; }            // Enter or Space from the keyboard
});
$("#reveal").addEventListener("keydown", e => {   // the card is a div acting as a button, so Enter and Space flip it here
  if ((e.key === "Enter" || e.key === " ") && e.target.closest(".slot.cur .flip")) { e.preventDefault(); flipTop(); }
});
$("#rRead").addEventListener("click", () => openEntry($("#rRead").dataset.read));
$("#rTray").addEventListener("click", e => { const r = e.target.closest("[data-read]"); if (r && RW.classList.contains("summary")) openEntry(r.dataset.read, r); });
$("#revealAll").addEventListener("click", () => {
  if (rBusy) return;
  $("#revealAll").hidden = true;
  const left = current.length - rIdx;
  for (let k = 0; k < left; k++) setTimeout(() => { const s = slots()[rIdx]; if (s) { s.querySelector(".flip").classList.add("flipped"); } thumb(rIdx); SFX.flip(); rIdx++; setStack(); }, k * TIMING.revealAll.step);
  setTimeout(() => { const p = byId[current[current.length - 1].id]; SFX.tier(p.t); if (p.t >= 3) burst(`var(--t${p.t})`); finished(); }, left * TIMING.revealAll.step + TIMING.revealAll.end);
});
document.addEventListener("keydown", e => {
  if (RW.hidden || $("#entry").open) return;
  if ((e.key === "ArrowRight" || e.key === " ") && !RW.classList.contains("summary") && document.activeElement?.closest?.(".slot.cur") == null) { e.preventDefault(); flipTop(); }
  if (e.key === "Escape" && RW.classList.contains("summary")) showStage();
});
$("#nextPack").addEventListener("click", () => { showStage(); setTimeout(tear, 60); });
$("#doneBtn").addEventListener("click", showStage);

function burst(color) {
  const b = document.createElement("div"); b.className = "burst"; b.style.setProperty("--g", color);
  b.innerHTML = Array.from({ length: 32 }, () => `<i style="--dx:${Math.round((Math.random() - .5) * 700)}px;--dy:${Math.round((Math.random() - .7) * 600)}px"></i>`).join("");
  document.body.appendChild(b); setTimeout(() => b.remove(), 1300);
}

/* Out of boxes (2026-12-14): the empty tin dims, the hint counts down to the next daily box,
   and the panel offers the challenges closest to earning a box now. */
const PACK_TEXT = $("#packText").textContent;
let wasEmpty = null;
function untilMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; }
function countdown(ms) {
  const mins = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(mins / 60), m = mins % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
}
function nearChallenges() {
  return CHALLENGES.filter(c => !S.claimed[c.id])
    .map(c => ({ c, v: Math.min(c.cur(), c.goal) }))
    .sort((a, b) => (b.v >= b.c.goal) - (a.v >= a.c.goal) || b.v / b.c.goal - a.v / a.c.goal || b.c.r - a.c.r)
    .slice(0, 3);
}
/* daily boxes: one a day, and missed days wait for you, up to DAILY_BANK. Claimed days add up and never reset. */
function dailyWaiting() {
  if (!S.lastDaily) return 1;
  const days = Math.round((parseYmd(today()) - parseYmd(S.lastDaily)) / 864e5);
  return Math.max(0, Math.min(DAILY_BANK, days));
}
const toBonus = () => BONUS_EVERY - (S.streak % BONUS_EVERY);
function renderPacks() {
  const empty = S.packs < 1, t = today(), waiting = dailyWaiting(), ready = waiting > 0;
  $("#packCount").textContent = S.packs;
  $("#openBtn").disabled = empty; boxbtn.disabled = empty || tearing;
  $("#openBtn").textContent = empty ? "No boxes left" : "Open a box";
  if (!tearing) {
    boxbtn.classList.toggle("empty", empty);
    if (wasEmpty === true && !empty && !RM.matches) { boxbtn.classList.remove("refill"); void boxbtn.offsetWidth; boxbtn.classList.add("refill"); setTimeout(() => boxbtn.classList.remove("refill"), 900); }
    wasEmpty = empty;
  }
  $("#packHint").innerHTML = !empty ? "Push the lid up with your thumb, or tap the tin"
    : ready ? "Your daily box is waiting below"
    : `Next box in <b class="cd">${countdown(untilMidnight())}</b>`;
  $("#packTitle").textContent = empty ? (ready ? "Claim today's box" : "Out of boxes for today") : S.opened ? "Open a box" : "Your first box is waiting";
  $("#packText").textContent = empty
    ? (ready ? "Your tin is empty, but today's free box hasn't been claimed yet." : "A new box arrives at midnight. You can also earn one now by finishing a challenge.")
    : PACK_TEXT;
  const streak = `Daily boxes claimed: ${S.streak}. ${toBonus() === 1 ? "The next one brings a bonus box." : `${toBonus()} more until a bonus box.`}`;
  let h;
  if (ready) h = `<b>${waiting > 1 ? `${waiting} daily boxes are waiting for you.` : "Your daily box is ready."}</b><p class="small muted" style="margin:4px 0 10px">${waiting > 1 ? "Missed days are saved, up to two boxes. " : "Miss a day and its box waits for you, up to two. "}Every third daily box comes with a bonus box.</p><button class="btn${empty ? " glow" : ""}" id="claimDaily">${waiting > 1 ? `Claim ${waiting} daily boxes` : "Claim daily box"}</button>`;
  else if (!empty) h = `<b>Daily box claimed.</b><p class="small muted" style="margin:4px 0 0">The next one is ready tomorrow. ${streak}</p>`;
  else {
    const left = untilMidnight(), day = 864e5, near = nearChallenges();
    const next = toBonus() === 1 ? " Tomorrow's box brings a bonus box, so you'll get two." : "";
    h = `<div class="nextbox"><span class="eyebrow">Next daily box</span><b class="cd big">${countdown(left)}</b>` +
      `<div class="progress"><i style="width:${((1 - left / day) * 100).toFixed(1)}%"></i></div>` +
      `<p class="small muted" style="margin:8px 0 0">${streak}${next}</p></div>`;
    h += near.length
      ? `<div class="earn"><span class="eyebrow">Earn a box now</span>` + near.map(({ c, v }) => {
          const done = v >= c.goal;
          return `<div class="erow${done ? " ready" : ""}"><div class="etext"><b>${c.n}</b><span class="small muted">${done ? "Done" : `${v} of ${c.goal}`} · ${c.r} box${c.r > 1 ? "es" : ""}</span>` +
            `<div class="progress"><i style="width:${v / c.goal * 100}%"></i></div></div>` +
            (done ? `<button class="btn small" data-earn="${c.id}">Claim</button>` : `<a class="btn ghost small" href="#challenges">Go</a>`) + `</div>`;
        }).join("") + `</div>`
      : `<p class="small muted" style="margin:14px 0 0">You've finished every challenge, so tomorrow's box is the next one.</p>`;
  }
  $("#daily").innerHTML = h;
  $("#daily").classList.toggle("out", empty && !ready);
  renderGoals(); renderSeason();
}
/* the three things that always move forward: the legendary guarantee, the wishlist and today's quiz */
function renderGoals() {
  const dry = Math.min(S.dry || 0, PITY), left = PITY + 1 - dry;
  let h = `<div class="goal"><div class="etext"><span class="eyebrow">Legendary guarantee</span>` +
    `<b>${left <= 1 ? "Your next box holds a legendary." : `A legendary within ${left} boxes.`}</b>` +
    `<span class="small muted">${dry ? `${dry} box${dry === 1 ? "" : "es"} since your last legendary.` : "The count starts again after each legendary."}</span>` +
    `<div class="progress pity"><i style="width:${(dry / PITY * 100).toFixed(1)}%"></i></div></div></div>`;
  const w = S.wish && byId[S.wish] && !S.owned[S.wish] ? byId[S.wish] : null;
  if (w) {
    const cost = CRAFT_COST[w.t], have = Math.min(S.parts, cost);
    h += `<div class="goal wish"><button class="wthumb" data-wish="${w.id}" style="--g:var(--t${w.t})" aria-label="Open the ${esc(w.n)} page">${art(w, true)}</button>` +
      `<div class="etext"><span class="eyebrow">Wishlist</span><b>${esc(w.n)}</b><span class="small muted">${S.parts >= cost ? `You have the ${cost} parts to make it.` : `${have} of ${cost} parts saved.`}</span>` +
      `<div class="progress${S.parts >= cost ? " full" : ""}"><i style="width:${(have / cost * 100).toFixed(1)}%"></i></div></div>` +
      `<button class="btn small${S.parts >= cost ? "" : " ghost"}" data-wish="${w.id}">${S.parts >= cost ? "Make it" : "View"}</button></div>`;
  } else {
    h += `<div class="goal"><div class="etext"><span class="eyebrow">Wishlist</span><span class="small muted">Pin a missing pedal from its page, and your parts will count toward it here.</span></div><a class="btn ghost small" href="#collection" data-miss="1">Pick one</a></div>`;
  }
  const dq = dailyQuiz(), qdone = dq.n >= QUIZ_DAILY;
  h += `<div class="goal"><div class="etext"><span class="eyebrow">Daily lineage quiz</span><b>${qdone ? `Done for today: ${dq.ok} of ${QUIZ_DAILY} right.` : `${QUIZ_DAILY - dq.n} question${QUIZ_DAILY - dq.n === 1 ? "" : "s"} left today`}</b>` +
    `<span class="small muted">${qdone ? "Three new questions arrive at midnight." : `${QUIZ_PARTS} parts for each right answer.`}</span></div>` +
    (qdone ? "" : `<a class="btn ghost small" href="#challenges" data-quiz="1">Play</a>`) + `</div>`;
  const ds = dayChal(), dc = rotById[ds.id], dv = rotVal(ds, dc), ws = weekChal();
  const wn = ws.ids.filter(id => rotVal(ws, rotById[id]) >= rotById[id].goal).length;
  h += `<div class="goal"><div class="etext"><span class="eyebrow">Today's challenge</span><b>${ds.got ? "Done for today." : `${esc(dc.n)}: ${esc(dc.d.replace(/\.$/, ""))}`}</b>` +
    `<span class="small muted">${ds.got ? `${DAY_PARTS} parts claimed. ` : dv >= dc.goal ? `Done. ${DAY_PARTS} parts are ready to claim. ` : `${dv} of ${dc.goal} · ${DAY_PARTS} parts. `}This week: ${ws.got ? "box claimed" : `${wn} of ${ws.ids.length} for a box`}.</span></div>` +
    (ds.got && ws.got ? "" : `<a class="btn ${dayReady() || weekReady() ? "" : "ghost "}small" href="#challenges">${dayReady() || weekReady() ? "Claim" : "View"}</a>`) + `</div>`;
  h += `<button class="oddslink" id="oddsBtn" type="button">What's in a box: odds and guarantees</button>`;
  $("#goals").innerHTML = h;
}
$("#goals").addEventListener("click", e => {
  const w = e.target.closest("[data-wish]");
  if (w) { openEntry(w.dataset.wish, w.classList.contains("wthumb") ? w : null); return; }
  if (e.target.closest("[data-miss]")) { $("#fo").value = "miss"; return; }
  if (e.target.closest("[data-quiz]")) { setTimeout(() => $("#quiz")?.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth", block: "start" }), 80); return; }
  if (e.target.closest("#oddsBtn")) openOdds();
});

/* ---------- what's in a box: every figure comes from the constants above, so the page can't drift from the game ---------- */
const OD = $("#odds");
function openOdds() {
  const counts = TIERS.map((_, t) => P.pedals.filter(p => p.t === t).length);
  const pct = v => (Number.isInteger(v) ? v : v.toFixed(1)) + "%";
  const noLeg = Math.pow(1 - ODDS[4] / 100, 4) * (1 - GUARANTEE[4] / 100), perBox = Math.round(1 / (1 - noLeg));
  const rows = TIERS.map((t, i) => `<tr><th scope="row"><span style="color:var(--t${i})">${t}</span></th><td>${counts[i]}</td><td>${pct(ODDS[i])}</td><td>${pct(GUARANTEE[i])}</td><td>${DUP_PARTS[i]}</td><td>${CRAFT_COST[i].toLocaleString()}</td></tr>`).join("");
  OD.innerHTML = `<div class="entry"><div class="ebar"><span class="ebt" aria-hidden="true">What's in a box</span><button class="ex" id="closeOdds" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>` +
    `<div class="ebody odds"><div><p class="eyebrow" style="margin:0 0 4px">Odds and guarantees</p><h2 id="oTitle" style="margin:0 0 8px">What's in a box</h2>` +
    `<p style="margin:0">Every box holds five cards. Cards 1 to 4 roll on the main odds, and card 5 is always rare or better. Within a rarity, every pedal in the tin you picked is equally likely, apart from the card 5 rule below.</p></div>` +
    `<div class="otable" role="region" aria-label="Odds table" tabindex="0"><table><thead><tr><th scope="col">Rarity</th><th scope="col">Pedals</th><th scope="col">Cards 1 to 4</th><th scope="col">Card 5</th><th scope="col">Parts per duplicate</th><th scope="col">Parts to make</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<div><h3>Card 5 looks for what you're missing</h3><p style="margin:0">Half the time, card 5 picks from the pedals of its rarity that you don't own yet. The other half it picks from all of them. Cards 1 to 4 are always fully random. Once you own every pedal of a rarity, a foil card 5 looks among the ones you don't have in foil yet, the same half of the time.</p></div>` +
    `<div><h3>Choose your season</h3><p style="margin:0">The switch under the tin picks which pedals can come out: all seasons, or only one season: ${Object.keys(seasonCounts).map(n => `Season ${n} (${seasonCounts[n]} pedals: ${famList(+n)})`).join(", ")}. The odds for each rarity stay the same whichever you pick, and the legendary guarantee carries across all of them. You're opening ${S.season ? "Season " + S.season : "all seasons"} right now.</p></div>` +
    `<div><h3>Legendary guarantee</h3><p style="margin:0">About 1 box in ${perBox} holds a legendary. If ${PITY} boxes in a row hold none, card 5 of the next box is legendary, so you never open more than ${PITY + 1} boxes without one. You're at ${Math.min(S.dry || 0, PITY)} of ${PITY}.</p></div>` +
    `<div><h3>Foil</h3><p style="margin:0">Each card has a 1 in ${Math.round(1 / FOIL_CHANCE)} chance of being foil. Foil only changes the look, but every family has a foil set to finish as well. A pedal you own can be made foil for half its making cost (${FOIL_MAKE.map((c, i) => `${c.toLocaleString()} for ${TIERS[i].toLowerCase()}`).join(", ")}), and each finished foil family adds ${FOIL_BONUS} boxes. You have ${allFoils()} of ${P.pedals.length} in foil.</p></div>` +
    `<div><h3>Extra copies</h3><p style="margin:0">A duplicate pays the parts in the table, or double that if it's foil, and counts toward its pedal's unlocks: copy 2 opens its collector's file, copy 3 its lineage trail, and copy 5 a road-worn version of its card art. Epic and legendary pedals also get notes on how they sound and where you've heard them.</p></div>` +
    `<div><h3>Free boxes</h3><ul><li>One daily box. If you miss days, up to ${DAILY_BANK} wait for you.</li><li>Every ${ordinal(BONUS_EVERY)} daily box you claim brings a bonus box. Missing a day never resets the count.</li><li>2 to 4 boxes for each family you finish, more for bigger families (${P.families.map(f => `${esc(f.n)} ${famBonus(f.id)}`).join(", ")}), ${FOIL_BONUS} more for each family you finish in foil, and more for challenges.</li><li>One small challenge a day, worth ${DAY_PARTS} parts, and three a week that together earn ${WEEK_BOXES} box.</li><li>${QUIZ_DAILY} lineage questions a day, worth ${QUIZ_PARTS} parts for each right answer.</li></ul></div>` +
    `<p class="small muted" style="margin:0">Pedal Pull is free. Boxes can't be bought, and nothing here is ever for sale.</p></div></div>`;
  if (!OD.open) { try { OD.showModal(); } catch (e) { OD.setAttribute("open", ""); } }
  OD.scrollTop = 0;
  const en = OD.querySelector(".entry"); if (en) { en.tabIndex = -1; try { en.focus({ preventScroll: true }); } catch (e) {} }
}
OD.addEventListener("click", e => { if (e.target === OD || e.target.closest("#closeOdds")) OD.close(); });
OD.addEventListener("scroll", () => { const en = OD.querySelector(".entry"); if (en) en.classList.toggle("scrolled", OD.scrollTop > 4); }, { passive: true });
function tickCountdown() {
  if (S.packs >= 1 || $("#v-packs").hidden || !$("#revealWrap").hidden) return;
  if (S.lastDaily && S.lastDaily !== today()) { renderPacks(); return; }
  const s = countdown(untilMidnight());
  document.querySelectorAll("#v-packs .cd").forEach(e => { if (e.textContent !== s) e.textContent = s; });
}
setInterval(tickCountdown, 15000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tickCountdown(); });
$("#daily").addEventListener("click", e => {
  const eb = e.target.closest("[data-earn]");
  if (eb) { claimChallenge(eb.dataset.earn); renderPacks(); return; }
  if (!e.target.closest("#claimDaily")) return;
  const n = dailyWaiting(); if (!n) return;
  let bonus = 0;
  for (let i = 0; i < n; i++) { S.streak++; S.packs++; if (S.streak % BONUS_EVERY === 0) { S.packs++; bonus++; } }
  S.lastDaily = today();
  const msg = (n > 1 ? `${n} daily boxes added` : "Daily box added") + (bonus ? `, plus a bonus box for your ${ordinal(S.streak - (S.streak % BONUS_EVERY))} daily box.` : ".");
  save(); SFX.click(); toast(msg); renderPacks();
});

/* ---------- collection ---------- */
$("#ff").innerHTML = `<option value="">All families</option>` + P.families.map(f => `<option value="${f.id}">${esc(f.n)}</option>`).join("");
$("#ft").innerHTML = `<option value="">All tiers</option>` + TIERS.map((t, i) => `<option value="${i}">${t}</option>`).join("");
const famOrder = Object.fromEntries(P.families.map((f, i) => [f.id, i]));
function renderCollection(cascade) {
  const q = $("#fq").value.trim().toLowerCase(), f = $("#ff").value, t = $("#ft").value, o = $("#fo").value, s = $("#fs").value;
  let list = P.pedals.filter(p => (!f || p.f === f) && (t === "" || p.t === +t) && (o === "all" || (o === "foil" ? !!S.owned[p.id]?.foil : o === "nofoil" ? !!S.owned[p.id] && !S.owned[p.id].foil : (o === "own") === !!S.owned[p.id])) && (!q || (p.n + " " + p.m).toLowerCase().includes(q)));
  const yr = p => p.y || 9999;
  const sorters = { fam: (a, b) => famOrder[a.f] - famOrder[b.f] || yr(a) - yr(b), year: (a, b) => yr(a) - yr(b), tier: (a, b) => b.t - a.t || yr(a) - yr(b), name: (a, b) => a.n.localeCompare(b.n) };
  list.sort(sorters[s]);
  const own = Object.keys(S.owned).length;
  const fo = allFoils();
  $("#colSum").textContent = `${own} of ${P.pedals.length} pedals collected${fo ? ` · ${fo} in foil` : ""}`;
  $("#colBar").style.width = (own / P.pedals.length * 100) + "%";
  renderShelf();
  const G = $("#grid"), casc = cascade === true && !RM.matches;
  G.classList.remove("cascade"); if (casc) void G.offsetWidth;
  G.innerHTML = list.length ? list.map((p, i) => { const nw = !!S.owned[p.id]?.nw;
    return `<button class="cardbtn" data-id="${p.id}" style="border:0;background:none;padding:0;--i:${Math.min(i, 24)}" aria-label="${esc(p.n)}${nw ? ", new" : ""}">${card(p, { count: true, dot: nw })}</button>`; }).join("")
    : `<p class="muted">No pedals match these filters.</p>`;
  if (casc && list.length) { G.classList.add("cascade"); SFX.fan(); clearTimeout(G._ct); G._ct = setTimeout(() => G.classList.remove("cascade"), 24 * 30 + 900); }
  navDot();
}
// filters re-deal the grid with a quick cascade of flips; typing in the search box stays still
for (const id of ["#ff", "#ft", "#fo", "#fs"]) $(id).addEventListener("input", () => renderCollection(true));
$("#fq").addEventListener("input", () => renderCollection());
/* showcase shelf (up to three favourite pulls) and a checklist of each family's set */
const SHOW_MAX = 3;
const shown = () => (Array.isArray(S.show) ? S.show : []).filter(id => byId[id] && S.owned[id]);
function renderShelf() {
  const list = shown();
  const askTilt = needsTiltAsk() ? `<button class="btn ghost small" id="tiltBtn">Turn on tilt shine</button>` : "";
  $("#shelf").innerHTML = `<div class="shelfhead"><h3>Showcase</h3><span class="muted small">${list.length} of ${SHOW_MAX}</span></div>` +
    (list.length ? `<div class="shelfrow">${list.map(id => `<button class="cardbtn" data-id="${id}" style="border:0;background:none;padding:0" aria-label="${esc(byId[id].n)}">${card(byId[id])}</button>`).join("")}</div>`
      : `<p class="muted small" style="margin:0">Open a pedal you own and tap Add to showcase to put it on this shelf.</p>`) +
    (askTilt ? `<div class="tiltask"><p class="muted small" style="margin:0">On iPhone, foil cards can catch the light as you tilt your phone.</p>${askTilt}</div>` : "");
  $("#sets").innerHTML = P.families.map(f => {
    const all = P.pedals.filter(p => p.f === f.id), got = all.filter(p => S.owned[p.id]).length, done = got === all.length, fl = famFoil(f.id), fdone = fl.got === fl.all;
    return `<button class="set${done ? " done" : ""}${fdone ? " fdone" : ""}" data-set="${f.id}" aria-pressed="${$("#ff").value === f.id}">` +
      `<span class="setnm">${esc(f.n)}</span><span class="setn">${got} of ${all.length}</span>` +
      (done ? `<span class="setf">${fdone ? "Foil set done" : `Foil ${fl.got} of ${fl.all}`}</span><b class="setfb" style="width:${fl.got / fl.all * 100}%"></b>` : "") +
      `<i style="width:${got / all.length * 100}%"></i></button>`;
  }).join("");
}
$("#shelf").addEventListener("click", e => {
  if (e.target.closest("#tiltBtn")) { askTiltPermission(); return; }
  const b = e.target.closest("[data-id]"); if (b) inspect(b.dataset.id, b.querySelector(".card"));
});
$("#sets").addEventListener("click", e => {
  const b = e.target.closest("[data-set]"); if (!b) return;
  const on = $("#ff").value === b.dataset.set;
  // 2026-12-14: a family opens on the pedals you own; with none owned yet it shows the whole set
  const got = P.pedals.some(p => p.f === b.dataset.set && S.owned[p.id]);
  $("#ff").value = on ? "" : b.dataset.set; $("#fo").value = on || !got ? "all" : "own";
  SFX.click(); renderCollection(true);
});
$("#grid").addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) inspect(b.dataset.id, b.querySelector(".card")); });
const IN = $("#inspect"), ISTAGE = $("#inspect .istage"), ICARD = $("#inspect .icard");
const insp = { id: null, from: null, raf: 0, rx: 0, ry: 0, vx: 0, vy: 0, tx: 0, ty: 0, drag: null, t0: 0 };
function inspect(id, fromEl) {
  const p = byId[id]; if (!p) return;
  if (!S.owned[id]) { openEntry(id); return; }
  markSeen(id); setOn(false);
  insp.id = id; insp.from = fromEl || null; insp.rx = insp.ry = insp.vx = insp.vy = insp.tx = insp.ty = 0; insp.t0 = performance.now();
  ICARD.innerHTML = card(p, { count: true }) + `<i class="iglare"></i><i class="iring" aria-hidden="true"></i>`;
  $("#iName").textContent = `${p.n} · ${TIERS[p.t]}`;
  $("#iHint").textContent = p.t >= 4 ? "Drag to turn it. Press and hold to switch it on" : "Drag the card to turn it in the light";
  // 2026-12-20: the card view no longer locks the page's scrolling (html.locked). On iPhone that lock laid the page out
  // differently under the view, so closing it showed a jumbled page and flew the card to the wrong place. The view stops scrolling itself.
  IN.hidden = false;
  SFX.play("takeout", { gain: 0.4 }); buzz(5);
  const r0 = fromEl && fromEl.getBoundingClientRect(), r1 = ISTAGE.getBoundingClientRect();
  if (r0 && r0.width && r1.width && !RM.matches && ISTAGE.animate) {
    const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2), dy = r0.top + r0.height / 2 - (r1.top + r1.height / 2), sc = r0.width / r1.width;
    fromEl.style.visibility = "hidden";
    ISTAGE.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sc})` }, { transform: "translate(0,-6px) scale(1.03)", offset: .7 }, { transform: "none" }],
      { duration: 560, easing: "cubic-bezier(.2,.9,.25,1)" });
  }
  if (!insp.raf) insp.raf = requestAnimationFrame(inspStep);
  try { $("#iClose").focus({ preventScroll: true }); } catch (e) {}
}
function inspStep(now) {
  insp.raf = 0; if (IN.hidden || IN.classList.contains("leaving")) return;
  if (!insp.drag) {
    // a slow sway when nobody touches it, so the light keeps moving over the card
    const t = now - insp.t0, k = Math.min(1, Math.max(0, (t - 700) / 900));
    insp.tx = RM.matches ? 0 : Math.sin(t / 1500) * 4 * k; insp.ty = RM.matches ? 0 : Math.sin(t / 1100) * 8 * k;
  }
  // a light spring: quick to follow, a small overshoot when let go
  insp.vx = (insp.vx + (insp.tx - insp.rx) * 0.14) * 0.74; insp.vy = (insp.vy + (insp.ty - insp.ry) * 0.14) * 0.74;
  insp.rx += insp.vx; insp.ry += insp.vy;
  ICARD.style.setProperty("--rx", insp.rx.toFixed(2) + "deg"); ICARD.style.setProperty("--ry", insp.ry.toFixed(2) + "deg");
  const gx = 50 + insp.ry * 2.2, gy = 50 - insp.rx * 2.4;
  ICARD.style.setProperty("--gx", gx.toFixed(1) + "%"); ICARD.style.setProperty("--gy", gy.toFixed(1) + "%");
  // the shine stays inside its band, so its edges never show however far the card turns
  const f = ICARD.querySelector(".foil"), c01 = v => Math.max(0, Math.min(100, v));
  if (f) { f.style.setProperty("--fx", c01(50 + insp.ry * 1.55).toFixed(1) + "%"); f.style.setProperty("--fy", c01(50 - insp.rx * 1.9).toFixed(1) + "%"); }
  insp.raf = requestAnimationFrame(inspStep);
}
/* a legendary can be switched on like a stompbox: hold still on it and the footswitch clicks, the LED lights and the art comes alive */
const HOLD_MS = 600;
function setOn(on) {
  insp.on = on; ICARD.classList.toggle("on", on); IN.classList.toggle("lit", on);
  const p = byId[insp.id];
  if (p && p.t >= 4) $("#iHint").textContent = on ? "It's on. Hold again to switch it off" : "Drag to turn it. Press and hold to switch it on";
}
function holdCancel() { clearTimeout(insp.hold); insp.hold = 0; ICARD.classList.remove("charging"); }
ISTAGE.addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  const r = ISTAGE.getBoundingClientRect();
  insp.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, rx0: insp.rx, ry0: insp.ry, w: r.width, h: r.height, moved: false };
  try { ISTAGE.setPointerCapture(e.pointerId); } catch (err) {}
  ICARD.classList.add("held");
  holdCancel();
  const p = byId[insp.id];
  if (p && p.t >= 4) {
    ICARD.classList.add("charging"); if (RM.matches) ICARD.classList.remove("charging");
    insp.hold = setTimeout(() => {
      insp.hold = 0; ICARD.classList.remove("charging");
      const on = !insp.on; setOn(on);
      SFX.play("shake", { gain: on ? 0.45 : 0.3 }); SFX.click();
      if (on) { SFX.play("legendary", { gain: 0.55, delay: 0.1 }); buzz([18, 40, 60]); if (!RM.matches) burst("var(--gold)"); } else buzz(12);
    }, HOLD_MS);
  }
});
ISTAGE.addEventListener("pointermove", e => {
  const d = insp.drag; if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (Math.abs(dx) + Math.abs(dy) > 6) { d.moved = true; if (insp.hold) holdCancel(); }
  const cl = (v, m) => Math.max(-m, Math.min(m, v));
  insp.ty = cl(d.ry0 + dx / d.w * 70, 32); insp.tx = cl(d.rx0 - dy / d.h * 60, 26);
});
function inspRelease(e) {
  const d = insp.drag; if (!d || (e && e.pointerId !== d.id)) return;
  insp.drag = null; insp.tx = 0; insp.ty = 0; insp.t0 = performance.now() - 300; ICARD.classList.remove("held"); holdCancel();
}
ISTAGE.addEventListener("contextmenu", e => e.preventDefault());
ISTAGE.addEventListener("pointerup", inspRelease);
ISTAGE.addEventListener("pointercancel", inspRelease);
function closeInspect(toEntry) {
  if (IN.hidden || IN.classList.contains("leaving")) return;
  const from = insp.from, done = () => {
    IN.hidden = true; IN.classList.remove("leaving"); holdCancel(); setOn(false); if (from) from.style.visibility = "";
    if (toEntry) openEntry(insp.id);
  };
  if (toEntry || RM.matches || !from || !from.isConnected || !ISTAGE.animate) { done(); return; }
  // hold the grid card still where it rests, then measure where the big card lands
  const btn = from.closest(".cardbtn"); if (btn) btn.classList.add("homing");
  const r0 = from.getBoundingClientRect(), r1 = ISTAGE.getBoundingClientRect();
  const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2), dy = r0.top + r0.height / 2 - (r1.top + r1.height / 2), sc = r0.width / r1.width;
  // stop the sway: the card eases flat while it flies home
  IN.classList.add("leaving"); ICARD.style.setProperty("--rx", "0deg"); ICARD.style.setProperty("--ry", "0deg"); SFX.next();
  const dur = TIMING.inspectClose;
  // the grid card fades in underneath as the big card lands and fades out, so the two never swap with a jump
  from.style.visibility = "";
  const under = from.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: dur, easing: "linear", fill: "backwards" });
  ISTAGE.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .62 }, { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: 0 }],
    { duration: dur, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" })
    .onfinish = e => { done(); try { e.target.cancel(); under.cancel(); } catch (err) {} if (btn) requestAnimationFrame(() => btn.classList.remove("homing")); };
}
$("#iClose").addEventListener("click", () => closeInspect(false));
// the card view stops the page behind it from scrolling, without touching the page's own layout
IN.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
IN.addEventListener("wheel", e => e.preventDefault(), { passive: false });
$("#iRead").addEventListener("click", () => closeInspect(true));
IN.querySelector(".ibg").addEventListener("click", () => closeInspect(false));
document.addEventListener("keydown", e => { if (e.key === "Escape" && !IN.hidden && SH.hidden) closeInspect(false); });

/* ---------- share a pull: the card drawn as a picture you can send or save ---------- */
const SH = $("#share"), SHARE_TC = ["#a7abb1", "#57c26e", "#6aa0ff", "#c08cff", "#f0c14b"];
const sh = { file: null, text: "", url: "", canFiles: false };
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
function svgImage(str, w, h) {
  const s = str.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `);
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); });
}
function rrect(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function wrapText(x, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (x.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); let l = keep[maxLines - 1] + " " + lines.slice(maxLines).join(" ");
    while (x.measureText(l + "…").width > maxW && l.length > 1) l = l.slice(0, -1); keep[maxLines - 1] = l.trimEnd() + "…"; return keep; }
  return lines;
}
async function drawShare(p, best) {
  try { await document.fonts.ready; } catch (e) {}
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), tc = SHARE_TC[p.t], gold = "#f0c14b", foil = !!S.owned[p.id]?.foil, full = p.t >= 3;
  const disp = `"Archivo","Plus Jakarta Sans",system-ui,sans-serif`, mono = `"JetBrains Mono",ui-monospace,monospace`, sans = `"Plus Jakarta Sans",system-ui,sans-serif`;
  const spacing = v => { if ("letterSpacing" in x) x.letterSpacing = v; };
  x.fillStyle = "#141210"; x.fillRect(0, 0, W, H);
  let g = x.createRadialGradient(W / 2, H * .45, 40, W / 2, H * .45, W * .85); g.addColorStop(0, hexA(tc, .42)); g.addColorStop(1, hexA(tc, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (p.t >= 3) {
    x.save(); x.translate(W / 2, H * .47); x.fillStyle = "rgba(255,240,200,.05)";
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 1400, Math.sin(a) * 1400); x.lineTo(Math.cos(a + .045) * 1400, Math.sin(a + .045) * 1400); x.closePath(); x.fill(); }
    x.restore();
  }
  x.textAlign = "center"; x.fillStyle = tc; x.font = `700 30px ${mono}`; spacing("6px");
  x.fillText(best ? "MY BEST PULL" : "FROM MY COLLECTION", W / 2, 108); spacing("0px");
  const cw = 720, ch = 1008, cx = (W - cw) / 2, cy = 146, R = 44;
  x.save(); x.shadowColor = hexA(tc, .7); x.shadowBlur = 90; rrect(x, cx, cy, cw, ch, R); x.fillStyle = "#24211d"; x.fill(); x.restore();
  x.save(); rrect(x, cx, cy, cw, ch, R); x.clip();
  if (full) x.drawImage(await svgImage(scene(p), cw, ch), cx, cy, cw, ch);
  else {
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch); g.addColorStop(0, "#2c2924"); g.addColorStop(1, "#1f1c18"); x.fillStyle = g; x.fillRect(cx, cy, cw, ch);
    const ax = cx + 30, ay = cy + 150, aw = cw - 60, ah = ch - 150 - 116;
    rrect(x, ax, ay, aw, ah, 30); g = x.createRadialGradient(W / 2, ay + ah * .45, 10, W / 2, ay + ah * .45, aw * .7);
    g.addColorStop(0, hexA(tc, .3)); g.addColorStop(1, "rgba(255,255,255,.035)"); x.fillStyle = g; x.fill();
  }
  const ps = full ? cw * .84 : cw * .74, py = full ? cy + ch * .53 - ps / 2 + 20 : cy + 150 + (ch - 266) / 2 - ps / 2;
  x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 40; x.shadowOffsetY = 24;
  x.drawImage(await svgImage(art(p, false), 600, 600), W / 2 - ps / 2, py, ps, ps); x.restore();
  if (full) {
    g = x.createLinearGradient(0, cy, 0, cy + 240); g.addColorStop(0, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx, cy, cw, 240);
    g = x.createLinearGradient(0, cy + ch - 200, 0, cy + ch); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.66)"); x.fillStyle = g; x.fillRect(cx, cy + ch - 200, cw, 200);
  }
  if (foil) {
    x.save(); x.globalCompositeOperation = "screen";
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    [[0, "rgba(255,110,200,0)"], [.34, "rgba(255,110,200,.22)"], [.46, "rgba(255,255,255,.34)"], [.54, "rgba(110,215,255,.24)"], [.64, "rgba(255,235,120,.2)"], [.8, "rgba(255,235,120,0)"]].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(cx, cy, cw, ch); x.restore();
  }
  x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = full ? "#fff" : "#f2ede4"; x.font = `700 54px ${disp}`;
  if (full) { x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 8; }
  wrapText(x, p.n, cw - 90, 2).forEach((l, i) => x.fillText(l, cx + 44, cy + 84 + i * 60));
  x.shadowBlur = 0;
  x.textAlign = "right"; x.font = `600 24px ${mono}`; x.fillStyle = full ? "rgba(255,255,255,.8)" : "#b1a99c";
  x.fillText(setNo(p), cx + cw - 44, full ? cy + ch - 122 : cy + 188);
  const tier = TIERS[p.t].toUpperCase(); x.font = `700 24px ${mono}`; spacing("2px");
  const tw = x.measureText(tier).width + 36, ty = cy + ch - 92;
  rrect(x, cx + 40, ty, tw, 46, 23); x.fillStyle = p.t >= 4 ? gold : hexA(tc, .2); x.fill();
  x.fillStyle = p.t >= 4 ? "#1c1916" : tc; x.textAlign = "left"; x.fillText(tier, cx + 58, ty + 32); spacing("0px");
  x.textAlign = "right"; x.font = `600 28px ${sans}`; x.fillStyle = full ? "rgba(255,255,255,.88)" : "#b1a99c";
  x.fillText([p.c, p.yr].filter(Boolean).join(" · "), cx + cw - 44, ty + 33);
  if (foil) { x.font = `700 22px ${mono}`; spacing("3px"); const fw = x.measureText("FOIL").width + 30;
    const fx = cx + 40 + tw + 14; rrect(x, fx, ty + 4, fw, 38, 19);
    g = x.createLinearGradient(fx, 0, fx + fw, 0); g.addColorStop(0, "#ffb3e6"); g.addColorStop(.5, "#b3ecff"); g.addColorStop(1, "#fff2a8"); x.fillStyle = g; x.fill();
    x.fillStyle = "#17181a"; x.textAlign = "left"; x.fillText("FOIL", fx + 15, ty + 31); spacing("0px"); }
  x.restore();
  rrect(x, cx, cy, cw, ch, R); x.lineWidth = p.t >= 4 ? 6 : 4; x.strokeStyle = p.t >= 4 ? gold : hexA(tc, .75); x.stroke();
  if (p.t >= 4) { rrect(x, cx + 10, cy + 10, cw - 20, ch - 20, R - 10); x.lineWidth = 2; x.strokeStyle = hexA(gold, .4); x.stroke(); }
  x.textAlign = "center"; x.fillStyle = "#f2ede4"; x.font = `800 48px ${disp}`; x.fillText("Pedal Pull", W / 2, 1238);
  x.fillStyle = "#b1a99c"; x.font = `500 28px ${sans}`;
  x.fillText(`${seasonOf(p)} · ${Object.keys(S.owned).length} of ${P.pedals.length} collected`, W / 2, 1284);
  return cv;
}
async function openShare(id, best) {
  const p = byId[id]; if (!p || !S.owned[id]) return;
  const img = $("#shImg"); img.removeAttribute("src"); img.alt = `${p.n}, ${TIERS[p.t]}`;
  SH.hidden = false; SH.classList.add("making"); document.documentElement.classList.add("locked");
  $("#shHint").textContent = "Making your picture";
  try {
    const cv = await drawShare(p, best);
    const blob = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error("no image")), "image/png"));
    if (SH.hidden) return;
    sh.url = cv.toDataURL("image/png"); img.src = sh.url;
    sh.file = new File([blob], `pedal-pull-${p.id}.png`, { type: "image/png" });
    sh.text = `I pulled the ${p.n} (${TIERS[p.t]}${S.owned[id].foil ? ", foil" : ""}, ${setNo(p)}) in Pedal Pull ${seasonOf(p)}.`;
    try { sh.canFiles = !!(navigator.canShare && navigator.canShare({ files: [sh.file] })); } catch (e) { sh.canFiles = false; }
    $("#shGo").hidden = !navigator.share;
    $("#shSave").hidden = TOUCH;
    $("#shHint").textContent = TOUCH ? "Press and hold the picture to save it" : "You can also right-click the picture to copy it";
    SH.classList.remove("making"); SFX.shimmer(); buzz(8);
  } catch (e) {
    closeShare(); toast("The picture couldn't be made just now.");
  }
}
const TOUCH = matchMedia("(hover:none)").matches;
function closeShare() {
  if (SH.hidden) return;
  SH.hidden = true; sh.file = null; sh.url = "";
  if (RW.hidden && FD.hidden) document.documentElement.classList.remove("locked"); // the card view under it doesn't need the lock
}
$("#shGo").addEventListener("click", async () => {
  try { await navigator.share(sh.canFiles ? { files: [sh.file], text: sh.text } : { text: sh.text }); }
  catch (e) { if (e && e.name !== "AbortError") toast(TOUCH ? "Sharing isn't allowed in this view. Press and hold the picture to save it." : "Sharing isn't allowed in this view. Save the picture instead."); }
});
$("#shSave").addEventListener("click", () => {
  if (!sh.url) return;
  const a = document.createElement("a"); a.href = sh.url; a.download = sh.file ? sh.file.name : "pedal-pull.png";
  document.body.appendChild(a); a.click(); a.remove(); SFX.click();
});
$("#shCopy").addEventListener("click", () => {
  const ok = () => toast("Copied the text"), no = () => toast("Copying isn't allowed in this view.");
  try { navigator.clipboard.writeText(sh.text).then(ok, no); } catch (e) { no(); }
});
$("#shClose").addEventListener("click", closeShare);
SH.querySelector(".sbg").addEventListener("click", closeShare);
document.addEventListener("keydown", e => { if (e.key === "Escape" && !SH.hidden) { e.stopImmediatePropagation(); closeShare(); } }, true);
$("#shareBest").addEventListener("click", () => { const last = current[current.length - 1]; if (last) openShare(last.id, true); });
$("#iShare").addEventListener("click", () => { if (insp.id) openShare(insp.id, false); });

/* ---------- family trees ---------- */
let curFam = P.families[0].id;
function renderFamilies() {
  if (!$("#v-families").hidden) { bump("tree", 1, curFam); save(); }
  $("#fams").innerHTML = P.families.map(f => `<button data-f="${f.id}" aria-pressed="${f.id === curFam}"${S.foilDone?.[f.id] ? ` class="fdone" aria-label="${esc(f.n)}, foil set complete"` : ""}>${esc(f.n)}</button>`).join("");
  const f = famById[curFam], all = P.pedals.filter(p => p.f === f.id), have = all.filter(p => S.owned[p.id]).length, done = have === all.length, fl = famFoil(f.id);
  $("#famHead").innerHTML = `<div class="sechead" style="margin-top:8px"><div><h2>${esc(f.n)}</h2><p class="muted" style="margin:6px 0 0">${esc(f.place)}. ${esc(f.blurb)}</p></div><p><b>${have}</b> of ${all.length} found</p></div>` +
    `<div class="progress" style="margin-top:10px"><i style="width:${have / all.length * 100}%"></i></div>` +
    `<div class="foilrow${fl.got === fl.all ? " done" : ""}"><span><b>Foil set</b> ${fl.got === fl.all ? "complete" : `${fl.got} of ${fl.all}`}</span><span class="small muted">${fl.got === fl.all ? "Every pedal here is foil." : `Finish it in foil for ${FOIL_BONUS} more boxes.`}</span><div class="progress foilbar"><i style="width:${fl.got / fl.all * 100}%"></i></div></div>` +
    (done ? `<div class="story"><h3 style="margin-bottom:8px">The full story</h3><p style="margin:0">${esc(f.story)}</p></div>`
          : `<div class="story"><b>The family story unlocks when the tree is complete.</b> <span class="muted">Finishing it also adds ${famBonus(f.id)} boxes.</span></div>`);
  const node = id => {
    const p = byId[id], own = !!S.owned[id], ch = (kids[id] || []).slice().sort((a, b) => (byId[a].y || 9999) - (byId[b].y || 9999));
    const fo = own && S.owned[id].foil;
    return `<li><button class="node t${p.t}${own ? "" : " miss"}${fo ? " foiled" : ""}" data-id="${id}">${art(p, !own)}<span><b>${esc(p.n)}</b>${fo ? ` <span class="ftag">Foil</span>` : ""}<br><span class="rel">${esc(p.yr)}${p.r ? " · " + esc(p.r) : ""} · ${TIERS[p.t]}</span></span></button>` +
      (ch.length ? `<ul>${ch.map(node).join("")}</ul>` : "") + `</li>`;
  };
  $("#tree").innerHTML = node(f.root);
}
$("#fams").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) { curFam = b.dataset.f; renderFamilies(); } });
$("#tree").addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) openEntry(b.dataset.id); });

/* ---------- challenges ---------- */
const ownedList = () => P.pedals.filter(p => S.owned[p.id]);
const CHALLENGES = [
  { id: "open3", n: "First stomps", d: "Open 3 boxes.", goal: 3, cur: () => S.opened, r: 1 },
  { id: "fam4", n: "Four families", d: "Own a pedal from four different families.", goal: 4, cur: () => P.families.filter(f => P.pedals.some(p => p.f === f.id && S.owned[p.id])).length, r: 1 },
  { id: "vint", n: "Vintage hunter", d: "Own 3 pedals first made before 1980.", goal: 3, cur: () => ownedList().filter(p => p.y && p.y < 1980).length, r: 2 },
  { id: "read5", n: "Reader", d: "Read 5 pedal entries.", goal: 5, cur: () => Object.keys(S.read).length, r: 1 },
  { id: "quiz3", n: "Know your roots", d: "Answer 3 lineage questions correctly below.", goal: 3, cur: () => S.quiz, r: 2 }
];
/* the Play tab: one card for each game, with where you stand in it */
function renderPlay() {
  const el = $("#playHub"); if (!el) return;
  const gs = window.gigSummary && window.gigSummary(), bs = window.battleSummary && window.battleSummary();
  el.innerHTML =
    `<a class="gigcta" href="#battle"><span><span class="pk">Card battle</span><b>Battle of the Bands</b><small>Play your pedals against a band, best of three rounds.${bs ? ` Rank: ${esc(bs.rank)}.` : ""}</small></span><span class="btn small">${bs && bs.live ? "Resume" : "Play"}</span></a>` +
    `<a class="gigcta" href="#gigs"><span><span class="pk">Daily puzzle</span><b>Gig Night</b><small>Three bands tonight, each asking for a kind of sound.${gs ? ` ${gs.stars} of 9 stars so far.` : ""}</small></span><span class="btn small">Play</span></a>`;
}
function renderChallenges() {
  renderRot(); rotDot();
  $("#chals").innerHTML = CHALLENGES.map(c => {
    const v = Math.min(c.cur(), c.goal), got = S.claimed[c.id], ready = v >= c.goal && !got;
    return `<div class="chal"><h3>${c.n}</h3><p style="margin:0">${c.d}</p><div class="progress"><i style="width:${v / c.goal * 100}%"></i></div>` +
      `<div class="row" style="justify-content:space-between"><span class="small muted">${v} of ${c.goal} · reward ${c.r} box${c.r > 1 ? "es" : ""}</span>` +
      (got ? `<span class="tag dup">Claimed</span>` : `<button class="btn" data-claim="${c.id}" ${ready ? "" : "disabled"}>Claim</button>`) + `</div></div>`;
  }).join("");
  renderQuiz();
}
$("#chals").addEventListener("click", e => {
  const b = e.target.closest("[data-claim]"); if (!b) return;
  claimChallenge(b.dataset.claim); renderChallenges();
});
function claimChallenge(id) {
  const c = CHALLENGES.find(x => x.id === id);
  if (!c || S.claimed[c.id] || c.cur() < c.goal) return;
  S.claimed[c.id] = 1; S.packs += c.r; save(); SFX.tier(2); toast(`${c.r} box${c.r > 1 ? "es" : ""} added.`); rotDot();
}
/* ---------- today's and this week's challenges (2026-12-17) ----------
   One small challenge a day for parts, and three a week that together earn a box. Each takes a minute or two.
   They rotate by date, so everyone sees the same one on the same day and a reload never changes it.
   Counts start when the day or week starts (or when you first open the game that day or week). */
const ROT_DAY = [
  { id: "read2", n: "Two pages", d: "Read the pages of 2 pedals you own.", k: "read", goal: 2, ok: () => ownedList().length >= 2 },
  { id: "open1", n: "Lift the lid", d: "Open a box.", k: "open", goal: 1 },
  { id: "unc1", n: "Mid-shelf find", d: "Pull an uncommon card.", k: "unc", goal: 1 },
  { id: "quiz2", n: "Quick quiz", d: "Get 2 lineage questions right.", k: "quiz", goal: 2, ok: () => ownedList().length >= 1 },
  { id: "tree2", n: "Family history", d: "Look at 2 family trees.", k: "tree", goal: 2 },
  { id: "new1", n: "Something new", d: "Pull a pedal you don't have yet.", k: "newp", goal: 1, ok: () => ownedList().length < P.pedals.length }
];
const ROT_WEEK = [
  { id: "wopen3", n: "Open 3 boxes", k: "open", goal: 3 },
  { id: "wread5", n: "Read 5 pages of pedals you own", k: "read", goal: 5, ok: () => ownedList().length >= 5 },
  { id: "wnew3", n: "Pull 3 pedals you don't have yet", k: "newp", goal: 3, ok: () => P.pedals.length - ownedList().length >= 3 },
  { id: "wquiz5", n: "Get 5 lineage questions right", k: "quiz", goal: 5, ok: () => ownedList().length >= 1 },
  { id: "wbattle", n: "Play a Battle of the Bands match", k: "battle", goal: 1 },
  { id: "wtree4", n: "Look at 4 family trees", k: "tree", goal: 4 }
];
const rotById = Object.fromEntries([...ROT_DAY, ...ROT_WEEK].map(c => [c.id, c]));
const dayNum = d => Math.round((parseYmd(d) - new Date(2026, 0, 5)) / 864e5); // 5 Jan 2026 was a Monday
function weekStart() { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); }
function dayChal() {
  const t = today();
  if (!S.dc || S.dc.d !== t) {
    const pool = ROT_DAY.filter(c => !c.ok || c.ok()), n = dayNum(t) + (S.rotOff || 0);
    S.dc = { d: t, id: (pool[((n % pool.length) + pool.length) % pool.length] || ROT_DAY[1]).id, c: {}, seen: {}, got: 0 };
  }
  return S.dc;
}
function weekChal() {
  const w = weekStart();
  if (!S.wc || S.wc.w !== w) {
    const pool = ROT_WEEK.filter(c => !c.ok || c.ok()), n = Math.floor(dayNum(w) / 7) + (S.rotOff || 0), ids = [];
    for (let i = 0; ids.length < Math.min(3, pool.length); i++) ids.push(pool[(((n * 2 + i) % pool.length) + pool.length) % pool.length].id);
    S.wc = { w, ids: [...new Set(ids)], c: {}, seen: {}, got: 0 };
  }
  return S.wc;
}
/* count something toward today's and this week's challenges. A key counts each pedal page or family tree once. */
function bump(k, n = 1, key) {
  if (!n) return;
  for (const s of [dayChal(), weekChal()]) {
    if (key) { const seen = s.seen[k] = s.seen[k] || []; if (seen.includes(key)) continue; seen.push(key); }
    s.c[k] = (s.c[k] || 0) + n;
  }
  rotDot();
}
const rotVal = (s, c) => Math.min(s.c[c.k] || 0, c.goal);
const dayReady = () => { const s = dayChal(), c = rotById[s.id]; return !s.got && rotVal(s, c) >= c.goal; };
const weekReady = () => { const s = weekChal(); return !s.got && s.ids.every(id => rotVal(s, rotById[id]) >= rotById[id].goal); };
/* a dot on the Challenges tab while something is ready to claim */
function rotDot() {
  const a = document.querySelector('.seg a[href="#challenges"]'); if (!a) return;
  const on = dayReady() || weekReady() || CHALLENGES.some(c => !S.claimed[c.id] && c.cur() >= c.goal);
  a.classList.toggle("dotted", on);
  a.setAttribute("aria-label", on ? "Challenges, something to claim" : "Challenges");
}
function renderRot() {
  const ds = dayChal(), dc = rotById[ds.id], dv = rotVal(ds, dc), dDone = dv >= dc.goal;
  const ws = weekChal(), wDone = ws.ids.filter(id => rotVal(ws, rotById[id]) >= rotById[id].goal).length, wAll = wDone === ws.ids.length;
  const wl = Math.max(1, Math.round((parseYmd(ws.w) - parseYmd(today())) / 864e5) + 7);
  $("#rot").innerHTML =
    `<div class="chal rotc"><p class="eyebrow" style="margin:0">Today</p><h3>${dc.n}</h3><p style="margin:0">${dc.d}</p>` +
      `<div class="progress${dDone ? " full" : ""}"><i style="width:${dv / dc.goal * 100}%"></i></div>` +
      `<div class="row" style="justify-content:space-between"><span class="small muted">${dv} of ${dc.goal} · reward ${DAY_PARTS} parts</span>` +
      (ds.got ? `<span class="tag dup">Claimed</span>` : `<button class="btn" data-rot="day" ${dDone ? "" : "disabled"}>Claim</button>`) + `</div>` +
      `<p class="small muted" style="margin:0">${ds.got ? "A new challenge arrives at midnight." : "A new one arrives at midnight."}</p></div>` +
    `<div class="chal rotc"><p class="eyebrow" style="margin:0">This week</p><h3>${wAll ? "All three done" : `${wDone} of ${ws.ids.length} done`}</h3>` +
      `<ul class="wlist">${ws.ids.map(id => { const c = rotById[id], v = rotVal(ws, c), ok = v >= c.goal;
        return `<li class="${ok ? "ok" : ""}"><span class="wtick" aria-hidden="true"></span><span class="etext"><b>${c.n}</b><span class="small muted">${ok ? "Done" : `${v} of ${c.goal}`}</span>` +
          `<span class="progress${ok ? " full" : ""}"><i style="width:${v / c.goal * 100}%"></i></span></span></li>`; }).join("")}</ul>` +
      `<div class="row" style="justify-content:space-between"><span class="small muted">Finish all three · reward ${WEEK_BOXES} box</span>` +
      (ws.got ? `<span class="tag dup">Claimed</span>` : `<button class="btn" data-rot="week" ${wAll ? "" : "disabled"}>Claim</button>`) + `</div>` +
      `<p class="small muted" style="margin:0">New ones on Monday${ws.got ? "" : `, ${wl === 1 ? "tomorrow" : `in ${wl} days`}`}.</p></div>`;
}
$("#rot").addEventListener("click", e => {
  const b = e.target.closest("[data-rot]"); if (!b) return;
  claimRot(b.dataset.rot); renderChallenges();
});
function claimRot(which) {
  if (which === "day") {
    if (!dayReady()) return;
    S.dc.got = 1; S.parts += DAY_PARTS; save(); SFX.tier(2); toast(`${DAY_PARTS} parts added.`);
  } else {
    if (!weekReady()) return;
    S.wc.got = 1; S.packs += WEEK_BOXES; save(); SFX.tier(3); toast(`${WEEK_BOXES} box added.`);
  }
  rotDot();
}
/* ---------- lineage quiz ----------
   Three questions a day pay parts; after that it keeps going as practice. Every question is built from
   facts already in data.js: the family tree, first years that aren't flagged as unsure, and countries. */
let Q = null, practice = false;
function dailyQuiz() {
  if (!S.dq || S.dq.d !== today()) S.dq = { d: today(), n: 0, ok: 0, seen: [], q: null };
  return S.dq;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const COUNTRIES = ["Japan", "Taiwan", "USA", "UK", "Italy", "Russia", "China"];
const inCountry = c => (c === "USA" || c === "UK" ? "the " : "") + c;
const countrySure = p => COUNTRIES.includes(p.c) && !p.fl.some(x => /countr/i.test(x));
function makeQuestion(seen) {
  const own = ownedList();
  const kinds = [];
  const parentPool = own.filter(p => p.p);
  if (parentPool.length) kinds.push("parent");
  const dated = own.filter(yearSure);
  if (dated.length >= 2 && dated.some(a => dated.some(b => Math.abs(a.y - b.y) >= 2))) kinds.push("first");
  if (dated.length) kinds.push("decade");
  if (own.some(countrySure)) kinds.push("country");
  if (!kinds.length) return null;
  for (let tries = 0; tries < 30; tries++) {
    const k = pick(kinds); let q = null;
    if (k === "parent") {
      const p = pick(parentPool), others = shuffle(P.pedals.filter(x => x.id !== p.id && x.id !== p.p && x.f === p.f)).slice(0, 2);
      q = { k, id: p.id, ans: p.p, opts: shuffle([p.p, ...others.map(x => x.id)]) };
    } else if (k === "first") {
      const a = pick(dated), b = pick(dated.filter(x => Math.abs(x.y - a.y) >= 2));
      if (!b) continue;
      q = { k, id: a.id, id2: b.id, ans: a.y < b.y ? a.id : b.id, opts: shuffle([a.id, b.id]) };
    } else if (k === "decade") {
      const p = pick(dated), d = Math.floor(p.y / 10) * 10;
      const near = shuffle([d - 20, d - 10, d + 10, d + 20].filter(x => x >= 1960 && x <= 2020)).slice(0, 2);
      q = { k, id: p.id, ans: d + "s", opts: shuffle([d, ...near].map(x => x + "s")) };
    } else {
      const p = pick(own.filter(countrySure));
      q = { k, id: p.id, ans: p.c, opts: shuffle([p.c, ...shuffle(COUNTRIES.filter(c => c !== p.c)).slice(0, 2)]) };
    }
    const key = q.k + ":" + q.id + (q.id2 ? ":" + q.id2 : "");
    if (seen && seen.includes(key) && tries < 25) continue;
    q.key = key; q.picked = null;
    return q;
  }
  return null;
}
function newQuestion() {
  const dq = dailyQuiz();
  practice = dq.n >= QUIZ_DAILY;
  if (!practice && dq.q && !dq.q.picked) { Q = dq.q; return; }
  Q = makeQuestion(practice ? null : dq.seen);
  if (Q && !practice) { dq.q = Q; save(); }
}
const optLabel = (q, o) => q.k === "parent" || q.k === "first" ? byId[o].n : o;
function quizAsk(q) {
  const p = byId[q.id];
  if (q.k === "parent") return `Which pedal sits directly above the <b>${esc(p.n)}</b> in its family tree?`;
  if (q.k === "first") return `Which came first?`;
  if (q.k === "decade") return `In which decade was the <b>${esc(p.n)}</b> first made?`;
  return `Where was the <b>${esc(p.n)}</b> made?`;
}
function quizWhy(q) {
  const p = byId[q.id];
  if (q.k === "parent") return `The ${esc(p.n)} is listed as a ${esc(p.r)} of the ${esc(byId[q.ans].n)}.`;
  if (q.k === "first") { const a = byId[q.ans], b = byId[q.ans === q.id ? q.id2 : q.id]; return `The ${esc(a.n)} dates from ${a.y}, and the ${esc(b.n)} from ${b.y}.`; }
  if (q.k === "decade") return `The ${esc(p.n)} was first made in ${p.y}${String(p.yr).startsWith(String(p.y)) ? "" : ` (${esc(p.yr)})`}.`;
  return `The ${esc(p.n)} was made in ${esc(inCountry(p.c))}.`;
}
function renderQuiz() {
  const dq = dailyQuiz();
  if (Q && !Q.picked && (practice ? dq.n < QUIZ_DAILY : dq.q !== Q)) Q = null; // a new day brings new questions
  if (!Q) newQuestion();
  if (!Q) { $("#quiz").innerHTML = `<h3>Daily lineage quiz</h3><p class="muted" style="margin:6px 0 0">Pull a few pedals and questions about them will appear here: ${QUIZ_DAILY} a day, worth ${QUIZ_PARTS} parts each.</p>`; return; }
  const head = practice
    ? `<div class="qhead"><h3>Practice</h3><span class="small muted">Today's ${QUIZ_DAILY} are done: ${dq.ok} right. New ones at midnight.</span></div>`
    : `<div class="qhead"><h3>Daily lineage quiz</h3><span class="qdots" aria-label="Question ${Math.min(dq.n + (Q.picked ? 0 : 1), QUIZ_DAILY)} of ${QUIZ_DAILY}">${Array.from({ length: QUIZ_DAILY }, (_, i) => `<i class="${i < dq.n ? ((dq.res || [])[i] ? "ok" : "no") : ""}"></i>`).join("")}</span><span class="small muted">${QUIZ_PARTS} parts for each right answer</span></div>`;
  const right = Q.picked === Q.ans;
  $("#quiz").innerHTML = head + `<p style="margin:6px 0 0">${quizAsk(Q)}</p><div class="opts">` +
    Q.opts.map(o => `<button data-o="${esc(o)}" class="${Q.picked ? (o === Q.ans ? "ok" : o === Q.picked ? "no" : "") : ""}" ${Q.picked ? "disabled" : ""}>${esc(optLabel(Q, o))}</button>`).join("") + `</div>` +
    (Q.picked ? `<p style="margin:10px 0">${right ? (Q.paid ? `Right, plus ${QUIZ_PARTS} parts.` : "Right.") : "Not quite."} ${quizWhy(Q)}</p>` +
      `<button class="btn" id="nextQ">${!practice && dq.n < QUIZ_DAILY ? "Next question" : !practice ? "Keep practising" : "Another question"}</button>` : "");
}
$("#quiz").addEventListener("click", e => {
  if (e.target.closest("#nextQ")) { Q = null; renderQuiz(); return; }
  const b = e.target.closest("[data-o]"); if (!b || !Q || Q.picked) return;
  Q.picked = b.dataset.o;
  const right = Q.picked === Q.ans;
  if (right) { S.quiz++; bump("quiz"); }
  if (!practice) {
    const dq = dailyQuiz();
    dq.n++; dq.res = [...(dq.res || []), right ? 1 : 0]; dq.seen = [...(dq.seen || []), Q.key]; dq.q = null;
    if (right) { dq.ok++; S.parts += QUIZ_PARTS; Q.paid = true; }
  }
  save(); stats();
  if (right) SFX.tier(2); else SFX.click();
  renderChallenges();
});

/* ---------- copies unlock more of a pedal ----------
   Copy 2 opens the collector's file (and, on epic and legendary pedals, how it sounds), copy 3 the lineage trail
   (and where you've heard it), copy 5 road-worn card art. The file and trail are worked out from data.js only. */
const NOTES = P.notes || {};
const yearSure = p => p.y && !p.fl.some(x => /year|date|when|decade|exact/i.test(x));
function unlockName(p, u) {
  if (u.k === "file") return NOTES[p.id]?.sound ? "How it sounds" : u.t;
  if (u.k === "trail") return NOTES[p.id]?.heard ? "Where you've heard it" : u.t;
  return u.t;
}
function dupFile(p) {
  const f = famById[p.f], fam = P.pedals.filter(x => x.f === p.f), out = [];
  if (yearSure(p)) {
    const dated = fam.filter(yearSure).sort((a, b) => a.y - b.y), k = dated.filter(x => x.y < p.y).length;
    out.push(k === 0 ? `The oldest dated pedal in the ${f.n} family, from ${p.y}.` : `${ordinal(k + 1)} oldest of the ${dated.length} dated pedals in the ${f.n} family.`);
    const par = p.p && byId[p.p];
    if (par && yearSure(par) && p.y > par.y) out.push(`Came ${p.y - par.y} year${p.y - par.y === 1 ? "" : "s"} after its parent, the ${par.n}.`);
    const dec = Math.floor(p.y / 10) * 10, same = P.pedals.filter(x => x.id !== p.id && yearSure(x) && Math.floor(x.y / 10) * 10 === dec).length;
    out.push(same ? `${same} other pedal${same === 1 ? "" : "s"} in the set ${same === 1 ? "comes" : "come"} from the ${dec}s.` : `The only pedal in the set from the ${dec}s.`);
  }
  const ch = kids[p.id] || [];
  out.push(ch.length ? `Leads to ${ch.length} pedal${ch.length === 1 ? "" : "s"} in this set.` : "No pedal in this set comes after it in the tree.");
  if (p.c && !/,| and /.test(p.c) && !p.fl.some(x => /countr/i.test(x))) {
    const n = P.pedals.filter(x => x.c === p.c).length;
    out.push(n > 1 ? `One of ${n} pedals in the set made in ${inCountry(p.c)}.` : `The only pedal in the set made in ${inCountry(p.c)}.`);
  }
  out.push(`Worth ${DUP_PARTS[p.t]} parts for each extra copy (${DUP_PARTS[p.t] * FOIL_DUP_X} if it's foil), and ${CRAFT_COST[p.t]} parts to make.`);
  return out;
}
function trail(p) {
  const chain = []; let x = p; const seen = {};
  while (x && !seen[x.id]) { seen[x.id] = 1; chain.unshift(x); x = x.p ? byId[x.p] : null; }
  return chain;
}
function unlockSections(p) {
  const n = S.owned[p.id]?.n || 0, note = NOTES[p.id];
  const next = UNLOCKS.find(u => u.n > n);
  const dots = [1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}${UNLOCKS.some(u => u.n === i) || i === 1 ? " mark" : ""}"></i>`).join("");
  let h = `<div class="copies"><div class="crow"><h3 style="margin:0">Copies</h3><span class="cdots" aria-hidden="true">${dots}</span><span class="small muted">${Math.min(n, 5)} of 5</span></div>` +
    `<p class="small muted" style="margin:6px 0 0">${next ? `Pull a ${ordinal(next.n)} copy to unlock ${esc(unlockName(p, next).toLowerCase())}.` : "Every unlock for this pedal is open."}</p></div>`;
  const lock = (u) => `<div class="ulock"><b>${esc(unlockName(p, u))}</b><span class="small muted">Opens at copy ${u.n}</span></div>`;
  const [uf, ut, uw] = UNLOCKS;
  if (n >= uf.n) {
    if (note?.sound) h += `<div><h3>How it sounds</h3><p style="margin:0">${esc(note.sound)}</p></div>`;
    h += `<div><h3>Collector's file</h3><ul>${dupFile(p).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  }
  if (n >= ut.n) {
    if (note?.heard) h += `<div><h3>Where you've heard it</h3><p style="margin:0">${esc(note.heard)}</p></div>`;
    const c = trail(p);
    h += `<div><h3>Lineage trail</h3><p class="small muted" style="margin:0 0 8px">Generation ${c.length} of the ${esc(famById[p.f].n)} tree.</p><ol class="trail">${c.map((x, i) => `<li>${x.id === p.id ? `<b>${esc(x.n)}</b>` : `<button data-go="${x.id}">${esc(x.n)}</button>`}${i && x.r ? `<span class="small muted">${esc(x.r)}</span>` : ""}</li>`).join("")}</ol></div>`;
    if (note?.src?.length) h += `<div><h3>Sources for these notes</h3><ul>${note.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul></div>`;
  } else if (n >= uf.n && note?.src?.length && note.sound) {
    h += `<div><h3>Sources for this note</h3><ul>${note.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul></div>`;
  }
  if (n >= uw.n) h += `<div class="ulock open"><b>Road-worn art</b><button class="btn ghost small" id="wornBtn">${S.clean?.[p.id] ? "Show road-worn art" : "Show clean art"}</button></div>`;
  const locked = UNLOCKS.filter(u => n < u.n);
  if (locked.length) h += `<div class="ulocks">${locked.map(lock).join("")}</div>`;
  return h;
}

/* ---------- pedal entry ---------- */
const dlg = $("#entry");
/* sheet bar: a hairline once the story scrolls, and the pedal's name once the big title is under the bar */
function entryBar() {
  const en = dlg.querySelector(".entry"); if (!en) return;
  const bar = en.querySelector(".ebar"), h2 = en.querySelector(".ehead h2");
  en.classList.toggle("scrolled", dlg.scrollTop > 4);
  en.classList.toggle("titled", !!(h2 && bar && h2.getBoundingClientRect().bottom < bar.getBoundingClientRect().bottom));
}
dlg.addEventListener("scroll", entryBar, { passive: true });
let entryId = null, sampleOn = false, chartObs = null;
/* In play (2026-12-20): what the pedal does in the games, so the encyclopedia, Battle, Gig Night and the Board read as one */
const BYPASS_WORDS = { buffered: "Buffered", true: "True bypass", selectable: "Buffered or true, your choice", hardwire: "Hardwire bypass" };
function inPlay(p) {
  const ab = BB_ABS[BB_AB[p.id]], bp = window.ppBypass ? window.ppBypass(p) : "";
  return `<div class="inplay"><p class="eyebrow">In play</p><div class="facts">` +
    `<div><small>Battle</small>${BB_ROWS[BB_ROW[p.f]]} row, power ${BB_POW[p.t]}</div>` +
    `<div><small>Ability</small><b>${esc(ab.n)}</b>: ${esc(ab.t)}</div>` +
    `<div><small>Gig Night</small>Counts as ${GIG_KN[GIG_KIND[p.f]].toLowerCase()}</div>` +
    `<div><small>Bypass</small>${bp ? esc(BYPASS_WORDS[bp] || bp) : "Not confirmed yet"}</div></div></div>`;
}
function openEntry(id, fromEl) {
  const p = byId[id]; if (!p) return;
  markSeen(id);
  entryId = id; sampleOn = false;
  const own = !!S.owned[id], f = famById[p.f];
  if (own && !S.read[id]) { S.read[id] = 1; save(); }
  if (own) { bump("read", 1, id); save(); }
  const parent = p.p ? byId[p.p] : null, ch = (kids[id] || []).map(k => byId[k]);
  const lin = `<div><h3>Lineage</h3>${parent ? `<p style="margin:0 0 8px">A ${esc(p.r)} of:</p><div class="lineage"><button data-go="${parent.id}">${esc(parent.n)}</button></div>` : `<p style="margin:0 0 8px">The root of the ${esc(f.n)} tree.</p>`}` +
    (ch.length ? `<p style="margin:12px 0 8px">Leads to:</p><div class="lineage">${ch.map(c => `<button data-go="${c.id}">${esc(c.n)}</button>`).join("")}</div>` : "") + `</div>`;
  const src = p.s.length ? `<div><h3>Sources</h3><ul>${p.s.map(s => `<li><a href="${P.sources[s][1]}" target="_blank" rel="noopener">${esc(P.sources[s][0])}</a></li>`).join("")}</ul></div>` : `<div><h3>Sources</h3><p style="margin:0" class="muted">Not yet checked against a source.</p></div>`;
  const fl = p.fl.length ? `<div class="flag"><b>Not confirmed yet:</b><ul style="margin:6px 0 0">${p.fl.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  const head = `<div class="ehead"><div>${card(p, { foil: S.owned[id]?.foil })}</div><div><span class="muted">${esc(f.n)} family</span><h2>${esc(p.n)}</h2>` +
    `<p style="margin:0">${own ? esc(p.lore) : "Pull this pedal from a box, or make it from parts, to unlock its story."}</p>` +
    `<div class="facts"><div><small>Maker</small>${esc(p.m)}</div><div><small>Years</small>${esc(p.yr)}</div><div><small>Country</small>${esc(p.c || "Not confirmed")}</div>` +
    `<div><small>Tier, ${esc(seasonOf(p))}</small><span style="color:var(--t${p.t});font-weight:800">${TIERS[p.t]}</span></div>${SHOW_PRICES ? `<div><small>Logged value</small><span id="pHead">${esc(priceLine(id))}</span></div>` : ""}` +
    (own ? `<div><small>Copies</small>${S.owned[id].n}${S.owned[id].foil ? ", one foil" : ""}</div>` : "") + `</div>` + inPlay(p) +
    (own ? `<div class="row" style="margin-top:14px"><button class="btn ghost small" id="showBtn">${shown().includes(id) ? "Remove from showcase" : "Add to showcase"}</button>` +
      (S.owned[id].foil ? "" : `<button class="btn ghost small" id="foilBtn" ${S.parts >= FOIL_MAKE[p.t] ? "" : "disabled"}>Make it foil for ${FOIL_MAKE[p.t].toLocaleString()} parts</button>`) + `</div>` +
      (S.owned[id].foil ? "" : `<p class="small muted" style="margin:8px 0 0">You have ${S.parts.toLocaleString()} parts. ${esc(f.n)} foil set: ${famFoil(f.id).got} of ${famFoil(f.id).all}.</p>`) : "") + `</div></div>`;
  let body;
  if (own) {
    body = `<div><h3>History</h3><p style="margin:0">${esc(p.h)}</p></div>` +
      (p.v ? `<div><h3>Versions</h3><ul>${p.v.map(v => `<li>${esc(v)}</li>`).join("")}</ul></div>` : "") +
      (p.u ? `<div><h3>Who made it famous</h3><p style="margin:0">${esc(p.u)}</p></div>` : "") +
      (p.tip ? `<div><h3>When buying</h3><p style="margin:0">${esc(p.tip)}</p><p class="small muted" style="margin:4px 0 0">General collector advice, not checked against a source.</p></div>` : "") +
      lin + unlockSections(p) + fl + priceSection() + src;
  } else {
    const cost = CRAFT_COST[p.t];
    body = `<div class="locked"><h3>Locked</h3><p style="margin:0 0 12px">You have ${S.parts} parts. Making this ${TIERS[p.t].toLowerCase()} card costs ${cost}.</p>` +
      `<div class="row"><button class="btn" id="craft" ${S.parts >= cost ? "" : "disabled"}>Make it for ${cost} parts</button>` +
      `<button class="btn ghost" id="wishBtn">${S.wish === id ? "Unpin from wishlist" : "Pin to wishlist"}</button></div>` +
      `<p class="small muted" style="margin:10px 0 0">${S.wish === id ? "This is your wishlist pedal. The Boxes screen shows your parts against its cost." : "Pin it to watch your parts add up toward it on the Boxes screen."}</p></div>` + lin + priceSection();
  }
  const opening = !dlg.open;
  const grow = opening && fromEl && fromEl.isConnected && !RM.matches && !!dlg.animate;
  dlg.innerHTML = `<div class="entry"><div class="ebar"><span class="ebt" aria-hidden="true">${esc(p.n)}</span><button class="ex" id="closeEntry" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>${head}<div class="ebody">${body}</div></div>`;
  if (opening && !RM.matches && !grow) dlg.querySelector(".entry").classList.add("in");
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
  dlg.scrollTop = 0; entryBar();
  if (grow) growEntry(fromEl);
  /* open at the very top, with the card fully below the bar, even if the browser moves focus or scroll while the sheet opens */
  const en = dlg.querySelector(".entry"); if (en) { en.tabIndex = -1; try { en.focus({ preventScroll: true }); } catch (e) {} }
  requestAnimationFrame(() => { dlg.scrollTop = 0; entryBar(); });
  refreshPrices();
}
function priceSection() {
  if (!SHOW_PRICES) {
    const p = byId[entryId];
    return `<div class="price"><h3>On the market</h3><p style="margin:0 0 10px">See what this pedal sells for on Reverb today.</p>` +
      `<a class="btn ghost small" href="${esc(reverbUrl(p))}" target="_blank" rel="noopener">Search Reverb for the ${esc(p.n)}</a></div>`;
  }
  const form = CAN_WRITE === false
    ? `<p class="small muted" style="margin:10px 0 0">Only the page's owner and editors can log sales.</p>`
    : `<form class="saleform" id="saleForm">
        <label>Sale date<input type="date" id="sDate" required value="${today()}"></label>
        <label>Price<input type="number" id="sAmt" min="0" step="any" inputmode="decimal" required></label>
        <label>Currency<select id="sCur">${CURRENCIES.map(c => `<option${c === (S.lastCur || "USD") ? " selected" : ""}>${c}</option>`).join("")}</select></label>
        <label>Condition<select id="sCond">${CONDITIONS.map(c => `<option>${c}</option>`).join("")}</select></label>
        <label style="grid-column:1/-1">Note, such as where it sold<input type="text" id="sNote" maxlength="120"></label>
        <div><button class="btn" type="submit">Log this sale</button></div>
      </form><p class="small muted" id="saleMsg" style="margin:6px 0 0">${DB && salesOnline ? "Sales you log are shared with everyone who opens this page." : "Sales are kept in this browser."}</p>`;
  return `<div class="price"><h3>Price history</h3><p class="small muted" style="margin:0 0 8px">Built only from sales logged by hand. Values are estimates, not advice.</p>` +
    `<div id="pStats"></div><svg class="chart" id="pChart" role="img" aria-label="Price history chart"></svg><div id="pTable"></div>${form}</div>`;
}
function refreshPrices() {
  if (!SHOW_PRICES || !dlg.open || !entryId) return;
  const id = entryId, real = salesFor(id), head = $("#pHead");
  if (head) head.textContent = priceLine(id);
  const stats = $("#pStats"); if (!stats) return;
  let list = real, cur = mainCur(real);
  if (!real.length && sampleOn) { list = sampleSales(id); cur = "USD"; }
  const curs = [...new Set(list.map(s => s.cur))];
  const pick = stats.dataset.cur && curs.includes(stats.dataset.cur) ? stats.dataset.cur : cur;
  const l = list.filter(s => s.cur === pick).sort((a, b) => a.d < b.d ? -1 : 1);
  if (!list.length) {
    stats.innerHTML = `<p style="margin:0">No sales logged for this pedal yet. Log one below and the chart starts here.</p><button class="btn ghost small" id="sampleBtn" style="margin-top:8px">Preview the chart with sample sales</button>`;
    $("#pChart").style.display = "none"; $("#pTable").innerHTML = ""; return;
  }
  const amts = l.map(s => s.amt);
  stats.innerHTML = (sampleOn && !real.length ? `<p class="sample" style="margin:0 0 6px">Sample data, not real sales. <button class="btn ghost small" id="sampleBtn">Hide sample</button></p>` : "") +
    `<div class="facts" style="margin:0"><div><small>Median</small><b>${money(median(amts), pick)}</b></div><div><small>Range</small>${money(Math.min(...amts), pick)} to ${money(Math.max(...amts), pick)}</div><div><small>Sales</small>${l.length}</div>` +
    (curs.length > 1 ? `<div><small>Currency</small><select id="pCur" style="min-height:44px;border-radius:8px;background:var(--surf);border:1px solid var(--edge)">${curs.map(c => `<option${c === pick ? " selected" : ""}>${c}</option>`).join("")}</select></div>` : "") + `</div>`;
  stats.dataset.cur = pick;
  const svg = $("#pChart"); svg.style.display = "block";
  const draw = () => drawChart(svg, l, pick);
  if (chartObs) chartObs.disconnect();
  chartObs = new ResizeObserver(draw); chartObs.observe(svg);
  const canDel = !(sampleOn && !real.length) && CAN_WRITE !== false;
  $("#pTable").innerHTML = `<div class="scroll"><table class="sales stack"><thead><tr><th>Date</th><th>Price</th><th>Condition</th><th>Note</th>${canDel ? "<th></th>" : ""}</tr></thead><tbody>` +
    l.slice().reverse().map(s => `<tr><td>${esc(s.d)}</td><td>${esc(money(s.amt, s.cur))}</td><td>${esc(s.cond)}</td><td>${esc(s.note)}</td>${canDel ? `<td><button class="btn ghost small" data-del="${esc(s.id)}">Delete</button></td>` : ""}</tr>`).join("") + `</tbody></table></div>`;
}
function sampleSales(id) {
  let seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const base = [40, 80, 250, 700, 2500][byId[id].t];
  return Array.from({ length: 9 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (16 - i * 2)); return { id: "sample" + i, pid: id, d: ymd(d), amt: Math.round(base * (0.8 + i * 0.05 + rnd() * 0.3)), cur: "USD", cond: CONDITIONS[Math.floor(rnd() * 4)], note: "Sample" }; });
}
function drawChart(svg, l, cur) {
  const w = svg.clientWidth || 600, h = 190, L = 70, R = 14, T = 14, B = 28;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const ts = l.map(s => parseYmd(s.d).getTime()), a = l.map(s => s.amt);
  let t0 = Math.min(...ts), t1 = Math.max(...ts); if (t0 === t1) { t0 -= 864e5 * 15; t1 += 864e5 * 15; }
  let lo = Math.min(...a), hi = Math.max(...a); if (lo === hi) { lo *= 0.9; hi *= 1.1; if (!hi) hi = 1; }
  const X = t => L + (t - t0) / (t1 - t0) * (w - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const med = median(a), pts = l.map((s, i) => [X(ts[i]), Y(s.amt)]);
  svg.innerHTML = `<line x1="${L}" x2="${w - R}" y1="${Y(med)}" y2="${Y(med)}" stroke="var(--ink)" stroke-dasharray="5 5" opacity=".7"/>` +
    `<text x="${L - 8}" y="${Y(hi) + 4}" text-anchor="end">${esc(money(hi, cur))}</text><text x="${L - 8}" y="${Y(lo) + 4}" text-anchor="end">${esc(money(lo, cur))}</text>` +
    `<text x="${L}" y="${h - 8}">${esc(l[0].d)}</text><text x="${w - R}" y="${h - 8}" text-anchor="end">${esc(l[l.length - 1].d)}</text>` +
    (pts.length > 1 ? `<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="${pts.map(p => p.join(",")).join(" ")}"/>` : "") +
    pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--ink)"/>`).join("");
}
dlg.addEventListener("click", async e => {
  if (e.target === dlg || e.target.closest("#closeEntry")) { dlg.close(); return; }
  const go = e.target.closest("[data-go]"); if (go) { openEntry(go.dataset.go); return; }
  if (e.target.closest("#sampleBtn")) { sampleOn = !sampleOn; refreshPrices(); return; }
  if (e.target.closest("#showBtn")) {
    const list = shown(), id = entryId, on = list.includes(id);
    if (!on && list.length >= SHOW_MAX) { toast(`Your showcase holds ${SHOW_MAX} pedals. Remove one first.`); return; }
    S.show = on ? list.filter(x => x !== id) : [...list, id]; save(); SFX.click();
    e.target.closest("#showBtn").textContent = on ? "Add to showcase" : "Remove from showcase";
    toast(on ? "Taken off your showcase." : "Added to your showcase."); return;
  }
  if (e.target.closest("#wishBtn")) {
    const id = entryId, on = S.wish === id; S.wish = on ? "" : id; save(); SFX.click();
    toast(on ? "Taken off your wishlist." : "Pinned to your wishlist."); openEntry(id); return;
  }
  if (e.target.closest("#wornBtn")) {
    const id = entryId; S.clean = S.clean || {};
    if (S.clean[id]) delete S.clean[id]; else S.clean[id] = 1;
    save(); SFX.click(); openEntry(id); return;
  }
  if (e.target.closest("#foilBtn")) {
    const p = byId[entryId], o = S.owned[p.id], cost = FOIL_MAKE[p.t];
    if (!o || o.foil || S.parts < cost) return;
    S.parts -= cost; o.foil = true; checkFamilies(); save(); stats();
    SFX.tier(Math.max(2, p.t)); burst("#b3ecff"); toast(`Your ${p.n} is foil now.`); openEntry(p.id); return;
  }
  if (e.target.closest("#craft")) {
    const p = byId[entryId], cost = CRAFT_COST[p.t];
    if (S.owned[p.id] || S.parts < cost) return;
    S.parts -= cost; S.owned[p.id] = { n: 1, foil: false, at: Date.now() }; if (S.wish === p.id) S.wish = ""; checkFamilies(); save(); stats();
    SFX.tier(p.t); if (p.t >= 3) burst(`var(--t${p.t})`); openEntry(p.id); return;
  }
  const del = e.target.closest("[data-del]");
  if (del) {
    if (del.dataset.armed !== "1") { del.dataset.armed = "1"; del.textContent = "Tap again to delete"; return; }
    const sid = del.dataset.del;
    if (DB && salesOnline) { try { await DB.doc("sales/" + sid).delete(); } catch (err) { toast("That sale couldn't be deleted."); } }
    else { SALES = SALES.filter(s => s.id !== sid); saveLocalSales(); refreshPrices(); }
  }
});
dlg.addEventListener("change", e => { if (e.target.id === "pCur") { $("#pStats").dataset.cur = e.target.value; refreshPrices(); } });
dlg.addEventListener("submit", async e => {
  if (e.target.id !== "saleForm") return;
  e.preventDefault();
  const amt = parseFloat($("#sAmt").value), d = $("#sDate").value;
  if (!(amt > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(d)) { $("#saleMsg").textContent = "Add a date and a price above zero."; return; }
  const sale = { pid: entryId, d, amt, cur: $("#sCur").value, cond: $("#sCond").value, note: $("#sNote").value.trim().slice(0, 120), at: Date.now() };
  S.lastCur = sale.cur; save();
  const sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  if (DB && salesOnline) {
    try { await DB.doc("sales/" + sid).set(sale); $("#saleMsg").textContent = "Sale logged."; }
    catch (err) { $("#saleMsg").textContent = "That sale wasn't saved. Only the page's owner and editors can log sales."; return; }
  } else { SALES.push({ id: sid, ...sale }); saveLocalSales(); $("#saleMsg").textContent = "Sale logged in this browser."; refreshPrices(); }
  $("#sAmt").value = ""; $("#sNote").value = "";
});
dlg.addEventListener("close", () => { if (famQueue.length) celebrateSoon(300); entryId = null; if (chartObs) { chartObs.disconnect(); chartObs = null; } renderView(); });
function saveLocalSales() { try { localStorage.setItem(SALES_KEY, JSON.stringify(SALES)); } catch (e) {} }

/* ---------- shell ---------- */
document.addEventListener("pointermove", e => {
  if (e.pointerType === "touch") return; // fingers use the gentler drag below
  const f = e.target.closest && e.target.closest(".foil"); if (!f) return;
  const r = f.getBoundingClientRect();
  f.style.setProperty("--fx", Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)) + "%");
  f.style.setProperty("--fy", ((e.clientY - r.top) / r.height * 100) + "%");
});
/* on a phone, holding a finger on a foil card and sliding it moves the shine; letting go glides the shine back
   and the slow sweep starts again. The shine moves a little less than the finger (FOIL_GAIN) and glides after it (FOIL_EASE). */
const FOIL_GAIN = 0.6, FOIL_EASE = 0.2;
let foilDrag = null, foilRaf = 0, foilNoClick = 0;
const foilNow = f => {
  const bp = getComputedStyle(f, "::after").backgroundPosition.split(" ").map(parseFloat);
  return { x: isNaN(bp[0]) ? 50 : bp[0], y: isNaN(bp[1]) ? 50 : bp[1] };
};
const foilDone = d => {
  d.f.classList.remove("touched"); d.f.style.removeProperty("--fx"); d.f.style.removeProperty("--fy");
  if (foilDrag === d) foilDrag = null;
};
const foilStep = () => {
  foilRaf = 0; const d = foilDrag; if (!d) return;
  const dx = d.tx - d.x, dy = d.ty - d.y;
  d.x += dx * FOIL_EASE; d.y += dy * FOIL_EASE;
  d.f.style.setProperty("--fx", d.x.toFixed(2) + "%"); d.f.style.setProperty("--fy", d.y.toFixed(2) + "%");
  if (!d.down && Math.abs(dx) + Math.abs(dy) < 0.6) { foilDone(d); return; } // back home: the sweep picks up from its start
  foilRaf = requestAnimationFrame(foilStep);
};
document.addEventListener("touchstart", e => {
  const f = e.target.closest && e.target.closest(".foil"), t = e.target.closest && e.target.closest("#inspect") ? null : e.touches[0]; if (!f || !t) return;
  const r = f.getBoundingClientRect(); if (!r.width) return;
  if (foilDrag && foilDrag.f !== f) foilDone(foilDrag);
  const sweeping = getComputedStyle(f, "::after").animationName !== "none" && !f.classList.contains("touched");
  const at = foilDrag && foilDrag.f === f ? { x: foilDrag.x, y: foilDrag.y } : foilNow(f);
  f.classList.add("touched");
  // where the shine rests when nobody touches it: the sweep's first frame, or the middle when there is no sweep
  const home = foilDrag && foilDrag.f === f ? foilDrag.home : (sweeping ? { x: 0, y: 30 } : { x: 50, y: 50 });
  // a press brings the shine to the middle of the card, so a slide either way has room to move it
  const mid = { x: 44, y: 50 };
  foilDrag = { f, home, w: r.width, h: r.height, sx: t.clientX - r.left, sy: t.clientY - r.top, moved: false,
    ox: mid.x, oy: mid.y, x: at.x, y: at.y, tx: mid.x, ty: mid.y, down: true };
  if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
}, { passive: true });
document.addEventListener("touchmove", e => {
  const d = foilDrag, t = e.touches[0]; if (!d || !d.down || !t) return;
  const clamp = v => Math.max(-30, Math.min(130, v)); // past either end the shine slides off the card
  // measure the finger against the card as it is now, so a scroll that carries the card along doesn't count as a slide
  const r = d.f.getBoundingClientRect(), mx = t.clientX - r.left - d.sx, my = t.clientY - r.top - d.sy;
  if (Math.abs(mx) + Math.abs(my) > 10) d.moved = true;
  d.tx = clamp(d.ox + mx / d.w * 100 * FOIL_GAIN);
  d.ty = clamp(d.oy + my / d.h * 100 * FOIL_GAIN);
  if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
}, { passive: true });
// a slide over a foil card is for the shine, so it doesn't also open the card
document.addEventListener("click", e => {
  if (Date.now() < foilNoClick && e.target.closest && e.target.closest(".foil")) { e.stopPropagation(); e.preventDefault(); }
  foilNoClick = 0;
}, true);
const foilLeave = () => {
  const d = foilDrag; if (!d || !d.down) return;
  d.down = false; if (d.moved) foilNoClick = Date.now() + 600;
  d.tx = d.home.x; d.ty = d.home.y;
  if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
};
document.addEventListener("touchend", foilLeave, { passive: true });
document.addEventListener("touchcancel", foilLeave, { passive: true });
/* foil follows the phone's tilt where the browser shares it (not inside the artifact viewer, which holds it back); elsewhere it sweeps slowly by itself */
let tiltRaf = 0, tilt = null;
addEventListener("deviceorientation", e => {
  if (e.gamma == null || e.beta == null) return;
  if (!document.documentElement.classList.contains("tilt")) { document.documentElement.classList.add("tilt"); const b = $("#tiltBtn"); if (b) b.closest(".tiltask").remove(); }
  tilt = { x: Math.max(0, Math.min(100, 50 + e.gamma * 1.6)), y: Math.max(0, Math.min(100, 50 + (e.beta - 45) * 1.6)) };
  if (tiltRaf) return;
  tiltRaf = requestAnimationFrame(() => {
    tiltRaf = 0;
    for (const f of document.querySelectorAll(".foil")) { f.style.setProperty("--fx", tilt.x + "%"); f.style.setProperty("--fy", tilt.y + "%"); }
  });
});
/* iPhone shares tilt only after the person allows motion access, and only when asked from a tap */
const tiltAskable = () => typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
const TILT_BUTTON = false; // the artifact viewer holds tilt back; turn on once Pedal Pull has its own web address
const needsTiltAsk = () => TILT_BUTTON && tiltAskable() && !document.documentElement.classList.contains("tilt") && S.tiltOk !== "denied" && S.tiltOk !== "unsupported";
const foilCount = () => Object.values(S.owned).filter(o => o.foil).length;
async function askTiltPermission() {
  let r = "denied";
  try { r = await DeviceOrientationEvent.requestPermission(); } catch (e) { r = "blocked"; }
  const none = foilCount() ? "" : " You don't have a foil card yet: about 1 pull in 12 is foil.";
  if (r === "granted") {
    S.tiltOk = "granted"; save();
    // the phone can say yes while the page's viewer still holds the motion data back, so wait for real data before saying it works
    await new Promise(res => setTimeout(res, 1500));
    if (document.documentElement.classList.contains("tilt")) toast("Tilt shine is on. Tilt your phone over a foil card." + none);
    else { S.tiltOk = "unsupported"; save(); toast("Your iPhone said yes, but this viewer doesn't pass tilt to the page, so foil cards keep their slow shimmer." + none); }
  }
  else if (r === "denied") { S.tiltOk = "denied"; save(); toast("Motion access was turned down, so foil cards keep their slow shimmer." + none); }
  else { S.tiltOk = "unsupported"; save(); toast("This viewer doesn't let the page ask for motion access, so foil cards keep their slow shimmer." + none); }
  if (!$("#v-collection").hidden) renderShelf();
}
let toastT = 0;
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 3200); }
function setStat(sel, v) {
  const el = $(sel), s = String(v); if (el.textContent === s) return;
  const first = el.textContent === "0" && !el.dataset.seen; el.dataset.seen = 1; el.textContent = s;
  if (first) return; el.classList.add("bump"); setTimeout(() => el.classList.remove("bump"), 260);
}
function stats() {
  setStat("#sPacks", S.packs); setStat("#sParts", S.parts); setStat("#sOwned", `${Object.keys(S.owned).length}/${P.pedals.length}`);
  const m = $("#mute"); m.textContent = S.mute ? "Sound off" : "Sound on"; m.setAttribute("aria-pressed", String(S.mute));
}
$("#mute").addEventListener("click", () => { S.mute = !S.mute; save(); if (!S.mute) SFX.click(); });
/* Light and dark switch (2026-12-20): tap to go System, Light, Dark and round again. Kept on this device, apart from
   the save, so starting over as a new player keeps your look. The work is done by the small script in index.html. */
const THEMES = ["system", "light", "dark"];
const THEME_TXT = { system: "same as your phone", light: "light", dark: "dark" };
const THEME_ICON = {
  system: `<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>`,
  light: `<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>`,
  dark: `<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>`
};
function themeBtn() {
  const b = $("#theme"); if (!b || !window.PP_THEME) return;
  const t = window.PP_THEME.get();
  b.querySelector("svg").innerHTML = THEME_ICON[t];
  b.setAttribute("aria-label", `Look: ${THEME_TXT[t]}. Tap to change`);
  b.title = `Look: ${THEME_TXT[t]}`;
}
$("#theme").addEventListener("click", () => {
  if (!window.PP_THEME) return;
  const next = THEMES[(THEMES.indexOf(window.PP_THEME.get()) + 1) % THEMES.length];
  window.PP_THEME.set(next); themeBtn(); SFX.click();
  toast(next === "system" ? "The look now follows your phone." : `Pedal Pull now stays ${next}.`);
});
themeBtn();
const VIEWS = ["packs", "collection", "families", "board", "play", "battle", "gigs", "challenges"];
const NAV_OF = { families: "collection", battle: "play", gigs: "play" }; // 2026-12-20: views that live under another tab
const seg = $(".seg"), lens = $(".lens");
function moveLens() {
  const a = seg.querySelector("[aria-current=page]"); if (!a) return;
  const moved = lens.style.width && lens.dataset.at !== a.getAttribute("href");
  lens.dataset.at = a.getAttribute("href");
  if (moved) { lens.classList.add("moving"); clearTimeout(moveLens.t); moveLens.t = setTimeout(() => lens.classList.remove("moving"), 360); }
  lens.style.width = a.offsetWidth + "px"; lens.style.transform = `translateX(${a.offsetLeft}px)`;
  if (lens.classList.contains("instant")) requestAnimationFrame(() => requestAnimationFrame(() => lens.classList.remove("instant")));
  const nav = seg.parentElement; if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
}
addEventListener("resize", () => { lens.classList.add("instant"); moveLens(); });
document.fonts && document.fonts.ready.then(() => { lens.classList.add("instant"); moveLens(); });
function renderView() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "packs";
  for (const x of VIEWS) $("#v-" + x).hidden = x !== v;
  const tab = NAV_OF[v] || v;
  document.querySelectorAll("nav a").forEach(a => { if (a.getAttribute("href") === "#" + tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  document.querySelectorAll(".colseg a").forEach(a => { if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  moveLens();
  if (v === "packs" && $("#revealWrap").hidden) renderPacks();
  if ($("#welcome").open && (S.welcomed || S.opened)) $("#welcome").close();
  if (v === "collection") renderCollection();
  if (v === "families") renderFamilies();
  if (v === "challenges") renderChallenges();
  if (v === "play") renderPlay();
  if (v === "gigs" && window.renderGigs) window.renderGigs();
  if (v === "battle" && window.renderBattle) window.renderBattle();
  if (v === "board" && window.renderBoard) window.renderBoard();
  stats(); rotDot(); renderSeason();
}
window.addEventListener("hashchange", renderView);

async function connect() {
  const C = window.claude;
  if (!C || !C.use) { note("Progress is saved in this browser."); return; }
  const timer = setTimeout(() => note("Your account's save isn't reachable right now, so progress is kept in this browser."), 10000);
  try {
    const [db, user] = await Promise.all([C.use("db"), C.use("user")]);
    clearTimeout(timer);
    if (!db) { note("Progress is saved in this browser."); return; }
    DB = db; USER = user;
    if (SHOW_PRICES) db.collection("sales").onSnapshot(qs => {
      salesOnline = true;
      SALES = qs.docs.map(d => ({ id: d.id, ...d.data() }));
      refreshPrices();
    }, () => { salesOnline = false; });
    try { const c = await user?.can?.("data.write"); if (c === true || c === false) CAN_WRITE = c; } catch (e) {}
    const id = await user?.id?.();
    if (!id) { note("Progress is saved in this browser."); return; }
    saveDoc = db.doc(`data/users/${id}/save`);
    const snap = await saveDoc.get();
    if (snap.exists) {
      const r = snap.data();
      if (r && r.v === 1 && (r.savedAt || 0) > (S.savedAt || 0)) { S = Object.assign(fresh(), JSON.parse(JSON.stringify(r))); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} renderView(); }
      else if ((S.savedAt || 0) > ((r && r.savedAt) || 0)) flush();
    } else if (!(snap.metadata && snap.metadata.fromCache)) flush();
    note("Progress is saved to your account, so it is here on your next visit.");
  } catch (e) { clearTimeout(timer); note("Your account's save didn't load, so progress is kept in this browser."); }
}

/* First visit welcome (2026-12-14): shown once, to a player who has never opened a box.
   It waits for the account save (or 1.5s) so a returning player on a new browser never sees it. */
function maybeWelcome() {
  const dlg = $("#welcome"), need = !S.welcomed && !S.opened;
  if (!need) { if (dlg.open) dlg.close(); return; }
  if (dlg.open || $("#v-packs").hidden || !$("#revealWrap").hidden) return;
  $("#wCount").textContent = `${P.pedals.length} pedals across ${P.families.length} families`;
  dlg.classList.toggle("in", !RM.matches);
  dlg.showModal();
  try { $("#wGo").focus({ preventScroll: true }); } catch (e) {}
}
function closeWelcome() {
  const dlg = $("#welcome"); if (!dlg.open) return;
  S.welcomed = true; save(); SFX.click();
  const done = () => {
    dlg.classList.remove("leaving"); dlg.close();
    if (!RM.matches) { boxbtn.classList.remove("nudge"); void boxbtn.offsetWidth; boxbtn.classList.add("nudge"); setTimeout(() => boxbtn.classList.remove("nudge"), 1400); }
    $("#packHint").classList.add("lit"); setTimeout(() => $("#packHint").classList.remove("lit"), 4000);
  };
  if (RM.matches) done(); else { dlg.classList.add("leaving"); setTimeout(done, 260); }
}
$("#wGo").addEventListener("click", closeWelcome);
$("#welcome").addEventListener("cancel", e => { e.preventDefault(); closeWelcome(); });

function start(data) {
  if (data && data.v === 1) S = Object.assign(fresh(), data);
  try { window.claude?.hot?.snapshot?.(() => S); } catch (e) {}
  renderView();
  Promise.race([connect(), new Promise(r => setTimeout(r, 1500))]).finally(() => setTimeout(maybeWelcome, 250));
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);

/* ---------- Gig Night, simpler (2026-12-20) ----------
   A band asks for kinds of pedals in plain words: a drive, a fuzz, a wah, a delay or a reverb. No years, countries or
   model names to know. You put up to four of your pedals on the board, first to last, and the score shows as you build:
   each pedal adds Tone, and the order changes the Crowd. Score = Tone x Crowd. Play runs the set and banks your stars.
   The whole gig fits on one screen; only your pedals scroll. Uses the helpers above (S, byId, famById, art, SFX, save, toast). */

const GIG_KIND = { ts: "drive", kl: "drive", rat: "drive", bm: "fuzz", ff: "fuzz", wah: "wah", dly: "delay", rv: "reverb" };
const GIG_KINDS = ["drive", "fuzz", "wah", "delay", "reverb"];
const GIG_KN = { drive: "Drive", fuzz: "Fuzz", wah: "Wah", delay: "Delay", reverb: "Reverb" };
const GIG_DAILY = 3;
const GIG_STAR_PARTS = [0, 5, 10, 20];   // total parts for 0, 1, 2 and 3 stars on one gig; better runs pay the difference
const GIG_STAR_AT = [0.35, 0.65, 0.9];   // stars at these shares of the best board you could build from the pedals you own (2026-12-20)
const GIG_TONE = { base: 10, main: 30, also: 15, tier: 3 };
const GIG_OFF = -1;                      // 2026-12-20: Crowd lost for each pedal of a kind the band didn't ask for, so the best board follows the brief

/* Band briefs. Bands and their names are made up. w: the kinds of pedal the sound wants, main first. */
const GIGS = [
  { id: "festfuzz", band: "The Velvet Static", sound: "festival fuzz", say: "Big, woolly fuzz with a wah on top, like the summer festivals of the late 60s.", w: ["fuzz", "wah"] },
  { id: "shoegaze", band: "Lowlight Choir", sound: "a shoegaze wall", say: "A wall of fuzz you can lie down in, washed in reverb.", w: ["fuzz", "reverb"] },
  { id: "bluesdrive", band: "Desert Kings", sound: "Texas blues", say: "A warm overdrive that sings on every bent note, with a wah for the solos.", w: ["drive", "wah"] },
  { id: "dub", band: "Glass Harbor", sound: "dub echoes", say: "Long echoes that feed back on themselves between the beats.", w: ["delay", "reverb"] },
  { id: "boutique", band: "The Copper Pennies", sound: "a clean boost", say: "Push the amp harder without changing its voice. Drive pedals only.", w: ["drive"] },
  { id: "arena", band: "Neon Lagoon", sound: "an 80s arena lead", say: "A singing lead with an echo behind every note.", w: ["drive", "delay"] },
  { id: "psychwah", band: "Mothwing", sound: "a psych wah freakout", say: "Vocal wah sweeps over a fuzz that's about to fall apart.", w: ["wah", "fuzz"] },
  { id: "doom", band: "Static Bloom", sound: "stoner doom", say: "Slow riffs and huge sustain. Fuzz first, then more dirt.", w: ["fuzz", "drive"] },
  { id: "ambient", band: "Harbour Lights", sound: "ambient swells", say: "Soft swells that fill the room without getting loud.", w: ["reverb", "delay"] },
  { id: "indie", band: "Paper Lanterns", sound: "indie crunch", say: "Crunchy chords that stay clear, with a bit of room around them.", w: ["drive", "reverb"] },
  { id: "surf", band: "The Riptides", sound: "surf twang", say: "Splashy reverb on every note, the wetter the better.", w: ["reverb"] },
  { id: "garage", band: "Brick Lane Riot", sound: "garage fuzz", say: "Raw, splatty fuzz and nothing polite.", w: ["fuzz"] },
  { id: "funk", band: "The Sunday Strut", sound: "a funky wah", say: "Choppy rhythm guitar with a wah that talks on every strum.", w: ["wah", "drive"] },
  { id: "echo", band: "The Tape Ghosts", sound: "slapback echo", say: "Quick echoes that make one guitar sound like two.", w: ["delay"] }
];

/* Venues each bend one rule. */
const VENUES = [
  { id: "club", n: "Small club", rule: "Three pedals at most.", max: 3 },
  { id: "fest", n: "Festival stage", rule: "Delays and reverbs add double Tone.", dbl: p => GIG_KIND[p.f] === "delay" || GIG_KIND[p.f] === "reverb" },
  { id: "pub", n: "Pub back room", rule: "Common and uncommon pedals add double Tone.", dbl: p => p.t <= 1 },
  { id: "basement", n: "Basement show", rule: "Fuzz Face first is worth double.", fuzzx: 2 },
  { id: "studio", n: "Studio session", rule: "No Crowd is lost for an awkward order.", soft: true },
  { id: "stadium", n: "Stadium", rule: "Room for five pedals.", max: 5 }
];

/* Order rules, in plain words. Each counts once per board. Secret ones stay hidden in the list until a board sets them off. */
const GIG_RULES = [
  { id: "fuzzfirst", n: "Fuzz Face first", v: 1, t: "A Fuzz Face first on the board, straight after the guitar, for a band that wants fuzz. Old fuzz like it wants the guitar's own signal." },
  { id: "wahdrive", n: "Wah before dirt", v: 1, t: "A wah with a drive or fuzz somewhere after it." },
  { id: "delaylast", n: "Echoes last", v: 1, t: "A delay or reverb at the end, nearest the amp." },
  { id: "mud", n: "Muddy echoes", v: -0.5, t: "A drive or fuzz after a delay or reverb blurs the echoes." },
  { id: "stack", n: "Stacked dirt", v: 0.5, secret: true, t: "A drive straight before another drive or a fuzz." },
  { id: "trail", n: "Echo into room", v: 0.5, secret: true, t: "A delay straight before a reverb." },
  { id: "line", n: "Family line", v: 1, secret: true, t: "A pedal and the one it came from, both on the board." },
  { id: "whole", n: "Their whole sound", v: 1, t: "Every kind of pedal the band asked for is on the board." },
  { id: "off", n: "Not their sound", v: GIG_OFF, each: true, t: "Each pedal of a kind the band didn't ask for." }
];
const gigRule = Object.fromEntries(GIG_RULES.map(r => [r.id, r]));
const gigMax = v => v.max || 4;
const gigKind = p => GIG_KIND[p.f];
const gigWants = g => g.w.map(k => GIG_KN[k]);

/* What one pedal adds to the Tone on this gig, before the order counts. */
function pedalTone(p, g, v) {
  const t = [{ v: GIG_TONE.base, why: "Stomp" }];
  const wi = g.w.indexOf(gigKind(p));
  if (wi === 0) t.push({ v: GIG_TONE.main, why: "The sound they want" });
  else if (wi > 0) t.push({ v: GIG_TONE.also, why: "Also wanted" });
  if (p.t) t.push({ v: GIG_TONE.tier * p.t, why: TIERS[p.t] });
  let n = t.reduce((s, x) => s + x.v, 0);
  if (v.dbl && v.dbl(p)) { t.push({ v: n, why: v.n }); n *= 2; }
  return { n, t };
}

/* Score one board. ids: pedal ids in order. Returns each pedal's steps, so the screen can play them back. */
function scoreChain(ids, g, v) {
  const ch = ids.map(id => byId[id]).filter(Boolean);
  const dirt = p => gigKind(p) === "drive" || gigKind(p) === "fuzz";
  const space = p => gigKind(p) === "delay" || gigKind(p) === "reverb";
  let tone = 0, crowd = 1;
  const steps = [], fired = [];
  ch.forEach((p, i) => {
    const c = [], next = ch[i + 1], after = ch.slice(i + 1);
    const pt = pedalTone(p, g, v);
    const add = (id, x) => { if (x < 0 && v.soft) return; if (fired.includes(id)) return; c.push({ v: x, rule: id }); fired.push(id); };
    if (!g.w.includes(gigKind(p))) c.push({ v: GIG_OFF, rule: "off" }); // every off-brief pedal counts, so it skips add()'s once-only check
    if (i === 0 && p.f === "ff" && g.w.includes("fuzz") && ch.length > 1) add("fuzzfirst", 1 * (v.fuzzx || 1)); // Fuzz Face family only, as the Board teaches, and only for a band that wants fuzz
    if (gigKind(p) === "wah" && after.some(dirt)) add("wahdrive", 1);
    if (space(p) && i === ch.length - 1 && ch.length > 1) add("delaylast", 1);
    if (space(p) && after.some(dirt)) add("mud", -0.5);
    if (gigKind(p) === "drive" && next && dirt(next)) add("stack", 0.5);
    if (gigKind(p) === "delay" && next && gigKind(next) === "reverb") add("trail", 0.5);
    if (ch.some(q => q !== p && (q.p === p.id || p.p === q.id))) add("line", 1);
    if (g.w.length > 1 && g.w.every(k => ch.slice(0, i + 1).some(q => gigKind(q) === k))) add("whole", 1);
    tone += pt.n;
    crowd = Math.max(0.5, crowd + c.reduce((s, x) => s + x.v, 0));
    steps.push({ id: p.id, tone: pt.n, tparts: pt.t, crowd: c, toneSoFar: tone, crowdSoFar: crowd });
  });
  return { steps, tone, crowd, score: Math.round(tone * crowd), fired };
}

const gigPar = {}, GIG_PAR_PER_FAM = 5;
/* The best score a board of the given pedals could reach (every pedal if none given), by a beam search over ordered boards.
   2026-12-20 (design review): the star lines come from the pedals you own, so a new collection can still reach 3 stars. */
function bestPossible(g, v, pool) {
  const list = (pool && pool.length ? pool : P.pedals).slice().sort((a, b) => a.id < b.id ? -1 : 1); // same order every time, so the same pedals give the same par
  const key = g.id + ":" + v.id + ":" + list.length + ":" + seedOf(list.map(p => p.id).join());
  if (gigPar[key]) return gigPar[key];
  // only the strongest few pedals of each family can be on a best board, so search those (same result, far fewer steps)
  const top = {};
  for (const p of list) (top[p.f] = top[p.f] || []).push(p);
  const ids = Object.values(top).flatMap(ps => ps.map(p => ({ p, n: pedalTone(p, g, v).n })).sort((a, b) => b.n - a.n).slice(0, GIG_PAR_PER_FAM).map(x => x.p.id));
  const max = Math.min(gigMax(v), ids.length);
  let beam = [[]], best = { score: 0, ids: [] };
  for (let d = 0; d < max; d++) {
    const next = [];
    for (const ch of beam) for (const id of ids) {
      if (ch.includes(id)) continue;
      const c = [...ch, id], r = scoreChain(c, g, v);
      next.push({ c, s: r.score + r.tone * 0.5 });
      if (r.score > best.score) best = { score: r.score, ids: c };
    }
    next.sort((a, b) => b.s - a.s);
    beam = next.slice(0, 30).map(x => x.c);
  }
  return gigPar[key] = best;
}
const starLines = (g, v) => { const b = bestPossible(g, v, P.pedals.filter(p => S.owned[p.id])).score; return GIG_STAR_AT.map(f => Math.max(5, Math.round(b * f / 5) * 5)); };
const starsFor = (score, lines) => lines.filter(x => score >= x).length;

/* Today's three gigs, the same for the whole day, each at a different venue. */
function todaysGigs(day) {
  const r = rng(seedOf("gig2:" + day));
  const gs = [...GIGS], vs = [...VENUES], out = [];
  for (let i = 0; i < GIG_DAILY; i++) {
    const g = gs.splice(Math.floor(r() * gs.length), 1)[0];
    const v = vs.splice(Math.floor(r() * vs.length), 1)[0];
    out.push({ g, v });
  }
  return out;
}

gigUI();

/* ---------- the Gig Night screens ---------- */
function gigUI() {
const GV = $("#gigs");
const GA = document.createElement("div"); GA.id = "gigArena"; GA.hidden = true; GA.setAttribute("role", "region"); GA.setAttribute("aria-label", "Gig");
document.body.appendChild(GA);
const G = { open: -1, pick: -1, playing: false, res: null, help: false, fam: "", t: [] };
function arena(on) { GA.hidden = !on; document.body.classList.toggle("gigon", on); }

// today's state; a new day brings new gigs and clears stars, but secrets found stay found
function gigDay() {
  const d = today();
  if (!S.gig || typeof S.gig !== "object") S.gig = { d: "", f: {} };
  if (S.gig.d !== d) S.gig = { d, best: [0, 0, 0], stars: [0, 0, 0], ch: [[], [], []], enc: 0, f: S.gig.f || {} };
  if (!Array.isArray(S.gig.ch)) S.gig.ch = [[], [], []];
  if (!S.gig.f) S.gig.f = {};
  return S.gig;
}
const dayGigs = () => { const d = gigDay(); return todaysGigs(d.d + (d.r ? ":" + d.r : "")); }; // r: tester re-rolls only
const ownedPedals = () => P.pedals.filter(p => S.owned[p.id]);
const starRow = n => `<span class="gstars" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
const wantChips = (g, cls = "") => g.w.map((k, i) => `<span class="gwk${i ? "" : " main"} ${cls}">${GIG_KN[k]}</span>`).join("");
const wantWords = g => { const a = g.w.map(k => "a " + GIG_KN[k].toLowerCase()); return a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0]; };
const shortName = p => p.n.replace(/\s*\([^)]*\)\s*$/, "").replace(/^(Electro-Harmonix|Ibanez|Dunlop|Boss|Vox|Maestro|Roland|Klon|Sovtek|Arbiter|Dallas-Arbiter|Thomas Organ|Morley|Fender|Strymon|Danelectro|DOD|Arion|Grampian|Premier|Pro Co|Watkins|Binson|MXR|Wampler|Behringer|NUX|DigiTech|J\. Rockett|Way Huge|Analogman|Fulltone|Colorsound|Ace Tone|Sola Sound|Maxon|EarthQuaker Devices|Blackout Effectors|Jen)\s+/, "");
function clearTimers() { G.t.forEach(clearTimeout); G.t = []; }
const later = (fn, ms) => G.t.push(setTimeout(fn, ms));
const crowdFmt = x => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, "");

/* the list of tonight's three gigs: one short screen */
function render() {
  if (!GV) return;
  gigDay();
  if (G.open >= 0) return renderGig();
  arena(false); clearTimers(); G.playing = false; G.res = null; G.pick = -1;
  const day = dayGigs(), st = S.gig.stars, total = st.reduce((a, b) => a + b, 0), earned = st.reduce((a, n) => a + GIG_STAR_PARTS[n], 0);
  const have = ownedPedals().length;
  GV.innerHTML = `<a class="gback small" href="#play">‹ Play</a><p class="eyebrow">Tonight's gigs</p><div class="sechead"><h2>Gig Night</h2><p class="muted">Each band asks for a kind of sound, like a fuzz or a delay. Put up to four of your pedals on the board and play the set.</p></div>` +
    (have ? "" : `<div class="gempty"><p>You need pedals to play a gig. Open a box and come back with your first pulls.</p><a class="btn" href="#packs">Open a box</a></div>`) +
    `<div class="gtix">` + day.map(({ g, v }, i) => `<button class="gticket" data-gig="${i}" ${have ? "" : "disabled"}>` +
      `<span class="gvenue">${esc(v.n)}<small>${esc(v.rule)}</small></span>` +
      `<span class="gband">${esc(g.band)}</span><span class="gsound">wants ${esc(g.sound)}</span>` +
      `<span class="gwants">${wantChips(g)}</span>` +
      `<span class="gfoot">${starRow(st[i])}<span class="small muted">${S.gig.best[i] ? "Best " + S.gig.best[i].toLocaleString() : "Not played yet"}</span></span></button>`).join("") + `</div>` +
    `<div class="gday"><div class="row" style="justify-content:space-between"><span><b>${total} of 9 stars</b> today · ${earned} parts earned</span><span class="small muted">${S.gig.enc ? "Encore box earned" : "9 stars brings a box"}</span></div><div class="progress"><i style="width:${total / 9 * 100}%"></i></div><p class="small muted" style="margin:8px 0 0">Stars pay parts: 5 for one, 10 for two, 20 for three. Only your best counts. New gigs at midnight.</p></div>`;
}

/* one gig, on one screen: the brief, the score, the board, then your pedals (the only part that scrolls) */
function renderGig() {
  const { g, v } = dayGigs()[G.open], i = G.open, ch = S.gig.ch[i] = (S.gig.ch[i] || []).filter(id => S.owned[id]).slice(0, gigMax(v));
  arena(true);
  const lines = starLines(g, v), top = lines[2] * 1.15, r = scoreChain(ch, g, v), live = !G.playing && !G.res;
  const own = ownedPedals().map(p => ({ p, n: pedalTone(p, g, v).n, wi: g.w.indexOf(gigKind(p)) }));
  const kinds = GIG_KINDS.filter(k => own.some(o => gigKind(o.p) === k));
  const wanted = own.filter(o => o.wi >= 0);
  if (!G.fam || (G.fam === "want" && !wanted.length) || (G.fam !== "want" && G.fam !== "all" && !kinds.includes(G.fam))) G.fam = wanted.length ? "want" : "all";
  const list = own.filter(o => G.fam === "all" || (G.fam === "want" ? o.wi >= 0 : gigKind(o.p) === G.fam))
    .sort((a, b) => ((a.wi < 0) - (b.wi < 0)) || (a.wi - b.wi) || (b.n - a.n) || a.p.n.localeCompare(b.p.n));
  // 2026-12-20 (design review): while you build, only Tone shows; the Crowd, the score and the stars are the payoff when you play
  const done = G.res && G.res.r, tot = done ? done.score : 0, tone = live ? r.tone : done ? done.tone : 0, crowd = done ? done.crowd : 1;
  const chips = "";
  const tip = !ch.length ? "Tap your pedals below to put them on the board, guitar first. Green ones are what the band wants." :
    G.pick >= 0 ? "Tap another slot to swap, or the same one to take it off." : "The order changes the Crowd, and you'll see how they react when you play. Try a Fuzz Face first, or a delay or reverb last.";
  GA.innerHTML =
    `<div class="gatop"><button class="btn small ghost" id="gBack">All gigs</button><span class="gard">Gig ${i + 1} of ${GIG_DAILY} ${starRow(S.gig.stars[i])}</span><button class="btn small ghost gq" id="gHelp" aria-label="How scoring works">?</button></div>` +
    `<div class="gabrief"><div class="gabl"><small>${esc(v.n)} · ${esc(v.rule)}</small><b>${esc(g.band)}</b><span>${esc(g.say)}</span></div><div class="gabw"><small>Wants</small>${wantChips(g)}</div></div>` +
    `<div class="gascore"><div class="gnums"><span><small>Tone</small><b id="gTone">${tone}</b></span><i>×</i><span><small>Crowd</small><b id="gCrowd">${live ? "?" : crowdFmt(crowd)}</b></span><i>=</i><span class="gtot"><small>Score</small><b id="gTot">${live ? "?" : tot.toLocaleString()}</b></span></div>` +
    `<div class="gtrack"><i id="gFill" style="width:${Math.min(100, tot / top * 100)}%"></i>${lines.map((x, k) => `<span class="gmark${tot >= x ? " hit" : ""}" style="left:${x / top * 100}%"><em>${"★".repeat(k + 1)} ${x.toLocaleString()}</em></span>`).join("")}</div></div>` +
    `<div class="gboard${G.playing ? " live" : ""}" style="--n:${gigMax(v)}"><span class="gend">Guitar</span><span class="gend amp">Amp</span><div class="gslots">` +
    Array.from({ length: gigMax(v) }, (_, k) => { const p = byId[ch[k]];
      return `<button class="gslot${p ? " full t" + p.t : ""}${G.pick === k ? " pick" : ""}${p && g.w.includes(gigKind(p)) ? " fit" : ""}" data-slot="${k}" aria-label="${p ? `Slot ${k + 1}: ${esc(p.n)}` : `Slot ${k + 1}, empty`}">` +
        (p ? `<span class="gart">${art(p)}</span><span class="gnm">${esc(shortName(p))}</span>` : `<span class="gnum">${k + 1}</span>`) + `<span class="gpop"></span></button>`; }).join("") +
    `</div></div>` +
    `<div class="garules" id="gRules">${chips || `<span class="gtip">${tip}</span>`}</div>` +
    `<div class="gafams"><button data-fam="want" class="${G.fam === "want" ? "on" : ""}" ${wanted.length ? "" : "disabled"}>Wanted <b>${wanted.length}</b></button><button data-fam="all" class="${G.fam === "all" ? "on" : ""}">All</button>` +
      kinds.map(k => `<button data-fam="${k}" class="${G.fam === k ? "on" : ""}">${GIG_KN[k]}</button>`).join("") + `</div>` +
    `<div class="gagrid" id="gGrid">${list.map(({ p, n, wi }) => `<button class="gtile t${p.t}${ch.includes(p.id) ? " used" : ""}${wi === 0 ? " want main" : wi > 0 ? " want" : ""}" data-id="${p.id}" aria-label="${esc(p.n)}, ${GIG_KN[gigKind(p)]}, adds ${n} Tone${ch.includes(p.id) ? ", on the board" : ""}">` +
      `<span class="gart">${art(p)}</span><b class="gtn">+${n}</b><span class="gnm">${esc(shortName(p))}</span><span class="gkind">${GIG_KN[gigKind(p)]}</span></button>`).join("")}</div>` +
    `<div class="gaact"><button class="btn" id="gPlay" ${ch.length && !G.playing ? "" : "disabled"}>${G.playing ? "Playing…" : "Play the gig"}</button><button class="btn ghost" id="gClear" ${ch.length && !G.playing ? "" : "disabled"}>Clear</button></div>` +
    (G.res ? resultHTML(G.res) : "") + (G.help ? helpHTML(g, v) : "");
}
function helpHTML(g, v) {
  const f = S.gig.f, secrets = GIG_RULES.filter(r => r.secret), found = secrets.filter(r => f[r.id]).length;
  return `<div class="gahelp" id="gHelpBox"><div class="gahb"><b>How a gig scores</b>` +
    `<p><b>Tone</b> is what each pedal adds: 10 to start, +30 if it's the kind of pedal the band wants most, +15 for the second kind they want, and +3 for each step of rarity. The number on each of your pedals is its Tone here.</p>` +
    `<p><b>Crowd</b> starts at 1 and changes with the order. You see the crowd react, and your score and stars, when you play. Your score is Tone times Crowd. Stars come from the best board you could build from the pedals you own, so a small collection can still reach 3. Each rule counts once, except Not their sound, which counts for every pedal the band didn't ask for.</p><ul>` +
    GIG_RULES.map(r => r.secret && !f[r.id] ? `<li class="gsecret"><b>Secret combo</b> Not found yet.</li>` : `<li><b>${esc(r.n)} ${r.v > 0 ? "+" : ""}${crowdFmt(r.v)}</b> ${esc(r.t)}</li>`).join("") +
    `</ul><p class="small muted">${found} of ${secrets.length} secret combos found. Tonight's venue: ${esc(v.n)}, ${esc(v.rule.toLowerCase())}</p><button class="btn" id="gHelpX">Got it</button></div></div>`;
}
function resultHTML(x) {
  const { r, stars, pay, encore, fresh, best, next } = x;
  return `<div class="gares${stars === 3 ? " win" : ""}"><div class="garb">${starRow(stars)}<b class="gfinal">${r.score.toLocaleString()}</b>` +
    `<p>${stars === 3 ? "The crowd went wild." : stars === 2 ? "A solid set. The band would book you again." : stars === 1 ? "You got through the set." : "A quiet night. Try more of the pedals the band wants."}` +
    `${best ? " New best for this gig." : ""}${pay ? ` <b>+${pay} parts.</b>` : ""}${encore ? " <b>9 stars today: a box is waiting in Boxes.</b>" : ""}</p>` +
    (fresh.length ? `<p class="gfound">${fresh.map(id => `<b>Secret combo found: ${esc(gigRule[id].n)}.</b> ${esc(gigRule[id].t)}`).join("<br>")}</p>` : "") +
    (next ? `<p class="small muted">${"★".repeat(next.k + 1)} at ${next.x.toLocaleString()}.</p>` : "") +
    `<div class="row"><button class="btn" id="gAgain">Change the board</button><button class="btn ghost" id="gNext">Next gig</button></div></div></div>`;
}

/* ---------- building the board ---------- */
function chain() { return S.gig.ch[G.open]; }
function addPedal(id) {
  const { v } = dayGigs()[G.open], ch = chain();
  if (ch.includes(id)) { ch.splice(ch.indexOf(id), 1); G.pick = -1; SFX.click(); save(); renderGig(); return; }
  if (ch.length >= gigMax(v)) { toast(v.max && v.max < 4 ? `${v.n}: ${v.rule.toLowerCase()}` : "The board is full. Tap a pedal on it to take it off."); return; }
  ch.push(id); G.pick = -1; SFX.play("deal", { gain: 0.5, vary: 0.05 }); buzz(6); save();
  const keep = $("#gGrid") ? $("#gGrid").scrollTop : 0; renderGig(); if ($("#gGrid")) $("#gGrid").scrollTop = keep;
  const sl = GA.querySelectorAll(".gslot")[ch.length - 1]; if (sl && !RM.matches) sl.classList.add("drop");
}
function slotTap(k) {
  const ch = chain();
  if (G.pick < 0) { if (!ch[k]) return; G.pick = k; SFX.click(); renderGig(); return; }
  if (G.pick === k) { ch.splice(k, 1); G.pick = -1; SFX.click(); save(); renderGig(); return; }
  const a = G.pick;
  if (k >= ch.length) { const [x] = ch.splice(a, 1); ch.push(x); } else [ch[a], ch[k]] = [ch[k], ch[a]];
  G.pick = -1; SFX.play("flip", { gain: 0.5, vary: 0.05 }); save(); renderGig();
}
const keepScroll = fn => { const t = $("#gGrid") ? $("#gGrid").scrollTop : 0; fn(); if ($("#gGrid")) $("#gGrid").scrollTop = t; };
const onClick = e => {
  const t = e.target;
  if (t.closest("#gBack")) { clearTimers(); G.open = -1; G.pick = -1; G.playing = false; G.res = null; G.help = false; SFX.click(); render(); scrollTo({ top: 0 }); return; }
  const tk = t.closest("[data-gig]");
  if (tk && !tk.disabled) { G.open = +tk.dataset.gig; G.pick = -1; G.res = null; G.fam = ""; SFX.click(); renderGig(); return; }
  if (G.help) { if (t.closest("#gHelpX") || !t.closest(".gahb")) { G.help = false; keepScroll(renderGig); } return; }
  if (t.closest("#gHelp")) { G.help = true; SFX.click(); keepScroll(renderGig); return; }
  if (G.playing) return;
  if (G.res) {
    if (t.closest("#gNext")) { G.res = null; G.open = (G.open + 1) % GIG_DAILY; G.fam = ""; SFX.click(); renderGig(); return; }
    if (t.closest("#gAgain") || !t.closest(".garb")) { G.res = null; SFX.click(); keepScroll(renderGig); }
    return;
  }
  const f = t.closest("[data-fam]"); if (f && !f.disabled) { G.fam = f.dataset.fam; SFX.click(); renderGig(); return; }
  const tile = t.closest(".gtile"); if (tile) { addPedal(tile.dataset.id); return; }
  const sl = t.closest(".gslot"); if (sl) { keepScroll(() => slotTap(+sl.dataset.slot)); return; }
  if (t.closest("#gClear")) { S.gig.ch[G.open] = []; G.pick = -1; SFX.click(); save(); keepScroll(renderGig); return; }
  if (t.closest("#gPlay")) { play(); return; }
};
GV && GV.addEventListener("click", onClick); GA.addEventListener("click", onClick);

/* ---------- play: each pedal lights in turn and adds to the score ---------- */
function countTo(el, to, ms, fmt = x => Math.round(x).toLocaleString()) {
  if (!el) return; const from = parseFloat(el.dataset.v || "0"), t0 = performance.now();
  el.dataset.v = to;
  if (RM.matches || ms <= 0) { el.textContent = fmt(to); return; }
  const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function play() {
  const { g, v } = dayGigs()[G.open], ch = chain(); if (!ch.length || G.playing) return;
  clearTimers(); G.playing = true; G.pick = -1; keepScroll(renderGig);
  const r = scoreChain(ch, g, v), lines = starLines(g, v), top = lines[2] * 1.15;
  const slots = [...GA.querySelectorAll(".gslot")], beat = RM.matches ? 260 : 750;
  ["gTone", "gCrowd", "gTot"].forEach(id => { const el = $("#" + id); el.dataset.v = id === "gCrowd" ? 1 : 0; });
  $("#gRules").innerHTML = "";
  r.steps.forEach((s, k) => later(() => {
    const el = slots[k];
    slots.forEach(x => x.classList.remove("now"));
    el.classList.add("on", "now");
    SFX.clank(0.8); buzz(8);
    el.querySelector(".gpop").innerHTML = [`<b class="pt">+${s.tone}</b>`, ...s.crowd.map(c => `<b class="${c.v < 0 ? "gpc neg" : "gpc"}">${c.v > 0 ? "+" : ""}${crowdFmt(c.v)}×</b>`)].join("");
    countTo($("#gTone"), s.toneSoFar, beat * 0.6);
    if (s.crowd.length) later(() => { countTo($("#gCrowd"), s.crowdSoFar, beat * 0.4, crowdFmt); SFX.pop(); const c = $("#gCrowd").parentNode; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }, beat * 0.35);
    countTo($("#gTot"), s.toneSoFar * s.crowdSoFar, beat * 0.8);
    $("#gFill").style.width = Math.min(100, s.toneSoFar * s.crowdSoFar / top * 100) + "%";
    GA.querySelectorAll(".gmark").forEach((m, j) => m.classList.toggle("hit", s.toneSoFar * s.crowdSoFar >= lines[j]));
    $("#gRules").insertAdjacentHTML("beforeend", s.crowd.map(c => `<span class="grc${c.v < 0 ? " neg" : ""}">${esc(gigRule[c.rule].n)} ${c.v > 0 ? "+" : ""}${crowdFmt(c.v)}</span>`).join(""));
  }, 300 + k * beat));
  later(() => finish(r, lines), 300 + r.steps.length * beat + (RM.matches ? 0 : 200));
}
function finish(r, lines) {
  const i = G.open, d = S.gig, stars = starsFor(r.score, lines), old = d.stars[i], wasBest = d.best[i];
  const fresh = [...new Set(r.fired)].filter(id => gigRule[id] && gigRule[id].secret && !d.f[id]);
  fresh.forEach(id => d.f[id] = 1);
  let pay = 0, encore = false;
  if (stars > old) { pay = GIG_STAR_PARTS[stars] - GIG_STAR_PARTS[old]; d.stars[i] = stars; S.parts += pay; }
  if (r.score > wasBest) d.best[i] = r.score;
  if (!d.enc && d.stars.every(n => n === 3)) { d.enc = 1; S.packs += 1; encore = true; }
  save(); stats();
  const k = lines.findIndex(x => x > r.score);
  G.playing = false; G.res = { r, stars, pay, encore, fresh, best: r.score > wasBest && wasBest > 0, next: k >= 0 ? { k, x: lines[k] } : null };
  keepScroll(renderGig);
  if (stars) { SFX.tier(Math.min(4, stars + (stars === 3 ? 1 : 0))); buzz(stars === 3 ? [20, 40, 20] : 15); }
  else SFX.click();
  if (stars === 3 && !RM.matches) burst("var(--t4)");
  else if (fresh.length && !RM.matches) burst("var(--t3)");
}

window.renderGigs = () => { if (G.playing) return; render(); };
window.gigSummary = () => { if (!S) return null; const d = gigDay(); return { stars: d.stars.reduce((a, b) => a + b, 0), day: dayGigs() }; };
addEventListener("hashchange", () => { if (location.hash !== "#gigs") { clearTimers(); G.playing = false; G.res = null; G.help = false; G.open = -1; arena(false); } });
if (location.hash === "#gigs") render();
window.resetGigs = () => { clearTimers(); G.open = -1; G.pick = -1; G.playing = false; G.res = null; G.help = false; arena(false); };
if (location.hash === "#play") renderPlay(); // the Gig Night card on Play needs this module, which loads after the first draw
}

/* ---------- Battle of the Bands: a best-of-three row battle against a computer band ----------
   Power comes from rarity, each family has one power, a parent and child on the same side both get a bonus,
   and each round's venue bends one rule. Bands and their names are made up. */
const BB_POW = [2, 4, 6, 8, 10];                       // power by rarity: Common to Legendary
const BB_ROW = { ts: 0, kl: 0, rat: 0, bm: 1, ff: 1, wah: 2, dly: 2, rv: 2 };
const BB_ROWS = ["Drive", "Fuzz", "Effects"];
/* 2026-12-20 stage look: each row has its own wave icon (soft clip, hard square, fading repeats) and its own colour and texture in CSS (.r0 .r1 .r2) */
const BB_RICON = ["M1 7C2 3 3.5 2.5 5 2.5h1c1.5 0 1.5 7 3 7h1c1.5 0 2.5-.5 3.5-4.5", "M1 6V2h3.5v8H8V2h3.5v8H15V6", "M1 6Q2.5 0 4 6T7 6Q8 3.4 9 6t2 0q.7-1.4 1.4 0t1.3 0H15"];
const bbRicon = r => `<i class="bbri" aria-hidden="true"><svg viewBox="0 0 16 12"><path d="${BB_RICON[r]}"/></svg></i>`;
/* a small line icon for each ability, shown on hand cards (2026-12-20) */
const BB_ICON = {
  boost: "M6 10V2M3 5l3-3 3 3", lift: "M3 7l3-3 3 3M3 11l3-3 3 3", stack: "M2 3h8M2 6h8M2 9h8", clean: "M6 1.5l4 1.5v3c0 2.5-2 4-4 4.5C4 10 2 8.5 2 6V3z",
  encore: "M3 2h5v8H3zM10 5v4M8 7h4", wall: "M1.5 3h9v6h-9zM1.5 6h9M6 3v3M4 6v3M8 6v3", first: "M4.5 3.5L6.5 2v8M4.5 10h4", squeal: "M1 6l2-3 2 6 2-6 2 6 2-3",
  grow: "M2 10c3 0 6-3 8-8M7 2h3v3", blowout: "M6 1v3M6 8v3M1 6h3M8 6h3M2.5 2.5l2 2M7.5 7.5l2 2M9.5 2.5l-2 2M4.5 7.5l-2 2", sweep: "M1 8c2-5 4-5 5 0s3 5 5 0",
  echo: "M3 3a4.5 4.5 0 0 1 0 6M6 2a6 6 0 0 1 0 8M9 1a7.5 7.5 0 0 1 0 10", tempo: "M4 10h4L6.5 2h-1zM6 7l3-4", reissue: "M9.5 4A4 4 0 1 0 10 7M10 1.5V4H7.5"
};
const bbIcon = id => { const d = BB_ICON[BB_AB[id]]; return d ? `<span class="bbai" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="${d}"/></svg></span>` : ""; };
/* the families in one row, as words: "Tube Screamer, Klon and RAT" */
const bbRowFams = r => { const n = Object.keys(BB_ROW).filter(f => BB_ROW[f] === r).map(f => esc(famById[f].n)); return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n.join(""); };
const BB_DECK = 15, BB_HAND = 8, BB_DRAW = [0, 2, 1], BB_SWAP = 2, BB_LEG = 2, BB_KIN = 2, BB_TO_RANK = 3;
const BB_RANKS = ["Open mic", "Pub gig", "Club night", "Theatre tour", "Headliner"];
const BB_WIN_PARTS = [10, 15, 20, 25, 30];
/* 2026-12-20 (design review): a deck's base power has a budget, so cheaper cards earn their place; band decks fit it too.
   Battles pay full parts for the first wins of the day, then a little, so Battle stays in step with the other daily rewards. */
const BB_BUDGET = 100, BB_FULL_WINS = 3, BB_LATE_PARTS = 3;
const bbPower = ids => ids.reduce((s, id) => s + BB_POW[byId[id].t], 0);
const bbFits = (ids, add) => bbPower(ids) + (add ? BB_POW[byId[add].t] : 0) + BB_POW[0] * Math.max(0, BB_DECK - ids.length - (add ? 1 : 0)) <= BB_BUDGET;
/* every card has one ability. Each family draws from its own small set, and rarer pedals get the stronger ones */
const BB_ABS = {
  boost:  { n: "Boost", t: "Adds 1 to the other cards in its row." },
  lift:   { n: "Lift", t: "Adds 2 to the strongest other card in its row." },
  stack:  { n: "Stack", t: "Gets 2 for each other card of its family in its row." },
  clean:  { n: "Clean signal", t: "A venue rule that takes power away doesn't touch its row." },
  encore: { n: "Encore", t: "Draw a card when you play it." },
  wall:   { n: "Wall", t: "Gets 1 for each card already in its row when played." },
  first:  { n: "First in", t: "Gets 3 while it's the first card in its row." },
  squeal: { n: "Squeal", t: "Takes 2 off every band card in the same row." },
  grow:   { n: "Swell", t: "Gets 1 each time you play another card this round." },
  blowout:{ n: "Blow out", t: "Knocks out the band's strongest card in the same row, unless it's a legendary." },
  sweep:  { n: "Sweep", t: "Doubles the base power of your strongest card on the board." },
  echo:   { n: "Echo", t: "Copies the base power of the last card you played this round." },
  tempo:  { n: "Tap tempo", t: "The next card you play this round gets +3." },
  reissue:{ n: "Reissue", t: "Brings back a card you played in an earlier round." }
};
/* by family: [Common and Uncommon, Rare and Epic, Legendary] */
const BB_POOL = {
  ts:  [["boost", "stack"], ["boost", "stack", "clean", "encore"], ["encore"]],
  kl:  [["lift", "clean"], ["lift", "encore", "clean"], ["lift"]],
  bm:  [["wall", "stack"], ["wall", "squeal", "stack", "blowout"], ["blowout"]],
  ff:  [["first", "grow"], ["first", "squeal", "grow", "blowout"], ["squeal"]],
  wah: [["sweep", "grow"], ["sweep", "tempo", "grow"], ["sweep"]],
  dly: [["echo", "tempo"], ["echo", "tempo", "reissue"], ["reissue"]],
  rat: [["boost", "wall"], ["wall", "squeal", "boost", "blowout"], ["blowout"]],
  rv:  [["grow", "clean"], ["grow", "clean", "echo"], ["grow"]]
};
const BB_AB = {};
P.pedals.forEach(p => {
  const pool = BB_POOL[p.f][p.t >= 4 ? 2 : p.t >= 2 ? 1 : 0];
  BB_AB[p.id] = pool[seedOf("bbab:" + p.id) % pool.length];
});
const bbAb = id => BB_AB[id];
const bbAbOf = p => BB_ABS[BB_AB[p.id]];
/* venue rules apply to both sides; a rule that takes power away skips legendaries, but boosts reach them */
const BB_VENUES = [
  { id: "basement", n: "Basement show", t: "The Fuzz row counts double.", dbl: 1 },
  { id: "festival", n: "Festival stage", t: "The Effects row counts double.", dbl: 2 },
  { id: "blues", n: "Blues bar", t: "The Drive row counts double.", dbl: 0 },
  { id: "noise", n: "Noise complaint", t: "Fuzz cards count 1 each.", flat: 1 },
  { id: "unplugged", n: "Unplugged night", t: "Drive cards count 1 each.", flat: 0 },
  { id: "vintage", n: "Vintage night", t: "Pedals first made before 1980 get +2.", vintage: 1 },
  { id: "small", n: "Small stage", t: "Each row holds three cards.", cap: 3 },
  { id: "echo", n: "Echo chamber", t: "Delays echo twice.", echo: 2 },
  { id: "open", n: "Open mic", t: "No special rules tonight." }
];
const BB_BANDS = [
  { id: "velvet", n: "The Velvet Static", lean: ["ff", "wah"], say: "Leans on Fuzz Faces and wah." },
  { id: "lowlight", n: "Lowlight Choir", lean: ["bm", "dly"], say: "Walls of Big Muff and long echoes." },
  { id: "desert", n: "Desert Kings", lean: ["ts", "wah"], say: "Tube Screamers and a talking wah." },
  { id: "harbor", n: "Glass Harbor", lean: ["dly", "kl"], say: "Echo after echo, lifted by a Klon." },
  { id: "copper", n: "The Copper Pennies", lean: ["kl", "ts"], say: "Stacks of drive pedals." },
  { id: "static", n: "Static Bloom", lean: ["bm", "ff"], say: "All fuzz, all night." },
  { id: "lanterns", n: "Paper Lanterns", lean: ["kl", "bm"], say: "Clean boosts into a wall of fuzz." },
  { id: "riot", n: "Brick Lane Riot", lean: ["ff", "bm"], say: "Loud, early and very fuzzy." },
  { id: "strut", n: "The Sunday Strut", lean: ["wah", "ts"], say: "Funky wah over a light drive." },
  { id: "ghosts", n: "The Tape Ghosts", lean: ["dly", "ff"], say: "Old fuzz through old tape echoes." },
  { id: "tide", n: "The Spring Tide", lean: ["rv", "dly"], say: "Spring reverb on everything, and echoes behind it." },
  { id: "rats", n: "Basement Rats", lean: ["rat", "bm"], say: "Distortion first, then more fuzz." }
];
const bbPow = p => BB_POW[p.t];
const bbKin = (id, ids) => { const p = byId[id]; return ids.some(o => o !== id && (o === p.p || byId[o].p === id)); };

/* the value of every card on one side, and the side's total, under a venue */
function bbScore(side, v) {
  const ids = side.flat().map(c => c.id), rows = [], vals = [];
  let total = 0;
  side.forEach((row, r) => {
    const pre = row.map((c, i) => { const p = byId[c.id], a = bbAb(c.id); let x = bbPow(p) + c.b;
      if (a === "first" && i === 0) x += 3;
      if (a === "stack") x += 2 * row.filter(o => o !== c && byId[o.id].f === p.f).length;
      if (bbKin(c.id, ids)) x += BB_KIN; return x; });
    const x = pre.slice();
    row.forEach((c, j) => {
      const a = bbAb(c.id);
      if (a === "boost") row.forEach((_, i) => { if (i !== j) x[i] += 1; });
      if (a === "lift") { let best = -1; pre.forEach((y, i) => { if (i !== j && (best < 0 || y > pre[best])) best = i; }); if (best >= 0) x[best] += 2; }
    });
    const clean = row.some(c => bbAb(c.id) === "clean");
    let sum = 0;
    row.forEach((c, i) => {
      const p = byId[c.id], leg = p.t === 4;
      let y = x[i];
      // 2026-12-20: legendaries and Clean signal only dodge the rule that takes power away (flat); boosts reach them too
      if (v.vintage && p.y && p.y < 1980) y += 2; if (v.flat === r && !leg && !clean) y = 1; if (v.dbl === r) y *= 2;
      y = Math.max(0, y);
      vals.push(y); c.v = y; sum += y;
    });
    rows.push(sum); total += sum;
  });
  return { rows, total };
}
const bbCap = (v, row) => v.cap && row.length >= v.cap;

/* play one card for one side; returns what the card did, for the log */
function bbPlay(m, who, k) {
  const id = m.hand[who][k], p = byId[id], a = bbAb(id), r = BB_ROW[p.f], v = m.venues[m.round], side = m.board[who], row = side[r];
  const foe = m.board[bbOther(who)], frow = foe[r];
  if (bbCap(v, row)) return null;
  m.hand[who].splice(k, 1);
  const c = { id, b: 0 }, did = { id, who, r, a };
  side.forEach(rw => rw.forEach(o => { if (bbAb(o.id) === "grow") { o.b += 1; did.grew = (did.grew || 0) + 1; } }));
  if (m.next && m.next[who]) { c.b += m.next[who]; did.tempoed = m.next[who]; m.next[who] = 0; }
  if (a === "wall") c.b += row.length;
  if (a === "echo") { const e = (m.last[who] || 0) * (p.f === "dly" ? (v.echo || 1) : 1); c.b += e; did.echo = e; } // Echo chamber doubles delays only
  row.push(c);
  if (a === "sweep") {
    bbScore(side, v);
    let tgt = null; side.forEach(rw => rw.forEach(o => { if (o !== c && (!tgt || o.v > tgt.v)) tgt = o; }));
    if (tgt) { const add = bbPow(byId[tgt.id]); tgt.b += add; did.sweep = { id: tgt.id, add }; }
  }
  if (a === "squeal" && frow.length) { frow.forEach(o => { o.b -= 2; }); did.squeal = frow.length; }
  if (a === "blowout" && frow.some(o => byId[o.id].t < 4)) { // 2026-12-20: legendaries can't be knocked out
    bbScore(foe, v);
    let t = -1; frow.forEach((o, i) => { if (byId[o.id].t < 4 && (t < 0 || o.v > frow[t].v)) t = i; });
    did.ko = frow.splice(t, 1)[0].id;
  }
  if (a === "tempo") { m.next = m.next || { me: 0, ai: 0 }; m.next[who] = 3; did.tempo = 1; }
  if (a === "encore" && m.deck[who].length) { m.hand[who].push(m.deck[who].shift()); did.drew = 1; }
  if (a === "reissue" && m.used && m.used[who] && m.used[who].length) { const u = m.used[who]; did.back = u.splice(Math.floor(Math.random() * u.length), 1)[0]; m.hand[who].push(did.back); }
  m.last[who] = bbPow(p);
  return did;
}
const bbOther = w => w === "me" ? "ai" : "me";
function bbClone(m) { return { ...m, next: { ...(m.next || {}) }, used: { me: (m.used && m.used.me || []).slice(), ai: (m.used && m.used.ai || []).slice() }, deck: { me: m.deck.me.slice(), ai: m.deck.ai.slice() }, hand: { me: m.hand.me.slice(), ai: m.hand.ai.slice() }, board: { me: m.board.me.map(r => r.map(c => ({ ...c }))), ai: m.board.ai.map(r => r.map(c => ({ ...c }))) }, last: { ...m.last } }; }

/* how a computer band plays: it knows the scores and how many cards you hold, never which ones */
function bbThink(m) {
  const v = m.venues[m.round], hand = m.hand.ai;
  if (!hand.length) return -1;
  const mine = bbScore(m.board.ai, v).total, theirs = bbScore(m.board.me, v).total;
  const opts = [];
  hand.forEach((id, k) => { const t = bbClone(m), d = bbPlay(t, "ai", k); if (!d) return;
    let gain = (bbScore(t.board.ai, v).total - mine) - (bbScore(t.board.me, v).total - theirs);
    if (d.drew || d.back) gain += 3; if (d.tempo && hand.length > 1) gain += 2; if (d.a === "grow" && hand.length > 1) gain += 1.5;
    opts.push({ k, gain, base: bbPow(byId[id]) }); });
  if (!opts.length) return -1;
  const decisive = m.round === 2 || m.wins.ai === 1 || m.wins.me === 1;
  const sloppy = [0.3, 0.18, 0.08, 0, 0][m.rank] || 0;
  if (Math.random() < sloppy) return opts[Math.floor(Math.random() * opts.length)].k;
  if (m.passed.me) {
    if (mine > theirs) return -1;
    const win = opts.filter(o => mine + o.gain > theirs).sort((a, b) => a.base - b.base || a.gain - b.gain);
    if (win.length) return win[0].k;
    if (!decisive) {
      const top = opts.map(o => o.gain).sort((a, b) => b - a), two = (top[0] || 0) + (top[1] || 0);
      if (mine + two <= theirs || hand.length <= m.hand.me.length) return -1;
    }
    return opts.sort((a, b) => b.gain - a.gain)[0].k;
  }
  if (!decisive) {
    const lead = mine - theirs, played = m.board.ai.flat().length;
    if (played >= 3 && lead >= 5 && hand.length >= m.hand.me.length) return -1;
    if (played >= 2 && lead <= -14 && hand.length <= m.hand.me.length + 1) return -1;
    return opts.sort((a, b) => (b.gain - b.base * 0.5) - (a.gain - a.base * 0.5))[0].k;
  }
  return opts.sort((a, b) => b.gain - a.gain || a.base - b.base)[0].k;
}

function bbShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* a band's deck: 15 pedals leaning on its two families, with more rare ones the higher your rank */
function bbBandDeck(band, rank) {
  const R = rng(seedOf("bb:" + band.id + ":" + rank)), out = [];
  const mix = [[10, 4, 1, 0, 0], [6, 5, 3, 1, 0], [3, 4, 5, 3, 0], [1, 3, 5, 5, 1], [0, 4, 4, 5, 2]][rank]; // power 42, 58, 76, 94, 100
  mix.forEach((want, t) => {
    const pool = P.pedals.filter(p => p.t === t);
    for (let k = 0; k < want && pool.length; k++) {
      const w = pool.map(p => band.lean.includes(p.f) ? 4 : 1);
      let x = R() * w.reduce((a, b) => a + b, 0), i = 0;
      while ((x -= w[i]) > 0 && i < w.length - 1) i++;
      out.push(pool.splice(i, 1)[0].id);
    }
  });
  return out;
}

/* your deck: the pedals you picked (or your strongest), topped up with borrowed commons and uncommons */
function bbState() {
  if (!S.bb || typeof S.bb !== "object") S.bb = {};
  const b = S.bb; b.rank = Math.min(4, b.rank || 0); b.w = b.w || 0; b.won = b.won || 0; b.played = b.played || 0;
  if (Array.isArray(b.deck)) b.deck = b.deck.filter(id => S.owned[id] && byId[id]); else b.deck = null;
  if (b.deck && !bbFits(b.deck)) { b.deck = null; b.rebuilt = 1; }
  if (!b.pd || b.pd.d !== today()) b.pd = { d: today(), n: 0 };
  return b;
}
function bbBest() {
  const own = P.pedals.filter(p => S.owned[p.id]).sort((a, b) => b.t - a.t || (a.y || 9999) - (b.y || 9999));
  const out = []; let leg = 0;
  for (const p of own) { if (out.length >= BB_DECK) break; if (p.t === 4 && leg >= BB_LEG) continue; if (!bbFits(out, p.id)) continue; if (p.t === 4) leg++; out.push(p.id); }
  return out;
}
function bbDeck() {
  const b = bbState(), mine = (b.deck || bbBest()).slice(0, BB_DECK), loan = [];
  if (mine.length < BB_DECK) {
    const R = rng(seedOf("bb:loan")), fams = P.families.map(f => f.id);
    const spare = P.pedals.filter(p => p.t <= 1 && !mine.includes(p.id));
    let i = 0;
    while (mine.length + loan.length < BB_DECK && spare.length) {
      const f = fams[i % fams.length], unc = spare.find(p => p.t === 1);
      const t = i++ % 2 && unc && bbFits(mine.concat(loan), unc.id) ? 1 : 0, pick = spare.filter(p => p.f === f && p.t === t); // an uncommon loan only if it fits the budget
      const fallback = spare.filter(p => p.t <= t);
      const from = pick.length ? pick : fallback.length ? fallback : spare, p = from[Math.floor(R() * from.length)];
      spare.splice(spare.indexOf(p), 1); loan.push(p.id);
    }
  }
  return { ids: mine.concat(loan), loan };
}
function bbBands(rank) {
  const R = rng(seedOf("bb:bands:" + today() + ":" + rank)), list = BB_BANDS.slice();
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list.slice(0, 3);
}
function bbVenues() {
  const list = bbShuffle(BB_VENUES.filter(v => v.id !== "open")).slice(0, 3);
  if (Math.random() < 0.25) list[0] = BB_VENUES.find(v => v.id === "open");
  return list;
}
function bbNew(band) {
  const b = bbState(), mine = bbDeck();
  const m = {
    band, rank: b.rank, venues: bbVenues(), round: 0, turn: "me", phase: "swap", swaps: BB_SWAP,
    deck: { me: bbShuffle(mine.ids.slice()), ai: bbShuffle(bbBandDeck(band, b.rank)) }, loan: mine.loan,
    hand: { me: [], ai: [] }, board: { me: [[], [], []], ai: [[], [], []] }, passed: { me: false, ai: false },
    wins: { me: 0, ai: 0 }, last: { me: 0, ai: 0 }, next: { me: 0, ai: 0 }, used: { me: [], ai: [] }, res: [], log: []
  };
  bbDraw(m, "me", BB_HAND); bbDraw(m, "ai", BB_HAND);
  return m;
}
function bbDraw(m, who, n) { for (let i = 0; i < n && m.deck[who].length; i++) m.hand[who].push(m.deck[who].shift()); }

function battleUI() {
const BV = $("#battle");
const B = { m: null, sel: -1, deck: false, t: [], hot: null, busy: false, guide: null };
const later = (fn, ms) => B.t.push(setTimeout(fn, ms));
const clear = () => { B.t.forEach(clearTimeout); B.t = []; B.intro = null; };
const beat = () => RM.matches ? 300 : 850;
const sname = p => p.n.replace(/\s*\([^)]*\)\s*$/, "").replace(/^(Electro-Harmonix|Ibanez|Dunlop|Boss|Vox|Maestro|Roland|Klon|Sovtek|Arbiter|Dallas-Arbiter|Thomas Organ|Morley|Watkins|Binson|MXR|Wampler|Behringer|NUX|DigiTech|J\. Rockett|Way Huge|Analogman|Fulltone|Colorsound|Ace Tone|Sola Sound|Maxon|EarthQuaker Devices|Blackout Effectors|Jen)\s+/, "");
const lights = (n, pop = -1) => `<span class="bblights" aria-label="${n} of 2 rounds won">${[0, 1].map(i => `<i class="${i < n ? "on" : ""}${i === pop ? " pop" : ""}"></i>`).join("")}</span>`;
const famName = f => famById[f].n;

const AR = document.createElement("div"); AR.id = "bbArena"; AR.hidden = true; AR.setAttribute("role", "region"); AR.setAttribute("aria-label", "Battle");
document.body.appendChild(AR);
function arena(on) { AR.hidden = !on; document.body.classList.toggle("bbon", on); if (!on) AR.classList.remove("dim"); }
function render() {
  if (!BV) return;
  arena(!!B.m && !B.guide && !B.deck && location.hash === "#battle");
  if (B.guide) return renderGuide();
  if (B.deck) return renderDeck();
  if (B.m) { BV.innerHTML = `<div class="gempty"><p>A battle against ${esc(B.m.band.n)} is under way.</p><button class="btn" id="bbResume">Back to the battle</button></div>`; return renderMatch(); }
  const b = bbState(), d = bbDeck(), bands = bbBands(b.rank);
  const full = Math.max(0, BB_FULL_WINS - b.pd.n);
  const toNext = (b.rank < 4 ? `${b.w} of ${BB_TO_RANK} wins to ${BB_RANKS[b.rank + 1]}.` : `Top rank. Each win pays ${BB_WIN_PARTS[4]} parts.`) +
    ` ${full ? `${full} of today's ${BB_FULL_WINS} full-pay wins left.` : `Today's full-pay wins are used; more wins pay ${BB_LATE_PARTS} parts until tomorrow.`}`;
  BV.innerHTML = `<a class="gback small" href="#play">‹ Play</a><p class="eyebrow">Battle of the Bands</p><div class="sechead"><h2>Battle of the Bands</h2><p class="muted">Play your pedals against a band, best of three rounds. Higher total wins the round. Pass to save your cards for later.</p></div>` +
    `<div class="bbrank"><div><small>Your rank</small><b>${BB_RANKS[b.rank]}</b><span class="small muted">${toNext}</span></div>` +
    `<div class="bbsteps" aria-hidden="true">${BB_RANKS.map((_, i) => `<i class="${i < b.rank ? "done" : i === b.rank ? "now" : ""}"></i>`).join("")}</div></div>` +
    `<button class="bbhow" id="bbHow"><b>New here? How to play</b><span class="small muted">Five quick pages, about a minute</span></button><div class="bbdeckbar"><span><b>Your deck</b> · ${d.ids.length} cards${d.loan.length ? `, ${d.loan.length} on loan` : ""} · power ${bbPower(d.ids)} of ${BB_BUDGET}</span><button class="btn ghost small" id="bbDeck">Change deck</button></div>` +
    `<h3 class="bbh">Bands at your rank</h3><div class="bbbands">` + bands.map(x => `<button class="bbband" data-band="${x.id}"><span class="bbbn">${esc(x.n)}</span>` +
      `<span class="small muted">${esc(x.say)}</span><span class="bbfams">${x.lean.map(f => `<span class="chip">${esc(famName(f))}</span>`).join("")}</span><span class="bbgo">Battle</span></button>`).join("") + `</div>` +
    rules();
}
function rules() {
  return `<details class="grules bbrules"><summary><b>All the rules</b><span class="small muted">${b0()}</span></summary>` +
    `<p>You and the band take turns playing one card. Each card goes in its family's row: ${BB_ROWS.map((r, i) => `<b>${r}</b> for ${bbRowFams(i)}`).join(", ")}.</p>` +
    `<p>Power comes from rarity: Common 2, Uncommon 4, Rare 6, Epic 8, Legendary 10. A deck of ${BB_DECK} can add up to ${BB_BUDGET} power, borrowed cards included. Your first ${BB_FULL_WINS} wins each day pay full parts; after that a win pays ${BB_LATE_PARTS}. A parent and child on your side both get +${BB_KIN}. Each round's venue bends one rule. A rule that takes power away skips legendaries, but a boost helps them too.</p>` +
    `<p>When you pass, you're out of that round and the band can keep playing. Win two rounds to win. You draw ${BB_DRAW[1]} more cards after round 1 and ${BB_DRAW[2]} after round 2, so cards you save count later.</p><ul>` +
    Object.entries(BB_POOL).map(([f, pl]) => `<li><b>${esc(famName(f))}:</b> ${[...new Set(pl.flat())].map(k => `<b>${esc(BB_ABS[k].n)}</b> ${esc(BB_ABS[k].t)}`).join(" ")}</li>`).join("") + `</ul></details>`;
}
function b0() { const b = bbState(); return b.played ? `${b.won} won of ${b.played} played` : "Takes about five minutes"; }

/* ---------- deck ---------- */
function renderDeck() {
  const b = bbState(), deck = b.deck || bbBest(), own = P.pedals.filter(p => S.owned[p.id]).sort((a, x) => x.t - a.t || BB_ROW[a.f] - BB_ROW[x.f]);
  const leg = deck.filter(id => byId[id].t === 4).length, d = bbDeck();
  const tile = (p, inDeck) => `<button class="bbtile t${p.t}${inDeck ? " in" : ""}" data-pick="${p.id}"><span class="gart">${art(p)}</span><span class="gnm">${esc(sname(p))}</span>` +
    `<span class="bbtm"><b>${bbPow(p)}</b> ${esc(bbAbOf(p).n)}${bbKin(p.id, deck) && inDeck ? ` <em>kin</em>` : ""}</span></button>`;
  const rebuilt = b.rebuilt; b.rebuilt = 0;
  BV.innerHTML = `<div class="ghead"><button class="btn ghost small" id="bbBack">Back</button><span class="small muted">${deck.length} of ${BB_DECK} picked · ${leg} of ${BB_LEG} legendaries · power ${bbPower(d.ids)} of ${BB_BUDGET}</span></div>` +
    `<div class="sechead"><h2>Your deck</h2><p class="muted">Tap a pedal to take it out or put it in. A deck's power can add up to ${BB_BUDGET}, so strong cards need cheaper ones beside them. Empty places are filled with borrowed commons${d.loan.length ? ` (${d.loan.length} right now)` : ""}, which count too. Pedals marked kin have a parent or child in the deck.</p></div>` +
    (rebuilt ? `<p class="bbnote small">Decks now have a power budget of ${BB_BUDGET}. Yours went over it, so it was rebuilt from your strongest pedals that fit.</p>` : "") +
    `<div class="bbbudget" aria-hidden="true"><i style="width:${Math.min(100, bbPower(d.ids) / BB_BUDGET * 100)}%"></i></div>` +
    `<div class="row"><button class="btn ghost small" id="bbAuto">Pick my strongest</button></div>` +
    (own.length ? "" : `<div class="gempty"><p>You don't own any pedals yet, so you'll play with a borrowed deck. Open a box to start your own.</p><a class="btn" href="#packs">Open a box</a></div>`) +
    `<h3 class="bbh">In your deck</h3><div class="bbtray">${deck.map(id => tile(byId[id], true)).join("") || `<p class="small muted">Nothing picked yet.</p>`}</div>` +
    `<h3 class="bbh">Your other pedals</h3><div class="bbtray">${own.filter(p => !deck.includes(p.id)).map(p => tile(p, false)).join("") || `<p class="small muted">Every pedal you own is in the deck.</p>`}</div>`;
}
function pick(id) {
  const b = bbState(); if (!b.deck) b.deck = bbBest();
  const k = b.deck.indexOf(id);
  if (k >= 0) { b.deck.splice(k, 1); SFX.click(); }
  else if (b.deck.length >= BB_DECK) { toast(`Your deck is full at ${BB_DECK}. Take one out first.`); return; }
  else if (byId[id].t === 4 && b.deck.filter(x => byId[x].t === 4).length >= BB_LEG) { toast(`A deck can hold ${BB_LEG} legendaries.`); return; }
  else if (!bbFits(b.deck, id)) { toast(`That goes over the deck's power budget of ${BB_BUDGET}. Take out a stronger card first.`); return; }
  else { b.deck.push(id); SFX.play("deal", { gain: 0.5, vary: 0.05 }); }
  save(); renderDeck();
}


/* ---------- how to play ---------- */
const GUIDE = [
  { h: "Win 2 of 3 rounds", v: () => `<div class="bbgv bbgv-score"><span><small>Band</small><b>14</b></span><i>vs</i><span class="me"><small>You</small><b>17</b></span></div>` +
      `<div class="bbgv-lights">${lights(1)}<span class="small">Win a round, light a lamp. Two lamps wins.</span></div>`,
    t: `You and a band take turns putting pedal cards down. When you both stop, the side with the bigger total wins the round. Win 2 rounds to win the battle.` },
  { h: "Rarer pedal, bigger number", v: () => `<div class="bbgv bbgv-tiers">${TIERS.map((n, i) => `<span class="t${i}"><b>${BB_POW[i]}</b>${esc(n)}</span>`).join("")}</div>`,
    t: `Every pedal you own is a card. Its number comes from its rarity, so a Legendary is worth five Commons. Your deck of ${BB_DECK} can add up to ${BB_BUDGET}, so strong cards need cheaper ones beside them. You don't need to know anything about the pedal itself.` },
  { h: "Tap a card, then its row", v: () => `<div class="bbgv bbgv-rows">${BB_ROWS.map((r, i) => `<span class="r${i}"><b>${bbRicon(i)}${r}</b>${Object.keys(BB_ROW).filter(f => BB_ROW[f] === i).map(f => esc(famName(f))).join(" and ")}</span>`).join("")}</div>`,
    t: `Each card in your hand shows its row (D, F or E) and a small icon for its ability. Tap a card to see its number and its bonus. Its row lights up, so tap that row to play it. Press and hold any card to see it large. Every card also has its own ability, like adding 1 to the cards beside it, drawing a card, or knocking out one of the band's cards.` },
  { h: "Passing is the trick", v: () => `<div class="bbgv bbgv-pass"><span class="btn ghost">Pass</span><span class="small">Cards you keep come with you to the next round.</span></div>`,
    t: `When you think you've done enough, tap Pass at the top of the screen. You stop for that round and the band can keep playing. You only get ${BB_DRAW[1] + BB_DRAW[2]} new cards for the rest of the battle, so winning a round by a little and keeping cards is better than winning it by a lot.` },
  { h: "Two small extras", v: () => `<div class="bbgv bbgv-extra"><span><b class="kintag">kin</b> A pedal and its parent or child on your side both get +${BB_KIN}.</span><span><b class="ventag">Venue</b> Each round's venue changes one rule. It's shown in the middle of the board.</span></div>`,
    t: `That's everything. A few tips will show under the board during your first battles. You can open this guide again from the ? at the top of a battle.` }
];
function renderGuide() {
  const g = B.guide, pg = GUIDE[g.p], last = g.p === GUIDE.length - 1;
  BV.innerHTML = `<div class="ghead"><button class="btn ghost small" id="bbGuideX">${B.m ? "Back to the battle" : "Close"}</button><span class="small muted">How to play · ${g.p + 1} of ${GUIDE.length}</span></div>` +
    `<div class="bbguide"><h2>${pg.h}</h2>${pg.v()}<p>${pg.t}</p>` +
    `<div class="bbgdots" aria-hidden="true">${GUIDE.map((_, i) => `<i class="${i === g.p ? "on" : ""}"></i>`).join("")}</div>` +
    `<div class="row">${g.p ? `<button class="btn ghost" id="bbGuidePrev">Back</button>` : ""}<button class="btn" id="bbGuideNext">${last ? (g.band ? "Start my first battle" : B.m ? "Back to the battle" : "Got it") : "Next"}</button></div></div>`;
}
function closeGuide() {
  const g = B.guide; B.guide = null; bbState().tut = true; save();
  if (g.band) start(BB_BANDS.find(x => x.id === g.band)); else { render(); scrollTo({ top: 0 }); }
}
function tip(m, me, ai) {
  if (bbState().played >= 3) return "";
  const lead = me - ai, mine = m.hand.me.length;
  if (m.phase === "swap") return "Tip: swap out cards you don't want, like Commons, for a fresh draw. Or just tap Start the battle.";
  if (m.phase !== "play" || m.turn !== "me" || m.passed.me) return "";
  if (!m.board.me.flat().length && !m.round) return "Tip: tap any card in your hand. You'll see its number before you play it.";
  if (m.round < 2 && lead >= 4 && mine > 2 && !m.passed.ai) return "Tip: you're ahead. Passing now keeps your cards for the next round, but the band may catch up.";
  if (m.round < 2 && lead < -12 && mine < m.hand.ai.length + 2) return "Tip: this round looks lost. Passing now saves your cards so you can win the next two.";
  return "";
}
/* ---------- a match ---------- */
function cardHTML(c, who, hot) {
  const p = byId[c.id], base = bbPow(p), kin = bbKin(c.id, B.m.board[who].flat().map(x => x.id));
  const up = c.v > base ? " up" : c.v < base ? " down" : "";
  return `<span class="bbc t${p.t}${kin ? " kin" : ""}${p.t === 4 ? " leg" : ""}${hot ? " drop" : ""}" title="${esc(p.n)}" data-id="${c.id}"><span class="gart">${art(p)}</span><span class="bbcn">${esc(sname(p))}</span><b class="bbv${up}">${c.v}</b></span>`;
}
function renderMatch() {
  const m = B.m, v = m.venues[m.round], me = bbScore(m.board.me, v), ai = bbScore(m.board.ai, v), mine = m.board.me.flat().map(c => c.id);
  const myTurn = m.phase === "play" && m.turn === "me" && !m.passed.me && !B.busy;
  const gap = Math.abs(me.total - ai.total), behind = me.total < ai.total;
  const status = m.phase === "swap" ? `Before you start: you can swap up to ${m.swaps} card${m.swaps === 1 ? "" : "s"} for new ones. Tap a card, then Swap.` :
    m.phase === "round" || m.phase === "over" ? "" : m.passed.me ? `You passed. ${esc(m.band.n)} keeps playing.` :
    m.turn === "me" ? (m.passed.ai ? (behind || !gap ? `${esc(m.band.n)} passed. You need ${gap + 1} more to win this round, then pass.` : `${esc(m.band.n)} passed and you're ahead. Pass now to win this round and keep your cards.`) : "Your turn. Tap a card, then tap its glowing row.") : `${esc(m.band.n)} is playing…`;
  const hint = tip(m, me.total, ai.total);
  const sel = B.sel >= 0 ? byId[m.hand.me[B.sel]] : null, selRow = sel ? BB_ROW[sel.f] : -1;
  const full = sel && m.phase === "play" && bbCap(v, m.board.me[selRow]);
  B.st = { status, hint };
  const info = infoHTML(sel, full, myTurn, status, hint);
  const over = m.phase === "round" || m.phase === "over";
  const passWins = myTurn && m.passed.ai && me.total > ai.total;
  const topBtn = m.phase === "swap" ? `<button class="btn small" id="bbStart">Start</button>` : over ? "" : `<button class="btn small ghost${myTurn ? " myturn" : ""}${passWins ? " wins" : ""}" id="bbPass" ${myTurn ? "" : "disabled"}${passWins ? ` aria-label="Pass: you win this round"` : ""}>Pass</button>`;
  /* 2026-12-20: the lamp a round just lit pops once, and the result banner's bulbs chase or go out once (B.fresh keeps a re-render from replaying it) */
  const lastR = over ? m.res[m.res.length - 1] : null, fresh = over && B.fresh !== m.phase + m.res.length;
  if (fresh) B.fresh = m.phase + m.res.length;
  const pop = who => fresh && (lastR === who || lastR === "tie") ? m.wins[who] - 1 : -1;
  const side = (who, name, count) => `<div class="bbside ${who}"><span><b>${name}</b> <small>${count} in hand</small>${m.passed[who] ? ` <span class="bbpass">Passed</span>` : ""}</span>${lights(m.wins[who], pop(who))}</div>`;
  AR.classList.toggle("picking", !!sel && m.phase === "play");
  AR.dataset.spot = m.phase === "play" && !(m.passed.me && m.passed.ai) ? (m.turn === "me" && !m.passed.me ? "me" : "ai") : "";
  AR.innerHTML = `<div class="bbtop"><button class="btn small ghost" id="bbQuit">${m.phase === "over" ? "All bands" : B.quit ? "Give up?" : "Leave"}</button>` +
    `<span class="bbrd">Round ${m.round + 1} of 3</span><button class="btn small ghost bbq" id="bbHelp" aria-label="How to play">?</button>${topBtn}</div>` +
    `<div class="bbm${over ? " done" : ""}">` + side("ai", esc(m.band.n), m.hand.ai.length) +
    [2, 1, 0].map(r => rowHTML("ai", r, ai.rows[r], v)).join("") +
    `<div class="bbvenue${B.flip ? " bbvflip" : ""}${lastR === "me" ? " won" : lastR === "ai" ? " lost" : ""}"><span><small>${esc(v.n)}</small>${esc(v.t)}</span><span class="bbtot"><small>Them</small><b>${ai.total}</b><i>·</i><small>You</small><b class="me">${me.total}</b></span></div>` +
    [0, 1, 2].map(r => rowHTML("me", r, me.rows[r], v, r === selRow && m.phase === "play" ? (full ? " full" : " target") : "")).join("") +
    side("me", "You", m.hand.me.length) + (over ? resultHTML(me.total, ai.total, fresh) : "") + `</div>` +
    `<div class="bbhand" style="--n:${Math.max(m.hand.me.length, 6)}">${m.hand.me.map((id, k) => { const p = byId[id], nofit = m.phase === "play" && bbCap(v, m.board.me[BB_ROW[p.f]]);
      return `<button class="bbh1 t${p.t}${k === B.sel ? " sel" : ""}${p.t === 4 ? " leg" : ""}${B.dealt && B.dealt.includes(id) ? " dealt" : ""}" data-card="${k}" data-id="${id}" aria-label="${esc(sname(p))}, power ${bbPow(p)}, ${BB_ROWS[BB_ROW[p.f]]} row, ${esc(bbAbOf(p).n)}"${nofit ? ` aria-disabled="true"` : ""}${over ? " disabled" : ""}>` +
        `<span class="gart">${art(p)}</span><b class="bbrp r${BB_ROW[p.f]}">${BB_ROWS[BB_ROW[p.f]][0]}</b><b class="bbhp">${bbPow(p)}</b>${bbIcon(id)}${m.loan.includes(id) ? `<span class="bbloan">Loan</span>` : ""}</button>`; }).join("")}</div>` +
    info + (B.big ? bigHTML(byId[B.big]) : "") + (B.intro ? introHTML(B.intro.first) : "");
  if (!B.intro) B.flip = false; B.hot = null; B.dealt = null;
  if (B.fx) playFx();
}
function infoHTML(sel, full, myTurn, status, hint) {
  const m = B.m, mine = m.board.me.flat().map(c => c.id);
  if (sel) {
    const kin = bbKin(sel.id, mine.concat(sel.id)), ab = bbAbOf(sel);
    return `<div class="bbinfo sel t${sel.t}"><div class="bbit"><b class="bbnm"><span class="bbselp">${bbPow(sel)}</span><span class="bbnt">${esc(sname(sel))}</span><span class="bbmeta">${TIERS[sel.t]} · <span class="bbrn r${BB_ROW[sel.f]}">${BB_ROWS[BB_ROW[sel.f]]}</span></span></b>` +
      `<small><b>${esc(ab.n)}:</b> ${esc(ab.t)}${kin ? ` Kin on your side: both get +${BB_KIN}.` : ""}${sel.t === 4 ? " Venue rules that take power away skip it." : ""}</small></div>` +
      (m.phase === "swap" ? `<button class="btn small" id="bbSwap">Swap</button>` : `<button class="btn small" id="bbPlay" ${myTurn && !full ? "" : "disabled"}>${full ? "Row full" : "Play"}</button>`) + `</div>`;
  }
  const last = m.log.length ? m.log[m.log.length - 1] : "";
  return `<div class="bbinfo"><div class="bbit"><b class="bbst" aria-live="polite">${status}</b>${hint ? `<small class="bbtip">${hint}</small>` : last && m.phase === "play" ? `<small>${last}</small>` : ""}</div></div>`;
}
/* 2026-12-20: a small five-step level meter beside each row's LED total */
const bbLvl = t => t <= 0 ? 0 : t < 8 ? 1 : t < 16 ? 2 : t < 24 ? 3 : t < 32 ? 4 : 5;
const bbVu = t => `<span class="bbvu" aria-hidden="true">${[4, 3, 2, 1, 0].map(i => `<i class="${i < bbLvl(t) ? "on" : ""}"></i>`).join("")}</span>`;
function rowHTML(who, r, tot, v, glow = "") {
  const row = B.m.board[who][r], tag = [v.dbl === r ? "x2" : "", v.flat === r ? "1 each" : ""].filter(Boolean).join(" ");
  return `<div class="bbrow r${r}${tag ? " bent" : ""}${glow}" data-side="${who}" data-r="${r}"${who === "me" ? ` data-row="${r}"` : ""}><span class="bbrl">${bbRicon(r)}<span>${BB_ROWS[r]}</span>${tag ? `<em>${tag}</em>` : ""}</span><div class="bbcs">` +
    row.map(c => cardHTML(c, who, B.hot && B.hot.who === who && B.hot.c === c)).join("") + `</div><span class="bbrtw">${bbVu(tot)}<b class="bbrt">${tot}</b></span></div>`;
}
function bigHTML(p) {
  return `<div class="bbbig" id="bbBig"><div class="bbbc t${p.t}"><span class="gart">${art(p)}</span><b>${esc(p.n)}</b>` +
    `<span>${TIERS[p.t]} · ${esc(famName(p.f))} · ${p.y || ""}</span><span class="bbbp">Power ${bbPow(p)} · ${BB_ROWS[BB_ROW[p.f]]} row</span>` +
    `<small><b>${esc(bbAbOf(p).n)}:</b> ${esc(bbAbOf(p).t)}</small><span class="small muted">Tap anywhere to close</span></div></div>`;
}
function resultHTML(mt, at, fresh) {
  const m = B.m, last = m.res[m.res.length - 1], mq = ` mq${fresh ? " fresh" : ""}`;
  if (m.phase === "round") return `<div class="bbbanner${mq}${last === "me" ? " win" : last === "ai" ? " lose" : ""}"><b>${last === "me" ? "Round won" : last === "ai" ? "Round lost" : "Round tied"}</b>` +
    `<span>${mt} to ${at}. ${last === "tie" ? "You both get a round. " : ""}You both draw ${BB_DRAW[m.round + 1]} more. Next venue: ${esc(m.venues[m.round + 1].n)}.</span><button class="btn" id="bbNext">Next round</button></div>`;
  const r = m.result;
  return `<div class="bbbanner${mq}${r.win ? " win" : r.draw ? "" : " lose"}"><b>${r.win ? "You win the battle" : r.draw ? "The battle is a draw" : `${esc(m.band.n)} won`}</b>` +
    `<span>Rounds ${m.wins.me} to ${m.wins.ai}.${r.parts ? ` +${r.parts} parts.` : ""}${r.up ? ` You're now at ${BB_RANKS[r.up]}, and that earned you a box.` : ""}${!r.win && !r.draw ? " Nothing lost. Try passing earlier to save cards." : ""}</span>` +
    `<div class="row"><button class="btn" id="bbAgain">Play again</button><button class="btn ghost" id="bbHome">All bands</button></div></div>`;
}
function say(t) { B.m.log.push(t); }
function describe(d) {
  const p = byId[d.id], who = d.who === "me" ? "You" : B.m.band.n;
  let t = `${esc(who)} played <b>${esc(sname(p))}</b> in ${BB_ROWS[d.r]}`;
  if (d.sweep) t += `, doubling ${esc(sname(byId[d.sweep.id]))} (+${d.sweep.add})`;
  if (d.echo) t += `, echoing for +${d.echo}`;
  if (d.tempoed) t += ` with +${d.tempoed} from tap tempo`;
  if (d.squeal) t += `, taking 2 off ${d.squeal} card${d.squeal > 1 ? "s" : ""}`;
  if (d.ko) t += `, knocking out ${esc(sname(byId[d.ko]))}`;
  if (d.drew) t += `, and drew a card`;
  if (d.back) t += `, bringing back ${d.who === "me" ? esc(sname(byId[d.back])) : "a card"}`;
  return t + ".";
}
function act(who, k) {
  const m = B.m, v = m.venues[m.round], foe = bbOther(who), before = bbScore(m.board[who], v).total, fbefore = bbScore(m.board[foe], v).total;
  const id = m.hand[who][k], q = sel => AR.querySelector(sel);
  const srcEl = who === "me" ? q(`.bbh1[data-card="${k}"]`) : q(".bbm .bbside");
  let from = srcEl && srcEl.getBoundingClientRect ? srcEl.getBoundingClientRect() : null;
  if (from && who === "ai") from = { left: from.left + from.width / 2 - 22, top: from.top - 10, width: 44, height: 55 };
  const handBefore = m.hand[who].slice();
  const was = { me: bbScore(m.board.me, v), ai: bbScore(m.board.ai, v) };
  const d = bbPlay(m, who, k); if (!d) return false;
  const row = m.board[who][d.r]; B.hot = { who, c: row[row.length - 1] };
  const gain = bbScore(m.board[who], v).total - before, hurt = fbefore - bbScore(m.board[foe], v).total;
  let ko = null;
  if (d.ko) { const el = q(`.bbrow[data-side="${foe}"][data-r="${d.r}"] .bbc[data-id="${d.ko}"]`); if (el && el.getBoundingClientRect) ko = { el: el.cloneNode(true), rect: el.getBoundingClientRect() }; }
  if (who === "me") B.dealt = m.hand.me.filter(x => !handBefore.includes(x));
  B.fx = { who, foe, r: d.r, d, gain, hurt, from, ko, was };
  say(describe(d) + ` <span class="small muted">+${gain}${hurt ? `, them −${hurt}` : ""}</span>`);
  buzz(10);
  return true;
}
/* the play, shown: the card flies from the hand (or from the band) into its row and lands with a thud */
function floater(el, text, cls = "") {
  if (!el || !el.getBoundingClientRect || !el.isConnected) return;
  const r = el.getBoundingClientRect(), f = document.createElement("span");
  f.className = "bbfloat " + cls; f.textContent = text;
  f.style.left = r.left + r.width / 2 + "px"; f.style.top = r.top + r.height / 2 + "px";
  AR.appendChild(f); setTimeout(() => f.remove(), 1000);
}
/* 2026-12-20: when a card lands, its row answers in its own way: Drive's tweed glows warm, Fuzz's grille buzzes,
   Effects sends out fading echo rings; every landing also sends a flat ring along the stage floor */
function rowReact(rowEl, land) {
  if (RM.matches || !rowEl || !rowEl.isConnected) return;
  const r = +rowEl.dataset.r, fx = document.createElement("div"), rr = rowEl.getBoundingClientRect();
  const lr = land && land.isConnected ? land.getBoundingClientRect() : null;
  fx.className = "bbfx"; fx.setAttribute("aria-hidden", "true");
  fx.style.setProperty("--x", (lr ? lr.left + lr.width / 2 - rr.left : rr.width / 2) + "px");
  fx.style.setProperty("--y", (lr ? lr.top + lr.height / 2 - rr.top : rr.height / 2) + "px");
  fx.innerHTML = `<i class="bbshock"></i>` + (r === 0 ? `<i class="bbwarm"></i>` : r === 1 ? `<i class="bbbuzz"></i>` : `<i class="bbring"></i><i class="bbring"></i><i class="bbring"></i>`);
  rowEl.appendChild(fx);
  setTimeout(() => fx.remove(), 1500);
}
/* 2026-12-20: LED totals hold their old number while the card flies, then count to the new one on the landing,
   and the row's meter jumps to the top and settles at its level */
function holdTotals(before) {
  if (!before || RM.matches) return [];
  const out = [], add = (el, from) => { if (!el) return; const to = +el.textContent; if (isNaN(to) || to === from) return; el.textContent = from; setVu(el, from); out.push({ el, from, to }); };
  ["me", "ai"].forEach(w => before[w].rows.forEach((old, r) => add(AR.querySelector(`.bbrow[data-side="${w}"][data-r="${r}"] .bbrt`), old)));
  const tb = AR.querySelectorAll(".bbtot b"); add(tb[0], before.ai.total); add(tb[1], before.me.total);
  return out;
}
function setVu(el, t) {
  const vu = el.parentNode && el.parentNode.querySelector(".bbvu"); if (!vu) return;
  const n = bbLvl(t); [...vu.children].forEach((s, i) => s.classList.toggle("on", 4 - i < n));
}
function tickTotals(list) {
  list.forEach(({ el, from, to }) => {
    if (!el.isConnected) return;
    const t0 = performance.now(), dur = 380, vu = el.parentNode.querySelector(".bbvu");
    el.classList.add("ticking"); if (vu && to > from) { vu.classList.remove("peak"); void vu.offsetWidth; vu.classList.add("peak"); }
    const go = now => {
      if (!el.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), v = Math.round(from + (to - from) * k);
      el.textContent = v; setVu(el, v);
      if (k < 1) requestAnimationFrame(go); else el.classList.remove("ticking");
    };
    requestAnimationFrame(go);
  });
}
function playFx() {
  const f = B.fx; B.fx = null;
  const rowEl = AR.querySelector(`.bbrow[data-side="${f.who}"][data-r="${f.r}"]`); if (!rowEl) return;
  const held = holdTotals(f.was);
  const land = rowEl.querySelector(".bbc.drop"), d = f.d;
  const hit = () => {
    if (!rowEl.isConnected) return;
    SFX.clank(0.9); buzz(12);
    rowEl.classList.remove("thud"); void rowEl.offsetWidth; rowEl.classList.add("thud");
    rowReact(rowEl, land); if (land && !RM.matches) land.classList.add("stomp");
    tickTotals(held);
    const tot = rowEl.querySelector(".bbrt"); tot && tot.classList.add("bump");
    if (f.gain) floater(tot, `+${f.gain}`, f.gain > bbPow(byId[d.id]) ? "big" : "");
    const frow = AR.querySelector(`.bbrow[data-side="${f.foe}"][data-r="${f.r}"]`);
    if (d.squeal && frow) { frow.classList.add("hurt"); frow.querySelectorAll(".bbc").forEach(c => floater(c, "−2", "neg")); later(() => SFX.pop(), 120); }
    if (f.ko && frow) {
      const g = f.ko.el; g.classList.add("bbko"); Object.assign(g.style, { position: "fixed", left: f.ko.rect.left + "px", top: f.ko.rect.top + "px", width: f.ko.rect.width + "px", height: f.ko.rect.height + "px", margin: 0 });
      AR.appendChild(g); setTimeout(() => g.remove(), 700); floater(frow.querySelector(".bbrt"), "Knocked out", "neg"); later(() => SFX.pop(), 100);
    }
    if (d.sweep) { const t = AR.querySelector(`.bbrow[data-side="${f.who}"] .bbc[data-id="${d.sweep.id}"]`); if (t) { t.classList.add("zap"); floater(t, `+${d.sweep.add}`, "big"); } later(() => SFX.pop(), 160); }
    if (d.echo) later(() => floater(land, "Echo", "gold"), 150);
    if (d.tempo) floater(land, "Next +3", "gold");
    if (d.grew) AR.querySelectorAll(`.bbrow[data-side="${f.who}"] .bbc`).forEach(c => { if (bbAb(c.dataset.id) === "grow" && c !== land) floater(c, "+1", "gold"); });
    if (d.drew || d.back) floater(AR.querySelector(".bbhand") || land, d.back ? "Card back" : "Drew a card", "gold");
  };
  if (!land || RM.matches || !f.from || !land.animate) return hit();
  const to = land.getBoundingClientRect(), g = land.cloneNode(true);
  land.style.visibility = "hidden";
  g.classList.remove("drop"); g.classList.add("bbfly");
  Object.assign(g.style, { position: "fixed", left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", margin: 0, visibility: "visible" });
  AR.appendChild(g);
  const dx = f.from.left + f.from.width / 2 - (to.left + to.width / 2), dy = f.from.top + f.from.height / 2 - (to.top + to.height / 2), sc = Math.max(0.6, f.from.width / Math.max(1, to.width));
  const lift = f.who === "me" ? -40 : 40;
  g.animate([
    { transform: `translate(${dx}px,${dy}px) scale(${sc})`, offset: 0 },
    { transform: `translate(${dx * 0.35}px,${dy * 0.35 + lift}px) scale(${sc * 1.45}) rotate(${f.who === "me" ? -5 : 5}deg)`, offset: 0.55 },
    { transform: "translate(0,0) scale(1)", offset: 1 }
  ], { duration: 420, easing: "cubic-bezier(.45,0,.2,1)" }).onfinish = () => {
    g.remove(); land.style.visibility = "";
    /* the stomp: the card presses down like a footswitch, then springs back */
    land.animate([{ transform: "translateY(-5px) scale(1.14)" }, { transform: "translateY(2px) scale(1.07,.84)", offset: .35 }, { transform: "scale(.97,1.04)", offset: .7 }, { transform: "none" }], { duration: 280, easing: "ease-out" });
    hit();
  };
  SFX.flip();
}
function pass(who) {
  const m = B.m; m.passed[who] = true;
  say(who === "me" ? "You passed." : `${esc(m.band.n)} passed.`);
  SFX.click();
}
/* after any move: whose turn is next, or the round is over */
function step() {
  const m = B.m;
  if (m.passed.me && m.passed.ai) return endRound();
  let next = bbOther(m.turn);
  if (m.passed[next]) next = m.turn;
  m.turn = next;
  if (!m.hand[next].length && !m.passed[next]) { pass(next); return step(); }
  if (next === "ai") { B.busy = true; render(); later(aiTurn, beat()); return; }
  render();
}
function aiTurn() {
  const m = B.m; if (!m || m.phase !== "play") return;
  B.busy = false;
  const k = bbThink(m);
  if (k < 0) pass("ai"); else act("ai", k);
  step();
}
function endRound() {
  const m = B.m, v = m.venues[m.round], me = bbScore(m.board.me, v).total, ai = bbScore(m.board.ai, v).total;
  const w = me > ai ? "me" : ai > me ? "ai" : "tie";
  m.res.push(w);
  if (w === "me" || w === "tie") m.wins.me++;
  if (w === "ai" || w === "tie") m.wins.ai++;
  say(`<b>Round ${m.round + 1}:</b> ${w === "me" ? "you win" : w === "ai" ? `${esc(m.band.n)} wins` : "a tie"}, ${me} to ${ai}.`);
  if (m.wins.me >= 2 || m.wins.ai >= 2 || m.round === 2) return endMatch();
  m.phase = "round"; B.sel = -1;
  if (w === "me") { SFX.tier(2); buzz(15); } else SFX.click();
  render();
}
function nextRound() {
  const m = B.m, w = m.res[m.res.length - 1];
  ["me", "ai"].forEach(w => m.used[w].push(...m.board[w].flat().map(c => c.id)));
  m.round++; m.phase = "play"; m.board = { me: [[], [], []], ai: [[], [], []] }; m.passed = { me: false, ai: false }; m.last = { me: 0, ai: 0 }; m.next = { me: 0, ai: 0 };
  bbDraw(m, "me", BB_DRAW[m.round]); bbDraw(m, "ai", BB_DRAW[m.round]);
  m.turn = w === "me" ? "ai" : "me";
  say(`<b>Round ${m.round + 1}</b> at ${esc(m.venues[m.round].n)}: ${esc(m.venues[m.round].t)}`);
  m.turn = bbOther(m.turn);
  roundIntro(step, bbOther(m.turn));
}
/* a round starts: its number, the venue and who goes first slam into the middle of the screen, then clear */
function introHTML(first) {
  const m = B.m, v = m.venues[m.round], last = m.round === 2;
  const lead = m.round ? (m.wins.me > m.wins.ai ? "You're one up" : m.wins.ai > m.wins.me ? `${esc(m.band.n)} is one up` : "All square") : "";
  return `<div class="bbintro${last ? " last" : ""}" id="bbIntro" role="status"><div class="bbib">` +
    `<small>${last ? "Round 3 · Decider" : lead ? lead : "Best of three"}</small><b>${last ? "Final round" : `Round ${m.round + 1}`}</b>` +
    `<span class="bbiv">${esc(v.n)}</span><span class="bbit2">${esc(v.t)}</span>` +
    `<i>${first === "me" ? "You go first" : `${esc(m.band.n)} goes first`}</i><span class="bbiskip">Tap to skip</span></div></div>`;
}
function roundIntro(then, first) {
  B.intro = { then, first }; B.busy = true; B.sel = -1;
  SFX.deal(); later(() => B.intro && SFX.clank(0.7), 260); buzz([12, 40, 12]);
  render();
  later(endIntro, RM.matches ? 1200 : 1900);
}
function endIntro() {
  if (!B.intro) return;
  const t = B.intro.then, el = AR.querySelector("#bbIntro");
  B.intro = null; B.busy = false; B.flip = true;
  if (el && !RM.matches) { el.classList.add("out"); later(t, 230); } else t();
}
function endMatch() {
  const m = B.m, b = bbState(), win = m.wins.me > m.wins.ai, draw = m.wins.me === m.wins.ai;
  const r = { win, draw, parts: 0, up: 0 };
  b.played++; bump("battle");
  if (win) {
    b.won++; r.parts = b.pd.n < BB_FULL_WINS ? BB_WIN_PARTS[b.rank] : BB_LATE_PARTS; b.pd.n++;
    if (b.rank < 4) { b.w++; if (b.w >= BB_TO_RANK) { b.rank++; b.w = 0; r.up = b.rank; S.packs += 1; } }
  } else if (draw) r.parts = b.pd.n < BB_FULL_WINS ? 5 : 1;
  S.parts += r.parts; m.result = r; m.phase = "over"; B.sel = -1;
  save(); stats();
  if (win) { SFX.tier(r.up ? 4 : 3); buzz([20, 40, 20]); if (!RM.matches && r.up) burst("var(--t4)"); } else SFX.click();
  render();
  finale(win ? "win" : draw ? "" : "lose");
}
/* 2026-12-20 stage finale: gold guitar picks rain down on a battle win; on a loss the stage lights dim */
const BB_PICK = "M12 1C6 1 1 3.5 1 8c0 5 6 12 11 15 5-3 11-10 11-15 0-4.5-5-7-11-7z";
function finale(kind) {
  AR.classList.remove("dim");
  if (kind === "lose") { AR.classList.add("dim"); return; }
  if (kind !== "win" || RM.matches) return;
  const box = document.createElement("div"); box.className = "bbpicks"; box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({ length: 26 }, (_, i) => {
    const x = Math.round(Math.random() * 100), del = (Math.random() * .9).toFixed(2), dur = (1.6 + Math.random() * 1.1).toFixed(2), rot = Math.round((Math.random() - .5) * 720), sz = 14 + Math.round(Math.random() * 12), tone = ["#f0c14b", "#d9a521", "#ffe08a", "#efe8dc"][i % 4];
    return `<i style="left:${x}%;width:${sz}px;height:${sz}px;--r:${rot}deg;--sw:${Math.round((Math.random() - .5) * 80)}px;animation-delay:${del}s;animation-duration:${dur}s"><svg viewBox="0 0 24 24"><path d="${BB_PICK}" fill="${tone}" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg></i>`;
  }).join("");
  AR.appendChild(box); setTimeout(() => box.remove(), 3400);
}
function start(band) { clear(); AR.classList.remove("dim"); B.m = bbNew(band); B.sel = -1; B.busy = false; B.fresh = null; say(`Round 1 at ${esc(B.m.venues[0].n)}: ${esc(B.m.venues[0].t)}`); SFX.deal(); render(); scrollTo({ top: 0 }); }

const onClick = e => {
  const t = e.target;
  if (B.intro) { endIntro(); return; } /* any tap skips the round intro */
  if (Date.now() - (B.heldUp || 0) < 400) return;
  if (B.big) { B.big = null; render(); return; }
  if (t.closest("#bbResume")) { render(); return; }
  if (t.closest("#bbHow") || t.closest("#bbHelp")) { B.guide = { p: 0, band: null }; SFX.click(); render(); scrollTo({ top: 0 }); return; }
  if (B.guide) {
    if (t.closest("#bbGuideX")) { closeGuide(); return; }
    if (t.closest("#bbGuidePrev")) { B.guide.p = Math.max(0, B.guide.p - 1); SFX.click(); render(); return; }
    if (t.closest("#bbGuideNext")) { SFX.click(); if (B.guide.p < GUIDE.length - 1) { B.guide.p++; render(); } else closeGuide(); return; }
    return;
  }
  if (t.closest("#bbDeck")) { B.deck = true; SFX.click(); render(); scrollTo({ top: 0 }); return; }
  if (t.closest("#bbBack")) { B.deck = false; SFX.click(); render(); scrollTo({ top: 0 }); return; }
  if (t.closest("#bbAuto")) { bbState().deck = bbBest(); save(); SFX.click(); renderDeck(); return; }
  const pk = t.closest("[data-pick]"); if (pk) { pick(pk.dataset.pick); return; }
  const bd = t.closest("[data-band]"); if (bd) { if (!bbState().tut && !bbState().played) { B.guide = { p: 0, band: bd.dataset.band }; SFX.click(); render(); scrollTo({ top: 0 }); return; } start(BB_BANDS.find(x => x.id === bd.dataset.band)); return; }
  const m = B.m; if (!m) return;
  if (t.closest("#bbQuit") && m.phase !== "over" && !B.quit) { B.quit = true; SFX.click(); render(); later(() => { if (B.quit) { B.quit = false; B.m && render(); } }, 2500); return; }
  if (t.closest("#bbQuit") || t.closest("#bbHome")) { B.quit = false; clear(); B.m = null; B.sel = -1; B.busy = false; SFX.click(); render(); scrollTo({ top: 0 }); return; }
  if (t.closest("#bbAgain")) { start(m.band); return; }
  if (t.closest("#bbNext")) { nextRound(); return; }
  if (t.closest("#bbStart")) { m.phase = "play"; m.turn = "me"; B.sel = -1; SFX.click(); roundIntro(render, "me"); return; }
  if (t.closest("#bbSwap")) {
    if (m.phase !== "swap" || B.sel < 0 || m.swaps < 1) return;
    const k = B.sel, id = m.hand.me.splice(k, 1)[0]; m.deck.me.push(id); m.hand.me.splice(k, 0, m.deck.me.shift()); m.swaps--; B.sel = -1;
    SFX.flip(); if (!m.swaps) { m.phase = "play"; m.turn = "me"; roundIntro(render, "me"); return; } B.dealt = [m.hand.me[k]]; render(); return;
  }
  if (t.closest("#bbPlay")) {
    if (m.phase !== "play" || m.turn !== "me" || m.passed.me || B.busy || B.sel < 0) return;
    const k = B.sel; B.sel = -1; if (act("me", k)) step(); else render(); return;
  }
  if (t.closest("#bbPass")) { if (m.phase !== "play" || m.turn !== "me" || m.passed.me || B.busy) return; B.sel = -1; pass("me"); step(); return; }
  const rw = t.closest("[data-row]");
  if (rw && B.sel >= 0 && m.phase === "play") {
    const p = byId[m.hand.me[B.sel]], r = +rw.dataset.row;
    if (BB_ROW[p.f] !== r) { toast(`${sname(p)} goes in the ${BB_ROWS[BB_ROW[p.f]]} row.`); return; }
    if (m.turn !== "me" || m.passed.me || B.busy) return;
    const k = B.sel; B.sel = -1; if (act("me", k)) step(); else { toast("That row is full at this venue."); render(); } return;
  }
  const c = t.closest("[data-card]");
  if (c && Date.now() - (B.thumbUp || 0) < 500) return; /* already picked on touch-down */
  if (c && (m.phase === "swap" || m.phase === "play")) { const k = +c.dataset.card; B.sel = B.sel === k ? -1 : k; SFX.click(); render(); }
};
BV && BV.addEventListener("click", onClick); AR.addEventListener("click", onClick);

window.renderBattle = () => render();
window.battleSummary = () => S ? { rank: BB_RANKS[bbState().rank], live: !!B.m } : null;
window.resetBattle = () => { clear(); B.m = null; B.deck = false; B.guide = null; B.big = null; B.sel = -1; B.busy = false; arena(false); };
/* thumb through the hand: hold and slide; the card under your thumb is picked, shown large, and its row lights up */
function peekHTML(p) {
  const ab = bbAbOf(p);
  return `<div class="bbpeek t${p.t}" id="bbPeek"><span class="gart">${art(p)}</span><b>${esc(sname(p))} <span class="bbselp">${bbPow(p)}</span></b><span>${TIERS[p.t]} · ${BB_ROWS[BB_ROW[p.f]]} row</span><small><b>${esc(ab.n)}:</b> ${esc(ab.t)}</small></div>`;
}
function pickCard(k) {
  const m = B.m; if (!m || k === B.sel) return;
  B.sel = k;
  const sel = byId[m.hand.me[k]], v = m.venues[m.round], r = BB_ROW[sel.f], full = m.phase === "play" && bbCap(v, m.board.me[r]);
  const myTurn = m.phase === "play" && m.turn === "me" && !m.passed.me && !B.busy;
  AR.querySelectorAll(".bbh1").forEach(b => b.classList.toggle("sel", +b.dataset.card === k));
  AR.classList.toggle("picking", m.phase === "play");
  AR.querySelectorAll("[data-row]").forEach(rw => { rw.classList.toggle("target", m.phase === "play" && !full && +rw.dataset.row === r); rw.classList.toggle("full", !!(m.phase === "play" && full && +rw.dataset.row === r)); });
  const inf = AR.querySelector(".bbinfo"); if (inf) inf.outerHTML = infoHTML(sel, full, myTurn, B.st.status, B.st.hint);
  const pk = AR.querySelector("#bbPeek"); if (pk) { pk.outerHTML = peekHTML(sel); placePeek(); }
  SFX.play("tick", { gain: 0.35, vary: 0.12 }); buzz(4);
}
function placePeek() {
  const pk = AR.querySelector("#bbPeek"), h = AR.querySelector(".bbhand"); if (!pk || !h) return;
  pk.style.bottom = (AR.getBoundingClientRect().bottom - h.getBoundingClientRect().top + 14) + "px";
}
const TH = { on: false, moved: false, was: -1, start: -1, t: 0, peekT: 0 };
AR.addEventListener("pointerdown", e => {
  const c = e.target.closest(".bbh1"); if (!c || !B.m || B.big || c.disabled || !(B.m.phase === "swap" || B.m.phase === "play")) return;
  const k = +c.dataset.card;
  Object.assign(TH, { on: true, moved: false, was: B.sel, start: k, t: Date.now() });
  pickCard(k);
  clearTimeout(TH.peekT);
  TH.peekT = setTimeout(() => { if (TH.on && B.sel >= 0 && !AR.querySelector("#bbPeek")) { AR.insertAdjacentHTML("beforeend", peekHTML(byId[B.m.hand.me[B.sel]])); placePeek(); } }, 220);
});
AR.addEventListener("pointermove", e => {
  if (!TH.on) return;
  const el = document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : null, c = el && el.closest && el.closest(".bbh1");
  if (c && +c.dataset.card !== B.sel) { TH.moved = true; pickCard(+c.dataset.card);
    if (!AR.querySelector("#bbPeek")) { AR.insertAdjacentHTML("beforeend", peekHTML(byId[B.m.hand.me[B.sel]])); placePeek(); } }
});
const thumbUp = () => {
  if (!TH.on) return; TH.on = false; clearTimeout(TH.peekT);
  const pk = AR.querySelector("#bbPeek"); if (pk) pk.remove();
  /* a quick tap on the card that was already picked puts it back down */
  if (!TH.moved && TH.was === TH.start && Date.now() - TH.t < 300) { B.sel = -1; render(); }
  B.thumbUp = Date.now();
};
AR.addEventListener("pointerup", thumbUp); AR.addEventListener("pointercancel", thumbUp);
/* press and hold a card on the board to see it large */
let holdT = 0;
AR.addEventListener("pointerdown", e => { const el = e.target.closest(".bbc[data-id]"); if (!el || B.big) return; clearTimeout(holdT);
  holdT = setTimeout(() => { B.big = el.dataset.id; B.pressBig = true; buzz(8); SFX.flip(); render(); }, 450); });
["pointerup", "pointercancel", "pointerleave"].forEach(ev => AR.addEventListener(ev, () => { clearTimeout(holdT); if (B.pressBig) { B.pressBig = false; B.heldUp = Date.now(); } }));
AR.addEventListener("contextmenu", e => { if (e.target.closest("[data-id]")) e.preventDefault(); });
addEventListener("hashchange", () => { if (location.hash !== "#battle") arena(false); });
if (location.hash === "#battle") render();
}
battleUI();

/* ---------- Pedalboard builder (2026-12-19) ----------
   Put up to five of your own pedals in a signal chain, guitar to amp, and read what each order does.
   Notes are written at the family level first (what a wah, a fuzz or a delay does where it sits), because most
   players know what a wah is before they know which wah. Every cable between two pedals can be tapped for its note.
   One board is kept in the save (S.board). Nothing here scores or pays; it's for learning and trying orders. */
function boardUI() {
const BV = $("#board"); if (!BV) return;
const PB_MAX = 5;
const PB_KIND = { ts: "overdrive", kl: "Klon-style drive", rat: "distortion", bm: "fuzz", ff: "fuzz", wah: "wah", dly: "delay", rv: "reverb" };
const PB_DIRT = { ts: 1, kl: 1, rat: 1, bm: 1, ff: 1 };
const PB_RANK = { ff: 0, wah: 1, kl: 2, ts: 3, rat: 3.5, bm: 4, dly: 5, rv: 6 }; // the usual order: Fuzz Face first, wah, drives, Big Muff, delay, reverb last
/* Every note says only what its sources say (checked 2026-12-19). Sources open from the note. */
const PB_SRC = {
  gp: ["Guitar Player: a guide to guitar pedal order", "https://www.guitarplayer.com/gear/guide-to-guitar-pedal-order"],
  rv: ["Reverb: Signal Chain 101", "https://reverb.com/news/signal-chain-101-going-back-to-school-on-pedal-order"],
  mrff: ["MusicRadar: Fuzz Faces explained", "https://www.musicradar.com/news/guitars/fuzz-faces-explained-567750"],
  mrord: ["MusicRadar: effects pedal order", "https://www.musicradar.com/guitarist/gear-tips-advice-effects-pedal-order-271818"],
  mrgs: ["MusicRadar: pedal gain stacking", "https://www.musicradar.com/how-to/pedal-gain-stacking-everything-you-need-to-know"],
  mrtwo: ["MusicRadar: owning two of the same pedal", "https://musicradar.com/news/effects-pedal-stacking"],
  boss: ["BOSS: the complete guide to delay pedals", "https://articles.boss.info/the-complete-guide-to-delay-pedals/"],
  jg: ["JustinGuitar: effect pedal order", "https://justinguitar.com/guitar-lessons/effect-pedal-order-fx-151"],
  fender: ["Fender: how to build an effects chain", "https://www.fender.com/articles/parts-and-accessories/mass-effects-how-to-compose-an-effective-effects-chain"],
  pgecho: ["Premier Guitar: ode to the Echoplex", "https://www.premierguitar.com/pro-advice/outside-notes/ode-to-the-echoplex"],
  wkl: ["Wikipedia: Klon Centaur", "https://en.wikipedia.org/wiki/Klon_Centaur"],
  wbm: ["Wikipedia: Big Muff", "https://en.wikipedia.org/wiki/Big_Muff"],
  wwah: ["Wikipedia: Wah-wah pedal", "https://en.wikipedia.org/wiki/Wah-wah_pedal"]
};
const PB_ROLE = {
  ts: { t: "An overdrive known for pushing the middle of the sound, around 1kHz, which helps a guitar stand out.", s: ["gp"] },
  kl: { t: "A \"transparent\" overdrive, made to add sustain and volume to an amp's own drive with little colouring of its own.", s: ["wkl"] },
  bm: { t: "A heavily saturated fuzz with long sustain. With its tone knob in the middle, it dips the middle of the sound.", s: ["wbm", "gp"] },
  ff: { t: "An early fuzz with a very low input impedance, which is part of why it cleans up when you roll the guitar's volume down.", s: ["mrff"] },
  wah: { t: "A rocking foot pedal that sweeps a filter up and down, so the guitar seems to say \"wah\".", s: ["wwah"] },
  dly: { t: "Repeats what you play. It usually sits at the end of the chain, so it repeats everything before it.", s: ["boss"] },
  rat: { t: "A distortion. Like overdrives, distortions usually go early in the chain, and Guitar Player says they often have better EQ than a fuzz.", s: ["gp", "fender"] },
  rv: { t: "Puts a room or a spring around your sound. It usually goes last, because it copies a natural space.", s: ["jg", "gp", "fender"] }
};
const VERDICT = { good: "Usual", choice: "A choice", odd: "Unusual" };
const sn = p => p.n.replace(/\s*\([^)]*\)\s*$/, "").replace(/^(Electro-Harmonix|Ibanez|Dunlop|Boss|Vox|Maestro|Roland|Klon|Sovtek|Arbiter|Dallas-Arbiter|Thomas Organ|Morley|Watkins|Binson|MXR|Wampler|Behringer|NUX|DigiTech|J\. Rockett|Way Huge|Analogman|Fulltone|Colorsound|Ace Tone|Sola Sound|Maxon|EarthQuaker Devices|Blackout Effectors|Jen)\s+/, "");
const kind = p => PB_KIND[p.f];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
/* kl's kind starts with a capital already; everything else is a plain word */
const nameOf = p => p.f === "ff" ? "Fuzz Face" : p.f === "bm" ? "Big Muff" : p.f === "rat" ? "RAT" : kind(p);

/* what one pedal straight into the next does, by family */
function link(a, b) {
  const A = a.f, Bf = b.f, ka = kind(a), kb = kind(b);
  // 2026-12-19: reverb (Season 3). Checked against Guitar Player, JustinGuitar and Fender.
  if (A === "rv" && Bf === "rv") return { v: "choice", h: "Two reverbs", t: "The guides say little about two reverbs in a row. Guitar Player says effect-style reverbs can sit at several points in a chain, so judge it by ear.", s: ["gp"] };
  if (Bf === "rv") return A === "dly"
    ? { v: "good", h: "Delay, then reverb", t: "Fender puts time-based effects like delay before reverb, and reverb last, because it copies a natural space.", s: ["fender", "jg"] }
    : { v: "good", h: `${cap(nameOf(a))} before the reverb`, t: "Guitar Player says reverb usually comes at the end of the chain, and JustinGuitar puts it last because it copies a natural space.", s: ["gp", "jg"] };
  if (A === "rv" && Bf === "dly") return { v: "choice", h: "Reverb into delay", t: "Most guides put delay before reverb, but Guitar Player says a reverse reverb can sound great in front of a delay.", s: ["fender", "gp"] };
  if (A === "rv" && PB_DIRT[Bf]) return { v: "odd", h: `Reverb before the ${nameOf(b)}`, t: `Reverb usually goes last. Guitar Player names Steven Wilson as a player who puts his reverb before his drives and fuzzes, so it can be done on purpose.${Bf === "ff" ? " A Fuzz Face also doesn't cope well with pedals in front of it." : ""}`, s: Bf === "ff" ? ["gp", "mrff"] : ["gp"] };
  if (A === "rv") return { v: "odd", h: `Reverb before the ${nameOf(b)}`, t: "Fender places reverb last in the chain, after everything else. Guitar Player says effect-style reverbs can go earlier, so it's unusual but not wrong.", s: ["fender", "gp"] };
  if (A === "wah" && Bf === "wah") return { v: "choice", h: "Two wahs", t: "Two wahs in a row is rare, but it can be done: JustinGuitar's example board runs one wah straight into another. Most boards have one.", s: ["jg"] };
  if (A === "wah" && Bf === "ff") return { v: "choice", h: "Wah into Fuzz Face", t: "A Fuzz Face doesn't cope well with pedals in front of it, and MusicRadar names a wah as the clearest example. Hendrix still put his wah before his fuzz, so it's a choice, not a mistake.", s: ["mrff", "fender", "jg"] };
  if (A === "wah" && Bf === "bm") return { v: "good", h: "Wah before the fuzz", t: "Most guides put the wah before the fuzz. Placed there, Guitar Player says, the wah works like a vocal filter on the fuzz.", s: ["gp", "mrord"] };
  if (A === "wah" && PB_DIRT[Bf]) return { v: "good", h: `Wah before the ${nameOf(b)}`, t: `Most guides put the wah first and the ${nameOf(b)} after it, and Hendrix ran his wah before his distortion.`, s: ["gp", "mrord", "jg"] };
  if (Bf === "wah" && A === "ff") return { v: "good", h: "Fuzz Face, then wah", t: "The Fuzz Face hears the guitar first, which is where MusicRadar says it belongs. A wah after a fuzz is a sound Guitar Player links to psychedelic rock: \"tuned white noise\".", s: ["mrff", "gp"] };
  if (Bf === "wah" && PB_DIRT[A]) return { v: "choice", h: `Wah after the ${nameOf(a)}`, t: `With the wah after the ${nameOf(a)}, the sweep stands out more. MusicRadar calls this the wilder wah setup, and JustinGuitar says many modern rock players use it.`, s: ["mrord", "jg"] };
  if (A === "dly" && Bf === "dly") return { v: "choice", h: "Two delays", t: "Stacking delays is far from uncommon, says MusicRadar: a short delay into a longer one is the classic use. BOSS warns that delays in a row can get washy.", s: ["mrtwo", "boss"] };
  if (Bf === "dly") return A === "wah"
    ? { v: "good", h: "Wah before the delay", t: "Delay usually goes at the end of the chain, so it repeats the wah sweep along with everything else.", s: ["boss"] }
    : { v: "good", h: `${cap(nameOf(a))} before the delay`, t: `Most guides put delay after the drive, at the end of the chain, so each echo repeats your whole driven sound.`, s: ["boss", "gp"] };
  if (A === "dly" && Bf === "wah") return { v: "choice", h: "Delay into wah", t: "Most guides put delay at the end. With the wah after it, the wah sweeps the echoes as well as your notes, which is an unusual order.", s: ["boss"] };
  if (A === "dly") return { v: "odd", h: `Delay before the ${nameOf(b)}`, t: `BOSS says delay before distortion makes each repeat distorted, and Guitar Player says delay comes after the drive in 99% of cases. Some players do it on purpose for wild, runaway sounds.${Bf === "ff" ? " A Fuzz Face also doesn't cope well with pedals in front of it." : ""}`, s: Bf === "ff" ? ["boss", "gp", "mrff"] : ["boss", "gp"] };
  if (Bf === "ff") return A === "ff"
    ? { v: "odd", h: "Two Fuzz Faces", t: "Only the first Fuzz Face hears the guitar. MusicRadar says a Fuzz Face doesn't cope well with pedals in front of it, and that includes another fuzz.", s: ["mrff"] }
    : { v: "odd", h: `${cap(nameOf(a))} before the Fuzz Face`, t: `MusicRadar says to put a Fuzz Face first. Its low input impedance is part of why it cleans up when you roll the guitar's volume down, and it doesn't cope well with pedals in front of it.`, s: ["mrff", "gp"] };
  if (A === "ff") return Bf === "bm"
    ? { v: "choice", h: "Two fuzzes stacked", t: "The Fuzz Face sits first, where MusicRadar says it belongs, and the Big Muff adds its own fuzz on top. The guides say little about stacking two fuzzes, so this one is for your ears to judge.", s: ["mrff"] }
    : { v: "good", h: `Fuzz Face, then ${nameOf(b)}`, t: `The Fuzz Face hears the guitar first, where it belongs. Guitar Player calls a fuzz into a drive a common trick, and the drive's tone controls help shape the fuzz.`, s: ["mrff", "gp"] };
  if (A === "bm" && Bf === "bm") return { v: "choice", h: "Two Big Muffs", t: "The guides say little about stacking two Big Muffs. Expect a lot more gain, and judge it by ear.", s: ["wbm"] };
  if (A === "bm") return Bf === "ts"
    ? { v: "good", h: "Big Muff into Tube Screamer", t: "A Big Muff dips the middle of the sound and a Tube Screamer pushes it, so Guitar Player calls this pairing a common trick. MusicRadar found the Muff got louder and sustained longer.", s: ["gp", "mrgs"] }
    : { v: "choice", h: `Big Muff into ${nameOf(b)}`, t: "Guitar Player says running a fuzz into an overdrive is a common trick, and an overdrive's tone controls help shape the fuzz.", s: ["gp"] };
  if (Bf === "bm" && A === "rat") return { v: "good", h: "RAT into Big Muff", t: "Guitar Player says you often see fuzzes placed after boosts and drives, so the RAT goes first and the Big Muff fuzzes up its sound.", s: ["gp"] };
  if (Bf === "bm") return A === "ts"
    ? { v: "good", h: "Tube Screamer into Big Muff", t: "Guitar Player says overdrives often go before a fuzz. With a Tube Screamer in front, MusicRadar found the Big Muff got much punchier, and its bass stopped sounding woofy.", s: ["gp", "mrgs"] }
    : { v: "good", h: `${cap(nameOf(a))} into Big Muff`, t: "Guitar Player says overdrives often go before a fuzz, and a transparent overdrive in front can work as a boost that pushes the fuzz harder.", s: ["gp"] };
  if (A === "kl" && Bf === "ts") return { v: "good", h: "Klon-style into Tube Screamer", t: "The Klon-style pedal was made to add sustain and volume with little colouring, so here it pushes the Tube Screamer harder. Which drive goes first is a matter of taste, says Reverb.", s: ["wkl", "rv"] };
  if (A === "ts" && Bf === "kl") return { v: "good", h: "Tube Screamer into Klon-style", t: "The Tube Screamer goes first and the Klon-style pedal adds sustain and volume on top, which is what the original Klon was made for. Which drive goes first is a matter of taste, says Reverb.", s: ["wkl", "rv"] };
  return { v: "good", h: A === "rat" || Bf === "rat" ? (A === Bf ? "Two distortions stacked" : `${cap(nameOf(a))} into ${nameOf(b)}`) : `Two ${A === "kl" ? "Klon-style drives" : "overdrives"} stacked`, t: "Guitar Player says stacked drives tend to sound richer than one alone. Some players run the lower-gain one first and others the reverse, says Reverb.", s: ["gp", "rv"] };
}
/* Notes on specific pedals (2026-12-19). Only where a source covers that pedal or its maker's design; everything else keeps its family note. */
PB_SRC.bossbuf = ["BOSS: why buffers are important for great tone", "https://articles.boss.info/why-buffers-are-important-for-great-tone/"];
PB_SRC.pgbuf = ["Premier Guitar: buffered bypass vs true bypass", "https://www.premierguitar.com/pro-advice/state-of-the-stomp/buffered-bypass-vs-true-bypass"];
PB_SRC.am = ["Analogman: buffers", "https://analogman.com/buffer.htm"];
const PB_BUF = {
  boss: { t: "BOSS says all of its pedals include buffer circuits, and a compact BOSS pedal keeps its buffer working even when it's switched off.", s: ["bossbuf"] },
  klon: { t: "Premier Guitar says the Klon Centaur uses buffered bypass, so its buffer keeps working even when the pedal is switched off.", s: ["pgbuf"] },
  ibz: { t: "Analogman says Ibanez Tube Screamers have buffers.", s: ["am"] }
};
/* bypass groups from the first round of research; a model's own researched bypass (board-notes.js) wins over these */
const PB_BUFIDS = {
  boss: ["boss-sd1", "dly-dm2", "dly-dd2", "dly-dm3", "dly-dd3", "dly-dm2w", "dly-re20", "dly-re2", "rv-rv2", "rv-rv3", "rv-rv5", "rv-rv6"],
  klon: ["klon-gold", "klon-silver"],
  ibz: ["ts808", "ts9", "st9", "ts10", "ts9-ri", "ts9dx", "ts808-ri"]
};
/* notes on each pedal (2026-12-19): window.PP_BOARD in board-notes.js, one or two sourced notes per model */
const PB_N = window.PP_BOARD || {};
const pedalNotes = p => (PB_N[p.id] && PB_N[p.id].notes) || [];
function bypassOf(p) {
  const n = PB_N[p.id];
  if (n && n.bp) return { bp: n.bp, s: [n.bs] };
  for (const k in PB_BUFIDS) if (PB_BUFIDS[k].includes(p.id)) return { bp: "buffered", s: PB_BUF[k].s };
  return null;
}
window.ppBypass = p => { const x = bypassOf(p); return x ? x.bp : ""; }; // for the "In play" strip on pedal pages (2026-12-20)
const noteHTML = (x, lead) => `<p class="pbsub">${lead ? esc(lead) + ": " : ""}${esc(x.h)}</p><p>${esc(x.t)}</p>${srcLine(x.s)}`;
/* notes that aren't about one cable: the first pedal, and pedals further down the chain */
function extras(ps) {
  const out = [];
  const f = ps[0];
  if (f && f.f === "ff") out.push({ at: "start", v: "good", h: "Fuzz Face first", t: "MusicRadar says to put a Fuzz Face first. Its very low input impedance is part of why it cleans up so well when you roll the guitar's volume down.", s: ["mrff"] });
  else if (f && f.f === "dly" && /Echoplex \(tube\)|Copicat/.test(f.n)) out.push({ at: "start", v: "choice", h: "Old echo first", t: "JustinGuitar puts old valve tape delays like this one first in the chain. Most other delays go last.", s: ["jg"] });
  const d = ps.findIndex(p => p.f === "dly");
  if (d >= 0) { const j = ps.findIndex((p, i) => i > d + 1 && PB_DIRT[p.f]); if (j > 0) out.push({ at: "far", v: "odd", h: `Delay ahead of the ${nameOf(ps[j])}`, t: `The ${nameOf(ps[j])} sits after your delay, even with a pedal between them. BOSS says delay before distortion makes each repeat distorted.`, s: ["boss"] }); }
  const r = ps.findIndex(p => p.f === "rv");
  if (r >= 0) { const j = ps.findIndex((p, i) => i > r + 1 && PB_DIRT[p.f]); if (j > 0) out.push({ at: "far", v: "odd", h: `Reverb ahead of the ${nameOf(ps[j])}`, t: `The ${nameOf(ps[j])} sits after your reverb, even with a pedal between them. Guitar Player says reverb usually comes at the end of the chain.`, s: ["gp"] }); }
  const ff = ps.findIndex(p => p.f === "ff");
  // a buffered pedal anywhere before a Fuzz Face, or a pedal whose buffer can be switched
  if (ff > 0) {
    const bi = ps.findIndex((p, i) => i < ff && bypassOf(p) && (bypassOf(p).bp === "buffered" || bypassOf(p).bp === "selectable"));
    if (bi >= 0) { const b = ps[bi], x = bypassOf(b);
      out.push(x.bp === "buffered"
        ? { at: "pair", i: bi, j: ff, v: "odd", h: `${sn(b)}'s buffer before the Fuzz Face`, t: `${sn(b)} has buffered bypass, so its buffer stays in your signal even when it's switched off. Analogman says vintage circuits like the Fuzz Face don't work well with a buffered pedal before them, and suggests putting buffered pedals after them.`, s: x.s.concat("am") }
        : { at: "pair", i: bi, j: ff, v: "choice", h: `${sn(b)} before the Fuzz Face`, t: `${sn(b)} lets you choose buffered or true bypass. With a Fuzz Face after it, Analogman's advice points to true bypass, since vintage fuzz circuits don't work well with a buffer before them.`, s: x.s.concat("am") }); }
  }
  if (ff > 1) out.push({ at: "far", v: "odd", h: "Fuzz Face late in the chain", t: `${ff} pedals come before the Fuzz Face. MusicRadar says it belongs first and doesn't cope well with pedals in front of it.`, s: ["mrff"] });
  return out;
}
const srcOf = k => typeof k === "string" ? PB_SRC[k] : [k.n, k.u];
const srcLine = s => s && s.length ? `<p class="pbsrc">Sources: ${s.map(srcOf).filter(Boolean).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(", ")}</p>` : "";

const UI = { sel: null, fam: "all" }; // sel: { k: "p" | "l" | "x", i }
const chainNow = () => (S.board = (Array.isArray(S.board) ? S.board : []).filter(id => S.owned[id] && byId[id]).slice(0, PB_MAX));

function summary(ps, links, ex) {
  if (!ps.length) return { h: "Build a board", t: "Tap your pedals below to put them on the board, guitar first. Then tap a cable between two pedals to read what that order does." };
  if (ps.length === 1) return { h: sn(ps[0]), t: `${PB_ROLE[ps[0].f].t} Add another pedal to see what the order does.`, s: PB_ROLE[ps[0].f].s, one: ps[0] };
  const all = links.concat(ex), odd = all.filter(x => x.v === "odd").length, ch = all.filter(x => x.v === "choice").length;
  if (odd) return { h: "Worth a second look", t: `${odd} ${odd === 1 ? "part goes" : "parts go"} against the usual advice. Tap a cable to see why, or tap Usual order to see how most players would set these up.`, v: "odd" };
  if (ch) return { h: "A player's choice", t: `Nothing here fights the usual advice, and ${ch === 1 ? "one part is a choice" : ch + " parts are choices"} players make on purpose. Tap a cable to read about it.`, v: "choice" };
  return { h: "The usual order", t: "This is how most players would set these pedals up. Tap a cable to read what each part does.", v: "good" };
}

function render() {
  const ids = chainNow(), ps = ids.map(id => byId[id]), links = ps.slice(1).map((b, i) => link(ps[i], b)), ex = extras(ps);
  const own = P.pedals.filter(p => S.owned[p.id]).sort((a, b) => famOrder[a.f] - famOrder[b.f] || (a.y || 9999) - (b.y || 9999));
  const fams = P.families.filter(f => own.some(p => p.f === f.id));
  // one family at a time, all of its pedals in view at once (2026-12-19: no sideways scrolling)
  if (!fams.some(f => f.id === UI.fam)) UI.fam = fams.length ? fams[0].id : "";
  if (UI.sel && ((UI.sel.k === "p" && !ps[UI.sel.i]) || (UI.sel.k === "l" && !links[UI.sel.i]) || (UI.sel.k === "x" && !ex[UI.sel.i]))) UI.sel = null;
  const list = own.filter(p => p.f === UI.fam);
  const startNote = ex.find(x => x.at === "start");
  const slots = Array.from({ length: PB_MAX }, (_, k) => {
    const p = ps[k], selP = UI.sel && UI.sel.k === "p" && UI.sel.i === k;
    const slot = `<button class="pbslot${p ? " full t" + p.t : ""}${selP ? " sel" : ""}" data-slot="${k}" aria-label="${p ? `Spot ${k + 1}: ${esc(p.n)}` : `Spot ${k + 1}, empty`}"${p || (UI.sel && UI.sel.k === "p") ? "" : " disabled"}>` +
      (p ? `<span class="gart">${art(p)}</span><span class="gnm">${esc(sn(p))}</span>` : `<span class="gnum">${k + 1}</span>`) + `</button>`;
    const l = k < PB_MAX - 1 ? links[k] : null, selL = UI.sel && UI.sel.k === "l" && UI.sel.i === k;
    const cable = k < PB_MAX - 1 ? (l ? `<button class="pbcab ${l.v}${selL ? " sel" : ""}" data-link="${k}" aria-label="${esc(l.h)}: ${VERDICT[l.v]}"><i></i></button>` : `<span class="pbcab none" aria-hidden="true"><i></i></span>`) : "";
    return slot + cable;
  }).join("");
  let info;
  const s = UI.sel;
  if (s && s.k === "p") {
    const p = ps[s.i];
    info = `<div class="pbih"><b>${esc(sn(p))}</b><span class="pbtag">${esc(famById[p.f].n)} family</span><span class="pbia"><button class="btn ghost small" data-act="off">Take off</button><button class="btn ghost small" data-act="page">Pedal page</button></span></div>` +
      (ps.length > 1 ? `<p class="pbswap">Tap another spot to swap them.</p>` : "") + `<p>${esc(PB_ROLE[p.f].t)}</p>${srcLine(PB_ROLE[p.f].s)}` + pedalNotes(p).map(x => noteHTML(x, "This pedal")).join("") +
      "";
  } else if (s && (s.k === "l" || s.k === "x")) {
    const l = s.k === "l" ? links[s.i] : ex[s.i];
    const names = s.k === "l" ? `${esc(sn(ps[s.i]))} <span aria-hidden="true">&rarr;</span> ${esc(sn(ps[s.i + 1]))}` : esc(l.h);
    info = `<div class="pbih"><b>${names}</b><span class="pbtag ${l.v}">${VERDICT[l.v]}</span><span class="pbia"><button class="btn ghost small" data-act="whole">Whole board</button></span></div>${s.k === "l" ? `<p class="pbsub">${esc(l.h)}</p>` : ""}<p>${esc(l.t)}</p>${srcLine(l.s)}` + (s.k === "l" ? ex.filter(x => x.at === "pair" && x.i === s.i && x.j === s.i + 1).map(x => noteHTML(x)).join("") + [ps[s.i], ps[s.i + 1]].map(q => pedalNotes(q)[0] ? noteHTML(pedalNotes(q)[0], sn(q)) : "").join("") : "") +
      "";
  } else {
    const sm = summary(ps, links, ex), notes = ex.map((x, i) => ({ x, i }));
    info = `<div class="pbih"><b>${esc(sm.h)}</b>${sm.v ? `<span class="pbtag ${sm.v}">${VERDICT[sm.v]}</span>` : ""}</div><p>${esc(sm.t)}</p>${srcLine(sm.s)}` + (sm.one ? pedalNotes(sm.one).map(x => noteHTML(x, "This pedal")).join("") : "") +
      (notes.length ? `<div class="pbnotes">${notes.map(({ x, i }) => `<button class="pbnote ${x.v}" data-x="${i}"><i></i>${esc(x.h)}</button>`).join("")}</div>` : "");
  }
  BV.innerHTML = `<div class="pb" id="pbFit">` +
    `<div class="pbhead"><div><p class="eyebrow">Signal chain</p><h2>Pedalboard</h2></div><div class="row"><button class="btn ghost small" id="pbSort" ${ps.length > 1 ? "" : "disabled"}>Usual order</button><button class="btn ghost small" id="pbClear" ${ps.length ? "" : "disabled"}>Clear</button></div></div>` +
    `<div class="pbboard"><span class="pbend">Guitar${startNote ? ` <button class="pbdot ${startNote.v}" data-x="${ex.indexOf(startNote)}" aria-label="${esc(startNote.h)}"></button>` : ""}</span><span class="pbend r">Amp</span><div class="pbslots">${slots}</div></div>` +
    `<div class="pbinfo" id="pbInfo" aria-live="polite"><div class="pbib">${info}</div><button class="pbmore" id="pbMore" hidden>Read full note</button></div>` +
    `<div class="pbtray">` + (own.length
      ? `<div class="pbfams" role="group" aria-label="Pedal family">${fams.map(f => { const n = own.filter(p => p.f === f.id).length, on = ids.some(id => byId[id].f === f.id);
          return `<button data-fam="${f.id}" class="${UI.fam === f.id ? "on" : ""}${on ? " used" : ""}" aria-pressed="${UI.fam === f.id}">${esc(f.n)}<small>${n}</small></button>`; }).join("")}</div>` +
        `<div class="pbgrid" id="pbGrid">${list.map(p => `<button class="pbtile t${p.t}${ids.includes(p.id) ? " used" : ""}" data-id="${p.id}" aria-label="${esc(p.n)}${ids.includes(p.id) ? ", on the board" : ""}"><span class="gart">${art(p)}</span><span class="gnm">${esc(sn(p))}</span></button>`).join("")}</div>`
      : `<div class="gempty"><p>You need pedals to build a board. Open a box and come back with your first pulls.</p><a class="btn" href="#packs">Open a box</a></div>`) +
    `</div></div>`;
  fit();
}
/* the builder fills the space between the header and the tab bar, so the board, the note and your pedals are all in view */
function fit() {
  const el = $("#pbFit"); if (!el || $("#v-board").hidden) return;
  const nav = document.querySelector(".top nav"), bottomNav = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().height : 0;
  const top = el.getBoundingClientRect().top + scrollY, h = innerHeight - top - bottomNav - 10;
  // 2026-12-19: the Board screen is locked to one screen (no page scrolling, no footer); only the pedal picker scrolls inside
  document.documentElement.classList.add("pbon");
  if (scrollY) scrollTo(0, 0);
  el.style.height = Math.max(360, h) + "px"; el.classList.add("fit");
  // a family too big for the space left scrolls up and down inside the picker; the tiles never shrink below a readable size
  const g = $("#pbGrid"); if (g) g.classList.toggle("scrolls", g.scrollHeight > g.clientHeight + 2);
  const ib = $("#pbInfo"), mb = $("#pbMore");
  if (ib && mb) { const b = ib.querySelector(".pbib"), long = b.scrollHeight > b.clientHeight + 2; mb.hidden = !long; ib.classList.toggle("clip", long); }
  const on = BV.querySelector(".pbfams .on"), st = on && on.parentNode;
  if (st && st.scrollWidth > st.clientWidth) st.scrollLeft = Math.max(0, on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2);
}
/* the full note, over the board, for notes longer than the space they get (2026-12-20: no scrolling box inside the screen) */
const SHEET = document.createElement("div"); SHEET.id = "pbSheet"; SHEET.hidden = true; SHEET.setAttribute("role", "dialog"); SHEET.setAttribute("aria-modal", "true"); SHEET.setAttribute("aria-label", "Full note");
document.body.appendChild(SHEET);
function openSheet() {
  const b = BV.querySelector(".pbib"); if (!b) return;
  SHEET.innerHTML = `<div class="pbsh"><div class="pbshb">${b.innerHTML}</div><button class="btn" id="pbShX">Close</button></div>`;
  SHEET.querySelectorAll("[data-act],[data-x]").forEach(x => x.remove());
  SHEET.hidden = false; SFX.click();
}
SHEET.addEventListener("click", e => { if (e.target === SHEET || e.target.closest("#pbShX")) { SHEET.hidden = true; SFX.click(); } });
addEventListener("hashchange", () => { SHEET.hidden = true; });
addEventListener("resize", () => { if (location.hash === "#board") fit(); });
addEventListener("hashchange", () => { if (location.hash !== "#board") document.documentElement.classList.remove("pbon"); });

function add(id) {
  const ch = chainNow();
  if (ch.includes(id)) { ch.splice(ch.indexOf(id), 1); UI.sel = null; SFX.click(); save(); render(); return; }
  if (ch.length >= PB_MAX) { toast(`The board holds ${PB_MAX} pedals. Tap one on the board to take it off.`); return; }
  ch.push(id); UI.sel = ch.length > 1 ? { k: "l", i: ch.length - 2 } : { k: "p", i: 0 };
  SFX.play("deal", { gain: 0.5, vary: 0.05 }); buzz(6); save(); render();
}
function move(i, d) {
  const ch = chainNow(), j = i + d; if (j < 0 || j >= ch.length) return;
  [ch[i], ch[j]] = [ch[j], ch[i]]; UI.sel = { k: "p", i: j };
  SFX.play("flip", { gain: 0.5, vary: 0.05 }); save(); render();
}
BV.addEventListener("click", e => {
  const t = e.target;
  const f = t.closest("[data-fam]"); if (f) { UI.fam = f.dataset.fam; SFX.click(); render(); return; }
  const tile = t.closest(".pbtile"); if (tile) { add(tile.dataset.id); return; }
  const sl = t.closest(".pbslot"); if (sl && !sl.disabled) {
    const k = +sl.dataset.slot, ch = chainNow(), picked = UI.sel && UI.sel.k === "p" ? UI.sel.i : -1;
    if (picked === k) { UI.sel = null; SFX.click(); render(); return; }
    if (picked >= 0) { // 2026-12-20: tap-to-swap, like Gig Night
      const to = Math.min(k, ch.length - 1);
      if (k >= ch.length) { const [x] = ch.splice(picked, 1); ch.push(x); } else [ch[picked], ch[k]] = [ch[k], ch[picked]];
      UI.sel = { k: "p", i: to }; SFX.play("flip", { gain: 0.5, vary: 0.05 }); save(); render(); return;
    }
    if (ch[k]) { UI.sel = { k: "p", i: k }; SFX.click(); render(); } return;
  }
  if (t.closest("#pbMore")) { openSheet(); return; }
  const cb = t.closest("[data-link]"); if (cb) { const k = +cb.dataset.link; UI.sel = UI.sel && UI.sel.k === "l" && UI.sel.i === k ? null : { k: "l", i: k }; SFX.click(); render(); return; }
  const x = t.closest("[data-x]"); if (x) { UI.sel = { k: "x", i: +x.dataset.x }; SFX.click(); render(); return; }
  const a = t.closest("[data-act]");
  if (a) {
    const act = a.dataset.act, i = UI.sel && UI.sel.i;
    if (act === "whole") { UI.sel = null; SFX.click(); render(); return; }
    if (act === "left") return move(i, -1);
    if (act === "right") return move(i, 1);
    if (act === "off") { chainNow().splice(i, 1); UI.sel = null; SFX.click(); save(); render(); return; }
    if (act === "page") { const id = chainNow()[i]; if (id) openEntry(id); return; }
  }
  if (t.closest("#pbSort")) {
    const ch = chainNow(), before = ch.join();
    S.board = ch.map((id, i) => ({ id, i })).sort((a, b) => PB_RANK[byId[a.id].f] - PB_RANK[byId[b.id].f] || a.i - b.i).map(x => x.id);
    UI.sel = null; save(); SFX.play("flip", { gain: 0.5, vary: 0.05 });
    toast(S.board.join() === before ? "These are already in the usual order." : "Moved into the order most players use.");
    render(); return;
  }
  if (t.closest("#pbClear")) { S.board = []; UI.sel = null; SFX.click(); save(); render(); return; }
});
window.renderBoard = () => render();
window.resetBoard = () => { UI.sel = null; UI.fam = "all"; };
window.boardLink = link; // used by the tester page check
}
boardUI();

/* ---------- TESTER ONLY: remove this block and the #tester panel in index.html before launch ---------- */
$("#testBoxes").addEventListener("click", () => { S.packs += 5; save(); SFX.click(); toast("5 test boxes added."); renderPacks(); });
// Start over: wipes this player's progress (here and in the account save). Needs a second tap within 4s.
$("#testReset").addEventListener("click", e => {
  const b = e.currentTarget;
  if (!b.classList.contains("armed")) {
    b.classList.add("armed"); b.textContent = "Tap again to wipe your collection";
    clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("armed"); b.textContent = "Start over as a new player"; }, 4000);
    return;
  }
  clearTimeout(b._t); b.classList.remove("armed"); b.textContent = "Start over as a new player";
  S = fresh(); window.resetGigs && window.resetGigs(); window.resetBattle && window.resetBattle(); window.resetBoard && window.resetBoard(); testEveryTier = false; testAllFoil = false; pendingPulls = null; famQueue.length = 0; Q = null; practice = false; wasEmpty = null;
  save(); if (saveDoc) { clearTimeout(writeTimer); flush(); }
  toast("Progress wiped. You're a new player.");
  if (location.hash && location.hash !== "#packs") location.hash = "#packs"; else renderView();
  scrollTo({ top: 0 }); setTimeout(maybeWelcome, 300);
});
// Add every pedal: puts one copy of each missing pedal in the collection, to look at every card and pedal page.
// Pedals already owned keep their copies. Finished families are marked done quietly (no bonus boxes, no celebration),
// the pity meter is left alone, and a pinned wishlist pedal is cleared as if it had been pulled. Needs a second tap within 4s.
$("#testAll").addEventListener("click", e => {
  const b = e.currentTarget, label = "Add every pedal";
  const missing = P.pedals.filter(p => !S.owned[p.id]);
  if (!missing.length) { toast("You already have every pedal."); return; }
  if (!b.classList.contains("armed")) {
    b.classList.add("armed"); b.textContent = `Tap again to add ${missing.length} pedals`;
    clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("armed"); b.textContent = label; }, 4000);
    return;
  }
  clearTimeout(b._t); b.classList.remove("armed"); b.textContent = label;
  const now = Date.now();
  missing.forEach((p, i) => { S.owned[p.id] = { n: 1, foil: false, at: now - (missing.length - i) }; });
  for (const f of P.families) if (P.pedals.filter(p => p.f === f.id).every(p => S.owned[p.id])) S.famDone[f.id] = 1;
  if (S.wish && S.owned[S.wish]) S.wish = "";
  pendingPulls = null; Q = null; save(); stats(); SFX.click();
  toast(`${missing.length} pedals added. Start over to go back to a new player.`);
  renderView();
});
$("#testParts").addEventListener("click", () => { S.parts += 1000; save(); stats(); SFX.click(); toast(`1,000 parts added. You have ${S.parts.toLocaleString()}.`); renderView(); });
// Foils, all but one per family: owns every pedal, makes all foil except one common in each unfinished foil family,
// so one foil pull or one Make it foil finishes that family. Families already done in foil stay done. No boxes are paid out here.
$("#testFoilSets").addEventListener("click", () => {
  const now = Date.now(); S.foilDone = S.foilDone || {};
  P.pedals.forEach((p, i) => { if (!S.owned[p.id]) S.owned[p.id] = { n: 1, foil: false, at: now - i }; });
  for (const f of P.families) {
    if (P.pedals.filter(p => p.f === f.id).every(p => S.owned[p.id])) S.famDone[f.id] = 1;
    if (S.foilDone[f.id]) continue;
    const all = P.pedals.filter(p => p.f === f.id), left = all.filter(p => p.t === 0).pop() || all[all.length - 1];
    all.forEach(p => { S.owned[p.id].foil = p.id !== left.id; });
  }
  if (S.wish && S.owned[S.wish]) S.wish = "";
  pendingPulls = null; Q = null; save(); stats(); SFX.click();
  toast("Every foil set is one card short. Make the last one foil from its pedal page, or pull it in foil.");
  renderView();
});
$("#testRarity").addEventListener("click", () => {
  if (S.packs < 1) { S.packs += 1; }
  testEveryTier = true; pendingPulls = null; save(); SFX.click(); renderPacks();
  toast("Your next box holds one pedal of every rarity.");
});
$("#testFoil").addEventListener("click", () => {
  if (S.packs < 1) { S.packs += 1; }
  testAllFoil = true; pendingPulls = null; save(); SFX.click(); renderPacks();
  toast("Every card in your next box is foil.");
});
// Skip a day: moves the last daily claim and today's quiz back a day, to try saved boxes and new questions.
$("#testDay").addEventListener("click", () => {
  const back = d => { const x = parseYmd(d); x.setDate(x.getDate() - 1); return ymd(x); };
  if (S.lastDaily) S.lastDaily = back(S.lastDaily);
  if (S.dq) S.dq.d = back(S.dq.d);
  if (S.dc) S.dc.d = back(S.dc.d);
  if (S.gig && S.gig.d) S.gig.d = back(S.gig.d);
  Q = null; save(); SFX.click(); renderView(); const w = dailyWaiting(); toast(`A day has passed: ${w} daily box${w === 1 ? "" : "es"} waiting.`);
});
$("#testRot").addEventListener("click", () => {
  const off = (S.rotOff || 0) + 1; S.rotOff = off;
  S.dc = null; S.wc = null; dayChal(); weekChal(); save(); SFX.click(); renderView();
  toast(`New challenges: ${rotById[dayChal().id].n} today, and ${weekChal().ids.length} for the week.`);
});
$("#testBattle").addEventListener("click", () => { S.bb = null; window.resetBattle && window.resetBattle(); save(); SFX.click(); toast("Battle ranks and deck reset."); if (location.hash === "#battle") window.renderBattle(); });
$("#testGigs").addEventListener("click", () => {
  if (!S.gig) S.gig = { d: "", f: {} };
  const r = (S.gig.r || 0) + 1;
  S.gig = { d: today(), r, best: [0, 0, 0], stars: [0, 0, 0], ch: [[], [], []], enc: 0, f: S.gig.f || {} };
  window.resetGigs && window.resetGigs(); save(); SFX.click(); renderView(); toast("Three new gigs for testing.");
});
$("#testSecrets").addEventListener("click", () => {
  if (S.gig) S.gig.f = {}; save(); SFX.click(); renderView(); toast("Gig Night secret combos hidden again.");
});
$("#testPity").addEventListener("click", () => {
  S.dry = PITY; if (S.packs < 1) S.packs += 1; pendingPulls = null; save(); SFX.click(); renderPacks();
  toast("Legendary meter filled. Your next box holds a legendary.");
});
$("#testCopies").addEventListener("click", () => {
  const l = Object.entries(S.owned).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
  if (!l) { toast("Open a box first."); return; }
  l[1].n += 4; save(); SFX.click(); toast(`Your ${byId[l[0]].n} now has ${l[1].n} copies.`); openEntry(l[0]);
});
}
