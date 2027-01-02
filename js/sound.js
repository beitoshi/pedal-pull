/* Pedal Pull: sound and touch feedback.
   The boxes, cards, the legendary's reveal and the power chord are recordings, from Kenney's Casino Audio and Freesound
   (all CC0). The other reveals are strums played for the game, through a Tube Screamer and a Super Reverb. The menus,
   claims, right and wrong answers, the footswitch, the cable and a pedal being made are recordings made for the game too,
   all in sfx/menu.wav; a menu press plays one with SFX.ui(role). See sfx/CREDITS.txt. The muted string of a lost round is
   made in js/gear.js, where the roles are too. */
import { S } from "./core.js";
import { GEAR, MENU, MENU_RATE } from "./gear.js";

/* A menu press makes one sound, by its role in js/gear.js: tab, press, detent, open, close, on, off or no. Decide first
   whether the press worked, then call ui(), and leave it out when a bigger sound (a claim, a deal, the case) answers the
   same press. */
// GAIN sets the whole menu against the game; a second sound within ONCE ms belongs to the same press; one that could
// only start LATE ms after its press (the audio was asleep) is dropped
const UI = { GAIN: 0.74, ONCE: 40, LATE: 200, FADE: 0.006 };

/* Under a big moment the smaller sounds step back: from a rare reveal up, everything else (the menus too) is turned down by
   DUCK.by dB, more for a bigger moment, for TAIL of the big sound's length but never more than MAX seconds, so a long
   ending doesn't hold them down. IN and OUT are how fast, in seconds. */
const DUCK = { by: { rare: 3, epic: 4.5, legendary: 6, chord: 6 }, IN: 0.012, OUT: 0.12, TAIL: 0.7, MAX: 2 };
/* How far a sound that comes round again and again may drift in pitch each time, so that no two are the same */
const DRIFT = 0.05;
/* A card's reveal rings on into the next card; the next reveal or power chord lets it go, so two chords never clash */
const REVEALS = ["uncommon", "rare", "epic", "legendary"];
/* sounds whose file has another name than they do. A new recording gets a new file name, so that no phone plays an old copy */
const FILES = { uncommon: "uncommon-strum", rare: "rare-strum", epic: "epic-strum" };

/* These recordings open with 70 to 170 ms of near silence, which made every one of them late. Each is played from its
   first real sound: the first sample over LEAD.over of its loudest, less LEAD.lip seconds so that it never starts with a
   click. It is found in the decoded sound, since browsers add different amounts of silence of their own. The strums are
   here for that silence only: each has to land with its card. */
const LEAD = { of: ["shake", "pop", "clank", "next", "tick", "uncommon", "rare", "epic"], over: 0.05, lip: 0.003 };
function leadIn(b) {
  const d = b.getChannelData(0);
  let top = 0;
  for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]));
  const at = d.findIndex(v => Math.abs(v) > top * LEAD.over);
  return Math.max(0, at / b.sampleRate - LEAD.lip);
}

/* the gear's recordings are one file, at the address index.html links to it by */
const fileOf = n =>
  n === "menu"
    ? document.querySelector('link[href^="sfx/menu.wav"]')?.getAttribute("href")
    : `sfx/${FILES[n] || n}.mp3`;

export const SFX = {
  ctx: null,
  out: null,
  rec: {},
  lead: {}, // seconds of run-up to skip, by name
  raw: {},
  names: [
    "menu",
    "shake",
    "pop",
    "clank",
    "takeout",
    "deal",
    "flip",
    "fan",
    "next",
    "tick",
    "uncommon",
    "rare",
    "epic",
    "legendary",
    "chord"
  ],
  // the menus and the sounds of opening a box load first and are decoded straight away, before any tap, so they are ready the
  // moment the app is;
  // the bigger rarity sounds and the power chord follow once those are in
  core: ["menu", "tick", "shake", "pop", "clank", "takeout", "flip", "deal", "next", "fan"],
  wait: {},
  load() {
    const get = (n, hi) =>
      fetch(fileOf(n), hi ? { priority: "high" } : {})
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(b => {
          if (b) {
            this.raw[n] = b;
            this.decode(n);
          }
        })
        .catch(() => {});
    const rest = this.names.filter(n => !this.core.includes(n));
    Promise.all(this.core.map(n => get(n, true))).then(() => rest.forEach(n => get(n)));
  },
  // decoding needs no tap: an offline context decodes before the real one exists, and its buffers play in either
  dec: null,
  decoder() {
    if (this.ctx) return this.ctx;
    if (!this.dec) {
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      try {
        this.dec = O ? new O(1, 1, 44100) : null;
      } catch (e) {
        this.dec = null;
      }
    }
    return this.dec;
  },
  decode(n) {
    const b = this.raw[n],
      c = this.decoder();
    if (!b || !c) return;
    delete this.raw[n];
    const done = d => {
      this.rec[n] = d;
      if (LEAD.of.includes(n)) this.lead[n] = leadIn(d);
      // a sound asked for a moment before it was ready still plays, as long as it is only a beat late
      const w = this.wait[n];
      delete this.wait[n];
      if (w && performance.now() - w.t < 450) this.play(w.n, w.o);
    };
    // if the offline decode fails, keep the file so the real audio context decodes it instead
    const fail = () => {
      if (c !== this.ctx && !this.rec[n]) {
        this.raw[n] = b;
        if (this.ctx) this.decode(n);
      }
    };
    try {
      const pr = c.decodeAudioData(b.slice(0), done, fail);
      if (pr && pr.catch) pr.catch(fail);
    } catch (e) {
      this.raw[n] = b;
    }
  },
  a() {
    if (S.mute) return null;
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
      const c = this.ctx,
        comp = c.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      this.out = c.createGain();
      this.out.gain.value = 0.85;
      this.out.connect(comp).connect(c.destination);
      // everything but the big moments goes through here, so it can be turned down under them
      this.low = c.createGain();
      this.low.connect(this.out);
      // the reveals go round the compressor, which would squash the amp and hold the strums' ring up
      this.amp = c.createGain();
      this.amp.connect(c.destination);
      // the menu goes round the compressor, which would hold each press back by a few ms
      this.menu = c.createGain();
      this.menu.gain.value = UI.GAIN;
      this.menu.connect(c.destination);
      Object.keys(this.raw).forEach(n => this.decode(n));
      // the muted string is worked out once, a moment after the first tap
      Object.keys(GEAR).forEach(n => setTimeout(() => this.gear(n), 60));
    }
    // "suspended", or on an iPhone "interrupted" after a call or a locked screen
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  gear(n) {
    if (this.rec[n]) return;
    const d = GEAR[n](this.ctx.sampleRate),
      b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate);
    b.getChannelData(0).set(d);
    this.rec[n] = b;
  },
  // the next take of a sound in sfx/menu.wav, as start() wants it: when, from where, for how long
  turn: {},
  take(role, when = 0) {
    const all = MENU[role],
      k = (this.turn[role] = ((this.turn[role] ?? -1) + 1) % all.length);
    return [when, all[k][0] / MENU_RATE, all[k][1] / MENU_RATE];
  },
  // play a recording; stays silent if it hasn't loaded yet
  play(n, o = {}) {
    const { gain = 0.8, delay = 0, vary = 0, rate = 1, from = this.lead[n] || 0 } = o;
    const c = this.a();
    if (!c) return;
    if (GEAR[n]) this.gear(n);
    const file = MENU[n] ? "menu" : n,
      b = this.rec[file];
    if (!b) {
      this.wait[file] = { t: performance.now(), n, o };
      return;
    }
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    if (vary || rate !== 1) s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); // rate under 1 is lower and slower
    g.gain.value = gain;
    const big = DUCK.by[n];
    const reveal = REVEALS.includes(n);
    if (big || reveal) this.settle();
    s.connect(g).connect(reveal ? this.amp : big ? this.out : this.low);
    const at = c.currentTime + 0.005 + delay;
    if (MENU[n]) s.start(...this.take(n, at));
    else s.start(at, from);
    if (big) this.duck(big, b.duration);
    if (reveal) this.ring = { s, g };
    return { s, g };
  },
  // a reveal's last chord rings on, a legendary's for seconds: the next reveal or power chord, the next box or Sound off
  // lets it go, over `secs`
  ring: null,
  settle(secs = 0.3) {
    const v = this.ring;
    if (!v) return;
    this.ring = null;
    const t = this.ctx.currentTime;
    v.g.gain.setTargetAtTime(0, t, secs / 4);
    try {
      v.s.stop(t + secs * 2);
    } catch (e) {}
  },
  // turn the smaller sounds down by `by` dB while a big one of `secs` seconds plays
  ducked: { by: 0, end: 0 },
  duck(by, secs) {
    const t = this.ctx.currentTime,
      d = this.ducked;
    let end = t + Math.min(secs * DUCK.TAIL, DUCK.MAX);
    // two big moments together: the deeper dip and the later end win
    if (t < d.end) {
      by = Math.max(by, d.by);
      end = Math.max(end, d.end);
    }
    this.ducked = { by, end };
    for (const [bus, full] of [
      [this.low, 1],
      [this.menu, UI.GAIN]
    ]) {
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(full * 10 ** (-by / 20), t, DUCK.IN);
      bus.gain.setTargetAtTime(full, end, DUCK.OUT);
    }
  },
  // fade out what is still sounding, so a quick next press replaces it instead of piling up
  cut(v) {
    if (!v) return;
    const t = this.ctx.currentTime;
    v.g.gain.setTargetAtTime(0, t, UI.FADE / 3);
    try {
      v.s.stop(t + UI.FADE * 2);
    } catch (e) {}
  },
  // a menu press: role is one of the names in js/gear.js's MENU; silent until the file is in
  uiAt: -1e4,
  awake: false,
  ui(role) {
    const at = performance.now();
    if (at - this.uiAt < UI.ONCE) return;
    const c = this.a();
    if (!c) return;
    this.uiAt = at;
    const go = () => {
      const b = this.rec.menu;
      if (!b || performance.now() - at > UI.LATE) return;
      this.cut(this.uiNow);
      const s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.connect(g).connect(this.menu);
      s.start(...this.take(role));
      this.uiNow = { s, g };
    };
    // the very first press is made as the audio wakes, so it is queued at once; later, a sleeping audio may take long
    if (c.state === "running") this.awake = true;
    if (c.state === "running" || !this.awake) go();
    else c.resume()?.then(go, () => {});
  },
  // a small moment in a game: a swipe past its turning point, the other band's pass. Menu presses use ui()
  click() {
    this.play("tick", { gain: 0.35, vary: 0.04 });
  },
  // a key on a pedal's faceplate: a footswitch pressed and latched
  stomp() {
    this.play("stomp", { gain: 0.5 });
  },
  // a pedal plugged into a board, or pulled out of it
  jack(out) {
    this.play(out ? "unplug" : "plug", { gain: out ? 0.38 : 0.55 });
  },
  // a pedal made from parts ("make") or turned to foil ("foil"), played `lead` seconds from now while js/make.js shows it.
  // at: when it starts, by the audio's own clock
  build(role, lead) {
    const v = this.play(role, { gain: 0.55, delay: lead });
    return v && { ...v, at: this.ctx.currentTime + 0.005 + lead };
  },
  // a pedal flipped and unscrewed to reveal its guts: composed from existing recorded real-gear sounds in sfx/menu.wav
  // (`clank` knock lands when the flip settles onto the backplate, then `detent` clicks, then `open` latch pop)
  openSeq(lead, beats) {
    const c = this.a();
    if (!c) return null;
    const nodes = [];
    const add = (role, delay, opts = {}) => {
      const v = this.play(role, { delay: lead + delay, ...opts });
      if (v) nodes.push(v);
    };
    add("clank", (beats?.flip || 0) / 1000, { gain: 0.48, rate: 0.94 });
    (beats?.clicks || []).forEach((ms, i) => add("detent", ms / 1000, { gain: 0.56, rate: 0.96 + i * 0.035 }));
    add("open", (beats?.pop || 1180) / 1000, { gain: 0.78 });
    return { at: c.currentTime + 0.005 + lead, cut: () => nodes.forEach(n => this.cut(n)) };
  },
  // a reward claimed, and an answer in the quiz, Crate Dig or Mystery Pedal
  claim() {
    this.play("claim", { gain: 0.55 });
  },
  right() {
    this.play("right", { gain: 0.55 });
  },
  wrong() {
    this.play("wrong", { gain: 0.55 });
  },
  // the big moments: a legendary switched on, and three stars
  chord() {
    this.play("chord", { gain: 0.6 });
  },
  // a finished game: one or two stars get their reveal sound, three stars the power chord
  stars(n) {
    if (n >= 3) this.chord();
    else this.tier(n);
  },
  pop() {
    this.play("pop", { gain: 0.7, vary: 0.03 });
  },
  clank(g = 1) {
    this.play("clank", { gain: 0.65 * g, vary: 0.03 });
  },
  // a card landing in Battle, from 0 (a small one) to 2 (the biggest, with a low knock under it)
  land(hard) {
    this.play("clank", { gain: [0.42, 0.6, 0.75][hard], rate: [1.12, 1, 0.84][hard], vary: 0.03 });
    if (hard === 2) this.play("shake", { gain: 0.5, rate: 0.8, vary: DRIFT });
  },
  // a round lost, and the whole battle: the palm-muted string, then a lower one
  lost(all) {
    this.play("mute", { gain: 0.55, vary: 0.02 });
    if (all) this.play("mute", { gain: 0.6, rate: 0.75, delay: 0.3 });
  },
  // the Crowd in Gig Night: k is how many pedals in, so a good set climbs; a drop is the dull string
  cheer(k) {
    this.play("pop", { gain: 0.7, rate: 1 + 0.09 * k });
  },
  boo() {
    this.play("mute", { gain: 0.45, rate: 1.15, vary: 0.02 });
  },
  // a tapped case: the lid pops free, swings over and knocks as it reaches the end of its swing
  lid() {
    this.pop();
    this.play("clank", { gain: 0.3, delay: 0.52, vary: DRIFT });
  },
  // the case's two latches falling open, or catching again once the lid is down, the second just after the first
  latches(shut) {
    [0, 0.075].forEach((d, i) =>
      this.play(shut ? "close" : "open", { gain: 1 - i * 0.2, delay: d + (shut ? 0.06 : 0), rate: 1 + i * 0.05 })
    );
  },
  shimmer() {
    this.play("takeout", { gain: 0.5, vary: DRIFT });
  },
  flip() {
    this.play("flip", { gain: 0.85, vary: 0.04 });
  },
  deal() {
    this.play("deal", { gain: 0.75, vary: DRIFT });
  },
  fan() {
    this.play("fan", { gain: 0.55, vary: DRIFT });
  },
  // the shelf dealing itself again behind a press, softer, and one at a time
  shelf() {
    this.cut(this.shelfNow);
    this.shelfNow = this.play("shelf", { gain: 0.55, delay: 0.04 });
  },
  next() {
    this.play("next", { gain: 0.5, vary: 0.05 });
  },
  fuzz() {
    this.tier(4);
  },
  // the rarer the pedal, the bigger the reveal. The strums are levelled in their files, each step 0.8 dB louder than the last,
  // and the legendary is turned down to sit one step over the epic
  tier(t) {
    if (t <= 0) return;
    if (t === 1) this.play("uncommon", { gain: 1 });
    else if (t === 2) this.play("rare", { gain: 1 });
    else if (t === 3) this.play("epic", { gain: 1 });
    else this.play("legendary", { gain: 0.67 });
  }
};
SFX.load();
// iPhone only lets sound start from a real tap, so every touch, click or key wakes the audio until it is running,
// with a silent blip that unlocks it for good
const audioWake = () => {
  const c = SFX.a();
  if (!c) return;
  if (!SFX.blip) {
    try {
      const s = c.createBufferSource();
      s.buffer = c.createBuffer(1, 1, 22050);
      s.connect(c.destination);
      s.start(0);
      SFX.blip = true;
    } catch (e) {}
  }
  if (c.state === "running")
    ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach(t => removeEventListener(t, audioWake, true));
};
["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach(t =>
  addEventListener(t, audioWake, { capture: true, passive: true })
);
export const buzz = ms => {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {}
};
