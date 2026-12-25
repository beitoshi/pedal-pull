/* Pedal Pull: three sounds of the gear itself, made from scratch so they weigh nothing and belong to the game.
   Each function returns one sound as samples between -1 and 1 at the given rate, and js/sound.js plays them like the
   recordings. Nothing here is recorded or copied: they are sums of decaying tones, filtered noise and a plucked
   string (the Karplus-Strong method: a burst of noise going round a delay line that softens it on every pass). */
const TAU = Math.PI * 2;
// noise that is the same every time, so a sound never changes between visits
const noise = seed => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
const make = (sr, secs) => new Float32Array(Math.round(sr * secs));
/* a tone that starts at `at` seconds and dies away over `dec` seconds, sliding from f0 to f1 as it goes */
function tone(out, sr, at, f0, f1, dec, amp) {
  let ph = 0;
  for (let i = Math.round(at * sr), n = 0; i < out.length && n < sr * dec * 6; i++, n++) {
    const t = n / sr,
      env = Math.exp(-t / dec) * Math.min(1, t / 0.0006);
    ph += (TAU * (f1 + (f0 - f1) * Math.exp(-t / (dec * 0.5)))) / sr;
    out[i] += Math.sin(ph) * env * amp;
  }
}
/* a short scrape of noise with the lows taken out: hp and lp are the edges of what is left, in Hz */
function scrape(out, sr, at, dec, hp, lp, amp, seed) {
  const r = noise(seed),
    a = 1 - Math.exp((-TAU * lp) / sr),
    b = 1 - Math.exp((-TAU * hp) / sr);
  let lo = 0,
    lows = 0;
  for (let i = Math.round(at * sr), n = 0; i < out.length && n < sr * dec * 6; i++, n++) {
    lo += a * (r() - lo);
    lows += b * (lo - lows);
    out[i] += (lo - lows) * Math.exp(-n / sr / dec) * amp;
  }
}
/* a plucked string at f Hz: keep is how much each pass keeps (a palm on the strings keeps less), soft how dull */
function string(sr, secs, f, keep, soft, seed) {
  const out = make(sr, secs),
    r = noise(seed),
    size = sr / f,
    len = Math.floor(size - 0.5),
    line = new Float32Array(len);
  for (let i = 0, y = 0; i < len; i++) line[i] = y += (r() - y) * soft;
  let last = 0,
    k = 0;
  const frac = size - 0.5 - len;
  for (let i = 0; i < out.length; i++) {
    const x = line[k];
    out[i] = x;
    const mix = keep * (x * 0.5 + last * 0.5);
    line[k] = mix * (1 - frac) + last * keep * frac;
    last = x;
    k = (k + 1) % len;
  }
  return out;
}
// bring the loudest moment to `peak` and end in silence, so nothing clicks at the cut
function finish(out, sr, peak, tail = 0.02) {
  let max = 0,
    mean = 0;
  for (const x of out) mean += x / out.length;
  for (let i = 0; i < out.length; i++) max = Math.max(max, Math.abs((out[i] -= mean)));
  const n = Math.round(tail * sr);
  for (let i = 0; i < out.length; i++) out[i] *= (peak / (max || 1)) * Math.min(1, (out.length - 1 - i) / n);
  return out;
}

export const GEAR = {
  /* a 3PDT footswitch: the plunger goes down with a low knock, the contacts snap over, and the spring rings briefly */
  stomp(sr) {
    const o = make(sr, 0.17);
    tone(o, sr, 0, 190, 92, 0.018, 0.9);
    scrape(o, sr, 0, 0.0022, 900, 6500, 1.5, 11);
    scrape(o, sr, 0.026, 0.0028, 1500, 8500, 2.2, 23);
    tone(o, sr, 0.026, 520, 330, 0.011, 0.6);
    tone(o, sr, 0.027, 2380, 2350, 0.02, 0.13);
    tone(o, sr, 0.027, 3710, 3690, 0.014, 0.09);
    return finish(o, sr, 0.9);
  },
  /* a quarter-inch plug going home: the tip scrapes past the spring, clicks into place, and the amp gives a small pop */
  jack(sr) {
    const o = make(sr, 0.26);
    scrape(o, sr, 0, 0.012, 1800, 7000, 0.5, 31);
    scrape(o, sr, 0.044, 0.0026, 1200, 9000, 2.1, 47);
    tone(o, sr, 0.044, 1450, 1380, 0.007, 0.35);
    tone(o, sr, 0.046, 260, 88, 0.03, 0.9);
    tone(o, sr, 0.046, 610, 420, 0.012, 0.4); // what a phone's small speaker can still play of the pop
    return finish(o, sr, 0.85);
  },
  /* the low E with a palm resting on it: a wrong answer, said softly */
  mute(sr) {
    const o = string(sr, 0.34, 82.41, 0.9, 0.1, 61);
    tone(o, sr, 0, 98, 82.41, 0.05, 0.24);
    scrape(o, sr, 0, 0.004, 500, 2600, 0.35, 71);
    return finish(o, sr, 0.8, 0.06);
  }
};
