/* Pedal Pull: how a pedal's own page looks. The pedal stands on a shelf of the gear shop with its tag on a string, and
   the knob on the counter under it picks what lies on the counter: its story, how it sounds, its details, its family,
   and what it does in the games. js/pedal-page.js works out what a player has unlocked and what the buttons do; this
   file only draws it. Nothing here changes the save. */
import { byId, CRAFT_COST, esc, famById, FOIL_MAKE, kids, ordinal, P, S, shortName, TIERS, UNLOCKS } from "./core.js";
import { SFX } from "./sound.js";
import { art, cardArt, isWorn, plateYear, setNo, sockets } from "./pedal-art.js";
import { nameHTML, PLATE_SIDE } from "./family-plates.js";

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
const para = (t, n = []) => `<p>${esc(t)}${n.length ? `<sup>${[...new Set(n)].sort((a, b) => a - b).join(" ")}</sup>` : ""}</p>`;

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
const country = p => (!p.c ? "Country not confirmed" : p.fl.some(x => /countr/i.test(x)) ? p.c + ", not confirmed" : p.c);
/* the drawing cut close to the pedal's own case, so a small box and a big one both fill the shelf, standing on its floor.
   A mini still looks smaller than the rest: the cut never gets closer than FIT */
const FIT = 124;
function onShelf(p) {
  const [x, y, w, h] = sockets(p).box,
    vw = Math.max(FIT, w + 16),
    vh = Math.max(FIT, h + 18),
    n = v => +v.toFixed(1);
  return art(p, !owned(p.id), isWorn(p.id)).replace(
    'viewBox="0 0 200 200"',
    `viewBox="${n(x + w / 2 - vw / 2)} ${n(y + h + 11 - vh)} ${n(vw)} ${n(vh)}" preserveAspectRatio="xMidYMax meet"`
  );
}
const size = n => (n > 42 ? " xlong" : n > 24 ? " long" : "");
const shelf = p =>
  `<div class="ppstage"><div class="ppped">${onShelf(p)}</div>` +
  `<svg class="ppstring" aria-hidden="true"><path d="M26 4C12 16 8 40 13 64M26 4C24 22 20 42 13 64"/><circle cx="26" cy="4" r="3.2"/></svg>` +
  `<div class="pptag"><h2 class="${size(p.n.length)}">${esc(p.n)}</h2><div class="ppwhen"><strong class="${/^\d{4}$/.test(plateYear(p)) ? "" : "word"}">` +
  `${esc(plateYear(p))}</strong><span${maker(p).length > 16 ? ` class="long"` : ""}>` +
  [esc(maker(p)), country(p) === p.c && esc(p.c.replace(/ \(.*/, "")), p.yr !== plateYear(p) && p.yr.length < 13 && maker(p).length < 24 && `<i>${esc(p.yr)}</i>`]
    .filter(Boolean)
    .join("<br>") +
  `</span></div>` +
  `<div class="ppmarks"><span class="pptier t${p.t}">${TIERS[p.t]}</span>${S.owned[p.id]?.foil ? `<span class="pptier foil">Foil</span>` : ""}` +
  `<span class="ppno">${setNo(p)}</span></div></div></div>`;

/* the five things to read: the name on the plate, where it stands there (in the plate's own box of 340 by 104) and how
   far the knob turns to point at it */
const STOPS = [
  { k: "story", t: "Story", x: 34, y: 78, a: -78 },
  { k: "sound", t: "Sound", x: 86, y: 40, a: -42 },
  { k: "details", t: "Details", x: 170, y: 17, a: 0 },
  { k: "family", t: "Family", x: 254, y: 40, a: 42 },
  { k: "play", t: "Play", x: 306, y: 78, a: 78 }
];
const KX = 170,
  KY = 70;
const ray = (deg, from, to) => {
  const a = ((deg - 90) * Math.PI) / 180,
    at = r => `${(KX + r * Math.cos(a)).toFixed(1)} ${(KY + r * Math.sin(a)).toFixed(1)}`;
  return `M${at(from)}L${at(to)}`;
};
const KNOB =
  `<svg class="ppknob" viewBox="0 0 340 104" aria-hidden="true">` +
  `<path d="${STOPS.map(s => ray(s.a, 35, s.a ? 41 : 38.5)).join("")}" stroke="#15110d" stroke-width="2" stroke-linecap="round"/>` +
  `<ellipse cx="${KX + 4}" cy="${KY + 8}" rx="31" ry="26" opacity=".35"/><circle cx="${KX}" cy="${KY + 4}" r="30" fill="#060505"/>` +
  `<circle cx="${KX}" cy="${KY}" r="30" fill="#1d1a18"/>` +
  `<path d="${Array.from({ length: 28 }, (_, i) => ray((i * 360) / 28, 26, 30)).join("")}" stroke="#000" stroke-width="2" opacity=".8"/>` +
  `<circle cx="${KX}" cy="${KY - 1}" r="21.5" fill="#34302c"/>` +
  `<path d="M${KX - 18} ${KY - 10}A21 21 0 0 1 ${KX + 12} ${KY - 18}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>` +
  `<g class="pppoint"><path d="M${KX} ${KY - 9}V${KY - 28}" stroke="#f7efdf" stroke-width="4.2" stroke-linecap="round"/></g>` +
  `<circle class="ppgrip" cx="${KX}" cy="${KY}" r="34" fill="transparent"/></svg>`;
const plate = () =>
  `<div class="ppplate"><i class="ppscrew"></i><i class="ppscrew"></i>${KNOB}<div role="tablist" aria-label="About this pedal">` +
  STOPS.map(
    s =>
      `<button role="tab" id="ppt-${s.k}" data-stop="${s.k}" aria-controls="ppp-${s.k}" ` +
      `style="left:${((s.x / 340) * 100).toFixed(2)}%;top:${((s.y / 104) * 100).toFixed(2)}%">${s.t}</button>`
  ).join("") +
  `</div></div>`;

/* ---------- what lies on the counter ---------- */
const paper = (cls, body) => `<section class="pppaper ${cls}">${body}</section>`;
// a relative on the shelf: its drawing, its name on tape, its year and what it is to this pedal
const relative = (x, what) => {
  const extra = /\(([^)]*)\)\s*$/.exec(x.n)?.[1];
  return (
    `<button class="pprel" data-go="${x.id}"><span class="pppic">${pic(x)}</span><b>${esc(shortName(x))}${extra ? ` (${esc(extra)})` : ""}</b>` +
    `<span>${x.y ? `<em>${x.y}</em> ` : ""}${esc(what)}</span></button>`
  );
};
const soundNote = b => `<div><h4>${esc(b.h)}</h4>${para(b.t, b.n)}</div>`;

function story(d) {
  const { p } = d,
    par = byId[p.p];
  return (
    paper(
      "ppticket",
      `<p class="pplead">${esc(p.lore)}</p>${para(p.h, d.history)}`
    ) +
    (p.u ? `<section class="pppass"><i></i><h3>Who made it famous</h3>${para(p.u)}</section>` : "") +
    // a pedal with little written about it: where it comes from, and its first note, so the counter isn't left bare
    (!p.u && par && p.h.length < 200
      ? `<button class="ppfrom" data-go="${par.id}"><span class="pppic">${pic(par)}</span><span>Comes from<b>${esc(par.n)}</b>${esc(cap(p.r))}</span></button>`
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
      (d.versions.length
        ? `<h4>Versions</h4><ul>${d.versions.map(v => `<li>${esc(v)}</li>`).join("")}</ul>`
        : "") +
        (d.versions.length && maker(p) === p.m ? "" : row("Maker", esc(p.m))) +
        (p.yr === plateYear(p) && d.versions.length ? "" : row("Years", esc(p.yr))) +
        (d.versions.length && country(p) === p.c ? "" : row("Made in", esc(country(p)))) +
        row("Bypass", esc(d.bypass)) + (more.market.startsWith("<a") ? row("On the market", more.market) : "")
    ) +
    (p.tip
      ? `<section class="ppnote"><h3>When buying</h3>${para(p.tip)}<small>General advice, not checked against a source.</small></section>`
      : "") +
    (more.market.startsWith("<a") ? "" : paper("ppspec", more.market))
  );
}
function family(d, more) {
  const { p } = d,
    all = [...d.line.map(x => relative(x, x.id === p.p ? "before it" : "earlier")), ...d.next.map(x => relative(x, x.r))],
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
        `<div class="ppbtns"><button class="btn ghost small" id="showBtn">${more.shown ? "Remove from showcase" : "Add to showcase"}</button>` +
        (o.foil
          ? ""
          : `<button class="btn ghost small" id="foilBtn" ${S.parts >= FOIL_MAKE[p.t] ? "" : "disabled"}>Make it foil for ${FOIL_MAKE[p.t].toLocaleString()} parts</button>`) +
        (n >= UNLOCKS[2].n
          ? `<button class="btn ghost small" id="wornBtn">${S.clean?.[p.id] ? "Show road-worn art" : "Show clean art"}</button>`
          : "") +
        `</div>` +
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
      (d.open.length ? `<h4 class="ppstamp">Not confirmed yet</h4><ul>${d.open.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "") +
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
      ? `<button class="ppfrom" data-go="${par.id}"><span class="pppic">${pic(par)}</span><span>Comes from<b>${esc(par.n)}</b>${esc(cap(p.r))}</span></button>`
      : "")
  );
}

/* ---------- the page ---------- */
let at = "story"; // which stop the knob points at; the sources are opened from the foot, and the knob stays where it was
export function pageHTML(p, more) {
  const d = facts(p),
    own = owned(p.id),
    shut = paper("ppsheet", `<p class="pplead">Pull this pedal, or make it from parts, to read how it sounds.</p>`);
  const body = {
    story: own ? story(d) : locked(d),
    sound: own ? sound(d) : shut,
    details: details(d, more),
    family: family(d, more),
    play: play(d, more)
  };
  const pane = (k, h, by) =>
    `<div class="pppane" role="tabpanel" id="ppp-${k}" data-pane="${k}" aria-labelledby="${by}" tabindex="0">${h}</div>`;
  return (
    `<div class="entry shop" style="--fc:${esc(famById[p.f].c)};--side:${PLATE_SIDE[p.f] || "#4a3d2e"}">` +
    `<button class="ex" id="closeEntry" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true">` +
    `<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>` +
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
// turns the page to one of its parts. go: where the knob ends up; quiet: the page is only being drawn again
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
  root.querySelector(".pppoint").style.transform = `rotate(${STOPS.find(x => x.k === at).a}deg)`;
  const read = root.querySelector(".ppread");
  read.scrollTop = 0;
  more(read);
}
// a shade over the foot of the counter while there is more to scroll to
const more = read => read.classList.toggle("more", read.scrollTop + read.clientHeight < read.scrollHeight - 4);
export const openAt = () => at;
export const startAt = k => (at = k);

/* the knob: tap a name, tap the knob for the next one, or hold it and turn. With a keyboard, the arrows go round */
export function runKnob(dlg) {
  let turn = null;
  const go = k => {
    const pane = dlg.querySelector(`[data-pane]:not([hidden])`)?.dataset.pane;
    if (k === pane) return;
    SFX.ui("detent");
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
      read.scrollTop += dlg.querySelector(".ppstamp").getBoundingClientRect().top - read.getBoundingClientRect().top - 14;
    }
  });
  dlg.addEventListener("keydown", e => {
    const b = e.target.closest("[role=tab]"),
      i = b && STOPS.findIndex(s => s.k === b.dataset.stop);
    if (!b) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: STOPS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const k = STOPS[(to + STOPS.length) % STOPS.length].k;
    go(k);
    dlg.querySelector(`#ppt-${k}`).focus();
  });
  const angle = e => {
    const r = dlg.querySelector(".ppknob").getBoundingClientRect(),
      z = r.width / 340;
    return (Math.atan2(e.clientX - r.left - KX * z, r.top + KY * z - e.clientY) * 180) / Math.PI;
  };
  dlg.addEventListener("pointerdown", e => {
    if (!e.target.closest(".ppgrip")) return;
    turn = { id: e.pointerId, from: angle(e), knob: STOPS.find(s => s.k === at).a, far: 0 };
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  dlg.addEventListener("pointermove", e => {
    if (!turn || e.pointerId !== turn.id) return;
    const by = ((angle(e) - turn.from + 540) % 360) - 180;
    turn.far = Math.max(turn.far, Math.abs(by));
    if (turn.far < 8) return;
    const want = turn.knob + by,
      near = STOPS.reduce((a, b) => (Math.abs(b.a - want) < Math.abs(a.a - want) ? b : a));
    go(near.k);
  });
  dlg.addEventListener("pointerup", e => {
    if (!turn || e.pointerId !== turn.id) return;
    const tap = turn.far < 8;
    turn = null;
    if (tap) go(STOPS[(STOPS.findIndex(s => s.k === at) + 1) % STOPS.length].k);
  });
  dlg.addEventListener("pointercancel", () => (turn = null));
  dlg.addEventListener("scroll", e => e.target.classList?.contains("ppread") && more(e.target), { capture: true, passive: true });
}
