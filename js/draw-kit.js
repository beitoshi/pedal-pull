/* Pedal Pull: the parts every pedal drawing is built from. A drawing is a function that takes a sheet (below) and puts
   its case, print, knobs, switches, lights and jacks on it, all in a box of 200 by 200 seen from above, lit from the
   left. The shared look lives here, so one change to a knob or a switch reaches every pedal.
   Lettering is drawn from outlines in lettering.js, so it looks the same on every phone and in a shared picture. */
import { GLYPHS, WORDS } from "./lettering.js";

const n = v => +(+v).toFixed(2);
// letters asked for that lettering.js does not hold; scripts/lettering.mjs reads this to make that file
export const missed = new Set();
const miss = (...a) => (missed.add(a.join("|")), [55, ""]);
const FONT = {
  a: "archivo-600",
  l: "archivo-500",
  b: "archivo-800",
  n: "archivo-narrow-700",
  q: "michroma-400",
  s: "libre-baskerville-700",
  r: "varela-round-400",
  m: "courier-prime-700",
  h: "patrick-hand-sc-400",
  c: "cinzel-700",
  j: "jost-500"
};
// textures already made, by what they were made from: every pedal in the same finish shares one
const made = {};
const grey = a => `rgba(128,128,140,${a})`;
// a small repeatable random row, so a texture looks the same every time
const rnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- plain shapes, as text ---------- */
export const R = (x, y, w, h, r, f, m = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${r}"` : ""} fill="${f}" ${m}/>`;
export const C = (x, y, r, f, m = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${m}/>`;
export const O = (x, y, rx, ry, f, m = "") =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${m}/>`;
export const L = (x1, y1, x2, y2, c, w = 1, m = "") =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${w}" ${m}/>`;
export const D = (d, f, m = "") => `<path d="${d}" fill="${f}" ${m}/>`;
export const S = (d, c, w = 1, m = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${m}/>`;
// a frame: a rounded box with only its line
export const F = (x, y, w, h, r, c, sw = 1, m = "") =>
  R(x, y, w, h, r, "none", `stroke="${c}" stroke-width="${sw}" ${m}`);
export const at = (x, y, s, a = 0, k = 1) =>
  `<g transform="translate(${n(x)} ${n(y)})${a ? ` rotate(${n(a)})` : ""}${k !== 1 ? ` scale(${k})` : ""}">${s}</g>`;
export const rep = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join("");
// a colour made lighter (above 0) or darker (below 0)
export const shade = (c, k) => {
  const h = c.length === 4 ? c.replace(/[0-9a-f]/gi, "$&$&") : c;
  return (
    "#" +
    [1, 3, 5]
      .map(i => {
        const v = parseInt(h.slice(i, i + 2), 16);
        return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
};

/* ---------- lettering ---------- */
const align = (o, w) => (o.al === "s" ? 0 : o.al === "e" ? -w : -w / 2);
const place = (x, y, o, w, h, u) => {
  // o.W: exactly this wide; o.w: no wider than this
  const k = h / u,
    kx = o.W ? o.W / w : o.w && w * k > o.w ? o.w / w : k,
    x0 = align(o, w * kx);
  return (
    `transform="translate(${n(x)} ${n(y)})${o.rot ? ` rotate(${o.rot})` : ""}${o.skew ? ` skewX(${-o.skew})` : ""}` +
    `${x0 ? ` translate(${n(x0)} 0)` : ""} scale(${+kx.toFixed(4)} ${+k.toFixed(4)})"`
  );
};
const inked = (tf, d, c, o, k) =>
  (o.sh ? `<g transform="translate(${o.sh[0]} ${o.sh[1]})"><path ${tf} d="${d}" fill="${o.sh[2]}"/></g>` : "") +
  `<path ${tf} d="${d}" fill="${c}"` +
  (o.st ? ` stroke="${o.st[0]}" stroke-width="${n(o.st[1] / k)}" stroke-linejoin="round" paint-order="stroke"` : "") +
  `${o.op ? ` opacity="${o.op}"` : ""}/>`;
/* a printed label: x is its middle (al "s" its start, "e" its end), y the line it stands on, h the height of a capital.
   o.f picks the face, o.sp opens the letters, o.rot turns it, o.W and o.w set its width, o.st draws an edge round it */
export function T(x, y, text, h, c, o = {}) {
  const f = FONT[o.f || "a"] || o.f,
    set = GLYPHS[f] || {},
    sp = ((o.sp || 0) * 100) / h;
  let d = "",
    w = 0;
  for (const ch of String(text)) {
    const [adv, g] = set[ch] || (ch === " " ? [28, ""] : miss("T", f, ch));
    if (g) d += `M${Math.round(w)} 0${g}`;
    w += adv + sp;
  }
  w -= sp;
  return d ? inked(place(x, y, o, w, h, 100), d, c, o, h / 100) : "";
}
// how wide a label comes out
export function width(text, h, o = {}) {
  const set = GLYPHS[FONT[o.f || "a"] || o.f] || {};
  return [...String(text)].reduce((w, ch) => w + ((set[ch] || [55])[0] * h) / 100 + (o.sp || 0), -(o.sp || 0));
}
// a pedal's own name, set as one piece from a face that suits it: the same measures as a label
export function W(font, x, y, text, h, c, o = {}) {
  const [w, d] = WORDS[font + "|" + text] || miss("W", font, text);
  return d ? inked(place(x, y, o, w, h, 100), d, c, o, h / 100) : "";
}
export const wordW = (font, text, h) => ((WORDS[font + "|" + text] || [0])[0] * h) / 100;
// words round a circle: a is the angle of their middle, 0 at the top, clockwise; in: they read from inside, along the foot
export function arc(x, y, r, text, h, c, a = 0, o = {}) {
  const ch = [...String(text)],
    w = ch.map(q => width(q, h, o) + (o.sp || 0)),
    all = w.reduce((p, q) => p + q, 0);
  let p = -all / 2;
  return ch
    .map((q, i) => {
      const t = ((p + w[i] / 2) / r) * (180 / Math.PI);
      p += w[i];
      if (q === " ") return "";
      const g = o.in ? a - t : a + t,
        z = (g * Math.PI) / 180;
      return T(x + Math.sin(z) * r, y - Math.cos(z) * r, q, h, c, { ...o, rot: o.in ? n(g + 180) : n(g) });
    })
    .join("");
}

/* ---------- the sheet a pedal is drawn on ---------- */
export function sheet(id, dim) {
  const defs = {},
    // what is under the case, printed on it, and standing on it
    lay = { u: "", p: "", h: "" },
    // what stands on the case goes on in one piece each (a knob, a switch, a light), with what it is and where its middle
    // is, so js/make.js can mount them one by one
    tops = [],
    put = (kind, x, y, ...s) => {
      const t = s.join("");
      lay.h += t;
      if (t) tops.push({ kind, x, y, svg: t });
    },
    def = (key, make) => ((defs[key] ||= make(id + key)), `url(#${id + key})`),
    stops = s =>
      s
        .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? "" : ` stop-opacity="${a}"`}/>`)
        .join("");
  const k = {
    dim,
    id,
    lay,
    tops,
    c: "#888",
    body: "",
    floor: [100, 50, 177],
    jacks: [], // where the sockets are, for the Board's patch cables: [side, x, y, "in" or "out" where it needs saying]
    get defs() {
      return Object.values(defs).join("");
    },
    // a colour, or grey on a pedal the player does not own yet
    g: (c, a = 0.32) => (dim ? grey(a) : c),
    p: (...s) => void (dim || (lay.p += s.join(""))),
    h: (...s) => put("", 0, 0, ...s),
    hp: (...s) => void (dim || put("", 0, 0, ...s)),
    u: (...s) => void (lay.u += s.join("")),
    // colours that run: straight (from x1 y1 to x2 y2) and round
    lg: (key, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
      def(
        key,
        i => `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`
      ),
    rg: (key, s, x = 0.36, y = 0.3, r = 0.75) =>
      def(key, i => `<radialGradient id="${i}" cx="${x}" cy="${y}" r="${r}">${stops(s)}</radialGradient>`),
    // a drawing that repeats
    pat: (key, w, h, s, m = "") =>
      def(key, i => `<pattern id="${i}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${m}>${s}</pattern>`),
    clip: (key, s) => (def(key, i => `<clipPath id="${i}">${s}</clipPath>`), `clip-path="url(#${id + key})"`)
  };
  const metal = () =>
      dim
        ? grey(0.4)
        : k.lg(
            "mt",
            [
              [0, "#f7f8f9"],
              [0.3, "#c3c7cb"],
              [0.5, "#8d9197"],
              [0.7, "#d9dcdf"],
              [1, "#7b7f85"]
            ],
            0.1,
            0,
            0.9,
            1
          ),
    ball = () =>
      k.rg("bl", [
        [0, "#fff", 0.62],
        [0.45, "#fff", 0.06],
        [1, "#000", 0.42]
      ]),
    drop = (x, y, r, o = 0.4) =>
      dim ? "" : O(x + r * 0.16, y + r * 0.26, r * 1.07, r * 1.05, "#000", `opacity="${o}"`);
  Object.assign(k, { metal, ball, drop });

  /* the case: a box with round corners, or any outline with its own box for the shadow */
  const edge = (el, o) => {
    if (dim || o.flat) return;
    // the light runs along the top and left edge, the shade along the bottom and right
    k.edge =
      el.replace(/\/>$/, ` fill="none" stroke="#000" stroke-opacity=".34" stroke-width=".9"/>`) + (o.inner || "");
  };
  k.case = (x, y, w, h, r, c, o = {}) => {
    k.c = dim ? grey(0.22) : c;
    k.box = [x, y, w, h];
    k.body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
    k.floor = o.floor || [n(x + w / 2), n(w / 2 + 5), n(y + h + 5)];
    const i = o.lip ?? 1.3,
      a = Math.max(0.5, r - i);
    edge(k.body, {
      ...o,
      inner:
        S(
          `M${n(x + i)} ${n(y + h - r)}V${n(y + r)}A${n(a)} ${n(a)} 0 0 1 ${n(x + r)} ${n(y + i)}H${n(x + w - r)}`,
          "#fff",
          o.lw || 1.2,
          'stroke-opacity=".4" stroke-linecap="round"'
        ) +
        S(
          `M${n(x + w - i)} ${n(y + r)}V${n(y + h - r)}A${n(a)} ${n(a)} 0 0 1 ${n(x + w - r)} ${n(y + h - i)}H${n(x + r)}`,
          "#000",
          o.lw || 1.2,
          'stroke-opacity=".28" stroke-linecap="round"'
        )
    });
  };
  k.shape = (d, c, box, o = {}) => {
    k.c = dim ? grey(0.22) : c;
    k.box = box;
    k.body = `<path d="${d}"/>`;
    k.floor = o.floor || [n(box[0] + box[2] / 2), n(box[2] / 2 + 5), n(box[1] + box[3] + 5)];
    edge(k.body, { ...o, inner: o.hi ? S(o.hi, "#fff", 1.2, 'stroke-opacity=".4" stroke-linecap="round"') : "" });
  };
  k.over = f => k.body.replace(/\/>$/, ` fill="${f}"/>`);

  /* what a case is finished in: laid over its colour, under the print. Each is a tile of short strokes, one path for each
     tone; a stroke near the tile's edge is drawn on both sides of it, so the joins don't show */
  const grain = (key, w, h, seed, tones, step, m) => {
      const r = rnd(seed),
        f = v => +v.toFixed(1);
      return k.pat(
        key,
        w,
        h,
        (made[key + w + seed] ||= tones
          .map(([col, op, sw, count]) => {
            let d = "";
            for (let i = 0; i < count; i++) {
              const x = r() * w,
                y = r() * h,
                t = step(r),
                e = sw + 1.5;
              for (const a of [0, w, -w])
                for (const b of [0, h, -h])
                  if (x + a > -e && x + a < w + e && y + b > -e && y + b < h + e) d += `M${f(x + a)} ${f(y + b)}${t}`;
            }
            return S(d, col, sw, `opacity="${op}" stroke-linecap="round"`);
          })
          .join("")),
        m
      );
    },
    dot = () => "h.01",
    bit = len => r => {
      const a = r() * 6.3,
        q = len * (0.5 + r() * 0.5);
      return `l${+(Math.cos(a) * q).toFixed(1)} ${+(Math.sin(a) * q).toFixed(1)}`;
    };
  const SKIN = {
    // hammered paint: pools and dimples
    hammer: o => {
      const s = o.s || 1;
      return grain(
        "hm",
        41 * s,
        37 * s,
        o.seed || 77,
        [
          ["#000", 0.16, 2.6 * s, 46],
          ["#fff", 0.17, 1.9 * s, 60],
          ["#000", 0.14, 1.2 * s, 60],
          ["#fff", 0.24, 0.8 * s, 70]
        ],
        bit(2.2 * s)
      );
    },
    // rough powder paint
    speck: o =>
      grain(
        "sp",
        31,
        29,
        o.seed || 31,
        [
          ["#000", 0.26, 0.9, 90],
          ["#fff", 0.17, 0.7, 90]
        ],
        dot
      ),
    // metal flake
    flake: o =>
      grain(
        "fl",
        33,
        31,
        o.seed || 91,
        [
          ["#000", 0.3, 0.4, 110],
          ["#fff", 0.5, 0.35, 150],
          ["#fff", 0.8, 0.5, 26]
        ],
        dot
      ),
    // brushed steel: long fine lines
    brush: o =>
      grain(
        "br",
        90,
        23,
        o.seed || 13,
        [
          ["#fff", 0.3, 0.45, 20],
          ["#000", 0.14, 0.45, 20],
          ["#fff", 0.14, 0.9, 10]
        ],
        r => `h${20 + Math.round(r() * 45)}`,
        o.up ? 'patternTransform="rotate(90)"' : ""
      ),
    // short fibres of flocking
    velvet: () =>
      grain(
        "vl",
        27,
        25,
        57,
        [
          ["#000", 0.24, 0.5, 120],
          ["#fff", 0.2, 0.45, 130]
        ],
        bit(1.6)
      ),
    // the pebbled cloth of an amplifier case
    tolex: o =>
      grain(
        "tx",
        29,
        27,
        o.seed || 19,
        [
          ["#000", 0.22, 1, 60],
          ["#fff", 0.2, 0.7, 70]
        ],
        bit(1.8)
      )
  };
  k.fill = (kind, o = {}) => SKIN[kind](o);
  k.skin = (kind, o = {}) => k.p(k.over(k.fill(kind, o)).replace(/\/>$/, ` opacity="${o.op ?? 1}"/>`));

  /* knobs: s picks the kind, a how far it is turned (0 points up), c its colour, cap its top, l its line
     r round, ridged edge   b small-pedal skirt with a coloured cap   c chicken head   p round with a pointed nose
     m black with a silver top   s all silver   f big with deep ridges   d black on a silver skirt   k plain smooth */
  k.knob = (x, y, r, o = {}) => {
    const s = o.s || "r",
      c = k.g(o.c || "#1b1c1e", 0.38),
      a = o.a ?? -38,
      l = o.l || "#f5f5f0",
      dark = o.c ? parseInt(o.c.slice(1, 3), 16) < 110 : true,
      rim = dark ? "rgba(255,255,255,.34)" : "rgba(0,0,0,.3)",
      line = (r0, r1, w, col = l) =>
        `<path d="M0 ${n(-r0)}V${n(-r1)}" transform="rotate(${n(a)})" stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round"/>`,
      // ridges: a dashed ring right at the edge
      teeth = (q, w, count, col = rim) => {
        const p = (Math.PI * 2 * q) / count;
        return `<circle r="${n(q)}" fill="none" stroke="${col}" stroke-width="${n(w)}" stroke-dasharray="${n(p * 0.42)} ${n(p * 0.58)}"/>`;
      },
      disc = (q, f, m = "") => `<circle r="${n(q)}" fill="${f}" ${m}/>`;
    let g = "";
    const lw = o.lw || Math.max(1.3, r * 0.19);
    if (dim) {
      k.h(C(x, y, r, c));
      return;
    }
    if (s === "r")
      g =
        disc(r, c, `stroke="${rim}" stroke-width=".5"`) +
        teeth(r - r * 0.09, r * 0.17, Math.round(r * 2.4)) +
        disc(r * 0.74, c, `stroke="#000" stroke-opacity=".45" stroke-width=".7"`) +
        disc(r * 0.74, ball()) +
        line(r * 0.22, r * 0.96, lw);
    else if (s === "k")
      g =
        disc(r, c, `stroke="${rim}" stroke-width=".6"`) +
        disc(r, ball()) +
        disc(r * 0.72, c, 'opacity=".75"') +
        line(r * 0.3, r * 0.92, lw);
    else if (s === "b")
      g =
        disc(r, k.g("#17181a"), `stroke="rgba(255,255,255,.4)" stroke-width=".5"`) +
        teeth(r * 0.88, r * 0.2, Math.round(r * 2.6), "rgba(255,255,255,.3)") +
        disc(r * 0.66, o.cap || "#1c1d20", `stroke="#000" stroke-opacity=".6" stroke-width=".7"`) +
        disc(r * 0.66, ball()) +
        line(r * 0.12, r * 0.98, lw, l);
    else if (s === "m")
      g =
        disc(r, c, `stroke="${rim}" stroke-width=".5"`) +
        teeth(r * 0.9, r * 0.18, Math.round(r * 2.4)) +
        disc(r * 0.68, o.cap || metal(), 'stroke="#000" stroke-opacity=".5" stroke-width=".6"') +
        (o.cap
          ? disc(r * 0.68, ball())
          : `<circle r="${n(r * 0.44)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".5"/>`) +
        line(r * 0.72, r * 0.98, lw) +
        line(r * 0.34, r * 0.62, lw * 0.8, o.il || "#2a2b2d");
    else if (s === "s")
      g =
        disc(r, metal(), 'stroke="#3b3d41" stroke-width=".7"') +
        teeth(r * 0.9, r * 0.18, Math.round(r * 3), "rgba(0,0,0,.42)") +
        disc(r * 0.72, metal(), 'stroke="#fff" stroke-opacity=".7" stroke-width=".6"') +
        line(r * 0.2, r * 0.94, lw, o.l || "#222326");
    else if (s === "f")
      g =
        disc(r * 0.9, c) +
        teeth(r * 0.9, r * 0.24, 14, dark ? shade(o.c || "#1b1c1e", 0.13) : c) +
        disc(r * 0.8, c, `stroke="${rim}" stroke-width=".5"`) +
        disc(r * 0.8, ball()) +
        disc(r * 0.56, c, 'opacity=".7"') +
        line(r * 0.25, r * 0.97, lw);
    else if (s === "d")
      g =
        disc(r, o.sk || metal(), 'stroke="#2c2d30" stroke-width=".7"') +
        disc(r * 0.7, c, `stroke="#000" stroke-opacity=".5" stroke-width=".6"`) +
        teeth(r * 0.63, r * 0.12, Math.round(r * 1.8)) +
        disc(r * 0.54, ball()) +
        line(r * 0.1, r * 0.66, lw) +
        line(r * 0.76, r * 0.95, lw * 0.7, "#222");
    else if (s === "p") {
      const q = r * 0.9;
      g =
        `<path transform="rotate(${n(a)})" d="M${n(-q * 0.5)} ${n(-q * 0.86)}L0 ${n(-r * 1.32)}L${n(q * 0.5)} ${n(-q * 0.86)}Z" fill="${c}" stroke="${rim}" stroke-width=".5"/>` +
        disc(q, c, `stroke="${rim}" stroke-width=".5"`) +
        disc(q, ball()) +
        disc(q * 0.74, c, `stroke="#000" stroke-opacity=".3" stroke-width=".6"`) +
        disc(q * 0.74, ball(), 'opacity=".8"') +
        line(r * 0.98, r * 1.2, lw * 0.75);
    } else if (s === "c") {
      const q = r;
      g =
        disc(q * 0.74, c, `stroke="${rim}" stroke-width=".5"`) +
        disc(q * 0.74, ball(), 'opacity=".6"') +
        `<g transform="rotate(${n(a)})"><path d="M0 ${n(-q * 1.22)}C${n(q * 0.16)} ${n(-q * 0.9)} ${n(q * 0.42)} ${n(-q * 0.4)} ${n(q * 0.44)} ${n(q * 0.05)}V${n(q * 0.82)}Q0 ${n(q * 1.04)} ${n(-q * 0.44)} ${n(q * 0.82)}V${n(q * 0.05)}C${n(-q * 0.42)} ${n(-q * 0.4)} ${n(-q * 0.16)} ${n(-q * 0.9)} 0 ${n(-q * 1.22)}Z" fill="${c}" stroke="${rim}" stroke-width=".55"/>` +
        `<path d="M${n(-q * 0.2)} ${n(q * 0.7)}V${n(-q * 0.1)}L0 ${n(-q * 0.95)}" fill="none" stroke="#fff" stroke-opacity="${dark ? 0.3 : 0.7}" stroke-width="${n(q * 0.13)}" stroke-linejoin="round" stroke-linecap="round"/></g>` +
        line(q * 0.3, q * 1.02, lw * 0.75);
    }
    put("knob", x, y, drop(x, y, r), at(x, y, g));
  };
  // dial marks round a knob: from and to in degrees, count of them, how long
  k.dial = (x, y, r, o = {}) => {
    const a0 = o.from ?? -140,
      a1 = o.to ?? 140,
      c = o.n || 11,
      len = o.len || 2.2;
    let d = "";
    for (let i = 0; i < c; i++) {
      const z = ((a0 + ((a1 - a0) * i) / (c - 1)) * Math.PI) / 180,
        s = Math.sin(z),
        q = -Math.cos(z);
      d += `M${n(x + s * r)} ${n(y + q * r)}L${n(x + s * (r + len))} ${n(y + q * (r + len))}`;
    }
    return S(d, o.c || "#fff", o.w || 0.8);
  };

  /* a footswitch: washer, six-sided nut and a button that stands up. big: the wide chrome dome of the Russian ones */
  k.foot = (x, y, r = 10, o = {}) => {
    if (dim) return k.h(C(x, y, r, grey(0.36)), C(x, y, r * 0.55, grey(0.4)));
    const hex = rep(6, i => {
      const z = ((i * 60 + 12) * Math.PI) / 180;
      return `${i ? "L" : "M"}${n(Math.cos(z) * r * 0.86)} ${n(Math.sin(z) * r * 0.86)}`;
    });
    put(
      "foot",
      x,
      y,
      drop(x, y, r, 0.45),
      at(
        x,
        y,
        (o.wash === 0
          ? ""
          : `<circle r="${n(r)}" fill="${o.wc || metal()}" stroke="#2f3135" stroke-width=".7"/><circle r="${n(r * 0.92)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".5"/>`) +
          (o.big
            ? ""
            : `<path d="${hex}Z" fill="#a9adb2" stroke="#4a4d52" stroke-width=".7" stroke-linejoin="round"/>` +
              `<path d="${hex}Z" fill="${ball()}" opacity=".55"/>`) +
          O(r * 0.1, r * 0.14, r * (o.big ? 0.84 : 0.6), r * (o.big ? 0.84 : 0.6), "#000", 'opacity=".5"') +
          `<circle r="${n(r * (o.big ? 0.8 : 0.55))}" fill="${o.c || "#d6d9dc"}" stroke="#303236" stroke-width=".7"/>` +
          `<circle r="${n(r * (o.big ? 0.8 : 0.55))}" fill="${ball()}"/>` +
          O(-r * 0.17, -r * 0.2, r * 0.2, r * 0.13, "#fff", 'opacity=".85" transform="rotate(-35)"')
      )
    );
  };
  // a jack or plug socket at the edge of the case, seen from above: side l r t b, and where along it
  k.jack = (side, v, o = {}) => {
    const [x, y, w, h] = k.box,
      z = o.r || 5.5,
      out = o.out || 5,
      [cx, cy, a] = {
        l: [x + (o.in || 0), v, -90],
        r: [x + w - (o.in || 0), v, 90],
        t: [v, y + (o.in || 0), 0],
        b: [v, y + h - (o.in || 0), 180]
      }[side];
    k.jacks.push([side, cx, cy, o.io]);
    k.u(
      at(
        cx,
        cy,
        dim
          ? R(-z, -out, z * 2, out + 3, 1, grey(0.32))
          : R(-z * 0.72, -out, z * 1.44, out, 1, "#3a3c40") +
              rep(3, i => L(-z * 0.72, -out + 1 + i * 1.3, z * 0.72, -out + 1 + i * 1.3, "#aeb2b7", 0.5)) +
              R(
                -z,
                -out * 0.52,
                z * 2,
                out * 0.52 + 3,
                0.8,
                k.lg(
                  "jk",
                  [
                    [0, "#8d9197"],
                    [0.35, "#f1f2f4"],
                    [0.6, "#a5a9ae"],
                    [1, "#6c7075"]
                  ],
                  0,
                  0,
                  1,
                  0
                ),
                'stroke="#33353a" stroke-width=".5"'
              ),
        a
      )
    );
  };
  // a knob on the edge of the case, seen from its side: side t b l r, where along it, w across, len how far it stands out
  k.stub = (side, v, w = 16, len = 11, o = {}) => {
    const [x, y, bw, bh] = k.box,
      [cx, cy, a] = { l: [x, v, -90], r: [x + bw, v, 90], t: [v, y, 0], b: [v, y + bh + 4, 180] }[side],
      c = o.c || "#1c1d1f",
      cap = o.cap ? 2.6 : 0;
    k.u(
      at(
        cx,
        cy,
        dim
          ? R(-w / 2, -len, w, len + 3, 2, grey(0.34))
          : R(-w / 2, -len, w, len + 3, 2, c, 'stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
              rep(Math.round(w / 1.7), i =>
                L(
                  -w / 2 + 1 + i * 1.7,
                  -len + cap + 0.6,
                  -w / 2 + 1 + i * 1.7,
                  2,
                  parseInt(c.slice(1, 3), 16) < 110 ? "#fff" : "#000",
                  0.6,
                  'opacity=".22"'
                )
              ) +
              (cap ? R(-w / 2 + 1, -len - 0.6, w - 2, cap, 1, "#d9dcdf", 'stroke="#33353a" stroke-width=".5"') : "") +
              R(
                -w / 2,
                -len,
                w,
                len + 3,
                2,
                k.lg(
                  "sb",
                  [
                    [0, "#fff", 0.1],
                    [0.28, "#fff", 0.42],
                    [0.5, "#fff", 0],
                    [1, "#000", 0.45]
                  ],
                  0,
                  0,
                  1,
                  0
                )
              ),
        a
      )
    );
  };
  // a socket seen from the front, on a panel
  k.sock = (x, y, r = 5, o = {}) => {
    if (o.io) k.jacks.push(["f", x, y, o.io]);
    k.h(
      dim
        ? C(x, y, r, grey(0.34))
        : drop(x, y, r, 0.3) +
            C(x, y, r, metal(), 'stroke="#2f3135" stroke-width=".6"') +
            C(x, y, r * 0.68, o.c || "#232427", 'stroke="#fff" stroke-opacity=".35" stroke-width=".5"') +
            C(x, y, r * 0.36, "#000")
    );
  };
  // a socket that the drawing doesn't show, or shows in another way: only the patch cables need it
  k.plug = (side, x, y, io) => k.jacks.push([side, x, y, io]);
  // a light in its ring
  k.led = (x, y, r = 3, c = "#ff3126", o = {}) => {
    // only the red ones carry the names the style sheets light and dim: those rules paint them red
    const red = c === "#ff3126" && !o.off;
    if (dim) return k.h(C(x, y, r, grey(0.34)));
    const bez =
      o.bez === 0 ? "" : C(x, y, r * 1.5, o.bez || "#2a2b2e", 'stroke="#fff" stroke-opacity=".35" stroke-width=".5"');
    put(
      "led",
      x,
      y,
      bez,
      o.off
        ? ""
        : `<circle${red ? ' class="ledg"' : ""} cx="${x}" cy="${y}" r="${n(r * 2.3)}" fill="${c}" opacity=".25"/>`,
      `<circle${red ? ' class="led"' : ""} cx="${x}" cy="${y}" r="${r}" fill="${o.off ? shade(c, -0.45) : c}"/>`,
      O(x - r * 0.3, y - r * 0.35, r * 0.38, r * 0.27, "#fff", 'opacity=".8"')
    );
    // the same light before it is switched on, for js/make.js
    if (!o.off) Object.assign(tops[tops.length - 1], { r, c, dark: bez + C(x, y, r, shade(c, -0.6)) });
  };
  k.screw = (x, y, r = 2.6, a = 35, o = {}) => {
    if (dim) return;
    const q = r * 0.62;
    put(
      "screw",
      x,
      y,
      C(x + 0.3, y + 0.5, r * 1.12, "#000", 'opacity=".35"'),
      C(x, y, r, o.c || metal(), 'stroke="#2f3135" stroke-width=".4"'),
      at(x, y, S(o.hex ? `M${-q} 0H${q}` : `M${n(-q)} 0H${n(q)}M0 ${n(-q)}V${n(q)}`, "#26282b", n(r * 0.34)), a)
    );
  };
  // a toggle switch: which way its bat points (u d l r) and how long it is
  k.toggle = (x, y, way = "u", len = 9, o = {}) => {
    const a = { u: 0, d: 180, l: -90, r: 90 }[way] ?? way,
      r = o.r || 4.2;
    k.h(
      dim
        ? C(x, y, r, grey(0.34))
        : drop(x, y, r, 0.35) +
            C(x, y, r, metal(), 'stroke="#33353a" stroke-width=".6"') +
            C(x, y, r * 0.55, "#2a2c2f") +
            at(
              x,
              y,
              D(
                `M-1.1 0L-1.7 ${-len}A1.7 1.7 0 0 1 1.7 ${-len}L1.1 0Z`,
                "#d9dcdf",
                'stroke="#3b3d41" stroke-width=".5"'
              ) + L(-0.5, -1, -0.7, -len, "#fff", 0.8, 'opacity=".9"'),
              a
            )
    );
  };
  // a slide switch: its slot, and which part of it the button stands in (0 to 1)
  k.slide = (x, y, w, h, p = 0, o = {}) => {
    const up = h > w,
      b = Math.min(w, h),
      q = up ? [x, y + p * (h - b)] : [x + p * (w - b), y];
    k.h(
      dim
        ? R(x, y, w, h, 1, grey(0.32))
        : R(x - 1.4, y - 1.4, w + 2.8, h + 2.8, 1.2, o.pl || metal(), 'stroke="#33353a" stroke-width=".5"') +
            R(x, y, w, h, 0.6, "#0d0d0e") +
            R(
              q[0] + 0.4,
              q[1] + 0.4,
              b - 0.8,
              b - 0.8,
              0.6,
              o.c || "#3a3c40",
              'stroke="#fff" stroke-opacity=".4" stroke-width=".5"'
            ) +
            rep(3, i =>
              up
                ? L(
                    q[0] + 1,
                    q[1] + b * (0.3 + i * 0.2),
                    q[0] + b - 1,
                    q[1] + b * (0.3 + i * 0.2),
                    "#fff",
                    0.4,
                    'opacity=".35"'
                  )
                : L(
                    q[0] + b * (0.3 + i * 0.2),
                    q[1] + 1,
                    q[0] + b * (0.3 + i * 0.2),
                    q[1] + b - 1,
                    "#fff",
                    0.4,
                    'opacity=".35"'
                  )
            )
    );
  };
  // a raised pad: rubber, plastic or metal, with light on its upper edge
  k.pad = (x, y, w, h, r, c, o = {}) =>
    k.h(
      dim
        ? R(x, y, w, h, r, grey(0.3))
        : R(x + 0.8, y + 1.8, w, h, r, "#000", 'opacity=".45"') +
            R(x, y, w, h, r, c, 'stroke="#000" stroke-opacity=".5" stroke-width=".7"') +
            (o.ribs
              ? rep(o.ribs, i => {
                  const yy = y + ((i + 0.5) * h) / o.ribs;
                  return (
                    L(x + 3, yy, x + w - 3, yy, "#000", n((h / o.ribs) * 0.4), 'opacity=".5" stroke-linecap="round"') +
                    L(
                      x + 3,
                      yy - (h / o.ribs) * 0.32,
                      x + w - 3,
                      yy - (h / o.ribs) * 0.32,
                      "#fff",
                      0.6,
                      'opacity=".22" stroke-linecap="round"'
                    )
                  );
                })
              : "") +
            R(
              x,
              y,
              w,
              h,
              r,
              k.lg("pd", [
                [0, "#fff", 0.2],
                [0.12, "#fff", 0.03],
                [0.8, "#000", 0],
                [1, "#000", 0.3]
              ])
            ) +
            L(x + r, y + 0.7, x + w - r, y + 0.7, "#fff", 0.8, 'opacity=".4" stroke-linecap="round"')
    );
  return k;
}

/* the small pedal of one Japanese maker, which seventeen cards share: knobs and light on the upper part, sockets named at
   the sides, the name set to the right, and the tall plain pad with its black thumbscrew.
   o: c case, ink its print, knobs [[name, cap colour, turned]], name lines, sub the model, pad and panel their own colours */
export function compact(k, o) {
  const ink = o.ink || "#f4f2ec",
    y0 = 24;
  k.case(55, y0, 90, 148, 3.5, o.c, { lip: 1.2 });
  k.jack("l", 74, { r: 6 });
  k.jack("r", 74, { r: 6 });
  if (o.skin !== 0) k.skin("speck", { op: 0.55 });
  if (o.panel) k.p(R(o.px || 58, 27, 200 - 2 * (o.px || 58), o.ph || 43, 2, o.panel));
  // the fold where the front half opens
  k.p(L(55, 70, 145, 70, "#000", 1.4, 'opacity=".5"'), L(55, 71.3, 145, 71.3, "#fff", 0.8, 'opacity=".28"'));
  o.face?.(k, ink);
  const kn = o.knobs || [],
    m = kn.length,
    r = o.r || (m > 3 ? 8.4 : m === 3 ? 10.2 : 11),
    x = o.kx || { 1: [100], 2: [78, 122], 3: [71.5, 100, 128.5], 4: [68.5, 89.5, 110.5, 131.5] }[m],
    ky = o.ky || 45;
  kn.forEach(([t, cap, a, kc], i) => {
    if (o.marks !== 0) k.p(k.dial(x[i], ky, r + 1.3, { n: 11, len: 1.5, w: 0.55, c: o.pink || ink }));
    k.p(
      T(x[i], o.low ? ky + r + 5.4 : ky - r - 4.2, t, m > 3 ? 2.7 : 3, o.pink || ink, { w: m > 3 ? 20 : 27, f: "a" })
    );
    k.knob(x[i], ky, r, { s: "b", cap: cap || "#1d1e21", a: a ?? -40, l: kc || "#f7f7f2" });
  });
  if (o.led !== 0) {
    k.p(T(100, (o.ly || 65) - 3.9, o.lt || "CHECK", 2.1, o.pink || ink));
    k.led(100, o.ly || 65, 2);
  }
  if (o.jacks !== 0)
    k.p(
      T(60, 77.4, "OUTPUT", 2.3, ink, { al: "s" }),
      D("M58.6 80.2l-2.4 1.6 2.4 1.6z", ink),
      L(58, 81.8, 68, 81.8, ink, 0.7),
      T(140, 77.4, "INPUT", 2.3, ink, { al: "e" }),
      D("M133.8 80.2l-2.4 1.6 2.4 1.6z", ink),
      L(133, 81.8, 143, 81.8, ink, 0.7)
    );
  // the name, in the wide square letters all of them wear
  const f = o.f || "audiowide-400";
  if (o.name)
    k.p(
      ...[].concat(o.name).map((t, i, all) =>
        W(f, o.nx || 139, 97 - (all.length - 1 - i) * (o.lh || 8.4), t, (o.nh || 6.4) * (o.k?.[i] || 1), ink, {
          al: o.al || "e",
          w: o.nw || 60
        })
      ),
      o.sub ? T(o.sx || 61, o.sy || 97, o.sub, o.sh || 4.2, ink, { al: o.sal || "s", f: "b" }) : ""
    );
  // the pad you press, and the thumbscrew that opens it
  k.pad(60.5, 103, 79, 54, 3, o.pad || "#1c1d1f");
  k.h(
    k.dim
      ? C(100, 165, 4.2, grey(0.34))
      : C(100.6, 165.9, 4.8, "#000", 'opacity=".4"') +
          C(100, 165, 4.5, "#1a1b1d", 'stroke="#fff" stroke-opacity=".32" stroke-width=".6"') +
          `<circle cx="100" cy="165" r="3.9" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.3" stroke-dasharray=".8 .9"/>` +
          L(97.8, 165, 102.2, 165, "#000", 1.2)
  );
}

/* the other way they lay three knobs out: two big ones with their names under them, a small one between and lower with its
   name above it. v: [x, y, r, name, turned] for each */
export function three(k, ink, v, cap, l) {
  for (const [x, y, r, t, a] of v) {
    k.p(
      k.dial(x, y, r + 1.2, { n: 11, len: 1.5, w: 0.6, c: ink }),
      T(x, r < 9 ? y - r - 3.6 : y + r + 6, t, 2.7, ink, { w: 28 })
    );
    k.knob(x, y, r, { s: "b", a, cap, l: l || "#f7f7f2" });
  }
  k.p(T(100, 28.8, "CHECK", 2.1, ink));
  k.led(100, 32.8, 2);
}
