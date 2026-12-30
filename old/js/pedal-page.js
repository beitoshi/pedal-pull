/* Pedal Pull: a pedal's own page.
   What extra copies unlock, the story sheet, what the pedal does in the games, and prices
   (switched off by SHOW_PRICES until there's an allowed source for them). */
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
  seasonOf,
  stats,
  TIERS,
  toast,
  today,
  UNLOCKS,
  ymd
} from "./core.js";
import { SFX } from "./sound.js";
import { card, setNo } from "./pedal-art.js";
import { burst, celebrateSoon, checkFamilies, famFoil, famQueue, growEntry, RM, TIMING } from "./box.js";
import { SHOW_MAX, shown } from "./collection.js";
import { bump, inCountry } from "./challenges.js";
import { renderView } from "./shell.js";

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
function trail(p) {
  const chain = [];
  let x = p;
  const seen = {};
  while (x && !seen[x.id]) {
    seen[x.id] = 1;
    chain.unshift(x);
    x = x.p ? byId[x.p] : null;
  }
  return chain;
}
function unlockSections(p) {
  const n = S.owned[p.id]?.n || 0,
    note = NOTES[p.id];
  const next = UNLOCKS.find(u => u.n > n);
  const dots = [1, 2, 3, 4, 5]
    .map(i => `<i class="${i <= n ? "on" : ""}${UNLOCKS.some(u => u.n === i) || i === 1 ? " mark" : ""}"></i>`)
    .join("");
  let h =
    `<div class="copies"><div class="crow"><h3 style="margin:0">Copies</h3><span class="cdots" aria-hidden="true">${dots}` +
    `</span><span class="small muted">${Math.min(n, 5)} of 5</span></div>` +
    `<p class="small muted" style="margin:6px 0 0">` +
    (next
      ? `Pull a ${ordinal(next.n)} copy to unlock ${esc(unlockName(p, next).toLowerCase())}.`
      : "Every unlock for this pedal is open.") +
    `</p></div>`;
  const lock = u =>
    `<div class="ulock"><b>${esc(unlockName(p, u))}</b><span class="small muted">Opens at copy ${u.n}</span></div>`;
  const [uf, ut, uw] = UNLOCKS;
  if (n >= uf.n) {
    if (note?.sound) h += `<div><h3>How it sounds</h3><p style="margin:0">${esc(note.sound)}</p></div>`;
    h += `<div><h3>Collector's file</h3><ul>${dupFile(p)
      .map(x => `<li>${esc(x)}</li>`)
      .join("")}</ul></div>`;
  }
  if (n >= ut.n) {
    if (note?.heard) h += `<div><h3>Where you've heard it</h3><p style="margin:0">${esc(note.heard)}</p></div>`;
    const c = trail(p);
    h +=
      `<div><h3>Lineage trail</h3><p class="small muted" style="margin:0 0 8px">Generation ${c.length}` +
      ` of the ${esc(famById[p.f].n)} tree.</p><ol class="trail">` +
      c
        .map(
          (x, i) =>
            `<li>` +
            (x.id === p.id ? `<b>${esc(x.n)}</b>` : `<button data-go="${x.id}">${esc(x.n)}</button>`) +
            (i && x.r ? `<span class="small muted">${esc(x.r)}</span>` : "") +
            `</li>`
        )
        .join("") +
      `</ol></div>`;
    if (note?.src?.length)
      h +=
        `<div><h3>Sources for these notes</h3><ul>` +
        note.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("") +
        `</ul></div>`;
  } else if (n >= uf.n && note?.src?.length && note.sound) {
    h +=
      `<div><h3>Sources for this note</h3><ul>` +
      note.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("") +
      `</ul></div>`;
  }
  if (n >= uw.n)
    h +=
      `<div class="ulock open"><b>Road-worn art</b><button class="btn ghost small" id="wornBtn">` +
      (S.clean?.[p.id] ? "Show road-worn art" : "Show clean art") +
      `</button></div>`;
  const locked = UNLOCKS.filter(u => n < u.n);
  if (locked.length) h += `<div class="ulocks">${locked.map(lock).join("")}</div>`;
  return h;
}

/* ---------- pedal entry ---------- */
export const dlg = $("#entry");
/* Closing: the reverse of growEntry. When the card the page grew from is still on screen, the page shrinks back onto
   it and fades as it lands; otherwise closeAnimated plays the usual short fade (css/3-shell.css). The page behind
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
  const src = entrySrc,
    c = dlg.querySelector(".ehead .card");
  if (!src || !src.isConnected || !c || !dlg.animate) return 0;
  const a = src.getBoundingClientRect(),
    b = c.getBoundingClientRect(),
    d = dlg.getBoundingClientRect();
  // the source card must be in view, and so must the page's own card (not scrolled away), or it just fades
  if (!onScreen(a) || !b.width || !d.width || b.bottom <= d.top + 40 || b.top >= d.bottom) return 0;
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
/* sheet bar: a hairline once the story scrolls, and the pedal's name once the big title is under the bar */
function entryBar() {
  const en = dlg.querySelector(".entry");
  if (!en) return;
  const bar = en.querySelector(".ebar"),
    h2 = en.querySelector(".ehead h2");
  en.classList.toggle("scrolled", dlg.scrollTop > 4);
  en.classList.toggle(
    "titled",
    !!(h2 && bar && h2.getBoundingClientRect().bottom < bar.getBoundingClientRect().bottom)
  );
}
/* Where a page opens, and how it stays there. Read the story comes from the card itself, big on the screen, so its page
   opens at the text, right under the bar, with the card just above it. Every other page opens at the top.
   iPhone Safari scrolls a page of its own accord a moment after it opens, to show what has the focus. It measures that
   while the page is still growing into place (.entry.in), lands about 100 px down, and the bar cut the card in half
   (seen on a real iPhone, 2026-12-27). So until the page has settled, or a finger, wheel or key moves it, any other
   scroll is put back. */
const SETTLE_MS = 900, // the page grows in for --dur-4 (.6 s, css/1-tokens.css), and a busy phone starts late
  TEXT_GAP = 14; // between the bar and the family's line
const start = { at: 0, until: 0 };
function textTop() {
  const [pic, text] = dlg.querySelector(".ehead").children;
  if (text.offsetTop <= pic.offsetTop) return 0; // a wide screen: the text is beside the card
  // offsets, not places on the screen: they don't change while the page grows in
  let y = 0;
  for (let el = text; el && el !== dlg; el = el.offsetParent) y += el.offsetTop;
  y = Math.round(y - dlg.querySelector(".ebar").offsetHeight - TEXT_GAP);
  return y <= dlg.scrollHeight - dlg.clientHeight ? y : 0; // a page too short to get there shows the whole card
}
function toStart() {
  if (performance.now() < start.until && Math.abs(dlg.scrollTop - start.at) > 1) dlg.scrollTop = start.at;
}
for (const type of ["touchstart", "pointerdown", "wheel", "keydown"])
  dlg.addEventListener(type, () => (start.until = 0), { passive: true });
dlg.addEventListener(
  "scroll",
  () => {
    toStart();
    entryBar();
  },
  { passive: true }
);
let entryId = null,
  sampleOn = false,
  chartObs = null;
/* In play: what the pedal does in the games, so the encyclopedia, Battle, Gig Night and the Board read as one */
const BYPASS_WORDS = {
  buffered: "Buffered",
  true: "True bypass",
  selectable: "Buffered or true, your choice",
  hardwire: "Hardwire bypass"
};
function inPlay(p) {
  const g = window.ppPlay && window.ppPlay(p); // js/games.js, a moment after the app opens
  if (!g) return "";
  const bp = window.ppBypass ? window.ppBypass(p) : "";
  return (
    `<div class="inplay"><p class="eyebrow">In play</p><div class="facts">` +
    `<div><small>Battle</small>${g.row} row, power ${g.power}</div>` +
    `<div><small>Ability</small><span><b>${esc(g.ability.n)}</b>: ${esc(g.ability.t)}</span></div>` +
    `<div><small>Gig Night</small>Counts as ${g.gig}</div>` +
    `<div><small>Bypass</small>${bp ? esc(BYPASS_WORDS[bp] || bp) : "Not confirmed yet"}</div></div></div>`
  );
}
export function openEntry(id, fromEl, atText) {
  const p = byId[id];
  if (!p) return;
  markSeen(id);
  dlg.classList.remove("leaving");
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
  const parent = p.p ? byId[p.p] : null,
    ch = (kids[id] || []).map(k => byId[k]);
  const lin =
    `<div><h3>Lineage</h3>` +
    (parent
      ? `<p style="margin:0 0 8px">Comes from:</p><div class="lineage"><button data-go="${parent.id}` +
        `">${esc(parent.n)}</button></div><p class="small muted" style="margin:6px 0 0">${esc(p.r[0].toUpperCase() + p.r.slice(1))}</p>`
      : `<p style="margin:0 0 8px">The root of the ${esc(f.n)} tree.</p>`) +
    (ch.length
      ? `<p style="margin:12px 0 8px">Leads to:</p><div class="lineage">` +
        ch.map(c => `<button data-go="${c.id}">${esc(c.n)}</button>`).join("") +
        `</div>`
      : "") +
    `</div>`;
  const src = p.s.length
    ? `<div><h3>Sources</h3><ul>` +
      p.s
        .map(
          s => `<li><a href="${P.sources[s][1]}" target="_blank" rel="noopener">${esc(P.sources[s][0])}` + `</a></li>`
        )
        .join("") +
      `</ul></div>`
    : `<div><h3>Sources</h3><p style="margin:0" class="muted">Not yet checked against a source.</p></div>`;
  // how the drawing was made is a note, not an open question
  const open = p.fl.filter(x => !/^The drawing follows/.test(x)),
    drawn = p.fl.find(x => /^The drawing follows/.test(x));
  const fl = open.length
    ? `<div class="flag"><b>Not confirmed yet:</b><ul style="margin:6px 0 0">${open.map(x => `<li>${esc(x)}</li>`).join("")}` +
      `</ul></div>`
    : "";
  const head =
    `<div class="ehead"><div>${card(p, { foil: S.owned[id]?.foil })}</div><div><p class="folio"><span>${esc(f.n)}` +
    ` family</span><span>No. ${setNo(p)}</span></p><h2>${esc(p.n)}</h2>` +
    `<p style="margin:0">` +
    (own ? esc(p.lore) : "Pull this pedal from a box, or make it from parts, to unlock its story.") +
    `</p>` +
    `<div class="facts"><div><small>Maker</small>${esc(p.m)}</div><div><small>Years</small>${esc(p.yr)}` +
    `</div><div><small>Country</small>${esc(p.c || "Not confirmed")}</div>` +
    `<div><small>Tier, ${esc(seasonOf(p))}</small><span style="color:var(--t${p.t});font-weight:800">${TIERS[p.t]}` +
    `</span></div>` +
    (SHOW_PRICES ? `<div><small>Logged value</small><span id="pHead">${esc(priceLine(id))}</span></div>` : "") +
    (own ? `<div><small>Copies</small>${S.owned[id].n}${S.owned[id].foil ? ", one foil" : ""}</div>` : "") +
    `</div>` +
    inPlay(p) +
    (own
      ? `<div class="row" style="margin-top:14px"><button class="btn ghost small" id="showBtn">` +
        (shown().includes(id) ? "Remove from showcase" : "Add to showcase") +
        `</button>` +
        (S.owned[id].foil
          ? ""
          : `<button class="btn ghost small" id="foilBtn" ${S.parts >= FOIL_MAKE[p.t] ? "" : "disabled"}` +
            `>Make it foil for ${FOIL_MAKE[p.t].toLocaleString()} parts</button>`) +
        `</div>` +
        (S.owned[id].foil
          ? ""
          : `<p class="small muted" style="margin:8px 0 0">You have ${S.parts.toLocaleString()} parts. ${esc(f.n)}` +
            ` foil set: ${famFoil(f.id).got} of ${famFoil(f.id).all}.</p>`)
      : "") +
    `</div></div>`;
  let body;
  if (own) {
    body =
      `<div><h3>History</h3><p style="margin:0">${esc(p.h)}</p></div>` +
      (p.v?.length
        ? `<div><h3>Versions</h3><ul>${[]
            .concat(p.v)
            .map(v => `<li>${esc(v)}</li>`)
            .join("")}</ul></div>`
        : "") +
      (p.u ? `<div><h3>Who made it famous</h3><p style="margin:0">${esc(p.u)}</p></div>` : "") +
      (p.tip
        ? `<div><h3>When buying</h3><p style="margin:0">${esc(p.tip)}</p>` +
          `<p class="small muted" style="margin:4px 0 0">General collector advice, not checked against a source.</p></div>`
        : "") +
      lin +
      unlockSections(p) +
      fl +
      priceSection() +
      src +
      (drawn ? `<p class="small muted" style="margin:0">${esc(drawn)}</p>` : "");
  } else {
    const cost = CRAFT_COST[p.t];
    body =
      `<div class="locked"><h3>Locked</h3><p style="margin:0 0 12px">You have ${S.parts}` +
      ` parts. Making this ${TIERS[p.t].toLowerCase()} card costs ${cost}.</p>` +
      `<div class="row"><button class="btn" id="craft" ${S.parts >= cost ? "" : "disabled"}>Make it for ${cost}` +
      ` parts</button>` +
      `<button class="btn ghost" id="wishBtn">` +
      (S.wish === id ? "Unpin from wishlist" : "Pin to wishlist") +
      `</button></div>` +
      `<p class="small muted" style="margin:10px 0 0">` +
      (S.wish === id
        ? "This is your wishlist pedal. The Boxes screen shows your parts against its cost."
        : "Pin it to watch your parts add up toward it on the Boxes screen.") +
      `</p></div>` +
      lin +
      priceSection();
  }
  const opening = !dlg.open;
  const grow = opening && fromEl && fromEl.isConnected && !RM.matches && !!dlg.animate;
  dlg.innerHTML =
    `<div class="entry" style="--fc:${esc(f.c)}"><div class="ebar"><span class="ebt" aria-hidden="true">${esc(p.n)}` +
    `</span><button class="ex" id="closeEntry" aria-label="Close">` +
    `<svg viewBox="0 0 16 16" aria-hidden="true">` +
    `<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>` +
    `</svg></button></div>${head}<div class="ebody">${body}</div></div>`;
  if (opening && !RM.matches && !grow) dlg.querySelector(".entry").classList.add("in");
  if (!dlg.open) {
    try {
      dlg.showModal();
    } catch (e) {
      dlg.setAttribute("open", "");
    }
  }
  start.at = atText ? textTop() : 0;
  start.until = performance.now() + SETTLE_MS;
  dlg.scrollTop = start.at;
  entryBar();
  // the page closes back into the card it grew from; a page opened another way, or moved to another pedal, fades
  if (opening) entrySrc = grow ? fromEl : null;
  else if (prevId !== id) entrySrc = null;
  if (grow) growEntry(fromEl);
  // the focus goes where the reading starts
  const at = dlg.querySelector(start.at ? ".ehead h2" : ".entry");
  at.tabIndex = -1;
  try {
    at.focus({ preventScroll: true });
  } catch (e) {}
  requestAnimationFrame(() => {
    toStart();
    entryBar();
  });
  refreshPrices();
}
function priceSection() {
  if (!SHOW_PRICES) {
    const p = byId[entryId];
    return (
      `<div class="price"><h3>On the market</h3><p style="margin:0 0 10px">See what this pedal sells for on Reverb today.</p>` +
      `<a class="btn ghost small" href="${esc(reverbUrl(p))}" target="_blank" rel="noopener">Search Reverb for the ${esc(p.n)}` +
      `</a></div>`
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
  if (e.target.closest("#showBtn")) {
    const list = shown(),
      id = entryId,
      on = list.includes(id);
    if (!on && list.length >= SHOW_MAX) {
      SFX.ui("no");
      toast(`Your showcase holds ${SHOW_MAX} pedals. Remove one first.`);
      return;
    }
    S.show = on ? list.filter(x => x !== id) : [...list, id];
    save();
    SFX.ui(on ? "off" : "on");
    e.target.closest("#showBtn").textContent = on ? "Add to showcase" : "Remove from showcase";
    toast(on ? "Taken off your showcase." : "Added to your showcase.");
    return;
  }
  if (e.target.closest("#wishBtn")) {
    const id = entryId,
      on = S.wish === id;
    S.wish = on ? "" : id;
    save();
    SFX.ui(on ? "off" : "on");
    toast(on ? "Taken off your wishlist." : "Pinned to your wishlist.");
    openEntry(id);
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
    SFX.tier(Math.max(2, p.t));
    burst("#b3ecff");
    toast(`Your ${p.n} is foil now.`);
    openEntry(p.id);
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
    if (p.t) SFX.tier(p.t);
    else SFX.ui("on"); // a common has no reveal sound of its own
    if (p.t >= 3) burst(`var(--t${p.t})`);
    openEntry(p.id);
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
