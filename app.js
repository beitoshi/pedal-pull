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
const FAMILY_BONUS = 3;
const PITY = 19;            // boxes in a row with no legendary; card 5 of the next box is then legendary
const DAILY_BANK = 2;       // daily boxes that wait for you if you miss days
const BONUS_EVERY = 3;      // every third daily box claimed brings a bonus box
const QUIZ_DAILY = 3, QUIZ_PARTS = 5;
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
const fresh = () => ({ v: 1, packs: 3, parts: 0, owned: {}, read: {}, opened: 0, lastDaily: "", streak: 0, claimed: {}, quiz: 0, famDone: {}, mute: false, show: [], welcomed: false, savedAt: 0, dry: 0, wish: "", clean: {}, dq: null });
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

/* ---------- sound: every sound is a recording from Kenney's Casino Audio (CC0), see sfx/CREDITS.txt ---------- */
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
  // the rarer the pedal, the bigger the reveal (Mixkit recordings, levelled to match)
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
      parts = row(a.k, 78, 42, 158, a.k > 6 ? 6.5 : a.k > 4 ? 8 : 10) + (a.fs === 2 ? sw(64, 140, 10) + sw(136, 140, 10) + led(100, 140) : sw(100, 140, 11) + led(150, 140));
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
    case "wedge":
      body = `<path d="M38 72 L162 48 L166 162 L34 162 Z"/>`;
      parts = row(a.k, 82, 68, 132, 10) + sw(100, 132, 11);
      break;
    default:
      body = `<rect x="58" y="30" width="84" height="140" rx="8"/>`;
      parts = (a.k === 2 ? knob(80, 58, 10) + knob(120, 58, 10) : a.k === 3 ? knob(78, 56, 10) + knob(122, 56, 10) + knob(100, 82, 8) : knob(80, 52, 9) + knob(120, 52, 9) + knob(80, 82, 9) + knob(120, 82, 9)) + led(100, 112) + sw(100, 140, 11);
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
function pickPedal(t) { const pool = P.pedals.filter(p => p.t === t); return pool[Math.floor(Math.random() * pool.length)]; }
let testEveryTier = false, testAllFoil = false; // TESTER ONLY
function rollPack() {
  const tiers = testEveryTier ? [0, 1, 2, 3, 4] : [pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(ODDS), pickTier(GUARANTEE)];
  // the legendary guarantee: after PITY boxes in a row with no legendary, card 5 is legendary
  if (!testEveryTier && (S.dry || 0) >= PITY && !tiers.includes(4)) tiers[4] = 4;
  testEveryTier = false;
  const allFoil = testAllFoil; testAllFoil = false;
  return tiers.map(t => ({ id: pickPedal(t).id, foil: allFoil || Math.random() < FOIL_CHANCE })).sort((a, b) => byId[a.id].t - byId[b.id].t);
}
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
      had.n++; if (x.foil) had.foil = true; S.parts += DUP_PARTS[p.t];
      const un = UNLOCKS.find(u => u.n === had.n);
      return { ...x, dup: true, parts: DUP_PARTS[p.t], unlock: un ? { n: had.n, t: unlockName(p, un) } : null };
    }
    S.owned[x.id] = { n: 1, foil: x.foil, at: Date.now(), nw: 1 };
    return { ...x, dup: false };
  });
  S.dry = pulls.some(x => byId[x.id].t === 4) ? 0 : (S.dry || 0) + 1;
  if (S.wish && S.owned[S.wish]) { wishFound = S.wish; S.wish = ""; }
  checkFamilies(); save();
  return true;
}
function checkFamilies() {
  for (const f of P.families) {
    if (S.famDone[f.id]) continue;
    if (P.pedals.filter(p => p.f === f.id).every(p => S.owned[p.id])) {
      S.famDone[f.id] = 1; S.packs += FAMILY_BONUS;
      famQueue.push(f.id); // celebrated once the cards are out (see celebrate)
    }
  }
}

/* Family complete (2026-12-15): finishing a family gets its own moment once the box's cards are out:
   the whole family fans out, then the bonus boxes drop in. It waits while a pedal sheet is open or a box is mid-reveal. */
const famQueue = [], FD = $("#famDone");
let famTimer = 0;
function celebrateSoon(ms) { clearTimeout(famTimer); famTimer = setTimeout(celebrate, ms); }
function celebrate() {
  if (!famQueue.length || !FD.hidden) return;
  if ($("#entry").open || tearing || (!RW.hidden && !RW.classList.contains("summary"))) return; // tried again later
  const f = famById[famQueue.shift()]; if (!f) return;
  const list = P.pedals.filter(p => p.f === f.id), n = list.length;
  const spread = Math.min(76, (n - 1) * 12), step = n > 1 ? spread / (n - 1) : 0;
  const fanEnd = 250 + n * 45 + 500, tinsAt = fanEnd + 50, doneAt = tinsAt + FAMILY_BONUS * 150 + 450;
  const sec = ms => (RM.matches ? 0 : ms / 1000).toFixed(2) + "s";
  FD.innerHTML = `<p class="eyebrow">Family complete</p><h2 id="fdTitle">${esc(f.n)}</h2>` +
    `<div class="ffan" aria-hidden="true">${list.map((p, i) => `<div class="fcard" style="--i:${i};--r:${(-spread / 2 + i * step).toFixed(1)}deg;--g:var(--t${p.t})">${art(p)}</div>`).join("")}</div>` +
    `<p class="fstory" style="--sd:${sec(fanEnd - 200)}">You found all ${n} pedals, so the family's full story is unlocked.</p>` +
    `<div class="ftins" aria-hidden="true" style="--td:${sec(tinsAt)}">${Array.from({ length: FAMILY_BONUS }, (_, i) => `<span class="ftin" style="--i:${i}"></span>`).join("")}</div>` +
    `<p class="fplus" style="--pd:${sec(doneAt - 250)}">+${FAMILY_BONUS} boxes</p>` +
    `<div class="row" style="--pd:${sec(doneAt - 250)}"><button class="btn" id="fdRead">Read the story</button><button class="btn ghost" id="fdOk">Keep going</button></div>`;
  FD.classList.remove("leaving"); FD.hidden = false; FD.dataset.f = f.id;
  document.documentElement.classList.add("locked");
  SFX.tier(3); buzz([20, 40, 30]);
  if (!RM.matches) {
    setTimeout(() => { if (!FD.hidden) { SFX.fan(); burst("var(--gold)"); } }, 300);
    for (let i = 0; i < FAMILY_BONUS; i++) setTimeout(() => { if (!FD.hidden) { SFX.clank(0.55); buzz(10); } }, tinsAt + i * 150 + 340);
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
  boxbtn.style.setProperty("--lc", `var(--t${best})`); boxbtn.classList.add("hint");
}
function tear(lifted) {
  if (tearing || !FD.hidden) return;
  if (S.packs < 1) { toast("No boxes left. Claim your daily box or finish a challenge."); return; }
  tinHint();
  tearing = true; boxbtn.disabled = true; $("#openBtn").disabled = true;
  lifted = lifted === true;
  // a lid lifted by hand skips the shake: it is already on its way open
  const steps = RM.matches ? TIMING.box.reduced : lifted ? TIMING.box.lifted : TIMING.box.tap;
  const at = (ms, fn) => setTimeout(fn, ms);
  if (!lifted) at(steps[0], () => { boxbtn.classList.add("shake"); SFX.thud(); buzz(15); });
  at(steps[1], () => { boxbtn.classList.remove("shake"); boxbtn.classList.add("open"); if (!lifted) { SFX.lid(); buzz(25); } });
  at(steps[2], () => { boxbtn.classList.add("rise"); SFX.shimmer(); });
  at(steps[3] - TIMING.box.fadeBefore, () => { if (!RM.matches) boxbtn.classList.add("fade"); });
  at(steps[3], () => {
    tearing = false; boxbtn.className = "boxbtn";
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
    lift.moved = true; boxbtn.classList.remove("dropping", "hint"); void boxbtn.offsetWidth; tinHint(); boxbtn.classList.add("lifting");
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
    setTimeout(() => boxbtn.classList.remove("dropping", "hint"), 320);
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
  renderGoals();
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
    `<p style="margin:0">Every box holds five cards. Cards 1 to 4 roll on the main odds, and card 5 is always rare or better. Within a rarity, every pedal from both seasons is equally likely.</p></div>` +
    `<div class="otable" role="region" aria-label="Odds table" tabindex="0"><table><thead><tr><th scope="col">Rarity</th><th scope="col">Pedals</th><th scope="col">Cards 1 to 4</th><th scope="col">Card 5</th><th scope="col">Parts per duplicate</th><th scope="col">Parts to make</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<div><h3>Legendary guarantee</h3><p style="margin:0">About 1 box in ${perBox} holds a legendary. If ${PITY} boxes in a row hold none, card 5 of the next box is legendary, so you never open more than ${PITY + 1} boxes without one. You're at ${Math.min(S.dry || 0, PITY)} of ${PITY}.</p></div>` +
    `<div><h3>Foil</h3><p style="margin:0">Each card has a 1 in ${Math.round(1 / FOIL_CHANCE)} chance of being foil. Foil only changes the look.</p></div>` +
    `<div><h3>Extra copies</h3><p style="margin:0">A duplicate pays the parts in the table and counts toward its pedal's unlocks: copy 2 opens its collector's file, copy 3 its lineage trail, and copy 5 a road-worn version of its card art. Epic and legendary pedals also get notes on how they sound and where you've heard them.</p></div>` +
    `<div><h3>Free boxes</h3><ul><li>One daily box. If you miss days, up to ${DAILY_BANK} wait for you.</li><li>Every ${ordinal(BONUS_EVERY)} daily box you claim brings a bonus box. Missing a day never resets the count.</li><li>${FAMILY_BONUS} boxes for each family you finish, and more for challenges.</li><li>${QUIZ_DAILY} lineage questions a day, worth ${QUIZ_PARTS} parts for each right answer.</li></ul></div>` +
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
  let list = P.pedals.filter(p => (!f || p.f === f) && (t === "" || p.t === +t) && (o === "all" || (o === "own") === !!S.owned[p.id]) && (!q || (p.n + " " + p.m).toLowerCase().includes(q)));
  const yr = p => p.y || 9999;
  const sorters = { fam: (a, b) => famOrder[a.f] - famOrder[b.f] || yr(a) - yr(b), year: (a, b) => yr(a) - yr(b), tier: (a, b) => b.t - a.t || yr(a) - yr(b), name: (a, b) => a.n.localeCompare(b.n) };
  list.sort(sorters[s]);
  const own = Object.keys(S.owned).length;
  $("#colSum").textContent = `${own} of ${P.pedals.length} pedals collected`;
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
    const all = P.pedals.filter(p => p.f === f.id), got = all.filter(p => S.owned[p.id]).length, done = got === all.length;
    return `<button class="set${done ? " done" : ""}" data-set="${f.id}" aria-pressed="${$("#ff").value === f.id}">` +
      `<span class="setnm">${esc(f.n)}</span><span class="setn">${got} of ${all.length}</span><i style="width:${got / all.length * 100}%"></i></button>`;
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
  IN.hidden = false; document.documentElement.classList.add("locked");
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
    if (RW.hidden) document.documentElement.classList.remove("locked");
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
  x.fillText(`${P.season} · ${Object.keys(S.owned).length} of ${P.pedals.length} collected`, W / 2, 1284);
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
  if (RW.hidden && IN.hidden) document.documentElement.classList.remove("locked");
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
  $("#fams").innerHTML = P.families.map(f => `<button data-f="${f.id}" aria-pressed="${f.id === curFam}">${esc(f.n)}</button>`).join("");
  const f = famById[curFam], all = P.pedals.filter(p => p.f === f.id), have = all.filter(p => S.owned[p.id]).length, done = have === all.length;
  $("#famHead").innerHTML = `<div class="sechead" style="margin-top:8px"><div><h2>${esc(f.n)}</h2><p class="muted" style="margin:6px 0 0">${esc(f.place)}. ${esc(f.blurb)}</p></div><p><b>${have}</b> of ${all.length} found</p></div>` +
    `<div class="progress" style="margin-top:10px"><i style="width:${have / all.length * 100}%"></i></div>` +
    (done ? `<div class="story"><h3 style="margin-bottom:8px">The full story</h3><p style="margin:0">${esc(f.story)}</p></div>`
          : `<div class="story"><b>The family story unlocks when the tree is complete.</b> <span class="muted">Finishing it also adds ${FAMILY_BONUS} boxes.</span></div>`);
  const node = id => {
    const p = byId[id], own = !!S.owned[id], ch = (kids[id] || []).slice().sort((a, b) => (byId[a].y || 9999) - (byId[b].y || 9999));
    return `<li><button class="node t${p.t}${own ? "" : " miss"}" data-id="${id}">${art(p, !own)}<span><b>${esc(p.n)}</b><br><span class="rel">${esc(p.yr)}${p.r ? " · " + esc(p.r) : ""} · ${TIERS[p.t]}</span></span></button>` +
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
function renderChallenges() {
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
  S.claimed[c.id] = 1; S.packs += c.r; save(); SFX.tier(2); toast(`${c.r} box${c.r > 1 ? "es" : ""} added.`);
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
  if (right) S.quiz++;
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
  out.push(`Worth ${DUP_PARTS[p.t]} parts for each extra copy, and ${CRAFT_COST[p.t]} parts to make.`);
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
function openEntry(id, fromEl) {
  const p = byId[id]; if (!p) return;
  markSeen(id);
  entryId = id; sampleOn = false;
  const own = !!S.owned[id], f = famById[p.f];
  if (own && !S.read[id]) { S.read[id] = 1; save(); }
  const parent = p.p ? byId[p.p] : null, ch = (kids[id] || []).map(k => byId[k]);
  const lin = `<div><h3>Lineage</h3>${parent ? `<p style="margin:0 0 8px">A ${esc(p.r)} of:</p><div class="lineage"><button data-go="${parent.id}">${esc(parent.n)}</button></div>` : `<p style="margin:0 0 8px">The root of the ${esc(f.n)} tree.</p>`}` +
    (ch.length ? `<p style="margin:12px 0 8px">Leads to:</p><div class="lineage">${ch.map(c => `<button data-go="${c.id}">${esc(c.n)}</button>`).join("")}</div>` : "") + `</div>`;
  const src = p.s.length ? `<div><h3>Sources</h3><ul>${p.s.map(s => `<li><a href="${P.sources[s][1]}" target="_blank" rel="noopener">${esc(P.sources[s][0])}</a></li>`).join("")}</ul></div>` : `<div><h3>Sources</h3><p style="margin:0" class="muted">Not yet checked against a source.</p></div>`;
  const fl = p.fl.length ? `<div class="flag"><b>Not confirmed yet:</b><ul style="margin:6px 0 0">${p.fl.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  const head = `<div class="ehead"><div>${card(p, { foil: S.owned[id]?.foil })}</div><div><span class="muted">${esc(f.n)} family</span><h2>${esc(p.n)}</h2>` +
    `<p style="margin:0">${own ? esc(p.lore) : "Pull this pedal from a box, or make it from parts, to unlock its story."}</p>` +
    `<div class="facts"><div><small>Maker</small>${esc(p.m)}</div><div><small>Years</small>${esc(p.yr)}</div><div><small>Country</small>${esc(p.c || "Not confirmed")}</div>` +
    `<div><small>Tier, ${esc(seasonOf(p))}</small><span style="color:var(--t${p.t});font-weight:800">${TIERS[p.t]}</span></div>${SHOW_PRICES ? `<div><small>Logged value</small><span id="pHead">${esc(priceLine(id))}</span></div>` : ""}` +
    (own ? `<div><small>Copies</small>${S.owned[id].n}${S.owned[id].foil ? ", one foil" : ""}</div>` : "") + `</div>` +
    (own ? `<button class="btn ghost small" id="showBtn" style="margin-top:14px">${shown().includes(id) ? "Remove from showcase" : "Add to showcase"}</button>` : "") + `</div></div>`;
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
const VIEWS = ["packs", "collection", "families", "challenges"];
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
  document.querySelectorAll("nav a").forEach(a => { if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  moveLens();
  if (v === "packs" && $("#revealWrap").hidden) renderPacks();
  if ($("#welcome").open && (S.welcomed || S.opened)) $("#welcome").close();
  if (v === "collection") renderCollection();
  if (v === "families") renderFamilies();
  if (v === "challenges") renderChallenges();
  stats();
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
  S = fresh(); testEveryTier = false; testAllFoil = false; pendingPulls = null; famQueue.length = 0; Q = null; practice = false; wasEmpty = null;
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
  Q = null; save(); SFX.click(); renderView(); const w = dailyWaiting(); toast(`A day has passed: ${w} daily box${w === 1 ? "" : "es"} waiting.`);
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
