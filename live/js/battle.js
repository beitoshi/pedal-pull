/* Pedal Pull: Battle of the Bands.
   A best-of-three row battle against a computer band: the rules and abilities first, then the screens.

   How a battle runs:
   - Each side has a deck of 15 pedals (BB_DECK) whose base power fits a budget of 100 (BB_BUDGET), and draws 8.
   - Before round 1 you may swap up to 2 cards (BB_SWAP). Then the sides take turns playing one card each into the
     row of its family (Drive, Fuzz or Effects), or passing. Once both have passed, the bigger total wins the round.
   - Best of three rounds. A tie counts as a round won by both sides. Between rounds each side draws only a few
     more cards (BB_DRAW), so cards saved in one round matter in the next. The side that lost a round goes first in
     the next one.
   - Each round has a venue that changes one rule for both sides (BB_VENUES).
   - Wins move you up the ranks; the band's deck gets stronger with your rank (bbBandDeck).

   The rules are plain functions on a match object m (bbNew makes one): bbScore counts a side, bbPlay plays one
   card, bbThink picks the band's move. battleUI below draws the screens and calls them. */
import { nameHTML } from "./family-plates.js";
import {
  $,
  again,
  byId,
  esc,
  fadeBack,
  famById,
  keepFocus,
  onceCovered,
  P,
  parseYmd,
  S,
  save,
  stats,
  TIERS,
  toast,
  today,
  shortName
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, rng, seedOf, yearSay } from "./pedal-art.js";
import { burst, RM } from "./box.js";
import { bump } from "./challenges.js";
import { battlePick, pickArt, pickById, earnPick, pickGot } from "./picks.js";

/* ---------- Battle of the Bands: a best-of-three row battle against a computer band ----------
   Power comes from rarity, each family has one power, a parent and child on the same side both get a bonus,
   and each round's venue bends one rule. Bands and their names are made up. */
export const BB_POW = [2, 4, 6, 8, 10]; // power by rarity: Common to Legendary
export const BB_ROW = { ts: 0, kl: 0, rat: 0, bb: 0, bm: 1, ff: 1, oct: 1, wah: 2, dly: 2, rv: 2, ch: 2, ph: 2 };
export const BB_ROWS = ["Drive", "Fuzz", "Effects"];
/* Stage look: each row has its own wave icon (soft clip, hard square, fading repeats) and its own colour and
   texture in CSS (.r0 .r1 .r2) */
const BB_RICON = [
  "M1 7C2 3 3.5 2.5 5 2.5h1c1.5 0 1.5 7 3 7h1c1.5 0 2.5-.5 3.5-4.5",
  "M1 6V2h3.5v8H8V2h3.5v8H15V6",
  "M1 6Q2.5 0 4 6T7 6Q8 3.4 9 6t2 0q.7-1.4 1.4 0t1.3 0H15"
];
const bbRicon = r =>
  `<i class="bbri" aria-hidden="true"><svg viewBox="0 0 16 12"><path d="${BB_RICON[r]}` + `"/></svg></i>`;
/* what each ability does in a word, printed in the bar along the bottom of a hand card. The full name and rule show
   under the hand once the card is tapped (BB_ABS). */
const BB_WORD = {
  boost: "+1",
  lift: "+2",
  stack: "Stack",
  clean: "Shld",
  encore: "Draw",
  wall: "Wall",
  first: "1st +3",
  squeal: "−2",
  grow: "Swell",
  blowout: "K.O.",
  sweep: "x2",
  echo: "Echo",
  tempo: "Next +3",
  reissue: "Back"
};
/* short family names, printed faintly in an empty row so the first turn shows what goes where */
const BB_SHORT = {
  ts: "TS",
  kl: "Klon",
  rat: "RAT",
  bb: "BB",
  bm: "Muff",
  ff: "FF",
  oct: "Oct",
  wah: "Wah",
  dly: "Dly",
  rv: "Rev",
  ch: "Mod" // chorus and phaser share one word
};
const bbMark = r =>
  Object.keys(BB_SHORT)
    .filter(f => BB_ROW[f] === r)
    .map(f => BB_SHORT[f])
    .join(" · ");
/* the families in one row, as words: "Tube Screamer, Klon and RAT" */
const bbRowFams = r => {
  const n = Object.keys(BB_ROW)
    .filter(f => BB_ROW[f] === r)
    .map(f => esc(famById[f].n));
  return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n.join("");
};
const BB_DECK = 15, // cards in a deck
  BB_HAND = 8, // cards drawn before round 1
  BB_DRAW = [0, 2, 1], // cards each side draws at the start of rounds 1, 2 and 3
  BB_SWAP = 2, // cards you may swap for new ones before round 1
  BB_LEG = 2, // legendaries a deck may hold
  BB_KIN = 2, // bonus for a pedal whose parent or child is also on your side
  BB_TO_RANK = 3, // wins needed to move up a rank
  BB_EASY = { wins: 2, mix: [13, 2, 0, 0, 0], sloppy: 0.45 }; // the first battles: until your second win, bands bring
// weaker cards and slip up more often
const BB_RANKS = ["Open mic", "Pub gig", "Club night", "Theatre tour", "Headliner"];
const BB_WIN_PARTS = [10, 15, 20, 25, 30]; // parts for a win at each rank, for the first BB_FULL_WINS wins of the day
/* a deck's base power has a budget, so cheaper cards earn their place; band decks fit it too.
   Battles pay full parts for the first wins of the day, then a little, so Battle stays in step with the other
   daily rewards. */
const BB_BUDGET = 100,
  BB_FULL_WINS = 3,
  BB_LATE_PARTS = 3,
  BB_PICK_WINS = 1; // the day's first win gives a pick (was each of the first 3: the Pick case filled in 11 days)
const bbPower = ids => ids.reduce((s, id) => s + BB_POW[byId[id].t], 0);
// does this deck (plus one more card, if given) fit the budget? Empty places count as Commons, because the deck
// is topped up with borrowed Commons and Uncommons before a battle
const bbFits = (ids, add) =>
  bbPower(ids) + (add ? BB_POW[byId[add].t] : 0) + BB_POW[0] * Math.max(0, BB_DECK - ids.length - (add ? 1 : 0)) <=
  BB_BUDGET;
/* every card has one ability. Each family draws from its own small set, and rarer pedals get the stronger ones */
export const BB_ABS = {
  boost: { n: "Boost", t: "Adds 1 to the other cards in its row." },
  lift: { n: "Lift", t: "Adds 2 to the strongest other card in its row." },
  stack: { n: "Stack", t: "Gets 2 for each other card of its family in its row." },
  clean: { n: "Clean signal", t: "A venue rule that takes power away doesn't touch its row." },
  encore: { n: "Encore", t: "Draw a card when you play it." },
  wall: { n: "Wall", t: "Gets 1 for each card already in its row when played." },
  first: { n: "First in", t: "Gets 3 while it's the first card in its row." },
  squeal: { n: "Squeal", t: "Takes 2 off every band card in the same row." },
  grow: { n: "Swell", t: "Gets 1 each time you play another card this round." },
  blowout: { n: "Blow out", t: "Knocks out the band's strongest card in the same row. Legendaries are safe." },
  sweep: { n: "Sweep", t: "Doubles the base power of your strongest card on the board." },
  echo: { n: "Echo", t: "Copies the base power of the last card you played this round." },
  tempo: { n: "Tap tempo", t: "The next card you play this round gets +3." },
  reissue: { n: "Reissue", t: "Brings back a card you played in an earlier round, unless it was knocked out." }
};
/* by family: [Common and Uncommon, Rare and Epic, Legendary]. Each pedal gets one ability from its list, picked
   from a hash of its id, so a pedal's ability never changes between visits (and changes if its id does). */
const BB_POOL = {
  ts: [["boost", "stack"], ["boost", "stack", "clean", "encore"], ["encore"]],
  kl: [["lift", "clean"], ["lift", "encore", "clean"], ["lift"]],
  bm: [["wall", "stack"], ["wall", "squeal", "stack", "blowout"], ["blowout"]],
  ff: [["first", "grow"], ["first", "squeal", "grow", "blowout"], ["squeal"]],
  wah: [["sweep", "grow"], ["sweep", "tempo", "grow"], ["sweep"]],
  dly: [["echo", "tempo"], ["echo", "tempo", "reissue"], ["reissue"]],
  rat: [["boost", "wall"], ["wall", "squeal", "boost", "blowout"], ["blowout"]],
  rv: [["grow", "clean"], ["grow", "clean", "echo"], ["grow"]],
  bb: [["lift", "clean"], ["lift", "boost", "clean", "encore"], ["clean"]],
  oct: [["squeal", "first"], ["squeal", "first", "wall", "blowout"], ["squeal"]],
  ch: [["echo", "grow"], ["echo", "grow", "clean", "tempo"], ["echo"]],
  ph: [["sweep", "tempo"], ["sweep", "tempo", "grow"], ["sweep"]]
};
export const BB_AB = {};
P.pedals.forEach(p => {
  const pool = BB_POOL[p.f][p.t >= 4 ? 2 : p.t >= 2 ? 1 : 0];
  BB_AB[p.id] = pool[seedOf("bbab:" + p.id) % pool.length];
});
const bbAb = id => BB_AB[id];
/* about how many points an ability adds in a battle on top of the card's own number, measured over thousands of
   battles between computer players. Only bbBest uses it, to weigh a card */
const BB_AB_ADDS = {
  echo: 5,
  sweep: 5,
  blowout: 5,
  first: 3,
  squeal: 3,
  boost: 2,
  stack: 2,
  wall: 2,
  lift: 2,
  grow: 2,
  tempo: 2,
  encore: 2,
  reissue: 2,
  clean: 1
};
const bbAbOf = p => BB_ABS[BB_AB[p.id]];
/* venue rules apply to both sides; a rule that takes power away skips legendaries, but boosts reach them */
const BB_VENUES = [
  { id: "basement", n: "Basement show", t: "The Fuzz row counts double.", dbl: 1 },
  { id: "festival", n: "Festival stage", t: "The Effects row counts double.", dbl: 2 },
  { id: "blues", n: "Blues bar", t: "The Drive row counts double.", dbl: 0 },
  { id: "noise", n: "Noise complaint", t: "Fuzz cards count 1 each.", flat: 1 },
  { id: "unplugged", n: "Unplugged night", t: "Drive cards count 1 each.", flat: 0 },
  { id: "vintage", n: "Vintage night", t: "Pedals first made before 1980 get +2.", vintage: 1 },
  { id: "small", n: "Small stage", t: "Max 3 pedals in each row.", cap: 3 },
  { id: "echo", n: "Echo chamber", t: "Delays echo twice.", echo: 2 },
  { id: "open", n: "Open mic", t: "No special rules tonight." }
];
/* g is the kind of music on the band's poster, lean the families its deck favours */
const BB_BANDS = [
  { id: "velvet", n: "The Velvet Static", g: "Psych rock", lean: ["ff", "wah"], say: "Leans on Fuzz Faces and wah." },
  {
    id: "lowlight",
    n: "Lowlight Choir",
    g: "Doom rock",
    lean: ["bm", "dly"],
    say: "Walls of Big Muff and long echoes."
  },
  { id: "desert", n: "Desert Kings", g: "Desert rock", lean: ["ts", "wah"], say: "Tube Screamers and a talking wah." },
  { id: "harbor", n: "Glass Harbor", g: "Ambient", lean: ["dly", "kl"], say: "Echo after echo, lifted by a Klon." },
  { id: "copper", n: "The Copper Pennies", g: "Bar-room rock", lean: ["kl", "ts"], say: "Stacks of drive pedals." },
  { id: "static", n: "Static Bloom", g: "Shoegaze", lean: ["bm", "ff"], say: "All fuzz, all night." },
  {
    id: "lanterns",
    n: "Paper Lanterns",
    g: "Indie rock",
    lean: ["kl", "bm"],
    say: "Clean boosts into a wall of fuzz."
  },
  { id: "riot", n: "Brick Lane Riot", g: "Punk rock", lean: ["ff", "bm"], say: "Loud, early and very fuzzy." },
  { id: "strut", n: "The Sunday Strut", g: "Funk", lean: ["wah", "ts"], say: "Funky wah over a light drive." },
  {
    id: "ghosts",
    n: "The Tape Ghosts",
    g: "Space rock",
    lean: ["dly", "ff"],
    say: "Old fuzz through old tape echoes."
  },
  {
    id: "tide",
    n: "The Spring Tide",
    g: "Surf rock",
    lean: ["rv", "dly"],
    say: "Spring reverb on everything, and echoes behind it."
  },
  { id: "rats", n: "Basement Rats", g: "Garage punk", lean: ["rat", "bm"], say: "Distortion first, then more fuzz." },
  {
    id: "coast",
    n: "Coastline Tapes",
    g: "Dream pop",
    lean: ["ch", "rv"],
    say: "Chorus on every chord, washed in reverb."
  },
  {
    id: "orbit",
    n: "Orbit Nine",
    g: "Prog rock",
    lean: ["ph", "oct"],
    say: "Phaser swooshes over a screaming octave fuzz."
  },
  {
    id: "crown",
    n: "Crown Street Blues",
    g: "Electric blues",
    lean: ["bb", "ts"],
    say: "Amp-like drives stacked high."
  }
];
/* ---------- the Tour: what Battle becomes once you reach Headliner ----------
   Each day you play is one tour date in the next city on the list. The date has one twist that holds for the whole
   match, for both sides, on top of each round's venue. The twists only read data every card already has: its family,
   the year it was first made, its rarity or its row. Every BB_ENC full-pay tour wins add an encore box, at most one
   every BB_ENC_DAYS days. The cities are real, the clubs are made up. s is the short label shown on the board.
   A twist that takes power away skips legendaries and Clean signal rows, like the venue rules. */
const BB_ENC = 6,
  BB_ENC_DAYS = 2;
const BB_TOUR = [
  { city: "Manchester", club: "The Mill Room", n: "Hometown crowd", fam: 1, add: 2 },
  {
    city: "Austin",
    club: "Lone Star Hall",
    n: "New sounds",
    t: "Pedals first made in 2000 or later get +2.",
    s: "2000 on +2",
    y0: 2000,
    add: 2
  },
  {
    city: "Tokyo",
    club: "Basement Nine",
    n: "Commons night",
    t: "Common cards get +2.",
    s: "Commons +2",
    tiers: [0],
    add: 2
  },
  {
    city: "Memphis",
    club: "The Riverside",
    n: "Family tree",
    t: `A parent and child on the same side get +4 each, not +${BB_KIN}.`,
    s: "Kin +4",
    kin: 2
  },
  {
    city: "Berlin",
    club: "Hall Eleven",
    n: "Quiet neighbours",
    t: "Fuzz cards get 2 less. Legendaries and Clean signal rows keep theirs.",
    s: "Fuzz −2",
    row: 1,
    add: -2
  },
  {
    city: "Nashville",
    club: "The Porch",
    n: "Seventies night",
    t: "Pedals first made in the 1970s get +2.",
    s: "1970s +2",
    y0: 1970,
    y1: 1979,
    add: 2
  },
  {
    city: "Glasgow",
    club: "The Tin Shed",
    n: "Deep cuts",
    t: "Uncommon cards get +2.",
    s: "Uncommons +2",
    tiers: [1],
    add: 2
  },
  {
    city: "Melbourne",
    club: "Laneway Hall",
    n: "Legends night",
    t: "Legendaries get +3.",
    s: "Legendaries +3",
    tiers: [4],
    add: 3
  }
];
/* tour date number k (1 is the first): its stop and twist. Hometown crowd picks a family for each date, so the
   crowd changes from one tour lap to the next */
function bbStop(k) {
  const st = { ...BB_TOUR[(k - 1) % BB_TOUR.length], k };
  if (st.fam) {
    const fams = P.families.map(f => f.id);
    st.fam = fams[seedOf("bb:tour:" + k) % fams.length];
    st.t = `${famById[st.fam].n} cards get +${st.add}.`;
    st.s = `${famById[st.fam].n} +${st.add}`;
  }
  return st;
}
// what a date's twist adds to one card in row r (kin is handled with the family bonus in bbScore)
function bbTwist(tw, p, r) {
  if (!tw || !tw.add) return 0;
  if (tw.fam && p.f !== tw.fam) return 0;
  if (tw.y0 && !(p.y && p.y >= tw.y0 && p.y <= (tw.y1 || 9999))) return 0;
  if (tw.tiers && !tw.tiers.includes(p.t)) return 0;
  if (tw.row !== undefined && BB_ROW[p.f] !== tw.row) return 0;
  return tw.add;
}
// whole days from date a to date b (both "YYYY-MM-DD")
const bbDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
const bbPow = p => BB_POW[p.t];
// a pedal and its parent or child on the same side (anywhere on the board, not just the same row)
const bbKin = (id, ids) => {
  const p = byId[id];
  return ids.some(o => o !== id && (o === p.p || byId[o].p === id));
};

/* the value of every card on one side, and the side's total, under a venue.
   side is three rows of cards { id, b }, where b is the bonus or penalty the card has picked up while on the board
   (from Swell, Tap tempo, Wall, Echo, Sweep or the band's Squeal). It also writes each card's value to c.v, which
   the screens show and Sweep and Blow out use to find the strongest card.
   Order of steps, which matters:
   1. base power + b, then the card's own bonuses: First in, Stack and the family bonus (BB_KIN);
   2. Boost and Lift, which add to other cards, measured on the values from step 1 so they don't stack up;
   3. the venue: Vintage night +2, the tour date's twist (v.tw, see BB_TOUR), then a flat rule (cards count 1) that skips legendaries and Clean signal rows,
      then a doubled row. No card goes below 0. */
function bbScore(side, v) {
  const ids = side.flat().map(c => c.id),
    rows = [],
    vals = [];
  let total = 0;
  side.forEach((row, r) => {
    const pre = row.map((c, i) => {
      const p = byId[c.id],
        a = bbAb(c.id);
      let x = bbPow(p) + c.b;
      if (a === "first" && i === 0) x += 3;
      if (a === "stack") x += 2 * row.filter(o => o !== c && byId[o.id].f === p.f).length;
      if (bbKin(c.id, ids)) x += BB_KIN + ((v.tw && v.tw.kin) || 0);
      return x;
    });
    const x = pre.slice();
    row.forEach((c, j) => {
      const a = bbAb(c.id);
      if (a === "boost")
        row.forEach((_, i) => {
          if (i !== j) x[i] += 1;
        });
      if (a === "lift") {
        let best = -1;
        pre.forEach((y, i) => {
          if (i !== j && (best < 0 || y > pre[best])) best = i;
        });
        if (best >= 0) x[best] += 2;
      }
    });
    const clean = row.some(c => bbAb(c.id) === "clean");
    let sum = 0;
    row.forEach((c, i) => {
      const p = byId[c.id],
        leg = p.t === 4;
      let y = x[i];
      // legendaries and Clean signal only dodge the rule that takes power away (flat); boosts reach them too
      if (v.vintage && p.y && p.y < 1980) y += 2;
      const tw = bbTwist(v.tw, p, r);
      if (tw > 0 || (tw < 0 && !leg && !clean)) y += tw; // the tour date's twist (only on tour)
      if (v.flat === r && !leg && !clean) y = 1;
      if (v.dbl === r) y *= 2;
      y = Math.max(0, y);
      vals.push(y);
      c.v = y;
      sum += y;
    });
    rows.push(sum);
    total += sum;
  });
  return { rows, total };
}
const bbCap = (v, row) => v.cap && row.length >= v.cap;

/* play card k of a side's hand (who is "me" or "ai") into its family's row.
   Returns what the card did, for the log and the animations, or null when the row is full (Small stage).
   Effects happen in this order: every Swell card already on the side grows by 1, a waiting Tap tempo bonus lands
   on this card, Wall and Echo add to it, then it goes in the row, then Sweep, Squeal, Blow out, Tap tempo, Encore
   and Reissue act. It also changes m in place; bbThink plays on a copy (bbClone) to try each move. */
function bbPlay(m, who, k) {
  const id = m.hand[who][k],
    p = byId[id],
    a = bbAb(id),
    r = BB_ROW[p.f],
    v = m.venues[m.round],
    side = m.board[who],
    row = side[r];
  const foe = m.board[bbOther(who)],
    frow = foe[r];
  if (bbCap(v, row)) return null;
  m.hand[who].splice(k, 1);
  const c = { id, b: 0 },
    did = { id, who, r, a };
  side.forEach(rw =>
    rw.forEach(o => {
      if (bbAb(o.id) === "grow") {
        o.b += 1;
        did.grew = (did.grew || 0) + 1;
      }
    })
  );
  if (m.next && m.next[who]) {
    c.b += m.next[who];
    did.tempoed = m.next[who];
    m.next[who] = 0;
  }
  if (who === "me" && m.pick && !m.pick.used && m.pick.row === r) {
    c.b += m.pick.b;
    m.pick.used = true;
    did.pick = m.pick.b;
  }
  if (a === "wall") c.b += row.length;
  if (a === "echo") {
    const e = (m.last[who] || 0) * (p.f === "dly" ? v.echo || 1 : 1);
    c.b += e;
    did.echo = e;
  } // Echo chamber doubles delays only
  row.push(c);
  if (a === "sweep") {
    bbScore(side, v);
    let tgt = null;
    side.forEach(rw =>
      rw.forEach(o => {
        if (o !== c && (!tgt || o.v > tgt.v)) tgt = o;
      })
    );
    if (tgt) {
      const add = bbPow(byId[tgt.id]);
      tgt.b += add;
      did.sweep = { id: tgt.id, add };
    }
  }
  if (a === "squeal" && frow.length) {
    frow.forEach(o => {
      o.b -= 2;
    });
    did.squeal = frow.length;
  }
  if (a === "blowout" && frow.some(o => byId[o.id].t < 4)) {
    // legendaries can't be knocked out
    bbScore(foe, v);
    let t = -1;
    frow.forEach((o, i) => {
      if (byId[o.id].t < 4 && (t < 0 || o.v > frow[t].v)) t = i;
    });
    did.ko = frow.splice(t, 1)[0].id;
  }
  if (a === "tempo") {
    m.next = m.next || { me: 0, ai: 0 };
    m.next[who] = 3;
    did.tempo = 1;
  }
  if (a === "encore" && m.deck[who].length) {
    m.hand[who].push(m.deck[who].shift());
    did.drew = 1;
  }
  if (a === "reissue" && m.used && m.used[who] && m.used[who].length) {
    const u = m.used[who];
    did.back = u.splice(Math.floor(Math.random() * u.length), 1)[0];
    m.hand[who].push(did.back);
  }
  m.last[who] = bbPow(p);
  return did;
}
const bbOther = w => (w === "me" ? "ai" : "me");
function bbClone(m) {
  return {
    ...m,
    next: { ...(m.next || {}) },
    pick: m.pick ? { ...m.pick } : null,
    used: { me: ((m.used && m.used.me) || []).slice(), ai: ((m.used && m.used.ai) || []).slice() },
    deck: { me: m.deck.me.slice(), ai: m.deck.ai.slice() },
    hand: { me: m.hand.me.slice(), ai: m.hand.ai.slice() },
    board: { me: m.board.me.map(r => r.map(c => ({ ...c }))), ai: m.board.ai.map(r => r.map(c => ({ ...c }))) },
    last: { ...m.last }
  };
}

/* how a computer band plays: it knows the scores and how many cards you hold, never which ones.
   Returns the hand index to play, or -1 to pass. It tries every card on a copy of the match and scores the gain
   (its total up, yours down), with a little extra for cards that draw or help later plays. Then:
   - At low ranks it sometimes plays a random card (sloppy), so new players can win. In the first battles (m.easy) more often.
   - When you have passed, it passes if it's ahead, otherwise plays the cheapest card that wins the round. If no card
     wins and the round doesn't decide the match, it gives up when even its two best cards can't catch up or it holds
     no more cards than you, to keep cards for later.
   - Otherwise, in a round that doesn't decide the match, it passes when 5 or more ahead (after 3 cards, holding at
     least as many as you) or 14 or more behind (after 2 cards, holding at most one more than you), and prefers good
     value over spending its strongest cards.
   - In a deciding round it plays the biggest gain. */
function bbThink(m) {
  const v = m.venues[m.round],
    hand = m.hand.ai;
  if (!hand.length) return -1;
  const mine = bbScore(m.board.ai, v).total,
    theirs = bbScore(m.board.me, v).total;
  const opts = [];
  hand.forEach((id, k) => {
    const t = bbClone(m),
      d = bbPlay(t, "ai", k);
    if (!d) return;
    let gain = bbScore(t.board.ai, v).total - mine - (bbScore(t.board.me, v).total - theirs);
    if (d.drew || d.back) gain += 3;
    if (d.tempo && hand.length > 1) gain += 2;
    if (d.a === "grow" && hand.length > 1) gain += 1.5;
    opts.push({ k, gain, base: bbPow(byId[id]) });
  });
  if (!opts.length) return -1;
  // a round is decisive when losing it could lose the match, or winning it could win it
  const decisive = m.round === 2 || m.wins.ai === 1 || m.wins.me === 1;
  const sloppy = m.easy ? BB_EASY.sloppy : [0.3, 0.18, 0.08, 0, 0][m.rank] || 0; // chance of a random card, by your rank
  if (Math.random() < sloppy) return opts[Math.floor(Math.random() * opts.length)].k;
  if (m.passed.me) {
    if (mine > theirs) return -1;
    const win = opts.filter(o => mine + o.gain > theirs).sort((a, b) => a.base - b.base || a.gain - b.gain);
    if (win.length) return win[0].k;
    if (!decisive) {
      const top = opts.map(o => o.gain).sort((a, b) => b - a),
        two = (top[0] || 0) + (top[1] || 0);
      if (mine + two <= theirs || hand.length <= m.hand.me.length) return -1;
    }
    return opts.sort((a, b) => b.gain - a.gain)[0].k;
  }
  if (!decisive) {
    const lead = mine - theirs,
      played = m.board.ai.flat().length;
    if (played >= 3 && lead >= 5 && hand.length >= m.hand.me.length) return -1;
    if (played >= 2 && lead <= -14 && hand.length <= m.hand.me.length + 1) return -1;
    return opts.sort((a, b) => b.gain - b.base * 0.5 - (a.gain - a.base * 0.5))[0].k;
  }
  return opts.sort((a, b) => b.gain - a.gain || a.base - b.base)[0].k;
}

function bbShuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* a band's deck: 15 pedals leaning on its two families, with more rare ones the higher your rank.
   mix is how many of each rarity, Common to Legendary, at each rank. A pedal from the band's own families is 4 times
   as likely to be picked. The pick is seeded by band and rank, so a band brings the same deck every time. */
function bbBandDeck(band, rank, easy) {
  const R = rng(seedOf("bb:" + band.id + ":" + rank)),
    out = [];
  const mix = easy
    ? BB_EASY.mix // power 34
    : [
        [10, 4, 1, 0, 0],
        [6, 5, 3, 1, 0],
        [3, 4, 5, 3, 0],
        [1, 3, 5, 5, 1],
        [0, 4, 4, 5, 2]
      ][rank]; // power 42, 58, 76, 94, 100
  mix.forEach((want, t) => {
    const pool = P.pedals.filter(p => p.t === t);
    for (let k = 0; k < want && pool.length; k++) {
      const w = pool.map(p => (band.lean.includes(p.f) ? 4 : 1));
      let x = R() * w.reduce((a, b) => a + b, 0),
        i = 0;
      while ((x -= w[i]) > 0 && i < w.length - 1) i++;
      out.push(pool.splice(i, 1)[0].id);
    }
  });
  return out;
}

/* the Battle part of the save (S.bb), with missing fields filled in and the deck checked: cards you no longer own
   are dropped, and a deck that no longer fits the budget is cleared (rebuilt is set so the screen can say so).
   See docs/save-format.md. */
function bbState() {
  if (!S.bb || typeof S.bb !== "object") S.bb = {};
  const b = S.bb;
  b.rank = Math.min(4, b.rank || 0);
  b.w = b.w || 0;
  b.won = b.won || 0;
  b.played = b.played || 0;
  if (Array.isArray(b.deck)) b.deck = b.deck.filter(id => S.owned[id] && byId[id]);
  else b.deck = null;
  if (b.deck && !bbFits(b.deck)) {
    b.deck = null;
    b.rebuilt = 1;
  }
  // the pedals you took out of the deck yourself, so they're the last to be lent back (added when you first take one out)
  if (b.out) b.out = b.deck && Array.isArray(b.out) ? b.out.filter(id => S.owned[id] && !b.deck.includes(id)) : [];
  if (!b.pd || b.pd.d !== today()) b.pd = { d: today(), n: 0 };
  // the tour (Headliner only): wins on tour, full-pay wins toward the encore box, the day of the last encore box,
  // tour dates played and the day of the last one
  // (added on reaching Headliner, so saves below it don't change)
  const t = b.tour && typeof b.tour === "object" ? b.tour : null;
  if (t || b.rank === 4)
    b.tour = {
      w: (t && t.w) || 0,
      e: Math.min(BB_ENC, (t && t.e) || 0),
      ed: (t && t.ed) || "",
      n: (t && t.n) || 0,
      ld: (t && t.ld) || ""
    };
  return b;
}
// today's tour date at Headliner: the date you're on today, or the next one if you haven't played yet today
function bbDate() {
  const t = bbState().tour;
  return bbStop(t.ld === today() ? Math.max(1, t.n) : t.n + 1);
}
// can an encore box be added today? (at most one every BB_ENC_DAYS days)
const bbEncOk = t => !t.ed || bbDays(t.ed, today()) >= BB_ENC_DAYS;
/* the strongest deck you can make within the budget and the legendary limit. A card is worth its number plus what its
   ability adds. With many pedals the budget runs out before the places do, so a few decks are built, each minding a
   card's cost a little more than the last, and the one worth most is kept. */
function bbBest() {
  const own = P.pedals.filter(p => S.owned[p.id]),
    worth = p => bbPow(p) + BB_AB_ADDS[bbAb(p.id)];
  let best = [],
    most = -1;
  for (let mind = 0; mind <= 20; mind++) {
    const rate = p => worth(p) - (mind / 10) * bbPow(p),
      out = [];
    let leg = 0,
      sum = 0;
    for (const p of own.slice().sort((a, b) => rate(b) - rate(a) || (a.y || 9999) - (b.y || 9999))) {
      if (out.length >= BB_DECK) break;
      if ((p.t === 4 && leg >= BB_LEG) || !bbFits(out, p.id)) continue;
      if (p.t === 4) leg++;
      out.push(p.id);
      sum += worth(p);
    }
    sum += (BB_DECK - out.length) * (BB_POW[0] + 1); // an empty place is lent a small card
    if (sum > most) [best, most] = [out, sum];
  }
  return best;
}
/* your deck: the pedals you picked (or your strongest), topped up with borrowed commons and uncommons. Pedals you
   don't own are lent first, then ones you own, and last the ones you took out of the deck yourself (S.bb.out). The
   borrowed cards (loan) go round the families in turn, and are the same every time (seeded), so a deck plays the same. */
function bbDeck() {
  const b = bbState(),
    mine = (b.deck || bbBest()).slice(0, BB_DECK),
    loan = [];
  if (mine.length < BB_DECK) {
    const R = rng(seedOf("bb:loan")),
      fams = P.families.map(f => f.id),
      out = b.out || [],
      turn = p => (!S.owned[p.id] ? 0 : out.includes(p.id) ? 2 : 1);
    const spare = P.pedals.filter(p => p.t <= 1 && !mine.includes(p.id));
    let i = 0;
    while (mine.length + loan.length < BB_DECK && spare.length) {
      const fits = spare.filter(p => bbFits(mine.concat(loan), p.id)),
        can = fits.length ? fits : spare,
        first = Math.min(...can.map(turn)),
        pool = can.filter(p => turn(p) === first);
      const f = fams[i % fams.length],
        t = i++ % 2 && pool.some(p => p.t === 1) ? 1 : 0,
        pick = pool.filter(p => p.f === f && p.t === t),
        fallback = pool.filter(p => p.t <= t);
      const from = pick.length ? pick : fallback.length ? fallback : pool,
        p = from[Math.floor(R() * from.length)];
      spare.splice(spare.indexOf(p), 1);
      loan.push(p.id);
    }
  }
  return { ids: mine.concat(loan), loan };
}
// today's three bands at your rank: the same all day, new ones tomorrow
function bbBands(rank) {
  const R = rng(seedOf("bb:bands:" + today() + ":" + rank)),
    list = BB_BANDS.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, 3);
}
// three venues for the match, one per round, with no repeats; a quarter of matches open with a plain Open mic
function bbVenues() {
  const list = bbShuffle(BB_VENUES.filter(v => v.id !== "open")).slice(0, 3);
  if (Math.random() < 0.25) list[0] = BB_VENUES.find(v => v.id === "open");
  return list;
}
/* a new match against a band. phase goes "swap" (before round 1), "play", "round" (between rounds), then the
   end screen. used keeps each side's cards from earlier rounds, for Reissue. */
function bbNew(band) {
  const b = bbState(),
    mine = bbDeck(),
    easy = !b.rank && b.won < BB_EASY.wins,
    tour = b.rank === 4 ? bbDate() : null; // on tour, the date's twist rides along on every round's venue
  const m = {
    band,
    ink:
      Math.max(
        0,
        bbBands(b.rank).findIndex(x => x.id === band.id)
      ) % 3, // the same ink as its poster on the bill
    day: today(),
    rank: b.rank,
    easy,
    tour,
    venues: bbVenues().map(v => (tour ? { ...v, tw: tour } : v)),
    round: 0,
    turn: "me",
    phase: "swap",
    swaps: BB_SWAP,
    deck: { me: bbShuffle(mine.ids.slice()), ai: bbShuffle(bbBandDeck(band, b.rank, easy)) },
    loan: mine.loan,
    hand: { me: [], ai: [] },
    board: { me: [[], [], []], ai: [[], [], []] },
    passed: { me: false, ai: false },
    wins: { me: 0, ai: 0 },
    last: { me: 0, ai: 0 },
    next: { me: 0, ai: 0 },
    used: { me: [], ai: [] },
    res: [],
    log: [],
    pick: battlePick() // the pick you carry: +b to the first card you play in its row, once per match (picks.js)
  };
  bbDraw(m, "me", BB_HAND);
  bbDraw(m, "ai", BB_HAND);
  return m;
}
function bbDraw(m, who, n) {
  for (let i = 0; i < n && m.deck[who].length; i++) m.hand[who].push(m.deck[who].shift());
}

/* a match in the save (S.bb.run), so a phone that closes the game doesn't lose it. Only ids and numbers: a venue, a band
   and a tour date are looked up again, the card values are counted again, and the log starts empty (its lines hold
   markup, which a backup can't carry). turn is whose move is next. */
const BB_PHASES = ["swap", "play", "round"];
function bbPack(m, turn) {
  const side = b => b.map(row => row.map(c => ({ id: c.id, b: c.b })));
  return {
    band: m.band.id,
    ink: m.ink,
    day: m.day,
    rank: m.rank,
    easy: !!m.easy,
    tour: m.tour ? m.tour.k : 0,
    venues: m.venues.map(v => v.id),
    round: m.round,
    turn,
    phase: m.phase,
    swaps: m.swaps,
    deck: { me: m.deck.me.slice(), ai: m.deck.ai.slice() },
    loan: m.loan.slice(),
    hand: { me: m.hand.me.slice(), ai: m.hand.ai.slice() },
    board: { me: side(m.board.me), ai: side(m.board.ai) },
    passed: { ...m.passed },
    wins: { ...m.wins },
    last: { ...m.last },
    next: { ...m.next },
    used: { me: m.used.me.slice(), ai: m.used.ai.slice() },
    res: m.res.slice(),
    pick: m.pick ? { ...m.pick } : null
  };
}
/* the match back from the save, or null when there is none or any part of it isn't what bbPack writes (a save can come
   from a backup, or from a version with other pedals) */
function bbUnpack(r) {
  const int = (n, hi) => Number.isInteger(n) && n >= 0 && n <= hi,
    ids = a => Array.isArray(a) && a.length <= 40 && a.every(id => Object.hasOwn(byId, id)),
    sides = (o, ok) => !!o && ok(o.me) && ok(o.ai),
    num = n => Number.isFinite(n) && Math.abs(n) < 1000,
    card = r => c => c && Object.hasOwn(byId, c.id) && BB_ROW[byId[c.id].f] === r && num(c.b),
    board = b => Array.isArray(b) && b.length === 3 && b.every((row, r) => Array.isArray(row) && row.every(card(r)));
  if (!r || typeof r !== "object") return null;
  const band = BB_BANDS.find(x => x.id === r.band),
    venues = Array.isArray(r.venues) ? r.venues.map(id => BB_VENUES.find(v => v.id === id)) : [];
  if (
    !band ||
    venues.length !== 3 ||
    venues.includes(undefined) ||
    !BB_PHASES.includes(r.phase) ||
    !["me", "ai"].includes(r.turn) ||
    !/^\d{4}-\d\d-\d\d$/.test(r.day) ||
    !(int(r.ink, 2) && int(r.rank, 4) && int(r.tour, 1e5) && int(r.round, 2) && int(r.swaps, BB_SWAP)) ||
    !(sides(r.deck, ids) && sides(r.hand, ids) && sides(r.used, ids) && ids(r.loan)) ||
    !(sides(r.board, board) && sides(r.last, num) && sides(r.next, num)) ||
    !sides(r.passed, x => typeof x === "boolean") ||
    !sides(r.wins, x => int(x, 1)) ||
    !(Array.isArray(r.res) && r.res.length <= 2 && r.res.every(x => ["me", "ai", "tie"].includes(x))) ||
    r.res.length !== r.round + (r.phase === "round" ? 1 : 0)
  )
    return null;
  const pk = r.pick,
    pick = pk && Object.hasOwn(pickById, pk.id) && int(pk.row, 2) && int(pk.b, 9) ? { ...pk, used: !!pk.used } : null,
    tour = r.tour ? bbStop(r.tour) : null;
  return {
    ...bbPack({ ...r, band, tour, venues, pick }, r.turn),
    band,
    tour,
    pick,
    log: [],
    venues: venues.map(v => (tour ? { ...v, tw: tour } : v))
  };
}

export function battleUI() {
  const BV = $("#battle");
  const B = { m: null, sel: -1, deck: false, t: [], hot: null, busy: false, guide: null, back: false, wake: false };
  const later = (fn, ms) => B.t.push(setTimeout(fn, ms));
  const clear = () => {
    B.t.forEach(clearTimeout);
    B.t = [];
    B.intro = null;
  };
  const beat = () => (RM.matches ? 300 : 850);
  /* the match is saved after every move, so it is still there when the game has been closed. first is whose move is
     next, where that isn't m.turn yet */
  function keep(first) {
    bbState().run = bbPack(B.m, first || B.m.turn);
    save();
  }
  function drop() {
    if (bbState().run) {
      S.bb.run = null;
      save();
    }
  }
  // once after the page loads: a saved match goes on from where it was, with the band's move still to come if it was theirs
  function back() {
    if (B.m || B.back) return;
    B.back = true;
    const run = bbState().run;
    if (!run) return;
    B.m = bbUnpack(run);
    if (!B.m) return drop();
    B.wake = true;
    say("Your battle is just as you left it.");
  }
  const lights = (n, pop = -1) =>
    `<span class="bblights" aria-label="${n} of 2 rounds won">` +
    [0, 1].map(i => `<i class="lamp${i < n ? " on" : ""}${i === pop ? " pop" : ""}"></i>`).join("") +
    `</span>`;
  const famName = f => famById[f].n;

  const AR = document.createElement("div");
  AR.id = "bbArena";
  AR.hidden = true;
  AR.tabIndex = -1;
  AR.setAttribute("role", "region");
  AR.setAttribute("aria-label", "Battle");
  document.body.appendChild(AR);
  keepFocus(AR);
  function arena(on) {
    const opening = on && AR.hidden;
    if (!on && !AR.hidden) fadeBack("#v-battle");
    AR.hidden = !on;
    if (opening) AR.focus({ preventScroll: true });
    document.body.classList.toggle("bbon", on);
    if (!on) AR.classList.remove("dim");
  }
  function render() {
    if (!BV) return;
    back();
    const playing = !!B.m && !B.guide && !B.deck && location.hash === "#battle";
    if (playing && B.wake) {
      // a match brought back in the middle of a round: step() hands the move to whoever had it
      B.wake = false;
      if (B.m.phase === "play") {
        B.m.turn = bbOther(B.m.turn);
        return step();
      }
    }
    arena(playing);
    if (B.guide) return renderGuide();
    if (B.deck) return renderDeck();
    if (B.m) {
      clearTimeout(B.under);
      B.under = onceCovered(() => {
        if (AR.hidden) return;
        BV.innerHTML =
          `<div class="gempty"><p>A battle against ${esc(B.m.band.n)} is under way.</p>` +
          `<button class="btn" id="bbResume">Back to the battle</button></div>`;
        scrollTo({ top: 0, behavior: "instant" });
      });
      return renderMatch();
    }
    const b = bbState(),
      d = bbDeck(),
      bands = bbBands(b.rank);
    const full = Math.max(0, BB_FULL_WINS - b.pd.n);
    const paid = full
      ? `${full} of today's ${BB_FULL_WINS} full-pay wins left`
      : `Later wins pay ${BB_LATE_PARTS} parts until tomorrow`;
    BV.innerHTML =
      `<a class="gback small" href="#play">‹ Play</a>` +
      (b.rank === 4
        ? tourHTML(b, paid)
        : marquee(
            `<h2>Battle of the Bands</h2>${lamps(BB_RANKS.length, b.rank + 1)}` +
              `<p><b>${BB_RANKS[b.rank]}</b> · ${b.w} of ${BB_TO_RANK} wins to ${BB_RANKS[b.rank + 1]}</p><p>${paid}</p>`
          )) +
      `<h3 class="vh">${b.rank === 4 ? "Bands on tonight's bill" : "Bands at your rank"}</h3><div class="bbbands">` +
      bands
        .map(
          (x, i) =>
            `<button class="bbband k${i % 3}" data-band="${x.id}"><span class="bbbn">${esc(x.n)}</span>` +
            `<span class="bbsay">${esc(x.say)}</span><span class="bbfams">` +
            x.lean.map(f => nameHTML(f, esc(famName(f)))).join("") +
            `</span><span class="btn" aria-hidden="true">Play</span></button>`
        )
        .join("") +
      `</div>` +
      `<div class="bbmore"><button class="btn ghost" id="bbDeck"><b>Your deck</b><small>${d.ids.length} cards` +
      (d.loan.length ? `, ${d.loan.length} on loan` : "") +
      `, power ${bbPower(d.ids)}</small></button>` +
      `<button class="btn ghost" id="bbHow"><b>How to play</b><small>About a minute</small></button></div>` +
      rules();
  }
  /* the front page keeps the Play poster's marquee: the bulbs, the lettering, and a lamp for each rank */
  const bulbs = `<span class="pbulbs" aria-hidden="true">${"<i></i>".repeat(9)}</span>`;
  const marquee = (inner, cls = "") => `<div class="bbmarq${cls}">${bulbs}${inner}${bulbs}</div>`;
  const lamps = (n, on) =>
    `<span class="bblamps" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="lamp${i < on ? " on" : ""}"></i>`).join("")}</span>`;
  /* at Headliner the marquee carries the tour: tonight's city and club, the twist, and the encore box meter (BB_ENC
     lamps, lit by full-pay tour wins) */
  function tourHTML(b, paid) {
    const t = b.tour,
      st = bbDate(),
      nx = bbStop(st.k + 1),
      held = t.e >= BB_ENC; // all lamps lit, but the last encore box was too recent
    const wait = BB_ENC_DAYS - bbDays(t.ed || today(), today());
    const enc = !held
      ? `${t.e} of ${BB_ENC} full-pay wins to an encore box`
      : bbEncOk(t)
        ? "Encore box waiting. It comes with your next full-pay win."
        : `Encore box waiting. It comes with your first full-pay win ${wait > 1 ? `in ${wait} days` : "tomorrow"}.`;
    return marquee(
      `<h2 class="bbtl">Battle of the Bands<span>Headliner tour, date ${st.k} · ${t.w} tour win${t.w === 1 ? "" : "s"}</span></h2>` +
        `<b class="bbcity">${esc(st.city)}</b><p>${esc(st.club)}</p>` +
        `<p class="bbtwist"><b>${esc(st.n)}</b> ${esc(st.t)} Counts for you and the band all match long.</p>` +
        lamps(BB_ENC, t.e) +
        `<p>${enc}</p><p>${paid}. Next stop: ${esc(nx.city)}.</p>`,
      " tour"
    );
  }
  function rules() {
    return (
      `<details class="grules bbrules"><summary><b>All the rules</b><span class="small muted">${b0()}` +
      `</span></summary>` +
      `<p>You and the band take turns playing one card. Each card goes in its family's row: ` +
      BB_ROWS.map((r, i) => `<b>${r}</b> for ${bbRowFams(i)}`).join(", ") +
      `.</p>` +
      `<p>Power comes from rarity: Common 2, Uncommon 4, Rare 6, Epic 8, Legendary 10. A deck of ${BB_DECK}` +
      ` can add up to ${BB_BUDGET} power, borrowed cards included. Your first ${BB_FULL_WINS}` +
      ` wins each day pay full parts; after that a win pays ${BB_LATE_PARTS}. The first win each day also earns a pick. A parent and child on your side both get +${BB_KIN}` +
      `. Each round's venue bends one rule. A rule that takes power away skips legendaries, but a boost helps them too.</p>` +
      `<p>At Headliner you go on tour. Each day is a tour date in a new city with one twist that holds all match` +
      ` for both sides, on top of the venues. Every ${BB_ENC} full-pay tour wins add an encore box, at most one` +
      ` every ${BB_ENC_DAYS} days.</p>` +
      `<p>When you pass, you're out of that round and the band can keep playing. ` +
      `Win two rounds to win. You draw ${BB_DRAW[1]} more cards after round 1 and ${BB_DRAW[2]}` +
      ` after round 2, so cards you save count later.</p><ul>` +
      Object.entries(BB_POOL)
        .map(
          ([f, pl]) =>
            `<li><b>${esc(famName(f))}:</b> ` +
            [...new Set(pl.flat())].map(k => `<b>${esc(BB_ABS[k].n)}</b> ${esc(BB_ABS[k].t)}`).join(" ") +
            `</li>`
        )
        .join("") +
      `</ul></details>`
    );
  }
  function b0() {
    const b = bbState();
    return b.played ? `${b.won} won of ${b.played} played` : "Takes about five minutes";
  }

  /* ---------- deck ---------- */
  function renderDeck() {
    const b = bbState(),
      deck = b.deck || bbBest(),
      own = P.pedals.filter(p => S.owned[p.id]).sort((a, x) => x.t - a.t || BB_ROW[a.f] - BB_ROW[x.f]);
    const leg = deck.filter(id => byId[id].t === 4).length,
      d = bbDeck();
    const tile = (p, inDeck) =>
      `<button class="bbtile t${p.t} r${BB_ROW[p.f]}${inDeck ? " in" : ""}" data-pick="${p.id}"><span class="gart">${art(p)}` +
      `</span><span class="gnm">${esc(shortName(p))}</span>` +
      `<span class="bbtm"><b>${bbPow(p)}</b> ${esc(bbAbOf(p).n)}` +
      (bbKin(p.id, deck) && inDeck ? ` <em>kin</em>` : "") +
      `</span></button>`;
    const rebuilt = b.rebuilt;
    b.rebuilt = 0;
    BV.innerHTML =
      `<div class="ghead"><button class="btn ghost small" id="bbBack">Back</button><span class="small muted">${deck.length}` +
      ` of ${BB_DECK} · ${leg} of ${BB_LEG} legendaries · power ${bbPower(d.ids)}/${BB_BUDGET}` +
      `</span></div>` +
      `<div class="sechead"><h2>Your deck</h2>` +
      `<p class="muted">Tap a pedal to take it out or put it in. A deck's power can add up to ${BB_BUDGET}` +
      `, so strong cards need cheaper ones beside them. Empty places are filled with borrowed commons and uncommons` +
      (d.loan.length ? ` (${d.loan.length} right now)` : "") +
      `, ones you don't own first. They count too. Pedals marked kin have a parent or child in the deck.</p></div>` +
      (rebuilt
        ? `<p class="bbnote small">Decks now have a power budget of ${BB_BUDGET}. Yours went ` +
          `over it, so it was rebuilt from your strongest pedals that fit.</p>`
        : "") +
      `<div class="bbbudget" aria-hidden="true"><i style="width:` +
      Math.min(100, (bbPower(d.ids) / BB_BUDGET) * 100) +
      `%"></i></div>` +
      `<div class="row"><button class="btn ghost small" id="bbAuto">Pick my strongest</button>` +
      `<span class="small muted">Weighs each card's number and what it does.</span></div>` +
      (own.length
        ? ""
        : `<div class="gempty">` +
          `<p>You don't own any pedals yet, so you'll play with a borrowed deck. ` +
          `Open a box to start your own.</p><a class="btn" href="#packs">Open a box</a></div>`) +
      `<h3 class="bbh">In your deck</h3><div class="bbtray">` +
      (deck.map(id => tile(byId[id], true)).join("") || `<p class="small muted">Nothing picked yet.</p>`) +
      `</div>` +
      `<h3 class="bbh">Your other pedals</h3><div class="bbtray">${
        own
          .filter(p => !deck.includes(p.id))
          .map(p => tile(p, false))
          .join("") || `<p class="small muted">Every pedal you own is in the deck.</p>`
      }</div>`;
  }
  function pick(id) {
    const b = bbState();
    if (!b.deck) b.deck = bbBest();
    const k = b.deck.indexOf(id);
    if (k >= 0) {
      b.deck.splice(k, 1);
      b.out = (b.out || []).concat(id);
      SFX.ui("press");
    } else if (b.deck.length >= BB_DECK) {
      SFX.ui("no");
      toast(`Your deck is full at ${BB_DECK}. Take one out first.`, { no: true });
      return;
    } else if (byId[id].t === 4 && b.deck.filter(x => byId[x].t === 4).length >= BB_LEG) {
      SFX.ui("no");
      toast(`A deck can hold ${BB_LEG} legendaries.`, { no: true });
      return;
    } else if (!bbFits(b.deck, id)) {
      SFX.ui("no");
      toast(`That goes over the deck's power budget of ${BB_BUDGET}. Take out a stronger card first.`, { no: true });
      return;
    } else {
      b.deck.push(id);
      if (b.out) b.out = b.out.filter(x => x !== id);
      SFX.ui("on");
    }
    save();
    renderDeck();
  }

  /* ---------- how to play ---------- */
  const GUIDE = [
    {
      h: "Win 2 of 3 rounds",
      v: () =>
        `<div class="bbgv bbgv-score"><span><small>Band</small><b>14</b></span><i>vs</i>` +
        `<span class="me"><small>You</small><b>17</b></span></div>` +
        `<div class="bbgv-lights">${lights(1)}<span class="small">Win a round, light a lamp. ` +
        `Two lamps wins.</span></div>`,
      t:
        `You and a band take turns putting pedal cards down. ` +
        `When you both stop, the side with the bigger total wins the round. Win 2 rounds to win the battle.`
    },
    {
      h: "Rarer pedal, bigger number",
      v: () =>
        `<div class="bbgv bbgv-tiers">` +
        TIERS.map((n, i) => `<span class="t${i}"><b>${BB_POW[i]}</b>${esc(n)}</span>`).join("") +
        `</div>`,
      t:
        `Every pedal you own is a card. ` +
        `Its number comes from its rarity, so a Legendary is worth five Commons. Your deck of ${BB_DECK}` +
        ` can add up to ${BB_BUDGET}, so strong cards need cheaper ones beside them. You don't ` +
        `need to know anything about the pedal itself.`
    },
    {
      h: "Tap a card, then its row",
      v: () =>
        `<div class="bbgv bbgv-rows">${BB_ROWS.map(
          (r, i) => `<span class="r${i}"><b>${bbRicon(i)}${r}</b>${bbRowFams(i)}</span>`
        ).join("")}</div>`,
      t:
        `Each card in your hand shows its row (D, F or E) and a word for its ability. ` +
        `Tap a card to see its number and its bonus. ` +
        `Its row gets a brass edge, so tap that row to play it. ` +
        `Press and hold any card to see it large. Every card also has its own ability, like ` +
        `adding 1 to the cards beside it, drawing a card, or knocking out one of the band's cards.`
    },
    {
      h: "Passing is the trick",
      v: () =>
        `<div class="bbgv bbgv-pass"><span class="btn ghost">Pass</span>` +
        `<span class="small">Cards you keep come with you to the next round.</span></div>`,
      t:
        `When you think you've done enough, tap Pass at the top of the screen. ` +
        `You stop for that round and the band can keep playing. You only get ${BB_DRAW[1] + BB_DRAW[2]}` +
        ` new cards for the rest of the battle, so winning a round by a little and keeping cards is better than winning it by a lot.`
    },
    {
      h: "Two small extras",
      v: () =>
        `<div class="bbgv bbgv-extra"><span><b class="kintag">kin</b> A pedal and its parent or child on your side both get +${BB_KIN}` +
        `.</span><span><b class="ventag">Venue</b> Each round's venue changes one rule. ` +
        `It's shown in the middle of the board.</span></div>`,
      t:
        `That's everything. A few tips will show under the board during your first battles. ` +
        `You can open this guide again from the ? at the top of a battle.`
    }
  ];
  function renderGuide() {
    const g = B.guide,
      pg = GUIDE[g.p],
      last = g.p === GUIDE.length - 1;
    BV.innerHTML =
      `<div class="ghead"><button class="btn ghost small" id="bbGuideX">${B.m ? "Back to the battle" : g.band ? "Skip and play" : "Close"}` +
      `</button><span class="small muted">How to play · ${g.p + 1} of ${GUIDE.length}` +
      `</span></div>` +
      `<div class="bbguide"><h2>${pg.h}</h2>${pg.v()}<p>${pg.t}</p>` +
      `<div class="bbgdots" aria-hidden="true">` +
      GUIDE.map((_, i) => `<i class="${i === g.p ? "on" : ""}"></i>`).join("") +
      `</div>` +
      `<div class="row">` +
      (g.p ? `<button class="btn ghost" id="bbGuidePrev">Back</button>` : "") +
      `<button class="btn" id="bbGuideNext">` +
      (last ? (g.band ? "Start my first battle" : B.m ? "Back to the battle" : "Got it") : "Next") +
      `</button></div></div>`;
  }
  function closeGuide() {
    const g = B.guide;
    B.guide = null;
    bbState().tut = true;
    save();
    if (g.band) start(BB_BANDS.find(x => x.id === g.band));
    else {
      SFX.ui("close");
      render();
      scrollTo({ top: 0 });
    }
  }
  function tip(m, me, ai) {
    if (bbState().played >= 3) return "";
    const lead = me - ai,
      mine = m.hand.me.length;
    if (m.phase === "swap")
      return "Tip: swap out cards you don't want, like Commons, for a fresh draw. Or just tap Start.";
    if (m.phase !== "play" || m.turn !== "me" || m.passed.me) return "";
    if (!m.board.me.flat().length && !m.round) return "Tip: tap any card in your hand, then tap its highlighted row.";
    if (m.round < 2 && lead >= 4 && mine > 2 && !m.passed.ai)
      return "Tip: you're ahead. Passing now keeps your cards for the next round, but the band may catch up.";
    if (m.round < 2 && lead < -12 && mine < m.hand.ai.length + 2)
      return "Tip: this round looks lost. Passing now saves your cards so you can win the next two.";
    return "";
  }
  /* ---------- a match ---------- */
  function cardHTML(c, who, hot) {
    const p = byId[c.id],
      base = bbPow(p),
      kin = bbKin(
        c.id,
        B.m.board[who].flat().map(x => x.id)
      );
    const up = c.v > base ? " up" : c.v < base ? " down" : "";
    return (
      `<span class="bbc t${p.t}${kin ? " kin" : ""}${p.t === 4 ? " leg" : ""}${hot ? " drop" : ""}` +
      `" title="${esc(p.n)}" data-id="${c.id}"><span class="gart">${art(p)}</span><span class="bbcn">${esc(shortName(p))}` +
      `</span><b class="bbv${up}">${c.v}</b></span>`
    );
  }
  function renderMatch() {
    const m = B.m,
      v = m.venues[m.round],
      me = bbScore(m.board.me, v),
      ai = bbScore(m.board.ai, v);
    const myTurn = m.phase === "play" && m.turn === "me" && !m.passed.me && !B.busy;
    const gap = Math.abs(me.total - ai.total),
      behind = me.total < ai.total;
    const status =
      m.phase === "swap"
        ? `Before you start: you can swap up to ${m.swaps} card${m.swaps === 1 ? "" : "s"}` +
          ` for new ones. Tap a card, then Swap.` +
          (m.pick ? ` Your pick adds +${m.pick.b} to the first ${BB_ROWS[m.pick.row]} card you play.` : "")
        : m.phase === "round" || m.phase === "over"
          ? ""
          : B.intro
            ? B.intro.first === "me"
              ? "You go first."
              : `${esc(m.band.n)} goes first.`
            : m.passed.me
              ? `You passed. ${esc(m.band.n)} keeps playing.`
              : m.turn === "me"
                ? m.passed.ai
                  ? behind || !gap
                    ? `${esc(m.band.n)} passed. You need ${gap + 1} more to win this round, then pass.`
                    : `${esc(m.band.n)} passed and you're ahead. Pass now to win this round and keep your cards.`
                  : "Your turn. Tap a card, then tap its highlighted row."
                : `${esc(m.band.n)} is playing…`;
    const hint = tip(m, me.total, ai.total);
    const sel = B.sel >= 0 ? byId[m.hand.me[B.sel]] : null,
      selRow = sel ? BB_ROW[sel.f] : -1;
    const full = sel && m.phase === "play" && bbCap(v, m.board.me[selRow]);
    B.st = { status, hint };
    const info = infoHTML(sel, full, myTurn, status, hint);
    const over = m.phase === "round" || m.phase === "over";
    const passWins = myTurn && m.passed.ai && me.total > ai.total;
    const topBtn =
      m.phase === "swap"
        ? `<button class="btn small" id="bbStart">Start</button>`
        : over
          ? ""
          : `<button class="btn small ghost${myTurn ? " myturn" : ""}${passWins ? " wins" : ""}" id="bbPass" ${myTurn ? "" : "disabled"}` +
            (passWins ? ` aria-label="Pass: you win this round"` : "") +
            `>Pass</button>`;
    /* the lamp a round just lit pops once, and the result banner's bulbs chase or go out once (B.fresh keeps a
       re-render from replaying it) */
    const lastR = over ? m.res[m.res.length - 1] : null,
      fresh = over && B.fresh !== m.phase + m.res.length;
    if (fresh) B.fresh = m.phase + m.res.length;
    const pop = who => (fresh && (lastR === who || lastR === "tie") ? m.wins[who] - 1 : -1);
    const pk = m.pick && pickById[m.pick.id];
    const side = (who, name, count) =>
      `<div class="bbside ${who}${who === "ai" ? ` bbbill k${m.ink || 0}` : ""}"><span><b>${name}</b> ` +
      `<small>${who === "ai" && m.band.g ? `${esc(m.band.g)} · ` : ""}${count} in hand</small>` +
      (who === "me" && pk
        ? ` <span class="bbpick${m.pick.used ? " used" : ""}" title="${esc(pk.n)}: +${m.pick.b} to your first ` +
          `${BB_ROWS[m.pick.row]} card${m.pick.used ? " (used)" : ""}">${pickArt(pk)}<small>+${m.pick.b} ` +
          `${BB_ROWS[m.pick.row]}</small></span>`
        : "") +
      (m.passed[who] ? ` <span class="bbpass">Passed</span>` : "") +
      `</span>${lights(m.wins[who], pop(who))}</div>`;
    AR.classList.toggle("picking", !!sel && m.phase === "play");
    AR.dataset.spot =
      m.phase === "play" && !(m.passed.me && m.passed.ai) ? (m.turn === "me" && !m.passed.me ? "me" : "ai") : "";
    // drawing the arena again replaces every button, so the keyboard's place in it is kept by hand
    const at = AR.contains(document.activeElement) ? document.activeElement : null;
    AR.innerHTML =
      `<div class="bbtop"><button class="btn small ghost" id="bbQuit">` +
      (m.phase === "over" ? "All bands" : B.quit ? "Give up?" : "Leave") +
      `</button>` +
      `<span class="bbrd">Round ${m.round + 1} of 3</span><button class="btn small ghost ` +
      `bbq" id="bbHelp" aria-label="How to play">?</button>${topBtn}</div>` +
      `<div class="bbm${over ? " done" : ""}">` +
      side("ai", esc(m.band.n), m.hand.ai.length) +
      [2, 1, 0].map(r => rowHTML("ai", r, ai.rows[r], v)).join("") +
      `<div class="bbvenue${B.flip ? " bbvflip" : ""}` +
      (lastR === "me" ? " won" : lastR === "ai" ? " lost" : "") +
      `"><span><small>${esc(v.n)}` +
      (m.tour ? `<em class="bbtwc" title="${esc(m.tour.n)}: ${esc(m.tour.t)}">${esc(m.tour.s)}</em>` : "") +
      `</small>${esc(v.t)}</span><span class="bbtot">` +
      `<small>Them</small><b>${ai.total}</b><i>·</i><small>You</small><b class="me">${me.total}` +
      `</b></span></div>` +
      [0, 1, 2]
        .map(r =>
          rowHTML("me", r, me.rows[r], v, r === selRow && m.phase === "play" ? (full ? " full" : " target") : "", sel)
        )
        .join("") +
      side("me", "You", m.hand.me.length) +
      (over ? resultHTML(me.total, ai.total, fresh) : "") +
      `</div>` +
      `<div class="bbhand" style="--n:${Math.max(m.hand.me.length, 6)}">${m.hand.me
        .map((id, k) => {
          const p = byId[id],
            r = BB_ROW[p.f],
            nofit = m.phase === "play" && bbCap(v, m.board.me[r]);
          return (
            `<button class="bbh1 r${r} t${p.t}${k === B.sel ? " sel" : ""}${p.t === 4 ? " leg" : ""}` +
            (B.dealt && B.dealt.includes(id) ? ` dealt" style="--i:${B.dealt.indexOf(id)}` : "") +
            `" data-card="${k}" data-id="${id}" aria-label="${esc(shortName(p))}, power ${bbPow(p)}, ${BB_ROWS[r]}` +
            ` row, ${esc(bbAbOf(p).n)}"${nofit ? ` aria-disabled="true"` : ""}${over ? " disabled" : ""}` +
            `>` +
            `<span class="bbhd"><i>${BB_ROWS[r][0]}</i><b class="bbhp">${bbPow(p)}</b></span>` +
            `<span class="gart">${art(p)}</span><span class="bbft" aria-hidden="true">${BB_WORD[bbAb(id)]}</span>` +
            (m.loan.includes(id) ? `<span class="bbloan">Loan</span>` : "") +
            twChip(p) +
            `</button>`
          );
        })
        .join("")}</div>` +
      info +
      (B.big ? bigHTML(byId[B.big]) : "") +
      (B.intro ? introHTML(B.intro.first) : "");
    if (!B.intro) B.flip = false;
    B.hot = null;
    B.dealt = null;
    if (B.fx) playFx();
    if (at) {
      const to = again(at) || AR.querySelector("#bbNext,#bbAgain,.bbh1:not([disabled])") || AR;
      to.focus({ preventScroll: true });
    }
  }
  /* what tonight's tour twist does to a card, as "+2" or "−2", or "" when it doesn't touch it (a twist that takes
     power away skips legendaries) */
  function twTag(p) {
    const m = B.m,
      a = m && m.tour ? bbTwist(m.tour, p, BB_ROW[p.f]) : 0;
    return !a || (a < 0 && p.t === 4) ? "" : `${a > 0 ? "+" : "−"}${Math.abs(a)}`;
  }
  const twChip = p => {
    const x = twTag(p);
    return x ? `<span class="bbtw${x[0] === "+" ? "" : " neg"}" aria-hidden="true">${x}</span>` : "";
  };
  function infoHTML(sel, full, myTurn, status, hint) {
    const m = B.m,
      mine = m.board.me.flat().map(c => c.id);
    if (sel) {
      const kin = bbKin(sel.id, mine.concat(sel.id)),
        ab = bbAbOf(sel),
        go = m.phase === "play" && myTurn && !full;
      return (
        `<div class="bbinfo sel t${sel.t}"><div class="bbit"><b class="bbnm"><span class="bbselp">${bbPow(sel)}` +
        `</span><span class="bbnt">${esc(shortName(sel))}</span><span class="bbmeta">${TIERS[sel.t]}` +
        (go ? "" : ` · <span class="bbrn r${BB_ROW[sel.f]}">${BB_ROWS[BB_ROW[sel.f]]}</span>`) +
        `</span></b>` +
        (go ? `<span class="bbgo">Tap Play or your ${BB_ROWS[BB_ROW[sel.f]]} row.</span>` : "") +
        `<small><b>${esc(ab.n)}:</b> ${esc(ab.t)}` +
        (kin ? ` Kin on your side: both get +${BB_KIN}.` : "") +
        (sel.t === 4 ? " Venue rules that take power away skip it." : "") +
        (twTag(sel) ? ` ${esc(m.tour.n)}: ${twTag(sel)} tonight.` : "") +
        `</small></div>` +
        (m.phase === "swap"
          ? `<button class="btn small" id="bbSwap">Swap</button>`
          : `<button class="btn small" id="bbPlay" ${myTurn && !full ? "" : "disabled"}>${full ? "Row full" : "Play"}` +
            `</button>`) +
        `</div>`
      );
    }
    // the line above already says that you passed
    const said = m.log.length ? m.log[m.log.length - 1] : "",
      last = said === "You passed." ? "" : said;
    return (
      `<div class="bbinfo"><div class="bbit"><b class="bbst" aria-live="polite">${status}</b>` +
      (hint ? `<small class="bbtip">${hint}</small>` : last && m.phase === "play" ? `<small>${last}</small>` : "") +
      `</div></div>`
    );
  }
  /* a small five-step level meter beside each row's LED total */
  const bbLvl = t => (t <= 0 ? 0 : t < 8 ? 1 : t < 16 ? 2 : t < 24 ? 3 : t < 32 ? 4 : 5);
  const bbVu = t =>
    `<span class="bbvu" aria-hidden="true">` +
    [4, 3, 2, 1, 0].map(i => `<i class="${i < bbLvl(t) ? "on" : ""}"></i>`).join("") +
    `</span>`;
  function rowHTML(who, r, tot, v, glow = "", sel = null) {
    const row = B.m.board[who][r],
      tw = v.tw && v.tw.row === r && v.flat !== r ? `${v.tw.add > 0 ? "+" : "−"}${Math.abs(v.tw.add)}` : "",
      tag = [v.dbl === r ? "x2" : "", v.flat === r ? "1 each" : "", tw].filter(Boolean).join(" ");
    return (
      `<div class="bbrow r${r}${tag ? " bent" : ""}${row.length ? "" : " empty"}${glow}" data-side="${who}" data-r="${r}"${who === "me" ? ` data-row="${r}"` : ""}` +
      `><span class="bbrl">${bbRicon(r)}<span>${BB_ROWS[r]}</span>${tag ? `<em>${tag}</em>` : ""}` +
      `</span><div class="bbcs">` +
      row.map(c => cardHTML(c, who, B.hot && B.hot.who === who && B.hot.c === c)).join("") +
      (row.length
        ? ""
        : glow === " target"
          ? `<span class="bbwm go">+ Tap to drop ${esc(shortName(sel))}</span>`
          : `<span class="bbwm" aria-hidden="true">${bbMark(r)}</span>`) +
      `</div><span class="bbrtw">${bbVu(tot)}<b class="bbrt">${tot}</b></span></div>`
    );
  }
  function bigHTML(p) {
    return (
      `<div class="bbbig" id="bbBig"><div class="bbbc t${p.t}"><span class="gart">${art(p)}` +
      `</span><b>${esc(p.n)}</b>` +
      `<span>${TIERS[p.t]} · ${esc(famName(p.f))}${yearSay(p) && ` · ${yearSay(p)}`}</span><span class="bbbp">Power ${bbPow(p)}` +
      ` · ${BB_ROWS[BB_ROW[p.f]]} row</span>` +
      `<small><b>${esc(bbAbOf(p).n)}:</b> ${esc(bbAbOf(p).t)}</small>` +
      `<span class="small muted">Tap anywhere to close</span></div></div>`
    );
  }
  function resultHTML(mt, at, fresh) {
    const m = B.m,
      last = m.res[m.res.length - 1],
      mq = ` mq${fresh ? " fresh" : ""}`;
    if (m.phase === "round")
      return (
        `<div class="bbbanner${mq}` +
        (last === "me" ? " win" : last === "ai" ? " lose" : "") +
        `"><b>` +
        (last === "me" ? "Round won" : last === "ai" ? "Round lost" : "Round tied") +
        `</b>` +
        `<span>${mt} to ${at}. ` +
        (last === "tie" ? "You both get a round. " : "") +
        `You both draw ${BB_DRAW[m.round + 1]} more. Next venue: ${esc(m.venues[m.round + 1].n)}` +
        `.</span><button class="btn" id="bbNext">Next round</button></div>`
      );
    const r = m.result;
    return (
      `<div class="bbbanner${mq}${r.win ? " win" : r.draw ? "" : " lose"}"><b>` +
      (r.win ? "You win the battle" : r.draw ? "The battle is a draw" : `${esc(m.band.n)} won`) +
      `</b>` +
      `<span>Rounds ${m.wins.me} to ${m.wins.ai}.${r.parts ? ` +${r.parts} part${r.parts === 1 ? "" : "s"}.` : ""}` +
      (r.up ? ` You're now at ${BB_RANKS[r.up]}, and that earned you a box.` : "") +
      (r.up === 4 ? " Now you go on tour: each day brings a new city and a twist." : "") +
      (r.encore
        ? ` That's ${BB_ENC} tour wins, so an encore box is waiting on the Boxes tab.`
        : r.tour
          ? r.tour.e >= BB_ENC
            ? " All six lamps are lit. Your encore box comes with your next full-pay win from tomorrow."
            : ` Tour: ${r.tour.e} of ${BB_ENC} wins to an encore box.`
          : "") +
      (!r.win && !r.draw ? " Nothing lost. Try passing earlier to save cards." : "") +
      `</span>` +
      pickGot(r.pick) +
      `<div class="row"><button class="btn" id="bbAgain">Play again</button>` +
      `<button class="btn ghost" id="bbHome">All bands</button></div></div>`
    );
  }
  function say(t) {
    B.m.log.push(t);
  }
  function describe(d) {
    const p = byId[d.id],
      who = d.who === "me" ? "You" : B.m.band.n;
    let t = `${esc(who)} played <b>${esc(shortName(p))}</b> in ${BB_ROWS[d.r]}`;
    if (d.sweep) t += `, doubling ${esc(shortName(byId[d.sweep.id]))} (+${d.sweep.add})`;
    if (d.echo) t += `, echoing for +${d.echo}`;
    if (d.tempoed) t += ` with +${d.tempoed} from tap tempo`;
    if (d.pick) t += ` with +${d.pick} from your pick`;
    if (d.squeal) t += `, taking 2 off ${d.squeal} card${d.squeal > 1 ? "s" : ""}`;
    if (d.ko) t += `, knocking out ${esc(shortName(byId[d.ko]))}`;
    if (d.drew) t += `, and drew a card`;
    if (d.back) t += `, bringing back ${d.who === "me" ? esc(shortName(byId[d.back])) : "a card"}`;
    return t + ".";
  }
  function act(who, k) {
    const m = B.m,
      v = m.venues[m.round],
      foe = bbOther(who),
      before = bbScore(m.board[who], v).total,
      fbefore = bbScore(m.board[foe], v).total;
    const q = sel => AR.querySelector(sel);
    const srcEl = who === "me" ? q(`.bbh1[data-card="${k}"]`) : q(".bbm .bbside");
    let from = srcEl && srcEl.getBoundingClientRect ? srcEl.getBoundingClientRect() : null;
    if (from && who === "ai")
      from = { left: from.left + from.width / 2 - 22, top: from.top - 10, width: 44, height: 55 };
    const handBefore = m.hand[who].slice();
    const was = { me: bbScore(m.board.me, v), ai: bbScore(m.board.ai, v) };
    const d = bbPlay(m, who, k);
    if (!d) return false;
    const row = m.board[who][d.r];
    B.hot = { who, c: row[row.length - 1] };
    const gain = bbScore(m.board[who], v).total - before,
      hurt = fbefore - bbScore(m.board[foe], v).total;
    let ko = null;
    if (d.ko) {
      const el = q(`.bbrow[data-side="${foe}"][data-r="${d.r}"] .bbc[data-id="${d.ko}"]`);
      if (el && el.getBoundingClientRect) ko = { el: el.cloneNode(true), rect: el.getBoundingClientRect() };
    }
    if (who === "me") B.dealt = m.hand.me.filter(x => !handBefore.includes(x));
    B.fx = { who, foe, r: d.r, d, gain, hurt, from, ko, was };
    say(describe(d) + ` <span class="small muted">+${gain}${hurt ? `, them −${hurt}` : ""}</span>`);
    buzz(10);
    return true;
  }
  /* how hard a card lands: 2 for a Legendary or a play worth 14 or more, 1 for a Rare, an Epic or a play worth 7 or more,
     0 for the rest. The sound, the buzz, the press of the card and the row all follow it */
  const force = f => {
    const n = bbPow(byId[f.d.id]);
    return n >= 10 || f.gain >= 14 ? 2 : n >= 6 || f.gain >= 7 ? 1 : 0;
  };
  /* the play, shown: the card flies from the hand (or from the band) into its row and lands with a thud */
  function floater(el, text, cls = "") {
    if (!el || !el.getBoundingClientRect || !el.isConnected) return;
    const r = el.getBoundingClientRect(),
      f = document.createElement("span");
    f.className = "bbfloat " + cls;
    f.textContent = text;
    f.style.left = r.left + r.width / 2 + "px";
    f.style.top = r.top + r.height / 2 + "px";
    AR.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }
  /* when a card lands, its row answers in its own way: Drive's tweed glows warm, Fuzz's grille buzzes,
   Effects sends out fading echo rings; every landing also sends a flat ring along the stage floor */
  function rowReact(rowEl, land) {
    if (RM.matches || !rowEl || !rowEl.isConnected) return;
    const r = +rowEl.dataset.r,
      fx = document.createElement("div"),
      rr = rowEl.getBoundingClientRect();
    const lr = land && land.isConnected ? land.getBoundingClientRect() : null;
    fx.className = "bbfx";
    fx.setAttribute("aria-hidden", "true");
    fx.style.setProperty("--x", (lr ? lr.left + lr.width / 2 - rr.left : rr.width / 2) + "px");
    fx.style.setProperty("--y", (lr ? lr.top + lr.height / 2 - rr.top : rr.height / 2) + "px");
    fx.innerHTML =
      `<i class="bbshock"></i>` +
      (r === 0
        ? `<i class="bbwarm"></i>`
        : r === 1
          ? `<i class="bbbuzz"></i>`
          : `<i class="bbring"></i><i class="bbring"></i><i class="bbring"></i>`);
    rowEl.appendChild(fx);
    setTimeout(() => fx.remove(), 1500);
  }
  /* LED totals hold their old number while the card flies, then count to the new one on the landing,
   and the row's meter jumps to the top and settles at its level */
  function holdTotals(before) {
    if (!before || RM.matches) return [];
    const out = [],
      add = (el, from) => {
        if (!el) return;
        const to = +el.textContent;
        if (isNaN(to) || to === from) return;
        el.textContent = from;
        setVu(el, from);
        out.push({ el, from, to });
      };
    ["me", "ai"].forEach(w =>
      before[w].rows.forEach((old, r) => add(AR.querySelector(`.bbrow[data-side="${w}"][data-r="${r}"] .bbrt`), old))
    );
    const tb = AR.querySelectorAll(".bbtot b");
    add(tb[0], before.ai.total);
    add(tb[1], before.me.total);
    return out;
  }
  function setVu(el, t) {
    const vu = el.parentNode && el.parentNode.querySelector(".bbvu");
    if (!vu) return;
    const n = bbLvl(t);
    [...vu.children].forEach((s, i) => s.classList.toggle("on", 4 - i < n));
  }
  function tickTotals(list) {
    list.forEach(({ el, from, to }) => {
      if (!el.isConnected) return;
      const t0 = performance.now(),
        dur = 380,
        vu = el.parentNode.querySelector(".bbvu");
      el.classList.add("ticking");
      if (vu && to > from) {
        vu.classList.remove("peak");
        void vu.offsetWidth;
        vu.classList.add("peak");
      }
      const go = now => {
        if (!el.isConnected) return;
        const k = Math.max(0, Math.min(1, (now - t0) / dur)),
          v = Math.round(from + (to - from) * k);
        el.textContent = v;
        setVu(el, v);
        if (k < 1) requestAnimationFrame(go);
        else el.classList.remove("ticking");
      };
      requestAnimationFrame(go);
    });
  }
  function playFx() {
    const f = B.fx;
    B.fx = null;
    const rowEl = AR.querySelector(`.bbrow[data-side="${f.who}"][data-r="${f.r}"]`);
    if (!rowEl) return;
    const held = holdTotals(f.was),
      hard = force(f);
    const land = rowEl.querySelector(".bbc.drop"),
      d = f.d;
    const hit = () => {
      if (!rowEl.isConnected) return;
      SFX.land(hard);
      buzz([8, 14, [26, 30, 18]][hard]);
      rowEl.classList.remove("thud", "hard");
      void rowEl.offsetWidth;
      rowEl.classList.add("thud");
      if (hard === 2) rowEl.classList.add("hard");
      rowReact(rowEl, land);
      if (land && !RM.matches) land.classList.add("stomp");
      tickTotals(held);
      const tot = rowEl.querySelector(".bbrt");
      tot && tot.classList.add("bump");
      if (f.gain) floater(tot, `+${f.gain}`, f.gain > bbPow(byId[d.id]) ? "big" : "");
      const frow = AR.querySelector(`.bbrow[data-side="${f.foe}"][data-r="${f.r}"]`);
      if (d.squeal && frow) {
        frow.classList.add("hurt");
        frow.querySelectorAll(".bbc").forEach(c => floater(c, "−2", "neg"));
        later(() => SFX.pop(), 120);
      }
      if (f.ko && frow) {
        const g = f.ko.el;
        g.classList.add("bbko");
        Object.assign(g.style, {
          position: "fixed",
          left: f.ko.rect.left + "px",
          top: f.ko.rect.top + "px",
          width: f.ko.rect.width + "px",
          height: f.ko.rect.height + "px",
          margin: 0
        });
        AR.appendChild(g);
        setTimeout(() => g.remove(), 700);
        floater(frow.querySelector(".bbrt"), "Knocked out", "neg");
        later(() => SFX.pop(), 100);
      }
      if (d.sweep) {
        const t = AR.querySelector(`.bbrow[data-side="${f.who}"] .bbc[data-id="${d.sweep.id}"]`);
        if (t) {
          t.classList.add("zap");
          floater(t, `+${d.sweep.add}`, "big");
        }
        later(() => SFX.pop(), 160);
      }
      if (d.echo) later(() => floater(land, "Echo", "gold"), 150);
      if (d.pick) later(() => floater(land, "Pick +" + d.pick, "gold"), 220);
      if (d.tempo) floater(land, "Next +3", "gold");
      if (d.grew)
        AR.querySelectorAll(`.bbrow[data-side="${f.who}"] .bbc`).forEach(c => {
          if (bbAb(c.dataset.id) === "grow" && c !== land) floater(c, "+1", "gold");
        });
      if (d.drew || d.back) floater(AR.querySelector(".bbhand") || land, d.back ? "Card back" : "Drew a card", "gold");
    };
    if (!land || RM.matches || !f.from || !land.animate) return hit();
    const to = land.getBoundingClientRect(),
      g = land.cloneNode(true);
    land.style.visibility = "hidden";
    g.classList.remove("drop");
    g.classList.add("bbfly");
    Object.assign(g.style, {
      position: "fixed",
      left: to.left + "px",
      top: to.top + "px",
      width: to.width + "px",
      height: to.height + "px",
      margin: 0,
      visibility: "visible"
    });
    AR.appendChild(g);
    const dx = f.from.left + f.from.width / 2 - (to.left + to.width / 2),
      dy = f.from.top + f.from.height / 2 - (to.top + to.height / 2),
      sc = Math.max(0.6, f.from.width / Math.max(1, to.width));
    const lift = f.who === "me" ? -40 : 40;
    g.animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(${sc})`, offset: 0 },
        {
          transform:
            `translate(${dx * 0.35}px,${dy * 0.35 + lift}px) scale(${sc * 1.45}) rotate(${f.who === "me" ? -5 : 5}` +
            `deg)`,
          offset: 0.55
        },
        { transform: "translate(0,0) scale(1)", offset: 1 }
      ],
      { duration: 420, easing: "cubic-bezier(.45,0,.2,1)" }
    ).onfinish = () => {
      g.remove();
      land.style.visibility = "";
      /* the stomp: the card presses down like a footswitch, then springs back. The harder it lands the further it
         presses, and the hardest stay down for a moment */
      const [up, down, stay, ms] = [
        [1.08, 0.92, 0.35, 220],
        [1.14, 0.84, 0.35, 280],
        [1.28, 0.7, 0.5, 440]
      ][hard];
      land.animate(
        [
          { transform: `translateY(-5px) scale(${up})` },
          { transform: `translateY(2px) scale(${2 - down - 0.09},${down})`, offset: 0.25 },
          { transform: `translateY(2px) scale(${2 - down - 0.09},${down})`, offset: stay },
          { transform: "scale(.97,1.04)", offset: 0.75 },
          { transform: "none" }
        ],
        { duration: ms, easing: "ease-out" }
      );
      hit();
    };
    SFX.flip();
  }
  function pass(who) {
    const m = B.m;
    m.passed[who] = true;
    say(who === "me" ? "You passed." : `${esc(m.band.n)} passed.`);
    // once both have passed, the round's result speaks instead; your own Pass is a button and has its press
    if (who === "ai" && !m.passed.me) SFX.click();
  }
  /* after any move: whose turn is next, or the round is over */
  function step() {
    const m = B.m;
    if (m.passed.me && m.passed.ai) return endRound();
    let next = bbOther(m.turn);
    if (m.passed[next]) next = m.turn;
    m.turn = next;
    if (!m.hand[next].length && !m.passed[next]) {
      pass(next);
      return step();
    }
    keep();
    if (next === "ai") {
      B.busy = true;
      render();
      later(aiTurn, beat());
      return;
    }
    render();
  }
  function aiTurn() {
    const m = B.m;
    if (!m || m.phase !== "play") return;
    B.busy = false;
    const k = bbThink(m);
    if (k < 0) pass("ai");
    else act("ai", k);
    step();
  }
  // the round's result: a tie counts as a win for both sides, and the match ends at two wins or after round 3
  function endRound() {
    const m = B.m,
      v = m.venues[m.round],
      me = bbScore(m.board.me, v).total,
      ai = bbScore(m.board.ai, v).total;
    const w = me > ai ? "me" : ai > me ? "ai" : "tie";
    m.res.push(w);
    if (w === "me" || w === "tie") m.wins.me++;
    if (w === "ai" || w === "tie") m.wins.ai++;
    say(
      `<b>Round ${m.round + 1}:</b> ` +
        (w === "me" ? "you win" : w === "ai" ? `${esc(m.band.n)} wins` : "a tie") +
        `, ${me} to ${ai}.`
    );
    if (m.wins.me >= 2 || m.wins.ai >= 2 || m.round === 2) return endMatch();
    m.phase = "round";
    B.sel = -1;
    keep();
    if (w === "me") {
      SFX.tier(2);
      buzz(15);
    } else if (w === "ai") SFX.lost();
    else SFX.click();
    render();
  }
  function nextRound() {
    const m = B.m,
      w = m.res[m.res.length - 1];
    ["me", "ai"].forEach(w => m.used[w].push(...m.board[w].flat().map(c => c.id)));
    m.round++;
    m.phase = "play";
    m.board = { me: [[], [], []], ai: [[], [], []] };
    m.passed = { me: false, ai: false };
    m.last = { me: 0, ai: 0 };
    m.next = { me: 0, ai: 0 };
    bbDraw(m, "me", BB_DRAW[m.round]);
    bbDraw(m, "ai", BB_DRAW[m.round]);
    // the loser of the round goes first (after a tie, you do): after the next two lines m.turn holds the side that
    // won, and step() hands the first move to the other side
    m.turn = w === "me" ? "ai" : "me";
    say(`<b>Round ${m.round + 1}</b> at ${esc(m.venues[m.round].n)}: ${esc(m.venues[m.round].t)}`);
    m.turn = bbOther(m.turn);
    roundIntro(step, bbOther(m.turn));
  }
  /* a round starts: its number, the venue and who goes first slam into the middle of the screen, then clear */
  function introHTML(first) {
    const m = B.m,
      v = m.venues[m.round],
      last = m.round === 2;
    const lead = m.round
      ? m.wins.me > m.wins.ai
        ? "You're one up"
        : m.wins.ai > m.wins.me
          ? `${esc(m.band.n)} is one up`
          : "All square"
      : "";
    return (
      `<div class="bbintro${last ? " last" : ""}" id="bbIntro" role="status"><div class="bbib">` +
      `<small>` +
      (last ? "Round 3 · Decider" : lead ? lead : "Best of three") +
      `</small><b>` +
      (last ? "Final round" : `Round ${m.round + 1}`) +
      `</b>` +
      `<span class="bbiv">${esc(v.n)}</span><span class="bbit2">${esc(v.t)}</span>` +
      (m.tour ? `<span class="bbitw">${esc(m.tour.city)} · ${esc(m.tour.n)}: ${esc(m.tour.t)}</span>` : "") +
      `<i>` +
      (first === "me" ? "You go first" : `${esc(m.band.n)} goes first`) +
      `</i><span class="bbiskip">Tap to skip</span></div></div>`
    );
  }
  function roundIntro(then, first) {
    B.intro = { then, first };
    keep(first);
    B.busy = true;
    B.sel = -1;
    SFX.stomp();
    later(() => B.intro && SFX.play("press", { gain: 0.8 }), 260); // the sign with the round on it lands
    buzz([12, 40, 12]);
    render();
    later(endIntro, RM.matches ? 1200 : 1900);
  }
  function endIntro() {
    if (!B.intro) return;
    const t = B.intro.then,
      el = AR.querySelector("#bbIntro");
    B.intro = null;
    B.busy = false;
    B.flip = true;
    if (el && !RM.matches) {
      el.classList.add("out");
      later(t, 230);
    } else t();
  }
  function endMatch() {
    const m = B.m,
      b = bbState(),
      win = m.wins.me > m.wins.ai,
      draw = m.wins.me === m.wins.ai;
    const r = { win, draw, parts: 0, up: 0 };
    b.played++;
    bump("battle");
    if (m.tour && b.tour.ld !== m.day) {
      // the first match of the day on tour plays this date: the next city comes tomorrow
      b.tour.n = m.tour.k;
      b.tour.ld = m.day; // the day it started, so a match past midnight doesn't hold the city for another day
    }
    if (win) {
      b.won++;
      // the day's first win also gives a pick; a 2 to 0 win rolls one rarity higher
      if (b.pd.n < BB_PICK_WINS) r.pick = earnPick("battle", { up: m.wins.ai === 0 ? 1 : 0 });
      r.parts = b.pd.n < BB_FULL_WINS ? BB_WIN_PARTS[b.rank] : BB_LATE_PARTS;
      if (m.tour) {
        // a tour win: full-pay wins light a lamp toward the encore box, which is added once all are lit and the
        // last one came at least BB_ENC_DAYS days ago
        const t = b.tour;
        t.w++;
        if (b.pd.n < BB_FULL_WINS) {
          t.e = Math.min(BB_ENC, t.e + 1);
          if (t.e >= BB_ENC && bbEncOk(t)) {
            t.e = 0;
            t.ed = today();
            S.packs += 1;
            r.encore = 1;
          }
          r.tour = { e: t.e };
        }
      }
      b.pd.n++;
      if (b.rank < 4) {
        b.w++;
        if (b.w >= BB_TO_RANK) {
          b.rank++;
          b.w = 0;
          r.up = b.rank;
          S.packs += 1;
        }
      }
    } else if (draw) r.parts = b.pd.n < BB_FULL_WINS ? 5 : 1;
    S.parts += r.parts;
    m.result = r;
    m.phase = "over";
    B.sel = -1;
    b.run = null;
    save();
    stats();
    if (win) {
      SFX.tier(r.up ? 4 : 3);
      buzz([20, 40, 20]);
      if (!RM.matches && r.up) burst("var(--t4)");
    } else if (draw) SFX.click();
    else {
      SFX.lost(true);
      buzz(30);
    }
    render();
    finale(win ? "win" : draw ? "" : "lose");
  }
  /* Stage finale: gold guitar picks rain down on a battle win; on a loss the stage lights dim */
  const BB_PICK = "M12 1C6 1 1 3.5 1 8c0 5 6 12 11 15 5-3 11-10 11-15 0-4.5-5-7-11-7z";
  function finale(kind) {
    AR.classList.remove("dim");
    if (kind === "lose") {
      AR.classList.add("dim");
      return;
    }
    if (kind !== "win" || RM.matches) return;
    const box = document.createElement("div");
    box.className = "bbpicks";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = Array.from({ length: 26 }, (_, i) => {
      const x = Math.round(Math.random() * 100),
        del = (Math.random() * 0.9).toFixed(2),
        dur = (1.6 + Math.random() * 1.1).toFixed(2),
        rot = Math.round((Math.random() - 0.5) * 720),
        sz = 14 + Math.round(Math.random() * 12),
        tone = ["#f0c14b", "#d9a521", "#ffe08a", "#efe8dc"][i % 4];
      return (
        `<i style="left:${x}%;width:${sz}px;height:${sz}px;--r:${rot}deg;--sw:${Math.round((Math.random() - 0.5) * 80)}` +
        `px;animation-delay:${del}s;animation-duration:${dur}s"><svg viewBox="0 0 24 24"><path d="${BB_PICK}` +
        `" fill="${tone}" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg></i>`
      );
    }).join("");
    AR.appendChild(box);
    setTimeout(() => box.remove(), 3400);
  }
  function start(band) {
    clear();
    AR.classList.remove("dim");
    B.m = bbNew(band);
    B.sel = -1;
    B.busy = false;
    B.quit = false;
    B.fresh = null;
    say(`Round 1 at ${esc(B.m.venues[0].n)}: ${esc(B.m.venues[0].t)}`);
    B.dealt = [...B.m.hand.me];
    B.wake = false;
    keep();
    SFX.stomp();
    render();
  }

  const onClick = e => {
    const t = e.target;
    if (B.intro) {
      SFX.ui("press");
      endIntro();
      return;
    } /* any tap skips the round intro */
    if (Date.now() - (B.heldUp || 0) < 400) return;
    if (B.big) {
      B.big = null;
      SFX.ui("close");
      render();
      return;
    }
    if (t.closest("#bbResume")) {
      SFX.ui("press");
      render();
      return;
    }
    if (t.closest("#bbHow") || t.closest("#bbHelp")) {
      B.guide = { p: 0, band: null };
      SFX.ui("open");
      render();
      scrollTo({ top: 0 });
      return;
    }
    if (B.guide) {
      if (t.closest("#bbGuideX")) {
        closeGuide();
        return;
      }
      if (t.closest("#bbGuidePrev")) {
        B.guide.p = Math.max(0, B.guide.p - 1);
        SFX.ui("detent");
        render();
        return;
      }
      if (t.closest("#bbGuideNext")) {
        if (B.guide.p < GUIDE.length - 1) {
          SFX.ui("detent");
          B.guide.p++;
          render();
        } else closeGuide();
        return;
      }
      return;
    }
    if (t.closest("#bbDeck")) {
      B.deck = true;
      SFX.ui("open");
      render();
      scrollTo({ top: 0 });
      return;
    }
    if (t.closest("#bbBack")) {
      B.deck = false;
      SFX.ui("close");
      render();
      scrollTo({ top: 0 });
      return;
    }
    if (t.closest("#bbAuto")) {
      const b = bbState();
      b.deck = bbBest();
      if (b.out) b.out = [];
      save();
      SFX.ui("press");
      renderDeck();
      return;
    }
    const pk = t.closest("[data-pick]");
    if (pk) {
      pick(pk.dataset.pick);
      return;
    }
    const bd = t.closest("[data-band]");
    if (bd) {
      if (!bbState().tut && !bbState().played) {
        B.guide = { p: 0, band: bd.dataset.band };
        SFX.ui("open");
        render();
        scrollTo({ top: 0 });
        return;
      }
      start(BB_BANDS.find(x => x.id === bd.dataset.band));
      return;
    }
    const m = B.m;
    if (!m) return;
    if (t.closest("#bbQuit") && m.phase !== "over" && !B.quit) {
      B.quit = true;
      SFX.ui("press");
      render();
      later(() => {
        if (B.quit) {
          B.quit = false;
          B.m && render();
        }
      }, 2500);
      return;
    }
    if (t.closest("#bbQuit") || t.closest("#bbHome")) {
      B.quit = false;
      clear();
      B.m = null;
      drop();
      B.sel = -1;
      B.busy = false;
      SFX.ui("close");
      render();
      scrollTo({ top: 0 });
      return;
    }
    if (t.closest("#bbAgain")) {
      start(m.band);
      return;
    }
    if (t.closest("#bbNext")) {
      nextRound();
      return;
    }
    if (t.closest("#bbStart")) {
      m.phase = "play";
      m.turn = "me";
      B.sel = -1;
      roundIntro(render, "me");
      return;
    }
    if (t.closest("#bbSwap")) {
      if (m.phase !== "swap" || B.sel < 0 || m.swaps < 1) return;
      const k = B.sel,
        id = m.hand.me.splice(k, 1)[0];
      m.deck.me.push(id);
      m.hand.me.splice(k, 0, m.deck.me.shift());
      m.swaps--;
      B.sel = -1;
      if (!m.swaps) {
        m.phase = "play";
        m.turn = "me";
        roundIntro(render, "me");
        return;
      }
      B.dealt = [m.hand.me[k]];
      SFX.ui("press"); // the last swap starts the round, which has its own
      keep();
      render();
      return;
    }
    if (t.closest("#bbPlay")) {
      if (m.phase !== "play" || m.turn !== "me" || m.passed.me || B.busy || B.sel < 0) return;
      const k = B.sel;
      B.sel = -1;
      if (act("me", k)) step();
      else render();
      return;
    }
    if (t.closest("#bbPass")) {
      if (m.phase !== "play" || m.turn !== "me" || m.passed.me || B.busy) return;
      B.sel = -1;
      // with the band out as well, the round ends here and its result is the sound
      if (!m.passed.ai && m.hand.ai.length) SFX.ui("press");
      pass("me");
      step();
      return;
    }
    const rw = t.closest("[data-row]");
    if (rw && B.sel >= 0 && m.phase === "play") {
      const p = byId[m.hand.me[B.sel]],
        r = +rw.dataset.row;
      if (BB_ROW[p.f] !== r) {
        SFX.ui("no");
        toast(`${shortName(p)} goes in the ${BB_ROWS[BB_ROW[p.f]]} row.`, { no: true });
        return;
      }
      if (m.turn !== "me" || m.passed.me || B.busy) return;
      const k = B.sel;
      B.sel = -1;
      if (act("me", k)) step();
      else {
        SFX.ui("no");
        toast("That row is full at this venue.", { no: true });
        render();
      }
      return;
    }
    const c = t.closest("[data-card]");
    if (c && Date.now() - (B.thumbUp || 0) < 500) return; /* already picked on touch-down */
    if (c && (m.phase === "swap" || m.phase === "play")) {
      const k = +c.dataset.card;
      B.sel = B.sel === k ? -1 : k;
      SFX.ui("detent");
      render();
    }
  };
  BV && BV.addEventListener("click", onClick);
  AR.addEventListener("click", onClick);

  window.renderBattle = () => render();
  // the app can open straight on this screen (a reload or a saved link) before this file has loaded: draw it now
  if (location.hash === "#battle") render();
  // paidLeft: today's full-pay wins still to play, so the Play poster can say when they're used up
  window.battleSummary = () => {
    if (!S) return null;
    back(); // so the poster says Resume for a match saved before the page loaded
    return { rank: BB_RANKS[bbState().rank], live: !!B.m, paidLeft: Math.max(0, BB_FULL_WINS - bbState().pd.n) };
  };
  /* thumb through the hand: hold and slide; the card under your thumb is picked, shown large, and its row lights up */
  function peekHTML(p) {
    const ab = bbAbOf(p);
    return (
      `<div class="bbpeek t${p.t}" id="bbPeek"><span class="gart">${art(p)}</span><b>${esc(shortName(p))}` +
      ` <span class="bbselp">${bbPow(p)}</span></b><span>${TIERS[p.t]} · ${BB_ROWS[BB_ROW[p.f]]}` +
      ` row</span><small><b>${esc(ab.n)}:</b> ${esc(ab.t)}</small></div>`
    );
  }
  function pickCard(k) {
    const m = B.m;
    if (!m || k === B.sel) return;
    B.sel = k;
    const sel = byId[m.hand.me[k]],
      v = m.venues[m.round],
      r = BB_ROW[sel.f],
      full = m.phase === "play" && bbCap(v, m.board.me[r]);
    const myTurn = m.phase === "play" && m.turn === "me" && !m.passed.me && !B.busy;
    AR.querySelectorAll(".bbh1").forEach(b => b.classList.toggle("sel", +b.dataset.card === k));
    AR.classList.toggle("picking", m.phase === "play");
    AR.querySelectorAll("[data-row]").forEach(rw => {
      rw.classList.toggle("target", m.phase === "play" && !full && +rw.dataset.row === r);
      rw.classList.toggle("full", !!(m.phase === "play" && full && +rw.dataset.row === r));
    });
    const inf = AR.querySelector(".bbinfo");
    if (inf) inf.outerHTML = infoHTML(sel, full, myTurn, B.st.status, B.st.hint);
    const pk = AR.querySelector("#bbPeek");
    if (pk) {
      pk.outerHTML = peekHTML(sel);
      placePeek();
    }
    SFX.ui("detent");
    buzz(4);
  }
  function placePeek() {
    const pk = AR.querySelector("#bbPeek"),
      h = AR.querySelector(".bbhand");
    if (!pk || !h) return;
    pk.style.bottom = AR.getBoundingClientRect().bottom - h.getBoundingClientRect().top + 14 + "px";
  }
  const TH = { on: false, moved: false, was: -1, start: -1, t: 0, peekT: 0 };
  AR.addEventListener("pointerdown", e => {
    const c = e.target.closest(".bbh1");
    if (!c || !B.m || B.big || c.disabled || !(B.m.phase === "swap" || B.m.phase === "play")) return;
    const k = +c.dataset.card;
    Object.assign(TH, { on: true, moved: false, was: B.sel, start: k, t: Date.now() });
    pickCard(k);
    clearTimeout(TH.peekT);
    TH.peekT = setTimeout(() => {
      if (TH.on && B.sel >= 0 && !AR.querySelector("#bbPeek")) {
        AR.insertAdjacentHTML("beforeend", peekHTML(byId[B.m.hand.me[B.sel]]));
        placePeek();
      }
    }, 220);
  });
  AR.addEventListener("pointermove", e => {
    if (!TH.on) return;
    const el = document.elementFromPoint ? document.elementFromPoint(e.clientX, e.clientY) : null,
      c = el && el.closest && el.closest(".bbh1");
    if (c && +c.dataset.card !== B.sel) {
      TH.moved = true;
      pickCard(+c.dataset.card);
      if (!AR.querySelector("#bbPeek")) {
        AR.insertAdjacentHTML("beforeend", peekHTML(byId[B.m.hand.me[B.sel]]));
        placePeek();
      }
    }
  });
  const thumbUp = () => {
    if (!TH.on) return;
    TH.on = false;
    clearTimeout(TH.peekT);
    const pk = AR.querySelector("#bbPeek");
    if (pk) pk.remove();
    /* a quick tap on the card that was already picked puts it back down */
    if (!TH.moved && TH.was === TH.start && Date.now() - TH.t < 300) {
      B.sel = -1;
      SFX.ui("detent");
      render();
    }
    B.thumbUp = Date.now();
  };
  AR.addEventListener("pointerup", thumbUp);
  AR.addEventListener("pointercancel", thumbUp);
  /* press and hold a card on the board to see it large */
  let holdT = 0;
  AR.addEventListener("pointerdown", e => {
    const el = e.target.closest(".bbc[data-id]");
    if (!el || B.big) return;
    clearTimeout(holdT);
    holdT = setTimeout(() => {
      B.big = el.dataset.id;
      B.pressBig = true;
      buzz(8);
      SFX.ui("open");
      render();
    }, 450);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev =>
    AR.addEventListener(ev, () => {
      clearTimeout(holdT);
      if (B.pressBig) {
        B.pressBig = false;
        B.heldUp = Date.now();
      }
    })
  );
  AR.addEventListener("contextmenu", e => {
    if (e.target.closest("[data-id]")) e.preventDefault();
  });
  addEventListener("hashchange", () => {
    if (location.hash !== "#battle") arena(false);
  });
  if (location.hash === "#battle") render();
}
