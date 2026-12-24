/* Pedal Pull: the twelve families as pedal faceplates, each drawn after a pedal its family is known for, with the
   family's name set in that pedal's kind of lettering. Nothing here changes the save. They come in four sizes:
   plateArt() is the full plate on the Collection's buttons, keyHTML() the small key that picks a family on the Board
   and in the Family trees, and a sound at Gig Night, headHTML() the wide plate over a family's tree, and nameHTML() a small nameplate that only
   says which family something is about, as on the Battle posters.
   A plate is a 120 by 72 drawing. The parts that move are classes css/18-families.css drives from the button:
   .fk knobs turn with --turn (how much of the family is collected) and .fl is the light (on while the family is the one
   shown). House rules for card art hold here too: no company names, no people's names. */

const HEAVY = "Archivo, 'Arial Black', Arial, sans-serif",
  SERIF = "'DM Serif Display', Georgia, serif",
  CAPS = "Cinzel, Georgia, serif";
/* a word on a plate. w is its width in the right typeface: the word is held to it, so while a typeface is still
   loading, or offline without it, the stand-in still fits the plate */
const T = (t, x, y, size, w, font, fill, more = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-family="${font}" fill="${fill}"` +
  `${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""} ${more}>${t}</text>`;
/* a raised knob: its shadow on the plate, the side of the skirt, the top, and a pointer that turns.
   cap is an inset coloured cap; ring draws the printed dial marks round it */
const K = (x, y, r, o = {}) =>
  (o.ring
    ? `<circle cx="${x}" cy="${y}" r="${r + 2.6}" fill="none" stroke="${o.ring}" stroke-width="1.5" ` +
      `stroke-dasharray=".9 ${(((r + 2.6) * 2 * Math.PI) / 16 - 0.9).toFixed(2)}"/>`
    : "") +
  `<ellipse cx="${x + r * 0.22}" cy="${y + r * 0.42}" rx="${r * 1.04}" ry="${r}" fill="#000" opacity=".34"/>` +
  `<circle cx="${x}" cy="${y + r * 0.16}" r="${r}" fill="${o.side || "#050505"}"/>` +
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.c || "#232323"}"/>` +
  `<path d="M${x - r * 0.8} ${y - r * 0.38}A${r * 0.89} ${r * 0.89} 0 0 1 ${x + r * 0.5} ${y - r * 0.74}" fill="none" ` +
  `stroke="#fff" stroke-opacity="${o.hi || 0.42}" stroke-width="${r * 0.12}" stroke-linecap="round"/>` +
  (o.cap ? `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="${o.cap}"/>` : "") +
  `<g class="fk"><circle cx="${x}" cy="${y}" r="${r}" fill="none"/><path d="M${x} ${y - r * (o.cap ? 0.05 : 0.15)}V${y - r * 0.86}" ` +
  `stroke="${o.p || "#f4efe4"}" stroke-width="${Math.max(1.3, r * 0.19)}" stroke-linecap="round"/></g>`;
// the light: a dark bezel, the lens, and the lit lens on top
const L = (x, y, r = 2.6) =>
  `<circle cx="${x}" cy="${y}" r="${r + 1.1}" fill="#15110d" opacity=".75"/><circle cx="${x}" cy="${y}" r="${r}" fill="#5a1712"/>` +
  `<g class="fl"><circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="#ff5a3c" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ff4a2e"/>` +
  `<circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.42}" fill="#ffe3d2"/></g>`;
// a repeating texture over the whole plate or one part of it
const tex = (id, w, h, body, at = `width="120" height="72"`) =>
  `<pattern id="fp-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern><rect ${at} fill="url(#fp-${id})"/>`;
const bg = c => `<rect width="120" height="72" fill="${c}"/>`;
// the rubber treadle along the foot of a compact pedal
const treadle =
  `<rect x="5" y="54.5" width="110" height="22" rx="2.5" fill="#1a1a1b"/>` +
  `<path d="M8 58.4H112M8 62.2H112M8 66H112M8 69.8H112" stroke="#000" stroke-width="1.5"/>` +
  `<path d="M8 59.4H112M8 63.2H112M8 67H112" stroke="#fff" stroke-opacity=".13" stroke-width=".6"/>`;
const crease = (y, a = 0.35) =>
  `<path d="M0 ${y}H120" stroke="#000" stroke-opacity="${a}" stroke-width="1"/>` +
  `<path d="M0 ${y + 1}H120" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/>`;

const coil = back =>
  Array.from({ length: 15 }, (_, i) => {
    const x = 50 + i * 4.1;
    return back
      ? `${x + 1.6} 64L${(x + 4.1).toFixed(1)} 56`
      : `${x.toFixed(1)} 56Q${(x + 2.6).toFixed(1)} 58.5 ${(x + 1.6).toFixed(1)} 64`;
  }).join("M");

const PLATES = {
  // green, three knobs, cream print in a bracket
  ts: () =>
    bg("#379349") +
    `<rect width="120" height="31" fill="#fff" opacity=".07"/>` +
    crease(31) +
    K(24, 15.5, 9, { ring: "#f3efdc" }) +
    K(96, 15.5, 9, { ring: "#f3efdc" }) +
    K(60, 19, 6.6) +
    L(60, 6.4, 2.2) +
    T(
      "TUBE SCREAMER",
      60,
      48.3,
      19,
      108,
      "'Barlow Condensed', sans-serif",
      "#f6f2df",
      `font-weight="700" text-anchor="middle"`
    ),
  // bare brushed steel, a row of knobs, red serif capitals
  bm: () =>
    bg("#cfcfc8") +
    tex(
      "bm",
      120,
      6,
      `<path d="M0 .8H74M31 2.2H120M12 3.7H66M80 5.1H112" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/><path d="M0 1.6H46M58 3H120M20 4.4H104" stroke="#55544e" stroke-opacity=".18" stroke-width=".6"/>`
    ) +
    K(22, 15, 8.4, { ring: "#2a2a2a" }) +
    K(60, 15, 8.4, { ring: "#2a2a2a" }) +
    K(98, 15, 8.4, { ring: "#2a2a2a" }) +
    L(41, 15, 2.1) +
    T("BIG MUFF", 60, 48, 23, 97, SERIF, "#c4201f", `text-anchor="middle"`),
  // the round red face: knobs for eyes, the black nose, and the name in the smile
  ff: () =>
    bg("#c23a2b") +
    tex(
      "ff",
      9,
      8,
      `<circle cx="2" cy="2" r="1.7" fill="#fff" opacity=".12"/><circle cx="6.6" cy="6" r="2" fill="#5a0f08" opacity=".2"/>`
    ) +
    `<circle cx="60" cy="16" r="66" fill="none" stroke="#7d1c12" stroke-width="2"/><circle cx="60" cy="15" r="66" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>` +
    `<path d="M60 4L71.5 33H48.5Z" fill="#191919" stroke="#191919" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M60 6L51 32M60 6L55 32M60 6V32M60 6L65 32M60 6L69 32" stroke="#fff" stroke-opacity=".13" stroke-width=".7"/>` +
    K(27, 15.5, 8.8, { ring: "#d9d6cc" }) +
    K(93, 15.5, 8.8, { ring: "#d9d6cc" }) +
    L(60, 23, 2.6) +
    `<path d="M7 28Q60 46 113 28Q108 42 92 49Q60 60 28 49Q12 42 7 28Z" fill="#160f0c" opacity=".35" transform="translate(1 1.6)"/>` +
    `<path d="M7 28Q60 46 113 28Q108 42 92 49Q60 60 28 49Q12 42 7 28Z" fill="#f4ecd8"/>` +
    `<path id="fp-smile" d="M12 40.5Q60 59 108 40.5" fill="none"/>` +
    `<text font-size="13.2" font-family="${HEAVY}" font-weight="900" fill="#1c1512" text-anchor="middle" letter-spacing=".6"><textPath href="#fp-smile" startOffset="50%">FUZZ FACE</textPath></text>`,
  // gold, oxblood knobs, engraved capitals
  kl: () =>
    bg("#cba24b") +
    `<path d="M0 0H70L30 72H0Z" fill="#fff" opacity=".12"/><path d="M96 0H120V72H60Z" fill="#4a2c05" opacity=".12"/>` +
    `<rect x="4.5" y="4.5" width="111" height="63" rx="6" fill="none" stroke="#7d5a18" stroke-width=".9"/>` +
    K(32, 17, 8.6, { c: "#661d1c", side: "#2b0908", hi: 0.5 }) +
    K(60, 17, 8.6, { c: "#661d1c", side: "#2b0908", hi: 0.5 }) +
    K(88, 17, 8.6, { c: "#661d1c", side: "#2b0908", hi: 0.5 }) +
    L(14, 17, 2.2) +
    T("KLON", 61, 49.5, 25, 89, CAPS, "#4a1612", `font-weight="700" text-anchor="middle" letter-spacing="3"`),
  // the rocker: ribbed rubber in a chrome rim, and a word that opens up like the sweep
  wah: () =>
    `<linearGradient id="fp-chr" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3f5f7"/><stop offset=".35" stop-color="#8d939a"/><stop offset=".55" stop-color="#dfe3e6"/><stop offset="1" stop-color="#6d737a"/></linearGradient>` +
    bg("url(#fp-chr)") +
    `<rect x="5" y="5" width="110" height="62" rx="4" fill="#161617"/>` +
    tex(
      "wah",
      5,
      8,
      `<path d="M1.2 0V8" stroke="#000" stroke-width="1.8"/><path d="M3.3 0V8" stroke="#fff" stroke-opacity=".17" stroke-width="1"/>`,
      `x="6" y="6" width="108" height="60" rx="3"`
    ) +
    `<rect x="17" y="9.5" width="86" height="37" rx="4" fill="#000" opacity=".6"/>` +
    `<rect x="17" y="8.5" width="86" height="37" rx="4" fill="url(#fp-chr)"/><rect x="18.6" y="10.1" width="82.8" height="33.8" rx="2.8" fill="#1b1b1d"/>` +
    `<text x="25" y="38.5" textLength="62" lengthAdjust="spacingAndGlyphs" font-family="Shrikhand, ${HEAVY}" fill="#f1ece0"><tspan font-size="19">W</tspan><tspan font-size="26">a</tspan><tspan font-size="34">h</tspan></text>` +
    L(94.5, 37, 2.2),
  // a hot pink compact whose name repeats and fades
  dly: () =>
    bg("#dd4c74") +
    crease(29) +
    K(23, 15, 8.6, {}) +
    K(97, 15, 8.6, {}) +
    K(60, 18, 5.6, {}) +
    L(60, 6.4, 2.2) +
    [3, 2, 1, 0]
      .map(i =>
        T(
          "Delay",
          8 + i * 16,
          47.5,
          21.5,
          61.7,
          HEAVY,
          ["#1c0d12", "#8f2646", "#b23a5e", "#c9446b"][i],
          `font-weight="800" font-style="italic" stroke="#dd4c74" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`
        )
      )
      .join("") +
    treadle,
  // a tolex and grille cloth tank with its springs showing
  rv: () =>
    bg("#4b3222") +
    tex(
      "tolex",
      4,
      4,
      `<circle cx="1" cy="1" r=".8" fill="#000" opacity=".3"/><circle cx="3" cy="3" r=".8" fill="#fff" opacity=".09"/>`
    ) +
    `<rect x="4" y="3.5" width="112" height="18" rx="2" fill="#17130f"/>` +
    K(20, 12, 6.6, { c: "#efe6d0", side: "#9b8f76", p: "#221a12", hi: 0.9 }) +
    K(42, 12, 6.6, { c: "#efe6d0", side: "#9b8f76", p: "#221a12", hi: 0.9 }) +
    K(64, 12, 6.6, { c: "#efe6d0", side: "#9b8f76", p: "#221a12", hi: 0.9 }) +
    L(104, 12, 3) +
    `<rect x="4" y="24.5" width="112" height="52" rx="2" fill="#d2bd8b"/>` +
    tex(
      "cloth",
      3,
      3,
      `<path d="M0 .7H3" stroke="#7d6232" stroke-opacity=".5" stroke-width=".6"/><path d="M.8 0V3" stroke="#fff" stroke-opacity=".4" stroke-width=".6"/>`,
      `x="4" y="24.5" width="112" height="52"`
    ) +
    `<path d="M4 25.5H116" stroke="#000" stroke-opacity=".45" stroke-width="2"/>` +
    // a spring: the far side of each coil, then the near side over it
    `<path d="M${coil(1)}" fill="none" stroke="#55585b" stroke-width="1.1"/><path d="M${coil(0)}" fill="none" stroke="#f4f5f6" stroke-width="1.5" stroke-linecap="round"/>` +
    T("Reverb", 60, 47.5, 28, 69, "Yellowtail, cursive", "#2f1c10", `text-anchor="middle"`),
  // crinkled black, white caps, the big boxed name
  rat: () =>
    bg("#1b1b1b") +
    tex(
      "crk",
      7,
      6,
      `<path d="M0 1.5q2 -1.4 3.4 .4t3.4 -.6M1 4.6q1.6 1.2 3 -.2t2.8 .7" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width=".8"/>`
    ) +
    K(24, 14.5, 8, { cap: "#eceae4", p: "#1a1a1a" }) +
    K(60, 14.5, 8, { cap: "#eceae4", p: "#1a1a1a" }) +
    K(96, 14.5, 8, { cap: "#eceae4", p: "#1a1a1a" }) +
    L(42, 14.5, 2.2) +
    `<rect x="25" y="26.5" width="70" height="25" rx="4.5" fill="none" stroke="#f3f1ea" stroke-width="1.8"/>` +
    T("RAT", 60, 46.9, 22.5, 59, HEAVY, "#f3f1ea", `font-weight="900" text-anchor="middle" style="font-stretch:125%"`),
  // black, gold caps, slanted blue lettering between two rules
  bb: () =>
    bg("#262629") +
    `<rect width="120" height="28" fill="#000" opacity=".28"/>` +
    crease(28, 0.6) +
    K(24, 14, 8, { cap: "#cfa94e", p: "#241a08" }) +
    K(60, 14, 8, { cap: "#cfa94e", p: "#241a08" }) +
    K(96, 14, 8, { cap: "#cfa94e", p: "#241a08" }) +
    L(42, 14, 2.2) +
    `<path d="M6 33H88M34 51.8H114" stroke="#35a8ea" stroke-width="1.3"/>` +
    `<text x="60" y="48" textLength="102" lengthAdjust="spacingAndGlyphs" text-anchor="middle" font-family="${HEAVY}" font-weight="900" font-style="italic" fill="#35a8ea" style="font-stretch:75%"><tspan font-size="18.5">B</tspan><tspan font-size="14">LUES</tspan><tspan font-size="18.5">B</tspan><tspan font-size="14">REAKER</tspan></text>`,
  // a blue panel in a red case, two stacked words of block capitals
  oct: () =>
    bg("#d5382b") +
    `<rect x="6.5" y="5.5" width="107" height="63" rx="4" fill="#5e120c" opacity=".55"/><rect x="7" y="6.5" width="106" height="61" rx="3.5" fill="#2f7fc9"/>` +
    `<path d="M10 7.3H110" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>` +
    `<g font-family="Oswald, 'Arial Narrow', sans-serif" font-weight="700" fill="#10202f" font-size="22"><text x="13" y="28.5" textLength="67" lengthAdjust="spacingAndGlyphs">OCTAVE</text><text x="107" y="50" textLength="49" lengthAdjust="spacingAndGlyphs" text-anchor="end">-FUZZ</text></g>` +
    L(103, 16, 2.6),
  // a sky blue compact, its name doubled and slightly out of step
  ch: () =>
    bg("#58bed0") +
    crease(29) +
    K(24, 15, 9, { cap: "#d3d7da", p: "#222" }) +
    K(96, 15, 9, { cap: "#d3d7da", p: "#222" }) +
    L(60, 9, 2.6) +
    T("Chorus", 62.4, 46.4, 21, 83, "Audiowide, sans-serif", "#fff", `opacity=".6" text-anchor="middle"`) +
    T("Chorus", 57.4, 49.6, 21, 83, "Audiowide, sans-serif", "#1f7f92", `opacity=".75" text-anchor="middle"`) +
    T("Chorus", 60, 48, 21, 83, "Audiowide, sans-serif", "#10191c", `text-anchor="middle"`) +
    treadle,
  // orange, one big knob, brush script, and the sweep spreading from the knob
  ph: () =>
    bg("#e06d2e") +
    [22, 29, 37, 46, 56, 67, 79, 92, 106]
      .map(
        (r, i) =>
          `<circle cx="27" cy="26" r="${r}" fill="none" stroke="#7a2a06" stroke-opacity="${(0.26 - i * 0.02).toFixed(2)}" stroke-width="${2.2 + i * 0.35}"/>`
      )
      .join("") +
    K(27, 26, 16, {}) +
    L(108, 11, 2.6) +
    T("Phaser", 80, 47, 27, 69, "Yellowtail, cursive", "#1c120c", `text-anchor="middle"`)
};
// the colour of each pedal's side, under its raised plate
export const PLATE_SIDE = {
  ts: "#1d5a2b",
  bm: "#8c8c85",
  ff: "#6f170f",
  kl: "#7c5c1f",
  wah: "#54595f",
  dly: "#86233f",
  rv: "#241610",
  rat: "#000",
  bb: "#0a0a0b",
  oct: "#7e1a12",
  ch: "#2a7685",
  ph: "#86390f",
  drive: "#8a6410",
  fuzz: "#43225a",
  want: "#0a443c",
  all: "#a08c66"
};
export const plateArt = fid =>
  `<svg viewBox="0 0 120 72" aria-hidden="true" focusable="false">${PLATES[fid] ? PLATES[fid]() : bg("#7a6a55")}</svg>`;

/* the small sizes: the plate's colour, its side, and the name alone in a 100 by 30 box. id keeps the one drawing that
   refers to another (the smile's text path) apart when a family is on the page more than once */
const wave = (d, c) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>`;
const NAMES = {
  ts: [
    "#379349",
    () => T("TUBE SCREAMER", 2, 22, 19, 96, "'Barlow Condensed', sans-serif", "#f6f2df", `font-weight="700"`)
  ],
  bm: ["#cfcfc8", () => T("BIG MUFF", 2, 23.5, 23, 96, SERIF, "#c4201f")],
  ff: [
    "#c23a2b",
    id =>
      `<path d="M0 5Q50 13 100 5Q97 20 82 25Q50 32 18 25Q3 20 0 5Z" fill="#f4ecd8"/><path id="${id}" d="M5 17.5Q50 30 95 17.5" fill="none"/>` +
      `<text font-size="13" font-family="${HEAVY}" font-weight="900" fill="#1c1512" text-anchor="middle"><textPath href="#${id}" startOffset="50%">FUZZ FACE</textPath></text>`
  ],
  kl: ["#cba24b", () => T("KLON", 6, 24, 25, 88, CAPS, "#4a1612", `font-weight="700"`)],
  wah: [
    "#1b1b1d",
    () =>
      `<text x="16" y="26" textLength="68" lengthAdjust="spacingAndGlyphs" font-family="Shrikhand, ${HEAVY}" fill="#f1ece0"><tspan font-size="18">W</tspan><tspan font-size="24">a</tspan><tspan font-size="31">h</tspan></text>`
  ],
  dly: [
    "#dd4c74",
    () =>
      [3, 2, 1, 0]
        .map(i =>
          T(
            "Delay",
            4 + i * 11,
            23,
            22,
            60,
            HEAVY,
            ["#1c0d12", "#8f2646", "#b23a5e", "#c9446b"][i],
            `font-weight="800" font-style="italic" stroke="#dd4c74" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`
          )
        )
        .join("")
  ],
  rv: ["#d2bd8b", () => T("Reverb", 14, 24, 28, 72, "Yellowtail, cursive", "#2f1c10")],
  rat: [
    "#1b1b1b",
    () =>
      `<rect x="17" y="2" width="66" height="26" rx="4.5" fill="none" stroke="#f3f1ea" stroke-width="2"/>` +
      T("RAT", 23, 23.3, 23, 54, HEAVY, "#f3f1ea", `font-weight="900" style="font-stretch:125%"`)
  ],
  bb: [
    "#262629",
    () =>
      `<path d="M0 3H70M30 28H100" stroke="#35a8ea" stroke-width="1.3"/>` +
      T(
        "BLUES BREAKER",
        1,
        22,
        17,
        98,
        HEAVY,
        "#35a8ea",
        `font-weight="900" font-style="italic" style="font-stretch:75%"`
      )
  ],
  oct: ["#2f7fc9", () => T("OCTAVE-FUZZ", 2, 23.5, 22, 96, "Oswald, sans-serif", "#0c1a28", `font-weight="700"`)],
  ch: [
    "#58bed0",
    () =>
      T("Chorus", 9, 20.6, 21, 84, "Audiowide, sans-serif", "#fff", `opacity=".6"`) +
      T("Chorus", 7, 22.5, 21, 84, "Audiowide, sans-serif", "#10191c")
  ],
  ph: ["#e06d2e", () => T("Phaser", 14, 24, 28, 72, "Yellowtail, cursive", "#1c120c")],
  /* two sounds Gig Night picks by that several families share, so they get a plate of their own: the word over the
     wave that sound makes, rounded off by a drive and cut square by a fuzz, as on Battle's rows */
  drive: [
    "#eab530",
    () =>
      T("DRIVE", 8, 18.5, 20.5, 84, "'Russo One', " + HEAVY, "#1d1509") +
      wave(
        "M8 25.5C11 22 14 21.8 17 21.8h4C25 21.8 26 29.2 30 29.2h4C38 29.2 39 21.8 43 21.8h4C51 21.8 52 29.2 56 29.2h4C64 29.2 65 21.8 69 21.8h4C77 21.8 78 29.2 82 29.2h4C89 29.2 90 27.5 92 25.5",
        "#1d1509"
      )
  ],
  fuzz: [
    "#7d4a9c",
    () =>
      T("FUZZ", 10, 18.5, 20.5, 80, "'Alfa Slab One', " + HEAVY, "#f6e9cf") +
      wave("M8 25.5V21.8h12v7.4h12v-7.4h12v7.4h12v-7.4h12v7.4h12v-7.4h12v3.7", "#f6e9cf")
  ],
  /* and the two of its buttons that are no sound: Wanted, in the green that marks what the band wants and underlined
     with a marker, and All, with a stripe for each of the seven sounds in the colours of their plates */
  want: [
    "#14796b",
    () =>
      T("WANTED", 5, 20, 24, 90, "'Big Shoulders Display', " + HEAVY, "#fbf1da", `font-weight="900"`) +
      `<path d="M6 26.6C28 23.6 62 23.4 94 24.8C74 25.4 52 26.6 34 28.6" fill="none" stroke="#fbf1da" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
  ],
  all: [
    "#f1e7d1",
    () =>
      T("ALL", 24, 18.5, 21.5, 52, HEAVY, "#1f1913", `font-weight="900" style="font-stretch:125%"`) +
      ["drive", "fuzz", "wah", "ch", "ph", "dly", "rv"]
        .map((k, i) => `<rect x="${8 + i * 12}" y="22" width="12" height="6.5" fill="${NAMES[k][0]}"/>`)
        .join("")
  ]
};
let nid = 0;
const look = fid => {
  const [c, name] = NAMES[fid] || ["#7a6a55", () => ""];
  return { css: `--face:${c};--side:${PLATE_SIDE[fid] || "#4a3d2e"}`, name: name("fp-n" + ++nid) };
};
// a small key: the name, a light, and a strip of tape for a count. The screen that draws it adds the state
export const keyHTML = (fid, attrs, count = "") => {
  const l = look(fid);
  return (
    `<button class="fkey" ${attrs} style="${l.css}"><svg viewBox="0 0 100 30" aria-hidden="true" focusable="false">${l.name}</svg>` +
    `<i class="fkl" aria-hidden="true"></i><small aria-hidden="true">${count}</small></button>`
  );
};
export const nameHTML = (fid, label) => {
  const l = look(fid);
  return `<span class="fname" role="img" aria-label="${label}" style="${l.css}"><svg viewBox="0 0 100 30" aria-hidden="true" focusable="false">${l.name}</svg></span>`;
};
export const headHTML = (fid, turn) => {
  const l = look(fid);
  return (
    `<div class="fhead" style="${l.css};--turn:${turn}deg" aria-hidden="true"><svg viewBox="0 0 358 92" focusable="false">` +
    `<path d="M0 0H190L130 92H0Z" fill="#fff" opacity=".07"/><svg x="14" y="6" width="196" height="58.8" viewBox="0 0 100 30">${l.name}</svg>` +
    K(248, 37, 17, { ring: "rgba(255,255,255,.6)" }) +
    K(312, 37, 17, { ring: "rgba(255,255,255,.6)" }) +
    `<g class="on">${L(280, 71, 4.6)}</g></svg><span class="tape"></span><span class="tape foiled"></span></div>`
  );
};
