/* Pedal Pull: the sounds of the gear itself, made from scratch so they weigh nothing and belong to the game: three for
   the pedals (GEAR) and eight for the menus (MENU). Each function returns one sound as samples between -1 and 1, and
   js/sound.js plays them like the recordings. Nothing here is recorded or copied: they are sums of decaying tones, filtered noise and a plucked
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

/* The menu sounds are always worked out at this rate, because the noise in them would sound different at another;
   the browser fits them to the phone. */
export const RATE = 44100;
/* The last step for a menu sound. A switch's first instant is a spike far above the rest, so it is turned up to its
   place beside the others (gain) and rounded off above half of `top`; then everything over 12 kHz is taken out. */
function press(out, gain, top = 0.51) {
  finish(out, RATE, 0.9);
  const half = top / 2,
    n = out.length,
    side = 32,
    fir = [];
  for (let i = 0; i < n; i++) {
    const x = out[i] * gain,
      over = Math.abs(x) - half;
    out[i] = over > 0 ? Math.sign(x) * (half + half * Math.tanh(over / half)) : x;
  }
  for (let k = -side; k <= side; k++) {
    const w = (TAU * 12000) / RATE;
    fir.push((k ? Math.sin(w * k) / (Math.PI * k) : w / Math.PI) * (0.5 + 0.5 * Math.cos((Math.PI * k) / (side + 1))));
  }
  const res = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let y = 0;
    for (let k = Math.max(-side, i - n + 1); k <= side && k <= i; k++) y += out[i - k] * fir[k + side];
    res[i] = y * Math.min(1, (n - 1 - i) / (RATE * 0.001));
  }
  return res;
}
const part = (secs, build) => {
  const o = make(RATE, secs);
  build(
    (at, f0, f1, dec, amp) => tone(o, RATE, at, f0, f1, dec, amp),
    (at, dec, hp, lp, amp, seed) => scrape(o, RATE, at, dec, hp, lp, amp, seed)
  );
  return o;
};

/* One role for each kind of press, and each a part of the gear. SFX.ui(role) in js/sound.js plays them. */
export const MENU = {
  /* a guitar's pickup selector, sliding and then landing: the tabs, and Cards / Family trees / Picks */
  tab: () =>
    press(
      part(0.12, (tone, scrape) => {
        scrape(0, 0.007, 900, 3200, 0.45, 17);
        tone(0.034, 540, 360, 0.013, 0.85);
        tone(0.034, 1240, 1100, 0.007, 0.4);
        scrape(0.034, 0.002, 1000, 4500, 1.7, 19);
      }),
      0.707
    ),
  /* a tape machine's button: any button that does something or goes somewhere */
  press: () =>
    press(
      part(0.07, (tone, scrape) => {
        tone(0, 620, 430, 0.01, 0.8);
        tone(0, 1150, 980, 0.006, 0.45);
        scrape(0, 0.0016, 900, 4200, 1.6, 13);
      }),
      0.674
    ),
  /* one click of a rotary selector: choosing one of a row, a list or a hand */
  detent: () =>
    press(
      part(0.035, (tone, scrape) => {
        tone(0, 1500, 1250, 0.004, 0.6);
        tone(0, 640, 560, 0.005, 0.35);
        scrape(0, 0.001, 1200, 5000, 1, 41);
      }),
      0.56,
      0.53
    ),
  /* a case's latch let go: sheets, pages and rules opening */
  open: () =>
    press(
      part(0.15, (tone, scrape) => {
        tone(0, 760, 640, 0.007, 0.5);
        scrape(0, 0.002, 1200, 5000, 1.6, 23);
        tone(0.042, 980, 900, 0.014, 0.5);
        tone(0.042, 2150, 2130, 0.012, 0.14);
        scrape(0.042, 0.0022, 1200, 5000, 1.3, 29);
      }),
      0.557,
      0.54
    ),
  /* the case shut: the lid comes down and the latch catches */
  close: () =>
    press(
      part(0.16, (tone, scrape) => {
        scrape(0, 0.006, 500, 1800, 0.5, 31);
        tone(0.004, 330, 210, 0.02, 0.8);
        tone(0.004, 640, 520, 0.01, 0.4);
        tone(0.05, 820, 740, 0.007, 0.45);
        scrape(0.05, 0.0018, 1000, 4500, 1.2, 37);
      }),
      0.775
    ),
  /* an amp's toggle thrown up, the higher snap last: settings, pins and saves switched on */
  on: () =>
    press(
      part(0.08, (tone, scrape) => {
        scrape(0, 0.0014, 1200, 5000, 0.8, 43);
        tone(0.016, 1050, 900, 0.008, 0.7);
        tone(0.016, 560, 480, 0.01, 0.5);
        scrape(0.016, 0.0018, 1200, 5500, 1.6, 47);
      }),
      0.698
    ),
  /* the same toggle thrown down */
  off: () =>
    press(
      part(0.08, (tone, scrape) => {
        scrape(0, 0.0018, 1000, 4500, 1.4, 47);
        tone(0, 760, 640, 0.008, 0.7);
        tone(0, 430, 340, 0.011, 0.6);
        scrape(0.016, 0.0012, 900, 3500, 0.6, 43);
      }),
      0.756
    ),
  /* two dull knocks: it can't be done just now */
  no: () =>
    press(
      part(0.13, (tone, scrape) => {
        for (const [at, amp] of [
          [0, 1],
          [0.07, 0.7]
        ]) {
          tone(at, 400, 270, 0.014, 0.8 * amp);
          scrape(at, 0.004, 300, 1200, 0.8 * amp, 53);
        }
      }),
      1.481
    )
};
