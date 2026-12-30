/* Pedal Pull: the drive pedals, each drawn from photos of the real one, seen from above: Tube Screamers, Klons, RATs and
   Blues Breakers. Makers' names, logos, people and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, three, W } from "./draw-kit.js";

const INK = "#f4f1e6",
  n1 = v => +v.toFixed(1);
// a case in two steps: a narrower knob deck (x0 to x1, down to ym) on a wider foot (X0 to X1, down to y1)
export const stepped = (x0, x1, y0, ym, X0, X1, y1, r = 5) =>
  `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${ym}H${X1 - r}A${r} ${r} 0 0 1 ${X1} ${ym + r}V${y1 - r}` +
  `A${r} ${r} 0 0 1 ${X1 - r} ${y1}H${X0 + r}A${r} ${r} 0 0 1 ${X0} ${y1 - r}V${ym + r}A${r} ${r} 0 0 1 ${X0 + r} ${ym}H${x0}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;

/* ---------- Tube Screamers ---------- */
// the small square button of the first ones
export const silverKey = (k, x, y) => {
  k.pad(x, y, 23, 20, 1.6, "#b9bdc1");
  k.hp(
    R(x, y, 23, 20, 1.6, k.metal(), 'opacity=".75"'),
    F(x, y, 23, 20, 1.6, "#2c2e31", 0.7),
    F(x + 2.5, y + 2.4, 18, 15.2, 1, "#fff", 0.6, 'opacity=".55"'),
    R(x + 3.1, y + 3, 16.8, 14, 0.8, "#000", 'opacity=".12"')
  );
};
// the narrow late-1970s kind: knobs above, a framed lower face with a small square button
function square808(k, o) {
  k.shape(stepped(58, 142, 22, 90, 55, 145, 172), o.c, [55, 22, 90, 150], {
    hi: "M59.4 88V27A3.6 3.6 0 0 1 63 23.4H137"
  });
  k.jack("l", 104);
  k.jack("r", 104);
  if (o.skin !== 0) k.skin("speck", { op: 0.4 });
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
  if (o.face) return o.face(k, w);
  // the framed face, open at the foot where the maker's name stood
  k.p(
    S("M92 163H64V99H136V163H108", w, 1.1),
    W("oswald-600", 100, 119.4, o.name || "TUBE SCREAMER", 9.6, w, { W: 61 }),
    T(o.sub2 ? 70 : 100, 127.8, o.sub || "OVERDRIVE PRO", 3.1, w, { al: o.sub2 ? "s" : "m", f: "l", skew: 12 }),
    o.sub2 ? T(130, 127.8, o.sub2, 3.4, w, { al: "e" }) : "",
    T(60, 131, "OUTPUT", 2.3, w, { rot: -90 }),
    T(140, 131, "INPUT", 2.3, w, { rot: 90 })
  );
  silverKey(k, 88.5, 134);
}
// the 1980s kind: silver-topped knobs, and a wide sprung foot plate in a black rubber frame
export function plate9(k, o) {
  k.shape(stepped(60, 140, 20, 75, 55, 145, 172), o.c, [55, 20, 90, 152], {
    hi: "M61.4 73V25A3.6 3.6 0 0 1 65 21.4H135"
  });
  k.jack("l", 86);
  k.jack("r", 86);
  const d = o.ink || "#15241a";
  k.p(L(60, 75.6, 140, 75.6, "#000", 1.4, 'opacity=".4"'), L(56.5, 77, 143.5, 77, "#fff", 1, 'opacity=".45"'));
  // each knob: where, how big, its name, how far it is turned, and where the name stands if not beside it
  const kn = o.knobs || [
    [78, 43, 12, "DRIVE", -34, 78, 60.8],
    [122, 43, 12, "LEVEL", 20, 122, 60.8],
    [100, 59, 10, "TONE", 4, 100, 45.4]
  ];
  for (const [x, y, r, t, a, lx, ly] of kn) {
    // fat square marks round each knob
    k.p(k.dial(x, y, r + 0.9, { n: 11, len: 2.2, w: 1.8, c: o.block || d }), T(lx, ly, t, o.lh || 2.5, o.block || d));
    k.knob(x, y, r, { s: "m", a });
  }
  o.more?.(k, o.block || d);
  k.led(100, o.ly || 29.6, 2.4);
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
    W("jost-500", 100, 111.4, o.name || "Tube Screamer", 3.9, "#1c1d1a", { w: 58 }),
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
  k.p(W("cinzel-700", 146, 144, o.name || "CENTAUR", 4.4, ink, { w: 28 }), o.sub ? T(146, 149, o.sub, 2.6, ink) : "");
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

// the small folded-steel box, almost square: a rail down each side, three big knobs under a strip with their names
function smallRat(k, o = {}) {
  const ink = o.ink || INK,
    ky = o.ky || 60;
  k.case(43, 33, 114, 136, 3, "#1b1c1f");
  k.skin("speck", { op: 0.5 });
  k.jack("t", 70);
  k.jack("t", 130);
  for (const x of [43, 151])
    k.p(
      R(x, 33, 6, 136, 2.4, "#2a2b2f"),
      L(x < 100 ? 49 : 151, 35, x < 100 ? 49 : 151, 167, "#000", 1.2, 'opacity=".65"'),
      L(x + 1, 36, x + 1, 166, "#fff", 0.8, 'opacity=".3"')
    );
  const xs = [68, 100, 132],
    ts = o.names || ["DISTORTION", "FILTER", "VOLUME"];
  if (o.strip !== 0) {
    k.p(F(52, 37.6, 96, 7.6, 0, ink, 0.8), L(84, 37.6, 84, 45.2, ink, 0.8), L(116, 37.6, 116, 45.2, ink, 0.8));
  }
  xs.forEach((x, i) => {
    k.p(T(x, o.ny || 42.8, ts[i], 3.2, ink, { w: 28 }));
    if (o.arc) k.p(S(`M${x - 10.4} ${ky + 9.4}A14 14 0 1 1 ${x + 10.4} ${ky + 9.4}`, ink, 0.9));
    if (o.ticks) k.p(k.dial(x, ky, 13, { n: 11, len: 2.6, w: 1.1, c: o.ticks }));
    k.knob(x, ky, 11.8, { s: "r", a: [-40, 6, 34][i], c: "#202124" });
  });
  if (o.slope)
    k.p(L(50, 127, 150, 127, "#000", 1.2, 'opacity=".7"'), L(50, 128.2, 150, 128.2, "#fff", 0.7, 'opacity=".35"'));
  k.foot(100, 147, 10.4);
  k.screw(56.6, 161, 2.6, 30);
  k.screw(143.4, 161, 2.6, 60);
}
// the name plate: white or black, RAT to the right of the part that held the maker's name
const ratPlate = (k, white, o = {}) => {
  const a = white ? "#f1f1ec" : "#0b0b0c",
    b = white ? "#111" : INK;
  k.p(
    R(54, 88, 92, 28, 0.6, a),
    F(54, 88, 92, 28, 0.6, white ? "#c9c9c2" : INK, white ? 0.5 : 1.2),
    W("archivo-black-400", o.full ? 100 : 104, 111, "RAT", o.full ? 22 : 20, b, { W: o.full ? 80 : 68 })
  );
  if (!o.full) k.p(L(63.6, 92, 63.6, 112, b, 1), L(60, 92, 60, 112, b, 1));
};
// a light behind the A of the name
const lit = (k, x = 100.6, y = 105) => k.led(x, y, 2.2, "#ff3126", { bez: 0 });

// black bars above and below, black rails, and a panel between: the case two of them share
const barred = (k, face) => {
  k.case(43, 32, 114, 138, 3.4, "#1b1c1f");
  k.skin("speck", { op: 0.5 });
  k.jack("l", 62);
  k.jack("r", 62);
  k.p(
    R(49, 44, 102, 114, 1.4, face, 'stroke="#000" stroke-width="1"'),
    R(
      49,
      44,
      102,
      114,
      1.4,
      k.lg(
        "bf",
        [
          [0, "#fff", 0.2],
          [0.5, "#fff", 0],
          [1, "#000", 0.16]
        ],
        0,
        0,
        1,
        1
      )
    )
  );
  for (const y of [32, 157])
    k.p(
      R(43, y, 114, 13, 3, "#2a2b2f", 'stroke="#000" stroke-opacity=".6" stroke-width=".8"'),
      L(46, y + 1.4, 154, y + 1.4, "#fff", 0.9, 'opacity=".35"')
    );
};
// a ragged splash, always the same one for the same seed
const splat = (x, y, r, c, seed = 1) => {
  let s = seed * 9301;
  const q = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  const m = 11,
    z = i => ((i / m) * Math.PI * 2).toFixed(3),
    at2 = (a, e) => `${n1(x + Math.cos(a) * e)} ${n1(y + Math.sin(a) * e)}`;
  // lobes of different lengths with round valleys between them
  let d = `M${at2(-Math.PI / m, r * 0.7)}`;
  for (let i = 0; i < m; i++) {
    const e = r * (0.9 + q() * 0.75);
    d += `Q${at2(z(i) - 0.09, r * 0.8)} ${at2(z(i) - 0.07, e)}Q${at2(+z(i), e * 1.1)} ${at2(+z(i) + 0.07, e)}Q${at2(+z(i) + 0.09, r * 0.8)} ${at2(+z(i) + Math.PI / m, r * 0.7)}`;
  }
  return (
    D(d + "Z", c, "") +
    rep(7, i => {
      const a = q() * 6.28,
        e = r * (1.35 + q() * 0.35);
      return C(n1(x + Math.cos(a) * e), n1(y + Math.sin(a) * e), n1(0.5 + q() * 1.1), c);
    })
  );
};

// what these purple ones have in common: gold print, knobs black and plain, the toggle's three names beside it
const ods = (k, x, y, c, al) => ["OD", "BOOST", "DIST"].map((t, i) => T(x, y + i * 4.6, t, 3, c, { f: "c", al }));
/* the woven or plain amp-like face two of them share: a panel above, a band with the number, and what's below */
function amp1962(k, o) {
  k.case(56, 28, 88, 146, 4, o.c);
  k.skin("speck", { op: 0.4 });
  k.jack("l", 74);
  k.jack("r", 74);
  o.under?.(k);
  const d = o.ink;
  k.p(T(72, 67.6, o.t[0], 3.6, d), T(128, 67.6, o.t[2], 3.6, d), T(100, 63, o.t[1], 3.4, d));
  k.knob(76, 51, 11, { s: "k", a: -34 });
  k.knob(124, 51, 11, { s: "k", a: 30 });
  k.knob(100, 49, 8.4, { s: "k", a: 4 });
  k.p(
    R(56.4, 74, 87.2, 22, 0, o.band),
    L(56.4, 74, 143.6, 74, o.edge, 1.3),
    L(56.4, 96, 143.6, 96, o.edge, 1.3),
    W("holtwood-one-sc-400", o.x ? 98 : 100, 91, "1962", 13, o.no, { W: o.x ? 46 : 54 }),
    o.x ? W("holtwood-one-sc-400", 129, 91, "x", 10.4, o.no) : ""
  );
}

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
  },
  "ts-od855": k =>
    square808(k, {
      c: "#8ab33a",
      l: ["DISTORTION", "TONE", "LEVEL"],
      face: (k, w) => {
        k.p(
          F(64, 99, 72, 64, 0, w, 1.1),
          W("oswald-600", 66.6, 118.6, "OVERDRIVE", 8.6, w, { al: "s", W: 52 }),
          // the tall II, tucked against the E
          W("oswald-600", 126.4, 122, "II", 15, w, { W: 11 }),
          T(67, 126.6, "OD-855", 3.2, w, { al: "s" }),
          T(60, 131, "OUTPUT", 2.3, w, { rot: -90 }),
          T(140, 131, "INPUT", 2.3, w, { rot: 90 })
        );
        silverKey(k, 88.5, 134);
      }
    }),
  "ts808-ri": k => square808(k, { c: "#38a45c", sub: "Overdrive Pro", sub2: "TS808" }),
  ts808hw: k =>
    square808(k, {
      c: "#17573a",
      skin: 0,
      face: (k, w) => {
        k.p(
          // a deep gloss instead of rough paint
          D("M59 95H100L70 170H59Q57 170 57 167V97Z", "#fff", 'opacity=".07"'),
          W("oswald-600", 100, 117, "TUBE SCREAMER", 10.4, w, { W: 70 }),
          T(135, 124.4, "TS808HW", 3.4, w, { al: "e" }),
          T(60, 131, "OUTPUT", 2.3, w, { rot: -90 }),
          T(140, 131, "INPUT", 2.3, w, { rot: 90 })
        );
        k.foot(100, 143, 10.4);
      }
    }),
  nts: k => {
    const g = "#1f8a55";
    k.shape(stepped(58, 142, 22, 90, 55, 145, 172), "#ebe5d2", [55, 22, 90, 150], {
      hi: "M59.4 88V27A3.6 3.6 0 0 1 63 23.4H137"
    });
    k.jack("l", 104);
    k.jack("r", 104);
    k.p(
      L(58, 90.6, 142, 90.6, "#000", 1.4, 'opacity=".3"'),
      T(93, 38, "DRIVE", 2.5, g, { al: "e", w: 9 }),
      T(108, 38, "LEVEL", 2.5, g, { al: "s", w: 9 }),
      T(104, 51.6, "TONE", 2.8, g),
      T(67, 63.6, "MIX", 2.6, g),
      T(61.4, 81.4, "CL", 2.2, g),
      T(73, 81.4, "OD", 2.2, g),
      S("M108 164H136V99H64V164H92", g, 1.1),
      W("oswald-600", 100, 111.4, "TUBE SCREAMER", 8.4, g, { W: 62 }),
      T(60, 131, "OUTPUT", 2.3, g, { rot: -90 }),
      T(140, 131, "INPUT", 2.3, g, { rot: 90 })
    );
    k.knob(78, 46, 10.6, { c: "#1fa184", a: -34 });
    k.knob(124, 46, 10.6, { c: "#1fa184", a: 24 });
    k.knob(104, 65, 10, { c: "#1fa184", a: 4 });
    k.knob(67, 72, 5.4, { a: 20, lw: 1.2 });
    k.led(100, 31, 2.4);
    // the little tube's window, with its two lit plates
    k.hp(
      R(81, 116, 38, 13, 2, "#0e1212", 'stroke="#000" stroke-width=".8"'),
      ...[88, 102].map(
        x => R(x - 1.4, 118.6, 12.8, 7.8, 1.4, "#35f0cf", 'opacity=".22"') + R(x, 120, 10, 5, 0.8, "#4df2d6")
      ),
      L(83, 117.6, 117, 117.6, "#fff", 0.7, 'opacity=".35"')
    );
    silverKey(k, 88.5, 137);
  },
  "maxon-od808": k => {
    const w = "#f3f1e4";
    k.case(56, 22, 88, 150, 5, "#2fa64f");
    k.jack("l", 96);
    k.jack("r", 96);
    k.skin("speck", { op: 0.4 });
    k.p(
      T(73, 66.8, "OVERDRIVE", 2.7, w, { w: 23 }),
      T(127, 66.8, "BALANCE", 2.7, w, { w: 23 }),
      T(100, 52.4, "TONE", 2.9, w),
      T(61.6, 118, "OUTPUT", 2.7, w, { rot: -90 }),
      T(138.4, 118, "INPUT", 2.7, w, { rot: 90 }),
      T(137, 147.6, "OD808", 4, w, { al: "e", f: "b" }),
      W("bowlby-one-400", 100, 162.4, "OVERDRIVE", 11, w, { W: 78 })
    );
    k.knob(77, 47, 13.4, { s: "f", a: -34 });
    k.knob(123, 47, 13.4, { s: "f", a: 26 });
    k.knob(100, 66, 9.8, { s: "f", a: 2 });
    k.led(100, 32, 2.6);
    k.foot(100, 123, 10.6);
  },
  st9: k =>
    plate9(k, {
      c: "#5fc3a4",
      ink: "#0f3f36",
      model: "ST9",
      name: "Super Tube Screamer",
      lh: 2.1,
      knobs: [
        [75, 40, 9.2, "DRIVE", -36, 94.4, 38.6],
        [125, 40, 9.2, "LEVEL", 22, 105.6, 43],
        [75, 63, 9.2, "MID BOOST", 10, 97.6, 61],
        [125, 63, 9.2, "TONE", 34, 104, 65.6]
      ]
    }),
  "ts9-ri": k => plate9(k, { c: "#44c763" }),
  "keeley-ts9": k => plate9(k, { c: "#40bf5b" }),
  ts9dx: k =>
    plate9(k, {
      c: "#1f7f43",
      block: "#eef3e6",
      model: "TS9DX",
      name: "Turbo Tube Screamer",
      lh: 2.1,
      knobs: [
        [75, 40, 9.2, "DRIVE", -36, 94.4, 38.6],
        [125, 40, 9.2, "LEVEL", 22, 105.6, 43],
        [75, 63, 9.2, "", -58, 0, 0],
        [125, 63, 9.2, "TONE", 34, 109, 53.6]
      ],
      more: (k, w) =>
        k.p(
          T(75, 52.2, "MODE", 2.1, w),
          ...["TURBO", "HOT", "+", "TS9"].map((t, i) => T(89, 58.6 + i * 4, t, 2.1, w, { al: "s" }))
        )
    }),
  ts9b: k =>
    plate9(k, {
      c: "#0f6a7c",
      block: "#eef3e6",
      model: "TS9B",
      name: "Bass Tube Screamer",
      lh: 2.2,
      knobs: [
        [73, 38, 8.4, "DRIVE", -36, 89, 31],
        [127, 38, 8.4, "LEVEL", 22, 111, 31],
        [100, 48, 7.8, "MIX", 0, 100, 61.4],
        [73, 62, 8.4, "BASS", 12, 88.6, 68.6],
        [127, 62, 8.4, "TREBLE", 30, 111.4, 68.6]
      ]
    }),
  ts10: k => {
    const d = "#16351c",
      teal = "#2fa08a";
    k.shape(stepped(59, 141, 22, 76, 53, 147, 172, 4), "#7cc043", [53, 22, 94, 150], {
      hi: "M60.4 74V26.6A3 3 0 0 1 63 23.4H137"
    });
    k.jack("l", 88);
    k.jack("r", 88);
    k.skin("speck", { op: 0.4 });
    k.p(
      L(59, 76.6, 141, 76.6, "#000", 1.4, 'opacity=".4"'),
      T(66, 28.6, "OUT", 2.3, d),
      T(134, 28.6, "IN", 2.3, d),
      T(114, 28.6, "DC", 2.3, d)
    );
    ["DRIVE", "TONE", "LEVEL"].forEach((t, i) => {
      const x = 73 + i * 27;
      k.p(T(x, 40.6, t, 2.8, d), k.dial(x, 56, 12.4, { n: 11, len: 1.6, w: 0.8, c: d }));
      k.knob(x, 56, 11, { s: "m", cap: teal, a: [-34, 4, 30][i] });
    });
    k.led(100, 30, 2.2);
    k.p(
      R(57, 80, 86, 16, 1.4, "#26292b"),
      W("krona-one-400", 140, 87.4, "TUBE SCREAMER", 3.7, INK, { al: "e", W: 58 }),
      T(140, 93, "CLASSIC", 2.8, INK, { al: "e", f: "q" })
    );
    k.hp(
      R(57, 99, 27, 69, 1.6, "#1b1e1f", 'stroke="#000" stroke-opacity=".5" stroke-width=".6"'),
      T(70.5, 108.6, "TS10", 5, "#8bd24d", { f: "b" }),
      rep(9, i => L(59.6, 114 + i * 4.4, 81.4, 114 + i * 4.4, "#6fb73c", 0.7)),
      D("M57 156H76L80 160L76 164H57Z", "#7cc043"),
      T(66.6, 161.2, "OPEN", 2.4, "#12290f")
    );
    k.pad(87, 99, 56, 69, 3, "#232527");
    const dm = k.pat(
      "dm",
      9,
      9,
      D("M4.5 .6L8.4 4.5L4.5 8.4L.6 4.5Z", "#33363a") +
        S("M.6 4.5L4.5 .6L8.4 4.5", "#fff", 0.5, 'opacity=".4"') +
        S("M.6 4.5L4.5 8.4L8.4 4.5", "#000", 0.7, 'opacity=".7"')
    );
    k.hp(R(90, 102, 50, 63, 2, dm));
  },
  ts5: k => {
    const m = "#8fe0b0";
    k.shape("M66 26H134Q142 26 142 34V148Q142 174 100 174T58 148V34Q58 26 66 26Z", "#1f2023", [58, 26, 84, 148], {
      hi: "M59.4 146V34.4Q59.4 27.4 66.4 27.4H133"
    });
    k.jack("l", 66);
    k.jack("r", 66);
    k.skin("speck", { op: 0.7 });
    k.p(
      // the mint plate and its black arch
      D("M62 56Q100 50 138 56V84Q100 78 62 84Z", m),
      T(75, 61.4, "LEVEL", 2.8, "#14281d"),
      T(100, 59.6, "TONE", 2.8, "#14281d"),
      T(125, 61.4, "DIST.", 2.8, "#14281d"),
      W("black-ops-one-400", 100, 72.4, "TUBESCREAMER", 7, "#14281d", { W: 70 }),
      D("M74 82.8Q75 74.6 100 74.6T126 82.8Q100 77.6 74 82.8Z", "#17191a"),
      T(100, 78.4, "SOUNDTANK", 2.2, m),
      T(100, 32, "TS5", 3, m, { f: "b" })
    );
    k.knob(75, 45, 7.4, { a: -30, s: "k" });
    k.knob(100, 43.6, 7.4, { a: 4, s: "k" });
    k.knob(125, 45, 7.4, { a: 30, s: "k" });
    // the domed treadle, three dimples over two
    const d = "M70 90H130Q134 90 134 94V143Q134 164 100 164T66 143V94Q66 90 70 90Z";
    k.h(
      k.dim
        ? D(d, k.g("", 0.3))
        : D(d, "#000", 'opacity=".55" transform="translate(1 2.6)"') +
            D(d, "#2d2f33", 'stroke="#000" stroke-opacity=".6" stroke-width=".8"') +
            D(
              d,
              k.rg(
                "dt",
                [
                  [0, "#fff", 0.32],
                  [0.5, "#fff", 0.05],
                  [1, "#000", 0.4]
                ],
                0.38,
                0.22,
                0.8
              )
            ) +
            S("M67.4 142V95Q67.4 91.4 71 91.4H129", "#fff", 1, 'opacity=".4" stroke-linecap="round"') +
            [
              [80, 112],
              [100, 110],
              [120, 112],
              [90, 134],
              [110, 134]
            ]
              .map(
                ([x, y]) =>
                  C(x, y, 6.4, "#1b1c1f") +
                  S(`M${x - 5.4} ${y + 3.2}A6.4 6.4 0 0 0 ${x + 5.6} ${y + 3}`, "#fff", 1, 'opacity=".4"') +
                  S(`M${x - 5.4} ${y - 3.2}A6.4 6.4 0 0 1 ${x + 5.6} ${y - 3}`, "#000", 1.2, 'opacity=".7"')
              )
              .join("")
    );
    k.led(137.4, 86.6, 1.7);
  },
  ts7: k => {
    const d = "#25282b";
    k.case(56, 26, 88, 146, 5, "#b9bdc0");
    k.jack("l", 80);
    k.jack("r", 80);
    k.p(T(100, 32.4, "DC9V", 2, d));
    ["DRIVE", "TONE", "LEVEL"].forEach((t, i) => {
      const x = 73 + i * 27;
      k.p(k.dial(x, 47, 12.2, { n: 11, len: 1.4, w: 0.7, c: d }), T(x, 65.4, t, 2.9, d));
      k.knob(x, 47, 11, { s: "s", a: [-40, 0, 34][i] });
    });
    k.led(100, 75, 2.4);
    k.slide(116, 72.4, 14, 5, 0);
    k.p(
      T(123, 84.4, "MODE", 2.2, d),
      T(113, 75.8, "TS9", 2, d, { al: "e" }),
      T(133, 75.8, "HOT", 2, d, { al: "s", w: 8 }),
      L(56, 88, 144, 88, "#000", 1.2, 'opacity=".45"'),
      L(56, 89.3, 144, 89.3, "#fff", 0.9, 'opacity=".6"'),
      T(62, 95, "OUT", 2.4, d, { al: "s" }),
      T(138, 95, "IN", 2.4, d, { al: "e" }),
      R(62, 98.6, 23, 20, 1.6, "#83d43a", 'stroke="#2f4a14" stroke-width=".7"'),
      R(
        62,
        98.6,
        23,
        20,
        1.6,
        k.lg("gw", [
          [0, "#fff", 0.5],
          [0.5, "#fff", 0],
          [1, "#000", 0.2]
        ])
      ),
      T(73.5, 111.2, "TS7", 6.4, "#16210c", { f: "b" }),
      W("aldrich-400", 138, 111.4, "TUBESCREAMER", 6, d, { al: "e", W: 49 })
    );
    k.pad(63, 124, 74, 42, 3, "#aeb2b6");
    k.hp(
      R(
        63,
        124,
        74,
        42,
        3,
        k.lg("t7", [
          [0, "#fff", 0.55],
          [0.3, "#fff", 0],
          [1, "#000", 0.25]
        ])
      ),
      R(68, 129, 64, 32, 2, "#a3a7ab", 'stroke="#fff" stroke-opacity=".7" stroke-width=".7"'),
      S("M63.6 124.6L68 129M136.4 124.6L132 129M63.6 165.4L68 161M136.4 165.4L132 161", "#4b4e52", 0.6)
    );
  },
  tsmini: k => {
    const w = "#f2efdc";
    k.case(70, 28, 60, 144, 5, "#2fa25a");
    k.jack("l", 74);
    k.jack("r", 74);
    k.skin("speck", { op: 0.4 });
    k.p(
      T(100, 33.4, "DC IN", 2, w),
      T(83, 39.4, "TONE", 2.7, w),
      T(117, 39.4, "LEVEL", 2.7, w),
      T(100, 58.4, "OVERDRIVE", 2.7, w),
      T(74.6, 78, "OUTPUT", 2.2, w, { rot: -90 }),
      T(125.4, 78, "INPUT", 2.2, w, { rot: 90 }),
      L(70, 101, 130, 101, "#000", 1.2, 'opacity=".4"'),
      L(70, 102.3, 130, 102.3, "#fff", 0.8, 'opacity=".4"'),
      F(75, 106, 50, 60, 0, w, 1),
      W("oswald-600", 100, 119.6, "TUBE SCREAMER", 7, w, { W: 42 }),
      L(78, 125, 90, 125, w, 0.8),
      L(110, 125, 122, 125, w, 0.8),
      T(100, 126.6, "MINI", 3.2, w)
    );
    k.knob(83, 47.4, 5.8, { s: "k", a: -20, lw: 1.3 });
    k.knob(117, 47.4, 5.8, { s: "k", a: 26, lw: 1.3 });
    k.led(100, 44, 2.2);
    // one big knob with flat facets
    k.h(k.dim ? C(100, 77, 16, k.g("", 0.38)) : k.drop(100, 77, 16));
    k.hp(
      at(
        100,
        77,
        `<path d="${rep(12, i => `${i ? "L" : "M"}${(Math.cos((i * Math.PI) / 6) * 16).toFixed(1)} ${(Math.sin((i * Math.PI) / 6) * 16).toFixed(1)}`)}Z" fill="#222427" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>` +
          rep(12, i =>
            S(
              `M${(Math.cos((i * Math.PI) / 6) * 16).toFixed(1)} ${(Math.sin((i * Math.PI) / 6) * 16).toFixed(1)}L${(Math.cos((i * Math.PI) / 6) * 11.4).toFixed(1)} ${(Math.sin((i * Math.PI) / 6) * 11.4).toFixed(1)}`,
              "#fff",
              0.6,
              `opacity="${i > 4 && i < 10 ? 0.5 : 0.14}"`
            )
          ) +
          `<circle r="11.4" fill="#1a1b1e"/><circle r="11.4" fill="${k.ball()}"/>` +
          S("M0 -4V-14.6", w, 2.4, 'stroke-linecap="round" transform="rotate(-18)"')
      )
    );
    k.foot(100, 147, 9.8);
  },
  "boss-sd1": k =>
    compact(k, {
      c: "#efc52f",
      ink: "#17150d",
      kx: [73, 100, 127],
      ky: 45,
      knobs: [],
      led: 0,
      face: (k, d) => {
        three(k, d, [
          [73, 43, 11.4, "LEVEL", -30],
          [127, 43, 11.4, "DRIVE", 28],
          [100, 53, 8.4, "TONE", 0]
        ]);
        k.p(
          W("aldrich-400", 61, 89.6, "SUPER", 5.2, d, { al: "s", st: [d, 0.3] }),
          W("aldrich-400", 124, 98.6, "OverDrive", 6.6, d, { al: "e", W: 49, st: [d, 0.3] }),
          T(139.6, 98.6, "SD-1", 3.4, d, { al: "e", f: "b" })
        );
      }
    }),
  "rat-filter": k => {
    bigRat(k, { knob: "r", mid: "FILTER" });
    k.p(T(98, 101.4, "The", 6.4, INK, { f: "s", al: "e" }), W("caprasimo-400", 100, 122.4, "Rat", 19, INK, { W: 58 }));
  },
  "rat-vri": k => {
    bigRat(k, { knob: "r", mid: "FILTER", marks: 1 });
    k.p(T(98, 101.4, "The", 6.4, INK, { f: "s", al: "e" }), W("caprasimo-400", 100, 122.4, "Rat", 19, INK, { W: 58 }));
  },
  "rat-white": k => {
    smallRat(k, { arc: 1 });
    ratPlate(k, 1);
    // forty years of it: paint worn off the corners
    k.p(
      D(
        "M43 160V169H56L48 167L46 163ZM157 158V169H146L152 166L155 161ZM43 44V36Q43 33 46 33H55L47 36L45 40Z",
        "#b9bcc0",
        'opacity=".55"'
      ),
      S("M56 114.6l5 -.4M139 90l5 .5M70 90l3 .3", "#8f8f88", 0.8, 'opacity=".7"')
    );
  },
  "rat-wfri": k => {
    smallRat(k, { arc: 1 });
    ratPlate(k, 1);
  },
  "rat-black": k => {
    smallRat(k, { arc: 1 });
    ratPlate(k, 0);
  },
  "rat-rat2": k => {
    smallRat(k, { arc: 1 });
    ratPlate(k, 0, { full: 1 });
    lit(k);
  },
  "rat-rat2s": k => {
    smallRat(k, { arc: 1, slope: 1 });
    ratPlate(k, 0, { full: 1 });
    lit(k);
  },
  "rat-turbo": k => {
    const r = "#e23034";
    smallRat(k, { ticks: r, strip: 0 });
    k.p(
      L(52, 86, 148, 86, INK, 0.9),
      L(52, 117, 148, 117, INK, 0.9),
      W("orbitron-700", 54, 108.6, "Turbo", 13, r, { al: "s", W: 48, skew: 14, st: [r, 0.5] }),
      W("archivo-black-400", 146.6, 108.6, "RAT", 15, INK, { al: "e", W: 40 })
    );
    k.led(98.6, 104.6, 1.9, "#ff3126", { bez: 0 });
  },
  "rat-ydr": k => {
    smallRat(k, { ticks: "#e23034", strip: 0 });
    const t = (f, x, y, s, h, o) => W(f, x, y, s, h, INK, o);
    k.p(
      ...[..."YOU"].map((c, i) =>
        t("spicy-rice-400", 59 + i * 10.6, 97.4 + [0, 1.4, 0.2][i], c, 12.6, { rot: [-5, 3, -3][i] })
      ),
      ...[..."DIRTY"].map((c, i) =>
        t("spicy-rice-400", 93.6 + [0, 9.4, 18, 28.4, 39.6][i], 97.4 + [1, 0, 1.4, 0.2, 1][i], c, 13.4, {
          rot: [3, -4, 4, -3, 5][i]
        })
      ),
      ...[..."RAT"].map((c, i) =>
        t("spicy-rice-400", 79 + i * 21.6, 121 + [0.6, 0, 0.8][i], c, 21, { rot: [-4, 2, 5][i], W: 21 })
      ),
      // tails
      S(
        "M66 119.6C56 126 50.6 119 55 111.6C57.6 107 64 109.6 61 113.6M132 121C140 127 149.6 122 146.6 114C144.6 108.4 137.6 110 140 114.4M138 96C143 104 148 103 148 98",
        INK,
        1.5,
        'stroke-linecap="round"'
      )
    );
    k.led(100, 131, 2);
  },
  "rat-fat": k => {
    k.case(43, 33, 114, 136, 3, "#1b1c1f");
    k.skin("speck", { op: 0.5 });
    k.jack("l", 60);
    k.jack("r", 60);
    for (const x of [43, 151])
      k.p(
        R(x, 33, 6, 136, 2.4, "#2a2b2f"),
        L(x < 100 ? 49 : 151, 35, x < 100 ? 49 : 151, 167, "#000", 1.2, 'opacity=".65"'),
        L(x + 1, 36, x + 1, 166, "#fff", 0.8, 'opacity=".3"')
      );
    k.toggle(80, 46.4, "u", 7, { r: 4 });
    k.toggle(120, 46.4, "d", 7, { r: 4 });
    k.led(100, 46.4, 2.8);
    [
      [68, "DISTORTION", -40],
      [100, "FILTER", 6],
      [132, "VOLUME", 34]
    ].forEach(([x, t, a]) => {
      k.p(k.dial(x, 71, 12.6, { n: 11, len: 2.2, w: 1 }), T(x, 91.4, t, 3.2, INK, { w: 28 }));
      k.knob(x, 71, 11.4, { a, c: "#202124" });
    });
    k.p(
      R(53, 97, 94, 26, 0.6, "#0b0b0c", `stroke="${INK}" stroke-width="1.2"`),
      R(53, 97, 47, 26, 0.6, INK),
      W("archivo-black-400", 76.8, 117.4, "FAT", 16, "#111", { W: 41, st: ["#111", 1] }),
      W("archivo-black-400", 123.2, 117.4, "RAT", 16, INK, { W: 40 })
    );
    k.foot(100, 146, 10.4);
    k.screw(56.6, 160, 2.6, 30);
    k.screw(143.4, 160, 2.6, 60);
  },
  "rat-lil": k => {
    k.case(57, 34, 86, 136, 3, "#1b1c1f");
    k.skin("speck", { op: 0.5 });
    k.jack("t", 80);
    k.jack("t", 120);
    for (const x of [57, 138.6])
      k.p(
        R(x, 34, 4.4, 136, 2, "#2a2b2f"),
        L(x < 100 ? 61.4 : 138.6, 36, x < 100 ? 61.4 : 138.6, 168, "#000", 1, 'opacity=".65"')
      );
    k.p(
      F(64, 38, 72, 7.2, 0, INK, 0.8),
      T(76.6, 43, "DISTORTION", 2.9, INK, { w: 22 }),
      T(100, 43, "FILTER", 2.9, INK),
      T(123.6, 43, "VOLUME", 2.9, INK, { w: 20 }),
      L(89, 38, 89, 45.2, INK, 0.8),
      L(111, 38, 111, 45.2, INK, 0.8),
      S("M100 45.2V63", INK, 0.6, 'opacity=".8"')
    );
    k.knob(78, 58, 8.6, { a: -36, c: "#202124" });
    k.knob(122, 58, 8.6, { a: 30, c: "#202124" });
    k.knob(100, 72, 8.6, { a: 4, c: "#202124" });
    k.p(
      W("archivo-black-400", 66, 92.6, "LIL'", 6.6, INK, { al: "s" }),
      R(65, 95.6, 70, 25, 0.6, "#0b0b0c", `stroke="${INK}" stroke-width="1.2"`),
      W("archivo-black-400", 100, 115.8, "RAT", 18, INK, { W: 60 })
    );
    lit(k, 100.6, 111);
    k.foot(100, 146, 10.4);
  },
  "rat-brat": k => {
    const y = "#ffe14a";
    barred(k, "#ee3f94");
    [
      ["VOLUME", 70, -30],
      ["TONE", 100, 8],
      ["DISTORTION", 130, 30]
    ].forEach(([t, x, a]) => {
      k.p(T(x, 53, t, 3.2, y, { w: 27 }));
      k.knob(x, 67.6, 11.2, { a, c: "#202124" });
    });
    k.p(
      W("permanent-marker-400", 101.6, 116.4, "BRAT", 26, y, { W: 88, rot: -7, st: [y, 1.6] }),
      W("permanent-marker-400", 100, 114.6, "BRAT", 26, "#141415", { W: 88, rot: -7, st: ["#141415", 1.3] }),
      S("M58 124.4L140 113.4", "#141415", 1.8, 'stroke-linecap="round" stroke-dasharray="22 2 9 1.6 30 3"')
    );
    k.led(66, 134, 2.4);
    k.foot(100, 139.4, 10.4);
  },
  "rat-roadkill": k => {
    const r = "#d2222a";
    barred(k, "#141416");
    k.p(splat(100, 139, 15, r, 3), splat(124, 100, 7, r, 5), splat(70, 94, 5, r, 8));
    [
      ["LEVEL", 70, -30],
      ["TONE", 100, 8],
      ["DIST.", 130, 30]
    ].forEach(([t, x, a]) => {
      k.p(T(x, 53, t, 3.4, "#f0383c"));
      k.knob(x, 67.6, 11.2, { a, c: "#202124" });
    });
    k.p(W("rubik-wet-paint-400", 100, 107, "ROADKILL", 18, INK, { W: 92, rot: -3 }));
    k.led(66, 134, 2.4);
    k.foot(100, 139.4, 10.4);
  },
  "rat-deuce": k => {
    const r = "#e23034";
    k.case(17, 56, 166, 98, 3, "#1b1c1f");
    k.skin("speck", { op: 0.5 });
    k.jack("t", 50);
    k.jack("t", 150);
    for (const x of [17, 178])
      k.p(
        R(x, 56, 5, 98, 2, "#2a2b2f"),
        L(x < 100 ? 22 : 178, 58, x < 100 ? 22 : 178, 152, "#000", 1, 'opacity=".65"')
      );
    ["DIST", "FILTER", "VOL", "DIST", "FILTER", "VOL"].forEach((t, i) => {
      const x = 36.6 + i * 25.4 + (i > 2 ? 1 : -1);
      k.p(
        T(x, 63.6, t, 3.2, INK),
        rep(11, q => {
          const a = ((-140 + q * 28) * Math.PI) / 180;
          return C(n1(x + Math.sin(a) * 11.6), n1(79 - Math.cos(a) * 11.6), 0.75, r);
        })
      );
      k.knob(x, 79, 9.8, { a: [-30, 8, 26, -44, 14, 34][i], c: "#202124" });
    });
    k.p(
      W("archivo-black-400", 100, 107.4, "DEUCETONE", 9, INK, { W: 78 }),
      W("archivo-black-400", 101.4, 127.6, "RAT", 16, r, { W: 50 }),
      W("archivo-black-400", 100, 126.4, "RAT", 16, INK, { W: 50 }),
      T(40, 121.4, "Channel A", 4, r),
      T(160, 121.4, "Channel B", 4, r)
    );
    k.led(40, 110.4, 2.6);
    k.led(160, 110.4, 2.6);
    k.foot(66, 139, 9.4);
    k.foot(134, 139, 9.4);
  },
  "rat-jug": k => {
    k.case(17, 54, 166, 102, 3, "#1b1c1f");
    k.skin("speck", { op: 0.5 });
    k.jack("t", 60);
    k.jack("t", 140);
    // one name bracketed over the three knobs of the distortion side
    k.p(
      S("M38 65.4V61.6H50M88 61.6H100V65.4", INK, 0.8),
      T(69, 63, "DISTORTION", 3.6, INK),
      T(131, 63, "MIX", 3.6, INK),
      T(162, 63, "MASTER", 3.6, INK)
    );
    [-36, 4, 24, -50, 30].forEach((a, i) => k.knob(38 + i * 31, 77.6, 10.4, { s: "m", a }));
    k.p(
      W("cinzel-700", 48, 106, "The", 6.6, INK, { al: "s" }),
      W("cinzel-700", 100, 121, "JUGGERNAUT", 11.6, INK, { W: 118 }),
      // the swash under the end of the name
      S("M112 123.6C128 130 150 131 160 121.6C152 127.4 132 127.6 118 123Z", INK, 0.9, 'fill="' + INK + '"'),
      T(56, 151, "DISTORTION", 3, INK),
      T(144, 151, "EFFECT", 3, INK)
    );
    k.foot(56, 137, 9.4);
    k.foot(144, 137, 9.4);
    k.screw(27, 146, 2.6, 30);
    k.screw(173, 146, 2.6, 60);
  },

  ktr: k => {
    k.case(29, 54, 142, 116, 6, "#a3141f");
    k.skin("speck", { op: 0.3 });
    k.jack("r", 84);
    k.jack("r", 142);
    k.p(
      ...["Kindly remember:", "the ridiculous hype", "that offends so many", "is not of my making."].map((t, i) =>
        T(43, 113 + i * 9.4, t, 5.4, "#f4f1ea", { f: "l", al: "s", w: 72 })
      )
    );
    [
      [78, -36],
      [113, 6],
      [148, 30]
    ].forEach(([y, a]) => k.knob(146, y, 11.6, { s: "p", c: "#efece2", a, l: "#a3141f" }));
    k.led(121, 146, 2.4);
    k.foot(57, 80, 10);
  },
  soulfood: k => {
    const d = "#1b1b1b",
      r = "#cf262b";
    k.case(56, 24, 88, 150, 5, "#b9bdc1");
    k.skin("hammer", { op: 0.8, s: 0.7 });
    k.jack("l", 108);
    k.jack("r", 108);
    k.p(
      R(61, 29, 78, 140, 1.4, "#e2cf9c", 'stroke="#7a6a3c" stroke-width=".5"'),
      R(61, 29, 78, 140, 1.4, k.fill("brush"), 'opacity=".6"'),
      R(
        61,
        29,
        78,
        140,
        1.4,
        k.lg(
          "sf",
          [
            [0, "#fff", 0.45],
            [0.45, "#fff", 0],
            [0.62, "#fff", 0.25],
            [1, "#7a5a10", 0.22]
          ],
          0,
          0,
          1,
          1
        )
      ),
      F(64, 32, 72, 134, 0.6, d, 0.9),
      T(100, 38.4, "9V", 3.4, d),
      T(78, 71, "VOL", 3.6, d),
      T(122, 71, "DRIVE", 3.6, d),
      T(100, 93.4, "TREBLE", 3.4, d),
      T(67.6, 108, "AMP", 3, d, { rot: -90 }),
      T(132.4, 108, "INPUT", 3, d, { rot: 90 }),
      C(100, 117, 20.6, "none", `stroke="${d}" stroke-width="1.1"`),
      W("yellowtail-400", 95, 115, "Soul", 20, r, { rot: -8, st: ["#7c1014", 1.1] }),
      W("yellowtail-400", 106, 130, "Food", 20, r, { rot: -8, st: ["#7c1014", 1.1] })
    );
    k.knob(80, 54, 10.4, { s: "k", a: -34 });
    k.knob(120, 54, 10.4, { s: "k", a: 28 });
    k.knob(100, 78.6, 9.6, { s: "k", a: 4 });
    k.led(118, 150, 2.4);
    k.foot(100, 150, 10);
  },
  archer: k => {
    const d = "#17181a";
    k.case(56, 28, 88, 146, 4, "#c9ccd0");
    k.skin("brush", { op: 0.7 });
    k.jack("t", 78);
    k.jack("t", 122);
    k.p(
      T(76, 71.6, "OUTPUT", 3.8, d, { f: "s" }),
      T(124, 71.6, "TREBLE", 3.8, d, { f: "s" }),
      T(100, 71.6, "GAIN", 3.8, d, { f: "s" }),
      W("libre-baskerville-700", 134, 121.6, "ARCHER", 7.6, d, { al: "e", W: 42 })
    );
    k.knob(79, 52, 11.6, { s: "p", c: "#5a1417", a: -34, l: "#f3e7d2" });
    k.knob(121, 52, 11.6, { s: "p", c: "#5a1417", a: 30, l: "#f3e7d2" });
    k.knob(100, 88, 11.6, { s: "p", c: "#5a1417", a: 4, l: "#f3e7d2" });
    k.led(100, 61.6, 2.4);
    k.foot(100, 142, 10.4);
  },
  tumnus: k => {
    const d = "#2a1c0c",
      gear = (x, y, r, m) =>
        C(x, y, r, "none", `stroke="${d}" stroke-width="1"`) +
        C(x, y, r * 0.32, "none", `stroke="${d}" stroke-width=".8"`) +
        S(
          rep(m, i => {
            const a = (i / m) * 6.283;
            return `M${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}L${n1(x + Math.cos(a) * (r + 2.2))} ${n1(y + Math.sin(a) * (r + 2.2))}`;
          }),
          d,
          2
        ) +
        S(
          rep(5, i => {
            const a = (i / 5) * 6.283;
            return `M${n1(x + Math.cos(a) * r * 0.36)} ${n1(y + Math.sin(a) * r * 0.36)}L${n1(x + Math.cos(a) * r * 0.94)} ${n1(y + Math.sin(a) * r * 0.94)}`;
          }),
          d,
          0.8
        );
    k.case(66, 28, 68, 146, 5, "#d0a44e");
    k.skin("brush", { op: 0.45 });
    k.jack("l", 118);
    k.jack("r", 118);
    k.p(
      `<g opacity=".17" ${k.clip("tm", R(68, 30, 64, 142, 4, "#fff"))}>` +
        gear(80, 98, 13, 16) +
        gear(110, 112, 16, 20) +
        gear(84, 134, 12, 16) +
        gear(122, 82, 10, 14) +
        gear(116, 150, 14, 18) +
        gear(78, 160, 8, 12) +
        `</g>`,
      T(80, 67, "GAIN", 3.2, d, { f: "s" }),
      T(121, 67, "TREBLE", 3.2, d, { f: "s", w: 26 }),
      T(100, 86, "VOLUME", 3.2, d, { f: "s" }),
      L(74, 92.6, 126, 92.6, d, 1),
      W("libre-baskerville-700", 100, 103.6, "TUMNUS", 7.6, d, { W: 46 }),
      L(74, 107.4, 126, 107.4, d, 1)
    );
    k.knob(83, 50, 10, { a: -36 });
    k.knob(117, 50, 10, { a: 30 });
    k.knob(100, 71, 9.6, { a: 4 });
    k.led(100, 121, 2.6, "#4aa0ff");
    k.foot(100, 146, 10);
  },
  conspiracy: k => {
    const d = "#7d1c20";
    k.case(56, 28, 88, 146, 4, "#dc9632");
    k.skin("brush", { op: 0.5 });
    k.jack("t", 78);
    k.jack("t", 122);
    k.p(
      T(75, 69.6, "OUTPUT", 3.4, d),
      T(125, 69.6, "GAIN", 3.4, d),
      T(100, 71, "TREBLE", 3.2, d),
      W("big-shoulders-stencil-800", 98, 113, "CONSPIRACY", 13, d, { W: 74, rot: -5 }),
      W("big-shoulders-stencil-800", 110, 126, "THEORY", 13, d, { W: 46, rot: -5 }),
      T(100, 132.6, "PROFESSIONAL OVERDRIVE", 3, d, { w: 76 })
    );
    k.knob(78, 52, 11, { c: "#b3202a", a: -34 });
    k.knob(122, 52, 11, { c: "#b3202a", a: 28 });
    k.knob(100, 84, 11, { c: "#b3202a", a: 4 });
    k.led(100, 62.6, 2.4, "#4aa0ff");
    k.foot(100, 152, 10);
  },
  horseman: k => {
    const d = "#231608";
    k.case(66, 28, 68, 146, 5, "#d2a03c");
    k.skin("flake", { op: 0.35 });
    k.jack("l", 118);
    k.jack("r", 118);
    k.p(
      T(80, 66.6, "TREBLE", 3.2, d),
      T(120, 66.6, "OUTPUT", 3.2, d),
      T(100, 89.6, "GAIN", 3.2, d),
      T(94, 37.6, "SILVER", 2.6, d, { al: "e" }),
      T(106, 37.6, "GOLD", 2.6, d, { al: "s" }),
      ...[..."HORSEMAN"].map((c, i) =>
        W(
          i % 3 === 1 ? "uncial-antiqua-400" : "metamorphous-400",
          76.4 + i * 6.8,
          120 + [0, 0.8, -0.4, 0.6, 0, 0.6, -0.5, 0.4][i],
          c,
          8.2,
          d,
          { w: 7, st: [d, 0.35] }
        )
      )
    );
    k.pad(97.6, 33.8, 4.8, 4.8, 2.4, "#d9dbdc");
    k.knob(83, 50, 9.6, { s: "p", a: -34 });
    k.knob(117, 50, 9.6, { s: "p", a: 30 });
    k.knob(100, 74, 9.6, { s: "p", a: 4 });
    k.led(100, 103, 2.6);
    k.foot(100, 146, 10);
  },
  zentara: k => cast(k, "#caa04a", "#2e1810", { grain: 0.2, name: "ZENTARA", sub: "OVERDRIVE" }),
  badmonkey: k => {
    const d = "#0d2a08",
      o = "#f6a23c";
    k.case(56, 24, 88, 150, 5, "#56b930");
    k.skin("speck", { op: 0.3 });
    k.jack("l", 62);
    k.jack("r", 62);
    [
      ["LEVEL", -30],
      ["LOW", 6],
      ["HIGH", -10],
      ["GAIN", 32]
    ].forEach(([t, a], i) => {
      const x = 68.5 + i * 21;
      k.p(k.dial(x, 46, 9.6, { n: 11, len: 1.4, w: 0.6, c: d }), T(x, 62, t, 3.2, d));
      k.knob(x, 46, 8.8, { a });
    });
    k.led(100, 73.6, 2.8);
    k.p(
      // the lower part stands higher than the upper one
      R(57, 82.6, 86, 3, 0, "#000", 'opacity=".35"'),
      R(57, 85.6, 86, 88, 3, k.g("#5fc437", 0.12)),
      L(58, 86.2, 142, 86.2, "#fff", 1.1, 'opacity=".6"'),
      R(60, 90, 80, 22.6, 1, "#121312"),
      ...[..."BAD"].map((c, i) =>
        W("slackey-400", 65.4 + i * 9, 103.6 + [0, 0.8, -0.6][i], c, 10, o, {
          rot: [-5, 4, -3][i],
          W: 8.6,
          st: [o, 0.5]
        })
      ),
      ...[..."MONKEY"].map((c, i) =>
        W("slackey-400", 95 + [0, 8.8, 17, 25, 32.8, 40.4][i], 103.6 + [0.6, -0.5, 0.8, -0.6, 0.5, 0][i], c, 10, o, {
          rot: [3, -4, 4, -5, 3, 6][i],
          W: i ? 7.6 : 9,
          st: [o, 0.5]
        })
      ),
      T(100, 110.4, "TUBE OVERDRIVE", 3.4, o, { sp: 0.6 })
    );
    k.pad(62, 117, 76, 51, 2, "#33363a");
  },
  "bb-reissue": k => DRIVES["bb-original"](k),
  "bb-bb2": k => {
    const d = "#26221a",
      b = "#7fb2ec";
    k.shape(
      "M60 28H140Q146 28 146.6 34L149 112C149 142 142 162 130 170Q126 172.6 120 172.6H80Q74 172.6 70 170C58 162 51 142 51 112L53.4 34Q54 28 60 28Z",
      "#c9b88e",
      [51, 28, 98, 145],
      { floor: [100, 47, 176], hi: "M53 110L55.6 35Q56 30 61 30H138" }
    );
    k.skin("speck", { op: 0.5 });
    k.jack("l", 58);
    k.jack("r", 58);
    k.p(
      R(58, 33, 84, 32, 3, "#e9e3d0", 'stroke="#000" stroke-opacity=".3" stroke-width=".6"'),
      ...[
        ["MODE", 69],
        ["DRIVE", 90],
        ["TONE", 111],
        ["VOLUME", 132]
      ].map(([t, x]) => T(x, 62.4, t, 2.9, d)),
      O(100, 97, 34, 19, "#1c2246", `stroke="#d9c98f" stroke-width="1.6"`),
      T(100, 87, "BB-2", 5, "#f2eee0", { f: "b" }),
      T(100, 113.6, "PEDAL", 3, "#f2eee0"),
      W("russo-one-400", 100, 102, "BLUESBREAKER", 11.4, b, { W: 90, st: ["#10142e", 2.4] }),
      W("russo-one-400", 100, 102, "BLUESBREAKER", 11.4, b, { W: 90 }),
      T(100, 108.8, "II", 4.6, "#f2eee0", { f: "s" })
    );
    [69, 90, 111, 132].forEach((x, i) => k.knob(x, 47, 9, { s: "s", a: [-60, -20, 10, 34][i] }));
    k.led(100, 70.4, 2.2);
    k.foot(100, 142, 11.4);
  },
  "bb-pot": k => {
    const g = GOLD;
    k.case(58, 28, 84, 146, 5, "#4b2147");
    k.skin("flake", { op: 0.35 });
    k.jack("t", 80);
    k.jack("t", 120);
    k.p(
      T(79, 35.4, "V", 4, g, { f: "c" }),
      T(121, 35.4, "D", 4, g, { f: "c" }),
      T(100, 85.6, "T", 4, g, { f: "c" }),
      ...ods(k, 126, 72, g, "s"),
      compass(100, 109, 16, g, 0)
    );
    k.knob(79, 51, 13, { s: "k", a: -34, c: "#1d1c20" });
    k.knob(121, 51, 13, { s: "k", a: 28, c: "#1d1c20" });
    k.knob(99, 73, 8.4, { s: "k", a: 6, c: "#1d1c20" });
    k.toggle(118.6, 74.6, "u", 6, { r: 3.8 });
    k.led(100, 109, 2.6);
    k.p(W("elsie-swash-caps-900", 100, 134, "PRINCE of TONE", 6.4, g, { W: 70 }));
    k.foot(100, 153, 10);
  },
  "bb-dot": k => {
    const g = "#e6b86c";
    k.case(64, 32, 72, 140, 5, "#4a2050");
    k.skin("flake", { op: 0.35 });
    k.jack("l", 80);
    k.jack("r", 80);
    k.p(
      T(80.6, 67, "VOLUME", 3.4, g, { f: "c" }),
      T(120, 67, "DRIVE", 3.4, g, { f: "c" }),
      T(120, 93, "TONE", 3.4, g, { f: "c" }),
      ...ods(k, 84, 75.6, g, "s"),
      // the plate the maker's name was on, left blank
      F(82, 97, 36, 8.6, 1.4, g, 0.9),
      W("cinzel-700", 100, 114.6, "DUKE of TONE", 5.4, g, { W: 58 }),
      // rays round the switch, long and short
      rep(32, i => {
        const a = (i / 32) * 6.283,
          b = i % 2 ? 22 : i % 4 ? 26 : 30,
          p = (z, r) => `${n1(100 + Math.cos(z) * r)} ${n1(144 + Math.sin(z) * Math.min(r, 25.4))}`;
        return D(`M${p(a - 0.075, 13)}L${p(a, b)}L${p(a + 0.075, 13)}Z`, g);
      })
    );
    k.knob(82, 51, 10.6, { s: "k", a: -34, c: "#1d1c20" });
    k.knob(118, 51, 10.6, { s: "k", a: 28, c: "#1d1c20" });
    k.knob(118, 79.6, 8.2, { s: "k", a: 6, c: "#1d1c20" });
    k.toggle(77, 78.6, "u", 6, { r: 3.8 });
    k.foot(100, 144, 10);
    k.led(71, 164, 2.2);
  },
  "bb-brothers": k => {
    const w = "#f6ece4",
      y = "#ffcf3a";
    k.case(56, 24, 88, 150, 5, "#55224a");
    k.skin("flake", { op: 0.35 });
    k.jack("t", 80);
    k.jack("t", 120);
    k.p(
      ...[
        ["GAIN 2", 73, 50],
        ["VOL 2", 100, 50],
        ["TONE 2", 127, 50],
        ["GAIN 1", 73, 75.4],
        ["VOL 1", 100, 75.4],
        ["TONE 1", 127, 75.4]
      ].map(([t, x, q]) => T(x, q, t, 3, w)),
      W("fredoka-700", 66, 116.4, "Brothers", 11, w, { al: "s", W: 50 }),
      rep(12, i => {
        const a = (i / 12) * 6.283;
        return L(
          n1(130 + Math.cos(a) * 6.8),
          n1(111 + Math.sin(a) * 6.8),
          n1(130 + Math.cos(a) * 9.6),
          n1(111 + Math.sin(a) * 9.6),
          y,
          1.5,
          'stroke-linecap="round"'
        );
      }),
      C(130, 111, 5.4, y)
    );
    [
      [73, 37],
      [100, 37],
      [127, 37],
      [73, 62.4],
      [100, 62.4],
      [127, 62.4]
    ].forEach(([x, q], i) => k.knob(x, q, 9, { s: "k", c: "#8a1d2c", l: y, a: [-34, 4, 28, -10, 30, -50][i] }));
    ["u", "d", "u"].forEach((q, i) => k.toggle(73 + i * 27, 88, q, 7, { r: 4.4 }));
    k.led(74, 130, 2.4);
    k.led(126, 130, 2.4, "#ffcf3a");
    k.foot(74, 151, 9.6);
    k.foot(126, 151, 9.6);
    k.pad(96, 147, 8, 8, 4, "#d9dbdc");
  },
  "bb-mg": k => {
    const d = "#211b0c",
      w = "#efe8d4";
    k.case(56, 28, 88, 146, 5, "#a3924a");
    k.skin("flake", { op: 0.6 });
    k.jack("l", 74);
    k.jack("r", 74);
    const spray = [-64, -44, -24, 0, 24, 44, 64].map((a, i) => {
      const r = [21, 26, 29, 31, 29, 26, 21][i],
        z = (a * Math.PI) / 180,
        x = 100 + Math.sin(z) * r,
        y = 121 - Math.cos(z) * r;
      return (
        S(
          `M100 121Q${n1(100 + Math.sin(z) * r * 0.3)} ${n1(121 - r * 0.72)} ${n1(x)} ${n1(y)}`,
          d,
          1,
          'stroke-linecap="round"'
        ) +
        `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${a})">` +
        D("M0 2C-3.4-1-3.4-5 0-8.4C3.4-5 3.4-1 0 2Z", "none", `stroke="${d}" stroke-width=".9"`) +
        L(0, 1, 0, -5, d, 0.6) +
        `</g>` +
        C(n1(100 + Math.sin(z + 0.16) * r * 0.66), n1(121 - Math.cos(z + 0.16) * r * 0.66), 0.8, d)
      );
    });
    const star = (x, y, r) =>
      D(
        `M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`,
        d
      );
    k.p(
      T(75, 67.4, "VOLUME", 3.6, d),
      T(125, 67.4, "DRIVE", 3.6, d),
      T(126, 92.6, "TONE", 3.6, d),
      T(77, 85, "GAIN", 3.4, d),
      ...spray,
      star(100, 125.4, 2.6),
      star(100, 131.6, 2.2),
      star(100, 137, 1.8)
    );
    k.knob(77, 51, 10.8, { s: "k", c: w, l: "#2a2416", a: -34 });
    k.knob(123, 51, 10.8, { s: "k", c: w, l: "#2a2416", a: 28 });
    k.knob(123, 78, 8.6, { s: "k", c: w, l: "#2a2416", a: 6 });
    k.toggle(77, 75.6, "u", 6.4, { r: 4 });
    k.foot(100, 153, 10.2);
    k.led(124, 153, 2.5);
  },
  "bb-pantheon": k => {
    const w = "#f1f2f6";
    k.case(56, 26, 88, 148, 5, "#2436a8");
    k.skin("speck", { op: 0.3 });
    k.jack("t", 78);
    k.jack("t", 122);
    // a frieze, printed one shade off the paint: columns under a pediment, a key pattern above and below
    const key = y =>
      rep(11, i => S(`M${60 + i * 7.4} ${y + 5}V${y}H${65.4 + i * 7.4}V${y + 3.4}H${62.6 + i * 7.4}`, "#8fa2ff", 0.8));
    k.p(
      `<g opacity=".34">` +
        key(84) +
        key(164) +
        D("M66 106L100 95L134 106Z", "none", 'stroke="#8fa2ff" stroke-width="1.1"') +
        rep(
          6,
          i =>
            R(69 + i * 11.4, 110, 5, 50, 0.6, "none", 'stroke="#8fa2ff" stroke-width=".9"') +
            L(71.5 + i * 11.4, 112, 71.5 + i * 11.4, 158, "#8fa2ff", 0.6)
        ) +
        L(64, 108, 136, 108, "#8fa2ff", 1) +
        `</g>`,
      ...[
        ["BASS", 74, 51.2],
        ["TREBLE", 100, 51.2],
        ["PRESENCE", 126, 51.2],
        ["VOLUME", 73, 81.6],
        ["GAIN", 127, 81.6]
      ].map(([t, x, y]) => T(x, y, t, 3, w, { w: 23 })),
      W("righteous-400", 100, 112, "PANTHEON", 11, w, { W: 74, st: ["#1a2785", 1.6] }),
      W("righteous-400", 100, 112, "PANTHEON", 11, w, { W: 74 }),
      T(100, 120, "OVERDRIVE", 3.8, w, { sp: 0.8 })
    );
    [
      [74, -30],
      [100, 6],
      [126, 28]
    ].forEach(([x, a]) => k.knob(x, 38.6, 7.8, { s: "k", c: "#eef0f2", l: "#1b1c1e", a }));
    k.knob(75, 66, 10.4, { s: "k", c: "#eef0f2", l: "#1b1c1e", a: -34 });
    k.knob(125, 66, 10.4, { s: "k", c: "#eef0f2", l: "#1b1c1e", a: 24 });
    k.toggle(94.6, 67, "u", 6.4, { r: 3.8 });
    k.toggle(105.4, 67, "d", 6.4, { r: 3.8 });
    k.foot(100, 143, 10.2);
    k.led(122, 143, 2.5);
  },
  "bb-1962": k => {
    amp1962(k, {
      c: "#1d1e20",
      ink: "#dcc07a",
      t: ["GAIN", "TONE", "LEVEL"],
      band: "#c9a64a",
      edge: "#f0dc9c",
      no: "#17150f"
    });
    k.led(100, 34, 2.2);
    k.p(T(64, 104, "OUT", 3.2, "#dcc07a", { al: "s" }), T(136, 104, "IN", 3.2, "#dcc07a", { al: "e" }));
    k.foot(100, 142, 10.6);
  },
  "bb-1962x": k => {
    amp1962(k, {
      x: 1,
      c: "#d6a540",
      ink: "#1c1710",
      t: ["GAIN", "TREBLE", "BOOST"],
      band: "#1c2342",
      edge: "#f1efe6",
      no: "#f4f2ea",
      under: k => {
        const cl = k.pat(
          "wv",
          5,
          5,
          R(0, 0, 5, 5, 0, "#8d9094") +
            R(0, 0, 2.5, 1.5, 0, "#c3c6c9") +
            R(2.5, 2.5, 2.5, 1.5, 0, "#c3c6c9") +
            R(2.5, 0, 2.5, 1.1, 0, "#5d6064") +
            R(0, 2.5, 2.5, 1.1, 0, "#5d6064")
        );
        k.p(
          R(60, 96, 80, 74, 1.6, cl),
          R(
            60,
            96,
            80,
            74,
            1.6,
            k.lg("ws", [
              [0, "#000", 0.35],
              [0.1, "#000", 0],
              [1, "#000", 0.25]
            ])
          ),
          F(59, 32, 82, 139, 2, "#f1efe6", 1.6)
        );
      }
    });
    k.p(
      T(95, 71.6, "KT66", 2.2, "#1c1710", { al: "e", w: 8 }),
      T(105, 71.6, "KT88", 2.2, "#1c1710", { al: "s", w: 8 })
    );
    k.toggle(100, 72, "u", 6, { r: 3.6 });
    k.led(100, 34.6, 2.1, "#4aa0ff");
    k.foot(100, 142, 10.6);
  }
};
