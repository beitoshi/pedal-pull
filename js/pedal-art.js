/* Pedal Pull: drawing the pedals and their cards.
   Each pedal is drawn as SVG by its own function in the draw-*.js files; here it gets its floor, light and card.
   Nothing here changes the save. */
import { esc, P, S, secret, shortName, TIERS } from "./core.js";
import { DRIVES } from "./draw-drives.js";
import { ECHOES } from "./draw-echoes.js";
import { FUZZES } from "./draw-fuzzes.js";
import { sheet } from "./draw-kit.js";
import { WAVES } from "./draw-waves.js";

/* ---------- art: each pedal drawn from its shape, colour and knobs ---------- */
let uid = 0;
const DRAW = { ...DRIVES, ...FUZZES, ...ECHOES, ...WAVES };
// foil: the pedal's own finish on its page (on a card the foil lies over the whole card, css/4-cards.css)
export function art(p, dim, worn, foil) {
  const id = "g" + ++uid,
    k = sheet(id, !!dim);
  DRAW[p.id]?.(k);
  return framed(id, k, dim, worn && !dim ? roadWorn(p, id, k.body) : "", foil && !dim ? foilOn(k) : "");
}
/* the same drawing in layers, for a pedal being made on its page (js/make.js): what it stands on, its bare case, its
   print, and one by one the parts that stand on top. Each layer is a drawing of its own, all in the same box; the colours
   they share are in the first */
export function layers(p, worn) {
  const id = "g" + ++uid,
    k = sheet(id, false);
  DRAW[p.id]?.(k);
  return {
    defs: `<defs>${light(id)}${k.defs}</defs>`,
    floor: floorShadow(k.floor),
    jacks: k.lay.u,
    body: k.body,
    c: k.c,
    box: k.box,
    case: lip(k) + `<g class="mbody" fill="${k.c}">${k.body}</g>`,
    print: k.lay.p,
    light: k.over(`url(#${id})`) + (k.edge || ""),
    tops: k.tops,
    worn: worn ? roadWorn(p, id, k.body) : ""
  };
}
/* which socket the guitar's side goes into and which one leads on to the amp, as [side, x, y] in the drawing's own box
   of 200 by 200: side l r t b is the edge it is on, f the face. Seen from above nearly every pedal takes the guitar in on
   its right and sends it out on its left, so only the ones that don't say so in their drawing (io) */
const SOCKETS = {};
export const sockets = p => {
  if (!SOCKETS[p.id]) {
    const k = sheet("s", true);
    DRAW[p.id]?.(k);
    const by = k.jacks.filter(j => !j[3]).sort((a, b) => a[1] - b[1]),
      one = io => k.jacks.find(j => j[3] === io);
    SOCKETS[p.id] = { box: k.box, in: one("in") || by[by.length - 1], out: one("out") || by[0] };
  }
  return SOCKETS[p.id];
};
// the lights on a pedal that are on, for the flare on the Board: each with its middle (x, y) in the drawing's box and its colour c
export const lights = p => {
  const k = sheet("s", false);
  DRAW[p.id]?.(k);
  return k.tops.filter(t => t.dark);
};
// one light, from the left and a little above, like a lamp beside the bench: the left side catches it and the right side
// falls into shade
const light = id =>
  `<linearGradient id="${id}" x1="0" y1=".3" x2="1" y2=".7">` +
  `<stop offset="0" stop-color="#fff" stop-opacity=".3"/>` +
  `<stop offset=".38" stop-color="#fff" stop-opacity="0"/>` +
  `<stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>`;
const lip = k =>
  `<g class="lip" transform="translate(0 5)"><g fill="${k.c}">${k.body}</g><g fill="#000" opacity=".42">${k.body}</g></g>`;
/* a foil finish on the case: thin pearl bands on a slant, see-through so the print still reads, with a few hard streaks
   where the sheet catches the light */
const PEARL = ["#ff9fd8", "#9fe4ff", "#fff0a0", "#b9a4ff", "#a6ffd9", "#ffc4a0"];
export const foilOn = ({ body, id }) => {
  const f = id + "fo",
    n = PEARL.length;
  return (
    `<linearGradient id="${f}" gradientUnits="userSpaceOnUse" x1="40" y1="30" x2="112" y2="72" spreadMethod="repeat">` +
    [...PEARL, PEARL[0]].map((c, i) => `<stop offset="${(i / n).toFixed(3)}" stop-color="${c}"/>`).join("") +
    `</linearGradient><linearGradient id="${f}s" gradientUnits="userSpaceOnUse" x1="30" y1="40" x2="164" y2="118">` +
    [
      [0, 0],
      [0.2, 0],
      [0.27, 0.5],
      [0.31, 0.08],
      [0.36, 0.26],
      [0.41, 0],
      [0.66, 0],
      [0.71, 0.34],
      [0.74, 0]
    ]
      .map(([o, a]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`)
      .join("") +
    `</linearGradient><g fill="url(#${f})" opacity=".36">${body}</g><g fill="url(#${f}s)">${body}</g>`
  );
};
/* a finished drawing: the shadow on the floor, what stands under the case, the case with its lower side, the print with
   the light over it, and the parts that stand on top */
const framed = (id, k, dim, worn, foil = "") =>
  `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>${light(id)}${k.defs}</defs>` +
  floorShadow(k.floor) +
  k.lay.u +
  // the box's lower side, so the pedal reads as a metal box and not a flat cut-out
  (dim ? "" : lip(k)) +
  `<g fill="${k.c}">${k.body}</g>${k.lay.p}${foil}${dim ? "" : k.over(`url(#${id})`) + (k.edge || "")}${k.lay.h}${worn}` +
  (dim
    ? `<text x="100" y="118" text-anchor="middle" font-family="Plus Jakarta Sans, ` +
      `sans-serif" font-weight="800" font-size="46" fill="rgba(128,128,140,.75)">?</text>`
    : "") +
  `</svg>`;
// two soft ovals, one wide and faint, one close and darker, straight under the case
const floorShadow = ([x, r, y]) => {
  const h = Math.max(6, Math.round(r * 0.12));
  return (
    `<ellipse class="fs" cx="${x}" cy="${y}" rx="${r + 7}" ry="${h + 2}" fill="#000" opacity=".14"/>` +
    `<ellipse class="fs" cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="#000" opacity=".3"/>`
  );
};

/* road-worn art: copy 5 of a pedal scuffs its paint, the way a pedal looks after years on a gigging board.
   The marks are seeded by the pedal's id, so the same pedal always wears the same way. */
export const isWorn = id => (S.owned[id]?.n || 0) >= 5 && !(S.clean && S.clean[id]);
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
  ts808: [0, 3],
  ts9: [0, 2],
  "klon-gold": [0, 18],
  "klon-silver": [0, 18],
  "rat-bud": [0, 9],
  "rat-fringe": [0, 11],
  "rat-metal": [0, 11],
  "bb-original": [0, 2],
  "bb-kot-early": [0, 5],
  "bb-snouse": [0, 5],
  "ts-od855": [0, 3],
  "ts808-ri": [0, 3],
  ts808hw: [0, 3],
  nts: [0, 3],
  "maxon-od808": [0, 3],
  st9: [0, 2],
  "ts9-ri": [0, 2],
  "keeley-ts9": [0, 2],
  ts9dx: [0, 2],
  ts9b: [0, 2],
  ts10: [0, 3],
  ts5: [0, 6],
  ts7: [0, 5],
  tsmini: [0, 6],
  "boss-sd1": [0, 4],
  "rat-filter": [0, 11],
  "rat-vri": [0, 11],
  "rat-white": [0, 5],
  "rat-wfri": [0, 5],
  "rat-black": [0, 5],
  "rat-rat2": [0, 5],
  "rat-rat2s": [0, 5],
  "rat-turbo": [0, 5],
  "rat-ydr": [0, 5],
  "rat-fat": [0, 7],
  "rat-lil": [0, 5],
  "rat-brat": [0, 7],
  "rat-roadkill": [0, 7],
  "rat-deuce": [0, 11],
  "rat-jug": [0, 11],
  ktr: [3, 19],
  soulfood: [0, 5],
  archer: [0, 4],
  tumnus: [0, 7],
  conspiracy: [0, 4],
  horseman: [0, 7],
  zentara: [0, 18],
  badmonkey: [0, 5],
  "bb-reissue": [0, 2],
  "bb-bb2": [0, 5],
  "bb-pot": [0, 4],
  "bb-dot": [0, 8],
  "bb-brothers": [0, 2],
  "bb-mg": [0, 7],
  "bb-pantheon": [0, 3],
  "bb-1962": [0, 7],
  "bb-1962x": [0, 7],
  "bm-tri": [0, 6],
  "bm-ram": [0, 3],
  "bm-opamp": [0, 3],
  "sov-cw": [0, 3],
  "supa-tb": [0, 2],
  "ff-arb": [0, 6],
  "ff-dallas": [0, 6],
  tonebender: [0, 2],
  "oct-octavia": [0, 5],
  "oct-superfuzz": [-2, 0],
  "oct-foxx": [0, 8],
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
  sunface: [0, 3],
  fulltone69: [0, 3],
  "bm-v3": [0, 3],
  "bm-nyc": [0, 3],
  "muff-fuzz": [-12, 12],
  "bm-tri-ri": [0, 5],
  "bm-ram-ri": [0, 5],
  "bm-opamp-ri": [0, 5],
  "sov-tall": [0, 3],
  "sov-green": [0, 3],
  "sov-black": [0, 3],
  "green-ri": [0, 5],
  "little-bm": [0, 6],
  "nano-bm": [0, 5],
  "deluxe-bm": [0, 13],
  "bass-bm": [0, 6],
  bm2: [0, 5],
  hoof: [0, 7],
  musket: [0, 5],
  "behringer-vd": [0, 6],
  fm3: [3, 18],
  "oct-blender": [0, 10],
  "oct-shields": [0, 9],
  "oct-honey": [-5, 6],
  "oct-rocket": [0, 2],
  "oct-octavix": [0, 5],
  "oct-mxr": [0, 6],
  "oct-of2": [0, 7],
  "oct-3699": [0, 3],
  "oct-scrambler": [0, 6],
  "wah-clyde-script": [0, 4],
  "wah-clyde-pic": [2, 6],
  "wah-to-cb": [0, 4],
  "dly-echoplex": [0, 9],
  "dly-copicat": [0, 14],
  "dly-echorec": [0, 15],
  "dly-re201": [0, 17],
  "dly-dmm": [0, 5],
  "rv-6g15": [0, 19],
  "rv-voxer": [0, 18],
  "rv-gramp": [0, 27],
  "rv-prem90": [0, 17],
  "rv-rv2": [0, 4],
  "wah-v846": [0, 4],
  "wah-v846hw": [0, 4],
  "wah-jen-cb": [0, 4],
  "wah-gcb95": [0, 4],
  "wah-gcb95f": [0, 4],
  "wah-cm95": [0, 4],
  "wah-535q": [2, 4],
  "wah-105q": [-3, 4],
  "wah-95q": [0, 4],
  "wah-zw45": [0, 4],
  "wah-sw95": [3, 4],
  "wah-cbm95": [0, 29],
  "wah-morley-pw": [0, 5],
  "wah-badhorsie": [0, 7],
  "dly-ep3": [0, 11],
  "dly-dm1": [0, 9],
  "dly-dm2": [0, 4],
  "dly-dm3": [0, 4],
  "dly-dm2w": [0, 4],
  "dly-dd2": [0, 4],
  "dly-dd3": [0, 4],
  "dly-re2": [0, 4],
  "dly-re20": [0, 10],
  "dly-mm": [0, 8],
  "dly-dmm1100": [0, 11],
  "dly-cc": [0, 6],
  "rv-tube76": [0, 19],
  "rv-63ri": [0, 19],
  "rv-fx45": [0, 5],
  "rv-srv1": [0, 5],
  "rv-spking": [0, 10],
  "rv-rv3": [0, 4],
  "rv-rv5": [0, 4],
  "rv-rv6": [0, 4],
  "rv-hg": [0, 6],
  "rv-bluesky": [0, 6],
  "rv-bigsky": [0, 10],
  "rv-rv500": [0, 9],
  "ch-ce1": [0, 6],
  "ch-ce2": [0, 4],
  "ch-dc2": [0, 4],
  "ch-scf": [0, -5],
  "ph-ps1": [0, 14],
  "ph-p90script": [0, 6],
  "ph-ap7": [0, 6],
  "ph-ph44": [0, 13],
  "ch-ce3": [0, 4],
  "ch-ce5": [0, 4],
  "ch-ch1": [0, 4],
  "ch-ce2w": [0, 4],
  "ch-smallclone": [0, 3],
  "ch-analogman": [0, 5],
  "ch-cs505": [0, 3],
  "ch-cs9": [0, 2],
  "ch-tc10": [0, 3],
  "ch-sch1": [0, 5],
  "ch-fx65": [0, 5],
  "ch-scfgold": [0, -5],
  "ph-p90block": [0, 6],
  "ph-p90": [0, 6],
  "ph-p90sri": [0, 6],
  "ph-p45": [0, 6],
  "ph-minip": [0, 13],
  "ph-smallstone": [0, 6],
  "ph-badstone": [0, 4],
  "ph-mutron": [0, 4],
  "ph-pt909": [0, 3],
  "ph-ph1": [0, 4],
  "ph-ph3": [0, 4],
  "ph-ph7": [0, 5]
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
  ts808: [99.5, 88],
  "klon-gold": [115.3, 88],
  "rat-bud": [104.5, 96],
  "bb-original": [98.5, 87],
  "bm-tri": [101.5, 98],
  "ff-arb": [102.5, 82],
  "oct-octavia": [102, 82],
  "wah-clyde-pic": [102, 92],
  "dly-echoplex": [103.5, 108],
  "rv-6g15": [114, 98],
  "ch-ce1": [103.5, 99],
  "ph-ps1": [109, 98]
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
// the pedal as a full card draws it (centred and sized as on the card), for the share picture and its own page
export const cardArt = (p, worn) => centred(art(p, false, worn), p.id);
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
/* the first year as the tag may print it: big, with the word or the other year that keeps it honest. p.y is only for
   sorting and names one year even where the sources don't, so the words come from p.yr: "About 1978", "1977 or 1978",
   "late 1960s to 1975". No year in there at all: Undated */
export function firstYear(p) {
  const m = /^(.*?)\b(\d{4}s?)(?: or (\d{4}))?/.exec(p.yr),
    word =
      m &&
      /\b(about|around|c\.|by|after|early to mid|early-mid|early|mid|late)(?=[ \d-]|$)/i.exec(m[1])?.[1].toLowerCase();
  if (!m || /\bto $/.test(m[1])) return { big: "Undated" };
  return {
    big: m[2],
    pre: /^(around|c\.)$/.test(word) ? "about" : word?.replace("early-mid", "early to mid"),
    or: m[3]
  };
}
export const yearLine = y => [y.pre, y.big, y.or && `or ${y.or}`].filter(Boolean).join(" ");
// the year on a card's plate, as true as the tag's in the little room there: "c. 1978" for about, "1977/78" for two years
// in a row, and the decade alone where that is all the sources give. pre and post are set small beside the year
export function plateYear(p) {
  const { pre, big, or } = firstYear(p);
  return {
    pre: /^(about|by|after)$/.test(pre) ? pre.replace("about", "c.") : "",
    big,
    post: or && (or - big === 1 ? "/" + or.slice(2) : "\u2002or " + or)
  };
}
// the same in plain words, for the line under an opened card and Battle's big card
export function yearSay(p) {
  const y = plateYear(p);
  return y.big === "Undated" ? "" : `${y.pre} ${y.big}${y.post || ""}`.trim();
}
// what a pedal is called: its name, or its number in the set while the Spoiler-free shelf keeps the name back
export const sayName = p => (secret(p) ? "#" + setNo(p).split("/")[0] : p.n);
// the decade, all a pedal kept back gives away about its age
export const era = p => firstYear(p).big.replace(/^(\d{3})\d(?!\d).*/, "$10s");
const plateYearHTML = p => {
  const y = plateYear(p);
  return y.pre || y.post
    ? `<span class="cyr">${y.pre ? `<small>${y.pre}</small> ` : ""}${y.big}${y.post ? `<small>${y.post}</small>` : ""}</span>`
    : y.big;
};
// year: something else in the year's place (Crate Dig hides it there)
// short: a small card (the Showcase, a box's five), where the name leaves out its maker so it fits two lines
// shelf: a card on the Collection shelf, which the Spoiler-free setting can keep back
export function card(p, o = {}) {
  const own = !!S.owned[p.id] || o.force;
  const foil = own && (o.foil ?? S.owned[p.id]?.foil);
  const full = own,
    kept = o.shelf && !own && secret(p),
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
    `${o.short ? `<span>${esc(noBreak(shortName(p)))}</span>` : esc(noBreak(kept ? sayName(p) : p.n))}</div>` +
    `<div class="art">${full ? scene(p) : kept ? "" : `<span class="setno">${setNo(p)}</span>`}` +
    `${o.badge || ""}` +
    (foil ? `<span class="foiltag">Foil</span>` : "") +
    // how many copies you hold: a tag across from the foil tag, so the plate keeps one height with or without it
    (o.count && S.owned[p.id]?.n > 1 ? `<span class="cnt">x${S.owned[p.id].n}</span>` : "") +
    `${full ? centred(art(p, !own, worn), p.id) : art(p, !own, worn)}</div>` +
    `<div class="meta"><span class="tier">${TIERS[p.t]}</span><span>` +
    // every card has a line here, so the plate is the same height on all of them
    (o.year || (kept ? era(p) : plateYearHTML(p))) +
    // the spec plate's second line: the family and the pedal's number in the set
    (full
      ? `<small class="spec"><span class="sfam">${esc(famName(p.f))} · </span><b class="sno">${setNo(p)}</b></small>`
      : "") +
    `</span></div>${foil ? `<i class="shine" aria-hidden="true"></i>` : ""}</div>`
  );
}
