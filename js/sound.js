/* Pedal Pull: sound and touch feedback.
   The boxes, cards, rarity reveals and the power chord are recordings, from Kenney's Casino Audio and Freesound
   (all CC0); see sfx/CREDITS.txt. The gear itself (footswitch, jack plug, muted string) and the menu's
   small switches are made in js/gear.js; a menu press plays one with SFX.ui(role). */
import { S } from "./core.js";
import { GEAR, MENU, RATE } from "./gear.js";

/* A menu press makes one sound, by its role in js/gear.js: tab, press, detent, open, close, on, off or no. Decide first
   whether the press worked, then call ui(), and leave it out when a bigger sound (a claim, a deal, the tin) answers the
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

/* These recordings open with 70 to 170 ms of near silence, which made every one of them late. Each is played from its
   first real sound: the first sample over LEAD.over of its loudest, less LEAD.lip seconds so that it never starts with a
   click. It is found in the decoded sound, since browsers add different amounts of silence of their own. */
const LEAD = { of: ["shake", "pop", "clank", "next", "tick"], over: 0.05, lip: 0.003 };
function leadIn(b) {
  const d = b.getChannelData(0);
  let top = 0;
  for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]));
  const at = d.findIndex(v => Math.abs(v) > top * LEAD.over);
  return Math.max(0, at / b.sampleRate - LEAD.lip);
}

// TEST COPY ONLY: the picks made on try.html
const PICK = JSON.parse(localStorage.getItem("pp.test.picks") || "null"), CUT = {"press": {"A": [[0.0, 0.09], [0.09399, 0.09]], "B": [[0.18798, 0.08], [0.27197, 0.08]], "C": [[0.35596, 0.09499], [0.45494, 0.09499]]}, "tab": {"A": [[0.55392, 0.08499], [0.6429, 0.08499]], "B": [[0.73188, 0.08499], [0.82086, 0.08]], "C": [[0.90485, 0.06], [0.96884, 0.06], [1.03283, 0.06]]}, "detent": {"A": [[1.09683, 0.02], [1.12082, 0.02], [1.14481, 0.02], [1.1688, 0.02]], "B": [[1.19279, 0.03399], [1.23077, 0.03399], [1.26875, 0.03399], [1.30673, 0.03399]], "C": [[1.34472, 0.04], [1.38871, 0.04], [1.4327, 0.04]]}, "open": {"A": [[1.47669, 0.12]], "B": [[1.60068, 0.12]], "C": [[1.72467, 0.11]]}, "close": {"A": [[1.83866, 0.13]], "B": [[1.97265, 0.11]], "C": [[2.08664, 0.12]]}, "on": {"A": [[2.21063, 0.07499]], "B": [[2.28961, 0.06]], "C": [[2.35361, 0.07499]]}, "off": {"A": [[2.43259, 0.07499]], "B": [[2.51156, 0.08]], "C": [[2.59556, 0.08499]]}, "no": {"A": [[2.68454, 0.21]], "B": [[2.89853, 0.25]], "C": [[3.15252, 0.21]]}, "stomp": {"A": [[3.36651, 0.15]], "B": [[3.5205, 0.14]], "C": [[3.66449, 0.15]], "D": [[3.81848, 0.14]], "E": [[3.96247, 0.13]]}, "in": {"A": [[4.09646, 0.3]], "B": [[4.40045, 0.27]], "C": [[4.67444, 0.26]]}, "out": {"A": [[4.93844, 0.15]], "B": [[5.09243, 0.15]], "C": [[5.24642, 0.15]]}};
let cuts = null, cutTurn = 0;
if (PICK) fetch("sfx/cuts.wav").then(r => r.arrayBuffer()).then(b => new Promise((y, n) => SFX.decoder().decodeAudioData(b, y, n))).then(b => (cuts = b));
const cutOf = role => { if (!cuts || !PICK) return null; const w = PICK.swap || {}, o = { open: "close", close: "open", in: "out", out: "in" }, k = (w.latch && /open|close/.test(role)) || (w.cable && /^(in|out)$/.test(role)) ? o[role] : role, all = CUT[k][PICK[role]]; return all[cutTurn++ % all.length]; };

export const SFX = {
  ctx: null,
  out: null,
  rec: {},
  lead: {}, // seconds of run-up to skip, by name
  raw: {},
  names: [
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
  // the sounds of opening a box load first and are decoded straight away, before any tap, so they are ready the
  // moment the app is;
  // the bigger rarity sounds and the power chord follow once those are in
  core: ["tick", "shake", "pop", "clank", "takeout", "flip", "deal", "next", "fan"],
  wait: {},
  load() {
    const get = (n, hi) =>
      fetch(`sfx/${n}.mp3`, hi ? { priority: "high" } : {})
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
      if (w && performance.now() - w.t < 450) this.play(n, w.o);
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
      // the menu goes round the compressor, which would hold each press back by a few ms
      this.menu = c.createGain();
      this.menu.gain.value = UI.GAIN;
      this.menu.connect(c.destination);
      Object.keys(this.raw).forEach(n => this.decode(n));
      // the gear sounds are worked out once, a moment after the first tap, one at a time so no frame waits for all three
      Object.keys(GEAR).forEach((n, i) => setTimeout(() => this.gear(n), 60 + i * 60));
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
  // play a recording; stays silent if it hasn't loaded yet
  play(n, o = {}) {
    const { gain = 0.8, delay = 0, vary = 0, rate = 1, from = this.lead[n] || 0 } = o;
    const c = this.a();
    if (!c) return;
    if (GEAR[n]) this.gear(n);
    const cut = n === "stomp" ? cutOf("stomp") : n === "jack" ? cutOf(gain < 0.5 ? "out" : "in") : null;
    if (cut) {
      const s = c.createBufferSource(), g = c.createGain();
      s.buffer = cuts; g.gain.value = gain; s.connect(g).connect(this.low); s.start(c.currentTime + 0.005 + delay, ...cut);
      return { s, g };
    }
    const b = this.rec[n];
    if (!b) {
      this.wait[n] = { t: performance.now(), o };
      return;
    }
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    if (vary || rate !== 1) s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); // rate under 1 is lower and slower
    g.gain.value = gain;
    const big = DUCK.by[n];
    if (big) this.settle();
    s.connect(g).connect(big ? this.out : this.low);
    s.start(c.currentTime + 0.005 + delay, from);
    if (big) this.duck(big, b.duration);
    if (n === "legendary") this.ring = { s, g };
    return { s, g };
  },
  // a legendary's last chord rings on for seconds: the next big moment, the next box or Sound off lets it go, over `secs`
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
  // a menu press: role is one of the names in js/gear.js's MENU
  uiAt: -1e4,
  uis: {},
  awake: false,
  // work out one menu sound and keep it: done for all of them soon after the page loads, before any press
  switch(role) {
    const c = this.decoder();
    if (this.uis[role] || !c) return this.uis[role];
    const d = MENU[role](),
      b = c.createBuffer(1, d.length, RATE);
    b.getChannelData(0).set(d);
    return (this.uis[role] = b);
  },
  ui(role) {
    const at = performance.now();
    if (at - this.uiAt < UI.ONCE) return;
    const c = this.a();
    if (!c) return;
    this.uiAt = at;
    const b = this.switch(role);
    const go = () => {
      if (performance.now() - at > UI.LATE) return;
      this.cut(this.uiNow);
      const s = c.createBufferSource(),
        g = c.createGain();
      const cut = cutOf(role);
      s.buffer = cut ? cuts : b;
      s.connect(g).connect(this.menu);
      cut ? s.start(0, ...cut) : s.start(0);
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
    this.play("stomp", { gain: 0.5, vary: 0.03 });
  },
  // a pedal plugged into a board, or pulled out of it
  jack(out) {
    this.play("jack", { gain: out ? 0.38 : 0.55, vary: 0.04 });
  },
  // a wrong answer: a palm on the low string
  wrong() {
    this.play("mute", { gain: 0.6, vary: 0.02 });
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
  thud() {
    this.play("shake", { gain: 0.75, vary: DRIFT });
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
  // a tapped tin: the lid pops free, swings over and knocks as it reaches the end of its swing
  lid() {
    this.pop();
    this.play("clank", { gain: 0.3, delay: 0.52, vary: DRIFT });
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
  // tail: the shelf dealing itself again behind a press, softer, and one at a time
  fan(tail) {
    if (!tail) return this.play("fan", { gain: 0.55, vary: DRIFT });
    this.cut(this.fanNow);
    this.fanNow = this.play("fan", { gain: 0.26, delay: 0.04, vary: DRIFT });
  },
  next() {
    this.play("next", { gain: 0.5, vary: 0.05 });
  },
  fuzz() {
    this.tier(4);
  },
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
// one at a time, so no frame waits for all eight
Object.keys(MENU).forEach((role, i) => setTimeout(() => SFX.switch(role), 300 + i * 40));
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
