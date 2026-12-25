/* Pedal Pull: sound and touch feedback.
   The boxes, cards, rarity reveals and the power chord are recordings, from Kenney's Casino Audio and Freesound
   (all CC0); see sfx/CREDITS.txt. The gear itself (footswitch, jack plug, muted string) is made in js/gear.js. */
import { S } from "./core.js";
import { GEAR } from "./gear.js";

export const SFX = {
  ctx: null,
  out: null,
  rec: {},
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
      Object.keys(this.raw).forEach(n => this.decode(n));
      // the gear sounds are worked out once, a moment after the first tap, one at a time so no frame waits for all three
      Object.keys(GEAR).forEach((n, i) => setTimeout(() => this.gear(n), 60 + i * 60));
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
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
    const { gain = 0.8, delay = 0, vary = 0 } = o;
    const c = this.a();
    if (!c) return;
    if (GEAR[n]) this.gear(n);
    const b = this.rec[n];
    if (!b) {
      this.wait[n] = { t: performance.now(), o };
      return;
    }
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    if (vary) s.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
    g.gain.value = gain;
    s.connect(g).connect(this.out);
    s.start(c.currentTime + 0.005 + delay);
  },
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
    this.play("shake", { gain: 0.75 });
  },
  pop() {
    this.play("pop", { gain: 0.7, vary: 0.03 });
  },
  clank(g = 1) {
    this.play("clank", { gain: 0.65 * g, vary: 0.03 });
  },
  // a tapped tin: the lid pops free, swings over and settles open
  lid() {
    this.pop();
    this.play("clank", { gain: 0.3, delay: 0.7 });
  },
  shimmer() {
    this.play("takeout", { gain: 0.5 });
  },
  flip() {
    this.play("flip", { gain: 0.85, vary: 0.04 });
  },
  deal() {
    this.play("deal", { gain: 0.75 });
  },
  fan() {
    this.play("fan", { gain: 0.55 });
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
