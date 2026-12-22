/* Pedal Pull: the Collection tab.
   The card grid, the showcase shelf, the big card view, the share picture and the family trees. */
import {
  $,
  byId,
  esc,
  famBonus,
  famById,
  FOIL_BONUS,
  kids,
  markSeen,
  navDot,
  P,
  S,
  save,
  seasonOf,
  TIERS,
  toast
} from "./core.js";
import { buzz, SFX } from "./sound.js";
import { art, card, scene, setNo } from "./pedal-art.js";
import { allFoils, burst, current, famFoil, FD, RM, RW, TIMING } from "./box.js";
import { bump } from "./challenges.js";
import { openEntry } from "./pedal-page.js";
import { askTiltPermission, needsTiltAsk } from "./shell.js";

/* ---------- collection ---------- */
$("#ff").innerHTML =
  `<option value="">All families</option>` +
  P.families.map(f => `<option value="${f.id}">${esc(f.n)}</option>`).join("");
$("#ft").innerHTML =
  `<option value="">All tiers</option>` + TIERS.map((t, i) => `<option value="${i}">${t}</option>`).join("");
export const famOrder = Object.fromEntries(P.families.map((f, i) => [f.id, i]));
export function renderCollection(cascade) {
  const q = $("#fq").value.trim().toLowerCase(),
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
      (!q || (p.n + " " + p.m).toLowerCase().includes(q))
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
  G.innerHTML = list.length
    ? list
        .map((p, i) => {
          const nw = !!S.owned[p.id]?.nw,
            n = S.owned[p.id]?.n || 0,
            // duplicates stand as a small stack: one card behind for a second copy, two for three or more
            stk = n > 1 ? (n > 2 ? `<i class="stk s2 t${p.t}"></i>` : "") + `<i class="stk s1 t${p.t}"></i>` : "";
          return (
            `<button class="cardbtn" data-id="${p.id}" style="border:0;background:none;padding:0;--i:${Math.min(i, 24)}` +
            `" aria-label="${esc(p.n)}${nw ? ", new" : ""}${n > 1 ? `, ${n} copies` : ""}">${stk}${card(p, { count: true, dot: nw })}</button>`
          );
        })
        .join("")
    : `<p class="muted">No pedals match these filters.</p>`;
  if (casc && list.length) {
    G.classList.add("cascade");
    SFX.fan();
    clearTimeout(G._ct);
    G._ct = setTimeout(() => G.classList.remove("cascade"), 24 * 30 + 900);
  }
  navDot();
}
// filters re-deal the grid with a quick cascade of flips; typing in the search box stays still
for (const id of ["#ff", "#ft", "#fo", "#fs"]) $(id).addEventListener("input", () => renderCollection(true));
$("#fq").addEventListener("input", () => renderCollection());
/* showcase shelf (up to three favourite pulls) and a checklist of each family's set */
export const SHOW_MAX = 3;
export const shown = () => (Array.isArray(S.show) ? S.show : []).filter(id => byId[id] && S.owned[id]);
export function renderShelf() {
  const list = shown();
  const askTilt = needsTiltAsk() ? `<button class="btn ghost small" id="tiltBtn">Turn on tilt shine</button>` : "";
  $("#shelf").innerHTML =
    `<div class="shelfhead"><h3>Showcase</h3><span class="muted small">${list.length} of ${SHOW_MAX}</span></div>` +
    (list.length
      ? `<div class="shelfrow">` +
        list
          .map(
            id =>
              `<button class="cardbtn" data-id="${id}" style="border:0;background:none;padding:0" aria-label="${esc(byId[id].n)}` +
              `">${card(byId[id])}</button>`
          )
          .join("") +
        `</div>`
      : `<p class="muted small" style="margin:0">Open a pedal you own and tap Add to showcase to put it on this shelf.</p>`) +
    (askTilt
      ? `<div class="tiltask"><p class="muted small" style="margin:0">On iPhone, foil cards ` +
        `can catch the light as you tilt your phone.</p>${askTilt}</div>`
      : "");
  $("#sets").innerHTML = P.families
    .map(f => {
      const all = P.pedals.filter(p => p.f === f.id),
        got = all.filter(p => S.owned[p.id]).length,
        done = got === all.length,
        fl = famFoil(f.id),
        fdone = fl.got === fl.all;
      return (
        `<button class="set${done ? " done" : ""}${fdone ? " fdone" : ""}" data-set="${f.id}" aria-pressed="${$("#ff").value === f.id}` +
        `">` +
        `<span class="setnm">${esc(f.n)}</span><span class="setn">${got} of ${all.length}</span>` +
        (done
          ? `<span class="setf">` +
            (fdone ? "Foil set done" : `Foil ${fl.got} of ${fl.all}`) +
            `</span><b class="setfb" style="width:${(fl.got / fl.all) * 100}%"></b>`
          : "") +
        `<i style="width:${(got / all.length) * 100}%"></i></button>`
      );
    })
    .join("");
}
$("#shelf").addEventListener("click", e => {
  if (e.target.closest("#tiltBtn")) {
    askTiltPermission();
    return;
  }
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
  SFX.click();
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
  if (!S.owned[id]) {
    openEntry(id);
    return;
  }
  markSeen(id);
  setOn(false);
  insp.id = id;
  insp.from = fromEl || null;
  insp.rx = insp.ry = insp.vx = insp.vy = insp.tx = insp.ty = 0;
  insp.t0 = performance.now();
  ICARD.innerHTML = card(p, { count: true }) + `<i class="iglare"></i><i class="iring" aria-hidden="true"></i>`;
  $("#iName").textContent = `${p.n} · ${TIERS[p.t]}`;
  $("#iHint").textContent =
    p.t >= 4 ? "Drag to turn it. Press and hold to switch it on" : "Drag the card to turn it in the light";
  // the card view no longer locks the page's scrolling (html.locked). On iPhone that lock laid the page out
  // differently under the view, so closing it showed a jumbled page and flew the card to the wrong place. The view
  // stops scrolling itself.
  IN.hidden = false;
  SFX.play("takeout", { gain: 0.4 });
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
  }
  // a light spring: quick to follow, a small overshoot when let go
  insp.vx = (insp.vx + (insp.tx - insp.rx) * 0.14) * 0.74;
  insp.vy = (insp.vy + (insp.ty - insp.ry) * 0.14) * 0.74;
  insp.rx += insp.vx;
  insp.ry += insp.vy;
  ICARD.style.setProperty("--rx", insp.rx.toFixed(2) + "deg");
  ICARD.style.setProperty("--ry", insp.ry.toFixed(2) + "deg");
  const gx = 50 + insp.ry * 2.2,
    gy = 50 - insp.rx * 2.4;
  ICARD.style.setProperty("--gx", gx.toFixed(1) + "%");
  ICARD.style.setProperty("--gy", gy.toFixed(1) + "%");
  // the shine stays inside its band, so its edges never show however far the card turns
  const f = ICARD.querySelector(".foil"),
    c01 = v => Math.max(0, Math.min(100, v));
  if (f) {
    f.style.setProperty("--fx", c01(50 + insp.ry * 1.55).toFixed(1) + "%");
    f.style.setProperty("--fy", c01(50 - insp.rx * 1.9).toFixed(1) + "%");
  }
  insp.raf = requestAnimationFrame(inspStep);
}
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
      SFX.play("shake", { gain: on ? 0.45 : 0.3 });
      SFX.click();
      if (on) {
        SFX.play("legendary", { gain: 0.55, delay: 0.1 });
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
function closeInspect(toEntry) {
  if (IN.hidden || IN.classList.contains("leaving")) return;
  const from = insp.from,
    done = () => {
      IN.hidden = true;
      IN.classList.remove("leaving");
      holdCancel();
      setOn(false);
      if (from) from.style.visibility = "";
      if (toEntry) openEntry(insp.id);
    };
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
  // stop the sway: the card eases flat while it flies home
  IN.classList.add("leaving");
  ICARD.style.setProperty("--rx", "0deg");
  ICARD.style.setProperty("--ry", "0deg");
  SFX.next();
  const dur = TIMING.inspectClose;
  // the grid card fades in underneath as the big card lands and fades out, so the two never swap with a jump
  from.style.visibility = "";
  const under = from.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], {
    duration: dur,
    easing: "linear",
    fill: "backwards"
  });
  ISTAGE.animate(
    [
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: 0.62 },
      { transform: `translate(${dx}px,${dy}px) scale(${sc})`, opacity: 0 }
    ],
    { duration: dur, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
  ).onfinish = e => {
    done();
    try {
      e.target.cancel();
      under.cancel();
    } catch (err) {}
    if (btn) requestAnimationFrame(() => btn.classList.remove("homing"));
  };
}
$("#iClose").addEventListener("click", () => closeInspect(false));
// the card view stops the page behind it from scrolling, without touching the page's own layout
IN.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
IN.addEventListener("wheel", e => e.preventDefault(), { passive: false });
$("#iRead").addEventListener("click", () => closeInspect(true));
IN.querySelector(".ibg").addEventListener("click", () => closeInspect(false));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !IN.hidden && SH.hidden) closeInspect(false);
});

/* ---------- share a pull: the card drawn as a picture you can send or save ---------- */
const SH = $("#share"),
  SHARE_TC = ["#a7abb1", "#57c26e", "#6aa0ff", "#c08cff", "#f0c14b"];
const sh = { file: null, text: "", url: "", canFiles: false };
const hexA = (h, a) => {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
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
    tc = SHARE_TC[p.t],
    gold = "#f0c14b",
    foil = !!S.owned[p.id]?.foil,
    full = p.t >= 3;
  const disp = `"Archivo","Plus Jakarta Sans",system-ui,sans-serif`,
    mono = `"JetBrains Mono",ui-monospace,monospace`,
    sans = `"Plus Jakarta Sans",system-ui,sans-serif`;
  const spacing = v => {
    if ("letterSpacing" in x) x.letterSpacing = v;
  };
  x.fillStyle = "#141210";
  x.fillRect(0, 0, W, H);
  let g = x.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, W * 0.85);
  g.addColorStop(0, hexA(tc, 0.42));
  g.addColorStop(1, hexA(tc, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  if (p.t >= 3) {
    x.save();
    x.translate(W / 2, H * 0.47);
    x.fillStyle = "rgba(255,240,200,.05)";
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(Math.cos(a) * 1400, Math.sin(a) * 1400);
      x.lineTo(Math.cos(a + 0.045) * 1400, Math.sin(a + 0.045) * 1400);
      x.closePath();
      x.fill();
    }
    x.restore();
  }
  x.textAlign = "center";
  x.fillStyle = tc;
  x.font = `700 30px ${mono}`;
  spacing("6px");
  x.fillText(best ? "MY BEST PULL" : "FROM MY COLLECTION", W / 2, 108);
  spacing("0px");
  const cw = 720,
    ch = 1008,
    cx = (W - cw) / 2,
    cy = 146,
    R = 44;
  x.save();
  x.shadowColor = hexA(tc, 0.7);
  x.shadowBlur = 90;
  rrect(x, cx, cy, cw, ch, R);
  x.fillStyle = "#24211d";
  x.fill();
  x.restore();
  x.save();
  rrect(x, cx, cy, cw, ch, R);
  x.clip();
  if (full) x.drawImage(await svgImage(scene(p), cw, ch), cx, cy, cw, ch);
  else {
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    g.addColorStop(0, "#2c2924");
    g.addColorStop(1, "#1f1c18");
    x.fillStyle = g;
    x.fillRect(cx, cy, cw, ch);
    const ax = cx + 30,
      ay = cy + 150,
      aw = cw - 60,
      ah = ch - 150 - 116;
    rrect(x, ax, ay, aw, ah, 30);
    g = x.createRadialGradient(W / 2, ay + ah * 0.45, 10, W / 2, ay + ah * 0.45, aw * 0.7);
    g.addColorStop(0, hexA(tc, 0.3));
    g.addColorStop(1, "rgba(255,255,255,.035)");
    x.fillStyle = g;
    x.fill();
  }
  const ps = full ? cw * 0.84 : cw * 0.74,
    py = full ? cy + ch * 0.53 - ps / 2 + 20 : cy + 150 + (ch - 266) / 2 - ps / 2;
  x.save();
  x.shadowColor = "rgba(0,0,0,.55)";
  x.shadowBlur = 40;
  x.shadowOffsetY = 24;
  x.drawImage(await svgImage(art(p, false), 600, 600), W / 2 - ps / 2, py, ps, ps);
  x.restore();
  if (full) {
    g = x.createLinearGradient(0, cy, 0, cy + 240);
    g.addColorStop(0, "rgba(0,0,0,.6)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(cx, cy, cw, 240);
    g = x.createLinearGradient(0, cy + ch - 200, 0, cy + ch);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.66)");
    x.fillStyle = g;
    x.fillRect(cx, cy + ch - 200, cw, 200);
  }
  if (foil) {
    x.save();
    x.globalCompositeOperation = "screen";
    g = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    [
      [0, "rgba(255,110,200,0)"],
      [0.34, "rgba(255,110,200,.22)"],
      [0.46, "rgba(255,255,255,.34)"],
      [0.54, "rgba(110,215,255,.24)"],
      [0.64, "rgba(255,235,120,.2)"],
      [0.8, "rgba(255,235,120,0)"]
    ].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g;
    x.fillRect(cx, cy, cw, ch);
    x.restore();
  }
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.fillStyle = full ? "#fff" : "#f2ede4";
  x.font = `700 54px ${disp}`;
  if (full) {
    x.shadowColor = "rgba(0,0,0,.6)";
    x.shadowBlur = 8;
  }
  wrapText(x, p.n, cw - 90, 2).forEach((l, i) => x.fillText(l, cx + 44, cy + 84 + i * 60));
  x.shadowBlur = 0;
  x.textAlign = "right";
  x.font = `600 24px ${mono}`;
  x.fillStyle = full ? "rgba(255,255,255,.8)" : "#b1a99c";
  x.fillText(setNo(p), cx + cw - 44, full ? cy + ch - 122 : cy + 188);
  const tier = TIERS[p.t].toUpperCase();
  x.font = `700 24px ${mono}`;
  spacing("2px");
  const tw = x.measureText(tier).width + 36,
    ty = cy + ch - 92;
  rrect(x, cx + 40, ty, tw, 46, 23);
  x.fillStyle = p.t >= 4 ? gold : hexA(tc, 0.2);
  x.fill();
  x.fillStyle = p.t >= 4 ? "#1c1916" : tc;
  x.textAlign = "left";
  x.fillText(tier, cx + 58, ty + 32);
  spacing("0px");
  x.textAlign = "right";
  x.font = `600 28px ${sans}`;
  x.fillStyle = full ? "rgba(255,255,255,.88)" : "#b1a99c";
  x.fillText([p.c, p.yr].filter(Boolean).join(" · "), cx + cw - 44, ty + 33);
  if (foil) {
    x.font = `700 22px ${mono}`;
    spacing("3px");
    const fw = x.measureText("FOIL").width + 30;
    const fx = cx + 40 + tw + 14;
    rrect(x, fx, ty + 4, fw, 38, 19);
    g = x.createLinearGradient(fx, 0, fx + fw, 0);
    g.addColorStop(0, "#ffb3e6");
    g.addColorStop(0.5, "#b3ecff");
    g.addColorStop(1, "#fff2a8");
    x.fillStyle = g;
    x.fill();
    x.fillStyle = "#17181a";
    x.textAlign = "left";
    x.fillText("FOIL", fx + 15, ty + 31);
    spacing("0px");
  }
  x.restore();
  rrect(x, cx, cy, cw, ch, R);
  x.lineWidth = p.t >= 4 ? 6 : 4;
  x.strokeStyle = p.t >= 4 ? gold : hexA(tc, 0.75);
  x.stroke();
  if (p.t >= 4) {
    rrect(x, cx + 10, cy + 10, cw - 20, ch - 20, R - 10);
    x.lineWidth = 2;
    x.strokeStyle = hexA(gold, 0.4);
    x.stroke();
  }
  x.textAlign = "center";
  x.fillStyle = "#f2ede4";
  x.font = `800 48px ${disp}`;
  x.fillText("Pedal Pull", W / 2, 1238);
  x.fillStyle = "#b1a99c";
  x.font = `500 28px ${sans}`;
  x.fillText(`${seasonOf(p)} · ${Object.keys(S.owned).length} of ${P.pedals.length} collected`, W / 2, 1284);
  return cv;
}
async function openShare(id, best) {
  const p = byId[id];
  if (!p || !S.owned[id]) return;
  const img = $("#shImg");
  img.removeAttribute("src");
  img.alt = `${p.n}, ${TIERS[p.t]}`;
  SH.hidden = false;
  SH.classList.add("making");
  document.documentElement.classList.add("locked");
  $("#shHint").textContent = "Making your picture";
  try {
    const cv = await drawShare(p, best);
    const blob = await new Promise((res, rej) =>
      cv.toBlob(b => (b ? res(b) : rej(new Error("no image"))), "image/png")
    );
    if (SH.hidden) return;
    sh.url = cv.toDataURL("image/png");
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
    $("#shGo").hidden = !navigator.share;
    $("#shSave").hidden = TOUCH;
    $("#shHint").textContent = TOUCH
      ? "Press and hold the picture to save it"
      : "You can also right-click the picture to copy it";
    SH.classList.remove("making");
    SFX.shimmer();
    buzz(8);
  } catch (e) {
    closeShare();
    toast("The picture couldn't be made just now.");
  }
}
const TOUCH = matchMedia("(hover:none)").matches;
function closeShare() {
  if (SH.hidden) return;
  SH.hidden = true;
  sh.file = null;
  sh.url = "";
  // the card view under it doesn't need the lock
  if (RW.hidden && FD.hidden) document.documentElement.classList.remove("locked");
}
$("#shGo").addEventListener("click", async () => {
  try {
    await navigator.share(sh.canFiles ? { files: [sh.file], text: sh.text } : { text: sh.text });
  } catch (e) {
    if (e && e.name !== "AbortError")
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
  SFX.click();
});
$("#shCopy").addEventListener("click", () => {
  const ok = () => toast("Copied the text"),
    no = () => toast("Copying isn't allowed in this view.");
  try {
    navigator.clipboard.writeText(sh.text).then(ok, no);
  } catch (e) {
    no();
  }
});
$("#shClose").addEventListener("click", closeShare);
SH.querySelector(".sbg").addEventListener("click", closeShare);
document.addEventListener(
  "keydown",
  e => {
    if (e.key === "Escape" && !SH.hidden) {
      e.stopImmediatePropagation();
      closeShare();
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
  $("#fams").innerHTML = P.families
    .map(
      f =>
        `<button data-f="${f.id}" aria-pressed="${f.id === curFam}"` +
        (S.foilDone?.[f.id] ? ` class="fdone" aria-label="${esc(f.n)}, foil set complete"` : "") +
        `>${esc(f.n)}</button>`
    )
    .join("");
  const f = famById[curFam],
    all = P.pedals.filter(p => p.f === f.id),
    have = all.filter(p => S.owned[p.id]).length,
    done = have === all.length,
    fl = famFoil(f.id);
  $("#famHead").innerHTML =
    `<div class="sechead" style="margin-top:8px"><div><h2>${esc(f.n)}</h2><p class="muted" style="margin:6px 0 0">${esc(f.place)}` +
    `. ${esc(f.blurb)}</p></div><p><b>${have}</b> of ${all.length} found</p></div>` +
    `<div class="progress" style="margin-top:10px"><i style="width:${(have / all.length) * 100}%"></i></div>` +
    `<div class="foilrow${fl.got === fl.all ? " done" : ""}"><span><b>Foil set</b> ` +
    (fl.got === fl.all ? "complete" : `${fl.got} of ${fl.all}`) +
    `</span><span class="small muted">` +
    (fl.got === fl.all ? "Every pedal here is foil." : `Finish it in foil for ${FOIL_BONUS} more boxes.`) +
    `</span><div class="progress foilbar"><i style="width:${(fl.got / fl.all) * 100}%">` +
    `</i></div></div>` +
    (done
      ? `<div class="story"><h3 style="margin-bottom:8px">The full story</h3><p style="margin:0">${esc(f.story)}` +
        `</p></div>`
      : `<div class="story"><b>The family story unlocks when the tree is complete.</b> <span class="muted">Finishing it also adds ${famBonus(f.id)}` +
        ` boxes.</span></div>`);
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
  $("#tree").innerHTML = node(f.root);
}
$("#fams").addEventListener("click", e => {
  const b = e.target.closest("[data-f]");
  if (b) {
    curFam = b.dataset.f;
    renderFamilies();
  }
});
$("#tree").addEventListener("click", e => {
  const b = e.target.closest("[data-id]");
  if (b) openEntry(b.dataset.id);
});
