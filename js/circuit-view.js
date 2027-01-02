/* Pedal Pull: the Circuit tab inside a pedal's page (js/shop-page.js) + Full-Screen Workbench (<dialog id="workbench">).
   Hybrid A + C architecture:
   - Default "Inside" view flips & unscrews the actual pedal RIGHT ON THE SHELF (showOpen in js/make.js), synced to
     recorded real-gear sounds in sfx/menu.wav.
   - "Expand ↗" opens the Full-Screen Workbench modal with oversized real guts, magnetic screw tray, and a live
     X-Ray Schematic overlay (which also lifts the Klon epoxy goop).
   - "Signal flow" and "Blueprint" remain one tap away as clean, less-visual views without needing to open the case. */
import { byId, esc } from "./core.js";
import { SFX } from "./sound.js";
import { tick } from "./tick.js";
import { renderSchematic } from "./circuit-symbols.js";
import { renderScopeSVG, scopeMeta } from "./circuit-scope.js";
import { gutsSVG } from "./circuit-guts.js";
import { caseOpen, closeCase, settleOpenShelf, showOpen, updateOpenShelf } from "./make.js";

let mode = "inside"; // "inside" | "flow" | "schem"
let stageId = "";
let hotId = "";
let scopeVal = 0.55;
let lastPid = "";
let xray = false;
const opened = new Set(); // pids currently resting open

function dataOf(p) {
  const lib = window.PP_CIRCUITS;
  if (!lib) return null;
  const entry = lib.pedals?.[p.id];
  if (!entry) return null;
  const arch = lib.archetypes?.[entry.a];
  if (!arch) return null;
  return { entry, arch };
}

export function circuitSources(p) {
  const lib = window.PP_CIRCUITS;
  const entry = lib?.pedals?.[p.id];
  return entry?.s || [];
}

function powerBadge(entry) {
  if (entry.gnd === "pos") return `<span class="ccwarn">Positive ground · Isolate</span>`;
  if (entry.gnd === "ac") return `<span class="ccwarn ac">AC mains</span>`;
  if (/24V/i.test(entry.pwr || "")) return `<span class="ccwarn">24V · Check polarity</span>`;
  return "";
}

function pwrChipLabel(entry) {
  if (entry.gnd === "ac") return "AC MAINS";
  if (entry.gnd === "pos") return "+GND · 9V";
  if (/24V/i.test(entry.pwr || "")) return "24V DC";
  return "9V DC";
}

function mergedStage(st, entry) {
  const d = entry.sd?.[st.id];
  if (!d) return st;
  return {
    ...st,
    label: d.label || st.label,
    plain: d.plain || st.plain,
    ee: d.ee || st.ee,
    parts: d.parts || st.parts
  };
}

function ensureState(pid, arch) {
  if (pid !== lastPid) {
    lastPid = pid;
    stageId = arch.stages?.[1]?.id || arch.stages?.[0]?.id || "";
    hotId = arch.schematic?.hotspots?.[0]?.id || "";
    scopeVal = 0.55;
    xray = false;
  } else {
    if (!arch.stages.some(s => s.id === stageId)) stageId = arch.stages[0]?.id || "";
    if (!arch.schematic?.hotspots?.some(h => h.id === hotId)) hotId = arch.schematic?.hotspots?.[0]?.id || "";
  }
}

function activeInfo(entry, arch, useHot) {
  const hots = arch.schematic?.hotspots || [];
  if (useHot && hots.length) {
    const h = hots.find(x => x.id === hotId) || hots[0];
    const hd = entry.hd?.[h.id] || {};
    return {
      title: hd.title || h.title,
      role: "Part",
      plain: hd.plain || h.plain,
      ee: hd.ee || h.ee || "",
      parts: hd.parts || h.parts || [],
      hots,
      idx: Math.max(
        0,
        hots.findIndex(x => x.id === hotId)
      )
    };
  }
  const raw = arch.stages.find(s => s.id === stageId) || arch.stages[0];
  const st = mergedStage(raw, entry);
  return {
    title: st.label.replace(/\n/g, " "),
    role: st.role,
    plain: st.plain,
    ee: st.ee,
    parts: st.parts || [],
    hots,
    idx: -1
  };
}

function drawerHTML(entry, arch, citeNums, useHot) {
  const cur = activeInfo(entry, arch, useHot);
  const sups = citeNums.length ? `<sup>${[...new Set(citeNums)].sort((a, b) => a - b).join(" ")}</sup>` : "";
  const cmp = entry.cmp && byId[entry.cmp.with];
  const scope = entry.sc || arch.defaultScope;
  const meta = scopeMeta(scope);

  return (
    `<div class="ccdraw" aria-live="polite">` +
    `<div class="ccdraw-hd"><h4>${esc(cur.title)}${sups}</h4><span class="ccrole">${esc(cur.role)}</span></div>` +
    `<p>${esc(cur.plain)}</p>` +
    (cur.ee ? `<p class="ccee">${esc(cur.ee)}</p>` : "") +
    (cur.parts.length
      ? `<div class="ccchips">${cur.parts.map(pt => `<span class="ccchip">${esc(pt)}</span>`).join("")}</div>`
      : "") +
    (useHot && cur.hots.length > 1
      ? `<div class="ccstep"><button type="button" class="ccstep-btn" data-cstep="-1" aria-label="Previous component">← Prev</button>` +
        `<span class="ccstep-n">${cur.idx + 1} / ${cur.hots.length}</span>` +
        `<button type="button" class="ccstep-btn" data-cstep="1" aria-label="Next component">Next →</button></div>`
      : "") +
    `</div>` +
    (entry.seal && entry.sealNote
      ? `<div class="ccseal"><b>Sealed / proprietary</b><span>${esc(entry.sealNote)}</span></div>`
      : "") +
    `<div class="ccmeta">` +
    `<p class="ccsum">${esc(entry.sum)}</p>` +
    (entry.parts?.length
      ? `<div class="ccchips">${entry.parts.map(pt => `<span class="ccchip key">${esc(pt)}</span>`).join("")}</div>`
      : "") +
    (cmp
      ? `<button type="button" class="cccmp" data-go="${esc(cmp.id)}">` +
        `<span class="cccmp-lbl">${esc(entry.cmp.label)}</span>` +
        `<span><b>${esc(cmp.n)}</b> · ${esc(entry.cmp.note)}</span></button>`
      : "") +
    `</div>` +
    (meta.mode !== "none"
      ? `<div class="ccscope" data-cscope="${esc(scope)}">` +
        `<div class="ccscope-hd"><span>${esc(meta.label)}</span><small>${esc(meta.note)}</small></div>` +
        `<div class="ccscope-plot">${renderScopeSVG(scope, scopeVal)}</div>` +
        `<label class="ccscope-ctrl"><span>${esc(arch.scopeParam || meta.param)}</span>` +
        `<input type="range" min="0" max="1" step="0.02" value="${scopeVal}" data-cslider aria-label="${esc(arch.scopeParam || meta.param)}"></label>` +
        `</div>`
      : `<div class="ccscope ccscope-off"><div class="ccscope-hd"><span>${esc(meta.label)}</span><small>${esc(meta.note)}</small></div>` +
        `<p>Proprietary DSP firmware shapes the waveform internally, so no simplified analog trace is drawn here.</p></div>`)
  );
}

export function circuitHTML(d) {
  const { p } = d;
  const info = dataOf(p);
  if (!info) {
    return `<section class="pppaper ppcircuit"><p class="pplead">Loading circuit notes…</p><p>Signal flow and schematic details appear once the workbench finishes loading.</p></section>`;
  }
  const { entry, arch } = info;
  ensureState(p.id, arch);
  const isOpen = opened.has(p.id);
  const citeNums = [...(d.history || []), ...(d.circuitRefs || [])];
  const gooped = p.id === "klon-gold" || p.id === "klon-silver";

  const head =
    `<div class="cctop">` +
    `<div class="cctitle"><h3>${esc(arch.name)}</h3><div class="ccpwr">${esc(entry.pwr || "Power not confirmed")} ${powerBadge(entry)}</div></div>` +
    `<div class="ccctrl">` +
    `<div class="cctog" role="tablist" aria-label="Circuit view">` +
    `<button type="button" role="tab" data-cmode="inside" aria-selected="${mode === "inside"}">Inside</button>` +
    `<button type="button" role="tab" data-cmode="flow" aria-selected="${mode === "flow"}">Flow</button>` +
    `<button type="button" role="tab" data-cmode="schem" aria-selected="${mode === "schem"}">Blueprint</button>` +
    `</div>` +
    `</div>` +
    `</div>`;

  if (mode === "inside") {
    const body = isOpen
      ? `<div class="ccopen-banner">` +
        `<div><b>Case open on the shelf</b><small>Tap any glowing part above, step through below, or open full-screen.</small></div>` +
        `<button type="button" class="ccopen-btn sm" data-cexpand>Expand &#8599;</button>` +
        `</div>` +
        drawerHTML(entry, arch, citeNums, true)
      : `<div class="ccopen-card">` +
        `<div class="ccopen-copy">` +
        `<b>Look inside the ${esc(p.n)}</b>` +
        `<p>Flips the pedal right on the shelf, spins out its real fasteners, and reveals the internal PCB &amp; flying wires.</p>` +
        `</div>` +
        `<div class="ccopen-btns">` +
        `<button type="button" class="ccopen-btn" data-copen>&#9654; Open it up</button>` +
        `<button type="button" class="ccreseal" data-cexpand>Workbench &#8599;</button>` +
        `</div>` +
        `</div>` +
        `<div class="ccmeta">` +
        `<p class="ccsum">${esc(entry.sum)}</p>` +
        (entry.parts?.length
          ? `<div class="ccchips">${entry.parts.map(pt => `<span class="ccchip key">${esc(pt)}</span>`).join("")}</div>`
          : "") +
        `</div>`;
    return (
      `<section class="pppaper ppcircuit" data-cpid="${esc(p.id)}" data-crefs="${esc(citeNums.join(" "))}">` +
      head +
      body +
      `</section>`
    );
  }

  const flow =
    `<div class="ccflow" role="group" aria-label="Signal flow stages">` +
    `<span class="ccend">IN</span>` +
    arch.stages
      .map(raw => {
        const st = mergedStage(raw, entry);
        const on = st.id === stageId;
        return (
          `<span class="ccwire" aria-hidden="true"></span>` +
          `<button type="button" class="ccstage${on ? " on" : ""}" data-cstage="${esc(st.id)}" aria-pressed="${on}">` +
          `${st.edgeIn ? `<small>${esc(st.edgeIn)}</small>` : ""}` +
          `<b>${esc(st.label).replace(/\n/g, "<br>")}</b></button>`
        );
      })
      .join("") +
    `<span class="ccwire" aria-hidden="true"></span><span class="ccend">OUT</span>` +
    `</div>`;

  const schem =
    `<div class="ccboard">` +
    renderSchematic(arch, hotId, p.n) +
    `<small class="cchint">Tap a highlighted part, or use Prev / Next below.</small>` +
    `</div>`;

  const cavity =
    `<div class="ccchassis open" data-cstate="open">` +
    `<div class="cccavity">` +
    `<span class="ccstandoff s0" aria-hidden="true"></span><span class="ccstandoff s1" aria-hidden="true"></span>` +
    `<span class="ccstandoff s2" aria-hidden="true"></span><span class="ccstandoff s3" aria-hidden="true"></span>` +
    `<span class="cclug out" aria-hidden="true"></span>` +
    `<span class="cclug in" aria-hidden="true"></span>` +
    `<span class="ccjack-top" aria-hidden="true">${esc(pwrChipLabel(entry))}</span>` +
    (gooped ? `<div class="ccgoop"><span>Gooped PCB · Traced topology shown</span></div>` : "") +
    `<div class="ccpcb">${mode === "schem" ? schem : flow}</div>` +
    `</div></div>`;

  return (
    `<section class="pppaper ppcircuit" data-cpid="${esc(p.id)}" data-crefs="${esc(citeNums.join(" "))}">` +
    head +
    cavity +
    drawerHTML(entry, arch, citeNums, mode === "schem") +
    `</section>`
  );
}

function redraw(dlg, pid) {
  const p = byId[pid];
  const pane = dlg.querySelector("#ppp-circuit");
  if (!p || !pane) return;
  const info = dataOf(p);
  if (!info) return;
  const refAttr = pane.querySelector("[data-crefs]")?.dataset.crefs || "";
  const refs = refAttr ? refAttr.trim().split(/\s+/).map(Number).filter(Number.isFinite) : [];
  pane.innerHTML = circuitHTML({ p, history: refs, circuitRefs: [] });
}

/* ---------- Full-Screen Workbench (<dialog id="workbench">) ---------- */
function wbEl() {
  return document.getElementById("workbench");
}

function renderWorkbench(pid) {
  const wb = wbEl();
  const p = byId[pid];
  const info = p && dataOf(p);
  if (!wb || !p || !info) return;
  const { entry, arch } = info;
  ensureState(p.id, arch);
  const cur = activeInfo(entry, arch, true);
  wb.dataset.wbpid = p.id;
  wb.innerHTML =
    `<div class="wbwrap">` +
    `<header class="wbtop">` +
    `<div class="wbtitle"><h3>${esc(p.n)}</h3><small>${esc(arch.name)} · ${esc(pwrChipLabel(entry))}</small></div>` +
    `<div class="wbacts">` +
    `<button type="button" class="wbxray${xray ? " on" : ""}" data-wbxray aria-pressed="${xray}">X-Ray: Schematic</button>` +
    `<button type="button" class="wbclose" data-wbclose aria-label="Close workbench">&#10005; Close</button>` +
    `</div>` +
    `</header>` +
    `<div class="wbmat">` +
    gutsSVG(p, entry, arch, { hotId, xray, large: true, showTray: true, idPrefix: "wb" }) +
    `</div>` +
    `<footer class="wbinfo" aria-live="polite">` +
    `<div class="wbinfo-txt">` +
    `<div class="wbinfo-hd"><b>${esc(cur.title)}</b><span class="ccrole">${esc(cur.role)}</span></div>` +
    `<p>${esc(cur.plain)}</p>` +
    (cur.ee ? `<p class="wbee">${esc(cur.ee)}</p>` : "") +
    `</div>` +
    (cur.hots.length > 1
      ? `<div class="wbstep">` +
        `<button type="button" class="wbstep-btn" data-wbstep="-1" aria-label="Previous component">← Prev</button>` +
        `<span>${cur.idx + 1} / ${cur.hots.length}</span>` +
        `<button type="button" class="wbstep-btn" data-wbstep="1" aria-label="Next component">Next →</button>` +
        `</div>`
      : "") +
    `</footer>` +
    `</div>`;
}

export function openWorkbench(dlg, pid) {
  const wb = wbEl();
  const p = byId[pid];
  const info = p && dataOf(p);
  if (!wb || !p || !info) return;
  opened.add(p.id);
  renderWorkbench(p.id);
  if (!wb.open) {
    try {
      wb.showModal();
    } catch (e) {
      wb.setAttribute("open", "");
    }
  }
  SFX.ui("open");
  tick();
  if (dlg) {
    settleOpenShelf(dlg, p, info.entry, info.arch, { hotId });
    redraw(dlg, p.id);
  }
}

export function closeWorkbench(quiet) {
  const wb = wbEl();
  if (!wb || !wb.open) return;
  try {
    wb.close();
  } catch (e) {
    wb.removeAttribute("open");
  }
  if (!quiet) SFX.ui("close");
}

function triggerOpen(dlg, p) {
  const info = dataOf(p);
  if (!info) return;
  ensureState(p.id, info.arch);
  opened.add(p.id);
  redraw(dlg, p.id);
  showOpen(dlg, p, info.entry, info.arch, {
    hotId,
    onReady: () => redraw(dlg, p.id)
  });
}

/* Called by js/shop-page.js turnTo() whenever the rotary knob switches panes */
export function syncCircuitShelf(dlg, stop, pid) {
  if (stop !== "circuit") {
    closeCase(dlg, true);
    return;
  }
  const p = pid && byId[pid];
  const info = p && dataOf(p);
  if (!p || !info) return;
  if (opened.has(p.id)) {
    ensureState(p.id, info.arch);
    if (caseOpen()?.pid !== p.id) settleOpenShelf(dlg, p, info.entry, info.arch, { hotId });
  } else {
    closeCase(dlg, true);
  }
}

/* Called by js/pedal-page.js when .ppstage is clicked while on the Circuit stop */
export function handleCircuitShelfClick(dlg, p, e) {
  const info = dataOf(p);
  if (!info) return false;
  if (e.target.closest("[data-cexpand]")) {
    openWorkbench(dlg, p.id);
    return true;
  }
  if (e.target.closest("[data-creplay]")) {
    triggerOpen(dlg, p);
    return true;
  }
  if (e.target.closest("[data-cclose]")) {
    opened.delete(p.id);
    closeCase(dlg, false);
    tick();
    redraw(dlg, p.id);
    return true;
  }
  const hEl = e.target.closest("[data-chot]");
  if (hEl && opened.has(p.id)) {
    hotId = hEl.dataset.chot;
    SFX.ui("detent");
    tick();
    updateOpenShelf(dlg, p, info.entry, info.arch, hotId);
    redraw(dlg, p.id);
    return true;
  }
  if (e.target.closest(".ppped")) {
    if (!opened.has(p.id)) triggerOpen(dlg, p);
    else openWorkbench(dlg, p.id);
    return true;
  }
  return opened.has(p.id) && !!e.target.closest(".ppopen-bar");
}

function selectHot(dlg, pid, nextId) {
  const p = byId[pid];
  const info = p && dataOf(p);
  if (!p || !info || !nextId) return;
  hotId = nextId;
  SFX.ui("detent");
  tick();
  updateOpenShelf(dlg, p, info.entry, info.arch, hotId);
  redraw(dlg, pid);
  if (wbEl()?.open && wbEl().dataset.wbpid === pid) renderWorkbench(pid);
}

export function wireCircuit(dlg) {
  const wb = wbEl();
  if (wb && !wb.dataset.wired) {
    wb.dataset.wired = "1";
    wb.addEventListener("click", e => {
      const pid = wb.dataset.wbpid;
      if (e.target === wb || e.target.closest("[data-wbclose]")) {
        closeWorkbench(false);
        return;
      }
      if (e.target.closest("[data-wbxray]")) {
        xray = !xray;
        SFX.ui("detent");
        tick();
        renderWorkbench(pid);
        return;
      }
      const hEl = e.target.closest("[data-chot]");
      if (hEl) {
        selectHot(dlg, pid, hEl.dataset.chot);
        return;
      }
      const step = e.target.closest("[data-wbstep]");
      if (step) {
        const p = byId[pid];
        const hots = (p && dataOf(p)?.arch.schematic?.hotspots) || [];
        if (!hots.length) return;
        const idx = Math.max(
          0,
          hots.findIndex(x => x.id === hotId)
        );
        selectHot(dlg, pid, hots[(idx + Number(step.dataset.wbstep) + hots.length) % hots.length].id);
      }
    });
    wb.addEventListener("cancel", () => SFX.ui("close"));
    wb.addEventListener("keydown", e => {
      const hEl = e.target.closest?.("[data-chot]");
      if (!hEl || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      selectHot(dlg, wb.dataset.wbpid, hEl.dataset.chot);
    });
  }

  dlg.addEventListener("click", e => {
    const root = e.target.closest("[data-cpid]");
    if (!root) return;
    const pid = root.dataset.cpid;
    const p = byId[pid];
    const info = p && dataOf(p);
    if (!info) return;

    if (e.target.closest("[data-copen]")) {
      triggerOpen(dlg, p);
      return;
    }
    if (e.target.closest("[data-cexpand]")) {
      openWorkbench(dlg, pid);
      return;
    }
    const mBtn = e.target.closest("[data-cmode]");
    if (mBtn && mBtn.dataset.cmode !== mode) {
      mode = mBtn.dataset.cmode;
      SFX.ui("detent");
      redraw(dlg, pid);
      return;
    }
    const sBtn = e.target.closest("[data-cstage]");
    if (sBtn && sBtn.dataset.cstage !== stageId) {
      stageId = sBtn.dataset.cstage;
      SFX.ui("detent");
      redraw(dlg, pid);
      return;
    }
    const hEl = e.target.closest("[data-chot]");
    if (hEl && hEl.dataset.chot !== hotId) {
      selectHot(dlg, pid, hEl.dataset.chot);
      return;
    }
    const step = e.target.closest("[data-cstep]");
    if (step) {
      const hots = info.arch.schematic?.hotspots || [];
      if (!hots.length) return;
      const idx = Math.max(
        0,
        hots.findIndex(x => x.id === hotId)
      );
      selectHot(dlg, pid, hots[(idx + Number(step.dataset.cstep) + hots.length) % hots.length].id);
    }
  });

  dlg.addEventListener("keydown", e => {
    const hEl = e.target.closest?.("[data-chot]");
    if (!hEl || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    const root = hEl.closest("[data-cpid]");
    if (!root) return;
    selectHot(dlg, root.dataset.cpid, hEl.dataset.chot);
  });

  dlg.addEventListener("input", e => {
    const sl = e.target.closest?.("[data-cslider]");
    if (!sl) return;
    scopeVal = Number(sl.value);
    const box = sl.closest("[data-cscope]");
    const plot = box?.querySelector(".ccscope-plot");
    if (box && plot) plot.innerHTML = renderScopeSVG(box.dataset.cscope, scopeVal);
  });
}
