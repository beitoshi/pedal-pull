/* Pedal Pull: a pedal's own page: how it opens and closes, what its buttons do, what extra copies unlock, and prices
   (switched off by SHOW_PRICES until there's an allowed source for them). js/shop-page.js draws it. */
import {
  $,
  byId,
  closeAnimated,
  CONDITIONS,
  CRAFT_COST,
  CURRENCIES,
  DUP_PARTS,
  esc,
  famById,
  FOIL_DUP_X,
  FOIL_MAKE,
  kids,
  markSeen,
  ordinal,
  P,
  parseYmd,
  S,
  SALES_KEY,
  save,
  stats,
  toast,
  today,
  ymd
} from "./core.js";
import { SFX } from "./sound.js";
import { celebrateSoon, checkFamilies, famFoil, famQueue, growEntry, RM, TIMING } from "./box.js";
import { shown, showWords, toggleShow } from "./collection.js";
import { bump, inCountry } from "./challenges.js";
import { renderView } from "./shell.js";
import { closeCase, endMake, making, paperOf, showAgain, showFoil, showMake, skipMake } from "./make.js";
import { isWorn } from "./pedal-art.js";
import { openAt, pageHTML, runKnob, turnTo } from "./shop-page.js";
import { closeWorkbench, handleCircuitShelfClick, wireCircuit } from "./circuit-view.js";

let SALES = [];
try {
  const j = JSON.parse(localStorage.getItem(SALES_KEY) || "[]");
  if (Array.isArray(j)) SALES = j;
} catch (e) {}

/* ---------- prices ----------
   Price history is switched off for now (beitoshi, 14 Dec 2026) until there is an automated source
   that sits within the source's terms. The sale log, chart and storage code stay below, so turning
   SHOW_PRICES back on brings it all back. Each pedal page links to Reverb instead. */
const SHOW_PRICES = false;
function reverbQuery(p) {
  if (p.rq) return p.rq;
  let q = p.n.replace(/\(([^)]*)\)/g, (m, x) => (/\d/.test(x) ? " " + x : " ")).replace(/[“”"]/g, "");
  const mk = (p.m || "").split(/,| \(| with /)[0].trim();
  const first = mk.split(" ")[0];
  if (first && !q.toLowerCase().includes(first.toLowerCase())) q = mk + " " + q;
  return q.replace(/\s+/g, " ").trim();
}
const reverbUrl = p => "https://reverb.com/marketplace?query=" + encodeURIComponent(reverbQuery(p));
const money = (v, cur) => {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v);
  } catch (e) {
    return cur + " " + Math.round(v);
  }
};
const median = a => {
  const s = [...a].sort((x, y) => x - y),
    m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const salesFor = id => SALES.filter(s => s.pid === id && typeof s.amt === "number");
function mainCur(list) {
  const n = {};
  list.forEach(s => (n[s.cur] = (n[s.cur] || 0) + 1));
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
}
function priceLine(id) {
  const all = salesFor(id);
  if (!all.length) return "No sales logged yet";
  const cur = mainCur(all),
    l = all.filter(s => s.cur === cur);
  return `${money(median(l.map(s => s.amt)), cur)} median of ${l.length} sale${l.length > 1 ? "s" : ""}`;
}

/* ---------- copies unlock more of a pedal ----------
   Copy 2 opens the collector's file (and, on epic and legendary pedals, how it sounds), copy 3 the lineage trail
   (and where you've heard it), copy 5 road-worn card art. The file and trail are worked out from data.js only. */
const NOTES = P.notes || {};
export const yearSure = p => p.y && !p.fl.some(x => /year|date|when|decade|exact/i.test(x));
export function unlockName(p, u) {
  if (u.k === "file") return NOTES[p.id]?.sound ? "How it sounds" : u.t;
  if (u.k === "trail") return NOTES[p.id]?.heard ? "Where you've heard it" : u.t;
  return u.t;
}
function dupFile(p) {
  const f = famById[p.f],
    fam = P.pedals.filter(x => x.f === p.f),
    out = [];
  if (yearSure(p)) {
    const dated = fam.filter(yearSure).sort((a, b) => a.y - b.y),
      k = dated.filter(x => x.y < p.y).length;
    out.push(
      k === 0
        ? `The oldest dated pedal in the ${f.n} family, from ${p.y}.`
        : `${ordinal(k + 1)} oldest of the ${dated.length} dated pedals in the ${f.n} family.`
    );
    const par = p.p && byId[p.p];
    if (par && yearSure(par) && p.y > par.y)
      out.push(`Came ${p.y - par.y} year${p.y - par.y === 1 ? "" : "s"} after its parent, the ${par.n}.`);
    const dec = Math.floor(p.y / 10) * 10,
      same = P.pedals.filter(x => x.id !== p.id && yearSure(x) && Math.floor(x.y / 10) * 10 === dec).length;
    out.push(
      same
        ? `${same} other pedal${same === 1 ? "" : "s"} in the set ${same === 1 ? "comes" : "come"}` +
            ` from the ${dec}s.`
        : `The only pedal in the set from the ${dec}s.`
    );
  }
  const ch = kids[p.id] || [];
  out.push(
    ch.length
      ? `Leads to ${ch.length} pedal${ch.length === 1 ? "" : "s"} in this set.`
      : "No pedal in this set comes after it in the tree."
  );
  if (p.c && !/,| and |\(/.test(p.c) && !p.fl.some(x => /countr/i.test(x))) {
    const n = P.pedals.filter(x => x.c === p.c).length;
    out.push(
      n > 1
        ? `One of ${n} pedals in the set made in ${inCountry(p.c)}.`
        : `The only pedal in the set made in ${inCountry(p.c)}.`
    );
  }
  out.push(
    `Worth ${DUP_PARTS[p.t]} parts for each extra copy (${DUP_PARTS[p.t] * FOIL_DUP_X} if it's foil), and ${CRAFT_COST[p.t]}` +
      ` parts to make.`
  );
  return out;
}
/* ---------- pedal entry ---------- */
export const dlg = $("#entry");
/* Closing: the reverse of growEntry. When the card the page grew from is still on screen, the page shrinks until its
   pedal lies on the card's own and fades as it lands; otherwise closeAnimated plays the usual short fade (css/3-shell.css). The page behind
   never moves. */
let entrySrc = null,
  shrinkAnim = null;
function unshrink() {
  if (shrinkAnim) {
    try {
      shrinkAnim.cancel();
    } catch (e) {}
    shrinkAnim = null;
  }
  dlg.classList.remove("shrink");
}
const onScreen = r => r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
dlg.playExit = () => {
  closeWorkbench(true);
  closeCase(dlg, true);
  endMake();
  const src = entrySrc,
    c = dlg.querySelector(".ppped .lip");
  if (!src || !src.isConnected || !c || !dlg.animate) return 0;
  const a = drawingOn(src).getBoundingClientRect(),
    b = c.getBoundingClientRect(),
    d = dlg.getBoundingClientRect();
  // the source card must be in view, or it just fades
  if (!onScreen(a) || !b.width || !d.width) return 0;
  const s = a.width / b.width,
    tx = a.left - d.left - s * (b.left - d.left),
    ty = a.top - d.top - s * (b.top - d.top);
  dlg.classList.add("shrink");
  shrinkAnim = dlg.animate(
    [
      { transformOrigin: "0 0", transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.6 },
      {
        transformOrigin: "0 0",
        transform: `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`,
        opacity: 0
      }
    ],
    { duration: TIMING.entryClose, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
  );
  return TIMING.entryClose;
};
/* The page fits the screen and only what lies on the counter scrolls (.ppread), so the page itself must never move. For
   a moment after it opens, iPhone Safari scrolls it of its own accord to show what has the focus (seen on a real iPhone,
   2026-12-27), so any scroll of the page is put back. */
dlg.addEventListener("scroll", () => dlg.scrollTop && (dlg.scrollTop = 0), { passive: true });
runKnob(dlg);
wireCircuit(dlg);
let entryId = null,
  sampleOn = false,
  chartObs = null;
// the case of the pedal a card shows (js/pedal-art.js), or the thing itself where there is none, as on a card you don't own
export const drawingOn = el => el.querySelector(".lip") || el;
// atText: from Read the story, so a screen reader starts at the story too
export function openEntry(id, fromEl, atText) {
  const p = byId[id];
  if (!p) return;
  markSeen(id);
  dlg.classList.remove("leaving");
  closeWorkbench(true);
  closeCase(dlg, true);
  endMake(true);
  unshrink();
  const prevId = entryId;
  entryId = id;
  sampleOn = false;
  const own = !!S.owned[id],
    f = famById[p.f];
  if (own && !S.read[id]) {
    S.read[id] = 1;
    save();
  }
  if (own) {
    bump("read", 1, id);
    save();
  }
  const opening = !dlg.open;
  const grow = opening && fromEl && fromEl.isConnected && !RM.matches && !!dlg.animate;
  const foils = famFoil(p.f);
  dlg.innerHTML = pageHTML(p, {
    file: dupFile(p),
    market: priceSection(),
    show: showWords(id),
    shown: shown().includes(id),
    foilSet: `${esc(f.n)} foil set: ${foils.got} of ${foils.all}.`,
    unlockName
  });
  if (opening && !RM.matches && !grow) dlg.querySelector(".entry").classList.add("in");
  if (!dlg.open) {
    try {
      dlg.showModal();
    } catch (e) {
      dlg.setAttribute("open", "");
    }
  }
  dlg.scrollTop = 0;
  // a button on the page draws it again and stays where it was; another pedal, or a new visit, starts at the story
  turnTo(dlg, !opening && prevId === id ? openAt() : "story");
  // the page closes back into the card it grew from; a page opened another way, or moved to another pedal, fades
  if (opening) entrySrc = grow ? fromEl : null;
  else if (prevId !== id) entrySrc = null;
  if (grow) growEntry(fromEl);
  // the focus goes where the reading starts
  const at = dlg.querySelector(atText ? "#ppp-story" : ".entry");
  at.tabIndex = atText ? 0 : -1;
  try {
    at.focus({ preventScroll: true });
  } catch (e) {}
  refreshPrices();
}
function priceSection() {
  if (!SHOW_PRICES) {
    const p = byId[entryId];
    return (
      `<a class="ppmarket" href="${esc(reverbUrl(p))}" target="_blank" rel="noopener" ` +
      `aria-label="Search Reverb for the ${esc(p.n)}">Search Reverb</a>`
    );
  }
  const form = `<form class="saleform" id="saleForm">
        <label>Sale date<input type="date" id="sDate" required value="${today()}"></label>
        <label>Price<input type="number" id="sAmt" min="0" step="any" inputmode="decimal" required></label>
        <label>Currency<select id="sCur">${CURRENCIES.map(c => `<option${c === (S.lastCur || "USD") ? " selected" : ""}>${c}</option>`).join("")}</select></label>
        <label>Condition<select id="sCond">${CONDITIONS.map(c => `<option>${c}</option>`).join("")}</select></label>
        <label style="grid-column:1/-1">Note, such as where it sold<input type="text" id="sNote" maxlength="120"></label>
        <div><button class="btn" type="submit">Log this sale</button></div>
      </form><p class="small muted" id="saleMsg" style="margin:6px 0 0">Sales are kept in this browser.</p>`;
  return (
    `<div class="price"><h3>Price history</h3>` +
    `<p class="small muted" style="margin:0 0 8px">Built only from sales logged by hand. Values are estimates, not advice.</p>` +
    `<div id="pStats"></div>` +
    `<svg class="chart" id="pChart" role="img" aria-label="Price history chart"></svg>` +
    `<div id="pTable"></div>${form}</div>`
  );
}
function refreshPrices() {
  if (!SHOW_PRICES || !dlg.open || !entryId) return;
  const id = entryId,
    real = salesFor(id),
    head = $("#pHead");
  if (head) head.textContent = priceLine(id);
  const stats = $("#pStats");
  if (!stats) return;
  let list = real,
    cur = mainCur(real);
  if (!real.length && sampleOn) {
    list = sampleSales(id);
    cur = "USD";
  }
  const curs = [...new Set(list.map(s => s.cur))];
  const pick = stats.dataset.cur && curs.includes(stats.dataset.cur) ? stats.dataset.cur : cur;
  const l = list.filter(s => s.cur === pick).sort((a, b) => (a.d < b.d ? -1 : 1));
  if (!list.length) {
    stats.innerHTML =
      `<p style="margin:0">No sales logged for this pedal yet. ` +
      `Log one below and the chart starts here.</p><button class="btn ghost small" ` +
      `id="sampleBtn" style="margin-top:8px">Preview the chart with sample sales</button>`;
    $("#pChart").style.display = "none";
    $("#pTable").innerHTML = "";
    return;
  }
  const amts = l.map(s => s.amt);
  stats.innerHTML =
    (sampleOn && !real.length
      ? `<p class="sample" style="margin:0 0 6px">Sample data, not real sales. ` +
        `<button class="btn ghost small" id="sampleBtn">Hide sample</button></p>`
      : "") +
    `<div class="facts" style="margin:0"><div><small>Median</small><b>${money(median(amts), pick)}` +
    `</b></div><div><small>Range</small>${money(Math.min(...amts), pick)} to ${money(Math.max(...amts), pick)}` +
    `</div><div><small>Sales</small>${l.length}</div>` +
    (curs.length > 1
      ? `<div><small>Currency</small><select id="pCur" ` +
        `style="min-height:44px;border-radius:8px;background:var(--surf);border:1px solid var(--edge)">` +
        curs.map(c => `<option${c === pick ? " selected" : ""}>${c}</option>`).join("") +
        `</select></div>`
      : "") +
    `</div>`;
  stats.dataset.cur = pick;
  const svg = $("#pChart");
  svg.style.display = "block";
  const draw = () => drawChart(svg, l, pick);
  if (chartObs) chartObs.disconnect();
  chartObs = new ResizeObserver(draw);
  chartObs.observe(svg);
  const canDel = !(sampleOn && !real.length);
  $("#pTable").innerHTML =
    `<div class="scroll"><table class="sales stack"><thead><tr><th>Date</th>` +
    `<th>Price</th><th>Condition</th><th>Note</th>${canDel ? "<th></th>" : ""}</tr>` +
    `</thead><tbody>` +
    l
      .slice()
      .reverse()
      .map(
        s =>
          `<tr><td>${esc(s.d)}</td><td>${esc(money(s.amt, s.cur))}</td><td>${esc(s.cond)}</td><td>${esc(s.note)}` +
          `</td>` +
          (canDel ? `<td><button class="btn ghost small" data-del="${esc(s.id)}">Delete</button></td>` : "") +
          `</tr>`
      )
      .join("") +
    `</tbody></table></div>`;
}
function sampleSales(id) {
  let seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const base = [40, 80, 250, 700, 2500][byId[id].t];
  return Array.from({ length: 9 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (16 - i * 2));
    return {
      id: "sample" + i,
      pid: id,
      d: ymd(d),
      amt: Math.round(base * (0.8 + i * 0.05 + rnd() * 0.3)),
      cur: "USD",
      cond: CONDITIONS[Math.floor(rnd() * 4)],
      note: "Sample"
    };
  });
}
function drawChart(svg, l, cur) {
  const w = svg.clientWidth || 600,
    h = 190,
    L = 70,
    R = 14,
    T = 14,
    B = 28;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const ts = l.map(s => parseYmd(s.d).getTime()),
    a = l.map(s => s.amt);
  let t0 = Math.min(...ts),
    t1 = Math.max(...ts);
  if (t0 === t1) {
    t0 -= 864e5 * 15;
    t1 += 864e5 * 15;
  }
  let lo = Math.min(...a),
    hi = Math.max(...a);
  if (lo === hi) {
    lo *= 0.9;
    hi *= 1.1;
    if (!hi) hi = 1;
  }
  const X = t => L + ((t - t0) / (t1 - t0)) * (w - L - R),
    Y = v => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const med = median(a),
    pts = l.map((s, i) => [X(ts[i]), Y(s.amt)]);
  svg.innerHTML =
    `<line x1="${L}" x2="${w - R}" y1="${Y(med)}" y2="${Y(med)}" stroke="var(--ink)" stroke-dasharray="5 5" opacity=".7"/>` +
    `<text x="${L - 8}" y="${Y(hi) + 4}" text-anchor="end">${esc(money(hi, cur))}</text><text x="${L - 8}` +
    `" y="${Y(lo) + 4}" text-anchor="end">${esc(money(lo, cur))}</text>` +
    `<text x="${L}" y="${h - 8}">${esc(l[0].d)}</text><text x="${w - R}" y="${h - 8}" text-anchor="end">${esc(l[l.length - 1].d)}` +
    `</text>` +
    (pts.length > 1
      ? `<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="${pts.map(p => p.join(",")).join(" ")}` +
        `"/>`
      : "") +
    pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--ink)"/>`).join("");
}
dlg.addEventListener("click", async e => {
  if (e.target === dlg || e.target.closest("#closeEntry")) {
    if (!dlg.classList.contains("leaving")) SFX.ui("close");
    closeAnimated(dlg);
    return;
  }
  if (e.target.closest("#showBtn")) {
    toggleShow(entryId);
    $("#showBtn").innerHTML = showWords(entryId);
    $("#showBtn").classList.toggle("on", shown().includes(entryId));
    return;
  }
  // the shelf: a tap while a pedal is being made/opened goes to the end of it; on Circuit, NEVER plays make/foil animations
  if (e.target.closest(".ppstage")) {
    const p = byId[entryId];
    if (making()) skipMake();
    else if (openAt() === "circuit") {
      if (p && S.owned[p.id]) handleCircuitShelfClick(dlg, p, e);
    } else if (p && S.owned[p.id] && e.target.closest(".ppped")) {
      showAgain(dlg, p, isWorn(p.id));
    }
    return;
  }
  const go = e.target.closest("[data-go]");
  if (go) {
    SFX.ui("press");
    openEntry(go.dataset.go);
    return;
  }
  if (e.target.closest("#sampleBtn")) {
    sampleOn = !sampleOn;
    refreshPrices();
    return;
  }
  if (e.target.closest("#wishBtn")) {
    const id = entryId,
      on = S.wish === id;
    S.wish = on ? "" : id;
    save();
    SFX.ui(on ? "off" : "on");
    openEntry(id);
    toast(on ? "Taken off your wishlist." : "Pinned to your wishlist.", { off: on });
    return;
  }
  if (e.target.closest("#wornBtn")) {
    const id = entryId;
    S.clean = S.clean || {};
    if (S.clean[id]) delete S.clean[id];
    else S.clean[id] = 1;
    save();
    SFX.ui(S.clean[id] ? "off" : "on"); // on = the road-worn look
    openEntry(id);
    return;
  }
  if (e.target.closest("#foilBtn")) {
    const p = byId[entryId],
      o = S.owned[p.id],
      cost = FOIL_MAKE[p.t];
    if (!o || o.foil || S.parts < cost) return;
    S.parts -= cost;
    o.foil = true;
    checkFamilies();
    save();
    stats();
    const was = paperOf(dlg);
    openEntry(p.id);
    showFoil(dlg, was, p, isWorn(p.id), () => toast(`Your ${p.n} is foil now.`, { win: "Foil", foil: true }));
    return;
  }
  if (e.target.closest("#craft")) {
    const p = byId[entryId],
      cost = CRAFT_COST[p.t];
    if (S.owned[p.id] || S.parts < cost) return;
    S.parts -= cost;
    S.owned[p.id] = { n: 1, foil: false, at: Date.now() };
    if (S.wish === p.id) S.wish = "";
    checkFamilies();
    save();
    stats();
    const was = paperOf(dlg);
    openEntry(p.id);
    showMake(dlg, was, p);
    return;
  }
  const del = e.target.closest("[data-del]");
  if (del) {
    if (del.dataset.armed !== "1") {
      del.dataset.armed = "1";
      del.textContent = "Tap again to delete";
      return;
    }
    const sid = del.dataset.del;
    SALES = SALES.filter(s => s.id !== sid);
    saveLocalSales();
    refreshPrices();
  }
});
dlg.addEventListener("change", e => {
  if (e.target.id === "pCur") {
    $("#pStats").dataset.cur = e.target.value;
    refreshPrices();
  }
});
dlg.addEventListener("submit", async e => {
  if (e.target.id !== "saleForm") return;
  e.preventDefault();
  const amt = parseFloat($("#sAmt").value),
    d = $("#sDate").value;
  if (!(amt > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    $("#saleMsg").textContent = "Add a date and a price above zero.";
    return;
  }
  const sale = {
    pid: entryId,
    d,
    amt,
    cur: $("#sCur").value,
    cond: $("#sCond").value,
    note: $("#sNote").value.trim().slice(0, 120),
    at: Date.now()
  };
  S.lastCur = sale.cur;
  save();
  const sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  SALES.push({ id: sid, ...sale });
  saveLocalSales();
  $("#saleMsg").textContent = "Sale logged in this browser.";
  refreshPrices();
  $("#sAmt").value = "";
  $("#sNote").value = "";
});
dlg.addEventListener("close", () => {
  closeWorkbench(true);
  closeCase(dlg, true);
  unshrink();
  entrySrc = null;
  if (famQueue.length) celebrateSoon(300);
  entryId = null;
  if (chartObs) {
    chartObs.disconnect();
    chartObs = null;
  }
  renderView();
});
function saveLocalSales() {
  try {
    localStorage.setItem(SALES_KEY, JSON.stringify(SALES));
  } catch (e) {}
}
