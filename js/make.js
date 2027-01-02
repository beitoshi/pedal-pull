/* Pedal Pull: a pedal being made, on the shelf at the top of its own page.
   "Make it" puts the pedal together there: the bare case drops onto its gray shape, the face with its print drops onto that,
   the knobs and switches go on and are turned tight one click at a time, and a press of the footswitch brings the light
   on. "Make it foil" plugs a cable in, lays the foil across the case, and shuts the latch on it.
   Every movement lands on a moment of the recording it plays with (sfx/menu.wav). The page is already drawn and the
   pedal saved when this starts, so it can be left, skipped with a tap on the shelf, or cut short at any point. A tap on a
   pedal you have shows it all again. */
import { RM } from "./box.js";
import { S } from "./core.js";
import { art, foilOn, layers, sockets } from "./pedal-art.js";
import { backplateLayers, gutsSVG, toolSVG } from "./circuit-guts.js";
import { shelfBox } from "./shop-page.js";
import { SFX } from "./sound.js";

/* The moments of the recordings, in ms from their start, measured from sfx/menu.wav. Change them with the recording */
const MAKE = { face: 140, clicks: [304, 388, 465, 522, 578, 632, 695], stomp: 762, done: 762, end: 1240 };
const FOIL = {
  touch: 130,
  home: 245,
  shine: [302, 338, 372, 406, 438, 469, 499, 527, 555],
  latch: 611,
  done: 611,
  end: 1040
};
/* Beat table for showOpen(): true 3D flip to backplate (0->400ms), 140ms pause to read the back,
   rhythmic unscrew clicks (560->1010ms), latch pop lifting the plate off (1180ms), settle at 1620ms. */
const OPEN = { flip: 400, clicks: [560, 710, 860, 1010], pop: 1180, done: 1180, end: 1620 };
// how long before the first sound the picture sets off, so that the first part has time to fall
const LEAD = 80;
/* The picture follows the sound's own clock. Sound that is not running after WAIT ms (an iPhone's audio can be asleep) is
   given up, and the picture goes on alone; more than SLIP ms apart, the picture steps to where the sound is */
const WAIT = 260,
  SLIP = 30;
/* The lamp over the shelf brightens behind the finished pedal: more for a rarer one, and gold for a legendary, the only
   rarity that glows */
const LAMP = [
  ["#ffefcf", 0.55],
  ["#ffefcf", 0.65],
  ["#ffeabf", 0.78],
  ["#ffe6b0", 0.95],
  ["#ffcf4a", 1]
];

let now = null; // what is on the shelf: { anims, marks, ... }
let openedCase = null; // { root, pid, plain, p, entry, arch } when the shelf pedal rests open
export const making = () => !!now;
export const caseOpen = () => openedCase;
// a tap on the shelf while it runs: straight to the end
export function skipMake() {
  now?.hush?.();
  endMake();
}
/* ends it at once: the shelf goes back to the plain drawing (or calls onEnd for showOpen). quiet: another page takes its place */
export function endMake(quiet) {
  const v = now;
  if (!v) return;
  now = null;
  cancelAnimationFrame(v.raf);
  v.anims.forEach(a => a.cancel?.());
  v.ped.innerHTML = v.plain;
  v.was?.remove();
  if (!quiet) {
    v.marks.forEach(([, say]) => say());
    v.onEnd?.();
  }
}

const DROP = "cubic-bezier(.5,0,.9,.6)", // falls, and stops dead
  EASE = "cubic-bezier(.2,.7,.3,1)";

/* the papers on the counter stay as they were until the pedal is ready: this takes them off the page before it is drawn
   again, and start() lays them over the new ones */
export function paperOf(root) {
  const q = root.querySelector(".pppane:not([hidden])").cloneNode(true);
  q.style.top = -root.querySelector(".ppread").scrollTop + "px";
  q.className = "mwas";
  for (const a of ["id", "role", "tabindex", "aria-labelledby", "data-pane"]) q.removeAttribute(a);
  q.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
  q.setAttribute("aria-hidden", "true");
  q.inert = true;
  return q;
}

/* was: the papers from before, or nothing when a pedal is only shown being made again. rig: its layers, how they move, and
   what follows straight on from it, if anything does */
function start(root, was, p, role, T, rig) {
  endMake(true);
  const stage = root.querySelector(".ppstage"),
    ped = stage.querySelector(".ppped"),
    plain = ped.innerHTML,
    anims = [],
    v = { stage, ped, plain, anims, marks: [], raf: 0, onEnd: rig.onEnd, hush: () => {} },
    // from, ms: when it moves, by the recording's clock. fill: "both" holds its first and last look, "none" is a nudge
    move = (el, frames, from, ms, easing = "linear", fill = "both") => {
      const a = el.animate(frames, { delay: LEAD + from, duration: ms, easing, fill });
      if (!a || typeof a.pause !== "function") return;
      a.pause();
      a.currentTime = 0;
      anims.push(a);
    };
  now = v;
  const box = shelfBox(p),
    svg = (s, cls = "") => `<svg ${box} class="${cls}" aria-hidden="true">${s}</svg>`;
  ped.innerHTML = `<div class="pplit"></div><div class="pprig">${rig.html(svg)}</div>`;
  rig.move({ move, stage, el: s => ped.querySelector(s), all: s => [...ped.querySelectorAll(s)], v });
  // the new papers take the place of the old ones as the pedal is done
  if (was) {
    const pane = root.querySelector(".pppane:not([hidden])");
    for (const q of pane.children) move(q, [{ opacity: 0 }, { opacity: 1 }], T.done, 200);
    pane.append(was);
    v.was = was;
    move(was, [{ opacity: 1 }, { opacity: 0 }], T.done, 120);
  }
  v.hush = () => snd && (snd.cut ? snd.cut() : SFX.cut(snd));

  let snd = rig.sound ? rig.sound(LEAD / 1000) : SFX.build(role, LEAD / 1000);
  const t0 = performance.now(),
    // the clock the moves themselves run on: a busy phone's frames can fall well behind the real time
    tick = () => document.timeline?.currentTime ?? performance.now(),
    // puts the picture at a moment and lets it run on from there
    set = t => {
      zero = tick() - t;
      anims.forEach(a => (a.startTime = zero));
    },
    /* where the sound is, in this picture's time, by what the ear gets: the way to the speaker takes a while of its own,
       most of all to wireless ones */
    heard = () => {
      const c = SFX.ctx;
      return (c.currentTime - snd.at - Math.min(0.3, c.outputLatency || c.baseLatency || 0)) * 1000 + LEAD;
    };
  let zero = null; // when the picture set off, by that clock
  const step = () => {
    if (now !== v) return;
    v.raf = requestAnimationFrame(step);
    const at = performance.now();
    if (snd && SFX.ctx.state !== "running" && at - t0 > WAIT) {
      SFX.cut(snd);
      snd = null;
    }
    if (zero === null) {
      // not before the sound is on its way to the ear
      if (snd && (SFX.ctx.state !== "running" || (heard() < 0 && at - t0 < 400))) return;
      set(snd ? Math.max(0, heard()) : 0);
      return;
    }
    let t = tick() - zero;
    if (snd && SFX.ctx.state === "running") {
      const h = heard();
      if (h > 0 && Math.abs(h - t) > SLIP) {
        t = h;
        set(t);
      }
    }
    while (v.marks.length && t >= LEAD + v.marks[0][0]) v.marks.shift()[1]();
    if (t >= LEAD + T.end) {
      endMake();
      if (rig.next) rig.next();
    }
  };
  v.raf = requestAnimationFrame(step);
}
/* with reduced motion the new pedal only fades in, once, and everything is said at once */
function plainly(root, role) {
  SFX.build(role, 0);
  root.querySelector(".ppped").animate?.([{ opacity: 0.2 }, { opacity: 1 }], 260);
}
const still = () => RM.matches || typeof Element.prototype.animate !== "function";

// a part turned and sized round its own middle, in the drawing's units
const round = (x, y, turn, size) =>
  `translate(${x}px,${y}px) rotate(${turn}deg) scale(${size}) translate(${-x}px,${-y}px)`;
const thump = (move, el, at, px, size = 0.985) =>
  move(
    el,
    [
      { transform: "none" },
      { transform: `translateY(${px}px) scale(${size})`, offset: 0.16 },
      { transform: `translateY(${-px * 0.45}px) scale(${1 + (1 - size) * 0.4})`, offset: 0.5 },
      { transform: "none" }
    ],
    at - 14,
    230,
    "ease-out",
    "none"
  );
const glow = (move, el, at, [color, k], ms) => {
  el.style.setProperty("--lit", color);
  move(
    el,
    [
      { opacity: 0, transform: "scale(.5)" },
      { opacity: k, transform: "scale(1)", offset: 0.16 },
      { opacity: 0, transform: "scale(1.18)" }
    ],
    at,
    ms,
    EASE
  );
};

// where the case is in its drawing: left, top, width, height
const boxOf = g => {
  const b = g.getBBox();
  return [b.x, b.y, b.width, b.height];
};
const bloom = (i, c) =>
  `<radialGradient id="mkb${i}"><stop stop-color="#fff"/><stop offset=".22" stop-color="${c}"/>` +
  `<stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

/* a slanted edge that runs over the case: a window slides over a sheet that stays where it is, so the window moves one way
   and what is in it the other. way: 1 to the right, -1 to the left. at: when it has done each equal step of its way */
const SLANT = 18; // degrees
const lean = Math.tan((SLANT * Math.PI) / 180);
const edge = ([bx, , bw, bh], way, k) => (way < 0 ? bx + bw : bx) + way * (k * (bw + bh * lean) - (bh * lean) / 2);
function slide({ move, el, box, way, from, at }, w, wide) {
  const rig = el(".pprig"),
    r = rig.getBoundingClientRect(),
    m = rig.querySelector("svg").getScreenCTM?.(), // the drawing's units in px, and where its corner is
    W = rig.offsetWidth,
    H = rig.offsetHeight;
  if (!m) return;
  const span = wide * box[2] * m.a,
    inner = w.firstElementChild,
    left = way < 0 ? 0 : -span,
    ms = at[at.length - 1] - from,
    // it leans round the middle of the shelf, not of the case, so that much is taken out
    off = ((box[1] + box[3] / 2) * m.d + m.f - r.top - H / 2) * lean,
    steps = [from, ...at].map((t, i) => [(t - from) / ms, edge(box, way, i / at.length) * m.a + m.e - r.left + off]);
  w.style.cssText = `left:${left}px;width:${span}px;transform-origin:${W / 2 - left}px ${H / 2 + 60}px`;
  inner.style.cssText = `left:${-left}px;width:${W}px;height:${H}px;transform-origin:${W / 2}px ${H / 2}px`;
  const go = (q, f) =>
    move(
      q,
      steps.map(([offset, x]) => ({ offset, transform: f(x) })),
      from,
      ms
    );
  go(w, x => `translateX(${x}px) skewX(${-SLANT}deg)`);
  go(inner, x => `skewX(${SLANT}deg) translateX(${-x}px)`);
}
// light on such an edge: a thin bright line, and a faint wide one behind it
const shineHTML = (svg, body) =>
  ["mhaze", "mshine"]
    .map(c => `<div class="mwipe ${c}"><div>${svg(`<g fill="#fff">${body}</g>`)}</div></div>`)
    .join("");
function shineOver(o) {
  const ms = o.at[o.at.length - 1] - o.from;
  for (const [c, wide, k] of [
    [".mhaze", 0.34, 0.26],
    [".mshine", 0.075, 0.85]
  ]) {
    slide(o, o.el(c), wide);
    o.move(
      o.el(c),
      [{ opacity: 0 }, { opacity: k, offset: 0.12 }, { opacity: k, offset: 0.85 }, { opacity: 0 }],
      o.from,
      ms + 40
    );
  }
}
const GLINT = "M0-9Q.7-.7 9 0Q.7 .7 0 9Q-.7 .7-9 0Q-.7-.7 0-9Z";
const glintHTML = (svg, n) => svg(`<path class="mglint" d="${GLINT}" fill="#fff"/>`.repeat(n));
function glint(move, all, list) {
  list.forEach(({ x, y, at }, i) => {
    const to = (s, a) => `translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`;
    move(
      all[i],
      [
        { opacity: 0, transform: to(0.2, -20) },
        { opacity: 1, transform: to(i % 3 ? 0.9 : 1.25, 0), offset: 0.2 },
        { opacity: 0, transform: to(0.15, 25) }
      ],
      at - 24,
      230,
      EASE
    );
  });
}

/* ---------- Make it ---------- */
export function showMake(root, was, p, worn, next) {
  if (still()) return plainly(root, "make");
  const d = layers(p, worn),
    rare = p.t >= 3;
  start(root, was, p, "make", MAKE, {
    next,
    html: svg =>
      svg(d.defs + d.floor) +
      art(p, true).replace("<svg", '<svg class="mgray"').replace('viewBox="0 0 200 200"', shelfBox(p)) +
      svg(d.jacks + d.case, "mcase") +
      svg(d.light, "mbare") +
      svg(d.print + d.light, "mface") +
      (rare ? shineHTML(svg, d.body) : "") +
      svg(
        d.tops.map((t, i) => (t.dark ? bloom(i, t.c) : "")).join("") +
          d.tops.map(t => `<g class="mtop">${t.dark ? t.dark + `<g class="mlamp">${t.svg}</g>` : t.svg}</g>`).join("") +
          d.tops
            .map((t, i) =>
              t.dark ? `<circle class="mbloom" cx="${t.x}" cy="${t.y}" r="${t.r * 7}" fill="url(#mkb${i})"/>` : ""
            )
            .join("")
      ) +
      (d.worn ? svg(d.worn, "mworn") : "") +
      (p.t === 4 ? glintHTML(svg, 3) : ""),
    move({ move, stage, el, all }) {
      const rig = el(".pprig"),
        { face, clicks, stomp } = MAKE,
        box = boxOf(el(".mcase .mbody")),
        [bx, by, cw, ch] = box,
        mid = by + ch / 2;
      // the case, then the face with its print
      const fall = (q, at, ms, high, size) =>
        move(
          q,
          [
            { opacity: 0, transform: `translateY(${-high}px) scale(${size})` },
            { opacity: 1, offset: 0.45 },
            { opacity: 1, transform: "none" }
          ],
          at - ms,
          ms,
          DROP
        );
      fall(el(".mcase"), 0, LEAD, 34, 1.08);
      fall(el(".mbare"), 0, LEAD, 34, 1.08);
      move(el(".mgray"), [{ opacity: 1 }, { opacity: 0 }], -10, 30);
      thump(move, rig, 0, 2.2);
      fall(el(".mface"), face, 78, 22, 1.12);
      move(el(".mbare"), [{ opacity: 1 }, { opacity: 0 }], face - 8, 16, "linear", "forwards");
      thump(move, rig, face, 1.4, 0.99);

      /* what stands on it. A part without a name in the drawing has no middle of its own, so it is measured; a big one, such
         as a treadle, goes on with the face. The rest share the seven clicks: a pedal with few parts has each turned tight
         over several clicks, and a crowded one gets a few parts on each */
      const parts = all(".mtop").map((g, i) => {
        const t = d.tops[i];
        if (t.kind) return { g, ...t };
        const b = g.getBBox();
        return { g, kind: "", x: b.x + b.width / 2, y: b.y + b.height / 2, area: b.width * b.height, w: b.width };
      });
      const big = parts.filter(t => t.area > 0.14 * cw * ch),
        first = t => (t.kind === "foot" ? 0 : 1),
        rest = parts.filter(t => !big.includes(t)).sort((a, b) => first(a) - first(b) || a.y - b.y || a.x - b.x),
        n = rest.length;
      for (const t of big)
        move(
          t.g,
          [
            { opacity: 0, transform: round(t.x, t.y - 18, 0, 1.12) },
            { opacity: 1, offset: 0.45 },
            { opacity: 1, transform: round(t.x, t.y, 0, 1) }
          ],
          face - 78,
          78,
          DROP
        );
      rest.forEach((t, i) => {
        const a = Math.floor((i * 7) / n),
          at = clicks.slice(a, Math.max(a + 1, Math.floor(((i + 1) * 7) / n))),
          notch = { knob: 38, foot: 30, screw: 60 }[t.kind] || 0,
          from = at[0] - 52,
          ms = at[at.length - 1] + 14 - from,
          o = s => Math.min(1, (s - from) / ms);
        let turn = -notch * at.length;
        const f = [
          { offset: 0, opacity: 0, transform: round(t.x, t.y, turn, 1.7), easing: DROP },
          { offset: o(at[0] - 26), opacity: 1 },
          { offset: o(at[0]), opacity: 1, transform: round(t.x, t.y, turn, 1) }
        ];
        for (const c of at) {
          if (c !== at[0]) f.push({ offset: o(c - 18), transform: round(t.x, t.y, turn, 1) });
          turn += notch;
          f.push({ offset: o(c + 14), transform: round(t.x, t.y, turn, 1) });
        }
        f[f.length - 1].opacity = 1;
        move(t.g, f, from, ms);
      });

      /* the footswitch is pressed and the light comes on. A pedal without one is pressed where a foot goes, on its pad or its
         treadle, if it has one; an old box with neither only gives a little under the hand */
      const low = l => l.reduce((a, b) => (b && (!a || b.y > a.y + 1) ? b : a), null),
        pad =
          cw <= ch * 1.15 &&
          parts.filter(t => !t.kind && t.w > cw * 0.2 && t.y > mid).sort((a, b) => b.area - a.area)[0],
        foot = low(parts.filter(t => t.kind === "foot")) || pad;
      if (foot) {
        const to = foot.kind ? 0.84 : 0.965;
        move(
          foot.g,
          [
            { transform: round(foot.x, foot.y, 0, 1) },
            { transform: round(foot.x, foot.y, 0, to), offset: 0.32 },
            { transform: round(foot.x, foot.y, 0, to), offset: 0.5 },
            { transform: round(foot.x, foot.y, 0, 1) }
          ],
          stomp - 52,
          170,
          "ease-out",
          "none"
        );
      }
      thump(move, rig, stomp, 3, 0.972);
      all(".mlamp").forEach(q => move(q, [{ opacity: 0 }, { opacity: 1 }], stomp, 20));
      const lamps = d.tops.filter(t => t.dark);
      all(".mbloom").forEach((q, i) =>
        move(
          q,
          [
            { opacity: 0, transform: round(lamps[i].x, lamps[i].y, 0, 0.3) },
            { opacity: 1, transform: round(lamps[i].x, lamps[i].y, 0, 0.8), offset: 0.12 },
            { opacity: 0, transform: round(lamps[i].x, lamps[i].y, 0, 1.2) }
          ],
          stomp,
          420,
          EASE
        )
      );
      glow(move, el(".pplit"), stomp, LAMP[p.t], 460);

      // light runs over the case of an epic or a legendary, and glints on a legendary's edges
      if (rare) {
        shineOver({ move, el, box, way: 1, from: stomp + 70, at: [stomp + 400] });
        if (p.t === 4)
          glint(move, all(".mglint"), [
            { at: stomp + 60, x: bx + 7, y: by + 7 },
            { at: stomp + 170, x: bx + cw * 0.62, y: by + 4 },
            { at: stomp + 280, x: bx + cw - 6, y: by + ch * 0.36 }
          ]);
      }

      // shown again: its wear comes with the face, and a foil one has no sticker on its tag until the foil is on
      const wear = el(".mworn"),
        sticker = next && stage.querySelector(".pptier.foil");
      if (wear) move(wear, [{ opacity: 0 }, { opacity: 1 }], face, 30);
      if (sticker) move(sticker, [{ opacity: 0 }, { opacity: 0 }], 0, MAKE.end);
    }
  });
}

/* ---------- Make it foil ---------- */
// how high on the case each glint sits, from its top edge (0) to its lower one (1)
const HIGH = [0.3, 0.72, 0.12, 0.5, 0.88, 0.24, 0.62, 0.06, 0.42];
/* the cable's plug, drawn pointing left with its face at 0, where the socket ends; its tip reaches in under the case */
const CORD = "M26 0C60 0 66 26 92 40S150 70 190 76";
const PLUG =
  `<path d="${CORD}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="6.4" transform="translate(1.5 3)"/>` +
  `<path d="${CORD}" fill="none" stroke="#17130f" stroke-width="6"/>` +
  `<path d="${CORD}" fill="none" stroke="var(--fc)" stroke-width="3.6" transform="translate(0 -.8)"/>` +
  `<rect x="-13" y="-2.3" width="14" height="4.6" rx="2" fill="#d5d8db" stroke="#33353a" stroke-width=".6"/>` +
  `<rect x="0" y="-6.2" width="17" height="12.4" rx="2" fill="#a7acb1" stroke="#26282b" stroke-width=".8"/>` +
  `<rect x="1" y="-5" width="15" height="3.4" rx="1.6" fill="#fff" opacity=".75"/>` +
  `<rect x="1" y="2.6" width="15" height="3" rx="1.4" fill="#000" opacity=".28"/>` +
  `<path d="M17-5.6L31-4.2V4.2L17 5.6Z" fill="#1c1815" stroke="#050403" stroke-width=".6"/>` +
  `<path d="M20-4.9V4.9M23-4.6V4.6M26-4.3V4.3" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/>`;

export function showFoil(root, was, p, worn, say) {
  if (still()) {
    say?.();
    return plainly(root, "foil");
  }
  const d = layers(p, worn),
    [side, jx, jy] = sockets(p).in,
    // which way the socket looks, and how the plug is turned to meet it
    [ox, oy, turn] = { r: [1, 0, ""], l: [-1, 0, "scale(-1 1)"], t: [0, -1, "rotate(-90)"], b: [0, 1, "rotate(90)"] }[
      side
    ] || [0, -1, "rotate(-90)"],
    way = side === "l" ? 1 : -1, // the foil runs from the cable's side to the other
    cable = svg =>
      svg(`<g class="mcable"><g transform="translate(${jx} ${jy}) ${turn} translate(4 0)">${PLUG}</g></g>`);
  start(root, was, p, "foil", FOIL, {
    html: svg =>
      svg(d.defs + d.floor) +
      (side === "f" ? "" : cable(svg)) +
      svg(d.jacks + d.case + d.print) +
      `<div class="mwipe msheet"><div>${svg(foilOn({ body: d.body, id: "mk" }))}</div></div>` +
      shineHTML(svg, d.body) +
      svg(`<g class="mbody" fill="#fff">${d.body}</g>`, "mflash") +
      svg(d.light + d.tops.map(t => t.svg).join("") + d.worn) +
      (side === "f" ? cable(svg) : "") +
      glintHTML(svg, 9),
    move({ move, stage, el, all, v }) {
      const rig = el(".pprig"),
        { touch, home, shine, latch, end } = FOIL,
        box = boxOf(el(".mflash .mbody")),
        [bx, by, bw, bh] = box,
        glints = shine.map((at, i) => {
          const y = by + bh * HIGH[i],
            x = edge(box, way, (i + 0.6) / 9) - (y - by - bh / 2) * lean;
          return { at, x: Math.max(bx + 5, Math.min(bx + bw - 5, x)), y };
        });

      // picked up a little, and knocked down on the shelf
      move(
        rig,
        [{ transform: "none" }, { transform: "translateY(-5px) rotate(-1.4deg)", offset: 0.6 }, { transform: "none" }],
        -LEAD,
        LEAD,
        "ease-in",
        "none"
      );
      thump(move, rig, 0, 2.4);

      // the cable: its tip meets the socket, goes in, and gives the pedal a push; at the end it slips out again
      const far = k => `translate(${ox * k}px,${oy * k}px)`,
        q = el(".mcable");
      move(
        q,
        [
          { opacity: 0, transform: far(64), easing: "ease-out" },
          { opacity: 1, offset: 0.25 },
          { opacity: 1, transform: far(14), offset: (touch - 10) / (home - 10), easing: "ease-in" },
          { opacity: 1, transform: far(0) }
        ],
        10,
        home - 10
      );
      const push = [-ox * 2.2, -oy * 2.2];
      move(
        rig,
        [
          { transform: "none" },
          { transform: `translate(${push[0]}px,${push[1]}px)`, offset: 0.25 },
          { transform: "none" }
        ],
        home - 8,
        130,
        "ease-out",
        "none"
      );
      move(
        q,
        [
          { opacity: 1, transform: far(0) },
          { opacity: 1, offset: 0.6 },
          { opacity: 0, transform: far(70) }
        ],
        latch + 90,
        end - latch - 110,
        "ease-in",
        "forwards"
      );

      // the foil is laid on from the cable's side, a step for each bright click, with the light on its edge
      const run = { move, el, box, way, from: shine[0] - 30, at: shine };
      slide(run, el(".msheet"), 4);
      shineOver(run);
      glint(move, all(".mglint"), glints);

      // the latch: a jolt, the whole sheet flashes once, and the sticker is pressed onto the tag
      thump(move, rig, latch, 3.2, 0.968);
      move(el(".mflash"), [{ opacity: 0.62 }, { opacity: 0 }], latch, 240, EASE, "none");
      glow(move, el(".pplit"), latch, ["#cdeaff", LAMP[p.t][1]], 420);
      const sticker = stage.querySelector(".pptier.foil");
      if (sticker)
        move(
          sticker,
          [
            { opacity: 0, transform: "translateY(-12px) rotate(-16deg) scale(2)" },
            { opacity: 1, offset: 0.5 },
            { opacity: 1, transform: "none" }
          ],
          latch - 80,
          80,
          DROP
        );
      if (say) v.marks.push([latch, say]);
    }
  });
}

/* ---------- Made again ---------- */
/* a tap on a pedal you have: it is put together once more, and a foil one then gets its cable and its foil too. Only the
   picture and the sound: nothing is paid, counted, saved or said */
export function showAgain(root, p, worn) {
  const foil = S.owned[p.id].foil;
  if (still()) return plainly(root, foil ? "foil" : "make");
  showMake(root, null, p, worn, foil && (() => showFoil(root, null, p, worn)));
}

/* ---------- Open the case (real gutshot right on the shelf, in the exact vein of Make / Foil) ---------- */
export function closeCase(root, quiet) {
  const oc = openedCase;
  if (!oc && !now?.onEnd) return;
  if (now?.onEnd) endMake(true);
  openedCase = null;
  const stage = root?.querySelector(".ppstage") || oc?.root?.querySelector(".ppstage");
  const ped = stage?.querySelector(".ppped");
  if (ped && oc?.plain) ped.innerHTML = oc.plain;
  stage?.classList.remove("case-open");
  if (!quiet && stage) SFX.ui("close");
}

function renderShelfGuts(ped, p, entry, arch, hotId) {
  const box = shelfBox(p);
  ped.innerHTML = `<svg ${box} class="cg-svg cg-shelf-svg" aria-label="${p.n} internal wiring">${gutsSVG(p, entry, arch, { hotId, idPrefix: "sh" })}</svg>`;
}

export function settleOpenShelf(root, p, entry, arch, opts = {}) {
  const stage = root?.querySelector(".ppstage");
  const ped = stage?.querySelector(".ppped");
  if (!stage || !ped) return;
  const plain = opts.plain ?? (openedCase?.pid === p.id ? openedCase.plain : ped.innerHTML);
  openedCase = { root, pid: p.id, plain, p, entry, arch };
  stage.classList.add("case-open");
  renderShelfGuts(ped, p, entry, arch, opts.hotId || "");
}

export function updateOpenShelf(root, p, entry, arch, hotId) {
  if (!openedCase || openedCase.pid !== p.id || making()) return;
  const ped = root?.querySelector(".ppstage .ppped");
  if (!ped) return;
  renderShelfGuts(ped, p, entry, arch, hotId);
}

export function showOpen(root, p, entry, arch, opts = {}) {
  const stage = root?.querySelector(".ppstage");
  const ped = stage?.querySelector(".ppped");
  if (!stage || !ped) return;
  const plain = openedCase?.pid === p.id ? openedCase.plain : ped.innerHTML;
  stage.classList.remove("case-open");
  if (openedCase?.pid === p.id) ped.innerHTML = plain;
  openedCase = null;

  if (still()) {
    SFX.ui("open");
    settleOpenShelf(root, p, entry, arch, { plain, hotId: opts.hotId });
    ped.animate?.([{ opacity: 0.25 }, { opacity: 1 }], 240);
    opts.onReady?.();
    return;
  }

  const bp = backplateLayers(p, entry, arch);
  const { screws, mirroredBody, meta } = bp;
  const { bx, by, bw, bh } = meta;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const n = screws.length;
  const clicks = OPEN.clicks.slice(0, Math.max(1, n));
  if (n === 1) clicks[0] = OPEN.clicks[1];
  const gutsInner = gutsSVG(p, entry, arch, { hotId: opts.hotId || "", idPrefix: "op" });
  const frontInner = art(p, false, false, S.owned[p.id]?.foil).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const glintPts = [
    ...screws.slice(0, 4).map((s, i) => ({
      at: clicks[Math.min(i, clicks.length - 1)],
      x: s.x,
      y: s.y
    })),
    { at: OPEN.pop + 80, x: cx - bw * 0.14, y: cy - bh * 0.08 },
    { at: OPEN.pop + 190, x: cx + bw * 0.16, y: cy + bh * 0.06 }
  ];

  start(root, null, p, "open", OPEN, {
    sound: lead => SFX.openSeq(lead, { ...OPEN, clicks }),
    onEnd: () => {
      settleOpenShelf(root, p, entry, arch, { plain, hotId: opts.hotId });
      opts.onReady?.();
    },
    html: svg =>
      svg(gutsInner, "mguts") +
      shineHTML(svg, mirroredBody) +
      svg(bp.plateSVG, "mback") +
      screws.map(s => svg(`<g class="mscrew">${s.svg}</g>`)).join("") +
      svg(`<g class="mtool">${toolSVG(meta.fastenerKind)}</g>`) +
      svg(frontInner, "mfront") +
      glintHTML(svg, glintPts.length),
    move({ move, el, all }) {
      const rig = el(".pprig");
      const front = el(".mfront");
      const back = el(".mback");
      const guts = el(".mguts");
      const tool = el(".mtool");
      const screwEls = all(".mscrew");
      const half = OPEN.flip / 2;

      // Beat 0 (0 -> 400ms): unmistakable 3D flip onto the stamped backplate + gentle lift + knock landing
      move(
        rig,
        [{ transform: "none" }, { transform: "translateY(-8px) scale(1.03)", offset: 0.5 }, { transform: "none" }],
        0,
        OPEN.flip,
        EASE,
        "none"
      );
      move(
        front,
        [
          {
            opacity: 1,
            filter: "brightness(1)",
            transform: `perspective(560px) translate(${cx}px,0) rotateY(0deg) translate(${-cx}px,0)`
          },
          {
            opacity: 1,
            filter: "brightness(.72)",
            transform: `perspective(560px) translate(${cx}px,0) rotateY(90deg) translate(${-cx}px,0)`
          }
        ],
        0,
        half,
        "ease-in"
      );
      move(front, [{ opacity: 1 }, { opacity: 0 }], half - 4, 8, "linear", "forwards");
      move(
        back,
        [
          {
            opacity: 0,
            filter: "brightness(.72)",
            transform: `perspective(560px) translate(${cx}px,0) rotateY(-90deg) translate(${-cx}px,0)`
          },
          { opacity: 1, offset: 0.04 },
          {
            opacity: 1,
            filter: "brightness(1)",
            transform: `perspective(560px) translate(${cx}px,0) rotateY(0deg) translate(${-cx}px,0)`
          }
        ],
        half,
        half,
        "ease-out"
      );
      screwEls.forEach(s =>
        move(
          s,
          [
            { opacity: 0, transform: `perspective(560px) translate(${cx}px,0) rotateY(-90deg) translate(${-cx}px,0)` },
            { opacity: 1, offset: 0.04 },
            { opacity: 1, transform: `perspective(560px) translate(${cx}px,0) rotateY(0deg) translate(${-cx}px,0)` }
          ],
          half,
          half,
          "ease-out"
        )
      );
      move(guts, [{ opacity: 0 }, { opacity: 1 }], OPEN.pop - 60, 40);
      thump(move, rig, OPEN.flip, 2.8);

      // Beats 1..n (560->1010ms): driver slides in after a brief 140ms pause to read the backplate, spins each fastener out
      const offX = bx - 44;
      const offY = by - 26;
      const toolFrames = [{ offset: 0, opacity: 0, transform: `translate(${offX}px,${offY}px) rotate(-32deg)` }];
      const tStart = Math.max(OPEN.flip + 40, clicks[0] - 110);
      const tEnd = Math.min(OPEN.pop - 30, clicks[clicks.length - 1] + 95);
      const tSpan = Math.max(140, tEnd - tStart);
      screws.forEach((s, i) => {
        const at = clicks[Math.min(i, clicks.length - 1)];
        const o1 = Math.max(0.04, Math.min(0.95, (at - 24 - tStart) / tSpan));
        const o2 = Math.max(o1 + 0.02, Math.min(0.97, (at + 18 - tStart) / tSpan));
        toolFrames.push({ offset: o1, opacity: 1, transform: `translate(${s.x}px,${s.y}px) rotate(-26deg)` });
        toolFrames.push({ offset: o2, opacity: 1, transform: `translate(${s.x}px,${s.y}px) rotate(-34deg)` });
        move(
          screwEls[i],
          [
            { opacity: 1, transform: round(s.x, s.y, 0, 1) },
            { opacity: 1, transform: round(s.x, s.y, -190, 1.08), offset: 0.36 },
            { opacity: 0, transform: round(s.x + 8, s.y - 18, -440, 0.25) }
          ],
          at - 18,
          190,
          EASE
        );
      });
      toolFrames.push({ offset: 1, opacity: 0, transform: `translate(${offX}px,${offY}px) rotate(-20deg)` });
      move(tool, toolFrames, tStart, tSpan, EASE);

      // Beat pop (1180ms): backplate visibly lifts up & tilts away, revealing open guts with lamp halo + 18° shine
      move(
        back,
        [
          { opacity: 1, transform: "none" },
          { opacity: 1, transform: "translateY(-14px) rotate(-2.5deg) scale(1.02)", offset: 0.32 },
          { opacity: 0, transform: "translateY(-46px) rotate(-6deg) scale(0.94)" }
        ],
        OPEN.pop - 12,
        300,
        EASE
      );
      thump(move, rig, OPEN.pop, 2.8, 0.974);
      glow(move, el(".pplit"), OPEN.pop, LAMP[Math.max(2, p.t)], 460);
      shineOver({ move, el, box: [bx, by, bw, bh], way: 1, from: OPEN.pop + 30, at: [OPEN.pop + 360] });
      glint(move, all(".mglint"), glintPts);
    }
  });
}
