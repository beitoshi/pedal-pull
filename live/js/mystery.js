/* Pedal Pull: Mystery Pedal, a daily guessing game from the facts the game already has.
   Three mystery pedals a day, the same three for everyone that day, each from a different family. You see its
   family and four names from that family; each clue you ask for shows one more fact, and a wrong name greys out
   and shows the next clue too. The fewer clues you need, the more points it's worth (5 with none, 1 with all).
   - Clues come only from data.js, and only where the data is sure: rarity (tier, fixed per season), the decade it
     was first made (only if yearSure), the country (only if countrySure), its place in the family tree (the pedal it
     sits under and the relation, as data.js lists them), then the drawing as a silhouette, then the drawing itself.
   - The three other names are chosen so that each clue in turn rules at least one of them out where it can, so
     reading the clues through always pays off.
   - Stars: 1 at 6 points, 2 at 9, 3 at 12 of 15 (MP_STAR_AT). The day's first set pays parts by its stars
     (MP_PARTS, the same table as a crate or a gig) and a pick for 3 stars. Practice sets are dealt at random and pay
     nothing.
   - Kept in S.mp (see docs/save-format.md), with the set in progress, so a reload never deals a new set. */
import { $, byId, esc, fadeBack, famById, keepFocus, P, redraw, S, save, stats, today } from "./core.js";
import { SFX, buzz } from "./sound.js";
import { art, card, famColour, rng, seedOf } from "./pedal-art.js";
import { burst, RM } from "./box.js";
import { bump, countrySure, inCountry, renderPlay } from "./challenges.js";
import { earnPick, pickGot } from "./picks.js";
import { openEntry, yearSure } from "./pedal-page.js";

const MP_SIZE = 3; // mysteries a day
const MP_TOP = 5; // points for a name with no extra clue; the clues shown take it down to 1 (ptsFor)
const MP_STAR_AT = [6, 9, 12]; // points for 1, 2 and 3 stars (of 15)
const MP_PARTS = [0, 5, 10, 20]; // parts for 0 to 3 stars, paid once a day

/* ---------- the clues ---------- */
/* how a pedal hangs from the one above it, as a sentence that ends in that pedal's name: data.js keeps the relation as
   a short note ("rival", "reissue"), and most read on with "to the" or "of the". Notes that don't are written out here */
const TREE_SAY = {
  "American name": "The American name for the",
  "based on": "Based on the",
  "built on its circuit": "Built on the circuit of the",
  "exact Tycobrahe copy": "Exact copy of the",
  "expanded circuit": "Expanded take on the",
  "first production model": "First production model after the",
  "inventor's own production": "The inventor's own production of the",
  "Katana-wrapped take": "Katana-wrapped take on the",
  "lower-cost replacement": "Lower-cost replacement for the",
  "mini mass-made Prince": "Mini, mass-made version of the",
  mod: "Modified version of the",
  "name only": "Shares only its name with the",
  "parallel Japanese design": "Parallel Japanese design to the",
  renamed: "A new name for the",
  // the maker's name would give the answer away
  "rival (derived from Boss OD-1)": "Rival to the",
  "revived by a new maker": "A new maker's revival of the",
  "reworked from": "Reworked from the",
  "same design, maker's own name": "The maker's own name on the design of the",
  "script reissue with LED": "Script-logo reissue, now with an LED, of the",
  "similar octave circuit": "Similar octave circuit to the",
  "the stompbox that replaced it": "The stompbox that replaced the"
};
const TREE_TO = /\b(rival|rival design|successor|heir|answer|follow-up|counterpart)$/,
  TREE_OF =
    /\b(reissue|revision|variant|version|clone|klone|copy|redesign|recreation|revival|cousin|brother|descendant|edition|build|model|finish|sound-alike|mini|expanded|signature)$/;
export function treeClue(r, par) {
  const cap = r[0].toUpperCase() + r.slice(1),
    lead =
      TREE_SAY[r] ||
      (TREE_TO.test(r)
        ? `${cap} to the`
        : TREE_OF.test(r)
          ? `${cap}${/^(mini|expanded|signature)$/.test(r) ? " version" : ""} of the`
          : "");
  // what is left is a remark about the newer pedal ("new logo", "two channels"), so it stays beside the name
  return lead ? `${esc(lead)} <b>${esc(par.n)}</b>` : `Follows the <b>${esc(par.n)}</b><small>${esc(r)}</small>`;
}
// the clues of one pedal, in the order they are shown. The family is always on show, so it is not one of them.
// Each clue is { k, label, html, out(d) }: out tells whether that clue rules the other pedal d out.
export function cluesOf(p) {
  const out = [];
  out.push({
    k: "tier",
    label: "Rarity",
    html: `<b class="mpt t${p.t}">${esc(P.tiers[p.t])}</b>`,
    out: d => d.t !== p.t
  });
  if (yearSure(p)) {
    const dec = Math.floor(p.y / 10) * 10;
    out.push({
      k: "dec",
      label: "First made",
      html: `In the <b>${dec}s</b>`,
      out: d => yearSure(d) && Math.floor(d.y / 10) * 10 !== dec
    });
  }
  if (countrySure(p))
    out.push({
      k: "ctry",
      label: "Made in",
      html: `<b>${esc(inCountry(p.c))}</b>`,
      out: d => countrySure(d) && d.c !== p.c
    });
  const par = p.p && byId[p.p];
  if (par && p.r)
    out.push({
      k: "tree",
      label: "Family tree",
      html: treeClue(p.r, par),
      out: d => d.p !== p.p
    });
  else if (!p.p && famById[p.f]?.root === p.id)
    out.push({ k: "tree", label: "Family tree", html: `<b>The first</b> in its family tree`, out: d => !!d.p });
  out.push({ k: "sil", label: "Silhouette", out: d => d.a?.s !== p.a?.s });
  out.push({ k: "art", label: "Drawing", out: () => true });
  return out;
}
const textClues = cs => cs.filter(c => c.k !== "sil" && c.k !== "art");

/* the three other names for a mystery: from its own family, chosen so that as the clues are read in order, each one
   rules out one more where it can, and the first clue alone never settles it. Ties go to the day's dice. */
function distractors(p, r) {
  const fam = P.pedals.filter(d => d.f === p.f && d.id !== p.id && d.n !== p.n),
    cs = cluesOf(p);
  let best = null,
    bs = -1e9;
  for (let a = 0; a < fam.length; a++)
    for (let b = a + 1; b < fam.length; b++)
      for (let c = b + 1; c < fam.length; c++) {
        let left = [fam[a], fam[b], fam[c]],
          s = r() * 0.9;
        cs.forEach((cl, i) => {
          const gone = left.filter(cl.out).length;
          if (cl.k !== "art") s += gone === 1 ? 3 : gone === 2 ? 1 : 0;
          if (i === 0 && gone === left.length) s -= 6; // the first clue alone would give it away
          left = left.filter(d => !cl.out(d));
        });
        if (s > bs) {
          bs = s;
          best = [fam[a], fam[b], fam[c]];
        }
      }
  return best.map(d => d.id);
}
// a day's set: three pedals from three families, with their four names each, from a key (the date, or anything
// else for practice). A pedal needs at least one clue beyond its rarity to be dealt.
export function mysteryDeal(key) {
  const r = rng(seedOf("mystery:" + key)),
    a = P.pedals.filter(p => textClues(cluesOf(p)).length >= 2);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const ids = [],
    fams = new Set();
  for (const p of a) {
    if (fams.has(p.f)) continue;
    fams.add(p.f);
    ids.push(p.id);
    if (ids.length === MP_SIZE) break;
  }
  const opts = ids.map(id => {
    const o = [id, ...distractors(byId[id], r)];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  });
  return { ids, opts };
}
// what a mystery is worth with rev of its n clues shown: 5 with none, 1 with all, in even steps between
const ptsFor = (rev, n) => MP_TOP - Math.ceil(((MP_TOP - 1) * rev) / n);
const starsFor = n => MP_STAR_AT.filter(x => n >= x).length;

// today's record; a new day clears it (and any set left unfinished)
function mpDay() {
  const d = today();
  if (!S.mp || typeof S.mp !== "object" || S.mp.d !== d) S.mp = { d, pts: 0, stars: 0, paid: 0, done: 0, run: null };
  const R = S.mp.run;
  // a set saved by another version is dropped if any of its pedals is unknown here
  if (
    R &&
    (!Array.isArray(R.ids) ||
      !Array.isArray(R.opts) ||
      R.ids.length !== MP_SIZE ||
      !R.ids.every(id => byId[id]) ||
      !R.opts.every(o => Array.isArray(o) && o.every(id => byId[id])))
  )
    S.mp.run = null;
  // today's own set, kept apart so a practice set afterwards doesn't hide it
  const L = S.mp.last;
  if (L && (!Array.isArray(L.ids) || !L.ids.every(id => byId[id]))) S.mp.last = null;
  return S.mp;
}
function newRun(prac) {
  const D = mpDay(),
    { ids, opts } = mysteryDeal(prac ? "practice:" + Date.now() : D.d);
  D.run = {
    prac: prac ? 1 : 0,
    ids,
    opts,
    i: 0,
    rev: ids.map(() => 0),
    wrong: ids.map(() => []),
    got: ids.map(() => null),
    over: 0
  };
  save();
  return D.run;
}
// one more clue on the mystery in play; false when there are none left
function reveal(R) {
  const n = cluesOf(byId[R.ids[R.i]]).length;
  if (R.rev[R.i] >= n) return false;
  R.rev[R.i]++;
  return true;
}
// a name tapped: right scores the mystery, wrong greys the name and shows the next clue
function guess(id) {
  const R = S.mp && S.mp.run;
  if (!R || R.over || R.got[R.i] != null) return null;
  const ans = R.ids[R.i];
  if (id === ans) {
    R.got[R.i] = ptsFor(R.rev[R.i], cluesOf(byId[ans]).length);
    save();
    return { ok: true, pts: R.got[R.i] };
  }
  if (R.wrong[R.i].includes(id)) return null;
  R.wrong[R.i].push(id);
  const more = reveal(R);
  save();
  return { ok: false, more };
}
// the end of a set: the day's first one pays parts, and a pick for 3 stars
function finish(R) {
  R.over = 1;
  // the set's own day, not a new one: a set that runs past midnight still ends and pays for its day
  const D = S.mp,
    pts = R.got.reduce((a, b) => a + (b || 0), 0),
    stars = starsFor(pts);
  R.pts = pts;
  R.stars = stars;
  R.res = { pay: 0, pick: null };
  if (!R.prac && !D.done) {
    D.done = 1;
    D.last = R;
    D.pts = pts;
    D.stars = stars;
    D.paid = MP_PARTS[stars];
    S.parts += D.paid;
    R.res.pay = D.paid;
    bump("mystery");
    if (stars === 3) {
      R.res.pick = earnPick("mystery");
      bump("mystery3");
    }
  }
  save();
}

/* ---------- drawing ---------- */
const stars3 = n =>
  `<span class="gstars" aria-label="${n} of 3 stars">` +
  [0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("") +
  `</span>`;
// the three mysteries along the top: done ones show a tick (their points are on the stamp and the result)
const dots = R =>
  `<span class="mpdots" aria-label="Mystery ${R.i + 1} of ${MP_SIZE}">` +
  R.ids
    .map(
      (_, i) =>
        `<i class="${R.got[i] != null ? "done" : i === R.i ? "on" : ""}">${R.got[i] != null ? "\u2713" : i + 1}</i>`
    )
    .join("") +
  `</span>`;
// a dashed stompbox with a question mark: the mystery's mark, on the poster, the intro and the drawing window
export const MARK =
  `<svg class="mpmark" viewBox="0 0 60 80" aria-hidden="true"><rect x="5" y="4" width="50" height="72" rx="6"/>` +
  `<circle cx="18" cy="16" r="4.5"/><circle cx="42" cy="16" r="4.5"/><circle cx="30" cy="62" r="6"/>` +
  `<text x="30" y="47" text-anchor="middle">?</text></svg>`;
function panelHTML(R, fresh) {
  const p = byId[R.ids[R.i]],
    cs = cluesOf(p),
    rev = R.rev[R.i],
    solved = R.got[R.i] != null,
    shown = i => solved || i < rev,
    worth = solved ? R.got[R.i] : ptsFor(rev, cs.length);
  const text = cs.map((c, i) => [c, i]).filter(([c]) => c.k !== "sil" && c.k !== "art"),
    // the family tree line takes a whole row, and so does a short clue that would be alone in its row
    short = text.filter(([c]) => c.k !== "tree");
  const rows = text
    .map(
      ([c, i]) =>
        `<li class="mpclue${shown(i) ? " on" : ""}${shown(i) && fresh === i ? " fresh" : ""}` +
        `${c.k === "tree" || (short.length % 2 && short[short.length - 1][1] === i) ? " wide" : ""}">` +
        `<span class="mpl">${c.label}</span>` +
        (shown(i)
          ? `<span class="mpv">${c.html}</span>`
          : `<span class="mpv mphid">Clue ${i + 1}<i aria-hidden="true">?</i></span>`) +
        `</li>`
    )
    .join("");
  const sil = cs.findIndex(c => c.k === "sil"),
    win = solved || rev > sil + 1 ? "art" : rev > sil ? "sil" : "none",
    winFresh = (fresh === sil && win === "sil") || (fresh === sil + 1 && win === "art"),
    winSay = win === "none" ? "The drawing is hidden" : win === "sil" ? "The drawing as a silhouette" : "The drawing";
  return (
    `<div class="mppanel${solved ? " solved" : ""}" style="--fc:${famColour(p)}">` +
    `<div class="mphead"><span>Mystery No. ${R.i + 1}</span><b>${esc(famById[p.f]?.n || "")} family</b></div>` +
    `<div class="mpwin ${win}${winFresh ? " fresh" : ""}" role="img" aria-label="${winSay}">` +
    (win === "none" ? MARK : art(p, false)) +
    `<span class="mpwl">${win === "none" ? `Clue ${sil + 1} is its silhouette` : win === "sil" ? "Silhouette" : "Drawing"}</span>` +
    `<span class="mpworth${solved ? " stamp" : ""}">${solved ? `+${worth}` : `Worth ${worth}`}` +
    `<small>${worth === 1 ? "point" : "points"}</small></span></div>` +
    `<ul class="mpclues">${rows}</ul></div>`
  );
}
function sayLine(R, last) {
  const p = byId[R.ids[R.i]];
  if (R.got[R.i] != null)
    return `<b>Got it.</b> ${esc(p.n)}${S.owned[p.id] ? ", from your collection." : ". Not in your collection yet."}`;
  if (last && !last.ok)
    return last.more ? `<b>Not that one.</b> Here's another clue.` : `<b>Not that one.</b> No clues left.`;
  if (R.rev[R.i] === 0) return `Which ${esc(famById[p.f]?.n || "")} pedal is it? Guess, or ask for a clue.`;
  return `Guess when you're ready, or ask for one more clue.`;
}
function runHTML(R, o = {}) {
  const ans = R.ids[R.i],
    solved = R.got[R.i] != null,
    n = cluesOf(byId[ans]).length,
    left = n - R.rev[R.i],
    worth = ptsFor(R.rev[R.i], n),
    next = left ? ptsFor(R.rev[R.i] + 1, n) : 0,
    names = R.opts[R.i]
      .map(id => {
        const bad = R.wrong[R.i].includes(id),
          ok = solved && id === ans;
        return (
          `<button type="button" class="mpname${bad ? " bad" : ""}${ok ? " ok" : ""}${(bad && o.last?.id === id) || (ok && o.last) ? " fresh" : ""}"` +
          ` data-guess="${id}"${bad || solved ? " disabled" : ""}><span>${esc(byId[id].n)}</span></button>`
        );
      })
      .join("");
  const last = R.i === MP_SIZE - 1;
  return (
    `<div class="mptop"><a class="btn small ghost" href="#play">‹ Play</a>${dots(R)}` +
    `<span class="cdcount">${R.prac ? "Practice · " : ""}${R.i + 1} of ${MP_SIZE}</span></div>` +
    panelHTML(R, o.fresh) +
    `<p class="mpsay${o.last ? (o.last.ok ? " ok" : " bad") : ""}" aria-live="polite">${sayLine(R, o.last)}</p>` +
    `<div class="mpnames">${names}</div>` +
    `<div class="mpbtns">` +
    (solved
      ? `<button type="button" class="btn ghost" data-open="${ans}">Its page</button>` +
        `<button type="button" class="btn" id="mpNext">${last ? "See how you did" : "Next mystery"}</button>`
      : `<button type="button" class="btn" id="mpClue"${left ? "" : " disabled"}>` +
        (left ? `Next clue <small>${next === worth ? "still" : "then"} worth ${next}</small>` : "No clues left") +
        `</button>`) +
    `</div>`
  );
}
const END_SAY = [
  "Tricky ones today. Every pedal's page has the facts behind its clues.",
  "A few named. The clues come straight from each pedal's page.",
  "Good detective work.",
  "A sharp eye for pedals."
];
function endHTML(R) {
  const res = R.res || {},
    missing = R.ids.filter(id => !S.owned[id]);
  return (
    `<div class="mptop"><a class="btn small ghost" href="#play">‹ Play</a>` +
    `<span class="cdcount">${R.prac ? "Practice set" : "Today's mysteries"}</span></div>` +
    `<div class="cdres${R.stars === 3 ? " win" : ""}"><div class="cdresb">${stars3(R.stars)}` +
    `<b>${R.pts} of ${MP_SIZE * MP_TOP}</b></div><p>${END_SAY[R.stars]}` +
    (res.pay ? ` <b>+${res.pay} parts.</b>` : R.prac ? " Practice sets pay nothing." : "") +
    `</p>${pickGot(res.pick)}</div>` +
    // the three, each as a row with its card: tap one for its page
    `<div class="mpcards">` +
    R.ids
      .map((id, i) => {
        const p = byId[id],
          used = R.rev[i];
        return (
          `<button type="button" class="mpcard" data-open="${id}" style="--fc:${famColour(p)}" ` +
          `aria-label="${esc(p.n)}: ${R.got[i]} points. Open its page.">${card(p)}` +
          `<span class="mpct"><small>${esc(famById[p.f]?.n || "")} family · ` +
          `${used ? `${used} ${used === 1 ? "clue" : "clues"}` : "no clues"}</small><b>${esc(p.n)}</b>` +
          `<span>${S.owned[id] ? "In your collection" : "Not in your collection yet"}</span></span>` +
          `<span class="mpcp">+${R.got[i]}</span></button>`
        );
      })
      .join("") +
    `</div>` +
    (missing.length
      ? `<div class="cdwish"><span class="small"><b>${esc(byId[missing[0]].n)}</b>` +
        (missing.length > 1 ? ` and ${missing.length - 1} more aren't` : " isn't") +
        ` in your collection yet.</span>` +
        (S.wish === missing[0]
          ? `<span class="tag dup">On your wishlist</span>`
          : `<button type="button" class="btn small ghost" data-wish="${missing[0]}">Pin to wishlist</button>`) +
        `</div>`
      : "") +
    `<div class="cdbtns"><button type="button" class="btn" id="mpPractice">Practice set</button>` +
    `<a class="btn ghost" href="#play">Back to Play</a></div>`
  );
}
function introHTML() {
  const D = mpDay(),
    R = D.run,
    live = R && !R.over,
    daily = R && !R.prac ? R : D.last || null;
  const env = [0, 1, 2]
    .map(i => {
      const g = daily && daily.got[i];
      return (
        `<span class="mpenv${g != null ? " done" : ""}" style="--i:${i}">${MARK}<b>No. ${i + 1}</b>` +
        (g != null ? `<i class="mpstamp">+${g}</i>` : "") +
        `</span>`
      );
    })
    .join("");
  return (
    `<a class="gback small" href="#play">‹ Play</a><p class="eyebrow">Daily mystery</p>` +
    `<div class="sechead"><h2>Mystery Pedal</h2><p class="muted">Three pedals a day. Each starts as a family and four ` +
    `names; ask for clues one at a time and name it in as few as you can.</p></div>` +
    `<div class="mpenvs" aria-hidden="true">${env}</div>` +
    `<div class="cdtoday">${stars3(D.stars)}<span>` +
    (D.done
      ? `<b>${D.pts} of ${MP_SIZE * MP_TOP}</b> points today · ${D.paid} parts earned`
      : live && !R.prac
        ? `<b>${R.got.filter(g => g != null).length} of ${MP_SIZE}</b> named so far`
        : `<b>Today's three</b> are waiting`) +
    `</span></div>` +
    `<div class="cdbtns">` +
    (live
      ? `<button type="button" class="btn" id="mpGo">${R.prac ? "Resume practice" : "Carry on"}</button>`
      : D.done
        ? `<button type="button" class="btn" id="mpPractice">Practice set</button>` +
          (D.last || (R && !R.prac) ? `<button type="button" class="btn ghost" id="mpSee">See the three</button>` : "")
        : `<button type="button" class="btn" id="mpGo">Start</button>`) +
    `</div><p class="small muted cdnote">A name with no extra clue is worth 5 points, and the more clues you use, the fewer it's worth, down to 1. ` +
    `Stars pay parts once a day: 5 for one, 10 for two, 20 for three. Three stars also earns a pick.</p>`
  );
}

/* ---------- the screens ---------- */
let A = null; // the full-screen game, made on first use
let view = "intro";
function arena(on) {
  if (!A) {
    A = document.createElement("div");
    A.id = "mpArena";
    A.hidden = true;
    A.tabIndex = -1;
    A.setAttribute("role", "region");
    A.setAttribute("aria-label", "Mystery Pedal");
    document.body.appendChild(A);
    keepFocus(A);
    // Escape goes back to Play, like the button at the top; the game is kept as it stands
    A.addEventListener("keydown", e => {
      if (e.key === "Escape") A.querySelector('a[href="#play"]')?.click();
    });
    A.addEventListener("click", onArena);
  }
  const opening = on && A.hidden;
  if (!on && !A.hidden) fadeBack("#v-mystery");
  A.hidden = !on;
  if (opening) A.focus({ preventScroll: true });
  document.body.classList.toggle("mpon", on);
}
export function renderMystery() {
  const el = $("#mystery");
  if (!el) return;
  const D = mpDay();
  if (view === "run" && D.run && !D.run.over) return drawRun();
  if (view === "end" && D.run && D.run.over) return drawEnd();
  view = "intro";
  arena(false);
  el.innerHTML = introHTML();
}
function drawRun(o = {}) {
  const opening = view !== "run";
  view = "run";
  arena(true);
  redraw(
    A,
    `<div class="mpin">${runHTML(S.mp.run, RM.matches ? {} : o)}</div>`,
    opening ? "" : "#mpNext,.mpname:not([disabled])"
  );
}
function drawEnd(run = S.mp.run) {
  view = "end";
  arena(true);
  redraw(A, `<div class="mpin end">${endHTML(run)}</div>`);
}
let busy = false;
function onArena(e) {
  if (e.target.closest("#mpPractice")) {
    newRun(true);
    SFX.stomp();
    return drawRun();
  }
  const w = e.target.closest("[data-wish]");
  if (w) {
    S.wish = w.dataset.wish;
    save();
    SFX.ui("on");
    const had = w === document.activeElement;
    w.outerHTML = `<span class="tag dup">On your wishlist</span>`;
    if (had) A.querySelector(".cdbtns button").focus({ preventScroll: true });
    return;
  }
  const o = e.target.closest("[data-open]");
  if (o) {
    SFX.ui("open");
    return openEntry(o.dataset.open, o);
  }
  if (view !== "run" || busy) return;
  const R = S.mp.run;
  if (e.target.closest("#mpClue")) {
    const at = R.rev[R.i];
    if (!reveal(R)) return;
    save();
    SFX.ui("on");
    return drawRun({ fresh: at });
  }
  if (e.target.closest("#mpNext")) {
    if (R.i < MP_SIZE - 1) {
      R.i++;
      save();
      SFX.ui("press");
      return drawRun();
    }
    finish(R);
    return ending(R);
  }
  const g = e.target.closest("[data-guess]");
  if (g && !g.disabled) {
    const at = R.rev[R.i],
      res = guess(g.dataset.guess);
    if (!res) return;
    if (res.ok) {
      SFX.right();
      buzz(12);
    } else {
      SFX.wrong();
      buzz(15);
    }
    drawRun({ last: { id: g.dataset.guess, ...res }, fresh: res.ok ? null : res.more ? at : null });
  }
}
function ending(R) {
  busy = true;
  setTimeout(
    () => {
      busy = false;
      if (location.hash !== "#mystery") return;
      drawEnd();
      stats();
      renderPlay();
      if (R.stars) {
        SFX.stars(R.stars);
        buzz(R.stars === 3 ? [20, 40, 20] : 15);
      }
      if (R.stars === 3 && !R.prac && !RM.matches) burst("var(--t4)");
    },
    RM.matches ? 100 : 250
  );
}
document.addEventListener("click", e => {
  if (!e.target.closest("#mystery")) return;
  if (e.target.closest("#mpGo")) {
    const D = mpDay();
    if (!D.run || D.run.over) newRun(D.done);
    SFX.stomp();
    drawRun();
  } else if (e.target.closest("#mpPractice")) {
    newRun(true);
    SFX.stomp();
    drawRun();
  } else if (e.target.closest("#mpSee")) {
    SFX.ui("press");
    const D = mpDay();
    drawEnd(D.run && !D.run.prac ? D.run : D.last || D.run);
  }
});
addEventListener("hashchange", () => {
  if (location.hash !== "#mystery") {
    view = "intro";
    busy = false;
    if (A) arena(false);
  }
});
window.renderMystery = renderMystery;
// for the Play poster: today's stars, and whether the day's set is done
window.mysterySummary = () => {
  // read only, so the Play tab leaves the save as it is until Mystery Pedal is opened
  const D = S.mp && S.mp.d === today() ? S.mp : { stars: 0, pts: 0, done: 0, run: null };
  return { stars: D.stars, pts: D.pts, done: !!D.done, live: !!(D.run && !D.run.over && !D.run.prac) };
};
if (location.hash === "#mystery") renderMystery();
if (location.hash === "#play") renderPlay();
