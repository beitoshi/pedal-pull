/* Pedal Pull: the Circuit tab inside a pedal's page (js/shop-page.js). Shows signal-flow blocks, a focused
   simplified schematic (js/circuit-symbols.js), a live math scope (js/circuit-scope.js), and sourced power/ground/
   component deltas (js/circuits.js). State stays lightweight in memory so flipping modes never touches the save. */
import { byId, esc } from "./core.js";
import { SFX } from "./sound.js";
import { renderSchematic } from "./circuit-symbols.js";
import { renderScopeSVG, scopeMeta } from "./circuit-scope.js";

let mode = "flow"; // "flow" | "schem"
let stageId = "";
let hotId = "";
let scopeVal = 0.55;
let lastPid = "";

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
  } else {
    if (!arch.stages.some(s => s.id === stageId)) stageId = arch.stages[0]?.id || "";
    if (!arch.schematic?.hotspots?.some(h => h.id === hotId)) hotId = arch.schematic?.hotspots?.[0]?.id || "";
  }
}

function drawerHTML(entry, arch, citeNums) {
  const hots = arch.schematic?.hotspots || [];
  let title = "",
    role = "",
    plain = "",
    ee = "",
    parts = [];

  if (mode === "schem" && hots.length) {
    const h = hots.find(x => x.id === hotId) || hots[0];
    const hd = entry.hd?.[h.id] || {};
    title = hd.title || h.title;
    role = "Part";
    plain = hd.plain || h.plain;
    ee = hd.ee || h.ee || "";
    parts = hd.parts || h.parts || [];
  } else {
    const raw = arch.stages.find(s => s.id === stageId) || arch.stages[0];
    const st = mergedStage(raw, entry);
    title = st.label.replace(/\n/g, " ");
    role = st.role;
    plain = st.plain;
    ee = st.ee;
    parts = st.parts || [];
  }

  const sups = citeNums.length ? `<sup>${[...new Set(citeNums)].sort((a, b) => a - b).join(" ")}</sup>` : "";
  const cmp = entry.cmp && byId[entry.cmp.with];
  const scope = entry.sc || arch.defaultScope;
  const meta = scopeMeta(scope);
  const idx = hots.findIndex(x => x.id === hotId);

  return (
    `<div class="ccdraw" aria-live="polite">` +
    `<div class="ccdraw-hd"><h4>${esc(title)}${sups}</h4><span class="ccrole">${esc(role)}</span></div>` +
    `<p>${esc(plain)}</p>` +
    (ee ? `<p class="ccee">${esc(ee)}</p>` : "") +
    (parts.length
      ? `<div class="ccchips">${parts.map(pt => `<span class="ccchip">${esc(pt)}</span>`).join("")}</div>`
      : "") +
    (mode === "schem" && hots.length > 1
      ? `<div class="ccstep"><button type="button" class="ccstep-btn" data-cstep="-1" aria-label="Previous component">← Prev</button>` +
        `<span class="ccstep-n">${idx + 1} / ${hots.length}</span>` +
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
  const citeNums = [...(d.history || []), ...(d.circuitRefs || [])];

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

  return (
    `<section class="pppaper ppcircuit" data-cpid="${esc(p.id)}">` +
    `<div class="cctop">` +
    `<div class="cctitle"><h3>${esc(arch.name)}</h3><div class="ccpwr">${esc(entry.pwr || "Power not confirmed")} ${powerBadge(entry)}</div></div>` +
    `<div class="cctog" role="tablist" aria-label="Circuit view">` +
    `<button type="button" role="tab" data-cmode="flow" aria-selected="${mode === "flow"}">Signal flow</button>` +
    `<button type="button" role="tab" data-cmode="schem" aria-selected="${mode === "schem"}">Schematic</button>` +
    `</div></div>` +
    (mode === "schem" ? schem : flow) +
    drawerHTML(entry, arch, citeNums) +
    `</section>`
  );
}

function redraw(dlg, pid) {
  const p = byId[pid];
  const pane = dlg.querySelector("#ppp-circuit");
  if (!p || !pane) return;
  const info = dataOf(p);
  if (!info) return;
  // Preserve citation numbers from existing markup if present
  const prevFoot = pane.querySelector(".ccdraw h4 sup")?.textContent || "";
  const refs = prevFoot ? prevFoot.trim().split(/\s+/).map(Number).filter(Number.isFinite) : [];
  pane.innerHTML = circuitHTML({ p, history: refs, circuitRefs: [] });
}

export function wireCircuit(dlg) {
  dlg.addEventListener("click", e => {
    const root = e.target.closest("[data-cpid]");
    if (!root) return;
    const pid = root.dataset.cpid;
    const p = byId[pid];
    const info = p && dataOf(p);
    if (!info) return;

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
      hotId = hEl.dataset.chot;
      SFX.ui("detent");
      redraw(dlg, pid);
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
      const next = hots[(idx + Number(step.dataset.cstep) + hots.length) % hots.length];
      hotId = next.id;
      SFX.ui("detent");
      redraw(dlg, pid);
    }
  });

  dlg.addEventListener("keydown", e => {
    const hEl = e.target.closest?.("[data-chot]");
    if (!hEl || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    const root = hEl.closest("[data-cpid]");
    if (!root) return;
    hotId = hEl.dataset.chot;
    SFX.ui("detent");
    redraw(dlg, root.dataset.cpid);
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
