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
  }
];
/* the Play tab: one card for each game, with where you stand in it */
export function renderPlay() {
  const el = $("#playHub");
  if (!el) return;
  const gs = window.gigSummary && window.gigSummary(),
    bs = window.battleSummary && window.battleSummary(),
    cs = window.crateSummary && window.crateSummary();
  // three show posters: a marquee for the battle, a gig ticket for tonight's puzzle (css/8-look.css) and a crate label
  const bulbs = `<span class="pbulbs" aria-hidden="true">${"<i></i>".repeat(9)}</span>`;
  el.innerHTML =
    `<a class="gigcta poster pbattle" href="#battle">${bulbs}<span><span class="pk">Card battle</span>` +
    `<b>Battle of the Bands</b><small>Play your pedals against a band, best of three rounds.${bs ? ` Rank: ${esc(bs.rank)}.` : ""}` +
    `</small></span><span class="btn small">${bs && bs.live ? "Resume" : "Play"}</span>${bulbs}</a>` +
    `<a class="gigcta poster pgig" href="#gigs"><span class="pstub" aria-hidden="true"><span>Admit one</span>` +
    `<span class="pstars">\u2605 ${gs ? gs.stars : 0}<small>/9</small></span></span>` +
    `<span><span class="pk">Daily puzzle</span>` +
    `<b>Gig Night</b><small>Three bands tonight, each asking for a kind of sound.${gs ? ` ${gs.stars} of 9 stars so far.` : ""}` +
    `</small></span><span class="btn small">Play</span></a>` +
    // Crate Dig: a stencilled label on a wooden crate (css/9-crate.css)
    `<a class="gigcta poster pcrate" href="#crate">` +
    `<span><span class="pk">Daily history</span><b>Crate Dig</b>` +
    `<small>Put today's crate in order by year.${cs ? ` \u2605 ${cs.stars} of 3 today.` : ""}</small></span>` +
    `<span class="btn small">${cs && cs.done ? "Practice" : cs && cs.live ? "Resume" : "Play"}</span></a>`;
}
export function renderChallenges() {
  renderRot();
  rotDot();
  $("#chals").innerHTML = CHALLENGES.map(c => {
    const v = Math.min(c.cur(), c.goal),
      got = S.claimed[c.id],
      ready = v >= c.goal && !got;
    return (
      `<div class="chal"><h3>${c.n}</h3><p style="margin:0">${c.d}</p>` +
      `<div class="progress"><i style="width:${(v / c.goal) * 100}%"></i></div>` +
      `<div class="row" style="justify-content:space-between"><span class="small muted">${v}` +
      ` of ${c.goal} · reward ${c.r} box${c.r > 1 ? "es" : ""}</span>` +
      (got
        ? `<span class="tag dup">Claimed</span>`
        : `<button class="btn" data-claim="${c.id}" ${ready ? "" : "disabled"}>Claim</button>`) +
      `</div></div>`
    );
  }).join("");
  renderQuiz();
}
$("#chals").addEventListener("click", e => {
  const b = e.target.closest("[data-claim]");
  if (!b) return;
  claimChallenge(b.dataset.claim);
  renderChallenges();
});
export function claimChallenge(id) {
  const c = CHALLENGES.find(x => x.id === id);
  if (!c || S.claimed[c.id] || c.cur() < c.goal) return;
  S.claimed[c.id] = 1;
  S.packs += c.r;
  save();
  SFX.tier(2);
  toast(`${c.r} box${c.r > 1 ? "es" : ""} added.`);
  rotDot();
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
/* today's challenge, kept in S.dc: a new day picks the next one in the rotation (S.rotOff is the tester's
   "next challenge" offset) and starts its count at 0 */
export function dayChal() {
  const t = today();
  if (!S.dc || S.dc.d !== t) {
    const pool = ROT_DAY.filter(c => !c.ok || c.ok()),
      n = dayNum(t) + (S.rotOff || 0);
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
  if (!S.wc || S.wc.w !== w) {
    const pool = ROT_WEEK.filter(c => !c.ok || c.ok()),
      n = Math.floor(dayNum(w) / 7) + (S.rotOff || 0),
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
  const on = dayReady() || weekReady() || CHALLENGES.some(c => !S.claimed[c.id] && c.cur() >= c.goal);
  a.classList.toggle("dotted", on);
  a.setAttribute("aria-label", on ? "Challenges, something to claim" : "Challenges");
}
function renderRot() {
  const ds = dayChal(),
    dc = rotById[ds.id],
    dv = rotVal(ds, dc),
    dDone = dv >= dc.goal;
  const ws = weekChal(),
    wDone = ws.ids.filter(id => rotVal(ws, rotById[id]) >= rotById[id].goal).length,
    wAll = wDone === ws.ids.length;
  const wl = Math.max(1, Math.round((parseYmd(ws.w) - parseYmd(today())) / 864e5) + 7);
  $("#rot").innerHTML =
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
          `<li class="${ok ? "ok" : ""}"><span class="wtick" aria-hidden="true"></span>` +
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
    SFX.tier(2);
    toast(`${DAY_PARTS} parts added. ${pickSay(pk)} It's in your Pick case.`);
  } else {
    if (!weekReady()) return;
    S.wc.got = 1;
    S.packs += WEEK_BOXES;
    save();
    SFX.tier(3);
    toast(`${WEEK_BOXES} box added.`);
  }
  rotDot();
}
/* ---------- lineage quiz ----------
   Three questions a day pay parts; after that it keeps going as practice. Every question is built from
   facts already in data.js: the family tree, first years that aren't flagged as unsure, and countries. */
let Q = null,
  practice = false;
// drop the current question, so the quiz asks a new one next time it is drawn
export function clearQuiz(stopPractice) {
  Q = null;
  if (stopPractice) practice = false;
}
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
const countrySure = p => COUNTRIES.includes(p.c) && !p.fl.some(x => /countr/i.test(x));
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
  if (q.k === "parent") return `The ${esc(p.n)} is listed as a ${esc(p.r)} of the ${esc(byId[q.ans].n)}.`;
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
  if (right) SFX.tier(2);
  else SFX.click();
  renderChallenges();
});
