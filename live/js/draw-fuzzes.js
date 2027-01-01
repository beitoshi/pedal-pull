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
  const inLeft = (o.io?.[0] || "IN") === "IN";
  k.jack("t", X(82), { r: 6 * s, in: 1.5, io: inLeft ? "in" : "out" });
  k.jack("t", X(118), { r: 6 * s, in: 1.5, io: inLeft ? "out" : "in" });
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

// the maker's fat shadowed letters, on every later one in other colours
const fat = (x, y, h, w, fill, edge, o = {}) =>
  W("bowlby-one-400", x, y, o.t || "BIG MUFF", h, fill, {
    W: w,
    st: [edge, o.st ?? h * 0.17],
    sh: [o.sx ?? h * 0.1, o.sy ?? h * 0.12, o.shc || edge],
    al: o.al
  });
/* the small aluminium box of the 2010s: a bare rim round a printed plate, two knobs up, one between, a light by the switch
   o: rim, c the plate, ink, t the three names, knob, plate: what else goes on the plate */
function nano(k, o) {
  const d = o.ink || "#1b1b1b";
  k.case(56, 24, 88, 150, 5, o.rim || "#c7c9c6");
  if (!o.whole) k.skin("brush", { op: 0.7 });
  k.jack("l", 74);
  k.jack("r", 74);
  if (!o.whole) k.p(R(61, 29, 78, 140, 1.6, o.c || "#d6d6d0", 'stroke="#000" stroke-opacity=".35" stroke-width=".5"'));
  o.plate?.(k, d);
  if (!o.whole)
    k.p(
      R(
        61,
        29,
        78,
        140,
        1.6,
        k.lg(
          "np",
          [
            [0, "#fff", 0.28],
            [0.4, "#fff", 0],
            [1, "#000", 0.1]
          ],
          0,
          0,
          1,
          1
        )
      )
    );
  const [v, s, t] = o.t || ["VOLUME", "SUSTAIN", "TONE"];
  const f = o.f ? (x, y, q) => W(o.f, x, y, q, 4.6, o.li || d) : (x, y, q) => T(x, y, q, 3.4, o.li || d);
  k.p(f(78, 71, v), f(122, 71, s), f(100, 95, t));
  const kn = o.knob || { s: "k" };
  k.knob(80, 53, 10.4, { a: -34, ...kn });
  k.knob(120, 53, 10.4, { a: 30, ...kn });
  k.knob(100, 78, 10, { a: 4, ...kn });
  o.top?.(k, d);
  k.foot(100, o.fy || 150, 9.6);
  if (o.led !== 0) k.led(122, o.fy || 150, 2.4);
}
/* the big Russian boxes: painted steel with bare edges, one knob above and two below, a wide chrome dome to step on */
function russian(k, o) {
  const d = o.ink;
  k.case(38, 24, 124, 150, 2.4, o.c);
  k.skin("speck", { op: 0.6 });
  const inLeft = o.io?.[0] === "INPUT";
  k.jack("t", 66, { io: inLeft ? "in" : "out" });
  k.jack("t", 134, { io: inLeft ? "out" : "in" });
  for (const x of [38, 159.4]) k.p(R(x, 24, 2.6, 150, 1.2, "#a9ada8", 'opacity=".75"'));
  const L3 = (x, y, t) => T(x, y, t, 3.8, o.li || d, { f: o.lf || "b" });
  k.p(
    L3(66, 34, o.io?.[0] || "OUTPUT"),
    L3(134, 34, o.io?.[1] || "INPUT"),
    L3(100, 39.6, o.t[0]),
    L3(62, 60, o.t[1]),
    L3(138, 60, o.t[2])
  );
  k.knob(100, 53, 11, { s: o.knob || "k", a: 8 });
  k.knob(62, 73.4, 11, { s: o.knob || "k", a: -36 });
  k.knob(138, 73.4, 11, { s: o.knob || "k", a: 30 });
  k.led(100, 74, 2.8);
  o.name(k, d);
  k.foot(100, 149, 12, { big: 1 });
}

/* the two brushed steel ones from the same workshop. n knobs with their names, switches with lights or not, a jewel */
function blender(k, o) {
  const d = "#1b1b1c",
    [x, y, w, h] = o.box,
    cx = x + w / 2;
  k.case(x, y, w, h, 3, "#c3c6c9");
  k.skin("brush", { op: 0.8 });
  if (o.plugs) for (const q of o.plugs) k.jack("t", q);
  k.p(
    R(x + 5, y + 5, w - 10, o.kh, 1.4, d),
    R(x + 5, o.fy - 13, w - 10, 26, 1.4, d),
    ...o.knobs.map(([t, kx]) => T(kx, y + o.kh + 11.6, t, o.lt || 3.4, d, { w: o.lw || 26 })),
    R(x + 9, y + h - 15.6, 22, 7.6, 1, d),
    W("krona-one-400", cx + 14, y + h - 7.4, "BLENDER", 7.6, d, { W: 84, st: [d, 0.5] })
  );
  for (const [t, kx, a] of o.knobs) {
    k.p(k.dial(kx, y + 5 + o.kh / 2, o.kr + 1.2, { n: 11, len: 1.4, w: 0.6, c: "#cfd2d5" }));
    k.knob(kx, y + 5 + o.kh / 2, o.kr, { s: "d", a });
  }
  // the clear pilot jewel in the middle of the names
  k.led(cx, y + o.kh + 10.6, 3.4, "#eef3f8", { off: 0 });
  for (const fx of o.feet) {
    if (o.leds) k.led(fx, o.fy - 17.4, 2);
    k.foot(fx, o.fy, 9);
  }
}

export const FUZZES = {
  "bm-tri": k => {
    const d = "#201f1d";
    steel(k, 38, 24, 124, 150);
    k.jack("t", 62);
    k.jack("t", 138);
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
    k.jack("t", 80, { io: "in" });
    k.jack("t", 120, { io: "out" });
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
    k.plug("t", 94, 50, "out");
    k.plug("t", 106, 50, "in");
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
    k.jack("l", 48, { io: "in" });
    k.jack("l", 68, { io: "out" });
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
    // both on the back edge
    k.jack("t", 92, { io: "in" });
    k.jack("t", 122, { io: "out" });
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
  },
  "bm-v3": k => redBlack(k, { top: ["AMPLIFIER", "OFF    ON", "INPUT"] }),
  "bm-nyc": k =>
    redBlack(k, { top: ["AMPLIFIER", "", "INPUT"], more: (k, { cx, Y, s }) => k.led(cx - 18.5 * s, Y(64.4), 2.4) }),
  "muff-fuzz": k => {
    const d = "#1f1f1e";
    // it plugs straight into the amp, so a plug stands out of its left side
    k.u(
      k.dim
        ? R(24, 100, 22, 8, 2, k.g("", 0.3))
        : R(35, 96, 9, 16, 1.4, k.metal(), 'stroke="#2c2d30" stroke-width=".6"') +
            R(14, 100.4, 22, 7.2, 1.6, k.metal(), 'stroke="#2c2d30" stroke-width=".6"') +
            D("M14 100.4L8 102.4V105.6L14 107.6Z", "#c9ccd0", 'stroke="#2c2d30" stroke-width=".5"') +
            L(28, 100.4, 28, 107.6, "#222", 1.6)
    );
    steel(k, 42, 58, 122, 94, 3);
    k.jack("r", 104, { r: 6 });
    k.plug("l", 14, 104, "out");
    k.p(
      T(53, 104, "AMP", 3.8, d, { rot: -90 }),
      T(154, 104, "INPUT", 3.8, d, { rot: 90 }),
      T(74, 73.4, "BOOST", 3.6, d),
      T(74, 106.6, "OFF", 3.6, d),
      T(128, 106.6, "VOLUME", 3.6, d),
      W("jost-500", 103, 134, "MUFF FUZZ", 12, d, { W: 86, sp: 0.6 })
    );
    k.p(R(66, 77, 16, 23, 1.6, "#1a1b1c", 'stroke="#000" stroke-opacity=".5" stroke-width=".6"'));
    k.slide(70.6, 80, 6.8, 17, 0.1);
    k.knob(128, 87, 13.4, { s: "m", a: 30 });
    for (const [x, y] of [
      [49, 65],
      [157, 65],
      [49, 145],
      [157, 145]
    ])
      k.screw(x, y, 2.4, x + y);
  },
  "bm-tri-ri": k =>
    nano(k, {
      t: ["VOL", "SUSTAIN", "TONE"],
      plate: (k, d) =>
        k.p(
          T(68, 36, "OUT", 3, d),
          T(132, 36, "IN", 3, d),
          ...[..."BIG MUFF"].map((q, i) =>
            q === " "
              ? ""
              : W(
                  "caveat-brush-400",
                  71.4 + i * 8.5 - (i > 3 ? 2.6 : 0),
                  114 + [0, 0.6, -0.4, 0, 0.5, -0.4, 0.4, -0.3][i],
                  q,
                  12.4,
                  d,
                  { skew: 13, rot: [-2, 1, 2, 0, -1, 2, -2, 1][i], st: [d, 0.35] }
                )
          ),
          pi(114, 131, 12.6, d),
          T(84, 125.4, "TRIANGLE", 3.2, d)
        )
    }),
  "bm-ram-ri": k =>
    nano(k, {
      f: "federant-400",
      t: ["volume", "sustain", "tone"],
      knob: { s: "m" },
      plate: (k, d) =>
        k.p(
          W("federant-400", 70, 36.6, "amp", 4, d),
          W("federant-400", 130, 36.6, "input", 4, d),
          W("federant-400", 100, 114, "BIG MUFF", 13, RED, { W: 68, st: [RED, 0.6] }),
          pi(100, 132, 13, RED)
        )
    }),
  "bm-opamp-ri": k => {
    const o = "#ee8226",
      w = "#f3f2ee";
    nano(k, {
      li: w,
      t: ["VOL", "SUSTAIN", "TONE"],
      knob: { s: "d", sk: "#5a5c60" },
      plate: k =>
        k.p(
          R(61, 29, 78, 140, 1.6, o),
          D("M62.6 29H137.4Q139 29 139 30.6V110H61V30.6Q61 29 62.6 29Z", "#151516"),
          F(64, 32, 72, 68, 1.6, o, 1),
          // the drop the pi hangs in
          D("M112 109H138.6C139 120 135.6 133 126 133S112.6 122 112 109Z", "#151516"),
          fat(99, 121, 19, 73, w, "#151516", { st: 3, sx: 1.4, sy: 1.8 }),
          pi(125.6, 130, 8, o),
          T(76, 90, "OP-AMP", 3, w),
          T(124.6, 79, "ON", 2.6, o),
          T(124.6, 94.4, "OFF", 2.6, o)
        ),
      top: k => k.toggle(124.6, 86.4, "u", 5.4, { r: 3.4 })
    });
  },
  "sov-tall": k =>
    russian(k, {
      c: "#4d5a3a",
      ink: "#12140e",
      t: ["DISTORTION", "VOLUME", "TONE"],
      name: (k, d) =>
        k.p(W("anton-400", 88, 126, "BIG MUFF", 32, d, { W: 82 }), R(131.4, 109, 5, 3, 0, d), pi(146, 126, 18, d))
    }),
  "sov-green": k =>
    russian(k, {
      c: "#5b6338",
      ink: "#14160d",
      t: ["DISTORTION", "VOLUME", "TONE"],
      name: (k, d) =>
        k.p(
          W("varela-round-400", 88, 114, "BIG MUFF", 16.4, d, { W: 86, st: [d, 1.7] }),
          R(133.4, 106, 5, 3, 1.4, d),
          pi(147, 115, 14, d)
        )
    }),
  "sov-black": k => {
    const y = "#f0c22e";
    russian(k, {
      c: "#1e1f21",
      ink: y,
      lf: "s",
      knob: "c",
      io: ["INPUT", "OUTPUT"],
      t: ["SUSTAIN", "VOLUME", "TONE"],
      name: k =>
        k.p(
          fat(98, 113, 18, 100, "#1e1f21", y, { st: 1.8, sx: 1.8, sy: 2 }),
          pi(100, 134, 15, "#1e1f21", `stroke="${y}" stroke-width="2.2"`)
        )
    });
  },
  "green-ri": k =>
    nano(k, {
      whole: 1,
      rim: "#666b3c",
      ink: "#15170d",
      plate: (k, d) => {
        k.skin("speck", { op: 0.5 });
        k.p(
          F(61, 29, 78, 140, 1.6, "#000", 0.8, 'opacity=".25"'),
          W("saira-stencil-one-400", 100, 117, "BIG MUFF", 18, d, { W: 78 }),
          at(127, 136, D("M-11-16H11V-11H7.4V0H2.6V-11H-2.6V0H-7.4V-11H-11Z", d)),
          W("ruslan-display-400", 100, 168.4, "ОВЕРДРАЙВ", 5, d, { W: 40 })
        );
      }
    }),
  "little-bm": k => {
    const d = "#1c1c1d",
      w = "#f3f1ec";
    steel(k, 50, 30, 100, 140, 4);
    k.jack("l", 58);
    k.jack("r", 58);
    k.p(
      F(56, 36, 88, 42, 3, d, 0.9),
      T(73, 74, "SUSTAIN", 3.4, d),
      T(100, 74, "TONE", 3.4, d),
      T(127, 74, "VOLUME", 3.4, d),
      D("M56 104H144V159Q144 164 139 164H61Q56 164 56 159Z", "#161617"),
      D("M112 102H144V118C143 128 137 134 128.6 134S113 126 112 102Z", "#161617", `stroke="${RED}" stroke-width="1.8"`),
      fat(100, 109, 15.4, 84, w, RED, { st: 3, sx: 1.4, sy: 1.6 }),
      fat(60, 90.4, 7.4, 34, w, RED, { t: "LITTLE", st: 2.2, sx: 0.8, sy: 0.9, al: "s" }),
      pi(128, 129.6, 13, RED)
    );
    k.knob(73, 54, 10.8, { s: "k", a: -36 });
    k.knob(100, 54, 10.8, { s: "k", a: 4 });
    k.knob(127, 54, 10.8, { s: "k", a: 30 });
    k.led(118, 86, 2.4);
    k.foot(94, 146, 10);
  },
  "nano-bm": k =>
    nano(k, {
      c: "#efece4",
      plate: (k, d) =>
        k.p(
          F(63.4, 32, 73.2, 64, 1.6, d, 0.8),
          D("M61 112H139V167.4Q139 169 137.4 169H62.6Q61 169 61 167.4Z", "#161617"),
          D(
            "M111 110H138.4C138.6 124 134 136 125.6 136S111.6 128 111 110Z",
            "#161617",
            `stroke="${RED}" stroke-width="1.5"`
          ),
          fat(99.4, 119, 16.6, 73, "#fff", RED, { st: 2.8, sx: 1.2, sy: 1.5 }),
          W("yellowtail-400", 75, 102, "Nano", 7.6, RED, { rot: -7 }),
          pi(125.4, 132, 11, RED),
          T(66.6, 78, "AMP", 2.6, d, { rot: -90 }),
          T(133.4, 78, "INPUT", 2.6, d, { rot: 90 })
        )
    }),
  "deluxe-bm": k => {
    const w = "#f1f0ea",
      g = "#b9bcc0";
    k.case(17, 42, 166, 126, 5, "#e8e8e4");
    k.jack("r", 74, { io: "in" });
    k.jack("l", 74);
    k.jack("r", 98);
    k.p(
      R(23, 48, 154, 114, 2, "#161617"),
      F(25.4, 50.4, 149.2, 109.2, 1.4, w, 0.7, 'opacity=".85"'),
      ...[
        ["VOLUME", 38],
        ["TONE", 62],
        ["SUSTAIN", 86],
        ["ATTACK", 110],
        ["GATE", 134]
      ].map(([t, x]) => T(x, 78.6, t, 3, w)),
      T(161, 78.6, "LEVEL", 2.8, w),
      T(161, 102, "FREQ", 2.8, w),
      T(148, 84, "MIDS", 2.6, RED, { f: "b" }),
      T(40, 86, "BASS BOOST", 2.5, w),
      T(40, 101.6, "NORMAL", 2.5, w),
      T(133, 86, "HIGH Q", 2.5, w),
      T(133, 101.6, "LOW Q", 2.5, w),
      // the red bars the name stands between
      R(25.4, 105.6, 149.2, 3, 0, RED),
      R(25.4, 131, 149.2, 3, 0, RED),
      fat(88, 128.4, 18, 114, "#1a1a1b", g, { st: 2, sx: 2.2, sy: 2.6, shc: RED }),
      W("michroma-400", 86, 98.4, "deluxe", 6, w, { W: 40 }),
      pi(162, 128.4, 17, RED),
      T(58, 158, "MIDS", 2.6, w),
      T(142, 158, "BYPASS", 2.6, w)
    );
    [38, 62, 86, 110, 134].forEach((x, i) =>
      k.knob(x, 64.4, 9, { s: "d", sk: "#6e7176", a: [-34, 4, 20, -50, 34][i] })
    );
    k.knob(161, 64.4, 7.6, { s: "d", sk: "#6e7176", a: 10 });
    k.knob(161, 89.6, 7.6, { s: "d", sk: "#6e7176", a: -30 });
    k.toggle(40, 92.6, "u", 5.4, { r: 3.4 });
    k.toggle(133, 92.6, "d", 5.4, { r: 3.4 });
    k.led(60, 147, 2.2);
    k.led(140, 147, 2.2);
    k.foot(41, 148, 9);
    k.foot(159, 148, 9);
  },
  "bass-bm": k => {
    const d = "#17190f";
    steel(k, 50, 30, 100, 140, 4);
    k.jack("l", 58);
    k.jack("r", 58);
    k.p(
      R(55, 35, 90, 130, 1.6, "#8fbf3a", 'stroke="#000" stroke-opacity=".4" stroke-width=".6"'),
      R(
        55,
        35,
        90,
        130,
        1.6,
        k.lg(
          "bb",
          [
            [0, "#fff", 0.3],
            [0.5, "#fff", 0],
            [1, "#1c3a08", 0.3]
          ],
          0,
          0,
          1,
          1
        )
      ),
      `<g ${k.clip("bp", R(55, 35, 90, 130, 1.6, "#fff"))}>` + pi(110, 158, 74, "#2c3d17") + `</g>`,
      T(74, 70, "VOLUME", 3.4, d),
      T(100, 70, "TONE", 3.4, d),
      T(126, 70, "SUSTAIN", 3.4, d),
      T(100, 76.6, "BASS BOOST", 2.8, d),
      T(89.6, 85, "NORM", 2.8, d, { al: "e" }),
      T(110.4, 85, "DRY", 2.8, d, { al: "s" }),
      W("michroma-400", 60, 104, "bass", 8, "#f6f6ee", { al: "s", W: 32 }),
      fat(98.4, 124, 16, 78, "#fbfbf4", d, { st: 3, sx: 1.6, sy: 1.9 })
    );
    k.knob(74, 51.6, 10.4, { s: "k", a: -36 });
    k.knob(100, 51.6, 10.4, { s: "k", a: 4 });
    k.knob(126, 51.6, 10.4, { s: "k", a: 30 });
    k.toggle(100, 83.6, "u", 5.4, { r: 3.6 });
    k.led(100, 133.6, 2.3);
    k.foot(100, 150, 9.6);
  },
  bm2: k => {
    nano(k, {
      whole: 1,
      rim: "#bf272c",
      ink: "#1a1112",
      plate: (k, d) => {
        k.skin("speck", { op: 0.4 });
        k.p(
          F(61, 29, 78, 140, 1.6, "#000", 0.8, 'opacity=".25"'),
          k.dial(80, 53, 12, { n: 11, len: 1.6, w: 0.7, c: d }),
          k.dial(120, 53, 12, { n: 11, len: 1.6, w: 0.7, c: d }),
          T(100, 101, "DUAL OP-AMP", 3.2, d),
          fat(98.6, 119, 15.4, 72, "#c9292f", d, { st: 2.4, sx: 1.7, sy: 2 }),
          W("bowlby-one-400", 126, 138.6, "2", 14, "#f0e4c4", { st: [d, 2], sh: [1.3, 1.5, d] })
        );
      }
    });
  },
  // two inked hooves over a shaggy black patch
  hoof: k => {
    const d = "#17130c",
      g = "#c8a03c";
    k.case(56, 28, 88, 146, 5, g);
    k.skin("flake", { op: 0.5 });
    k.jack("l", 64);
    k.jack("r", 64);
    const tuft = rep(13, i => {
      const x = 142 - i * 6.6,
        h = [96, 104, 93, 101, 92, 99, 90, 100, 92, 104, 94, 102, 95][i];
      return `L${n1(x - 1.6)} ${h}L${n1(x - 6.6 + (i === 12 ? 1.4 : 0))} ${h - 11 + (i % 3) * 2}`;
    });
    // one leg, reaching in from the side: shaggy above, a tuft over the hoof, the hoof itself cut flat
    const leg =
      D(
        "M-24-44L-8-34C-4-24-4-14-1-7C1-3 5-1 8 1L-13 8C-15 2-16-4-18-10C-20-18-24-24-27-28Z",
        g,
        `stroke="${d}" stroke-width="1.5" stroke-linejoin="round"`
      ) +
      S("M-20-36C-15-28-13-20-11-11M-14-34C-9-25-8-16-6-9M-24-31C-19-24-17-16-15-8", d, 0.8, 'stroke-linecap="round"') +
      D(
        "M-13 8L8 1Q11 1 12 4L20 21Q20.6 24.6 17 25.4L-12 28Q-15.6 28-15.8 24.6L-15 11Q-15 8.6-13 8Z",
        d,
        `stroke="${d}" stroke-width="1.4" stroke-linejoin="round"`
      ) +
      S("M-9.6 12.6C-3 12.6 4 10 8.6 6.4M12 9L17 20.6M-11 17L-11.4 23.6", g, 1.1, 'stroke-linecap="round"') +
      // hair falling over the top of it
      D(
        "M-17 2L-19 13L-13.6 8.4L-13 17L-8.6 8.6L-6 15.4L-3 7L1 12L2.6 4.6L8.6 7.4L7-1L-6-3Z",
        g,
        `stroke="${d}" stroke-width="1.1" stroke-linejoin="round"`
      );
    k.p(
      D(`M58 34Q58 30 62 30H138Q142 30 142 34V88${tuft}V34Z`, d),
      `<g ${k.clip("hf", R(57, 29, 86, 144, 4, "#fff"))}>` +
        at(80, 116, leg, 0, 0.92) +
        `<g transform="translate(200 0) scale(-1 1)">` +
        at(80, 116, leg, 0, 0.92) +
        `</g></g>`,
      T(78, 70.6, "level", 4, g, { f: "h" }),
      T(122, 70.6, "fuzz", 4, g, { f: "h" }),
      T(100, 61.4, "tone", 4, g, { f: "h" }),
      W("mystery-quest-400", 100, 171, "Hoof Fuzz", 6.6, d, { w: 44, st: [d, 0.35] })
    );
    k.knob(78, 54, 10.4, { s: "p", a: -34, c: "#2c2d30" });
    k.knob(122, 54, 10.4, { s: "p", a: 30, c: "#2c2d30" });
    k.knob(100, 76, 10, { s: "p", a: 4, c: "#2c2d30" });
    k.led(82, 152, 2.4, "#38e36b");
    k.foot(100, 152, 9.4);
  },
  musket: k => {
    const w = "#f0efe9";
    k.case(56, 24, 88, 150, 8, "#1c1d1f");
    k.skin("speck", { op: 0.5 });
    k.jack("l", 60);
    k.jack("r", 60);
    k.p(
      `<g ${k.clip("mu", R(56.6, 24.6, 86.8, 148.8, 7.4, "#fff"))}>` +
        D(
          "M56 133L60 131.4L64 134L70 131L76 133.6L83 131.6L90 134.2L97 131.8L104 133.6L111 131L118 134L125 131.8L132 133.8L138 131.4L144 133V175H56Z",
          w
        ) +
        R(56, 113, 88, 21, 0, w) +
        D(
          "M56 114L60 110.6L66 113L72 109.4L79 112.6L86 108.8L92 112L99 109L106 112.4L113 108.4L120 112L127 109.4L134 112.8L140 110L144 112V116H56Z",
          w
        ) +
        `</g>`,
      // the lone peak
      D("M80 107L89 96.4L92.4 98.6L100 88L106.6 96.8L110 95L120 107L113 104.4L108 106.6L101 103L95 106.4L88 104Z", w),
      S("M100 88L98 96L101.6 99.4L99 103.4M89 96.4L90.6 101", "#1c1d1f", 0.8),
      rep(26, i =>
        C(n1(59 + ((i * 37) % 82)), n1(142 + ((i * 53) % 29)), 0.5 + (i % 3) * 0.25, "#1c1d1f", 'opacity=".35"')
      ),
      W("alfa-slab-one-400", 100, 138, "MUSKET", 25, "#161617", { W: 78 }),
      ...[
        ["PRE", 74, 57],
        ["MIDS", 100, 57],
        ["FOCUS", 126, 57],
        ["FUZZ", 74, 84],
        ["TONE", 100, 84],
        ["VOL", 126, 84]
      ].map(([t, x, y]) => T(x, y, t, 4, w, { f: "h" }))
    );
    [
      [74, 43],
      [100, 43],
      [126, 43],
      [74, 70],
      [100, 70],
      [126, 70]
    ].forEach(([x, y], i) =>
      k.knob(x, y, 8.6, { s: "k", c: "#eceae2", l: "#1c1d1f", a: [-30, 6, 28, 34, -20, 10][i] })
    );
    k.led(76, 155, 2.4);
    k.foot(100, 155, 9.6);
  },
  "behringer-vd": k => {
    const r = "#d8302c",
      w = "#f1f0ea",
      d = "#1f2022";
    k.case(42, 24, 116, 150, 3, "#bfc2c4");
    k.jack("t", 66);
    k.jack("t", 134);
    k.skin("brush", { op: 0.6 });
    k.p(
      D(
        "M46 28H154V82C150 92 142 96 138 106V166Q138 170 134 170H66Q62 170 62 166V106C58 96 50 92 46 82Z",
        d,
        'stroke="#000" stroke-width=".7"'
      ),
      T(66, 34.4, "OUTPUT", 3, w),
      T(134, 34.4, "INPUT", 3, w),
      ...[
        ["LEVEL", 66],
        ["TONE", 100],
        ["SUSTAIN", 134]
      ].map(
        ([t, x]) =>
          k.dial(x, 53.6, 12.4, { n: 11, len: 1.8, w: 0.8, c: w }) +
          T(x - 11.4, 68, "0", 2.4, w) +
          T(x + 11.4, 68, "10", 2.4, w) +
          T(x, 74, t, 3.6, w)
      ),
      W("bowlby-one-400", 100, 92.6, "VINTAGE", 11.4, r, { W: 74, st: ["#111", 1.6] }),
      W("bowlby-one-400", 100, 109.6, "DISTORTION", 13.4, r, { W: 108, st: ["#111", 1.8] }),
      T(100, 118.4, "DISTORTION / SUSTAINER", 3.6, r),
      T(100, 165, "VD1", 5, w, { f: "b" })
    );
    [
      [66, -34],
      [100, 6],
      [134, 30]
    ].forEach(([x, a]) => k.knob(x, 53.6, 10.8, { a }));
    k.led(100, 126, 2.4);
    k.foot(100, 144, 10.4);
    for (const [x, y] of [
      [49, 105],
      [151, 105],
      [49, 167],
      [151, 167]
    ])
      k.screw(x, y, 2, x + y);
  },
  fm3: k => {
    const w = "#efeee8";
    k.case(18, 58, 164, 104, 4, "#1d1e20");
    k.skin("speck", { op: 0.5 });
    k.jack("r", 116, { io: "in" });
    k.jack("r", 138, { io: "out" });
    k.p(
      R(18.6, 62, 162.8, 38, 0, "#2b2c30"),
      L(19, 100, 181, 100, w, 1),
      L(19, 121, 181, 121, w, 1),
      ...[
        ["VOLUME", 40],
        ["TONE", 70],
        ["VOLUME", 100],
        ["TONE", 130],
        ["SUSTAIN", 160]
      ].map(([t, x]) => T(x, 91.6, t, 3.2, w)),
      S("M32 94.4V95.8H48M62 95.8H78V94.4M92 94.4V95.8H112M134 95.8H168V94.4", w, 0.6),
      T(55, 97, "BOOSTER", 2.8, w),
      T(123, 97, "FUZZ", 2.8, w),
      W("syncopate-700", 26, 114.4, "FUZZ MASTER", 8.6, w, { al: "s", W: 112 }),
      W("syncopate-700", 174, 114.4, "FM-3", 5.6, w, { al: "e" }),
      T(58, 132, "BOOSTER / FUZZ", 3.2, w),
      T(142, 132, "NORMAL / EFFECT", 3.2, w)
    );
    [40, 70, 100, 130, 160].forEach((x, i) => k.knob(x, 75.6, 9.6, { s: "m", a: [-34, 6, 24, -14, 34][i] }));
    k.foot(58, 146, 9);
    k.foot(142, 146, 9);
  },
  "oct-blender": k => {
    blender(k, {
      box: [20, 46, 160, 112],
      kh: 28,
      kr: 9.6,
      fy: 119,
      feet: [56, 144],
      knobs: [
        ["VOLUME", 46, -34],
        ["SUSTAIN", 78, 10],
        ["TONE", 122, -6],
        ["BLEND", 154, 28]
      ]
    });
    k.jack("t", 36, { io: "in" });
    k.jack("t", 164, { io: "out" });
    k.p(T(56, 101, "ON / OFF", 2.9, "#1b1b1c"), T(144, 101, "TONE BOOST", 2.9, "#1b1b1c"));
  },
  "oct-shields": k => {
    blender(k, {
      plugs: [28, 172],
      box: [12, 50, 176, 106],
      kh: 27,
      kr: 8,
      fy: 122,
      lt: 2.9,
      lw: 15,
      leds: 1,
      feet: [34, 76, 124, 166],
      knobs: [
        ["FUZZ", 28, -34],
        ["OCTAVE", 48.4, 10],
        ["TRIGGER", 68.8, -6],
        ["SAG", 87.4, 28],
        ["VOLUME", 114, -20],
        ["BLEND", 133.4, 6],
        ["TONE", 152.6, 30],
        ["SUSTAIN", 172, -44]
      ]
    });
  },
  "oct-honey": k => {
    k.u(k.dim ? "" : R(52, 95, 9, 6, 1, "#c9ccd0", 'stroke="#222" stroke-width=".6"'));
    k.case(60, 26, 80, 148, 3, "#222326");
    k.stub("l", 58, 14, 9, { c: "#b9bcc0" });
    k.stub("l", 80, 14, 9, { c: "#b9bcc0" });
    k.jack("t", 82);
    k.jack("t", 118);
    k.skin("hammer", { op: 1 });
    // the badge across the top, on a slant, with nothing written on it
    k.p(
      at(
        100,
        55,
        R(-31, -10, 62, 20, 2, "#000", 'opacity=".5" transform="translate(1.4 2)"') +
          R(-31, -10, 62, 20, 2, k.metal(), 'stroke="#2c2d30" stroke-width=".6"') +
          R(-28.4, -7.4, 56.8, 14.8, 1.2, "#141517") +
          R(
            -28.4,
            -7.4,
            56.8,
            14.8,
            1.2,
            k.lg(
              "hb",
              [
                [0, "#fff", 0.3],
                [0.5, "#fff", 0]
              ],
              0,
              0,
              1,
              1
            )
          ) +
          L(-24, 3.4, 24, 3.4, "#c9ccd0", 0.8) +
          L(-24, -3.4, 24, -3.4, "#c9ccd0", 0.8),
        -8
      )
    );
    k.foot(100, 91, 12);
    for (const [x, y] of [
      [66.6, 33],
      [133.4, 33],
      [66.6, 167],
      [133.4, 167]
    ])
      k.screw(x, y, 2.4, x + y);
  },
  "oct-rocket": k => {
    const c = "#b3b6b9";
    // two tall fins at each shoulder, sides that narrow to a nose
    const d =
      "M52 52L55 22Q57 18 59.6 22L63 46L67 24Q69 20 71.6 24L76 44Q77 50 82 50H118Q123 50 124 44L128.4 24Q131 20 133 24L137 46L140.4 22Q143 18 145 22L148 52L144 108C141 138 126 164 108 172Q100 175 92 172C74 164 59 138 56 108Z";
    k.shape(d, c, [52, 20, 96, 154], { floor: [100, 38, 177], hi: "M57 106L53.6 53L56.4 25" });
    // the shoulders between the fins are where the knobs and plugs come out
    k.u(
      k.dim
        ? ""
        : R(82, 40, 13, 11, 1.6, "#1c1d1f", 'stroke="#000" stroke-width=".6"') +
            rep(5, i => L(84 + i * 2.3, 41, 84 + i * 2.3, 50, "#fff", 0.5, 'opacity=".3"')) +
            R(105, 40, 13, 11, 1.6, "#1c1d1f", 'stroke="#000" stroke-width=".6"') +
            rep(5, i => L(107 + i * 2.3, 41, 107 + i * 2.3, 50, "#fff", 0.5, 'opacity=".3"'))
    );
    k.plug("t", 88.5, 44, "out");
    k.plug("t", 111.5, 44, "in");
    k.skin("hammer", { op: 0.7 });
    k.p(
      // the fins run on down the body as ridges
      ...[
        [59, 24, 63, 128],
        [69.6, 26, 71, 124],
        [130.4, 26, 129, 124],
        [141, 24, 137, 128]
      ].map(
        ([a, b, e, f]) =>
          L(a, b, e, f, "#fff", 1.8, 'opacity=".5" stroke-linecap="round"') +
          L(a + 2, b, e + 2, f, "#000", 1.6, 'opacity=".28" stroke-linecap="round"')
      ),
      // the raised oval
      O(101, 112, 25, 40, "#000", 'opacity=".32"'),
      O(100, 110, 25, 40, c),
      O(100, 110, 25, 40, k.fill("hammer"), 'opacity=".6"'),
      O(
        100,
        110,
        25,
        40,
        k.lg(
          "ov",
          [
            [0, "#fff", 0.6],
            [0.4, "#fff", 0],
            [1, "#000", 0.28]
          ],
          0,
          0,
          1,
          1
        )
      ),
      O(100, 110, 24.4, 39.4, "none", 'stroke="#fff" stroke-opacity=".45" stroke-width="1"')
    );
    k.foot(100, 128, 10.4);
  },
  "oct-octavix": k => {
    const t = "#2fb3b8",
      v = "#6a49c4",
      y = "#f3e9b0";
    k.case(56, 24, 88, 150, 5, "#d6d8d4");
    k.skin("brush", { op: 0.6 });
    k.jack("l", 74);
    k.jack("r", 74);
    const blob = (y0, a) =>
      D(
        `M61 ${y0}C68 ${y0 - 7} 74 ${y0 + a} 82 ${y0 - 1}S96 ${y0 - 8} 104 ${y0}S120 ${y0 + a} 128 ${y0 - 3}S136 ${y0 - 5} 139 ${y0 - 1}V${y0 + 5}C134 ${y0 + 2} 130 ${y0 + a + 5} 122 ${y0 + 6}S108 ${y0 + 1} 100 ${y0 + 7}S86 ${y0 + a + 6} 78 ${y0 + 5}S66 ${y0 + 2} 61 ${y0 + 6}Z`,
        v
      );
    k.p(
      `<g ${k.clip("ox", R(61, 29, 78, 140, 1.6, "#fff"))}>` +
        R(61, 29, 78, 140, 0, t) +
        blob(38, 6) +
        blob(53, 4) +
        blob(68, 7) +
        blob(83, 5) +
        D("M61 96C70 91 78 101 88 97S108 90 116 96S132 101 139 95V169H61Z", "#141733") +
        D("M66 47q5-3 8 0t-8 0zM110 47q6-4 9 0t-9 0zM88 78q6-3 9 0t-9 0z", y, 'opacity=".5"') +
        `</g>`,
      T(80, 60.8, "VOL", 3.4, y),
      T(120, 60.8, "BOOST", 3.4, y),
      T(100, 85, "OCTAVE", 3.4, y),
      W("rubik-wet-paint-400", 100, 113.6, "OCTAVIX", 17, v, { W: 78, st: [y, 3] }),
      W("rubik-wet-paint-400", 100, 113.6, "OCTAVIX", 17, "#8a63ea", { W: 78 })
    );
    k.knob(80, 46, 10, { s: "k", a: -34 });
    k.knob(120, 46, 10, { s: "k", a: 28 });
    k.knob(100, 69, 9.6, { s: "k", a: 4 });
    k.foot(100, 146, 10);
    k.led(122, 146, 2.5, "#4aa0ff");
  },
  "oct-mxr": k => {
    const d = "#1c1c1d";
    k.case(62, 30, 76, 140, 5, "#ebeae4");
    k.skin("speck", { op: 0.4 });
    k.jack("l", 78);
    k.jack("r", 78);
    k.p(
      T(80, 71, "OUTPUT", 4, d),
      T(121, 71, "FUZZ", 4, d),
      F(80, 77, 40, 13, 3, d, 1.3),
      W("orbitron-700", 100, 158, "OCTAVIO", 8, d, { W: 56 })
    );
    k.knob(82, 51, 13, { a: -34 });
    k.knob(118, 51, 13, { a: 28 });
    k.led(100, 103, 2.7, "#4aa0ff");
    k.foot(100, 128, 10.4);
  },
  "oct-of2": k => {
    const w = "#f3f3ee";
    k.case(58, 28, 84, 146, 5, "#3f9ae0");
    k.skin("speck", { op: 0.5 });
    k.jack("l", 66);
    k.jack("r", 66);
    k.p(
      T(76, 73.6, "VOLUME", 3.8, w),
      T(124, 73.6, "BOOST", 3.8, w),
      T(100, 47.6, "OCTAVE", 2.9, w),
      T(100, 68.6, "FUZZ", 2.9, w),
      W("ultra-400", 100.6, 100.4, "Octafuzz", 12.4, "#16395c", { W: 66, st: ["#16395c", 1.6] }),
      W("ultra-400", 100, 99.4, "Octafuzz", 12.4, w, { W: 66 })
    );
    k.knob(79, 55, 12, { a: -34 });
    k.knob(121, 55, 12, { a: 28 });
    k.toggle(100, 57.6, "u", 7, { r: 4.4 });
    k.led(100, 37, 2.5);
    k.foot(100, 135, 11);
  },
  "oct-3699": k => {
    const w = "#f2ead6",
      g = "#e3b83c";
    k.case(58, 26, 84, 148, 5, "#c22c2c");
    k.skin("speck", { op: 0.5 });
    k.jack("t", 80);
    k.jack("t", 120);
    k.p(
      T(77, 63.6, "VOLUME", 3.6, w),
      T(123, 63.6, "FUZZ", 3.6, w),
      T(77, 93.4, "TONE", 3.6, w),
      T(121, 70.6, "OCTAVE", 2.8, w),
      R(62.6, 99, 74.8, 36, 2.4, w, 'stroke="#000" stroke-opacity=".4" stroke-width=".6"'),
      R(65, 101.4, 70, 31.2, 1.4, "#2b7ccc"),
      W("fredoka-700", 100, 115.6, "3699", 11.4, w, { W: 38 }),
      W("fredoka-700", 100, 129.6, "FUZZ", 11.4, w, { W: 42 })
    );
    k.knob(79, 47, 10.4, { s: "k", c: g, l: "#3a2a08", a: -34 });
    k.knob(121, 47, 10.4, { s: "k", c: g, l: "#3a2a08", a: 28 });
    k.knob(79, 77, 10.4, { s: "k", c: g, l: "#3a2a08", a: 6 });
    k.toggle(121, 81, "u", 7, { r: 4.4 });
    k.led(100, 45, 2.5);
    k.led(121, 92.6, 2.3);
    k.foot(77, 153, 9.4);
    k.foot(123, 153, 9.4);
  },
  "oct-scrambler": k => {
    const w = "#d9dbdc",
      d = "#17181a";
    k.case(46, 30, 108, 140, 5, "#94989a");
    k.skin("brush", { op: 0.5 });
    // both on the edge that faces the player
    k.jack("b", 66, { in: -4, io: "in" });
    k.jack("b", 134, { in: -4, io: "out" });
    const pan = (y, h) =>
      R(52, y, 96, h, 1.6, d, 'stroke="#000" stroke-width=".7"') +
      R(52, y, 96, h, 1.6, k.fill("speck")) +
      L(53, y + h + 0.6, 147, y + h + 0.6, "#fff", 0.7, 'opacity=".4"');
    k.p(
      pan(35, 14),
      pan(53, 42),
      pan(99, 66),
      W("krona-one-400", 100, 45, "SCRAMBLER", 6, w, { W: 74, st: [w, 0.4] }),
      // the scales are bursts of rays
      ...[72, 128].map(x =>
        rep(20, i => {
          const a = (i / 20) * 6.283,
            r = i % 2 ? 16 : 19;
          return L(
            n1(x + Math.cos(a) * 13),
            n1(74 + Math.sin(a) * 13),
            n1(x + Math.cos(a) * r),
            n1(74 + Math.sin(a) * r),
            w,
            0.9
          );
        })
      ),
      T(98, 74, "TEXTURE", 3.2, w, { rot: -90 }),
      T(105, 74, "BALANCE", 3.2, w, { rot: -90 }),
      C(100, 132, 22, "none", `stroke="${w}" stroke-width="2"`)
    );
    k.knob(72, 74, 12, { s: "m", a: -34 });
    k.knob(128, 74, 12, { s: "m", a: 28 });
    k.foot(100, 132, 11);
  }
};
