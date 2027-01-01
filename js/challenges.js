/* Pedal Pull: challenges and the lineage quiz.
   The Play tab's game list, the lasting challenges, today's and this week's challenges, and the daily quiz. */
import {
  $,
  byId,
  DAY_PARTS,
  esc,
  P,
  parseYmd,
  QUIZ_DAILY,
  QUIZ_PARTS,
  S,
  save,
  stats,
  toast,
  today,
  WEEK_BOXES,
  ymd
} from "./core.js";
import { SFX } from "./sound.js";
import { yearSure } from "./pedal-page.js";
import { pickAsk, pickOpt, pickQuestion, pickQuizOk, pickWhy, earnPick, pickGot, pickSay } from "./picks.js";

const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- challenges ----------
   Lasting challenges: each pays r boxes once, when cur() reaches goal and the player taps Claim. S.claimed records
   which ones were paid. cur() reads the save directly, so a challenge can be finished before it's ever seen. */
const ownedList = () => P.pedals.filter(p => S.owned[p.id]);
export const CHALLENGES = [
  { id: "open3", n: "First stomps", d: "Open 3 boxes.", goal: 3, cur: () => S.opened, r: 1 },
  {
    id: "fam4",
    n: "Four families",
    d: "Own a pedal from four different families.",
    goal: 4,
    cur: () => P.families.filter(f => P.pedals.some(p => p.f === f.id && S.owned[p.id])).length,
    r: 1
  },
  {
    id: "vint",
    n: "Vintage hunter",
    d: "Own 3 pedals first made before 1980.",
    goal: 3,
    cur: () => ownedList().filter(p => p.y && p.y < 1980).length,
    r: 2
  },
  { id: "read5", n: "Reader", d: "Read 5 pedal entries.", goal: 5, cur: () => Object.keys(S.read).length, r: 1 },
  {
    id: "quiz3",
    n: "Know your roots",
    d: "Answer 3 lineage questions correctly below.",
    goal: 3,
    cur: () => S.quiz,
    r: 2
  },
  /* collection milestones (ms): they fill the long gaps between family bonuses. The Challenges tab shows them as one
     card, the next one up, with a strip of all five */
  ...[
    [50, "Fifty on the shelf", 1],
    [80, "Eighty on the shelf", 1],
    [110, "A full wall", 2],
    [150, "The stock room", 2],
    [P.pedals.length, "Every pedal", 3]
  ].map(([goal, n, r]) => ({
    id: goal === P.pedals.length ? "ownall" : "own" + goal,
    n,
    d: goal === P.pedals.length ? `Own all ${goal} pedals.` : `Own ${goal} different pedals.`,
    goal,
    cur: () => Object.keys(S.owned).length,
    r,
    ms: 1
  }))
];
/* the time left until midnight, when every daily reward comes back, as "6h 10m" (the same as the Boxes countdown) */
const untilMidnight = () => {
  const m = new Date();
  m.setHours(24, 0, 0, 0);
  return m - Date.now();
};
export function resetIn() {
  const mins = Math.max(1, Math.ceil(untilMidnight() / 60000)),
    h = Math.floor(mins / 60);
  return h ? `${h}h ${String(mins % 60).padStart(2, "0")}m` : `${mins}m`;
}
// a poster's line once that game's paid play is used up for the day: it says so, and when it comes back
const doneLine = what =>
  `<span class="pdone">Done for tonight</span> ${what} in <span class="pcd">${resetIn()}</span>.`;
/* the Play tab: one card for each game, with where you stand in it */
export function renderPlay() {
  const el = $("#playHub");
  if (!el) return;
  const gs = window.gigSummary && window.gigSummary(),
    bs = window.battleSummary && window.battleSummary(),
    cs = window.crateSummary && window.crateSummary(),
    ms = window.mysterySummary && window.mysterySummary();
  // each game is done for the day once its daily rewards are used: Battle's full-pay wins, Gig Night's 9 stars and
  // the day's first crate. Replays still work, they just pay little or nothing
  const bDone = bs && bs.paidLeft === 0 && !bs.live,
    gDone = gs && gs.stars >= 9,
    cDone = cs && cs.done && !cs.live,
    mDone = ms && ms.done && !ms.live;
  // four show posters: a marquee for the battle, a gig ticket for tonight's puzzle (css/6-games.css), a crate label
  // and a sealed envelope for the day's mystery pedals
  const bulbs = `<span class="pbulbs" aria-hidden="true">${"<i></i>".repeat(9)}</span>`;
  el.innerHTML =
    `<a class="gigcta poster pbattle${bDone ? " pdoneday" : ""}" href="#battle">${bulbs}<span>` +
    `<span class="pk">Card battle</span><b>Battle of the Bands</b><small>` +
    (bDone
      ? doneLine("Paid wins are back")
      : `Play your pedals against a band, best of three rounds.${bs ? ` Rank: ${esc(bs.rank)}.` : ""}`) +
    `</small></span><span class="btn small">${bs && bs.live ? "Resume" : bDone ? "Practice" : "Play"}</span>${bulbs}</a>` +
    `<a class="gigcta poster pgig${gDone ? " pdoneday" : ""}" href="#gigs"><span class="pstub" aria-hidden="true">` +
    `<span>Admit one</span><span class="pstars">\u2605 ${gs ? gs.stars : 0}<small>/9</small></span></span>` +
    `<span><span class="pk">Daily puzzle</span><b>Gig Night</b><small>` +
    (gDone
      ? doneLine("New bands")
      : `Three bands tonight, each asking for a kind of sound.${gs ? ` ${gs.stars} of 9 stars so far.` : ""}`) +
    `</small></span><span class="btn small">${gDone ? "Replay" : "Play"}</span></a>` +
    // Crate Dig: a stencilled label on a wooden crate
    `<a class="gigcta poster pcrate${cDone ? " pdoneday" : ""}" href="#crate">` +
    `<span><span class="pk">Daily history</span><b>Crate Dig</b><small>` +
    (cDone
      ? doneLine(`\u2605 ${cs.stars} of 3 today. A new crate`)
      : `Put today's crate in order by year.${cs ? ` \u2605\u00a0${cs.stars}\u00a0of\u00a03 today.` : ""}`) +
    `</small></span>` +
    `<span class="btn small">${cs && cs.done ? "Practice" : cs && cs.live ? "Resume" : "Play"}</span></a>` +
    // Mystery Pedal: a manila envelope with a stompbox outline in its window
    `<a class="gigcta poster pmyst${mDone ? " pdoneday" : ""}" href="#mystery">` +
    `<span class="pmwin" aria-hidden="true"><i>?</i></span>` +
    `<span><span class="pk">Daily mystery</span><b>Mystery Pedal</b><small>` +
    (mDone
      ? doneLine(`\u2605 ${ms.stars} of 3. New ones`)
      : `Name three pedals from their clues.${ms ? ` \u2605\u00a0${ms.stars}\u00a0of\u00a03 today.` : ""}`) +
    `</small></span>` +
    `<span class="btn small">${ms && ms.done ? "Practice" : ms && ms.live ? "Resume" : "Play"}</span></a>`;
}
// keep the "back in 6h 10m" lines on the Play posters and the set list current while they're on screen
function tickReset() {
  const s = resetIn();
  document.querySelectorAll("#playHub .pcd, #rot .pcd").forEach(e => {
    if (e.textContent !== s) e.textContent = s;
  });
}
setInterval(tickReset, 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tickReset();
});

/* ---------- tonight's set list ----------
   Five small things to do once a day, one in each part of the game. Ticking any 4 of them lets the player claim
   SET_PARTS parts, once a day. Every tick reads what the game already records for today, so nothing new is counted;
   S.sl only keeps whether today's parts were claimed (got) and which ticks have already played their animation
   (seen), so a tick animates once, the first time it shows. Each one is a link to where it's done (to). */
export const SET_PARTS = 25,
  SET_NEED = 4;
const SET = [
  { id: "box", n: "Open a box", to: "packs", done: () => (dayChal().c.open || 0) >= 1 },
  {
    id: "gig",
    n: "Play a gig",
    to: "gigs",
    done: () => !!(S.gig && S.gig.d === today() && (S.gig.best || []).some(x => x > 0))
  },
  { id: "crate", n: "Dig a crate", to: "crate", done: () => !!(S.cd && S.cd.d === today() && S.cd.done) },
  {
    id: "quiz",
    n: "Do the quiz",
    to: "challenges",
    done: () => !!(S.dq && S.dq.d === today() && S.dq.n >= QUIZ_DAILY)
  },
  {
    id: "win",
    n: "Win a battle",
    to: "battle",
    done: () => !!(S.bb && S.bb.pd && S.bb.pd.d === today() && S.bb.pd.n >= 1)
  }
];
export function setList() {
  if (!S.sl || S.sl.d !== today()) S.sl = { d: today(), got: 0, seen: [] };
  if (!Array.isArray(S.sl.seen)) S.sl.seen = [];
  return S.sl;
}
const setCount = () => SET.filter(t => t.done()).length;
export const setReady = () => !setList().got && setCount() >= SET_NEED;
// for the strip on the Boxes screen: how many are done, and whether the parts wait or are paid
export const setNow = () => ({ n: setCount(), of: SET.length, ready: setReady(), paid: !!setList().got });
// a pilot lamp for each thing on the list: dark until it is done, then lit with a check drawn on the lens
const TICK = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.6 3.4L15.6 6" pathLength="1"/></svg>`;
function renderSet() {
  const sl = setList(),
    n = setCount(),
    vis = !$("#v-challenges").hidden,
    fresh = [];
  const cells = SET.map(t => {
    const ok = t.done(),
      isNew = ok && !sl.seen.includes(t.id);
    if (isNew && vis) fresh.push(t.id);
    return (
      `<li class="${ok ? "ok" : ""}${isNew && vis ? " new" : ""}"><a href="#${t.to}" data-song="${t.id}"${ok ? ` aria-label="${t.n}, done"` : ""}>` +
      `<span class="sltick">${TICK}</span><span class="slname">${t.n}</span></a></li>`
    );
  }).join("");
  const ready = !sl.got && n >= SET_NEED;
  const sub = sl.got
    ? `Paid for tonight. A new list in <span class="pcd">${resetIn()}</span>.`
    : ready
      ? `${n} of 5 done. Your ${SET_PARTS} parts are ready.`
      : `Any ${SET_NEED} of these 5 pay ${SET_PARTS} parts.${n ? ` ${n} done.` : ""}`;
  return {
    html:
      `<div class="chal setl${sl.got ? " paid" : ""}${ready ? " ready" : ""}"><div class="slhead"><div>` +
      `<h3>Tonight's set list</h3><p class="small muted slsub">${sub}</p></div>` +
      (sl.got
        ? `<span class="tag dup">Claimed</span>`
        : `<button class="btn small" data-set="1" ${ready ? "" : "disabled"}>Claim</button>`) +
      `</div><ul class="sllist" aria-label="${n} of 5 done">${cells}</ul></div>`,
    fresh
  };
}
// a fresh tick pops in with a soft click, one after another; once seen it stays still
function playTicks(fresh) {
  if (!fresh.length) return;
  const sl = setList();
  sl.seen = [...new Set([...sl.seen, ...fresh])];
  save();
  fresh.forEach((id, i) =>
    setTimeout(() => SFX.play("detent", { gain: 0.8, rate: 1 + i * 0.06 }), quiet() ? 0 : 480 + i * 220)
  );
  // the stagger is in CSS (--i); this only sets each fresh tick's place in the line
  document.querySelectorAll("#rot .sllist li.new").forEach((li, i) => li.style.setProperty("--i", String(i)));
}
function claimSet() {
  if (!setReady()) return;
  setList().got = 1;
  S.parts += SET_PARTS;
  save();
  stats();
  SFX.claim();
  toast("That's tonight's set list done.", { win: `+${SET_PARTS} parts` });
  rotDot();
}
// one-time challenges: the milestones (ms) show as one card, the rest one card each; claimed ones go to the end
function chalCard(c) {
  const v = Math.min(c.cur(), c.goal),
    got = S.claimed[c.id],
    ready = v >= c.goal && !got;
  return (
    `<div class="chal once${got ? " got" : ""}" data-chal="${c.id}"><div class="etext"><h3>${c.n}</h3><p>${c.d}</p>` +
    `<div class="progress"><i style="width:${(v / c.goal) * 100}%"></i></div>` +
    `<span class="small muted">${v} of ${c.goal} · reward ${c.r} box${c.r > 1 ? "es" : ""}</span></div>` +
    (got
      ? `<span class="tag dup">Claimed</span>`
      : `<button class="btn" data-claim="${c.id}" ${ready ? "" : "disabled"}>Claim</button>`) +
    `</div>`
  );
}
function milestoneCard() {
  const ms = CHALLENGES.filter(c => c.ms),
    have = ms[0].cur(),
    next = ms.find(c => !S.claimed[c.id]);
  const strip =
    `<ol class="msstrip" aria-label="Collection milestones">` +
    ms
      .map(
        c =>
          `<li class="${S.claimed[c.id] ? "got" : have >= c.goal ? "ready" : ""}${c === next ? " next" : ""}">` +
          `<b>${c.goal}</b><span class="small">${c.r} box${c.r > 1 ? "es" : ""}</span></li>`
      )
      .join("") +
    `</ol>`;
  if (!next)
    return {
      done: true,
      html:
        `<div class="chal mscard"><p class="eyebrow" style="margin:0">Collection milestones</p>` +
        `<h3>All five claimed</h3><p style="margin:0">You own every pedal in the game.</p>${strip}</div>`
    };
  const v = Math.min(have, next.goal),
    ready = v >= next.goal;
  return {
    done: false,
    html:
      `<div class="chal mscard"><p class="eyebrow" style="margin:0">Collection milestones</p>` +
      `<h3>${next.n}</h3><p style="margin:0">${next.d}</p>${strip}` +
      `<div class="progress${ready ? " full" : ""}"><i style="width:${(v / next.goal) * 100}%"></i></div>` +
      `<div class="row" style="justify-content:space-between"><span class="small muted">${v} of ${next.goal}` +
      ` · reward ${next.r} box${next.r > 1 ? "es" : ""}</span>` +
      `<button class="btn" data-claim="${next.id}" ${ready ? "" : "disabled"}>Claim</button></div></div>`
  };
}
export function renderChallenges() {
  const set = renderSet();
  renderRot(set.html);
  rotDot();
  const plain = CHALLENGES.filter(c => !c.ms),
    ms = milestoneCard(),
    open = plain.filter(c => !S.claimed[c.id]),
    shut = plain.filter(c => S.claimed[c.id]);
  $("#chals").innerHTML =
    open.map(chalCard).join("") + (ms.done ? "" : ms.html) + shut.map(chalCard).join("") + (ms.done ? ms.html : "");
  renderQuiz();
  playTicks(set.fresh);
}
$("#chals").addEventListener("click", e => {
  const b = e.target.closest("[data-claim]");
  if (!b) return;
  if (!claimChallenge(b.dataset.claim)) return renderChallenges();
  // the claim is saved already. Its button turns into a stamp and the row stays put for a moment, so a quick second tap
  // lands on the stamp and not on the next Claim; then the rest of the list moves up
  const row = b.closest(".chal"),
    { offsetWidth: w, offsetHeight: h } = b;
  // the stamp keeps the button's room, so the row's words don't turn their lines
  b.outerHTML = `<span class="stamproom" style="width:${w}px;height:${h}px"><span class="tag dup stamped">Claimed</span></span>`;
  stamping++;
  setTimeout(() => {
    const lone = row.dataset.chal && !quiet() && row.isConnected;
    if (lone) row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLAIM.fade, fill: "forwards" });
    setTimeout(
      () => {
        if (!--stamping) closeUp();
      },
      lone ? CLAIM.fade : 0
    );
  }, CLAIM.stamp);
});
const CLAIM = { stamp: 650, fade: 160, move: 320 };
let stamping = 0; // claimed rows still showing their stamp
/* the list is drawn again without the claimed rows on top: each other row glides from where it was to its new place,
   and the claimed one comes in at its place at the end */
function closeUp() {
  if ($("#v-challenges").hidden) return;
  const cards = () => [...document.querySelectorAll("#chals > .chal")],
    key = x => x.dataset.chal || "miles",
    was = new Map(cards().map(x => [key(x), { r: x.getBoundingClientRect(), got: !!x.querySelector(".stamped") }]));
  renderChallenges();
  if (quiet()) return;
  const move = { duration: CLAIM.move, easing: "cubic-bezier(.2,.9,.25,1)" };
  for (const x of cards()) {
    const old = was.get(key(x)),
      r = x.getBoundingClientRect();
    if (!old) continue;
    const dx = old.r.left - r.left,
      dy = old.r.top - r.top;
    if (old.got && x.dataset.chal) x.animate([{ opacity: 0 }, { opacity: 1 }], move);
    else if (dx || dy) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], move);
  }
}
export function claimChallenge(id) {
  const c = CHALLENGES.find(x => x.id === id);
  if (!c || S.claimed[c.id] || c.cur() < c.goal) return false;
  S.claimed[c.id] = 1;
  S.packs += c.r;
  save();
  SFX.claim();
  toast(`Challenge done: ${c.n}.`, { win: `+${c.r} box${c.r > 1 ? "es" : ""}` });
  rotDot();
  return true;
}
/* ---------- today's and this week's challenges ----------
   One small challenge a day for parts, and three a week that together earn a box. Each takes a minute or two.
   They rotate by date, so everyone sees the same one on the same day and a reload never changes it.
   Counts start when the day or week starts (or when you first open the game that day or week).
   Each challenge counts one kind of action (k). The game reports actions with bump(k): "open", "unc" and "newp"
   from box.js, "read" from pedal pages, "tree" from family trees, "quiz" and "battle". ok() leaves out a
   challenge the player can't do yet, such as reading 5 pages with only 2 pedals. */
const ROT_DAY = [
  {
    id: "read2",
    n: "Two pages",
    d: "Read the pages of 2 pedals you own.",
    k: "read",
    goal: 2,
    ok: () => ownedList().length >= 2
  },
  { id: "open1", n: "Lift the lid", d: "Open a box.", k: "open", goal: 1 },
  { id: "unc1", n: "Mid-shelf find", d: "Pull an uncommon card.", k: "unc", goal: 1 },
  {
    id: "quiz2",
    n: "Quick quiz",
    d: "Get 2 lineage questions right.",
    k: "quiz",
    goal: 2,
    ok: () => ownedList().length >= 1
  },
  { id: "tree2", n: "Family history", d: "Look at 2 family trees.", k: "tree", goal: 2 },
  {
    id: "new1",
    n: "Something new",
    d: "Pull a pedal you don't have yet.",
    k: "newp",
    goal: 1,
    ok: () => ownedList().length < P.pedals.length
  },
  // the Crate Dig challenges join the rotation once a player has opened Crate Dig (S.cd)
  { id: "crate1", n: "Dig a crate", d: "Play today's Crate Dig.", k: "crate", goal: 1, ok: () => !!S.cd }
];
const ROT_WEEK = [
  { id: "wopen3", n: "Open 3 boxes", k: "open", goal: 3 },
  { id: "wread5", n: "Read 5 pages of pedals you own", k: "read", goal: 5, ok: () => ownedList().length >= 5 },
  {
    id: "wnew3",
    n: "Pull 3 pedals you don't have yet",
    k: "newp",
    goal: 3,
    ok: () => P.pedals.length - ownedList().length >= 3
  },
  { id: "wquiz5", n: "Get 5 lineage questions right", k: "quiz", goal: 5, ok: () => ownedList().length >= 1 },
  { id: "wbattle", n: "Play a Battle of the Bands match", k: "battle", goal: 1 },
  { id: "wtree4", n: "Look at 4 family trees", k: "tree", goal: 4 },
  { id: "wcrate", n: "Get 3 stars in Crate Dig", k: "crate3", goal: 1, ok: () => !!S.cd }
];
export const rotById = Object.fromEntries([...ROT_DAY, ...ROT_WEEK].map(c => [c.id, c]));
// days since a fixed Monday, so the rotation moves on by one challenge a day (and one set a week)
const dayNum = d => Math.round((parseYmd(d) - new Date(2026, 0, 5)) / 864e5); // 5 Jan 2026 was a Monday
// this week's Monday, as YYYY-MM-DD: weeks start on Monday
function weekStart() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return ymd(d);
}
// today's challenge, kept in S.dc: a new day picks the next one in the rotation and starts its count at 0
export function dayChal() {
  const t = today();
  if (!S.dc || S.dc.d !== t || !rotById[S.dc.id] || !S.dc.c || !S.dc.seen) {
    const pool = ROT_DAY.filter(c => !c.ok || c.ok()),
      n = dayNum(t);
    S.dc = {
      d: t,
      id: (pool[((n % pool.length) + pool.length) % pool.length] || ROT_DAY[1]).id,
      c: {},
      seen: {},
      got: 0
    };
  }
  return S.dc;
}
// this week's three challenges, kept in S.wc, picked the same way from the week number
export function weekChal() {
  const w = weekStart();
  if (!S.wc || S.wc.w !== w || !S.wc.ids?.every?.(id => rotById[id]) || !S.wc.c || !S.wc.seen) {
    const pool = ROT_WEEK.filter(c => !c.ok || c.ok()),
      n = Math.floor(dayNum(w) / 7),
      ids = [];
    for (let i = 0; ids.length < Math.min(3, pool.length); i++)
      ids.push(pool[(((n * 2 + i) % pool.length) + pool.length) % pool.length].id);
    S.wc = { w, ids: [...new Set(ids)], c: {}, seen: {}, got: 0 };
  }
  return S.wc;
}
/* count something toward today's and this week's challenges. A key counts each pedal page or family tree once.
   Every action is counted on both the day's and the week's entry, whatever challenges they hold; only the counts of
   kinds that a challenge asks for show anywhere. */
export function bump(k, n = 1, key) {
  if (!n) return;
  for (const s of [dayChal(), weekChal()]) {
    if (key) {
      const seen = (s.seen[k] = s.seen[k] || []);
      if (seen.includes(key)) continue;
      seen.push(key);
    }
    s.c[k] = (s.c[k] || 0) + n;
  }
  rotDot();
}
export const rotVal = (s, c) => Math.min(s.c[c.k] || 0, c.goal);
export const dayReady = () => {
  const s = dayChal(),
    c = rotById[s.id];
  return !s.got && rotVal(s, c) >= c.goal;
};
export const weekReady = () => {
  const s = weekChal();
  return !s.got && s.ids.every(id => rotVal(s, rotById[id]) >= rotById[id].goal);
};
/* a dot on the Challenges tab while something is ready to claim */
export function rotDot() {
  const a = document.querySelector('.seg a[href="#challenges"]');
  if (!a) return;
  const on = dayReady() || weekReady() || setReady() || CHALLENGES.some(c => !S.claimed[c.id] && c.cur() >= c.goal);
  a.classList.toggle("dotted", on);
  a.setAttribute("aria-label", on ? "Challenges, something to claim" : "Challenges");
}
function renderRot(top = "") {
  const ds = dayChal(),
    dc = rotById[ds.id],
    dv = rotVal(ds, dc),
    dDone = dv >= dc.goal;
  const ws = weekChal(),
    wDone = ws.ids.filter(id => rotVal(ws, rotById[id]) >= rotById[id].goal).length,
    wAll = wDone === ws.ids.length;
  const wl = Math.max(1, Math.round((parseYmd(ws.w) - parseYmd(today())) / 864e5) + 7);
  $("#rot").innerHTML =
    top +
    `<div class="chal rotc"><p class="eyebrow" style="margin:0">Today</p><h3>${dc.n}</h3><p style="margin:0">${dc.d}` +
    `</p>` +
    `<div class="progress${dDone ? " full" : ""}"><i style="width:${(dv / dc.goal) * 100}%"></i></div>` +
    `<div class="row" style="justify-content:space-between"><span class="small muted">${dv}` +
    ` of ${dc.goal} · reward ${DAY_PARTS} parts and a pick</span>` +
    (ds.got
      ? `<span class="tag dup">Claimed</span>`
      : `<button class="btn" data-rot="day" ${dDone ? "" : "disabled"}>Claim</button>`) +
    `</div>` +
    `<p class="small muted" style="margin:0">` +
    (ds.got ? "A new challenge arrives at midnight." : "A new one arrives at midnight.") +
    `</p></div>` +
    `<div class="chal rotc"><p class="eyebrow" style="margin:0">This week</p><h3>` +
    (wAll ? "All three done" : `${wDone} of ${ws.ids.length} done`) +
    `</h3>` +
    `<ul class="wlist">${ws.ids
      .map(id => {
        const c = rotById[id],
          v = rotVal(ws, c),
          ok = v >= c.goal;
        return (
          `<li class="${ok ? "ok" : ""}"><span class="wtick lamp" aria-hidden="true"></span>` +
          `<span class="etext"><b>${c.n}</b><span class="small muted">${ok ? "Done" : `${v} of ${c.goal}`}` +
          `</span>` +
          `<span class="progress${ok ? " full" : ""}"><i style="width:${(v / c.goal) * 100}%">` +
          `</i></span></span></li>`
        );
      })
      .join("")}</ul>` +
    `<div class="row" style="justify-content:space-between"><span class="small muted">Finish all three · reward ${WEEK_BOXES}` +
    ` box</span>` +
    (ws.got
      ? `<span class="tag dup">Claimed</span>`
      : `<button class="btn" data-rot="week" ${wAll ? "" : "disabled"}>Claim</button>`) +
    `</div>` +
    `<p class="small muted" style="margin:0">New ones on Monday` +
    (ws.got ? "" : `, ${wl === 1 ? "tomorrow" : `in ${wl} days`}`) +
    `.</p></div>`;
}
$("#rot").addEventListener("click", e => {
  if (e.target.closest("[data-set]")) {
    claimSet();
    renderChallenges();
    return;
  }
  // the quiz is further down this same screen; the other four links open their own
  if (e.target.closest('[data-song="quiz"]')) {
    e.preventDefault();
    goToQuiz(true);
    return;
  }
  const b = e.target.closest("[data-rot]");
  if (!b) return;
  claimRot(b.dataset.rot);
  renderChallenges();
});
function claimRot(which) {
  if (which === "day") {
    if (!dayReady()) return;
    S.dc.got = 1;
    S.parts += DAY_PARTS;
    const pk = earnPick("day"); // today's challenge also gives a pick
    save();
    SFX.claim();
    toast(`${pickSay(pk)} It's in your Pick case.`, { win: `+${DAY_PARTS} parts` });
  } else {
    if (!weekReady()) return;
    S.wc.got = 1;
    S.packs += WEEK_BOXES;
    save();
    SFX.claim();
    toast("This week's challenges are done.", { win: `+${WEEK_BOXES} box` });
  }
  rotDot();
}
/* ---------- lineage quiz ----------
   Three questions a day pay parts; after that it keeps going as practice. Every question is built from
   facts already in data.js: the family tree, first years that aren't flagged as unsure, and countries. */
let Q = null,
  practice = false;
// drop the current question, so the quiz asks a new one next time it is drawn
/* today's quiz, kept in S.dq. The question on screen is saved too (q), so reloading the page can't swap a hard
   question for an easier one. */
export function dailyQuiz() {
  if (!S.dq || S.dq.d !== today()) S.dq = { d: today(), n: 0, ok: 0, seen: [], q: null };
  return S.dq;
}
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const COUNTRIES = ["Japan", "Taiwan", "USA", "UK", "Italy", "Russia", "China"];
export const inCountry = c => (c === "USA" || c === "UK" ? "the " : "") + c;
export const countrySure = p => COUNTRIES.includes(p.c) && !p.fl.some(x => /countr/i.test(x));
/* build a question from the pedals you own, of one of four kinds: which pedal came before this one (parent), which
   came first, which decade, which country. Years and countries are used only where data.js doesn't flag them as
   unsure. seen holds today's question keys, so a day's three questions don't repeat (after 25 tries it allows a
   repeat rather than give up). */
function makeQuestion(seen) {
  const own = ownedList();
  const kinds = [];
  const parentPool = own.filter(p => p.p);
  if (parentPool.length) kinds.push("parent");
  const dated = own.filter(yearSure);
  if (dated.length >= 2 && dated.some(a => dated.some(b => Math.abs(a.y - b.y) >= 2))) kinds.push("first");
  if (dated.length) kinds.push("decade");
  if (own.some(countrySure)) kinds.push("country");
  // picks you own add two kinds of question (picks.js): which came first, and which era of the case
  if (pickQuizOk()) kinds.push("pick");
  if (!kinds.length) return null;
  for (let tries = 0; tries < 30; tries++) {
    const k = pick(kinds);
    let q = null;
    if (k === "parent") {
      const p = pick(parentPool),
        others = shuffle(P.pedals.filter(x => x.id !== p.id && x.id !== p.p && x.f === p.f)).slice(0, 2);
      q = { k, id: p.id, ans: p.p, opts: shuffle([p.p, ...others.map(x => x.id)]) };
    } else if (k === "first") {
      const a = pick(dated),
        b = pick(dated.filter(x => Math.abs(x.y - a.y) >= 2));
      if (!b) continue;
      q = { k, id: a.id, id2: b.id, ans: a.y < b.y ? a.id : b.id, opts: shuffle([a.id, b.id]) };
    } else if (k === "pick") {
      q = pickQuestion(pick, shuffle);
      if (!q) continue;
    } else if (k === "decade") {
      const p = pick(dated),
        d = Math.floor(p.y / 10) * 10;
      const near = shuffle([d - 20, d - 10, d + 10, d + 20].filter(x => x >= 1960 && x <= 2020)).slice(0, 2);
      q = { k, id: p.id, ans: d + "s", opts: shuffle([d, ...near].map(x => x + "s")) };
    } else {
      const p = pick(own.filter(countrySure));
      q = { k, id: p.id, ans: p.c, opts: shuffle([p.c, ...shuffle(COUNTRIES.filter(c => c !== p.c)).slice(0, 2)]) };
    }
    const key = q.k + ":" + q.id + (q.id2 ? ":" + q.id2 : "");
    if (seen && seen.includes(key) && tries < 25) continue;
    q.key = key;
    q.picked = null;
    return q;
  }
  return null;
}
function newQuestion() {
  const dq = dailyQuiz();
  practice = dq.n >= QUIZ_DAILY;
  if (!practice && dq.q && !dq.q.picked) {
    Q = dq.q;
    return;
  }
  Q = makeQuestion(practice ? null : dq.seen);
  if (Q && !practice) {
    dq.q = Q;
    save();
  }
}
const optLabel = (q, o) =>
  q.k[0] === "p" && q.k !== "parent" ? pickOpt(q, o) : q.k === "parent" || q.k === "first" ? byId[o].n : o;
function quizAsk(q) {
  if (q.k === "pfirst" || q.k === "pera") return pickAsk(q);
  const p = byId[q.id];
  if (q.k === "parent") return `Which pedal sits directly above the <b>${esc(p.n)}</b> in its family tree?`;
  if (q.k === "first") return `Which came first?`;
  if (q.k === "decade") return `In which decade was the <b>${esc(p.n)}</b> first made?`;
  return `Where was the <b>${esc(p.n)}</b> made?`;
}
function quizWhy(q) {
  if (q.k === "pfirst" || q.k === "pera") return pickWhy(q);
  const p = byId[q.id];
  if (q.k === "parent") return `The ${esc(p.n)} comes from the ${esc(byId[q.ans].n)}: ${esc(p.r)}.`;
  if (q.k === "first") {
    const a = byId[q.ans],
      b = byId[q.ans === q.id ? q.id2 : q.id];
    return `The ${esc(a.n)} dates from ${a.y}, and the ${esc(b.n)} from ${b.y}.`;
  }
  if (q.k === "decade")
    return (
      `The ${esc(p.n)} was first made in ${p.y}` + (String(p.yr).startsWith(String(p.y)) ? "" : ` (${esc(p.yr)})`) + `.`
    );
  return `The ${esc(p.n)} was made in ${esc(inCountry(p.c))}.`;
}
/* The quiz sits at the foot of a long screen. The links to it open that screen with the whole quiz in the middle of what
   is in view, or with its heading right under the top bar when it is taller than that. A link from another screen asks
   first (quizNext), and js/shell.js goes there as that screen opens, so its top never shows on the way. */
let quizWanted = false;
export function goToQuiz(smooth) {
  const q = $("#quiz"),
    top = document.querySelector("header").offsetHeight + 12,
    nav = document.querySelector(".top nav"),
    foot = getComputedStyle(nav).position === "fixed" ? nav.offsetHeight + 12 : 12,
    spare = innerHeight - foot - top - q.offsetHeight;
  let y = 0; // measured without the fade that moves an opening screen
  for (let el = q; el; el = el.offsetParent) y += el.offsetTop;
  scrollTo({ top: y - top - Math.max(0, spare / 2), behavior: smooth && !quiet() ? "smooth" : "instant" });
}
export function quizNext() {
  if (location.hash === "#challenges") goToQuiz(true);
  else quizWanted = true;
}
export function quizDue() {
  const was = quizWanted;
  quizWanted = false;
  return was;
}
function renderQuiz() {
  const dq = dailyQuiz();
  if (Q && !Q.picked && (practice ? dq.n < QUIZ_DAILY : dq.q !== Q)) Q = null; // a new day brings new questions
  if (!Q) newQuestion();
  if (!Q) {
    $("#quiz").innerHTML =
      `<h3>Daily lineage quiz</h3><p class="muted" style="margin:6px 0 0">Pull a few pedals ` +
      `and questions about them will appear here: ${QUIZ_DAILY} a day, worth ${QUIZ_PARTS} parts each.</p>`;
    return;
  }
  const head = practice
    ? `<div class="qhead"><h3>Practice</h3><span class="small muted">Today's ${QUIZ_DAILY} are done: ${dq.ok}` +
      ` right. New ones at midnight.</span></div>`
    : `<div class="qhead"><h3>Daily lineage quiz</h3><span class="qdots" aria-label="Question ` +
      Math.min(dq.n + (Q.picked ? 0 : 1), QUIZ_DAILY) +
      ` of ${QUIZ_DAILY}">` +
      Array.from(
        { length: QUIZ_DAILY },
        (_, i) => `<i class="${i < dq.n ? ((dq.res || [])[i] ? "ok" : "no") : ""}"></i>`
      ).join("") +
      `</span><span class="small muted">${QUIZ_PARTS} parts each, and a pick for all ${QUIZ_DAILY}</span></div>`;
  const right = Q.picked === Q.ans;
  $("#quiz").innerHTML =
    head +
    `<p style="margin:6px 0 0">${quizAsk(Q)}</p><div class="opts">` +
    Q.opts
      .map(
        o =>
          `<button data-o="${esc(o)}" class="` +
          (Q.picked ? (o === Q.ans ? "ok" : o === Q.picked ? "no" : "") : "") +
          `" ${Q.picked ? "disabled" : ""}>${esc(optLabel(Q, o))}</button>`
      )
      .join("") +
    `</div>` +
    (Q.picked
      ? `<p style="margin:10px 0">` +
        (right ? (Q.paid ? `Right, plus ${QUIZ_PARTS} parts.` : "Right.") : "Not quite.") +
        ` ${quizWhy(Q)}</p>` +
        pickGot(Q.pk) +
        `<button class="btn" id="nextQ">` +
        (!practice && dq.n < QUIZ_DAILY ? "Next question" : !practice ? "Keep practising" : "Another question") +
        `</button>`
      : "");
}
$("#quiz").addEventListener("click", e => {
  if (e.target.closest("#nextQ")) {
    SFX.ui("press");
    Q = null;
    renderQuiz();
    return;
  }
  const b = e.target.closest("[data-o]");
  if (!b || !Q || Q.picked) return;
  Q.picked = b.dataset.o;
  const right = Q.picked === Q.ans;
  if (right) {
    S.quiz++;
    bump("quiz");
  }
  if (!practice) {
    const dq = dailyQuiz();
    dq.n++;
    dq.res = [...(dq.res || []), right ? 1 : 0];
    dq.seen = [...(dq.seen || []), Q.key];
    dq.q = null;
    if (right) {
      dq.ok++;
      S.parts += QUIZ_PARTS;
      Q.paid = true;
    }
    // all of the day's questions right gives a pick
    if (dq.n === QUIZ_DAILY && dq.ok === QUIZ_DAILY) Q.pk = earnPick("quiz");
  }
  save();
  stats();
  if (right) SFX.right();
  else SFX.wrong();
  renderChallenges();
});
