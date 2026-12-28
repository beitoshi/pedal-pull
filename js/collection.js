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
  syncLock,
  TIERS,
  toast,
  shortName
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, card, cardArt, famColour, famLabel, mapleCut, scene, setNo, WIDE } from "./pedal-art.js";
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
      (!q || plain(p.n + " " + p.m).includes(q))
  );
  const yr = p => p.y || 9999;
  const sorters = {
    fam: (a, b) => famOrder[a.f] - famOrder[b.f] || yr(a) - yr(b),
    year: (a, b) => yr(a) - yr(b),
    tier: (a, b) => b.t - a.t || yr(a) - yr(b),
    name: (a, b) => a.n.localeCompare(b.n)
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
  if (casc) void G.offsetWidth;
  placeGrid(G, list, at);
  if (casc && list.length) {
    G.classList.add("cascade");
    SFX.fan(true);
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
   changes (owned, copies, foil, the new dot, wear). A filter or a search only puts the kept buttons in order. */
const gridCache = new Map();
// rows always ready past the screen's edges; screens to get ready ahead, and to keep; cards added in one frame
const NEAR = { row: 1, ahead: 1.25, keep: 2.5, step: 1 };
const gridKey = p => {
  const o = S.owned[p.id],
    n = o?.n || 0;
  return `${o ? 1 : 0}|${n}|${o?.foil ? 1 : 0}|${o?.nw ? 1 : 0}|${n >= 5 && !(S.clean && S.clean[p.id]) ? 1 : 0}`;
};
const gridStyle = i => `border:0;background:none;padding:0;--i:${Math.min(i, 24)}`;
function gridHTML(p, i) {
  const nw = !!S.owned[p.id]?.nw,
    n = S.owned[p.id]?.n || 0,
    // duplicates stand as a small stack: one card behind for a second copy, two for three or more
    stk = n > 1 ? (n > 2 ? `<i class="stk s2 t${p.t}"></i>` : "") + `<i class="stk s1 t${p.t}"></i>` : "";
  return (
    `<button class="cardbtn" data-id="${p.id}" style="${gridStyle(i)}` +
    `" aria-label="${esc(p.n)}${nw ? ", new" : ""}${n > 1 ? `, ${n} copies` : ""}">${stk}</button>`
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
  if (c && !c.card) [c.card] = fromHTML(card(c.p, { count: true, dot: !!S.owned[id]?.nw }));
  return c?.card;
}
function cardIn(b, still) {
  const c = gridCard(b.dataset.id);
  if (c.parentNode === b) return;
  if (still && c.classList.contains("foil")) rest(c);
  b.append(c);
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
    if (has && d > far && (IN.hidden || c.card !== insp.from)) c.card.remove();
    else if (!has && d <= NEAR.row) cardIn(b, true);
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
  $("#iName").textContent = [shortName(p), TIERS[p.t], p.y].filter(Boolean).join(" · ");
  $("#iHint").classList.toggle("tip", p.t >= 4 && !S.tips.hold);
  $("#iHint").textContent =
    p.t >= 4 ? "Drag to turn it. Press and hold to switch it on" : "Drag the card to turn it in the light";
  // the card view no longer locks the page's scrolling (html.locked). On iPhone that lock laid the page out
  // differently under the view, so closing it showed a jumbled page and flew the card to the wrong place. The view
  // stops scrolling itself.
  IN.hidden = false;
  SFX.play("takeout", { gain: 0.25 });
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
  else if (from) SFX.next();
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
/* The share picture is the card as it is printed in the app: the name on its strip (a sunburst for a
   common, amp tweed for an uncommon and flame maple for a rare, all three in the family's colour, brushed silver for an epic, black with the name in gold foil for a legendary), the family's
   printed stock with the pedal and its hard shadow, paper grain, and the cream plate with the rarity, its printed
   squares, the year and the red stamped set number. It sits on dark tolex under a warm light, like a card held up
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
    grainP = loadImg("data:image/png;base64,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"),
    stripP = t < 3 ? loadImg(["data:image/webp;base64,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", "data:image/webp;base64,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", "data:image/webp;base64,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"][t]) : null,
    disp = `"Big Shoulders Display","Libre Franklin",system-ui,sans-serif`,
    sans = `"Libre Franklin",system-ui,sans-serif`,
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
  const lines = wrapText(x, p.n.toUpperCase(), cw - 20 * K, 2),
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
  // the pedal, with its hard printed shadow to the right (lit from the left)
  const ps = t >= 4 ? Math.min(cw, ah) : Math.min(cw * 0.84, ah);
  // the drawing becomes one flat picture first: Safari gives every line of a drawing its own shadow, which printed the
  // pedal's lettering twice
  const flat = document.createElement("canvas");
  flat.width = flat.height = Math.ceil(ps);
  flat.getContext("2d").drawImage(await artP, 0, 0, flat.width, flat.height);
  x.save();
  x.shadowColor = "rgba(21,17,13,.26)";
  x.shadowOffsetX = 5 * K;
  x.shadowOffsetY = 3 * K;
  x.drawImage(flat, W / 2 - ps / 2, ay + (ah - ps) / 2, ps, ps);
  x.restore();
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

  // the name strip
  if (t === 3) {
    g = x.createLinearGradient(cx, cy, cx + cw, cy + sh);
    [
      [0, "#d9dde2"],
      [0.45, "#9aa0a8"],
      [0.55, "#c3c8ce"],
      [1, "#848a92"]
    ].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g;
  } else if (t >= 4) {
    x.fillStyle = GOLD_STOCK;
  } else x.fillStyle = mixHex(fc, "#ffffff", 0.96);
  x.fillRect(cx, cy, cw, sh);
  if (t === 3) {
    // brushed: fine hairlines across the silver
    x.save();
    x.globalAlpha = 0.08;
    x.strokeStyle = "#fff";
    x.lineWidth = 1;
    for (let yy = cy + 2; yy < cy + sh; yy += 3) {
      x.beginPath();
      x.moveTo(cx, yy);
      x.lineTo(cx + cw, yy - 18);
      x.stroke();
    }
    x.restore();
  }
  if (t < 3) {
    // the sunburst, the tweed or the maple, layer by layer as in css/4-cards.css
    const pic = await stripP,
      shade = (a, b, end) => {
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
      shade(0.54, 0.46, 0.96);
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
      shade(0.34, 0.2, 0.88);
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
  } else x.fillStyle = t === 3 ? SHARE_KEY : SHARE_PAPER;
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.font = `800 ${Math.round(15 * K)}px ${disp}`;
  if (t < 3) {
    x.shadowColor = `rgba(21,17,13,${t ? 0.85 : 0.6})`;
    x.shadowBlur = 10;
  }
  const print = () =>
    lines.forEach((l, i) => x.fillText(l, cx + (t >= 4 ? 12 : 10) * K, cy + 7.5 * K + (i + 0.8) * lh));
  print();
  if (t === 1 || t === 2) print(); // twice, for a deeper shade round the letters: the weave and the wood behind them have light bands
  x.shadowColor = "transparent";
  x.shadowBlur = 0;

  // the cream plate, printed in the key ink; a legendary's is black, printed in gold
  const py = cy + ch - plateH;
  x.fillStyle = t >= 4 ? GOLD_STOCK : SHARE_PAPER;
  x.fillRect(cx, py, cw, plateH);
  x.fillStyle = t >= 4 ? "#c58f36" : SHARE_KEY;
  x.fillRect(cx, py, cw, 1.5 * K);
  if (t >= 4) x.fillStyle = GOLD_INK;
  // a legendary's print keeps clear of its frame
  const up = t >= 4 ? 2 * K : 0,
    side = t >= 4 ? 12 * K : 10 * K;
  const base = py + plateH / 2 + 4 * K - up;
  x.font = `800 ${Math.round(9.5 * K)}px ${sans}`;
  spacing("2px");
  const tier = TIERS[t].toUpperCase(),
    tw = x.measureText(tier).width;
  x.fillText(tier, cx + side, base);
  spacing("0px");
  for (let i = 0; i <= t; i++) x.fillRect(cx + side + tw + 5 * K + i * 6 * K, base - 6.4 * K, 4 * K, 4 * K);
  x.textAlign = "right";
  x.font = `800 ${Math.round(15 * K)}px ${disp}`;
  if (p.y) x.fillText(String(p.y), cx + cw - side, py + 19 * K - up);
  // the family, then the set number in a crooked red stamp
  x.font = `600 ${Math.round(9 * K)}px ${sans}`;
  x.fillStyle = t >= 4 ? "rgba(243,220,160,.8)" : "rgba(21,17,13,.66)";
  const sno = setNo(p);
  x.save();
  x.font = `800 ${Math.round(8.5 * K)}px ${sans}`;
  spacing("2px");
  const nw = x.measureText(sno).width + 6 * K,
    nh = 12 * K,
    nx = cx + cw - side - nw,
    ny = py + 24 * K - up;
  x.translate(nx + nw / 2, ny + nh / 2);
  x.rotate((-2.5 * Math.PI) / 180);
  x.globalAlpha = 0.88;
  x.strokeStyle = x.fillStyle = t >= 4 ? GOLD_INK : "#b23a26";
  x.lineWidth = K;
  x.strokeRect(-nw / 2, -nh / 2, nw, nh);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(sno, 0, 1.5);
  x.restore();
  x.textAlign = "right";
  x.textBaseline = "middle";
  x.fillText(famLabel(p), nx - 4 * K, ny + nh / 2 + 1);
  x.textBaseline = "alphabetic";
  x.restore();

  // the card's edge: a thin dark line, silver for an epic, gold for a legendary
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
  x.lineWidth = t === 3 ? 6 : 3;
  x.strokeStyle = t >= 4 ? "#6b4412" : t === 3 ? "#b9bec5" : "rgba(0,0,0,.45)";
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
    toast("The picture couldn't be made just now.");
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
        : "Sharing isn't allowed in this view. Save the picture instead."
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
      toast("Copied the text");
    },
    no = () => {
      SFX.ui("no");
      toast("Copying isn't allowed in this view.");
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
      `">${art(p, !own)}<span><b>${esc(p.n)}</b>${fo ? ` <span class="ftag">Foil</span>` : ""}` +
      `<br><span class="rel">${esc(p.yr)}${p.r ? " · " + esc(p.r) : ""} · ${TIERS[p.t]}` +
      `</span></span></button>` +
      (ch.length ? `<ul>${ch.map(node).join("")}</ul>` : "") +
      `</li>`
    );
  };
  // drawn again only when something in it changed, so closing a pedal's page doesn't blink the whole tree
  const now = curFam + all.map(p => (S.owned[p.id] ? (S.owned[p.id].foil ? 2 : 1) : 0)).join(""),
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
