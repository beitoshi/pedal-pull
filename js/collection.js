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
import { art, card, cardArt, famColour, famLabel, scene, setNo, WIDE } from "./pedal-art.js";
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
/* The share picture is the card as it is printed in the app: the name in its ink strip (the family's ink for a
   common, black for uncommons and rares, brushed silver for an epic, black with the name in gold foil for a legendary), the family's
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
let grainImg = null;
const loadGrain = () =>
  (grainImg ||= new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    setTimeout(() => res(null), 1500); // never hold the picture up for the grain: draw without it
    im.src = "data:image/png;base64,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";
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
    grainP = loadGrain(),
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
  } else x.fillStyle = t === 0 ? mixHex(fc, SHARE_KEY, 0.5) : SHARE_KEY;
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
  lines.forEach((l, i) => x.fillText(l, cx + (t >= 4 ? 12 : 10) * K, cy + 7.5 * K + (i + 0.8) * lh));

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
