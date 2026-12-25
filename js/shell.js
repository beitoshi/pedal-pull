/* Pedal Pull: the parts around every screen.
   Tabs, the foil shine that follows your thumb or the phone's tilt, the light and dark button,
   and the first-visit welcome. */
import { $, fresh, KEY, navDot, note, P, S, save, setState, stats, syncLock, toast, today } from "./core.js";
import { SFX } from "./sound.js";
import { boxbtn, renderPacks, renderSeason, RM } from "./box.js";
import { closeCardViews, renderCollection, renderFamilies, renderShelf } from "./collection.js";
import { renderChallenges, renderPlay, rotDot } from "./challenges.js";
import { renderPicks } from "./picks.js";

/* ---------- shell ---------- */
document.addEventListener("pointermove", e => {
  if (e.pointerType === "touch") return; // fingers use the gentler drag below
  const f = e.target.closest && e.target.closest(".foil");
  if (!f) return;
  const r = f.getBoundingClientRect();
  f.style.setProperty("--fx", Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)) + "%");
  f.style.setProperty("--fy", ((e.clientY - r.top) / r.height) * 100 + "%");
});
/* on a phone, holding a finger on a foil card and sliding it moves the shine; letting go glides the shine back
   and the slow sweep starts again. The shine moves a little less than the finger (FOIL_GAIN) and glides after it
   (FOIL_EASE). */
const FOIL_GAIN = 0.6,
  FOIL_EASE = 0.2;
let foilDrag = null,
  foilRaf = 0,
  foilNoClick = 0;
const foilNow = f => {
  const bp = getComputedStyle(f, "::after").backgroundPosition.split(" ").map(parseFloat);
  return { x: isNaN(bp[0]) ? 50 : bp[0], y: isNaN(bp[1]) ? 50 : bp[1] };
};
const foilDone = d => {
  d.f.classList.remove("touched");
  d.f.style.removeProperty("--fx");
  d.f.style.removeProperty("--fy");
  if (foilDrag === d) foilDrag = null;
};
const foilStep = () => {
  foilRaf = 0;
  const d = foilDrag;
  if (!d) return;
  const dx = d.tx - d.x,
    dy = d.ty - d.y;
  d.x += dx * FOIL_EASE;
  d.y += dy * FOIL_EASE;
  d.f.style.setProperty("--fx", d.x.toFixed(2) + "%");
  d.f.style.setProperty("--fy", d.y.toFixed(2) + "%");
  if (!d.down && Math.abs(dx) + Math.abs(dy) < 0.6) {
    foilDone(d);
    return;
  } // back home: the sweep picks up from its start
  foilRaf = requestAnimationFrame(foilStep);
};
document.addEventListener(
  "touchstart",
  e => {
    const f = e.target.closest && e.target.closest(".foil"),
      t = e.target.closest && e.target.closest("#inspect") ? null : e.touches[0];
    if (!f || !t) return;
    const r = f.getBoundingClientRect();
    if (!r.width) return;
    if (foilDrag && foilDrag.f !== f) foilDone(foilDrag);
    const sweeping = getComputedStyle(f, "::after").animationName !== "none" && !f.classList.contains("touched");
    const at = foilDrag && foilDrag.f === f ? { x: foilDrag.x, y: foilDrag.y } : foilNow(f);
    f.classList.add("touched");
    // where the shine rests when nobody touches it: the sweep's first frame, or the middle when there is no sweep
    const home = foilDrag && foilDrag.f === f ? foilDrag.home : sweeping ? { x: 0, y: 30 } : { x: 50, y: 50 };
    // a press brings the shine to the middle of the card, so a slide either way has room to move it
    const mid = { x: 44, y: 50 };
    foilDrag = {
      f,
      home,
      w: r.width,
      h: r.height,
      sx: t.clientX - r.left,
      sy: t.clientY - r.top,
      moved: false,
      ox: mid.x,
      oy: mid.y,
      x: at.x,
      y: at.y,
      tx: mid.x,
      ty: mid.y,
      down: true
    };
    if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
  },
  { passive: true }
);
document.addEventListener(
  "touchmove",
  e => {
    const d = foilDrag,
      t = e.touches[0];
    if (!d || !d.down || !t) return;
    const clamp = v => Math.max(-30, Math.min(130, v)); // past either end the shine slides off the card
    // measure the finger against the card as it is now, so a scroll that carries the card along doesn't count as a
    // slide
    const r = d.f.getBoundingClientRect(),
      mx = t.clientX - r.left - d.sx,
      my = t.clientY - r.top - d.sy;
    if (Math.abs(mx) + Math.abs(my) > 10) d.moved = true;
    d.tx = clamp(d.ox + (mx / d.w) * 100 * FOIL_GAIN);
    d.ty = clamp(d.oy + (my / d.h) * 100 * FOIL_GAIN);
    if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
  },
  { passive: true }
);
// a slide over a foil card is for the shine, so it doesn't also open the card
document.addEventListener(
  "click",
  e => {
    if (Date.now() < foilNoClick && e.target.closest && e.target.closest(".foil")) {
      e.stopPropagation();
      e.preventDefault();
    }
    foilNoClick = 0;
  },
  true
);
const foilLeave = () => {
  const d = foilDrag;
  if (!d || !d.down) return;
  d.down = false;
  if (d.moved) foilNoClick = Date.now() + 600;
  d.tx = d.home.x;
  d.ty = d.home.y;
  if (!foilRaf) foilRaf = requestAnimationFrame(foilStep);
};
document.addEventListener("touchend", foilLeave, { passive: true });
// While a sheet (a dialog) or the share view is open, a drag must not move the page behind it. iPhone Safari scrolls
// the page through a backdrop, or through a sheet that is already at its top or bottom, even though the sheet says
// overscroll-behavior:contain. So a finger that moves is let through only when it would scroll something inside the
// sheet that still has room to go that way; otherwise the move is stopped. The page's layout isn't touched (see the
// card view in collection.js for why).
const lockTouch = { y: 0, x: 0 };
const layerOpen = () => document.querySelector("dialog[open]") || ($("#share") && !$("#share").hidden);
document.addEventListener(
  "touchstart",
  e => {
    const t = e.touches[0];
    if (t) ((lockTouch.y = t.clientY), (lockTouch.x = t.clientX));
  },
  { passive: true }
);
document.addEventListener(
  "touchmove",
  e => {
    if (!layerOpen() || e.touches.length > 1) return;
    const t = e.touches[0],
      dy = lockTouch.y - t.clientY,
      dx = lockTouch.x - t.clientX;
    lockTouch.y = t.clientY;
    lockTouch.x = t.clientX;
    for (let el = e.target; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      const cs = getComputedStyle(el);
      if (Math.abs(dy) >= Math.abs(dx)) {
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return;
        }
      } else if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) {
        if (dx > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0) return;
      }
      if (el.tagName === "DIALOG" || el.id === "share") break;
    }
    if (e.cancelable) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener("touchcancel", foilLeave, { passive: true });
/* foil follows the phone's tilt where the phone shares it; elsewhere it sweeps slowly by itself. Only the foil cards on
   screen are moved, looked up a few times a second, so a full Collection stays smooth. */
let tiltRaf = 0,
  tilt = null,
  tiltFoils = [],
  tiltSeen = 0;
const tiltOn = () => document.documentElement.classList.contains("tilt");
addEventListener("deviceorientation", e => {
  if (e.gamma == null || e.beta == null) return;
  if (!tiltOn()) {
    document.documentElement.classList.add("tilt");
    const b = $("#tiltBtn");
    if (b) b.closest(".tiltask").remove();
    tiltRow();
  }
  tilt = { x: Math.max(0, Math.min(100, 50 + e.gamma * 1.6)), y: Math.max(0, Math.min(100, 50 + (e.beta - 45) * 1.6)) };
  if (tiltRaf) return;
  tiltRaf = requestAnimationFrame(now => {
    tiltRaf = 0;
    if (now - tiltSeen > 250) {
      tiltSeen = now;
      tiltFoils = [...document.querySelectorAll(".foil")].filter(f => {
        const r = f.getBoundingClientRect();
        return r.width && r.bottom > 0 && r.top < innerHeight;
      });
    }
    for (const f of tiltFoils) {
      f.style.setProperty("--fx", tilt.x + "%");
      f.style.setProperty("--fy", tilt.y + "%");
    }
  });
});
/* iPhone shares tilt only after the person allows motion access, and only when asked from a tap. Settings always has a
   row for it there; Collection offers it once, to a player with a foil card. */
const TILT_BUTTON = true;
const tiltAskable = () =>
  TILT_BUTTON &&
  typeof DeviceOrientationEvent !== "undefined" &&
  typeof DeviceOrientationEvent.requestPermission === "function";
const foilCount = () => Object.values(S.owned).filter(o => o.foil).length;
export const needsTiltAsk = () => tiltAskable() && !tiltOn() && !S.tiltOk && foilCount() > 0;
function tiltRow() {
  $("#tiltSet").hidden = !tiltAskable();
  $("#tiltVal").textContent = tiltOn() ? "On" : "Turn on";
}
// an iPhone forgets the answer when the app is closed, so a player who said yes is asked again from their first tap on
// a foil card
let tiltWoken = false;
export function wakeTilt() {
  if (tiltWoken || S.tiltOk !== "granted" || tiltOn() || !tiltAskable()) return;
  tiltWoken = true;
  DeviceOrientationEvent.requestPermission().catch(() => {});
}
export async function askTiltPermission() {
  let r = "blocked";
  try {
    r = await DeviceOrientationEvent.requestPermission();
  } catch (e) {}
  // a yes counts once the phone really sends its tilt
  if (r === "granted") await new Promise(res => setTimeout(res, 1000));
  if (tiltOn()) {
    S.tiltOk = "granted";
    toast(
      "Tilt shine is on. Tilt your phone over a foil card." +
        (foilCount() ? "" : " You don't have one yet: about 1 pull in 12 is foil.")
    );
  } else {
    S.tiltOk = r === "denied" ? "denied" : "unsupported";
    toast(
      r === "denied"
        ? "Motion access was turned down, so foil cards keep their slow shimmer."
        : "Your phone isn't sharing its tilt, so foil cards keep their slow shimmer."
    );
  }
  save();
  tiltRow();
  if (!$("#v-collection").hidden) renderShelf();
}
$("#tiltSet").addEventListener("click", () => {
  SFX.click();
  if (tiltOn()) toast("Tilt shine is on. Tilt your phone over a foil card.");
  else askTiltPermission();
});
tiltRow();
$("#mute").addEventListener("click", () => {
  S.mute = !S.mute;
  save();
  if (!S.mute) SFX.click();
});
/* Light and dark switch: tap to go System, Light, Dark and round again. Kept on this device, apart from
   the save, so starting over as a new player keeps your look. The work is done by the small script in
   index.html. */
const THEMES = ["system", "light", "dark"];
const THEME_TXT = { system: "same as your phone", light: "light", dark: "dark" };
const THEME_ICON = {
  system: `<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>`,
  light:
    `<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 ` +
    `5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>`,
  dark: `<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>`
};
function themeBtn() {
  const b = $("#theme");
  if (!b || !window.PP_THEME) return;
  const t = window.PP_THEME.get();
  b.querySelector("svg").innerHTML = THEME_ICON[t];
  b.setAttribute("aria-label", `Look: ${THEME_TXT[t]}. Tap to change`);
  b.title = `Look: ${THEME_TXT[t]}`;
  const tx = $("#themeTxt");
  if (tx) tx.textContent = THEME_TXT[t][0].toUpperCase() + THEME_TXT[t].slice(1);
}
/* the gear in the top bar opens the settings sheet: look, sound, the odds, a backup of the save (backup.js), and about
   and credits. About and credits shows the footer's words, read fresh each time so the save note is current. */
$("#gear").addEventListener("click", () => {
  const ab = $("#aboutText"),
    ft = document.querySelector("footer .wrap");
  if (ab && ft) ab.innerHTML = ft.innerHTML;
  const d = $("#settings");
  d.classList.remove("leaving");
  if (d.open) return;
  try {
    d.showModal();
  } catch (e) {
    d.setAttribute("open", "");
  }
  d.scrollTop = 0;
});
$("#theme").addEventListener("click", () => {
  if (!window.PP_THEME) return;
  const next = THEMES[(THEMES.indexOf(window.PP_THEME.get()) + 1) % THEMES.length];
  window.PP_THEME.set(next);
  themeBtn();
  SFX.click();
  toast(next === "system" ? "The look now follows your phone." : `Pedal Pull now stays ${next}.`);
});
themeBtn();
const VIEWS = [
  "packs",
  "collection",
  "families",
  "picks",
  "board",
  "play",
  "battle",
  "gigs",
  "crate",
  "mystery",
  "challenges"
];
const NAV_OF = {
  families: "collection",
  picks: "collection",
  battle: "play",
  gigs: "play",
  crate: "play",
  mystery: "play"
}; // views that live under another tab
const seg = $(".seg"),
  lens = $(".lens");
function moveLens() {
  const a = seg.querySelector("[aria-current=page]");
  if (!a) return;
  const moved = lens.style.width && lens.dataset.at !== a.getAttribute("href");
  lens.dataset.at = a.getAttribute("href");
  if (moved) {
    lens.classList.add("moving");
    clearTimeout(moveLens.t);
    moveLens.t = setTimeout(() => lens.classList.remove("moving"), 360);
  }
  lens.style.width = a.offsetWidth + "px";
  lens.style.transform = `translateX(${a.offsetLeft}px)`;
  if (lens.classList.contains("instant"))
    requestAnimationFrame(() => requestAnimationFrame(() => lens.classList.remove("instant")));
  const nav = seg.parentElement;
  if (nav.scrollWidth > nav.clientWidth)
    nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
}
// the lettering arrives after the first drawing and changes the words' widths
const refitLens = () => {
  lens.classList.add("instant");
  moveLens();
};
if (document.fonts) {
  document.fonts.ready.then(refitLens);
  document.fonts.addEventListener?.("loadingdone", refitLens);
}
// the bar's own width also changes when the window does, or when a long page brings in a scroll bar
new ResizeObserver(refitLens).observe(seg);
/* each screen opens at its top, so a tab never lands part way down the page (or on an anchor with the same name as
   the screen); Collection alone comes back to where you left it, as a shelf you browse. */
let lastView,
  drawnDay = today();
const SCROLL = {};
export function renderView() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "packs";
  const changed = v !== lastView;
  drawnDay = today();
  if (changed && lastView) SCROLL[lastView] = scrollY;
  if (changed && lastView) $("#v-packs").classList.remove("first");
  for (const x of VIEWS) $("#v-" + x).hidden = x !== v;
  // the Boxes screen fits one phone screen, so its footer moves into the settings sheet there (css/3-shell.css)
  document.documentElement.classList.toggle("homeon", v === "packs");
  syncLock();
  const tab = NAV_OF[v] || v;
  document.querySelectorAll("nav a").forEach(a => {
    if (a.getAttribute("href") === "#" + tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.querySelectorAll(".colseg a").forEach(a => {
    if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  moveLens();
  if (v === "packs" && $("#revealWrap").hidden) renderPacks();
  if ($("#welcome").open && (S.welcomed || S.opened)) $("#welcome").close();
  if (v === "collection") renderCollection();
  if (v === "families") renderFamilies();
  if (v === "picks") renderPicks();
  if (v === "challenges") renderChallenges();
  if (v === "play") renderPlay();
  if (v === "gigs" && window.renderGigs) window.renderGigs();
  if (v === "crate" && window.renderCrate) window.renderCrate();
  if (v === "mystery" && window.renderMystery) window.renderMystery();
  if (v === "battle" && window.renderBattle) window.renderBattle();
  if (v === "board" && window.renderBoard) window.renderBoard();
  stats();
  navDot();
  rotDot();
  renderSeason();
  if (changed) {
    scrollTo({ top: v === "collection" ? SCROLL[v] || 0 : 0, behavior: "instant" });
    lastView = v;
  }
}
window.addEventListener("hashchange", () => {
  // a sheet belongs to the screen it was opened on, so going back takes it away too (one that is already closing
  // finishes by itself, and the welcome is looked after by renderView)
  document.querySelectorAll("dialog[open]:not(#welcome):not(.leaving)").forEach(d => d.close());
  closeCardViews();
  renderView();
});
/* An app left open overnight: when the day has changed, the screens that show today's things are drawn again. A game
   in progress is left alone; each one looks after its own new day. */
function newDay() {
  if (document.hidden || today() === drawnDay) return;
  const v = lastView;
  if (
    /^(packs|challenges|play|gigs)$/.test(v) ||
    (/^(crate|mystery)$/.test(v) && !document.body.matches(".cdon,.mpon"))
  )
    renderView();
  else rotDot();
}
setInterval(newDay, 15000);
document.addEventListener("visibilitychange", newDay);
// tapping the tab you are on takes that screen back to its top
document.querySelectorAll("nav a, .colseg a").forEach(a =>
  a.addEventListener("click", () => {
    if (a.getAttribute("href") === "#" + lastView && scrollY) scrollTo({ top: 0, behavior: "smooth" });
  })
);

/* First visit welcome: shown once, to a player who has never opened a box.
   start.js calls it a moment after the first screen is drawn. */
export function maybeWelcome() {
  const dlg = $("#welcome"),
    need = !S.welcomed && !S.opened;
  if (!need) {
    if (dlg.open) dlg.close();
    return;
  }
  if (dlg.open || $("#v-packs").hidden || !$("#revealWrap").hidden) return;
  $("#wCount").textContent = `${P.pedals.length} pedals across ${P.families.length} families`;
  dlg.classList.toggle("in", !RM.matches);
  dlg.showModal();
  try {
    $("#wGo").focus({ preventScroll: true });
  } catch (e) {}
}
function closeWelcome() {
  const dlg = $("#welcome");
  if (!dlg.open) return;
  S.welcomed = true;
  save();
  SFX.click();
  const done = () => {
    dlg.classList.remove("leaving");
    dlg.close();
    if (!RM.matches) {
      boxbtn.classList.remove("nudge");
      void boxbtn.offsetWidth;
      boxbtn.classList.add("nudge");
      setTimeout(() => boxbtn.classList.remove("nudge"), 1400);
    }
    $("#packHint").classList.add("lit");
    setTimeout(() => $("#packHint").classList.remove("lit"), 4000);
  };
  if (RM.matches) done();
  else {
    dlg.classList.add("leaving");
    setTimeout(done, 260);
  }
}
$("#wGo").addEventListener("click", closeWelcome);
$("#welcome").addEventListener("cancel", e => {
  e.preventDefault();
  closeWelcome();
});
