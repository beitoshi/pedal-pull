/* Pedal Pull: wahs, delays and reverbs, each drawn from photos of the real one, seen from above (the big echo and reverb
   units a little from the front). Makers' names, logos, people and characters are left off on purpose (project rule). */
import { arc, at, C, compact, D, F, L, O, R, rep, S, shade, T, three, W } from "./draw-kit.js";

const INK = "#f1f1ec",
  RED = "#e2231a",
  GOLD = "#d9b960",
  n1 = v => +v.toFixed(1);

/* ---------- wahs ---------- */
/* a rocker on its base, toe at the top. o: c base paint, rc rocker paint (chrome: true for a bright one), skins, plate on
   the heel of the base, tabs [left, right] moulded in the rubber, wide the room for knobs on the side */
function rocker(k, o) {
  const X = o.x ?? 56,
    w = o.w || 88,
    y = o.y || 32,
    h = o.h || 146,
    tx = X + 4,
    tw = w - 8,
    ty = o.ty ?? 20,
    th = o.th || 130,
    l = o.left || 0,
    r = o.right || 0;
  k.case(X - l, y, w + l + r, h, 9, o.c || "#232427", { floor: o.floor });
  if (o.skin !== 0) k.skin(o.skin || "speck", { op: o.op ?? 0.8, s: 0.6 });
  o.base?.(k);
  // one socket on each side of the base
  const jy = y + h * (o.jy || 0.51);
  k.plug("l", X - l, jy, "out");
  k.plug("r", X + w + r, jy, "in");
  // the base falls away behind the rocker
  k.p(R(tx - 1, ty + 8, tw + 4, th + 2, 8, "#000", 'opacity=".5"'));
  k.h(
    k.dim
      ? R(tx, ty, tw, th, 7, k.g("", 0.3))
      : R(
          tx,
          ty,
          tw,
          th,
          7,
          o.chrome ? "#c6cace" : o.rc || o.c || "#26272a",
          'stroke="#000" stroke-opacity=".6" stroke-width=".8"'
        ) +
          (o.chrome
            ? R(
                tx,
                ty,
                tw,
                th,
                7,
                k.lg(
                  "ch",
                  [
                    [0, "#85898f"],
                    [0.1, "#f7f8f9"],
                    [0.2, "#aeb2b7"],
                    [0.8, "#c3c7cb"],
                    [0.92, "#fbfbfc"],
                    [1, "#7e8288"]
                  ],
                  0,
                  0,
                  1,
                  0
                )
              )
            : R(tx, ty, tw, th, 7, k.fill(o.rskin || o.skin || "speck", { s: 0.6 }), 'opacity=".9"') +
              R(
                tx,
                ty,
                tw,
                th,
                7,
                k.lg("rk", [
                  [0, "#fff", 0.22],
                  [0.12, "#fff", 0.04],
                  [0.85, "#000", 0],
                  [1, "#000", 0.4]
                ])
              )) +
          S(
            `M${tx + 1.4} ${ty + th - 8}V${ty + 8}Q${tx + 1.4} ${ty + 1.4} ${tx + 8} ${ty + 1.4}H${tx + tw - 8}`,
            "#fff",
            1.1,
            `opacity="${o.chrome ? 0.9 : 0.4}" stroke-linecap="round"`
          )
  );
  // the rubber, with ribs from toe to heel
  const px = tx + 5.5,
    pw = tw - 11,
    py = ty + 6.5,
    ph = th - 13;
  k.hp(R(px, py, pw, ph, 4, o.rub || "#111213", 'stroke="#000" stroke-width=".8"'));
  if (o.tread) o.tread(k, px, py, pw, ph);
  else {
    const m = Math.floor((pw - 5) / 3.4),
      x0 = px + (pw - (m - 1) * 3.4) / 2;
    k.hp(
      rep(
        m,
        i =>
          L(x0 + i * 3.4, py + 3.5, x0 + i * 3.4, py + ph - 3.5, "#fff", 1.5, 'opacity=".12" stroke-linecap="round"') +
          L(x0 + i * 3.4 - 0.5, py + 3.5, x0 + i * 3.4 - 0.5, py + ph - 3.5, "#fff", 0.4, 'opacity=".28"')
      ),
      ...(o.tabs || []).map((t, i) =>
        t
          ? R(
              i ? px + pw - 9.5 : px + 1.5,
              py + ph * 0.3,
              8,
              ph * 0.4,
              1.6,
              "#1c1d1f",
              'stroke="#3c3d40" stroke-width=".6"'
            ) +
            T(i ? px + pw - 7 : px + 7, py + ph * 0.5, t, 3.7, o.tabc || "#c4c4c0", {
              rot: i ? 90 : -90,
              w: ph * 0.35,
              f: o.tabf || "a"
            })
          : ""
      )
    );
  }
  k.hp(S(`M${px + 3} ${py + 0.8}H${px + pw - 3}`, "#fff", 0.7, 'opacity=".3"'));
  if (o.screws !== 0)
    for (const x of [X + 1.2, X + w - 1.2])
      k.hp(C(x, ty + th * 0.6, 2, "#8c9096", 'stroke="#1c1d1f" stroke-width=".5"'));
}

/* ---------- the big boxes ---------- */
// amplifier-style leather handle, seen from the front: from x0 to x1, its feet at y, up tall
const strap = (k, x0, x1, y, up, c, ends) =>
  k.h(
    k.dim
      ? S(`M${x0} ${y}Q${(x0 + x1) / 2} ${y - up * 2} ${x1} ${y}`, k.g("", 0.36), 5)
      : S(`M${x0 + 1} ${y + 2}Q${(x0 + x1) / 2} ${y - up * 2 + 5} ${x1 + 1} ${y + 2}`, "#000", 5, 'opacity=".35"') +
          S(`M${x0} ${y}Q${(x0 + x1) / 2} ${y - up * 2} ${x1} ${y}`, c, 5.4, 'stroke-linecap="round"') +
          S(
            `M${x0 + 3} ${y - 2.4}Q${(x0 + x1) / 2} ${y - up * 2 - 1.2} ${x1 - 3} ${y - 2.4}`,
            "#fff",
            0.9,
            'opacity=".45"'
          ) +
          [x0, x1]
            .map(
              x =>
                R(x - 5, y - 3.6, 10, 7, 1.4, ends, 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
                C(x, y, 1.2, "#fff", 'opacity=".7"')
            )
            .join("")
  );

// the name plate on the heel of a Cry Baby: tall narrow letters in a white line, a word under them if the real one has it
const baby = (k, o = {}) => {
  const x = o.x ?? 100,
    y = o.y ?? 153,
    w = o.w || 74,
    h = o.sub ? 23 : 20;
  k.hp(
    o.plate === 0
      ? ""
      : R(x - w / 2, y, w, h, 1.4, "#0c0c0d", 'stroke="#000" stroke-width=".6"') +
          F(x - w / 2 + 1.5, y + 1.5, w - 3, h - 3, 0.8, INK, 0.8),
    W(o.f || "antonio-600", x, y + (o.sub ? 13.4 : 15), o.t || "cry baby", o.h || (o.sub ? 9 : 10.4), INK, {
      W: w - 18
    }),
    o.sub ? T(x, y + 19.4, o.sub, 3.2, INK, { f: o.sf || "a", w: w - 20 }) : ""
  );
};
// a small knob on the side of the base
const side = (k, s, v, o = {}) => k.stub(s, v, o.w || 10, o.len || 6.5, { c: o.c || "#1c1d1f", cap: o.cap });

/* the big rubber and steel echo knob, with its marks */
const dialed = (k, x, y, r, a, c, o = {}) => (
  k.hp(k.dial(x, y, r + 1.3, { n: 11, len: 1.3, w: 0.55, c })),
  k.knob(x, y, r, { a, ...o })
);

// three analog delays in one coat each: two big knobs, a small one between
const delay = (k, c, ink, sub, cap, l, more) =>
  compact(k, {
    c,
    ink,
    led: 0,
    name: "Delay",
    f: "aldrich-400",
    nh: 7.8,
    nx: 118,
    sub,
    sx: 140,
    sal: "e",
    sh: 3.4,
    face: (k, w) => {
      three(
        k,
        w,
        [
          [73, 43, 11.4, "REPEAT RATE", -34],
          [127, 43, 11.4, "INTENSITY", 24],
          [100, 54, 8.4, "ECHO", 4]
        ],
        cap,
        l
      );
      more?.(k);
    }
  });
// the two digital ones: white case, black panel, everything else in sky blue
const digital = (k, sub, third) => {
  const b = "#2f9fe0",
    w = "#f4f6f4";
  compact(k, {
    c: "#eceeec",
    ink: "#2389cc",
    panel: "#17181a",
    ph: 41,
    pink: w,
    knobs: [
      ["E.LEVEL", b, -30],
      ["F.BACK", b, 8],
      ["D.TIME", b, 24],
      ["MODE", b, -76]
    ],
    ky: 43.4,
    ly: 64.6,
    lt: "",
    name: "Digital Delay",
    f: "aldrich-400",
    nh: 6.4,
    nx: 125,
    nw: 60,
    sub,
    sx: 140,
    sal: "e",
    sh: 3.2,
    face: k => {
      k.p(
        // what MODE points at, joined to its knob by a fan of lines
        ...["S 50ms", "M 200ms", "L 800ms", "HOLD"].map(
          (t, i) =>
            T(119.6, 56.8 + i * 3.3, t, 1.7, w, { al: "e" }) + L(120.6, 56.2 + i * 3.3, 126.4, 51.6 + i * 1.2, w, 0.4)
        ),
        T(68, 57.4, "MIN    MAX", 1.7, w),
        T(60, 87, "MONO", 1.9, "#2389cc", { al: "s" }),
        third ? T(140, 87, "DIRECT OUT", 1.9, "#2389cc", { al: "e" }) : S("M75 76.6H88M88 76.6V84.6H75", "#2389cc", 0.6)
      );
    }
  });
};

// the tall reverb tank: a sloping lid with its controls sunk behind the strap, one wide grille in front
function tank(k, o) {
  const c = o.c || "#c9ae90",
    [g0, g1, g2, g3] = o.grille || ["#d7bd86", "#f0dcae", "#8f6c3c", "#5c4123"];
  k.shape(
    "M27 62Q28 58 33 58H167Q172 58 173 62L182 92V160Q182 165 177 165H23Q18 165 18 160V92Z",
    c,
    [18, 58, 164, 107],
    { floor: [100, 87, 170] }
  );
  k.skin("tolex");
  k.p(
    D("M27 62Q28 58 33 58H167Q172 58 173 62L181.4 90H18.6Z", "#fff", 'opacity=".2"'),
    L(18.6, 91.4, 181.4, 91.4, "#000", 1.4, 'opacity=".34"'),
    L(19, 90, 181, 90, "#fff", 1.1, 'opacity=".55"')
  );
  // the sunken brown panel
  k.hp(
    D("M52 62.4H148L151.4 76H48.6Z", "#000", 'opacity=".45"'),
    D("M53.6 64H146.4L149.4 75.4H50.6Z", o.panel || "#3b2416", 'stroke="#1c100a" stroke-width=".8"'),
    S("M53.8 64.4H146.2", "#000", 1.2, 'opacity=".6"'),
    ...[
      ["DWELL", 84],
      ["INPUT", 98],
      ["MIXER", 112],
      ["TONE", 126],
      ["OUTPUT", 140]
    ].map(([t, x]) => T(x, 74.4, t, 1.9, o.ink || "#ecdcbc"))
  );
  for (const [x, a] of [
    [84, -30],
    [112, 10],
    [126, 34]
  ])
    k.knob(x, 68.8, 4, { c: o.knob || "#2a1a11", a, l: "#f3e6c8", lw: 0.9 });
  k.sock(98, 69, 2.4, { io: "in" });
  k.sock(140, 69, 2.4, { io: "out" });
  k.toggle(57.6, 70, "u", 3, { r: 1.8 });
  k.led(67, 69.4, 1.8, "#ff3126", { bez: "#c9ccd0" });
  strap(k, 66, 134, 84, 5.4, o.strap || "#4a2c1b", "#c9ccd0");
  // the grille: wheat cloth in a narrow frame
  const gr = k.pat(
    "wh",
    6,
    6,
    R(0, 0, 6, 6, 0, g0) +
      R(0, 0, 3, 1.4, 0, g1) +
      R(3, 3, 3, 1.4, 0, g1) +
      R(3, 0.2, 3, 1.1, 0, g2) +
      R(0, 3.2, 3, 1.1, 0, g2) +
      L(0, 2.3, 6, 2.3, g3, 0.5) +
      L(0, 5.3, 6, 5.3, g3, 0.5) +
      L(4.5, 0, 4.5, 6, "#fff", 0.4, 'opacity=".3"')
  );
  k.hp(
    R(25, 97, 150, 62, 1.6, "#000", 'opacity=".4"'),
    R(27, 99, 146, 58, 1, gr),
    R(
      27,
      99,
      146,
      58,
      1,
      k.lg("gs", [
        [0, "#000", 0.42],
        [0.09, "#000", 0.06],
        [0.5, "#fff", 0.07],
        [1, "#000", 0.3]
      ])
    ),
    R(
      27,
      99,
      146,
      58,
      1,
      k.lg(
        "gt",
        [
          [0, "#fff", 0.16],
          [0.5, "#fff", 0],
          [1, "#000", 0.3]
        ],
        0,
        0,
        1,
        0
      )
    ),
    // the slanted plate, left blank
    at(
      48,
      112.6,
      R(-15, -4.6, 30, 9.2, 4.6, "#000", 'opacity=".4" transform="translate(.8 1.2)"') +
        R(-15, -4.6, 30, 9.2, 4.6, "#d9dcdf", 'stroke="#55585d" stroke-width=".6"') +
        R(-13, -2.8, 26, 5.6, 2.8, o.plate || "#6d3c22") +
        L(-11, -3.6, 9, -3.6, "#fff", 0.8, 'opacity=".9"'),
      -9
    )
  );
  for (const [x, y] of [
    [22.4, 96],
    [177.6, 96],
    [22.4, 160],
    [177.6, 160]
  ])
    k.screw(x, y, 1.9, x + y);
}

// the reverbs in the small case: a letter-size scale under each knob, squared thin name
const verb = (k, o) => {
  const w = o.pink || "#f1f1ec";
  compact(k, {
    ky: 44,
    ly: 65.4,
    lt: "",
    f: "aldrich-400",
    sal: "e",
    sx: 140,
    sh: 3.4,
    ph: 41,
    ...o,
    face: k => {
      k.p(
        ...[68.5, 89.5, 110.5].map(x => R(x - 7.6, 55, 15.2, 4.2, 0.6, w) + T(x, 58.2, "0      10", 2.3, o.panel)),
        ...o.modes.map((t, i) => T(131.5, 57 + i * 3, t, 1.9, w, { w: 19 }))
      );
      if (o.b)
        k.p(T(60, 86.8, "B / MONO", 1.9, "#f1f1ec", { al: "s" }), T(140, 86.8, "B", 1.9, "#f1f1ec", { al: "e" }));
    }
  });
};
// a word in tall rounded letters with a black edge
const grail = (x, y, t, h, w, c) =>
  W("antonio-600", x, y, t, h, c, { W: w, st: ["#16181a", h * 0.2] }) +
  W("antonio-600", x, y, t, h, c, { W: w, st: [c, h * 0.04] });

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

/* the first wah: a black crinkle base with a blank front, a chrome rocker, and ribbed rubber with a raised plate in the
   middle between two strips naming the jacks. The plate's chrome letters are the maker's name on the real one, so ours
   say what it is. tf moves the whole pedal over */
const clyde = (k, tf) => {
  rocker(k, { c: "#2b2c30", chrome: 1, skin: "hammer", y: 32, h: 146, th: 132, jy: 0.385 });
  k.hp(
    R(74, 63, 52, 53, 1.6, "#1a1b1c", 'stroke="#4b4c50" stroke-width=".9"'),
    R(
      74,
      63,
      52,
      53,
      1.6,
      k.lg(
        "cp",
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
    R(67, 66, 6.4, 47, 1, "#1a1b1c"),
    R(126.6, 66, 6.4, 47, 1, "#1a1b1c"),
    T(71.6, 89.5, "AMPLIFIER", 3.7, "#b9bbbe", { rot: -90, w: 42 }),
    T(128.4, 89.5, "INSTRUMENT", 3.7, "#b9bbbe", { rot: 90, w: 42 }),
    ...[87, 105].map(
      y =>
        W("holtwood-one-sc-400", 100.6, y + 0.8, "WAH", 12, "#000", { W: 42 }) +
        W("holtwood-one-sc-400", 100, y, "WAH", 12, "#e6e8ea", { W: 42 })
    )
  );
  if (tf) {
    k.body = k.body.replace(/\/>$/, ` transform="${tf}"/>`);
    for (const q of ["p", "h"]) k.lay[q] = `<g transform="${tf}">${k.lay[q]}</g>`;
    // and the parts one by one, for js/make.js
    k.tops.forEach(t =>
      Object.assign(t, { svg: `<g transform="${tf}">${t.svg}</g>`, x: move(t.x, 67), y: move(t.y, 100) })
    );
    if (k.edge) k.edge = `<g transform="${tf}">${k.edge}</g>`;
  }
};

const move = (v, to) => to + (v - 100) * 0.86;

export const ECHOES = {
  "wah-clyde-script": k => clyde(k),
  // from above the first version is the same pedal, and its base plate is what sets it apart, so that stands beside it.
  // The face on the plate's picture is left off
  "wah-clyde-pic": k => {
    clyde(k, "translate(67 100) scale(.86) translate(-100 -100)");
    // the wah stands to the left, so its sockets do too
    k.jacks.forEach(j => ((j[1] = move(j[1], 67)), (j[2] = move(j[2], 100))));
    k.floor = [98, 72, 171];
    const f = (x, y) =>
        C(x, y, 6.4, k.g("#0b0b0b", 0.4)) +
        (k.dim
          ? ""
          : C(x, y, 6.4, "none", 'stroke="#54565a" stroke-width=".9"') +
            C(x - 1.4, y - 1.6, 3.4, "#fff", 'opacity=".12"') +
            C(x, y, 3, k.metal(), 'stroke="#33353a" stroke-width=".5"') +
            L(x - 2.2, y - 1.2, x + 2.2, y + 1.2, "#3f4247", 1)),
      line = (y, w) => R(100 - w / 2, y, w, 1.7, 0.8, "#d9d2bd", 'opacity=".55"'),
      ink = "#6b5836",
      cream = "#f0e6c8";
    k.u(
      `<g transform="translate(135.5 99) rotate(6) scale(.86) translate(-100 -103)">`,
      k.dim ? "" : R(62.4, 34, 78, 146, 10, "#000", 'opacity=".3"'),
      R(61, 30, 78, 146, 10, k.g("#1b1b1e", 0.3)),
      k.dim
        ? ""
        : R(61, 30, 78, 146, 10, k.fill("speck")) +
            R(
              61,
              30,
              78,
              146,
              10,
              k.lg(
                "bp",
                [
                  [0, "#fff", 0.2],
                  [0.4, "#fff", 0],
                  [1, "#000", 0.25]
                ],
                0,
                0,
                1,
                1
              )
            ) +
            F(61.6, 30.6, 76.8, 144.8, 9.4, "#7a7c81", 1.2) +
            W("holtwood-one-sc-400", 100, 45, "WAH-WAH", 7.2, cream, { W: 58 }) +
            W("holtwood-one-sc-400", 100, 57, "PEDAL", 6.6, cream, { W: 34 }) +
            R(76, 67.5, 48, 59, 1, "#efe3c2") +
            O(100, 97, 19.6, 25, "#d9c99c", 'opacity=".55"') +
            O(100, 97, 19.6, 25, "none", `stroke="${ink}" stroke-width="1"`) +
            TRUMPET +
            F(78.6, 70.1, 42.8, 53.8, 0, ink, 0.7) +
            line(134, 46) +
            line(140, 38) +
            line(146, 42) +
            line(152, 24),
      f(71.5, 55) + f(128.5, 55) + f(71, 163) + f(129, 163),
      `</g>`
    );
  },
  // the first American-made one: no chrome, everything in dark hammered paint, a big bordered name plate on the heel
  "wah-to-cb": k => {
    rocker(k, { c: "#34363a", rc: "#3a3c41", skin: "hammer", y: 30, h: 150, th: 124, ty: 18, tabs: [] });
    k.hp(
      R(61, 153, 78, 21, 1.6, "#0c0c0d", 'stroke="#000" stroke-width=".6"'),
      F(62.6, 154.6, 74.8, 17.8, 1, INK, 0.9),
      W("antonio-600", 100, 168.6, "cry baby", 11, INK, { W: 58 })
    );
  },

  // the tape echo in its olive case: deck on the left, the cable's bay on the right
  "dly-echoplex": k => {
    const d = "#23241f";
    k.case(24, 24, 152, 154, 5, "#62654a");
    k.skin("tolex");
    k.p(
      // the lid's rim and catches
      F(27, 27, 146, 148, 3, "#000", 1, 'opacity=".45"'),
      F(28, 28, 145, 147, 3, "#fff", 0.7, 'opacity=".25"'),
      // the bay for the mains cable
      R(145, 31, 25, 141, 2, "#26271d"),
      R(
        145,
        31,
        25,
        141,
        2,
        k.lg(
          "by",
          [
            [0, "#000", 0.55],
            [0.3, "#000", 0],
            [1, "#fff", 0.1]
          ],
          0,
          0,
          1,
          0
        )
      ),
      S(
        "M152 44C166 48 150 58 163 64S149 78 163 86S150 100 162 108S150 124 161 130V150",
        "#4d4c45",
        3.4,
        'stroke-linecap="round"'
      ),
      S("M152 44C166 48 150 58 163 64S149 78 163 86S150 100 162 108S150 124 161 130V150", "#fff", 0.7, 'opacity=".22"')
    );
    // the deck
    k.hp(
      R(31, 31, 112, 141, 2, "#000", 'opacity=".4"'),
      R(30, 30, 112, 141, 2, "#c5c8c8"),
      R(30, 30, 112, 141, 2, k.fill("brush")),
      R(
        30,
        30,
        112,
        141,
        2,
        k.lg(
          "dk",
          [
            [0, "#fff", 0.35],
            [0.5, "#fff", 0],
            [1, "#000", 0.2]
          ],
          0,
          0,
          1,
          1
        )
      ),
      // the slot the playback head slides along
      R(38, 43, 96, 5.4, 2.4, "#17181a", 'stroke="#fff" stroke-opacity=".5" stroke-width=".6"'),
      rep(13, i => L(42 + i * 7.3, 50.4, 42 + i * 7.3, i % 3 ? 52.4 : 54, d, 0.6)),
      T(46, 40, "SHORT", 2.4, d),
      T(126, 40, "LONG", 2.4, d),
      T(80, 40, "ECHO DELAY", 2.8, d),
      // the clear cartridge: loops of tape between two hubs
      R(39, 57, 94, 47, 23.5, "#000", 'opacity=".25"'),
      R(38, 55.4, 94, 47, 23.5, "#dfe6e6", 'opacity=".55" stroke="#6b7274" stroke-width="1.2"'),
      R(42, 59.4, 86, 39, 19.5, "none", 'stroke="#5a3a22" stroke-width="5.4"'),
      R(42, 59.4, 86, 39, 19.5, "none", 'stroke="#8c6340" stroke-width=".6" stroke-dasharray="26 3"'),
      R(48, 65.4, 74, 27, 13.5, "none", 'stroke="#75502f" stroke-width="1.6"'),
      S("M44 72Q48 58 62 58H98", "#fff", 1.8, 'opacity=".75" stroke-linecap="round"')
    );
    for (const x of [64, 106])
      k.hp(
        C(x, 79, 7.6, "#e9eceb", 'stroke="#5b6163" stroke-width=".9"'),
        C(x, 79, 3, "#33363a"),
        rep(3, i => L(x, 79, x + 6.6 * Math.cos(i * 2.094), 79 + 6.6 * Math.sin(i * 2.094), "#5b6163", 1))
      );
    // the head on its slider
    k.pad(102, 38.4, 12, 14.6, 1.6, "#1d1e20");
    k.hp(L(108, 40.4, 108, 51, INK, 1.2));
    // the ringed capitals
    k.p();
    k.hp(
      ...[..."ECHOPLEX"].map((q, i) => {
        const x = 41.6 + i * 12.7;
        return (
          C(x, 115, 7.4, "none", `stroke="${d}" stroke-width=".55" opacity=".7"`) +
          C(x, 115, 6, "none", `stroke="${d}" stroke-width=".45" opacity=".5"`) +
          W("archivo-black-400", x, 118.6, q, 7.4, d, { skew: 10, w: 9.4, st: ["#c5c8c8", 1.2] })
        );
      }),
      // the boxed row of controls
      F(35, 126, 102, 40, 1.4, d, 0.8),
      L(72, 126, 72, 166, d, 0.7),
      L(104, 126, 104, 166, d, 0.7),
      T(53.5, 132, "REPEATS", 2.8, d),
      T(88, 132, "RECORDING", 2.4, d, { w: 26 }),
      T(120.5, 132, "VOLUME", 2.8, d),
      T(88, 162, "ECHO", 2.6, d)
    );
    k.sock(40, 161.4, 3, { io: "in" });
    k.sock(67, 161.4, 3, { io: "out" });
    k.knob(53.5, 148.6, 11, { s: "c", c: "#ece5cf", l: "#222", a: -44 });
    k.knob(120.5, 148.6, 11, { s: "c", c: "#ece5cf", l: "#222", a: 18 });
    k.led(88, 143, 3.6, "#ffab2e");
    k.toggle(88, 153, "u", 4, { r: 2.8 });
    for (const [x, y] of [
      [34, 34],
      [138, 34],
      [34, 167.6],
      [138, 167.6]
    ])
      k.screw(x, y, 1.9, x * y);
  },
  // from the black-panelled valve ones: tape running up to the right over four heads, a loop of cream round the controls
  "dly-copicat": k => {
    const w = "#efe6cd";
    k.case(18, 42, 164, 128, 4, "#8f8f88");
    k.skin("tolex");
    // its output is a lead that comes out of the bay
    k.plug("l", 18, 104, "out");
    k.p(
      R(23, 47, 154, 118, 2, "#101114"),
      R(24, 48, 22, 116, 1.4, "#274a86"),
      S("M30 54C44 60 28 70 40 78S28 92 40 100S30 118 38 126V150", "#d8d3c2", 3, 'stroke-linecap="round" opacity=".9"')
    );
    k.hp(
      R(47.6, 48.6, 128, 115, 1.6, "#15171c", 'stroke="#000" stroke-width=".7"'),
      R(
        47.6,
        48.6,
        128,
        115,
        1.6,
        k.lg(
          "cp",
          [
            [0, "#fff", 0.2],
            [0.35, "#fff", 0.02],
            [0.55, "#fff", 0.1],
            [1, "#000", 0.2]
          ],
          0,
          0,
          1,
          1
        )
      )
    );
    // the tape: round the arm's rollers, over the heads and back
    k.hp(
      S(
        "M58.6 59.4L58.6 100.6Q80 112 98 108T140 94.6L154 85.4M62 57.8L153 79.6",
        "#6a4527",
        1.7,
        'stroke-linejoin="round"'
      ),
      S("M58.6 59.4L58.6 100.6Q80 112 98 108T140 94.6L154 85.4M62 57.8L153 79.6", "#c79a6a", 0.4, 'opacity=".8"'),
      R(56.6, 53.6, 11, 53, 5.5, "#000", 'opacity=".5"'),
      R(55.6, 52, 11, 53, 5.5, "#33363c", 'stroke="#000" stroke-width=".6"'),
      S("M57 98V58Q57 53.4 61 53.4", "#fff", 0.9, 'opacity=".5"')
    );
    for (const y of [59, 98.6])
      k.hp(C(61, y, 5.2, k.metal(), 'stroke="#222" stroke-width=".6"'), C(61, y, 1.6, "#222"));
    k.hp(C(154, 82, 5, k.metal(), 'stroke="#222" stroke-width=".6"'), C(154, 82, 1.7, "#222"));
    [
      [80, 105.4, 4],
      [99, 104, -8],
      [117, 99.4, -17],
      [134, 92.6, -23]
    ].forEach(([x, y, a]) =>
      k.hp(
        at(
          x,
          y,
          R(-6, -5, 12, 10, 1, "#000", 'opacity=".45" transform="translate(.8 1.2)"') +
            R(-6, -5, 12, 10, 1, "#e5dfcb", 'stroke="#5d5847" stroke-width=".5"') +
            R(-3.4, -5, 6.8, 10, 0.4, k.metal()) +
            C(-4.8, 0, 0.7, "#333") +
            C(4.8, 0, 0.7, "#333"),
          a
        )
      )
    );
    // the red plug that sets the mains voltage
    k.pad(101, 56.6, 14, 9, 2, "#d3222a");
    k.hp(T(108, 54.6, "MAINS", 2, w));
    // the loop of print round the controls, and the boxed name
    k.hp(
      S("M80 143.6H60Q51.6 143.6 51.6 134.6T60 125.6H164Q172 125.6 172 134.6T164 143.6H146", w, 1.3),
      R(71, 143, 80, 14.6, 7.3, "#15171c", `stroke="${w}" stroke-width="1.3"`),
      W("anton-400", 113, 154.4, "COPICAT", 8.4, w, { al: "s", W: 32 })
    );
    [0, 1, 2].forEach(i => k.pad(77 + i * 11, 146, 10, 8.4, 1, "#efe6cd"));
    k.toggle(60, 134.6, "u", 5.4, { r: 3.2 });
    k.led(69, 134.6, 2, "#ff3126");
    [80, 98.6, 117.2, 135.8].forEach((x, i) =>
      k.knob(x, 134.6, 7.2, { s: "d", sk: "#efe6cd", c: "#d9ccaa", l: "#26221a", a: [-60, -20, 24, 50][i] })
    );
    k.sock(150, 134.6, 4.2);
    k.sock(162, 134.6, 4.2, { io: "in" });
    k.hp(T(156, 122.8, "INPUTS", 2, w), T(108, 122.8, "GAIN    REVERB    GAIN", 2, w));
    for (const [x, y] of [
      [51.4, 52.4],
      [171.8, 52.4],
      [171.8, 114]
    ])
      k.screw(x, y, 1.6, x + y);
  },
  // gold-green lid over a glossy black panel, seen a little from the front
  "dly-echorec": k => {
    const g = "#e0bd62",
      c = "#a5a13a";
    k.shape(
      "M29 52Q30 47 36 47H164Q170 47 171 52L181 100V163Q181 168 176 168H24Q19 168 19 163V100Z",
      c,
      [19, 47, 162, 121],
      { floor: [100, 84, 173] }
    );
    k.skin("flake", { op: 0.5 });
    // its sockets are in a row along the right end, the inputs nearer the front
    k.plug("r", 181, 142, "in");
    k.plug("r", 181, 116, "out");
    k.p(
      // the lid's top and its front edge
      D("M29 52Q30 47 36 47H164Q170 47 171 52L179.6 93H20.4Z", "#fff", 'opacity=".2"'),
      D(
        "M33 53Q34 50 38 50H162Q166 50 167 53L174 87H26Z",
        k.lg(
          "li",
          [
            [0, "#fff", 0.32],
            [0.5, "#fff", 0],
            [1, "#000", 0.16]
          ],
          0,
          0,
          1,
          1
        )
      ),
      R(19.6, 93, 160.8, 8, 0, "#000", 'opacity=".18"'),
      L(20, 93, 180, 93, "#fff", 1, 'opacity=".6"'),
      L(19, 101.6, 181, 101.6, "#000", 1.4, 'opacity=".55"')
    );
    k.hp(
      R(35, 105, 130, 57, 2, "#0d0e10", 'stroke="#000" stroke-width=".8"'),
      R(
        35,
        105,
        130,
        57,
        2,
        k.lg(
          "gl",
          [
            [0, "#fff", 0.26],
            [0.3, "#fff", 0.03],
            [0.55, "#fff", 0.1],
            [0.6, "#fff", 0]
          ],
          0,
          0,
          1,
          1
        )
      ),
      F(37, 107, 126, 53, 1.4, g, 0.5, 'opacity=".6"'),
      // the name in open gold capitals
      W("jost-700", 159, 118.4, "ECHOREC", 6.6, "#0d0e10", { al: "e", W: 45, st: [g, 1.3] })
    );
    // three cream keys
    [0, 1, 2].forEach(i => k.pad(80.6 + i * 10, 110.6, 9.4, 7, 0.8, "#efe4c3"));
    // its cheeks, screwed on at the ends
    for (const x of [23, 168]) {
      k.hp(
        R(x, 106, 9, 55, 2, shade(c, 0.12), 'stroke="#000" stroke-opacity=".4" stroke-width=".6"'),
        L(x + 1, 108, x + 1, 159, "#fff", 0.8, 'opacity=".5"')
      );
      k.screw(x + 4.5, 111, 1.9, x);
      k.screw(x + 4.5, 156, 1.9, x + 40);
    }
    k.hp(
      C(100, 134.6, 6.4, "#1b2a22", `stroke="${g}" stroke-width=".7"`),
      C(100, 134.6, 8.6, "#27e2a0", 'opacity=".22"'),
      C(
        100,
        134.6,
        5,
        k.rg(
          "ey",
          [
            [0, "#c9ffe6"],
            [0.5, "#34e0a2"],
            [1, "#0d7a57"]
          ],
          0.5,
          0.45,
          0.6
        )
      ),
      T(100, 148.6, "LEVEL", 1.9, g)
    );
    [
      ["INPUT", 46, -50],
      ["LENGTH", 64, 10],
      ["VOLUME", 82, 40],
      ["TONE", 118, -20],
      ["SELECTOR", 136, 20],
      ["SWITCH", 154, 60]
    ].forEach(([t, x, a]) => {
      k.hp(
        k.dial(x, 134.6, 8.8, { n: 9, len: 1.2, w: 0.6, c: g }),
        C(x, 134.6, 8.8, "none", `stroke="${g}" stroke-width=".35" opacity=".8"`),
        T(x, 148.6, t, 1.9, g, { w: 16 }),
        L(x - 5, 151.6, x + 5, 151.6, g, 0.4, 'opacity=".7"')
      );
      k.knob(x, 134.6, 7.4, { s: "p", a, l: "#f5efd8" });
      k.hp(
        C(x, 134.6, 4, "#efe4c3", 'stroke="#000" stroke-opacity=".5" stroke-width=".5"'),
        rep(5, i => C(x + 2.3 * Math.cos(i * 1.257), 134.6 + 2.3 * Math.sin(i * 1.257), 0.45, "#6b6247"))
      );
    });
  },
  "dly-re201": k => {
    const g = "#3d6d49",
      d = "#17181a",
      st = [
        [0, "#eef0f1"],
        [0.45, "#b7bbbf"],
        [0.55, "#c9cccf"],
        [1, "#d9dcde"]
      ];
    k.case(12, 54, 176, 110, 5, "#1d1e20");
    k.skin("tolex");
    k.hp(
      R(16, 57.6, 168, 13, 1, k.lg("s1", st), 'stroke="#000" stroke-opacity=".5" stroke-width=".5"'),
      W("michroma-400", 22, 66.6, "SPACE ECHO", 5, d, { al: "s", W: 58, st: [d, 0.3] }),
      T(178, 66.4, "RE-201", 4.4, d, { al: "e", f: "b" }),
      R(16, 73, 52, 64, 1.2, "#111214", 'stroke="#fff" stroke-opacity=".25" stroke-width=".5"'),
      R(70, 73, 44, 64, 1.2, g, 'stroke="#fff" stroke-opacity=".3" stroke-width=".5"'),
      R(116, 73, 68, 64, 1.2, g, 'stroke="#fff" stroke-opacity=".3" stroke-width=".5"'),
      R(
        70,
        73,
        114,
        64,
        1.2,
        k.lg("pn", [
          [0, "#fff", 0.16],
          [0.4, "#fff", 0],
          [1, "#000", 0.2]
        ])
      ),
      // the level meter
      R(20, 78, 29, 20, 1.4, "#24272a", 'stroke="#8c9095" stroke-width=".8"'),
      S("M24 92Q34.5 81.6 45 92", "#7fd3a0", 0.8),
      S("M39.6 87.7Q42.6 89.4 45 92", "#ff4a3a", 1.6),
      L(34.5, 96, 31, 85.6, INK, 0.7),
      T(27, 96.4, "VU", 2, "#7fd3a0"),
      T(59, 80.4, "PEAK", 2.2, INK),
      T(24.6, 106.6, "MIC", 2.2, INK),
      T(42, 106.6, "MIC", 2.2, INK),
      T(59.4, 106.6, "INST", 2.2, INK),
      T(42, 131.6, "VOLUME", 2.8, INK),
      T(92, 79.8, "MODE SELECTOR", 2.7, INK),
      rep(12, i => {
        const z = ((-140 + i * 25.4) * Math.PI) / 180;
        return T(92 + Math.sin(z) * 17.4, 106 - Math.cos(z) * 17.4 + 0.9, String(i + 1), 2.3, INK);
      }),
      T(80.4, 131.6, "REPEAT", 2, INK),
      T(103.6, 131.6, "REVERB", 2, INK),
      T(175.4, 128, "POWER", 1.8, INK)
    );
    k.led(59, 86, 2.6);
    k.led(175.4, 122.6, 1.7);
    for (const [x, a] of [
      [24.6, -30],
      [42, 10],
      [59.4, 40]
    ])
      (k.hp(k.dial(x, 117, 7.4, { n: 9, len: 1.1, w: 0.5 })), k.knob(x, 117, 6.4, { s: "m", a }));
    k.hp(k.dial(92, 106, 12.6, { n: 12, len: 1.6, w: 0.7 }));
    k.knob(92, 106, 11.6, { s: "m", a: -64 });
    [
      ["BASS", 126, 88],
      ["TREBLE", 145, 88],
      ["REVERB VOL.", 164, 88],
      ["REPEAT RATE", 126, 117],
      ["INTENSITY", 145, 117],
      ["ECHO VOL.", 164, 117]
    ].forEach(([t, x, y], i) => {
      k.hp(T(x, y - 9.6, t, 2.1, INK, { w: 17 }), k.dial(x, y, 7.6, { n: 11, len: 1.1, w: 0.5 }));
      k.knob(x, y, 6.6, { s: "m", a: [-20, 14, 30, -50, 4, 38][i] });
    });
    // the steel strip of sockets
    k.hp(
      R(16, 139.6, 168, 21, 1, k.lg("s1", st), 'stroke="#000" stroke-opacity=".5" stroke-width=".5"'),
      ...[
        ["MIC", 27],
        ["MIC", 43],
        ["INST", 59],
        ["LEVEL", 79],
        ["H M L", 101],
        ["P.A.", 122],
        ["OUTPUT", 146],
        ["FOOT SW", 169]
      ].map(([t, x]) => T(x, 145.4, t, 2, d))
    );
    for (const x of [27, 43, 59, 122, 169]) k.sock(x, 152.6, 4.2, { io: x === 59 && "in" });
    k.hp(C(146, 152.6, 6.2, "none", 'stroke="#d42626" stroke-width="1.3"'));
    k.sock(146, 152.6, 4.2, { io: "out" });
    k.slide(69, 150.6, 20, 4.2, 0.4);
    k.slide(93, 150.6, 16, 4.2, 0.5);
  },
  // the five-knob one: black corner on a steel box, stencilled name
  "dly-dmm": k => {
    const w = "#dcdedf";
    k.case(22, 40, 156, 123, 4, "#cbcdca");
    k.skin("brush");
    for (const x of [78, 104, 130]) k.jack("t", x);
    k.u(
      k.dim
        ? ""
        : R(46, 34, 8, 8, 1, "#33353a") +
            R(48, 32, 4, 5, 0.6, "#111") +
            R(153, 34, 8, 8, 1, "#33353a") +
            R(155, 32, 4, 5, 0.6, "#111")
    );
    k.p(
      D("M27.6 57Q27.6 51.4 32.4 54.6L139 134.4V153Q139 158 134 158H32.6Q27.6 158 27.6 153Z", "#161617"),
      ...[
        ["POWER", 50],
        ["ECHO OUT", 78],
        ["DIRECT OUT", 104],
        ["INPUT", 130],
        ["CHORUS VIBRATO", 157]
      ].map(([t, x]) => T(x, 49, t, 2.4, RED, { w: 23 })),
      T(79, 89.6, "ECHO/CHORUS/VIBRATO", 3.4, RED, { rot: 36.8, f: "b" }),
      W("archivo-black-400", 31.6, 104.6, "DELUXE", 9.4, RED, { al: "s", W: 41, st: ["#f3efe6", 1.1] }),
      W("allerta-stencil-400", 31.6, 124.6, "MEMORY", 12.6, w, { al: "s", W: 71 }),
      W("allerta-stencil-400", 61, 141.6, "MAN", 12.6, w, { al: "s", W: 40 }),
      T(119, 87.6, "LEVEL", 2.7, RED),
      T(157, 87.6, "BLEND", 2.7, RED),
      T(157, 122.4, "FEEDBACK", 2.7, RED),
      T(157, 157.8, "DELAY", 2.7, RED),
      T(119, 157.6, "CHORUS/VIBRATO", 2.4, w, { w: 34 }),
      T(119, 101.6, "OVERLOAD", 2.3, RED)
    );
    [
      [119, 70, -20],
      [157, 70, 12],
      [157, 104.6, -48],
      [157, 140, 30],
      [119, 140, 8]
    ].forEach(([x, y, a]) => {
      k.p(
        S(`M${x - 9.4} ${y + 9.4}A13.3 13.3 0 1 1 ${x + 9.4} ${y + 9.4}`, RED, 0.8),
        k.dial(x, y, 13.3, { from: -135, to: 135, n: 11, len: 1.9, w: 0.8, c: RED })
      );
      k.knob(x, y, 10.2, { s: "k", a });
    });
    k.led(50, 57, 2.5);
    k.led(119, 95, 2.3);
    k.foot(47, 141, 8.6);
    for (const [x, y] of [
      [27, 45],
      [173, 45]
    ])
      k.screw(x, y, 1.8, x);
  },

  // one wide grille in a pale case, seen a little from above, the controls sunk in the top behind the handle
  "rv-6g15": k => tank(k, {}),
  "rv-voxer": k => {
    const c = "#c0a37a";
    k.case(16, 50, 168, 120, 6, c);
    k.skin("tolex");
    k.hp(
      // the panel, sunk in the top
      R(39, 54, 122, 17, 2.4, "#000", 'opacity=".4"'),
      R(40, 55, 120, 15.4, 2, "#17181a", 'stroke="#d9b95f" stroke-width=".7"'),
      rep(4, i => R(20 + i * 4, 56, 2.2, 12, 1, "#8a6a2c") + R(165 + i * 4, 56, 2.2, 12, 1, "#8a6a2c")),
      // white piping round the whole front
      F(22, 77, 156, 87, 2.4, "#f4efe0", 2),
      R(23.6, 78.6, 152.8, 11, 0.6, "#d9c39c"),
      L(23.6, 90, 176.4, 90, "#d9b95f", 1.4)
    );
    const dia = k.pat(
      "di",
      11,
      15,
      R(0, 0, 11, 15, 0, "#4b2f1f") +
        S("M5.5 0L11 7.5L5.5 15L0 7.5Z", "#c04a32", 1.5) +
        S("M5.5 3.4L8.5 7.5L5.5 11.6L2.5 7.5Z", "#8f5a37", 1) +
        S("M5.5 0L11 7.5L5.5 15L0 7.5Z", "#e9b48c", 0.35, 'opacity=".8"')
    );
    k.hp(
      R(23.6, 91, 152.8, 71.4, 0.6, dia),
      R(
        23.6,
        91,
        152.8,
        71.4,
        0.6,
        k.lg("gs", [
          [0, "#000", 0.5],
          [0.08, "#000", 0.05],
          [0.6, "#fff", 0.05],
          [1, "#000", 0.34]
        ])
      ),
      R(
        23.6,
        91,
        152.8,
        71.4,
        0.6,
        k.lg(
          "gt",
          [
            [0, "#fff", 0.14],
            [0.5, "#fff", 0],
            [1, "#000", 0.3]
          ],
          0,
          0,
          1,
          0
        )
      )
    );
    k.led(48, 62.8, 1.9);
    k.sock(62, 62.8, 2.4, { io: "out" });
    for (const [x, a] of [
      [118, -30],
      [128, 6],
      [138, 24],
      [148, 40]
    ])
      k.knob(x, 62.6, 4.2, { c: "#efe9da", a, l: "#2a2622", lw: 1 });
    k.sock(157, 62.8, 2.2, { io: "in" });
    // the thick moulded grip stands in front of the panel
    k.h(
      k.dim
        ? R(76, 62, 40, 9, 4.5, k.g("", 0.4))
        : D(
            "M72 75Q70 61 80 60H110Q120 61 118 75H111Q112 67.6 106 67.4H84Q78 67.6 79 75Z",
            "#000",
            'opacity=".4" transform="translate(1.4 2)"'
          ) +
            D(
              "M72 75Q70 61 80 60H110Q120 61 118 75H111Q112 67.6 106 67.4H84Q78 67.6 79 75Z",
              "#2b2320",
              'stroke="#000" stroke-width=".7"'
            ) +
            S("M74.6 70Q74 62.4 81 62H109", "#fff", 1.1, 'opacity=".45" stroke-linecap="round"')
    );
  },
  "rv-gramp": k => {
    const d = "#1d1e20";
    k.case(9, 84, 182, 70, 4, "#a9ad9a", { floor: [100, 88, 159] });
    k.skin("tolex");
    k.hp(
      // the lid's front edge, the black band with its sockets, the white panel and the black foot
      L(9, 97, 191, 97, "#000", 1.2, 'opacity=".45"'),
      R(15, 98, 170, 51, 1.4, "#131416", 'stroke="#000" stroke-width=".6"'),
      R(18, 107.6, 164, 32, 0.8, "#e9e8e0"),
      R(
        18,
        107.6,
        164,
        32,
        0.8,
        k.lg(
          "wp",
          [
            [0, "#fff", 0.5],
            [0.6, "#fff", 0],
            [1, "#000", 0.14]
          ],
          0,
          0,
          1,
          1
        )
      ),
      T(31, 114.4, "POWER", 2.2, d),
      T(106, 114.4, "REVERBERATE", 2.4, d),
      T(127, 132.6, "OVERLOAD", 1.9, d),
      T(146, 114.4, "AUX.", 2.4, d),
      T(169, 114.4, "MIC.", 2.4, d),
      S("M106 116V113M97 137H178M97 137V131M178 137V131", d, 0.4),
      T(58, 136, "REVERBERATION UNIT TYPE 636", 2.1, d, { w: 62 })
    );
    for (const x of [94, 104, 130, 140, 164, 174]) k.sock(x, 102.8, 2.7, { io: { 94: "out", 140: "in" }[x] });
    k.toggle(31, 123, "u", 6, { r: 3.4 });
    k.led(127, 125.4, 1.9);
    for (const [x, a] of [
      [106, -30],
      [146, 8],
      [169, 32]
    ])
      (k.hp(k.dial(x, 125, 7.6, { n: 11, len: 1.2, w: 0.6, c: d })), k.knob(x, 125, 6.8, { s: "m", a }));
    // a flat strap handle with leather ends, and side catches
    k.h(
      k.dim
        ? R(62, 86, 76, 6, 3, k.g("", 0.36))
        : R(63.4, 89.6, 76, 6, 3, "#000", 'opacity=".35"') +
            D("M66 91.6Q100 84 134 91.6V95.4Q100 88.6 66 95.4Z", "#d5d4c8", 'stroke="#55564c" stroke-width=".6"') +
            R(60, 88.6, 14, 7.4, 1.6, "#5d3323", 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
            R(126, 88.6, 14, 7.4, 1.6, "#5d3323", 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
            C(64, 92.4, 1, "#e8e2cf") +
            C(136, 92.4, 1, "#e8e2cf")
    );
  },
  "rv-prem90": k => {
    const c = "#5a3a2c",
      t = "#c79f55",
      r = "#a51f2c";
    k.shape(
      "M18 78Q19 74 24 74H176Q181 74 182 78L187 94V150Q187 155 182 155H18Q13 155 13 150V94Z",
      c,
      [13, 74, 174, 81],
      { floor: [100, 88, 160] }
    );
    k.skin("tolex");
    k.p(
      D("M18 78Q19 74 24 74H176Q181 74 182 78L186.6 93H13.4Z", "#fff", 'opacity=".13"'),
      L(13.4, 94, 186.6, 94, "#000", 1.2, 'opacity=".5"'),
      R(13.4, 100, 173.2, 40, 0, t),
      R(13.4, 100, 173.2, 40, 0, k.fill("tolex"), 'opacity=".5"'),
      L(13.4, 100, 186.6, 100, "#f3dc9e", 1.1),
      L(13.4, 140, 186.6, 140, "#f3dc9e", 1.1),
      // narrow capitals climbing to the right, with the sweep that ran under the maker's script
      S("M42 129.6Q66 136 96 126.4", r, 2, 'stroke-linecap="round"'),
      W("barlow-condensed-700", 122, 125, "REVERBERATION", 12.6, r, { W: 98, rot: -4 })
    );
    // the little panel in the top: a red knob and a white one
    k.hp(
      D("M134 77.6H172L174.6 91H131.4Z", "#d3b566", 'stroke="#3a2417" stroke-width="1"'),
      D(
        "M134 77.6H172L174.6 91H131.4Z",
        k.lg("pp", [
          [0, "#000", 0.35],
          [0.4, "#000", 0]
        ])
      )
    );
    k.sock(139.6, 84.6, 2.4, { io: "out" });
    k.sock(147, 84.6, 2.4, { io: "in" });
    const tall = (x, col) =>
      k.h(
        k.dim
          ? R(x - 4.6, 72, 9.2, 15, 2, k.g("", 0.4))
          : O(x + 1, 87.6, 5.6, 2.6, "#000", 'opacity=".4"') +
              R(x - 4.6, 72, 9.2, 15, 1.8, col, 'stroke="#000" stroke-opacity=".5" stroke-width=".6"') +
              rep(4, i => L(x - 3 + i * 2, 74, x - 3 + i * 2, 86, "#000", 0.5, 'opacity=".25"')) +
              R(
                x - 4.6,
                72,
                9.2,
                15,
                1.8,
                k.lg(
                  "tk",
                  [
                    [0, "#fff", 0.45],
                    [0.4, "#fff", 0],
                    [1, "#000", 0.3]
                  ],
                  0,
                  0,
                  1,
                  0
                )
              ) +
              O(x, 72.6, 4.4, 1.7, "#fff", 'opacity=".55"')
      );
    tall(156, "#c3202b");
    tall(167.6, "#f1ead9");
    strap(k, 76, 122, 80, 8, "#6b4028", "#c4a45c");
    // the copper footswitch rests on the lid
    k.h(
      k.dim
        ? O(42, 78, 17, 9, k.g("", 0.4))
        : S("M58 82C66 84 66 92 60 94S30 92 24 97", "#2b2320", 1.7, 'stroke-linecap="round"') +
            O(43, 82.4, 18, 7, "#000", 'opacity=".4"') +
            D(
              "M24 80C24 71 32 66.4 42 66.4S60 71 60 80Q51 85.4 42 85.4T24 80Z",
              "#a9623c",
              'stroke="#4d2715" stroke-width=".8"'
            ) +
            D(
              "M24 80C24 71 32 66.4 42 66.4S60 71 60 80Q51 85.4 42 85.4T24 80Z",
              k.lg(
                "cu",
                [
                  [0, "#ffd9bb", 0.75],
                  [0.35, "#fff", 0],
                  [1, "#2b1207", 0.45]
                ],
                0.1,
                0,
                0.8,
                1
              )
            ) +
            O(42, 67.4, 5.4, 2.4, "#7c4324") +
            R(39, 62.4, 6, 5, 1.4, "#d9dcdf", 'stroke="#33353a" stroke-width=".5"')
    );
  },
  "rv-rv2": k =>
    compact(k, {
      c: "#4a4d53",
      panel: "#1a1b1d",
      ph: 40,
      knobs: [
        ["E.LEVEL", "#efe6cf", -34, "#26231d"],
        ["PRE EQ", "#efe6cf", 0, "#26231d"],
        ["TIME", "#efe6cf", 20, "#26231d"],
        ["MODE", "#efe6cf", -70, "#26231d"]
      ],
      name: ["Digital", "Reverb"],
      k: [0.72, 1],
      nx: 118,
      lh: 8,
      f: "aldrich-400",
      nh: 7,
      sub: "RV-2",
      sx: 140,
      sal: "e",
      sh: 3.6,
      jacks: 1,
      face: (k, w) => k.p(T(60, 84.8, "B", 2.3, w))
    }),
  "wah-v846": k => {
    rocker(k, { c: "#73777c", chrome: 1, skin: "hammer", y: 32, h: 146, th: 130, jy: 0.385 });
    // the ribs stop round a smooth middle, where the maker's name was moulded
    k.hp(
      R(76, 70, 48, 26, 2, "#131415", 'stroke="#2e3033" stroke-width=".8"'),
      L(77.4, 71, 122.6, 71, "#fff", 0.6, 'opacity=".25"')
    );
    k.hp(W("rye-400", 100, 168.4, "WAH WAH", 7, "#e8e5d8", { W: 46 }));
  },
  "wah-v846hw": k => {
    rocker(k, { c: "#1f2022", chrome: 1, skin: "hammer", y: 32, h: 146, th: 126, jy: 0.385 });
    k.hp(
      R(76, 68, 48, 26, 2, "#131415", 'stroke="#2e3033" stroke-width=".8"'),
      R(64, 155.6, 72, 17, 1.2, k.metal(), 'stroke="#000" stroke-opacity=".6" stroke-width=".7"'),
      F(65.4, 157, 69.2, 14.2, 0.8, "#3b3d41", 0.4),
      W("petit-formal-script-400", 100, 162.8, "Hand wired", 4, "#1d1e20", { w: 40 }),
      W("petit-formal-script-400", 100, 169.4, "Wah-Wah Pedal", 4.6, "#1d1e20", { w: 60 })
    );
  },
  "wah-jen-cb": k => {
    rocker(k, {
      c: "#2a2b2e",
      rc: "#303236",
      skin: "hammer",
      y: 30,
      h: 150,
      th: 124,
      ty: 18,
      jy: 0.385,
      base: k => k.p(F(58.6, 32.6, 82.8, 144.8, 7, "#ece4c8", 1.8))
    });
    baby(k, { y: 150.6, sub: "SUPER", w: 72 });
  },
  "wah-gcb95": k => {
    rocker(k, { c: "#1c1d1f", rc: "#232427", th: 126, ty: 20 });
    baby(k, { plate: 0, y: 152, w: 92, h: 14.4 });
  },
  "wah-gcb95f": k => {
    rocker(k, { c: "#1c1d1f", rc: "#232427", th: 124, ty: 20 });
    baby(k, { y: 150, sub: "Classic", sf: "s" });
  },
  "wah-cm95": k => {
    rocker(k, { c: "#1e1f21", rc: "#26272a", skin: "hammer", op: 1, th: 126, ty: 20 });
    baby(k, { plate: 0, y: 153, w: 78, h: 10, f: "economica-700" });
  },
  "wah-535q": k => {
    rocker(k, { x: 60, w: 80, c: "#1c1d1f", rc: "#232427", th: 124, ty: 20 });
    side(k, "l", 62);
    side(k, "l", 82);
    side(k, "l", 102);
    side(k, "r", 60, { w: 22, len: 11, c: "#c3c7cb" });
    k.u(
      k.dim
        ? ""
        : R(139, 132, 7, 12, 1.4, "#d2261f", 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
            L(144.4, 134, 144.4, 142, "#fff", 0.8, 'opacity=".5"')
    );
    baby(k, { y: 150, sub: "535Q", sf: "b", w: 68 });
  },
  "wah-105q": k => {
    rocker(k, { x: 60, w: 80, c: "#e6e6e2", rc: "#efefec", skin: "speck", op: 0.35, th: 124, ty: 20 });
    side(k, "l", 64);
    side(k, "l", 88);
    baby(k, { y: 150, sub: "BASS", sf: "b", w: 68 });
  },
  "wah-95q": k => {
    rocker(k, { x: 60, w: 80, c: "#1c1d1f", rc: "#232427", th: 124, ty: 20 });
    side(k, "l", 64);
    side(k, "l", 88);
    k.u(
      k.dim
        ? ""
        : R(139, 96, 7, 12, 1.4, "#d2261f", 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
            L(144.4, 98, 144.4, 106, "#fff", 0.8, 'opacity=".5"')
    );
    // this one's own fat letters, each sitting a little differently
    k.hp(
      R(63, 152, 74, 21, 1.4, "#0c0c0d", 'stroke="#000" stroke-width=".6"'),
      ...[..."CRYBABY"].map((q, i) =>
        W("chango-400", 70.6 + i * 9.8, 167.4 + [0.6, -0.8, 0.6, -0.4, 0.8, -0.6, 0.4][i], q, 10.6, INK, {
          W: 9.4,
          rot: [-6, 4, -3, 5, -4, 3, 6][i]
        })
      )
    );
  },
  "wah-zw45": k => {
    const m = "#b9bdc1";
    rocker(k, {
      c: m,
      rc: "#c6cacd",
      skin: "brush",
      rskin: "brush",
      th: 126,
      ty: 20,
      tread: (k, x, y, w, h) => {
        const cl = k.clip("bt", R(x, y, w, h, 4, "#fff"));
        k.hp(
          `<g ${cl}>` +
            rep(
              17,
              i =>
                L(
                  x + 5 + i * 3.6,
                  y + 46,
                  x + 5 + i * 3.6,
                  y + h - 4,
                  "#fff",
                  1.5,
                  'opacity=".14" stroke-linecap="round"'
                ) + L(x + 4.4 + i * 3.6, y + 46, x + 4.4 + i * 3.6, y + h - 4, "#fff", 0.4, 'opacity=".3"')
            ) +
            C(x + w / 2, y + 23, 25, "#101112") +
            rep(7, i => C(x + w / 2, y + 22, 2.4 + i * 4.8, "none", `stroke="#fff" stroke-width="1.7" opacity=".3"`)) +
            `</g>`
        );
      }
    });
    baby(k, { y: 153, w: 72 });
  },
  "wah-sw95": k => {
    const c = "#a3161c";
    rocker(k, {
      x: 58,
      w: 82,
      c,
      rc: "#b41b21",
      skin: "flake",
      op: 0.7,
      th: 124,
      ty: 20,
      tread: (k, x, y, w, h) => {
        // two rubbers, the paint showing between them
        k.hp(
          R(x - 1, y + 22, w + 2, 6, 0, "#b41b21"),
          rep(
            18,
            i =>
              L(x + 4 + i * 3.4, y + 3, x + 4 + i * 3.4, y + 19, "#fff", 1.4, 'opacity=".14" stroke-linecap="round"') +
              L(
                x + 4 + i * 3.4,
                y + 32,
                x + 4 + i * 3.4,
                y + h - 4,
                "#fff",
                1.4,
                'opacity=".14" stroke-linecap="round"'
              )
          ),
          L(x, y + 28.4, x + w, y + 28.4, "#000", 0.8, 'opacity=".5"')
        );
      }
    });
    side(k, "r", 66, { w: 13, len: 9, c: "#c3c7cb" });
    side(k, "r", 86, { w: 13, len: 9, c: "#c3c7cb" });
    baby(k, { y: 150, w: 62, x: 99 });
    k.led(66, 173.6, 1.7);
    k.led(73, 173.6, 1.7, "#4a8dff");
  },
  "wah-cbm95": k => {
    rocker(k, { x: 64, w: 72, y: 78, h: 100, ty: 70, th: 80, c: "#1c1d1f", rc: "#232427" });
    baby(k, { y: 152, sub: "MINI", w: 58, sf: "b" });
  },
  // the wide chrome box: a narrower rocker, a switch post at each front corner, a front printed like a label
  "wah-morley-pw": k => {
    const d = "#1c1d1f";
    k.case(40, 30, 120, 148, 4, "#c3c7cb");
    k.plug("l", 40, 95, "out");
    k.plug("r", 160, 95, "in");
    const ch = k.lg(
      "mc",
      [
        [0, "#7f8389"],
        [0.07, "#fdfdfe"],
        [0.16, "#b4b8bd"],
        [0.22, "#60646a"],
        [0.27, "#dfe2e4"],
        [0.72, "#c9cdd1"],
        [0.8, "#6b6f75"],
        [0.86, "#f6f7f8"],
        [1, "#83878d"]
      ],
      0,
      0,
      1,
      0
    );
    k.p(
      k.over(ch),
      L(40, 150, 160, 150, "#000", 1, 'opacity=".4"'),
      L(40, 151.2, 160, 151.2, "#fff", 0.9, 'opacity=".8"')
    );
    k.p(R(66, 37, 72, 112, 4, "#000", 'opacity=".45"'));
    k.h(
      k.dim
        ? R(62, 20, 76, 122, 4, k.g("", 0.3))
        : R(62, 20, 76, 122, 4, "#d2d5d8", 'stroke="#000" stroke-opacity=".6" stroke-width=".8"') +
            R(62, 20, 76, 122, 4, ch) +
            R(62, 137, 76, 8, 2, k.metal(), 'stroke="#000" stroke-opacity=".5" stroke-width=".6"') +
            R(67, 25, 66, 110, 2, "#111213", 'stroke="#000" stroke-width=".7"') +
            rep(
              29,
              i =>
                L(69.6, 28 + i * 3.7, 130.4, 28 + i * 3.7, "#fff", 1.5, 'opacity=".12" stroke-linecap="round"') +
                L(69.6, 27.4 + i * 3.7, 130.4, 27.4 + i * 3.7, "#fff", 0.4, 'opacity=".28"')
            )
    );
    k.foot(51, 141, 8);
    k.foot(149, 141, 8);
    k.hp(
      F(74, 154, 52, 11, 1, d, 1),
      R(76, 156, 48, 7, 0.6, d, 'opacity=".12"'),
      W("michroma-400", 100, 173.4, "POWER WAH", 4.4, d, { W: 48, st: [d, 0.35] }),
      T(51, 158, "ON/OFF", 2.3, d),
      T(149, 158, "VOLUME", 2.3, d)
    );
    k.led(51, 166, 2);
    k.led(149, 166, 2);
  },
  "wah-badhorsie": k => {
    const r = "#e02a2c";
    k.case(43, 24, 114, 154, 5, "#1f2023");
    k.plug("l", 43, 72, "out");
    k.plug("r", 157, 72, "in");
    k.skin("speck");
    const td = "M58 48H142L133 164Q132.6 168 128.6 168H71.4Q67.4 168 67 164Z",
      cl = k.clip("bh", `<path d="${td}"/>`);
    k.p(
      W("mr-dafoe-400", 100, 41.6, "Bad Horsie", 11.4, r, { W: 76 }),
      D(td, "#000", 'opacity=".6" transform="translate(1.6 3)"')
    );
    k.h(
      k.dim
        ? D(td, k.g("", 0.3))
        : D(td, "#121314", 'stroke="#3a3c40" stroke-width="1"') +
            `<g ${cl}>` +
            rep(34, i =>
              i > 5 && i < 12
                ? ""
                : L(60, 51 + i * 3.5, 140, 51 + i * 3.5, "#fff", 1.4, 'opacity=".14"') +
                  L(60, 50.4 + i * 3.5, 140, 50.4 + i * 3.5, "#fff", 0.4, 'opacity=".28"')
            ) +
            R(56, 70, 88, 20, 0, "#0c0d0e") +
            L(56, 70.4, 144, 70.4, "#fff", 0.6, 'opacity=".3"') +
            L(56, 90, 144, 90, "#fff", 0.6, 'opacity=".2"') +
            `</g>` +
            S("M59.6 49H140.6", "#fff", 0.9, 'opacity=".45"')
    );
    k.led(148, 166, 2.8);
    for (const [x, y] of [
      [48.6, 29.6],
      [151.4, 29.6],
      [48.6, 172]
    ])
      k.screw(x, y, 1.9, x + y);
  },

  "dly-ep3": k => {
    const w = "#d9dad6";
    k.case(20, 34, 160, 138, 5, "#3a3c3e");
    k.skin("tolex");
    k.p(
      F(23, 37, 154, 132, 3, "#000", 1, 'opacity=".5"'),
      // the cable's bay down the left
      R(25, 39, 22, 128, 2, "#1b1c1d"),
      S("M32 46C44 52 28 62 40 70S28 84 40 92S28 108 38 116V156", "#4f5052", 3.2, 'stroke-linecap="round"'),
      S("M32 46C44 52 28 62 40 70S28 84 40 92S28 108 38 116V156", "#fff", 0.7, 'opacity=".25"')
    );
    k.hp(
      R(50, 39, 124, 86, 2, "#2b2d2f", 'stroke="#000" stroke-width=".7"'),
      R(50, 39, 124, 86, 2, k.fill("speck")),
      R(
        50,
        39,
        124,
        86,
        2,
        k.lg(
          "ec",
          [
            [0, "#fff", 0.16],
            [0.5, "#fff", 0],
            [1, "#000", 0.25]
          ],
          0,
          0,
          1,
          1
        )
      ),
      // rings of sound with the name across them
      rep(5, i => C(112, 76, 8 + i * 6.4, "none", `stroke="${w}" stroke-width="1" opacity="${0.75 - i * 0.1}"`)),
      R(66, 68, 92, 16, 0, "#2b2d2f"),
      W("archivo-black-400", 112, 81.4, "ECHOPLEX", 11, w, { W: 82, skew: 12 }),
      // the head's slot, along the foot of the cover
      R(76, 112, 72, 5, 2.4, "#0d0e0f", 'stroke="#fff" stroke-opacity=".35" stroke-width=".5"'),
      rep(10, i => L(79 + i * 7.3, 119, 79 + i * 7.3, 121, w, 0.6))
    );
    k.pad(124, 107.6, 9, 13.4, 1.4, "#c4c7ca");
    k.hp(
      // the sloping panel
      D("M50 129H174V166H50Z", "#1a1b1c", 'stroke="#000" stroke-width=".7"'),
      R(
        50,
        129,
        124,
        37,
        0,
        k.lg("es", [
          [0, "#fff", 0.24],
          [0.2, "#fff", 0.04],
          [1, "#000", 0.2]
        ])
      ),
      ...[
        ["ECHO", 60],
        ["REPEATS", 79],
        ["VOLUME", 104],
        ["INSTR.", 126],
        ["OUTPUT", 142],
        ["RECORD", 162]
      ].map(([t, x]) => T(x, 137, t, 2.4, w, { w: 17 }))
    );
    k.toggle(60, 150, "u", 7, { r: 4 });
    dialed(k, 79, 150, 8, -40, w, { s: "m" });
    dialed(k, 104, 150, 8, 20, w, { s: "m" });
    k.sock(126, 150, 4.8, { io: "in" });
    k.sock(142, 150, 4.8, { io: "out" });
    k.led(162, 150, 4);
  },
  "dly-dm1": k => {
    const w = "#e9e9e4",
      o = "#f0722c";
    k.case(18, 40, 164, 128, 6, "#26282b");
    k.skin("speck");
    for (const x of [44, 64, 84, 154]) k.jack("t", x, { r: 4.8, io: { 44: "in", 84: "out" }[x] });
    k.hp(
      R(23, 45, 154, 56, 2, "#101112", 'stroke="#000" stroke-width=".7"'),
      R(23, 97, 154, 4, 0.6, k.metal()),
      R(
        23,
        45,
        154,
        52,
        2,
        k.lg(
          "dg",
          [
            [0, "#fff", 0.16],
            [0.5, "#fff", 0],
            [1, "#000", 0.1]
          ],
          0,
          0,
          1,
          1
        )
      ),
      T(34, 52, "INPUT LEVEL", 2.1, w, { w: 18 }),
      T(29, 65, "0", 2, w),
      T(28, 72, "-15", 2, w),
      T(28, 79, "-35", 2, w),
      F(46, 49, 48, 44, 1.6, w, 1.2),
      F(97, 49, 25, 44, 1.6, w, 1.2),
      T(58, 55.4, "DELAY TIME", 2.1, w, { w: 20 }),
      T(82, 55.4, "INTENSITY", 2.1, w, { w: 20 }),
      T(109.5, 55.4, "BALANCE", 2.1, w),
      W("audiowide-400", 163, 60, "DM-1", 8, o, { al: "e", W: 36 }),
      R(126, 80, 37, 11, 5.5, "#1f2123", `stroke="${o}" stroke-width=".9"`),
      W("aldrich-400", 144.5, 87.4, "Delay Machine", 4, o, { W: 30 }),
      T(170.6, 52, "POWER", 1.9, w)
    );
    k.slide(35, 62, 4.4, 17, 0.4);
    [
      [58, -40],
      [82, 10],
      [109.5, 26]
    ].forEach(([x, a]) => dialed(k, x, 74, 9, a, w, { s: "m" }));
    k.pad(167.4, 58, 6.4, 18, 1, "#2f3135");
    k.led(133, 70, 2);
    k.led(155, 70, 2);
    // the brow-shaped foot, with its switch in a printed ring
    const b = "M27 160V126Q27 109 60 108H140Q173 109 173 126V160Q173 163 170 163H30Q27 163 27 160Z";
    k.h(
      k.dim
        ? D(b, k.g("", 0.28))
        : D(b, "#000", 'opacity=".5" transform="translate(1 2)"') +
            D(b, "#2e3034", 'stroke="#000" stroke-opacity=".6" stroke-width=".8"') +
            D(
              b,
              k.lg("br", [
                [0, "#fff", 0.26],
                [0.25, "#fff", 0.03],
                [1, "#000", 0.3]
              ])
            ) +
            S("M28.4 126Q29 110.6 60 109.4H140", "#fff", 1, 'opacity=".45" stroke-linecap="round"')
    );
    k.hp(
      C(100, 137, 15.4, "#17181a", 'stroke="#fff" stroke-opacity=".4" stroke-width=".7"'),
      arc(100, 137, 11.6, "EFFECT", 2.3, w),
      arc(100, 137, 13.7, "NORMAL", 2.3, w, 180, { in: 1 })
    );
    k.foot(100, 137, 9);
  },
  "dly-dm2": k => delay(k, "#e2527c", "#1c1116", "DM-2", "#cfd2d5", "#222"),
  "dly-dm3": k => delay(k, "#cf2f52", "#f7f2ea", "DM-3", "#ece3cb", "#2a2620"),
  "dly-dm2w": k =>
    delay(k, "#b81f3f", "#180c10", "DM-2W", "#cfd2d5", "#222", k => {
      k.slide(93.6, 36.4, 12.8, 3.6, 0);
      k.p(T(90.6, 39.4, "S", 2.1, "#180c10"), T(109.4, 39.4, "C", 2.1, "#180c10"));
    }),
  "dly-dd2": k => digital(k, "DD-2"),
  "dly-dd3": k => digital(k, "DD-3", 1),
  "dly-re2": k => {
    const w = "#f1f1ec";
    compact(k, {
      c: "#232527",
      panel: "#2f6b46",
      ph: 41,
      led: 0,
      knobs: [
        ["REPEAT RATE", 0, -30],
        ["INTENSITY", 0, 6],
        ["ECHO", 0, 24],
        ["MODE", 0, -70]
      ],
      ky: 50.4,
      name: "Space Echo",
      f: "aldrich-400",
      nh: 6.6,
      nx: 126,
      nw: 58,
      sub: "RE-2",
      sx: 140,
      sal: "e",
      sh: 3.4,
      face: k => {
        k.p(R(58, 27, 84, 6.4, 1, "#e9ebe8"), T(94, 31.4, "CHECK", 2.2, "#1c1d1f", { al: "e" }));
        k.led(100, 30.3, 1.8);
        ["WOW/FLUT.", "TONE", "REVERB", ""].forEach((t, i) => k.p(T(68.5 + i * 21, 64.6, t, 2.3, w, { w: 19 })));
        k.p(T(60, 87, "A / B", 2.2, w, { al: "s" }));
      }
    });
  },
  "dly-re20": k => {
    const g = "#56663c",
      w = "#f1f1ec",
      d = "#141516";
    k.case(18, 36, 164, 138, 4, "#28292c");
    k.skin("speck");
    for (const x of [46, 66, 86, 140, 158]) k.jack("t", x, { r: 4.8, io: x === 66 && "out" });
    k.hp(
      R(22, 39, 156, 60, 2, k.metal(), 'stroke="#000" stroke-opacity=".5" stroke-width=".6"'),
      R(27, 41, 146, 9, 0.8, "#e6e8e9", 'stroke="#8d9095" stroke-width=".4"'),
      W("michroma-400", 30, 47.6, "RE-20", 4.2, d, { al: "s", st: [d, 0.3] }),
      W("michroma-400", 170, 47.6, "SPACE ECHO", 4.2, d, { al: "e", W: 48, st: [d, 0.3] }),
      R(27, 52, 78, 44, 1, g),
      R(27, 54.6, 78, 17, 0, d),
      R(107, 52, 41, 44, 1, g),
      R(150, 52, 23, 44, 1, d),
      ...[
        ["BASS", 40, 58],
        ["TREBLE", 66, 58],
        ["REVERB VOL.", 92, 58],
        ["REPEAT RATE", 40, 78],
        ["INTENSITY", 66, 78],
        ["ECHO VOL.", 92, 78]
      ].map(([t, x, y]) => T(x, y - 1, t, 2.2, w, { w: 23 })),
      T(127.5, 57, "MODE SELECTOR", 2.4, w),
      T(161.5, 56, "PEAK LEVEL", 2, w, { w: 19 }),
      T(161.5, 71, "INPUT VOL.", 2, w, { w: 19 })
    );
    [
      [40, 65, -30],
      [66, 65, 0],
      [92, 65, 24],
      [40, 87, -50],
      [66, 87, 14],
      [92, 87, 34]
    ].forEach(([x, y, a]) => k.knob(x, y, 6.2, { s: "m", a }));
    k.hp(k.dial(127.5, 77, 11.4, { n: 12, len: 1.8, w: 0.7, c: w }));
    k.knob(127.5, 77, 10, { s: "m", a: -70 });
    k.led(161.5, 62, 2.2);
    k.knob(161.5, 82.6, 6.6, { s: "m", a: 16 });
    // two wide pedals and the strip between them
    for (const x of [23, 115]) {
      k.pad(x, 104, 62, 65, 3, "#2f3034");
      k.hp(
        R(x + 5, 112, 52, 49, 2, k.fill("speck"), 'stroke="#000" stroke-width="1"'),
        F(x + 5.6, 112.8, 50.8, 47.6, 1.6, "#fff", 0.6, 'opacity=".18"')
      );
    }
    k.hp(
      R(88, 104, 24, 58, 1.4, "#17181a", 'stroke="#fff" stroke-opacity=".3" stroke-width=".6"'),
      T(100, 110, "POWER", 2.1, w),
      T(94, 125.6, "EFFECT", 1.8, w),
      T(106, 125.6, "TAP", 1.8, w),
      S("M92 150Q100 145 108 150", "#6a6c70", 1)
    );
    k.led(100, 114.6, 1.6, "#ff3126", { off: 1 });
    k.led(94, 119.6, 1.7);
    k.led(106, 119.6, 1.7);
  },
  "dly-mm": k => {
    const d = "#1b1c1d";
    k.case(22, 44, 156, 122, 4, "#c3c6c0");
    k.skin("brush", { op: 0.8 });
    for (const x of [58, 82, 116]) k.jack("t", x);
    k.u(k.dim ? "" : R(151, 38, 8, 8, 1, "#33353a") + R(153, 34, 4, 7, 0.8, "#111"));
    k.p(
      F(30, 62, 104, 96, 5, d, 1.3),
      F(139, 62, 32, 96, 5, d, 1.3),
      W("jost-500", 38, 90, "MEMORY", 17, d, { al: "s", W: 88 }),
      W("jost-500", 38, 112, "MAN", 17, d, { al: "s", W: 50 }),
      T(38, 122, "SOLID STATE ECHO/ANALOG DELAY LINE", 3, d, { al: "s", w: 88 }),
      T(58, 52, "ECHO", 2.5, d),
      T(82, 52, "DIRECT", 2.5, d),
      T(116, 52, "INPUT", 2.5, d),
      T(155, 52, "BOOST", 2.5, d),
      T(70, 57.4, "OUTPUT", 2.2, d),
      S("M58 53.4V56.8H62M82 53.4V56.8H78", d, 0.5),
      T(155, 91, "BLEND", 2.6, d),
      T(155, 122, "FEEDBACK", 2.6, d),
      T(155, 153, "DELAY", 2.6, d)
    );
    [
      [76, -30],
      [107, 8],
      [138, 30]
    ].forEach(([y, a]) => k.knob(155, y, 10, { a, s: "k" }));
    k.foot(48, 143, 9.4);
  },
  "dly-dmm1100": k => {
    const w = "#f4f7fb",
      r = "#e0282e";
    k.case(20, 40, 160, 132, 4, "#d6d8d6");
    k.skin("brush", { op: 0.7 });
    k.jack("t", 100);
    for (const y of [70, 92, 114]) (k.jack("l", y, { io: y > 100 && "out" }), k.jack("r", y, { io: y > 100 && "in" }));
    k.p(
      R(26, 46, 148, 120, 2, "#1c55b8"),
      D("M98 46H172Q174 46 174 48V164Q174 166 172 166H70Z", "#3f9be0"),
      F(28, 48, 144, 116, 1.4, "#c9e2ff", 0.8, 'opacity=".8"'),
      // circuit lines behind the print
      S(
        "M110 86H122V98M150 80V96H140M70 104H60V118M128 152H112V160M40 104H52M160 104V116",
        "#bfe0ff",
        0.7,
        'opacity=".7"'
      ),
      ...[
        ["BLEND", 40],
        ["GAIN", 64],
        ["RATE", 88],
        ["DEPTH", 112],
        ["FEEDBACK", 136],
        ["DELAY", 160]
      ].map(([t, x]) => T(x, 75.6, t, 2.4, w, { w: 21 })),
      W("allerta-stencil-400", 100, 122, "MEMORY", 15, w, { W: 88 }),
      W("allerta-stencil-400", 76, 141, "MAN", 15, w, { W: 40 }),
      T(100, 103.4, "DELUXE", 4, w, { f: "b", sp: 1 }),
      R(101, 131, 32, 9.6, 1.4, r),
      T(117, 137.8, "1100-TT", 4.2, w, { f: "b" }),
      T(56, 99.6, "TAP DIVIDE", 2.3, w),
      T(144, 99.6, "EXP MODE", 2.3, w),
      T(46, 162, "TAP TEMPO", 2.3, w),
      T(154, 162, "BYPASS", 2.3, w)
    );
    [40, 64, 88, 112, 136, 160].forEach((x, i) => k.knob(x, 61, 8.4, { s: "k", a: [-30, 4, -50, 20, 36, -10][i] }));
    // lamps fanned round two white buttons
    for (const x of [56, 144]) {
      for (let i = 0; i < 5; i++) {
        const z = ((-70 + i * 35) * Math.PI) / 180;
        k.led(+(x + Math.sin(z) * 9.6).toFixed(1), +(91 - Math.cos(z) * 9.6).toFixed(1), 1.3, "#ffb62e", {
          bez: 0,
          off: i !== 1
        });
      }
      k.pad(x - 3.4, 87.6, 6.8, 6.8, 3.4, "#eef0f0");
    }
    k.led(46, 131, 2.4, "#38e36b");
    k.led(154, 131, 2.4);
    k.foot(46, 148, 9);
    k.foot(154, 148, 9);
  },
  "dly-cc": k => {
    const w = "#eef2ea";
    k.case(58, 28, 84, 144, 5, "#0f3a29");
    k.skin("flake", { op: 1 });
    k.jack("l", 62);
    k.jack("r", 62);
    k.p(
      T(68.4, 47, "MOD", 2.4, w),
      T(78, 82, "REGEN", 3, w),
      T(100, 65.8, "MIX", 3, w),
      T(122, 82, "DELAY", 3, w),
      T(62.6, 76, "OUTPUT", 2.2, w, { rot: -90 }),
      T(137.4, 76, "INPUT", 2.2, w, { rot: 90 }),
      F(74, 92, 52, 18, 9, w, 1.2),
      W("michroma-400", 100, 158, "carbon copy", 6, w, { W: 66, st: [w, 0.15] }),
      T(100, 165.6, "analog delay", 3.2, w, { f: "l", sp: 0.4 })
    );
    k.knob(100, 48, 11.4, { a: 4 });
    k.knob(78, 66, 11.4, { a: -36 });
    k.knob(122, 66, 11.4, { a: 30 });
    k.pad(65.4, 36, 6, 6, 3, "#eef0f0");
    k.led(75, 38, 1.7, "#4aa0ff");
    k.led(100, 118.6, 2.6, "#4aa0ff");
    k.foot(100, 136, 10);
  },
  "rv-tube76": k =>
    tank(k, {
      c: "#232426",
      panel: "#c3c7cb",
      ink: "#1f4f8f",
      knob: "#1b1c1e",
      strap: "#1a1a1b",
      plate: "#1f4f8f",
      grille: ["#a9b4bd", "#e6edf2", "#7c8791", "#5f7f9c"]
    }),
  "rv-63ri": k => tank(k, { c: "#5a3a26", panel: "#3a2418", knob: "#f0e8d2", strap: "#3f2616", plate: "#5a3a26" }),
  "rv-fx45": k => {
    const w = "#f2efe8",
      d = "#191a1b";
    k.case(50, 24, 100, 150, 5, "#ba2a31");
    k.skin("speck", { op: 0.4 });
    k.jack("l", 60);
    k.jack("r", 60);
    [
      ["ROOM SIZE", 70, -34],
      ["REVERB TIME", 100, 4],
      ["REVERB LEVEL", 130, 30]
    ].forEach(([t, x, a]) => {
      k.p(k.dial(x, 44, 12, { n: 11, len: 1.5, w: 0.7, c: w }), T(x, 62.6, t, 2.9, w, { w: 27 }));
      k.knob(x, 44, 10.8, { s: "m", a });
    });
    k.p(
      // the band the maker's name ran along, left empty
      R(50.4, 76.4, 99.2, 9.6, 0, w),
      L(50.4, 76.4, 149.6, 76.4, d, 0.7),
      L(50.4, 86, 149.6, 86, d, 0.7),
      R(57, 90, 20, 10, 0.8, w),
      R(57, 101.4, 20, 10, 0.8, w),
      W("archivo-black-400", 67, 98.2, "FX", 7.6, "#ba2a31"),
      W("archivo-black-400", 67, 109.6, "45", 7.6, "#ba2a31"),
      W("varela-round-400", 82, 98.4, "Stereo", 8, w, { al: "s", st: [w, 0.7] }),
      W("varela-round-400", 82, 109.8, "Reverb", 8, w, { al: "s", st: [w, 0.7] })
    );
    k.led(100, 70, 2.6);
    k.pad(56, 116, 88, 52, 3, "#1f2022", { ribs: 9 });
  },
  "rv-srv1": k => {
    const w = "#f1f0ea",
      r = "#a81c28";
    k.case(50, 24, 100, 150, 8, "#1f2023");
    k.skin("speck", { op: 0.5 });
    k.jack("l", 60);
    k.jack("r", 60);
    k.p(
      R(54, 28, 92, 52, 3, "#4a4c50"),
      R(
        54,
        28,
        92,
        52,
        3,
        k.lg(
          "sp",
          [
            [0, "#fff", 0.22],
            [0.5, "#fff", 0]
          ],
          0,
          0,
          1,
          1
        )
      ),
      R(54, 28, 92, 10, 3, "#c9ccce"),
      T(63, 34.4, "DIRECT", 2.5, "#1c1d1f"),
      T(91, 34.4, "STEREO", 2.5, "#1c1d1f"),
      ...[
        ["LEVEL", 66],
        ["COLOR", 88.6],
        ["F.BACK", 111.2],
        ["D.TIME", 134]
      ].map(([t, x]) => T(x, 69.6, t, 3, w)),
      R(50.4, 84, 99.2, 20, 0, r),
      L(50.4, 84, 149.6, 84, w, 0.7),
      L(50.4, 104, 149.6, 104, w, 0.7),
      W("krona-one-400", 100, 94, "STEREO REVERB", 6, w, { W: 80, st: [w, 0.5] }),
      T(100, 101, "SRV-1", 3.8, w, { f: "b" })
    );
    k.slide(72, 31, 10, 4, 0);
    k.led(134, 33, 1.9);
    [66, 88.6, 111.2, 134].forEach((x, i) => k.knob(x, 54, 9.4, { s: "f", a: [-34, 6, -10, 30][i] }));
    k.pad(57, 110, 86, 56, 4, "#1a1b1d", { ribs: 10 });
  },
  "rv-spking": k => {
    const d = "#3a2418",
      w = "#eceae4";
    k.case(22, 38, 156, 134, 6, "#e3dc96");
    k.skin("speck", { op: 0.3 });
    k.jack("t", 60);
    k.jack("t", 140);
    // two words, stepped, sharing one coil for the letter i
    const f = (x, y, t, h, o) => W("bigshot-one-400", x, y, t, h, w, { st: [d, 1.8], ...o });
    k.p(
      L(24, 100, 176, 100, d, 0.9, 'opacity=".45"'),
      ...[
        ["Volume", 42],
        ["Tone", 68],
        ["Reverb", 94]
      ].map(([t, x]) => k.dial(x, 64, 12, { n: 11, len: 1.5, w: 0.8, c: d }) + T(x, 84, t, 4, d, { f: "s" })),
      f(107, 74, "Spr", 15.6, { al: "s", W: 25 }),
      f(140, 74, "ng", 15.6, { al: "s", W: 24 }),
      f(118.6, 92, "K", 15.6, { al: "s", W: 13.4 }),
      f(140, 92, "ng", 15.6, { al: "s", W: 24 }),
      S(
        "M136 58" +
          rep(8, i => `Q${i % 2 ? 130.6 : 141.4} ${n1(60 + i * 4.2)} ${i % 2 ? 137.4 : 134.6} ${n1(62.1 + i * 4.2)}`),
        d,
        3.6,
        'stroke-linecap="round"'
      ),
      S(
        "M136 58" +
          rep(8, i => `Q${i % 2 ? 130.6 : 141.4} ${n1(60 + i * 4.2)} ${i % 2 ? 137.4 : 134.6} ${n1(62.1 + i * 4.2)}`),
        w,
        1.8,
        'stroke-linecap="round"'
      ),
      T(141, 98, "SPRING REVERB", 2.6, d),
      T(74, 163, "Kick Pad", 4, d, { f: "s" })
    );
    [42, 68, 94].forEach((x, i) => k.knob(x, 64, 10.4, { s: "c", c: "#4a2418", l: w, a: [-34, 6, 28][i] }));
    k.h(
      k.dim
        ? O(74, 131, 32, 22, k.g("", 0.3))
        : O(75, 133, 33, 23, "#000", 'opacity=".3"') +
            O(74, 131, 32, 22, "#4a2418", 'stroke="#1c0f08" stroke-width=".8"') +
            O(74, 131, 32, 22, k.fill("speck")) +
            O(74, 131, 28, 18.4, "none", 'stroke="#000" stroke-opacity=".35" stroke-width="1.4"') +
            S("M44.6 122Q54 110.6 74 110.4", "#fff", 1.3, 'opacity=".45" stroke-linecap="round"')
    );
    k.led(168, 48, 3);
    k.foot(142, 134, 10.4);
  },
  "rv-rv3": k =>
    verb(k, {
      c: "#85867f",
      panel: "#17181a",
      knobs: [
        ["BALANCE", 0, -34],
        ["TONE", 0, 6],
        ["R.TIME", 0, 24],
        ["MODE", 0, -70]
      ],
      modes: ["REVERB", "DELAY", "R + D"],
      name: ["Digital Reverb", "/Delay"],
      k: [1, 1],
      nh: 6,
      lh: 8.6,
      nw: 64,
      nx: 124,
      sub: "RV-3",
      jacks: 0,
      b: 0
    }),
  "rv-rv5": k =>
    verb(k, {
      c: "#6d6a66",
      panel: "#17181a",
      b: 1,
      knobs: [
        ["E.LEVEL", 0, -34],
        ["TONE", 0, 6],
        ["TIME", 0, 24],
        ["MODE", 0, -40]
      ],
      modes: ["SPRING", "PLATE", "HALL"],
      name: "Digital Reverb",
      nh: 5.8,
      nx: 126,
      nw: 62,
      sub: "RV-5",
      sy: 97
    }),
  "rv-rv6": k =>
    verb(k, {
      c: "#1f2023",
      panel: "#c6c9cc",
      pink: "#17181a",
      b: 1,
      knobs: [
        ["E.LEVEL", 0, -34],
        ["TONE", 0, 6],
        ["TIME", 0, 24],
        ["MODE", 0, -20]
      ],
      modes: ["ROOM HALL", "PLATE SPRING", "SHIMMER"],
      name: "Reverb",
      nh: 9,
      nx: 122,
      nw: 58,
      sub: "RV-6"
    }),
  "rv-hg": k => {
    const b = "#6fc3ea",
      d = "#1b1c1e";
    k.case(46, 26, 108, 148, 4, "#c9ccd0");
    k.skin("brush", { op: 0.7 });
    k.jack("l", 58);
    k.jack("r", 58);
    k.p(
      R(50, 30, 100, 11, 1, d),
      R(50, 159, 100, 11, 1, d),
      F(52, 43.6, 96, 113, 2, b, 1.2),
      T(80, 55.4, "spring", 3.6, d, { al: "s", f: "l" }),
      T(80, 63, "hall", 3.6, d, { al: "s", f: "l" }),
      T(80, 70.6, "flerb", 3.6, d, { al: "s", f: "l" }),
      T(114, 80, "reverb", 3.8, d),
      T(138, 72, "status", 3.2, d),
      O(100, 84.4, 41, 3, "none", `stroke="${b}" stroke-width="1.6"`),
      grail(100, 105, "HOLY GRAIL", 16, 86, b),
      R(62, 111, 76, 18, 1.4, d),
      grail(100, 125, "reverb", 10.6, 44, "#ecece6")
    );
    k.p(R(66, 50, 9, 22, 1.4, "#1a1b1c"));
    k.slide(67.6, 52, 5.8, 18, 0.5);
    k.p(k.dial(114, 60, 14.6, { n: 11, len: 1.6, w: 0.8, c: d }));
    k.knob(114, 60, 13, { s: "k", a: 20 });
    k.led(138, 62, 2.8);
    k.foot(100, 143, 10);
  },
  "rv-bluesky": k => {
    const w = "#f3f3ee";
    k.case(28, 30, 144, 142, 7, "#2b8ea6");
    k.skin("flake", { op: 0.3 });
    for (const x of [56, 84, 116, 144]) k.jack("t", x);
    k.p(
      ...[
        ["DECAY", 56, 80],
        ["MIX", 144, 80],
        ["MODE", 86, 45],
        ["TYPE", 114, 45],
        ["LOW DAMP", 70, 115],
        ["PRE-DELAY", 100, 107],
        ["HIGH DAMP", 130, 115],
        ["FAVORITE", 56, 130],
        ["BYPASS", 144, 130]
      ].map(([t, x, y]) => T(x, y, t, 3.2, w)),
      W("yellowtail-400", 100, 138, "blueSky", 17, w, { W: 50 }),
      T(100, 146, "reverberator", 3.4, w, { f: "l", sp: 0.3 })
    );
    k.knob(56, 61, 13, { a: -34 });
    k.knob(144, 61, 13, { a: 26 });
    k.toggle(86, 54, "u", 7, { r: 4.4 });
    k.toggle(114, 54, "d", 7, { r: 4.4 });
    k.knob(70, 99.6, 9.6, { a: -20 });
    k.knob(100, 91.6, 9.6, { a: 8 });
    k.knob(130, 99.6, 9.6, { a: 30 });
    k.led(56, 136.6, 2.6);
    k.led(144, 136.6, 2.6);
    k.foot(56, 154, 9.6);
    k.foot(144, 154, 9.6);
  },
  "rv-bigsky": k => {
    const w = "#f3f3ee";
    k.case(14, 40, 172, 128, 7, "#2a9fb7");
    k.skin("flake", { op: 0.3 });
    for (const x of [108, 126, 144, 162]) k.jack("t", x, { r: 4.8, io: x === 126 && "out" });
    k.hp(
      R(22, 49, 58, 18, 1.6, "#0d1712", 'stroke="#000" stroke-width=".8"'),
      W("orbitron-700", 51, 61.6, "HALL 1", 6.6, "#8fe763"),
      L(24, 50.6, 78, 50.6, "#fff", 0.8, 'opacity=".25"'),
      ...[
        ["VALUE", 100],
        ["DECAY", 123],
        ["PRE-DELAY", 146],
        ["MIX", 169]
      ].map(([t, x]) => T(x, 73, t, 2.8, w, { w: 21 })),
      ...[
        ["TONE", 100],
        ["PARAM 1", 123],
        ["PARAM 2", 146],
        ["MOD", 169]
      ].map(([t, x]) => T(x, 101, t, 2.8, w, { w: 21 })),
      T(51, 119, "TYPE", 3, w),
      W("yellowtail-400", 134, 125, "BigSky", 18, w, { W: 48 }),
      T(44, 135.6, "A", 4, w, { f: "b" }),
      T(100, 135.6, "B", 4, w, { f: "b" }),
      T(156, 135.6, "C", 4, w, { f: "b" })
    );
    for (let i = 0; i < 12; i++) {
      const z = (i / 12) * 6.283;
      k.led(+(51 + Math.cos(z) * 16.6).toFixed(1), +(93.6 + Math.sin(z) * 16.6).toFixed(1), 1.1, "#7fe25a", {
        bez: 0,
        off: i !== 7
      });
    }
    k.knob(51, 93.6, 11, { a: -50 });
    [100, 123, 146, 169].forEach(
      (x, i) => (k.knob(x, 60, 8.2, { a: [-30, 10, 30, -10][i] }), k.knob(x, 88, 8.2, { a: [6, -40, 20, 34][i] }))
    );
    [44, 100, 156].forEach((x, i) => (k.led(x - 9, 134, 1.7, "#7fe25a", { off: i !== 1 }), k.foot(x, 152, 9.4)));
  },
  "rv-rv500": k => {
    const w = "#f1f1ec",
      b = "#4a9cff";
    k.case(14, 34, 172, 138, 5, "#3a3c40");
    k.skin("brush", { op: 0.25 });
    for (const x of [110, 128, 146, 164]) k.jack("t", x, { r: 4.8, io: x === 128 && "out" });
    k.hp(
      W("michroma-400", 178, 46, "RV-500", 5.6, w, { al: "e", st: [w, 0.3] }),
      T(133, 45.6, "REVERB", 3.4, w, { al: "e", f: "b" }),
      T(38, 62.6, "MODE", 3, w),
      R(60, 58, 50, 38, 2, "#0b0f14", 'stroke="#000" stroke-width=".8"'),
      R(63, 61, 44, 32, 1, "#14304a"),
      W("orbitron-700", 85, 75, "HALL", 6.6, "#9fd4ff"),
      rep(12, i =>
        R(
          68 + i * 3,
          n1(88 - [2, 4, 7, 9, 8, 6, 5, 4, 3, 2.4, 1.6, 1][i]),
          2,
          [2, 4, 7, 9, 8, 6, 5, 4, 3, 2.4, 1.6, 1][i],
          0,
          "#6fb7f2"
        )
      ),
      D("M63 61H86L74 93H63Z", "#fff", 'opacity=".08"'),
      ...[
        ["TIME", 135, 56],
        ["PRE-DLY", 153, 56],
        ["E.LEVEL", 171, 56],
        ["LOW", 153, 82],
        ["HIGH", 171, 82]
      ].map(([t, x, y]) => T(x, y, t, 2.6, w)),
      L(20, 114, 180, 114, "#000", 1, 'opacity=".5"'),
      L(20, 115, 180, 115, "#fff", 0.7, 'opacity=".25"'),
      T(44, 126, "A", 4, w, { f: "b" }),
      T(100, 126, "B", 4, w, { f: "b" }),
      T(156, 126, "TAP/CTL", 3.6, w, { f: "b" })
    );
    k.p(k.dial(38, 80, 13, { n: 12, len: 1.8, w: 0.8, c: w, from: -150, to: 150 }));
    k.knob(38, 80, 11.6, { a: -40 });
    for (const [x, y] of [
      [116, 68],
      [125, 68],
      [116, 84],
      [125, 84]
    ])
      k.pad(x - 3, y - 3, 6, 6, 1, "#1b1c1e");
    [
      [135, 66.6],
      [153, 66.6],
      [171, 66.6],
      [153, 93],
      [171, 93]
    ].forEach(([x, y], i) => k.knob(x, y, 7, { a: [-30, 8, 30, -14, 20][i] }));
    [44, 100, 156].forEach((x, i) => (k.led(x, 133, 2, b, { off: i === 1 }), k.foot(x, 150, 9.8)));
  }
};
