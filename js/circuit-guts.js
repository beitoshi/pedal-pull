/* Pedal Pull: studio-craft real-life backplates and internal wiring ("gutshots") for all 195 pedals.
   Follows Pedal Pull's exact card-art principles:
   - Strictly UNIFORM scaling inside every cavity (zero stretched ovals — circles stay true circles!)
   - Outlined vector lettering (vecText -> T() from js/draw-kit.js), zero noisy micro-labels or debug text
   - Recessed upper-left bench lighting: deep top/left inner shadows, warm bottom/right rim bounce
   - Calm vintage cloth/PVC wiring and quiet #e2672a architectural selection ring matching the rest of the site. */
import { esc } from "./core.js";
import { layers, setNo, sockets } from "./pedal-art.js";
import { renderSchematic } from "./circuit-symbols.js";
import {
  battery9V,
  capElec,
  capFilm,
  diodeGlass,
  diodeLED,
  dipIC,
  driverTool,
  dspChip,
  epoxyGoop,
  gutsDefs,
  inductor,
  jackOpen,
  magicEye,
  magDrum,
  metalCan,
  pcbSubstrate,
  potBack,
  resistor,
  screwHead,
  solderPad,
  springPan,
  switch3PDT,
  trimpot,
  vacuumTube,
  vecText,
  wire
} from "./guts-kit.js";

const n = v => (Number.isFinite(v) ? +v.toFixed(2) : 0);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mirrorX = (x, cx) => 2 * cx - x;

function pwrChip(entry) {
  if (entry?.gnd === "ac") return "AC MAINS";
  if (entry?.gnd === "pos") return "+GND 9V";
  if (/24V/i.test(entry?.pwr || "")) return "24V DC";
  return "9V DC";
}

function cleanPlateName(p) {
  const raw = (p.n || p.id).replace(/\s*\([^)]*\)/g, "").trim();
  const s = raw
    .replace(/\bTube Screamer\b/i, /\bTS-?\d+/i.test(raw) ? "" : "TS")
    .replace(/\bSuper OverDrive\b/i, "")
    .replace(/\bWah-Wah\b/i, "Wah")
    .replace(/\bReverb Unit\b/i, "Reverb")
    .replace(/\bDallas-Arbiter\b/i, "Arbiter")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (s.length <= 18) return s;
  const cut = s.slice(0, 18).replace(/\s+\S*$/, "");
  return cut.length >= 6 ? cut : s.slice(0, 16);
}

function shortChip(entry, fallback) {
  const joined = (entry?.parts || []).join(" ");
  const patterns = [
    /JRC\s?4558\w*/i,
    /TA75558\w*/i,
    /OPA\w+/i,
    /TL0\d\d\w*/i,
    /NE5532\w*/i,
    /LM308\w*/i,
    /OP07\w*/i,
    /CA3130\w*/i,
    /NKT\s?275/i,
    /AC128/i,
    /BC108\w*/i,
    /BC109\w*/i,
    /OC75/i,
    /MN3005/i,
    /MN3007/i,
    /MN3207/i,
    /MN3205/i,
    /SAD1024/i,
    /PT2399/i,
    /FV-1/i,
    /SHARC/i,
    /MAX1044/i,
    /TC1044/i,
    /6P1/i,
    /12AX7/i,
    /ECC83/i,
    /6K6\w*/i,
    /2N5088/i,
    /2N5133/i
  ];
  for (const re of patterns) {
    const m = re.exec(joined);
    if (m) return m[0].replace(/\s+/g, "").slice(0, 8);
  }
  const first = (entry?.parts?.[0] || "").split(/[:/(,]/)[0].trim();
  return (first || fallback).slice(0, 8);
}

function safeBox(box) {
  if (!Array.isArray(box) || box.length !== 4 || box.some(v => !Number.isFinite(v) || v < -20)) {
    return [46, 22, 108, 156];
  }
  return [n(box[0]), n(box[1]), Math.max(24, n(box[2])), Math.max(24, n(box[3]))];
}

function actualBox(body, rawBox) {
  const [bx, by, bw, bh] = safeBox(rawBox);
  const m =
    /transform="translate\(([-\d.]+)\s+([-\d.]+)\)\s*scale\(([-\d.]+)\)\s*translate\(([-\d.]+)\s+([-\d.]+)\)"/.exec(
      body || ""
    );
  if (!m) return [bx, by, bw, bh];
  const [, tx, ty, s, ux, uy] = m.map(Number);
  return [n(tx + s * (bx + ux)), n(ty + s * (by + uy)), n(bw * s), n(bh * s)];
}

function chassisMeta(p, entry, arch) {
  const d = layers(p, false);
  const sock = sockets(p);
  const [bx, by, bw, bh] = actualBox(d.body, d.box || sock.box);
  const cx = n(bx + bw / 2);
  const cy = n(by + bh / 2);
  const isRound =
    (arch.id === "ff-2transistor" && Math.abs(bw - bh) < 18) ||
    (/<circle\b/i.test(d.body) && Math.abs(bw - bh) < 16) ||
    (/A([\d.]+)\s+\1\s+0\s+1\s+1\b/i.test(d.body) && Math.abs(bw - bh) < 16);
  const isBoss = /^Boss\b/i.test(p.m || "");
  const isWah = arch.id === "wah-inductor";
  const isWideTank = arch.id === "tape-echo" || arch.id === "spring-tank";
  const isGooped = p.id === "klon-gold" || p.id === "klon-silver";
  const isDrum = p.id === "dly-echorec" || /\bdrum\b/i.test(entry.sum || "");
  const isVibe = arch.id === "phaser-allpass" && /vibe|photocell|bulb/i.test(`${p.n} ${entry.sum || ""}`);
  const isMini = Math.max(bw, bh) < 112 || bw < 56;
  const hasBattery = entry.gnd !== "ac" && arch.id !== "digital-dsp" && !isWideTank && !isMini && bh >= 96 && bw >= 62;
  const hasFasel = /fasel|red|cry baby/i.test(`${p.n} ${entry.sum || ""}`);
  const isPosGnd = entry.gnd === "pos";

  let fastenerKind = "phillips";
  let screws = [];
  if (isRound) {
    fastenerKind = "hex";
    screws = [{ x: cx, y: cy, kind: "hex" }];
  } else if (isBoss) {
    fastenerKind = "thumb";
    const dx = Math.max(8, bw * 0.16);
    screws = [
      { x: n(bx + dx), y: n(by + bh * 0.115), kind: "phillips" },
      { x: n(bx + bw - dx), y: n(by + bh * 0.115), kind: "phillips" },
      { x: cx, y: n(by + bh - Math.max(11, bh * 0.115)), kind: "thumb" }
    ];
  } else if (isWideTank) {
    fastenerKind = "latch";
    const dy = Math.max(11, bh * 0.16);
    const dx = Math.max(14, bw * 0.14);
    screws = [
      { x: n(bx + dx), y: n(by + dy), kind: "latch" },
      { x: n(bx + bw - dx), y: n(by + dy), kind: "latch" },
      { x: n(bx + dx), y: n(by + bh - dy), kind: "phillips" },
      { x: n(bx + bw - dx), y: n(by + bh - dy), kind: "phillips" }
    ];
  } else {
    const dx = Math.max(8, Math.min(18, bw * (isWah ? 0.18 : 0.135)));
    const dy = Math.max(9, Math.min(18, bh * 0.11));
    screws = [
      { x: n(bx + dx), y: n(by + dy), kind: "phillips" },
      { x: n(bx + bw - dx), y: n(by + dy), kind: "phillips" },
      { x: n(bx + dx), y: n(by + bh - dy), kind: "phillips" },
      { x: n(bx + bw - dx), y: n(by + bh - dy), kind: "phillips" }
    ];
  }

  return {
    d,
    sock,
    bx,
    by,
    bw,
    bh,
    cx,
    cy,
    fastenerKind,
    screws,
    isRound,
    isBoss,
    isWah,
    isWideTank,
    isGooped,
    isDrum,
    isVibe,
    isMini,
    hasBattery,
    hasFasel,
    isPosGnd
  };
}

export function toolSVG(kind = "phillips") {
  const pfx = "tl" + kind;
  return `<defs>${gutsDefs(pfx)}</defs>${driverTool(kind, pfx)}`;
}

/* ---------- Card-art-grade Backplate (vector T() lettering, brushed steel, ribbed rubber pad) ---------- */
export function backplateLayers(p, entry, arch) {
  const m = chassisMeta(p, entry, arch);
  const { d, cx, cy, bx, by, bw, bh, isRound, isWideTank, isBoss } = m;
  const pfx = "bp" + p.id.replace(/[^a-z0-9]/gi, "");
  const mirror = `translate(${n(2 * cx)} 0) scale(-1 1)`;
  const insetScaleX = n(Math.max(0.79, (bw - 9) / bw));
  const insetScaleY = n(Math.max(0.79, (bh - 9) / bh));
  const insetTf = `translate(${n(cx)} ${n(cy)}) scale(${insetScaleX} ${insetScaleY}) translate(${n(-cx)} ${n(-cy)})`;
  const plateFill = isWideTank ? "#d4cec2" : "#d4d8dc";
  const plateDark = isWideTank ? "#a39b8e" : "#a1a8ae";
  const labelW = clamp(bw * 0.68, 38, 86);
  const labelH = clamp(bh * 0.27, 21, 40);
  const labelY = isBoss ? cy - labelH * 0.72 : isRound ? cy - labelH * 0.94 : cy - labelH * 0.7;
  const rubW = clamp(bw * 0.66, 30, 74);
  const rubH = clamp(bh * 0.2, 14, 28);
  const rubY = by + bh - rubH - Math.max(10, bh * 0.095);
  const modelText = cleanPlateName(p);
  const pwrText = pwrChip(entry);
  const serial = setNo(p);
  const sr = isRound ? 6.4 : clamp(Math.min(bw, bh) * 0.056, 3.8, 5.8);

  const rubberRibs = (rx, ry, rw, rh) => {
    const count = Math.max(4, Math.floor((rh - 5) / 3.4));
    const y0 = ry + (rh - (count - 1) * 3.4) / 2;
    let s = "";
    for (let i = 0; i < count; i++) {
      const ly = n(y0 + i * 3.4);
      s +=
        `<line x1="${n(rx + 4)}" y1="${ly}" x2="${n(rx + rw - 4)}" y2="${ly}" stroke="#fff" stroke-opacity=".1" stroke-width="1" stroke-linecap="round"/>` +
        `<line x1="${n(rx + 4)}" y1="${n(ly + 0.8)}" x2="${n(rx + rw - 4)}" y2="${n(ly + 0.8)}" stroke="#000" stroke-opacity=".45" stroke-width=".7"/>`;
    }
    return s;
  };

  const defs =
    `<defs>` +
    gutsDefs(pfx) +
    `<linearGradient id="${pfx}pm" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#f2f4f6"/><stop offset=".38" stop-color="${plateFill}"/><stop offset=".75" stop-color="${plateDark}"/><stop offset="1" stop-color="#8b9299"/>` +
    `</linearGradient>` +
    `</defs>`;

  const plateSVG =
    defs +
    `<g transform="${mirror}">` +
    `<g transform="translate(0 5)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".42">${d.body}</g></g>` +
    `<g fill="${d.c}">${d.body}</g>` +
    `<g fill="url(#${pfx}bl)" opacity=".36">${d.body}</g>` +
    `<g transform="${insetTf}">` +
    `<g fill="url(#${pfx}pm)" stroke="#3e444a" stroke-width="1.1">${d.body}</g>` +
    `<g fill="url(#${pfx}br)" opacity=".85">${d.body}</g>` +
    `<g fill="url(#${pfx}ca)" opacity=".22">${d.body}</g>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".58" stroke-width=".9" transform="translate(-.6 -.6)">${d.body}</g>` +
    `</g>` +
    `</g>` +
    (isRound
      ? [
          [cx - bw * 0.24, cy - bh * 0.24],
          [cx + bw * 0.24, cy - bh * 0.24],
          [cx - bw * 0.24, cy + bh * 0.24],
          [cx + bw * 0.24, cy + bh * 0.24]
        ]
          .map(
            ([fx, fy]) =>
              `<circle cx="${n(fx + 0.6)}" cy="${n(fy + 1)}" r="4.6" fill="#000" opacity=".46"/>` +
              `<circle cx="${n(fx)}" cy="${n(fy)}" r="4.3" fill="#202225" stroke="#0c0d0e" stroke-width=".65"/>` +
              `<circle cx="${n(fx - 1.1)}" cy="${n(fy - 1.1)}" r="1.4" fill="#fff" opacity=".24"/>`
          )
          .join("")
      : "") +
    (m.hasBattery && !isRound && !isBoss
      ? `<g>` +
        `<rect x="${n(cx - rubW / 2)}" y="${n(rubY)}" width="${n(rubW)}" height="${n(rubH)}" rx="3" fill="#191b1e" stroke="#0c0d0f" stroke-width=".9"/>` +
        rubberRibs(cx - rubW / 2, rubY, rubW, rubH) +
        `<rect x="${n(cx - 15)}" y="${n(rubY + rubH / 2 - 3.8)}" width="30" height="7.6" rx="1.4" fill="#111214" opacity=".9"/>` +
        vecText(cx, rubY + rubH / 2 + 1.4, "9V", 3.4, "#c8cfd6") +
        `</g>`
      : "") +
    // Dark etched factory spec badge using Pedal Pull's vector lettering
    `<g>` +
    `<rect x="${n(cx - labelW / 2 + 0.6)}" y="${n(labelY + 0.9)}" width="${n(labelW)}" height="${n(labelH)}" rx="2.8" fill="#000" opacity=".18"/>` +
    `<rect x="${n(cx - labelW / 2)}" y="${n(labelY)}" width="${n(labelW)}" height="${n(labelH)}" rx="2.6" fill="#212326" stroke="#585e64" stroke-width=".85"/>` +
    `<rect x="${n(cx - labelW / 2 + 1.6)}" y="${n(labelY + 1.6)}" width="${n(labelW - 3.2)}" height="${n(labelH - 3.2)}" rx="1.6" fill="none" stroke="rgba(255,255,255,.26)" stroke-width=".5"/>` +
    vecText(cx, labelY + labelH * 0.41, modelText, clamp(labelH * 0.22, 4.2, 6.2), "#f5ede0", { w: labelW - 10 }) +
    `<line x1="${n(cx - labelW * 0.36)}" y1="${n(labelY + labelH * 0.52)}" x2="${n(cx + labelW * 0.36)}" y2="${n(labelY + labelH * 0.52)}" stroke="#8d969e" stroke-opacity=".42" stroke-width=".45"/>` +
    vecText(cx, labelY + labelH * 0.71, pwrText, clamp(labelH * 0.13, 2.8, 3.8), "#e6c373", { w: labelW - 14 }) +
    vecText(cx, labelY + labelH * 0.89, serial, clamp(labelH * 0.11, 2.5, 3.3), "#b2bac1", { w: labelW - 16 }) +
    `</g>`;

  const screws = m.screws.map(s => ({
    ...s,
    r: sr,
    svg: screwHead(s.x, s.y, sr, s.kind, pfx)
  }));
  const screwsSVG = screws.map(s => s.svg).join("");

  return { d, meta: m, mirroredBody: `<g transform="${mirror}">${d.body}</g>`, screws, plateSVG, screwsSVG };
}

/* ---------- Quiet, architectural selection highlight (matches site's --signal #e2672a) ---------- */
function hotWrap(id, label, hotId, cx, cy, hw, hh, body) {
  const on = id === hotId;
  return (
    `<g class="cg-part${on ? " on" : ""}" data-chot="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}">` +
    `<rect class="cg-hit" x="${n(cx - hw)}" y="${n(cy - hh)}" width="${n(hw * 2)}" height="${n(hh * 2)}" rx="4" fill="transparent"/>` +
    (on
      ? `<rect class="cg-glow" x="${n(cx - hw - 1.4)}" y="${n(cy - hh - 1.4)}" width="${n(hw * 2 + 2.8)}" height="${n(hh * 2 + 2.8)}" rx="4.5" fill="rgba(226,103,42,.13)" stroke="#e2672a" stroke-width="1.5"/>` +
        `<rect x="${n(cx - hw - 0.5)}" y="${n(cy - hh - 0.5)}" width="${n(hw * 2 + 1)}" height="${n(hh * 2 + 1)}" rx="3.8" fill="none" stroke="#fff6e6" stroke-opacity=".55" stroke-width=".6"/>`
      : "") +
    body +
    `</g>`
  );
}

/* Calm vintage cloth/PVC hookup wire palette */
const W_SIG = "#d8d1be"; // warm ivory signal
const W_POW = "#b53f32"; // oxblood power
const W_GND = "#232528"; // matte charcoal ground
const W_ALT = "#5f7d58"; // vintage olive feedback/tone

/* ---------- True-proportion archetype interiors (ZERO stretching!) ---------- */
function pcbInterior(p, entry, arch, meta, hotId, xray, pfx, cw, ch) {
  const chip = shortChip(entry, "IC");
  const hots = arch.schematic?.hotspots || [];
  const hId = i => hots[i]?.id || hots[0]?.id || "stage";
  const hLbl = (i, fb) => hots.find(h => h.id === hId(i))?.title || fb;
  const wrap = (i, fb, cx, cy, hw, hh, body) => hotWrap(hId(i), hLbl(i, fb), hotId, cx, cy, hw, hh, body);

  // HERO: Binson Echorec (landscape 124×76)
  if (meta.isDrum) {
    return (
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="#2e3438" stroke="#768087" stroke-width="1.1"/>` +
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="url(#${pfx}br)" opacity=".4"/>` +
      wire("M120 34C96 34,86 24,78 24", W_POW, 1.45) +
      wire("M36 16C50 9,66 11,72 18", W_SIG, 1.3) +
      wire("M60 40C68 50,74 52,82 52", W_ALT, 1.3) +
      wire("M38 64C54 68,66 64,78 62", W_SIG, 1.25) +
      wrap(0, "Preamp Valve", 76, 20, 10, 11, vacuumTube(76, 18, 6.8, pfx, { label: "ECC83" })) +
      wrap(
        1,
        "Record Head",
        34,
        14,
        7,
        6,
        `<rect x="28" y="9" width="12" height="7" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>`
      ) +
      wrap(2, "Magnetic Drum", 34, 39, 22, 22, magDrum(34, 39, 21, pfx)) +
      wrap(
        3,
        "Playback Heads",
        56,
        39,
        8,
        12,
        `<rect x="54" y="34" width="8" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>` +
          `<rect x="29" y="59" width="10" height="7" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>` +
          `<rect x="7" y="34" width="8" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>`
      ) +
      wrap(
        4,
        "Turret Mixer",
        95,
        56,
        22,
        14,
        `<rect x="74" y="43" width="42" height="26" rx="2.6" fill="#5c3b20" stroke="#996d46" stroke-width=".85"/>` +
          `<rect x="74" y="43" width="42" height="26" rx="2.6" fill="url(#${pfx}ph)" opacity=".82"/>` +
          [82, 95, 108].map(tx => solderPad(tx, 48, 1.6, pfx) + solderPad(tx, 64, 1.6, pfx)).join("") +
          resistor(79, 56, 10, pfx, { h: 3.3 }) +
          capFilm(95, 52, 15, 8, { kind: "mustard" })
      ) +
      vacuumTube(102, 20, 6.4, pfx, { label: "ECC83" }) +
      magicEye(114, 34, 4.6, pfx)
    );
  }

  // ROUND: Fuzz Face (100×100 true circle)
  if (arch.id === "ff-2transistor") {
    return (
      `<circle cx="50" cy="50" r="45" fill="#000" opacity=".44" transform="translate(1.2 1.8)"/>` +
      `<circle cx="50" cy="50" r="44" fill="#9c7342" stroke="#473014" stroke-width="1.2"/>` +
      `<circle cx="50" cy="50" r="44" fill="url(#${pfx}ph)" opacity=".92"/>` +
      `<circle cx="50" cy="50" r="40.5" fill="none" stroke="#ffd899" stroke-opacity=".22" stroke-width=".7"/>` +
      wire("M90 48C78 46,72 40,65 40", W_POW, 1.6) +
      wire("M34 40C24 40,19 46,10 48", W_SIG, 1.6) +
      wire("M42 54L58 54", W_ALT, 1.35) +
      wire("M50 64L50 82", W_GND, 1.45) +
      capElec(23, 66, 6.2, pfx, { sleeve: "#2c68a8" }) +
      resistor(63, 24, 12, pfx, { bands: ["#8c3d19", "#171717", "#cf361d", "#d4a640"] }) +
      resistor(22, 24, 12, pfx, { bands: ["#cf361d", "#6e2e8c", "#171717", "#d4a640"] }) +
      wrap(0, "Q1 Transistor", 34, 42, 13, 13, metalCan(34, 42, 10.5, pfx, { label: chip.slice(0, 6) || "NKT275" })) +
      wrap(1, "Q2 Transistor", 65, 42, 13, 13, metalCan(65, 42, 10.5, pfx, { label: "Q2", gold: meta.isPosGnd })) +
      wrap(2, "Feedback Network", 50, 62, 16, 8, resistor(39, 62, 20, pfx, { h: 4.3 })) +
      wrap(3, "Output Cap", 52, 79, 15, 8, capFilm(39, 73, 24, 10, { kind: "mustard", label: ".01UF" }))
    );
  }

  // WIDE LANDSCAPE: Klon Centaur (124×76)
  if (arch.id === "klon-blend") {
    return (
      pcbSubstrate(2, 2, 120, 72, pfx, {
        col: "#216941",
        edge: "#60be88",
        traceCol: "#43a66e",
        traces: "M10 20H40L48 28H114M10 46H32L40 54H94L104 44M14 64H82L92 54H114M62 10V40M96 22V66"
      }) +
      resistor(56, 36, 13, pfx, { metal: true }) +
      resistor(12, 62, 14, pfx, { metal: true }) +
      capFilm(10, 39, 13, 8, { kind: "green", label: "68N" }) +
      capElec(102, 58, 6.8, pfx, { sleeve: "#1f2b3b" }) +
      capElec(106, 18, 5.2, pfx, { sleeve: "#234e8c" }) +
      wrap(0, "Charge Pump", 28, 22, 16, 11, dipIC(13, 15, 30, 14, pfx, { label: "MAX1044", pins: 4 })) +
      wrap(
        1,
        "Dual-Gang Gain",
        68,
        19,
        18,
        11,
        potBack(59, 19, 7.6, pfx, { label: "B100K" }) + potBack(77, 19, 7.6, pfx, { label: "B100K" })
      ) +
      wrap(
        2,
        "Germanium Diodes",
        92,
        40,
        16,
        12,
        diodeGlass(82, 34, 15, pfx, { col: "#d95b2b" }) + diodeGlass(82, 44, 15, pfx, { col: "#d95b2b" })
      ) +
      wrap(3, "Summing Op-Amp", 46, 52, 19, 12, dipIC(29, 44, 34, 15, pfx, { label: chip || "TL072", pins: 4 })) +
      (meta.isGooped ? epoxyGoop(62, 40, 44, 24, pfx, xray) : "")
    );
  }

  // WIDE LANDSCAPE: Fender 6G15 Spring Tank (124×76)
  if (arch.id === "spring-tank") {
    return (
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="#2c261f" stroke="#d4be96" stroke-width="1.2"/>` +
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="url(#${pfx}ca)" opacity=".22"/>` +
      wire("M24 32V42", W_POW, 1.55) +
      wire("M32 32L42 42", W_SIG, 1.35) +
      wire("M100 32L104 42", W_ALT, 1.4) +
      wire("M82 32L76 42", W_SIG, 1.35) +
      wrap(0, "Drive Valve", 56, 20, 11, 12, vacuumTube(56, 18, 7.2, pfx, { label: "6K6GT" })) +
      wrap(
        1,
        "Drive Transformer",
        24,
        19,
        14,
        12,
        `<rect x="11" y="8" width="26" height="22" rx="1.8" fill="#000" opacity=".46" transform="translate(1 1.4)"/>` +
          `<rect x="11" y="8" width="26" height="22" rx="1.6" fill="url(#${pfx}alu)" stroke="#1e2226" stroke-width=".75"/>` +
          `<rect x="14.5" y="11.5" width="19" height="15" rx="1" fill="#2e3338" stroke="#6c757d" stroke-width=".5"/>` +
          vecText(24, 20.5, "XFMR", 3.4, "#f3e1c3")
      ) +
      wrap(2, "Spring Tank", 62, 56, 54, 15, springPan(8, 42, 108, 28, pfx)) +
      wrap(3, "Recovery Valve", 82, 20, 10, 12, vacuumTube(82, 18, 6.7, pfx, { label: "12AX7" })) +
      wrap(4, "Mix Valve", 104, 20, 10, 12, vacuumTube(104, 18, 6.3, pfx, { label: "12AT7" }))
    );
  }

  // WIDE LANDSCAPE: Tape Echo (124×76)
  if (arch.id === "tape-echo") {
    const reel = (rx, ry) =>
      `<circle cx="${rx}" cy="${ry}" r="17" fill="#000" opacity=".44" transform="translate(1 1.4)"/>` +
      `<circle cx="${rx}" cy="${ry}" r="16.5" fill="#1e1b18" stroke="#52463a" stroke-width=".85"/>` +
      `<circle cx="${rx}" cy="${ry}" r="11.8" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".55"/>` +
      `<path d="M${rx} ${ry - 9.5}V${ry + 9.5}M${rx - 8.2} ${ry - 4.7}L${rx + 8.2} ${ry + 4.7}M${rx + 8.2} ${ry - 4.7}L${rx - 8.2} ${ry + 4.7}" stroke="#22262a" stroke-width="2.2"/>` +
      `<circle cx="${rx}" cy="${ry}" r="4" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".5"/>`;
    return (
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="#2c3234" stroke="#768186" stroke-width="1.1"/>` +
      `<rect x="1" y="1" width="122" height="74" rx="4" fill="url(#${pfx}br)" opacity=".42"/>` +
      reel(28, 28) +
      reel(96, 28) +
      wire("M28 45C46 53,78 53,96 45", "#402c1e", 2.4) +
      `<circle cx="62" cy="48" r="4.2" fill="url(#${pfx}mt)" stroke="#202428" stroke-width=".55"/>` +
      wrap(0, "Preamp", 18, 60, 11, 10, capElec(18, 60, 6.6, pfx)) +
      wrap(
        1,
        "Record Head",
        44,
        52,
        9,
        8,
        `<rect x="38" y="47" width="12" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".55"/>`
      ) +
      wrap(
        2,
        "Tape Loop",
        62,
        28,
        12,
        9,
        `<rect x="51" y="22" width="22" height="11" rx="2" fill="#3a2a1e" stroke="#b89872" stroke-width=".7"/>` +
          vecText(62, 29, "TAPE", 3.4, "#f3e1c3")
      ) +
      wrap(
        3,
        "Playback Head",
        80,
        52,
        9,
        8,
        `<rect x="74" y="47" width="12" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".55"/>`
      ) +
      wrap(4, "Echo Mixer", 102, 60, 14, 10, dipIC(88, 53, 28, 13, pfx, { label: chip || "PRE", pins: 3 }))
    );
  }

  // PORTRAIT: Wah Inductor (76×104)
  if (arch.id === "wah-inductor") {
    return (
      pcbSubstrate(2, 2, 72, 100, pfx, {
        col: "#245739",
        edge: "#55b57c",
        traceCol: "#3f9664",
        traces: "M8 44H30L38 52H68M10 78H46L56 68M22 30V88"
      }) +
      `<g>` +
      `<rect x="8" y="7" width="52" height="9" rx="1.4" fill="#000" opacity=".36" transform="translate(.5 .9)"/>` +
      `<rect x="8" y="7" width="52" height="9" rx="1.4" fill="#e6ebef" stroke="#2c3136" stroke-width=".7"/>` +
      `<path d="M12 7v9M17 7v9M22 7v9M27 7v9M32 7v9M37 7v9M42 7v9M47 7v9M52 7v9M56 7v9" stroke="#7d868e" stroke-width=".9"/>` +
      `<circle cx="34" cy="21" r="5.2" fill="url(#${pfx}brs)" stroke="#38280b" stroke-width=".65"/>` +
      `</g>` +
      capFilm(9, 76, 15, 9, { kind: "tropical" }) +
      capFilm(27, 79, 14, 8, { kind: "tropical" }) +
      resistor(10, 38, 12, pfx) +
      wrap(0, "Input Buffer", 19, 55, 11, 11, metalCan(19, 55, 7.6, pfx, { label: "Q1" })) +
      wrap(1, "LC Inductor", 50, 54, 19, 19, inductor(50, 54, 16.5, pfx, { kind: meta.hasFasel ? "fasel" : "halo" })) +
      wrap(2, "100k Sweep Pot", 34, 34, 11, 11, potBack(34, 34, 8.6, pfx, { label: "100K" })) +
      wrap(3, "Output Stage", 50, 84, 15, 11, resistor(38, 86, 14, pfx, { metal: true }) + capElec(60, 84, 5.2, pfx))
    );
  }

  // Landscape vs Portrait fallback for the remaining 9 archetypes (ALL uniform scaling!)
  const wide = cw > ch;
  if (arch.id === "muff-4stage" || arch.id === "muff-opamp") {
    const isOp = arch.id === "muff-opamp";
    if (wide) {
      return (
        pcbSubstrate(2, 2, 120, 72, pfx, {
          col: "#1e5a38",
          edge: "#4db374",
          traceCol: "#36945c",
          traces: "M10 22H112M10 40H112M14 58H108M34 12V64M88 12V64"
        }) +
        resistor(10, 40, 14, pfx) +
        resistor(50, 40, 15, pfx) +
        resistor(88, 40, 14, pfx) +
        capElec(16, 60, 5.6, pfx) +
        wrap(0, "Input Stage", 20, 21, 11, 11, metalCan(20, 21, 7.6, pfx, { label: "Q1" })) +
        wrap(1, "Clip Stage 1", 52, 22, 15, 11, diodeGlass(41, 17, 14, pfx) + diodeGlass(41, 26, 14, pfx)) +
        wrap(
          2,
          "Clip Stage 2",
          92,
          22,
          17,
          11,
          isOp
            ? dipIC(76, 15, 32, 14, pfx, { label: chip || "4558", pins: 4 })
            : diodeGlass(82, 17, 14, pfx) + diodeGlass(82, 26, 14, pfx)
        ) +
        wrap(
          3,
          "BMP Tone Stack",
          56,
          58,
          23,
          11,
          capFilm(34, 52, 16, 11, { kind: "blue", label: "4N" }) +
            capFilm(54, 52, 16, 11, { kind: "green", label: "10N" })
        ) +
        wrap(4, "Recovery Stage", 102, 58, 12, 12, metalCan(102, 58, 7.8, pfx, { label: "Q4" }))
      );
    }
    return (
      pcbSubstrate(2, 2, 72, 100, pfx, { col: "#1e5a38", edge: "#4db374", traceCol: "#36945c" }) +
      resistor(12, 46, 14, pfx) +
      resistor(44, 46, 14, pfx) +
      capElec(16, 86, 5.4, pfx) +
      wrap(0, "Input Stage", 18, 20, 11, 11, metalCan(18, 20, 7.2, pfx, { label: "Q1" })) +
      wrap(1, "Clip Stage 1", 50, 22, 15, 11, diodeGlass(40, 17, 13, pfx) + diodeGlass(40, 26, 13, pfx)) +
      wrap(
        2,
        "Clip Stage 2",
        38,
        58,
        16,
        11,
        isOp
          ? dipIC(22, 51, 32, 14, pfx, { label: chip || "4558", pins: 4 })
          : diodeGlass(28, 53, 13, pfx) + diodeGlass(28, 62, 13, pfx)
      ) +
      wrap(
        3,
        "BMP Tone Stack",
        36,
        78,
        20,
        9,
        capFilm(19, 73, 14, 9, { kind: "blue" }) + capFilm(37, 73, 14, 9, { kind: "green" })
      ) +
      wrap(4, "Recovery Stage", 56, 86, 11, 11, metalCan(56, 86, 7.2, pfx, { label: "Q4" }))
    );
  }

  if (arch.id === "phaser-allpass") {
    if (meta.isVibe) {
      return (
        pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, { col: "#21573f", edge: "#5dc293", traceCol: "#3ea374" }) +
        `<circle cx="${cw / 2}" cy="${ch / 2}" r="26" fill="#151719" stroke="#666f77" stroke-width="1.1"/>` +
        wrap(0, "Input Buffer", 14, 24, 10, 10, metalCan(14, 24, 6.2, pfx, { label: "Q1" })) +
        wrap(
          1,
          "Photocell Ring",
          cw / 2,
          ch / 2,
          22,
          22,
          [
            [cw / 2, ch / 2 - 19],
            [cw / 2, ch / 2 + 19],
            [cw / 2 - 19, ch / 2],
            [cw / 2 + 19, ch / 2]
          ]
            .map(
              ([px, py]) =>
                `<circle cx="${px}" cy="${py}" r="5.6" fill="#c97236" stroke="#f2dec0" stroke-width=".7"/>` +
                `<path d="M${px - 2.6} ${py - 1.6}h5.2M${px - 2.6} ${py}h5.2M${px - 2.6} ${py + 1.6}h5.2" stroke="#472108" stroke-width=".6"/>`
            )
            .join("")
        ) +
        wrap(
          2,
          "LFO Bulb",
          cw / 2,
          ch / 2,
          10,
          10,
          `<circle cx="${cw / 2}" cy="${ch / 2}" r="11" fill="url(#${pfx}tg)"/>` +
            `<circle cx="${cw / 2}" cy="${ch / 2}" r="6" fill="#ffe999" stroke="#d49326" stroke-width=".7"/>`
        ) +
        wrap(3, "Feedback", cw - 14, 20, 10, 9, trimpot(cw - 14, 20, 5, pfx)) +
        wrap(4, "Wet / Dry Mix", cw / 2, ch - 10, 14, 6, capFilm(cw / 2 - 11, ch - 15, 22, 8, { kind: "green" }))
      );
    }
    return (
      pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, { col: "#1d5c3f", edge: "#4dbd8a", traceCol: "#379c6e" }) +
      resistor(10, ch * 0.42, 11, pfx, { metal: true }) +
      capFilm(cw - 22, ch * 0.62, 12, 8, { kind: "red" }) +
      wrap(0, "Input Buffer", 18, 22, 11, 10, metalCan(18, 22, 6.8, pfx, { label: "FET" })) +
      wrap(
        1,
        "All-Pass Stages",
        cw / 2,
        ch * 0.5,
        24,
        13,
        dipIC(cw / 2 - 22, ch * 0.5 - 7.5, 44, 15, pfx, { label: chip || "APF", pins: 6 })
      ) +
      wrap(2, "LFO", cw - 20, 22, 13, 10, dipIC(cw - 32, 16, 24, 12, pfx, { label: "TL022", pins: 4 })) +
      wrap(3, "Feedback Trim", 18, ch - 16, 11, 9, trimpot(18, ch - 16, 5.4, pfx)) +
      wrap(4, "Wet / Dry Mix", cw - 18, ch - 16, 12, 9, capElec(cw - 18, ch - 16, 6.2, pfx))
    );
  }

  if (arch.id === "bbd-delay" || arch.id === "bbd-chorus") {
    const isCh = arch.id === "bbd-chorus";
    return (
      pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, {
        col: isCh ? "#194d6e" : "#1d5e3d",
        edge: isCh ? "#5bb0e8" : "#51bd84",
        traceCol: isCh ? "#3c85b5" : "#3a9c67"
      }) +
      trimpot(cw / 2, 18, 4.6, pfx) +
      capElec(14, ch - 16, 5.4, pfx) +
      wrap(
        0,
        isCh ? "Pre-Emphasis" : "Compander",
        20,
        20,
        13,
        10,
        dipIC(8, 14, 24, 12, pfx, { label: isCh ? "PRE" : "NE570", pins: 4 })
      ) +
      wrap(
        1,
        "BBD Chip",
        cw / 2,
        ch * 0.5,
        26,
        13,
        dipIC(cw / 2 - 24, ch * 0.5 - 7.5, 48, 15, pfx, { label: chip || (isCh ? "MN3007" : "MN3005"), pins: 7 })
      ) +
      wrap(2, "Clock Driver", cw - 20, 20, 13, 10, dipIC(cw - 32, 14, 24, 12, pfx, { label: "MN3101", pins: 4 })) +
      wrap(
        3,
        "Anti-Alias LPF",
        cw * 0.36,
        ch - 16,
        15,
        9,
        capFilm(cw * 0.36 - 13, ch - 21, 12, 8, { kind: "mustard" }) +
          capFilm(cw * 0.36 + 1, ch - 21, 11, 8, { kind: "red" })
      ) +
      wrap(4, "Wet / Dry Mix", cw - 18, ch - 16, 12, 9, capElec(cw - 18, ch - 16, 6.2, pfx, { sleeve: "#a83e2a" }))
    );
  }

  if (arch.id === "digital-dsp") {
    return (
      pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, {
        col: "#173d5c",
        edge: "#5ca6e6",
        traceCol: "#3472a3"
      }) +
      `<rect x="9" y="${ch - 22}" width="16" height="8" rx="4" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".55"/>` +
      wrap(0, "Input Buffer", 14, ch * 0.45, 9, 9, capFilm(8, ch * 0.45 - 5, 11, 10, { kind: "green" })) +
      wrap(1, "ADC", 20, 18, 12, 9, dipIC(9, 12, 22, 11, pfx, { label: "ADC", pins: 4 })) +
      wrap(2, "DSP Core", cw / 2, ch * 0.5, 18, 18, dspChip(cw / 2 - 16, ch * 0.5 - 16, 32, pfx, chip || "DSP")) +
      wrap(3, "DAC", cw - 20, 18, 12, 9, dipIC(cw - 31, 12, 22, 11, pfx, { label: "DAC", pins: 4 })) +
      wrap(4, "Mix / Output", cw - 16, ch - 16, 11, 9, capElec(cw - 16, ch - 16, 5.8, pfx))
    );
  }

  if (arch.id === "rat-hard-clip") {
    return (
      pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, { col: "#1b5933", edge: "#51bd78", traceCol: "#369458" }) +
      resistor(10, 16, 12, pfx) +
      capElec(cw - 14, 16, 5.2, pfx) +
      wrap(
        0,
        "Op-Amp Gain",
        cw * 0.42,
        ch * 0.42,
        17,
        11,
        dipIC(cw * 0.42 - 15, ch * 0.42 - 7, 30, 14, pfx, { label: chip || "LM308N", pins: 4 })
      ) +
      wrap(
        1,
        "Hard Clip Diodes",
        cw * 0.72,
        ch * 0.62,
        15,
        11,
        diodeGlass(cw * 0.72 - 10, ch * 0.62 - 5, 13, pfx, { col: "#e0462e" }) +
          diodeGlass(cw * 0.72 - 10, ch * 0.62 + 4, 13, pfx, { col: "#e0462e" })
      ) +
      wrap(
        2,
        "Filter Control",
        cw * 0.56,
        ch - 16,
        16,
        9,
        capFilm(cw * 0.56 - 14, ch - 21, 14, 9, { kind: "mustard" }) + resistor(cw * 0.56 + 4, ch - 16, 12, pfx)
      ) +
      wrap(3, "JFET Output", 18, ch - 18, 11, 11, metalCan(18, ch - 18, 7.2, pfx, { label: "JFET" }))
    );
  }

  if (arch.id === "oct-rectifier") {
    return (
      pcbSubstrate(2, 2, cw - 4, ch - 4, pfx, { col: "#542e1b", edge: "#d1844e", traceCol: "#8f512f" }) +
      resistor(10, ch - 18, 12, pfx) +
      wrap(0, "Preamp", 18, 28, 11, 11, metalCan(18, 28, 7.0, pfx, { label: "Q1" })) +
      wrap(
        1,
        "Phase Splitter",
        cw / 2,
        28,
        14,
        13,
        `<rect x="${cw / 2 - 12}" y="17" width="24" height="22" rx="1.8" fill="#000" opacity=".46" transform="translate(1 1.3)"/>` +
          `<rect x="${cw / 2 - 12}" y="17" width="24" height="22" rx="1.6" fill="url(#${pfx}alu)" stroke="#232629" stroke-width=".7"/>` +
          vecText(cw / 2, 29.5, "XFMR", 3.4, "#f3e1c3")
      ) +
      wrap(
        2,
        "Rectifier Bridge",
        cw - 20,
        ch * 0.56,
        14,
        15,
        diodeGlass(cw - 30, ch * 0.56 - 9, 13, pfx, { col: "#d95b2b" }) +
          diodeGlass(cw - 30, ch * 0.56, 13, pfx, { col: "#26282b" }) +
          diodeGlass(cw - 30, ch * 0.56 + 9, 13, pfx, { col: "#d95b2b" })
      ) +
      wrap(3, "Output Stage", cw * 0.42, ch - 16, 16, 10, capElec(cw * 0.34, ch - 16, 5.8, pfx))
    );
  }

  // Default TS / Blues Breaker (strictly uniform portrait 76×104 or landscape 124×76!)
  const isBB = arch.id === "bb-soft-clip";
  const pc = isBB ? "#194d6e" : "#1b6339";
  const pe = isBB ? "#5ab0e8" : "#4ec27c";
  const pt = isBB ? "#367eab" : "#36a163";
  if (wide) {
    return (
      pcbSubstrate(2, 2, 120, 72, pfx, { col: pc, edge: pe, traceCol: pt }) +
      resistor(12, 52, 13, pfx) +
      resistor(92, 54, 13, pfx) +
      capFilm(12, 34, 14, 9, { kind: "mustard", label: ".22" }) +
      diodeLED(110, 14, 2.7, isBB ? "#ffba3b" : "#ff3b2e") +
      wrap(0, "Clipping Diodes", 88, 22, 16, 11, diodeGlass(77, 17, 15, pfx) + diodeGlass(77, 26, 15, pfx)) +
      wrap(
        1,
        "Dual Op-Amp",
        56,
        38,
        19,
        12,
        dipIC(39, 31, 34, 14, pfx, { label: chip || (isBB ? "TL072" : "4558D"), pins: 4 })
      ) +
      wrap(2, "HP / Bass Cap", 26, 18, 12, 9, capFilm(15, 13, 19, 10, { kind: isBB ? "red" : "green", label: "47N" })) +
      wrap(3, "Tone / Recovery", 66, 58, 20, 10, capElec(52, 58, 5.8, pfx) + resistor(63, 58, 16, pfx, { metal: true }))
    );
  }
  return (
    pcbSubstrate(2, 2, 72, 100, pfx, {
      col: pc,
      edge: pe,
      traceCol: pt,
      traces: "M8 22H26L34 30H68M8 54H24L32 62H68M10 86H44L52 78H68M22 12V88M54 12V48"
    }) +
    resistor(10, 62, 12, pfx, { bands: ["#cf8722", "#8c3d19", "#cf361d", "#d4a640"] }) +
    resistor(44, 62, 12, pfx, { bands: ["#171717", "#6e2e8c", "#cf361d", "#d4a640"] }) +
    resistor(10, 76, 12, pfx) +
    capFilm(10, 84, 14, 9, { kind: "mustard", label: ".22" }) +
    diodeLED(62, 12, 2.5, isBB ? "#ffba3b" : "#ff3b2e") +
    wrap(0, "Clipping Diodes", 52, 28, 15, 11, diodeGlass(42, 23, 13, pfx) + diodeGlass(42, 32, 13, pfx)) +
    wrap(
      1,
      "Dual Op-Amp",
      38,
      46,
      19,
      12,
      dipIC(20, 39, 36, 14, pfx, { label: chip || (isBB ? "TL072" : "4558D"), pins: 4 })
    ) +
    wrap(2, "HP / Bass Cap", 20, 22, 12, 9, capFilm(9, 17, 19, 10, { kind: isBB ? "red" : "green", label: "47N" })) +
    wrap(3, "Tone / Recovery", 48, 84, 19, 10, capElec(36, 84, 6.2, pfx) + resistor(47, 84, 14, pfx, { metal: true }))
  );
}

/* ---------- Full studio-craft open gutshot SVG ---------- */
export function gutsSVG(p, entry, arch, opts = {}) {
  const { hotId = "", xray = false, large = false, idPrefix = "gt", showTray = false } = opts;
  const m = chassisMeta(p, entry, arch);
  const { d, sock, bx, by, bw, bh, cx, cy, isRound, isWah, isBoss, isWideTank, hasBattery, screws, isPosGnd } = m;
  const pfx = `${idPrefix}${p.id.replace(/[^a-z0-9]/gi, "")}`;
  const mirror = `translate(${n(2 * cx)} 0) scale(-1 1)`;
  const ix = n(bx + 7);
  const iy = n(by + 7);
  const iw = Math.max(16, n(bw - 14));
  const ih = Math.max(16, n(bh - 14));
  const inScaleX = n(Math.max(0.77, (bw - 9) / bw));
  const inScaleY = n(Math.max(0.77, (bh - 9) / bh));
  const inTf = `translate(${n(cx)} ${n(cy)}) scale(${inScaleX} ${inScaleY}) translate(${n(-cx)} ${n(-cy)})`;

  // Reserve clean room for upper pots & bottom 9V battery
  const potNodes = d.tops.filter(t => t.kind === "knob").slice(0, 6);
  const topReserve = potNodes.length && !isWideTank && !isWah ? Math.min(25, ih * 0.21) : 6;
  const botReserve =
    hasBattery && !isRound
      ? Math.min(isBoss ? 36 : 29, ih * (isBoss ? 0.27 : 0.23))
      : isRound
        ? Math.min(27, ih * 0.24)
        : 8;
  const pcbX = n(ix + iw * 0.05);
  const pcbY = n(iy + topReserve);
  const pcbW = Math.max(14, n(iw * 0.9));
  const pcbH = Math.max(14, n(ih - topReserve - botReserve));

  // STRICTLY UNIFORM SCALING — zero stretched ovals anywhere!
  const [natW, natH] = isRound ? [100, 100] : pcbW >= pcbH * 0.95 ? [124, 76] : [76, 104];
  const u = Math.min(pcbW / natW, pcbH / natH);
  const tx = n(pcbX + (pcbW - natW * u) / 2);
  const ty = n(pcbY + (pcbH - natH * u) / 2);
  const pcbTf = `translate(${tx} ${ty}) scale(${n(u)})`;

  // Mirrored jacks (real inside view flips left <-> right)
  const inJack = sock.in ? [sock.in[0], mirrorX(sock.in[1], cx), sock.in[2]] : ["r", bx + bw, cy];
  const outJack = sock.out ? [sock.out[0], mirrorX(sock.out[1], cx), sock.out[2]] : ["l", bx, cy];
  const jInX = clamp(inJack[1], bx + 4, bx + bw - 4);
  const jInY = clamp(inJack[2], by + 12, by + bh - 12);
  const jOutX = clamp(outJack[1], bx + 4, bx + bw - 4);
  const jOutY = clamp(outJack[2], by + 12, by + bh - 12);

  // Calm vintage cloth/PVC wire harness from Alpha pot backs
  const potCols = [W_POW, W_SIG, W_ALT, W_GND, W_SIG, W_ALT];
  const potWires = potNodes
    .map((t, i) => {
      const px = clamp(mirrorX(t.x, cx), ix + 9, ix + iw - 9);
      const py = clamp(t.y, iy + 8, iy + topReserve + 1);
      return wire(
        `M${n(px - 1.5)} ${n(py + 6)}Q${n(px - 1.5)} ${n(pcbY - 1)},${n(px)} ${n(pcbY + 4)}`,
        potCols[i % potCols.length],
        1.25
      );
    })
    .join("");
  const pots = potNodes
    .map(t => {
      const px = clamp(mirrorX(t.x, cx), ix + 9, ix + iw - 9);
      const py = clamp(t.y, iy + 8, iy + topReserve + 1);
      return potBack(px, py, clamp(iw * 0.082, 5.2, 7.6), pfx);
    })
    .join("");

  // Optional cobalt-blue 3PDT footswitch
  const footTop =
    !isWah && !isWideTank && !isRound && hasBattery && iw >= 70
      ? switch3PDT(cx - iw * 0.34, iy + ih - botReserve * 0.52, 11.5, pfx)
      : "";

  // Clean jack hookup wires routed neatly behind the PCB edge
  const jackWires =
    wire(
      `M${n(jInX)} ${n(jInY)} C${n(jInX + (jInX < cx ? 8 : -8))} ${n(jInY)},${n(cx + 12)} ${n(ty + natH * u * 0.4)},${n(tx + natW * u * 0.85)} ${n(ty + natH * u * 0.4)}`,
      W_POW,
      1.45
    ) +
    wire(
      `M${n(jOutX)} ${n(jOutY)} C${n(jOutX + (jOutX < cx ? 8 : -8))} ${n(jOutY)},${n(cx - 12)} ${n(ty + natH * u * 0.4)},${n(tx + natW * u * 0.15)} ${n(ty + natH * u * 0.4)}`,
      W_ALT,
      1.45
    );

  // Copper-top (or vintage +GND) 9V battery clearing Boss bottom thumbscrew boss
  const battW = clamp(iw * (footTop ? 0.54 : 0.64), 28, 58);
  const battH = clamp(isBoss ? 16 : botReserve - 6, 13, 20);
  const battX = n(footTop ? cx - battW * 0.34 : cx - battW / 2);
  const battY = n(isBoss ? iy + ih - battH - 15 : iy + ih - battH - 3.5);
  const battery = hasBattery
    ? wire(
        `M${n(battX - 2)} ${n(battY + 4)}C${n(battX - 6)} ${n(battY - 4)},${n(battX + 2)} ${n(ty + natH * u)},${n(battX + 6)} ${n(ty + natH * u)}`,
        W_POW,
        1.35
      ) +
      wire(
        `M${n(battX - 2)} ${n(battY + battH - 4)}C${n(battX - 7)} ${n(battY - 2)},${n(battX + 6)} ${n(ty + natH * u)},${n(battX + 10)} ${n(ty + natH * u)}`,
        W_GND,
        1.35
      ) +
      battery9V(battX, battY, battW, battH, pfx, { posGnd: isPosGnd })
    : "";

  // Raised cast-aluminum corner screw bosses with dark threaded bores
  const bosses = m.screws
    .map(
      s =>
        `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="4.1" fill="url(#${pfx}alu)" stroke="#2b3035" stroke-width=".6"/>` +
        `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="1.9" fill="#17191c" stroke="#858c94" stroke-width=".4"/>`
    )
    .join("");

  // Brushed-steel magnetic screw tray in Full-Screen Workbench (clean, zero debug label!)
  const trayX = n(bx + bw + 32);
  const trayY = n(by + 20);
  const tray =
    showTray && large
      ? `<g>` +
        `<circle cx="${trayX}" cy="${trayY}" r="17" fill="#000" opacity=".28" transform="translate(1 1.6)"/>` +
        `<circle cx="${trayX}" cy="${trayY}" r="16.5" fill="url(#${pfx}tr)" stroke="#5c636b" stroke-width="1.2"/>` +
        `<circle cx="${trayX}" cy="${trayY}" r="12" fill="none" stroke="rgba(0,0,0,.22)" stroke-width=".9"/>` +
        `<circle cx="${trayX}" cy="${trayY}" r="11.2" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".5"/>` +
        screws
          .slice(0, 4)
          .map((s, i) => {
            const ox = screws.length === 1 ? 0 : (i % 2 ? 1 : -1) * 4.6;
            const oy = screws.length === 1 ? 0 : (i > 1 ? 1 : -1) * 4.6;
            return screwHead(trayX + ox, trayY + oy, 3.4, s.kind, pfx);
          })
          .join("") +
        `</g>`
      : "";

  // Blueprint X-Ray Schematic overlay matching Pedal Pull's drafting paper palette
  const [svW, svH] = arch.schematic?.viewBox || [256, 152];
  const xrayLayer = xray
    ? `<g class="cg-xray">` +
      `<rect x="${tx - 2}" y="${ty - 2}" width="${n(natW * u + 4)}" height="${n(natH * u + 4)}" rx="4" fill="var(--cc-bg,#eef3f8)" fill-opacity=".92" stroke="var(--cc-wire,#274d75)" stroke-width="1.3" stroke-dasharray="3 2"/>` +
      `<svg x="${tx}" y="${ty}" width="${n(natW * u)}" height="${n(natH * u)}" viewBox="0 0 ${svW} ${svH}" preserveAspectRatio="xMidYMid meet">${renderSchematic(arch, hotId, p.n).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>` +
      `</g>`
    : "";

  const defs =
    `<defs>` + gutsDefs(pfx) + `<clipPath id="${pfx}cv" transform="${inTf}">${d.body}</clipPath>` + `</defs>`;

  const vb =
    large && showTray
      ? `viewBox="${n(bx - 16)} ${n(by - 12)} ${n(bw + 76)} ${n(bh + 28)}" preserveAspectRatio="xMidYMid meet"`
      : "";

  const inner =
    defs +
    `<g transform="${mirror}">` +
    // deep grounded enclosure shadow + painted outer case wall
    `<g transform="translate(0 5)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".44">${d.body}</g></g>` +
    `<g fill="${d.c}">${d.body}</g>` +
    `<g fill="url(#${pfx}bl)" opacity=".36">${d.body}</g>` +
    // raw machined die-cast aluminum rim + recessed cavity with true directional inner shadows
    `<g transform="${inTf}">` +
    `<g fill="url(#${pfx}alu)" stroke="#f0f3f6" stroke-opacity=".55" stroke-width="1.2">${d.body}</g>` +
    `<g fill="url(#${pfx}ca)" opacity=".65">${d.body}</g>` +
    `<g fill="none" stroke="#000" stroke-opacity=".46" stroke-width="3.6" transform="translate(1.2 1.5)">${d.body}</g>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" transform="translate(-1 -1)">${d.body}</g>` +
    `</g>` +
    `</g>` +
    `<g clip-path="url(#${pfx}cv)">` +
    potWires +
    jackWires +
    pots +
    footTop +
    `<g transform="${pcbTf}">${pcbInterior(p, entry, arch, m, hotId, xray, pfx, natW, natH)}</g>` +
    battery +
    bosses +
    `</g>` +
    jackOpen(
      clamp(outJack[1], bx - 3, bx + bw + 3),
      clamp(outJack[2], by + 10, by + bh - 10),
      outJack[0] === "r" ? "r" : "l",
      pfx
    ) +
    jackOpen(
      clamp(inJack[1], bx - 3, bx + bw + 3),
      clamp(inJack[2], by + 10, by + bh - 10),
      inJack[0] === "l" ? "l" : "r",
      pfx
    ) +
    xrayLayer +
    tray;

  return vb
    ? `<svg ${vb} class="cg-svg${xray ? " is-xray" : ""}" aria-label="${esc(p.n)} internal wiring">${inner}</svg>`
    : inner;
}
