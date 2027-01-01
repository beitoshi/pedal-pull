/* Pedal Pull: choruses and phasers, each drawn from photos of the real one, seen from above. Makers' names, logos, people
   and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, W } from "./draw-kit.js";
import { plate9, silverKey, stepped } from "./draw-drives.js";

const INK = "#f2f2ee",
  OR = "#e8662a",
  n1 = v => +v.toFixed(1);

/* ---------- phasers from one American maker: a small folded-steel box, one knob, one footswitch ---------- */
function phase90(k, o) {
  const d = o.ink || "#17120e";
  k.case(65, 34, 70, 132, 4, o.c);
  k.skin(o.skin || "speck", { op: o.op ?? 0.8 });
  k.jack("l", 84);
  k.jack("r", 84);
  k.p(
    T(71.6, 84, "OUTPUT", 3, d, { rot: -90 }),
    T(128.4, 84, "INPUT", 3, d, { rot: 90 }),
    T(100, 82.6, o.label || "SPEED", 3.4, d)
  );
  k.knob(100, 61, o.r || 13, { s: "f", a: -28, ...o.knob });
  if (o.led) k.led(100, o.led === true || o.led === 1 ? 92 : o.led, 2.4);
  k.foot(100, o.fy || 110, 10);
  if (o.frame) k.p(F(81, 88.6, 38, 11, 3, d, 1.3));
  o.name(k, d);
}

// the two-part case of the late 1970s: a narrow deck with the knobs, a wide lower part with a framed face
function twoPart(k, o) {
  const d = o.ink;
  k.shape(stepped(60, 140, 22, 74, 54, 146, 172), o.c, [54, 22, 92, 150], {
    hi: "M61.4 72V27A3.6 3.6 0 0 1 65 23.4H135"
  });
  k.jack("l", 96);
  k.jack("r", 96);
  k.skin("speck", { op: 0.4 });
  k.p(
    L(60, 74.6, 140, 74.6, "#000", 1.5, 'opacity=".4"'),
    L(55.5, 76, 144.5, 76, "#fff", 0.9, 'opacity=".45"'),
    F(60, 83, 80, 83, 1, d, 1.2)
  );
}
const sun = (x, y, r, c, m = 16) =>
  C(x, y, r * 0.46, "none", `stroke="${c}" stroke-width="1.2"`) +
  C(x, y, r * 0.36, "none", `stroke="${c}" stroke-width=".7"`) +
  rep(m, i => {
    const a = (i / m) * 360;
    return `<g transform="translate(${x} ${y}) rotate(${n1(a)})">${
      i % 2
        ? D(
            `M${n1(-r * 0.09)} ${n1(-r * 0.5)}L0 ${n1(-r * 0.82)}L${n1(r * 0.09)} ${n1(-r * 0.5)}Z`,
            "none",
            `stroke="${c}" stroke-width=".9" stroke-linejoin="round"`
          )
        : S(
            `M${n1(-r * 0.09)} ${n1(-r * 0.5)}C${n1(-r * 0.2)} ${n1(-r * 0.7)} ${n1(r * 0.1)} ${n1(-r * 0.8)} 0 ${n1(-r * 1.08)}C${n1(r * 0.24)} ${n1(-r * 0.84)} ${n1(-r * 0.04)} ${n1(-r * 0.7)} ${n1(r * 0.09)} ${n1(-r * 0.5)}`,
            c,
            0.9,
            'stroke-linejoin="round"'
          )
    }</g>`;
  });

export const WAVES = {
  "ch-ce1": k => {
    const c = "#6d6a5c",
      d = "#1b1c1d",
      T1 = (x, y, t, h = 2.5, col = d) => T(x, y, t, h, col, { f: "r" });
    k.case(18, 40, 164, 122, 13, c, { floor: [100, 86, 167] });
    k.skin("speck");
    k.jack("t", 34, { r: 4.6, io: "in" });
    k.jack("t", 50, { r: 4.6, io: "out" });
    k.jack("t", 66, { r: 4.6 });
    k.p(
      // the panel's hollow, then the lower half that rolls forward
      R(26, 46, 148, 52, 5, "#000", 'opacity=".28"'),
      D("M22 122Q26 111 42 110.6H158Q174 111 178 122V149Q178 161 167 161H33Q22 161 22 149Z", "#fff", 'opacity=".09"'),
      S("M23 120Q27 111 42 110.4H158Q173 111 177 120", "#000", 1.6, 'opacity=".4"'),
      S("M24 122.4Q28 112.8 43 112.2H157Q172 112.8 176 122.4", "#fff", 1, 'opacity=".32"')
    );
    k.hp(
      R(28, 48, 144, 47.6, 3, "#c9ccce", 'stroke="#000" stroke-opacity=".55" stroke-width=".7"'),
      R(28, 48, 144, 47.6, 3, k.fill("brush"), 'opacity=".8"'),
      R(
        28,
        48,
        144,
        47.6,
        3,
        k.lg(
          "pl",
          [
            [0, "#fff", 0.4],
            [0.5, "#fff", 0],
            [1, "#000", 0.2]
          ],
          0,
          0,
          1,
          1
        )
      ),
      F(31, 51, 13, 6, 2.6, d, 0.6),
      T1(37.5, 55.2, "input", 2.2),
      R(47, 50.6, 23, 6.4, 1.4, "#2d2f31"),
      T1(58.5, 54.8, "mono / stereo", 1.9, INK),
      T1(37.5, 82.6, "high", 1.8),
      T1(54.6, 82.4, "level"),
      T1(86.6, 57.4, "chorus"),
      T1(86.6, 82, "intensity"),
      T1(125.4, 57.4, "vibrato"),
      T1(114, 82.4, "depth"),
      T1(137, 82.4, "rate"),
      // the dark plate that joins depth and rate
      R(114, 66.4, 23, 5, 0, "#2b2d2f"),
      C(114, 68.9, 10.8, "#2b2d2f"),
      C(137, 68.9, 10.8, "#2b2d2f"),
      C(86.6, 68.9, 10.8, "#2b2d2f"),
      C(54.6, 68.9, 9.4, "#2b2d2f"),
      F(66.6, 64.4, 9, 9, 0.8, OR, 1.6),
      F(69, 66.8, 4.2, 4.2, 0.4, OR, 0.8),
      W("aldrich-400", 151, 93, "Chorus Ensemble", 6.2, OR, { al: "e", W: 88, st: [OR, 0.35] })
    );
    k.slide(35.6, 62, 4, 11, 0.7);
    for (const [x, a] of [
      [54.6, -40],
      [86.6, 0],
      [114, -16],
      [137, 32]
    ])
      (k.hp(k.dial(x, 68.9, x < 60 ? 8.2 : 9, { n: 11, len: 1.1, w: 0.5 })),
        k.knob(x, 68.9, x < 60 ? 7.2 : 7.8, { s: "d", a }));
    // the power rocker
    k.hp(
      R(156, 53, 11, 32, 1.2, "#111213", 'stroke="#000" stroke-width=".6"'),
      C(161.5, 55.6, 1.1, "#8c9096"),
      C(161.5, 82.4, 1.1, "#8c9096")
    );
    k.pad(158.4, 58.4, 6.2, 21, 0.8, "#2b2d30");
    k.hp(L(159, 69, 164, 69, "#fff", 0.6, 'opacity=".5"'));
    k.led(44, 104, 2.7);
    k.led(156, 104, 2.7);
    // each switch in its own bright plate
    for (const [x, a, b] of [
      [48, "NORMAL", "EFFECT"],
      [152, "CHORUS", "VIBRATO"]
    ]) {
      k.hp(
        C(x + 1, 138.6, 14.6, "#000", 'opacity=".35"'),
        C(x, 137, 14.2, "#d5d8da", 'stroke="#000" stroke-opacity=".5" stroke-width=".6"'),
        C(
          x,
          137,
          14.2,
          k.lg(
            "wd",
            [
              [0, "#fff", 0.6],
              [0.5, "#fff", 0],
              [1, "#000", 0.25]
            ],
            0,
            0,
            1,
            1
          )
        ),
        arc(x, 137, 10.8, a, 1.9, d),
        arc(x, 137, 12.7, b, 1.9, d, 180, { in: 1 })
      );
      k.foot(x, 137, 8);
    }
  },
  "ch-ce2": k =>
    compact(k, {
      c: "#58bccb",
      ink: "#16282c",
      knobs: [
        ["RATE", 0, -30],
        ["DEPTH", 0, 24]
      ],
      ky: 44,
      r: 11.6,
      name: "Chorus",
      nh: 7.6,
      nx: 118,
      f: "aldrich-400",
      nw: 54,
      sub: "CE-2",
      sx: 140,
      sal: "e",
      sh: 3.6
    }),
  "ch-dc2": k =>
    compact(k, {
      c: "#a898e4",
      ink: "#17151f",
      panel: "#17181a",
      ph: 40,
      led: 0,
      name: "Dimension C",
      f: "aldrich-400",
      nh: 7,
      nx: 124,
      nw: 60,
      sub: "DC-2",
      sx: 140,
      sal: "e",
      sh: 3.2,
      face: k => {
        k.led(100, 31.4, 1.9);
        [1, 2, 3, 4].forEach((t, i) => {
          const x = 71.5 + i * 19;
          k.p(T(x, 38.4, t, 2.8, INK));
          k.pad(x - 4.4, 40.6, 8.8, 16.6, 0.9, "#c4c6c9");
          k.hp(L(x - 3, 54, x + 3, 54, "#000", 0.7, 'opacity=".4"'));
        });
        k.p(
          L(62, 62, 78, 62, INK, 0.6),
          L(122, 62, 138, 62, INK, 0.6),
          T(100, 63, "MODE SELECTOR", 2.5, INK),
          T(60, 85, "B", 2.3, "#17151f")
        );
      }
    }),
  "ch-scf": k => {
    k.case(52, 28, 96, 128, 4, "#26282b");
    k.skin("speck");
    for (const x of [66, 88, 110, 134]) k.jack("t", x, { r: 4.6 });
    const t = (x, y, s, h = 2.7, o) => T(x, y, s, h, INK, o);
    k.p(
      // the violet block behind the name
      R(52, 122.6, 24, 33.4, 0, "#5b3fae"),
      t(66, 35.6, "OUTPUT", 2.4),
      t(88, 35.6, "OUTPUT", 2.4),
      t(111, 35.6, "EX.BYPASS", 2.4),
      t(135, 35.6, "INPUT", 2.4),
      S("M66 37.6V44H70M88 37.6V44H84.6M66 44V48.4H70", INK, 0.5),
      t(77.4, 45, "MONO", 2),
      t(77.4, 49.4, "STEREO", 2),
      ...[
        ["Hz", "SPEED", 67],
        ["ms", "WIDTH", 92],
        ["", "INTENSITY", 135]
      ].map(([u, s, x]) => t(x, 85.4, u, 1.8) + t(x, 90, s, 2.9)),
      t(113, 59.6, "CHORUS", 2.2),
      t(113, 81, "FLANGER", 2.2),
      t(106.4, 70.8, "P.", 2),
      t(119.8, 70.8, "M.", 2),
      t(113, 90, "MODE", 2.9),
      t(66.6, 101, "OVERLOAD", 2.3),
      t(97, 101, "INPUT GAIN", 2.3),
      T(55, 128.6, "STEREO", 3.4, INK, { al: "s" }),
      T(55, 137, "CHORUS+", 5.8, INK, { al: "s", f: "a" }),
      T(55, 142.4, "PITCH MODULATOR &", 2.9, INK, { al: "s" }),
      T(55, 147.2, "FLANGER", 2.9, INK, { al: "s" }),
      t(138, 118.4, "BYPASS", 2.3)
    );
    [
      [67, -46],
      [92, 8],
      [135, 30]
    ].forEach(([x, a]) => {
      k.p(
        rep(7, i => {
          const z = ((-135 + i * 45) * Math.PI) / 180;
          return (x === 92 && i === 1) || (x === 135 && i === 5)
            ? ""
            : T(x + Math.sin(z) * 11.7, 70.9 - Math.cos(z) * 11.7, String(i), 2, INK);
        })
      );
      k.knob(x, 70, 8.6, { a, c: "#3c4043" });
    });
    k.toggle(113, 70, "u", 6.4, { r: 4 });
    k.led(113, 49, 2.3);
    k.led(79.4, 100.2, 1.8);
    k.knob(114, 100, 4.4, { s: "k", a: 20, lw: 1.1, c: "#3c4043" });
    k.foot(119, 127, 9.6);
  },
  "ph-ps1": k => {
    const w = "#e9e6da";
    k.shape(
      "M31 48H169Q173 48 173.4 52L179 160Q179 165 174 165H26Q21 165 21 160L26.6 52Q27 48 31 48Z",
      "#1f2022",
      [21, 48, 158, 117],
      { floor: [100, 84, 170], hi: "M23 158L28.4 52.4Q28.6 49.6 31.4 49.6H168" }
    );
    // under their names, on the edge that faces the player
    k.plug("b", 54, 169, "in");
    k.plug("b", 146, 169, "out");
    k.skin("speck", { op: 0.8 });
    k.p(
      S("M33 54H167L172 155H28Z", w, 1.5, 'stroke-linejoin="round"'),
      L(30.6, 107, 169.4, 107, w, 1.2),
      T(118, 62.6, "PHASING EFFECTS", 2.6, w),
      T(82, 67.6, "OFF", 2.4, w),
      T(50, 81.4, "POWER", 2.4, w),
      T(72.4, 76, "OFF", 2, w),
      T(72.4, 87, "ON", 2, w),
      ...[
        ["SLOW", 96],
        ["MEDIUM", 119],
        ["FAST", 142]
      ].map(([t, x]) => T(x, 97.4, t, 2.4, w) + T(x, 101.4, "PHASE", 2.4, w)),
      // the square badge at the lower left, without its picture
      F(43.4, 116.4, 25, 30, 0.6, w, 1),
      ...["#7fcfc4", "#e8a92f", "#ea4a2a"].map((c, i) => R(48 + i * 5.6, 121.6, 4.4, 17, 0.4, c)),
      L(46, 142.8, 66, 142.8, w, 0.8, 'opacity=".7"'),
      W("michroma-400", 119, 139.4, "PHASE SHIFTER", 5.4, w, { W: 78, st: [w, 0.25] }),
      T(54, 161, "INPUT", 2.2, w),
      T(146, 161, "OUTPUT", 2.2, w)
    );
    k.slide(61.4, 72.6, 5.6, 15, 0, { c: "#8d5a48" });
    for (const [x, c] of [
      [96, "#86cfc6"],
      [119, "#e6bd2a"],
      [142, "#ea4a2a"]
    ]) {
      k.hp(R(x - 7.4, 69, 14.8, 24, 0.8, "#000"));
      k.pad(x - 6.4, 70, 12.8, 22, 1, c);
      k.hp(
        D(
          `M${x - 6.4} 86H${x + 6.4}V91Q${x + 6.4} 92 ${x + 5.4} 92H${x - 5.4}Q${x - 6.4} 92 ${x - 6.4} 91Z`,
          "#000",
          'opacity=".24"'
        ),
        R(x - 5.4, 71, 10.8, 5, 0.8, "#fff", 'opacity=".38"')
      );
    }
  },
  "ph-p90script": k =>
    phase90(k, {
      c: "#e8743a",
      name: (k, d) => k.p(W("petit-formal-script-400", 100, 145.6, "phase 90", 11.4, d, { W: 56, st: [d, 0.3] }))
    }),
  "ph-ap7": k => {
    const c = "#7a6247";
    k.shape(
      "M31 50H169Q174 50 174.6 55L178 98L181 106V146Q181 152 175 152H25Q19 152 19 146V106L22 98L25.4 55Q26 50 31 50Z",
      c,
      [19, 50, 162, 102],
      { floor: [100, 86, 157], hi: "M23.6 98L27 55Q27.4 51.6 31 51.6H168" }
    );
    k.skin("speck");
    k.jack("t", 44, { r: 5, io: "in" });
    k.jack("t", 60, { r: 5, io: "out" });
    k.p(
      // where the slope with the panel ends and the foot begins
      D("M22 98H178L181 106H19Z", "#000", 'opacity=".22"'),
      L(20, 106, 180, 106, "#fff", 1, 'opacity=".35"')
    );
    k.hp(
      R(31, 56, 138, 37, 2.4, "#181b23", 'stroke="#000" stroke-width=".8"'),
      F(33, 58, 134, 33, 1.4, OR, 0.8),
      W("audiowide-400", 113, 67.4, "J", 8.6, OR, { al: "s", skew: 14 }),
      W("audiowide-400", 121.4, 67.4, "ET", 5.4, INK, { al: "s" }),
      W("audiowide-400", 133, 67.4, "P", 8.6, OR, { al: "s", skew: 14 }),
      W("audiowide-400", 142, 67.4, "HASER", 5.4, INK, { al: "s", w: 22 }),
      T(164, 77.6, "AP.7", 4.6, INK, { al: "e", f: "n" }),
      ...[
        ["JET LEVEL", 46],
        ["MODE", 67],
        ["RESONANCE", 88],
        ["SLOW RATE", 109]
      ].map(([t, x], i) => T(x, 88.6, t, 2, i ? INK : OR, { w: 19 }))
    );
    for (const [x, a] of [
      [46, -50],
      [67, 10],
      [88, 34],
      [109, -14]
    ])
      (k.hp(k.dial(x, 75, 8.8, { n: 11, len: 1.3, w: 0.55 })), k.knob(x, 75, 7.8, { s: "m", a }));
    for (const [x, a, b] of [
      [50, "EFFECT", "OFF"],
      [150, "FAST", "SLOW"]
    ]) {
      k.hp(
        C(x + 0.8, 131, 13.4, "#000", 'opacity=".35"'),
        C(x, 129.6, 13, "#232427", 'stroke="#fff" stroke-opacity=".35" stroke-width=".6"'),
        arc(x, 129.6, 9.6, a, 2.2, INK),
        arc(x, 129.6, 11.7, b, 2.2, INK, 180, { in: 1 })
      );
      k.foot(x, 129.6, 7.8);
    }
  },
  "ph-ph44": k => {
    const g = "#e6c06e";
    k.case(24, 50, 152, 110, 5, "#2b2c30");
    k.skin("speck");
    // all along the back: input, two outputs, footswitch
    for (const x of [68, 88, 108, 130]) k.jack("t", x, { r: 4.8, io: { 68: "in", 88: "out" }[x] });
    [
      ["INPUT", 41, -30],
      ["MANUAL", 64, 10],
      ["FEEDBACK", 87, -60],
      ["DEPTH", 110, 24],
      ["SLOW", 133, -10],
      ["FAST", 156, 40]
    ].forEach(([t, x, a]) => {
      k.p(k.dial(x, 72, 8.8, { n: 11, len: 1.2, w: 0.55, c: g }), T(x, 86.6, t, 2.5, g, { w: 20 }));
      k.knob(x, 72, 7.8, { a });
    });
    k.p(T(149, 58.6, "PEAK", 2.2, g));
    k.led(158.6, 57.6, 1.9);
    k.p(
      R(30, 99, 140, 11.4, 1, "#ecc62f"),
      R(
        30,
        99,
        140,
        11.4,
        1,
        k.lg("ye", [
          [0, "#fff", 0.3],
          [1, "#000", 0.14]
        ])
      ),
      W("archivo-800", 86, 107.6, "PHASER", 6.2, "#17181a", { W: 52 }),
      T(162, 107, "PH-44", 4, "#17181a", { al: "e", f: "b" })
    );
    k.p(
      R(25, 114, 150, 45, 3, "#141517"),
      L(26, 114, 174, 114, "#fff", 0.8, 'opacity=".3"'),
      T(66, 119.8, "EFFECT", 2.3, g),
      T(134, 119.8, "SPEED", 2.3, g)
    );
    k.led(82, 119, 1.9);
    k.led(150, 119, 1.9);
    for (const x of [57, 125]) {
      k.h(
        k.dim
          ? R(x, 124, 18, 30, 2, k.g("", 0.36))
          : D(`M${x + 1.2} 156V133Q${x + 1.2} 126 ${x + 10.2} 126T${x + 19.2} 133V156Z`, "#000", 'opacity=".5"') +
              D(
                `M${x} 154V131Q${x} 123.6 ${x + 9} 123.6T${x + 18} 131V154Z`,
                k.metal(),
                'stroke="#303236" stroke-width=".7"'
              ) +
              rep(
                5,
                i =>
                  L(x + 2.4, 138 + i * 3, x + 15.6, 138 + i * 3, "#33363a", 0.9, 'opacity=".55"') +
                  L(x + 2.4, 139 + i * 3, x + 15.6, 139 + i * 3, "#fff", 0.6, 'opacity=".8"')
              )
      );
    }
  },
  "ch-ce3": k =>
    compact(k, {
      c: "#6bb3cf",
      ink: "#14232b",
      ly: 65.4,
      lt: "CHECK",
      low: 1,
      knobs: [
        ["RATE", 0, -34],
        ["DEPTH", 0, 6],
        ["STEREO MODE", 0, -60]
      ],
      ky: 42,
      name: "Chorus",
      f: "aldrich-400",
      nh: 7.6,
      nx: 118,
      nw: 54,
      sub: "CE-3",
      sx: 140,
      sal: "e",
      sh: 3.6,
      led: 0,
      face: (k, w) => (
        k.p(T(60, 87, "B", 2.4, w, { al: "s" })),
        k.led(100, 65, 2),
        k.p(T(95.6, 66, "CHECK", 2.1, w, { al: "e" }))
      )
    }),
  "ch-ce5": k =>
    compact(k, {
      c: "#a9d3de",
      ink: "#14262c",
      panel: "#17181a",
      ph: 41,
      pink: INK,
      ky: 46,
      knobs: [
        ["E.LEVEL", 0, -34],
        ["RATE", 0, 6],
        ["DEPTH", 0, 24],
        ["FILTER", 0, -60]
      ],
      name: ["Chorus", "Ensemble"],
      lh: 8,
      nh: 6.6,
      f: "aldrich-400",
      nx: 122,
      sub: "CE-5",
      sx: 140,
      sal: "e",
      sh: 3.4,
      face: (k, w) => k.p(T(60, 87, "B", 2.4, w, { al: "s" }))
    }),
  "ch-ch1": k =>
    compact(k, {
      c: "#93b4e6",
      ink: "#20242c",
      panel: "#17181a",
      ph: 41,
      pink: INK,
      ky: 46,
      knobs: [
        ["E.LEVEL", "#f1f1ec", -34, "#1b1c1e"],
        ["EQ", "#f1f1ec", 6, "#1b1c1e"],
        ["RATE", "#f1f1ec", 24, "#1b1c1e"],
        ["DEPTH", "#f1f1ec", -10, "#1b1c1e"]
      ],
      name: "Chorus",
      nh: 7,
      f: "aldrich-400",
      nx: 122,
      nw: 46,
      sub: "CH-1",
      sx: 140,
      sal: "e",
      sh: 3.4,
      face: (k, w) => k.p(T(60, 87, "B", 2.4, w, { al: "s" }), W("aldrich-400", 76, 88.4, "SUPER", 6, w, { al: "s" }))
    }),
  "ch-ce2w": k =>
    compact(k, {
      c: "#3fb6cc",
      ink: "#10242a",
      knobs: [
        ["RATE", 0, -30],
        ["DEPTH", 0, 24]
      ],
      ky: 44,
      r: 11.6,
      name: "Chorus",
      nh: 7.6,
      nx: 116,
      f: "aldrich-400",
      nw: 52,
      sub: "CE-2W",
      sx: 140,
      sal: "e",
      sh: 3.4,
      face: (k, w) => {
        k.p(
          T(60, 87, "B", 2.4, w, { al: "s" }),
          T(93, 41.4, "S", 2.3, w, { al: "e" }),
          T(107.4, 41.4, "CE-1", 2.3, w, { al: "s", w: 7 })
        );
        k.slide(94.4, 38.6, 11.2, 3.6, 0);
      }
    }),
  "ch-smallclone": k => {
    const w = "#f1f1ec",
      d = "#17181a";
    k.case(56, 26, 88, 148, 4, "#c6c8ca");
    k.skin("brush", { op: 0.8 });
    k.jack("t", 78);
    k.jack("t", 122);
    const plate = (y, h, c) =>
      R(61, y, 78, h, 2.4, c, 'stroke="#000" stroke-opacity=".6" stroke-width=".7"') +
      R(
        61,
        y,
        78,
        h,
        2.4,
        k.lg(
          "sc" + y,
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
      );
    k.p(
      plate(31, 45, d),
      plate(81, 58, d),
      R(64, 84, 72, 52, 1.6, "#4d2ca0"),
      plate(144, 24, d),
      F(67, 149.4, 66, 13.2, 1.4, "#c6c8ca", 0.8),
      T(78, 38.6, "OUTPUT", 2.8, w),
      T(100, 38.6, "9V", 2.8, w),
      T(122, 38.6, "INPUT", 2.8, w),
      T(76, 71.4, "DEPTH", 3.2, w),
      T(104, 71.4, "RATE", 3.2, w),
      T(126, 71.4, "STATUS", 2.6, w),
      k.dial(104, 54, 12.4, { n: 13, len: 2, w: 0.8, c: w }),
      W("archivo-black-400", 100, 98.4, "SMALL", 10.6, w, { W: 60 }),
      W("archivo-black-400", 100, 111.6, "CLONE", 10.6, w, { W: 60 }),
      T(100, 117.4, "FULL-CHORUS", 3.2, w, { sp: 0.4 })
    );
    k.p(R(71, 43, 10, 21, 1.4, "#3a3c40", `stroke="${w}" stroke-width=".7"`));
    k.slide(73, 45, 6, 17, 0);
    k.knob(104, 54, 11, { a: -20 });
    k.led(126, 54, 2.5);
    k.foot(100, 127.6, 8);
    for (const [x, y] of [
      [65, 35],
      [135, 35],
      [65, 165],
      [135, 165]
    ])
      k.screw(x, y, 1.7, x + y);
  },
  "ch-analogman": k => {
    const w = "#f1f5f4",
      f = (x, y, t, h, o) => W("mystery-quest-400", x, y, t, h, w, { st: [w, 0.35], ...o });
    k.case(44, 34, 112, 130, 5, "#1f6f93");
    k.skin("hammer", { op: 0.9 });
    k.jack("l", 110);
    k.jack("r", 110);
    k.p(
      sun(100, 100, 32, w),
      f(66, 71, "SPEED", 6),
      f(134, 71, "DEPTH", 6),
      f(100, 45, "ON", 5),
      f(60, 104, "OUT", 6),
      f(141, 104, "IN", 6),
      S(
        "M66 114Q62 111 59 114T52 114M55 111L51.4 114L55 117M148 114Q144 111 141 114T134 114M137.4 111L133.8 114L137.4 117",
        w,
        1,
        'stroke-linecap="round" stroke-linejoin="round"'
      ),
      f(100, 158, "CHORUS", 15, { W: 76, st: [w, 0.7] })
    );
    k.knob(66, 53, 11.4, { a: -34 });
    k.knob(134, 53, 11.4, { a: 28 });
    k.toggle(100, 54, "u", 7, { r: 4.4 });
    k.led(115, 47, 2.4);
    k.foot(100, 100, 9.6);
  },
  "ch-cs505": k => {
    const d = "#20222c";
    twoPart(k, { c: "#a9bbe2", ink: d });
    k.p(
      ...[
        [80, "SPEED"],
        [120, "DEPTH"]
      ].map(
        ([x, t]) =>
          rep(11, i => {
            const a = ((-140 + i * 28) * Math.PI) / 180;
            return C(n1(x + Math.sin(a) * 14.6), n1(48 - Math.cos(a) * 14.6), 0.75, d);
          }) + T(x, 69.4, t, 3.4, d)
      ),
      W("cinzel-700", 100, 100, "CHORUS", 9.6, d, { W: 58 }),
      T(133, 109.6, "CS-505", 4, d, { al: "e", f: "l", skew: 12 }),
      T(65.4, 126, "OUTPUT", 2.6, d, { rot: -90 }),
      T(134.6, 126, "INPUT", 2.6, d, { rot: 90 })
    );
    k.knob(80, 48, 11.4, { a: -34 });
    k.knob(120, 48, 11.4, { a: 24 });
    k.led(100, 31, 2.6);
    silverKey(k, 88.5, 126);
    k.hp(R(88.5, 126, 23, 20, 1.6, "#b98f3a", 'opacity=".4"'));
  },
  "ch-cs9": k =>
    plate9(k, {
      c: "#cdbdee",
      ink: "#22202a",
      block: "#15151a",
      lh: 2.8,
      plate: "#cdd0d4",
      model: "CS9",
      name: "Stereo Chorus",
      knobs: [
        [78, 47, 12.4, "SPEED", -34, 78, 67.4],
        [122, 47, 12.4, "WIDTH", 24, 122, 67.4]
      ]
    }),
  "ch-tc10": k => {
    const d = "#142436",
      b = "#4f9be0",
      cap = "#7f9ea6";
    k.shape(stepped(59, 141, 22, 78, 53, 147, 172, 4), b, [53, 22, 94, 150], {
      hi: "M60.4 76V26.6A3 3 0 0 1 63 23.4H137"
    });
    k.jack("l", 90);
    k.jack("r", 90);
    k.skin("speck", { op: 0.4 });
    k.p(
      L(59, 78.6, 141, 78.6, "#000", 1.4, 'opacity=".4"'),
      L(94, 36, 94, 72, d, 0.8),
      L(106, 36, 106, 72, d, 0.8),
      T(89, 56, "A", 4.4, d, { f: "b" }),
      T(111, 56, "B", 4.4, d, { f: "b" })
    );
    [
      [72, 39, "SPEED", -30],
      [72, 65.4, "DEPTH", 10],
      [128, 39, "SPEED", 24],
      [128, 65.4, "DEPTH", -14]
    ].forEach(([x, y, t, a]) => {
      k.p(T(x, y - 10.4, t, 2.6, d), k.dial(x, y, 8.8, { n: 11, len: 1.3, w: 0.7, c: d }));
      k.knob(x, y, 7.8, { s: "m", cap, a });
    });
    k.led(100, 30, 2.2);
    k.p(
      R(57, 82, 86, 14, 1.4, "#26292b"),
      T(62, 91, "twin cam", 4.4, INK, { al: "s", f: "q" }),
      W("krona-one-400", 140, 91.4, "CHORUS", 5, INK, { al: "e", W: 38 })
    );
    k.hp(
      R(57, 99, 27, 69, 1.6, "#18223a", 'stroke="#000" stroke-opacity=".5" stroke-width=".6"'),
      T(70.5, 108.6, "TC10", 5, "#7fc0ff", { f: "b" }),
      rep(9, i => L(59.6, 114 + i * 4.4, 81.4, 114 + i * 4.4, "#4f9be0", 0.7)),
      D("M57 156H76L80 160L76 164H57Z", "#4f9be0"),
      T(66.6, 161.2, "OPEN", 2.4, "#0f1c2c")
    );
    k.pad(87, 99, 56, 69, 3, "#232527");
    k.hp(
      R(
        90,
        102,
        50,
        63,
        2,
        k.pat(
          "dm",
          9,
          9,
          D("M4.5 .6L8.4 4.5L4.5 8.4L.6 4.5Z", "#33363a") +
            S("M.6 4.5L4.5 .6L8.4 4.5", "#fff", 0.5, 'opacity=".4"') +
            S("M.6 4.5L4.5 8.4L8.4 4.5", "#000", 0.7, 'opacity=".7"')
        )
      )
    );
  },
  "ch-sch1": k => {
    const w = "#f1f1ec",
      b = "#2f7fc4";
    k.case(50, 26, 100, 146, 6, "#55585c");
    k.skin("speck", { op: 0.5 });
    k.jack("l", 88);
    k.jack("r", 88);
    k.p(
      R(54, 30, 92, 48, 2.4, "#1d1e20"),
      R(
        54,
        30,
        92,
        48,
        2.4,
        k.lg(
          "sh",
          [
            [0, "#fff", 0.2],
            [0.5, "#fff", 0]
          ],
          0,
          0,
          1,
          1
        )
      ),
      ...[
        ["RATE", 70, -34],
        ["DEPTH", 100, 6],
        ["TONE", 130, 28]
      ].map(([t, x]) => k.dial(x, 55, 12, { n: 11, len: 1.8, w: 0.8, c: w }) + T(x, 74.4, t, 3.4, w)),
      T(134, 37, "CHECK", 2.6, w),
      R(50.4, 82, 99.2, 21, 0, b),
      L(50.4, 82, 149.6, 82, w, 0.7),
      L(50.4, 103, 149.6, 103, w, 0.7),
      T(55, 87.6, "OUT 1 / OUT 2", 2.4, w, { al: "s" }),
      T(145, 87.6, "IN", 2.4, w, { al: "e" }),
      W("exo-2-800i", 100, 96.4, "STEREO CHORUS", 6.8, w, { W: 84, st: ["#14365a", 1.2] }),
      W("exo-2-800i", 100, 96.4, "STEREO CHORUS", 6.8, w, { W: 84 }),
      T(100, 101.4, "SCH-1", 3, w)
    );
    k.slide(66, 33, 9, 3.6, 1);
    [
      [70, -34],
      [100, 6],
      [130, 28]
    ].forEach(([x, a]) => k.knob(x, 55, 10.6, { a }));
    k.led(120, 36, 2.1);
    k.pad(51.4, 106, 97.2, 62, 4, "#1c1d1f", { ribs: 6 });
  },
  "ch-fx65": k => {
    const w = "#f2f2ee",
      b = "#2d6ac8",
      d = "#1a1b1d";
    k.case(56, 24, 88, 150, 5, b);
    k.skin("speck", { op: 0.4 });
    k.jack("l", 68);
    k.jack("r", 68);
    k.p(
      R(56.4, 28, 87.2, 4, 0, w),
      ...[
        ["SPEED", 74],
        ["DELAY TIME", 100],
        ["DEPTH", 126]
      ].map(([t, x]) => k.dial(x, 47.4, 10.6, { n: 11, len: 1.4, w: 0.7, c: w }) + T(x, 64.4, t, 2.9, w, { w: 25 })),
      R(56.4, 67.4, 87.2, 25, 0, w),
      R(58, 69, 84, 14.6, 0, b),
      W("krona-one-400", 61, 75.4, "STEREO", 4.8, w, { al: "s", W: 42, st: [w, 0.5] }),
      W("krona-one-400", 61, 82, "CHORUS", 4.8, w, { al: "s", W: 42, st: [w, 0.5] }),
      W("krona-one-400", 141, 90.4, "FX65", 5, b, { al: "e", st: [b, 0.6] }),
      // the band the maker's name ran along, left empty
      R(56.4, 104, 87.2, 10.6, 0, w),
      T(60, 110.4, "OUT", 3, d, { al: "s" }),
      T(140, 110.4, "IN", 3, d, { al: "e" })
    );
    [
      [74, -34],
      [100, 6],
      [126, 28]
    ].forEach(([x, a]) => k.knob(x, 47.4, 9.4, { s: "m", a }));
    k.led(100, 98, 2.5);
    k.pad(61, 119, 78, 50, 3, "#23282a", { ribs: 9 });
  },
  "ch-scfgold": k => {
    const g = "#dcc07a",
      t = (x, y, s, h = 2.8, o) => T(x, y, s, h, g, o);
    k.case(52, 28, 96, 128, 4, "#1c1d1f");
    k.skin("speck");
    for (const x of [66, 88, 110, 134]) k.jack("t", x, { r: 4.6 });
    k.p(
      R(52.4, 122.6, 1.8, 33, 0, g),
      t(66, 35.6, "OUTPUT", 2.6),
      t(88, 35.6, "OUTPUT", 2.6),
      t(111, 35.6, "POWER", 2.6),
      t(135, 35.6, "INPUT", 2.6),
      S("M66 37.6V44H70M88 37.6V44H84.6M66 44V48.4H70", g, 0.5),
      t(77.4, 45, "MONO", 2),
      t(77.4, 49.4, "STEREO", 2),
      t(67, 90, "SPEED", 3),
      t(92, 90, "WIDTH", 3),
      t(135, 90, "INTENSITY", 3),
      t(113, 59.6, "CHORUS", 2.3),
      t(113, 81, "FLANGER", 2.3),
      t(113, 90, "MODE", 3),
      t(66.6, 101, "OVERLOAD", 2.4),
      t(97, 101, "INPUT GAIN", 2.4),
      t(57, 128.6, "STEREO", 3.6, { al: "s" }),
      t(57, 138.6, "CHORUS+", 7, { al: "s" }),
      t(57, 144.4, "PITCH MODULATOR &", 2.9, { al: "s" }),
      t(57, 149.2, "FLANGER", 2.9, { al: "s" }),
      t(134, 118, "BYPASS", 2.5),
      ...[67, 92, 135].flatMap((x, j) =>
        [0, 1, 2, 3, 4, 5, 6].map(i => {
          const z = ((-135 + i * 45) * Math.PI) / 180;
          return (j === 1 && i === 1) || (j === 2 && i === 5)
            ? ""
            : T(x + Math.sin(z) * 11.9, 70.9 - Math.cos(z) * 11.9, String(i), 2.3, g);
        })
      )
    );
    [
      [67, -46],
      [92, 8],
      [135, 30]
    ].forEach(([x, a]) => k.knob(x, 70, 8.6, { a, c: "#33363a", l: g }));
    k.toggle(113, 70, "u", 6.4, { r: 4 });
    k.led(113, 49, 2.3);
    k.led(79.4, 100.2, 1.8);
    k.knob(114, 100, 4.4, { s: "k", a: 20, lw: 1.1, c: "#33363a", l: g });
    k.foot(127, 132, 9.6);
  },

  "ph-p90block": k =>
    phase90(k, {
      c: "#ee7d2b",
      frame: 1,
      fy: 118,
      name: (k, d) => k.p(W("michroma-400", 100, 147.4, "phase 90", 7.8, d, { W: 58, st: [d, 0.9] }))
    }),
  "ph-p90": k =>
    phase90(k, {
      c: "#f4862a",
      frame: 1,
      led: 106,
      fy: 122,
      name: (k, d) => k.p(W("michroma-400", 100, 149, "phase 90", 7.8, d, { W: 58, st: [d, 0.9] }))
    }),
  "ph-p90sri": k =>
    phase90(k, {
      c: "#f4862a",
      led: 97,
      fy: 116,
      name: (k, d) => k.p(W("petit-formal-script-400", 100, 147.6, "phase 90", 11.4, d, { W: 56, st: [d, 0.3] }))
    }),
  "ph-p45": k =>
    phase90(k, {
      c: "#c2542d",
      name: (k, d) => k.p(W("petit-formal-script-400", 100, 145.6, "phase 45", 11.4, d, { W: 56, st: [d, 0.3] }))
    }),
  "ph-minip": k => {
    const w = "#e6e8ea",
      d = "#151618";
    k.case(20, 44, 160, 122, 4, "#1b1c1e");
    k.skin("speck", { op: 0.5 });
    // one above the other at the left end of the back
    k.jack("t", 29, { r: 5, io: "in" });
    k.jack("t", 43, { r: 5, io: "out" });
    k.p(
      R(25, 49, 150, 112, 1.6, k.metal()),
      R(28, 52, 98, 76, 0.8, d),
      R(28, 131, 98, 27, 0.8, d),
      R(129, 52, 43, 106, 0.8, d),
      // two pale wedges meeting under the switch
      D("M28 52L77 90L28 128Z", "#efeee6"),
      D("M126 52L77 90L126 128Z", "#efeee6"),
      S("M28 52L126 128M126 52L28 128", "#000", 0.6, 'opacity=".4"'),
      W("michroma-400", 77, 148, "MINI-PHASE", 7, w, { W: 80, st: [w, 0.35] }),
      T(150.5, 103, "SPEED", 3.8, w),
      F(138, 116, 25, 25, 1, w, 1.2),
      F(140.4, 118.4, 20.2, 20.2, 0.6, w, 0.5),
      k.dial(150.5, 78, 14.4, { n: 11, len: 2, w: 0.8, c: w })
    );
    k.knob(150.5, 78, 12.8, { s: "m", a: -30 });
    k.foot(77, 90, 11);
  },
  "ph-smallstone": k => {
    const w = "#f4f2ea",
      cols = ["#f6c11e", "#ee7a1c", "#dd3a1f"];
    k.case(56, 26, 88, 148, 4, "#18191b");
    k.skin("speck", { op: 0.4 });
    k.jack("l", 74);
    k.jack("r", 74);
    // bands that swell and melt round the letters
    const wave = i => {
      const y = 38 + i * 8.6,
        a = [3, -4, 5, -5, 6, -6, 5, -5, 4, -4, 5, -4, 3][i % 13],
        h = 4.6 + (i % 3) * 0.7;
      return D(
        `M59 ${n1(y)}C70 ${n1(y - a)} 78 ${n1(y + a * 1.4)} 88 ${n1(y)}S106 ${n1(y - a * 1.5)} 116 ${n1(y)}S132 ${n1(y + a)} 141 ${n1(y - 1)}V${n1(y + h - 1)}C132 ${n1(y + h + a * 0.6)} 126 ${n1(y + h - a * 1.6)} 116 ${n1(y + h)}S98 ${n1(y + h + a)} 88 ${n1(y + h)}S70 ${n1(y + h - a * 0.5)} 59 ${n1(y + h)}Z`,
        cols[i % 3]
      );
    };
    const nm = (t, y, q) =>
      [...t]
        .map(
          (c, i) =>
            W("chango-400", 69.4 + i * 15.3, y + [0, 2, -1, 2, 0][i] * q, c, 21, "#141416", {
              W: c === "M" || c === "N" ? 16.4 : 14,
              rot: [-6, 3, -2, 4, 6][i] * q,
              st: ["#141416", 3.4]
            }) +
            W("chango-400", 69.4 + i * 15.3, y + [0, 2, -1, 2, 0][i] * q, c, 21, "#f6c11e", {
              W: c === "M" || c === "N" ? 16.4 : 14,
              rot: [-6, 3, -2, 4, 6][i] * q
            })
        )
        .join("");
    k.p(
      `<g ${k.clip("ss", R(60, 30, 80, 124, 2, "#fff"))}>` + rep(14, wave) + `</g>`,
      nm("SMALL", 100, 1),
      nm("STONE", 126, -1),
      R(69, 65.4, 22, 6.6, 1.4, "#141416"),
      R(109, 71.4, 22, 6.6, 1.4, "#141416"),
      R(89, 33, 22, 6, 1.4, "#141416"),
      T(80, 70, "COLOR", 3.4, w),
      T(120, 76, "RATE", 3.4, w),
      T(100, 37.2, "STATUS", 2.8, w),
      T(100, 168.4, "PHASE SHIFTER", 3.8, w, { sp: 0.5 })
    );
    k.toggle(80, 54, "u", 9, { r: 5 });
    k.knob(120, 54, 12.4, { a: 24 });
    k.led(100, 46, 2.6);
    k.foot(100, 146, 10);
  },
  "ph-badstone": k => {
    const d = "#1b1c1d",
      o = "#e2582c";
    k.case(42, 26, 116, 148, 3, "#c8cacb");
    k.skin("brush", { op: 0.8 });
    k.jack("t", 58);
    k.jack("t", 142);
    k.p(
      ...[
        ["AMP", 58],
        ["AUTO", 82],
        ["AC", 100],
        ["MANUAL", 119],
        ["INPUT", 142]
      ].map(([t, x]) => T(x, 33.6, t, 2.9, d)),
      ...[
        ["RATE", 66],
        ["FEEDBACK", 100],
        ["MANUAL SHIFT", 134]
      ].map(([t, x]) => T(x, 68.4, t, 3.3, d, { w: 30 })),
      W("audiowide-400", 100, 90, "bad stone", 13.4, o, { W: 104, st: [o, 0.6] }),
      R(48, 91.4, 104, 70, 1.6, "#161718"),
      R(
        48,
        91.4,
        104,
        70,
        1.6,
        k.lg(
          "bs",
          [
            [0, "#fff", 0.2],
            [0.4, "#fff", 0]
          ],
          0,
          0,
          1,
          1
        )
      ),
      W("michroma-400", 100, 106, "PHASE SHIFTER", 6, "#dfe2e4", { W: 84 })
    );
    k.slide(76, 36, 12, 4.4, 0);
    [
      [66, -34],
      [100, 6],
      [134, 28]
    ].forEach(([x, a]) => k.knob(x, 52, 11.4, { a }));
    k.foot(100, 136, 11);
    for (const [x, y] of [
      [47, 168],
      [153, 168]
    ])
      k.screw(x, y, 2, x);
  },
  "ph-mutron": k => {
    const w = "#f4f2ea";
    k.case(54, 22, 92, 152, 3, "#c6c9cb");
    k.skin("brush", { op: 0.8 });
    k.jack("l", 64);
    k.jack("r", 64);
    [
      ["#e8482c", "RATE", -34],
      ["#cf222b", "DEPTH", 10],
      ["#6a37a6", "FEEDBACK", 28]
    ].forEach(([c, t, a], i) => {
      const y = 28 + i * 34;
      k.p(
        R(59, y, 82, 31, 6, "#111", 'stroke="#111" stroke-width="1.6"'),
        R(60.4, y + 1.4, 79.2, 28.2, 5, c),
        R(
          60.4,
          y + 1.4,
          79.2,
          28.2,
          5,
          k.lg(
            "mp",
            [
              [0, "#fff", 0.3],
              [0.5, "#fff", 0],
              [1, "#000", 0.16]
            ],
            0,
            0,
            1,
            1
          )
        ),
        k.dial(79, y + 15.5, 12.4, { n: 11, len: 1.5, w: 0.7, c: w }),
        W("syncopate-700", 97, y + 17.6, t, 4.6, w, { al: "s", w: 38 })
      );
      k.knob(79, y + 15.5, 11, { s: "d", a });
    });
    k.led(132, 70, 2.5);
    k.p(
      L(56, 131.6, 144, 131.6, "#000", 1, 'opacity=".5"'),
      L(56, 132.7, 144, 132.7, "#fff", 0.8, 'opacity=".6"'),
      W("syncopate-700", 62, 143.4, "PHASOR", 6.8, "#1b1c1d", { al: "s", W: 52 }),
      W("alfa-slab-one-400", 130, 144.4, "II", 9.6, "#5f2fa0", { W: 13 })
    );
    k.foot(100, 158, 9.6);
  },
  "ph-pt909": k => {
    const w = "#eef2f6";
    twoPart(k, { c: "#2f69b8", ink: w });
    k.p(
      ...[
        [77, 44, 11.4],
        [123, 44, 11.4],
        [100, 60, 9.4]
      ].map(([x, y, r]) =>
        rep(11, i => {
          const a = ((-140 + i * 28) * Math.PI) / 180;
          return C(n1(x + Math.sin(a) * (r + 2.8)), n1(y - Math.cos(a) * (r + 2.8)), 0.7, w);
        })
      ),
      T(75, 66.6, "SPEED", 3, w),
      T(125, 66.6, "WIDTH", 3, w),
      T(100, 46, "FEEDBACK", 2.6, w, { w: 17 }),
      W("bigshot-one-400", 100, 101, "PHASE TONE", 11, w, { W: 66 }),
      T(133, 110.4, "PT-909", 4, w, { al: "e", f: "l", skew: 12 }),
      T(65.4, 134, "OUTPUT", 2.6, w, { rot: -90 }),
      T(134.6, 134, "INPUT", 2.6, w, { rot: 90 })
    );
    k.knob(77, 44, 11.4, { a: -34 });
    k.knob(123, 44, 11.4, { a: 24 });
    k.knob(100, 60, 9.4, { a: 0 });
    k.led(100, 31, 2.5);
    k.foot(100, 136, 11);
  },
  "ph-ph1": k =>
    compact(k, {
      c: "#4fc352",
      ink: "#10230f",
      knobs: [
        ["RATE", 0, -30],
        ["DEPTH", 0, 24]
      ],
      ky: 44,
      r: 11.6,
      name: "Phaser",
      nh: 7.6,
      nx: 119,
      f: "aldrich-400",
      nw: 54,
      sub: "PH-1",
      sx: 140,
      sal: "e",
      sh: 3.6
    }),
  "ph-ph3": k =>
    compact(k, {
      c: "#45b84a",
      ink: "#0f220f",
      panel: "#17181a",
      ph: 41,
      pink: INK,
      ky: 44,
      led: 0,
      knobs: [
        ["RATE", 0, -34],
        ["DEPTH", 0, 6],
        ["RES", 0, 24],
        ["STAGE", 0, -60]
      ],
      name: "Phase Shifter",
      nh: 6.4,
      nx: 125,
      nw: 60,
      f: "aldrich-400",
      sub: "PH-3",
      sx: 140,
      sal: "e",
      sh: 3.2,
      face: (k, w) => {
        k.p(
          T(100, 66.4, "SET TEMPO : PRESS & HOLD", 2.3, INK),
          T(97, 60.6, "CHECK", 2, INK, { al: "e" }),
          T(140, 86.8, "EXP/CTL", 2.2, w, { al: "e" })
        );
        k.led(100, 60, 1.9);
      }
    }),
  "ph-ph7": k => {
    const d = "#1c1d20",
      v = "#5a48b6";
    k.case(52, 24, 96, 150, 6, "#8e9297");
    k.skin("brush", { op: 0.7 });
    k.jack("l", 80);
    k.jack("r", 80);
    k.p(
      ...[
        ["SPEED", 66],
        ["DEPTH", 88.6],
        ["FEEDBACK", 111.4],
        ["LEVEL", 134]
      ].map(([t, x]) => k.dial(x, 44, 10, { n: 11, len: 1.4, w: 0.7, c: d }) + T(x, 60.4, t, 2.8, d, { w: 20 })),
      T(70, 79.4, "MODE", 2.8, d),
      L(52, 86, 148, 86, "#000", 1.2, 'opacity=".5"'),
      L(52, 87.2, 148, 87.2, "#fff", 0.8, 'opacity=".5"'),
      R(62, 92, 26, 14, 1.4, "#b3a6ee"),
      W("orbitron-700", 75, 102, "PH7", 6.4, v, { W: 20 }),
      W("orbitron-700", 95, 102, "PHASER", 6.4, d, { al: "s", W: 38 })
    );
    [66, 88.6, 111.4, 134].forEach((x, i) => k.knob(x, 44, 8.8, { s: "s", a: [-34, 6, 24, -10][i] }));
    k.slide(63, 68.6, 14, 5, 0.5);
    k.led(112, 73, 2.5);
    k.pad(60, 112, 80, 55, 6, "#a9adb2");
    k.hp(
      R(66, 118, 68, 43, 4, "#8b8f94", 'stroke="#000" stroke-opacity=".35" stroke-width=".8"'),
      R(66, 118, 68, 43, 4, k.fill("brush")),
      S("M67 160V122Q67 119 70 119H132", "#000", 1, 'opacity=".25"'),
      S("M68 160.6H130Q133.4 160.6 133.4 157V120", "#fff", 1, 'opacity=".5"')
    );
  }
};
