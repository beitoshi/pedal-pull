/* The guitar cases on Boxes, drawn: one for each season and one for all of them. The game shows them as pictures
   (assets/case-0.webp to case-3.webp), so a phone never has to draw all this while a lid swings.

   Each case is a box of flat faces standing in 3D (css/3-shell.css puts them there). Everything on a face is drawn the
   way it looks from where the case stands on the screen: a part that stands out of a face shifts a little along it, and
   shows its near sides. Light comes from the back left, so the lid is the brightest and the right side the darkest.

   To redo the pictures after a change: npm start, open /scripts/cases.html?case=1&bg=fff and the same with bg=000 in a
   window at least 334 by 356, and save each as a screenshot at 8 times the size. scripts/cases.py turns every such pair
   into one see-through picture. FACES below and the --x and --y in css/3-shell.css must agree. */
import { plateArt } from "../js/family-plates.js";

const q = new URLSearchParams(location.search),
  which = +(q.get("case") || 1);
document.body.style.background = "#" + (q.get("bg") || "fff");

/* ---------- where the case stands ---------- */
const TILT = 38, // how far you look down on it, in degrees, and how far it is turned: the same as .scene in css
  TURN = 32,
  rad = Math.PI / 180,
  f = v => +(+v).toFixed(2);
// where a point lands on the screen, and from that how far a part that stands out of a face shifts on its drawing
const seen = ([x, y, z]) => {
  const a = -TURN * rad,
    b = -TILT * rad,
    x1 = x * Math.cos(a) + z * Math.sin(a),
    z1 = -x * Math.sin(a) + z * Math.cos(a);
  return [x1, y * Math.cos(b) - z1 * Math.sin(b)];
};
const shift = (right, down, out) => {
  const [a, b, n] = [right, down, out].map(seen),
    d = a[0] * b[1] - b[0] * a[1];
  return [(n[0] * b[1] - b[0] * n[1]) / d, (a[0] * n[1] - n[0] * a[1]) / d];
};
const TOP = shift([1, 0, 0], [0, 0, 1], [0, -1, 0]),
  FRONT = shift([1, 0, 0], [0, 1, 0], [0, 0, 1]);

/* ---------- the four cases ---------- */
const GOLD = ["#fff3c4", "#e8bf58", "#a8741f", "#f3d27a", "#8a5a14"],
  NICKEL = ["#ffffff", "#ccd1d6", "#868c93", "#e6e9ec", "#666b72"];
const CASES = [
  // every season: blonde cloth, black leather, brass, orange lining, a sunburst badge
  {
    cloth: "tolex",
    c: "#e6d7b4",
    trim: "#2a211c",
    thread: "#e9d9b0",
    metal: GOLD,
    lining: "#d4622a",
    words: ["#2a1c10", "#f7ecd0"],
    stick: ["bm", "ts", "ph", "dly"],
    badge: { fill: ["#f0a63a", "#b5481c", "#4a1510"], ink: "#fff3d0", name: "Pedal Pull", font: "Yellowtail", size: 19, sub: "ALL SEASONS" }
  },
  // Season 1, after the Tube Screamer: tweed, brown leather, brass, green
  {
    cloth: "tweed",
    c: "#d2a55f",
    trim: "#4a2614",
    thread: "#ecd9ae",
    metal: GOLD,
    lining: "#23844a",
    words: ["#2a180a", "#f8e8c2"],
    stick: ["ts", "wah", "ff", "dly"],
    badge: { fill: ["#3db36a", "#1f7a40", "#125229"], ink: "#f7e2ae", name: "Pedal Pull", font: "Yellowtail", size: 19, sub: "SEASON 1" }
  },
  // Season 2, after the gold Klon: oxblood like its knobs, gold like its case
  {
    cloth: "tolex",
    c: "#7c2420",
    trim: "#c0913e",
    thread: "#fbeab8",
    metal: GOLD,
    lining: "#c8962f",
    words: ["#2c0907", "#f6dc93"],
    stick: ["kl", "rat", "bm", "rv"],
    badge: { fill: ["#ffeaa6", "#e0ae48", "#b57f22"], ink: "#6a1712", dark: true, name: "PEDAL PULL", font: "Cinzel", size: 12.6, weight: 700, sub: "SEASON 2" }
  },
  // Season 3, after the Bluesbreaker: black, nickel, and the blue of its lettering
  {
    cloth: "tolex",
    c: "#2b2c30",
    trim: "#15161a",
    thread: "#aeb6bf",
    metal: NICKEL,
    lining: "#2467a8",
    words: ["#0c0d0f", "#dfe5ea"],
    stick: ["bb", "ch", "oct", "ph"],
    badge: { fill: ["#34363c", "#17181c", "#0a0a0c"], ink: "#43b4f0", name: "PEDAL PULL", font: "Barlow Condensed", size: 18, weight: 800, slant: true, sub: "SEASON 3", bars: true }
  }
];
const K = CASES[which];

/* ---------- pens and paints ---------- */
let ids = 0;
const defs = [];
const hex = n => Math.round(n).toString(16).padStart(2, "0"),
  part = (c, i) => parseInt(c.slice(i, i + 2), 16);
// a colour made lighter (above 0) or darker (below 0)
const shade = (c, k) => "#" + [1, 3, 5].map(i => hex(k < 0 ? part(c, i) * (1 + k) : part(c, i) + (255 - part(c, i)) * k)).join("");
const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? "" : ` stop-opacity="${a}"`}/>`).join("");
const run = (s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => {
  const id = "g" + ++ids;
  defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`);
  return `url(#${id})`;
};
const round = (s, x = 0.5, y = 0.5, r = 0.5) => {
  const id = "g" + ++ids;
  defs.push(`<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(s)}</radialGradient>`);
  return `url(#${id})`;
};
const clip = s => {
  const id = "c" + ++ids;
  defs.push(`<clipPath id="${id}">${s}</clipPath>`);
  return `clip-path="url(#${id})"`;
};
const box = (x, y, w, h, fill, m = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${m}/>`;
const metal = run(K.metal.map((c, i) => [[0, 0.25, 0.5, 0.72, 1][i], c]), 0.1, 0, 0.9, 1),
  // a strip or a corner that is bent round, so the light runs along it
  bent = (across, c = K.metal) => run([[0, shade(c[4], -0.2)], [0.28, c[1]], [0.45, c[0]], [0.68, c[2]], [1, shade(c[4], -0.35)]], 0, 0, across ? 1 : 0, across ? 0 : 1),
  dusk = round([[0, "#000", 1], [0.45, "#000", 0.62], [1, "#000", 0]]);
const shadow = (x, y, rx, ry, a = 0.5) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${dusk}" opacity="${a}"/>`;
const words = (x, y, s, size, font, fill, m = "") => `<text x="${f(x)}" y="${f(y)}" font-family="${font}" font-size="${size}" fill="${fill}" ${m}>${s}</text>`;
// a box with round corners, as points, clockwise
const rounded = (x, y, w, h, r) =>
  [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180]
  ].flatMap(([cx, cy, a]) => Array.from({ length: 6 }, (_, i) => [cx + Math.cos((a + i * 18) * rad) * r, cy + Math.sin((a + i * 18) * rad) * r]));
// the near sides of a part that stands h out of its face (E is the face's shift)
const sides = (E, pts, h, c) =>
  pts
    .map((p, i) => {
      const s = pts[(i + 1) % pts.length],
        dx = s[0] - p[0],
        dy = s[1] - p[1],
        l = Math.hypot(dx, dy) || 1,
        n = [dy / l, -dx / l];
      if (n[0] * E[0] + n[1] * E[1] >= 0) return "";
      const lit = 0.5 + 0.5 * (n[0] * -0.86 + n[1] * -0.5),
        col = shade(c, -0.55 + 1.0 * Math.max(0, Math.min(1, lit)));
      return `<path d="M${[p, s, [s[0] + E[0] * h, s[1] + E[1] * h], [p[0] + E[0] * h, p[1] + E[1] * h]].map(v => v.map(f).join(" ")).join("L")}Z" fill="${col}" stroke="${col}" stroke-width=".25"/>`;
    })
    .join("");
const raised = (E, h, s) => `<g transform="translate(${f(E[0] * h)} ${f(E[1] * h)})">${s}</g>`;
// the same "random" numbers every time
const dice = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- cloth, leather, lining ---------- */
const lines = (d, c, w, o, m = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${o}" fill="none" ${m}/>`;
// tweed: a slanted twill of light and dark threads, crossed by finer ones. k is how strong: less on the darker sides,
// where the threads stand closer together on the screen and a strong pattern would shimmer
function tweed(w, h, k) {
  let a = "",
    b = "",
    c = "",
    d = "",
    e = "";
  for (let i = 0; i < (w + h) / 1.5; i++) (i % 2 ? (a += `M${f(i * 1.5 - h)} ${h}L${f(i * 1.5)} 0`) : (b += `M${f(i * 1.5 - h)} ${h}L${f(i * 1.5)} 0`));
  for (let y = 1; y < h; y += 4) ((c += `M0 ${y}H${w}`), (d += `M0 ${y + 2}H${w}`));
  for (let y = 7; y < h; y += 14) e += `M0 ${y}H${w}`;
  return (
    lines(a, "#a87532", 0.75, k) +
    lines(b, "#f0d49b", 0.75, k) +
    lines(c, "#6f4416", 0.9, 0.42 * k, 'stroke-dasharray="2.2 2.2"') +
    lines(d, "#fff0c8", 0.8, 0.36 * k, 'stroke-dasharray="2.2 2.2"') +
    lines(e, "#7a4717", 1.3, 0.34 * k)
  );
}
// the pebbled cloth of an amplifier: short curls, lit on one side
function pebbles(w, h, k, seed) {
  const r = dice(seed),
    n = (w * h) / 5.2;
  let a = "",
    b = "";
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * h,
      t = r() * 3.14,
      l = 0.8 + r() * 1.1,
      dx = Math.cos(t) * l,
      dy = Math.sin(t) * l,
      p = `q${f(dx / 2 + dy * 0.3)} ${f(dy / 2 - dx * 0.3)} ${f(dx)} ${f(dy)}`;
    a += `M${f(x + 0.3)} ${f(y + 0.4)}${p}`;
    b += `M${f(x)} ${f(y)}${p}`;
  }
  return lines(a, "#000", 0.75, 0.3 * k, 'stroke-linecap="round"') + lines(b, "#fff", 0.5, 0.26 * k, 'stroke-linecap="round"');
}
// a wall or lid covered in the case's cloth. dark: how much light it has lost
const cloth = (w, h, dark, seed) =>
  `<g ${clip(`<rect width="${w}" height="${h}"/>`)}>${box(0, 0, w, h, K.c)}${K.cloth === "tweed" ? tweed(w, h, 1 - dark * 0.9) : pebbles(w, h, 1, seed)}${box(0, 0, w, h, "#000", `opacity="${dark}"`)}</g>`;
const leather = (x, y, w, h, k = 0) => box(x, y, w, h, shade(K.trim, k)) + `<g transform="translate(${x} ${y})">${pebbles(w, h, 0.5, 23)}</g>`;
const stitch = (d, o = 0.85) =>
  lines(d, "#000", 1.1, 0.4 * o, 'stroke-dasharray="2.6 1.7" transform="translate(.3 .5)"') + lines(d, K.thread, 0.85, o, 'stroke-dasharray="2.6 1.7" stroke-linecap="round"');
const strip = (w, y, h, dim = 0) => box(0, y, w, h, bent(false)) + box(0, y, w, h, "#000", `opacity="${dim}"`);
const nail = (x, y, r = 1.5) =>
  `<circle cx="${f(x + 0.5)}" cy="${f(y + 0.7)}" r="${r}" fill="#000" opacity=".5"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${round([[0, K.metal[0]], [0.5, K.metal[1]], [1, shade(K.metal[4], -0.2)]], 0.35, 0.3, 0.75)}"/>`;
// quilted plush: a soft cushion in every diamond, a button where the seams cross
function plush(w, h, dark) {
  const s = 18,
    a = K.lining,
    cush = round([[0, shade(a, 0.3)], [0.6, a], [1, shade(a, -0.32)]], 0.42, 0.36, 0.62);
  let t = "",
    seam = "",
    dots = "";
  for (let j = -1; j <= h / s + 1; j++)
    for (let i = -1; i <= w / s + 1; i++) {
      const x = i * s + (w % s) / 2,
        y = j * s + (h % s) / 2;
      for (const [u, v] of [[x, y], [x + s / 2, y + s / 2]]) {
        const p = `M${f(u)} ${f(v - s / 2)}L${f(u + s / 2)} ${f(v)}L${f(u)} ${f(v + s / 2)}L${f(u - s / 2)} ${f(v)}Z`;
        t += `<path d="${p}" fill="${cush}"/>`;
        seam += p;
        if ((i + j) % 2 === 0) dots += `<circle cx="${f(u)}" cy="${f(v - s / 2)}" r="1.15" fill="${K.metal[1]}" stroke="${shade(a, -0.6)}" stroke-width=".6"/>`;
      }
    }
  return `<g ${clip(`<rect width="${w}" height="${h}"/>`)}>${box(0, 0, w, h, a)}${t}${lines(seam, shade(a, -0.62), 0.8, 0.75)}${lines(seam, shade(a, 0.45), 0.5, 0.35, 'transform="translate(.5 .7)"')}${dots}${box(0, 0, w, h, "#000", `opacity="${dark}"`)}</g>`;
}
const sideways = [[0, "#fff", 0.12], [0.35, "#fff", 0], [0.75, "#000", 0], [1, "#000", 0.14]];

/* ---------- the faces ---------- */
const CUT = 6, // how much of each front corner is cut off, and the lid's depth
  LID = 22,
  SEAM = 20.5; // where the lid ends on the walls below it
function lid(w, h) {
  const m = w / 2,
    e = 10,
    edge = clip(`<path d="M0 0H${w}V${h - CUT}L${w - CUT} ${h}H${CUT}L0 ${h - CUT}Z"/>`),
    frame = `M0 0H${w}V${h}H0ZM${e} ${e}V${h - e}H${w - e}V${e}Z`;
  let s = cloth(w, h, 0, 91) + box(0, 0, w, h, run([[0, "#fff", 0.2], [0.5, "#fff", 0], [1, "#000", 0.16]], 0.1, 0, 0.8, 1));
  // the leather round the edge, turned over the side, with its row of stitches
  s += `<path d="${frame}" fill="${K.trim}"/><g ${clip(`<path clip-rule="evenodd" d="${frame}"/>`)}>${pebbles(w, h, 0.5, 23)}</g>`;
  s += lines(`M${e} ${e}H${w - e}V${h - e}H${e}Z`, "#000", 1.6, 0.42, 'transform="translate(.7 .9)"');
  s += lines(`M1.5 1.5H${w - 1.5}M${w - 1.4} 0V${h - CUT}L${w - CUT} ${h - 1.4}H${CUT}L1.4 ${h - CUT}V0`, shade(K.trim, 0.45), 1.4, 0.65);
  s += stitch(`M${e - 2.6} ${e - 2.6}H${w - e + 2.6}V${h - e + 2.6}H${e - 2.6}Z`);
  // the season's families, as stickers from the road
  const stick = (id, x, y, a, k) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><rect x="-60" y="-34" width="126" height="78" rx="6" fill="#000" opacity=".3"/><rect x="-64" y="-40" width="128" height="80" rx="6" fill="#f6efdf"/><svg x="-60" y="-36" width="120" height="72" viewBox="0 0 120 72">${plateArt(id).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg></g>`;
  const [a, b, c, d] = K.stick;
  s += stick(a, 48, 38, -12, 0.42) + stick(b, 97, 48, 9, 0.4) + stick(c, 42, 155, 8, 0.42) + stick(d, 98, 162, -7, 0.42);
  s += badge(m, 82);
  // metal corners
  const corner = (x, y, i, j) =>
    `<g transform="translate(${x} ${y}) scale(${i} ${j})"><path d="M0 0H24Q24 9 17 11Q11 13 11 17Q9 24 0 24Z" fill="#000" opacity=".4" transform="translate(${i > 0 ? 1 : -1} ${j > 0 ? 1.4 : -1.4})"/><path d="M0 0H24Q24 9 17 11Q11 13 11 17Q9 24 0 24Z" fill="${metal}" stroke="${shade(K.metal[4], -0.35)}" stroke-width=".5"/></g>` +
    nail(x + i * 17.5, y + j * 5) +
    nail(x + i * 5, y + j * 17.5);
  s += corner(0, 0, 1, 1) + corner(w, 0, -1, 1) + corner(0, h, 1, -1) + corner(w, h, -1, -1);
  return `<g ${edge}>${s}</g>`;
}
/* the enamel badge. The jewel light at its right end is not in the picture: it is .led in css/3-shell.css, because it
   flickers in the colour of the best card inside; here is only the ring it sits in */
function badge(m, y) {
  const b = K.badge,
    w = 98,
    h = 40,
    x = m - w / 2,
    font = `text-anchor="middle"${b.weight ? ` font-weight="${b.weight}"` : ""}${b.slant ? ' font-style="italic"' : ""}`,
    ink = b.dark ? b.ink : run([[0, shade(b.ink, 0.55)], [1, b.ink]]),
    under = b.dark ? "#fff3c0" : "#000";
  return (
    shadow(m + 4, y + h / 2 + 5, w * 0.6, h * 0.85, 0.6) +
    sides(TOP, rounded(x, y, w, h, 7), 3, K.metal[2]) +
    raised(
      TOP,
      3,
      box(x, y, w, h, metal, `rx="7" stroke="${shade(K.metal[4], -0.35)}" stroke-width=".4"`) +
        box(x + 3, y + 3, w - 6, h - 6, run(b.fill.map((c, i) => [i / 2, c]), 0, 0, 0.4, 1), 'rx="4.6" stroke="#000" stroke-opacity=".6" stroke-width=".6"') +
        (b.bars ? lines(`M${x + 10} ${y + 8.5}H${x + w - 10}M${x + 10} ${y + 25.5}H${x + w - 10}`, b.ink, 0.9, 0.9) : "") +
        words(m + (b.dark ? 0.3 : 0.5), y + 22.5 + (b.dark ? 0.6 : 0.9), b.name, b.size, b.font, under, `${font} opacity="${b.dark ? 0.7 : 0.55}"`) +
        words(m, y + 22.5, b.name, b.size, b.font, ink, font) +
        words(m - 5, y + 32.6, b.sub, 6.2, "Archivo", b.dark ? b.ink : shade(b.ink, 0.35), 'font-weight="600" text-anchor="middle" letter-spacing="1.6"') +
        `<circle cx="${m + 36}" cy="${y + 30.4}" r="4.1" fill="${metal}" stroke="#000" stroke-opacity=".6" stroke-width=".5"/>` +
        `<path d="M${x + 5} ${y + 5}H${x + w - 16}L${x + 30} ${y + 19}H${x + 5}Z" fill="#fff" opacity=".1"/>`
    )
  );
}
// the lid's shadow on a wall is its own thing in the page, because it goes when the lid lifts
const foot = (w, h, k) => leather(0, h - 9, w, 9, k) + stitch(`M0 ${h - 6.8}H${w}`, k < -0.2 ? 0.6 : 0.85);
function front(w, h) {
  const m = w / 2,
    y = 39;
  let s = cloth(w, h, 0.1, 47) + box(0, 0, w, h, run(sideways, 0, 0, 1, 0)) + foot(w, h, -0.05) + strip(w, SEAM, 3.4);
  // the handle: two metal loops and a stitched leather grip
  const grip = `M${m - 25} ${y - 1}Q${m - 25} ${y + 9} ${m - 16} ${y + 9.6}H${m + 16}Q${m + 25} ${y + 9} ${m + 25} ${y - 1}`,
    pull = (c, k, m2 = "") => `<path d="${grip}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="round" ${m2}/>`,
    hide = which === 2 ? shade(K.c, -0.25) : K.trim;
  s += [m - 25, m + 25].map(x => shadow(x + 2, y + 3, 8, 8) + box(x - 5, y - 6, 10, 12, metal, `rx="2" stroke="${shade(K.metal[4], -0.4)}" stroke-width=".5"`)).join("");
  s += pull("#000", 8, 'stroke-opacity=".4" transform="translate(3 5)"') + raised(FRONT, 7, pull(shade(hide, -0.6), 8.6) + pull(hide, 7.2) + pull(shade(hide, 0.35), 2.4, 'transform="translate(-.4 -1.6)" opacity=".8"') + stitch(grip, 0.8));
  // where each latch is hinged
  s += LATCH.map(x => shadow(x + 2, 30, 10, 10) + sides(FRONT, rounded(x - 7, 23, 14, 11, 2), 1.4, K.metal[2]) + raised(FRONT, 1.4, box(x - 7, 23, 14, 11, metal, `rx="2" stroke="${shade(K.metal[4], -0.4)}" stroke-width=".4"`) + nail(x - 4, 31, 1) + nail(x + 4, 31, 1))).join("");
  return s;
}
const LATCH = [18, 111]; // the middle of each latch along the front, 129 wide
function right(w, h) {
  return (
    cloth(w, h, 0.4, 53) +
    box(0, 0, w, h, run([[0, "#fff", 0.08], [0.4, "#fff", 0], [1, "#000", 0.22]], 0, 0, 1, 0)) +
    foot(w, h, -0.35) +
    strip(w, SEAM, 3.4, 0.28) +
    words(30, 46, "5 PEDALS INSIDE", 13, "Barlow Condensed", K.words[1], `font-weight="700" letter-spacing="1.6" stroke="${K.words[0]}" stroke-width="2.4" paint-order="stroke"`)
  );
}
// the two front corners, cut at a slant and capped with metal. near: the one towards you, which turns to the dark side
const turned = near => run([[0, "#000", near ? 0.12 : 0], [0.4, "#fff", 0.2], [1, "#000", near ? 0.34 : 0.12]], 0, 0, 1, 0);
const corner = (w, h, near) => cloth(w, h, near ? 0.2 : 0, 61) + leather(0, h - 9, w, 9) + strip(w, SEAM, 3.4) + box(0, 0, w, h, turned(near)) + box(0, h - 13, w, 13, bent(true));
const lidCorner = (w, h, near) => cloth(w, h, 0.08, 67) + strip(w, h - 3, 3) + box(0, 0, w, h, turned(near)) + box(0, 0, w, 14, bent(true));
function lidFront(w, h) {
  let s = cloth(w, h, 0.05, 71) + box(0, 0, w, h, run(sideways, 0, 0, 1, 0)) + leather(0, 0, w, 6, 0.04) + stitch(`M0 4.2H${w}`) + box(0, 0, w, 1.4, shade(K.trim, 0.45), 'opacity=".7"') + strip(w, h - 3, 3);
  // the hook each latch holds on to, seen once the latch is open
  s += LATCH.map(x => ((x += 1.5), shadow(x + 1.5, 13.5, 8, 6) + box(x - 5, 8.5, 10, 7, metal, `rx="1.4" stroke="${shade(K.metal[4], -0.4)}" stroke-width=".4"`) + box(x - 3.4, 9.6, 6.8, 2.2, K.metal[0], 'rx="1" opacity=".8"'))).join("");
  return s;
}
const lidRight = (w, h) => cloth(w, h, 0.36, 73) + box(0, 0, w, h, run([[0, "#fff", 0.08], [0.4, "#fff", 0], [1, "#000", 0.2]], 0, 0, 1, 0)) + leather(0, 0, w, 6, -0.3) + stitch(`M0 4.2H${w}`, 0.6) + strip(w, h - 3, 3, 0.28);
// the latch itself: hinged at its foot, its window over the hook on the lid
function latch(w, h) {
  const x = w / 2 - 8,
    d = `M${x + 2.4} 1H${x + 13.6}Q${x + 16} 1 ${x + 16} 3.4V${h - 3}H${x}V3.4Q${x} 1 ${x + 2.4} 1Z`;
  return (
    `<path d="${d}" fill="${shade(K.metal[4], -0.25)}" transform="translate(${f(-FRONT[0] * 1.6)} ${f(-FRONT[1] * 1.6)})"/>` +
    `<path d="${d}" fill="${metal}" stroke="${shade(K.metal[4], -0.4)}" stroke-width=".45"/>` +
    box(x + 3.4, 4.4, 9.2, h - 13, run([[0, K.metal[0]], [0.5, K.metal[2]], [1, K.metal[4]]]), `rx="1.4" stroke="${shade(K.metal[4], -0.4)}" stroke-width=".45"`) +
    box(x + 4.4, 5.4, 7.2, (h - 15) / 2, "#fff", 'rx="1" opacity=".28"') +
    box(x + 1, h - 5.6, 14, 2.6, bent(false), 'rx="1.2"')
  );
}

/* ---------- every face on one sheet: name, place, size, drawing ---------- */
const FACES = [
  ["lid", 0, 0, 143, 201.5, lid],
  ["lining", 145, 0, 140, 200, (w, h) => plush(w, h, 0) + box(0, 0, w, h, "none", `stroke="${K.trim}" stroke-width="5"`) + box(2.5, 2.5, w - 5, h - 5, "none", `stroke="${shade(K.trim, 0.35)}" stroke-width=".7" opacity=".7"`)],
  ["near corner", 287, 0, 9, 62, (w, h) => corner(w, h, true)],
  ["far corner", 298, 0, 9, 62, (w, h) => corner(w, h, false)],
  ["lid's near corner", 309, 0, 9, 22, (w, h) => lidCorner(w, h, true)],
  ["lid's far corner", 320, 0, 9, 22, (w, h) => lidCorner(w, h, false)],
  ["latch", 309, 26, 20, 26, latch],
  ["right", 0, 204, 194.25, 62, right],
  ["front", 197, 204, 128.5, 62, front],
  ["lid's right", 0, 268, 195.75, 22, lidRight],
  ["lid's front", 198, 268, 131.5, 22, lidFront],
  ["left wall, inside", 0, 292, 200, 62, (w, h) => plush(w, h, 0.12) + box(0, 0, w, h, run([[0, "#000", 0], [1, "#000", 0.45]]))],
  ["back wall, inside", 202, 292, 128, 62, (w, h) => plush(w, h, 0.02) + box(0, 0, w, h, run([[0, "#000", 0], [1, "#000", 0.45]]))]
];
const art = FACES.map(([, x, y, w, h, draw]) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${draw(w, h)}</svg>`).join("");
document.querySelector("#sheet").innerHTML = `<svg width="332" height="354" viewBox="0 0 332 354"><defs>${defs.join("")}</defs>${art}</svg>`;
await document.fonts.ready;
document.documentElement.dataset.ready = "1";
