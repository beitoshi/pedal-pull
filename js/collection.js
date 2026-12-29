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
import { art, card, cardArt, edgeColour, famColour, mapleCut, plateYear, scene, setNo, WIDE } from "./pedal-art.js";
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
    grainP = loadImg("data:image/png;base64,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"),
    stripP =
      t < 4
        ? loadImg(["data:image/webp;base64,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", "data:image/webp;base64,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", "data:image/webp;base64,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", "data:image/webp;base64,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"][t])
        : null,
    engraveP = t === 3 ? loadImg("data:image/webp;base64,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") : null,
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
  x.font = `800 ${Math.round(15 * K)}px ${disp}`;
  x.fillText(plateYear(p), cx + cw - side, py + 19 * K - up);
  // the set number in a crooked stamp. The family's name stays off: beside the longer rarities there is no room for it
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
