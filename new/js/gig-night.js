/* Pedal Pull: Gig Night.
   Three gigs a day. Each band asks for kinds of pedal; you build a board from your own pedals and play it for a
   score. */
import {
  $,
  byId,
  esc,
  fadeBack,
  keepFocus,
  P,
  redraw,
  S,
  save,
  stats,
  TIERS,
  toast,
  today,
  shortName
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, rng, seedOf } from "./pedal-art.js";
import { burst, RM } from "./box.js";
import { keyHTML } from "./family-plates.js";
import { renderPlay } from "./challenges.js";
import { carryFeel, ownFeel, PICK_CROWD, earnPick, pickGot } from "./picks.js";

/* ---------- Gig Night, simpler ----------
   A band asks for kinds of pedals in plain words: a drive, a fuzz, a wah, a chorus, a phaser, a delay or a
   reverb. No years, countries
   or model names to know. You put up to four of your pedals on the board, first to last, and the score shows as you
   build: each pedal adds Tone, and the order changes the Crowd. Score = Tone x Crowd. Play runs the set and banks
   your stars. The whole gig fits on one screen; only your pedals scroll.

   How a day works:
   - todaysGigs picks three band briefs (GIGS) and three venues (VENUES) from the day's date, so everyone gets the
     same gigs all day and new ones at midnight.
   - scoreChain scores a board. pedalTone gives each pedal's Tone; the order rules (GIG_RULES) add to or take from
     the Crowd, which starts at 1 and never drops below 0.5.
   - Stars are measured against the best board you could build from the pedals you own, before the Full pedalboard
     rule (bestPossible), so a small collection can still reach 3. Stars pay parts once (GIG_STAR_PARTS), and 3 stars
     on all three gigs pays a box.
   - The day's stars, best scores and boards are kept in S.gig (see docs/save-format.md). */

export const GIG_KIND = {
  ts: "drive",
  kl: "drive",
  rat: "drive",
  bm: "fuzz",
  ff: "fuzz",
  wah: "wah",
  dly: "delay",
  rv: "reverb",
  bb: "drive",
  oct: "fuzz",
  ch: "chorus",
  ph: "phaser"
};
const GIG_KINDS = ["drive", "fuzz", "wah", "chorus", "phaser", "delay", "reverb"];
export const GIG_KN = {
  drive: "Drive",
  fuzz: "Fuzz",
  wah: "Wah",
  chorus: "Chorus",
  phaser: "Phaser",
  delay: "Delay",
  reverb: "Reverb"
};
// the plate on each kind's button (js/family-plates.js): five kinds are one family, drive and fuzz have their own
const GIG_PLATE = { drive: "drive", fuzz: "fuzz", wah: "wah", chorus: "ch", phaser: "ph", delay: "dly", reverb: "rv" };
/* the buttons in one row, or two when there are more than five, the shorter first; both rows fill the width */
const keyRows = keys =>
  (keys.length > 5 ? [keys.slice(0, keys.length >> 1), keys.slice(keys.length >> 1)] : [keys])
    .map(r => `<div class="gfr">${r.join("")}</div>`)
    .join("");
const GIG_DAILY = 3;
const GIG_STAR_PARTS = [0, 5, 10, 20]; // total parts for 0, 1, 2 and 3 stars on one gig; better runs pay the difference
const GIG_PICKS = 1; // picks a night's gigs can give: the first gig to reach 3 stars today (was one per gig)
const GIG_STAR_AT = [0.35, 0.65, 0.9]; // stars at these shares of the best board you could build from the pedals you own
// Tone for each pedal: base for any pedal, main if it's the kind the band wants most (the first in w), also for
// its other kinds, and tier for each step of rarity above Common
const GIG_TONE = { base: 10, main: 30, also: 15, tier: 3 };
const GIG_OFF = -1; // Crowd lost for each pedal of a kind the band didn't ask for, so the best board follows the brief
/* A full pedalboard, the kind a guitarist would build: at least GIG_RIG_KINDS kinds of pedal, with everything the band
   asked for among them. It adds GIG_RIG to the Crowd, and its other kinds cost nothing. */
const GIG_RIG_KINDS = 3;
const GIG_RIG = 2;

/* Band briefs. Bands and their names are made up. w: the kinds of pedal the sound wants, main first. pk: a few
   bands also ask for a light touch or a heavy attack, and a carried pick with that feel adds PICK_CROWD to the
   Crowd (picks.js). */
const GIGS = [
  {
    id: "festfuzz",
    band: "The Velvet Static",
    sound: "festival fuzz",
    say: "Big, woolly fuzz with a wah on top, like the summer festivals of the late 60s.",
    w: ["fuzz", "wah"]
  },
  {
    id: "shoegaze",
    band: "Lowlight Choir",
    sound: "a shoegaze wall",
    say: "A wall of fuzz you can lie down in, washed in reverb.",
    w: ["fuzz", "reverb"]
  },
  {
    id: "bluesdrive",
    band: "Desert Kings",
    sound: "Texas blues",
    say: "A warm overdrive that sings on every bent note, with a wah for the solos.",
    w: ["drive", "wah"]
  },
  {
    id: "dub",
    band: "Glass Harbor",
    sound: "dub echoes",
    say: "Long echoes that feed back on themselves between the beats.",
    w: ["delay", "reverb"]
  },
  {
    id: "boutique",
    band: "The Copper Pennies",
    sound: "a clean boost",
    say: "Push the amp harder without changing its voice. A good drive does it.",
    w: ["drive"]
  },
  {
    id: "arena",
    band: "Neon Lagoon",
    sound: "an 80s arena lead",
    say: "A singing lead with an echo behind every note.",
    w: ["drive", "delay"]
  },
  {
    id: "psychwah",
    band: "Mothwing",
    sound: "a psych wah freakout",
    say: "Vocal wah sweeps over a fuzz that's about to fall apart.",
    w: ["wah", "fuzz"]
  },
  {
    id: "doom",
    band: "Static Bloom",
    sound: "stoner doom",
    say: "Slow riffs and huge sustain. Fuzz first, then more dirt.",
    w: ["fuzz", "drive"],
    pk: "heavy"
  },
  {
    id: "ambient",
    band: "Harbour Lights",
    sound: "ambient swells",
    say: "Soft swells that fill the room without getting loud.",
    w: ["reverb", "delay"],
    pk: "light"
  },
  {
    id: "indie",
    band: "Paper Lanterns",
    sound: "indie crunch",
    say: "Crunchy chords that stay clear, with a bit of room around them.",
    w: ["drive", "reverb"],
    pk: "light"
  },
  {
    id: "surf",
    band: "The Riptides",
    sound: "surf twang",
    say: "Splashy reverb on every note, the wetter the better.",
    w: ["reverb"]
  },
  {
    id: "garage",
    band: "Brick Lane Riot",
    sound: "garage fuzz",
    say: "Raw, splatty fuzz and nothing polite.",
    w: ["fuzz"],
    pk: "heavy"
  },
  {
    id: "funk",
    band: "The Sunday Strut",
    sound: "a funky wah",
    say: "Choppy rhythm guitar with a wah that talks on every strum.",
    w: ["wah", "drive"]
  },
  {
    id: "echo",
    band: "The Tape Ghosts",
    sound: "slapback echo",
    say: "Quick echoes that make one guitar sound like two.",
    w: ["delay"]
  },
  {
    id: "jangle",
    band: "Coastline Tapes",
    sound: "80s jangle pop",
    say: "Bright, shimmering chords with chorus on every strum and a little room around them.",
    w: ["chorus", "reverb"]
  },
  {
    id: "newwave",
    band: "Polar Signal",
    sound: "cold new wave",
    say: "A wide, icy chorus with echoes bouncing between the speakers.",
    w: ["chorus", "delay"]
  },
  {
    id: "grunge",
    band: "Rainy Basement",
    sound: "90s grunge",
    say: "Watery chorus over a sludgy fuzz.",
    w: ["chorus", "fuzz"]
  },
  {
    id: "funkphase",
    band: "The Velvet Hustle",
    sound: "70s funk swirl",
    say: "A slow phaser swirl under tight rhythm chords, with a little grit.",
    w: ["phaser", "drive"]
  },
  {
    id: "spacerock",
    band: "Orbit Nine",
    sound: "space rock",
    say: "Phaser swooshes over a big fuzz, like a rocket taking off.",
    w: ["phaser", "fuzz"]
  }
];

/* Venues each bend one rule: max pedals on the board, dbl doubles a pedal's Tone, fuzzx multiplies the Fuzz Face
   first rule, soft cancels Crowd losses. */
const VENUES = [
  { id: "club", n: "Small club", rule: "Three pedals at most.", max: 3 },
  {
    id: "fest",
    n: "Festival stage",
    rule: "Delays and reverbs add double Tone.",
    dbl: p => GIG_KIND[p.f] === "delay" || GIG_KIND[p.f] === "reverb"
  },
  { id: "pub", n: "Pub back room", rule: "Common and uncommon pedals add double Tone.", dbl: p => p.t <= 1 },
  { id: "basement", n: "Basement show", rule: "Fuzz Face first is worth double.", fuzzx: 2 },
  { id: "studio", n: "Studio session", rule: "No Crowd is lost for an awkward order.", soft: true },
  { id: "stadium", n: "Stadium", rule: "Room for five pedals.", max: 5 }
];

/* Order rules, in plain words. Each counts once per board. Secret ones stay hidden in the list until a board sets
   them off. v is what the rule adds to the Crowd. "off" (each: true) counts once for every off-brief pedal. */
const GIG_RULES = [
  {
    id: "fuzzfirst",
    n: "Fuzz Face first",
    v: 1,
    t:
      "A Fuzz Face first on the board, straight after the guitar, for a band that wants fuzz. Old fuzz " +
      "like it wants the guitar's own signal."
  },
  { id: "wahdrive", n: "Wah before dirt", v: 1, t: "A wah with a drive or fuzz somewhere after it." },
  { id: "delaylast", n: "Echoes last", v: 1, t: "A delay or reverb at the end, nearest the amp." },
  { id: "mud", n: "Muddy echoes", v: -0.5, t: "A drive or fuzz after a delay or reverb blurs the echoes." },
  { id: "stack", n: "Stacked dirt", v: 0.5, secret: true, t: "A drive straight before another drive or a fuzz." },
  { id: "trail", n: "Echo into room", v: 0.5, secret: true, t: "A delay straight before a reverb." },
  {
    id: "swirl",
    n: "Swirl after dirt",
    v: 0.5,
    secret: true,
    t: "A chorus or phaser somewhere after a drive or fuzz."
  },
  { id: "line", n: "Family line", v: 1, secret: true, t: "A pedal and the one it came from, both on the board." },
  { id: "whole", n: "Their whole sound", v: 1, t: "Every kind of pedal the band asked for is on the board." },
  {
    id: "rig",
    n: "Full pedalboard",
    v: GIG_RIG,
    t: "Three or more kinds of pedal, with everything the band asked for."
  },
  {
    id: "pick",
    n: "Right pick",
    v: PICK_CROWD,
    t: "The band asks for a light touch or a heavy attack, and the pick in your pocket has that feel."
  },
  {
    id: "off",
    n: "Not their sound",
    v: GIG_OFF,
    each: true,
    t: "Each pedal of a kind the band didn't ask for. A Full pedalboard loses nothing."
  }
];
const gigRule = Object.fromEntries(GIG_RULES.map(r => [r.id, r]));
const gigMax = v => v.max || 4;
const gigKind = p => GIG_KIND[p.f];

/* What one pedal adds to the Tone on this gig, before the order counts. */
function pedalTone(p, g, v) {
  const t = [{ v: GIG_TONE.base, why: "Stomp" }];
  const wi = g.w.indexOf(gigKind(p));
  if (wi === 0) t.push({ v: GIG_TONE.main, why: "The sound they want" });
  else if (wi > 0) t.push({ v: GIG_TONE.also, why: "Also wanted" });
  if (p.t) t.push({ v: GIG_TONE.tier * p.t, why: TIERS[p.t] });
  let n = t.reduce((s, x) => s + x.v, 0);
  if (v.dbl && v.dbl(p)) {
    t.push({ v: n, why: v.n });
    n *= 2;
  }
  return { n, t };
}

/* Score one board. ids: pedal ids in order. pk: true when the pick counts (the one you carry has the feel the band
   asks for, or, for the star lines, you own one that does). plain: true leaves the Full pedalboard rule out, for the
   star lines. Returns each pedal's steps, so the screen can play them back. */
function scoreChain(ids, g, v, pk, plain) {
  const ch = ids.map(id => byId[id]).filter(Boolean);
  const isRig = ps => {
    const ks = new Set(ps.map(gigKind));
    return ks.size >= GIG_RIG_KINDS && g.w.every(k => ks.has(k));
  };
  const rig = !plain && isRig(ch);
  const dirt = p => gigKind(p) === "drive" || gigKind(p) === "fuzz";
  const space = p => gigKind(p) === "delay" || gigKind(p) === "reverb";
  let tone = 0,
    crowd = 1;
  const steps = [],
    fired = [];
  ch.forEach((p, i) => {
    const c = [],
      next = ch[i + 1],
      after = ch.slice(i + 1);
    const pt = pedalTone(p, g, v);
    const add = (id, x) => {
      if (x < 0 && v.soft) return;
      if (fired.includes(id)) return;
      c.push({ v: x, rule: id });
      fired.push(id);
    };
    // every off-brief pedal counts, so it skips add()'s once-only check; on a full pedalboard none does
    if (!rig && !g.w.includes(gigKind(p))) c.push({ v: GIG_OFF, rule: "off" });
    // Fuzz Face family only, as the Board teaches, and only for a band that wants fuzz
    if (i === 0 && p.f === "ff" && g.w.includes("fuzz") && ch.length > 1) add("fuzzfirst", 1 * (v.fuzzx || 1));
    if (i === 0 && g.pk && pk) add("pick", PICK_CROWD);
    if (gigKind(p) === "wah" && after.some(dirt)) add("wahdrive", 1);
    if (space(p) && i === ch.length - 1 && ch.length > 1) add("delaylast", 1);
    if (space(p) && after.some(dirt)) add("mud", -0.5);
    if (gigKind(p) === "drive" && next && dirt(next)) add("stack", 0.5);
    if (gigKind(p) === "delay" && next && gigKind(next) === "reverb") add("trail", 0.5);
    if ((gigKind(p) === "chorus" || gigKind(p) === "phaser") && ch.slice(0, i).some(dirt)) add("swirl", 0.5);
    if (ch.some(q => q !== p && (q.p === p.id || p.p === q.id))) add("line", 1);
    if (g.w.length > 1 && g.w.every(k => ch.slice(0, i + 1).some(q => gigKind(q) === k))) add("whole", 1);
    if (rig && isRig(ch.slice(0, i + 1))) add("rig", GIG_RIG);
    tone += pt.n;
    // the Crowd changes as each pedal is reached, so the screen can play the set back pedal by pedal
    crowd = Math.max(0.5, crowd + c.reduce((s, x) => s + x.v, 0));
    steps.push({ id: p.id, tone: pt.n, tparts: pt.t, crowd: c, toneSoFar: tone, crowdSoFar: crowd });
  });
  return { steps, tone, crowd, score: Math.round(tone * crowd), fired };
}

const gigPar = {},
  GIG_PAR_PER_FAM = 5;
/* The best score a board of the given pedals could reach (every pedal if none given), by a beam search over ordered
   boards: build boards one pedal longer at a time, keep the 30 most promising, and remember the best seen.
   It may miss the true best board in rare cases, which only makes the stars a little easier.
   The star lines come from the pedals you own, so a new collection can still reach 3 stars. They leave the Full
   pedalboard rule out: it helps a board reach 3 stars and never moves the marks, so no other board loses a star to
   it. Results are cached by gig, venue and pool in gigPar. */
function bestPossible(g, v, pool) {
  // same order every time, so the same pedals give the same par
  const list = (pool && pool.length ? pool : P.pedals).slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  const pk = !!g.pk && ownFeel(g.pk);
  const key = g.id + ":" + v.id + ":" + list.length + ":" + seedOf(list.map(p => p.id).join()) + (pk ? ":pk" : "");
  if (gigPar[key]) return gigPar[key];
  // only the strongest few pedals of each family can be on a best board, so search those (same result, far fewer
  // steps)
  const top = {};
  for (const p of list) (top[p.f] = top[p.f] || []).push(p);
  const ids = Object.values(top).flatMap(ps =>
    ps
      .map(p => ({ p, n: pedalTone(p, g, v).n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, GIG_PAR_PER_FAM)
      .map(x => x.p.id)
  );
  const max = Math.min(gigMax(v), ids.length);
  let beam = [[]],
    best = { score: 0, ids: [] };
  for (let d = 0; d < max; d++) {
    const next = [];
    for (const ch of beam)
      for (const id of ids) {
        if (ch.includes(id)) continue;
        const c = [...ch, id],
          r = scoreChain(c, g, v, pk, true);
        next.push({ c, s: r.score + r.tone * 0.5 });
        if (r.score > best.score) best = { score: r.score, ids: c };
      }
    next.sort((a, b) => b.s - a.s);
    beam = next.slice(0, 30).map(x => x.c);
  }
  return (gigPar[key] = best);
}
// the scores for 1, 2 and 3 stars: shares of the best possible board (GIG_STAR_AT), rounded to 5, at least 5
const starLines = (g, v) => {
  const b = bestPossible(
    g,
    v,
    P.pedals.filter(p => S.owned[p.id])
  ).score;
  return GIG_STAR_AT.map(f => Math.max(5, Math.round((b * f) / 5) * 5));
};
const starsFor = (score, lines) => lines.filter(x => score >= x).length;

/* Today's three gigs, the same for the whole day, each at a different venue. */
function todaysGigs(day) {
  const r = rng(seedOf("gig2:" + day));
  const gs = [...GIGS],
    vs = [...VENUES],
    out = [];
  for (let i = 0; i < GIG_DAILY; i++) {
    const g = gs.splice(Math.floor(r() * gs.length), 1)[0];
    const v = vs.splice(Math.floor(r() * vs.length), 1)[0];
    out.push({ g, v });
  }
  return out;
}

/* ---------- the Gig Night screens ---------- */
export function gigUI() {
  const GV = $("#gigs");
  const GA = document.createElement("div");
  GA.id = "gigArena";
  GA.hidden = true;
  GA.tabIndex = -1;
  GA.setAttribute("role", "region");
  GA.setAttribute("aria-label", "Gig");
  document.body.appendChild(GA);
  keepFocus(GA);
  const G = { open: -1, pick: -1, playing: false, res: null, help: false, fam: "", t: [], day: "" };
  function arena(on) {
    const opening = on && GA.hidden;
    if (!on && !GA.hidden) fadeBack("#v-gigs");
    GA.hidden = !on;
    if (opening) GA.focus({ preventScroll: true });
    document.body.classList.toggle("gigon", on);
  }

  // today's state; a new day brings new gigs and clears stars, but secrets found stay found
  function gigDay() {
    const d = today();
    if (!S.gig || typeof S.gig !== "object") S.gig = { d: "", f: {} };
    if (S.gig.d !== d) S.gig = { d, best: [0, 0, 0], stars: [0, 0, 0], ch: [[], [], []], enc: 0, f: S.gig.f || {} };
    if (!Array.isArray(S.gig.ch)) S.gig.ch = [[], [], []];
    if (!S.gig.f) S.gig.f = {};
    return S.gig;
  }
  const dayGigs = () => todaysGigs(gigDay().d);
  const ownedPedals = () => P.pedals.filter(p => S.owned[p.id]);
  const starRow = n =>
    `<span class="gstars" aria-label="${n} of 3 stars">` +
    [0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("") +
    `</span>`;
  const wantChips = (g, cls = "") =>
    g.w.map((k, i) => `<span class="gwk${i ? "" : " main"} ${cls}">${GIG_KN[k]}</span>`).join("");
  function clearTimers() {
    G.t.forEach(clearTimeout);
    G.t = [];
  }
  const later = (fn, ms) => G.t.push(setTimeout(fn, ms));
  const crowdFmt = x => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, "");

  /* the list of tonight's three gigs: one short screen */
  // left open past midnight: last night's gig closes and tonight's three are shown
  function newNight() {
    if (G.playing || !G.day || G.day === today()) return false;
    clearTimers();
    Object.assign(G, { open: -1, pick: -1, res: null, help: false, fam: "", day: today() });
    return true;
  }
  function render() {
    if (!GV) return;
    if (!newNight()) G.day = today();
    gigDay();
    if (G.open >= 0) return renderGig();
    arena(false);
    clearTimers();
    G.playing = false;
    G.res = null;
    G.pick = -1;
    const day = dayGigs(),
      st = S.gig.stars,
      total = st.reduce((a, b) => a + b, 0),
      earned = st.reduce((a, n) => a + GIG_STAR_PARTS[n], 0);
    const have = ownedPedals().length;
    GV.innerHTML =
      `<a class="gback small" href="#play">‹ Play</a><p class="eyebrow">Tonight's gigs</p>` +
      `<div class="sechead"><h2>Gig Night</h2>` +
      `<p class="muted">Each band asks for a kind of sound, like a fuzz or a delay. ` +
      `Put up to four of your pedals on the board and play the set.</p></div>` +
      (have
        ? ""
        : `<div class="gempty"><p>You need pedals to play a gig. ` +
          `Open a box and come back with your first pulls.</p>` +
          `<a class="btn" href="#packs">Open a box</a></div>`) +
      `<div class="gtix">` +
      day
        .map(
          ({ g, v }, i) =>
            `<button class="gticket" data-gig="${i}" ${have ? "" : "disabled"}>` +
            `<span class="gvenue">${esc(v.n)}<small>${esc(v.rule)}</small></span>` +
            `<span class="gband">${esc(g.band)}</span><span class="gsound">wants ${esc(g.sound)}</span>` +
            `<span class="gwants">${wantChips(g)}</span>` +
            `<span class="gfoot">${starRow(st[i])}<span class="small muted">` +
            (S.gig.best[i] ? "Best " + S.gig.best[i].toLocaleString() : "Not played yet") +
            `</span></span></button>`
        )
        .join("") +
      `</div>` +
      `<div class="gday"><div class="row" style="justify-content:space-between"><span><b>${total}` +
      ` of 9 stars</b> today · ${earned} parts earned</span><span class="small muted">` +
      (S.gig.enc ? "Encore box earned" : "9 stars brings a box") +
      `</span></div><div class="progress"><i style="width:${(total / 9) * 100}%"></i></div>` +
      `<p class="small muted" style="margin:8px 0 0">Stars pay parts: 5 for one, 10 for two, 20 for three. ` +
      `Only your best counts. New gigs at midnight.</p></div>`;
  }

  /* one gig, on one screen: the brief, the score, the board, then your pedals (the only part that scrolls) */
  // next: what takes the keyboard's focus when the button pressed is gone after this
  function renderGig(next = "") {
    const { g, v } = dayGigs()[G.open],
      i = G.open,
      ch = (S.gig.ch[i] = (S.gig.ch[i] || []).filter(id => S.owned[id]).slice(0, gigMax(v)));
    arena(true);
    // a result keeps the marks it was played for: the pick it just won can raise the next ones
    const lines = G.res?.lines || starLines(g, v),
      top = lines[2] * 1.15,
      r = scoreChain(ch, g, v, !!g.pk && carryFeel(g.pk)),
      live = !G.playing && !G.res;
    const own = ownedPedals().map(p => ({ p, n: pedalTone(p, g, v).n, wi: g.w.indexOf(gigKind(p)) }));
    const kinds = GIG_KINDS.filter(k => own.some(o => gigKind(o.p) === k));
    const wanted = own.filter(o => o.wi >= 0);
    if (
      !G.fam ||
      (G.fam === "want" && !wanted.length) ||
      (G.fam !== "want" && G.fam !== "all" && !kinds.includes(G.fam))
    )
      G.fam = wanted.length ? "want" : "all";
    const list = own
      .filter(o => G.fam === "all" || (G.fam === "want" ? o.wi >= 0 : gigKind(o.p) === G.fam))
      .sort((a, b) => (a.wi < 0) - (b.wi < 0) || a.wi - b.wi || b.n - a.n || a.p.n.localeCompare(b.p.n));
    // while you build, only Tone shows; the Crowd, the score and the stars are the payoff when you play
    const done = G.res && G.res.r,
      tot = done ? done.score : 0,
      tone = live ? r.tone : done ? done.tone : 0,
      crowd = done ? done.crowd : 1;
    const chips = "";
    const tip = !ch.length
      ? "Tap your pedals below to put them on the board, guitar first. Green ones are what the band wants."
      : G.pick >= 0
        ? "Tap another slot to swap, or the same one to take it off."
        : "Play what they want plus other kinds for a Full pedalboard. Order counts: a wah before dirt, a delay or reverb last.";
    // the rules and the result lie over the gig, so nothing under them takes the keyboard meanwhile
    const over = G.res || G.help ? " inert" : "",
      html =
        `<div class="gamain"${over}>` +
        `<div class="gatop"><button class="btn small ghost" id="gBack">All gigs</button><span class="gard">Gig ${i + 1}` +
        ` of ${GIG_DAILY} ${starRow(S.gig.stars[i])}</span>` +
        `<button class="btn small ghost gq" id="gHelp" aria-label="How scoring works">?</button></div>` +
        `<div class="gabrief"><div class="gabl"><small>${esc(v.n)} · ${esc(v.rule)}</small><b>${esc(g.band)}` +
        `</b><span>${esc(g.say)}</span></div><div class="gabw"><small>Wants</small>${wantChips(g)}` +
        (g.pk
          ? `<span class="gpk${carryFeel(g.pk) ? " ok" : ""}" title="A ${g.pk} pick in your pocket adds +${PICK_CROWD} Crowd">` +
            `${g.pk === "light" ? "Light touch" : "Heavy attack"}</span>`
          : "") +
        `</div></div>` +
        `<div class="gascore"><div class="gnums"><span><small>Tone</small><b id="gTone">${tone}` +
        `</b></span><i>×</i><span><small>Crowd</small><b id="gCrowd">${live ? "?" : crowdFmt(crowd)}` +
        `</b></span><i>=</i><span class="gtot"><small>Score</small><b id="gTot">${live ? "?" : tot.toLocaleString()}` +
        `</b></span></div>` +
        `<div class="gtrack"><i id="gFill" style="width:${Math.min(100, (tot / top) * 100)}` +
        `%"></i>` +
        lines
          .map(
            (x, k) =>
              `<span class="gmark${tot >= x ? " hit" : ""}" style="left:${(x / top) * 100}%"><em>${"★".repeat(k + 1)}` +
              ` ${x.toLocaleString()}</em></span>`
          )
          .join("") +
        `</div></div>` +
        `<div class="gboard${G.playing ? " live" : ""}" style="--n:${gigMax(v)}">` +
        `<span class="gend">Guitar</span><span class="gend amp">Amp</span><div class="gslots">` +
        Array.from({ length: gigMax(v) }, (_, k) => {
          const p = byId[ch[k]];
          return (
            `<button class="gslot${p ? " full t" + p.t : ""}${G.pick === k ? " pick" : ""}${p && g.w.includes(gigKind(p)) ? " fit" : ""}` +
            `" data-slot="${k}" aria-label="` +
            (p ? `Slot ${k + 1}: ${esc(p.n)}` : `Slot ${k + 1}, empty`) +
            `">` +
            (p
              ? `<span class="gart">${art(p)}</span><span class="gnm">${esc(shortName(p))}</span>`
              : `<span class="gnum">${k + 1}</span>`) +
            `<span class="gpop"></span></button>`
          );
        }).join("") +
        `</div></div>` +
        `<div class="garules" id="gRules">${chips || `<span class="gtip">${tip}</span>`}</div>` +
        `<div class="gafams${G.fam === "all" ? "" : " picked"}" role="group" aria-label="Kind of pedal">` +
        keyRows([
          keyHTML(
            "want",
            `data-fam="want" aria-pressed="${G.fam === "want"}" aria-label="Wanted by the band, ${wanted.length}" ` +
              (wanted.length ? "" : "disabled"),
            wanted.length
          ),
          keyHTML("all", `data-fam="all" aria-pressed="${G.fam === "all"}" aria-label="All"`),
          ...kinds.map(k =>
            keyHTML(GIG_PLATE[k], `data-fam="${k}" aria-pressed="${G.fam === k}" aria-label="${GIG_KN[k]}"`)
          )
        ]) +
        `</div>` +
        `<div class="gagrid" id="gGrid">${list
          .map(
            ({ p, n, wi }) =>
              `<button class="gtile t${p.t}${ch.includes(p.id) ? " used" : ""}` +
              (wi === 0 ? " want main" : wi > 0 ? " want" : "") +
              `" data-id="${p.id}" aria-label="${esc(p.n)}, ${GIG_KN[gigKind(p)]}, adds ${n} Tone${ch.includes(p.id) ? ", on the board" : ""}` +
              `">` +
              `<span class="gart">${art(p)}</span><b class="gtn">+${n}</b><span class="gnm">${esc(shortName(p))}` +
              `</span><span class="gkind">${GIG_KN[gigKind(p)]}</span></button>`
          )
          .join("")}</div>` +
        `<div class="gaact"><button class="btn" id="gPlay" ${ch.length && !G.playing ? "" : "disabled"}` +
        `>${G.playing ? "Playing…" : "Play the gig"}</button><button class="btn ghost" id="gClear" ${ch.length && !G.playing ? "" : "disabled"}` +
        `>Clear</button></div></div>` +
        (G.res ? resultHTML(G.res) : "") +
        (G.help ? helpHTML(g, v) : "");
    redraw(GA, html, G.help ? "#gHelpX" : G.res ? "#gAgain" : G.playing ? "" : next);
  }
  function helpHTML(g, v) {
    const f = S.gig.f,
      secrets = GIG_RULES.filter(r => r.secret),
      found = secrets.filter(r => f[r.id]).length;
    return (
      `<div class="gahelp" id="gHelpBox"><div class="gahb"><b>How a gig scores</b>` +
      `<p>` +
      `<b>Tone</b> is what each pedal adds: 10 to start, +30 if it's the kind of pedal the band wants most, +15 for the second kind they want, and +3 for each step of rarity. The number ` +
      `on each of your pedals is its Tone here.</p>` +
      `<p><b>Crowd</b> starts at 1 and changes with the order. ` +
      `You see the crowd react, and your score and stars, when you play. ` +
      `Your score is Tone times Crowd. ` +
      `Stars come from the best board you could build from the pedals you own, before the Full pedalboard bonus, so a small collection can still reach 3. ` +
      `Each rule counts once, except Not their sound, which counts for every pedal the band didn't ask for.</p><ul>` +
      GIG_RULES.map(r =>
        r.secret && !f[r.id]
          ? `<li class="gsecret"><b>Secret combo</b> Not found yet.</li>`
          : `<li><b>${esc(r.n)} ${r.v > 0 ? "+" : ""}${crowdFmt(r.v)}</b> ${esc(r.t)}</li>`
      ).join("") +
      `</ul><p class="small muted">${found} of ${secrets.length} secret combos found. Tonight's venue: ${esc(v.n)}` +
      `, ${esc(v.rule.toLowerCase())}</p><button class="btn" id="gHelpX">Got it</button>` +
      `</div></div>`
    );
  }
  /* under 3 stars, the result says what held the set back: the rule that cost the most Crowd, or else a kind of pedal
     the band asked for that isn't on the board, or else that a third kind would make it a full pedalboard */
  function whyHTML(r) {
    const { g } = dayGigs()[G.open],
      cost = {},
      off = [];
    r.steps.forEach(s => {
      s.crowd.forEach(c => c.v < 0 && (cost[c.rule] = (cost[c.rule] || 0) + c.v));
      const k = gigKind(byId[s.id]);
      if (!g.w.includes(k) && !off.includes(k)) off.push(k);
    });
    const id = Object.keys(cost).sort((a, b) => cost[a] - cost[b])[0],
      on = r.steps.map(s => gigKind(byId[s.id])),
      gone = g.w.find(k => !on.includes(k)),
      list = ks => ks.map(k => GIG_KN[k].toLowerCase()).join(" or "),
      rig = `<b>${esc(gigRule.rig.n)}, Crowd +${GIG_RIG}.</b> `;
    if (id)
      return (
        `<p class="gwhy"><b>${esc(gigRule[id].n)}, Crowd ${crowdFmt(cost[id])}.</b> ` +
        (id === "off"
          ? `The band didn't ask for ${list(off)}. ` +
            (gone
              ? `Put a ${list([gone])} on the board first.`
              : `One more kind of pedal makes a Full pedalboard, and nothing is lost.`)
          : esc(gigRule[id].t)) +
        `</p>`
      );
    if (gone) return `<p class="gwhy"><b>No ${list([gone])} yet.</b> The band asked for it.</p>`;
    return r.fired.includes("rig") ? "" : `<p class="gwhy">${rig}Try three kinds of pedal or more.</p>`;
  }
  function resultHTML(x) {
    const { r, stars, pay, encore, pick, fresh, best, next } = x,
      why = stars < 3 ? whyHTML(r) : "";
    return (
      `<div class="gares${stars === 3 ? " win" : ""}"><div class="garb">${starRow(stars)}<b class="gfinal">${r.score.toLocaleString()}` +
      `</b>` +
      `<p>` +
      (stars === 3
        ? "The crowd went wild."
        : stars === 2
          ? "A solid set. The band would book you again."
          : stars === 1
            ? "You got through the set."
            : why
              ? "A quiet night."
              : "A quiet night. Try more of the pedals the band wants.") +
      `${best ? " New best for this gig." : ""}${pay ? ` <b>+${pay} parts.</b>` : ""}` +
      (encore ? " <b>9 stars today: a box is waiting in Boxes.</b>" : "") +
      `</p>` +
      why +
      pickGot(pick) +
      (fresh.length
        ? `<p class="gfound">` +
          fresh.map(id => `<b>Secret combo found: ${esc(gigRule[id].n)}.</b> ${esc(gigRule[id].t)}`).join("<br>") +
          `</p>`
        : "") +
      (next ? `<p class="small muted">${"★".repeat(next.k + 1)} at ${next.x.toLocaleString()}.</p>` : "") +
      `<div class="row"><button class="btn" id="gAgain">Change the board</button>` +
      `<button class="btn ghost" id="gNext">Next gig</button></div></div></div>`
    );
  }

  /* ---------- building the board ---------- */
  function chain() {
    return S.gig.ch[G.open];
  }
  function addPedal(id) {
    const { v } = dayGigs()[G.open],
      ch = chain();
    if (ch.includes(id)) {
      ch.splice(ch.indexOf(id), 1);
      G.pick = -1;
      SFX.jack(true);
      save();
      renderGig();
      return;
    }
    if (ch.length >= gigMax(v)) {
      SFX.ui("no");
      toast(
        v.max && v.max < 4 ? `${v.n}: ${v.rule.toLowerCase()}` : "The board is full. Tap a pedal on it to take it off."
      );
      return;
    }
    ch.push(id);
    G.pick = -1;
    SFX.jack();
    buzz(6);
    save();
    const keep = $("#gGrid") ? $("#gGrid").scrollTop : 0;
    renderGig();
    if ($("#gGrid")) $("#gGrid").scrollTop = keep;
    const sl = GA.querySelectorAll(".gslot")[ch.length - 1];
    if (sl && !RM.matches) sl.classList.add("drop");
  }
  function slotTap(k) {
    const ch = chain();
    if (G.pick < 0) {
      if (!ch[k]) return;
      G.pick = k;
      SFX.ui("detent");
      renderGig();
      return;
    }
    if (G.pick === k) {
      ch.splice(k, 1);
      G.pick = -1;
      SFX.jack(true);
      save();
      renderGig();
      return;
    }
    const a = G.pick;
    if (k >= ch.length) {
      const [x] = ch.splice(a, 1);
      ch.push(x);
    } else [ch[a], ch[k]] = [ch[k], ch[a]];
    G.pick = -1;
    SFX.ui("press");
    save();
    renderGig();
  }
  const keepScroll = fn => {
    const t = $("#gGrid") ? $("#gGrid").scrollTop : 0;
    fn();
    if ($("#gGrid")) $("#gGrid").scrollTop = t;
  };
  const onClick = e => {
    const t = e.target;
    if (newNight()) {
      render();
      scrollTo({ top: 0 });
      toast("It's past midnight: three new gigs tonight.");
      return;
    }
    if (t.closest("#gBack")) {
      clearTimers();
      G.open = -1;
      G.pick = -1;
      G.playing = false;
      G.res = null;
      G.help = false;
      SFX.ui("close");
      render();
      scrollTo({ top: 0 });
      return;
    }
    const tk = t.closest("[data-gig]");
    if (tk && !tk.disabled) {
      G.open = +tk.dataset.gig;
      G.pick = -1;
      G.res = null;
      G.fam = "";
      SFX.ui("open");
      renderGig();
      return;
    }
    if (G.help) {
      if (t.closest("#gHelpX") || !t.closest(".gahb")) {
        G.help = false;
        SFX.ui("close");
        keepScroll(() => renderGig("#gHelp"));
      }
      return;
    }
    if (t.closest("#gHelp") && !G.playing) {
      G.help = true;
      SFX.ui("open");
      keepScroll(renderGig);
      return;
    }
    if (G.playing) return;
    if (G.res) {
      if (t.closest("#gNext")) {
        G.res = null;
        G.open = (G.open + 1) % GIG_DAILY;
        G.fam = "";
        SFX.ui("press");
        renderGig();
        return;
      }
      if (t.closest("#gAgain") || !t.closest(".garb")) {
        G.res = null;
        SFX.ui("press");
        keepScroll(() => renderGig("#gPlay"));
      }
      return;
    }
    const f = t.closest("[data-fam]");
    if (f && !f.disabled) {
      G.fam = f.dataset.fam;
      SFX.stomp();
      renderGig();
      return;
    }
    const tile = t.closest(".gtile");
    if (tile) {
      addPedal(tile.dataset.id);
      return;
    }
    const sl = t.closest(".gslot");
    if (sl) {
      keepScroll(() => slotTap(+sl.dataset.slot));
      return;
    }
    if (t.closest("#gClear")) {
      S.gig.ch[G.open] = [];
      G.pick = -1;
      SFX.jack(true);
      save();
      keepScroll(() => renderGig(".gtile"));
      return;
    }
    if (t.closest("#gPlay")) {
      if (chain().length) SFX.ui("press"); // the first pedal lights a moment later
      play();
      return;
    }
  };
  GV && GV.addEventListener("click", onClick);
  GA.addEventListener("click", onClick);
  // Escape closes the rules or the result first, then goes back to the list of gigs
  GA.addEventListener("keydown", e => {
    if (e.key === "Escape") $(G.help ? "#gHelpX" : G.res ? "#gAgain" : "#gBack").click();
  });

  /* ---------- play: each pedal lights in turn and adds to the score ---------- */
  function countTo(el, to, ms, fmt = x => Math.round(x).toLocaleString()) {
    if (!el) return;
    const from = parseFloat(el.dataset.v || "0"),
      t0 = performance.now();
    el.dataset.v = to;
    if (RM.matches || ms <= 0) {
      el.textContent = fmt(to);
      return;
    }
    const step = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms)), // a frame can carry a time from before the press
        e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function play() {
    const { g, v } = dayGigs()[G.open],
      ch = chain();
    if (!ch.length || G.playing) return;
    clearTimers();
    G.playing = true;
    G.pick = -1;
    keepScroll(renderGig);
    const r = scoreChain(ch, g, v, !!g.pk && carryFeel(g.pk)),
      lines = starLines(g, v),
      top = lines[2] * 1.15;
    const slots = [...GA.querySelectorAll(".gslot")],
      beat = RM.matches ? 260 : 750;
    ["gTone", "gCrowd", "gTot"].forEach(id => {
      const el = $("#" + id);
      el.dataset.v = id === "gCrowd" ? 1 : 0;
    });
    $("#gRules").innerHTML = "";
    r.steps.forEach((s, k) =>
      later(
        () => {
          const el = slots[k];
          slots.forEach(x => x.classList.remove("now"));
          el.classList.add("on", "now");
          SFX.play("clank", { gain: 0.52, rate: 1 + 0.07 * k }); // each pedal a little higher, as the Tone builds
          buzz(8);
          el.querySelector(".gpop").innerHTML = [
            `<b class="pt">+${s.tone}</b>`,
            ...s.crowd.map(c => `<b class="${c.v < 0 ? "gpc neg" : "gpc"}">${c.v > 0 ? "+" : ""}${crowdFmt(c.v)}×</b>`)
          ].join("");
          countTo($("#gTone"), s.toneSoFar, beat * 0.6);
          if (s.crowd.length)
            later(() => {
              countTo($("#gCrowd"), s.crowdSoFar, beat * 0.4, crowdFmt);
              if (s.crowd.reduce((n, x) => n + x.v, 0) < 0) SFX.boo();
              else SFX.cheer(k);
              const c = $("#gCrowd").parentNode;
              c.classList.remove("bump");
              void c.offsetWidth;
              c.classList.add("bump");
            }, beat * 0.35);
          countTo($("#gTot"), s.toneSoFar * s.crowdSoFar, beat * 0.8);
          $("#gFill").style.width = Math.min(100, ((s.toneSoFar * s.crowdSoFar) / top) * 100) + "%";
          GA.querySelectorAll(".gmark").forEach((m, j) =>
            m.classList.toggle("hit", s.toneSoFar * s.crowdSoFar >= lines[j])
          );
          $("#gRules").insertAdjacentHTML(
            "beforeend",
            s.crowd
              .map(
                c =>
                  `<span class="grc${c.v < 0 ? " neg" : ""}">${esc(gigRule[c.rule].n)} ${c.v > 0 ? "+" : ""}` +
                  `${crowdFmt(c.v)}</span>`
              )
              .join("")
          );
          $("#gRules").scrollLeft = 1e4; // a long row keeps its newest rule in view
        },
        300 + k * beat
      )
    );
    later(() => finish(r, lines), 300 + r.steps.length * beat + (RM.matches ? 0 : 200));
  }
  function finish(r, lines) {
    const i = G.open,
      d = S.gig,
      stars = starsFor(r.score, lines),
      old = d.stars[i],
      wasBest = d.best[i];
    const fresh = [...new Set(r.fired)].filter(id => gigRule[id] && gigRule[id].secret && !d.f[id]);
    fresh.forEach(id => (d.f[id] = 1));
    let pay = 0,
      encore = false,
      pick = null;
    // the night's first gig to reach 3 stars hands over a pick, like a souvenir from the show
    if (stars === 3 && old < 3 && d.stars.filter(n => n === 3).length < GIG_PICKS) pick = earnPick("gig");
    // a better result pays only the difference, so replaying a gig can't farm parts
    if (stars > old) {
      pay = GIG_STAR_PARTS[stars] - GIG_STAR_PARTS[old];
      d.stars[i] = stars;
      S.parts += pay;
    }
    if (r.score > wasBest) d.best[i] = r.score;
    if (!d.enc && d.stars.every(n => n === 3)) {
      d.enc = 1;
      S.packs += 1;
      encore = true;
    }
    save();
    stats();
    const k = lines.findIndex(x => x > r.score);
    G.playing = false;
    G.res = {
      r,
      lines,
      stars,
      pay,
      encore,
      pick,
      fresh,
      best: r.score > wasBest && wasBest > 0,
      next: k >= 0 ? { k, x: lines[k] } : null
    };
    keepScroll(renderGig);
    if (stars) {
      SFX.stars(stars);
      buzz(stars === 3 ? [20, 40, 20] : 15);
    } else SFX.click();
    if (stars === 3 && !RM.matches) burst("var(--t4)");
    else if (fresh.length && !RM.matches) burst("var(--t3)");
  }

  window.renderGigs = () => {
    if (G.playing) return;
    render();
  };
  // the app can open straight on this screen (a reload or a saved link) before this file has loaded: draw it now
  if (location.hash === "#gigs") window.renderGigs();
  window.gigSummary = () => {
    if (!S) return null;
    const d = gigDay();
    return { stars: d.stars.reduce((a, b) => a + b, 0), day: dayGigs() };
  };
  addEventListener("hashchange", () => {
    if (location.hash !== "#gigs") {
      clearTimers();
      G.playing = false;
      G.res = null;
      G.help = false;
      G.open = -1;
      arena(false);
    }
  });
  if (location.hash === "#gigs") render();
  // the Gig Night card on Play needs this module, which loads after the first draw
  if (location.hash === "#play") renderPlay();
}
export { GIGS, VENUES, GIG_RULES, scoreChain, pedalTone, gigKind, starRowHTML };
const starRowHTML = n => `<span class="gstars" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
