/* TRIAL ONLY, not part of the game. One van, three bands: a night deals 12 of your pedals, three bands share them,
   and each pedal plays once. Scores with Gig Night's own rules (scoreChain in gig-night.js). */
import { $, byId, esc, keepFocus, P, redraw, S, TIERS, today, shortName } from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, rng, seedOf } from "./pedal-art.js";
import { burst, RM } from "./box.js";
import { GIG_KN, GIG_RULES, GIGS, VENUES, gigKind, pedalTone, scoreChain, starRowHTML } from "./gig-night.js";

const VAN = 12,
  SLOTS = 3,
  AT = [0.55, 0.75, 0.9]; // stars at these shares of the best line-up there is
const ORDER = ["wah", "fuzz", "drive", "chorus", "phaser", "delay", "reverb"];
const PLACES = VENUES.filter(v => !v.max);
const score = (ids, g, v) => (ids.length ? scoreChain(ids, g, v, false).score : 0);
const inOrder = ids => ids.slice().sort((a, b) => ORDER.indexOf(gigKind(byId[a])) - ORDER.indexOf(gigKind(byId[b])));

/* the best way to share the van out: every board of up to three pedals for each band, then the best three that don't
   use a pedal twice */
function solve({ g, v, h }) {
  const tab = g.map(b => {
    const m = new Map();
    const walk = (ids, k) => {
      if (ids.length) {
        const s = score(ids, b, v),
          o = m.get(k);
        if (!o || s > o.s) m.set(k, { k, s, ids });
      }
      if (ids.length < SLOTS) h.forEach((id, j) => k & (1 << j) || walk([...ids, id], k | (1 << j)));
    };
    walk([], 0);
    return [...m.values()].sort((a, b) => b.s - a.s);
  });
  let best = { t: 0 };
  const [A, B, C] = tab;
  for (const a of A) {
    if (a.s + B[0].s + C[0].s <= best.t) break;
    for (const b of B) {
      if (a.s + b.s + C[0].s <= best.t) break;
      if (a.k & b.k) continue;
      const c = C.find(c => !(c.k & (a.k | b.k)));
      if (c && a.s + b.s + c.s > best.t) best = { t: a.s + b.s + c.s, l: [a.ids, b.ids, c.ids] };
    }
  }
  return best;
}
/* filling the bands from the top with the highest numbers, no thought for the next band */
function habit({ g, v, h }) {
  let left = h.map(id => byId[id]);
  return g.reduce((t, b) => {
    const by = left.slice().sort((x, y) => pedalTone(y, b, v).n - pedalTone(x, b, v).n),
      on = [];
    for (const k of b.w) {
      const p = by.find(p => gigKind(p) === k);
      if (p) on.push(p);
    }
    for (const p of by) if (on.length < SLOTS && !on.some(q => gigKind(q) === gigKind(p))) on.push(p);
    for (const p of by) if (on.length < SLOTS && !on.includes(p)) on.push(p);
    left = left.filter(p => !on.includes(p));
    return t + score(inOrder(on.map(p => p.id)), b, v);
  }, 0);
}
function deal(seed) {
  const r = rng(seedOf(seed));
  const take = (a, n) => {
    const b = a.slice(),
      o = [];
    while (o.length < n && b.length) o.push(b.splice(Math.floor(r() * b.length), 1)[0]);
    return o;
  };
  const own = P.pedals.filter(p => S.owned[p.id]),
    lend = P.pedals.filter(p => !S.owned[p.id] && p.t < 2);
  let n;
  // a night the habit can't win: deal again until filling from the top misses three stars
  for (let i = 0; i < 12; i++) {
    const g = take(GIGS, 3),
      v = take(PLACES, 1)[0],
      h = [];
    for (const k of new Set(g.flatMap(b => b.w))) {
      const mine = own.filter(p => gigKind(p) === k);
      h.push(take(mine.length ? mine : lend.filter(p => gigKind(p) === k), 1)[0]);
    }
    h.push(...take(own.filter(p => !h.includes(p)), VAN - h.length));
    if (h.length < VAN) h.push(...take(lend.filter(p => !h.includes(p)), VAN - h.length));
    n = { g, v, h: inOrder(h.map(p => p.id)) };
    n.best = solve(n);
    if (habit(n) < AT[2] * n.best.t) break;
  }
  n.lines = AT.map(f => Math.round((n.best.t * f) / 5) * 5);
  return n;
}

export function vanUI() {
  const A = document.createElement("div");
  A.id = "vanArena";
  A.hidden = true;
  A.tabIndex = -1;
  A.setAttribute("role", "region");
  A.setAttribute("aria-label", "Gig Night trial");
  document.body.appendChild(A);
  keepFocus(A);
  const K = "pedalpull.vantrial";
  const st = { n: 1, l: [[], [], []], top: 0, last: null, seen: false };
  try {
    const o = JSON.parse(localStorage.getItem(K));
    if (o && o.d === today()) Object.assign(st, o);
  } catch {}
  const keep = () => localStorage.setItem(K, JSON.stringify({ ...st, d: today() }));
  let N = null,
    pick = "",
    mode = "", // "", "play", "res", "best"
    help = false,
    T = [],
    done = null;
  const night = () => (N = N || deal("van:" + today() + ":" + st.n));
  const later = (f, ms) => T.push(setTimeout(f, ms));
  const row = id => st.l.findIndex(a => a.includes(id));
  const slotsOf = i => Array.from({ length: SLOTS }, (_, k) => st.l[i][k] || "");

  function render() {
    const on = location.hash === "#gigs";
    A.hidden = !on;
    document.body.classList.toggle("gigon", on);
    if (!on) return;
    const { g, v, h, best, lines } = night(),
      p = byId[pick],
      l = mode === "best" ? best.l : st.l,
      used = new Set(l.flat().filter(Boolean)),
      any = used.size,
      tops = lines[2] * 1.15,
      sum = mode === "res" ? done.t : 0;
    const band = (b, i) => {
      const last = mode === "best" ? score(best.l[i], b, v) : mode === "res" ? done.s[i] : st.last && st.last[i];
      return (
        `<div class="vrow${p ? " ask" : ""}" data-row="${i}"><div class="vb"><b>${esc(b.band)}</b><span class="vw">` +
        b.w.map((k, j) => `<span class="gwk${j ? "" : " main"}">${GIG_KN[k]}</span>`).join("") +
        `</span><span class="vs"><b id="vs${i}">${mode === "play" ? 0 : last == null ? "" : last}</b><small>${
          mode === "play" || mode === "res" ? "" : mode === "best" ? "at best" : last == null ? "" : "last time"
        }</small></span></div><div class="gslots vslots" style="--n:${SLOTS}">` +
        Array.from({ length: SLOTS }, (_, k) => {
          const q = byId[(l[i] || [])[k]];
          return (
            `<button class="gslot${q ? " full t" + q.t : ""}${q && b.w.includes(gigKind(q)) ? " fit" : ""}${
              q && q.id === pick ? " pick" : ""
            }${mode === "res" || mode === "best" ? " on" : ""}" data-slot="${k}" aria-label="${esc(b.band)}, slot ${k + 1}${
              q ? ": " + esc(q.n) : ", empty"
            }">` +
            (q
              ? `<span class="gart">${art(q)}</span><span class="vk">${GIG_KN[gigKind(q)]}</span>`
              : p
                ? `<span class="vadd${b.w.includes(gigKind(p)) ? " ok" : ""}">+${pedalTone(p, b, v).n}</span>`
                : `<span class="gnum">${k + 1}</span>`) +
            `<span class="gpop"></span></button>`
          );
        }).join("") +
        `</div></div>`
      );
    };
    const stars = done ? lines.filter(x => done.t >= x).length : 0;
    const foot =
      mode === "res"
        ? `<div class="vres">${starRowHTML(stars)}<b class="gfinal">${done.t}</b><p>${
            done.t >= best.t
              ? "The best line-up there is. Nobody could share this van better."
              : stars === 3
                ? `Three stars. The best line-up scores ${best.t}.`
                : `${lines[stars] - done.t} more for ${["one star", "two stars", "three stars"][stars]}.` +
                  (done.why ? ` ${done.why}` : "")
          }</p></div>`
        : mode === "best"
          ? `<div class="vres"><b class="gfinal">${best.t}</b><p>The best line-up for this van. Yours made ${st.top}.</p></div>`
          : `<div class="vvan">` +
            h
              .map(id => {
                const q = byId[id];
                return (
                  `<button class="vt t${q.t}${used.has(id) ? " used" : ""}${id === pick ? " pick" : ""}" data-id="${id}" ` +
                  `aria-label="${esc(q.n)}, ${GIG_KN[gigKind(q)]}${used.has(id) ? ", on a board" : ""}"><span class="gart">${art(q)}</span>` +
                  `<span class="vk">${GIG_KN[gigKind(q)]}</span></button>`
                );
              })
              .join("") +
            `</div>`;
    const tip = p
      ? `<b>${esc(shortName(p))}</b> · ${TIERS[p.t]}${S.owned[p.id] ? "" : " · lent"}. ${
          row(pick) < 0 ? "Tap a band's slot." : "Tap another slot to swap, or this one to take it off."
        }`
      : "One van, three bands. Each pedal plays once.";
    const btn = (id, t, c = "") => `<button class="btn ${c}" id="${id}">${t}</button>`;
    const acts =
      mode === "res"
        ? stars === 3
          ? btn("vNext", "Another night") + btn("vBack", "Change", "ghost") + (done.t < best.t ? btn("vBest", "See the best", "ghost") : "")
          : btn("vBack", "Change the boards") + btn("vBest", "See the best", "ghost")
        : mode === "best"
          ? btn("vNext", "Another night")
          : `<button class="btn" id="vPlay" ${any && !mode ? "" : "disabled"}>${mode ? "Playing…" : "Play the night"}</button>` +
            `<button class="btn ghost" id="vClear" ${any && !mode ? "" : "disabled"}>Clear</button>`;
    redraw(
      A,
      `<div class="vmain"${help ? " inert" : ""}><div class="gatop"><a class="btn small ghost" href="#play">Leave</a>` +
        `<span class="gard">Trial · Night ${st.n}</span><button class="btn small ghost gq" id="vHelp" aria-label="How it works">?</button></div>` +
        `<p class="vven"><b>${esc(v.n)}.</b> ${esc(v.rule)}</p>` +
        `<div class="vrows ${mode}">${g.map(band).join("")}</div>` +
        `<div class="gascore vsc"><div class="gtrack"><i id="vFill" style="width:${Math.min(100, (sum / tops) * 100)}%"></i>` +
        lines
          .map(
            (x, k) =>
              `<span class="gmark${sum >= x ? " hit" : ""}" style="left:${(x / tops) * 100}%"><em>${"★".repeat(k + 1)}</em></span>`
          )
          .join("") +
        `</div></div><p class="vtip" id="vTip">${mode === "best" || mode === "res" ? "" : tip}</p>${foot}<div class="gaact">${acts}</div></div>` +
        (help ? helpHTML(v) : ""),
      help ? "#vHelpX" : ""
    );
  }
  const helpHTML = v =>
    `<div class="gahelp" id="vHelpBox"><div class="gahb"><b>One van, three bands</b>` +
    `<p>Tonight's van holds 12 of your pedals. Give each band up to three. A pedal plays for one band only, so a wah for one is a wah less for the others.</p>` +
    `<p><b>Tone</b> is the number you see on a band's slot when you pick a pedal. The <b>Crowd</b> multiplies it, with the same rules as Gig Night:</p><ul>` +
    GIG_RULES.filter(r => r.id !== "pick")
      .map(r => `<li><b>${esc(r.n)} ${r.v > 0 ? "+" : ""}${r.v}</b> ${esc(r.t)}</li>`)
      .join("") +
    `</ul><p class="small muted">${esc(v.n)}: ${esc(v.rule)}</p><button class="btn" id="vHelpX">Got it</button></div></div>`;

  function place(i, k) {
    const from = row(pick),
      slots = slotsOf(i),
      there = slots[k];
    if (from >= 0) {
      const a = slotsOf(from),
        j = a.indexOf(pick);
      a[j] = there;
      if (from === i) {
        a[k] = pick;
        st.l[i] = a;
      } else {
        slots[k] = pick;
        st.l[from] = a;
        st.l[i] = slots;
      }
    } else {
      slots[k] = pick;
      st.l[i] = slots;
    }
    pick = "";
    SFX.jack(false);
    buzz(8);
    keep();
    render();
  }
  function play() {
    const { g, v, best, lines } = night(),
      l = st.l.map(a => a.filter(Boolean));
    st.l = l;
    pick = "";
    mode = "play";
    render();
    const rs = l.map((ids, i) => (ids.length ? scoreChain(ids, g[i], v, false) : { steps: [], score: 0 }));
    const beat = RM.matches ? 180 : 430,
      tops = lines[2] * 1.15;
    let t = 350,
      sum = 0;
    rs.forEach((r, i) => {
      const el = A.querySelectorAll(".vrow")[i];
      r.steps.forEach((s, k) => {
        later(() => {
          A.querySelectorAll(".vrow").forEach(x => x.classList.toggle("now", x === el));
          const c = el.querySelectorAll(".gslot")[k];
          A.querySelectorAll(".gslot").forEach(x => x.classList.remove("now"));
          c.classList.add("on", "now");
          SFX.play("clank", { gain: 0.52, rate: 1 + 0.07 * k + 0.05 * i });
          buzz(8);
          const up = s.crowd.reduce((n, x) => n + x.v, 0);
          c.querySelector(".gpop").innerHTML =
            `<b class="pt">+${s.tone}</b>` + (up ? `<b class="${up < 0 ? "gpc neg" : "gpc"}">${up > 0 ? "+" : ""}${up}×</b>` : "");
          if (up) later(() => (up < 0 ? SFX.boo() : SFX.cheer(k)), beat * 0.35);
          if (s.crowd.length)
            $("#vTip").innerHTML = s.crowd
              .map(x => GIG_RULES.find(q => q.id === x.rule).n + " " + (x.v > 0 ? "+" : "") + x.v)
              .join(" · ");
          const now = Math.round(s.toneSoFar * s.crowdSoFar);
          $("#vs" + i).textContent = now;
          const all = rs.slice(0, i).reduce((n, x) => n + x.score, 0) + now;
          $("#vFill").style.width = Math.min(100, (all / tops) * 100) + "%";
          A.querySelectorAll(".gmark").forEach((m, j) => m.classList.toggle("hit", all >= lines[j]));
        }, t);
        t += beat;
      });
      t += r.steps.length ? 260 : 0;
      sum += r.score;
    });
    // what held the night back most: a wanted kind that never reached its band, or a rule that cost Crowd
    let why = "";
    g.forEach((b, i) => {
      const on = l[i].map(id => gigKind(byId[id])),
        gone = b.w.find(k => !on.includes(k));
      if (!why && gone) why = `${b.band} never got a ${GIG_KN[gone].toLowerCase()}.`;
    });
    if (!why) {
      const gap = g.map((b, i) => score(best.l[i], b, v) - rs[i].score),
        i = gap.indexOf(Math.max(...gap));
      why = `There's most left to win at ${g[i].band}.`;
    }
    later(() => {
      const stars = lines.filter(x => sum >= x).length;
      st.top = Math.max(st.top, sum);
      st.last = rs.map(r => r.score);
      done = { t: sum, s: st.last, why };
      mode = "res";
      keep();
      render();
      if (stars) SFX.stars(stars);
      if (stars === 3 && !RM.matches) burst(sum >= best.t ? "var(--gold)" : "var(--t4)");
    }, t + 200);
  }
  A.addEventListener("click", e => {
    const t = e.target,
      hit = s => t.closest(s);
    if (hit("#vHelp")) {
      help = true;
      SFX.ui("open");
      return render();
    }
    if (help) {
      if (hit("#vHelpX") || !hit(".gahb")) {
        help = false;
        SFX.ui("close");
        render();
      }
      return;
    }
    if (mode === "play") return;
    if (hit("#vPlay")) {
      SFX.ui("press");
      return play();
    }
    if (hit("#vClear")) {
      st.l = [[], [], []];
      pick = "";
      SFX.jack(true);
      keep();
      return render();
    }
    if (hit("#vBack")) {
      mode = "";
      SFX.ui("press");
      return render();
    }
    if (hit("#vBest")) {
      mode = "best";
      SFX.ui("open");
      return render();
    }
    if (hit("#vNext")) {
      Object.assign(st, { n: st.n + 1, l: [[], [], []], top: 0, last: null });
      N = null;
      mode = pick = "";
      SFX.ui("press");
      keep();
      return render();
    }
    if (mode) return;
    const v = hit(".vt");
    if (v) {
      pick = pick === v.dataset.id ? "" : v.dataset.id;
      SFX.ui("press");
      return render();
    }
    const r = hit(".vrow");
    if (r) {
      const i = +r.dataset.row,
        sl = hit(".gslot"),
        here = slotsOf(i);
      if (!pick) {
        if (sl && here[+sl.dataset.slot]) {
          pick = here[+sl.dataset.slot];
          SFX.ui("press");
          render();
        }
        return;
      }
      if (sl && here[+sl.dataset.slot] === pick) {
        here[+sl.dataset.slot] = "";
        st.l[i] = here;
        pick = "";
        SFX.jack(true);
        keep();
        return render();
      }
      // a tap on the band itself fills its first empty slot
      const k = sl ? +sl.dataset.slot : here.indexOf("");
      if (k >= 0) place(i, k);
    }
  });
  window.renderGigs = render;
  window.gigSummary = () => null;
  addEventListener("hashchange", () => {
    if (location.hash === "#gigs") return;
    T.forEach(clearTimeout);
    T = [];
    mode = pick = "";
    render();
  });
  if (location.hash === "#gigs") render();
}
