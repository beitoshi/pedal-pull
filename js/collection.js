/* Pedal Pull: the Collection tab.
   The card grid, the showcase shelf, the big card view, the share picture and the family trees. */
import {
  $,
  byId,
  esc,
  famBonus,
  famById,
  focusBack,
  FOIL_BONUS,
  kids,
  markSeen,
  navDot,
  P,
  S,
  save,
  seasonOf,
  secret,
  syncLock,
  TIERS,
  toast,
  shortName
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import {
  art,
  card,
  cardArt,
  edgeColour,
  era,
  famColour,
  mapleCut,
  plateYear,
  sayName,
  scene,
  setNo,
  WIDE,
  yearSay
} from "./pedal-art.js";
import { headHTML, keyHTML, PLATE_SIDE, plateArt } from "./family-plates.js";
import { allFoils, burst, current, famFoil, RM, TIMING } from "./box.js";
import { bump } from "./challenges.js";
import { openEntry } from "./pedal-page.js";
import { tiltFrame, tiltNow, tiltStart, tiltStop } from "./tilt.js";

/* ---------- collection ---------- */
$("#ff").innerHTML =
  `<option value="">All families</option>` +
  P.families.map(f => `<option value="${f.id}">${esc(f.n)}</option>`).join("");
$("#ft").innerHTML =
  `<option value="">All tiers</option>` + TIERS.map((t, i) => `<option value="${i}">${t}</option>`).join("");
export const famOrder = Object.fromEntries(P.families.map((f, i) => [f.id, i]));
// phones type curly quotes, and the names use straight ones
const plain = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
// the cards that turn in after a filter
const dealt = [];
// at: where the page is about to be scrolled to, when this draws the screen for a visit
export function renderCollection(cascade, at) {
  const q = plain($("#fq").value.trim()),
    f = $("#ff").value,
    t = $("#ft").value,
    o = $("#fo").value,
    s = $("#fs").value;
  let list = P.pedals.filter(
    p =>
      (!f || p.f === f) &&
      (t === "" || p.t === +t) &&
      (o === "all" ||
        (o === "foil"
          ? !!S.owned[p.id]?.foil
          : o === "nofoil"
            ? !!S.owned[p.id] && !S.owned[p.id].foil
            : (o === "own") === !!S.owned[p.id])) &&
      // a name that is kept back can't be found by searching for it either
      (!q || plain(secret(p) ? [sayName(p), TIERS[p.t], era(p)].join(" ") : p.n + " " + p.m).includes(q))
  );
  const yr = p => p.y || 9999;
  const sorters = {
    fam: (a, b) => famOrder[a.f] - famOrder[b.f] || yr(a) - yr(b),
    year: (a, b) => yr(a) - yr(b),
    tier: (a, b) => b.t - a.t || yr(a) - yr(b),
    // names that are kept back stand last, by number, so their place in the alphabet gives nothing away
    name: (a, b) => secret(a) - secret(b) || (secret(a) ? setNo(a).localeCompare(setNo(b)) : a.n.localeCompare(b.n))
  };
  list.sort(sorters[s]);
  const own = Object.keys(S.owned).length;
  const fo = allFoils();
  $("#colSum").textContent = `${own} of ${P.pedals.length} pedals collected${fo ? ` · ${fo} in foil` : ""}`;
  $("#colBar").style.width = (own / P.pedals.length) * 100 + "%";
  renderShelf();
  const G = $("#grid"),
    casc = cascade === true && !RM.matches;
  G.classList.remove("cascade");
  dealt.splice(0).forEach(b => b.classList.remove("deal"));
  if (casc) void G.offsetWidth;
  placeGrid(G, list, at);
  if (casc && list.length) {
    // only the cards on the screen turn in, and the row under them. A phone keeps a picture of everything that turns,
    // also far below the screen: with all 195 places on the shelf turning at once that was some 500 MB, each time a
    // family was let go, and iPhone Safari closed the page (reported 2026-12-31)
    for (const b of G.getElementsByClassName("cardbtn")) {
      const r = b.getBoundingClientRect();
      if (r.top > innerHeight + r.height) break;
      if (r.bottom > 0) dealt.push(b);
    }
    dealt.forEach(b => b.classList.add("deal"));
    G.classList.add("cascade");
    SFX.shelf();
    clearTimeout(G._ct);
    G._ct = setTimeout(() => G.classList.remove("cascade"), 24 * 30 + 900);
  }
  navDot();
}
/* The grid keeps one button per pedal, in place and at its full size, but only the buttons near the screen hold their
   card. A card is about a hundred drawn parts, so a full shelf in the page was some 19,000 of them, and the phone went
   through every one each time Collection was shown again: a pause with a blank screen, then cards coming in by halves
   (reported from a real iPhone, 2026-12-27). Now it goes through the ones you can see and a screen or so either way.
   A card is built the first time it is wanted and then kept, and built again only when something that changes its look
   changes (owned, copies, foil, the new dot, wear, a name kept back). A filter or a search only puts the kept buttons in order. */
const gridCache = new Map();
// rows always ready past the screen's edges; screens to get ready ahead, and to keep; cards added in one frame
const NEAR = { row: 1, ahead: 1.25, keep: 2.5, step: 1 };
const gridKey = p => {
  const o = S.owned[p.id],
    n = o?.n || 0;
  return `${o ? 1 : 0}|${n}|${o?.foil ? 1 : 0}|${o?.nw ? 1 : 0}|${n >= 5 && !(S.clean && S.clean[p.id]) ? 1 : 0}${secret(p) ? "|s" : ""}`;
};
const gridStyle = i => `border:0;background:none;padding:0;--i:${Math.min(i, 24)}`;
function gridHTML(p, i) {
  const nw = !!S.owned[p.id]?.nw,
    n = S.owned[p.id]?.n || 0,
    // duplicates stand as a small stack: one card behind for a second copy, two for three or more
    stk = n > 1 ? (n > 2 ? `<i class="stk s2 t${p.t}"></i>` : "") + `<i class="stk s1 t${p.t}"></i>` : "";
  return (
    `<button class="cardbtn far" data-id="${p.id}" style="${gridStyle(i)}` +
    `" aria-label="${secret(p) ? esc(`Pedal ${sayName(p)}, ${TIERS[p.t]}, ${era(p)}, not pulled yet`) : esc(p.n)}${nw ? ", new" : ""}${n > 1 ? `, ${n} copies` : ""}">${stk}</button>`
  );
}
function fromHTML(html) {
  const T = document.createElement("template");
  T.innerHTML = html;
  return [...T.content.children];
}
function placeGrid(G, list, at) {
  if (!list.length) {
    G.innerHTML = `<p class="muted">No pedals match these filters.</p>`;
    fillGrid();
    return;
  }
  // make every button that is new or changed in one go
  const miss = [];
  list.forEach((p, i) => {
    const c = gridCache.get(p.id),
      k = gridKey(p);
    if (!c || c.key !== k) miss.push([p, i, k]);
  });
  if (miss.length) {
    const els = fromHTML(miss.map(([p, i]) => gridHTML(p, i)).join(""));
    miss.forEach(([p, i, k], j) => {
      const old = gridCache.get(p.id);
      gridCache.set(p.id, { p, key: k, el: els[j], i: Math.min(i, 24), card: null });
      if (old) old.el.remove();
    });
  }
  const want = list.map((p, i) => {
    const c = gridCache.get(p.id),
      ii = Math.min(i, 24);
    if (c.i !== ii) {
      c.el.setAttribute("style", gridStyle(i));
      c.i = ii;
    }
    return c.el;
  });
  const keep = new Set(want);
  for (const el of [...G.childNodes]) if (!keep.has(el)) el.remove();
  let ref = G.firstChild;
  for (const el of want) {
    if (el === ref) ref = ref.nextSibling;
    else G.insertBefore(el, ref);
  }
  fillGrid(at);
}
function gridCard(id) {
  const c = gridCache.get(id);
  if (c && !c.card) [c.card] = fromHTML(card(c.p, { count: true, dot: !!S.owned[id]?.nw, shelf: true }));
  return c?.card;
}
function cardIn(b, still) {
  const c = gridCard(b.dataset.id);
  if (c.parentNode === b) return;
  if (still && c.classList.contains("foil")) rest(c);
  b.append(c);
  b.classList.remove("far");
}
/* puts the cards near the screen into their buttons and takes the far ones out. The ones you can see go in at once; the
   ones ahead follow a few a frame, the nearest first, so scrolling never waits for more than it needs. */
let fillF = 0;
function fillGrid(at) {
  cancelAnimationFrame(fillF);
  const G = $("#grid"),
    btns = G.getElementsByClassName("cardbtn"),
    one = btns[0];
  if (!one || !G.isConnected || G.closest("[hidden]")) return;
  const r0 = one.getBoundingClientRect();
  if (!r0.height) {
    // nothing here has a size (the tests' page has no layout): every card goes in
    for (const b of btns) cardIn(b);
    return;
  }
  // all rows are the same height, so where a card stands follows from its place in the list
  let cols = 1;
  while (cols < btns.length && btns[cols].offsetTop === one.offsetTop) cols++;
  const pitch = cols < btns.length ? btns[cols].offsetTop - one.offsetTop : r0.height,
    from = (at === undefined ? 0 : at - scrollY) - r0.top, // the screen's top edge, from the first row's
    h = innerHeight,
    // how many rows past the screen's edges each card is
    past = i => {
      const top = Math.floor(i / cols) * pitch;
      return Math.max(0, top - from - h, from - top - pitch) / pitch;
    },
    ahead = (NEAR.ahead * h) / pitch,
    far = (NEAR.keep * h) / pitch,
    later = [],
    near = [],
    gone = [],
    shelf = $("#shelf"),
    off = offScreen(shelf) > WAKE.reach;
  shelf.querySelectorAll(".foil").forEach(c => (off ? gone : near).push(c));
  for (let i = 0; i < btns.length; i++) {
    const d = past(i),
      b = btns[i],
      c = gridCache.get(b.dataset.id),
      has = !!c.card && c.card.parentNode === b;
    if (has && d > far && (IN.hidden || c.card !== insp.from)) {
      c.card.remove();
      b.classList.add("far");
    } else if (!has && d <= NEAR.row) cardIn(b, true);
    else if (!has && d <= ahead) later.push([d, b]);
    if (c.card?.isConnected && c.card.classList.contains("foil"))
      if (d * pitch <= WAKE.reach) near.push(c.card);
      else if (d >= 1) gone.push(c.card);
  }
  foilsTurn(near, gone);
  if (!later.length) return;
  later.sort((a, b) => a[0] - b[0]);
  const step = () => {
    later.splice(0, NEAR.step).forEach(([, b]) => cardIn(b, true));
    if (later.length) fillF = requestAnimationFrame(step);
  };
  fillF = requestAnimationFrame(step);
}
addEventListener("scroll", () => fillGrid(), { passive: true });
// the width decides how many cards stand in a row, and the shelf above decides where the rows start
new ResizeObserver(() => fillGrid()).observe($("#v-collection"));
// filters re-deal the grid with a quick cascade of flips; typing in the search box stays still
for (const id of ["#ff", "#ft", "#fo", "#fs"])
  $(id).addEventListener("input", () => {
    SFX.ui("detent");
    renderCollection(true);
  });
// typing waits for a short pause before the grid is sorted again
let fqT = 0;
$("#fq").addEventListener("input", () => {
  clearTimeout(fqT);
  fqT = setTimeout(() => renderCollection(), 150);
});
/* showcase shelf (up to three favourite pulls), then the family buttons */
export const SHOW_MAX = 3;
export const shown = () => (Array.isArray(S.show) ? S.show : []).filter(id => byId[id] && S.owned[id]);
/* puts a pedal on the showcase or takes it off, from the open card or the pedal's page. A full shelf takes no more */
export function toggleShow(id) {
  const list = shown(),
    on = list.includes(id);
  if (!on && list.length >= SHOW_MAX) {
    SFX.ui("no");
    toast(`Your showcase holds ${SHOW_MAX} pedals. Remove one first.`, { no: true });
    return;
  }
  S.show = on ? list.filter(x => x !== id) : [...list, id];
  save();
  SFX.ui(on ? "off" : "on");
  toast(on ? "Taken off your showcase." : "Added to your showcase.", { off: on });
}
export const showWords = id =>
  shown().includes(id) ? `On showcase<span class="vh">, press to take it off</span>` : "Add to showcase";
let shelfNow = null;
function renderShelf() {
  renderPlates();
  // drawn again only when something in it changed: the Showcase holds the cards that take the longest to draw
  const list = shown(),
    now = list.map(id => id + gridKey(byId[id])).join();
  if (now === shelfNow) return;
  shelfNow = now;
  $("#shelf").innerHTML =
    `<div class="shelfhead"><h3>Showcase</h3><span class="muted small">${list.length} of ${SHOW_MAX}</span></div>` +
    (list.length
      ? `<div class="shelfrow">` +
        list
          .map(
            id =>
              `<button class="cardbtn" data-id="${id}" style="border:0;background:none;padding:0" aria-label="${esc(byId[id].n)}` +
              `">${card(byId[id], { short: true })}</button>`
          )
          .join("") +
        `</div>`
      : `<p class="muted small" style="margin:0">Open a pedal you own and tap Add to showcase to put it on this shelf.</p>`);
}
/* the family buttons: each is a pedal's faceplate (js/family-plates.js). They are drawn once and then only updated, so
   the knobs turn and the light comes on instead of the whole row being drawn again. The knobs read how much of the
   family you have, from all the way down to all the way up; the strip of tape on each holds the count. */
function renderPlates() {
  const box = $("#sets"),
    sel = $("#ff").value;
  if (!box.firstElementChild)
    box.innerHTML = P.families
      .map(
        f =>
          `<button class="plate" data-set="${f.id}" style="--side:${PLATE_SIDE[f.id] || "#4a3d2e"}">${plateArt(f.id)}` +
          `<span class="tape" aria-hidden="true"></span><span class="tape foiled" aria-hidden="true"></span></button>`
      )
      .join("");
  box.classList.toggle("picked", !!sel);
  P.families.forEach((f, i) => {
    const b = box.children[i],
      all = P.pedals.filter(p => p.f === f.id),
      got = all.filter(p => S.owned[p.id]).length,
      done = got === all.length,
      fl = famFoil(f.id),
      fdone = fl.got === fl.all,
      [count, foil] = b.querySelectorAll(".tape");
    // most filters change nothing here, so a button is only touched when its counts or its state did
    const key = [got, fl.got, sel === f.id].join();
    if (b._key === key) return;
    b._key = key;
    b.classList.toggle("done", done);
    b.style.setProperty("--turn", Math.round(-135 + (got / all.length) * 270) + "deg");
    b.setAttribute("aria-pressed", String(sel === f.id));
    b.setAttribute(
      "aria-label",
      `${f.n}, ${got} of ${all.length} pedals` +
        (fdone ? ", foil set done" : done ? `, foil ${fl.got} of ${fl.all}` : "")
    );
    count.textContent = done ? got : `${got}/${all.length}`;
    foil.textContent = fdone ? "Foil set" : done ? `Foil ${fl.got}/${fl.all}` : "";
  });
}
$("#shelf").addEventListener("click", e => {
  const b = e.target.closest("[data-id]");
  if (b) inspect(b.dataset.id, b.querySelector(".card"));
});
$("#sets").addEventListener("click", e => {
  const b = e.target.closest("[data-set]");
  if (!b) return;
  const on = $("#ff").value === b.dataset.set;
  // a family opens on the pedals you own; with none owned yet it shows the whole set
  const got = P.pedals.some(p => p.f === b.dataset.set && S.owned[p.id]);
  $("#ff").value = on ? "" : b.dataset.set;
  $("#fo").value = on || !got ? "all" : "own";
  SFX.stomp();
  renderCollection(true);
});
$("#grid").addEventListener("click", e => {
  const b = e.target.closest("[data-id]");
  if (b) inspect(b.dataset.id, b.querySelector(".card"));
});
const IN = $("#inspect"),
  ISTAGE = $("#inspect .istage"),
  ICARD = $("#inspect .icard");
const insp = { id: null, from: null, raf: 0, rx: 0, ry: 0, vx: 0, vy: 0, tx: 0, ty: 0, drag: null, t0: 0 };
function inspect(id, fromEl) {
  const p = byId[id];
  if (!p) return;
  // a card tapped while the last one is still flying home: that one lands at once and the new one opens
  if (insp.land) insp.land();
  if (!S.owned[id]) {
    SFX.ui("open");
    openEntry(id);
    return;
  }
  const o0 = S.owned[id];
  markSeen(id);
  setOn(false);
  insp.id = id;
  insp.from = fromEl || null;
  insp.rx = insp.ry = insp.vx = insp.vy = insp.tx = insp.ty = 0;
  insp.t0 = performance.now();
  // no copies tag here: it belongs to the shelf, and this is the card on its own
  ICARD.innerHTML = card(p) + `<i class="iglare" aria-hidden="true"></i><i class="iring" aria-hidden="true"></i>`;
  insp.foil = ICARD.querySelector(".foil > .shine");
  insp.glare = ICARD.querySelector(".iglare");
  tiltStart();
  // once the view has covered the shelf, the foils behind it rest. Any still waking from the last card stay as they are
  shut = null;
  foilsStay();
  clearTimeout(insp.rest);
  insp.rest = setTimeout(() => IN.hidden || foilsRest(), 700);
  $("#iShow").innerHTML = showWords(id);
  $("#iName").textContent = [shortName(p), TIERS[p.t], yearSay(p)].filter(Boolean).join(" · ");
  $("#iHint").classList.toggle("tip", p.t >= 4 && !S.tips.hold);
  $("#iHint").textContent =
    p.t >= 4 ? "Drag to turn it. Press and hold to switch it on" : "Drag the card to turn it in the light";
  // the card view no longer locks the page's scrolling (html.locked). On iPhone that lock laid the page out
  // differently under the view, so closing it showed a jumbled page and flew the card to the wrong place. The view
  // stops scrolling itself.
  IN.hidden = false;
  SFX.ui("open");
  buzz(5);
  const r0 = fromEl && fromEl.getBoundingClientRect(),
    r1 = ISTAGE.getBoundingClientRect();
  if (r0 && r0.width && r1.width && !RM.matches && ISTAGE.animate) {
    const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2),
      dy = r0.top + r0.height / 2 - (r1.top + r1.height / 2),
      sc = r0.width / r1.width;
    fromEl.style.visibility = "hidden";
    ISTAGE.animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(${sc})` },
        { transform: "translate(0,-6px) scale(1.03)", offset: 0.7 },
        { transform: "none" }
      ],
      { duration: 560, easing: "cubic-bezier(.2,.9,.25,1)" }
    );
  }
  if (!insp.raf) insp.raf = requestAnimationFrame(inspStep);
  try {
    $("#iClose").focus({ preventScroll: true });
  } catch (e) {}
}
function inspStep(now) {
  insp.raf = 0;
  if (IN.hidden || IN.classList.contains("leaving")) return;
  if (!insp.drag) {
    // a slow sway when nobody touches it, so the light keeps moving over the card
    const t = now - insp.t0,
      k = Math.min(1, Math.max(0, (t - 700) / 900));
    insp.tx = RM.matches ? 0 : Math.sin(t / 1500) * 4 * k;
    insp.ty = RM.matches ? 0 : Math.sin(t / 1100) * 8 * k;
    // a phone that shares its tilt turns the card instead, a little further than the phone itself (js/tilt.js)
    if (tiltNow.live) {
      const cl = (v, m) => Math.max(-m, Math.min(m, v));
      // in quarter degrees, so a phone that is held still draws nothing new
      insp.tx = Math.round(cl(tiltNow.x * -1.2, 24) * 4) / 4;
      insp.ty = Math.round(cl(tiltNow.y * 1.2, 28) * 4) / 4;
      tiltFrame(now);
    }
  }
  // a light spring: quick to follow, a small overshoot when let go
  insp.vx = (insp.vx + (insp.tx - insp.rx) * 0.14) * 0.74;
  insp.vy = (insp.vy + (insp.ty - insp.ry) * 0.14) * 0.74;
  insp.rx += insp.vx;
  insp.ry += insp.vy;
  // each of these is a layer that slides or turns, so the phone never redraws the card itself
  ICARD.style.transform = `rotateX(${insp.rx.toFixed(2)}deg) rotateY(${insp.ry.toFixed(2)}deg)`;
  insp.glare.style.setProperty("--gx", (50 + insp.ry * 2.2).toFixed(1) + "%");
  insp.glare.style.setProperty("--gy", (50 - insp.rx * 2.4).toFixed(1) + "%");
  // the shine stays inside its band, so its edges never show however far the card turns
  const f = insp.foil,
    c01 = v => Math.max(0, Math.min(100, v));
  if (f) {
    f.style.setProperty("--fx", c01(50 + insp.ry * 1.55).toFixed(1) + "%");
    f.style.setProperty("--fy", c01(50 - insp.rx * 1.9).toFixed(1) + "%");
  }
  // with reduced motion there is no sway: once the card has settled flat the loop sleeps until it is touched
  const still = v => Math.abs(v) < 0.005;
  if (RM.matches && !insp.drag && still(insp.rx) && still(insp.ry) && still(insp.vx) && still(insp.vy)) return;
  insp.raf = requestAnimationFrame(inspStep);
}
const inspWake = () => {
  if (!insp.raf && !IN.hidden && !IN.classList.contains("leaving")) insp.raf = requestAnimationFrame(inspStep);
};
/* a legendary can be switched on like a stompbox: hold still on it and the footswitch clicks, the LED lights and
   the art comes alive */
const HOLD_MS = 600;
function setOn(on) {
  insp.on = on;
  ICARD.classList.toggle("on", on);
  IN.classList.toggle("lit", on);
  const p = byId[insp.id];
  if (p && p.t >= 4)
    $("#iHint").textContent = on
      ? "It's on. Hold again to switch it off"
      : "Drag to turn it. Press and hold to switch it on";
}
function holdCancel() {
  clearTimeout(insp.hold);
  insp.hold = 0;
  ICARD.classList.remove("charging");
}
ISTAGE.addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  const r = ISTAGE.getBoundingClientRect();
  insp.drag = {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    rx0: insp.rx,
    ry0: insp.ry,
    w: r.width,
    h: r.height,
    moved: false
  };
  try {
    ISTAGE.setPointerCapture(e.pointerId);
  } catch (err) {}
  ICARD.classList.add("held");
  inspWake();
  holdCancel();
  const p = byId[insp.id];
  if (p && p.t >= 4) {
    ICARD.classList.add("charging");
    if (RM.matches) ICARD.classList.remove("charging");
    insp.hold = setTimeout(() => {
      insp.hold = 0;
      ICARD.classList.remove("charging");
      const on = !insp.on;
      setOn(on);
      SFX.stomp();
      if (on) {
        if (!S.tips.hold) {
          S.tips.hold = 1;
          save();
          $("#iHint").classList.remove("tip");
        }
        SFX.chord();
        buzz([18, 40, 60]);
        if (!RM.matches) burst("var(--gold)");
      } else buzz(12);
    }, HOLD_MS);
  }
});
ISTAGE.addEventListener("pointermove", e => {
  const d = insp.drag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x0,
    dy = e.clientY - d.y0;
  if (Math.abs(dx) + Math.abs(dy) > 6) {
    d.moved = true;
    if (insp.hold) holdCancel();
  }
  const cl = (v, m) => Math.max(-m, Math.min(m, v));
  insp.ty = cl(d.ry0 + (dx / d.w) * 70, 32);
  insp.tx = cl(d.rx0 - (dy / d.h) * 60, 26);
});
function inspRelease(e) {
  const d = insp.drag;
  if (!d || (e && e.pointerId !== d.id)) return;
  insp.drag = null;
  insp.tx = 0;
  insp.ty = 0;
  insp.t0 = performance.now() - 300;
  ICARD.classList.remove("held");
  holdCancel();
}
ISTAGE.addEventListener("contextmenu", e => e.preventDefault());
ISTAGE.addEventListener("pointerup", inspRelease);
ISTAGE.addEventListener("pointercancel", inspRelease);
/* The shelf's foils rest while a card covers them (.asleep in css/4-cards.css). Each foil is a moving, blended layer of
   its own, so a phone that has to start them all in one frame stops for a moment. They used to start together at the
   very moment the open card set off for home, which held it on screen after its sound had played. So they wait until
   the card has landed, then wake a few at a time: the ones on screen first, then the rest.
   The red new-card dots stop pulsing too (main.still). One moving dot is enough to make a phone keep every card after it
   as a picture of its own, and go through all of them again for each frame of the open card. */
const asleep = new Set(),
  MAIN = document.querySelector("main"),
  WAKE = { step: 2, reach: 160 }, // foils woken in one frame; px past the screen's edge that a foil is still awake
  ARRIVE = 60; // ms for the cards to be shown before the first foil wakes
let wakeT = 0,
  wakeF = 0;
function foilsStay() {
  clearTimeout(wakeT);
  cancelAnimationFrame(wakeF);
  wakeT = wakeF = 0;
}
function foilsRest() {
  foilsStay();
  MAIN.classList.add("still");
  document.querySelectorAll("main .foil").forEach(rest);
}
function rest(c) {
  c.classList.add("asleep");
  asleep.add(c);
}
function wake(c) {
  c.classList.remove("asleep");
  asleep.delete(c);
}
// how far off the screen a card is, in px; -1 for one on a screen that isn't open, which costs nothing to wake
const offScreen = c => {
  const r = c.getBoundingClientRect();
  return r.width ? Math.max(0, r.top - innerHeight, -r.bottom) : -1;
};
function foilsWake(wait) {
  foilsStay();
  wakeT = setTimeout(() => {
    const step = () => {
      const all = [...asleep].map(c => [c, offScreen(c)]),
        list = all.filter(x => x[1] >= 0 && x[1] <= WAKE.reach).sort((a, b) => a[1] - b[1]);
      all.forEach(x => x[1] < 0 && wake(x[0])); // also one taken off the shelf since: it rests again when it returns
      list.splice(0, WAKE.step).forEach(([c]) => wake(c));
      wakeF = list.length ? requestAnimationFrame(step) : 0;
      if (!wakeF) MAIN.classList.remove("still");
    };
    wakeF = requestAnimationFrame(step);
    wakeT = 0;
  }, wait);
}
/* A foil that has scrolled away rests too, so the phone moves the ones you can see and no more. */
function foilsTurn(near, gone) {
  gone.forEach(c => asleep.has(c) || rest(c));
  if (near.some(c => asleep.has(c)) && !wakeT && !wakeF && IN.hidden) foilsWake(0);
}
/* Coming back to Collection starts the same way: the first picture is the cards alone, and their foil wakes over the next
   frames, the ones on screen first. */
export function foilsArrive() {
  foilsRest();
  foilsWake(ARRIVE);
}
/* Quick play: Close, then straight on to the next card. While the card flies home, taps already go through to the shelf.
   A press is only taken for a second press on Close when it is on the same spot, and so soon that the shelf can't have
   been seen yet: it lands the card at once and opens nothing. Every other press opens the card under it, also where
   Close was a moment ago. */
let shut = null;
const AGAIN = { ms: 300, seen: 150, px: 28 }; // after the first press; after the view starts to go; and how near
const shutSeen = () => {
  if (shut && shut.until === Infinity) shut.until = Math.max(shut.at + AGAIN.ms, performance.now() + AGAIN.seen);
};
const closeAgain = (x, y, t) => !!shut && t <= shut.until && Math.hypot(x - shut.x, y - shut.y) <= AGAIN.px;
document.addEventListener(
  "click",
  e => {
    if (!e.detail || !closeAgain(e.clientX, e.clientY, e.timeStamp)) return; // a key press has no place on the screen
    e.stopImmediatePropagation();
    e.preventDefault();
    if (insp.land) insp.land();
  },
  true
);
/* The page changes under the finger just after a close (the view goes, the card lands, the foils wake), and a phone can
   then decide that the finger wasn't tapping anything and send no click at all. So for a moment after a close, a short,
   still touch on a card opens it as the finger lifts, without waiting for the phone's click. Touches that scroll, hold
   or slide, and every touch at any other time, are left to the phone. */
const QUICK = { after: 1500, ms: 400, px: 24, scroll: 150 };
let closedAt = -QUICK.after,
  scrolledAt = -QUICK.scroll,
  tap = null;
addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true });
document.addEventListener(
  "touchstart",
  e => {
    const now = performance.now(),
      t = e.touches[0],
      b = e.target.closest?.("#grid [data-id], #shelf [data-id]");
    tap =
      b && e.touches.length === 1 && now - closedAt < QUICK.after && now - scrolledAt > QUICK.scroll
        ? { b, x: t.clientX, y: t.clientY, at: e.timeStamp, top: scrollY }
        : null;
  },
  { passive: true }
);
document.addEventListener("touchcancel", () => (tap = null), { passive: true });
document.addEventListener(
  "touchend",
  e => {
    const d = tap;
    tap = null;
    if (!d || !e.cancelable || e.timeStamp - d.at > QUICK.ms || !d.b.isConnected) return;
    const t = e.changedTouches[0];
    if (Math.hypot(t.clientX - d.x, t.clientY - d.y) > QUICK.px || scrollY !== d.top) return;
    e.preventDefault(); // so no click follows, which would land on the card view that opens now
    if (closeAgain(d.x, d.y, d.at)) {
      if (insp.land) insp.land();
    } else inspect(d.b.dataset.id, d.b.querySelector(".card"));
  },
  { passive: false }
);
function closeInspect(toEntry) {
  if (IN.hidden) return;
  // asked again while the card is still flying home: it lands now
  if (IN.classList.contains("leaving")) {
    if (insp.land) insp.land();
    return;
  }
  tiltStop();
  clearTimeout(insp.rest);
  closedAt = performance.now();
  const from = insp.from,
    done = () => {
      IN.hidden = true;
      IN.classList.remove("leaving");
      holdCancel();
      setOn(false);
      if (from) from.style.visibility = "";
      shutSeen();
      foilsWake(toEntry ? TIMING.entryOpen : 0);
      // closing the pedal page returns the focus to whatever had it before, so the card gets it back first
      if (toEntry) {
        focusBack(IN);
        openEntry(insp.id, null, true);
      }
    };
  // the card goes back on the shelf; from is empty when the whole screen is left, which is no press of Close
  if (toEntry) SFX.ui("open");
  else if (from) SFX.ui("close");
  if (toEntry || RM.matches || !from || !from.isConnected || !ISTAGE.animate) {
    done();
    return;
  }
  // hold the grid card still where it rests, then measure where the big card lands
  const btn = from.closest(".cardbtn");
  if (btn) btn.classList.add("homing");
  const r0 = from.getBoundingClientRect(),
    r1 = ISTAGE.getBoundingClientRect();
  const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2),
    dy = r0.top + r0.height / 2 - (r1.top + r1.height / 2),
    sc = r0.width / r1.width;
  let fly, under;
  const land = () => {
    clearTimeout(insp.landT);
    insp.land = null;
    if (fly) fly.onfinish = null;
    done();
    for (const a of [fly, under])
      try {
        a.cancel();
      } catch (err) {}
    if (btn) requestAnimationFrame(() => btn.classList.remove("homing"));
  };
  // stop the sway: the card eases flat while it flies home
  IN.classList.add("leaving");
  ICARD.style.transform = "rotateX(0deg) rotateY(0deg)";
  // the card is home when its flight ends, or a moment after it should have: a phone that is busy can report the end of
  // an animation late or not at all, and the view must never wait for that
  const dur = TIMING.inspectClose;
  insp.land = land;
  insp.landT = setTimeout(land, dur + 80);
  requestAnimationFrame(() => requestAnimationFrame(shutSeen)); // the first frame of the flight has been shown
  // the grid card fades in underneath as the big card lands and fades out, so the two never swap with a jump. Its own
  // foil is back for that; the others wait for the landing
  from.style.visibility = "";
  wake(from);
  under = from.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], {
    duration: dur,
    easing: "linear",
    fill: "backwards"
  });
  fly = ISTAGE.animate(
    [
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.62 },
      { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: 0 }
    ],
    { duration: dur, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
  );
  fly.onfinish = land;
}
$("#iClose").addEventListener("click", e => {
  shut = e.detail ? { x: e.clientX, y: e.clientY, at: e.timeStamp, until: Infinity } : null;
  closeInspect(false);
});
// the card view stops the page behind it from scrolling, without touching the page's own layout
IN.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
IN.addEventListener("wheel", e => e.preventDefault(), { passive: false });
$("#iRead").addEventListener("click", () => closeInspect(true));
$("#iShow").addEventListener("click", () => {
  toggleShow(insp.id);
  $("#iShow").innerHTML = showWords(insp.id);
  // the shelf behind is drawn now, while the open card covers it, so closing the card draws nothing new
  const at = insp.from?.closest("#shelf") && insp.id;
  renderShelf();
  if (at) insp.from = $(`#shelf [data-id="${at}"] .card`) || gridCache.get(at)?.card;
  if (at && insp.from) insp.from.style.visibility = "hidden";
  foilsRest();
});
IN.querySelector(".ibg").addEventListener("click", () => closeInspect(false));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !IN.hidden && SH.hidden) closeInspect(false);
});

/* ---------- share a pull: the card drawn as a picture you can send or save ---------- */
const SH = $("#share");
const sh = { file: null, text: "", url: "", canFiles: false };
function svgImage(str, w, h) {
  const s = str.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `);
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  });
}
function rrect(x, X, Y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
}
function wrapText(x, text, maxW, maxLines) {
  const words = String(text).split(/\s+/),
    lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (x.measureText(t).width <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    let l = keep[maxLines - 1] + " " + lines.slice(maxLines).join(" ");
    while (x.measureText(l + "…").width > maxW && l.length > 1) l = l.slice(0, -1);
    keep[maxLines - 1] = l.trimEnd() + "…";
    return keep;
  }
  return lines;
}
/* The share picture is the card as it is printed in the app: the name on its strip (a sunburst for a common, amp tweed
   for an uncommon and flame maple for a rare, all three in the family's colour, smoked steel for an epic, black with
   the name in gold foil for a legendary), the family's printed stock with the pedal, paper grain, the plate with the
   rarity, its printed squares, the year and the stamped set number (cream, pale tweed, pale maple, steel or black),
   and the edge the rarer cards have. It sits on dark tolex under a warm light, like a card held up
   at the shop counter; the picture stays dark in light mode too. Only a legendary glows. */
const SHARE_KEY = "#15110d",
  SHARE_PAPER = "#efe6d3";
// a legendary's black stock and gold foil, the same as on the card (css/4-cards.css): the name, and the frame
const GOLD_STOCK = "#15100b",
  GOLD_INK = "#f3d58a",
  GOLD_NAME = [
    [0, "#e6b954"],
    [0.24, "#fff6d2"],
    [0.42, "#e8c063"],
    [0.56, "#d6a344"],
    [0.76, "#fff1c0"],
    [1, "#e3b653"]
  ],
  GOLD_FRAME = [
    [0, "#fff8dc"],
    [0.12, "#e0b04a"],
    [0.3, "#8c5c1a"],
    [0.46, "#f8e2a0"],
    [0.58, "#c58f36"],
    [0.74, "#7d5118"],
    [0.9, "#fff1c0"],
    [1, "#c08a30"]
  ];
// an epic's smoked steel, the fine line inside a rare's painted edge and a foil's pearl edge, the same as on the card
const STEEL = [
    [0, "#4a5561"],
    [0.26, "#2b333c"],
    [0.44, "#74828f"],
    [0.58, "#39434e"],
    [0.78, "#262e36"],
    [1, "#5b6874"]
  ],
  STEEL_PLATE = [
    [0, "#414c57"],
    [0.4, "#2c343d"],
    [0.66, "#5d6a77"],
    [1, "#323b45"]
  ],
  STEEL_FRAME = [
    [0, "#ffffff"],
    [0.12, "#aebbc8"],
    [0.3, "#4b5764"],
    [0.46, "#f1f6fa"],
    [0.58, "#8d9aa8"],
    [0.74, "#3c4753"],
    [0.9, "#f7fbff"],
    [1, "#8796a4"]
  ],
  EDGE_LINE = "#f4e7c9",
  PEARL = ["#ffc9e8", "#fff0c2", "#c6ffe0", "#bfe6ff", "#dcc8ff"],
  STEEL_INK = "#eaf1f6";
const mixHex = (a, b, k) => {
  const A = parseInt(a.slice(1), 16),
    B = parseInt(b.slice(1), 16),
    c = s => Math.round(((A >> s) & 255) * k + ((B >> s) & 255) * (1 - k));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};
const shareImgs = {};
const loadImg = src =>
  (shareImgs[src] ||= new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    setTimeout(() => res(null), 1500); // never hold the picture up for the grain: draw without it
    im.src = src;
  }));
async function drawShare(p, best) {
  try {
    await document.fonts.ready;
  } catch (e) {}
  const W = 1080,
    H = 1350,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d"),
    t = p.t,
    fc = famColour(p),
    foil = !!S.owned[p.id]?.foil,
    grainP = loadImg("assets/paper-grain.png"),
    stripP =
      t < 4 ? loadImg(["assets/burst.webp", "assets/tweed.webp", "assets/maple.webp", "assets/brushed.webp"][t]) : null,
    engraveP = t === 3 ? loadImg("assets/engrave.webp") : null,
    disp = `"Big Shoulders Display","Libre Franklin",system-ui,sans-serif`,
    sans = `"Libre Franklin",system-ui,sans-serif`,
    mono = getComputedStyle(document.documentElement).getPropertyValue("--mono") || "monospace",
    K = 720 / 172; // the card in the app is about 172px wide: everything below is the app's size times K
  const spacing = v => {
    if ("letterSpacing" in x) x.letterSpacing = v;
  };
  const grainOver = (X, Y, w, h, alpha, scale) => {
    if (!grain) return;
    const pat = x.createPattern(grain, "repeat");
    if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(scale));
    x.save();
    x.globalCompositeOperation = "soft-light";
    x.globalAlpha = alpha;
    x.fillStyle = pat;
    x.fillRect(X, Y, w, h);
    x.restore();
  };
  // the counter: dark tolex, lit warm from above
  x.fillStyle = "#1b1713";
  x.fillRect(0, 0, W, H);
  // both drawings load together, while the counter and the name strip are set
  const sceneP = t >= 4 ? svgImage(scene(p, true), 1040, 1040) : svgImage(scene(p), 720, 1008),
    artP = svgImage(cardArt(p), 600, 600);
  const grain = await grainP;
  grainOver(0, 0, W, H, 0.9, 2);
  let g = x.createRadialGradient(W / 2, H * 0.36, 60, W / 2, H * 0.4, W * 0.8);
  g.addColorStop(0, "rgba(255,196,120,.2)");
  g.addColorStop(1, "rgba(255,196,120,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.textAlign = "center";
  x.fillStyle = "#d9b98b";
  x.font = `800 26px ${sans}`;
  spacing("7px");
  x.fillText(best ? "MY BEST PULL" : "FROM MY COLLECTION", W / 2, 104);
  spacing("0px");

  const cw = 720,
    ch = 1008,
    cx = (W - cw) / 2,
    cy = 146,
    R = 13 * K;
  // the card's shadow on the counter, and a legendary's gold glow
  x.save();
  rrect(x, cx, cy, cw, ch, R);
  if (t >= 4) {
    x.shadowColor = "rgba(233,190,90,.55)";
    x.shadowBlur = 80;
  } else {
    x.shadowColor = "rgba(0,0,0,.6)";
    x.shadowBlur = 50;
    x.shadowOffsetY = 26;
  }
  x.fillStyle = SHARE_PAPER;
  x.fill();
  x.restore();
  x.save();
  rrect(x, cx, cy, cw, ch, R);
  x.clip();

  // the name strip, set first so the picture knows where the art begins
  x.font = `800 ${Math.round(15 * K)}px ${disp}`;
  const lines = wrapText(x, p.n.toUpperCase(), cw - (t === 3 ? 44 : t >= 2 ? 26 : 20) * K, 2),
    lh = 15.3 * K,
    sh = 15 * K + lines.length * lh,
    plateH = 41 * K,
    ay = cy + sh,
    ah = ch - sh - plateH;
  // the printed stock (the scene is drawn for the whole card, so the art window shows its middle, as in the app)
  if (t >= 4) {
    // a legendary's gold ring fits the art window, and the pedal sits in the same box
    const box = (Math.min(cw, ah) * WIDE) / 200;
    x.drawImage(await sceneP, W / 2 - box / 2, ay + (ah - box) / 2, box, box);
  } else x.drawImage(await sceneP, cx, ay - (ch - ah) / 2 + 0, cw, ch);
  // the pedal; the shadow under it is part of the drawing
  const ps = t >= 4 ? Math.min(cw, ah) : Math.min(cw * 0.84, ah);
  x.drawImage(await artP, W / 2 - ps / 2, ay + (ah - ps) / 2, ps, ps);
  grainOver(cx, ay, cw, ah, 0.55, K);
  if (foil) {
    x.save();
    x.globalCompositeOperation = "screen";
    g = x.createLinearGradient(cx, ay, cx + cw, ay + ah);
    [
      [0, "rgba(255,110,200,0)"],
      [0.36, "rgba(255,110,200,.14)"],
      [0.47, "rgba(255,255,255,.22)"],
      [0.55, "rgba(110,215,255,.15)"],
      [0.66, "rgba(255,235,120,.12)"],
      [0.82, "rgba(255,235,120,0)"]
    ].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g;
    x.fillRect(cx, ay, cw, ah);
    x.restore();
    // the Foil sticker, square-cornered and printed on foil
    x.font = `800 ${Math.round(9.5 * K)}px ${sans}`;
    spacing("2px");
    const fw = x.measureText("Foil").width + 12 * K,
      fh = 15 * K,
      fx = cx + 8 * K,
      fy = ay + ah - fh - 8 * K;
    g = x.createLinearGradient(fx, 0, fx + fw, 0);
    g.addColorStop(0, "#ffd1ec");
    g.addColorStop(0.45, "#c8f1ff");
    g.addColorStop(1, "#fff0b3");
    x.fillStyle = g;
    x.fillRect(fx, fy, fw, fh);
    x.strokeStyle = "rgba(21,17,13,.3)";
    x.lineWidth = 3;
    x.strokeRect(fx + 1.5, fy + 1.5, fw - 3, fh - 3);
    x.fillStyle = SHARE_KEY;
    x.textAlign = "left";
    x.textBaseline = "middle";
    x.fillText("Foil", fx + 6 * K, fy + fh / 2 + 2);
    spacing("0px");
  }

  const pic = await stripP,
    engrave = await engraveP,
    // a still picture repeated over a box, w wide, from the left or the right edge
    tile = (im, X, Y, bw, bh, w, right) => {
      if (!im) return;
      const h = (w * im.height) / im.width;
      x.save();
      x.beginPath();
      x.rect(X, Y, bw, bh);
      x.clip();
      for (let yy = Y; yy < Y + bh; yy += h)
        for (let k = 0; k * w < bw; k++) x.drawImage(im, right ? X + bw - (k + 1) * w : X + k * w, yy, w, h);
      x.restore();
    },
    // a gradient over a box: across it on a slant like the card's metals, or straight down
    wash = (X, Y, bw, bh, stops, down) => {
      g = down ? x.createLinearGradient(0, Y, 0, Y + bh) : x.createLinearGradient(X, Y, X + bw, Y + bh);
      stops.forEach(([at, c]) => g.addColorStop(at, c));
      x.fillStyle = g;
      x.fillRect(X, Y, bw, bh);
    };
  // the name strip
  x.fillStyle = t >= 4 ? GOLD_STOCK : mixHex(fc, "#ffffff", 0.96);
  x.fillRect(cx, cy, cw, sh);
  if (t === 3) {
    wash(cx, cy, cw, sh, STEEL);
    tile(pic, cx, cy, cw, sh, 320 * K);
    if (engrave) {
      const w = (sh * engrave.width) / engrave.height;
      x.save();
      x.beginPath();
      x.rect(cx, cy, cw, sh);
      x.clip();
      x.drawImage(engrave, cx + cw - w, cy, w, sh);
      x.restore();
    }
    wash(
      cx,
      cy,
      cw,
      sh,
      [
        [0, "rgba(255,255,255,.2)"],
        [0.34, "rgba(255,255,255,0)"],
        [1, "rgba(0,0,0,.3)"]
      ],
      true
    );
  }
  if (t < 3) {
    // the sunburst, the tweed or the maple, layer by layer as in css/4-cards.css
    const shade = (a, b, end) => {
        g = x.createLinearGradient(cx, 0, cx + cw, 0);
        g.addColorStop(0, `rgba(21,17,13,${a})`);
        g.addColorStop(t === 1 ? 0.58 : 0.55, `rgba(21,17,13,${b})`);
        g.addColorStop(end, "rgba(21,17,13,0)");
        x.fillStyle = g;
        x.fillRect(cx, cy, cw, sh);
      },
      glow = (px, py, rx, ry, stops) => {
        x.save();
        x.translate(cx + px * cw, cy + py * sh);
        x.scale(rx * cw, ry * sh);
        g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        stops.forEach(([at, c]) => g.addColorStop(at, c));
        x.fillStyle = g;
        x.fillRect(-2, -2, 4, 4);
        x.restore();
      };
    x.save();
    x.beginPath();
    x.rect(cx, cy, cw, sh);
    x.clip();
    if (t === 0) {
      glow(0.74, 0.46, 0.7, 1, [
        [0, mixHex(fc, "#ffc65c", 0.8)],
        [0.36, mixHex(fc, "#5a3210", 0.74)],
        [0.72, mixHex(fc, "#2c1709", 0.5)],
        [1, mixHex(fc, SHARE_KEY, 0.4)]
      ]);
      if (pic) x.drawImage(pic, cx, cy, cw, sh);
    } else if (t === 1) {
      const w = 56 * K;
      if (pic)
        for (let j = 0; j * w < sh; j++)
          for (let i = 1; (i - 1) * w < cw; i++) x.drawImage(pic, cx + cw - i * w, cy + j * w, w, w);
      shade(0.42, 0.36, 0.94);
    } else {
      glow(0.55, 0.45, 0.85, 1.3, [
        [0, mixHex(fc, "#ffffff", 0.94)],
        [0.62, mixHex(fc, SHARE_KEY, 0.8)],
        [1, mixHex(fc, SHARE_KEY, 0.58)]
      ]);
      if (pic) {
        const [a, b] = mapleCut(p),
          w = 1.7 * cw,
          h = (w * pic.height) / pic.width;
        x.drawImage(pic, cx + a * (cw - w), cy + b * (sh - h), w, h);
      }
      shade(0.5, 0.4, 0.94);
      g = x.createLinearGradient(0, cy, 0, cy + 0.4 * sh);
      g.addColorStop(0, "rgba(255,255,255,.3)");
      g.addColorStop(0.95, "rgba(255,255,255,.07)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(cx, cy, cw, sh);
    }
    x.restore();
  }
  if (t >= 4) {
    x.fillStyle = "#c58f36";
    x.fillRect(cx, cy + sh - 1.5 * K, cw, 1.5 * K);
    g = x.createLinearGradient(cx, cy, cx + cw, cy + sh);
    GOLD_NAME.forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g;
  } else x.fillStyle = t === 3 ? "#f3f8fc" : SHARE_PAPER;
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.font = `800 ${Math.round(15 * K)}px ${disp}`;
  if (t < 4) {
    x.shadowColor = `rgba(21,17,13,${t ? 0.85 : 0.6})`;
    x.shadowBlur = 10;
  }
  const print = () =>
    lines.forEach((l, i) => x.fillText(l, cx + (t >= 2 ? 13 : 10) * K, cy + 7.5 * K + (i + 0.8) * lh));
  print();
  if (t === 1 || t === 2) print(); // twice, for a deeper shade round the letters: the weave and the wood behind them have light bands
  x.shadowColor = "transparent";
  x.shadowBlur = 0;

  // the plate: cream, pale tweed, pale maple, smoked steel, or a legendary's black printed in gold
  const py = cy + ch - plateH;
  x.fillStyle =
    t >= 4 ? GOLD_STOCK : t === 1 ? mixHex(fc, "#e8cf9c", 0.4) : t === 2 ? mixHex(fc, "#f3e3c0", 0.6) : SHARE_PAPER;
  x.fillRect(cx, py, cw, plateH);
  if (t === 1) {
    tile(pic, cx, py, cw, plateH, 56 * K);
    x.save();
    x.globalAlpha = 0.71;
    x.fillStyle = mixHex(fc, "#faeed2", 0.2);
    x.fillRect(cx, py, cw, plateH);
    x.restore();
  } else if (t === 2) {
    if (pic) {
      const [a, b] = mapleCut(p),
        w = 1.7 * cw,
        h = (w * pic.height) / pic.width;
      x.save();
      x.beginPath();
      x.rect(cx, py, cw, plateH);
      x.clip();
      x.drawImage(pic, cx + a * (cw - w), py + b * (plateH - h), w, h);
      x.restore();
    }
    x.save();
    x.globalAlpha = 0.78;
    x.fillStyle = mixHex(fc, "#f8e8c4", 0.38);
    x.fillRect(cx, py, cw, plateH);
    x.restore();
  } else if (t === 3) {
    wash(cx, py, cw, plateH, STEEL_PLATE);
    tile(pic, cx, py, cw, plateH, 320 * K);
  }
  if (t === 2 || t === 3)
    wash(
      cx,
      py,
      cw,
      plateH,
      [
        [0, `rgba(255,255,255,${t === 3 ? 0.16 : 0.35})`],
        [0.42, "rgba(255,255,255,0)"],
        [1, t === 3 ? "rgba(0,0,0,.25)" : "rgba(255,255,255,0)"]
      ],
      true
    );
  x.fillStyle = t >= 4 ? "#c58f36" : t === 3 ? "#8d9aa8" : SHARE_KEY;
  x.fillRect(cx, py, cw, 1.5 * K);
  const ink = t >= 4 ? GOLD_INK : t === 3 ? STEEL_INK : SHARE_KEY;
  x.fillStyle = ink;
  // the print keeps clear of the edge on the cards that have one
  const up = t >= 2 ? 2 * K : 0,
    side = t >= 2 ? 12 * K : 10 * K;
  const base = py + plateH / 2 + 4 * K - up;
  x.font = `800 ${Math.round(9.5 * K)}px ${sans}`;
  spacing("2px");
  const tier = TIERS[t].toUpperCase(),
    tw = x.measureText(tier).width;
  x.fillText(tier, cx + side, base);
  spacing("0px");
  for (let i = 0; i <= t; i++) x.fillRect(cx + side + tw + 5 * K + i * 6 * K, base - 6.4 * K, 4 * K, 4 * K);
  x.textAlign = "right";
  // what keeps an unsure year honest ("c.", "/78") is set small beside it, as on the card
  const yr = plateYear(p),
    yb = py + 19 * K - up;
  let yx = cx + cw - side;
  for (const [s, size] of [
    [yr.post, 10.5],
    [yr.big, 15],
    [yr.pre && yr.pre + " ", 10.5]
  ])
    if (s) {
      x.font = `800 ${Math.round(size * K)}px ${disp}`;
      x.fillText(s, yx, yb);
      yx -= x.measureText(s).width;
    }
  // the set number in a crooked stamp. The family's name stays off: beside the longer rarities there is no room for it
  const sno = setNo(p);
  x.save();
  x.font = `700 ${Math.round(8.5 * K)}px ${mono}`;
  const nw = x.measureText(sno).width + 6 * K,
    nh = 12 * K,
    nx = cx + cw - side - nw,
    ny = py + 24 * K - up;
  x.translate(nx + nw / 2, ny + nh / 2);
  x.rotate((-2.5 * Math.PI) / 180);
  x.globalAlpha = 0.88;
  x.strokeStyle = x.fillStyle = t >= 3 ? ink : t === 0 ? "#b23a26" : "#8a1d0e";
  x.lineWidth = K;
  x.strokeRect(-nw / 2, -nh / 2, nw, nh);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(sno, 0, 1.5);
  x.restore();
  x.textBaseline = "alphabetic";

  // the edges: one painted colour on a rare, bevelled steel on an epic, then a foil card's pearl line. Each line is drawn on the
  // card's own edge, so its outer half is cut off, as on the card
  const line = (inset, w, stroke) => {
    rrect(x, cx + inset, cy + inset, cw - 2 * inset, ch - 2 * inset, R - inset);
    x.lineWidth = w * K;
    x.strokeStyle = stroke;
    x.stroke();
  };
  if (t === 2) {
    line(0, 6.6, EDGE_LINE);
    line(0, 5.2, edgeColour(p));
  } else if (t === 3) {
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    STEEL_FRAME.forEach(([o, c]) => g.addColorStop(o, c));
    line(0, 9, "#1a2027");
    line(0, 7, g);
  }
  if (foil) {
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    for (let i = 0; i <= 15; i++) g.addColorStop(i / 15, PEARL[i % 5]);
    if (t < 2) {
      line(0, 8.4, "#4a4453");
      line(0, 7, g);
    } else line((t === 2 ? 3.4 : 4.3) * K, 1.7, g);
  }
  x.restore();

  // the card's outer line, and the gold frame of a legendary
  if (t >= 4) {
    // the frame, inside the edge
    const fw = 3.5 * K;
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    GOLD_FRAME.forEach(([o, c]) => g.addColorStop(o, c));
    rrect(x, cx + fw / 2, cy + fw / 2, cw - fw, ch - fw, R - fw / 2);
    x.lineWidth = fw;
    x.strokeStyle = g;
    x.stroke();
  }
  rrect(x, cx, cy, cw, ch, R);
  x.lineWidth = 3;
  x.strokeStyle = t >= 4 ? "#6b4412" : t === 3 ? "#39434e" : "rgba(0,0,0,.45)";
  x.stroke();

  x.textAlign = "center";
  x.fillStyle = "#f1e4cf";
  x.font = `900 60px ${disp}`;
  spacing("2px");
  x.fillText("PEDAL PULL", W / 2, 1240);
  spacing("0px");
  x.fillStyle = "#b9a58a";
  x.font = `500 28px ${sans}`;
  x.fillText(`${seasonOf(p)} · ${Object.keys(S.owned).length} of ${P.pedals.length} collected`, W / 2, 1286);
  return cv;
}
let shareNo = 0; // which share is on screen: a picture that finishes after its sheet was closed is dropped
async function openShare(id, best) {
  const p = byId[id];
  if (!p || !S.owned[id]) return;
  const no = ++shareNo;
  SFX.ui("open");
  const img = $("#shImg");
  img.removeAttribute("src");
  img.alt = `${p.n}, ${TIERS[p.t]}`;
  // the buttons this phone or computer will have are known already, so the row keeps its size while the picture is made
  $("#shGo").hidden = !navigator.share;
  $("#shSave").hidden = TOUCH;
  SH.hidden = false;
  $("#shClose").focus({ preventScroll: true });
  SH.classList.add("making");
  // the card itself shows at once while its picture is made, and the card view's words under the sheet are hidden
  $("#share .shprev")?.remove();
  // (a copy of the card view's card when it is open on this pedal, so nothing is drawn twice)
  const pv = document.createElement("div"),
    shown =
      (insp.id === id && ICARD && ICARD.querySelector(".card")) ||
      gridCard(id) ||
      [...document.querySelectorAll("#revealWrap .face.front .card")].find(
        c => c.querySelector(".nm")?.textContent === p.n
      );
  pv.className = "shprev";
  pv.setAttribute("aria-hidden", "true");
  // with no card on screen to copy, the soft light sweep alone shows while the picture is made
  if (shown) pv.append(shown.cloneNode(true));
  pv.firstChild?.classList.remove("asleep");
  img.before(pv);
  document.documentElement.classList.add("sharing");
  syncLock();
  $("#shHint").textContent = "Making your picture";
  try {
    const cv = await drawShare(p, best);
    const blob = await new Promise((res, rej) =>
      cv.toBlob(b => (b ? res(b) : rej(new Error("no image"))), "image/png")
    );
    if (SH.hidden || no !== shareNo) return;
    // the PNG is made once: the picture, Save and Share all use the same file
    if (sh.url) URL.revokeObjectURL(sh.url);
    sh.url = URL.createObjectURL(blob);
    img.src = sh.url;
    sh.file = new File([blob], `pedal-pull-${p.id}.png`, { type: "image/png" });
    sh.text =
      `I pulled the ${p.n} (${TIERS[p.t]}${S.owned[id].foil ? ", foil" : ""}, ${setNo(p)}) in Pedal Pull ${seasonOf(p)}` +
      `.`;
    try {
      sh.canFiles = !!(navigator.canShare && navigator.canShare({ files: [sh.file] }));
    } catch (e) {
      sh.canFiles = false;
    }
    $("#shHint").textContent = TOUCH
      ? "Press and hold the picture to save it"
      : "You can also right-click the picture to copy it";
    SH.classList.remove("making");
    $("#share .shprev")?.remove();
    buzz(8);
  } catch (e) {
    if (SH.hidden || no !== shareNo) return;
    closeShare();
    SFX.ui("no");
    toast("The picture couldn't be made just now.", { no: true });
  }
}
const TOUCH = matchMedia("(hover:none)").matches;
function closeShare() {
  if (SH.hidden) return;
  SH.hidden = true;
  document.documentElement.classList.remove("sharing");
  $("#share .shprev")?.remove();
  sh.file = null;
  if (sh.url) URL.revokeObjectURL(sh.url);
  sh.url = "";
  $("#shImg").removeAttribute("src");
  // the card view under it doesn't need the lock
  syncLock();
}
// leaving a screen by the browser's back button takes the card view and the share view with it
export function closeCardViews() {
  closeShare();
  if (IN.hidden) return;
  if (insp.from) insp.from.style.visibility = "";
  insp.from = null;
  closeInspect(false);
}
$("#shGo").addEventListener("click", async () => {
  SFX.ui("press");
  try {
    await navigator.share(sh.canFiles ? { files: [sh.file], text: sh.text } : { text: sh.text });
  } catch (e) {
    if (!e || e.name === "AbortError") return;
    SFX.ui("no");
    toast(
      TOUCH
        ? "Sharing isn't allowed in this view. Press and hold the picture to save it."
        : "Sharing isn't allowed in this view. Save the picture instead.",
      { no: true }
    );
  }
});
$("#shSave").addEventListener("click", () => {
  if (!sh.url) return;
  const a = document.createElement("a");
  a.href = sh.url;
  a.download = sh.file ? sh.file.name : "pedal-pull.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  SFX.ui("press");
});
$("#shCopy").addEventListener("click", () => {
  const ok = () => {
      SFX.ui("on");
      toast("Copied the text.");
    },
    no = () => {
      SFX.ui("no");
      toast("Copying isn't allowed in this view.", { no: true });
    };
  try {
    navigator.clipboard.writeText(sh.text).then(ok, no);
  } catch (e) {
    no();
  }
});
const leaveShare = () => {
  if (SH.hidden) return;
  SFX.ui("close");
  closeShare();
};
$("#shClose").addEventListener("click", leaveShare);
SH.querySelector(".sbg").addEventListener("click", leaveShare);
document.addEventListener(
  "keydown",
  e => {
    if (e.key === "Escape" && !SH.hidden) {
      e.stopImmediatePropagation();
      leaveShare();
    }
  },
  true
);
$("#shareBest").addEventListener("click", () => {
  const last = current[current.length - 1];
  if (last) openShare(last.id, true);
});
$("#iShare").addEventListener("click", () => {
  if (insp.id) openShare(insp.id, false);
});

/* ---------- family trees ---------- */
let curFam = P.families[0].id;
export function setCurFam(id) {
  curFam = id;
}
export function renderFamilies() {
  if (!$("#v-families").hidden) {
    bump("tree", 1, curFam);
    save();
  }
  // the keys are drawn once, like the Collection's plates, so pressing one sinks it instead of redrawing them all
  const keys = $("#fams");
  if (!keys.firstElementChild) keys.innerHTML = P.families.map(f => keyHTML(f.id, `data-f="${f.id}"`)).join("");
  P.families.forEach((f, i) => {
    const b = keys.children[i],
      all = P.pedals.filter(p => p.f === f.id),
      got = all.filter(p => S.owned[p.id]).length,
      full = got === all.length;
    b.setAttribute("aria-pressed", String(f.id === curFam));
    b.setAttribute(
      "aria-label",
      `${f.n}, ${got} of ${all.length} pedals${S.foilDone?.[f.id] ? ", foil set complete" : ""}`
    );
    b.classList.toggle("fdone", !!S.foilDone?.[f.id]);
    b.lastElementChild.textContent = full ? "\u2713" : got;
  });
  const f = famById[curFam],
    all = P.pedals.filter(p => p.f === f.id),
    have = all.filter(p => S.owned[p.id]).length,
    done = have === all.length,
    fl = famFoil(f.id);
  $("#famHead").innerHTML =
    `<div class="famtop">${headHTML(f.id, Math.round(-135 + (have / all.length) * 270))}<div><h2 class="vh">${esc(f.n)}</h2>` +
    `<p class="vh">${have} of ${all.length} found, ${fl.got} of ${fl.all} in foil</p>` +
    `<p class="muted famblurb">${esc(f.place)}. ${esc(f.blurb)}</p><p class="small muted famfoil">` +
    (fl.got === fl.all
      ? "Foil set complete: every pedal here is foil."
      : `Foil set: ${fl.got} of ${fl.all}. Finish it in foil for ${FOIL_BONUS} more boxes.`) +
    `</p></div></div>` +
    (done
      ? `<div class="story"><h3 style="margin-bottom:8px">The full story</h3><p style="margin:0">${esc(f.story)}` +
        `</p></div>`
      : `<div class="story"><b>The family story unlocks when the tree is complete.</b> <span class="muted">Finishing it also adds ${famBonus(f.id)}` +
        ` boxes.</span></div>`);
  const [count, foil] = $("#famHead").querySelectorAll(".fhead .tape");
  count.textContent = (done ? "\u2713 " : "") + `${have}/${all.length}`;
  foil.textContent = fl.got ? (fl.got === fl.all ? "Foil set" : `Foil ${fl.got}/${fl.all}`) : "";
  const node = id => {
    const p = byId[id],
      own = !!S.owned[id],
      ch = (kids[id] || []).slice().sort((a, b) => (byId[a].y || 9999) - (byId[b].y || 9999));
    const fo = own && S.owned[id].foil;
    return (
      `<li><button class="node t${p.t}${own ? "" : " miss"}${fo ? " foiled" : ""}" data-id="${id}` +
      `">${art(p, !own)}<span><b>${esc(sayName(p))}</b>${fo ? ` <span class="ftag">Foil</span>` : ""}` +
      `<br><span class="rel">${secret(p) ? era(p) : esc(p.yr) + (p.r ? " · " + esc(p.r) : "")} · ${TIERS[p.t]}` +
      `</span></span></button>` +
      (ch.length ? `<ul>${ch.map(node).join("")}</ul>` : "") +
      `</li>`
    );
  };
  // drawn again only when something in it changed, so closing a pedal's page doesn't blink the whole tree
  const now =
      curFam + (S.spoilerFree ? "|s" : "") + all.map(p => (S.owned[p.id] ? (S.owned[p.id].foil ? 2 : 1) : 0)).join(""),
    tree = $("#tree");
  if (tree.dataset.now === now) return;
  tree.innerHTML = node(f.root);
  tree.dataset.now = now;
}
$("#fams").addEventListener("click", e => {
  const b = e.target.closest("[data-f]");
  if (b) {
    curFam = b.dataset.f;
    SFX.stomp();
    renderFamilies();
  }
});
$("#tree").addEventListener("click", e => {
  const b = e.target.closest("[data-id]");
  if (!b) return;
  SFX.ui("open");
  openEntry(b.dataset.id);
});
