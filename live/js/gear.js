/* Pedal Pull: the sounds of the gear itself. The menus, the footswitch and the cable are recordings of real gear made for
   the game (MENU says where each one is in sfx/menu.wav), and the muted string is worked out here (GEAR): a plucked string
   by the Karplus-Strong method, a burst of noise going round a delay line that softens it on every pass, with a little
   tone and scrape on top. js/sound.js plays them all. */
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
  /* the low E with a palm resting on it: a wrong answer, said softly */
  mute(sr) {
    const o = string(sr, 0.34, 82.41, 0.9, 0.1, 61);
    tone(o, sr, 0, 98, 82.41, 0.05, 0.24);
    scrape(o, sr, 0, 0.004, 500, 2600, 0.35, 71);
    return finish(o, sr, 0.8, 0.06);
  }
};

/* One role for each kind of press, and each a part of the gear. SFX.ui(role) in js/sound.js plays the eight for the menus.
   Each take is where it starts in sfx/menu.wav and how long it is, in samples; a sound with several goes round them, so a
   quick row of presses never repeats itself. The file and this table belong together: after changing them, raise the
   number at the end of the file's link in index.html, so that no phone puts an old file with a new table. */
export const MENU_RATE = 44100;
export const MENU = {
  /* a guitar's pickup selector flicked across: the tabs, and Cards / Family trees / Picks */
  tab: [
    [441, 3748],
    [4630, 3528]
  ],
  /* a fingertip on a guitar's body: any button that does something or goes somewhere */
  press: [
    [8599, 3528],
    [12568, 3528]
  ],
  /* one click of a rotary switch, slowed down so that it has some body: choosing one of a row, a list or a hand */
  detent: [
    [16537, 1499],
    [18477, 1499],
    [20417, 1499],
    [22357, 1499]
  ],
  /* the latch of a pedal case let go: sheets, pages and rules opening */
  open: [[24297, 4851]],
  /* the same latch caught again */
  close: [[29589, 4851]],
  /* a pickup selector thrown up, standing in for an amp's switch: settings, pins and saves switched on */
  on: [[34881, 3307]],
  /* another flick of it, lower: the same things switched off */
  off: [[38629, 3307]],
  /* two quick taps: it can't be done just now */
  no: [[42377, 11025]],
  /* a pedal's footswitch pressed */
  stomp: [[53843, 6174]],
  /* a cable's plug going in, and coming out */
  plug: [[60458, 11907]],
  unplug: [[72806, 6615]],
  /* a pedal made from parts: the pickup selector twice, seven clicks of the rotary switch, and the footswitch */
  make: [[79862, 39690]],
  /* and turned to foil: a knock on the guitar, the plug going in, nine quick clicks, and the case's latch. js/make.js moves to
     both, so its times change with them */
  foil: [[119993, 33471]],
  /* parts or boxes claimed: the case's latch, five quick clicks of the rotary switch, a tap on the guitar and the footswitch */
  claim: [[153905, 26680]],
  /* a right answer: four quick clicks of the rotary switch, each higher than the last, and a high tap on the guitar */
  right: [[181026, 13230]],
  /* a wrong one: two dull taps, the second lower */
  wrong: [[194697, 12348]],
  /* the shelf in Collection dealing itself again: nine soft clicks of the rotary switch */
  shelf: [[207486, 15655]]
};
