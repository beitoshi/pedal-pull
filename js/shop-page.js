/* Pedal Pull: how a pedal's own page looks. The pedal stands on a shelf of the gear shop with its tag on a string, and
   the knob on the counter under it picks what lies on the counter: its story, how it sounds, its details, its family,
   and what it does in the games. js/pedal-page.js works out what a player has unlocked and what the buttons do; this
   file only draws it. Nothing here changes the save. */
import {
  byId,
  CRAFT_COST,
  esc,
  famById,
  FOIL_MAKE,
  kids,
  ordinal,
  P,
  S,
  secret,
  shortName,
  TIERS,
  UNLOCKS
} from "./core.js";
import { SFX } from "./sound.js";
import { cover, runTicks, tapTick, tick } from "./tick.js";
import { art, cardArt, era, firstYear, isWorn, sayName, setNo, sockets, yearLine } from "./pedal-art.js";
import { nameHTML, PLATE_SIDE } from "./family-plates.js";
import { circuitHTML, circuitSources, syncCircuitShelf } from "./circuit-view.js";

const BYPASS_WORDS = {
  buffered: "Buffered",
  true: "True bypass",
  selectable: "Buffered or true, your choice",
  hardwire: "Hardwire bypass"
};
const owned = id => !!S.owned[id];
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : "");
// a pedal you don't own yet stays a dark shape, as on its card
const pic = p => (owned(p.id) ? cardArt(p) : art(p, true));
const para = (t, n = []) =>
  `<p>${esc(t)}${n.length ? `<sup>${[...new Set(n)].sort((a, b) => a - b).join(" ")}</sup>` : ""}</p>`;

/* everything the page says about a pedal, with one numbered list of sources for all of it */
function facts(p) {
  const n = S.owned[p.id]?.n || 0,
    note = P.notes?.[p.id],
    board = window.PP_BOARD?.[p.id]?.notes || [], // board-notes.js, a moment after the app opens
    sources = [],
    cite = (t, u) => {
      let i = sources.findIndex(s => s[1] === u);
      if (i < 0) i = sources.push([t, u]) - 1;
      return i + 1;
    };
  // the parent for everyone; the line further back is the lineage trail, which opens at copy 3
  const line = [];
  for (let x = byId[p.p]; x && !line.includes(x); x = n >= 3 ? byId[x.p] : null) line.unshift(x);
  return {
    p,
    n,
    line,
    next: (kids[p.id] || []).map(k => byId[k]).sort((a, b) => (a.y || 9999) - (b.y || 9999)),
    history: p.s.map(k => cite(...P.sources[k])),
    circuitRefs: circuitSources(p).map(s => cite(s.n, s.u)),
    board: board.map(b => ({ h: b.h, t: b.t, n: b.s.map(s => cite(s.n, s.u)) })),
    note,
    noteN: n >= 2 && note?.src ? note.src.map(s => cite(...s)) : [],
    sources,
    versions: [].concat(p.v || []),
    // how the drawing was made is a note, not an open question
    open: p.fl.filter(x => !/^The drawing|kept off the drawing/.test(x)),
    drawn: p.fl.filter(x => /^The drawing|kept off the drawing/.test(x)),
    play: window.ppPlay && window.ppPlay(p), // js/games.js, a moment after the app opens
    bypass: BYPASS_WORDS[window.ppBypass?.(p)] || "Not confirmed yet"
  };
}

/* ---------- the shelf, the tag and the knob ---------- */
// the tag has room for the plain name of the maker; Details has the rest, and says when a country isn't confirmed
const maker = p => p.m.replace(/\s*\(.*|, .*| with .*/, "");
const country = p =>
  !p.c ? "Country not confirmed" : p.fl.some(x => /countr/i.test(x)) ? p.c + ", not confirmed" : p.c;
/* the drawing cut close to the pedal's own case, so a small box and a big one both fill the shelf, standing on its floor.
   A mini still looks smaller than the rest: the cut never gets closer than FIT */
const FIT = 124;
export function shelfBox(p) {
  const [x, y, w, h] = sockets(p).box,
    vw = Math.max(FIT, w + 16),
    vh = Math.max(FIT, h + 18),
    n = v => +v.toFixed(1);
  return `viewBox="${n(x + w / 2 - vw / 2)} ${n(y + h + 11 - vh)} ${n(vw)} ${n(vh)}" preserveAspectRatio="xMidYMax meet"`;
}
const onShelf = p =>
  art(p, !owned(p.id), isWorn(p.id), S.owned[p.id]?.foil).replace('viewBox="0 0 200 200"', shelfBox(p));
const size = n => (n > 41 ? " xlong" : n > 24 ? " long" : "");
const shelf = p => {
  const kept = secret(p),
    y = kept ? { big: era(p) } : firstYear(p),
    name = sayName(p),
    // the year it ended, or the words that stand in for a year; Details has the years in full
    run = y.big === "Undated" ? p.yr.length < 13 && p.yr : /^\d{4}(?: to |-)(\d{4})$/.exec(p.yr)?.[1];
  return (
    `<div class="ppstage">` +
    // a press on a pedal you have shows it being made again (js/make.js)
    (owned(p.id)
      ? `<button class="ppped" type="button" aria-label="Watch the ${esc(shortName(p))} being made again">${onShelf(p)}</button>`
      : `<div class="ppped">${onShelf(p)}</div>`) +
    `<svg class="ppstring" aria-hidden="true"><path d="M26 4C12 16 8 40 13 64M26 4C24 22 20 42 13 64"/><circle cx="26" cy="4" r="3.2"/></svg>` +
    `<div class="pptag"><h2 class="${size(name.length)}">${esc(name)}</h2><div class="ppwhen"><strong class="${/^\d{4}$/.test(y.big) ? "" : "word"}">` +
    `${y.pre ? `<small>${y.pre}</small> ` : ""}${y.big}${y.or ? ` <small>or ${y.or}</small>` : ""}</strong><span${maker(p).length > 16 ? ` class="long"` : ""}>` +
    (kept
      ? ["Not pulled yet"]
      : [
          esc(maker(p)),
          country(p) === p.c && esc(p.c.replace(/ \(.*/, "")),
          run && `<i>${/^\d/.test(run) ? "to " : ""}${esc(run)}</i>`
        ]
    )
      .filter(Boolean)
      .join("<br>") +
    `</span></div>` +
    `<div class="ppmarks"><span class="pptier t${p.t}">${TIERS[p.t]}</span>${S.owned[p.id]?.foil ? `<span class="pptier foil">Foil</span>` : ""}` +
    `<span class="ppno">${setNo(p)}</span></div></div></div>`
  );
};

/* the six things to read: the name on the plate, where its window stands there (in the plate's own box of 340 by 114)
   and how far the knob turns to point at it */
const STOPS = [
  { k: "story", t: "Story", x: 46, y: 82, a: -80 },
  { k: "sound", t: "Sound", x: 70, y: 45, a: -48 },
  { k: "circuit", t: "Circuit", x: 130, y: 19.5, a: -16 },
  { k: "details", t: "Details", x: 210, y: 19.5, a: 16 },
  { k: "family", t: "Family", x: 270, y: 45, a: 48 },
  { k: "play", t: "Play", x: 294, y: 82, a: 80 }
];
const KX = 170,
  KY = 72, // .pppoint in css/7-pedal-page.css turns round the same middle
  KZ = 0.9, // the knob's size: small enough to stand clear of the plate's lower lip, with its shadow
  BOX = 114;
const spot = (deg, r) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [KX + r * KZ * Math.cos(a), KY + r * KZ * Math.sin(a)].map(v => v.toFixed(1)).join(" ");
};
const ray = (deg, from, to) => `M${spot(deg, from)}L${spot(deg, to)}`;
const ring = (r, f, m = "", dy = 0) =>
  `<circle cx="${KX}" cy="${KY + dy}" r="${+(r * KZ).toFixed(2)}" fill="${f}" ${m}/>`;
const grad = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
// what turns is only this small group, so the light on the knob stays where the light is
const turning = body => `<g class="pppoint">${body}</g>`;
const mark = (from, to, w, c) =>
  `<path d="M${KX} ${KY - from * KZ}V${KY - to * KZ}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
/* the knob: a ridged black skirt under a silver cap. Black on a black plate, so it stands on a bright washer, its rim
   catches the light from the upper left, and the plate glows a little where that light falls */
const KNOB =
  `<svg class="ppknob" viewBox="0 0 340 ${BOX}" aria-hidden="true"><defs>` +
  `<radialGradient id="ppShade"><stop offset=".55" stop-opacity=".85"/><stop offset=".78" stop-opacity=".45"/><stop offset="1" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="ppSheen"><stop offset=".45" stop-color="var(--knobSheen)" stop-opacity=".3"/><stop offset="1" stop-color="var(--knobSheen)" stop-opacity="0"/></radialGradient>` +
  grad("ppSkirt", [
    [0, "#8d857b"],
    [0.3, "#4a443e"],
    [0.65, "#25211e"],
    [1, "#12100e"]
  ]) +
  grad("ppRim", [
    [0, "#f3ece0"],
    [0.4, "#8f877c"],
    [1, "#3a3530"]
  ]) +
  grad("ppCap", [
    [0, "#ffffff"],
    [0.24, "#d3d6da"],
    [0.46, "#8c9197"],
    [0.6, "#c9cdd1"],
    [0.8, "#f4f5f6"],
    [1, "#83888e"]
  ]) +
  `</defs>` +
  // the scale, with a longer mark at each name
  `<path d="${Array.from({ length: 21 }, (_, i) => ray(i * 8 - 80, 38.5, STOPS.some(s => s.a === i * 8 - 80) ? 43 : 41)).join("")}" stroke="var(--scale)" stroke-width="1.5" stroke-linecap="round"/>` +
  `<ellipse cx="${KX - 5}" cy="${KY - 5}" rx="45" ry="41" fill="url(#ppSheen)"/>` +
  `<ellipse cx="${KX + 6}" cy="${KY + 7}" rx="41" ry="37" fill="url(#ppShade)"/>` +
  ring(33, "#050403", 'stroke="#6f675d" stroke-width=".8"', 3) +
  ring(33, "url(#ppSkirt)", 'stroke="url(#ppRim)" stroke-width="1.5"') +
  turning(
    `<path d="${Array.from({ length: 40 }, (_, i) => ray(i * 9 + 4.5, 26.5, 32)).join("")}" stroke="#0b0908" stroke-width="2.1"/>` +
      mark(25.5, 31.5, 7.4, "#0b0908") +
      mark(25.5, 31.5, 5, "#fff6e2")
  ) +
  ring(23.5, "#000", 'opacity=".6"', 2.5) +
  ring(22.5, "url(#ppCap)", 'stroke="#3b3d41" stroke-width=".8"') +
  [17.5, 12.5, 7.5].map(r => ring(r, "none", 'stroke="#fff" stroke-opacity=".42" stroke-width=".7"')).join("") +
  turning(mark(8, 19, 4, "#1b1917")) +
  `<circle class="ppgrip" cx="${KX}" cy="${KY}" r="37" fill="transparent"/></svg>`;
const plate = () =>
  `<div class="ppplate"><i class="ppscrew"></i><i class="ppscrew"></i>${KNOB}${cover}<div role="tablist" aria-label="About this pedal">` +
  STOPS.map(
    s =>
      `<button role="tab" id="ppt-${s.k}" data-stop="${s.k}" aria-controls="ppp-${s.k}" ` +
      `style="left:${((s.x / 340) * 100).toFixed(2)}%;top:${((s.y / BOX) * 100).toFixed(2)}%"><span>${s.t}</span></button>`
  ).join("") +
  `</div></div>`;

/* ---------- what lies on the counter ---------- */
const paper = (cls, body) => `<section class="pppaper ${cls}">${body}</section>`;
// a relative on the shelf: its drawing, its name on tape, its year and what it is to this pedal
const relative = (x, what) => {
  const extra = /\(([^)]*)\)\s*$/.exec(x.n)?.[1],
    y = firstYear(x);
  return (
    `<button class="pprel" data-go="${x.id}"><span class="pppic">${pic(x)}</span><b>${secret(x) ? sayName(x) : esc(shortName(x)) + (extra ? ` (${esc(extra)})` : "")}</b>` +
    `<span>${y.big === "Undated" ? "" : `<em>${secret(x) ? era(x) : yearLine(y)}</em> `}${secret(x) ? "Not pulled yet" : esc(what)}</span></button>`
  );
};
const soundNote = b => `<div><h4>${esc(b.h)}</h4>${para(b.t, b.n)}</div>`;

function story(d) {
  const { p } = d,
    par = byId[p.p];
  return (
    paper("ppticket", `<p class="pplead">${esc(p.lore)}</p>${para(p.h, d.history)}`) +
    (p.u ? `<section class="pppass"><i></i><h3>Who made it famous</h3>${para(p.u)}</section>` : "") +
    // a pedal with little written about it: where it comes from, and its first note, so the counter isn't left bare
    (!p.u && par && p.h.length < 200
      ? `<button class="ppfrom" data-go="${par.id}"><span class="pppic">${pic(par)}</span><span>Comes from<b>${esc(sayName(par))}</b>${secret(p) || secret(par) ? "" : esc(cap(p.r))}</span></button>`
      : "") +
    (!p.u && p.h.length < 130 && d.board[0] ? paper("ppsheet", soundNote(d.board[0])) : "")
  );
}
function sound(d) {
  const { note, n } = d;
  return (
    paper(
      "ppsheet",
      (note?.sound && n >= 2 ? para(note.sound, d.noteN) : "") +
        d.board.map(soundNote).join("") +
        (note?.heard && n >= 3 ? `<div><h4>Where you've heard it</h4>${para(note.heard)}</div>` : "") +
        (note || d.board.length ? "" : `<p>Nothing on how this one sounds yet.</p>`)
    ) +
    (note && n < 2
      ? `<p class="pplock">How it sounds opens at copy 2.</p>`
      : note?.heard && n < 3
        ? `<p class="pplock">Where you've heard it opens at copy 3.</p>`
        : "")
  );
}
const row = (a, b) => `<div class="pprow"><span>${a}</span><b>${b}</b></div>`;
function details(d, more) {
  const { p } = d;
  return (
    paper(
      "ppspec",
      (d.versions.length ? `<h4>Versions</h4><ul>${d.versions.map(v => `<li>${esc(v)}</li>`).join("")}</ul>` : "") +
        (d.versions.length && maker(p) === p.m ? "" : row("Maker", esc(p.m))) +
        (p.yr === firstYear(p).big && d.versions.length ? "" : row("Years", esc(p.yr))) +
        (d.versions.length && country(p) === p.c ? "" : row("Made in", esc(country(p)))) +
        row("Bypass", esc(d.bypass)) +
        (more.market.startsWith("<a") ? row("On the market", more.market) : "")
    ) +
    (p.tip
      ? `<section class="ppnote"><h3>When buying</h3>${para(p.tip)}<small>General advice, not checked against a source.</small></section>`
      : "") +
    (more.market.startsWith("<a") ? "" : paper("ppspec", more.market))
  );
}
function family(d, more) {
  const { p } = d,
    all = [
      ...d.line.map(x => relative(x, x.id === p.p ? "before it" : "earlier")),
      ...d.next.map(x => relative(x, x.r))
    ],
    fam = famById[p.f];
  return (
    `<div class="ppshelves"><p>${nameHTML(p.f, esc(fam.n) + " family")}<span>` +
    (p.p ? (d.next.length ? "What came before it, and after" : "What came before it") : "The first of its family") +
    `</span></p><div class="pprels">${all.join("")}</div></div>` +
    (owned(p.id)
      ? d.n >= 2
        ? paper("ppcard", `<h4>Collector's file</h4><p>${more.file.slice(0, -1).map(esc).join(" ")}</p>`)
        : `<p class="pplock">The collector's file opens at copy 2.</p>`
      : "")
  );
}
function play(d, more) {
  const { p, n, play: g } = d,
    o = S.owned[p.id],
    next = UNLOCKS.find(u => u.n > n);
  return (
    (g
      ? paper(
          "pppower",
          `<strong>${g.power}</strong><div><h4>${g.row} row in Battle</h4><p><b>${esc(g.ability.n)}:</b> ${esc(g.ability.t)}</p>` +
            `<p>Counts as ${g.gig} at Gig Night.</p></div>`
        )
      : "") +
    (o
      ? `<div class="ppcopies"><h3>Copies</h3><span class="ppleds" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>` +
        `<span>${n > 5 ? n : n + " of 5"}</span><p>${next ? `A ${ordinal(next.n)} copy opens ${esc(more.unlockName(p, next).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()))}.` : "Every unlock for this pedal is open."}${n >= 2 ? " " + esc(more.file[more.file.length - 1]) : ""}</p></div>` +
        (o.foil && n < UNLOCKS[2].n ? "" : `<div class="ppbtns">`) +
        (o.foil
          ? ""
          : `<button class="btn ghost small" id="foilBtn" ${S.parts >= FOIL_MAKE[p.t] ? "" : "disabled"}>Make it foil for ${FOIL_MAKE[p.t].toLocaleString()} parts</button>`) +
        (n >= UNLOCKS[2].n
          ? `<button class="btn ghost small" id="wornBtn">${S.clean?.[p.id] ? "Show road-worn art" : "Show clean art"}</button>`
          : "") +
        (o.foil && n < UNLOCKS[2].n ? "" : `</div>`) +
        (o.foil ? "" : `<p class="pplock">You have ${S.parts.toLocaleString()} parts. ${more.foilSet}</p>`)
      : "")
  );
}
const receipt = d =>
  paper(
    "ppreceipt",
    `<h3>Sources</h3>` +
      (d.sources.length
        ? `<ol>${d.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ol>`
        : `<p>Not yet checked against a source.</p>`) +
      (d.open.length
        ? `<h4 class="ppstamp">Not confirmed yet</h4><ul>${d.open.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`
        : "") +
      (d.drawn.length ? `<small>${d.drawn.map(esc).join(" ")}</small>` : "")
  );
function locked(d) {
  const { p } = d,
    cost = CRAFT_COST[p.t],
    par = byId[p.p];
  return (
    paper(
      "ppticket pphold",
      `<p class="pplead">Pull this pedal from a box, or make it from parts, to unlock its story.</p>` +
        `<div class="ppmeter" aria-hidden="true"><i style="width:${Math.min(100, (S.parts / cost) * 100)}%"></i></div><p>You have ${S.parts.toLocaleString()} parts. This ${TIERS[p.t].toLowerCase()} card costs ${cost.toLocaleString()}.</p>` +
        `<div class="ppbtns"><button class="btn" id="craft" ${S.parts >= cost ? "" : "disabled"}>Make it for ${cost.toLocaleString()} parts</button>` +
        `<button class="btn ghost" id="wishBtn">${S.wish === p.id ? "Unpin from wishlist" : "Pin to wishlist"}</button></div>` +
        `<small>${S.wish === p.id ? "This is your wishlist pedal. The Boxes screen shows your parts against its cost." : "Pin it to watch your parts add up toward it on the Boxes screen."}</small>`
    ) +
    (par
      ? `<button class="ppfrom" data-go="${par.id}"><span class="pppic">${pic(par)}</span><span>Comes from<b>${esc(sayName(par))}</b>${secret(p) || secret(par) ? "" : esc(cap(p.r))}</span></button>`
      : "")
  );
}

/* ---------- the page ---------- */
let at = "story"; // which stop the knob points at; the sources are opened from the foot, and the knob stays where it was
export function pageHTML(p, more) {
  const d = facts(p),
    own = owned(p.id),
    kept = secret(p),
    shut = paper("ppsheet", `<p class="pplead">Pull this pedal, or make it from parts, to read how it sounds.</p>`),
    shutCircuit = paper(
      "ppsheet",
      `<p class="pplead">Pull this pedal, or make it from parts, to look inside its circuit.</p>`
    );
  const body = {
    story: own ? story(d) : locked(d),
    sound: own ? sound(d) : shut,
    circuit: own ? circuitHTML(d) : shutCircuit,
    details: kept
      ? paper("ppsheet", `<p class="pplead">Pull this pedal, or make it from parts, to read its details.</p>`)
      : details(d, more),
    family: family(d, more),
    play: play(d, more)
  };
  const pane = (k, h, by) =>
    `<div class="pppane" role="tabpanel" id="ppp-${k}" data-pane="${k}" aria-labelledby="${by}" tabindex="0">${h}</div>`;
  return (
    `<div class="entry shop" data-pid="${esc(p.id)}" style="--fc:${esc(famById[p.f].c)};--side:${PLATE_SIDE[p.f] || "#4a3d2e"}">` +
    `<button class="ex" id="closeEntry" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true">` +
    `<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>` +
    (own ? `<button class="ppshow${more.shown ? " on" : ""}" id="showBtn" type="button">${more.show}</button>` : "") +
    shelf(p) +
    plate() +
    `<div class="ppread">${STOPS.map(s => pane(s.k, body[s.k], "ppt-" + s.k)).join("")}${own ? pane("sources", receipt(d), "ppsrc") : ""}</div>` +
    (own
      ? `<div class="ppfoot"><button id="ppsrc" data-stop="sources">${d.sources.length ? `${d.sources.length} source${d.sources.length === 1 ? "" : "s"}` : "No source yet"}</button>` +
        (d.open.length ? `<button class="ppask" data-stop="sources">${d.open.length} not confirmed</button>` : "") +
        `</div>`
      : "") +
    `</div>`
  );
}
// turns the page to one of its parts
export function turnTo(root, k) {
  if (!root.querySelector(`[data-pane="${k}"]`)) k = "story";
  const s = STOPS.find(x => x.k === k);
  if (s) at = k;
  root.querySelectorAll("[data-pane]").forEach(x => (x.hidden = x.dataset.pane !== k));
  root.querySelectorAll("[role=tab]").forEach(b => {
    b.setAttribute("aria-selected", String(b.dataset.stop === k));
    b.tabIndex = b.dataset.stop === at ? 0 : -1;
  });
  root.querySelectorAll(".ppfoot button").forEach(b => b.setAttribute("aria-expanded", String(k === "sources")));
  root.querySelectorAll(".pppoint").forEach(x => (x.style.transform = `rotate(${STOPS.find(s => s.k === at).a}deg)`));
  const read = root.querySelector(".ppread");
  read.scrollTop = 0;
  more(read);
  syncCircuitShelf(root, k, root.querySelector(".entry.shop")?.dataset.pid);
}
// a shade over the foot of the counter while there is more to scroll to
const more = read => read.classList.toggle("more", read.scrollTop + read.clientHeight < read.scrollHeight - 4);
export const openAt = () => at;
export const startAt = k => (at = k);

/* the knob: tap a name, tap the knob for the next one, or hold the knob and turn it: it turns by the angle the finger goes
   round its middle, however far out the finger gets. A finger that starts on the middle of the knob, where there is nothing
   to go round, or that goes straight across it, slides it left or right until it starts to go round. Anywhere else on the
   plate, names included, a slide left or right turns it too, and it sticks a little at each name. It clicks as it goes over
   to the next name, and settles on the nearest one. With a keyboard, the arrows go round */
const TURN = {
  deg: 0.62, // how far it turns for each of the plate's own units (340 to its width) the finger moves: as far as its names are apart
  slack: 6, // px a finger may slip in a tap
  edge: 20, // px at the sides of the screen that belong to the browser's own swipe back
  stick: 2.1, // how hard it sticks at a name: 1 is a smooth knob
  stop: 9, // degrees it gives past the first and the last name
  over: 4, // degrees past half way before the next name is picked, so a finger resting there doesn't click to and fro
  // in radii of the knob: how far out a finger still holds it, and how near the middle it has nothing to go round
  hold: 1.5,
  mid: 0.42
};
const LAST = STOPS[STOPS.length - 1].a;
// where the knob stands for a finger that has turned it to `want`: it follows, and gives a little past either end
function held(want) {
  const end = Math.sign(want) * Math.min(Math.abs(want), LAST);
  return end + TURN.stop * Math.tanh((want - end) / 45);
}
// the same for a slide along the plate: near a name it hangs back, half way over it goes across
function notched(want) {
  if (Math.abs(want) > LAST) return held(want);
  const i = Math.max(
      1,
      STOPS.findIndex(s => s.a >= want)
    ),
    half = (STOPS[i].a - STOPS[i - 1].a) / 2,
    mid = STOPS[i - 1].a + half,
    near = want < mid ? STOPS[i - 1].a : STOPS[i].a,
    off = want - near;
  return near + Math.sign(off) * half * (Math.abs(off) / half) ** TURN.stick;
}
/* how far a finger that holds the knob has turned it, in degrees, going from a to b (both measured from the knob's middle, in
   its radii). Close to the middle a small slip is a big angle, so what is closer than TURN.mid counts for less, down to nothing */
function round(a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    on = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / (dx * dx + dy * dy || 1))), // where on the way it is nearest
    near = Math.hypot(a.x + dx * on, a.y + dy * on),
    angle = Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y); // between the two, never the long way round
  return ((angle * 180) / Math.PI) * Math.min(1, near / TURN.mid) ** 2;
}
export function runKnob(dlg) {
  let turn = null;
  runTicks(dlg);
  const go = k => {
    const pane = dlg.querySelector(`[data-pane]:not([hidden])`)?.dataset.pane;
    if (k === pane) return;
    SFX.ui("detent");
    tick();
    dlg.querySelector(".ppread").classList.add("turned"); // from now on each part comes in with a short fade
    turnTo(dlg, k);
  };
  dlg.addEventListener("click", e => {
    const b = e.target.closest("[data-stop]");
    if (!b) return;
    // the foot opens the sources, and a second press goes back to where the knob points
    const open = dlg.querySelector("[data-pane=sources]:not([hidden])");
    const ask = b.classList.contains("ppask");
    if (!ask || !open) go(b.dataset.stop === "sources" && open ? at : b.dataset.stop);
    // straight to what isn't confirmed, when that is what was pressed
    if (ask) {
      const read = dlg.querySelector(".ppread");
      read.scrollTop +=
        dlg.querySelector(".ppstamp").getBoundingClientRect().top - read.getBoundingClientRect().top - 14;
    }
  });
  dlg.addEventListener("keydown", e => {
    const b = e.target.closest("[role=tab]"),
      i = b && STOPS.findIndex(s => s.k === b.dataset.stop);
    if (!b) return;
    const to = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: STOPS.length - 1
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const k = STOPS[(to + STOPS.length) % STOPS.length].k;
    go(k);
    dlg.querySelector(`#ppt-${k}`).focus();
  });
  const show = () =>
    dlg
      .querySelectorAll(".pppoint")
      .forEach(x => (x.style.transform = `rotate(${(turn.knob ? held : notched)(turn.want).toFixed(1)}deg)`));
  // the click that follows a slide isn't a press of the name it ended on
  let slid = 0;
  dlg.addEventListener(
    "click",
    e => {
      if (slid && performance.now() - slid < 400 && e.target.closest(".ppplate")) e.stopPropagation();
      slid = 0;
    },
    true
  );
  dlg.addEventListener("pointerdown", e => {
    const plate = e.target.closest(".ppplate");
    slid = 0;
    if (!plate || turn?.on || e.button > 0) return;
    if (e.clientX < TURN.edge || e.clientX > innerWidth - TURN.edge) return;
    const r = dlg.querySelector(".ppgrip").getBoundingClientRect(),
      knob = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 },
      off = Math.hypot(e.clientX - knob.x, e.clientY - knob.y),
      name = e.target.closest("[role=tab]");
    turn = {
      id: e.pointerId,
      plate,
      z: dlg.querySelector(".ppknob").getBoundingClientRect().width / 340,
      x: e.clientX,
      y: e.clientY,
      name,
      grip: !name && off < knob.r,
      // a finger on the knob, or just off its edge and not on a name, holds it
      knob: !name && off < knob.r * TURN.hold && knob,
      round: false, // it is going round the knob; until then it slides
      way: [0, 0], // how much of its way lately went round the middle, and how much to or from it
      want: STOPS.find(s => s.k === at).a,
      on: false
    };
  });
  const letGo = () => {
    if (!turn) return;
    turn.plate.classList.remove("held");
    if (turn.on) {
      slid = performance.now();
      turn.want = STOPS.find(s => s.k === at).a;
      show();
    }
    turn = null;
  };
  dlg.addEventListener("pointermove", e => {
    if (!turn || e.pointerId !== turn.id) return;
    if (!turn.plate.isConnected) return (turn = null);
    const first = !turn.on;
    if (first) {
      const dx = e.clientX - turn.x,
        dy = e.clientY - turn.y,
        d = Math.hypot(dx, dy);
      if (d < TURN.slack) return;
      turn.on = true;
      // the slip of a tap isn't part of the turn, so the knob sets off from where it stands
      turn.x += (dx / d) * TURN.slack;
      turn.y += (dy / d) * TURN.slack;
      turn.way = [dx / d, dy / d];
      turn.plate.classList.add("held");
      try {
        turn.plate.setPointerCapture(e.pointerId);
      } catch (x) {}
    }
    let by = ((e.clientX - turn.x) / turn.z) * TURN.deg;
    if (turn.knob) {
      const { x, y, r } = turn.knob,
        a = { x: (turn.x - x) / r, y: (turn.y - y) / r },
        b = { x: (e.clientX - x) / r, y: (e.clientY - y) / r };
      if (!turn.round) {
        // its way lately, an eighth of a radius or so, against the line to the middle
        const out = Math.hypot(b.x, b.y) || 1,
          w = turn.way;
        if (!first) turn.way = [w[0] * 0.7 + (b.x - a.x) * 2, w[1] * 0.7 + (b.y - a.y) * 2];
        const along = Math.abs(turn.way[0] * b.x + turn.way[1] * b.y) / out,
          across = Math.abs(turn.way[0] * b.y - turn.way[1] * b.x) / out;
        // setting off, only a finger that goes straight in or out slides; after that it goes round once most of its way does
        turn.round = out > TURN.mid && across > along * (first ? 0.5 : 1);
      }
      if (turn.round) by = round(a, b);
    }
    turn.x = e.clientX;
    turn.y = e.clientY;
    // it stops a little past the last name, so that turning back is felt at once
    const far = LAST + 20,
      off = s => Math.abs(s.a - turn.want);
    turn.want = Math.max(-far, Math.min(far, turn.want + by));
    const now = STOPS.find(s => s.k === at),
      near = STOPS.reduce((a, b) => (off(b) < off(a) ? b : a));
    go((off(now) - off(near) > TURN.over * 2 ? near : now).k);
    show();
  });
  dlg.addEventListener("pointerup", e => {
    if (!turn || e.pointerId !== turn.id) return;
    const { on, grip, name, plate } = turn;
    letGo();
    if (on) return;
    if (e.pointerType === "touch" && (grip || (name && name.dataset.stop !== at))) tapTick(name || plate);
    if (grip) go(STOPS[(STOPS.findIndex(s => s.k === at) + 1) % STOPS.length].k);
  });
  dlg.addEventListener("pointercancel", e => turn && e.pointerId === turn.id && letGo());
  dlg.addEventListener("scroll", e => e.target.classList?.contains("ppread") && more(e.target), {
    capture: true,
    passive: true
  });
}
