/* Pedal Pull: pure-math oscilloscope and frequency-response SVG renderer (viewBox 0 0 256 76).
   Computes paths directly on slider input — no animation loops or audio permissions needed. */
const W = 256,
  H = 76,
  PADX = 12,
  PADY = 10;
const n = v => (Number.isFinite(v) ? +v.toFixed(1) : 0);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const META = {
  "soft-clip": { label: "Waveform · Soft Clip", param: "DRIVE", mode: "time", note: "tanh soft knee" },
  "asym-clip": { label: "Waveform · Asym Clip", param: "DRIVE", mode: "time", note: "2:1 uneven peaks" },
  "hard-clip": { label: "Waveform · Hard Clip", param: "DISTORTION", mode: "time", note: "Sharp shunt clamp" },
  "blend-clip": { label: "Waveform · Clean Blend", param: "GAIN / MIX", mode: "time", note: "Dry + Ge clip" },
  rectifier: { label: "Waveform · Full-Wave Rect", param: "OCTAVE", mode: "time", note: "|x| doubles pitch" },
  "muff-scoop": { label: "Frequency · Tone Scoop", param: "TONE", mode: "freq", note: "40 Hz – 16 kHz" },
  "wah-bandpass": { label: "Frequency · Bandpass Peak", param: "SWEEP", mode: "freq", note: "380 Hz – 2.3 kHz" },
  "phaser-comb": { label: "Frequency · Notch Comb", param: "LFO SWEEP", mode: "freq", note: "All-pass notches" },
  "delay-taps": { label: "Time · Echo Decay", param: "FEEDBACK", mode: "taps", note: "Repeated taps" },
  "chorus-mod": { label: "Waveform · Modulated Copy", param: "DEPTH", mode: "time", note: "Dry vs. LFO drift" },
  none: { label: "Digital Block", param: "", mode: "none", note: "Closed DSP firmware" }
};
export const scopeMeta = model => META[model] || META.none;

function poly(pts) {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");
}

function timeXY(fn, samples = 96) {
  const cy = H / 2,
    amp = H / 2 - PADY,
    pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = PADX + t * (W - PADX * 2);
    const y = cy - clamp(fn(t), -1.12, 1.12) * amp;
    pts.push([x, y]);
  }
  return poly(pts);
}

function freqXY(fn, samples = 88) {
  const pts = [];
  const fMin = 40,
    fMax = 16000;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const f = fMin * Math.pow(fMax / fMin, t);
    const db = clamp(fn(f, t), -18, 18);
    const x = PADX + t * (W - PADX * 2);
    const y = H / 2 - (db / 18) * (H / 2 - PADY);
    pts.push([x, y]);
  }
  return poly(pts);
}

export function renderScopeSVG(model, uRaw = 0.5) {
  const u = clamp(Number.isFinite(+uRaw) ? +uRaw : 0.5, 0, 1);
  const meta = scopeMeta(model);
  if (meta.mode === "none") return "";

  const axes =
    meta.mode === "taps"
      ? `<line class="ccax" x1="${PADX}" y1="${H - PADY}" x2="${W - PADX}" y2="${H - PADY}"/>` +
        `<line class="ccax" x1="${PADX}" y1="${PADY}" x2="${PADX}" y2="${H - PADY}"/>`
      : `<line class="ccax" x1="${PADX}" y1="${H / 2}" x2="${W - PADX}" y2="${H / 2}"/>` +
        `<line class="ccax-sub" x1="${PADX}" y1="${PADY}" x2="${W - PADX}" y2="${PADY}"/>` +
        `<line class="ccax-sub" x1="${PADX}" y1="${H - PADY}" x2="${W - PADX}" y2="${H - PADY}"/>`;

  let refPath = "";
  let outPath = "";
  let extra = "";

  if (model === "soft-clip") {
    const g = 1 + 6.5 * u;
    refPath = timeXY(t => Math.sin(t * Math.PI * 4));
    outPath = timeXY(t => Math.tanh(g * Math.sin(t * Math.PI * 4)));
  } else if (model === "asym-clip") {
    const g = 1.2 + 6 * u;
    refPath = timeXY(t => Math.sin(t * Math.PI * 4));
    outPath = timeXY(t => {
      const s = Math.sin(t * Math.PI * 4);
      return s >= 0 ? Math.tanh(g * s) * 0.78 : Math.tanh(0.68 * g * s) * 1.05;
    });
  } else if (model === "hard-clip") {
    const g = 1.4 + 6.2 * u,
      k = 0.34 + 0.56 * (1 - u);
    refPath = timeXY(t => Math.sin(t * Math.PI * 4));
    outPath = timeXY(t => {
      const v = g * Math.sin(t * Math.PI * 4);
      return k * Math.tanh(v / k) * Math.min(1, 0.72 + u * 0.25);
    });
  } else if (model === "blend-clip") {
    refPath = timeXY(t => Math.sin(t * Math.PI * 4));
    outPath = timeXY(t => {
      const s = Math.sin(t * Math.PI * 4);
      return (1 - 0.78 * u) * s + (0.22 + 0.78 * u) * Math.tanh(4.2 * s);
    });
  } else if (model === "rectifier") {
    const gain = 0.65 + 0.35 * u;
    refPath = timeXY(t => 0.75 * Math.sin(t * Math.PI * 4));
    outPath = timeXY(t => (Math.abs(Math.sin(t * Math.PI * 4)) * 2 - 1) * gain);
  } else if (model === "chorus-mod") {
    refPath = timeXY(t => 0.78 * Math.sin(t * Math.PI * 6));
    outPath = timeXY(t => 0.78 * Math.sin(t * Math.PI * 6 + u * 1.45 * Math.sin(t * Math.PI * 2)));
  } else if (model === "muff-scoop") {
    const lowGain = (1 - u) * 1.05 + 0.15;
    const hiGain = u * 1.05 + 0.15;
    refPath = freqXY(() => 0);
    outPath = freqXY(f => {
      const lpf = 1 / Math.sqrt(1 + Math.pow(f / 420, 2));
      const hpf = 1 / Math.sqrt(1 + Math.pow(1750 / f, 2));
      const mag = lowGain * lpf + hiGain * hpf;
      return 20 * Math.log10(Math.max(0.15, mag)) + 3;
    });
    extra =
      `<text class="ccax-t" x="${PADX}" y="${H - 1}">40Hz</text>` +
      `<text class="ccax-t" x="${W / 2}" y="${H - 1}" text-anchor="middle">1kHz</text>` +
      `<text class="ccax-t" x="${W - PADX}" y="${H - 1}" text-anchor="end">16kHz</text>`;
  } else if (model === "wah-bandpass") {
    const f0 = 380 * Math.pow(6.2, u);
    const Q = 4.2;
    refPath = freqXY(() => -4);
    outPath = freqXY(f => {
      const r = f / f0 - f0 / f;
      const mag = 1 / Math.sqrt(1 + Q * Q * r * r);
      return -10 + mag * 23;
    });
    extra =
      `<text class="ccax-t" x="${PADX}" y="${H - 1}">40Hz</text>` +
      `<text class="ccax-t" x="${W / 2}" y="${H - 1}" text-anchor="middle">${n(f0)}Hz</text>` +
      `<text class="ccax-t" x="${W - PADX}" y="${H - 1}" text-anchor="end">16kHz</text>`;
  } else if (model === "phaser-comb") {
    const shift = u * 2.2;
    refPath = freqXY(() => 4);
    outPath = freqXY((f, t) => {
      const w = t * Math.PI * 5.2 + shift;
      const notch = Math.cos(w);
      return notch < 0 ? 4 + notch * 16 : 4 + notch * 3.5;
    });
    extra =
      `<text class="ccax-t" x="${PADX}" y="${H - 1}">40Hz</text>` +
      `<text class="ccax-t" x="${W / 2}" y="${H - 1}" text-anchor="middle">Notches</text>` +
      `<text class="ccax-t" x="${W - PADX}" y="${H - 1}" text-anchor="end">16kHz</text>`;
  } else if (model === "delay-taps") {
    const fb = 0.28 + 0.58 * u;
    const base = H - PADY;
    const maxH = H - PADY * 2 - 4;
    const bars = [];
    for (let k = 0; k < 7; k++) {
      const x = PADX + 12 + k * 34;
      const amp = Math.pow(fb, k);
      const y = base - amp * maxH;
      const op = clamp(0.28 + amp * 0.72, 0.25, 1);
      bars.push(
        `<line class="${k ? "cctrace" : "ccref-bar"}" x1="${n(x)}" y1="${n(base)}" x2="${n(x)}" y2="${n(y)}" style="opacity:${n(op)}"/>` +
          `<circle class="${k ? "ccdot-tr" : "ccdot-ref"}" cx="${n(x)}" cy="${n(y)}" r="${k ? 2.4 : 2.8}" style="opacity:${n(op)}"/>`
      );
    }
    extra =
      bars.join("") +
      `<text class="ccax-t" x="${PADX + 12}" y="${H - 1}" text-anchor="middle">Dry</text>` +
      `<text class="ccax-t" x="${W - PADX}" y="${H - 1}" text-anchor="end">Time →</text>`;
  }

  return (
    `<svg class="ccscope-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${meta.label}">` +
    axes +
    (refPath ? `<path class="ccref" d="${refPath}"/>` : "") +
    (outPath ? `<path class="cctrace" d="${outPath}"/>` : "") +
    extra +
    `</svg>`
  );
}
