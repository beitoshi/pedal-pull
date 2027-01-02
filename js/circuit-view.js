/* Pedal Pull: the Circuit tab inside a pedal's page (js/shop-page.js). Starts with the pedal's brushed metal
   backplate sealed by 4 Phillips screws — tap each screw (or "Unscrew all") to lift the backplate off and reveal
   the signal-flow blocks or simplified schematic (js/circuit-symbols.js) seated inside the cast-aluminum cavity,
   plus a live math scope (js/circuit-scope.js) and sourced EE deltas (js/circuits.js). State lives in memory only. */
import { RM } from "./box.js";
import { byId, esc } from "./core.js";
import { setNo } from "./pedal-art.js";
import { SFX } from "./sound.js";
import { tick } from "./tick.js";
import { renderSchematic } from "./circuit-symbols.js";
import { renderScopeSVG, scopeMeta } from "./circuit-scope.js";

let mode = "flow"; // "flow" | "schem"
let stageId = "";
let hotId = "";
let scopeVal = 0.55;
let lastPid = "";
const unscrewed = new Map(); // pid -> Set<0|1|2|3>
const opened = new Set(); // pids whose backplate is currently off
let cascadeTimers = [];

function clearCascade() {
  for (const t of cascadeTimers) clearTimeout(t);
  cascadeTimers = [];
}

function screwSet(pid) {
  let s = unscrewed.get(pid);
  if (!s) {
    s = new Set();
    unscrewed.set(pid, s);
  }
  return s;
}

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
  } else {
    if (!arch.stages.some(s => s.id === stageId)) stageId = arch.stages[0]?.id || "";
    if (!arch.schematic?.hotspots?.some(h => h.id === hotId)) hotId = arch.schematic?.hotspots?.[0]?.id || "";
  }
}

const screwSVG =
  `<svg viewBox="0 0 24 24" aria-hidden="true">` +
  `<circle class="ccsh" cx="12" cy="12" r="10"/>` +
  `<circle class="ccsr" cx="12" cy="12" r="8.2"/>` +
  `<path class="ccsx" d="M12 6.8v10.4M6.8 12h10.4"/>` +
  `</svg>`;

function backplateHTML(p, entry, arch) {
  const removed = screwSet(p.id);
  const outCount = removed.size;
  const serial = setNo(p);
  const status =
    outCount === 0 ? "Tap the 4 corner screws to open the pedal" : `${outCount} of 4 screws out · ${4 - outCount} left`;
  const btnLabel = outCount > 0 ? "Finish opening" : "Unscrew all";

  return (
    `<div class="ccchassis closed" data-cstate="closed">` +
    `<span class="ccfoot f0" aria-hidden="true"></span><span class="ccfoot f1" aria-hidden="true"></span>` +
    `<span class="ccfoot f2" aria-hidden="true"></span><span class="ccfoot f3" aria-hidden="true"></span>` +
    `<div class="ccback">` +
    [0, 1, 2, 3]
      .map(i => {
        const out = removed.has(i);
        return (
          `<button type="button" class="ccscrew s${i}${out ? " out" : ""}" data-cscrew="${i}" ` +
          `${out ? 'disabled aria-pressed="true"' : 'aria-pressed="false"'} ` +
          `aria-label="${out ? `Screw ${i + 1} removed` : `Unscrew corner ${i + 1} of 4`}">` +
          screwSVG +
          `</button>`
        );
      })
      .join("") +
    `<div class="ccstamp">` +
    `<span class="ccstamp-top">${esc(serial)} · ${esc(pwrChipLabel(entry))}</span>` +
    `<b>${esc(p.n)}</b>` +
    `<small>${esc(arch.name)}</small>` +
    `</div>` +
    `<div class="ccback-act">` +
    `<span class="ccstatus" aria-live="polite">${esc(status)}</span>` +
    `<button type="button" class="ccopen-btn" data-cunscrew>${btnLabel}</button>` +
    `</div>` +
    `</div></div>`
  );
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
  const isOpen = opened.has(p.id);
  const citeNums = [...(d.history || []), ...(d.circuitRefs || [])];
  const gooped = p.id === "klon-gold" || p.id === "klon-silver";

  const head =
    `<div class="cctop">` +
    `<div class="cctitle"><h3>${esc(arch.name)}</h3><div class="ccpwr">${esc(entry.pwr || "Power not confirmed")} ${powerBadge(entry)}</div></div>` +
    (isOpen
      ? `<div class="ccctrl">` +
        `<div class="cctog" role="tablist" aria-label="Circuit view">` +
        `<button type="button" role="tab" data-cmode="flow" aria-selected="${mode === "flow"}">Signal flow</button>` +
        `<button type="button" role="tab" data-cmode="schem" aria-selected="${mode === "schem"}">Schematic</button>` +
        `</div>` +
        `<button type="button" class="ccreseal" data-creseal aria-label="Put backplate back on">Close plate</button>` +
        `</div>`
      : "") +
    `</div>`;

  if (!isOpen) {
    return (
      `<section class="pppaper ppcircuit" data-cpid="${esc(p.id)}" data-crefs="${esc(citeNums.join(" "))}">` +
      head +
      backplateHTML(p, entry, arch) +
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
  const refAttr = pane.querySelector("[data-crefs]")?.dataset.crefs || "";
  const refs = refAttr ? refAttr.trim().split(/\s+/).map(Number).filter(Number.isFinite) : [];
  pane.innerHTML = circuitHTML({ p, history: refs, circuitRefs: [] });
}

function liftAndOpen(dlg, pid) {
  opened.add(pid);
  SFX.ui("open");
  tick();
  redraw(dlg, pid);
}

export function wireCircuit(dlg) {
  dlg.addEventListener("click", e => {
    const root = e.target.closest("[data-cpid]");
    if (!root) return;
    const pid = root.dataset.cpid;
    const p = byId[pid];
    const info = p && dataOf(p);
    if (!info) return;

    // 1. Tap an individual corner screw to unscrew it
    const scBtn = e.target.closest("[data-cscrew]");
    if (scBtn) {
      const idx = Number(scBtn.dataset.cscrew);
      const set = screwSet(pid);
      if (set.has(idx)) return;
      set.add(idx);
      SFX.ui("detent");
      tick();
      if (set.size >= 4) {
        if (RM.matches) {
          liftAndOpen(dlg, pid);
        } else {
          scBtn.classList.add("out");
          scBtn.disabled = true;
          const back = root.querySelector(".ccback");
          back?.classList.add("lifting");
          clearCascade();
          const t = setTimeout(() => {
            if (root.isConnected) liftAndOpen(dlg, pid);
          }, 260);
          cascadeTimers.push(t);
        }
      } else {
        scBtn.classList.add("out");
        scBtn.disabled = true;
        scBtn.setAttribute("aria-pressed", "true");
        scBtn.setAttribute("aria-label", `Screw ${idx + 1} removed`);
        const status = root.querySelector(".ccstatus");
        if (status) status.textContent = `${set.size} of 4 screws out · ${4 - set.size} left`;
        const allBtn = root.querySelector("[data-cunscrew]");
        if (allBtn) allBtn.textContent = "Finish opening";
      }
      return;
    }

    // 2. "Unscrew all" / "Finish opening" cascade
    const openBtn = e.target.closest("[data-cunscrew]");
    if (openBtn) {
      clearCascade();
      const set = screwSet(pid);
      const left = [0, 1, 2, 3].filter(i => !set.has(i));
      if (!left.length || RM.matches) {
        [0, 1, 2, 3].forEach(i => set.add(i));
        liftAndOpen(dlg, pid);
        return;
      }
      openBtn.disabled = true;
      left.forEach((i, k) => {
        const t = setTimeout(() => {
          if (!root.isConnected) return;
          set.add(i);
          const btn = root.querySelector(`[data-cscrew="${i}"]`);
          if (btn) {
            btn.classList.add("out");
            btn.disabled = true;
          }
          SFX.ui("detent");
          const status = root.querySelector(".ccstatus");
          if (status) {
            status.textContent =
              set.size < 4 ? `${set.size} of 4 screws out · ${4 - set.size} left` : "Lifting backplate…";
          }
          if (set.size >= 4) {
            root.querySelector(".ccback")?.classList.add("lifting");
            const t2 = setTimeout(() => {
              if (root.isConnected) liftAndOpen(dlg, pid);
            }, 220);
            cascadeTimers.push(t2);
          }
        }, k * 90);
        cascadeTimers.push(t);
      });
      return;
    }

    // 3. Re-seal the backplate to replay unscrewing
    if (e.target.closest("[data-creseal]")) {
      clearCascade();
      opened.delete(pid);
      unscrewed.delete(pid);
      SFX.ui("close");
      tick();
      redraw(dlg, pid);
      return;
    }

    // 4. Open-cavity controls (Signal flow | Schematic, stages, hotspots)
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
