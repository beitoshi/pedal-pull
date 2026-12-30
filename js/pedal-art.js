/* Pedal Pull: drawing the pedals and their cards.
   Each pedal is drawn as SVG from its shape, colour and knobs in data.js (p.a). Nothing here changes the save. */
import { esc, P, S, shortName, TIERS } from "./core.js";
import { DRIVES } from "./draw-drives.js";
import { ECHOES } from "./draw-echoes.js";
import { FUZZES } from "./draw-fuzzes.js";
import { sheet } from "./draw-kit.js";
import { WAVES } from "./draw-waves.js";

/* ---------- art: each pedal drawn from its shape, colour and knobs ---------- */
let uid = 0;
// typefaces for the card faces, all loaded by the page: knob names in the app's sans, heavy logos in Archivo,
// and a serif, an engraved capital and a script for the vintage and boutique logos (each with a system fallback).
const F_LAB = "'Plus Jakarta Sans', Arial, sans-serif",
  F_HEAVY = "Archivo, 'Arial Black', Arial, sans-serif",
  F_SERIF = "'DM Serif Display', Georgia, serif",
  F_CAPS = "Cinzel, Georgia, serif",
  F_SCRIPT = "Pacifico, 'Brush Script MT', cursive",
  F_MONO = "'JetBrains Mono', 'Courier New', monospace";
/* rough printed width of a word, so names and knob labels can be fitted to the pedal they sit on.
   Widths are per character, in ems, a little generous for the bold sans so a fit never runs short. */
function textW(t, sz, kind, ls) {
  const k = kind === "serif" ? 0.6 : kind === "script" ? 0.46 : kind === "light" ? 0.58 : 1;
  let w = 0;
  for (const ch of String(t)) {
    const u = ch.toUpperCase() === ch && ch.toLowerCase() !== ch;
    w +=
      (/[ ]/.test(ch)
        ? 0.3
        : /[.,:'’!|iIl1]/.test(ch)
          ? 0.32
          : /[MWmw]/.test(ch)
            ? 0.92
            : /[0-9]/.test(ch)
              ? 0.64
              : u
                ? 0.72
                : 0.6) * (kind === "sans" || kind === "light" ? (kind === "light" ? 0.86 : 1) : 1);
  }
  return (
    w * sz * (kind === "sans" || kind === "light" ? 1 : (k / 0.6) * 0.9) +
    (ls || 0) * Math.max(0, [...String(t)].length - 1)
  );
}
/* the left and right edge of each pedal's printed face at height y, in the 200-wide drawing */
function faceEdge(a) {
  const lerp = (y, y0, x0, y1, x1) => x0 + (x1 - x0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  switch (a.s) {
    case "ts":
    case "boss":
      return () => [55, 145];
    case "mini":
      return () => [68, 132];
    case "muff":
      return a.small ? () => [50, 150] : () => [38, 162];
    case "wide":
    case "tape":
      return () => [20, 180];
    case "dmm":
      return () => [22, 178];
    case "mmo":
      return () => [24, 176];
    case "dmmtt":
      return () => [25, 175];
    case "re20":
      return () => [22, 178];
    case "bossc":
      return () => [58, 142];
    case "kit":
      return () => [(a.b || [58])[0] + 3, (a.b || [58])[0] + (a.b || [0, 0, 84])[2] - 3];
    case "tsbox":
      return a.v === "od808" ? () => [56, 144] : y => (y < 90 ? [58, 142] : [55, 145]);
    case "ts10":
      return () => [54, 146];
    case "ts5":
      return () => [40, 160];
    case "ts7":
      return () => [56, 144];
    case "tsmini":
      return () => [70, 130];
    case "dm1":
    case "re201":
    case "echorec":
    case "copicat":
    case "ep2":
    case "ep3":
      return () => [24, 176];
    case "cc":
      return () => [61, 139];
    case "klon":
      return () => [46, 154];
    case "kl":
      return (
        {
          centaur: () => [28, 172],
          ktr: () => [30, 170],
          zen: () => [28, 172],
          sf: () => [63, 137],
          archer: () => [60, 140],
          ct: () => [58, 142],
          bm: () => [56, 144]
        }[a.v] || (() => [69, 131])
      );
    case "nano":
      return () => [63, 137];
    case "wedge":
      return () => [38, 162];
    case "rvbox":
      return a.v === "grampian" ? () => [14, 186] : a.v === "premier" ? () => [16, 184] : () => [20, 180];
    case "rvx":
      return (
        {
          fx45: () => [52, 148],
          spking: () => [26, 174],
          hg: () => [48, 152],
          bluesky: () => [30, 170],
          bigsky: () => [14, 186],
          rv500: () => [16, 184]
        }[a.v] || (() => [20, 180])
      );
    case "plastic":
      return () => [52, 148];
    case "rat":
      return ["bud", "fringe", "metal", "filter"].includes(a.v)
        ? () => [36, 164]
        : a.v === "jug" || a.v === "deuce"
          ? () => [20, 180]
          : a.v === "lil"
            ? () => [62, 138]
            : () => [56, 144];
    case "bm":
      return (
        {
          mf: () => [46, 150],
          ram: () => [36, 164],
          dlx: () => [20, 180],
          fm3: () => [24, 176],
          little: () => [54, 146],
          bass: () => [54, 146],
          hoof: () => [56, 144],
          musket: () => [56, 144],
          vd1: () => [44, 156]
        }[a.v] ||
        (["triri", "ramri", "oari", "grri", "nano", "bm2", "supa"].includes(a.v) ? () => [63, 137] : () => [40, 160])
      );
    case "ff":
      if (a.v === "m173") return () => [54, 146];
      if (a.v === "sun") return () => [62, 138];
      if (a.v === "f69") return () => [60, 140];
      {
        const r = /^ffm/.test(a.v) ? 56 : 72;
        return y => {
          const h = Math.sqrt(Math.max(0, r * r - (y - 102) ** 2));
          return [100 - h, 100 + h];
        };
      }
    case "round": {
      const r = a.small ? 56 : 72;
      return y => {
        const h = Math.sqrt(Math.max(0, r * r - (y - 102) ** 2));
        return [100 - h, 100 + h];
      };
    }
    case "coffin":
      return y =>
        y < 77
          ? [lerp(y, 25, 67, 74, 44), lerp(y, 25, 133, 74, 156)]
          : [lerp(y, 80, 43, 172, 52), lerp(y, 80, 157, 172, 150)];
    case "wah": {
      const k = a.small ? 0.78 : 1,
        X = v => 100 + (v - 100) * k,
        Yi = v => 176 - (176 - v) * k;
      // above the heel plate: the dark treadle; on the plate: the chrome
      return y =>
        y >= Yi(144)
          ? [X(a.flat ? 52 : 56), X(a.flat ? 148 : 144)]
          : a.flat
            ? [X(58), X(142)]
            : [X(lerp(176 - (176 - y) / k, 32, 71, 140, 63)), X(lerp(176 - (176 - y) / k, 32, 129, 140, 137))];
    }
    default:
      return () => [58, 142];
  }
}
/* slab capitals drawn as shapes, 10 high: [width, outline]. A drawing whose name is all it has to go by looks the same
   with them everywhere, the share picture included, where web lettering can't load. */
const SLAB = {
  W: [
    17.2,
    "M0 0H5.4V1.8H4.5L5.7 6.2 7.2 0H10L11.5 6.2 12.7 1.8H11.8V0H17.2V1.8H16.1L13.5 10H10.3L8.6 4.4 6.9 10H3.7L1.1 1.8H0Z"
  ],
  A: [13, "M0 8.2H1.1L4.3 0H8.7L11.9 8.2H13V10H7.6V8.2H8.5L8.1 7H4.9L4.5 8.2H5.4V10H0ZM6.5 2.4 5.5 5.3H7.5Z"],
  H: [12, "M0 0H5V1.8H4V4.1H8V1.8H7V0H12V1.8H11V8.2H12V10H7V8.2H8V5.9H4V8.2H5V10H0V8.2H1V1.8H0Z"],
  P: [10, "M0 0H6.6A3.4 3.4 0 0 1 6.6 6.8H4.9V8.2H6.1V10H0V8.2H1.2V1.8H0ZM4.9 1.9V4.9H6.2A1.5 1.5 0 0 0 6.2 1.9Z"],
  E: [9.7, "M0 0H9.6V3.4H7.6V1.9H4.6V4H7V5.9H4.6V8.1H7.7V6.5H9.7V10H0V8.2H1.2V1.8H0Z"],
  D: [11, "M0 0H6A5 5 0 0 1 6 10H0V8.2H1.2V1.8H0ZM4.7 1.9V8.1H5.9A3.1 3.1 0 0 0 5.9 1.9Z"],
  L: [9.2, "M0 0H5.8V1.8H4.7V8.1H7.2V5.9H9.2V10H0V8.2H1.2V1.8H0Z"],
  "-": [4.5, "M0 4.2H4.5V6.2H0Z"]
};
// a word in them: its middle, the line it stands on, how tall
const slabWord = (word, cx, y, h, col) => {
  const gap = 1.2,
    n = v => +v.toFixed(2);
  let x = 0;
  const d = [...word].map(ch => {
    const at = x;
    x += SLAB[ch][0] + gap;
    return `<path transform="translate(${n(at)})" d="${SLAB[ch][1]}"/>`;
  });
  const k = h / 10;
  return `<g fill="${col}" fill-rule="evenodd" transform="translate(${n(cx - ((x - gap) * k) / 2)} ${n(y - h)}) scale(${n(k)})">${d.join("")}</g>`;
};
/* a trumpet as an old line engraving, in the ink of the tile it is printed on: 34 long, lying level around 0 0, then
   tipped up. The ink under each tube is wide and the light on it thin, so on a small card it stays one dark shape. */
const TRUMPET = (() => {
  const ink = "#4d3d20",
    pipe = "M-15.4-1.6H9M5.4-1.6A2.7 2.7 0 0 1 5.4 3.8H-6.2A2.7 2.7 0 0 1-6.2-1.6",
    line = (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`,
    valves = [-3, 0, 3]
      .map(
        x =>
          `<rect x="${x - 1.15}" y="-3.4" width="2.3" height="8.8" rx=".5" fill="${ink}"/>` +
          `<rect x="${x - 0.35}" y="-6" width=".7" height="3" fill="${ink}"/>` +
          `<rect x="${x - 1}" y="-6.7" width="2" height="1" rx=".5" fill="${ink}"/>` +
          line(`M${x - 0.35}-2.4V4.4`, "#efe3c2", 0.4)
      )
      .join("");
  return (
    `<g transform="translate(99.8 97.6) rotate(-54) scale(1.16)">` +
    line(pipe, ink, 2) +
    line(pipe, "#efe3c2", 0.55) +
    `<path d="M-17-3.1C-16.2-2.2-15.4-2.3-14-2.3V-.9C-15.4-.9-16.2-1-17-.1Z" fill="${ink}"/>` +
    `<path d="M6.5-2.6C11-2.8 14-4 16.6-7.2C17.4-3.4 17.4.2 16.6 4C14 .8 11-.4 6.5-.6Z" fill="${ink}"/>` +
    line("M9-1.9C12-2.1 14-3 15.6-4.7M9.6-1.2C12-1.1 14.2-.6 15.7 1.1M12.4-1.6H16", "#efe3c2", 0.45) +
    valves +
    `</g>`
  );
})();
const DRAW = { ...DRIVES, ...FUZZES, ...ECHOES, ...WAVES };
export function art(p, dim, worn) {
  const a = p.a,
    id = "g" + ++uid;
  if (DRAW[p.id]) {
    const k = sheet(id, !!dim);
    DRAW[p.id](k);
    return framed(id, k, dim, worn && !dim ? roadWorn(p, id, k.body) : "");
  }
  const c = dim ? "rgba(128,128,140,.22)" : a.c,
    kc = dim ? "rgba(128,128,140,.32)" : a.kc || "#161616",
    metal = dim ? "rgba(128,128,140,.32)" : "#c9ccd1";
  const kp = [];
  const knob = (x, y, r) =>
    (kp.push([x, y, r]), "") +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/>` +
    (dim
      ? ""
      : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}` +
        `" fill="#fff" opacity=".18"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * 0.75}" ` +
        `stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`);
  const sw = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${metal}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}` +
    `" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}"/>`;
  const led = (x, y) =>
    dim
      ? ""
      : `<circle class="ledg" cx="${x}" cy="${y}" r="7" fill="#ff3b3b" opacity=".25"/><circle class="led" cx="${x}` +
        `" cy="${y}" r="3.5" fill="#ff3b3b"/>`;
  let body = "",
    parts = "",
    under = "", // drawn behind the case
    extra = "";
  const row = (n, y, x0, x1, r) => {
    let s = "";
    for (let i = 0; i < n; i++) s += knob(n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1), y, r);
    return s;
  };
  switch (a.s) {
    case "ts":
      body = `<rect x="55" y="22" width="90" height="150" rx="10"/>`;
      parts =
        `<rect x="63" y="96" width="74" height="68" rx="6" fill="#000" opacity=".22"/>` +
        (a.k === 3 ? knob(76, 48, 11) + knob(124, 48, 11) + knob(100, 66, 7) : row(a.k, 52, 72, 128, a.k > 4 ? 6 : 8)) +
        led(100, 86);
      break;
    case "boss":
      body = `<path d="M55 24 H145 V172 H55 Z"/>`;
      parts = `<path d="M58 98 H142 V168 H58 Z" fill="#111" opacity=".55"/>` + row(a.k, 50, 72, 128, 9) + led(100, 80);
      break;
    case "mini":
      body = `<rect x="68" y="40" width="64" height="122" rx="8"/>`;
      parts =
        (a.k === 3 ? knob(85, 62, 8) + knob(115, 62, 8) + knob(100, 84, 6) : row(a.k, 66, 85, 115, 8)) +
        led(100, 104) +
        sw(100, 136, 10);
      break;
    case "muff": {
      // the real Big Muff box is a little taller than wide; small = the newer, smaller reissue box
      const sm = a.small,
        x = sm ? 50 : 38,
        w = sm ? 100 : 124,
        y = sm ? 40 : 24,
        h = sm ? 124 : 150,
        r = sm ? 9 : 11;
      body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
      parts =
        (a.lay === "tri"
          ? knob(sm ? 78 : 70, sm ? 64 : 56, r) + knob(sm ? 122 : 130, sm ? 64 : 56, r) + knob(100, sm ? 88 : 86, r)
          : row(a.k, sm ? 66 : 58, x + (sm ? 20 : 30), x + w - (sm ? 20 : 30), a.k > 3 ? 8 : r)) +
        sw(100, sm ? 146 : 146, sm ? 9 : 11) +
        led(x + w - 17, sm ? 146 : 146);
      break;
    }
    case "wide": {
      // a long, low box: big delays and the Deluxe Big Muff; fs = how many footswitches
      body = `<rect x="20" y="50" width="160" height="114" rx="8"/>`;
      parts =
        row(a.k, 78, 42, 158, a.k > 6 ? 6.5 : a.k > 4 ? 8 : 10) +
        (a.pad
          ? `<rect x="40" y="114" width="120" height="40" rx="5" fill="${dim ? "rgba(128,128,140,.3)" : "#1e1e1f"}` +
            `"/>` +
            (dim
              ? ""
              : [122, 130, 138, 146]
                  .map(y => `<line x1="46" y1="${y}" x2="154" y2="${y}" stroke="#3a3a3d" stroke-width="1.2"/>`)
                  .join("")) +
            led(166, 66)
          : a.fs === 3
            ? sw(52, 140, 9.5) + sw(100, 140, 9.5) + sw(148, 140, 9.5) + led(166, 112)
            : a.fs === 2
              ? sw(64, 140, 10) + sw(136, 140, 10) + led(100, 140)
              : sw(100, 140, 11) + led(150, 140));
      break;
    }
    case "dmm": {
      // the five-knob Deluxe Memory Man, drawn from the user's photo of a real one: brushed steel box,
      // black diagonal panel lower left with the outlined name, red knob scales and labels, jacks and slide
      // switches on top.
      // Maker's name and "made in" line left off on purpose (project rule).
      const red = "#e2231a",
        lt = "#e9e9e6";
      body = `<rect x="22" y="40" width="156" height="123" rx="5"/>`;
      const jack = x =>
        `<rect x="${x - 5}" y="34" width="10" height="7" rx="1.5" fill="${metal}"/>` +
        (dim ? "" : `<rect x="${x - 3}" y="35.5" width="6" height="3.5" rx="1" fill="#4a4d52"/>`);
      const slide = x =>
        `<rect x="${x - 4}" y="36" width="8" height="5" rx="1" fill="${metal}"/><rect x="${x - 1.8}` +
        `" y="31.5" width="3.6" height="8" rx=".8" fill="${dim ? "rgba(128,128,140,.45)" : "#1a1a1a"}` +
        `"/>`;
      const hw = jack(78) + jack(104) + jack(130) + slide(50) + slide(157);
      // a red scale round each knob, open at the bottom, with tick marks
      const scale = (x, y, R) => {
        if (dim) return "";
        const pt = (d, r) =>
          [x + r * Math.cos((d * Math.PI) / 180), y + r * Math.sin((d * Math.PI) / 180)].map(v => v.toFixed(1));
        const [sx, sy] = pt(135, R),
          [ex, ey] = pt(45, R);
        let t = `<path d="M${sx} ${sy} A${R} ${R} 0 1 1 ${ex} ${ey}" fill="none" stroke="${red}" stroke-width=".7"/>`;
        for (let i = 0; i <= 10; i++) {
          const d = 135 + i * 27,
            [a1, b1] = pt(d, R),
            [a2, b2] = pt(d, R + (i % 5 ? 1.6 : 2.6));
          t += `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="${red}" stroke-width=".6"/>`;
        }
        return t;
      };
      const K = [
        [119, 70],
        [157, 70],
        [158, 104],
        [158, 140],
        [120, 140]
      ];
      if (!dim)
        extra =
          `<pattern id="${id}b" width="37" height="3.4" patternUnits="userSpaceOnUse">` +
          `<rect y=".5" width="37" height=".45" fill="#fff" opacity=".13"/>` +
          `<rect x="8" y="2.2" width="22" height=".4" fill="#000" opacity=".06"/></pattern>`;
      const L = (x, y, t, sz, col, more) =>
        `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
        `" ` +
        (/font-weight/.test(more || "") ? "" : 'font-weight="700"') +
        ` fill="${col}" ${more || ""}>${t}</text>`;
      parts =
        hw +
        (dim
          ? ""
          : `<rect x="22" y="40" width="156" height="123" rx="5" fill="url(#${id}b)"/>` +
            [
              [40, 43.5],
              [60, 43.5],
              [146, 43.5],
              [168, 43.5]
            ]
              .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#8e9196"/>`)
              .join("") +
            `<path d="M28 56 Q28 51 32.5 53.6 L138 134 V154 Q138 158 134 158 H32 Q28 158 28 154 Z" fill="#141414"/>`) +
        K.map(([x, y]) => scale(x, y, 12.5)).join("") +
        K.map(([x, y]) => knob(x, y, 9.5)).join("") +
        sw(48, 140, 7) +
        led(50, 56) +
        led(119, 93.5);
      if (!dim)
        parts +=
          // top row labels
          L(51, 50.5, "Power", 3.6, red) +
          L(78, 50.5, "Echo Out", 3.6, red) +
          L(104, 50.5, "Direct Out", 3.6, red) +
          L(130, 50.5, "Input", 3.6, red) +
          L(157, 50.5, "Chorus Vibrato", 3.6, red) +
          // knob labels
          L(119, 86.5, "Level", 3.8, red) +
          L(157, 87, "Blend", 3.8, red) +
          L(158, 121, "Feedback", 3.8, red) +
          L(158, 157.5, "Delay", 3.8, red) +
          L(120, 157.5, "Chorus-Vibrato", 3.6, lt) +
          L(119, 102, "OverLoad", 3.6, red) +
          // the printed name: red DELUXE, outlined MEMORY MAN, the diagonal Echo/Chorus/Vibrato along the panel's
          // edge
          L(80.5, 84, "Echo/Chorus/Vibrato", 5.4, red, 'transform="rotate(37 80.5 84)"') +
          `<text x="30.5" y="102.5" font-family="'Arial Black', Arial, Helvetica, sans-serif" font-size="13" font-weight="900" fill="${red}` +
          `" stroke="#f0d8d4" stroke-width=".35" textLength="42" lengthAdjust="spacingAndGlyphs">DELUXE</text>` +
          `<text x="30.5" y="126.5" font-family="Arial, Helvetica, sans-serif" font-size="17.5" ` +
          `font-weight="700" fill="none" stroke="#d4d6d9" stroke-width=".85" textLength="72" ` +
          `lengthAdjust="spacingAndGlyphs">MEMORY</text>` +
          `<text x="61" y="140.5" font-family="Arial, Helvetica, sans-serif" font-size="17.5" ` +
          `font-weight="700" fill="none" stroke="#d4d6d9" stroke-width=".85" textLength="42" lengthAdjust="spacingAndGlyphs">MAN</text>`;
      break;
    }
    case "mmo": {
      // the first Memory Man (1976), drawn from a photo of a real one: plain grey box, a thin black frame round
      // the name on the left and another round the three stacked knobs on the right, jacks and the boost switch on
      // top.
      // Maker's name and "made in" line left off on purpose (project rule).
      const ink = "#151515";
      body = `<rect x="24" y="46" width="152" height="120" rx="5"/>`;
      const jack = x =>
        `<rect x="${x - 5}" y="40" width="10" height="7" rx="1.5" fill="${metal}"/>` +
        (dim ? "" : `<rect x="${x - 3}" y="41.5" width="6" height="3.5" rx="1" fill="#4a4d52"/>`);
      parts =
        jack(60) +
        jack(86) +
        jack(118) +
        `<rect x="148" y="41" width="9" height="6" rx="1" fill="${metal}"/><rect x="150.5" y="35" width="4" height="9" rx="1" fill="${dim ? "rgba(128,128,140,.45)" : "#1a1a1a"}` +
        `"/>` +
        (dim
          ? ""
          : `<circle cx="136" cy="45" r="1.6" fill="#9a9ea3"/>` +
            `<rect x="30" y="62" width="106" height="98" rx="5" fill="none" stroke="${ink}` +
            `" stroke-width=".9"/><rect x="141" y="62" width="30" height="98" rx="5" fill="none" stroke="${ink}` +
            `" stroke-width=".9"/>`) +
        knob(156, 77, 9) +
        knob(156, 106, 9) +
        knob(156, 135, 9) +
        sw(46, 147, 6.5);
      if (!dim) {
        const L = (x, y, t, sz) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${ink}">${t}</text>`;
        parts +=
          L(60, 54, "ECHO", 3.8) +
          L(86, 54, "DIRECT", 3.8) +
          L(118, 54, "INPUT", 3.8) +
          L(150, 54, "BOOST ▸▸", 3.8) +
          `<path d="M56 55.5 V58 H64.5 M81.5 58 H90 V55.5" fill="none" stroke="${ink}" stroke-width=".55"/>` +
          L(73, 59.3, "OUTPUT", 3.3) +
          L(156, 92, "BLEND", 3.9) +
          L(156, 121, "FEEDBACK", 3.9) +
          L(156, 150.5, "DELAY", 3.9) +
          `<text x="37" y="90" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="${ink}` +
          `" textLength="88" lengthAdjust="spacingAndGlyphs">MEMORY</text>` +
          `<text x="37" y="113" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="${ink}` +
          `" textLength="43" lengthAdjust="spacingAndGlyphs">MAN</text>` +
          `<text x="37.5" y="127" font-family="'Arial Narrow', Arial, sans-serif" font-size="5.6" font-weight="700" fill="${ink}` +
          `" textLength="87" lengthAdjust="spacingAndGlyphs">SOLID STATE ECHO/ANALOG DELAY LINE</text>`;
      }
      break;
    }
    case "dmmtt": {
      // the Deluxe Memory Man 1100-TT, drawn from the maker's product photo: pale rim, blue face with a red and
      // navy line round it and a darker diagonal on the left, six knobs along the top, tap-divide and expression
      // buttons,
      // the outlined name with a red model tag, two footswitches and jacks on both sides. Maker's name left off on
      // purpose.
      const red = "#d6262b",
        navy = "#1c2c6e",
        wh = "#f4f6fa",
        amb = "#ffb21e";
      body = `<rect x="20" y="40" width="160" height="132" rx="6"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4}" width="6" height="8" rx="1" fill="${metal}"/>`;
      parts =
        sj(14, 74) +
        sj(14, 102) +
        sj(14, 130) +
        sj(180, 74) +
        sj(180, 102) +
        sj(180, 130) +
        `<rect x="95" y="35" width="10" height="6" rx="1.5" fill="${metal}"/>`;
      if (!dim) {
        extra = `<clipPath id="${id}f"><rect x="25" y="45" width="150" height="122" rx="3"/></clipPath>`;
        let traces = "";
        [
          [112, 108, 150, 108, 150, 96, 172, 96],
          [118, 150, 140, 150, 140, 122, 160, 122],
          [128, 160, 165, 160],
          [104, 82, 118, 82, 118, 70, 172, 70],
          [96, 160, 108, 160, 108, 142, 130, 142]
        ].forEach(p => {
          let d = "M" + p[0] + " " + p[1];
          for (let i = 2; i < p.length; i += 2) d += " L" + p[i] + " " + p[i + 1];
          traces +=
            `<path d="${d}" fill="none" stroke="#8cc4ec" stroke-width=".7" opacity=".7"/><circle cx="${p[0]}` +
            `" cy="${p[1]}" r="1.2" fill="#8cc4ec" opacity=".8"/>`;
        });
        parts +=
          `<g clip-path="url(#${id}f)"><rect x="25" y="45" width="150" height="122" fill="#4f9ad6"/>${traces}` +
          `<path d="M25 45 H92 L64 167 H25 Z" fill="#1f4fb4"/></g>` +
          `<rect x="26.5" y="46.5" width="147" height="119" rx="2.5" fill="none" stroke="${red}` +
          `" stroke-width=".9"/><rect x="28.5" y="48.5" width="143" height="115" rx="2" fill="none" stroke="${navy}` +
          `" stroke-width=".9"/>`;
      }
      parts += row(6, 62, 40, 160, 7.5);
      if (!dim) {
        const L = (x, y, t, sz, col, anc) =>
          `<text x="${x}" y="${y}" text-anchor="${anc || "middle"}" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${col || wh}">${t}</text>`;
        const pill = (x, y, w, t) =>
          `<rect x="${x - w / 2}" y="${y - 4}" width="${w}" height="8" rx="4" fill="${red}"/>` +
          L(x + 3, y + 1.3, t, 3.2) +
          `<circle cx="${x - w / 2 + 4.5}" cy="${y}" r="2.6" fill="${wh}"/>`;
        const dot = (x, y, col) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${col}"/>`;
        parts +=
          ["BLEND", "GAIN", "RATE", "DEPTH", "FEEDBACK", "DELAY"].map((t, i) => L(40 + i * 24, 75, t, 3.4)).join("") +
          pill(50, 93, 30, "TAP DIVIDE") +
          pill(98, 93, 28, "EXP MODE") +
          dot(38, 84, amb) +
          dot(46, 84, amb) +
          dot(54, 84, amb) +
          ["RATE", "DEPTH", "FEEDBACK", "BLEND", "DELAY"]
            .map((t, i) => dot(130, 83 + i * 5, amb) + L(133.5, 84.2 + i * 5, t, 3, wh, "start"))
            .join("") +
          `<text x="100" y="117" text-anchor="middle" font-family="Arial, Helvetica, ` +
          `sans-serif" font-size="6.5" font-weight="700" fill="none" stroke="${wh}" ` +
          `stroke-width=".5" textLength="30" lengthAdjust="spacingAndGlyphs">DELUXE</text>` +
          `<text x="100" y="131" text-anchor="middle" font-family="Arial, Helvetica, ` +
          `sans-serif" font-size="13" font-weight="700" fill="none" stroke="${wh}" ` +
          `stroke-width=".75" textLength="78" lengthAdjust="spacingAndGlyphs">MEMORY MAN</text>` +
          `<rect x="86" y="135" width="28" height="8" rx="4" fill="${red}"/>` +
          L(100, 140.8, "1100-TT", 4.6) +
          `<circle cx="48" cy="128" r="5.5" fill="#3cff6a" opacity=".22"/><circle cx="48" cy="128" r="2.6" fill="#3cff6a"/>` +
          L(48, 120.5, "BEAT", 3.2) +
          led(152, 128) +
          L(152, 120.5, "STATUS", 3.2) +
          L(48, 161.5, "TAP TEMPO", 3.3) +
          L(152, 161.5, "BYPASS", 3.3);
      }
      parts += sw(48, 147, 8.5) + sw(152, 147, 8.5);
      break;
    }
    case "re20": {
      // the twin-pedal RE-20, drawn from the user's photo of a real one: black textured box, a steel-framed
      // panel across the top with the model strip, olive-green knob panels (six knobs, then the big mode selector),
      // a black panel with the peak light and input knob, two big rubber pedals and the narrow strip between them.
      // Maker's names and the "COSM" mark left off on purpose (project rule).
      const steel = dim ? "rgba(128,128,140,.3)" : "#bfc2c5",
        olive = "#55653d",
        wh = "#f1f1ec",
        pad = dim ? "rgba(128,128,140,.2)" : "#262628";
      body = `<rect x="20" y="34" width="160" height="140" rx="5"/>`;
      const jack = (x, w) =>
        `<rect x="${x - w / 2}" y="28.5" width="${w}" height="6" rx="1.5" fill="${metal}"/>` +
        (dim ? "" : `<rect x="${x - w / 2 + 2}" y="29.8" width="${w - 4}" height="3" rx="1" fill="#4a4d52"/>`);
      parts = jack(40, 7) + jack(68, 10) + jack(84, 10) + jack(100, 10) + jack(143, 10) + jack(157, 10);
      if (!dim)
        extra =
          `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse">` +
          `<circle cx="1.2" cy="1.4" r=".55" fill="#fff" opacity=".07"/>` +
          `<circle cx="3.6" cy="3.7" r=".5" fill="#000" opacity=".25"/></pattern>` +
          `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">` +
          `<stop offset="0" stop-color="#e4e6e8"/><stop offset=".5" stop-color="#b9bcc0"/>` +
          `<stop offset="1" stop-color="#d6d8db"/></linearGradient>`;
      // the steel frame and its panels
      parts +=
        (dim ? "" : `<rect x="20" y="34" width="160" height="140" rx="5" fill="url(#${id}t)"/>`) +
        `<rect x="23" y="36" width="154" height="62" rx="2.5" fill="${dim ? steel : `url(#${id}s)`}"/>`;
      if (!dim)
        parts +=
          `<rect x="28" y="38" width="144" height="8.5" rx="1" fill="#e9eaec" stroke="#8d9095" stroke-width=".4"/>` +
          `<rect x="28" y="49" width="77" height="45" rx="2" fill="${olive}"/><rect x="107" y="49" width="40" height="45" rx="2" fill="${olive}` +
          `"/><rect x="149" y="49" width="23" height="45" rx="2" fill="#141414"/>` +
          [
            [25.5, 40],
            [174.5, 40],
            [25.5, 93],
            [174.5, 93]
          ]
            .map(
              ([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="1.5" fill="#7d8186"/><line x1="${x - 1}" y1="${y}" x2="${x + 1}` +
                `" y2="${y}" stroke="#3a3c40" stroke-width=".45"/>`
            )
            .join("");
      // the two big rubber pedals with their ridges, and the strip between them
      const padd = x =>
        `<rect x="${x}" y="102" width="62" height="70" rx="3" fill="${pad}"/>` +
        (dim
          ? ""
          : `<rect x="${x + 1.5}" y="104" width="59" height="66" rx="2" fill="#2e2e31" stroke="#1a1a1b" stroke-width=".6"/>` +
            [126, 148]
              .map(
                y =>
                  `<line x1="${x + 2}" y1="${y}" x2="${x + 60}" y2="${y}` +
                  `" stroke="#151516" stroke-width=".9"/><line x1="${x + 2}" y1="${y + 1}" x2="${x + 60}` +
                  `" y2="${y + 1}" stroke="#48484c" stroke-width=".5"/>`
              )
              .join(""));
      parts += padd(24) + padd(114);
      if (!dim)
        parts +=
          `<rect x="88.5" y="102" width="23" height="56" rx="1.5" fill="#1c1c1e" stroke="#55575b" stroke-width=".7"/>` +
          `<path d="M93 145 Q100 141 107 145" fill="none" stroke="#6a6c70" stroke-width="1"/>` +
          `<circle cx="100" cy="111.5" r="1.3" fill="#3d5a3a"/>` +
          [
            [94, 122],
            [106, 122]
          ]
            .map(
              ([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="3.2" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="${y}` +
                `" r="1.4" fill="#ff3b3b"/>`
            )
            .join("");
      // knobs: black skirts with steel caps
      const K = [
        [42, 64.5],
        [66, 64.5],
        [90, 64.5],
        [42, 85],
        [66, 85],
        [90, 85]
      ];
      const cap = (x, y, r) =>
        dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="${(r * 0.58).toFixed(2)}" fill="#cfd2d6"/><circle cx="${x - r * 0.15}` +
            `" cy="${y - r * 0.18}" r="${(r * 0.25).toFixed(2)}" fill="#fff" opacity=".45"/><line x1="${x}` +
            `" y1="${y - r * 0.6}" x2="${x}" y2="${y - r * 0.95}" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
      parts +=
        K.map(([x, y]) => knob(x, y, 5.5) + cap(x, y, 5.5)).join("") +
        knob(127, 72.5, 7.5) +
        cap(127, 72.5, 7.5) +
        knob(160.5, 84.5, 5.5) +
        cap(160.5, 84.5, 5.5);
      if (!dim) {
        // the mode selector's scale: twelve marks round the big knob
        let sc = "";
        for (let i = 0; i < 12; i++) {
          const d = ((130 + i * 25) * Math.PI) / 180,
            c1 = Math.cos(d),
            s1 = Math.sin(d);
          sc +=
            `<line x1="${(127 + 10.5 * c1).toFixed(1)}" y1="${(72.5 + 10.5 * s1).toFixed(1)}" x2="${(127 + (i % 3 ? 12 : 13.2) * c1).toFixed(1)}` +
            `" y2="${(72.5 + (i % 3 ? 12 : 13.2) * s1).toFixed(1)}" stroke="${wh}" stroke-width=".6"/>`;
        }
        parts +=
          sc +
          `<circle cx="160.5" cy="62" r="5" fill="#ff3b3b" opacity=".22"/><circle cx="160.5" cy="62" r="2.2" fill="#ff3b3b"/>`;
        const L = (x, y, t, sz, col, more) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${col || wh}" ${more || ""}>${t}</text>`;
        parts +=
          `<text x="31" y="44.6" font-family="Arial, Helvetica, sans-serif" font-size="6.6" ` +
          `font-weight="900" font-style="italic" fill="#141414">RE-20</text>` +
          `<text x="169" y="45" text-anchor="end" font-family="Georgia, 'Times New Roman', ` +
          `serif" font-size="7" font-weight="700" font-style="italic" fill="#141414" ` +
          `textLength="50" lengthAdjust="spacingAndGlyphs">SPACE ECHO</text>` +
          L(42, 56, "BASS", 3.2) +
          L(66, 56, "TREBLE", 3.2) +
          L(90, 56, "REVERB VOLUME", 3, wh, 'textLength="23" lengthAdjust="spacingAndGlyphs"') +
          L(42, 76.5, "REPEAT RATE", 3, wh, 'textLength="20" lengthAdjust="spacingAndGlyphs"') +
          L(66, 76.5, "INTENSITY", 3.2) +
          L(90, 76.5, "ECHO VOLUME", 3, wh, 'textLength="21" lengthAdjust="spacingAndGlyphs"') +
          L(127, 55, "MODE SELECTOR", 3.2, wh, 'textLength="34" lengthAdjust="spacingAndGlyphs"') +
          L(127, 91.5, "REVERB ONLY", 2.8) +
          L(116, 64, "REPEAT", 2.3, wh, 'transform="rotate(-62 116 64)"') +
          L(139.5, 63.5, "REVERB ECHO", 2.3, wh, 'transform="rotate(60 139.5 63.5)"') +
          L(160.5, 55, "PEAK LEVEL", 2.9, wh, 'textLength="19" lengthAdjust="spacingAndGlyphs"') +
          L(160.5, 71.5, "INPUT", 3) +
          L(160.5, 75.3, "VOLUME", 3) +
          L(100, 108, "POWER", 2.9) +
          L(100, 115.5, "RE-20", 2.5, "#b9bcc0") +
          L(94, 128, "EFFECT", 2.3) +
          L(94, 131, "ON/OFF", 2.3) +
          L(106, 128, "TAP", 2.6);
      }
      break;
    }
    case "bossc": {
      // Boss compact delays drawn from photos of real ones; a.v picks the face (dm2, dm3, dm2w, dd2, dd3, re2).
      // Knobs and labels on top, the hinged pedal with the name and a black rubber pad, jacks on the sides,
      // thumbscrew in front.
      // Maker's name and logo left off on purpose (project rule).
      const v = a.v,
        dd = v === "dd2" || v === "dd3",
        re = v === "re2",
        wh = "#f4f4f0";
      const ink = dd ? "#1d58c4" : v === "dm2" || v === "sd1" ? "#141414" : wh,
        pad = dim ? "rgba(128,128,140,.2)" : "#1c1c1d";
      body = `<rect x="55" y="24" width="90" height="148" rx="6"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
      parts = sj(49, 52) + sj(145, 52) + (v === "dm2" || v === "sd1" ? "" : sj(49, 76)) + (re ? sj(145, 76) : "");
      if (!dim) {
        if (dd) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="#121213"/>`;
        if (re) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="#2e5d3c"/>`;
        // the pedal's seam, its black rubber pad with ridges, and the thumbscrew
        parts +=
          `<path d="M57 98.5 H143" stroke="#000" stroke-opacity=".45" stroke-width="1"/><path ` +
          `d="M57 99.6 H143" stroke="#fff" stroke-opacity=".18" stroke-width=".6"/>` +
          `<rect x="60" y="134" width="80" height="32" rx="3" fill="${pad}"/>` +
          [140, 145, 150, 155, 160]
            .map(
              y =>
                `<line x1="63" y1="${y}" x2="137" y2="${y}" stroke="#000" stroke-width="1"/><line x1="63" y1="${y + 1}` +
                `" x2="137" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`
            )
            .join("") +
          `<rect x="93" y="168" width="14" height="5.5" rx="1.5" fill="${metal}"/>` +
          `<line x1="96" y1="169.5" x2="96" y2="172" stroke="#6d7177" stroke-width=".6"/>` +
          `<line x1="100" y1="169.5" x2="100" y2="172" stroke="#6d7177" stroke-width=".6"/><line ` +
          `x1="104" y1="169.5" x2="104" y2="172" stroke="#6d7177" stroke-width=".6"/>`;
      }
      const cap = (x, y, r, col) =>
        dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><line x1="${x}" y1="${y}" x2="${x}` +
            `" y2="${(y - r * 0.85).toFixed(1)}" stroke="` +
            (col === wh || col === "#d3d6da" ? "#222" : "#fff") +
            `" stroke-width="1.3" stroke-linecap="round"/>`;
      const led2 = (x, y) =>
        dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="${y}` +
            `" r="2" fill="#ff3b3b"/>`;
      const T = (x, y, t, sz, col, more) =>
        dim
          ? ""
          : `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
            `" ` +
            (/font-weight/.test(more || "") ? "" : 'font-weight="700"') +
            ` fill="${col}" ${more || ""}>${t}</text>`;
      if (dd) {
        // four knobs with blue caps on a black panel, and the delay range chart under them
        parts +=
          [67, 89, 111, 133].map(x => knob(x, 54, 8) + cap(x, 54, 4.3, "#2f6fd6")).join("") +
          led2(100, 33.5) +
          T(67, 42.5, "E.LEVEL", 3.2, wh) +
          T(89, 42.5, "F.BACK", 3.2, wh) +
          T(111, 42.5, "D.TIME", 3.2, wh) +
          T(133, 42.5, "MODE", 3.2, wh) +
          T(63.5, 66.5, "MIN", 2.3, wh) +
          T(71, 66.5, "MAX", 2.3, wh) +
          T(133, 66.5, "HOLD", 2.4, wh);
        if (!dim)
          parts +=
            `<rect x="64" y="71" width="72" height="19" rx="1" fill="none" stroke="${wh}" stroke-width=".45"/>` +
            [77, 81.5]
              .map(y => `<line x1="64" y1="${y}" x2="136" y2="${y}" stroke="${wh}" stroke-width=".35"/>`)
              .join("") +
            `<line x1="82" y1="71" x2="82" y2="90" stroke="${wh}" stroke-width=".35"/>` +
            T(73, 75.6, "MODE", 2.3, wh) +
            T(73, 80.4, "S", 2.3, wh) +
            T(73, 85.6, "M", 2.3, wh) +
            T(73, 89.3, "L", 2.3, wh) +
            T(109, 75.6, "DELAY TIME", 2.3, wh) +
            T(109, 80.4, "12.5 - 50ms", 2.3, wh) +
            T(109, 85.6, "50 - 200ms", 2.3, wh) +
            T(109, 89.3, "200 - 800ms", 2.3, wh) +
            T(
              100,
              113,
              "Digital Delay",
              7,
              ink,
              'font-style="italic" textLength="58" lengthAdjust="spacingAndGlyphs"'
            ) +
            T(100, 126, v === "dd2" ? "DD-2" : "DD-3", 10, ink, 'font-weight="900"') +
            T(53, 64, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 64)"`) +
            T(147, 64, "INPUT", 2.4, "#555", `transform="rotate(90 147 64)"`);
      } else if (/^rv/.test(v)) {
        // Boss compact reverbs drawn from photos of real ones: the RV-2 dark grey with cream knobs on a black
        // panel,
        // the RV-3 metallic grey with black knobs, the RV-5 dark grey, the RV-6 black with a silver panel. Check
        // light, name on the pedal.
        const top = v === "rv6" ? "#c4c7ca" : "#121213",
          ti = v === "rv6" ? "#141414" : wh,
          cr = v === "rv2" ? 6.6 : 4.3,
          cc = v === "rv2" ? "#e9e2c8" : "#2a2b2e",
          lab = { rv2: ["E.LEVEL", "PRE EQ", "TIME", "MODE"], rv3: ["BALANCE", "TONE", "R.TIME", "MODE"] }[v] || [
            "E.LEVEL",
            "TONE",
            "TIME",
            "MODE"
          ],
          nm = {
            rv2: ["Digital Reverb", "RV-2"],
            rv3: ["Digital Reverb", "/ Delay"],
            rv5: ["Digital Reverb", "RV-5"],
            rv6: ["Reverb", "RV-6"]
          }[v];
        if (!dim) parts += `<rect x="58.5" y="27.5" width="83" height="68" rx="3" fill="${top}"/>`;
        parts +=
          [67, 89, 111, 133].map(x => knob(x, 54, 8) + cap(x, 54, cr, cc)).join("") +
          led2(100, 36) +
          T(100, 31.2, "CHECK", 2.3, ti) +
          lab.map((t, i) => T(67 + 22 * i, 43.2, t, t.length > 6 ? 2.8 : 3.2, ti)).join("") +
          (v === "rv3"
            ? T(100, 108, nm[0], 7.4, wh, 'textLength="60" lengthAdjust="spacingAndGlyphs"') +
              T(84, 118, nm[1], 7.4, wh) +
              T(124, 119, "RV-3", 6.4, wh)
            : T(
                100,
                nm[0].length > 10 ? 112 : 114,
                nm[0],
                nm[0].length > 10 ? 8 : 9.5,
                wh,
                nm[0].length > 10 ? 'textLength="64" lengthAdjust="spacingAndGlyphs"' : ""
              ) + T(124, 124, nm[1], 6.4, wh)) +
          T(53, 64, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 64)"`) +
          T(147, 64, "INPUT", 2.4, "#555", `transform="rotate(90 147 64)"`);
      } else if (re) {
        // three double knobs (echo and reverb, intensity and tone, repeat rate and wow & flutter), then the mode
        // knob
        parts +=
          [71, 100, 129]
            .map(
              x =>
                knob(x, 52, 9.5) +
                (dim
                  ? ""
                  : `<circle cx="${x}" cy="52" r="5.6" fill="#3b3c3f"/><line x1="${x}" y1="52" x2="${x}" y2="47" ` +
                    `stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`)
            )
            .join("") +
          knob(100, 82, 7) +
          led2(124, 82) +
          T(71, 39.5, "ECHO", 3.1, wh) +
          T(100, 39.5, "INTENSITY", 3.1, wh) +
          T(129, 39.5, "REPEAT RATE", 2.9, wh, 'textLength="21" lengthAdjust="spacingAndGlyphs"') +
          T(71, 66.5, "REVERB", 2.6, wh) +
          T(100, 66.5, "TONE", 2.6, wh) +
          T(129, 66.5, "WOW &amp; FLUTTER", 2.5, wh, 'textLength="23" lengthAdjust="spacingAndGlyphs"') +
          T(82, 83, "MODE", 3, wh) +
          T(124, 89.5, "CHECK", 2.4, wh) +
          T(100, 113, "Space Echo", 9.5, wh, 'font-style="italic" textLength="62" lengthAdjust="spacingAndGlyphs"') +
          T(100, 125, "RE-2", 8, wh, 'font-weight="900"') +
          T(100, 131, "SET TEMPO: HOLD", 2.5, "#bfc2c5");
      } else if (v === "sd1") {
        // the SD-1: Level and Drive either side of the small Tone knob, the check light above, the name in dark ink
        parts +=
          knob(73, 52, 10.5) +
          knob(127, 52, 10.5) +
          knob(100, 66, 6.5) +
          cap(73, 52, 6, "#d3d6da") +
          cap(127, 52, 6, "#d3d6da") +
          cap(100, 66, 3.8, "#d3d6da") +
          led2(100, 35) +
          T(73, 38.5, "LEVEL", 3.4, ink) +
          T(127, 38.5, "DRIVE", 3.4, ink) +
          T(100, 56.5, "TONE", 3, ink) +
          T(100, 43.5, "CHECK", 2.4, ink) +
          T(100, 109, "SUPER", 6.5, ink, 'font-weight="900" letter-spacing=".6"') +
          T(
            100,
            120,
            "OverDrive",
            11,
            ink,
            'font-style="italic" font-weight="900" textLength="56" lengthAdjust="spacingAndGlyphs"'
          ) +
          T(100, 130.5, "SD-1", 7.5, ink, 'font-weight="900"') +
          T(53, 52, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 52)"`) +
          T(147, 52, "INPUT", 2.4, "#555", `transform="rotate(90 147 52)"`);
      } else {
        // two big knobs either side of the small echo knob, the check light above
        const capc = v === "dm2w" ? "#d3d6da" : v === "dm3" ? wh : null;
        parts +=
          knob(73, 52, 10.5) +
          knob(127, 52, 10.5) +
          knob(100, 66, 6.5) +
          (capc ? cap(73, 52, 6, capc) + cap(127, 52, 6, capc) + cap(100, 66, 3.8, capc) : "") +
          led2(100, 35) +
          T(73, 38.5, "REPEAT RATE", 3.1, ink, 'textLength="23" lengthAdjust="spacingAndGlyphs"') +
          T(127, 38.5, "INTENSITY", 3.1, ink) +
          T(100, 56.5, "ECHO", 3, ink) +
          T(100, 43.5, "CHECK", 2.4, ink) +
          T(100, 117, "Delay", 15, ink, 'font-style="italic" font-weight="900"') +
          T(100, 129.5, v === "dm2w" ? "DM-2w" : v === "dm3" ? "DM-3" : "DM-2", 8, ink, 'font-weight="900"') +
          T(53, 52, "OUTPUT", 2.4, "#555", `transform="rotate(-90 53 52)"`) +
          T(147, 52, "INPUT", 2.4, "#555", `transform="rotate(90 147 52)"`);
      }
      break;
    }
    case "dm1": {
      // the DM-1 Delay Machine, from photos of a real one: long black textured box, a cream control strip with the
      // input-level switch, three knobs with notched skirts and the power switch, two lamps, and the big rubber pad
      // with one switch.
      const cream = dim ? "rgba(128,128,140,.25)" : "#e9e4d4",
        red = "#cf2a1f",
        ink = "#1b1b1b";
      body = `<rect x="20" y="42" width="160" height="126" rx="5"/>`;
      const jack = x =>
        `<rect x="${x - 5}" y="36.5" width="10" height="6" rx="1.5" fill="${metal}"/>` +
        (dim ? "" : `<rect x="${x - 3}" y="37.8" width="6" height="3" rx="1" fill="#4a4d52"/>`);
      parts = jack(46) + jack(66) + jack(86) + jack(152);
      if (!dim)
        extra =
          `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse">` +
          `<circle cx="1.2" cy="1.4" r=".55" fill="#fff" opacity=".07"/>` +
          `<circle cx="3.6" cy="3.7" r=".5" fill="#000" opacity=".25"/></pattern>`;
      parts +=
        (dim ? "" : `<rect x="20" y="42" width="160" height="126" rx="5" fill="url(#${id}t)"/>`) +
        `<rect x="24" y="47" width="152" height="56" rx="2.5" fill="${cream}"/>`;
      const notch = (x, y) =>
        dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="10.2" fill="none" stroke="#111" stroke-width="2.6" stroke-dasharray="1.7 1.5"/>`;
      parts +=
        notch(78, 75) + knob(78, 75, 8.5) + notch(110, 75) + knob(110, 75, 8.5) + notch(142, 75) + knob(142, 75, 8.5);
      if (!dim) {
        const T = (x, y, t, sz, col, more) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${col || ink}" ${more || ""}>${t}</text>`;
        const tog = (x, y) =>
          `<circle cx="${x}" cy="${y}" r="4.2" fill="${metal}"/><circle cx="${x}" cy="${y}` +
          `" r="2.3" fill="#8b9096"/><rect x="${x - 1.2}" y="${y - 9}" width="2.4" height="9" ` +
          `rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>`;
        let sc = "";
        [78, 110, 142].forEach(x => {
          for (let i = 0; i < 11; i++) {
            const d = ((135 + i * 27) * Math.PI) / 180;
            sc +=
              `<line x1="${(x + 12 * Math.cos(d)).toFixed(1)}" y1="${(75 + 12 * Math.sin(d)).toFixed(1)}` +
              `" x2="${(x + 13.6 * Math.cos(d)).toFixed(1)}" y2="${(75 + 13.6 * Math.sin(d)).toFixed(1)}` +
              `" stroke="${ink}" stroke-width=".5"/>`;
          }
        });
        parts +=
          sc +
          tog(40, 79) +
          tog(164, 79) +
          T(46, 51.5, "DIRECT", 2.4) +
          T(66, 51.5, "OUTPUT", 2.4) +
          T(86, 51.5, "D+E", 2.4) +
          T(152, 51.5, "INPUT", 2.4) +
          T(40, 60, "INPUT LEVEL", 2.8, ink, 'textLength="20" lengthAdjust="spacingAndGlyphs"') +
          T(33, 72, "0", 2.4) +
          T(33, 80.5, "-15", 2.4) +
          T(33, 89, "-35", 2.4) +
          T(78, 60, "DELAY TIME", 3, ink, 'textLength="20" lengthAdjust="spacingAndGlyphs"') +
          T(110, 60, "INTENSITY", 3) +
          T(142, 60, "BALANCE", 3) +
          T(134, 91, "DIRECT", 2.2) +
          T(151, 91, "DELAY", 2.2) +
          T(142, 63.5, "MIX", 2.2) +
          T(164, 60, "POWER", 2.8) +
          `<text x="30" y="99" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="900" font-style="italic" fill="${red}` +
          `">DM-1</text>` +
          `<rect x="58" y="92" width="44" height="8.5" rx="1" fill="none" stroke="${red}" stroke-width=".8"/>` +
          T(80, 98.5, "Delay Machine", 5, red, 'textLength="38" lengthAdjust="spacingAndGlyphs"') +
          [152, 164]
            .map(
              x =>
                `<circle cx="${x}" cy="110" r="4.5" fill="#ff3b3b" opacity=".22"/><circle cx="${x}" cy="110" r="2.2" fill="#ff3b3b"/>`
            )
            .join("") +
          `<rect x="26" y="117" width="148" height="47" rx="3" fill="#121213" stroke="#2c2c2e" stroke-width=".6"/>` +
          [124, 130, 152, 158]
            .map(y => `<line x1="30" y1="${y}" x2="170" y2="${y}" stroke="#2a2a2c" stroke-width=".6"/>`)
            .join("") +
          T(76, 142.5, "EFFECT", 3.4, "#e6e6e2") +
          T(124, 142.5, "NORMAL", 3.4, "#e6e6e2");
      }
      parts += sw(100, 141, 10);
      break;
    }
    case "ep2": {
      // the tube Echoplex EP-2, from photos of real ones: dark wood frame round a brushed steel plate, the clear
      // tape
      // cartridge in the middle with the heads above it, the long delay slider on the right and the controls along
      // the bottom.
      const ink = "#1c1c1c";
      body = `<rect x="24" y="26" width="152" height="148" rx="7"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}b" width="200" height="2" patternUnits="userSpaceOnUse">` +
          `<rect width="200" height="1" fill="#fff" opacity=".12"/></pattern>` +
          `<linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1">` +
          `<stop offset="0" stop-color="#d9dcdf"/><stop offset=".55" stop-color="#b4b8bd"/>` +
          `<stop offset="1" stop-color="#cfd2d6"/></linearGradient>`;
      parts =
        `<rect x="32" y="34" width="136" height="132" rx="2" fill="` +
        (dim ? "rgba(128,128,140,.25)" : `url(#${id}p)`) +
        `"/>`;
      const ch = (x, y) =>
        (kp.push([x, y, 7]), "") +
        (dim
          ? `<circle cx="${x}" cy="${y}" r="6.5" fill="${kc}"/>`
          : `<circle cx="${x}" cy="${y}" r="6.5" fill="#151515"/><path d="M${x} ${y - 10} L${x + 3.6}` +
            ` ${y - 1} L${x - 3.6} ${y - 1} Z" fill="#151515"/><line x1="${x}" y1="${y - 1}" x2="${x}` +
            `" y2="${y - 8}" stroke="#e8e8e8" stroke-width=".9"/>`);
      if (!dim) {
        const T = (x, y, t, sz, more) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${ink}" ${more || ""}>${t}</text>`;
        parts +=
          `<rect x="32" y="34" width="136" height="132" rx="2" fill="url(#${id}b)"/>` +
          [
            [36, 38],
            [164, 38],
            [36, 162],
            [164, 162]
          ]
            .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#7d8186"/>`)
            .join("") +
          // heads and tape posts above the cartridge
          [66, 84, 102]
            .map(
              x =>
                `<rect x="${x - 4.5}" y="42" width="9" height="8" rx="1.5" fill="#55595f"/><rect x="${x - 2.5}` +
                `" y="49" width="5" height="2.5" fill="#2a2a2a"/>`
            )
            .join("") +
          `<circle cx="52" cy="47" r="3" fill="#8b9096"/><circle cx="118" cy="47" r="3" fill="#8b9096"/>` +
          // the clear cartridge with its loop of brown tape
          `<rect x="44" y="56" width="84" height="56" rx="26" fill="#eef3f6" fill-opacity=".38" stroke="#7b8187" stroke-width="1"/>` +
          `<ellipse cx="86" cy="84" rx="32" ry="17" fill="none" stroke="#5a3b22" stroke-width="4.5" opacity=".85"/><ellipse ` +
          `cx="86" cy="84" rx="25" ry="11" fill="none" stroke="#6b4729" stroke-width="2" opacity=".7"/>` +
          `<path d="M54 84 L52 52 M118 84 L118 52" stroke="#5a3b22" stroke-width="1.6" opacity=".8"/>` +
          // the delay slider down the right side
          `<rect x="144" y="44" width="8" height="84" rx="4" fill="#222"/>` +
          `<rect x="138" y="76" width="20" height="8" rx="2" fill="#111"/><circle cx="158" cy="80" r="3.2" fill="#111"/>` +
          T(157, 92, "DELAY", 2.8, 'transform="rotate(90 157 92)"') +
          `<text x="86" y="124" text-anchor="middle" font-family="Georgia, 'Times New Roman', ` +
          `serif" font-size="10" font-style="italic" font-weight="700" fill="${ink}">Echoplex</text>` +
          T(122, 124, "EP-2", 4) +
          `<line x1="36" y1="132" x2="164" y2="132" stroke="#777b80" stroke-width=".6"/>` +
          [44, 58]
            .map(
              x => `<circle cx="${x}" cy="149" r="4" fill="#2a2a2a"/><circle cx="${x}" cy="149" r="1.8" fill="#777"/>`
            )
            .join("") +
          T(44, 140, "PLAYBACK", 2.2) +
          T(58, 158, "FOOT SW", 2.2) +
          T(80, 139, "ECHO REPEATS", 2.4) +
          T(122, 139, "VOLUME", 2.4) +
          T(101, 158, "RECORDING", 2.2) +
          `<circle cx="101" cy="149" r="5" fill="#ff3b3b" opacity=".25"/><circle cx="101" cy="149" r="2.8" fill="#e32a2a"/>` +
          `<circle cx="150" cy="150" r="3.8" fill="${metal}"/><rect x="148.8" y="141" ` +
          `width="2.4" height="9" rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>`;
      }
      parts += ch(80, 150) + ch(122, 150);
      break;
    }
    case "ep3": {
      // the solid-state Echoplex EP-3, from photos of real ones: black covered case with its lid edge and catches,
      // the black top with the round cartridge cover and the delay slider, and the burgundy front panel with the
      // controls.
      body = `<rect x="24" y="34" width="152" height="136" rx="8"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse">` +
          `<circle cx="1" cy="1" r=".6" fill="#fff" opacity=".08"/>` +
          `<circle cx="3" cy="3" r=".5" fill="#000" opacity=".3"/></pattern>`;
      parts = "";
      if (!dim)
        parts +=
          `<rect x="24" y="34" width="152" height="136" rx="8" fill="url(#${id}t)"/><rect ` +
          `x="24" y="34" width="152" height="9" rx="4" fill="#000" opacity=".4"/>` +
          [52, 148]
            .map(
              x =>
                `<rect x="${x - 6}" y="38" width="12" height="7" rx="1.5" fill="${metal}"/><rect x="${x - 3}` +
                `" y="40" width="6" height="3" rx="1" fill="#6b6f75"/>`
            )
            .join("") +
          `<rect x="32" y="50" width="136" height="72" rx="3" fill="#0d0d0e" stroke="#2b2b2e" stroke-width=".7"/>` +
          [27, 20, 12]
            .map(
              (r, i) =>
                `<circle cx="84" cy="86" r="${r}" fill="${i === 2 ? "#18181a" : "none"}" stroke="#3a3a3e" stroke-width="${i ? 1 : 1.6}` +
                `"/>`
            )
            .join("") +
          `<circle cx="84" cy="86" r="3" fill="#55585d"/>` +
          `<rect x="134" y="58" width="8" height="56" rx="4" fill="#000" stroke="#333" stroke-width=".6"/>` +
          `<rect x="127" y="80" width="22" height="8" rx="2" fill="#2a2a2c"/><rect x="127" ` +
          `y="80" width="22" height="2" rx="1" fill="#55585d"/>` +
          `<text x="84" y="119" text-anchor="middle" font-family="Georgia, 'Times New Roman', ` +
          `serif" font-size="5.5" font-style="italic" font-weight="700" fill="#8f9297">Echoplex</text>` +
          `<rect x="32" y="128" width="136" height="36" rx="2.5" fill="#5c1e25"/><rect x="32" ` +
          `y="128" width="136" height="2" fill="#fff" opacity=".12"/>` +
          `<circle cx="46" cy="146" r="3.6" fill="${metal}"/><rect x="44.8" y="137" width="2.4" ` +
          `height="9" rx="1.1" fill="#d8dadd" stroke="#6b6f75" stroke-width=".4"/>` +
          [124, 140]
            .map(
              x =>
                `<circle cx="${x}" cy="146" r="4" fill="${metal}"/><circle cx="${x}" cy="146" r="1.8" fill="#2a2a2a"/>`
            )
            .join("") +
          `<circle cx="157" cy="146" r="5.5" fill="#ff3b3b" opacity=".25"/>` +
          `<circle cx="157" cy="146" r="3.6" fill="#d42626"/><circle cx="156" cy="145" r="1.2" fill="#fff" opacity=".4"/>`;
      parts += knob(72, 146, 7) + knob(98, 146, 7);
      break;
    }
    case "re201": {
      // the RE-201 Space Echo, from photos of real ones: black covered head with a steel name strip, the meter and
      // mic
      // knobs on the left, the green mode-selector panel, the green tone and echo panel, and the steel jack strip
      // along the bottom.
      // Maker's name and logo left off on purpose (project rule).
      const green = "#3f6b45",
        wh = "#f1f1ec";
      body = `<rect x="18" y="48" width="164" height="118" rx="6"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse">` +
          `<circle cx="1" cy="1" r=".6" fill="#fff" opacity=".08"/>` +
          `<circle cx="3" cy="3" r=".5" fill="#000" opacity=".3"/></pattern>` +
          `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">` +
          `<stop offset="0" stop-color="#e4e6e8"/><stop offset=".5" stop-color="#b9bcc0"/>` +
          `<stop offset="1" stop-color="#d6d8db"/></linearGradient>`;
      parts = "";
      if (!dim) {
        const T = (x, y, t, sz, col, more) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" font-weight="700" fill="${col || wh}" ${more || ""}>${t}</text>`;
        let dial = "";
        for (let i = 0; i < 12; i++) {
          const d = ((130 + i * 25) * Math.PI) / 180;
          dial +=
            `<line x1="${(92 + 12 * Math.cos(d)).toFixed(1)}" y1="${(101 + 12 * Math.sin(d)).toFixed(1)}` +
            `" x2="` +
            (92 + (i % 3 ? 13.5 : 14.8) * Math.cos(d)).toFixed(1) +
            `" y2="` +
            (101 + (i % 3 ? 13.5 : 14.8) * Math.sin(d)).toFixed(1) +
            `" stroke="${wh}" stroke-width=".6"/>`;
        }
        parts +=
          `<rect x="18" y="48" width="164" height="118" rx="6" fill="url(#${id}t)"/>` +
          `<rect x="22" y="52" width="156" height="12" rx="1.5" fill="url(#${id}s)"/>` +
          `<text x="100" y="60.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', ` +
          `serif" font-size="6.5" font-weight="700" font-style="italic" fill="#151515" ` +
          `textLength="62" lengthAdjust="spacingAndGlyphs">SPACE ECHO  RE-201</text>` +
          `<rect x="22" y="67" width="50" height="68" rx="2" fill="#151516"/><rect x="74" y="67" width="36" height="68" rx="2" fill="${green}` +
          `"/><rect x="112" y="67" width="66" height="68" rx="2" fill="${green}"/>` +
          // the meter and the peak lamp
          `<rect x="27" y="74" width="26" height="17" rx="1.5" fill="#efe6c6" stroke="#777" stroke-width=".6"/>` +
          `<path d="M31 87 Q40 78 49 87" fill="none" stroke="#1b1b1b" stroke-width=".5"/>` +
          `<path d="M45 85 L40 89" stroke="#c0221b" stroke-width=".9"/><circle cx="40" cy="89" r="1" fill="#111"/>` +
          `<circle cx="63" cy="80" r="4.5" fill="#ff3b3b" opacity=".25"/><circle cx="63" cy="80" r="2.5" fill="#e32a2a"/>` +
          T(63, 73.5, "PEAK", 2.4) +
          T(34, 106, "MIC", 2.4) +
          T(48, 106, "MIC", 2.4) +
          T(62, 106, "INST", 2.4) +
          T(48, 129, "VOLUME", 2.6) +
          dial +
          T(92, 74, "MODE SELECTOR", 2.8, wh, 'textLength="30" lengthAdjust="spacingAndGlyphs"') +
          T(92, 124, "REVERB ONLY", 2.4) +
          T(124, 74, "BASS", 2.5) +
          T(142, 74, "TREBLE", 2.5) +
          T(160, 74, "REVERB", 2.5) +
          T(124, 103, "REPEAT RATE", 2.3, wh, 'textLength="15" lengthAdjust="spacingAndGlyphs"') +
          T(142, 103, "INTENSITY", 2.3, wh, 'textLength="15" lengthAdjust="spacingAndGlyphs"') +
          T(160, 103, "ECHO VOL", 2.3, wh, 'textLength="14" lengthAdjust="spacingAndGlyphs"') +
          `<circle cx="172" cy="125" r="3" fill="#ff3b3b" opacity=".25"/><circle cx="172" cy="125" r="1.6" fill="#e32a2a"/>` +
          T(160, 127, "POWER", 2.3) +
          // the jack strip
          `<rect x="22" y="138" width="156" height="23" rx="1.5" fill="url(#${id}s)"/>` +
          [32, 46, 60, 148]
            .map(
              x => `<circle cx="${x}" cy="151" r="3.6" fill="#2a2a2a"/><circle cx="${x}" cy="151" r="1.5" fill="#777"/>`
            )
            .join("") +
          `<circle cx="148" cy="151" r="5" fill="none" stroke="#d42626" stroke-width="1.2"/>` +
          `<rect x="70" y="149" width="22" height="4" rx="2" fill="#2a2a2a"/><rect x="77" ` +
          `y="146.5" width="5" height="9" rx="1" fill="#111"/>` +
          `<rect x="100" y="146" width="14" height="10" rx="1.5" fill="#2a2a2a"/><rect x="103" ` +
          `y="148" width="4" height="6" rx=".8" fill="#ccc"/>` +
          `<circle cx="126" cy="151" r="3.6" fill="#2a2a2a"/>` +
          `<circle cx="126" cy="151" r="1.5" fill="#777"/>` +
          `<circle cx="166" cy="151" r="3.6" fill="#2a2a2a"/><circle cx="166" cy="151" r="1.5" fill="#777"/>` +
          [
            [32, "MIC"],
            [46, "MIC"],
            [60, "INST"],
            [81, "LEVEL"],
            [107, "H M L"],
            [126, "P.A."],
            [148, "OUTPUT"],
            [166, "FOOT SW"]
          ]
            .map(
              ([x, t]) =>
                `<text x="${x}" y="143.2" text-anchor="middle" font-family="Arial, Helvetica, ` +
                `sans-serif" font-size="2.3" font-weight="700" fill="#1b1b1b">${t}</text>`
            )
            .join("");
      }
      parts +=
        knob(34, 116, 5) +
        knob(48, 116, 5) +
        knob(62, 116, 5) +
        knob(92, 101, 9.5) +
        knob(124, 85, 5.5) +
        knob(142, 85, 5.5) +
        knob(160, 85, 5.5) +
        knob(124, 114, 5.5) +
        knob(142, 114, 5.5) +
        knob(160, 114, 5.5);
      break;
    }
    case "echorec": {
      // the Echorec, from photos of real ones: gold hammertone box with a vented lid, and the black front with the
      // name in spaced letters, the row of white push buttons and the knobs. The maker's name is left off on
      // purpose (project rule).
      const wh = "#f1ece0";
      body = `<rect x="22" y="40" width="156" height="128" rx="6"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}h" width="6" height="6" patternUnits="userSpaceOnUse">` +
          `<circle cx="1.6" cy="1.6" r="1.3" fill="#fff" opacity=".16"/>` +
          `<circle cx="4.6" cy="4.4" r="1.2" fill="#000" opacity=".14"/></pattern>`;
      parts = "";
      if (!dim)
        parts +=
          `<rect x="22" y="40" width="156" height="128" rx="6" fill="url(#${id}h)"/>` +
          `<rect x="30" y="47" width="140" height="44" rx="4" fill="#000" opacity=".1"/>` +
          [56, 62, 68, 74, 80]
            .map(y => `<rect x="62" y="${y}" width="76" height="2.4" rx="1.2" fill="#000" opacity=".35"/>`)
            .join("") +
          `<rect x="26" y="98" width="148" height="66" rx="3" fill="#121212"/>` +
          `<text x="100" y="114" text-anchor="middle" font-family="Arial, Helvetica, ` +
          `sans-serif" font-size="6.5" font-weight="700" letter-spacing="3" fill="${wh}">ECHOREC</text>` +
          [0, 1, 2, 3, 4, 5]
            .map(i => `<rect x="${70 + i * 10.5}" y="101.5" width="8" height="5" rx="1" fill="#f3f3ef"/>`)
            .join("");
      parts += row(6, 136, 44, 156, 7);
      break;
    }
    case "copicat": {
      // the valve Copicat, from photos of real ones: black case, silver top with the red tape loop running from
      // the roller over the heads to the post, a red-lined control strip with knobs, head buttons and input jacks,
      // and the red name.
      const red = "#c8242b";
      body = `<rect x="22" y="38" width="156" height="132" rx="7"/>`;
      parts =
        `<rect x="29" y="45" width="142" height="118" rx="3" fill="${dim ? "rgba(128,128,140,.25)" : "#cfd2d5"}` +
        `"/>`;
      if (!dim)
        parts +=
          [
            [33, 49],
            [167, 49],
            [33, 159],
            [167, 159]
          ]
            .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#7d8186"/>`)
            .join("") +
          // the roller, the heads and the post, with the tape loop round them
          `<path d="M48 60 L148 60 Q156 60 156 68 Q156 76 148 76 L48 78" fill="none" stroke="${red}` +
          `" stroke-width="2.2"/>` +
          `<circle cx="47" cy="69" r="10" fill="#2a2a2a"/>` +
          `<circle cx="47" cy="69" r="4" fill="#8b9096"/><circle cx="148" cy="68" r="4" fill="#8b9096"/>` +
          [74, 90, 106, 122]
            .map(x => `<rect x="${x - 4}" y="56.5" width="8" height="7" rx="1.2" fill="#3b3e42"/>`)
            .join("") +
          `<text x="100" y="90" text-anchor="middle" font-family="'Brush Script MT', 'Segoe ` +
          `Script', 'Snell Roundhand', cursive" font-size="13" font-style="italic" font-weight="700" fill="${red}` +
          `">Copicat</text>` +
          `<rect x="35" y="95" width="130" height="62" rx="3" fill="none" stroke="${red}" stroke-width="1.1"/>` +
          [118, 127, 136, 145]
            .map(
              x =>
                `<rect x="${x - 3.2}" y="104" width="6.4" height="6.4" rx="1" fill="#1b1b1b"/><rect x="${x - 2}` +
                `" y="105" width="4" height="2" fill="#fff" opacity=".25"/>`
            )
            .join("") +
          [52, 72, 92, 112]
            .map(
              x => `<circle cx="${x}" cy="148" r="3.6" fill="#2a2a2a"/><circle cx="${x}" cy="148" r="1.5" fill="#777"/>`
            )
            .join("") +
          `<rect x="150" y="140" width="10" height="13" rx="1.5" fill="${red}"/><rect x="151.5" ` +
          `y="141.5" width="7" height="5" rx="1" fill="#fff" opacity=".25"/>`;
      parts +=
        knob(48, 110, 6.5) +
        knob(66, 110, 6.5) +
        knob(84, 110, 6.5) +
        knob(102, 110, 6.5) +
        knob(130, 130, 6.5) +
        knob(150, 124, 6.5);
      break;
    }
    case "cc": {
      // the Carbon Copy, from photos of real ones: sparkly dark green box, three black knobs with white pointer
      // lines,
      // the small mod button and light, the status light and the footswitch, the name in lowercase near the bottom.
      // The maker's badge is left off on purpose (project rule).
      const wh = "#f1f1ec";
      body = `<rect x="58" y="28" width="84" height="144" rx="8"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}g" width="6" height="6" patternUnits="userSpaceOnUse">` +
          `<circle cx="1.3" cy="1.7" r=".5" fill="#fff" opacity=".35"/>` +
          `<circle cx="4.2" cy="4.6" r=".45" fill="#bdf5d2" opacity=".3"/>` +
          `<circle cx="4.8" cy="1.2" r=".35" fill="#fff" opacity=".2"/></pattern>`;
      const pk = (x, y, r) =>
        knob(x, y, r) +
        (dim
          ? ""
          : `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - r}" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`);
      parts =
        (dim
          ? ""
          : `<rect x="58" y="28" width="84" height="144" rx="8" fill="url(#${id}g)"/>` +
            `<rect x="52" y="54" width="7" height="14" rx="2" fill="#2a2a2a"/><rect x="141" ` +
            `y="54" width="7" height="14" rx="2" fill="#2a2a2a"/>`) +
        pk(78, 66, 10) +
        pk(100, 50, 10) +
        pk(122, 66, 10) +
        sw(100, 132, 10.5);
      if (!dim) {
        const T = (x, y, t, sz, more) =>
          `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${sz}` +
          `" ` +
          (/font-weight/.test(more || "") ? "" : 'font-weight="700"') +
          ` fill="${wh}" ${more || ""}>${t}</text>`;
        parts +=
          `<circle cx="70" cy="40" r="3.2" fill="#1a1a1a" stroke="#888" stroke-width=".5"/>` +
          T(70, 47.5, "MOD", 3) +
          `<circle cx="70" cy="34" r="1.4" fill="#4cff7a" opacity=".9"/>` +
          T(78, 82.5, "REGEN", 3.6) +
          T(100, 66.5, "MIX", 3.6) +
          T(122, 82.5, "DELAY", 3.6) +
          T(63.5, 61, "OUTPUT", 2.6, 'transform="rotate(-90 63.5 61)"') +
          T(136.5, 61, "INPUT", 2.6, 'transform="rotate(90 136.5 61)"') +
          `<circle cx="100" cy="110" r="5.5" fill="#ff3b3b" opacity=".22"/><circle cx="100" cy="110" r="2.6" fill="#ff3b3b"/>` +
          `<text x="100" y="156" text-anchor="middle" font-family="Arial, Helvetica, ` +
          `sans-serif" font-size="9.5" font-weight="700" fill="${wh}" textLength="60" ` +
          `lengthAdjust="spacingAndGlyphs">carbon copy</text>` +
          T(100, 163, "analog delay", 4.2, 'font-weight="400" letter-spacing=".3"');
      }
      break;
    }
    case "tsbox":
    case "ts10":
    case "ts5":
    case "ts7":
    case "tsmini": {
      const led2ts = (x, y) =>
        dim
          ? ""
          : `<circle class="ledg" cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle class="led" cx="${x}` +
            `" cy="${y}" r="2" fill="#ff3b3b"/>`;
      // printed words for these faces; a textLength squeezes the word with a horizontal scale, so it fits in every
      // viewer
      const tsT = (x, y, t, sz, col, more) => {
        if (dim || t === "") return "";
        more = more || "";
        let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) {
          more = more.replace(/textLength="[\d.]+"/, "").replace(/lengthAdjust="[^"]*"/, "");
          const k = Math.min(1, +m[1] / textW(String(t).replace(/&amp;/g, "&"), sz, "sans"));
          if (k < 1) {
            tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `;
            x = 0;
            y = 0;
          }
        }
        return (
          `<text x="${x}" y="${y}" ${tf}` +
          (/text-anchor/.test(more) ? "" : 'text-anchor="middle"') +
          ` ` +
          (/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"') +
          ` font-size="${sz}" ` +
          (/font-weight/.test(more) ? "" : 'font-weight="700"') +
          ` fill="${col}" ${more}>${t}</text>`
        );
      };
      switch (a.s) {
        case "tsbox": {
          // the Tube Screamer box, drawn from photos of real ones. a.v picks the face:
          // 808 / 808ri (TS-808 and its reissue), hw (TS808HW), od855 (Overdrive II), od808 (the maker's own
          // OD808),
          // nts (Nu Tube Screamer), ts9 (TS9, its reissue and the Keeley mod), dx (TS9DX), b (TS9B), st9 (ST9).
          // Knobs on the upper step, the hinged pedal below with the name; maker's name and logo left off on
          // purpose (project rule).
          const v = a.v,
            nine = ["ts9", "dx", "b", "st9"].includes(v),
            flat = v === "od808";
          const lt = v === "st9" ? "#123b33" : v === "nts" ? "#1f6b45" : "#f1ead2",
            wh = "#f4f4ee";
          body = flat
            ? `<rect x="56" y="24" width="88" height="148" rx="6"/>`
            : `<path d="M66 22 H134 Q142 22 142 30 V94 H58 V30 Q58 22 66 22 Z M62 88 H138 Q145 88 ` +
              `145 95 V165 Q145 172 138 172 H62 Q55 172 55 165 V95 Q55 88 62 88 Z"/>`;
          const T = tsT;
          const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
          // a ring of small dots or ticks round a knob, open at the bottom
          const scale = (x, y, R, col, tick) => {
            if (dim) return "";
            let s = "";
            for (let i = 0; i <= 10; i++) {
              const d = ((135 + i * 27) * Math.PI) / 180,
                c1 = Math.cos(d),
                s1 = Math.sin(d);
              s += tick
                ? `<line x1="${(x + R * c1).toFixed(1)}" y1="${(y + R * s1).toFixed(1)}" x2="` +
                  (x + (R + (i % 5 ? 1.8 : 2.8)) * c1).toFixed(1) +
                  `" y2="` +
                  (y + (R + (i % 5 ? 1.8 : 2.8)) * s1).toFixed(1) +
                  `" stroke="${col}" stroke-width=".7"/>`
                : `<circle cx="${(x + R * c1).toFixed(1)}" cy="${(y + R * s1).toFixed(1)}" r=".75" fill="${col}"/>`;
            }
            return s;
          };
          // ridged black knob (808 style), or a black skirt with a chrome cap (9 series)
          const ridge = (x, y, r) =>
            dim
              ? ""
              : `<circle cx="${x}" cy="${y}" r="${r - 0.6}" fill="none" stroke="#000" ` +
                `stroke-width="1.2" stroke-dasharray="1.1 1.1" opacity=".55"/>`;
          const cap = (x, y, r) =>
            dim
              ? ""
              : `<circle cx="${x}" cy="${y}" r="${(r * 0.56).toFixed(2)}" fill="#cfd2d6"/><circle cx="${(x - r * 0.15).toFixed(1)}` +
                `" cy="${(y - r * 0.18).toFixed(1)}" r="${(r * 0.22).toFixed(2)}` +
                `" fill="#fff" opacity=".5"/><line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * 0.9).toFixed(1)}` +
                `" stroke="#1b1b1b" stroke-width="1.2" stroke-linecap="round"/>`;
          const led2 = (x, y) =>
            dim
              ? ""
              : `<circle class="ledg" cx="${x}" cy="${y}" r="4" fill="#ff3b3b" opacity=".22"/><circle class="led" cx="${x}` +
                `" cy="${y}" r="2" fill="#ff3b3b"/>`;
          const sqsw = y =>
            `<rect x="87" y="${y}" width="26" height="19" rx="1.5" fill="${metal}"/>` +
            (dim
              ? ""
              : `<rect x="90" y="${y + 3}" width="20" height="13" rx="1" fill="#a9adb3"/><rect x="90" y="${y + 3}` +
                `" width="20" height="5" rx="1" fill="#fff" opacity=".25"/>`);
          const hexsw = (x, y) => {
            let d = "";
            for (let i = 0; i < 6; i++) {
              const t = ((i * 60 + 30) * Math.PI) / 180;
              d += (i ? " L" : "M") + (x + 10 * Math.cos(t)).toFixed(1) + " " + (y + 10 * Math.sin(t)).toFixed(1);
            }
            return (
              `<path d="${d} Z" fill="${metal}"/><circle cx="${x}" cy="${y}" r="6.3" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}` +
              `"/>` +
              (dim ? "" : `<circle cx="${x - 1.5}" cy="${y - 1.8}" r="2.4" fill="#fff" opacity=".3"/>`)
            );
          };
          // the pedal's seam and the jacks on the sides
          parts =
            (flat ? sj(50, 70) + sj(144, 70) : sj(49, 104) + sj(145, 104)) +
            (dim || flat
              ? ""
              : `<path d="M56 88.6 H144" stroke="#000" stroke-opacity=".4" stroke-width="1"/><path ` +
                `d="M56 89.7 H144" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>`);
          if (v === "b" && !dim) {
            extra =
              `<pattern id="${id}sp" width="6" height="6" patternUnits="userSpaceOnUse">` +
              `<circle cx="1.5" cy="1.5" r=".5" fill="#fff" opacity=".3"/>` +
              `<circle cx="4.4" cy="4" r=".4" fill="#fff" opacity=".2"/>` +
              `<circle cx="4" cy="1" r=".35" fill="#000" opacity=".2"/></pattern>`;
            parts += body.replace(/\/>$/, ` fill="url(#${id}sp)"/>`);
          }
          if (v === "hw" && !dim) {
            extra =
              `<pattern id="${id}sp" width="5" height="5" patternUnits="userSpaceOnUse">` +
              `<circle cx="1.2" cy="1.5" r=".45" fill="#fff" opacity=".16"/>` +
              `<circle cx="3.7" cy="3.6" r=".4" fill="#fff" opacity=".1"/></pattern>`;
            parts += body.replace(/\/>$/, ` fill="url(#${id}sp)"/>`);
          }
          const vert = (x, y, t, col, dn) => T(x, y, t, 3.4, col, `transform="rotate(${dn ? 90 : -90} ${x} ${y})"`);
          // a thin frame round the pedal, broken where OUTPUT and INPUT run down the sides
          const frame = (col, bottom, y0) =>
            dim
              ? ""
              : `<path d="M62 103 V${y0} H138 V103 M62 125 V${bottom ? 165 : 160} ${bottom ? "H138" : "M138"}` +
                ` ${bottom ? "" : 160} V125" fill="none" stroke="${col}" stroke-width=".8"/>` +
                vert(63.2, 114, "OUTPUT", col) +
                vert(136.8, 114, "INPUT", col, 1);
          if (["808", "808ri", "hw", "od855"].includes(v)) {
            const k = v === "od855" ? ["DISTORTION", "LEVEL"] : ["OVERDRIVE", "LEVEL"];
            parts +=
              scale(77, 44, 13.2, lt) +
              scale(123, 44, 13.2, lt) +
              scale(100, 62, 12.2, lt) +
              knob(77, 44, 10.5) +
              ridge(77, 44, 10.5) +
              knob(123, 44, 10.5) +
              ridge(123, 44, 10.5) +
              knob(100, 62, 9.5) +
              ridge(100, 62, 9.5) +
              (dim ? "" : `<circle cx="100" cy="31" r="2.9" fill="#9a9ea3"/>`) +
              led2(100, 31) +
              // clear of the middle knob's dots
              T(73.5, 63.5, k[0], 3.4, lt) +
              T(126.5, 63.5, k[1], 3.4, lt) +
              (v === "hw" ? T(100, 49.5, "TONE", 3.4, lt) : "");
            if (v === "hw") {
              parts +=
                vert(62, 114, "OUTPUT", lt) +
                vert(138, 114, "INPUT", lt, 1) +
                T(
                  100,
                  116,
                  "TUBE SCREAMER",
                  12,
                  lt,
                  'textLength="66" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"'
                ) +
                T(100, 126, "TS808HW", 6, lt, 'font-weight="900"') +
                hexsw(100, 147);
            } else if (v === "od855") {
              parts +=
                frame(lt, 1, 97) +
                T(69, 117, "OVERDRIVE", 11, lt, 'font-weight="900" text-anchor="start" textLength="50"') +
                T(127, 121, "II", 17, lt, `font-family="Georgia, 'Times New Roman', serif" textLength="10"`) +
                T(80, 125.5, "OD-855", 4.6, lt) +
                sqsw(135);
            } else {
              parts +=
                frame(lt, 0, 97) +
                T(
                  100,
                  116,
                  "TUBE SCREAMER",
                  12,
                  lt,
                  'textLength="66" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"'
                ) +
                T(84, 125, "Overdrive Pro", 4.8, lt, 'font-style="italic" font-weight="400"') +
                T(120, 125, v === "808" ? "TS-808" : "TS808", 5, lt, 'font-weight="900"') +
                sqsw(135);
            }
          } else if (v === "od808") {
            parts +=
              knob(78, 48, 10) +
              knob(122, 48, 10) +
              knob(100, 67, 7) +
              led2(100, 34) +
              T(78, 65, "OVERDRIVE", 3.9, lt) +
              T(122, 65, "BALANCE", 3.9, lt) +
              T(100, 80, "TONE", 3.6, lt) +
              (dim ? "" : `<path d="M61 88 V166 M139 88 V166" stroke="${lt}" stroke-width=".8"/>`) +
              T(100, 100, "OD 808", 9, lt, 'font-weight="900"') +
              T(
                100,
                117,
                "OVERDRIVE",
                13,
                "none",
                `font-weight="900" stroke="${lt}" stroke-width=".75" textLength="70"`
              ) +
              sw(100, 146, 8.5);
          } else if (v === "nts") {
            const gr = "#2f8a52";
            parts +=
              knob(79, 43, 9.5) +
              knob(123, 43, 9.5) +
              knob(101, 62, 9) +
              knob(66, 66, 4.6) +
              led2(101, 30) +
              T(82, 60.5, "DRIVE", 3.8, gr) +
              T(123, 60.5, "LEVEL", 3.8, gr) +
              T(101, 77.5, "TONE", 3.8, gr) +
              T(66, 76, "MIX", 3, gr) +
              T(62, 58.5, "CL", 2.5, gr) +
              T(70.5, 58.5, "OD", 2.5, gr) +
              frame(gr, 0, 96) +
              T(
                100,
                108,
                "TUBE SCREAMER",
                10.5,
                gr,
                'textLength="60" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"'
              ) +
              (dim
                ? ""
                : `<rect x="80" y="113" width="40" height="14" rx="4" fill="#121212"/>` +
                  [93, 107]
                    .map(
                      x =>
                        `<rect x="${x - 5}` +
                        `" y="117.5" width="10" height="5" rx="2.5" fill="#3fe0c8" opacity=".3"/><rect x="${x - 3.5}` +
                        `" y="119" width="7" height="2" rx="1" fill="#7ff5e2"/>`
                    )
                    .join("")) +
              T(100, 133, "NTS", 4.2, gr, 'font-weight="900"') +
              sqsw(138);
          } else if (nine) {
            // the 9-series pedal: a black frame, the brushed nameplate on top, the ridged chrome foot pad below
            const ring = v === "ts9" ? "#d4f0c2" : v === "st9" ? "#123b33" : wh;
            const K =
              v === "ts9"
                ? [
                    [77, 44, 10],
                    [123, 44, 10],
                    [100, 64, 7]
                  ]
                : v === "b"
                  ? [
                      [76, 43, 7.5],
                      [124, 43, 7.5],
                      [100, 58, 7],
                      [78, 73, 7.5],
                      [122, 73, 7.5]
                    ]
                  : [
                      [78, 42, 8.5],
                      [122, 42, 8.5],
                      [78, 70, 8.5],
                      [122, 70, 8.5]
                    ];
            parts +=
              K.map(([x, y, r]) => scale(x, y, r + 2.4, ring, 1)).join("") +
              K.map(([x, y, r]) => knob(x, y, r) + cap(x, y, r)).join("") +
              led2(100, v === "b" ? 31 : 30.5);
            const ink = v === "st9" ? "#123b33" : wh;
            if (v === "ts9")
              parts += T(77, 62, "DRIVE", 4, ink) + T(123, 62, "LEVEL", 4, ink) + T(100, 50.4, "TONE", 3.2, ink);
            if (v === "dx")
              parts +=
                T(78, 55.5, "DRIVE", 3.6, ink) +
                T(122, 55.5, "LEVEL", 3.6, ink) +
                T(78, 83.5, "MODE", 3.6, ink) +
                T(122, 83.5, "TONE", 3.6, ink) +
                T(66.5, 78.5, "TS9", 2.2, ink) +
                T(66.5, 62.5, "+", 3, ink) +
                T(90, 62.5, "HOT", 2.2, ink) +
                T(91, 78.5, "TURBO", 2.2, ink);
            if (v === "b")
              parts +=
                T(76, 33.5, "DRIVE", 3.6, ink) +
                T(124, 33.5, "LEVEL", 3.6, ink) +
                T(100, 69.5, "MIX", 3.4, ink) +
                T(78, 85, "BASS", 3.5, ink) +
                T(122, 85, "TREBLE", 3.5, ink);
            if (v === "st9")
              parts +=
                T(78, 55.5, "DRIVE", 3.6, ink) +
                T(122, 55.5, "LEVEL", 3.6, ink) +
                T(78, 83.5, "MID BOOST", 3.4, ink) +
                T(122, 83.5, "TONE", 3.6, ink);
            if (!dim) {
              extra +=
                `<linearGradient id="${id}np" x1="0" y1="0" x2="0" y2="1">` +
                `<stop offset="0" stop-color="#eceef0"/><stop offset=".55" stop-color="#b8bcc1"/>` +
                `<stop offset="1" stop-color="#dadcdf"/></linearGradient>`;
              let ridges = "";
              for (let y = 131; y < 162; y += 3.2)
                ridges +=
                  `<line x1="66" y1="${y.toFixed(1)}" x2="134" y2="${y.toFixed(1)}` +
                  `" stroke="#7f8389" stroke-width=".9"/><line x1="66" y1="${(y + 1).toFixed(1)}" x2="134" y2="${(y + 1).toFixed(1)}` +
                  `" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/>`;
              const name = {
                ts9: ["TS9", "Tube Screamer"],
                dx: ["TS9DX", "Turbo Tube Screamer"],
                b: ["TS9B", "Bass Tube Screamer"],
                st9: ["ST9", "Super Tube Screamer"]
              }[v];
              const short = name[0].length <= 3;
              parts +=
                `<rect x="60" y="95" width="80" height="71" rx="3" fill="#141414"/><rect x="63" ` +
                `y="98" width="74" height="27" rx="1.5" fill="url(#${id}np)"/>` +
                `<rect x="63" y="128" width="74" height="35" rx="1.5" fill="#c4c7cb"/>${ridges}` +
                T(70, 102.8, "◂OUT", 2.6, "#2a2a2a") +
                T(130, 102.8, "IN◂", 2.6, "#2a2a2a") +
                T(
                  66,
                  117.5,
                  name[0],
                  short ? 12 : 8,
                  "#151515",
                  `font-weight="900" font-style="italic" text-anchor="start" textLength="${short ? 24 : 22}"`
                ) +
                `<line x1="${short ? 93 : 91}` +
                `" y1="110.5" x2="134" y2="110.5" stroke="#151515" stroke-width=".5"/><line x1="${short ? 93 : 91}` +
                `" y1="120.5" x2="134" y2="120.5" stroke="#151515" stroke-width=".5"/>` +
                T(
                  short ? 113.5 : 112.5,
                  118,
                  name[1],
                  short ? 6.5 : 5.8,
                  "none",
                  `font-style="italic" stroke="#151515" stroke-width=".42" textLength="${short ? 39 : 42}"`
                );
            }
          }
          break;
        }
        case "ts10": {
          // the TS10 in the Power Series box, from photos of a real one: light green case, three striped green
          // knobs,
          // a dark banner with the name, the battery door on the left and the black rubber pedal on the right. No
          // maker's name (project rule).
          const ink = "#163a16",
            wh = "#f2f2ee";
          body = `<rect x="54" y="24" width="92" height="148" rx="6"/>`;
          const T = tsT;
          const nums = (x, y, R) => {
            if (dim) return "";
            let s = "";
            for (let i = 0; i <= 10; i += 2) {
              const d = ((135 + i * 27) * Math.PI) / 180;
              s +=
                `<text x="${(x + R * Math.cos(d)).toFixed(1)}" y="${(y + R * Math.sin(d) + 0.9).toFixed(1)}` +
                `" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.2" font-weight="700" fill="${ink}` +
                `">${i}</text>`;
            }
            return s;
          };
          const gk = x => {
            kp.push([x, 54, 8.5]);
            return (
              `<circle cx="${x}" cy="54" r="8.5" fill="${dim ? kc : "#57b04d"}"/>` +
              (dim
                ? ""
                : `<g opacity=".55">` +
                  [-4, 0, 4]
                    .map(
                      o =>
                        `<line x1="${x - 6 + o}" y1="60" x2="${x + 6 + o}" y2="48" stroke="#d9f0c4" stroke-width="1.1"/>`
                    )
                    .join("") +
                  `</g><circle cx="${x}` +
                  `" cy="54" r="8.5" fill="none" stroke="#1d4a1d" stroke-width=".8"/><line x1="${x}" y1="54" x2="${x}` +
                  `" y2="46.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`)
            );
          };
          parts =
            `<rect x="48" y="58" width="6" height="9" rx="1" fill="${metal}"/><rect x="146" y="58" width="6" height="9" rx="1" fill="${metal}` +
            `"/>` +
            T(68, 30.5, "▲OUT", 2.8, ink) +
            T(100, 30.5, "▼DC", 2.8, ink) +
            T(132, 30.5, "▼IN", 2.8, ink) +
            led2ts(100, 38) +
            [74, 100, 126].map(x => nums(x, 54, 12.5) + gk(x)).join("");
          parts += T(74, 72.5, "DRIVE", 3.6, ink) + T(100, 72.5, "TONE", 3.6, ink) + T(126, 72.5, "LEVEL", 3.6, ink);
          if (!dim) {
            let chev = "";
            for (let y = 102; y < 164; y += 5)
              chev += `<path d="M99 ${y + 3} L119 ${y} L139 ${y + 3}" fill="none" stroke="#3a3a3d" stroke-width="1.1"/>`;
            parts +=
              `<rect x="57" y="80" width="86" height="11" rx="1" fill="#3b3e42"/>` +
              T(100, 87.6, "TUBE SCREAMER CLASSIC", 4.6, wh, 'textLength="76" lengthAdjust="spacingAndGlyphs"') +
              `<rect x="57" y="95" width="36" height="72" rx="2" fill="#9ea3a8"/>` +
              T(75, 110, "TS10", 8, "#1c1c1c", 'font-weight="900"') +
              [118, 123, 128, 133]
                .map(y => `<line x1="61" y1="${y}" x2="89" y2="${y}" stroke="#55595e" stroke-width=".6"/>`)
                .join("") +
              T(75, 160, "◂OPEN", 3, "#1c1c1c") +
              `<rect x="96" y="95" width="46" height="74" rx="3" fill="#1c1c1d"/>${chev}`;
          }
          break;
        }
        case "ts5": {
          // the Soundtank TS5, from photos of a real one: wide black plastic body, three small knobs at the back,
          // the green label strip and the big rounded rubber pedal with round bumps. No maker's name (project
          // rule).
          const wh = "#ececec";
          body = `<path d="M52 30 H148 Q160 30 160 42 V148 Q160 174 134 174 H66 Q40 174 40 148 V42 Q40 30 52 30 Z"/>`;
          const T = tsT;
          parts =
            [74, 100, 126]
              .map(x => (dim ? "" : `<circle cx="${x}" cy="47" r="8" fill="#3a3a3d"/>`) + knob(x, 47, 6.3))
              .join("") +
            T(74, 38, "LEVEL", 3.4, wh) +
            T(100, 38, "TONE", 3.4, wh) +
            T(126, 38, "DIST.", 3.4, wh) +
            `<rect x="34" y="70" width="6" height="10" rx="1" fill="${metal}"/><rect x="160" y="70" width="6" height="10" rx="1" fill="${metal}` +
            `"/>`;
          if (!dim) {
            const pd = "#2c2c2f";
            parts +=
              `<rect x="46" y="60" width="108" height="22" rx="2" fill="#5fc046"/>` +
              T(
                91,
                72,
                "TUBESCREAMER",
                8.5,
                "#101010",
                'font-weight="900" textLength="66" lengthAdjust="spacingAndGlyphs"'
              ) +
              T(91, 79, "SOUNDTANK", 3.6, "#101010", 'letter-spacing=".8"') +
              T(140, 76.5, "TS5", 9, "#101010", 'font-weight="900" font-style="italic"') +
              `<rect x="52" y="88" width="96" height="78" rx="16" fill="${pd}" stroke="#141414" stroke-width="1"/>` +
              [
                [76, 112],
                [100, 112],
                [124, 112],
                [76, 140],
                [100, 140],
                [124, 140]
              ]
                .map(
                  ([x, y]) =>
                    `<circle cx="${x}" cy="${y}" r="7" fill="#3c3c40"/><circle cx="${x - 1.8}" cy="${y - 2}` +
                    `" r="2.6" fill="#fff" opacity=".1"/>`
                )
                .join("");
          }
          break;
        }
        case "ts7": {
          // the Tone-Lok TS7, from photos of a real one: silver aluminium case, three recessed silver knobs, the
          // TS9/HOT
          // mode switch, the green TS7 badge and the embossed pedal plate. No maker's name (project rule).
          const ink = "#2a2c2f";
          body = `<rect x="56" y="26" width="88" height="146" rx="6"/>`;
          const T = tsT;
          if (!dim)
            extra =
              `<pattern id="${id}br" width="40" height="2.4" patternUnits="userSpaceOnUse">` +
              `<rect y=".4" width="40" height=".4" fill="#fff" opacity=".22"/>` +
              `<rect x="9" y="1.6" width="20" height=".3" fill="#000" opacity=".08"/></pattern>`;
          parts =
            `<rect x="50" y="60" width="6" height="9" rx="1" fill="${metal}"/><rect x="144" y="60" width="6" height="9" rx="1" fill="${metal}` +
            `"/>` +
            (dim ? "" : `<rect x="56" y="26" width="88" height="146" rx="6" fill="url(#${id}br)"/>`) +
            [74, 100, 126]
              .map(
                x =>
                  (dim
                    ? ""
                    : `<circle cx="${x}" cy="52" r="10.5" fill="#55585d"/><circle cx="${x}" cy="52" ` +
                      `r="10.5" fill="none" stroke="#e8eaec" stroke-width=".6"/>`) +
                  knob(x, 52, 8) +
                  (dim
                    ? ""
                    : `<circle cx="${x}" cy="52" r="8" fill="#d2d5d9"/><circle cx="${x}` +
                      `" cy="52" r="5.5" fill="none" stroke="#9a9ea4" stroke-width=".6"/><line x1="${x}" y1="52" x2="${x}` +
                      `" y2="45" stroke="#1b1b1b" stroke-width="1.3" stroke-linecap="round"/>`)
              )
              .join("") +
            T(100, 31.5, "DC9V", 2.6, ink) +
            T(74, 39, "DRIVE", 3.5, ink) +
            T(100, 39, "TONE", 3.5, ink) +
            T(126, 39, "LEVEL", 3.5, ink) +
            T(100, 70, "MODE", 3, ink) +
            T(86, 77.5, "TS9", 2.8, ink) +
            T(115, 77.5, "HOT", 2.8, ink) +
            (dim
              ? ""
              : `<rect x="92" y="72.5" width="16" height="6" rx="1" fill="#3a3c40"/><rect x="93.5" ` +
                `y="73.5" width="5.5" height="4" rx=".8" fill="#d9dbde"/>`) +
            led2ts(130, 75);
          if (!dim) {
            parts +=
              `<path d="M57 85.5 H143" stroke="#000" stroke-opacity=".3" stroke-width="1"/>` +
              `<rect x="62" y="92" width="22" height="22" rx="1.5" fill="#8cd23c"/>` +
              T(73, 106.5, "TS7", 9, "#141414", 'font-weight="900"') +
              T(113, 106, "TUBESCREAMER", 7, ink, 'font-weight="900" textLength="50" lengthAdjust="spacingAndGlyphs"') +
              T(71, 123, "◂OUT", 3, ink) +
              T(129, 123, "IN◂", 3, ink) +
              `<rect x="64" y="128" width="72" height="38" rx="3" fill="#b5b8bc" stroke="#8a8e93" stroke-width=".8"/><rect ` +
              `x="68" y="132" width="64" height="30" rx="2" fill="none" stroke="#e6e8ea" stroke-width=".6"/>` +
              [
                [68, 132],
                [132, 132],
                [68, 162],
                [132, 162]
              ]
                .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#7d8186"/>`)
                .join("");
          }
          break;
        }
        case "tsmini": {
          // the TS Mini, from photos of a real one: tall narrow green box, small Tone and Level knobs with the
          // light between,
          // the big scalloped Overdrive knob, and the framed pedal with a round stomp switch. No maker's name
          // (project rule).
          const lt = "#f1ead2";
          body = `<rect x="70" y="28" width="60" height="144" rx="5"/>`;
          const T = tsT;
          let fl = "";
          for (let i = 0; i < 10; i++) {
            const t = (i * 36 * Math.PI) / 180;
            fl +=
              `<circle cx="${(100 + 11 * Math.cos(t)).toFixed(1)}" cy="${(74 + 11 * Math.sin(t)).toFixed(1)}` +
              `" r="3.6" fill="${kc}"/>`;
          }
          let hx = "";
          for (let i = 0; i < 6; i++) {
            const t = ((i * 60 + 30) * Math.PI) / 180;
            hx += (i ? " L" : "M") + (100 + 9.5 * Math.cos(t)).toFixed(1) + " " + (147 + 9.5 * Math.sin(t)).toFixed(1);
          }
          parts =
            `<rect x="64" y="62" width="6" height="9" rx="1" fill="${metal}"/><rect x="130" y="62" width="6" height="9" rx="1" fill="${metal}` +
            `"/>` +
            T(100, 33.5, "DC IN", 2.6, lt) +
            knob(84, 46, 5.5) +
            knob(116, 46, 5.5) +
            led2ts(100, 45) +
            T(84, 57, "TONE", 3, lt) +
            T(116, 57, "LEVEL", 3, lt) +
            fl +
            knob(100, 74, 11) +
            (dim ? "" : `<circle cx="100" cy="74" r="7" fill="#000" opacity=".25"/>`) +
            T(100, 93.5, "OVERDRIVE", 3.4, lt) +
            (dim
              ? ""
              : `<path d="M71 98.6 H129" stroke="#000" stroke-opacity=".4" stroke-width="1"/><path ` +
                `d="M71 99.7 H129" stroke="#fff" stroke-opacity=".2" stroke-width=".6"/>` +
                `<path d="M76 111 V104 H124 V111 M76 128 V165 H124 V128" fill="none" stroke="${lt}" stroke-width=".7"/>`) +
            T(76.8, 119.5, "OUTPUT", 2.6, lt, 'transform="rotate(-90 76.8 119.5)"') +
            T(123.2, 119.5, "INPUT", 2.6, lt, 'transform="rotate(90 123.2 119.5)"') +
            T(
              100,
              117,
              "TUBE SCREAMER",
              7.5,
              lt,
              'textLength="40" lengthAdjust="spacingAndGlyphs" font-family="\'Arial Narrow\', Arial, sans-serif"'
            ) +
            (dim
              ? ""
              : `<line x1="82" y1="122.5" x2="92" y2="122.5" stroke="${lt}" stroke-width=".6"/><line ` +
                `x1="108" y1="122.5" x2="118" y2="122.5" stroke="${lt}" stroke-width=".6"/>`) +
            T(100, 124.2, "MINI", 4.2, lt, 'font-weight="900"') +
            `<path d="${hx} Z" fill="${metal}"/><circle cx="100" cy="147" r="6" fill="${dim ? "rgba(128,128,140,.4)" : "#8b9096"}` +
            `"/>` +
            (dim ? "" : `<circle cx="98.5" cy="145.3" r="2.2" fill="#fff" opacity=".3"/>`);
          break;
        }
      }
      break;
    }
    case "bm": {
      // the Big Muff family, each drawn from photos of the real pedal. a.v picks the pedal:
      // mf (Muff Fuzz plug-in), tri (Triangle), triri, ram (Ram's Head), ramri, v3 (V3 and the Op-Amp), oari
      // (Op-Amp reissue),
      // cw (Civil War), sovg (green bubble font), sovt (green tall font), sovb (black Russian), grri (green
      // reissue), nyc,
      // little (XO Little), bass (XO Bass), nano, dlx (Deluxe), bm2, hoof, musket, vd1, supa (Supa Tonebender),
      // fm3.
      // Makers' names, logos, the ram's head and the people's names on some faces are left off on purpose (project
      // rule).
      const v = a.v,
        ink = "#151515",
        red = "#c8242b",
        wh = "#f3f2ee";
      const T = (x, y, t, sz, col, more) => {
        if (dim || t === "") return "";
        more = more || "";
        let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) {
          more = more.replace(/textLength="[\d.]+"/, "").replace(/lengthAdjust="[^"]*"/, "");
          const k = Math.min(1, +m[1] / textW(String(t).replace(/&amp;/g, "&"), sz, "sans"));
          if (k < 1) {
            tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `;
            x = 0;
            y = 0;
          }
        }
        return (
          `<text x="${x}" y="${y}" ${tf}` +
          (/text-anchor/.test(more) ? "" : 'text-anchor="middle"') +
          ` ` +
          (/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"') +
          ` font-size="${sz}" ` +
          (/font-weight/.test(more) ? "" : 'font-weight="700"') +
          ` fill="${col}" ${more}>${t}</text>`
        );
      };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`,
        SER = `font-family="Georgia, 'Times New Roman', serif"`;
      const bled = (x, y, col, r) =>
        dim
          ? ""
          : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}` +
            `" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}` +
            `"/>`;
      const scr = (x, y) =>
        dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="1.7" fill="#9a9da2"/><line x1="${x - 1.1}" y1="${y}" x2="${x + 1.1}` +
            `" y2="${y}" stroke="#55585c" stroke-width=".5"/>`;
      const sj = (x, y) => `<rect x="${x}" y="${y - 4.5}" width="6" height="9" rx="1" fill="${metal}"/>`;
      const tog = (x, y) =>
        `<circle cx="${x}" cy="${y}" r="3" fill="${metal}"/>` +
        (dim
          ? ""
          : `<rect x="${x - 0.9}" y="${y - 7}" width="1.8" height="7" rx=".9" fill="#dfe1e4"/><circle cx="${x}` +
            `" cy="${y - 7}" r="1.2" fill="#f2f3f4"/>`);
      // a black knob with a ridged skirt, a chicken-head pointer, a silver knurled knob, a pale knob with a dark
      // pointer
      const rk = (x, y, r) =>
        knob(x, y, r) +
        (dim
          ? ""
          : `<circle cx="${x}" cy="${y}" r="${(r + 1.3).toFixed(1)}" fill="none" stroke="#000" ` +
            `stroke-width="1.6" stroke-dasharray="1 1" opacity=".55"/>`);
      const ch = (x, y, r) => {
        kp.push([x, y, r]);
        return (
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/><path d="M${x - r * 0.38} ${y + r * 0.15}` +
          ` L${x} ${y - r * 1.4} L${x + r * 0.38} ${y + r * 0.15} Z" fill="${kc}"/>` +
          (dim
            ? ""
            : `<circle cx="${x}" cy="${y}" r="${r}` +
              `" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".7"/><line x1="${x}" y1="${y}` +
              `" x2="${x}" y2="${y - r * 1.25}" stroke="#fff" stroke-opacity=".8" stroke-width="1.3" stroke-linecap="round"/>`)
        );
      };
      const kn = (x, y, r) => {
        kp.push([x, y, r]);
        return (
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${metal}"/>` +
          (dim
            ? ""
            : `<circle cx="${x}" cy="${y}" r="${r - 0.5}` +
              `" fill="none" stroke="#5c6066" stroke-width="1.4" stroke-dasharray=".9 .9"/><circle cx="${x}` +
              `" cy="${y}" r="${(r * 0.62).toFixed(1)}" fill="#e6e8ea"/><line x1="${x}" y1="${y}" x2="${x}` +
              `" y2="${y - r * 0.6}" stroke="#444" stroke-width="1.1" stroke-linecap="round"/>`)
        );
      };
      const pk = (x, y, r) => {
        kp.push([x, y, r]);
        return (
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${kc}"/>` +
          (dim
            ? ""
            : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}` +
              `" fill="#fff" opacity=".4"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * 0.8}" ` +
              `stroke="#222" stroke-width="1.4" stroke-linecap="round"/>`)
        );
      };
      const brushed = () => {
        if (dim) return "";
        extra +=
          `<pattern id="${id}b" width="41" height="3.2" patternUnits="userSpaceOnUse">` +
          `<rect y=".4" width="41" height=".45" fill="#fff" opacity=".16"/>` +
          `<rect x="9" y="2" width="24" height=".4" fill="#000" opacity=".07"/></pattern>`;
        return body.replace(/\/>$/, ` fill="url(#${id}b)"/>`);
      };
      const hammered = () => {
        if (dim) return "";
        extra +=
          `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse">` +
          `<circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/>` +
          `<circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`;
        return body.replace(/\/>$/, ` fill="url(#${id}h)"/>`);
      };
      // a dark lower panel with a round notch at the top that holds the π
      const notch = (x0, y0, w, y1, col, piCol, pr, psz) =>
        dim
          ? ""
          : `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" rx="2.5" fill="${col}"/><circle cx="100" cy="${y0}` +
            `" r="${pr}" fill="${col}"/>` +
            T(100, y0 + psz * 0.36, "π", psz, piCol, `${SER} font-weight="700"`);
      // the hammered Nano box with its printed face
      const nanoBox = (face, rim) => {
        body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
        return (
          hammered() +
          (dim
            ? ""
            : `<rect x="52" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/><rect x="141" ` +
              `y="52" width="7" height="16" rx="2" fill="#2a2a2a"/>` +
              (rim ? body.replace(/\/>$/, ` fill="${rim}"/>`) : "") +
              `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>`)
        );
      };
      const nanoKnobs = (labs, col, kf) => {
        kf = kf || knob;
        return (
          kf(80, 52, 9) +
          kf(120, 52, 9) +
          kf(100, 76, 8.5) +
          T(80, 67.5, labs[0], 3.8, col) +
          T(120, 67.5, labs[1], 3.8, col) +
          T(100, 91, labs[2], 3.8, col)
        );
      };
      switch (v) {
        case "mf": {
          // a small plug-in box: the plug on its side goes straight into the amp
          body = `<rect x="46" y="66" width="104" height="78" rx="6"/>`;
          parts =
            brushed() +
            sj(40, 105) +
            `<rect x="150" y="97" width="11" height="16" rx="2" fill="${metal}"/><rect x="161" ` +
            `y="101.5" width="17" height="7" rx="3.5" fill="${metal}"/>` +
            (dim
              ? ""
              : `<rect x="174" y="102.8" width="4" height="4.4" rx="2" fill="#8b9096"/><line x1="168" ` +
                `y1="101.5" x2="168" y2="108.5" stroke="#8b9096" stroke-width=".8"/>`) +
            knob(76, 96, 11) +
            tog(122, 98) +
            T(54, 76, "INPUT", 3.6, ink, 'text-anchor="start"') +
            T(142, 76, "AMP", 3.6, ink, 'text-anchor="end"') +
            T(98, 131, "MUFF FUZZ", 13, ink, `${BLK} textLength="86"`);
          break;
        }
        case "tri": {
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          // the real Triangle has no light: the on glow sits round the OFF switch and only shows when it is
          // switched on
          parts =
            brushed() +
            sj(34, 40) +
            sj(160, 40) +
            tog(62, 47) +
            (dim ? "" : `<circle class="ledg" cx="62" cy="44" r="6" fill="#ff7a4a" opacity="0"/>`) +
            T(48, 32, "AMPLIFIER", 3.6, ink, 'text-anchor="start"') +
            T(152, 32, "INPUT", 3.6, ink, 'text-anchor="end"') +
            T(62, 56, "OFF", 3.4, ink) +
            knob(100, 50, 11) +
            knob(68, 84, 11) +
            knob(132, 84, 11) +
            T(100, 68.5, "SUSTAIN", 4.2, ink) +
            T(68, 102.5, "VOLUME", 4.2, ink) +
            T(132, 102.5, "TONE", 4.2, ink) +
            T(100, 126, "BIG MUFF", 17, ink, `${SER} font-style="italic" textLength="94"`) +
            T(100, 142, "π", 15, ink, `${SER} font-weight="400"`) +
            sw(100, 157, 9.5);
          break;
        }
        case "triri": {
          parts =
            nanoBox("#d6d6d0") +
            nanoKnobs(["VOL", "SUSTAIN", "TONE"], ink) +
            T(68, 35, "OUT", 3, ink) +
            T(132, 35, "IN", 3, ink) +
            T(100, 102, "TRIANGLE", 4, ink, 'letter-spacing="1.3"') +
            T(100, 116, "BIG MUFF", 12, ink, `${SER} font-style="italic" textLength="64"`) +
            T(100, 130, "π", 11, ink, `${SER} font-weight="400"`) +
            sw(100, 148, 9) +
            bled(119, 148);
          break;
        }
        case "ram": {
          body = `<rect x="36" y="30" width="128" height="138" rx="6"/>`;
          const L = (x, y, t, sz, col, more) =>
            T(x, y, t, sz, col, `${SER} font-style="italic" font-weight="400" ${more || ""}`);
          parts =
            brushed() +
            sj(30, 50) +
            sj(164, 50) +
            scr(43, 37) +
            scr(157, 37) +
            scr(43, 161) +
            scr(157, 161) +
            L(47, 45, "amplifier", 4.4, ink, 'text-anchor="start"') +
            L(153, 45, "input", 4.4, ink, 'text-anchor="end"') +
            L(100, 42, "on", 3.6, ink) +
            rk(66, 64, 11) +
            rk(100, 64, 11) +
            rk(134, 64, 11) +
            L(66, 86, "volume", 5.4, ink) +
            L(100, 86, "tone", 5.4, ink) +
            L(134, 86, "sustain", 5.4, ink) +
            T(100, 117, "BIG MUFF", 19, red, `${SER} font-weight="700" letter-spacing="1" textLength="104"`) +
            T(100, 139, "π", 19, red, `${SER} font-style="italic"`) +
            sw(100, 154, 9.5);
          break;
        }
        case "ramri": {
          const L = (x, y, t, sz, col, more) =>
            T(x, y, t, sz, col, `${SER} font-style="italic" font-weight="400" ${more || ""}`);
          parts =
            nanoBox("#d8d8d2") +
            knob(80, 52, 9) +
            knob(120, 52, 9) +
            knob(100, 76, 8.5) +
            L(80, 68, "volume", 4.4, ink) +
            L(120, 68, "sustain", 4.4, ink) +
            L(100, 92, "tone", 4.4, ink) +
            L(68, 36, "amp", 3.4, ink) +
            L(132, 36, "input", 3.4, ink) +
            T(100, 110, "BIG MUFF", 12, red, `${SER} textLength="66"`) +
            T(100, 126, "π", 13, red, `${SER} font-style="italic"`) +
            sw(100, 147, 9) +
            bled(119, 147);
          break;
        }
        case "v3":
        case "nyc": {
          // the late-1970s look, also the NYC reissue: an outlined knob box, red name between red lines, π in the
          // black panel's notch
          const nyc = v === "nyc";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts =
            brushed() +
            sj(34, 40) +
            sj(160, 40) +
            (dim
              ? ""
              : `<rect x="46" y="36" width="108" height="51" rx="3" fill="none" stroke="${ink}" stroke-width=".9"/>`) +
            T(48, 31.5, "AMPLIFIER", 3.4, ink, 'text-anchor="start"') +
            T(152, 31.5, "INPUT", 3.4, ink, 'text-anchor="end"') +
            (nyc ? "" : T(100, 31.5, "OFF ON", 3.4, ink)) +
            knob(68, 57, 10) +
            knob(100, 57, 10) +
            knob(132, 57, 10) +
            (nyc ? bled(84, 57) : "") +
            T(68, 79.5, "VOLUME", 4.2, ink) +
            T(100, 79.5, "TONE", 4.2, ink) +
            T(132, 79.5, "SUSTAIN", 4.2, ink) +
            (dim
              ? ""
              : `<rect x="46" y="92" width="108" height="1.6" fill="${red}"/><rect x="46" y="117" width="108" height="1.6" fill="${red}` +
                `"/>`) +
            T(100, 113, "BIG MUFF", 20, "none", `${BLK} stroke="${red}" stroke-width="1" textLength="104"`) +
            notch(40, 132, 120, 172, "#141414", red, 11, 14) +
            sw(100, 156, 9);
          break;
        }
        case "oari": {
          const or = "#f08a24";
          parts =
            nanoBox(or, "#c9c9c4") +
            (dim
              ? ""
              : `<rect x="63" y="27" width="74" height="70" rx="3.5" fill="#141414"/><rect x="65.5" ` +
                `y="29.5" width="69" height="65" rx="2.5" fill="none" stroke="${or}" stroke-width=".8"/>`) +
            nanoKnobs(["VOL", "SUSTAIN", "TONE"], wh) +
            T(77, 92, "OpAMP", 4.4, wh) +
            tog(122, 90) +
            T(128, 87, "ON", 2.6, wh, 'text-anchor="start"') +
            T(128, 94.5, "OFF", 2.6, wh, 'text-anchor="start"') +
            T(100, 113, "BIG MUFF", 12, wh, `${BLK} textLength="64"`) +
            notch(100 - 1, 124, 2, 125, "#141414", or, 8.5, 11) +
            sw(100, 148, 9) +
            bled(119, 148);
          break;
        }
        case "cw": {
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts =
            sj(34, 40) +
            sj(160, 40) +
            knob(100, 45, 10) +
            knob(66, 70, 10) +
            knob(134, 70, 10) +
            bled(100, 72, null, 2) +
            T(100, 62, "SUSTAIN", 4, ink) +
            T(66, 87, "VOLUME", 4, ink) +
            T(134, 87, "TONE", 4, ink) +
            (dim ? "" : `<rect x="44" y="96" width="112" height="72" rx="3" fill="#3f5d86"/>`) +
            T(
              100,
              121,
              "BIG MUFF",
              17,
              "none",
              `font-family="Stencil, 'Arial Black', Arial, sans-serif" font-weight="900" stroke="#e7ebf0" stroke-width=".9" textLength="96"`
            ) +
            T(100, 138, "π", 14, "none", `${SER} font-weight="700" stroke="#e7ebf0" stroke-width=".9"`) +
            sw(100, 155, 9);
          break;
        }
        case "sovg":
        case "sovt": {
          const tall = v === "sovt",
            dk = "#1e2a1a",
            nm = "#2e3a48";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts =
            sj(34, 40) +
            sj(160, 40) +
            knob(100, 45, 10) +
            knob(66, 70, 10) +
            knob(134, 70, 10) +
            bled(100, 72, null, 2) +
            (tall
              ? T(100, 62, "distortion", 4.4, dk, 'font-weight="400"') +
                T(66, 87, "volume", 4.4, dk, 'font-weight="400"') +
                T(134, 87, "tone", 4.4, dk, 'font-weight="400"')
              : T(100, 62, "DISTORTION", 4, dk) + T(66, 87, "VOLUME", 4, dk) + T(134, 87, "TONE", 4, dk)) +
            (tall
              ? T(
                  100,
                  132,
                  "BIG MUFF π",
                  30,
                  nm,
                  `font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-weight="400" textLength="100"`
                )
              : T(
                  100,
                  118,
                  "BIG MUFF",
                  18,
                  nm,
                  `font-family="'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="900" textLength="100"`
                ) +
                T(
                  100,
                  139,
                  "-π",
                  17,
                  nm,
                  `font-family="'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="900"`
                )) +
            sw(100, 156, 9);
          break;
        }
        case "sovb": {
          const yl = "#f0c22e";
          body = `<rect x="40" y="22" width="120" height="150" rx="5"/>`;
          parts =
            sj(34, 40) +
            sj(160, 40) +
            T(48, 31.5, "OUTPUT", 3.4, yl, 'text-anchor="start"') +
            T(152, 31.5, "INPUT", 3.4, yl, 'text-anchor="end"') +
            ch(100, 48, 9.5) +
            ch(66, 72, 9.5) +
            ch(134, 72, 9.5) +
            bled(100, 76, null, 2) +
            T(100, 66, "SUSTAIN", 4, yl) +
            T(66, 90, "VOLUME", 4, yl) +
            T(134, 90, "TONE", 4, yl) +
            T(100, 118, "BIG MUFF", 17, yl, `${BLK} textLength="98"`) +
            T(100, 138, "π", 16, yl, `${SER} font-weight="700"`) +
            sw(100, 156, 9);
          break;
        }
        case "grri": {
          parts =
            nanoBox(a.c) +
            nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink) +
            T(100, 100, "ОВЕРДРАЙВ", 3.8, ink, 'letter-spacing=".8"') +
            T(100, 113, "BIG MUFF", 12, ink, `${BLK} textLength="68"`) +
            T(100, 134, "π", 22, ink, `${SER} font-weight="700"`) +
            sw(100, 151, 8.5) +
            bled(119, 151);
          break;
        }
        case "little":
        case "bass": {
          // the small die-cast box
          body = `<rect x="54" y="30" width="92" height="140" rx="6"/>`;
          parts = hammered() + sj(48, 48) + sj(146, 48);
          if (v === "little") {
            parts +=
              (dim
                ? ""
                : `<rect x="60" y="36" width="80" height="45" rx="3" fill="none" stroke="${ink}" stroke-width=".8"/>`) +
              knob(74, 53, 8.5) +
              knob(100, 53, 8.5) +
              knob(126, 53, 8.5) +
              T(74, 72.5, "SUSTAIN", 3.5, ink) +
              T(100, 72.5, "TONE", 3.5, ink) +
              T(126, 72.5, "VOLUME", 3.5, ink) +
              T(94, 93, "LITTLE", 6.5, red, `${BLK} textLength="30"`) +
              bled(118, 90.5) +
              T(100, 110, "BIG MUFF", 13, red, `${BLK} textLength="78"`) +
              notch(57, 121, 86, 167, "#141414", red, 9, 12) +
              sw(100, 148, 9);
          } else {
            const lime = "#b6e23c";
            parts +=
              (dim ? "" : `<rect x="59" y="35" width="82" height="130" rx="3" fill="${lime}"/>`) +
              knob(74, 52, 8.5) +
              knob(100, 52, 8.5) +
              knob(126, 52, 8.5) +
              T(74, 70, "VOLUME", 3.4, ink) +
              T(100, 70, "TONE", 3.4, ink) +
              T(126, 70, "SUSTAIN", 3.4, ink) +
              tog(100, 87) +
              T(92, 88, "NORM", 3, ink, 'text-anchor="end"') +
              T(108, 88, "DRY", 3, ink, 'text-anchor="start"') +
              T(100, 78.5, "BASS BOOST", 2.8, ink) +
              T(78, 105, "bass", 9, ink, 'font-weight="700"') +
              T(89, 121, "BIG MUFF", 11, "#141414", `${BLK} textLength="54"`) +
              T(129, 124, "π", 24, ink, `${SER} font-weight="700"`) +
              sw(100, 149, 9) +
              bled(121, 149);
          }
          break;
        }
        case "nano": {
          parts =
            nanoBox("#f1efea", "#dcd9d2") +
            nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink) +
            T(65, 56, "AMP", 3, ink, 'transform="rotate(-90 65 56)"') +
            T(135, 56, "INPUT", 3, ink, 'transform="rotate(90 135 56)"') +
            T(100, 101, "Nano", 8, red, `${SER} font-style="italic"`) +
            T(100, 114, "BIG MUFF", 12, red, `${BLK} textLength="66"`) +
            notch(63, 124, 74, 171, "#141414", red, 8.5, 11) +
            sw(100, 148, 9) +
            bled(119, 148);
          break;
        }
        case "dlx": {
          body = `<rect x="20" y="44" width="160" height="122" rx="6"/>`;
          const K = [
            ["VOLUME", 38],
            ["TONE", 62],
            ["SUSTAIN", 86],
            ["ATTACK", 110],
            ["GATE", 134]
          ];
          parts =
            sj(14, 70) +
            sj(180, 70) +
            (dim
              ? ""
              : `<rect x="25" y="49" width="150" height="112" rx="3" fill="#141414"/><rect x="27.5" ` +
                `y="51.5" width="145" height="107" rx="2.5" fill="none" stroke="${red}" stroke-width=".9"/>`) +
            K.map(([t, x]) => knob(x, 69, 7.5) + T(x, 83, t, 3.3, wh)).join("") +
            T(160, 57.5, "LEVEL", 3, wh) +
            knob(160, 67, 7) +
            knob(160, 92, 7) +
            T(160, 105, "FREQ", 3.2, wh) +
            T(160, 80.5, "MIDS", 3, red) +
            tog(40, 103) +
            T(40, 94, "BASS BOOST", 2.8, wh) +
            T(40, 112, "NORMAL", 2.8, wh) +
            tog(136, 103) +
            T(136, 94, "HIGH", 2.8, wh) +
            T(136, 112, "LOW", 2.8, wh) +
            T(144, 104, "Q", 3.4, wh) +
            T(100, 100, "deluxe", 7, wh, 'font-weight="400"') +
            T(100, 117, "BIG MUFF", 13, "none", `${BLK} stroke="${red}" stroke-width=".9" textLength="58"`) +
            T(100, 132, "π", 12, red, `${SER} font-weight="700"`) +
            bled(64, 128, "#f4f4f4") +
            bled(136, 128) +
            sw(64, 145, 9) +
            sw(136, 145, 9) +
            T(64, 159, "MIDS", 3, wh) +
            T(136, 159, "BYPASS", 3, wh);
          break;
        }
        case "bm2": {
          parts =
            nanoBox("#c22a2e") +
            (dim
              ? ""
              : `<path d="M64 100 Q76 92 70 82 M136 104 Q124 96 131 86 M64 140 Q74 126 66 116 M136 ` +
                `136 Q126 124 134 114 M68 166 Q84 156 100 162 Q116 168 132 158" fill="none" stroke="#141414" stroke-width=".9"/>`) +
            nanoKnobs(["VOLUME", "SUSTAIN", "TONE"], ink, rk) +
            T(100, 101, "DUAL OP-AMP", 4, ink) +
            T(100, 115, "BIG MUFF", 12.5, "none", `${BLK} stroke="#141414" stroke-width=".85" textLength="66"`) +
            T(100, 133, "2", 15, wh, `${BLK}`) +
            sw(100, 151, 8.5) +
            bled(119, 151, "#ffd23a");
          break;
        }
        case "hoof": {
          const dk = "#2a1d08";
          body = `<rect x="56" y="28" width="88" height="144" rx="6"/>`;
          parts =
            sj(50, 60) +
            sj(144, 60) +
            ch(78, 54, 9) +
            ch(122, 54, 9) +
            ch(100, 80, 8.5) +
            bled(100, 44, "#46e06a", 2) +
            T(78, 71, "level", 4.6, dk, `${SER} font-weight="400"`) +
            T(122, 71, "fuzz", 4.6, dk, `${SER} font-weight="400"`) +
            T(100, 96, "tone", 4.6, dk, `${SER} font-weight="400"`) +
            T(100, 121, "HOOF", 21, dk, `${SER} font-weight="700" letter-spacing="1.5" textLength="60"`) +
            T(100, 132, "fuzz", 7.5, dk, `${SER} font-style="italic" font-weight="400"`) +
            sw(100, 152, 9.5);
          break;
        }
        case "musket": {
          body = `<rect x="56" y="22" width="88" height="152" rx="10"/>`;
          parts =
            sj(50, 48) +
            sj(144, 48) +
            pk(72, 42, 7) +
            pk(100, 42, 7) +
            pk(128, 42, 7) +
            pk(72, 68, 7) +
            pk(100, 68, 7) +
            pk(128, 68, 7) +
            T(72, 54.5, "PRE", 3.2, wh) +
            T(100, 54.5, "MIDS", 3.2, wh) +
            T(128, 54.5, "FOCUS", 3.2, wh) +
            T(72, 80.5, "FUZZ", 3.2, wh) +
            T(100, 80.5, "TONE", 3.2, wh) +
            T(128, 80.5, "VOL", 3.2, wh) +
            (dim
              ? ""
              : `<path d="M61 130 V112 L73 98 L82 107 L97 88 L111 103 L121 94 L139 112 V130 Z" fill="#ecebe6"/><path ` +
                `d="M97 88 L101 93 L97 92 L93 95 Z M121 94 L124 98 L120 97 Z" fill="#fff"/>`) +
            T(100, 124, "MUSKET", 15, "#141414", `${SER} font-weight="700" textLength="70"`) +
            (dim
              ? ""
              : `<circle cx="84" cy="141" r="2.6" fill="none" stroke="#ecebe6" stroke-width=".9"/><circle ` +
                `cx="116" cy="141" r="2.6" fill="none" stroke="#ecebe6" stroke-width=".9"/>`) +
            bled(84, 141, "#ff3b3b", 1.3) +
            bled(116, 141, "#ff3b3b", 1.3) +
            sw(100, 156, 9);
          break;
        }
        case "vd1": {
          const vr = "#d3322c";
          body = `<rect x="44" y="24" width="112" height="148" rx="4"/>`;
          parts =
            brushed() +
            sj(38, 46) +
            sj(156, 46) +
            scr(48.5, 50) +
            scr(151.5, 50) +
            scr(48.5, 150) +
            scr(151.5, 150) +
            (dim
              ? ""
              : `<path d="M53 30 H84 L88 36 H112 L116 30 H147 V84 H53 Z" fill="#232427"/><rect x="62" ` +
                `y="128" width="76" height="40" rx="2" fill="#232427"/>`) +
            T(70, 36, "OUTPUT", 3.2, wh) +
            T(130, 36, "INPUT", 3.2, wh) +
            knob(70, 55, 9.5) +
            knob(100, 55, 9.5) +
            knob(130, 55, 9.5) +
            bled(85, 65, null, 1.8) +
            T(70, 77, "LEVEL", 4.2, wh) +
            T(100, 77, "TONE", 4.2, wh) +
            T(130, 77, "SUSTAIN", 4.2, wh) +
            T(100, 101, "VINTAGE", 14, vr, `${BLK} textLength="64"`) +
            T(100, 117, "DISTORTION", 14, vr, `${BLK} textLength="100"`) +
            T(100, 124.5, "DISTORTION / SUSTAINER", 4.2, vr) +
            sw(100, 142, 7.5) +
            T(100, 160, "MODEL VD1", 4.8, wh);
          break;
        }
        case "supa": {
          const pu = "#4c2a7c",
            pi = "#e2447a";
          body = `<rect x="58" y="22" width="84" height="154" rx="16"/>`;
          const tab = (x, y, t) =>
            dim
              ? ""
              : `<rect x="${x - 13}" y="${y - 5}" width="26" height="7" rx="1.5" fill="${pu}"/>` + T(x, y, t, 3.6, pi);
          parts =
            sj(64, 18).replace('height="9"', 'height="6"') +
            sj(130, 18).replace('height="9"', 'height="6"') +
            T(78, 31, "INSTRUMENT", 3, pu) +
            T(122, 31, "AMPLIFIER", 3, pu) +
            kn(78, 48, 8) +
            kn(122, 48, 8) +
            kn(100, 78, 8) +
            tab(78, 64, "SUSTAIN") +
            tab(122, 64, "VOLUME") +
            tab(100, 94, "TONE") +
            T(78, 110, "SUPA", 7.5, pu, `${BLK} textLength="22"`) +
            T(
              78,
              136,
              "TONE",
              18,
              pi,
              `font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-weight="400" textLength="30"`
            ) +
            (dim
              ? ""
              : `<text x="0" y="0" text-anchor="start" font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-size="12" fill="${pi}` +
                `" transform="translate(97 136) rotate(-62) scale(.9 1)">BENDER</text>`) +
            sw(100, 156, 8);
          break;
        }
        case "fm3": {
          body = `<rect x="24" y="60" width="152" height="100" rx="5"/>`;
          const X = [52, 76, 100, 124, 148];
          parts =
            sj(176, 106) +
            sj(176, 128) +
            X.map(x => knob(x, 74, 7)).join("") +
            ["VOLUME", "TONE", "VOLUME", "TONE", "SUSTAIN"].map((t, i) => T(X[i], 88, t, 3, wh)).join("") +
            (dim
              ? ""
              : `<path d="M44 91.5 H84 M92 91.5 H156" stroke="${wh}" stroke-width=".5" opacity=".7"/><rect ` +
                `x="24" y="99" width="152" height="46" fill="#2b2c2f"/>`) +
            T(64, 95.5, "BOOSTER", 2.8, wh) +
            T(124, 95.5, "FUZZ", 2.8, wh) +
            T(60, 106, "BOOSTER/FUZZ", 3.4, wh, 'font-weight="400"') +
            sw(60, 119, 6.5) +
            T(140, 106, "NORMAL/EFFECT", 3.4, wh, 'font-weight="400"') +
            sw(140, 125, 6.5) +
            T(100, 121, "FM-3", 5, wh) +
            T(100, 136, "FUZZ MASTER", 10, wh, `${BLK} textLength="62"`) +
            T(172, 109, "IN PUT ▸", 3, wh, 'text-anchor="end"') +
            T(172, 131, "OUT PUT ▸", 3, wh, 'text-anchor="end"');
          break;
        }
      }
      break;
    }
    case "ff": {
      // the Fuzz Face family, each drawn from photos of the real pedal. a.v picks the pedal:
      // round full size: arb, dallas, crest, arb90, jdf2, jhf1, jbf3b, ejf1; round minis: ffm1, ffm2, ffm3, ffm4,
      // ffm6;
      // boxes: m173 (Classic 108), sun (Sun Face), f69 ('69).
      // The real layout: jacks on a flat strip at the top, Volume on the left and Fuzz on the right like two eyes,
      // the name curving
      // between them, a ribbed rubber pad over the lower half with the switch on it, and on the old ones a curved
      // plate at the bottom.
      // Makers' names, the plate's wording and people's names on the faces are left off on purpose (project rule).
      const v = a.v,
        ink0 = "#151515",
        wh = "#f3f2ee";
      const T = (x, y, t, sz, col, more) => {
        if (dim || t === "") return "";
        more = more || "";
        let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) {
          more = more.replace(/textLength="[\d.]+"/, "");
          const k = Math.min(1, +m[1] / textW(String(t), sz, "sans"));
          if (k < 1) {
            tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `;
            x = 0;
            y = 0;
          }
        }
        return (
          `<text x="${x}" y="${y}" ${tf}` +
          (/text-anchor/.test(more) ? "" : 'text-anchor="middle"') +
          ` ` +
          (/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"') +
          ` font-size="${sz}" ` +
          (/font-weight/.test(more) ? "" : 'font-weight="700"') +
          ` fill="${col}" ${more}>${t}</text>`
        );
      };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`,
        SER = `font-family="Georgia, 'Times New Roman', serif"`;
      const bled = (x, y, col, r) =>
        dim
          ? ""
          : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}` +
            `" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}` +
            `"/>`;
      const hammered = op => {
        if (dim) return "";
        extra +=
          `<pattern id="${id}h" width="13" height="11" patternUnits="userSpaceOnUse">` +
          [
            [2, 2, 1.5, 1],
            [7.5, 1.2, 1.1, 0],
            [11, 4.5, 1.6, 1],
            [4.5, 6, 1.3, 0],
            [9, 8.8, 1.2, 1],
            [1.4, 9.5, 1, 0],
            [6.5, 4, 0.8, 1],
            [12, 9.8, 0.9, 0]
          ]
            .map(
              ([x, y, r, w]) =>
                `<circle cx="${x}" cy="${y}" r="${r}" fill="${w ? "#fff" : "#000"}" opacity="${((w ? 0.13 : 0.1) * (op || 1)).toFixed(3)}` +
                `"/>`
            )
            .join("") +
          `</pattern>`;
        return body.replace(/\/>$/, ` fill="url(#${id}h)"/>`);
      };
      // a black knob top on a chrome skirt with number ticks, as on every Fuzz Face
      const sk = (x, y, r, top) => {
        kp.push([x, y, r + 3]);
        let t = "";
        if (!dim)
          for (let i = 0; i < 11; i++) {
            const g = ((-135 + i * 27) * Math.PI) / 180,
              r1 = r + 1.2,
              r2 = r + 2.8;
            t +=
              `<line x1="${(x + Math.sin(g) * r1).toFixed(1)}" y1="${(y - Math.cos(g) * r1).toFixed(1)}` +
              `" x2="${(x + Math.sin(g) * r2).toFixed(1)}" y2="${(y - Math.cos(g) * r2).toFixed(1)}" stroke="#55595e" stroke-width=".6"/>`;
          }
        const tc = dim ? kc : top || kc;
        return (
          `<circle cx="${x}" cy="${y}" r="${r + 3.4}" fill="${metal}"/>` +
          t +
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${tc}"/>` +
          (dim
            ? ""
            : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.32}" fill="#fff" opacity="${tc === "#f1efe8" ? 0.5 : 0.16}` +
              `"/><line x1="${x}" y1="${y}" x2="${(x - r * 0.55).toFixed(1)}" y2="${(y - r * 0.55).toFixed(1)}` +
              `" stroke="${tc === "#f1efe8" ? "#333" : "#fff"}" stroke-opacity=".8" stroke-width="1.4" stroke-linecap="round"/>`)
        );
      };
      const round = {
        arb: { ink: ink0, plate: "#ece3c6", io: 1 },
        dallas: { ink: ink0, plate: "#ece3c6", io: 1 },
        crest: { ink: ink0, plate: "#ece3c6", io: 1 },
        arb90: { ink: wh, plate: "#c9ccd1", io: 1 },
        jdf2: { ink: ink0 },
        jhf1: { ink: ink0 },
        jbf3b: { ink: "#d9b24a" },
        ejf1: { ink: ink0 },
        ffm1: { ink: wh, mini: 1 },
        ffm2: { ink: wh, mini: 1 },
        ffm3: { ink: wh, mini: 1 },
        ffm4: { ink: wh, mini: 1 },
        ffm6: { ink: wh, mini: 1, top: "#f1efe8" }
      }[v];
      if (round) {
        const s = round.mini ? 56 / 72 : 1,
          X = x => +(100 + (x - 100) * s).toFixed(1),
          Y = y => +(102 + (y - 102) * s).toFixed(1),
          R = 72 * s,
          ink = round.ink;
        const pad = dim ? "rgba(128,128,140,.3)" : "#151515";
        body = `<circle cx="100" cy="102" r="${R.toFixed(1)}"/>`;
        // the ribbed rubber pad: a rounded wedge from between the eyes down to the rim, ribs fanning out from its
        // top
        const padD =
          `M${X(92)} ${Y(90)} Q${X(100)} ${Y(81)} ${X(108)} ${Y(90)} L${X(156)} ${Y(160)} L${X(156)}` +
          ` ${Y(186)} L${X(44)} ${Y(186)} L${X(44)} ${Y(160)} Z`;
        extra +=
          `<clipPath id="${id}c"><circle cx="100" cy="102" r="${(R - 1.2).toFixed(1)}"/>` +
          `</clipPath><clipPath id="${id}p"><path d="${padD}"/></clipPath>`;
        let ribs = "";
        if (!dim)
          for (let k = -13; k <= 13; k++)
            ribs +=
              `<line x1="${X(100 + k * 0.6)}" y1="${Y(86)}" x2="${X(100 + k * 5)}" y2="${Y(186)}" stroke="#3a3a3a" stroke-width="${(1.1 * s).toFixed(2)}` +
              `"/>`;
        const plate = round.plate
          ? `<path d="M${X(62)} ${Y(150)} Q${X(100)} ${Y(170)} ${X(138)} ${Y(150)} L${X(144)} ${Y(162)}` +
            ` Q${X(100)} ${Y(184)} ${X(56)} ${Y(162)} Z" fill="${dim ? "rgba(128,128,140,.35)" : round.plate}` +
            `"/>` +
            (dim
              ? ""
              : `<path d="M${X(62)} ${Y(150)} Q${X(100)} ${Y(170)} ${X(138)} ${Y(150)}" fill="none" ` +
                `stroke="#000" stroke-opacity=".25" stroke-width=".8"/>`)
          : "";
        const jk = x =>
          `<rect x="${X(x - 4.5)}" y="${Y(25)}" width="${(9 * s).toFixed(1)}" height="${(7 * s).toFixed(1)}` +
          `" rx="1.2" fill="${metal}"/>` +
          (dim ? "" : `<circle cx="${X(x)}" cy="${Y(28.5)}" r="${(2 * s).toFixed(1)}" fill="#2a2a2a"/>`);
        const io = round.io ? ["IN", "OUT"] : ["OUT", "IN"];
        // the name curves over the gap between the two knobs; each letter is placed on the arc by hand
        const arcText = (str, sz, col, x0, x1, yE, yC) => {
          if (dim) return "";
          const q = t => [
            (1 - t) ** 2 * x0 + 2 * (1 - t) * t * 100 + t * t * x1,
            (1 - t) ** 2 * yE + 2 * (1 - t) * t * yC + t * t * yE
          ];
          const pts = [],
            N = 120;
          let L = 0;
          for (let n = 0; n <= N; n++) {
            const pt = q(n / N);
            if (n) L += Math.hypot(pt[0] - pts[n - 1][0], pt[1] - pts[n - 1][1]);
            pts.push([...pt, L]);
          }
          const ws = [...str].map(ch => textW(ch, sz, "sans") * 1.12 + sz * 0.06),
            W = ws.reduce((x, y) => x + y, 0);
          let at = (L - W) / 2,
            out = "";
          ws.forEach((w, n) => {
            const want = at + w / 2;
            at += w;
            const ch = str[n];
            if (ch === " ") return;
            let m = pts.findIndex(pt => pt[2] >= want);
            if (m < 1) m = 1;
            const [ax, ay] = pts[m - 1],
              [bx, by] = pts[m],
              g = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
            out +=
              `<text x="0" y="0" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${g.toFixed(1)}` +
              `)" text-anchor="middle" font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900" font-size="${sz.toFixed(2)}` +
              `" fill="${col}">${ch}</text>`;
          });
          return out;
        };
        const name =
          a.v === "ffm6"
            ? arcText("BAND OF GYPSYS", 4.5 * s, ink, X(77), X(123), Y(66), Y(45))
            : arcText("FUZZ FACE", 6.2 * s, ink, X(79), X(121), Y(67), Y(45));
        parts =
          hammered(round.mini ? 0.8 : 1) +
          (dim
            ? ""
            : `<circle cx="100" cy="102" r="${(R - 0.6).toFixed(1)}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>`) +
          jk(80) +
          jk(120) +
          (dim
            ? ""
            : `<path d="M${X(70)} ${Y(42)} H${X(130)}" stroke="#000" stroke-opacity=".18" stroke-width="${(0.8 * s).toFixed(2)}` +
              `"/>`) +
          T(X(80), Y(39.5), io[0], +(4 * s).toFixed(2), ink) +
          T(X(120), Y(39.5), io[1], +(4 * s).toFixed(2), ink) +
          `<g clip-path="url(#${id}c)"><path d="${padD}" fill="${pad}"/><g clip-path="url(#${id}` +
          `p)">${ribs}</g>${plate}</g>` +
          sk(X(64), Y(77), +(9.5 * s).toFixed(1), round.top) +
          sk(X(136), Y(77), +(9.5 * s).toFixed(1), round.top) +
          name +
          T(X(57), Y(100), "VOLUME", +(4 * s).toFixed(2), ink) +
          T(X(143), Y(100), "FUZZ", +(4 * s).toFixed(2), ink) +
          (round.mini ? bled(X(100), Y(76), "#ff3b3b", 2.4) : "") +
          (dim ? "" : `<circle cx="100" cy="${Y(128)}" r="${(11 * s).toFixed(1)}" fill="#0c0c0c"/>`) +
          sw(100, Y(128), +(8 * s).toFixed(1)) +
          (v === "arb" && !dim
            ? `<circle class="ledg" cx="100" cy="${Y(128)}" r="15" fill="#ff7a4a" opacity="0"/>`
            : "");
      } else if (v === "m173") {
        // the larger hammertone box: two big knobs, the power light and Buffer button between them, the name along
        // the bottom
        body = `<rect x="54" y="26" width="92" height="148" rx="7"/>`;
        const big = (x, y) => {
          kp.push([x, y, 13]);
          return (
            `<circle cx="${x}" cy="${y}" r="13" fill="${kc}"/>` +
            (dim
              ? ""
              : `<circle cx="${x}" cy="${y}` +
                `" r="13" fill="none" stroke="#000" stroke-width="1.6" stroke-dasharray="1.2 1.2" opacity=".6"/><circle cx="${x - 4}` +
                `" cy="${y - 4}" r="4.5" fill="#fff" opacity=".16"/><line x1="${x}" y1="${y - 2}" x2="${x}` +
                `" y2="${y - 11}" stroke="#f2f2ee" stroke-width="1.8" stroke-linecap="round"/>`)
          );
        };
        parts =
          hammered(1.2) +
          `<rect x="68" y="21" width="10" height="6" rx="1" fill="${metal}"/><rect x="122" y="21" width="10" height="6" rx="1" fill="${metal}` +
          `"/>` +
          T(76, 44, "OUTPUT", 4, ink0) +
          T(124, 44, "INPUT", 4, ink0) +
          big(76, 61) +
          big(124, 61) +
          T(76, 82, "VOLUME", 4, ink0) +
          T(124, 82, "FUZZ", 4, ink0) +
          T(100, 44, "POWER", 3.6, ink0) +
          bled(100, 52, "#ff3b3b", 2) +
          (dim ? "" : `<circle cx="100" cy="62" r="3.6" fill="#d9eeea" stroke="#5c6066" stroke-width=".7"/>`) +
          T(100, 72, "BUFFER", 3.6, ink0) +
          (dim ? "" : `<circle cx="100" cy="128" r="2.6" fill="#c9ccd1"/>`) +
          sw(100, 146, 10) +
          T(
            100,
            167,
            "CLASSIC 108 FUZZ",
            7,
            ink0,
            `font-weight="400" textLength="78" font-family="'Arial Narrow', Arial, Helvetica, sans-serif"`
          );
      } else if (v === "sun") {
        // the small gold box: two knobs marked V and F, a red sunburst in the middle, the name in red low on the
        // left
        const red = dim ? "rgba(128,128,140,.35)" : "#b3262a";
        body = `<rect x="62" y="28" width="76" height="144" rx="6"/>`;
        let rays = "";
        for (let i = 0; i < 16; i++) {
          const g = (i * Math.PI) / 8,
            x1 = 100 + Math.cos(g) * 9,
            y1 = 97 + Math.sin(g) * 9,
            x2 = 100 + Math.cos(g) * 26,
            y2 = 97 + Math.sin(g) * 26;
          rays +=
            `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}` +
            `" stroke="${red}" stroke-width="${i % 2 ? 1.4 : 2.6}"/>`;
        }
        extra += `<clipPath id="${id}s"><rect x="76" y="73" width="48" height="48"/></clipPath>`;
        parts =
          `<rect x="70" y="22" width="9" height="7" rx="1" fill="${metal}"/><rect x="121" y="22" width="9" height="7" rx="1" fill="${metal}` +
          `"/>` +
          knob(81, 50, 10) +
          knob(119, 50, 10) +
          T(70, 72, "V", 6, "#2a1d08", SER) +
          T(130, 72, "F", 6, "#2a1d08", SER) +
          `<rect x="76" y="73" width="48" height="48" fill="none" stroke="${red}` +
          `" stroke-width="1.6"/><g clip-path="url(#${id}s)">${rays}</g>` +
          `<circle cx="100" cy="97" r="7.5" fill="${dim ? "rgba(128,128,140,.35)" : "#e9c25a"}" stroke="${red}` +
          `" stroke-width="1.6"/>` +
          sw(108, 146, 9) +
          T(78, 141, "SUN", 7.5, "#b3262a", BLK) +
          T(78, 151, "FACE", 7.5, "#b3262a", `${BLK} textLength="21"`);
      } else if (v === "f69") {
        // the red box: four knobs in a row across the top, the big '69 in the middle, a light and the switch below
        body = `<rect x="60" y="28" width="80" height="144" rx="7"/>`;
        const X = [70, 90, 110, 130];
        parts =
          `<rect x="70" y="22" width="9" height="7" rx="1" fill="${metal}"/><rect x="121" y="22" width="9" height="7" rx="1" fill="${metal}` +
          `"/>` +
          X.map(x => knob(x, 52, 7.2)).join("") +
          ["VOLUME", "BIAS", "CONTOUR", "FUZZ"].map((t, i) => T(X[i], 41, t, 3, wh, `textLength="17"`)).join("") +
          T(100, 106, "'69", 30, wh, `${SER} font-style="italic"`) +
          bled(100, 128, "#ff3b3b", 2.4) +
          sw(100, 150, 10);
      }
      break;
    }
    case "coffin": {
      // the early Tone Bender case, narrow at the top, widest by the knobs, long and tapering to the switch
      body =
        `<path d="M72 22 H128 Q131 22 133 25 L156 74 Q157 77 157 80 L150 172 Q150 176 146 176 ` +
        `H56 Q52 176 52 172 L43 80 Q43 77 44 74 L67 25 Q69 22 72 22 Z"/>`;
      parts =
        (dim
          ? ""
          : `<rect x="76" y="15" width="9" height="9" rx="2" fill="#151515"/><rect x="115" y="15" ` +
            `width="9" height="9" rx="2" fill="#151515"/>`) +
        knob(78, 98, 10) +
        knob(124, 76, 10) +
        sw(126, 150, 8);
      break;
    }
    case "round": {
      const r = a.small ? 56 : 72,
        s = r / 72;
      body = `<circle cx="100" cy="102" r="${r}"/>`;
      parts =
        knob(100 - 22 * s, 78, 10 * s + 2) + knob(100 + 22 * s, 78, 10 * s + 2) + sw(100, 102 + 26 * s, 9 * s + 3);
      break;
    }
    case "kl": {
      // the Klon family, each drawn from photos of the real pedal. a.v picks the pedal:
      // centaur (gold and silver), ktr, sf (Soul Food), archer, tumnus, ct (Conspiracy Theory), horse (Horseman),
      // zen (Zentara), bm (Bad Monkey).
      // Makers' names and logos, the centaur, archer and horseman figures and people's names are left off on
      // purpose (project rule).
      const v = a.v,
        ink = dim ? "" : a.ink || "#151515";
      const T = (x, y, t, sz, col, more) => {
        if (dim || t === "") return "";
        more = more || "";
        let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) {
          more = more.replace(/textLength="[\d.]+"/, "");
          const k = Math.min(1, +m[1] / textW(String(t), sz, /Georgia/.test(more) ? "serif" : "sans"));
          if (k < 1) {
            tf = `transform="translate(${x} ${y}) scale(${k.toFixed(3)} 1)" `;
            x = 0;
            y = 0;
          }
        }
        return (
          `<text x="${x}" y="${y}" ${tf}` +
          (/text-anchor/.test(more) ? "" : 'text-anchor="middle"') +
          ` ` +
          (/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"') +
          ` font-size="${sz}" ` +
          (/font-weight/.test(more) ? "" : 'font-weight="700"') +
          ` fill="${col}" ${more}>${esc(String(t))}</text>`
        );
      };
      const BLK = `font-family="'Arial Black', Arial, Helvetica, sans-serif" font-weight="900"`,
        SER = `font-family="Georgia, 'Times New Roman', serif"`,
        MONO = `font-family="'Courier New', Courier, monospace"`;
      const bled = (x, y, col, r) =>
        dim
          ? ""
          : `<circle class="ledg" cx="${x}" cy="${y}" r="${(r || 2.2) * 2}" fill="${col || "#ff3b3b"}` +
            `" opacity=".22"/><circle class="led" cx="${x}" cy="${y}" r="${r || 2.2}" fill="${col || "#ff3b3b"}` +
            `"/>`;
      const jack = (x, y, w, h) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2" fill="${dim ? "rgba(128,128,140,.32)" : "#2a2a2a"}` +
        `"/>`;
      // a knob with a pointer skirt (the Klon kind): top, a skirt a little wider, and a pointer tab on the skirt
      const ks = (x, y, r, top, ptr) => {
        kp.push([x, y, r + 2]);
        const tc = dim ? kc : top || kc,
          g = (-40 * Math.PI) / 180;
        const px = x + Math.sin(g) * (r + 3.2),
          py = y - Math.cos(g) * (r + 3.2);
        return (
          `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${tc}"/>` +
          (dim ? "" : `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="#000" opacity=".22"/>`) +
          `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${tc}"/><circle cx="${x}` +
          `" cy="${y}" r="${r}" fill="${tc}"/>` +
          (dim
            ? ""
            : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.36}" fill="#fff" opacity="${top && /^#[ef]/i.test(top) ? 0.5 : 0.17}` +
              `"/>` +
              `<line x1="${x}" y1="${y}" x2="${(x + Math.sin(g) * r * 0.8).toFixed(1)}" y2="${(y - Math.cos(g) * r * 0.8).toFixed(1)}` +
              `" stroke="${ptr || "#f2efe6"}" stroke-width="1.4" stroke-linecap="round"/>`)
        );
      };
      // a plain knob with a white pointer line, optionally fluted
      const kn = (x, y, r, top, flute) => {
        kp.push([x, y, r]);
        const tc = dim ? kc : top || kc;
        let f = "";
        if (flute && !dim)
          for (let i = 0; i < 12; i++) {
            const g = (i * Math.PI) / 6;
            f +=
              `<circle cx="${(x + Math.cos(g) * r).toFixed(1)}" cy="${(y + Math.sin(g) * r).toFixed(1)}` +
              `" r="1.1" fill="${tc}"/>`;
          }
        return (
          f +
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${tc}"/>` +
          (dim
            ? ""
            : `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.34}` +
              `" fill="#fff" opacity=".16"/><line x1="${x}" y1="${y}" x2="${(x - r * 0.5).toFixed(1)}` +
              `" y2="${(y - r * 0.62).toFixed(1)}" stroke="#f2f2ee" stroke-width="1.3" stroke-linecap="round"/>`)
        );
      };
      const brushed = (x0, x1, y0, y1, op) => {
        if (dim) return "";
        let s = "";
        for (let y = y0 + 2; y < y1; y += 2.6)
          s +=
            `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" stroke="#fff" stroke-opacity="` +
            ((Math.round(y * 7) % 3 ? 0.05 : 0.1) * (op || 1)).toFixed(3) +
            `" stroke-width=".7"/>`;
        return s;
      };
      if (v === "centaur") {
        // the cast case, wider than tall: three oxblood knobs across the top with the light beside Gain, engraved
        // labels under them,
        // the switch low on the right with the name beside it (the centaur figure on the lower left is left off)
        body = `<rect x="28" y="56" width="144" height="114" rx="13"/>`;
        parts =
          (dim
            ? ""
            : `<rect x="31" y="59" width="138" height="108" rx="11" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>` +
              `<rect x="28" y="56" width="144" height="114" rx="13" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`) +
          jack(62, 51, 10, 6) +
          jack(128, 51, 10, 6) +
          jack(95, 51, 10, 6) +
          bled(42, 84, "#e8322c", 2.2) +
          ks(64, 84, 11, "#5b1d1f") +
          ks(100, 84, 11, "#5b1d1f") +
          ks(136, 84, 11, "#5b1d1f") +
          T(64, 110, "GAIN", 5.4, ink, SER) +
          T(100, 110, "TREBLE", 5.4, ink, SER) +
          T(136, 110, "OUTPUT", 5.4, ink, SER) +
          sw(112, 144, 8.5) +
          T(147, 147, "CENTAUR", 7, ink, `${SER} textLength="34"`);
      } else if (v === "ktr") {
        // the red folded box as it is usually shown: three cream knobs down the right edge, the switch top left,
        // the printed quote in the middle, a small light near the bottom
        const wh = "#f4f1ea";
        body = `<rect x="30" y="54" width="140" height="116" rx="8"/>`;
        parts =
          (dim
            ? ""
            : `<rect x="30" y="54" width="140" height="116" rx="8" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`) +
          jack(172, 76, 5, 10) +
          jack(172, 136, 5, 10) +
          sw(58, 80, 8.5) +
          ks(146, 76, 9.5, "#ece9e2", "#555") +
          ks(146, 112, 9.5, "#ece9e2", "#555") +
          ks(146, 148, 9.5, "#ece9e2", "#555") +
          T(128, 78, "GAIN", 3.6, wh, `${MONO} text-anchor="end"`) +
          T(128, 114, "TREBLE", 3.6, wh, `${MONO} text-anchor="end"`) +
          T(128, 150, "OUTPUT", 3.6, wh, `${MONO} text-anchor="end"`) +
          ["Kindly remember:", "the ridiculous hype", "that offends so many", "is not of my making."]
            .map((t, i) => T(44, 112 + i * 9, t, 5.2, wh, `${MONO} text-anchor="start" textLength="70"`))
            .join("") +
          bled(110, 156, "#ff3b3b", 1.8);
      } else if (v === "sf") {
        // the cast silver Nano box with a cream face: Vol and Drive up top, Treble between them lower down, the red
        // script name
        // over a black circle, the switch with the light beside it, Amp and Input along the sides
        const face = dim ? "rgba(128,128,140,.16)" : "#ece4cf",
          red = "#d0262b";
        body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
        if (!dim)
          extra +=
            `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse">` +
            `<circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/>` +
            `<circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`;
        parts =
          (dim ? "" : `<rect x="58" y="22" width="84" height="154" rx="7" fill="url(#${id}h)"/>`) +
          jack(52, 88, 7, 16) +
          jack(141, 88, 7, 16) +
          `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>` +
          (dim
            ? ""
            : `<rect x="66" y="30" width="68" height="138" rx="1.5" fill="none" stroke="#1b1b1b" stroke-width=".8"/>` +
              `<circle cx="100" cy="118" r="21" fill="none" stroke="#1b1b1b" stroke-width="1.3"/>`) +
          T(100, 37, "9V", 4.4, "#1b1b1b") +
          kn(81, 52, 9.5) +
          kn(119, 52, 9.5) +
          kn(100, 77, 9) +
          T(81, 70, "VOL", 4.4, "#1b1b1b") +
          T(119, 70, "DRIVE", 4.4, "#1b1b1b") +
          T(100, 94, "TREBLE", 4.2, "#1b1b1b") +
          T(70, 115, "AMP", 3.6, "#1b1b1b", `transform="rotate(-90 70 115)"`) +
          T(130, 115, "INPUT", 3.6, "#1b1b1b", `transform="rotate(90 130 115)"`) +
          // the real logo is a red retro script with a darker red edge: plain red letters with a thin dark red
          // outline behind them
          [
            ["Soul", 94, 113],
            ["Food", 106, 128]
          ]
            .map(([w, x, y]) => {
              const f =
                `font-family="'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" ` +
                `font-style="italic" font-weight="800" stroke-linejoin="round"`;
              return T(x, y, w, 18, red, `${f} stroke="#7a161b" stroke-width="2" paint-order="stroke"`);
            })
            .join("") +
          sw(100, 145, 8.5) +
          bled(116, 146, "#ff3b3b", 2.2);
      } else if (v === "archer") {
        // the brushed steel box: three oxblood knobs in a triangle (Output, Treble, Gain), the light between them,
        // the name by the switch
        // (the archer figure is left off)
        body = `<rect x="60" y="26" width="80" height="148" rx="5"/>`;
        parts =
          brushed(60, 140, 26, 174) +
          (dim
            ? ""
            : `<rect x="60" y="26" width="80" height="148" rx="5" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`) +
          jack(68, 21, 9, 6) +
          jack(123, 21, 9, 6) +
          ks(80, 50, 9, "#5b1d1f") +
          ks(121, 62, 9, "#5b1d1f") +
          ks(98, 84, 9, "#5b1d1f") +
          bled(111, 73, "#ff3b3b", 1.8) +
          T(77, 69, "OUTPUT", 4.2, ink, SER) +
          T(102, 68, "GAIN", 4.2, ink, SER) +
          T(122, 82, "TREBLE", 4.2, ink, SER) +
          T(112, 124, "ARCHER", 9, ink, `${SER} textLength="40"`) +
          (dim ? "" : `<circle cx="84" cy="144" r="10.5" fill="#151515"/>`) +
          sw(84, 144, 8);
      } else if (v === "tumnus" || v === "horse") {
        // the mini boxes: two knobs up top and one between them lower down, the name in the middle, the light, then
        // the switch
        const tum = v === "tumnus";
        body = `<rect x="69" y="28" width="62" height="146" rx="6"/>`;
        if (tum && !dim)
          extra +=
            `<pattern id="${id}g" width="6" height="6" patternUnits="userSpaceOnUse">` +
            `<circle cx="1.5" cy="1.5" r=".6" fill="#fff" opacity=".18"/>` +
            `<circle cx="4.5" cy="4" r=".5" fill="#000" opacity=".08"/></pattern>`;
        parts =
          (tum && !dim ? `<rect x="69" y="28" width="62" height="146" rx="6" fill="url(#${id}g)"/>` : "") +
          (dim
            ? ""
            : `<rect x="69" y="28" width="62" height="146" rx="6" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`) +
          jack(64, 120, 6, 14) +
          jack(130, 120, 6, 14);
        if (tum)
          parts +=
            (dim ? "" : `<rect x="73" y="40" width="54" height="120" fill="none" stroke="${ink}" stroke-width=".6"/>`) +
            kn(84, 50, 7.5, "", 1) +
            kn(116, 56, 7.5, "", 1) +
            kn(100, 72, 7.5, "", 1) +
            T(84, 64, "GAIN", 3.8, ink) +
            T(117, 70, "TREBLE", 3.8, ink) +
            T(100, 86, "VOLUME", 3.8, ink) +
            (dim ? "" : `<rect x="77" y="93" width="46" height="15" fill="none" stroke="${ink}" stroke-width=".9"/>`) +
            T(100, 104, "TUMNUS", 7.6, ink, `${SER} textLength="38"`) +
            bled(100, 120, "#3aa8ff", 2.6) +
            sw(100, 146, 8.5);
        else
          parts +=
            kn(84, 48, 8, "", 1) +
            kn(116, 56, 8, "", 1) +
            kn(100, 72, 8, "", 1) +
            T(84, 63, "TREBLE", 3.8, ink) +
            T(117, 71, "OUTPUT", 3.8, ink) +
            T(100, 87, "GAIN", 3.8, ink) +
            (dim ? "" : `<circle cx="100" cy="37" r="1.2" fill="#2a2a2a"/>`) +
            T(100, 43, "SILVER", 2.8, ink) +
            bled(100, 100, "#ff3b3b", 2.4) +
            T(
              102,
              118,
              "HORSEMAN",
              7,
              ink,
              `font-family="Papyrus, 'Trebuchet MS', Arial, sans-serif" font-weight="600" textLength="44"`
            ) +
            sw(100, 146, 8.5);
      } else if (v === "ct") {
        // the brushed orange-gold box: red knobs with dark red skirts (Output and Gain up top, Treble between), a
        // blue light,
        // the stencil name across the middle over the switch
        const red = dim ? "" : "#7d1d22";
        const rk = (x, y) =>
          (dim ? "" : `<circle cx="${x + 1.5}" cy="${y + 1.8}" r="11" fill="#7d1d22"/>`) + kn(x, y, 9, "#b3232e");
        body = `<rect x="58" y="28" width="84" height="146" rx="5"/>`;
        parts =
          brushed(58, 142, 28, 174, 1.3) +
          (dim
            ? ""
            : `<rect x="58" y="28" width="84" height="146" rx="5" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/>`) +
          jack(68, 23, 9, 6) +
          jack(123, 23, 9, 6) +
          T(100, 40, "+9VDC", 3.4, red) +
          rk(78, 52) +
          rk(122, 60) +
          rk(100, 80) +
          bled(100, 52, "#3ab8ff", 2.2) +
          T(77, 70, "OUTPUT", 3.8, red) +
          T(104, 66, "TREBLE", 3.8, red) +
          T(124, 78, "GAIN", 3.8, red) +
          T(100, 107, "CONSPIRACY", 9.5, red, `${BLK} textLength="70"`) +
          T(110, 118, "THEORY", 9.5, red, `${BLK} textLength="44"`) +
          T(80, 127, "PROFESSIONAL", 3.6, red, `${SER} font-weight="400"`) +
          T(122, 131, "OVERDRIVE", 3.6, red, `${SER} font-weight="400"`) +
          sw(98, 148, 8.5);
      } else if (v === "zen") {
        // the boxy cast case, wider than tall, with a raised lip along the front: three dark brown knobs stepping
        // down to the right,
        // the light beside Gain, engraved labels, the name over the switch on the right (the centaur figure and
        // logo are left off)
        body = `<rect x="28" y="50" width="144" height="120" rx="7"/>`;
        parts =
          (dim
            ? ""
            : `<rect x="28" y="50" width="144" height="120" rx="7" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/>` +
              `<rect x="28" y="150" width="144" height="20" rx="4" fill="#000" opacity=".12"/><line ` +
              `x1="31" y1="150.5" x2="169" y2="150.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>`) +
          jack(62, 45, 10, 6) +
          jack(128, 45, 10, 6) +
          ks(64, 72, 10.5, "#4a2418") +
          ks(102, 78, 10.5, "#4a2418") +
          ks(140, 84, 10.5, "#4a2418") +
          bled(42, 92, "#ff3b3b", 2) +
          T(64, 97, "GAIN", 5, ink, SER) +
          T(102, 103, "TREBLE", 5, ink, SER) +
          T(140, 109, "OUTPUT", 5, ink, SER) +
          T(124, 125, "ZENTARA", 8.5, ink, `${SER} textLength="42"`) +
          T(124, 132, "OVERDRIVE", 4, ink, SER) +
          sw(138, 141, 6.5);
      } else if (v === "bm") {
        // the green stomp box with a rocker pad: four knobs in a row over their names, the light, the cartoon name
        // on a black band
        const org = "#f2a24e";
        body = `<rect x="56" y="22" width="88" height="154" rx="6"/>`;
        const tick = (x, y, r) => {
          if (dim) return "";
          let s = "";
          for (let i = 0; i < 11; i++) {
            const g = ((-135 + i * 27) * Math.PI) / 180;
            s +=
              `<line x1="${(x + Math.sin(g) * (r + 1)).toFixed(1)}" y1="${(y - Math.cos(g) * (r + 1)).toFixed(1)}` +
              `" x2="${(x + Math.sin(g) * (r + 2.6)).toFixed(1)}" y2="${(y - Math.cos(g) * (r + 2.6)).toFixed(1)}` +
              `" stroke="#0d2a08" stroke-width=".6"/>`;
          }
          return s;
        };
        const X = [69, 89.5, 110.5, 131];
        parts =
          (dim
            ? ""
            : `<rect x="56" y="22" width="88" height="154" rx="6" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>` +
              `<line x1="57" y1="94" x2="143" y2="94" stroke="#000" stroke-opacity=".2" stroke-width="1"/>`) +
          jack(51, 62, 6, 12) +
          jack(51, 98, 6, 12) +
          jack(143, 80, 6, 12) +
          X.map(x => tick(x, 48, 7.2) + kn(x, 48, 7.2)).join("") +
          ["LEVEL", "LOW", "HIGH", "GAIN"].map((t, i) => T(X[i], 64, t, 4, "#0d2a08", `textLength="17"`)).join("") +
          bled(100, 80, "#ff3b3b", 2.4) +
          (dim ? "" : `<rect x="61" y="108" width="78" height="7" fill="#151515"/>`) +
          T(
            100,
            108,
            "BAD MONKEY",
            11,
            org,
            `${BLK} textLength="76" stroke="#151515" stroke-width=".9" paint-order="stroke" stroke-linejoin="round"`
          ) +
          T(100, 113.6, "TUBE OVERDRIVE", 4, org, `textLength="40"`) +
          `<rect x="62" y="122" width="76" height="48" rx="3" fill="${dim ? "rgba(128,128,140,.3)" : "#3a3d42"}` +
          `"/>` +
          (dim
            ? ""
            : `<rect x="62" y="122" width="76" height="48" rx="3" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1"/>`);
      }
      break;
    }
    case "klon":
      body = `<rect x="46" y="30" width="108" height="140" rx="9"/>`;
      parts =
        `<rect x="58" y="40" width="84" height="34" rx="17" fill="#000" opacity=".12"/>` +
        row(3, 57, 72, 128, 10) +
        led(100, 108) +
        sw(100, 140, 11);
      break;
    case "wh": {
      // the wah family, each drawn from photos of the real pedal, seen from above with the toe at the top. a.v
      // picks the look:
      // cb (Dunlop-style black Cry Baby; a.small = the mini; a.side = knobs on the left side; a.boost = red switch
      // on the right),
      // cbc (an early Cry Baby with a chrome rocker), vx (the Vox kind: chrome rocker, grey base, raised plate in
      // the middle of the rubber),
      // cm (the first wah: black base, chrome rocker; a.bp = with its base plate beside it), sw (metallic red, distortion knobs on the right), zw
      // (chrome rocker, bullseye rubber),
      // pw (the big chrome Morley box), bh (the switchless Morley box with a tapered treadle).
      // Makers' names and logos, people's names and faces and signature graphics are left off on purpose (project
      // rule).
      const v = a.v,
        sm = !!a.small,
        sub = a.sub || "";
      const T = (x, y, t, sz, col, more) => {
        if (dim || t === "") return "";
        more = more || "";
        let tf = "";
        const m = more.match(/textLength="([\d.]+)"/);
        if (m) {
          more = more.replace(/textLength="[\d.]+"/, "");
          const k = Math.min(1, +m[1] / textW(String(t), sz, /Georgia/.test(more) ? "serif" : "sans"));
          if (k < 1) {
            tf = `scale(${k.toFixed(3)} 1)`;
          }
        }
        const rot = (more.match(/rot="(-?[\d.]+)"/) || [])[1];
        more = more.replace(/rot="-?[\d.]+"/, "");
        const tr =
            rot || tf ? `transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ""}${tf ? " " + tf : ""}" ` : "",
          X0 = rot || tf ? 0 : x,
          Y0 = rot || tf ? 0 : y;
        return (
          `<text x="${X0}" y="${Y0}" ${tr}` +
          (/text-anchor/.test(more) ? "" : 'text-anchor="middle"') +
          ` ` +
          (/font-family/.test(more) ? "" : 'font-family="Arial, Helvetica, sans-serif"') +
          ` font-size="${sz}" ` +
          (/font-weight/.test(more) ? "" : 'font-weight="700"') +
          ` fill="${col}" ${more}>${esc(String(t))}</text>`
        );
      };
      const SER = `font-family="Georgia, 'Times New Roman', serif"`,
        SCR = `font-family="'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive" font-style="italic" font-weight="800"`;
      const D = x => (dim ? "rgba(128,128,140,.3)" : x);
      const chrome = D(metal),
        rub = dim ? "rgba(128,128,140,.38)" : "#141414";
      if (!dim)
        extra =
          `<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0">` +
          `<stop offset="0" stop-color="#9a9ea4"/><stop offset=".18" stop-color="#eef0f2"/>` +
          `<stop offset=".5" stop-color="#b9bdc2"/><stop offset=".82" stop-color="#f3f4f5"/>` +
          `<stop offset="1" stop-color="#8f9399"/></linearGradient>` +
          `<pattern id="${id}t" width="5" height="5" patternUnits="userSpaceOnUse">` +
          `<circle cx="1.3" cy="1.4" r=".9" fill="#fff" opacity=".07"/>` +
          `<circle cx="3.8" cy="3.6" r=".8" fill="#000" opacity=".18"/></pattern>`;
      const CH = dim ? chrome : `url(#${id}c)`;
      // the rubber pad with ribs running toe to heel
      const ribs = (x, y, w, h, op) => {
        if (dim) return "";
        let s = "";
        for (let i = x + 3.5; i < x + w - 2.5; i += 3.3)
          s +=
            `<line x1="${i.toFixed(1)}" y1="${y + 3}" x2="${i.toFixed(1)}" y2="${y + h - 3}" stroke="#fff" stroke-opacity="${op || 0.08}` +
            `" stroke-width="1.3" stroke-linecap="round"/>`;
        return s;
      };
      const pad = (x, y, w, h) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${rub}"/>` + ribs(x, y, w, h);
      // the side tabs moulded into a Cry Baby's rubber: the name on the left, the model on the right
      const tabs = (x, y, w, h, l, r) =>
        dim
          ? ""
          : [
              [x + 1.5, l, -90],
              [x + w - 8.5, r, 90]
            ]
              .map(([tx, t, rot]) =>
                !t
                  ? ""
                  : `<rect x="${tx}" y="${y + h * 0.3}" width="7" height="${(h * 0.4).toFixed(1)}" rx="1.5" ` +
                    `fill="#1b1b1b" stroke="#2c2c2c" stroke-width=".6"/>` +
                    T(
                      tx + 3.5 + (rot < 0 ? 1.8 : -1.8),
                      y + h * 0.5,
                      t,
                      4.6,
                      "#a9a9a9",
                      `rot="${rot}" letter-spacing=".5" textLength="${(h * 0.36).toFixed(1)}"`
                    )
              )
              .join("");
      const tex = b => (dim ? "" : b.replace(/\/>$/, ` fill="url(#${id}t)"/>`));
      const sideKnob = (x, y) => {
        kp.push([x, y, 5]);
        return (
          `<rect x="${x - 3}" y="${y - 4}" width="6" height="8" rx="1" fill="${D("#1d1d1d")}"/><circle cx="${x}` +
          `" cy="${y}" r="4.6" fill="${D(a.kc || "#0f0f0f")}"/>` +
          (dim ? "" : `<circle cx="${x - 1.3}" cy="${y - 1.3}" r="1.6" fill="#fff" opacity=".2"/>`)
        );
      };
      if (v === "cb" || v === "cbc") {
        // base, rocker, rubber; the mini is the same pedal, shorter
        const bx = sm ? 64 : 56,
          by = sm ? 80 : 32,
          bw = sm ? 72 : 88,
          bh = sm ? 98 : 146,
          tx = bx + 3,
          ty = sm ? 74 : 22,
          tw = bw - 6,
          th = sm ? 82 : 132;
        const side = a.side || [],
          L = side.length ? 12 : 0;
        body =
          `<rect x="${bx - L}" y="${by}" width="${bw + L + (a.boost ? 8 : 0)}" height="${bh}" rx="${sm ? 8 : 9}` +
          `"/>`;
        const rock =
          v === "cbc"
            ? `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/>`
            : `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="${D(a.tc || "#232325")}` +
              `"` +
              (dim ? "" : ' stroke="#47474b" stroke-width="1.1"') +
              `/>` +
              tex(`<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7"/>`);
        const px = tx + 5,
          py = ty + 6,
          pw = tw - 10,
          ph = th - 12;
        parts =
          tex(body) +
          (dim
            ? ""
            : `<rect x="${bx - L}" y="${by + bh - 5}" width="${bw + L + (a.boost ? 8 : 0)}" height="5" rx="2.5" fill="#000" opacity=".3"/>`) +
          side.map((t, i) => sideKnob(bx - 6, (sm ? 96 : 64) + i * (side.length > 2 ? 24 : 30))).join("") +
          (a.boost ? `<rect x="${bx + bw}" y="96" width="6" height="11" rx="1.5" fill="${D("#c4231f")}"/>` : "") +
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="7" fill="#000" opacity=".35"/>`) +
          rock +
          pad(px, py, pw, ph) +
          tabs(px, py, pw, ph, a.name || "Cry Baby", sub) +
          (dim
            ? ""
            : `<circle cx="${bx + bw - 1}" cy="${ty + th - 30}" r="1.7" fill="#8a8d92"/>` +
              (L ? "" : `<circle cx="${bx + 1}" cy="${ty + th - 30}" r="1.7" fill="#8a8d92"/>`));
        // knob names for side knobs, printed on the heel of the base in order from the toe
        if (side.length && !dim)
          parts +=
            side
              .map((t, i) =>
                T(
                  bx + bw / 2,
                  by + bh - 16 + i * 5.2 - (side.length - 1) * 2.6,
                  `${i + 1}. ${t}`,
                  3.9,
                  "#cfcfcf",
                  `letter-spacing=".3" textLength="${bw - 14}"`
                )
              )
              .join("") +
            side
              .map((t, i) =>
                T(bx - 6, (sm ? 96 : 64) + i * (side.length > 2 ? 24 : 30) + 9.5, `${i + 1}`, 3.6, "#cfcfcf")
              )
              .join("");
      } else if (v === "cm") {
        // the first wah, from photos: a black crinkle base with a blank front, a chrome rocker that shows at toe and
        // heel, and ribbed rubber with a raised plate in the middle between two strips naming the jacks. The plate's
        // chrome letters are the maker's name on the real one, so ours say what it is.
        // a.bp stands its base plate beside it. From above the two versions are the same pedal, and the base plate is
        // what sets the first one apart: its name in slab capitals and a picture tile. The face on the tile is left
        // off.
        const bp = a.bp,
          at = bp ? "translate(67 100) scale(.86) translate(-100 -100)" : "";
        body = `<rect x="55" y="34" width="90" height="144" rx="9"${bp ? ` transform="${at}"` : ""}/>`;
        const rock =
          (dim ? "" : `<rect x="58" y="25" width="84" height="132" rx="6" fill="#000" opacity=".4"/>`) +
          `<rect x="58" y="22" width="84" height="132" rx="6" fill="${CH}"/>` +
          (dim
            ? ""
            : `<rect x="58" y="22" width="84" height="132" rx="6" fill="none" stroke="#6d7177" stroke-width=".8"/>`) +
          `<rect x="64" y="32" width="72" height="113" rx="3.5" fill="${rub}"/>` +
          ribs(65, 32, 70, 30, 0.13) +
          ribs(65, 115, 70, 30, 0.13) +
          (dim
            ? ""
            : `<rect x="73" y="62" width="54" height="53" rx="1.5" fill="#1e1e1f" stroke="#45464a" stroke-width=".9"/>` +
              T(68.6 + 1.5, 88.5, "Instrument", 4.4, "#a3a5a8", 'rot="-90" letter-spacing=".5" textLength="44"') +
              T(131.4 - 1.5, 88.5, "Amplifier", 4.4, "#a3a5a8", 'rot="90" letter-spacing=".5" textLength="40"') +
              slabWord("WAH", 100, 85.6, 10.6, "#e4e6e9") +
              slabWord("WAH", 100, 102, 10.6, "#e4e6e9"));
        const foot = (x, y) =>
          `<circle cx="${x}" cy="${y}" r="6.4" fill="${D("#0b0b0b")}"/>` +
          (dim
            ? ""
            : `<circle cx="${x}" cy="${y}" r="6.4" fill="none" stroke="#4b4c50" stroke-width=".9"/>` +
              `<circle cx="${x}" cy="${y}" r="3" fill="#a9acb0"/><line x1="${x - 2.2}" y1="${y - 1.2}" x2="${x + 2.2}" y2="${y + 1.2}" stroke="#55585d" stroke-width="1"/>`);
        const small = (y, w) =>
          `<rect x="${100 - w / 2}" y="${y}" width="${w}" height="1.7" rx=".8" fill="#d9d2bd" opacity=".55"/>`;
        if (bp)
          under =
            `<g transform="translate(135.5 99) rotate(6) scale(.86) translate(-100 -103)">` +
            `<rect x="61" y="30" width="78" height="146" rx="10" fill="${D("#17171a")}"/>` +
            (dim
              ? ""
              : `<rect x="61.6" y="30.6" width="76.8" height="144.8" rx="9.4" fill="none" stroke="#6a6c71" stroke-width="1.2"/>` +
                slabWord("WAH-WAH", 100, 45, 7, "#f0e6c8") +
                slabWord("PEDAL", 100, 56.5, 7, "#f0e6c8") +
                `<rect x="76" y="67.5" width="48" height="59" rx="1" fill="#efe3c2"/>` +
                `<ellipse cx="100" cy="97" rx="19.6" ry="25" fill="#d9c99c" opacity=".55"/>` +
                `<ellipse cx="100" cy="97" rx="19.6" ry="25" fill="none" stroke="#6b5836" stroke-width="1"/>` +
                TRUMPET +
                `<rect x="78.6" y="70.1" width="42.8" height="53.8" fill="none" stroke="#6b5836" stroke-width=".7"/>` +
                small(134, 46) +
                small(140, 38) +
                small(146, 42) +
                small(152, 24)) +
            foot(71.5, 55) +
            foot(128.5, 55) +
            foot(71, 163) +
            foot(129, 163) +
            `</g>`;
        parts = tex(body) + (bp ? `<g transform="${at}">${rock}</g>` : rock);
      } else if (v === "vx") {
        // chrome rocker over a grey hammered base, black ribbed rubber, and a raised plate in the middle where the
        // badge sits
        const bx = 55,
          by = 34,
          bw = 90,
          bh = 144,
          tx = 58,
          ty = 22,
          tw = 84,
          th = 132,
          px = 64,
          py = 28,
          pw = 72,
          ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/>`;
        parts =
          tex(body) +
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="6" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/>` +
          pad(px, py, pw, ph) +
          `<rect x="73" y="68" width="54" height="42" rx="3" fill="${D("#0c0c0c")}"/>` +
          (dim
            ? ""
            : `<rect x="73" y="68" width="54" height="42" rx="3" fill="none" stroke="#3a3a3a" stroke-width=".8"/>`) +
          T(100, 90, a.name || "Wah-Wah", 10, "#d9dadc", `${SER} font-weight="700" textLength="46"`) +
          T(100, 100, sub, 4.2, "#a9abae", `letter-spacing=".8" textLength="44"`);
      } else if (v === "sw") {
        // metallic red base and rocker, black ribbed rubber with a separate toe block, distortion knobs on the
        // right side, two lights
        const bx = 56,
          by = 32,
          bw = 88,
          bh = 146,
          tx = 59,
          ty = 22,
          tw = 82,
          th = 132,
          px = 64,
          py = 28,
          pw = 72,
          ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw + 10}" height="${bh}" rx="9"/>`;
        parts =
          (dim
            ? ""
            : `<rect x="${bx}" y="${by}" width="${bw + 10}" height="${bh}" rx="9" fill="#fff" opacity=".06"/>`) +
          sideKnob(bx + bw + 4, 70) +
          sideKnob(bx + bw + 4, 86) +
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="7" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="${D(a.c)}"/>` +
          (dim
            ? ""
            : `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="7" fill="url(#${id})" opacity=".8"/>`) +
          `<rect x="${px}" y="${py}" width="${pw}" height="22" rx="4" fill="${rub}"/>` +
          pad(px, py + 25, pw, ph - 25) +
          tabs(px, py + 25, pw, ph - 25, a.name || "Cry Baby", sub) +
          (dim
            ? ""
            : `<line x1="${px + 4}" y1="${py + 23.5}" x2="${px + pw - 4}" y2="${py + 23.5}" stroke="#000" stroke-width="1.2"/>`) +
          led(68, 168)
            .replace(/r="7"/, 'r="4"')
            .replace(/r="3.5"/, 'r="2"') +
          (dim
            ? ""
            : `<circle class="ledg" cx="77" cy="168" r="4" fill="#3b7bff" opacity=".25"/><circle ` +
              `class="led" cx="77" cy="168" r="2" fill="#3b7bff"/>`);
      } else if (v === "zw") {
        // chrome rocker on a dark grey base; the rubber has rings spreading out from the toe
        const bx = 55,
          by = 34,
          bw = 90,
          bh = 144,
          tx = 58,
          ty = 22,
          tw = 84,
          th = 132,
          px = 64,
          py = 28,
          pw = 72,
          ph = 120;
        body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="9"/>`;
        let rings = "";
        if (!dim) {
          extra +=
            `<clipPath id="${id}z"><rect x="${px}" y="${py}" width="${pw}" height="${ph}` + `" rx="4"/></clipPath>`;
          for (let r = 5; r < 150; r += 7.5)
            rings +=
              `<circle cx="100" cy="${py + 30}" r="${r}` +
              `" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2.2"/><circle cx="100" cy="${py + 31.5}` +
              `" r="${r}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/>`;
        }
        parts =
          (dim ? "" : `<rect x="${tx}" y="${ty + 3}" width="${tw}" height="${th}" rx="6" fill="#000" opacity=".35"/>`) +
          `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="6" fill="${CH}"/><rect x="${px}` +
          `" y="${py}" width="${pw}" height="${ph}" rx="4" fill="${rub}"/>` +
          (dim ? "" : `<g clip-path="url(#${id}z)">${rings}</g>`) +
          T(100, 166, (a.name || "Cry Baby").toUpperCase(), 5.4, "#d8d9db", `letter-spacing=".8" textLength="56"`) +
          T(100, 173, sub, 4, "#a9abae", `letter-spacing=".8"`);
      } else if (v === "pw") {
        // the big chrome box: a black treadle with ridges across it, the switch at the heel corner, the name
        // printed on the chrome
        body = `<rect x="46" y="32" width="108" height="146" rx="4"/>`;
        let ridge = "";
        if (!dim)
          for (let y = 40; y < 157; y += 4.2)
            ridge += `<line x1="64" y1="${y.toFixed(1)}" x2="136" y2="${y.toFixed(1)}" stroke="#fff" stroke-opacity=".1" stroke-width="1.6"/>`;
        parts =
          (dim
            ? ""
            : `<rect x="46" y="32" width="108" height="146" rx="4" fill="url(#${id}` +
              `c)" opacity=".85"/><rect x="46" y="32" width="108" height="146" rx="4" fill="none" stroke="#7d8187" stroke-width="1"/>`) +
          (dim ? "" : `<rect x="60" y="39" width="80" height="124" rx="3" fill="#000" opacity=".35"/>`) +
          `<rect x="60" y="36" width="80" height="124" rx="3" fill="${D("#151515")}"/>` +
          ridge +
          `<circle cx="141" cy="170" r="4.2" fill="${chrome}"/><circle cx="141" cy="170" r="2.4" fill="${D("#7a7e84")}` +
          `"/>` +
          T(94, 172.5, (a.name || "Power Wah").toUpperCase(), 6, "#1d1d1d", `letter-spacing=".8" textLength="60"`);
      } else if (v === "bh") {
        // a wide grey box with a tapered treadle (wide at the toe), ridges across it, the name in red script above
        // it, a red light at the heel
        body = `<rect x="44" y="24" width="112" height="154" rx="5"/>`;
        const at = y => {
          const t = (y - 42) / 128;
          return [60 + 12 * t, 140 - 12 * t];
        };
        let ridge = "";
        if (!dim)
          for (let y = 46; y < 168; y += 3.6) {
            const [l, r] = at(y);
            ridge +=
              `<line x1="${(l + 2).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(r - 2).toFixed(1)}" y2="${y.toFixed(1)}` +
              `" stroke="#fff" stroke-opacity=".13" stroke-width="1.4"/>`;
          }
        parts =
          tex(body) +
          (dim ? "" : `<path d="M60 45 H140 L128 173 H72 Z" fill="#000" opacity=".35"/>`) +
          `<path d="M60 42 H140 L128 170 H72 Z" fill="${D("#3a3b3f")}"/>` +
          ridge +
          T(100, 37, a.name || "Bad Horsie", 10.5, "#d1272c", `${SCR} textLength="56"`) +
          led(146, 166)
            .replace(/r="7"/, 'r="4.5"')
            .replace(/r="3.5"/, 'r="2.2"');
      }
      break;
    }
    case "wah": {
      // a rocker pedal seen from above: rubber treadle, chrome heel plate; small = mini wah
      const k = a.small ? 0.78 : 1,
        X = v => (100 + (v - 100) * k).toFixed(1),
        Y = v => (176 - (176 - v) * k).toFixed(1);
      const fl = a.flat;
      body = fl
        ? `<rect x="${X(50)}" y="${Y(24)}" width="${(100 * k).toFixed(1)}" height="${(152 * k).toFixed(1)}` +
          `" rx="6"/>`
        : `<path d="M${X(66)} ${Y(24)} H${X(134)} L${X(148)} ${Y(176)} H${X(52)} Z"/>`;
      let ridges = "";
      for (let y = 44; y <= 130; y += 9) {
        const t = (y - 32) / 108,
          xl = fl ? 60 : 71 - 8 * t,
          xr = fl ? 140 : 129 + 8 * t;
        ridges +=
          `<line x1="${X(xl + 4)}" y1="${Y(y)}" x2="${X(xr - 4)}" y2="${Y(y)}" stroke="#fff" ` +
          `stroke-opacity=".09" stroke-width="2.5" stroke-linecap="round"/>`;
      }
      parts =
        (fl
          ? `<rect x="${X(58)}" y="${Y(32)}" width="${(84 * k).toFixed(1)}" height="${(108 * k).toFixed(1)}` +
            `" rx="3" fill="#000" opacity=".55"/>`
          : `<path d="M${X(71)} ${Y(32)} H${X(129)} L${X(137)} ${Y(140)} H${X(63)} Z" fill="#000" opacity=".55"/>`) +
        ridges +
        `<path d="M${X(57)} ${Y(146)} H${X(143)} L${X(147)} ${Y(172)} H${X(53)} Z" fill="${metal}` +
        `" opacity=".92"/>` +
        (a.d && a.k
          ? ""
          : `<rect x="${X(86)}" y="${Y(153)}" width="${(28 * k).toFixed(1)}" height="${(8 * k).toFixed(1)}` +
            `" rx="2" fill="#111" opacity=".45"/>`) +
        (a.k ? row(a.k, +Y(163), +X(70), +X(130), 5 * k) : "");
      break;
    }
    case "tape": {
      // a tabletop tape echo: a window with two reels over a row of knobs
      const tape = dim ? "rgba(128,128,140,.4)" : "#4a3524",
        reel = (x, y) =>
          `<circle cx="${x}" cy="${y}" r="16" fill="${metal}"/><circle cx="${x}" cy="${y}" r="5" fill="${dim ? "rgba(128,128,140,.5)" : "#2a2a2a"}` +
          `"/>` +
          [0, 120, 240]
            .map(d => {
              const r = (d * Math.PI) / 180;
              return (
                `<line x1="${x}" y1="${y}" x2="${(x + Math.cos(r) * 13).toFixed(1)}" y2="${(y + Math.sin(r) * 13).toFixed(1)}` +
                `" stroke="${dim ? "rgba(128,128,140,.5)" : "#5d6168"}" stroke-width="2"/>`
              );
            })
            .join("");
      body = `<rect x="20" y="58" width="160" height="104" rx="8"/>`;
      parts =
        `<rect x="30" y="66" width="140" height="46" rx="5" fill="#000" opacity=".35"/>` +
        (a.drum
          ? `<circle cx="100" cy="89" r="20" fill="${metal}"/><circle cx="100" cy="89" r="14" fill="none" stroke="${dim ? "rgba(128,128,140,.5)" : "#5d6168"}` +
            `" stroke-width="1.5"/><circle cx="100" cy="89" r="4" fill="${dim ? "rgba(128,128,140,.5)" : "#2a2a2a"}` +
            `"/>`
          : reel(66, 89) + reel(134, 89) + `<path d="M66 105 H134" stroke="${tape}" stroke-width="3"/>`) +
        row(a.k || 3, 136, 42, 150, (a.k || 3) > 4 ? 7 : 8) +
        led(166, 136);
      break;
    }
    case "nano": {
      // EHX Nano box drawn from the real pedal: hammered metal frame, printed face, three knobs over a footswitch.
      const d = a.d || {},
        face = dim ? "rgba(128,128,140,.16)" : d.face || "#e8e2d2";
      body = `<rect x="58" y="22" width="84" height="154" rx="7"/>`;
      if (!dim)
        extra =
          `<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse">` +
          `<circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".22"/>` +
          `<circle cx="5.5" cy="5.5" r="1.4" fill="#000" opacity=".16"/></pattern>`;
      parts =
        (dim
          ? ""
          : `<rect x="58" y="22" width="84" height="154" rx="7" fill="url(#${id}h)"/>` +
            `<rect x="52" y="52" width="7" height="16" rx="2" fill="#2a2a2a"/><rect x="141" ` +
            `y="52" width="7" height="16" rx="2" fill="#2a2a2a"/>`) +
        `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="${face}"/>` +
        (dim ? "" : `<rect x="63" y="27" width="74" height="144" rx="3.5" fill="url(#${id})" opacity=".35"/>`) +
        knob(80, 56, 9.5) +
        knob(120, 56, 9.5) +
        knob(100, 80, 8.5) +
        sw(100, 136, 9.5) +
        led(115, 147);
      break;
    }
    case "rvbox": {
      // tabletop spring reverb boxes, drawn from photos of real ones. a.v picks the box:
      // fender: the 6G15 (brown, wheat grille, white knobs) and the '63 reissue (black, silver grille), controls
      // along the top;
      // silver: the 1970s silver-panel box; vox: fawn cover, diamond grille, four cream knobs on top;
      // grampian: a long low box, white panel over a black strip, three white knobs and an overload lamp;
      // premier: a long low two-tone box with a tan band, a footswitch puck and a little brass control plate.
      // Makers' names and badges left off on purpose (project rule).
      const v = a.v,
        D = s => (dim ? "" : s);
      const T = (x, y, t, sz, col, more, fam) =>
        dim
          ? ""
          : `<text x="${x}" y="${y}" text-anchor="middle" font-family="` +
            (fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)) +
            `" font-size="${sz}" ` +
            (/font-weight/.test(more || "") ? "" : 'font-weight="800"') +
            ` fill="${col}" ${more || ""}>${t}</text>`;
      const handle = (y, w, col) =>
        `<path d="M${100 - w} ${y} V${y - 5} Q${100 - w} ${y - 9} ${100 - w + 4} ${y - 9} H${100 + w - 4}` +
        ` Q${100 + w} ${y - 9} ${100 + w} ${y - 5} V${y}" fill="none" stroke="${dim ? "rgba(128,128,140,.35)" : col}` +
        `" stroke-width="3.2" stroke-linecap="round"/>`;
      const cup = (x, y, r, col) =>
        dim
          ? knob(x, y, r)
          : (kp.push([x, y, r]),
            `<circle cx="${x}" cy="${y}" r="${r}" fill="${col || "#efe9dc"}"/><circle cx="${x}" cy="${y}` +
              `" r="${(r * 0.62).toFixed(2)}" fill="#fff" opacity=".45"/><line x1="${x}" y1="${y}" x2="${x}` +
              `" y2="${(y - r * 0.8).toFixed(2)}" stroke="#333" stroke-width="1.2" stroke-linecap="round"/>`);
      if (v === "fender" || v === "silver") {
        body = `<rect x="20" y="52" width="160" height="116" rx="7"/>`;
        const strip = v === "silver" ? "#c3c7cc" : "#1b1b1c",
          g = a.g || "#cbb98a";
        if (!dim)
          extra +=
            `<pattern id="${id}gc" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${g}` +
            `"/><path d="M0 1 H4 M0 3 H4" stroke="#000" stroke-opacity="${v === "silver" ? 0.14 : 0.22}` +
            `" stroke-width=".8"/>` +
            `<path d="M1 0 V4" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/></pattern>`;
        parts =
          handle(52, 22, "#151515") +
          `<rect x="28" y="60" width="144" height="28" rx="3" fill="${dim ? "rgba(128,128,140,.2)" : strip}"/>` +
          D(v === "silver" ? `<path d="M30 85.5 H170" stroke="#2f6fd6" stroke-width=".8"/>` : "") +
          `<rect x="28" y="94" width="144" height="66" rx="3" fill="` +
          (dim ? "rgba(128,128,140,.25)" : `url(#${id}gc)`) +
          `"/>` +
          D(
            `<rect x="28" y="94" width="144" height="66" rx="3" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>`
          );
        const xs = [58, 100, 142],
          ink = v === "silver" ? "#1b1b1b" : "#e8e4da";
        parts +=
          xs
            .map(x =>
              v === "silver"
                ? knob(x, 74, 8.5) + D(`<circle cx="${x}" cy="74" r="3.4" fill="#c9ccd1"/>`)
                : cup(x, 74, 8.5)
            )
            .join("") +
          ["DWELL", "MIXER", "TONE"].map((t, i) => T(xs[i] + 18, 76, t, 3.6, ink)).join("") +
          D(`<circle cx="164" cy="67" r="2.6" fill="#ff3b3b" opacity=".85"/>`);
      } else if (v === "vox") {
        body = `<rect x="18" y="54" width="164" height="114" rx="9"/>`;
        if (!dim)
          extra +=
            `<pattern id="${id}fw" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="${a.c}` +
            `"/><rect width="1.4" height="1" fill="#7d6a4f" opacity=".5"/>` +
            `<rect x="1.6" y="1.8" width="1" height="1" fill="#f1e5cc" opacity=".6"/></pattern>` +
            `<pattern id="${id}dm" width="12" height="9" patternUnits="userSpaceOnUse">` +
            `<rect width="12" height="9" fill="#5b1f1b"/>` +
            `<path d="M0 0 L6 9 L12 0 M0 9 L6 0 L12 9" fill="none" stroke="#d6b46a" stroke-width=".6"/>` +
            `<path d="M0 1 L6 10 M12 1 L6 10" fill="none" stroke="#b2302a" stroke-width=".35"/></pattern>`;
        parts =
          D(`<rect x="18" y="54" width="164" height="114" rx="9" fill="url(#${id}fw)"/>`) +
          `<rect x="38" y="57" width="124" height="11" rx="1.5" fill="${dim ? "rgba(128,128,140,.3)" : "#232324"}` +
          `"/>` +
          D(
            `<circle cx="48" cy="62.5" r="2.2" fill="#111"/>` +
              `<circle cx="57" cy="62.5" r="2.2" fill="#c0262b"/><path d="M28 76 H82 M118 76 H172" stroke="#c9a24a" stroke-width="1.6"/>`
          ) +
          [122, 132, 142, 152].map(x => cup(x, 62.5, 3.6)).join("") +
          handle(60, 13, "#1a1a1a") +
          `<rect x="26" y="98" width="148" height="62" rx="4" fill="` +
          (dim ? "rgba(128,128,140,.25)" : `url(#${id}dm)`) +
          `"/>` +
          D(
            `<rect x="26" y="98" width="148" height="62" rx="4" fill="none" stroke="#efe3c6" stroke-width="1.6"/><rect ` +
              `x="27" y="95" width="146" height="2.6" fill="#d9b85e"/>`
          );
      } else if (v === "grampian") {
        body = `<rect x="14" y="76" width="172" height="78" rx="5"/>`;
        parts =
          handle(76, 26, "#b9bcc0") +
          `<rect x="22" y="84" width="156" height="40" rx="2" fill="${dim ? "rgba(128,128,140,.3)" : "#eceee8"}` +
          `"/>` +
          `<rect x="22" y="124" width="156" height="22" rx="2" fill="${dim ? "rgba(128,128,140,.15)" : "#16171a"}` +
          `"/>` +
          D(
            `<path d="M30 88 V120 H174" fill="none" stroke="#333" stroke-width=".5"/><path d="M84 ` +
              `88 V120" stroke="#333" stroke-width=".5"/>`
          ) +
          D(
            `<circle cx="40" cy="106" r="3" fill="#8b9096"/><rect x="39" y="99.5" width="2" height="6.5" rx=".6" fill="#c9ccd1"/>`
          ) +
          T(40, 96, "POWER", 2.6, "#222") +
          [100, 140, 164].map(x => cup(x, 107, 6, "#f3f3ef")).join("") +
          D(
            `<circle cx="120" cy="107" r="3.6" fill="#3a3326"/><circle cx="120" cy="107" r="2" fill="#e9b04a" opacity=".8"/>`
          ) +
          T(120, 116.5, "OVERLOAD", 2.3, "#222") +
          T(100, 96, "REVERBERATE", 2.8, "#222") +
          T(140, 96, "AUX.", 2.8, "#222") +
          T(164, 96, "MIC.", 2.8, "#222") +
          T(57, 118, "REVERBERATION UNIT", 2.6, "#222");
      } else {
        // premier
        body = `<rect x="16" y="80" width="168" height="74" rx="6"/>`;
        parts =
          handle(80, 24, "#3a2618") +
          `<rect x="16" y="98" width="168" height="34" fill="${dim ? "rgba(128,128,140,.2)" : "#b59a55"}"/>` +
          D(`<path d="M16 98 H184 M16 132 H184" stroke="#000" stroke-opacity=".3" stroke-width="1"/>`) +
          `<ellipse cx="44" cy="85" rx="14" ry="5.5" fill="${dim ? "rgba(128,128,140,.35)" : "#a85f37"}"/>` +
          D(`<ellipse cx="44" cy="83.6" rx="10.5" ry="3.6" fill="#d08a5a"/>`) +
          `<rect x="144" y="83" width="28" height="12" rx="1.5" fill="${dim ? "rgba(128,128,140,.35)" : "#b8a05a"}` +
          `"/>` +
          (dim
            ? ""
            : `<circle cx="152" cy="89" r="3.6" fill="#f1ede2"/>` +
              `<path d="M149 89 A3 3 0 0 1 155 89 Z" fill="#c4262b"/>` +
              `<circle cx="162" cy="89" r="1.6" fill="#2a2a2a"/><circle cx="167" cy="89" r="1.6" fill="#2a2a2a"/>`) +
          T(
            118,
            120,
            "REVERBERATION",
            7,
            "#b3262e",
            'letter-spacing=".8" textLength="96" lengthAdjust="spacingAndGlyphs"',
            F_HEAVY
          );
      }
      break;
    }
    case "rvx": {
      // reverb pedals drawn from photos of real ones. a.v picks the pedal:
      // fx45: red box, three white knobs, black rubber treadle; spking: pale yellow box, three brown knobs and the
      // round kick pad
      // you hit to crash the springs; hg: brushed steel box, one knob, a three-way slide switch, a blue halo over
      // the name;
      // bluesky, bigsky: teal boxes, the big one with a display and a ring of lights round its type knob;
      // rv500: dark grey box with a screen, buttons and three footswitches. Makers' names and logos left off
      // (project rule).
      const v = a.v,
        wh = "#f4f4f0",
        D = s => (dim ? "" : s),
        pad = dim ? "rgba(128,128,140,.2)" : "#1c1c1d";
      const T = (x, y, t, sz, col, more, fam) =>
        dim
          ? ""
          : `<text x="${x}" y="${y}" text-anchor="middle" font-family="` +
            (fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)) +
            `" font-size="${sz}" ` +
            (/font-weight/.test(more || "") ? "" : 'font-weight="800"') +
            ` fill="${col}" ${more || ""}>${t}</text>`;
      const wk = (x, y, r, col) =>
        dim
          ? knob(x, y, r)
          : (kp.push([x, y, r]),
            `<circle cx="${x}" cy="${y}" r="${r}" fill="${col || "#f1f1ec"}"/><circle cx="${x}" cy="${y}` +
              `" r="${(r * 0.6).toFixed(2)}" fill="#fff" opacity=".5"/><line x1="${x}" y1="${y}" x2="${x}` +
              `" y2="${(y - r * 0.8).toFixed(2)}" stroke="#222" stroke-width="1.3" stroke-linecap="round"/>`);
      const jack = (x, y) => `<rect x="${x - 6}" y="${y}" width="12" height="7" rx="2" fill="${metal}"/>`;
      const ridges = (x0, x1, ys) =>
        D(
          ys
            .map(
              y =>
                `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#000" stroke-width="1"/><line x1="${x0}` +
                `" y1="${y + 1}" x2="${x1}" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`
            )
            .join("")
        );
      if (v === "fx45") {
        body = `<rect x="52" y="24" width="96" height="148" rx="5"/>`;
        parts =
          [72, 100, 128].map(x => wk(x, 48, 9)).join("") +
          led(136, 70) +
          T(80, 92, "45", 17, wh, 'font-weight="900" font-style="italic"') +
          T(116, 85, "STEREO", 6, wh) +
          T(116, 93, "REVERB", 6, wh) +
          `<rect x="56" y="104" width="88" height="62" rx="4" fill="${pad}"/>` +
          ridges(60, 140, [112, 118, 124, 130, 136, 142, 148, 154, 160]);
      } else if (v === "spking") {
        body = `<rect x="26" y="40" width="148" height="128" rx="6"/>`;
        parts =
          D(
            `<path d="M28 102 H172" stroke="#000" stroke-opacity=".16" stroke-width="1.2"/><path ` +
              `d="M28 103.4 H172" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`
          ) +
          [52, 80, 108]
            .map(
              x =>
                D(
                  `<path d="M${x - 11} ${68} A11 11 0 1 1 ${x + 11} 68" fill="none" stroke="#3a2418" ` +
                    `stroke-width=".7" stroke-dasharray="2 1.4"/>`
                ) + knob(x, 64, 7.5)
            )
            .join("") +
          ["Volume", "Tone", "Reverb"]
            .map((t, i) => T(52 + 28 * i, 82, t, 4.4, "#3a2418", 'font-weight="400"', F_SERIF))
            .join("") +
          led(150, 52) +
          T(146, 72, "Spring", 11, "#3a2418", 'font-weight="400"', F_SERIF) +
          T(153, 84, "King", 11, "#3a2418", 'font-weight="400"', F_SERIF) +
          T(150, 91, "SPRING REVERB", 3.2, "#3a2418") +
          `<ellipse cx="74" cy="136" rx="26" ry="17" fill="${dim ? "rgba(128,128,140,.35)" : "#3a1a12"}"/>` +
          T(74, 161, "Kick Pad", 4, "#3a2418", 'font-weight="400"', F_SERIF) +
          sw(144, 134, 8);
      } else if (v === "hg") {
        body = `<rect x="48" y="26" width="104" height="148" rx="5"/>`;
        if (!dim)
          extra =
            `<pattern id="${id}br" width="40" height="2" patternUnits="userSpaceOnUse">` +
            `<rect y=".4" width="40" height=".4" fill="#fff" opacity=".28"/>` +
            `<rect x="10" y="1.3" width="24" height=".35" fill="#000" opacity=".08"/></pattern>`;
        parts =
          D(
            `<rect x="48" y="26" width="104" height="148" rx="5" fill="url(#${id}br)"/><rect ` +
              `x="52.5" y="30.5" width="95" height="139" rx="3" fill="none" stroke="#3aa6dc" stroke-width=".9"/>`
          ) +
          knob(100, 58, 11) +
          D(
            `<rect x="63" y="51" width="6" height="14" rx="1" fill="#1a1a1a"/><rect x="63.8" ` +
              `y="52" width="4.4" height="5" rx=".6" fill="#9a9ea4"/>`
          ) +
          T(77, 53.5, "spring", 2.7, "#1b1b1b") +
          T(77, 58.8, "hall", 2.7, "#1b1b1b") +
          T(77, 64.1, "flerb", 2.7, "#1b1b1b") +
          T(100, 76, "reverb", 3.6, "#1b1b1b") +
          led(132, 58) +
          T(132, 67, "status", 2.7, "#1b1b1b") +
          D(`<ellipse cx="100" cy="86" rx="38" ry="3.6" fill="none" stroke="#3aa6dc" stroke-width="1.6"/>`) +
          T(
            100,
            104,
            "HOLY GRAIL",
            14,
            "#4fb4e6",
            'font-weight="900" textLength="84" lengthAdjust="spacingAndGlyphs" stroke="#12324a" stroke-width=".5"'
          ) +
          D(`<rect x="64" y="110" width="72" height="18" rx="2" fill="#161616"/>`) +
          T(100, 123.2, "reverb", 9.5, "#e9e9e6", 'font-weight="400" letter-spacing="1"') +
          sw(100, 148, 9);
      } else if (v === "bluesky") {
        body = `<rect x="30" y="30" width="140" height="142" rx="7"/>`;
        const tg = (x, y) =>
          `<circle cx="${x}" cy="${y}" r="3.6" fill="${metal}"/>` +
          D(`<rect x="${x - 1}" y="${y - 7}" width="2" height="7" rx="1" fill="#e2e4e7"/>`);
        parts =
          [58, 86, 114, 142].map(x => jack(x, 24)).join("") +
          knob(56, 62, 13) +
          knob(144, 62, 13) +
          knob(72, 100, 9.5) +
          knob(100, 92, 9.5) +
          knob(128, 100, 9.5) +
          tg(88, 66) +
          tg(112, 66) +
          T(56, 82.5, "DECAY", 3.6, wh) +
          T(144, 82.5, "MIX", 3.6, wh) +
          T(88, 54, "MODE", 3.2, wh) +
          T(112, 54, "TYPE", 3.2, wh) +
          T(72, 116, "LOW DAMP", 3.1, wh) +
          T(100, 108.5, "PRE-DELAY", 3.1, wh) +
          T(128, 116, "HIGH DAMP", 3.1, wh) +
          led(60, 134) +
          led(140, 134) +
          T(60, 127, "FAVORITE", 3, wh) +
          T(140, 127, "BYPASS", 3, wh) +
          T(100, 138, "blueSky", 12, wh, 'font-weight="400"', F_SCRIPT) +
          T(100, 143, "reverberator", 3.4, wh) +
          sw(62, 157, 8.5) +
          sw(138, 157, 8.5);
      } else if (v === "bigsky") {
        body = `<rect x="14" y="40" width="172" height="128" rx="7"/>`;
        const ring = dim
          ? ""
          : [...Array(12)]
              .map((_, i) => {
                const r = ((i * 27 + 125) * Math.PI) / 180;
                return (
                  `<circle cx="${(46 + Math.cos(r) * 16).toFixed(1)}" cy="${(92 + Math.sin(r) * 16).toFixed(1)}` +
                  `" r="1.5" fill="${i === 4 ? "#9be36a" : "#1d5a4a"}"/>`
                );
              })
              .join("");
        parts =
          [112, 128, 144, 160, 176].map(x => jack(x, 34)).join("") +
          `<rect x="22" y="48" width="58" height="16" rx="1.5" fill="${dim ? "rgba(128,128,140,.35)" : "#0f1a14"}` +
          `"/>` +
          T(51, 60, "HALL 1", 9, "#7fdc5a", 'font-weight="400" letter-spacing="1"', F_MONO) +
          [104, 126, 148, 170].map(x => knob(x, 56, 7.5)).join("") +
          [108, 130, 152, 174].map(x => knob(x, 84, 7.5)).join("") +
          ring +
          knob(46, 92, 10) +
          ["VALUE", "DECAY", "PRE-DELAY", "MIX"].map((t, i) => T(104 + 22 * i, 68.5, t, 3, wh)).join("") +
          ["TONE", "PARAM 1", "PARAM 2", "MOD"].map((t, i) => T(108 + 22 * i, 96.5, t, 3, wh)).join("") +
          T(46, 116, "TYPE", 3.6, wh) +
          T(126, 126, "BigSky", 14, wh, 'font-weight="400"', F_SCRIPT) +
          [44, 100, 156]
            .map(
              (x, i) =>
                sw(x, 152, 8.5) +
                D(`<circle cx="${x - 9}" cy="136" r="1.6" fill="${i === 1 ? "#9be36a" : "#5f7f86"}"/>`) +
                T(x + 3, 138, "ABC"[i], 4.6, wh)
            )
            .join("") +
          D(`<path d="M57 152 H87 M113 152 H143" stroke="#e8f4f6" stroke-width=".5" stroke-opacity=".7"/>`);
      } else {
        // rv500
        body = `<rect x="16" y="34" width="168" height="136" rx="5"/>`;
        parts =
          [128, 142, 156, 170].map(x => jack(x, 28)).join("") +
          D(
            `<path d="M17 114 H183" stroke="#000" stroke-opacity=".5" stroke-width="1"/><path ` +
              `d="M17 115.2 H183" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/>`
          ) +
          T(
            152,
            46.5,
            "REVERB RV-500",
            7.5,
            wh,
            'font-style="italic" font-weight="400" textLength="54" lengthAdjust="spacingAndGlyphs"',
            F_SERIF
          ) +
          knob(40, 82, 11) +
          T(40, 65, "MODE", 3.6, wh) +
          `<rect x="58" y="60" width="48" height="36" rx="2" fill="${dim ? "rgba(128,128,140,.35)" : "#0d1218"}` +
          `"/>` +
          D(`<rect x="61" y="63" width="42" height="30" fill="#1d2a38"/>`) +
          T(82, 82, "RV-500", 9, "#79b6e0", 'textLength="34" lengthAdjust="spacingAndGlyphs"') +
          D(
            [
              [113, 70],
              [125, 70],
              [113, 86],
              [125, 86]
            ]
              .map(([x, y]) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1" fill="#111"/>`)
              .join("")
          ) +
          T(119, 97, "WRITE", 2.6, wh) +
          knob(141, 64, 7.5) +
          knob(160, 64, 7) +
          knob(176, 64, 6.5) +
          knob(160, 92, 7) +
          knob(176, 92, 6.5) +
          T(141, 53.5, "TIME", 2.6, wh) +
          T(160, 53.5, "PRE-DLY", 2.4, wh) +
          T(176, 53.5, "E.LEVEL", 2.4, wh) +
          T(160, 82, "LOW", 2.6, wh) +
          T(176, 82, "HIGH", 2.6, wh) +
          [46, 100, 154]
            .map(
              (x, i) =>
                sw(x, 152, 9) +
                D(
                  i === 1
                    ? `<rect x="${x - 1.4}" y="128" width="2.8" height="8" rx="1.4" fill="#0f0f10"/>`
                    : `<rect x="${x - 1.4}" y="128" width="2.8" height="8" rx="1.4" fill="#2f7bff"/><rect x="${x - 3}` +
                        `" y="126.5" width="6" height="11" rx="3" fill="#2f7bff" opacity=".25"/>`
                ) +
                T(x, 124, ["A", "B", "TAP/CTL"][i], 4.4, wh)
            )
            .join("") +
          D(`<path d="M60 152 H86 M114 152 H140" stroke="${wh}" stroke-width=".5" stroke-opacity=".7"/>`);
      }
      break;
    }
    case "plastic": {
      // the black plastic pedal case of the Arion SRV-1 and the Roadkill, drawn from photos of real ones:
      // knobs along the top, a band with the name, the ribbed rubber pad below. srv1: red band, slide switch, four
      // knobs;
      // roadkill: silver label, three knobs. Makers' names left off on purpose (project rule).
      const srv = a.v === "srv1",
        wh = "#f4f4f0",
        D = s => (dim ? "" : s),
        pad = dim ? "rgba(128,128,140,.2)" : "#151516";
      const T = (x, y, t, sz, col, more, fam) =>
        dim
          ? ""
          : `<text x="${x}" y="${y}" text-anchor="middle" font-family="` +
            (fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)) +
            `" font-size="${sz}" ` +
            (/font-weight/.test(more || "") ? "" : 'font-weight="800"') +
            ` fill="${col}" ${more || ""}>${t}</text>`;
      body = `<path d="M60 22 H140 Q148 22 148 30 V166 Q148 174 140 174 H60 Q52 174 52 166 V30 Q52 22 60 22 Z"/>`;
      parts =
        D(
          `<path d="M54 74 H146" stroke="#000" stroke-opacity=".5" stroke-width="1"/><path ` +
            `d="M54 75.2 H146" stroke="#fff" stroke-opacity=".1" stroke-width=".6"/>`
        ) +
        (srv
          ? [70, 90, 110, 130].map(x => knob(x, 52, 7.5)).join("") +
            `<rect x="94" y="27" width="12" height="5.5" rx="1" fill="${metal}"/>` +
            D(`<rect x="95.5" y="28" width="4" height="3.5" fill="#222"/>`) +
            ["LEVEL", "COLOR", "F.BACK", "D.TIME"].map((t, i) => T(70 + 20 * i, 41.5, t, 2.9, wh)).join("") +
            `<rect x="55" y="80" width="90" height="18" fill="${dim ? "rgba(128,128,140,.3)" : "#c4262b"}"/>` +
            T(100, 88, "STEREO REVERB", 5.2, wh, 'textLength="62" lengthAdjust="spacingAndGlyphs"') +
            T(100, 95.5, "SRV-1", 5, wh)
          : [72, 100, 128].map(x => knob(x, 52, 8.5)).join("") +
            ["LEVEL", "TONE", "DIST."].map((t, i) => T(72 + 28 * i, 39.5, t, 3.4, wh)).join("") +
            `<rect x="62" y="80" width="76" height="17" rx="2" fill="${dim ? "rgba(128,128,140,.3)" : "#c9ccd1"}` +
            `"/>` +
            T(
              100,
              92.5,
              "RoadKill",
              10,
              "#151515",
              'font-weight="900" font-style="italic" textLength="58" lengthAdjust="spacingAndGlyphs"'
            )) +
        `<rect x="58" y="104" width="84" height="62" rx="5" fill="${pad}"/>` +
        D(
          [111, 117, 123, 129, 135, 141, 147, 153, 159]
            .map(
              y =>
                `<line x1="62" y1="${y}" x2="138" y2="${y}" stroke="#000" stroke-width="1"/><line x1="62" y1="${y + 1}` +
                `" x2="138" y2="${y + 1}" stroke="#3a3a3d" stroke-width=".5"/>`
            )
            .join("")
        );
      break;
    }
    case "rat": {
      // every RAT drawn from photos of real ones; a.v picks the pedal.
      // bud: the hand-built prototype, a black box with orange ends and silver knobs; fringe, metal, filter: the
      // big wrap-around box
      // with "The RAT" in an outlined box; jug: the long Juggernaut, five knobs and two switches; deuce: the
      // two-channel Deucetone;
      // wf: the small box with the white name plate; black, rat2, rat2s: the black face (rat2 adds the light, rat2s
      // the sloped box);
      // turbo, ydr: red-skirted knobs; fat: two toggles and a light; brat: the pink box; lil: the mini.
      // Makers' names, badges and the cartoon rat left off on purpose (project rule).
      const v = a.v || "black",
        wh = "#f2f2ee",
        red = "#d3272b",
        D = s => (dim ? "" : s);
      const T = (x, y, t, sz, col, more, fam) =>
        dim
          ? ""
          : `<text x="${x}" y="${y}" text-anchor="middle" font-family="` +
            (fam || (/font-weight="900"/.test(more || "") ? F_HEAVY : F_LAB)) +
            `" font-size="${sz}" ` +
            (/font-weight/.test(more || "") ? "" : 'font-weight="800"') +
            ` fill="${col}" ${more || ""}>${t}</text>`;
      const silver = (x, y, r) =>
        dim
          ? knob(x, y, r)
          : (kp.push([x, y, r]),
            `<circle cx="${x}" cy="${y}" r="${r}" fill="#b9bdc2"/><circle cx="${x}" cy="${y}" r="${(r * 0.72).toFixed(2)}` +
              `" fill="#e1e3e6"/><circle cx="${(x - r * 0.25).toFixed(2)}" cy="${(y - r * 0.25).toFixed(2)}` +
              `" r="${(r * 0.22).toFixed(2)}" fill="#fff" opacity=".7"/><line x1="${x}" y1="${y}" x2="${x}` +
              `" y2="${(y - r * 0.8).toFixed(2)}" stroke="#333" stroke-width="1.3" stroke-linecap="round"/>`);
      const chrome = (x, y, r) =>
        knob(x, y, r) +
        D(
          `<circle cx="${x}" cy="${y}" r="${(r * 0.58).toFixed(2)}" fill="#d9dcdf"/><circle cx="${(x - r * 0.15).toFixed(2)}` +
            `" cy="${(y - r * 0.15).toFixed(2)}" r="${(r * 0.2).toFixed(2)}" fill="#fff" opacity=".7"/>`
        );
      const ribbed = (x, y, r) =>
        knob(x, y, r) +
        D(
          `<circle cx="${x}" cy="${y}" r="${(r - 0.8).toFixed(2)}" fill="none" stroke="#3c3c3e" ` +
            `stroke-width="1.4" stroke-dasharray="1 1.1"/>`
        );
      const skirt = (x, y, r) =>
        `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${dim ? "rgba(128,128,140,.32)" : red}"/>` +
        knob(x, y, r) +
        D(
          [...Array(9)]
            .map((_, i) => {
              const d = ((135 + i * 33.75) * Math.PI) / 180,
                R = r + 3.2;
              return (
                `<line x1="${(x + Math.cos(d) * R).toFixed(1)}" y1="${(y + Math.sin(d) * R).toFixed(1)}` +
                `" x2="${(x + Math.cos(d) * (R + 1.6)).toFixed(1)}" y2="${(y + Math.sin(d) * (R + 1.6)).toFixed(1)}` +
                `" stroke="${red}" stroke-width=".6"/>`
              );
            })
            .join("")
        );
      // the RAT name: black letters on a white plate, or white letters in a white-edged black box
      const plate = (cx, cy, w, h, white, txt) =>
        D(
          `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="${white ? wh : "#0e0e0e"}` +
            `" stroke="${wh}" stroke-width="${white ? 0 : 1}"/>`
        ) +
        T(
          cx,
          (cy + h * 0.3).toFixed(1),
          txt || "RAT",
          Math.min(h * 0.74, (w * 0.8) / (0.86 * (txt || "RAT").length)).toFixed(1),
          white ? "#111" : wh,
          'font-weight="900" font-stretch="expanded"'
        );
      // the knob names in a white-edged strip of three cells
      const strip = (x0, x1, y, labs, cw) => {
        if (dim) return "";
        let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="8" fill="none" stroke="${wh}" stroke-width=".6"/>`,
          x = x0;
        labs.forEach((t, i) => {
          const w = (x1 - x0) * cw[i];
          if (i)
            s +=
              `<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y + 8}" stroke="${wh}` +
              `" stroke-width=".6"/>`;
          s += T(
            (x + w / 2).toFixed(1),
            y + 5.6,
            t,
            3.5,
            wh,
            textW(t, 3.5, "sans", 0.2) > w - 2
              ? `textLength="${(w - 2.4).toFixed(1)}" lengthAdjust="spacingAndGlyphs"`
              : ""
          );
          x += w;
        });
        return s;
      };
      const DFV = ["DISTORTION", "FILTER", "VOLUME"],
        CW = [0.42, 0.25, 0.33];
      if (["bud", "fringe", "metal", "filter"].includes(v)) {
        body = `<rect x="36" y="28" width="128" height="146" rx="${v === "bud" ? 7 : 5}"/>`;
        if (v === "bud") {
          const org = dim ? "rgba(128,128,140,.3)" : "#e8742a";
          parts =
            `<path d="M43 28 H157 Q164 28 164 35 V46 H36 V35 Q36 28 43 28 Z" fill="${org}"/><path ` +
            `d="M36 156 H164 V167 Q164 174 157 174 H43 Q36 174 36 167 Z" fill="${org}"/>` +
            D(
              [
                [42, 33],
                [158, 33],
                [42, 169],
                [158, 169]
              ]
                .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#7a3b12"/>`)
                .join("")
            ) +
            T(64, 40.5, "&#8592; AMP", 5, "#141414") +
            T(136, 40.5, "AXE &#8592;", 5, "#141414") +
            [64, 100, 136].map(x => silver(x, 72, 10)).join("") +
            ["DIST.", "TONE", "VOL."].map((t, i) => T(64 + 36 * i, 57.5, t, 5, "#e8742a")).join("") +
            T(
              100,
              114,
              "THE RAT",
              16,
              "#e8742a",
              'font-weight="900" font-stretch="expanded" textLength="84" lengthAdjust="spacingAndGlyphs"'
            ) +
            sw(100, 138, 10.5);
        } else {
          const kn = v === "metal" ? silver : v === "fringe" ? chrome : ribbed;
          parts =
            D(`<path d="M36 34 H164" stroke="#fff" stroke-opacity=".14" stroke-width="1"/>`) +
            [62, 100, 138].map(x => kn(x, 66, 10.5)).join("") +
            ["DISTORTION", v === "filter" ? "FILTER" : "TONE", "VOLUME"]
              .map((t, i) => T(62 + 38 * i, 50, t, 4.4, wh))
              .join("") +
            D(`<rect x="62" y="88" width="76" height="34" rx="6" fill="none" stroke="${wh}" stroke-width="1.4"/>`) +
            T(73, 100.5, "The", 8, wh, 'font-weight="400" font-style="italic"', F_SERIF) +
            T(106, 116, "RAT", 20, wh, 'font-weight="900" font-stretch="expanded"') +
            sw(100, 148, 11);
        }
      } else if (v === "jug" || v === "deuce") {
        body = `<rect x="20" y="50" width="160" height="114" rx="4"/>`;
        if (v === "jug") {
          parts =
            [40, 68, 96, 130, 160].map(x => chrome(x, 78, 8.5)).join("") +
            D(`<path d="M40 65 V61.5 H56 M80 61.5 H96 V65" fill="none" stroke="${wh}" stroke-width=".6"/>`) +
            T(68, 63, "DISTORTION", 4, wh) +
            T(130, 66, "MIX", 4, wh) +
            T(160, 66, "MASTER", 3.6, wh) +
            T(72, 102, "The", 9, wh, 'font-weight="500"', F_CAPS) +
            T(
              100,
              119,
              "JUGGERNAUT",
              13,
              wh,
              'font-weight="500" letter-spacing="1.2" textLength="118" lengthAdjust="spacingAndGlyphs"',
              F_CAPS
            ) +
            D(`<path d="M110 122.5 Q126 134 146 126.5" fill="none" stroke="${wh}" stroke-width=".9"/>`) +
            sw(60, 140, 8.5) +
            sw(140, 140, 8.5) +
            T(60, 156, "DISTORTION", 3.6, wh) +
            T(140, 156, "EFFECT", 3.6, wh);
        } else {
          parts =
            [36, 56, 76, 124, 144, 164].map(x => knob(x, 72, 7.5)).join("") +
            ["DIST", "FILTER", "VOL"]
              .map((t, i) => T(36 + 20 * i, 61, t, 3, wh) + T(124 + 20 * i, 61, t, 3, wh))
              .join("") +
            T(100, 100, "DEUCETONE", 9, red, 'font-weight="900" textLength="68" lengthAdjust="spacingAndGlyphs"') +
            T(100, 119, "RAT", 17, wh, 'font-weight="900" font-stretch="expanded"') +
            led(56, 122) +
            led(144, 122) +
            sw(56, 144, 9) +
            sw(144, 144, 9);
        }
      } else if (v === "lil") {
        body = `<rect x="62" y="28" width="76" height="144" rx="5"/>`;
        parts =
          `<rect x="78" y="22" width="12" height="7" rx="2" fill="${metal}"/><rect x="110" y="22" width="12" height="7" rx="2" fill="${metal}` +
          `"/>` +
          strip(66, 134, 35, DFV, CW) +
          knob(84, 59, 5.5) +
          knob(116, 59, 5.5) +
          knob(100, 77, 5.5) +
          T(76, 92, "LIL'", 5, wh, 'font-weight="400" font-style="italic"') +
          plate(100, 104, 54, 20, false) +
          sw(100, 140, 9.5);
      } else {
        body = `<rect x="56" y="24" width="88" height="148" rx="6"/>`;
        const slope = ["turbo", "rat2s", "fat", "ydr"].includes(v),
          xs = [74, 100, 126];
        parts =
          (slope
            ? D(
                `<path d="M56 30 H144 V46 H56 Z" fill="#000" opacity=".22"/><path d="M58 46.5 H142" ` +
                  `stroke="#fff" stroke-opacity=".18" stroke-width=".7"/>`
              )
            : "") +
          (v === "brat"
            ? `<rect x="50" y="52" width="6" height="9" rx="1" fill="${metal}"/><rect x="144" y="52" width="6" height="9" rx="1" fill="${metal}` +
              `"/>`
            : "");
        if (v === "brat")
          parts +=
            xs.map(x => knob(x, 60, 8.5)).join("") +
            ["VOLUME", "TONE", "DISTORTION"]
              .map((t, i) =>
                T(xs[i], 46, t, 3.6, "#1b1b1b", t.length > 8 ? 'textLength="21" lengthAdjust="spacingAndGlyphs"' : "")
              )
              .join("") +
            T(
              100,
              100,
              "BRAT",
              22,
              "#f5a623",
              'font-weight="900" stroke="#3a1020" stroke-width="1" paint-order="stroke" textLength="62" lengthAdjust="spacingAndGlyphs"'
            );
        else if (v === "turbo" || v === "ydr")
          parts +=
            strip(60, 140, 33, DFV, CW) +
            xs.map(x => skirt(x, 62, 7.5)).join("") +
            (v === "turbo"
              ? T(84, 92, "Turbo", 13, red, 'font-weight="900" font-style="italic"') +
                T(112, 110, "RAT", 18, wh, 'font-weight="900" font-stretch="expanded"')
              : T(
                  100,
                  92,
                  "You Dirty",
                  11,
                  wh,
                  'font-weight="900" font-style="italic" textLength="64" lengthAdjust="spacingAndGlyphs"'
                ) + T(100, 113, "RAT", 20, wh, 'font-weight="900" font-stretch="expanded"'));
        else if (v === "fat")
          parts +=
            strip(60, 140, 33, DFV, CW) +
            xs.map(x => knob(x, 58, 8)).join("") +
            [84, 116]
              .map(
                x =>
                  `<circle cx="${x}" cy="80" r="3.2" fill="${metal}"/>` +
                  D(`<rect x="${x - 0.9}" y="73.5" width="1.8" height="6.5" rx=".9" fill="#e2e4e7"/>`)
              )
              .join("") +
            led(100, 80) +
            plate(100, 103, 62, 18, true, "FATRAT");
        else
          parts +=
            strip(60, 140, 33, DFV, CW) +
            (v === "wf"
              ? D(
                  xs
                    .map(
                      x =>
                        `<path d="M${x - 10.5} 66 A11 11 0 1 1 ${x + 10.5} 66" fill="none" stroke="${wh}" stroke-width=".5"/>`
                    )
                    .join("")
                )
              : "") +
            xs.map(x => knob(x, 60, 8.5)).join("") +
            plate(100, 96, 66, 24, v === "wf", v === "rat2" || v === "rat2s" ? "RAT2" : "RAT");
        if (["rat2", "rat2s", "turbo", "ydr"].includes(v)) parts += led(100, 124);
        parts += sw(100, 148, 10.5);
      }
      break;
    }
    case "kit": {
      // Season 3 pedals: each one is described in data.js (a.b box, a.K knobs, a.L knob names, a.N printed
      // words, footswitches, lights and buttons), drawn from photos or written descriptions of the real pedal.
      // Makers' names, logos and people's names are left off on purpose (project rule).
      ({ body, parts, extra } = kitArt(a, { id, dim, kc, metal, knob, sw, led }));
      break;
    }
    case "wedge":
      body = `<path d="M38 72 L162 48 L166 162 L34 162 Z"/>`;
      parts = row(a.k, 82, 68, 132, 10) + sw(100, 132, 11);
      break;
    default:
      body = `<rect x="58" y="30" width="84" height="140" rx="8"/>`;
      parts =
        (a.k === 1
          ? knob(100, 62, 12)
          : a.k === 2
            ? knob(80, 58, 10) + knob(120, 58, 10)
            : a.k === 3
              ? knob(78, 56, 10) + knob(122, 56, 10) + knob(100, 82, 8)
              : knob(80, 52, 9) + knob(120, 52, 9) + knob(80, 82, 9) + knob(120, 82, 9)) +
        led(100, 112) +
        sw(100, 140, 11);
  }
  if (a.d && a.d.worn && !dim)
    extra +=
      `<pattern id="${id}w" width="11" height="9" patternUnits="userSpaceOnUse">` +
      `<circle cx="2" cy="3" r="1.3" fill="#000" opacity=".14"/>` +
      `<circle cx="8" cy="7" r=".9" fill="#fff" opacity=".2"/>` +
      `<rect x="5" y="1" width="3" height=".8" fill="#000" opacity=".1"/></pattern>`;
  const shade = body.replace(/\/>$/, ` fill="url(#${id})"/>`);
  // printed face details from the real pedal (product name, knob labels, ring), only on owned cards.
  // Rule from the user: never print a maker's name or web address on a drawing.
  let face = "";
  if (a.d && !dim) {
    const d = a.d,
      ink = d.ink || "#1b1b1b",
      bg = d.face || a.c;
    const T = (x, y, t, sz, w, col, more) =>
      t
        ? `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="middle" ` +
          `font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="${(+sz).toFixed(2)}" font-weight="${w}` +
          `" fill="${col}" ${more || ""}>${esc(t)}</text>`
        : "";
    // every printed word is fitted inside the face it sits on, so nothing runs off the side
    const E = faceEdge(a),
      M = 3;
    const fitW = (lines, sz, kind, ls, y, lo, hi) => {
      // shrink to fit between lo and hi (defaults: the face edges at y)
      const [l, r] = E(y),
        L = Math.max(lo ?? -1e9, l + M),
        R = Math.min(hi ?? 1e9, r - M),
        w = Math.max(...lines.map(t => textW(t, sz, kind, ls)));
      return w > R - L ? (sz * (R - L)) / w : sz;
    };
    const below = d.below || [],
      LS = 0.4,
      lsz = kp.length >= 5 ? 4.2 : 5,
      MIN = 3.4;
    // knob names: each may use the room up to halfway to the next knob on its row, and up to the face's edge
    const lab = (d.labels || [])
      .map((t, i) => {
        const k = kp[i];
        if (!k || !t) return null;
        const dn = below.includes(i);
        return { t, i, x: k[0], dn, y: dn ? k[1] + k[2] + 6.5 : k[1] - k[2] - 3.2 };
      })
      .filter(Boolean);
    lab.forEach(L => {
      const row = lab.filter(o => o !== L && o.dn === L.dn && Math.abs(o.y - L.y) < 4);
      const lo = Math.max(-1e9, ...row.filter(o => o.x < L.x).map(o => (o.x + L.x) / 2 + 1)),
        hi = Math.min(1e9, ...row.filter(o => o.x > L.x).map(o => (o.x + L.x) / 2 - 1));
      const [l, r] = E(L.y),
        left = Math.max(lo, l + M),
        right = Math.min(hi, r - M);
      let lines = [L.t],
        sz = lsz,
        w = textW(L.t, sz, "sans", LS);
      if (w > right - left && L.t.includes(" ") && textW(L.t, MIN, "sans", LS) > right - left) {
        // too long even when small: two lines
        const cut =
          L.t.lastIndexOf(" ", Math.ceil(L.t.length / 2)) > 0
            ? L.t.lastIndexOf(" ", Math.ceil(L.t.length / 2))
            : L.t.indexOf(" ");
        lines = [L.t.slice(0, cut), L.t.slice(cut + 1)];
      }
      w = Math.max(...lines.map(t => textW(t, sz, "sans", LS)));
      if (w > right - left) {
        sz = Math.max(MIN, (sz * (right - left)) / w);
        w = Math.max(...lines.map(t => textW(t, sz, "sans", LS)));
      }
      const x = Math.min(Math.max(L.x, left + w / 2), right - w / 2),
        gap = sz * 1.08;
      lines.forEach((t, j) => {
        const y = L.dn ? L.y + j * gap : L.y - (lines.length - 1 - j) * gap;
        face += T(x, y, t, sz, 800, ink, `letter-spacing="${LS}"`);
      });
    });
    if (a.s === "nano") {
      if (d.top) face += T(100, 36, d.top, 5.5, 700, ink);
      if (d.ring) face += `<circle cx="100" cy="134" r="24" fill="none" stroke="${d.ring}" stroke-width="4.5"/>`;
    }
    if (d.logo && d.smile && a.s === "round") {
      // the Fuzz Face's name curves under the switch like a mouth
      const k = a.small ? 56 / 72 : 1,
        y0 = a.small ? 136 : 146,
        L = d.logo[0].length,
        dy = 14 * k,
        sz = (a.small ? 8.5 : 11) * (L > 9 ? 0.76 : 1),
        w = Math.max(34 * k, L * sz * 0.36 + 4);
      extra += `<path id="${id}m" d="M${100 - w} ${y0} Q100 ${y0 + dy} ${100 + w} ${y0}" fill="none"/>`;
      face +=
        `<text text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="${sz.toFixed(1)}` +
        `" letter-spacing=".6" fill="${d.lc || ink}"><textPath href="#${id}m" startOffset="50%">${esc(d.logo[0].toUpperCase())}` +
        `</textPath></text>`;
    } else if (d.logo && a.s === "wah") {
      // the name sits on the toe of the rubber treadle, the model line under it
      const k = a.small ? 0.78 : 1,
        Y = v => (176 - (176 - v) * k).toFixed(1),
        sz = fitW([d.logo[0]], 9 * k * (d.logo[0].length > 9 ? 0.82 : 1), d.font || "sans", 0.4, +Y(56));
      const fam =
        d.font === "script"
          ? "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive"
          : d.font === "serif"
            ? "Georgia, 'Times New Roman', serif"
            : "Plus Jakarta Sans, Arial, sans-serif";
      face +=
        `<text x="100" y="${Y(56)}" text-anchor="middle" font-family="${fam}" font-style="${d.font === "script" ? "italic" : "normal"}` +
        `" font-weight="800" font-size="${sz.toFixed(1)}" letter-spacing=".4" fill="${d.lc || "#e9e6df"}` +
        `">` +
        esc(d.font ? d.logo[0] : d.logo[0].toUpperCase()) +
        `</text>`;
      if (d.sub)
        face += T(
          100,
          Y(65),
          d.sub.toUpperCase(),
          fitW([d.sub.toUpperCase()], 4.2 * k, "sans", 0.6, +Y(65)),
          700,
          d.lc || "#e9e6df",
          'letter-spacing=".6" opacity=".8"'
        );
    } else if (d.logo) {
      // where the name sits on each body, between the knobs and the light or switch
      const spot = {
        nano: [92, 108, 15, d.font === "script" ? 19 : 13],
        klon: [100, 88, 0, 15],
        mini: [100, 119, 0, 10],
        boss: [100, 132, 0, 11],
        ts: [100, 126, 0, 11],
        muff:
          a.lay === "tri"
            ? [100, a.small ? 120 : 122, 0, a.small ? 10 : 12]
            : [100, a.small ? 104 : 100, 0, a.small ? 10 : 13],
        wide: [100, 110, 0, 12],
        coffin: [100, 44, 0, 14],
        wedge: [100, 112, 0, 11],
        round: [100, a.small ? 140 : 150, 0, a.small ? 8.5 : 11],
        tape: [100, d.sub ? 151 : 154, 0, 8],
        box: [100, a.k === 4 ? 104 : 101, 0, 12]
      }[a.s] || [100, a.k === 4 ? 104 : 101, 0, 12];
      const lines = [].concat(d.logo),
        script = d.font === "script",
        serif = d.font === "serif";
      const fam = script
        ? "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive"
        : serif
          ? "Georgia, 'Times New Roman', serif"
          : "Plus Jakarta Sans, Arial, sans-serif";
      const kind = script ? "script" : serif ? "serif" : d.font === "light" ? "light" : "sans",
        shown = lines.map(t => (serif || script || d.font === "light" ? t : t.toUpperCase()));
      const n = lines.length,
        sz0 = (script ? spot[3] : spot[3] * (n > 1 ? 0.78 : 1)) * (lines.some(t => t.length > 8) ? 0.82 : 1),
        gap0 = script ? 15 : sz0 * 0.95;
      const ys = lines.map(
        (t, i) => spot[1] - (a.s === "nano" || a.s === "coffin" ? 0 : ((n - 1) * gap0) / 2) + i * gap0
      );
      // multi-line names that sit off-centre (Soul Food, Tone Bender) are checked one line at a time, each from its own x
      const xs = lines.map((t, i) =>
        a.s === "nano" ? (n > 1 ? (i ? 106 : 92) : 100) : a.s === "coffin" ? (i ? 104 : 86) : spot[0]
      );
      const sz = Math.min(
          ...shown.map((t, i) => {
            const [l, r] = E(ys[i]),
              half = Math.min(xs[i] - l, r - xs[i]) - M;
            const w = textW(t, sz0, kind, script || serif || kind === "light" ? 0 : 0.3);
            return w > half * 2 ? (sz0 * half * 2) / w : sz0;
          })
        ),
        gap = script ? 15 : sz * 0.95;
      face += lines
        .map(
          (t, i) =>
            `<text x="` +
            xs[i] +
            `" y="` +
            (spot[1] - (a.s === "nano" || a.s === "coffin" ? 0 : ((n - 1) * gap) / 2) + i * gap).toFixed(1) +
            `" text-anchor="middle" font-family="${fam}" font-style="${script ? "italic" : "normal"}` +
            `" font-weight="${serif ? 700 : d.font === "light" ? 500 : 800}" font-size="${sz.toFixed(1)}` +
            `" ` +
            (script || serif || d.font === "light" ? "" : 'letter-spacing=".3"') +
            ` fill="${d.lc || ink}"` +
            (script ? ` stroke="${bg}" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round"` : "") +
            `>` +
            esc(serif || script || d.font === "light" ? t : t.toUpperCase()) +
            `</text>`
        )
        .join("");
      if (d.sub) {
        const sy = spot[1] + ((n - 1) * gap) / 2 + 7.5;
        face += T(
          spot[0],
          sy,
          d.sub.toUpperCase(),
          fitW([d.sub.toUpperCase()], 3.8, "sans", 0.6, sy),
          700,
          d.lc || ink,
          'letter-spacing=".6"'
        );
      }
    }
    if (d.worn) face += body.replace(/\/>$/, ` fill="url(#${id}w)"/>`);
  }
  return (
    `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="${id}` +
    // one light, from the left and a little above, like a lamp beside the bench: the left side catches it and
    // the right side falls into shade
    `" x1="0" y1=".3" x2="1" y2=".7">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".3"/>` +
    `<stop offset=".38" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>${extra}</defs>` +
    floorShadow(p.id) +
    under +
    // the box's lower side, so the pedal reads as a metal box and not a flat cut-out
    (dim
      ? ""
      : `<g class="lip" transform="translate(0 5)"><g fill="${c}">${body}</g><g fill="#000" opacity=".42">${body}</g></g>`) +
    `<g fill="${c}">${body}</g>${shade}${parts}${face}` +
    (worn && !dim ? roadWorn(p, id, body) : "") +
    (dim
      ? `<text x="100" y="118" text-anchor="middle" font-family="Plus Jakarta Sans, ` +
        `sans-serif" font-weight="800" font-size="46" fill="rgba(128,128,140,.75)">?</text>`
      : "") +
    `</svg>`
  );
}

/* where each pedal's case meets the floor, in the drawing's 200 by 200 box: the middle of the case, half the shadow's
   width and the case's lowest line, then the pedals that share them. Measured from the case alone, without its jacks or
   plugs, so the shadow sits centred under it. A round case touches the floor on a narrower patch, so its shadow is
   narrower. A new pedal needs its own entry; without one it gets the most common. */
const FLOOR = Object.fromEntries(
  [
    [
      100,
      50,
      177,
      "ts-od855 ts808 ts9 st9 ts9-ri ts9dx ts808-ri ts808hw ts9b nts keeley-ts9 boss-sd1 dly-dm2 dly-dd2 dly-dm3 dly-dd3 dly-dm2w dly-re2 rv-rv2 rv-rv3 rv-rv5 rv-rv6 ch-ce2 ch-ce3 ch-ce5 ch-ch1 ch-ce2w ch-dc2 ph-ph1 ph-ph3"
    ],
    [
      100,
      49,
      177,
      "maxon-od808 ts7 hoof rat-white rat-black rat-rat2 rat-turbo rat-brat rat-ydr rat-rat2s rat-wfri rat-fat ch-tc10"
    ],
    [100, 57, 179, "ff-arb ff-dallas ff-crest ff-arb90 jdf2 jhf1 jbf3b ejf1 rv-hg"],
    [100, 65, 177, "bm-tri bm-v3 bm-opamp sov-cw sov-tall sov-green sov-black bm-nyc"],
    [100, 47, 181, "bm-tri-ri bm-ram-ri bm-opamp-ri green-ri nano-bm bm2 soulfood"],
    [100, 45, 163, "ffm1 ffm2 ffm3 ffm4 ffm6 oct-octavia"],
    [98, 72, 171, "wah-clyde-pic"],
    [100, 50, 183, "wah-clyde-script wah-v846 wah-zw45 wah-v846hw"],
    [100, 49, 183, "wah-to-cb wah-jen-cb wah-gcb95 wah-gcb95f wah-cm95"],
    [100, 69, 179, "rat-bud rat-fringe rat-metal rat-filter rat-vri"],
    [100, 40, 171, "ph-p90script ph-p90block ph-p90 ph-p90sri ph-p45"],
    [100, 85, 173, "dly-dm1 rv-6g15 rv-tube76 rv-63ri"],
    [100, 51, 175, "little-bm bass-bm ch-sch1"],
    [100, 43, 177, "sunface rat-lil ch-fx65"],
    [100, 41, 167, "bb-pot bb-mg bb-pantheon"],
    [100, 49, 179, "musket ph-ph7"],
    [100, 81, 165, "fm3 ph-ps1"],
    [100, 45, 177, "fulltone69 oct-honey"],
    [100, 76, 175, "klon-gold klon-silver"],
    [100, 36, 179, "tumnus horseman"],
    [94, 55, 183, "wah-535q wah-105q"],
    [100, 81, 175, "dly-ep3 ph-minip"],
    [100, 53, 179, "rv-srv1 rat-roadkill"],
    [100, 85, 169, "rat-jug rat-deuce"],
    [100, 55, 171, "bb-original bb-reissue"],
    [100, 40, 167, "bb-1962 bb-1962x"],
    [100, 43, 173, "oct-of2 ch-smallclone"],
    [100, 43, 175, "oct-3699 ph-smallstone"],
    [100, 39, 177, "ch-cs505 ch-cs9"],
    [100, 51, 155, "ch-scf ch-scfgold"],
    [100, 51, 177, "ts10"],
    [100, 62, 179, "ts5"],
    [100, 35, 177, "tsmini"],
    [98, 57, 149, "muff-fuzz"],
    [100, 69, 173, "bm-ram"],
    [100, 85, 171, "deluxe-bm"],
    [100, 61, 177, "behringer-vd"],
    [100, 46, 181, "supa-tb"],
    [100, 51, 179, "m173"],
    [100, 58, 181, "tonebender"],
    [100, 75, 175, "ktr"],
    [100, 45, 179, "archer"],
    [100, 47, 179, "conspiracy"],
    [100, 77, 175, "zentara"],
    [100, 49, 181, "badmonkey"],
    [98, 59, 183, "wah-95q"],
    [105, 54, 183, "wah-sw95"],
    [100, 41, 183, "wah-cbm95"],
    [100, 59, 183, "wah-morley-pw"],
    [100, 61, 183, "wah-badhorsie"],
    [100, 81, 179, "dly-echoplex"],
    [100, 83, 175, "dly-copicat"],
    [100, 83, 173, "dly-echorec"],
    [100, 87, 171, "dly-re201"],
    [100, 85, 179, "dly-re20"],
    [100, 81, 171, "dly-mm"],
    [100, 83, 168, "dly-dmm"],
    [100, 85, 177, "dly-dmm1100"],
    [100, 47, 177, "dly-cc"],
    [100, 87, 173, "rv-voxer"],
    [100, 91, 159, "rv-gramp"],
    [100, 89, 159, "rv-prem90"],
    [100, 53, 177, "rv-fx45"],
    [100, 79, 173, "rv-spking"],
    [100, 75, 177, "rv-bluesky"],
    [100, 91, 173, "rv-bigsky"],
    [100, 89, 175, "rv-rv500"],
    [100, 49, 173, "bb-bb2"],
    [100, 79, 145, "bb-kot-early"],
    [100, 69, 153, "bb-kot"],
    [100, 35, 169, "bb-dot"],
    [100, 43, 185, "bb-brothers"],
    [100, 45, 167, "bb-snouse"],
    [100, 41, 179, "oct-tycobrahe"],
    [100, 39, 179, "oct-rocket"],
    [100, 41, 165, "oct-octavix"],
    [100, 41, 171, "oct-mxr"],
    [100, 47, 175, "oct-superfuzz"],
    [100, 79, 151, "oct-foxx"],
    [100, 81, 151, "oct-blender"],
    [100, 91, 155, "oct-shields"],
    [100, 53, 161, "oct-scrambler"],
    [100, 82, 161, "ch-ce1"],
    [100, 55, 163, "ch-analogman"],
    [100, 57, 177, "ph-badstone"],
    [100, 85, 157, "ph-ap7"],
    [100, 47, 183, "ph-mutron"],
    [100, 44, 179, "ph-pt909"],
    [100, 79, 165, "ph-ph44"]
  ].flatMap(([x, r, y, ids]) => ids.split(" ").map(id => [id, [x, r, y]]))
);
/* a finished drawing: the shadow on the floor, what stands under the case, the case with its lower side, the print with
   the light over it, and the parts that stand on top */
const framed = (id, k, dim, worn) =>
  `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="${id}` +
  // one light, from the left and a little above, like a lamp beside the bench: the left side catches it and the right
  // side falls into shade
  `" x1="0" y1=".3" x2="1" y2=".7">` +
  `<stop offset="0" stop-color="#fff" stop-opacity=".3"/>` +
  `<stop offset=".38" stop-color="#fff" stop-opacity="0"/>` +
  `<stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>${k.defs}</defs>` +
  floorShadow(id, k.floor) +
  k.lay.u +
  // the box's lower side, so the pedal reads as a metal box and not a flat cut-out
  (dim
    ? ""
    : `<g class="lip" transform="translate(0 5)"><g fill="${k.c}">${k.body}</g><g fill="#000" opacity=".42">${k.body}</g></g>`) +
  `<g fill="${k.c}">${k.body}</g>${k.lay.p}${dim ? "" : k.over(`url(#${id})`) + (k.edge || "")}${k.lay.h}${worn}` +
  (dim
    ? `<text x="100" y="118" text-anchor="middle" font-family="Plus Jakarta Sans, ` +
      `sans-serif" font-weight="800" font-size="46" fill="rgba(128,128,140,.75)">?</text>`
    : "") +
  `</svg>`;
// two soft ovals, one wide and faint, one close and darker, straight under the case
const floorShadow = (id, own) => {
  const [x, r, y] = own || FLOOR[id] || [100, 50, 177],
    h = Math.max(6, Math.round(r * 0.12));
  return (
    `<ellipse class="fs" cx="${x}" cy="${y}" rx="${r + 7}" ry="${h + 2}" fill="#000" opacity=".14"/>` +
    `<ellipse class="fs" cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="#000" opacity=".3"/>`
  );
};

/* ---------- the kit drawings (Season 3 families) ----------
   One drawing routine for many pedals, steered by the pedal's own art data:
   b [x, y, w, h, rx] the case, seen from above; sh "rect" (default), "boss" (the compact pedal with its hinged
   plate and rubber pad), "wedge" (a raised ledge across the back), "rocket" (round front, two fins at the back)
   or "round" (rounded ends); tp [x, y, w, h, colour] a top panel; R extra panels [x, y, w, h, colour, rx];
   K knobs [x, y, r, cap colour]; L knob names in the order of K (Lb: the ones printed below their knob), lc their
   colour; N printed words [text, x, y, size, { f font, c colour, it italic, w weight, mw widest }];
   fs footswitches [x, y, r]; ld lights [x, y]; bt buttons [x, y, w, h, colour]; pd a ridged rubber pad
   [x, y, w, h]; tg toggles [x, y]; jk side jacks ("l", "r", "t"); tx a finish: "velvet", "brushed" or "hammer". */
function kitArt(a, o) {
  const { id, dim, metal, knob, sw, led } = o;
  const [bx, by, bw, bh, brx] = a.b || [58, 26, 84, 146, 7];
  const sh = a.sh || "rect";
  let body,
    parts = "",
    extra = "";
  if (sh === "rocket") {
    const r = bw / 2;
    body =
      `<path d="M${bx} ${by + 10} L${bx + 8} ${by} L${bx + 18} ${by + 12} H${bx + bw - 18} L${bx + bw - 8} ${by}` +
      ` L${bx + bw} ${by + 10} V${by + bh - r} A${r} ${r} 0 0 1 ${bx} ${by + bh - r} Z"/>`;
  } else if (sh === "round") {
    body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${Math.min(bw, bh) / 2}"/>`;
  } else body = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${brx ?? 7}"/>`;
  const rect = (x, y, w, h, col, rx, more) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx ?? 2}" fill="${col}" ${more || ""}/>`;
  const jack = s =>
    s === "l"
      ? rect(bx - 6, by + 30, 6, 9, metal, 1)
      : s === "r"
        ? rect(bx + bw, by + 30, 6, 9, metal, 1)
        : rect(bx + bw / 2 - 18, by - 5, 9, 6, metal, 1) + rect(bx + bw / 2 + 9, by - 5, 9, 6, metal, 1);
  parts += (a.jk || (sh === "boss" ? ["l", "r"] : [])).map(jack).join("");
  if (!dim) {
    if (a.tx === "velvet")
      extra +=
        `<pattern id="${id}v" width="4" height="4" patternUnits="userSpaceOnUse">` +
        `<circle cx="1" cy="1" r=".7" fill="#fff" opacity=".16"/><circle cx="3" cy="3" r=".6" fill="#000" opacity=".2"/></pattern>`;
    if (a.tx === "brushed")
      extra +=
        `<pattern id="${id}v" width="40" height="2.4" patternUnits="userSpaceOnUse">` +
        `<rect y=".4" width="40" height=".4" fill="#fff" opacity=".22"/><rect x="9" y="1.6" width="20" height=".3" fill="#000" opacity=".08"/></pattern>`;
    if (a.tx === "hammer")
      extra +=
        `<pattern id="${id}v" width="9" height="8" patternUnits="userSpaceOnUse">` +
        `<circle cx="3" cy="3" r="2.4" fill="#fff" opacity=".1"/><circle cx="7.5" cy="6.5" r="2" fill="#000" opacity=".12"/></pattern>`;
    if (a.tx) parts += body.replace(/\/>$/, ` fill="url(#${id}v)"/>`);
    if (sh === "wedge") {
      // the raised ledge across the back that guards the knobs
      const lh = a.lh || 44;
      parts +=
        rect(bx, by, bw, lh, "#000", brx ?? 7, 'opacity=".28"') +
        `<path d="M${bx + 2} ${by + lh} H${bx + bw - 2}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>`;
    }
    if (sh === "boss") {
      parts +=
        `<path d="M${bx + 2} ${by + 74.5} H${bx + bw - 2}" stroke="#000" stroke-opacity=".45" stroke-width="1"/>` +
        `<path d="M${bx + 2} ${by + 75.6} H${bx + bw - 2}" stroke="#fff" stroke-opacity=".18" stroke-width=".6"/>` +
        rect(bx + 38, by + bh - 4, 14, 5.5, metal, 1.5);
      if (!a.pd) a = { ...a, pd: [bx + 5, by + 110, bw - 10, 32] };
    }
    if (a.tp) parts += rect(a.tp[0], a.tp[1], a.tp[2], a.tp[3], a.tp[4], a.tp[5] ?? 3);
    for (const r of a.R || []) parts += rect(r[0], r[1], r[2], r[3], r[4], r[5] ?? 2, r[6] || "");
    if (a.pd) {
      const [x, y, w, h] = a.pd;
      parts += rect(x, y, w, h, "#1c1c1d", 3);
      for (let yy = y + 6; yy < y + h - 2; yy += 5)
        parts +=
          `<line x1="${x + 3}" y1="${yy}" x2="${x + w - 3}" y2="${yy}" stroke="#000" stroke-width="1"/>` +
          `<line x1="${x + 3}" y1="${yy + 1}" x2="${x + w - 3}" y2="${yy + 1}" stroke="#3a3a3d" stroke-width=".5"/>`;
    }
    for (const [x, y, w, h, col] of a.bt || [])
      parts +=
        rect(x, y, w, h, col || "#d8d8d4", 1.5) + rect(x + 1, y + h - 2, w - 2, 1.4, "#000", 0.6, 'opacity=".25"');
    for (const [x, y] of a.tg || [])
      parts +=
        `<circle cx="${x}" cy="${y}" r="3.6" fill="${metal}"/>` +
        `<rect x="${x - 1.1}" y="${y - 9}" width="2.2" height="9" rx="1" fill="#e4e6e9" stroke="#8b9096" stroke-width=".4"/>`;
  }
  for (const k of a.K || []) {
    const [x, y, r, cap] = k;
    parts += knob(x, y, r);
    if (cap && !dim)
      parts +=
        `<circle cx="${x}" cy="${y}" r="${(r * 0.58).toFixed(1)}" fill="${cap}"/>` +
        `<line x1="${x}" y1="${y}" x2="${x}" y2="${(y - r * 0.55).toFixed(1)}" stroke="${/^#(f|e|d)/i.test(cap) ? "#222" : "#fff"}" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  for (const f of a.fs || []) parts += sw(f[0], f[1], f[2] || 10);
  for (const l of a.ld || [])
    parts += dim
      ? ""
      : `<circle class="ledg" cx="${l[0]}" cy="${l[1]}" r="4.5" fill="#ff3b3b" opacity=".22"/><circle class="led" cx="${l[0]}" cy="${l[1]}" r="2.3" fill="#ff3b3b"/>`;
  if (!dim) {
    // lettering: the app's own faces plus display faces that echo the real pedals' printed names (all loaded by
    // index.html). wk is each face's rough width next to the bold sans, so a name can be fitted inside the face.
    const fam = {
      sans: [F_LAB, 1],
      heavy: [F_HEAVY, 1.05],
      serif: [F_SERIF, 0.9],
      caps: [F_CAPS, 1.05],
      script: [F_SCRIPT, 0.95],
      mono: [F_MONO, 1],
      shrikhand: ["Shrikhand, " + F_HEAVY, 1.2],
      righteous: ["Righteous, " + F_LAB, 0.95],
      bebas: ["'Bebas Neue', " + F_LAB, 0.62],
      oswald: ["Oswald, " + F_LAB, 0.75],
      barlow: ["'Barlow Condensed', " + F_LAB, 0.72],
      kaushan: ["'Kaushan Script', " + F_SCRIPT, 0.85],
      marker: ["'Permanent Marker', " + F_SCRIPT, 0.95],
      yellowtail: ["Yellowtail, " + F_SCRIPT, 0.75],
      lobster: ["Lobster, " + F_SCRIPT, 0.8],
      audiowide: ["Audiowide, " + F_LAB, 1.2],
      orbitron: ["Orbitron, " + F_LAB, 1.3],
      russo: ["'Russo One', " + F_LAB, 1.1],
      bungee: ["Bungee, " + F_HEAVY, 1.3],
      monoton: ["Monoton, " + F_HEAVY, 1.45],
      slab: ["'Alfa Slab One', " + F_SERIF, 1.15],
      abril: ["'Abril Fatface', " + F_SERIF, 0.95],
      fredoka: ["Fredoka, " + F_LAB, 0.95],
      racing: ["'Racing Sans One', " + F_LAB, 0.95]
    };
    /* one printed word. Besides font (f), colour (c), italic (it), weight (w), letter spacing (ls) and widest (mw):
       sx stretches it sideways (0.8 narrower, 1.2 wider), sk slants it by degrees, st and sw outline it, sh puts a
       printed shadow under it (sd its offset), and wd sets the width of Archivo's letters (62 to 125). */
    const T = (t, x, y, sz, op = {}) => {
      const [ff, wk] = fam[op.f] || fam.sans,
        mw = op.mw ?? bw - 10,
        ls = op.ls || 0,
        sx = op.sx || 1,
        w = textW(t, sz, op.f === "serif" || op.f === "caps" ? "serif" : "sans", ls) * wk * sx,
        s = w > mw ? (sz * mw) / w : sz;
      const tf =
          sx !== 1 || op.sk
            ? ` transform="translate(${x} ${y})${op.sk ? ` skewX(${-op.sk})` : ""}${sx !== 1 ? ` scale(${sx} 1)` : ""}"`
            : "",
        X = tf ? 0 : x,
        Y = tf ? 0 : y,
        base =
          ` text-anchor="${op.a || "middle"}" font-family="${ff}" font-size="${s.toFixed(2)}"` +
          ` font-weight="${op.w || (op.f === "script" ? 400 : 800)}" font-style="${op.it ? "italic" : "normal"}"` +
          (op.wd ? ` font-stretch="${op.wd}%" style="font-variation-settings:'wdth' ${op.wd}"` : "") +
          (ls ? ` letter-spacing="${ls}"` : ""),
        d = op.sd || 0.6;
      return (
        (op.sh
          ? `<text x="${X + d}" y="${Y + d}"${tf}${base} fill="${op.sh}"${op.st ? ` stroke="${op.sh}" stroke-width="${op.sw || 1}" stroke-linejoin="round"` : ""}>${esc(t)}</text>`
          : "") +
        `<text x="${X}" y="${Y}"${tf}${base} fill="${op.c || a.ink || "#1b1b1b"}"` +
        (op.st ? ` stroke="${op.st}" stroke-width="${op.sw || 1}" stroke-linejoin="round" paint-order="stroke"` : "") +
        `>${esc(t)}</text>`
      );
    };
    const K = a.K || [],
      lb = a.Lb || [];
    (a.L || []).forEach((t, i) => {
      const k = K[i];
      if (!k || !t) return;
      const dn = lb.includes(i),
        // each name may use the room up to halfway to the next knob on its row
        near = K.filter((q, j) => j !== i && Math.abs(q[1] - k[1]) < 4).map(q => Math.abs(q[0] - k[0]));
      const room = Math.min(near.length ? Math.min(...near) - 2 : 40, bw - 8);
      // lf: the knob names' font (default the plain sans); lk true keeps their case as printed
      parts += T(a.lk ? t : t.toUpperCase(), k[0], dn ? k[1] + k[2] + 5.2 : k[1] - k[2] - 2.6, a.lsz || 3.4, {
        c: a.lc,
        mw: room,
        w: a.lw || 700,
        ls: a.lf ? 0 : 0.2,
        f: a.lf,
        it: a.li
      });
    });
    for (const n of a.N || []) parts += T(n[0], n[1], n[2], n[3], n[4] || {});
  }
  return { body, parts, extra };
}

/* road-worn art: copy 5 of a pedal scuffs its paint, the way a pedal looks after years on a gigging board.
   The marks are seeded by the pedal's id, so the same pedal always wears the same way. */
const isWorn = id => (S.owned[id]?.n || 0) >= 5 && !(S.clean && S.clean[id]);
function roadWorn(p, id, body) {
  const r = rng(seedOf(p.id + ":worn")),
    f = n => n.toFixed(1);
  let s =
    `<defs><clipPath id="${id}rw">${body}</clipPath><radialGradient id="${id}` +
    `rg" cx=".5" cy=".46" r=".62">` +
    `<stop offset=".5" stop-color="#2a1c10" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#2a1c10" stop-opacity=".5"/></radialGradient></defs><g clip-path="url(#${id}` +
    `rw)">`;
  s += `<rect width="200" height="200" fill="url(#${id}rg)"/>`;
  // a boot scuff low on the case
  s +=
    `<ellipse cx="${f(70 + r() * 60)}" cy="${f(150 + r() * 22)}" rx="${f(22 + r() * 16)}" ry="${f(7 + r() * 5)}` +
    `" fill="#1b130c" opacity=".2" transform="rotate(${f(-12 + r() * 24)} 100 160)"/>`;
  // fine scratches
  for (let i = 0; i < 16; i++) {
    const x = 18 + r() * 164,
      y = 18 + r() * 164,
      l = 5 + r() * 22,
      a = (r() < 0.7 ? -0.7 : 0.4) + (r() - 0.5) * 0.8;
    s +=
      `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * l)}" y2="${f(y + Math.sin(a) * l)}` +
      `" stroke="#fff" stroke-opacity="${(0.22 + r() * 0.28).toFixed(2)}" stroke-width="${(0.5 + r() * 0.8).toFixed(2)}` +
      `" stroke-linecap="round"/>`;
  }
  // chipped paint showing bare metal, mostly near the edges
  for (let i = 0; i < 9; i++) {
    const edge = r() < 0.7,
      ang = r() * Math.PI * 2,
      rad = edge ? 62 + r() * 40 : r() * 55;
    const cx = 100 + Math.cos(ang) * rad,
      cy = 100 + Math.sin(ang) * rad * 0.95,
      k = 1.6 + r() * 3.6,
      pts = [];
    for (let j = 0; j < 6; j++) {
      const t = (j / 6) * Math.PI * 2,
        q = k * (0.55 + r() * 0.7);
      pts.push(f(cx + Math.cos(t) * q) + "," + f(cy + Math.sin(t) * q));
    }
    s +=
      `<polygon points="${pts.join(" ")}" fill="#c7c1b4" opacity=".9"/><polygon points="${pts.join(" ")}` +
      `" fill="none" stroke="#3a2a1a" stroke-opacity=".35" stroke-width=".6"/>`;
  }
  return s + `</g>`;
}

/* full art: epic and legendary cards owned by the player get a whole-card scene behind the pedal */
export const seedOf = id => {
  let h = 2166136261;
  for (const ch of String(id)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
export const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export function scene(p, wide) {
  /* printed card stock: each family has its own ink, printed flat on cream card. Rarity shows as print cost, not
     as light: commons are one flat ink, uncommons add a halftone screen, rares stand on a floor in the family's bright colour, epics on one of brushed steel, legendaries
     gold foil on black stock (the only card that glows; see goldScene below). */
  if (p.t >= 4) return goldScene(p, wide);
  const id = "s" + ++uid,
    W = 200,
    H = 280,
    t = p.t,
    fc = famCol(p.f),
    paper = "#efe6d3",
    deep = mix(fc, "#15110d", 0.5),
    tint = mix(fc, paper, 0.66),
    // a small shift between inks, like a press that is a hair out of register; each card drifts its own way
    sd = seedOf(p.id),
    dx = (((sd >> 3) % 5) - 2) * 0.35,
    dy = (((sd >> 7) % 5) - 2) * 0.35;
  let defs =
    `<pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<circle cx="2.5" cy="2.5" r="1.25" fill="${deep}"/></pattern>` +
    `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>` +
    `<mask id="${id}m"><rect width="${W}" height="${H}" fill="url(#${id}f)"/></mask>` +
    `<radialGradient id="${id}o" gradientUnits="userSpaceOnUse" cx="100" cy="136" r="96"><stop offset=".38" stop-color="#fffbee" stop-opacity=".94"/>` +
    `<stop offset=".66" stop-color="#fffbee" stop-opacity=".58"/><stop offset="1" stop-color="#fffbee" stop-opacity="0"/></radialGradient>`;
  // the field: paper, then the family ink as a flat tint; from uncommon up a halftone thickens toward the floor
  let g =
    `<rect width="${W}" height="${H}" fill="${paper}"/>` +
    // the ink runs a little past every edge, so the drift never leaves a strip of bare card down one side
    `<rect x="${dx - 3}" y="${dy - 3}" width="${W + 6}" height="${H + 6}" fill="${tint}"/>` +
    (t >= 1
      ? `<rect x="${dx - 3}" y="${dy - 3}" width="${W + 6}" height="${H + 6}" fill="url(#${id}h)" mask="url(#${id}m)" opacity=".55"/>`
      : "");
  // a pale spot of bare card behind the pedal, so a green pedal still reads on green stock. It goes under the floor, so
  // a rare's colour and an epic's steel stay clean
  g += `<rect width="${W}" height="${H}" fill="url(#${id}o)"/>`;
  if (t >= 2) {
    // a third ink: the floor the pedal stands on, in the family's bright colour, printed slightly out of register and
    // running down behind the plate
    const ink3 = t === 3 ? `url(#${id}s)` : fc;
    if (t === 3)
      defs +=
        `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf0f5"/>` +
        `<stop offset=".28" stop-color="#7f8d9b"/><stop offset=".46" stop-color="#f8fbfd"/>` +
        `<stop offset=".6" stop-color="#66727f"/><stop offset=".82" stop-color="#c3ced8"/>` +
        `<stop offset="1" stop-color="#505c68"/></linearGradient>` +
        // brushed metal: fine light and dark hairlines along the band's slope
        `<pattern id="${id}b" width="${W}" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-5.14)">` +
        `<rect width="${W}" height=".6" fill="#fff" opacity=".32"/><rect y="1.7" width="${W}" height=".5" fill="#000" opacity=".1"/></pattern>`;
    const band = `M0 ${168 + dy}L${W} ${150 + dy}V${H + 4}H0Z`;
    g += `<path d="${band}" fill="${ink3}" opacity="${t === 3 ? 1 : 0.85}"/>`;
    if (t === 3)
      // the brushed grain, and a bright bevel on the far edge, like a sheet of metal
      g +=
        `<path d="${band}" fill="url(#${id}b)"/>` +
        `<path d="M0 ${168 + dy}L${W} ${150 + dy}" stroke="#fff" stroke-width="2" opacity=".85"/>` +
        `<path d="M0 ${171 + dy}L${W} ${153 + dy}" stroke="#4a5058" stroke-width=".8" opacity=".35"/>`;
  }
  return (
    `<svg class="scene-art" viewBox="0 0 ${W} ${H}` +
    `" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${g}</svg>`
  );
}
/* a legendary's scene: black card stock with a sunburst and a double ring stamped in gold foil behind the pedal, and
   the family's colour glowing in the middle, so a black or a gold pedal both stand out. One gradient runs across all
   the foil, from deep brown to nearly white, as light does on metal. Everything is still and drawn once.
   The ring fills a 200 by 200 box round (100, 100), which css/4-cards.css sets in the middle of the art window at every
   card size, with the rays running on past it; the pedal sits in the same box (SEAT, below). wide: a bigger square
   cut from the same drawing, for the share picture, which has nothing to run on into. */
const GLOW = { r: 116, mid: 0.84, edge: 0.38, stock: 0.12 };
const RAYS = (() => {
  // long and short rays by turns, from just outside the ring to past the card's corners
  let d = "";
  const N = 64,
    at = (r, a) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * 2 * Math.PI,
      w = i % 2 ? 0.0045 : 0.016;
    d += `M${at(i % 2 ? 108 : 94, a)}L${at(240, a - w)}L${at(240, a + w)}Z`;
  }
  return d;
})();
export const WIDE = 320;
function goldScene(p, wide) {
  const id = "s" + ++uid,
    fc = famCol(p.f),
    stop = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`,
    foil = [
      [0, "#8a5a18"],
      [0.18, "#e3b653"],
      [0.3, "#fffbe6"],
      [0.42, "#d9a740"],
      [0.58, "#8f5f1b"],
      [0.72, "#f3d586"],
      [0.8, "#fff6d2"],
      [1, "#8a5a18"]
    ];
  return (
    `<svg class="scene-art" viewBox="${wide ? `${100 - WIDE / 2} ${100 - WIDE / 2} ${WIDE} ${WIDE}` : "0 0 200 200"}" aria-hidden="true"><defs>` +
    `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="200" y2="220">` +
    foil.map(([o, c]) => stop(o, c)).join("") +
    `</linearGradient><radialGradient id="${id}l" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="${GLOW.r}">` +
    stop(0, mix(fc, "#fff2cf", 0.55)) +
    stop(0.5, fc, GLOW.mid) +
    stop(0.78, fc, GLOW.edge) +
    stop(1, fc, 0) +
    `</radialGradient></defs><rect x="-100" y="-100" width="400" height="400" fill="${mix(fc, "#0f0b08", GLOW.stock)}"/>` +
    `<rect x="-100" y="-100" width="400" height="400" fill="url(#${id}l)"/><path d="${RAYS}" fill="url(#${id}g)"/>` +
    `<g fill="none" stroke="url(#${id}g)"><circle cx="100" cy="100" r="88" stroke-width="2.2"/>` +
    `<circle cx="100" cy="100" r="83.5" stroke-width=".7"/></g></svg>`
  );
}
// mixes two #rrggbb colours: a share of the first, the rest of the second
function mix(a, b, k) {
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const x = h(a),
    y = h(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v * k + y[i] * (1 - k))
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
  );
}

// each pedal's number in the set: families in order, oldest first, like 012/068
let SETNO = null;
export function setNo(p) {
  if (!SETNO) {
    const fo = Object.fromEntries(P.families.map((f, i) => [f.id, i]));
    const l = P.pedals
      .slice()
      .sort((a, b) => fo[a.f] - fo[b.f] || (a.y || 9999) - (b.y || 9999) || a.n.localeCompare(b.n));
    SETNO = Object.fromEntries(l.map((x, i) => [x.id, i + 1]));
  }
  const w = String(P.pedals.length).length < 3 ? 3 : String(P.pedals.length).length,
    pad = n => String(n).padStart(w, "0");
  return pad(SETNO[p.id]) + "/" + pad(P.pedals.length);
}
/* each family's card stock: drives get tweed hatching, fuzzes a speaker-grille dot, the rest ripples, as on the
   Battle rows (css/6-games.css), and a stripe in the family's own colour */
const FAM_G = { ts: 0, kl: 0, rat: 0, bb: 0, bm: 1, ff: 1, oct: 1, wah: 2, dly: 2, rv: 2, ch: 2, ph: 2 };
let FAM_C;
const famCol = f => (FAM_C ||= Object.fromEntries(P.families.map(x => [x.id, x.c])))[f] || "#8a7a66";
const famName = f => P.families.find(x => x.id === f)?.n || "";
/* each drawing sits on the floor of its 200 by 200 box, so short pedals look low on a full-art card. These shifts
   [x, y] move the box so the pedal (with its floor shadow) sits in the middle; measured from the drawings with
   scripts/fit-art.py. A pedal not listed keeps its box as drawn. */
const FIT = {
  "ts-od855": [0, 2],
  ts808: [0, 2],
  "maxon-od808": [0, 4],
  ts9: [0, 2],
  st9: [0, 2],
  ts10: [0, 4],
  ts5: [0, 8],
  "ts9-ri": [0, 2],
  ts9dx: [0, 2],
  ts7: [0, 4],
  "ts808-ri": [0, 2],
  ts808hw: [0, 2],
  ts9b: [0, 2],
  tsmini: [0, 6],
  nts: [0, 2],
  "keeley-ts9": [0, 2],
  "boss-sd1": [0, 4],
  "muff-fuzz": [9, 11],
  "bm-tri": [0, 4],
  "bm-tri-ri": [0, 4],
  "bm-ram": [0, 6],
  "bm-ram-ri": [0, 4],
  "bm-v3": [0, 4],
  "bm-opamp": [0, 4],
  "bm-opamp-ri": [0, 4],
  "sov-cw": [0, 4],
  "sov-tall": [0, 4],
  "sov-green": [0, 4],
  "sov-black": [0, 4],
  "green-ri": [0, 4],
  "bm-nyc": [0, 4],
  "little-bm": [0, 6],
  "nano-bm": [0, 4],
  "deluxe-bm": [0, 12],
  "bass-bm": [0, 6],
  bm2: [0, 4],
  hoof: [0, 6],
  musket: [0, 4],
  "behringer-vd": [0, 4],
  fm3: [3, 18],
  "ff-arb": [0, 6],
  "ff-dallas": [0, 6],
  "ff-crest": [0, 6],
  "ff-arb90": [0, 6],
  jdf2: [0, 6],
  jhf1: [0, 6],
  jbf3b: [0, 6],
  ejf1: [0, 6],
  ffm1: [0, 6],
  ffm2: [0, 6],
  ffm3: [0, 6],
  ffm4: [0, 6],
  ffm6: [0, 6],
  m173: [0, 3],
  sunface: [0, 2],
  fulltone69: [0, 2],
  tonebender: [0, 2],
  "klon-gold": [0, 18],
  "klon-silver": [0, 18],
  ktr: [4, 19],
  soulfood: [0, 4],
  archer: [0, 3],
  tumnus: [0, 6],
  conspiracy: [0, 4],
  horseman: [0, 6],
  zentara: [0, 14],
  badmonkey: [0, 4],
  "wah-clyde-pic": [0, 6],
  "wah-clyde-script": [0, 6],
  "wah-to-cb": [0, 6],
  "wah-v846": [0, 6],
  "wah-jen-cb": [0, 6],
  "wah-gcb95": [0, 6],
  "wah-535q": [-6, 6],
  "wah-105q": [-6, 6],
  "wah-95q": [-2, 6],
  "wah-gcb95f": [0, 6],
  "wah-zw45": [0, 14],
  "wah-sw95": [5, 6],
  "wah-cm95": [0, 6],
  "wah-cbm95": [0, 32],
  "wah-v846hw": [0, 6],
  "wah-morley-pw": [0, 11],
  "wah-badhorsie": [0, 7],
  "dly-echoplex": [0, 8],
  "dly-copicat": [0, 12],
  "dly-echorec": [0, 12],
  "dly-ep3": [0, 10],
  "dly-re201": [0, 14],
  "dly-dm1": [0, 10],
  "dly-dm2": [0, 4],
  "dly-dd2": [0, 4],
  "dly-dm3": [0, 4],
  "dly-dd3": [0, 4],
  "dly-dm2w": [0, 4],
  "dly-re20": [0, 9],
  "dly-re2": [0, 4],
  "dly-mm": [0, 8],
  "dly-dmm": [0, 5],
  "dly-dmm1100": [0, 11],
  "dly-cc": [0, 6],
  "rv-6g15": [0, 13],
  "rv-voxer": [0, 17],
  "rv-gramp": [0, 18],
  "rv-prem90": [0, 20],
  "rv-tube76": [0, 13],
  "rv-fx45": [0, 4],
  "rv-srv1": [0, 4],
  "rv-rv2": [0, 4],
  "rv-spking": [0, 11],
  "rv-rv3": [0, 4],
  "rv-63ri": [0, 13],
  "rv-rv5": [0, 4],
  "rv-hg": [0, 6],
  "rv-bluesky": [0, 5],
  "rv-bigsky": [0, 9],
  "rv-rv6": [0, 4],
  "rv-rv500": [0, 7],
  "rat-bud": [0, 8],
  "rat-fringe": [0, 8],
  "rat-metal": [0, 8],
  "rat-jug": [0, 14],
  "rat-filter": [0, 8],
  "rat-white": [0, 4],
  "rat-black": [0, 4],
  "rat-rat2": [0, 4],
  "rat-turbo": [0, 4],
  "rat-vri": [0, 8],
  "rat-roadkill": [0, 4],
  "rat-brat": [0, 4],
  "rat-deuce": [0, 14],
  "rat-ydr": [0, 4],
  "rat-rat2s": [0, 4],
  "rat-wfri": [0, 4],
  "rat-lil": [0, 2],
  "rat-fat": [0, 4],
  "bb-original": [0, 4],
  "bb-bb2": [0, 6],
  "bb-reissue": [0, 4],
  "bb-kot-early": [0, 4],
  "bb-pot": [0, 2],
  "bb-dot": [0, 8],
  "bb-brothers": [0, 3],
  "bb-mg": [0, 2],
  "bb-1962": [0, 2],
  "bb-1962x": [0, 2],
  "bb-snouse": [0, 4],
  "oct-octavia": [0, 4],
  "oct-tycobrahe": [0, 6],
  "oct-of2": [0, 4],
  "oct-rocket": [0, 6],
  "oct-octavix": [0, 2],
  "oct-mxr": [0, 4],
  "oct-honey": [0, 4],
  "oct-superfuzz": [0, 3],
  "oct-foxx": [0, 7],
  "oct-blender": [0, 4],
  "oct-shields": [0, 8],
  "ch-ce1": [0, 8],
  "ch-ce2": [0, 4],
  "ch-ce3": [0, 4],
  "ch-ce5": [0, 4],
  "ch-ch1": [0, 4],
  "ch-ce2w": [0, 4],
  "ch-dc2": [0, 4],
  "ch-smallclone": [0, 2],
  "ch-analogman": [0, 5],
  "ch-cs505": [0, 4],
  "ch-cs9": [0, 4],
  "ch-tc10": [0, 4],
  "ch-sch1": [0, 4],
  "ch-fx65": [0, 4],
  "ch-scf": [0, -7],
  "ch-scfgold": [0, -7],
  "ph-ps1": [0, 14],
  "ph-minip": [0, 18],
  "ph-p90script": [0, 6],
  "ph-p90block": [0, 6],
  "ph-p90": [0, 6],
  "ph-p90sri": [0, 6],
  "ph-p45": [0, 6],
  "ph-smallstone": [0, 6],
  "ph-badstone": [0, 6],
  "ph-ap7": [0, 10],
  "ph-ph1": [0, 4],
  "ph-ph3": [0, 4],
  "ph-mutron": [0, 6],
  "ph-pt909": [0, 4],
  "ph-ph44": [0, 13],
  "ph-ph7": [0, 4]
};
/* mini pedals are drawn as big as full-size ones, so on a card they shrink to roughly their real size next to the
   full-size pedal of their family (measured drawing heights, scaled to the real length ratio):
   TS Mini about three quarters the length of a TS808 (Ibanez calls it roughly half the size); Fuzz Face Minis "less
   than one-third the overall size" of the original (Guitar World, 2014), about 0.6 across; Nano Big Muff 115 mm and
   Little Big Muff 121 mm long against about 178 mm for a full Big Muff (EHX dealer specs); Cry Baby Mini about half
   the size of a Cry Baby (Dunlop), drawn smaller already. */
const SCALE = {
  tsmini: 0.78,
  ffm1: 0.77,
  ffm2: 0.77,
  ffm3: 0.77,
  ffm4: 0.77,
  ffm6: 0.77,
  "nano-bm": 0.6,
  "little-bm": 0.68,
  "wah-cbm95": 0.9
};
/* a legendary sits in the middle of its gold ring: how far down its box the middle of the pedal's own body is, and how
   far the body reaches from there (its corners, or the edge of a round one). Measured from the drawings without the
   floor shadow, and without jacks, switches or a handle that stick out. */
const SEAT = {
  ts808: [99.5, 87],
  "bm-tri": [99.5, 96],
  "ff-arb": [104.5, 84],
  "klon-gold": [115.5, 88],
  "wah-clyde-pic": [102, 92],
  "dly-echoplex": [102.5, 105],
  "rv-6g15": [112.5, 98],
  "rat-bud": [103.5, 96],
  "bb-original": [100.5, 85],
  "oct-octavia": [101.5, 85],
  "ch-ce1": [102.5, 93],
  "ph-ps1": [108.5, 93]
};
const SEAT_R = 76; // the body reaches this far, and the ring's inner line is at 83.5
const centred = (svg, id) => {
  if (SEAT[id]) {
    const [cy, far] = SEAT[id],
      w = (200 * far) / SEAT_R;
    // no floor shadow: the pedal hangs in its ring, and the shadow would dull the gold at one side
    return svg
      .replace(/<ellipse class="fs"[^>]*>/g, "")
      .replace(
        'viewBox="0 0 200 200"',
        `viewBox="${(100 - w / 2).toFixed(2)} ${(cy - w / 2).toFixed(2)} ${w.toFixed(2)} ${w.toFixed(2)}"`
      );
  }
  const f = FIT[id] || [0, 0],
    s = SCALE[id] || 1;
  if (!FIT[id] && s === 1) return svg;
  const w = +(200 / s).toFixed(2),
    o = 100 - w / 2,
    r = n => +n.toFixed(2);
  return svg.replace('viewBox="0 0 200 200"', `viewBox="${r(o + f[0])} ${r(o + f[1])} ${w} ${w}"`);
};
// which part of the maple picture a rare's name strip is cut from, so no two neighbours look alike: how far along, how far down
export const mapleCut = p => {
  const sd = seedOf(p.id);
  return [((sd >>> 7) % 5) / 4, ((sd >>> 11) % 3) / 2];
};
// the pedal as a full card draws it (centred and sized as on the card), for the share picture
export const cardArt = p => centred(art(p, false), p.id);
export const famColour = p => famCol(p.f),
  famLabel = p => famName(p.f);
// a model number like OD-855 stays in one piece when a name runs to two lines (an invisible joiner on each side of
// its hyphen)
const noBreak = s => s.replace(/(\w)-(?=\d)/g, "$1\u2060-\u2060");
// names that close up to stay on two lines: long ones on a small card, and beside a new card's red dot
function longName(p, o) {
  if (o.short) return shortName(p).length > 22 ? " long" : "";
  if (!o.dot || p.n.length <= 28) return "";
  return p.n.length > 45 ? " long longest" : " long";
}
// a rare's painted edge: a deeper shade of each family's own colour, rich enough that a slim line shows on a dark shelf
const EDGE = {
  ts: "#015e28",
  bm: "#8f151c",
  ff: "#8a2b0b",
  kl: "#815c0a",
  wah: "#5d2d97",
  dly: "#98184c",
  rv: "#673b1e",
  rat: "#4d5665",
  bb: "#254a6e",
  oct: "#124597",
  ch: "#006072",
  ph: "#9f440b"
};
export const edgeColour = p => EDGE[p.f] || "#3a3f47";
// the year on the plate: the first year when it is known, else the decade, else a plain word
export const plateYear = p => String(p.y || /\b\d{3}0s\b/.exec(p.yr)?.[0] || "Undated");
// short: a small card (the Showcase, a box's five), where the name leaves out its maker so it fits two lines
export function card(p, o = {}) {
  const own = !!S.owned[p.id] || o.force;
  const foil = own && (o.foil ?? S.owned[p.id]?.foil);
  const full = own,
    worn = own && !o.force && isWorn(p.id),
    wseed = seedOf(p.id + "/wear");
  return (
    `<div class="card t${p.t} g${FAM_G[p.f] ?? 2}${own ? "" : " miss"}${foil ? " foil" : ""}${full ? " full" : ""}` +
    `${worn ? " worn" : ""}${o.dot ? " hasdot" : ""}" style="--fc:${famCol(p.f)}${
      full && p.t === 2
        ? `;--cut:${mapleCut(p)
            .map(k => k * 100 + "%")
            .join(" ")};--paint:${edgeColour(p)}`
        : ""
    }">` +
    (o.dot ? `<i class="ndot" aria-hidden="true"></i>` : "") +
    // now and then a card has been handled: one corner rubbed pale, the same corner on that card every time
    (full && wseed % 7 === 0 ? `<i class="wear c${(wseed >>> 4) % 4}" aria-hidden="true"></i>` : "") +
    `<div class="nm${longName(p, o)}">` +
    `${o.short ? `<span>${esc(noBreak(shortName(p)))}</span>` : esc(noBreak(p.n))}</div>` +
    `<div class="art">${full ? scene(p) : `<span class="setno">${setNo(p)}</span>`}` +
    `${o.badge || ""}` +
    (foil ? `<span class="foiltag">Foil</span>` : "") +
    // how many copies you hold: a tag across from the foil tag, so the plate keeps one height with or without it
    (o.count && S.owned[p.id]?.n > 1 ? `<span class="cnt">x${S.owned[p.id].n}</span>` : "") +
    `${full ? centred(art(p, !own, worn), p.id) : art(p, !own, worn)}</div>` +
    `<div class="meta"><span class="tier">${TIERS[p.t]}</span><span>` +
    // every card has a line here, so the plate is the same height on all of them
    `${esc(plateYear(p))}` +
    // the spec plate's second line: the family and the pedal's number in the set
    (full
      ? `<small class="spec"><span class="sfam">${esc(famName(p.f))} · </span><b class="sno">${setNo(p)}</b></small>`
      : "") +
    `</span></div>${foil ? `<i class="shine" aria-hidden="true"></i>` : ""}</div>`
  );
}
