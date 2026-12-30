/* Pedal Pull: the fuzz pedals, each drawn from photos of the real one, seen from above: Big Muffs, Fuzz Faces and octave
   fuzzes. Makers' names, logos, people and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, W } from "./draw-kit.js";

const INK = "#f4f1e6",
  RED = "#d8261c",
  n1 = v => +v.toFixed(1);

/* ---------- Big Muffs ---------- */
// the melting pi, h high, standing on y
const pi = (x, y, h, c, m = "") =>
  at(
    x,
    y,
    D(
      "M-19-20C-19-31-11-35-1-34H17C22-34 21.6-25.6 16-25.6H11.4V-9C11.4-5 14-3.4 18.6-5.4C19.4 2.6 3.4 5 2.6-6.6V-25.6H-2.8C-2.6-14-2.4-8-4-3.4C-6.4 3-18 3-18-4.4C-18-9.4-12.4-10.4-10.6-6.6C-9-11-9-18-9.2-25.6C-14-25.8-16.4-24-19-20Z",
      c,
      m
    ),
    0,
    h / 35
  );
const steel = (k, x, y, w, h, r = 3) => {
  k.case(x, y, w, h, r, "#c9cbc8");
  k.skin("brush", { op: 0.75 });
};
// the late-1970s face: fat shadowed name on a red-lined steel band, a pi in the drop below it, black panel
function redBlack(k, o) {
  const [x, y, w, h] = o.box || [38, 24, 124, 150],
    cx = x + w / 2,
    r = o.red || RED,
    s = w / 124,
    Y = v => y + (v - 24) * (h / 150),
    m = 7 * s,
    a = x + m,
    b = x + w - m,
    d = 16.5 * s;
  steel(k, x, y, w, h, o.r || 3);
  k.jack("t", x + w * 0.24);
  k.jack("t", x + w * 0.76);
  const dark = "#1c1c1d",
    ky = o.ky || Y(52);
  k.p(
    F(a, Y(30), w - 2 * m, Y(73.4) - Y(30), 4, dark, 0.9),
    ...(o.top || ["AMPLIFIER", "TONE-BYPASS", "INPUT"]).map((t, i) =>
      T(cx + (i - 1) * 41 * s, Y(36.4), t, 2.5 * s, dark)
    ),
    ...(o.labels || ["VOLUME", "TONE", "SUSTAIN"]).map((t, i) => T(cx + (i - 1) * 37 * s, Y(70.6), t, 2.9 * s, dark)),
    // the band, with its drop
    S(`M${a} ${Y(77)}H${b}`, r, 1.6),
    S(
      `M${a} ${Y(103)}H${cx - d - 5}Q${cx - d} ${Y(103)} ${cx - d + 0.6} ${Y(108)}C${cx - d + 3} ${Y(124.6)} ${cx + d - 3} ${Y(124.6)} ${cx + d - 0.6} ${Y(108)}Q${cx + d} ${Y(103)} ${cx + d + 5} ${Y(103)}H${b}`,
      r,
      1.8
    ),
    D(
      `M${a} ${Y(105.4)}H${cx - d - 5}Q${cx - d - 2.4} ${Y(105.4)} ${cx - d - 1.8} ${Y(109)}C${cx - d + 1} ${Y(127.6)} ${cx + d - 1} ${Y(127.6)} ${cx + d + 1.8} ${Y(109)}Q${cx + d + 2.4} ${Y(105.4)} ${cx + d + 5} ${Y(105.4)}H${b}V${Y(154)}Q${b} ${Y(159)} ${b - 5} ${Y(159)}H${a + 5}Q${a} ${Y(159)} ${a} ${Y(154)}Z`,
      "#161617"
    ),
    W("bowlby-one-400", cx, Y(98.2), "BIG MUFF", 15.4 * s, "#e9e9e4", {
      W: 104 * s,
      st: [r, 2.6 * s],
      sh: [1.5 * s, 1.7 * s, r]
    }),
    pi(cx, Y(118.4), 15.5 * s, r)
  );
  for (const [i, t] of [-38, 4, 30].entries()) k.knob(cx + (i - 1) * 37 * s, ky, 10.6 * s, { s: "k", a: t });
  o.more?.(k, { cx, Y, s, a, b, r });
  k.foot(cx + (o.fx || 0), Y(141), 10.4 * Math.sqrt(s));
  if (o.screws !== 0)
    for (const q of [a - 3.4 * s, b + 3.4 * s]) for (const z of [Y(77), Y(132)]) k.screw(q, z, 2 * s, q + z);
}

/* ---------- Fuzz Faces ---------- */
/* the round one, from the photos: a tall black tread with straight ribs for a nose, a curved strip under the switch for a
   mouth, knobs at ten and two o'clock, and a raised block at the back for the plugs.
   o: c paint, ink, skin, knob, band its strip, r how far across */
function face(k, o) {
  const r = o.r || 72,
    cy = o.cy || 102,
    s = r / 72,
    ink = o.ink || "#16130f",
    X = v => 100 + (v - 100) * s,
    Y = v => cy + (v - 102) * s,
    d = `M${100 - r} ${cy}A${r} ${r} 0 1 1 ${100 + r} ${cy}A${r} ${r} 0 1 1 ${100 - r} ${cy}Z`;
  k.shape(d, o.c, [100 - r, cy - r, 2 * r, 2 * r], {
    floor: [100, Math.round(r * 0.79), cy + r + 5],
    hi: `M${X(33)} ${Y(118)}A${70 * s} ${70 * s} 0 0 1 ${X(142)} ${Y(46)}`
  });
  if (o.skin !== 0) k.skin(o.skin || "hammer", { s: s * 0.8, op: o.op || 0.8 });
  // the plugs stand in a raised block across the back
  k.jack("t", X(82), { r: 6 * s, in: 1.5 });
  k.jack("t", X(118), { r: 6 * s, in: 1.5 });
  k.p(
    R(X(70), Y(35.4), 60 * s, 13 * s, 3 * s, "#000", 'opacity=".3"'),
    R(X(70), Y(33.6), 60 * s, 13 * s, 3 * s, o.c),
    o.skin === 0 ? "" : R(X(70), Y(33.6), 60 * s, 13 * s, 3 * s, k.fill(o.skin || "hammer"), 'opacity=".7"'),
    S(`M${X(71)} ${Y(45)}V${Y(37)}Q${X(71)} ${Y(34.4)} ${X(74)} ${Y(34.4)}H${X(127)}`, "#fff", 1, 'opacity=".5"'),
    T(X(82), Y(43), o.io?.[0] || "IN", 3.8 * s, ink, { f: "b" }),
    T(X(118), Y(43), o.io?.[1] || "OUT", 3.8 * s, ink, { f: "b" })
  );
  const nm = o.name || "FUZZ FACE",
    ch = [...nm];
  k.p(
    // each letter leans its own way, as drawn by hand round the brow
    ch
      .map((q, i) => {
        if (q === " ") return "";
        const t = (i - (ch.length - 1) / 2) * 8.7,
          z = (t * Math.PI) / 180;
        return W(
          "boogaloo-400",
          X(100 + Math.sin(z) * 43),
          Y((o.mini ? 106 : 108.6) - Math.cos(z) * 43 + (i % 2 ? 0.8 : -0.4)),
          q,
          10.4 * s,
          ink,
          {
            rot: +(t + (i % 2 ? 4 : -3)).toFixed(1),
            st: [ink, 0.4]
          }
        );
      })
      .join(""),
    T(X(51), Y(o.mini ? 100.5 : 95.6), o.l?.[0] || "VOLUME", 4 * s, ink, { f: "b", rot: -20, w: 25 * s }),
    T(X(149), Y(o.mini ? 100.5 : 95.6), o.l?.[1] || "FUZZ", 4 * s, ink, { f: "b", rot: 20, w: 25 * s })
  );
  // the tread: its ribs run down it, or across it on the later ones; on the small ones it reaches the rim and has no strip
  const td = o.mini
      ? `M${X(100)} ${Y(83)}C${X(108)} ${Y(83)} ${X(113)} ${Y(88)} ${X(116)} ${Y(94)}L${X(141)} ${Y(148)}C${X(144)} ${Y(155)} ${X(141)} ${Y(161)} ${X(134)} ${Y(163.6)}C${X(114)} ${Y(172)} ${X(86)} ${Y(172)} ${X(66)} ${Y(163.6)}C${X(59)} ${Y(161)} ${X(56)} ${Y(155)} ${X(59)} ${Y(148)}L${X(84)} ${Y(94)}C${X(87)} ${Y(88)} ${X(92)} ${Y(83)} ${X(100)} ${Y(83)}Z`
      : `M${X(100)} ${Y(81)}C${X(107)} ${Y(81)} ${X(111)} ${Y(86)} ${X(113.6)} ${Y(91)}L${X(140)} ${Y(143)}C${X(143)} ${Y(149)} ${X(140)} ${Y(155)} ${X(133.6)} ${Y(156)}L${X(128)} ${Y(160)}H${X(72)}L${X(66.4)} ${Y(156)}C${X(60)} ${Y(155)} ${X(57)} ${Y(149)} ${X(60)} ${Y(143)}L${X(86.4)} ${Y(91)}C${X(89)} ${Y(86)} ${X(93)} ${Y(81)} ${X(100)} ${Y(81)}Z`,
    cl = k.clip("td", `<path d="${td}"/>`);
  k.h(
    k.dim
      ? D(td, k.g("", 0.3))
      : D(td, "#000", 'opacity=".4" transform="translate(1.4 2.4)"') +
          D(td, "#141414") +
          `<g ${cl}>` +
          (o.across
            ? rep(
                17,
                i =>
                  L(X(54), Y(86 + i * 5), X(146), Y(86 + i * 5), "#000", n1(2 * s)) +
                  L(X(54), Y(87.7 + i * 5), X(146), Y(87.7 + i * 5), "#fff", n1(0.8 * s), 'opacity=".26"')
              )
            : rep(
                19,
                i =>
                  L(X(55 + i * 5), Y(80), X(55 + i * 5), Y(174), "#000", n1(2 * s)) +
                  L(X(56.6 + i * 5), Y(80), X(56.6 + i * 5), Y(174), "#fff", n1(0.8 * s), 'opacity=".24"')
              )) +
          (o.mini
            ? ""
            : D(
                `M${X(56)} ${Y(133)}Q${X(100)} ${Y(149)} ${X(144)} ${Y(133)}V${Y(142.6)}Q${X(100)} ${Y(159)} ${X(56)} ${Y(142.6)}Z`,
                o.band || "#efe4c0",
                'stroke="#000" stroke-opacity=".6" stroke-width=".7"'
              )) +
          `</g>` +
          S(
            `M${X(61.6)} ${Y(142)}L${X(87.6)} ${Y(91.4)}C${X(92)} ${Y(82.6)} ${X(98)} ${Y(82)} ${X(103)} ${Y(82.8)}`,
            "#fff",
            0.9,
            'opacity=".35"'
          )
  );
  const kn = o.knob || { s: "d" };
  k.knob(X(48.5), Y(75), (o.kr || 11.6) * s, { a: -42, ...kn });
  k.knob(X(151.5), Y(75), (o.kr || 11.6) * s, { a: 34, ...kn });
  k.foot(100, Y(119), 10.4 * s);
  if (o.led) k.led(X(o.led[0]), Y(o.led[1]), 2.2, o.led[2]);
}

// the later full-size ones: straight knobs, sockets the other way round, ribs across
const later = (k, c, ink, o = {}) => face(k, { c, ink, knob: { s: "k" }, across: 1, io: ["IN", "OUT"], ...o });
// the small ones of the 2010s
const small = (k, c, ink, o = {}) =>
  face(k, {
    r: 57,
    c,
    ink,
    mini: 1,
    across: 1,
    name: "FUZZFACE",
    io: ["OUT", "IN"],
    knob: { s: "f" },
    kr: 13.4,
    led: [100, 73.4],
    ...o
  });

export const FUZZES = {
  "bm-tri": k => {
    const d = "#201f1d";
    steel(k, 38, 24, 124, 150);
    k.jack("l", 44);
    k.jack("r", 44);
    k.p(
      T(48, 36.6, "AMPLIFIER", 3.3, d, { al: "s" }),
      T(152, 36.6, "INPUT", 3.3, d, { al: "e" }),
      T(61, 46.8, "OFF", 2.7, d),
      T(61, 65.4, "ON", 2.7, d),
      T(100, 74.4, "SUSTAIN", 3.7, d),
      T(68, 109, "VOLUME", 3.7, d),
      T(132, 109, "TONE", 3.7, d),
      // the hand-lettered name: capitals that each stand a little their own way
      ...[..."BIG MUFF"].map((q, i) =>
        q === " "
          ? ""
          : W(
              "caveat-brush-400",
              60.4 + i * 10.4 - (i > 3 ? 3 : 0),
              131 + [0, 0.7, -0.4, 0, 0.5, -0.5, 0.4, -0.3][i],
              q,
              14.6,
              d,
              { skew: 13, rot: [-2, 1, 2, 0, -1, 2, -2, 1][i], st: [d, 0.35] }
            )
      ),
      at(
        134,
        144,
        S(
          "M-9-7C-7-11-4-9.6 0-9.8S7-11 9-9.6M-4-9.4C-4-4-5-1-7.6.6M3.2-9.6C2.6-4.6 2.8-.6 6.6-.4",
          d,
          2,
          'stroke-linecap="round"'
        )
      )
    );
    k.slide(58.6, 49, 4.8, 11, 0.9);
    k.knob(100, 54, 12.4, { a: 6 });
    k.knob(68, 88, 12.4, { a: -36 });
    k.knob(132, 88, 12.4, { a: 28 });
    k.foot(100, 154, 10.6);
    for (const [x, y] of [
      [42.6, 28.6],
      [157.4, 28.6],
      [42.6, 169],
      [157.4, 169]
    ])
      k.screw(x, y, 2.1, x + y);
  },
  "bm-ram": k => {
    const d = "#1e1d1c",
      f = "federant-400";
    steel(k, 36, 30, 128, 138);
    k.jack("t", 62);
    k.jack("t", 138);
    k.p(
      W(f, 62, 42, "amplifier", 5, d),
      T(100, 41.6, "on   off", 3, d, { f: "s" }),
      W(f, 138, 42, "input", 5, d),
      W(f, 62, 80, "volume", 5.6, d),
      W(f, 100, 80, "tone", 5.6, d),
      W(f, 138, 80, "sustain", 5.6, d),
      W(f, 100, 108, "BIG MUFF", 15.4, RED, { W: 94, st: [RED, 0.7] }),
      pi(101, 127, 14.6, RED),
      // a small dark stamp in the corner
      R(142, 146, 13, 14, 0.8, d, 'opacity=".85"'),
      S("M145 157C144 152 147 148.6 150 150.4S152 156 149 156S146.6 152.6 149 153", "#c9cbc8", 1)
    );
    k.knob(62, 60, 11.6, { s: "m", a: -34 });
    k.knob(100, 60, 11.6, { s: "m", a: 4 });
    k.knob(138, 60, 11.6, { s: "m", a: 30 });
    k.foot(100, 147, 10.4);
    for (const [x, y] of [
      [41, 35],
      [159, 35],
      [41, 163],
      [159, 163]
    ])
      k.screw(x, y, 2.1, x + y);
  },
  "bm-opamp": k => redBlack(k, {}),
  "sov-cw": k => {
    const b = "#22386f",
      p = "#dcdccb";
    k.case(40, 24, 120, 150, 2, p);
    k.skin("speck", { op: 0.4 });
    k.jack("t", 66);
    k.jack("t", 134);
    // the painted side plates show as two blue edges
    k.p(
      R(40, 24, 4.4, 150, 1.6, "#27508f"),
      R(155.6, 24, 4.4, 150, 1.6, "#1d3c72"),
      L(45, 25, 45, 173, "#000", 0.8, 'opacity=".4"'),
      L(155, 25, 155, 173, "#000", 0.8, 'opacity=".4"')
    );
    const cl = k.clip("pn", R(50, 107.6, 100, 48, 0, "#fff")),
      nm = c => W("rye-400", 100, 114.6, "BIG MUFF-II", 14.6, c, { W: 100 });
    k.p(
      T(100, 35.4, "DISTORTION", 4, "#1f2126", { f: "m", w: 40 }),
      T(68, 91.4, "VOLUME", 3.8, "#1f2126", { f: "m" }),
      T(132, 91.4, "TONE", 3.8, "#1f2126", { f: "m" }),
      nm(b),
      D("M50 107.6H150V151Q150 156 145 156H55Q50 156 50 151Z", b),
      `<g ${cl}>${nm(p)}</g>`
    );
    k.knob(100, 50, 11.6, { a: 0 });
    k.knob(68, 74, 11.6, { a: -34 });
    k.knob(132, 74, 11.6, { a: 30 });
    k.led(100, 77, 2.3);
    k.foot(100, 137, 11, { big: 1 });
  },
  "supa-tb": k => {
    const pk = "#ec3f97",
      pu = "#5a2f92";
    k.shape(
      "M66 20H134Q139 20 139.6 25L143 142L137 172Q136 177 131 177H69Q64 177 63 172L57 142L60.4 25Q61 20 66 20Z",
      "#c6c7c9",
      [57, 20, 86, 157],
      {
        hi: "M58.8 140L62 26Q62.4 21.6 67 21.6H132"
      }
    );
    k.skin("flake", { op: 0.5 });
    k.jack("t", 80);
    k.jack("t", 120);
    k.p(
      T(80, 27.4, "INSTRUMENT", 2.2, pu),
      T(120, 27.4, "AMPLIFIER", 2.2, pu),
      // where the maker's word swelled across the top: a plain bulging plate
      D("M66 32Q100 27 134 32Q138 38 134 45Q100 51 66 45Q62 38 66 32Z", "#e6e2ea", `stroke="${pu}" stroke-width="1.6"`)
    );
    const tie = (x, y, w, t) =>
      D(
        `M${x - w} ${y - 3.6}Q${x} ${y - 1.6} ${x + w} ${y - 3.6}V${y + 3.6}Q${x} ${y + 1.6} ${x - w} ${y + 3.6}Z`,
        pu
      ) + T(x, y + 1.1, t, 2.4, "#ffb3d8", { f: "b" });
    k.p(
      tie(79, 76.4, 12.6, "SUSTAIN"),
      tie(121, 76.4, 12.6, "VOLUME"),
      tie(86, 101, 11, "TONE"),
      W("archivo-black-400", 63.6, 115, "SUPA", 8.6, pu, { al: "s", W: 33 }),
      // the name swells and climbs up the right side
      W("bowlby-one-400", 61.4, 137.4, "TONE", 17.4, pk, { al: "s", W: 38 }),
      ...[
        ["B", 106, 137.4, 0, 17.4],
        ["E", 118.2, 135.6, -16, 16.4],
        ["N", 129.4, 129, -46, 15.6],
        ["D", 135.8, 117.6, -76, 15],
        ["E", 137.6, 104.6, -87, 14.4],
        ["R", 137.8, 92, -90, 13.8]
      ].map(([q, x, y, a, h]) => W("bowlby-one-400", x, y, q, h, pk, { rot: a, W: 11.2 })),
      // the toe folds down
      L(57.4, 142.6, 142.6, 142.6, "#000", 1, 'opacity=".4"'),
      L(57.6, 143.8, 142.4, 143.8, "#fff", 1, 'opacity=".6"'),
      D("M57 142.6H143L137 172Q136 177 131 177H69Q64 177 63 172Z", "#000", 'opacity=".07"')
    );
    k.knob(79, 62, 9.6, { s: "m", a: -30 });
    k.knob(121, 62, 9.6, { s: "m", a: 22 });
    k.knob(86, 88, 9, { s: "m", a: 2 });
    k.foot(100, 158, 9.8);
  },

  "ff-arb": k => face(k, { c: "#c5281f", skin: 0, ink: "#17110e" }),
  "ff-dallas": k => face(k, { c: "#2f7fc0", ink: INK, knob: { s: "f" }, op: 1 }),
  tonebender: k => {
    const d = "#1d1a15";
    k.shape(
      "M70 20H130Q138 20 138 28V92L129 170Q128 177 121 177H79Q72 177 71 170L62 92V28Q62 20 70 20Z",
      "#a39a80",
      [62, 20, 76, 157],
      {
        hi: "M63.6 92V28.4Q63.6 21.6 70.4 21.6H129"
      }
    );
    k.jack("t", 82);
    k.jack("t", 118);
    k.skin("hammer", { op: 0.8, s: 0.55 });
    k.p(
      T(82, 27.6, "OUTPUT", 2.3, d),
      T(118, 27.6, "INPUT", 2.3, d),
      W("short-stack-400", 70, 42, "Tone", 8, d, { al: "s" }),
      W("short-stack-400", 83, 52, "Bender", 8, d, { al: "s" }),
      T(82, 91, "LEVEL", 3.4, d),
      T(118, 91, "ATTACK", 3.4, d),
      // the fold: the front half slopes away to the toe
      L(62, 97, 138, 97, "#000", 1.2, 'opacity=".45"'),
      L(62, 98.4, 138, 98.4, "#fff", 1, 'opacity=".45"'),
      D("M62 97.4H138L129 170Q128 177 121 177H79Q72 177 71 170Z", "#000", 'opacity=".1"')
    );
    k.knob(82, 72, 11, { s: "c", a: -52 });
    k.knob(118, 72, 11, { s: "c", a: -20 });
    k.foot(100, 139, 9.8);
  },

  // the first few, made by hand: a bare painted wedge with nothing written on it
  "oct-octavia": k => {
    k.case(60, 50, 80, 112, 3, "#d9d4c6", { floor: [100, 45, 167] });
    k.stub("t", 80, 17, 13, { c: "#b9bcc0" });
    k.stub("t", 120, 17, 13, { c: "#b9bcc0" });
    const bare = "#8f8c86";
    k.p(
      // brush strokes in the paint
      ...[62, 69, 78, 88, 97, 108, 117, 127, 134].map((x, i) =>
        S(
          `M${x} ${52 + (i % 3)}q${(i % 2 ? 1 : -1) * 1.6} 54 ${i % 3} 107`,
          i % 2 ? "#fff" : "#8a8472",
          1.6 + (i % 3) * 1.1,
          'opacity=".22" stroke-linecap="round"'
        )
      ),
      R(
        60,
        50,
        80,
        112,
        3,
        k.lg("sl", [
          [0, "#fff", 0.42],
          [0.16, "#fff", 0.1],
          [0.3, "#000", 0],
          [1, "#000", 0.26]
        ])
      ),
      // old tape by the knobs
      at(
        80,
        58,
        R(-10, -4, 20, 8, 0.6, "#e9e1bd", 'stroke="#a79f7c" stroke-width=".4" opacity=".95"') +
          rep(5, i => L(-8 + i * 4, -4, -8 + i * 4, 4, "#fff", 0.4, 'opacity=".5"')),
        -7
      ),
      at(121, 57.6, R(-9, -3.6, 18, 7.2, 0.6, "#e9e1bd", 'stroke="#a79f7c" stroke-width=".4" opacity=".95"'), 5),
      // chips down to the metal
      D(
        "M60 74l3.4 2 1 5-2.4 4.4-2 .6zM140 96l-3.6 1.4-.6 6 2.6 5.6 1.6.6zM60 132l2.6 3-.4 8-2.2 2zM74 162l3-3.4 9-.6 4 4zM122 162l5-3 7 .8 3 2.2zM88 50l2 2.4 7 .2 3-2.6z",
        bare,
        'stroke="#5e5b54" stroke-width=".4"'
      ),
      D(
        "M79 118l3-1.6 2.6 1.8-1.4 2.8-3.4-.4zM116 132l3.6-.6 1 2.4-3 1.4zM104 148l2.4-1 2 1.8-2.6 1.6zM126 84l2-1.6 1.8 1.4-1 2.2z",
        bare,
        'stroke="#5e5b54" stroke-width=".4"'
      ),
      S(
        "M70 104l16 9M72 108l9 5M108 142l22-12M112 146l9-5M92 94l-9 14",
        "#6d685c",
        0.6,
        'opacity=".6" stroke-linecap="round"'
      ),
      O(100, 82, 19, 17, "#7d7768", 'opacity=".16"')
    );
    k.foot(100, 80, 11.4);
    k.screw(66, 110, 2.8, 20);
    k.screw(134, 110, 2.8, 70);
  },
  "oct-tycobrahe": k => {
    const c = "#4f86c9",
      w = "#eef0ea";
    k.shape(
      "M63 26H137Q141 26 141 30V74L143 78V166Q143 170 139 170H61Q57 170 57 166V78L59 74V30Q59 26 63 26Z",
      c,
      [57, 26, 86, 144],
      { hi: "M60.6 74V30.6Q60.6 27.6 63.6 27.6H136" }
    );
    k.skin("hammer", { s: 0.45, op: 0.7 });
    k.jack("t", 80);
    k.jack("t", 120);
    k.p(
      T(78, 68.6, "VOLUME", 3.4, w),
      T(122, 68.6, "BOOST", 3.4, w),
      L(58, 76, 142, 76, "#000", 1.2, 'opacity=".4"'),
      L(58, 77.4, 142, 77.4, "#fff", 0.9, 'opacity=".45"'),
      // the name, whose O winds in on itself
      S(
        "M78.6 103.4C76 99 69.6 100.4 69.4 105.4C69.2 110.6 76.6 111.8 79.8 107C83.6 101 79.4 92.6 71.6 93C62 93.6 58.8 103.6 61.4 111.4C64.4 120.4 77.4 121.6 83.4 113.4C87.6 107.4 87.4 98.4 82.6 92C81 89.8 78.6 88.2 76 87.6",
        w,
        1.7,
        'stroke-linecap="round"'
      ),
      W("sacramento-400", 87, 117, "ctavia", 21, w, { al: "s", W: 51, st: [w, 0.8] }),
      // the scroll-edged plate, left blank
      D(
        "M78 156.4Q82 151.6 88 153.4Q94 150 100 152.4Q106 150 112 153.4Q118 151.6 122 156.4Q126 159.6 122 162.8Q118 167 112 165.4Q106 168.6 100 166.2Q94 168.6 88 165.4Q82 167 78 162.8Q74 159.6 78 156.4Z",
        "none",
        `stroke="${w}" stroke-width="1.1"`
      ),
      D(
        "M82 158Q90 155 100 156Q110 155 118 158Q120.6 159.8 118 161.6Q110 164 100 163Q90 164 82 161.6Q79.4 159.8 82 158Z",
        w,
        'opacity=".9"'
      )
    );
    k.knob(78, 47, 13.4, { s: "f", a: 24 });
    k.knob(122, 47, 13.4, { s: "f", a: 14 });
    k.foot(100, 138, 9.8);
  },
  "oct-superfuzz": k => {
    k.case(62, 28, 76, 146, 5, "#c62a22");
    k.skin("speck", { op: 0.4 });
    k.stub("t", 82, 17, 12);
    k.stub("t", 118, 17, 12);
    k.jack("l", 48);
    k.jack("l", 68);
    k.p(
      R(64, 28.4, 72, 3.4, 1, "#c9ccd0"),
      L(64, 32.4, 136, 32.4, "#000", 0.8, 'opacity=".5"'),
      T(82, 40, "BALANCE", 2.8, INK),
      T(118, 40, "EXPANDER", 2.8, INK)
    );
    // the big rubber foot plate that carries the name
    k.pad(68, 62, 64, 100, 5, "#2b74c4");
    k.hp(
      rep(
        3,
        i =>
          L(72, 67 + i * 3, 128, 67 + i * 3, "#0f3a73", 1, 'opacity=".7"') +
          L(72, 151 + i * 3, 128, 151 + i * 3, "#0f3a73", 1, 'opacity=".7"')
      ),
      W("archivo-black-400", 100, 107, "SUPER", 20, "#101318", { W: 56 }),
      W("archivo-black-400", 100, 134, "-FUZZ", 20, "#101318", { W: 56 })
    );
  },
  "oct-foxx": k => {
    k.case(24, 48, 152, 98, 11, "#2150b8", { floor: [100, 81, 158] });
    k.stub("b", 58, 20, 15, { cap: 1 });
    k.stub("b", 96, 20, 15, { cap: 1 });
    k.stub("b", 148, 20, 15, { cap: 1 });
    k.u(
      at(
        122,
        150,
        k.dim
          ? R(-3, 0, 6, 12, 1, k.g(""))
          : R(-4.6, 0, 9.2, 4.6, 0.8, "#a9adb2", 'stroke="#33353a" stroke-width=".5"') +
              D("M-1.4 4L-2 14A2 2 0 0 0 2 14L1.4 4Z", "#d9dcdf", 'stroke="#3b3d41" stroke-width=".5"')
      )
    );
    k.skin("velvet");
    // the flocking stands up at the edge, so the outline is soft
    k.p(
      F(24.6, 48.6, 150.8, 96.8, 11, "#6f95e6", 1.6, 'opacity=".5" stroke-dasharray=".5 .7"'),
      O(66, 70, 44, 20, "#fff", 'opacity=".07"')
    );
    k.foot(50, 80, 10.6);
    k.p(
      R(77.4, 73.6, 78, 44, 3, "#000", 'opacity=".3"'),
      R(76, 71.6, 78, 44, 3, "#d3d8de"),
      R(78, 73.6, 74, 40, 2, "#1d74b4"),
      R(
        78,
        73.6,
        74,
        40,
        2,
        k.lg(
          "fx",
          [
            [0, "#fff", 0.4],
            [0.4, "#fff", 0],
            [1, "#000", 0.2]
          ],
          0,
          0,
          1,
          1
        )
      ),
      T(85, 80, "INST.", 2.2, "#fff"),
      T(145, 80, "AMP.", 2.2, "#fff"),
      W("varela-round-400", 115, 97.4, "tone machine", 7.2, "#fff", { W: 66, st: ["#fff", 0.35] }),
      T(115, 107.6, "VOLUME   SUSTAIN   OCTAVE   FUZZ", 2, "#fff", { w: 66 })
    );
  },
  "ff-crest": k => later(k, "#6f7f8c", INK, { skin: "speck", op: 0.35 }),
  "ff-arb90": k => later(k, "#a7abae", "#fbfaf4", { knob: { s: "d" }, op: 1 }),
  jdf2: k => later(k, "#d8301f", INK, { op: 0.55, band: "#f1efe8" }),
  jhf1: k => later(k, "#35b6bd", "#12100e", { op: 1, band: "#f1efe8" }),
  jbf3b: k => later(k, "#17181a", "#d8ad4e", { skin: 0, band: "#e9e2cd" }),
  ejf1: k => later(k, "#b39a45", "#17130b", { op: 1, knob: { s: "r" }, kr: 9.8 }),
  ffm1: k => small(k, "#2465c0", INK),
  ffm2: k => small(k, "#db2a20", INK),
  ffm3: k => small(k, "#27bfc4", "#12100e", { op: 1 }),
  ffm4: k => small(k, "#17181a", "#d8ad4e", { skin: 0 }),
  ffm6: k => small(k, "#a81d25", INK, { knob: { s: "f", c: "#ece6d6", l: "#23201b" } }),
  m173: k => {
    const d = "#13201f";
    k.case(54, 26, 92, 148, 5, "#3fbfb8");
    k.skin("hammer", { s: 0.35, op: 0.9 });
    k.jack("t", 76);
    k.jack("t", 124);
    k.p(
      T(76, 36, "OUTPUT", 2.8, d),
      T(124, 36, "INPUT", 2.8, d),
      T(100, 36, "POWER", 2.5, d),
      T(76, 77.6, "VOLUME", 3.4, d),
      T(124, 77.6, "FUZZ", 3.4, d),
      T(100, 72.6, "BUFFER", 2.5, d),
      F(72, 90, 56, 24, 12, d, 1.6),
      W("krona-one-400", 100, 163.6, "CLASSIC 108 FUZZ", 5, d, { W: 80 })
    );
    k.knob(76, 57, 13, { s: "f", a: -30 });
    k.knob(124, 57, 13, { s: "f", a: 26 });
    k.led(100, 43, 2.5);
    k.pad(96.4, 60, 7.2, 7.2, 3.6, "#d5d8da");
    k.foot(100, 137, 10.6);
  },
  sunface: k => {
    const c = "#c8992f",
      r = "#a8231f";
    k.case(61, 28, 78, 144, 5, c);
    k.skin("flake", { op: 0.6 });
    k.jack("t", 80);
    k.jack("t", 120);
    // ragged woodcut flames, bursting through a border of blocks
    const rays = rep(16, i => {
      const a = i * 22.5,
        long = i % 2 ? 19 : 25,
        w = i % 2 ? 2.6 : 3.4;
      return `<g transform="rotate(${a})">${D(`M${-w} -10.6C${-w - 0.6} ${-long * 0.6} ${w * 0.4} ${-long * 0.7} ${i % 3 ? -1.4 : 1.6} ${-long}C${w} ${-long * 0.74} ${w + 1} ${-long * 0.55} ${w} -10.6Z`, r)}</g>`;
    });
    const blocks =
      rep(9, i => R(73.4 + i * 6, 72.4, 4.4, 3, 0.4, r) + R(73.4 + i * 6, 121.4, 4.4, 3, 0.4, r)) +
      rep(8, i => R(73.4, 76.4 + i * 5.7, 3, 4.3, 0.4, r) + R(124.8, 76.4 + i * 5.7, 3, 4.3, 0.4, r));
    k.p(
      T(66.4, 63, "V", 3.4, "#2a1d08", { f: "s" }),
      T(133.6, 63, "F", 3.4, "#2a1d08", { f: "s" }),
      blocks,
      C(100.6, 98.6, 22.6, c),
      at(100.6, 98.4, rays),
      C(100.6, 98.4, 10.6, "#efb93a", `stroke="${r}" stroke-width="1.8"`),
      C(100.6, 98.4, 7.6, "none", `stroke="${r}" stroke-width=".7"`),
      W("new-rocker-400", 100, 135.6, "SUN FACE", 7.6, r, { W: 52 })
    );
    k.knob(80, 45.6, 12.6, { s: "f", a: -30 });
    k.knob(120, 45.6, 12.6, { s: "f", a: 24 });
    k.foot(100, 152, 11, { wc: "#f2f0e8" });
  },
  fulltone69: k => {
    k.case(60, 28, 80, 144, 5, "#c2242a");
    k.skin("speck", { op: 0.4 });
    k.jack("t", 80);
    k.jack("t", 120);
    [
      ["VOLUME", -36],
      ["BIAS", 6],
      ["CONTOUR", 24],
      ["FUZZ", 44]
    ].forEach(([t, a], i) => {
      const x = 71 + i * 19.4;
      k.p(T(x, 59.8, t, 2.4, INK, { w: 17 }));
      k.knob(x, 46.6, 8, { a });
    });
    k.p(
      ...[
        ["'", 78, 88, -6, 24],
        ["6", 93, 104, -8, 31],
        ["9", 114, 102, 6, 31]
      ].map(([q, x, y, a, h]) => W("chango-400", x, y, q, h, INK, { rot: a, skew: 12 })),
      S("M72 111Q100 103 130 109", INK, 2, 'stroke-linecap="round"')
    );
    k.led(100, 124, 2.6);
    k.foot(100, 148, 10.6);
  }
};
