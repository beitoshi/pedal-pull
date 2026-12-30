/* Pedal Pull: the drive pedals, each drawn from photos of the real one, seen from above: Tube Screamers, Klons, RATs and
   Blues Breakers. Makers' names, logos, people and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, W } from "./draw-kit.js";

const INK = "#f4f1e6",
  n1 = v => +v.toFixed(1);
// a case in two steps: a narrower knob deck (x0 to x1, down to ym) on a wider foot (X0 to X1, down to y1)
const stepped = (x0, x1, y0, ym, X0, X1, y1, r = 5) =>
  `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${ym}H${X1 - r}A${r} ${r} 0 0 1 ${X1} ${ym + r}V${y1 - r}` +
  `A${r} ${r} 0 0 1 ${X1 - r} ${y1}H${X0 + r}A${r} ${r} 0 0 1 ${X0} ${y1 - r}V${ym + r}A${r} ${r} 0 0 1 ${X0 + r} ${ym}H${x0}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;

/* ---------- Tube Screamers ---------- */
// the narrow late-1970s kind: knobs above, a framed lower face with a small square button
function square808(k, o) {
  k.shape(stepped(58, 142, 22, 90, 55, 145, 172), o.c, [55, 22, 90, 150], {
    hi: "M59.4 88V27A3.6 3.6 0 0 1 63 23.4H137"
  });
  k.jack("l", 104);
  k.jack("r", 104);
  k.skin("speck", { op: 0.4 });
  const w = o.ink || INK;
  k.p(
    // the step down from the knob deck
    L(58, 90.6, 142, 90.6, "#000", 1.6, 'opacity=".42"'),
    L(56.5, 92, 143.5, 92, "#fff", 0.9, 'opacity=".35"')
  );
  const dots = (x, y, r, m) =>
    rep(m, i => {
      const a = ((-140 + (280 * i) / (m - 1)) * Math.PI) / 180;
      return C(x + Math.sin(a) * r, y - Math.cos(a) * r, 0.75, w);
    });
  k.p(
    dots(77, 45, 14.4, 11),
    dots(123, 45, 14.4, 11),
    dots(100, 64, 12.6, 11),
    T(73.6, 66.6, o.l?.[0] || "OVERDRIVE", 2.8, w, { w: 24 }),
    T(124, 66.6, o.l?.[2] || "LEVEL", 2.9, w),
    T(100, 48.6, o.l?.[1] || "TONE", 2.9, w)
  );
  k.knob(77, 45, 11.2, { a: -30 });
  k.knob(123, 45, 11.2, { a: 24 });
  k.knob(100, 64, 9.4, { a: 0 });
  k.led(100, 31.5, 2.6);
  // the framed face, open at the foot where the maker's name stood
  k.p(
    S("M92 163H64V99H136V163H108", w, 1.1),
    W("oswald-600", 100, 119.4, o.name || "TUBE SCREAMER", 9.6, w, { W: 61 }),
    T(o.sub2 ? 70 : 100, 127.8, o.sub || "OVERDRIVE PRO", 3.1, w, { al: o.sub2 ? "s" : "m", f: "l", skew: 12 }),
    o.sub2 ? T(130, 127.8, o.sub2, 3.4, w, { al: "e" }) : "",
    T(60, 131, "OUTPUT", 2.3, w, { rot: -90 }),
    T(140, 131, "INPUT", 2.3, w, { rot: 90 })
  );
  k.pad(88.5, 134, 23, 20, 1.6, "#b9bdc1");
  k.hp(
    R(88.5, 134, 23, 20, 1.6, k.metal(), 'opacity=".75"'),
    F(88.5, 134, 23, 20, 1.6, "#2c2e31", 0.7),
    F(91, 136.4, 18, 15.2, 1, "#fff", 0.6, 'opacity=".55"'),
    R(91.6, 137, 16.8, 14, 0.8, "#000", 'opacity=".12"')
  );
}
// the 1980s kind: silver-topped knobs, and a wide sprung foot plate in a black rubber frame
function plate9(k, o) {
  k.shape(stepped(60, 140, 20, 75, 55, 145, 172), o.c, [55, 20, 90, 152], {
    hi: "M61.4 73V25A3.6 3.6 0 0 1 65 21.4H135"
  });
  k.jack("l", 86);
  k.jack("r", 86);
  const d = o.ink || "#15241a";
  k.p(L(60, 75.6, 140, 75.6, "#000", 1.4, 'opacity=".4"'), L(56.5, 77, 143.5, 77, "#fff", 1, 'opacity=".45"'));
  const kn = o.knobs || [
    [78, 43, 12, "DRIVE"],
    [122, 43, 12, "LEVEL"],
    [100, 59, 10, "TONE"]
  ];
  kn.forEach(([x, y, r, t, a, up], i) => {
    // fat square marks round each knob
    k.p(
      k.dial(x, y, r + 0.9, { n: 11, len: 2.3, w: 1.9, c: d }),
      T(x, up ? y - r - 4.6 : i === 2 ? y - r - 3.6 : y + r + 5.8, t, 2.5, d)
    );
    k.knob(x, y, r, { s: "m", a: a ?? [-34, 20, 4][i] });
  });
  k.led(100, o.ly || 30.5, 2.4);
  // the rubber frame, the name plate and the sprung plate
  k.pad(61, 84, 78, 82, 5, "#141516");
  k.hp(
    R(65, 88, 70, 30, 1.5, o.plate || "#bdb9aa"),
    R(65, 88, 70, 30, 1.5, k.fill("brush"), 'opacity=".8"'),
    R(
      65,
      88,
      70,
      30,
      1.5,
      k.lg(
        "np",
        [
          [0, "#fff", 0.35],
          [0.5, "#fff", 0],
          [1, "#000", 0.22]
        ],
        0,
        0,
        1,
        1
      )
    ),
    T(67.5, 92.4, "OUT", 1.8, "#26271f", { al: "s" }),
    T(132.5, 92.4, "IN", 1.8, "#26271f", { al: "e" }),
    W("michroma-400", 100, 102.6, o.model || "TS9", 6.6, "#1c1d1a", { w: 40, st: ["#1c1d1a", 0.5] }),
    L(70, 105.8, 130, 105.8, "#1c1d1a", 0.6),
    W("jost-500", 100, 111.4, o.name || "Tube Screamer", 3.9, "#1c1d1a", { w: 56 }),
    L(70, 114.4, 130, 114.4, "#1c1d1a", 0.6)
  );
  k.pad(65, 121, 70, 41, 1.8, "#c9ccd0");
  k.hp(
    R(
      65,
      121,
      70,
      41,
      1.8,
      k.lg("tp", [
        [0, "#fff", 0.6],
        [0.25, "#fff", 0.1],
        [0.55, "#6e7277", 0.28],
        [0.8, "#fff", 0.25],
        [1, "#3c3f43", 0.5]
      ])
    ),
    // pressed grooves at the top and the foot, plain between
    rep(
      5,
      i =>
        L(67, 124 + i * 2.2, 133, 124 + i * 2.2, "#3f4247", 0.8, 'opacity=".75"') +
        L(67, 125 + i * 2.2, 133, 125 + i * 2.2, "#fff", 0.7, 'opacity=".8"')
    ),
    rep(
      5,
      i =>
        L(67, 150.4 + i * 2.2, 133, 150.4 + i * 2.2, "#3f4247", 0.8, 'opacity=".75"') +
        L(67, 151.4 + i * 2.2, 133, 151.4 + i * 2.2, "#fff", 0.7, 'opacity=".8"')
    ),
    F(65, 121, 70, 41, 1.8, "#2a2c2f", 0.7)
  );
}

/* ---------- Klons ---------- */
// the cast case: a raised lid whose corners step in twice, over a ledge on every side
function cast(k, c, ink, o = {}) {
  const d =
    "M41 55H159Q160.5 55 160.5 57.4H165Q166.6 57.4 166.6 60V63H168.6Q170.4 63 170.4 65V160Q170.4 162 168.6 162H166.6V165Q166.6 167.4 165 167.4H160.5Q160.5 170.5 159 170.5H41Q39.5 170.5 39.5 167.4H35Q33.4 167.4 33.4 165V162H31.4Q29.6 162 29.6 160V65Q29.6 63 31.4 63H33.4V60Q33.4 57.4 35 57.4H39.5Q39.5 55 41 55Z";
  k.shape(d, c, [29, 55, 142, 116], { floor: [100, 76, 176] });
  k.jack("t", 74);
  k.jack("t", 126);
  k.p(
    // the ledge is lower, so it sits in the shade of the lid
    D(d, "#000", 'opacity=".1"'),
    S("M31 160V66M39.6 56.3H160", "#fff", 1, 'opacity=".5"'),
    R(36.6, 60.6, 129, 106, 6, "#000", 'opacity=".34"'),
    R(35, 59, 130, 105.6, 6, c),
    o.grain ? R(35, 59, 130, 105.6, 6, k.fill("flake"), `opacity="${o.grain}"`) : "",
    R(
      35,
      59,
      130,
      105.6,
      6,
      k.lg(
        "ld",
        [
          [0, "#fff", 0.34],
          [0.35, "#fff", 0.04],
          [0.6, "#fff", 0.16],
          [1, "#000", 0.16]
        ],
        0,
        0,
        1,
        1
      )
    ),
    S("M36.2 158V65.4A5.2 5.2 0 0 1 41.4 60.2H158", "#fff", 1.3, 'opacity=".65" stroke-linecap="round"'),
    S("M163.8 66V158A5.2 5.2 0 0 1 158.6 163.4H42", "#000", 1.3, 'opacity=".3" stroke-linecap="round"')
  );
  for (const [x, t, a] of [
    [57, "GAIN", -32],
    [100, "TREBLE", 2],
    [143, "OUTPUT", 26]
  ]) {
    k.p(W("cinzel-700", x, 104.6, t, 4.1, ink, { sp: 0.2 }));
    k.knob(x, 83, 11, { s: "p", c: o.knob || "#4b1416", a, l: "#f3e7d2" });
  }
  k.led(44.4, 102.6, 2.1);
  k.foot(119, 142, 9.6);
  k.p(W("cinzel-700", 146, 144, o.name || "CENTAUR", 4.4, ink, { w: 28 }));
}

/* ---------- RATs ---------- */
// the big folded-steel box, wider than tall
function bigRat(k, o = {}) {
  k.case(26, 44, 148, 124, 2.5, "#1b1c1f");
  k.skin("speck", { op: 0.5 });
  k.jack("t", 66);
  k.jack("t", 134);
  ["DISTORTION", o.mid || "TONE", "VOLUME"].forEach((t, i) => {
    const x = 64 + i * 36;
    k.p(T(x, 57.4, t, 3.4, INK, { w: 31 }));
    if (o.marks) k.p(k.dial(x, 72.5, 12.4, { n: 11, len: 1.4, w: 0.9 }));
    k.knob(x, 72.5, 11, { s: o.knob || "m", a: [-40, 8, 36][i], c: "#202124" });
  });
  k.p(F(52, 90, 96, 38, 0, INK, 1.1));
  k.foot(100, 146, 10.4);
  k.screw(37, 158, 3, 30);
  k.screw(163, 158, 3, 60);
}
// the name with its ragged left edges and a T that curls back under itself
const fringe = (x, y, h, c, bg) => {
  // drawn for a height of 30
  const cut = (x0, y0, m, len) =>
    rep(m, i => D(`M${x0 - 1} ${y0 + i * 3.1}l${len - (i % 3) * 1.6} .7l${-len + (i % 3) * 1.6} 1.1z`, bg));
  return at(
    x,
    y,
    D(
      "M2-30H18C26-30 30-26.6 30-21.6C30-17 27-14.2 22.6-13.3L32 0H20.8L13.4-12.2V0H3V-23.4Q3-26 .6-27.2ZM13.4-24V-17.6H16C18.6-17.6 20-18.8 20-20.9S18.6-24 16-24Z",
      c,
      'fill-rule="evenodd"'
    ) +
      D("M43-30H53L64.5 0H53.4L51.6-5.4H42.8L41 0H31ZM47.2-19.6L44.6-11.6H49.8Z", c, 'fill-rule="evenodd"') +
      // the T, whose foot sweeps left under the A
      D(
        "M56-30H88Q90.4-26.4 88.6-22H76V-4C76 5.4 69 10.6 59 10.2C49 9.8 43.6 6 41 2.6C47 5.8 53 6.2 57.6 5.2C62.6 4 65 1.2 65-4V-22H60.4Q56.6-25 56-30Z",
        c,
        `stroke="${bg}" stroke-width="2.4" paint-order="stroke"`
      ) +
      cut(3, -21, 6, 6.6) +
      cut(33, -8.4, 2, 6) +
      cut(65, -18, 5, 5.6),
    0,
    h / 30
  );
};

/* ---------- Blues Breakers ---------- */
// an eight-pointed compass, as on the King of Tone: r across half of it
const compass = (x, y, r, c, letters) =>
  at(
    x,
    y,
    `<circle r="${n1(r * 0.7)}" fill="none" stroke="${c}" stroke-width="${n1(r * 0.05)}"/><circle r="${n1(r * 0.58)}" fill="none" stroke="${c}" stroke-width="${n1(r * 0.03)}"/>` +
      rep(8, i => `<g transform="rotate(${i * 45 + 22.5})">${L(0, -r * 0.58, 0, -r * 0.7, c, 0.5)}</g>`) +
      rep(
        4,
        i =>
          `<g transform="rotate(${45 + i * 90})">${D(`M0 ${n1(-r * 0.56)}L${n1(r * 0.12)} ${n1(-r * 0.12)}H0Z`, c)}${S(`M0 ${n1(-r * 0.56)}L${n1(-r * 0.12)} ${n1(-r * 0.12)}H0Z`, c, 0.4)}</g>`
      ) +
      rep(
        4,
        i =>
          `<g transform="rotate(${i * 90})">${D(`M0 ${n1(-r * 0.9)}L${n1(r * 0.15)} ${n1(-r * 0.15)}H0Z`, c)}${S(`M0 ${n1(-r * 0.9)}L${n1(-r * 0.15)} ${n1(-r * 0.15)}H0Z`, c, 0.5)}</g>`
      ) +
      // the lily that marks north
      D(
        `M0 ${n1(-r * 1.28)}q${n1(r * 0.13)} ${n1(r * 0.16)} 0 ${n1(r * 0.36)}q${n1(-r * 0.13)} ${n1(-r * 0.2)} 0 ${n1(-r * 0.36)}zM${n1(-r * 0.22)} ${n1(-r * 0.98)}q0 ${n1(-r * 0.16)} ${n1(r * 0.13)} ${n1(-r * 0.12)}q${n1(r * 0.07)} ${n1(r * 0.08)} ${n1(r * 0.09)} ${n1(r * 0.2)}h${n1(-r * 0.12)}zM${n1(r * 0.22)} ${n1(-r * 0.98)}q0 ${n1(-r * 0.16)} ${n1(-r * 0.13)} ${n1(-r * 0.12)}q${n1(-r * 0.07)} ${n1(r * 0.08)} ${n1(-r * 0.09)} ${n1(r * 0.2)}h${n1(r * 0.12)}z`,
        c
      ) +
      (letters === 0
        ? ""
        : T(-r * 0.92, r * 0.09, "w", r * 0.22, c, { f: "s" }) + T(r * 0.92, r * 0.09, "e", r * 0.22, c, { f: "s" }))
  );

const GOLD = "#d9b45a";

export const DRIVES = {
  ts808: k => square808(k, { c: "#2f9c57", sub2: "TS-808", sub: "Overdrive Pro" }),
  ts9: k => plate9(k, { c: "#3cc25a" }),

  "klon-gold": k => cast(k, "#cf9f3a", "#5a1d12", { grain: 0.3 }),
  "klon-silver": k => cast(k, "#a3a5a6", "#1b1b1c", { grain: 0.6 }),

  // the first one, built into a project box: black hammered paint, two orange side tabs, hand-ragged name
  "rat-bud": k => {
    const o = "#f07a24";
    k.case(33, 34, 134, 136, 3, "#1d1e21");
    k.jack("l", 58, { r: 6.5 });
    k.jack("r", 58, { r: 6.5 });
    k.skin("hammer", { op: 0.5, s: 0.7 });
    k.p(
      D("M34 46H50Q54 46 54 50V70Q54 74 50 74H34Z", o),
      D("M166 46H150Q146 46 146 50V70Q146 74 150 74H166Z", o),
      D("M37 60l9-6.6v13.2z", "#17181a"),
      D("M154 60l9-6.6v13.2z", "#17181a"),
      T(44.5, 81.4, "AMP", 4.4, o),
      T(155.5, 81.4, "AXE", 4.4, o),
      T(74, 48.4, "DIST.", 3.6, o),
      T(100, 48.4, "TONE", 3.6, o),
      T(126, 48.4, "VOL.", 3.6, o),
      W("eater-400", 72, 104, "THE", 9, o, { al: "e" }),
      W("eater-400", 104, 119, "RAT", 24, o, { W: 58, st: [o, 0.7] }),
      // a tail of line under the name
      S(
        "M128 119.6C141 121 146 127 137 129.6C120 134 84 125.6 66 130.4C58 132.6 60 137 66 136",
        o,
        1.7,
        'stroke-linecap="round"'
      )
    );
    k.knob(74, 63, 10.6, { s: "m", a: -36 });
    k.knob(100, 63, 10.6, { s: "m", a: 6 });
    k.knob(126, 63, 10.6, { s: "m", a: 34 });
    k.foot(100, 149, 10.6);
    k.screw(41, 41.5, 2.9, 20);
    k.screw(159, 41.5, 2.9, 65);
    k.screw(41, 162.5, 2.9, 50);
    k.screw(159, 162.5, 2.9, 5);
  },
  "rat-fringe": k => {
    bigRat(k);
    k.p(T(76, 100.4, "The", 6, INK, { f: "s", al: "s" }), fringe(72, 121, 20, INK, "#1b1c1f"));
  },
  "rat-metal": k => {
    bigRat(k, { knob: "s" });
    k.p(T(98, 101.4, "The", 6.4, INK, { f: "s", al: "e" }), W("caprasimo-400", 100, 122.4, "Rat", 19, INK, { W: 58 }));
  },

  "bb-original": k => {
    const b = "#2f8fe0";
    k.case(50, 26, 100, 140, 4, "#1c1d20");
    k.skin("speck", { op: 0.7 });
    k.jack("l", 64, { r: 6.5 });
    k.jack("r", 64, { r: 6.5 });
    // slim raised lips down both sides
    for (const x of [50, 143.5])
      k.p(
        R(x, 26, 6.5, 140, 3, "#2b2c30"),
        L(x + (x < 100 ? 6.4 : 0), 28, x + (x < 100 ? 6.4 : 0), 164, "#000", 1, 'opacity=".6"'),
        L(x + (x < 100 ? 1 : 1.2), 30, x + (x < 100 ? 1 : 1.2), 162, "#fff", 0.7, 'opacity=".3"')
      );
    [
      ["GAIN", -40],
      ["TONE", 0],
      ["VOLUME", 34]
    ].forEach(([t, a], i) => {
      const x = 74 + i * 26;
      k.p(T(x, 62.2, t, 3, INK));
      k.knob(x, 45, 10, { s: "k", a, l: "#3fa0ee", c: "#26272b", lw: 2.3 });
    });
    k.p(
      L(58, 68, 142, 68, b, 1.5),
      W("russo-one-400", 100, 83, "BLUES BREAKER", 10.8, b, { W: 81 }),
      L(58, 86.6, 142, 86.6, b, 1.5),
      // the plain lower face, with only the shine of its paint
      R(58, 128, 84, 30, 2, "#fff", 'opacity=".035"')
    );
    k.led(100, 95, 2.6);
    k.foot(100, 114, 10.8);
  },
  "bb-kot-early": k => {
    const g = GOLD;
    k.case(26, 60, 148, 80, 5, "#4b2147");
    k.skin("flake", { op: 0.35 });
    k.jack("t", 78);
    k.jack("t", 122);
    [
      ["D", 48, -34],
      ["T", 82, 10],
      ["V", 118, -8],
      ["V", 152, 28]
    ].forEach(([t, x, a]) => {
      k.p(T(x, 94.6, t, 4, g, { f: "h" }));
      k.knob(x, 77, 11, { a, s: "k", c: "#1d1c20" });
    });
    k.p(W("satisfy-400", 62, 111, "King of Tone", 7.4, g, { w: 50 }), compass(100, 118, 17, g));
    k.led(132, 104, 2.4);
    k.led(148, 104, 2.4, "#ffb020");
    k.foot(44, 126, 8.8);
    k.foot(156, 126, 8.8);
  },
  "bb-kot": k => {
    const g = GOLD;
    k.case(36, 46, 128, 102, 5, "#4b2147");
    k.skin("flake", { op: 0.35 });
    k.jack("t", 78);
    k.jack("t", 122);
    k.jack("l", 74);
    k.jack("r", 74);
    [
      ["V", 52, -30],
      ["D", 82, 16],
      ["V", 118, -12],
      ["D", 148, 30]
    ].forEach(([t, x, a]) => {
      k.p(T(x, 80.4, t, 3.6, g, { f: "c" }));
      k.knob(x, 63, 11.4, { a, s: "k", c: "#1d1c20" });
    });
    [
      [60, -14],
      [140, 20]
    ].forEach(([x, a]) => {
      k.p(T(x, 105.6, "TONE", 2.9, g, { f: "c" }));
      k.knob(x, 93.6, 7.6, { a, s: "k", c: "#1d1c20" });
    });
    k.p(compass(100, 97, 14, g));
    k.led(82.5, 103, 2.4);
    k.led(117.5, 103, 2.4);
    k.p(
      W("cinzel-700", 91, 124, "KING", 5, g, { al: "e" }),
      W("cinzel-700", 100, 124, "of", 3.8, g),
      W("cinzel-700", 109, 124, "TONE", 5, g, { al: "s" })
    );
    k.foot(54, 135, 9.2);
    k.foot(146, 135, 9.2);
  },
  "bb-snouse": k => {
    const g = "#e3b53c";
    k.case(56, 40, 88, 118, 5, "#1a1b1d");
    k.jack("l", 76);
    k.jack("r", 76);
    k.skin("speck", { op: 0.35 });
    [
      ["Gain", 74, -36],
      ["Tone", 100, 4],
      ["Volume", 126, 30]
    ].forEach(([t, x, a]) => {
      k.p(T(x, 77.4, t, 3.6, g));
      k.knob(x, 60, 10.6, { s: "c", c: "#ece2c4", l: "#1a1a1a", a });
    });
    k.p(W("archivo-black-400", 100, 105.6, "BlackBox", 11.4, g, { W: 74 }));
    k.led(77, 133, 2.6);
    k.foot(100, 133, 10.6);
  }
};
