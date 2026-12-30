/* Pedal Pull: choruses and phasers, each drawn from photos of the real one, seen from above. Makers' names, logos, people
   and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, W } from "./draw-kit.js";

const INK = "#f2f2ee",
  OR = "#e8662a";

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
  if (o.led) k.led(100, 92, 2.4);
  k.foot(100, o.fy || 110, 10);
  o.name(k, d);
}

export const WAVES = {
  "ch-ce1": k => {
    const c = "#6d6a5c",
      d = "#1b1c1d",
      T1 = (x, y, t, h = 2.5, col = d) => T(x, y, t, h, col, { f: "r" });
    k.case(18, 40, 164, 122, 13, c, { floor: [100, 86, 167] });
    k.skin("speck");
    k.jack("t", 34, { r: 4.6 });
    k.jack("t", 50, { r: 4.6 });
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
    k.jack("t", 44, { r: 5 });
    k.jack("t", 60, { r: 5 });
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
    k.jack("l", 70);
    k.jack("r", 70);
    k.jack("r", 90);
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
  }
};
