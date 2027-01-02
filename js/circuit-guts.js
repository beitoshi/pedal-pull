/* Pedal Pull: studio-craft real-life backplates and internal wiring ("gutshots") for all 195 pedals.
   Built on js/guts-kit.js (sister module to js/draw-kit.js) so every surface, fastener, solder fillet,
   copper trace, hookup wire, capacitor, diode, IC, valve, inductor, spring tank, and magnetic drum matches
   the lighting, texture, and visual polish of Pedal Pull's front pedal illustrations. */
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
  wire
} from "./guts-kit.js";

const n = v => (Number.isFinite(v) ? +v.toFixed(2) : 0);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mirrorX = (x, cx) => 2 * cx - x;

function pwrChip(entry) {
  if (entry?.gnd === "ac") return "AC MAINS";
  if (entry?.gnd === "pos") return "+GND · 9V";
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
  const isTube =
    entry.gnd === "ac" ||
    /\b(12AX7|ECC83|6K6|6P1|tube|valve)\b/i.test(`${(entry.parts || []).join(" ")} ${entry.sum || ""}`);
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
    const dy = Math.max(10, bh * 0.15);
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
    isTube,
    isMini,
    hasBattery,
    hasFasel,
    isPosGnd
  };
}

/* Illustrated driver with local <defs> so js/make.js drops it cleanly into .mtool */
export function toolSVG(kind = "phillips") {
  const pfx = "tl" + kind;
  return `<defs>${gutsDefs(pfx)}</defs>${driverTool(kind, pfx)}`;
}

/* ---------- Studio-grade Backplate for flip & unscrew sequence ---------- */
export function backplateLayers(p, entry, arch) {
  const m = chassisMeta(p, entry, arch);
  const { d, cx, cy, bx, by, bw, bh, isRound, isWideTank, isBoss, isWah } = m;
  const pfx = "bp" + p.id.replace(/[^a-z0-9]/gi, "");
  const mirror = `translate(${n(2 * cx)} 0) scale(-1 1)`;
  const insetScaleX = n(Math.max(0.78, (bw - 9) / bw));
  const insetScaleY = n(Math.max(0.78, (bh - 9) / bh));
  const insetTf = `translate(${n(cx)} ${n(cy)}) scale(${insetScaleX} ${insetScaleY}) translate(${n(-cx)} ${n(-cy)})`;
  const plateFill = isWideTank ? "#cdc7ba" : "#d0d5d9";
  const plateDark = isWideTank ? "#9c9487" : "#9ea5ac";
  const labelW = clamp(bw * 0.68, 38, 86);
  const labelH = clamp(bh * 0.28, 22, 42);
  const labelY = isBoss ? cy - labelH * 0.72 : isRound ? cy - labelH * 0.92 : cy - labelH * 0.7;
  const rubW = clamp(bw * 0.66, 30, 74);
  const rubH = clamp(bh * 0.2, 14, 28);
  const rubY = by + bh - rubH - Math.max(10, bh * 0.095);
  const modelText = cleanPlateName(p);
  const fontSz = clamp(Math.min((labelW - 10) / Math.max(4, modelText.length * 0.62), 7.4), 3.8, 7.4);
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
    `<stop offset="0" stop-color="#f2f4f6"/><stop offset=".38" stop-color="${plateFill}"/><stop offset=".75" stop-color="${plateDark}"/><stop offset="1" stop-color="#878e95"/>` +
    `</linearGradient>` +
    `<clipPath id="${pfx}cl" transform="${insetTf}">${d.body}</clipPath>` +
    `</defs>`;

  const plateSVG =
    defs +
    `<g transform="${mirror}">` +
    // thick cast edge shadow underneath
    `<g transform="translate(0 5)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".46">${d.body}</g></g>` +
    // outer painted shell with directional bench light
    `<g fill="${d.c}">${d.body}</g>` +
    `<g fill="url(#${pfx}bl)" opacity=".4">${d.body}</g>` +
    // recessed brushed steel / cast-aluminum bottom cover plate
    `<g transform="${insetTf}">` +
    `<g fill="url(#${pfx}pm)" stroke="#3e444a" stroke-width="1.15">${d.body}</g>` +
    `<g fill="url(#${pfx}br)" opacity=".82">${d.body}</g>` +
    `<g fill="url(#${pfx}ca)" opacity=".28">${d.body}</g>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9" transform="translate(-.6 -.6)">${d.body}</g>` +
    `</g>` +
    `</g>` +
    // 4 molded rubber feet on circular Fuzz Face
    (isRound
      ? [
          [cx - bw * 0.24, cy - bh * 0.24],
          [cx + bw * 0.24, cy - bh * 0.24],
          [cx - bw * 0.24, cy + bh * 0.24],
          [cx + bw * 0.24, cy + bh * 0.24]
        ]
          .map(
            ([fx, fy]) =>
              `<circle cx="${n(fx + 0.6)}" cy="${n(fy + 1)}" r="4.6" fill="#000" opacity=".48"/>` +
              `<circle cx="${n(fx)}" cy="${n(fy)}" r="4.3" fill="#202225" stroke="#0c0d0e" stroke-width=".65"/>` +
              `<circle cx="${n(fx - 1.1)}" cy="${n(fy - 1.1)}" r="1.4" fill="#fff" opacity=".24"/>`
          )
          .join("")
      : "") +
    // ribbed rubber anti-slip pad / 9V battery door on classic stompboxes
    (m.hasBattery && !isRound && !isBoss
      ? `<g>` +
        `<rect x="${n(cx - rubW / 2)}" y="${n(rubY)}" width="${n(rubW)}" height="${n(rubH)}" rx="3" fill="#191b1e" stroke="#0c0d0f" stroke-width=".9"/>` +
        rubberRibs(cx - rubW / 2, rubY, rubW, rubH) +
        `<rect x="${n(cx - 17)}" y="${n(rubY + rubH / 2 - 4.2)}" width="34" height="8.4" rx="1.5" fill="#111214" opacity=".88"/>` +
        `<text x="${cx}" y="${n(rubY + rubH / 2 + 1.8)}" fill="#c8cfd6" font-size="3.9" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">9V BATTERY</text>` +
        `</g>`
      : "") +
    // stamped factory serial & spec nameplate
    `<g>` +
    `<rect x="${n(cx - labelW / 2 + 0.6)}" y="${n(labelY + 0.9)}" width="${n(labelW)}" height="${n(labelH)}" rx="2.8" fill="#000" opacity=".18"/>` +
    `<rect x="${n(cx - labelW / 2)}" y="${n(labelY)}" width="${n(labelW)}" height="${n(labelH)}" rx="2.6" fill="#232528" stroke="#5c6268" stroke-width=".85"/>` +
    `<rect x="${n(cx - labelW / 2 + 1.6)}" y="${n(labelY + 1.6)}" width="${n(labelW - 3.2)}" height="${n(labelH - 3.2)}" rx="1.6" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".5"/>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.39)}" fill="#f6efe2" font-size="${n(fontSz)}" font-weight="900" text-anchor="middle" font-family="system-ui,sans-serif">${esc(modelText)}</text>` +
    `<line x1="${n(cx - labelW * 0.36)}" y1="${n(labelY + labelH * 0.5)}" x2="${n(cx + labelW * 0.36)}" y2="${n(labelY + labelH * 0.5)}" stroke="#8d969e" stroke-opacity=".45" stroke-width=".45"/>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.68)}" fill="#ffd88a" font-size="${n(clamp(fontSz * 0.56, 3.2, 4.6))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(pwrText)}</text>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.88)}" fill="#aeb6bd" font-size="${n(clamp(fontSz * 0.48, 2.9, 4.1))}" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">${esc(serial)}</text>` +
    `</g>` +
    (isWah
      ? `<text x="${cx}" y="${n(by + bh * 0.14)}" fill="#3d4348" font-size="3.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace" opacity=".75">PAT. PEND.</text>`
      : "");

  const screws = m.screws.map(s => ({
    ...s,
    r: sr,
    svg: screwHead(s.x, s.y, sr, s.kind, pfx)
  }));
  const screwsSVG = screws.map(s => s.svg).join("");

  return { d, meta: m, mirroredBody: `<g transform="${mirror}">${d.body}</g>`, screws, plateSVG, screwsSVG };
}

/* ---------- Clickable component wrapper with warm amber glow ring ---------- */
function hotWrap(id, label, hotId, cx, cy, hw, hh, body) {
  const on = id === hotId;
  return (
    `<g class="cg-part${on ? " on" : ""}" data-chot="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}">` +
    `<rect class="cg-hit" x="${n(cx - hw)}" y="${n(cy - hh)}" width="${n(hw * 2)}" height="${n(hh * 2)}" rx="4" fill="transparent"/>` +
    (on
      ? `<rect class="cg-glow" x="${n(cx - hw - 1.6)}" y="${n(cy - hh - 1.6)}" width="${n(hw * 2 + 3.2)}" height="${n(hh * 2 + 3.2)}" rx="4.5" fill="rgba(255,196,72,.22)" stroke="#ffc448" stroke-width="1.9"/>`
      : "") +
    body +
    `</g>`
  );
}

const silk = (x, y, txt, col = "rgba(255,255,255,.72)", sz = 3.2) =>
  `<text x="${n(x)}" y="${n(y)}" fill="${col}" font-size="${sz}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(txt)}</text>`;

/* ---------- All 15 archetype-specific dense boutique PCBs & hero mechanisms (in normalized 100×100 PCB space) ---------- */
function pcbInterior(p, entry, arch, meta, hotId, xray, pfx) {
  const chip = shortChip(entry, "IC");
  const hots = arch.schematic?.hotspots || [];
  const hId = i => hots[i]?.id || hots[0]?.id || "stage";
  const hLbl = (i, fb) => hots.find(h => h.id === hId(i))?.title || fb;
  const wrap = (i, fb, cx, cy, hw, hh, body) => hotWrap(hId(i), hLbl(i, fb), hotId, cx, cy, hw, hh, body);

  // HERO: Binson Echorec spinning magnetic drum + 4 radial heads + ECC83 valves + EM81 magic eye + turret strip
  if (meta.isDrum) {
    return (
      `<rect x="1" y="1" width="98" height="98" rx="4.5" fill="#2e3438" stroke="#768087" stroke-width="1.1"/>` +
      `<rect x="1" y="1" width="98" height="98" rx="4.5" fill="url(#${pfx}br)" opacity=".45"/>` +
      wire("M96 42C78 40,66 26,56 26", "#d94f3e", 1.5) +
      wire("M30 22C42 12,56 14,62 20", "#f0c859", 1.4) +
      wire("M54 50C60 66,64 68,69 68", "#3ea35f", 1.4) +
      wire("M34 74C46 82,54 80,62 79", "#f5ede0", 1.3) +
      wrap(0, "Preamp Valve", 63, 25, 11, 13, vacuumTube(63, 24, 7.2, pfx, { label: "ECC83" })) +
      wrap(
        1,
        "Record Head",
        30,
        19,
        8,
        7,
        `<rect x="24" y="13" width="12" height="8" rx="1.4" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".7"/>`
      ) +
      wrap(2, "Magnetic Drum", 30, 50, 24, 24, magDrum(30, 50, 22, pfx) + silk(30, 67, "DRUM", "#22262a", 3.4)) +
      wrap(
        3,
        "Playback Heads",
        50,
        50,
        9,
        14,
        `<rect x="47" y="45" width="8.5" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>` +
          `<rect x="25.5" y="70" width="9" height="8" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>` +
          `<rect x="6" y="45" width="8.5" height="9" rx="1.2" fill="url(#${pfx}brs)" stroke="#2b200a" stroke-width=".6"/>`
      ) +
      wrap(
        4,
        "Turret Mixer",
        75,
        75,
        20,
        16,
        `<rect x="57" y="60" width="36" height="29" rx="2.8" fill="#5c3b20" stroke="#996d46" stroke-width=".9"/>` +
          `<rect x="57" y="60" width="36" height="29" rx="2.8" fill="url(#${pfx}ph)" opacity=".8"/>` +
          [64, 75, 86].map(tx => solderPad(tx, 66, 1.8, pfx) + solderPad(tx, 83, 1.8, pfx)).join("") +
          resistor(61, 74.5, 9, pfx, { h: 3.3 }) +
          capFilm(75, 70.5, 13, 8, { kind: "mustard" })
      ) +
      vacuumTube(84, 24, 6.8, pfx, { label: "ECC83" }) +
      magicEye(74, 46, 5.2, pfx) +
      silk(74, 54.5, "EM81", "#9ed9af", 2.9)
    );
  }

  switch (arch.id) {
    case "ff-2transistor":
      // Round vintage Bakelite perfboard with oversized chrome Ge/Si cans, Philips mustard caps & cloth wires
      return (
        `<circle cx="50" cy="50" r="45" fill="#000" opacity=".46" transform="translate(1.2 1.8)"/>` +
        `<circle cx="50" cy="50" r="44" fill="#9c7342" stroke="#473014" stroke-width="1.3"/>` +
        `<circle cx="50" cy="50" r="44" fill="url(#${pfx}ph)" opacity=".9"/>` +
        `<circle cx="50" cy="50" r="41" fill="none" stroke="#ffd899" stroke-opacity=".22" stroke-width=".7"/>` +
        wire("M90 48C78 46,72 40,65 40", "#d94f3e", 1.7) +
        wire("M34 40C24 40,19 46,10 48", "#f0c859", 1.7) +
        wire("M42 54L58 54", "#46a35e", 1.4) +
        wire("M50 64L50 82", "#2d6cb5", 1.5) +
        capElec(24, 66, 6.2, pfx, { sleeve: "#2c68a8" }) +
        resistor(63, 24, 12, pfx, { bands: ["#8c3d19", "#171717", "#cf361d", "#d4a640"] }) +
        resistor(22, 24, 12, pfx, { bands: ["#cf361d", "#6e2e8c", "#171717", "#d4a640"] }) +
        wrap(
          0,
          "Q1 Transistor",
          34,
          42,
          13,
          13,
          metalCan(34, 42, 10.5, pfx, { label: chip.slice(0, 6) || "NKT275" }) + silk(34, 56.5, "Q1", "#2b1c0a", 3.1)
        ) +
        wrap(
          1,
          "Q2 Transistor",
          65,
          42,
          13,
          13,
          metalCan(65, 42, 10.5, pfx, { label: "Q2", gold: meta.isPosGnd }) + silk(65, 56.5, "Q2", "#2b1c0a", 3.1)
        ) +
        wrap(
          2,
          "Feedback Network",
          50,
          62,
          16,
          8,
          resistor(38, 62, 19, pfx, { h: 4.3 }) + silk(50, 56.5, "R3", "#2b1c0a", 2.9)
        ) +
        wrap(3, "Output Cap", 52, 79, 15, 8, capFilm(39, 73, 24, 10, { kind: "mustard", label: ".01uF" })) +
        silk(50, 15.5, meta.isPosGnd ? "POSITIVE GND" : "NEGATIVE GND", "#2b1c0a", 3.4)
      );

    case "klon-blend":
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, {
          col: "#216e44",
          edge: "#62c78c",
          traceCol: "#44ad71",
          traces: "M10 26H32L40 34H88M10 56H24L32 64H72L82 54M14 82H62L72 72H88M48 12V48M76 28V82"
        }) +
        resistor(46, 44, 12, pfx, { metal: true }) +
        resistor(12, 82, 14, pfx, { metal: true }) +
        capFilm(10, 48, 12, 8, { kind: "green", label: "68n" }) +
        capElec(78, 80, 6.8, pfx, { sleeve: "#1f2b3b" }) +
        capElec(82, 24, 5.2, pfx, { sleeve: "#234e8c" }) +
        wrap(
          0,
          "Charge Pump",
          24,
          30,
          15,
          12,
          dipIC(11, 22, 26, 15, pfx, { label: "MAX1044", pins: 4 }) + silk(24, 42, "IC3", "#e2f5ea", 2.8)
        ) +
        wrap(
          1,
          "Dual-Gang Gain",
          56,
          23,
          17,
          12,
          potBack(49, 22, 7.6, pfx, { label: "B100K" }) + potBack(63, 22, 7.6, pfx, { label: "B100K" })
        ) +
        wrap(
          2,
          "Germanium Diodes",
          74,
          53,
          16,
          13,
          diodeGlass(63, 47, 15, pfx, { col: "#d95b2b" }) +
            diodeGlass(63, 57, 15, pfx, { col: "#d95b2b" }) +
            silk(74, 65, "1N34A", "#e2f5ea", 2.7)
        ) +
        wrap(
          3,
          "Summing Op-Amp",
          36,
          64,
          19,
          13,
          dipIC(20, 56, 32, 16, pfx, { label: chip || "TL072", pins: 4 }) + silk(36, 77, "IC1 / IC2", "#e2f5ea", 2.8)
        ) +
        (meta.isGooped ? epoxyGoop(50, 54, 37, 26, pfx, xray) : "")
      );

    case "wah-inductor":
      return (
        pcbSubstrate(3, 5, 94, 90, pfx, {
          col: "#245739",
          edge: "#55b57c",
          traceCol: "#3f9664",
          traces: "M8 48H32L42 58H86M12 78H52L64 66M26 32V82"
        }) +
        // precision toothed white nylon rack & brass pinion driving 100k pot
        `<g>` +
        `<rect x="12" y="9" width="54" height="10" rx="1.6" fill="#000" opacity=".36" transform="translate(.6 1)"/>` +
        `<rect x="12" y="9" width="54" height="10" rx="1.5" fill="#e6ebef" stroke="#2c3136" stroke-width=".75"/>` +
        `<path d="M16 9v10M21 9v10M26 9v10M31 9v10M36 9v10M41 9v10M46 9v10M51 9v10M56 9v10M61 9v10" stroke="#7d868e" stroke-width="1"/>` +
        `<circle cx="39" cy="24" r="5.6" fill="url(#${pfx}brs)" stroke="#38280b" stroke-width=".7"/>` +
        `</g>` +
        capFilm(10, 68, 16, 10, { kind: "tropical" }) +
        capFilm(29, 71, 14, 9, { kind: "tropical" }) +
        resistor(12, 37, 12, pfx) +
        wrap(
          0,
          "Input Buffer",
          19,
          54,
          12,
          11,
          metalCan(19, 53, 7.6, pfx, { label: "Q1" }) + silk(19, 64.5, "MPSA18", "#e2f5ea", 2.5)
        ) +
        wrap(
          1,
          "LC Inductor",
          69,
          53,
          20,
          21,
          inductor(69, 52, 17, pfx, { kind: meta.hasFasel ? "fasel" : "halo" }) +
            silk(69, 75, meta.hasFasel ? "FASEL 500mH" : "HALO COIL", "#ffd88a", 2.8)
        ) +
        wrap(2, "100k Sweep Pot", 40, 36, 12, 12, potBack(40, 36, 9.2, pfx, { label: "100K" })) +
        wrap(3, "Output Stage", 42, 75, 14, 12, resistor(31, 61, 12, pfx, { metal: true }) + capElec(49, 79, 5.4, pfx))
      );

    case "spring-tank":
      // Blonde Tolex reverb head: iron E-I transformer, 3 glowing valves & Accutronics twin-spring pan
      return (
        `<rect x="1" y="1" width="98" height="98" rx="4" fill="#2c261f" stroke="#d4be96" stroke-width="1.3"/>` +
        `<rect x="1" y="1" width="98" height="98" rx="4" fill="url(#${pfx}ca)" opacity=".25"/>` +
        wire("M19 39V56", "#d94f3e", 1.7) +
        wire("M24 39L32 56", "#f0c859", 1.5) +
        wire("M82 38L84 56", "#3a94d1", 1.6) +
        wire("M66 39L60 56", "#f5ede0", 1.4) +
        wrap(0, "Drive Valve", 44, 27, 11, 14, vacuumTube(44, 25, 7.6, pfx, { label: "6K6GT" })) +
        wrap(
          1,
          "Drive Transformer",
          19,
          26,
          13,
          14,
          `<rect x="7.5" y="13" width="23" height="26" rx="2" fill="#000" opacity=".46" transform="translate(1 1.4)"/>` +
            `<rect x="7.5" y="13" width="23" height="26" rx="1.8" fill="url(#${pfx}alu)" stroke="#1e2226" stroke-width=".8"/>` +
            `<rect x="11" y="17" width="16" height="18" rx="1" fill="#2e3338" stroke="#6c757d" stroke-width=".5"/>` +
            silk(19, 27.5, "XFMR", "#f3e1c3", 3.8)
        ) +
        wrap(2, "Spring Tank", 50, 72, 44, 18, springPan(6, 56, 88, 33, pfx)) +
        wrap(3, "Recovery Valve", 66, 27, 10, 14, vacuumTube(66, 25, 7.0, pfx, { label: "12AX7" })) +
        wrap(4, "Mix / Dwell Valve", 85, 27, 9, 14, vacuumTube(85, 25, 6.6, pfx, { label: "12AT7" }))
      );

    case "tape-echo": {
      const reel = (rx, ry) =>
        `<circle cx="${rx}" cy="${ry}" r="18" fill="#000" opacity=".46" transform="translate(1 1.4)"/>` +
        `<circle cx="${rx}" cy="${ry}" r="17.5" fill="#1e1b18" stroke="#52463a" stroke-width=".9"/>` +
        `<circle cx="${rx}" cy="${ry}" r="12.5" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".6"/>` +
        `<path d="M${rx} ${ry - 10}V${ry + 10}M${rx - 8.6} ${ry - 5}L${rx + 8.6} ${ry + 5}M${rx + 8.6} ${ry - 5}L${rx - 8.6} ${ry + 5}" stroke="#22262a" stroke-width="2.5"/>` +
        `<circle cx="${rx}" cy="${ry}" r="4.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".5"/>`;
      return (
        `<rect x="1" y="1" width="98" height="98" rx="4.5" fill="#2c3234" stroke="#768186" stroke-width="1.2"/>` +
        `<rect x="1" y="1" width="98" height="98" rx="4.5" fill="url(#${pfx}br)" opacity=".45"/>` +
        reel(25, 34) +
        reel(75, 34) +
        wire("M25 52C36 62,64 62,75 52", "#402c1e", 2.8) +
        `<circle cx="50" cy="56" r="4.4" fill="url(#${pfx}mt)" stroke="#202428" stroke-width=".6"/>` +
        wrap(0, "Preamp", 18, 78, 12, 11, capElec(18, 78, 7.2, pfx)) +
        wrap(
          1,
          "Record Head",
          36,
          63,
          9,
          9,
          `<rect x="30.5" y="57" width="11" height="10" rx="1.4" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".6"/>` +
            silk(36, 72.5, "REC", "#f0e1c4", 2.7)
        ) +
        wrap(
          2,
          "Tape Loop",
          50,
          34,
          12,
          10,
          `<rect x="39" y="28" width="22" height="11" rx="2" fill="#3a2a1e" stroke="#b89872" stroke-width=".7"/>` +
            silk(50, 35, "TAPE", "#f3e1c3", 3.6)
        ) +
        wrap(
          3,
          "Playback Head",
          64,
          63,
          9,
          9,
          `<rect x="58.5" y="57" width="11" height="10" rx="1.4" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".6"/>` +
            silk(64, 72.5, "PLAY", "#f0e1c4", 2.7)
        ) +
        wrap(4, "Echo Mixer", 80, 78, 14, 11, dipIC(67, 71, 26, 14, pfx, { label: chip || "PRE", pins: 3 }))
      );
    }

    case "phaser-allpass":
      if (meta.isVibe) {
        // Uni-Vibe style incandescent bulb + 4 radial CdS photocells under light shield
        return (
          pcbSubstrate(3, 3, 94, 94, pfx, { col: "#21573f", edge: "#5dc293", traceCol: "#3ea374" }) +
          `<circle cx="50" cy="50" r="29" fill="#141618" stroke="#666f77" stroke-width="1.2"/>` +
          resistor(10, 78, 12, pfx) +
          resistor(70, 78, 12, pfx) +
          capElec(16, 20, 5.4, pfx) +
          wrap(0, "Input Buffer", 16, 34, 10, 10, metalCan(16, 34, 6.2, pfx, { label: "Q1" })) +
          wrap(
            1,
            "Photocell Ring",
            50,
            50,
            24,
            24,
            [
              [50, 27],
              [50, 73],
              [27, 50],
              [73, 50]
            ]
              .map(
                ([px, py]) =>
                  `<circle cx="${px}" cy="${py}" r="6.4" fill="#c97236" stroke="#f2dec0" stroke-width=".8"/>` +
                  `<path d="M${px - 3} ${py - 2}h6M${px - 3} ${py}h6M${px - 3} ${py + 2}h6" stroke="#472108" stroke-width=".65"/>`
              )
              .join("")
          ) +
          wrap(
            2,
            "LFO Bulb",
            50,
            50,
            11,
            11,
            `<circle cx="50" cy="50" r="13" fill="url(#${pfx}tg)"/>` +
              `<circle cx="50" cy="50" r="6.8" fill="#ffe999" stroke="#d49326" stroke-width=".8"/>` +
              `<circle cx="48" cy="48" r="2.2" fill="#fff" opacity=".82"/>`
          ) +
          wrap(3, "Feedback", 82, 22, 12, 9, trimpot(82, 22, 5.2, pfx)) +
          wrap(4, "Wet / Dry Mix", 50, 88, 16, 7, capFilm(38, 82, 24, 9, { kind: "green", label: "MIX" }))
        );
      }
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, { col: "#1d5c3f", edge: "#4dbd8a", traceCol: "#379c6e" }) +
        resistor(10, 48, 11, pfx, { metal: true }) +
        resistor(73, 48, 11, pfx, { metal: true }) +
        capFilm(12, 62, 12, 8, { kind: "red" }) +
        capFilm(72, 62, 12, 8, { kind: "red" }) +
        wrap(0, "Input Buffer", 22, 25, 13, 10, metalCan(22, 25, 7, pfx, { label: "FET" })) +
        wrap(
          1,
          "All-Pass Stages",
          50,
          50,
          26,
          15,
          dipIC(24, 42, 52, 16, pfx, { label: chip || "APF×4", pins: 7 }) + silk(50, 64, "PHASE STAGES", "#dff5ea", 2.8)
        ) +
        wrap(2, "LFO Oscillator", 76, 25, 14, 11, dipIC(63, 18, 26, 13, pfx, { label: "TL022", pins: 4 })) +
        wrap(3, "Feedback Trim", 24, 79, 14, 10, trimpot(24, 79, 5.8, pfx) + silk(24, 90, "TRIM", "#dff5ea", 2.6)) +
        wrap(4, "Wet / Dry Mix", 74, 79, 14, 10, capElec(74, 79, 6.8, pfx))
      );

    case "bbd-delay":
    case "bbd-chorus": {
      const isCh = arch.id === "bbd-chorus";
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, {
          col: isCh ? "#194d6e" : "#1d5e3d",
          edge: isCh ? "#5bb0e8" : "#51bd84",
          traceCol: isCh ? "#3c85b5" : "#3a9c67"
        }) +
        resistor(12, 48, 10, pfx, { metal: true }) +
        resistor(76, 48, 10, pfx, { metal: true }) +
        trimpot(48, 22, 4.8, pfx) +
        capElec(14, 78, 5.8, pfx) +
        wrap(
          0,
          isCh ? "Pre-Emphasis" : "Compander",
          24,
          26,
          14,
          11,
          dipIC(11, 19, 26, 14, pfx, { label: isCh ? "PRE" : "NE570", pins: 4 })
        ) +
        wrap(
          1,
          "BBD Chip",
          50,
          52,
          28,
          15,
          dipIC(22, 44, 56, 16, pfx, { label: chip || (isCh ? "MN3007" : "MN3005"), pins: 7 }) +
            silk(50, 66, "BUCKET BRIGADE", "#dff5ea", 2.7)
        ) +
        wrap(
          2,
          isCh ? "LFO / Clock" : "Clock Driver",
          76,
          26,
          14,
          11,
          dipIC(63, 19, 26, 14, pfx, { label: isCh ? "MN3101" : "MN3101", pins: 4 })
        ) +
        wrap(
          3,
          "Anti-Alias LPF",
          34,
          79,
          16,
          10,
          capFilm(21, 73, 13, 9, { kind: "mustard" }) + capFilm(36, 73, 12, 9, { kind: "red" })
        ) +
        wrap(4, "Wet / Dry Mix", 75, 79, 14, 10, capElec(75, 79, 6.8, pfx, { sleeve: "#a83e2a" }))
      );
    }

    case "digital-dsp":
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, {
          col: "#173d5c",
          edge: "#5ca6e6",
          traceCol: "#3472a3",
          traces: "M8 22H28L36 30H68M8 50H32M68 50H92M24 78H78M50 10V32M50 68V92"
        }) +
        // aluminum HC-49S quartz crystal oscillator can
        `<rect x="12" y="64" width="17" height="9" rx="4.5" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".6"/>` +
        silk(20.5, 69.5, "12MHz", "#1d2125", 2.5) +
        resistor(12, 82, 11, pfx, { metal: true }) +
        wrap(0, "Input Buffer", 16, 46, 10, 11, capFilm(9, 39, 13, 12, { kind: "green", label: "IN" })) +
        wrap(1, "ADC Converter", 29, 22, 14, 10, dipIC(16, 15, 26, 12, pfx, { label: "ADC24", pins: 4 })) +
        wrap(2, "DSP Core", 52, 50, 22, 22, dspChip(34, 32, 36, pfx, chip || "DSP")) +
        wrap(3, "DAC Converter", 76, 22, 14, 10, dipIC(63, 15, 26, 12, pfx, { label: "DAC24", pins: 4 })) +
        wrap(4, "Mix / Output", 79, 78, 13, 10, capElec(79, 78, 6.4, pfx))
      );

    case "muff-4stage":
    case "muff-opamp": {
      const isOp = arch.id === "muff-opamp";
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, {
          col: "#1e5c39",
          edge: "#4eb576",
          traceCol: "#36945c",
          traces: "M10 26H88M10 52H88M14 78H84M28 14V86M68 14V86"
        }) +
        resistor(10, 48, 14, pfx) +
        resistor(38, 48, 14, pfx) +
        resistor(66, 48, 14, pfx) +
        capElec(16, 80, 5.4, pfx) +
        wrap(
          0,
          "Input Stage",
          18,
          25,
          11,
          11,
          metalCan(18, 25, 7.2, pfx, { label: "Q1" }) + silk(18, 36.5, "2N5133", "#e2f5ea", 2.4)
        ) +
        wrap(
          1,
          "Clip Stage 1",
          44,
          26,
          15,
          12,
          diodeGlass(34, 21, 14, pfx) + diodeGlass(34, 31, 14, pfx) + silk(44, 38, "D1 / D2", "#e2f5ea", 2.5)
        ) +
        wrap(
          2,
          "Clip Stage 2",
          74,
          26,
          16,
          12,
          isOp
            ? dipIC(60, 19, 28, 15, pfx, { label: chip || "4558", pins: 4 })
            : diodeGlass(64, 21, 14, pfx) + diodeGlass(64, 31, 14, pfx) + silk(74, 38, "D3 / D4", "#e2f5ea", 2.5)
        ) +
        wrap(
          3,
          "BMP Tone Stack",
          46,
          72,
          22,
          14,
          capFilm(27, 63, 14, 11, { kind: "blue", label: "4n" }) +
            capFilm(44, 63, 14, 11, { kind: "green", label: "10n" }) +
            resistor(31, 80, 18, pfx)
        ) +
        wrap(
          4,
          "Recovery Stage",
          79,
          73,
          12,
          12,
          metalCan(79, 72, 7.5, pfx, { label: "Q4" }) + silk(79, 84, "OUT", "#e2f5ea", 2.6)
        )
      );
    }

    case "rat-hard-clip":
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, { col: "#1b5933", edge: "#51bd78", traceCol: "#369458" }) +
        resistor(12, 22, 14, pfx) +
        resistor(62, 18, 13, pfx) +
        capElec(19, 19, 5.8, pfx) +
        capFilm(12, 48, 10, 8, { kind: "red" }) +
        wrap(
          0,
          "Op-Amp Gain",
          38,
          44,
          18,
          13,
          dipIC(22, 36, 32, 16, pfx, { label: chip || "LM308N", pins: 4 }) + silk(38, 58, "IC1", "#dff5ea", 2.8)
        ) +
        wrap(
          1,
          "Hard Clip Diodes",
          72,
          36,
          16,
          13,
          diodeGlass(61, 30, 14, pfx, { col: "#e0462e" }) +
            diodeGlass(61, 41, 14, pfx, { col: "#e0462e" }) +
            silk(72, 49, "1N4148", "#dff5ea", 2.6)
        ) +
        wrap(
          2,
          "Filter Control",
          67,
          71,
          18,
          13,
          capFilm(52, 62, 15, 10, { kind: "mustard", label: "3.3n" }) + resistor(53, 78, 20, pfx)
        ) +
        wrap(3, "JFET Output", 24, 73, 13, 12, metalCan(24, 72, 7.8, pfx, { label: "2N5458" }))
      );

    case "oct-rectifier":
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, { col: "#542e1b", edge: "#d1844e", traceCol: "#8f512f" }) +
        resistor(12, 62, 13, pfx) +
        capFilm(12, 16, 13, 8, { kind: "mustard" }) +
        wrap(0, "Preamp", 19, 36, 12, 12, metalCan(19, 36, 7.4, pfx, { label: "Q1" })) +
        wrap(
          1,
          "Phase Splitter",
          46,
          32,
          15,
          14,
          `<rect x="33" y="20" width="26" height="24" rx="2" fill="#000" opacity=".46" transform="translate(1 1.4)"/>` +
            `<rect x="33" y="20" width="26" height="24" rx="1.8" fill="url(#${pfx}alu)" stroke="#232629" stroke-width=".75"/>` +
            silk(46, 33.5, "XFMR", "#f3e1c3", 3.9)
        ) +
        wrap(
          2,
          "Rectifier Bridge",
          76,
          48,
          16,
          18,
          diodeGlass(65, 36, 14, pfx, { col: "#d95b2b" }) +
            diodeGlass(65, 48, 14, pfx, { col: "#26282b" }) +
            diodeGlass(65, 60, 14, pfx, { col: "#d95b2b" })
        ) +
        wrap(3, "Output Stage", 38, 75, 20, 12, capElec(26, 75, 6.2, pfx) + resistor(38, 75, 18, pfx))
      );

    case "bb-soft-clip":
    case "ts-soft-clip":
    default: {
      const isBB = arch.id === "bb-soft-clip";
      return (
        pcbSubstrate(3, 3, 94, 94, pfx, {
          col: isBB ? "#194d6e" : "#1c633a",
          edge: isBB ? "#5ab0e8" : "#4ec27c",
          traceCol: isBB ? "#367eab" : "#36a163",
          traces: "M10 22H32L42 32H88M10 52H26L34 60H74L84 50M12 78H52L62 68H88M24 14V86M72 14V44"
        }) +
        // dense supporting resistors, film caps & silkscreen designators
        resistor(12, 52, 12, pfx, { bands: ["#cf8722", "#8c3d19", "#cf361d", "#d4a640"] }) +
        resistor(66, 56, 13, pfx, { bands: ["#171717", "#6e2e8c", "#cf361d", "#d4a640"] }) +
        resistor(12, 82, 14, pfx) +
        capFilm(10, 65, 14, 9, { kind: "mustard", label: ".22" }) +
        diodeLED(85, 18, 2.7, isBB ? "#ffba3b" : "#ff3b2e") +
        wrap(
          0,
          "Clipping Diodes",
          72,
          30,
          16,
          13,
          diodeGlass(61, 24, 15, pfx) +
            diodeGlass(61, 35, 15, pfx) +
            silk(72, 43, isBB ? "1N914" : "1S1588", "#e2f5ea", 2.5)
        ) +
        wrap(
          1,
          "Dual Op-Amp",
          45,
          47,
          20,
          14,
          dipIC(27, 39, 36, 16, pfx, { label: chip || (isBB ? "TL072" : "JRC4558D"), pins: 4 }) +
            silk(45, 61, "IC1", "#e2f5ea", 2.8)
        ) +
        wrap(
          2,
          "HP / Bass Cap",
          22,
          25,
          13,
          11,
          capFilm(11, 19, 19, 11, { kind: isBB ? "red" : "green", label: "47nF" }) +
            silk(22, 35.5, "C3", "#e2f5ea", 2.5)
        ) +
        wrap(
          3,
          "Tone / Recovery",
          58,
          77,
          22,
          12,
          capElec(42, 77, 6.4, pfx, { sleeve: "#234e8c" }) + resistor(54, 77, 19, pfx, { metal: true })
        )
      );
    }
  }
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
  const inScaleX = n(Math.max(0.76, (bw - 9) / bw));
  const inScaleY = n(Math.max(0.76, (bh - 9) / bh));
  const inTf = `translate(${n(cx)} ${n(cy)}) scale(${inScaleX} ${inScaleY}) translate(${n(-cx)} ${n(-cy)})`;

  // Reserve space cleanly for top pots & bottom 9V battery
  const potCount = Math.min(6, d.tops.filter(t => t.kind === "knob").length);
  const topReserve = potCount && !isWideTank && !isWah ? Math.min(25, ih * 0.21) : 6;
  const botReserve =
    hasBattery && !isRound
      ? Math.min(isBoss ? 36 : 29, ih * (isBoss ? 0.27 : 0.23))
      : isRound
        ? Math.min(27, ih * 0.24)
        : 8;
  const pcbX = n(ix + iw * 0.06);
  const pcbY = n(iy + topReserve);
  const pcbW = Math.max(14, n(iw * 0.88));
  const pcbH = Math.max(14, n(ih - topReserve - botReserve));
  const pcbTf = `translate(${pcbX} ${pcbY}) scale(${n(pcbW / 100)} ${n(pcbH / 100)})`;

  // Mirrored jacks (real inside view flips left↔right!)
  const inJack = sock.in ? [sock.in[0], mirrorX(sock.in[1], cx), sock.in[2]] : ["r", bx + bw, cy];
  const outJack = sock.out ? [sock.out[0], mirrorX(sock.out[1], cx), sock.out[2]] : ["l", bx, cy];
  const jInX = clamp(inJack[1], bx + 4, bx + bw - 4);
  const jInY = clamp(inJack[2], by + 12, by + bh - 12);
  const jOutX = clamp(outJack[1], bx + 4, bx + bw - 4);
  const jOutY = clamp(outJack[2], by + 12, by + bh - 12);

  // Mirrored Alpha brushed-steel pot backs + flying 3-layer wire harness
  const potNodes = d.tops.filter(t => t.kind === "knob").slice(0, 6);
  const potWires = potNodes
    .map((t, i) => {
      const px = clamp(mirrorX(t.x, cx), ix + 9, ix + iw - 9);
      const py = clamp(t.y, iy + 8, iy + topReserve + 1);
      const cols = ["#d94f3e", "#f0c859", "#3ea35f", "#3a8cd4", "#f5ede0", "#c95b9a"];
      return wire(
        `M${n(px - 2)} ${n(py + 6)}Q${n(px - 2)} ${n(pcbY - 2)},${n(px)} ${n(pcbY + 4)}`,
        cols[i % cols.length],
        1.25
      );
    })
    .join("");
  const pots = potNodes
    .map(t => {
      const px = clamp(mirrorX(t.x, cx), ix + 9, ix + iw - 9);
      const py = clamp(t.y, iy + 8, iy + topReserve + 1);
      return potBack(px, py, clamp(iw * 0.085, 5.2, 7.6), pfx);
    })
    .join("");

  // Optional cobalt-blue 3PDT footswitch nestled beside the battery if space allows
  const footTop =
    !isWah && !isWideTank && !isRound && hasBattery && iw >= 70
      ? switch3PDT(cx - iw * 0.34, iy + ih - botReserve * 0.52, 11.5, pfx)
      : "";

  // 3-layer shaded IN/OUT hookup wires + subtle animated signal flow routed along the board perimeter (never across IC labels!)
  const sigD = `M${n(jInX)} ${n(jInY)} C${n(cx + 18)} ${n(jInY)},${n(cx + 18)} ${n(pcbY + pcbH - 3)},${n(cx)} ${n(pcbY + pcbH - 3)} S${n(cx - 18)} ${n(jOutY)},${n(jOutX)} ${n(jOutY)}`;
  const liveWire =
    wire(`M${n(jInX)} ${n(jInY)} L${n(pcbX + pcbW - 4)} ${n(pcbY + pcbH * 0.45)}`, "#e04f3e", 1.55) +
    wire(`M${n(jOutX)} ${n(jOutY)} L${n(pcbX + 4)} ${n(pcbY + pcbH * 0.45)}`, "#3aa361", 1.55) +
    `<path class="cg-live-halo" d="${sigD}" fill="none" stroke="#ffb836" stroke-width="3.2" opacity=".26"/>` +
    `<path class="cg-live" d="${sigD}" fill="none" stroke="#ffe08a" stroke-width="1.45" stroke-dasharray="4.5 2.5"/>`;

  // Copper-top (or vintage +GND) 9V battery + twisted red/black leads (clears Boss bottom thumbscrew boss!)
  const battW = clamp(iw * (footTop ? 0.54 : 0.64), 28, 58);
  const battH = clamp(isBoss ? 16 : botReserve - 6, 13, 20);
  const battX = n(footTop ? cx - battW * 0.34 : cx - battW / 2);
  const battY = n(isBoss ? iy + ih - battH - 15 : iy + ih - battH - 3.5);
  const battery = hasBattery
    ? wire(
        `M${n(battX - 2)} ${n(battY + 4)}C${n(battX - 6)} ${n(battY - 4)},${n(battX + 2)} ${n(pcbY + pcbH - 2)},${n(battX + 6)} ${n(pcbY + pcbH - 2)}`,
        "#d94f3e",
        1.35
      ) +
      wire(
        `M${n(battX - 2)} ${n(battY + battH - 4)}C${n(battX - 7)} ${n(battY - 2)},${n(battX + 6)} ${n(pcbY + pcbH - 2)},${n(battX + 10)} ${n(pcbY + pcbH - 2)}`,
        "#1f2226",
        1.35
      ) +
      battery9V(battX, battY, battW, battH, pfx, { posGnd: isPosGnd })
    : "";

  // Raised cast-aluminum corner screw bosses with threaded dark bores
  const bosses = m.screws
    .map(
      s =>
        `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="4.1" fill="url(#${pfx}alu)" stroke="#2b3035" stroke-width=".6"/>` +
        `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="1.9" fill="#17191c" stroke="#858c94" stroke-width=".4"/>`
    )
    .join("");

  // Optional brushed-steel magnetic screw tray in Full-Screen Workbench
  const trayX = n(bx + bw + 32);
  const trayY = n(by + 20);
  const tray =
    showTray && large
      ? `<g>` +
        `<circle cx="${trayX}" cy="${trayY}" r="17" fill="#000" opacity=".44" transform="translate(1.2 1.8)"/>` +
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
        `<text x="${trayX}" y="${n(trayY + 24)}" fill="#cfe0d6" font-size="4.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">MAG TRAY</text>` +
        `</g>`
      : "";

  // Optional X-Ray Schematic overlay (in Full-Screen Workbench!)
  const [svW, svH] = arch.schematic?.viewBox || [256, 152];
  const xrayLayer = xray
    ? `<g class="cg-xray">` +
      `<rect x="${pcbX - 2}" y="${pcbY - 2}" width="${pcbW + 4}" height="${pcbH + 4}" rx="4" fill="rgba(8,22,32,.9)" stroke="#7ce0ff" stroke-width="1.2" stroke-dasharray="3 2"/>` +
      `<svg x="${pcbX}" y="${pcbY}" width="${pcbW}" height="${pcbH}" viewBox="0 0 ${svW} ${svH}" preserveAspectRatio="xMidYMid meet">${renderSchematic(arch, hotId, p.n).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>` +
      `</g>`
    : "";

  const defs =
    `<defs>` + gutsDefs(pfx) + `<clipPath id="${pfx}cv" transform="${inTf}">${d.body}</clipPath>` + `</defs>`;

  const vb =
    large && showTray
      ? `viewBox="${n(bx - 18)} ${n(by - 12)} ${n(bw + 78)} ${n(bh + 28)}" preserveAspectRatio="xMidYMid meet"`
      : "";

  const jackLbl = (x, y, txt) =>
    large
      ? `<text x="${n(x)}" y="${n(y + 15.5)}" fill="#ffd88a" font-size="4.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${txt}</text>`
      : "";

  const inner =
    defs +
    `<g transform="${mirror}">` +
    // deep grounded enclosure drop shadow + painted outer case wall
    `<g transform="translate(0 5)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".5">${d.body}</g></g>` +
    `<g fill="${d.c}">${d.body}</g>` +
    `<g fill="url(#${pfx}bl)" opacity=".4">${d.body}</g>` +
    // raw machined die-cast aluminum lip rim + textured aluminum interior floor
    `<g transform="${inTf}">` +
    `<g fill="url(#${pfx}alu)" stroke="#eef2f5" stroke-opacity=".42" stroke-width="1.4">${d.body}</g>` +
    `<g fill="url(#${pfx}ca)" opacity=".88">${d.body}</g>` +
    `<g fill="none" stroke="#000" stroke-opacity=".58" stroke-width="3.2">${d.body}</g>` +
    `</g>` +
    `</g>` +
    `<g clip-path="url(#${pfx}cv)">` +
    potWires +
    pots +
    footTop +
    liveWire +
    `<g transform="${pcbTf}">${pcbInterior(p, entry, arch, m, hotId, xray, pfx)}</g>` +
    battery +
    bosses +
    `</g>` +
    jackOpen(
      clamp(outJack[1], bx - 3, bx + bw + 3),
      clamp(outJack[2], by + 10, by + bh - 10),
      outJack[0] === "r" ? "r" : "l",
      pfx
    ) +
    jackLbl(clamp(outJack[1], bx - 3, bx + bw + 3), clamp(outJack[2], by + 10, by + bh - 10), "OUT") +
    jackOpen(
      clamp(inJack[1], bx - 3, bx + bw + 3),
      clamp(inJack[2], by + 10, by + bh - 10),
      inJack[0] === "l" ? "l" : "r",
      pfx
    ) +
    jackLbl(clamp(inJack[1], bx - 3, bx + bw + 3), clamp(inJack[2], by + 10, by + bh - 10), "IN") +
    xrayLayer +
    tray;

  return vb
    ? `<svg ${vb} class="cg-svg${xray ? " is-xray" : ""}" aria-label="${esc(p.n)} internal wiring">${inner}</svg>`
    : inner;
}
