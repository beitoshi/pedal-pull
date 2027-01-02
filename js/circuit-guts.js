/* Pedal Pull: unique real-life backplates and internal wiring ("gutshots") for all 195 pedals.
   Composes each pedal's actual enclosure silhouette (d.body / d.c / d.box from js/pedal-art.js) with
   real fasteners (Phillips corner screws, Fuzz Face center hex bolt, Boss thumbscrew, echo/reverb latches),
   mirrored jacks, pots, footswitch or wah treadle rack, 9V battery, 15 archetype-specific PCB/mechanical
   layouts, color-coded flying wires, glowing selected wire trace, and an optional X-Ray schematic overlay. */
import { esc } from "./core.js";
import { layers, setNo, sockets } from "./pedal-art.js";
import { renderSchematic } from "./circuit-symbols.js";

const n = v => (Number.isFinite(v) ? +v.toFixed(2) : 0);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function mirrorX(x, cx) {
  return 2 * cx - x;
}

function pwrChip(entry) {
  if (entry?.gnd === "ac") return "AC MAINS";
  if (entry?.gnd === "pos") return "+GND · 9V";
  if (/24V/i.test(entry?.pwr || "")) return "24V DC";
  return "9V DC";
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

  let fastenerKind = "phillips";
  let screws = [];
  if (isRound) {
    fastenerKind = "hex";
    screws = [{ x: cx, y: cy, kind: "hex" }];
  } else if (isBoss) {
    fastenerKind = "thumb";
    const dx = Math.max(8, bw * 0.16);
    screws = [
      { x: n(bx + dx), y: n(by + bh * 0.12), kind: "phillips" },
      { x: n(bx + bw - dx), y: n(by + bh * 0.12), kind: "phillips" },
      { x: cx, y: n(by + bh - Math.max(11, bh * 0.12)), kind: "thumb" }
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
    const dx = Math.max(8, Math.min(18, bw * (isWah ? 0.18 : 0.14)));
    const dy = Math.max(9, Math.min(18, bh * 0.12));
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
    hasBattery
  };
}

function fastenerSVG(x, y, kind, r = 5.2) {
  if (kind === "hex") {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      return `${n(x + Math.cos(a) * r * 1.15)},${n(y + Math.sin(a) * r * 1.15)}`;
    }).join(" ");
    return (
      `<polygon points="${pts}" fill="#cfd6dc" stroke="#2f353b" stroke-width="1"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.56)}" fill="#8d969e" stroke="#2b3035" stroke-width=".7"/>`
    );
  }
  if (kind === "thumb") {
    return (
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.3)}" fill="#232528" stroke="#0d0e0f" stroke-width="1"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.92)}" fill="#464a4f" stroke="#7d8287" stroke-width=".7" stroke-dasharray="1.8 1.5"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.42)}" fill="#cfd5da" stroke="#26292c" stroke-width=".6"/>`
    );
  }
  if (kind === "latch") {
    return (
      `<rect x="${n(x - r * 1.15)}" y="${n(y - r * 0.72)}" width="${n(r * 2.3)}" height="${n(r * 1.44)}" rx="1.6" fill="#dce2e6" stroke="#2c3136" stroke-width=".9"/>` +
      `<rect x="${n(x - r * 0.65)}" y="${n(y - r * 0.3)}" width="${n(r * 1.3)}" height="${n(r * 0.6)}" rx=".8" fill="#899299" stroke="#2c3136" stroke-width=".6"/>`
    );
  }
  const s = n(r * 0.58);
  return (
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#dfe4e8" stroke="#31363b" stroke-width=".9"/>` +
    `<path d="M${n(x)} ${n(y - s)}v${n(s * 2)}M${n(x - s)} ${n(y)}h${n(s * 2)}" stroke="#1e2124" stroke-width="1.3" stroke-linecap="round"/>`
  );
}

/* Illustrated tool positioned with its tip at (0, 0) so js/make.js slides it right onto each screw */
export function toolSVG(kind = "phillips") {
  if (kind === "hex") {
    return (
      `<g class="cg-tool">` +
      `<rect x="4" y="-1" width="54" height="6" rx="2" fill="#000" opacity=".26"/>` +
      `<path d="M0-2.6L7-3.4V3.4L0 2.6Z" fill="#9ea7b0" stroke="#22262a" stroke-width=".7"/>` +
      `<rect x="7" y="-1.8" width="24" height="3.6" rx=".7" fill="#d9e0e5" stroke="#2c3238" stroke-width=".6"/>` +
      `<rect x="31" y="-4" width="4.5" height="8" rx="1" fill="#3a3d40" stroke="#18191b" stroke-width=".6"/>` +
      `<rect x="35" y="-7.5" width="26" height="15" rx="4.5" fill="#2d6da8" stroke="#133352" stroke-width=".9"/>` +
      `<path d="M40-4.2H56M40 0H56M40 4.2H56" stroke="#b9dcff" stroke-opacity=".42" stroke-width="1.1" stroke-linecap="round"/>` +
      `</g>`
    );
  }
  return (
    `<g class="cg-tool">` +
    `<rect x="4" y="-1" width="54" height="6" rx="2" fill="#000" opacity=".26"/>` +
    `<path d="M0-1.9L6-2.4V2.4L0 1.9Z" fill="#6f7982" stroke="#222" stroke-width=".6"/>` +
    `<rect x="6" y="-1.7" width="25" height="3.4" rx=".7" fill="#e1e6ea" stroke="#2b3136" stroke-width=".6"/>` +
    `<rect x="31" y="-4" width="4.5" height="8" rx="1" fill="#3a3d40" stroke="#18191b" stroke-width=".6"/>` +
    `<rect x="35" y="-7.5" width="26" height="15" rx="4.5" fill="#d4681c" stroke="#4f2104" stroke-width=".9"/>` +
    `<path d="M40-4.2H56M40 0H56M40 4.2H56" stroke="#ffe1a8" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round"/>` +
    `</g>`
  );
}

/* ---------- Backplate for the flip & unscrew sequence in js/make.js ---------- */
export function backplateLayers(p, entry, arch) {
  const m = chassisMeta(p, entry, arch);
  const { d, cx, cy, bx, by, bw, bh, isRound, isWideTank, isBoss } = m;
  const id = "bp" + p.id.replace(/[^a-z0-9]/gi, "");
  const mirror = `translate(${n(2 * cx)} 0) scale(-1 1)`;
  const insetScaleX = n(Math.max(0.76, (bw - 10) / bw));
  const insetScaleY = n(Math.max(0.76, (bh - 10) / bh));
  const insetTf = `translate(${n(cx)} ${n(cy)}) scale(${insetScaleX} ${insetScaleY}) translate(${n(-cx)} ${n(-cy)})`;
  const plateFill = isWideTank ? "#d6d1c6" : "#cfd4d8";
  const plateDark = isWideTank ? "#a9a296" : "#a8afb5";
  const labelW = clamp(bw * 0.62, 32, 76);
  const labelH = clamp(bh * 0.28, 22, 42);
  const labelY = isBoss ? cy - labelH * 0.72 : cy - labelH * 0.68;
  const battW = clamp(bw * 0.56, 28, 62);
  const battH = clamp(bh * 0.19, 14, 28);
  const battY = by + bh - battH - Math.max(11, bh * 0.11);
  const rawName = (p.n || p.id).replace(/\s*\([^)]*\)/g, "").trim();
  const modelText =
    rawName.length <= 18 ? rawName : rawName.slice(0, 18).replace(/\s+\S*$/, "") || rawName.slice(0, 16);
  const fontSz = clamp(Math.min(labelW / Math.max(4, modelText.length * 0.64), 7.4), 3.8, 7.4);
  const pwrText = pwrChip(entry);
  const serial = setNo(p);
  const sr = isRound ? 6.2 : clamp(Math.min(bw, bh) * 0.055, 3.8, 5.8);

  const defs =
    `<defs>` +
    `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#edf0f2"/><stop offset=".5" stop-color="${plateFill}"/><stop offset="1" stop-color="${plateDark}"/>` +
    `</linearGradient>` +
    `<pattern id="${id}g" width="4" height="4" patternUnits="userSpaceOnUse">` +
    `<line x1="0" y1="0" x2="0" y2="4" stroke="rgba(255,255,255,.22)" stroke-width=".7"/>` +
    `<line x1="2" y1="0" x2="2" y2="4" stroke="rgba(0,0,0,.045)" stroke-width=".7"/>` +
    `</pattern>` +
    `<clipPath id="${id}c" transform="${insetTf}">${d.body}</clipPath>` +
    `</defs>`;

  const plateSVG =
    defs +
    `<g transform="${mirror}">` +
    `<g transform="translate(0 4)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".42">${d.body}</g></g>` +
    `<g fill="${d.c}">${d.body}</g>` +
    `<g transform="${insetTf}"><g fill="url(#${id}m)" stroke="#4c5257" stroke-width="1">${d.body}</g><g fill="url(#${id}g)">${d.body}</g></g>` +
    `</g>` +
    // rubber feet on circular Fuzz Face or square box corners
    (isRound
      ? [
          [cx - bw * 0.28, cy - bh * 0.28],
          [cx + bw * 0.28, cy - bh * 0.28],
          [cx - bw * 0.28, cy + bh * 0.28],
          [cx + bw * 0.28, cy + bh * 0.28]
        ]
          .map(
            ([fx, fy]) =>
              `<circle cx="${n(fx)}" cy="${n(fy)}" r="3.4" fill="#1f2123" stroke="#0c0d0e" stroke-width=".6"/>`
          )
          .join("")
      : "") +
    // subtle battery compartment door on analog 9V boxes
    (m.hasBattery && !isRound && !isBoss
      ? `<rect x="${n(cx - battW / 2)}" y="${n(battY)}" width="${n(battW)}" height="${n(battH)}" rx="2.5" fill="#2b2e31" stroke="#131416" stroke-width=".9"/>` +
        `<text x="${cx}" y="${n(battY + battH / 2 + 1.8)}" fill="#b6bcc2" font-size="${n(clamp(battH * 0.25, 3.6, 5.2))}" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">9V BATTERY</text>`
      : "") +
    // stamped nameplate
    `<g>` +
    `<rect x="${n(cx - labelW / 2)}" y="${n(labelY)}" width="${n(labelW)}" height="${n(labelH)}" rx="2.6" fill="rgba(255,255,255,.34)" stroke="#5c6268" stroke-width=".8"/>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.39)}" fill="#1f2224" font-size="${n(fontSz)}" font-weight="900" text-anchor="middle" font-family="system-ui,sans-serif">${esc(modelText)}</text>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.65)}" fill="#32363a" font-size="${n(clamp(fontSz * 0.62, 3.5, 5.2))}" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">${esc(pwrText)}</text>` +
    `<text x="${cx}" y="${n(labelY + labelH * 0.87)}" fill="#4c5156" font-size="${n(clamp(fontSz * 0.54, 3.2, 4.5))}" font-weight="600" text-anchor="middle" font-family="ui-monospace,monospace">${esc(serial)}</text>` +
    `</g>`;

  const screws = m.screws.map(s => ({
    ...s,
    r: sr,
    svg: fastenerSVG(s.x, s.y, s.kind, sr)
  }));
  const screwsSVG = screws.map(s => s.svg).join("");

  return { d, meta: m, mirroredBody: `<g transform="${mirror}">${d.body}</g>`, screws, plateSVG, screwsSVG };
}

/* ---------- Helper primitives for realistic internal parts (in local 100×100 PCB space) ---------- */
function hotWrap(id, label, hotId, cx, cy, hw, hh, body) {
  const on = id === hotId;
  return (
    `<g class="cg-part${on ? " on" : ""}" data-chot="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}">` +
    `<rect class="cg-hit" x="${n(cx - hw)}" y="${n(cy - hh)}" width="${n(hw * 2)}" height="${n(hh * 2)}" rx="4" fill="transparent"/>` +
    (on
      ? `<rect class="cg-glow" x="${n(cx - hw - 1.5)}" y="${n(cy - hh - 1.5)}" width="${n(hw * 2 + 3)}" height="${n(hh * 2 + 3)}" rx="4.5" fill="rgba(255,190,64,.22)" stroke="#ffbe40" stroke-width="1.8"/>`
      : "") +
    body +
    `</g>`
  );
}

const dipIC = (x, y, w, h, label, pins = 4) => {
  const pinGap = w / (pins + 1);
  let p = "";
  for (let i = 1; i <= pins; i++) {
    const px = n(x + pinGap * i - 1.1);
    p += `<rect x="${px}" y="${n(y - 2.6)}" width="2.2" height="3" fill="#c7d0d6"/>`;
    p += `<rect x="${px}" y="${n(y + h - 0.4)}" width="2.2" height="3" fill="#c7d0d6"/>`;
  }
  return (
    p +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="1.6" fill="#17191c" stroke="#3b4046" stroke-width=".7"/>` +
    `<circle cx="${n(x + 3.2)}" cy="${n(y + h / 2)}" r="1.2" fill="#5e656c"/>` +
    `<text x="${n(x + w / 2 + 0.8)}" y="${n(y + h / 2 + 1.8)}" fill="#f3d893" font-size="${n(clamp(w / Math.max(4, label.length * 0.82), 3.4, 5.2))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(label)}</text>`
  );
};

const diode = (x, y, col = "#d94f3e", w = 13) =>
  `<line x1="${n(x - 3)}" y1="${n(y)}" x2="${n(x + w + 3)}" y2="${n(y)}" stroke="#cfd6dc" stroke-width="1.1"/>` +
  `<rect x="${n(x)}" y="${n(y - 2.4)}" width="${n(w)}" height="4.8" rx="1.8" fill="${col}" stroke="#231917" stroke-width=".6"/>` +
  `<rect x="${n(x + w - 3.2)}" y="${n(y - 2.4)}" width="1.6" height="4.8" fill="#19191b"/>`;

const capFilm = (x, y, w = 11, h = 7.5, col = "#3f9c5d") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2" fill="${col}" stroke="#1c2f23" stroke-width=".7"/>` +
  `<rect x="${n(x + 1.5)}" y="${n(y + 1)}" width="${n(w - 3)}" height="1.6" rx=".6" fill="#fff" opacity=".25"/>`;

const capElec = (x, y, r = 5.5, col = "#2f7ac7") =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}" stroke="#16293d" stroke-width=".8"/>` +
  `<path d="M${n(x - r * 0.6)} ${n(y)}h${n(r * 1.2)}M${n(x)} ${n(y - r * 0.6)}v${n(r * 1.2)}" stroke="#d9ecff" stroke-width=".9" opacity=".65"/>`;

const resistor = (x, y, w = 12) =>
  `<line x1="${n(x - 2.5)}" y1="${n(y)}" x2="${n(x + w + 2.5)}" y2="${n(y)}" stroke="#cbd2d8" stroke-width="1"/>` +
  `<rect x="${n(x)}" y="${n(y - 2)}" width="${n(w)}" height="4" rx="1.5" fill="#d8b98a" stroke="#473823" stroke-width=".5"/>` +
  `<rect x="${n(x + 2.2)}" y="${n(y - 2)}" width="1.2" height="4" fill="#8b3421"/>` +
  `<rect x="${n(x + 4.8)}" y="${n(y - 2)}" width="1.2" height="4" fill="#1e1e1e"/>` +
  `<rect x="${n(x + 7.6)}" y="${n(y - 2)}" width="1.2" height="4" fill="#c94b1e"/>`;

const metalCan = (x, y, r, label, col = "#bcc4ca") =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}" stroke="#31363c" stroke-width=".9"/>` +
  `<circle cx="${n(x - r * 0.25)}" cy="${n(y - r * 0.25)}" r="${n(r * 0.32)}" fill="#fff" opacity=".45"/>` +
  (label
    ? `<text x="${n(x)}" y="${n(y + 1.5)}" fill="#1f2326" font-size="${n(clamp(r * 0.52, 3.2, 4.8))}" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${esc(label)}</text>`
    : "");

const tube = (x, y, r, label, pfx) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.45)}" fill="url(#${pfx}tg)"/>` +
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#30241d" stroke="#8a7967" stroke-width=".9"/>` +
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.55)}" fill="#ff9e3d" opacity=".88"/>` +
  `<circle cx="${n(x - r * 0.28)}" cy="${n(y - r * 0.28)}" r="${n(r * 0.22)}" fill="#fff" opacity=".55"/>` +
  `<text x="${n(x)}" y="${n(y + r + 5.8)}" fill="#f2dfc1" font-size="4.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(label)}</text>`;

const boardBase = (col = "#1d5d36", edge = "#49ad6e") =>
  `<rect x="4" y="4" width="92" height="92" rx="4" fill="${col}" stroke="${edge}" stroke-width="1.3"/>` +
  `<g fill="#d4b15d">` +
  `<circle cx="9" cy="9" r="2"/><circle cx="91" cy="9" r="2"/><circle cx="9" cy="91" r="2"/><circle cx="91" cy="91" r="2"/>` +
  `</g>`;

function hotList(arch) {
  return arch.schematic?.hotspots || [];
}

function titleOf(arch, id, fallback) {
  return hotList(arch).find(h => h.id === id)?.title || fallback;
}

/* Draws one of the 15 archetype-specific real PCB / mechanical layouts inside a normalized 100×100 coordinate box */
function pcbInterior(p, entry, arch, meta, hotId, xray, pfx) {
  const chip = shortChip(entry, "IC");
  const hots = hotList(arch);
  const hId = i => hots[i]?.id || hots[0]?.id || "stage";
  const hLbl = (i, fb) => titleOf(arch, hId(i), fb);
  const wrap = (i, fb, cx, cy, hw, hh, body) => hotWrap(hId(i), hLbl(i, fb), hotId, cx, cy, hw, hh, body);

  // Special hero mechanical interiors first
  if (meta.isDrum) {
    // Binson Echorec magnetic drum + radial heads + ECC83 valves + EM81 magic eye
    return (
      `<rect x="2" y="2" width="96" height="96" rx="5" fill="#2c3135" stroke="#666f76" stroke-width="1.3"/>` +
      wrap(0, "Preamp Valve", 64, 24, 11, 13, tube(64, 24, 7.2, "ECC83", pfx)) +
      wrap(
        1,
        "Record Head",
        30,
        20,
        8,
        8,
        `<rect x="25" y="14" width="10" height="8" rx="1.5" fill="#d9b259" stroke="#2a2110" stroke-width=".8"/>`
      ) +
      wrap(
        2,
        "Magnetic Drum",
        30,
        50,
        24,
        24,
        `<circle cx="30" cy="50" r="22" fill="url(#${pfx}dr)" stroke="#707880" stroke-width="1.2"/>` +
          `<circle cx="30" cy="50" r="6" fill="#464d54" stroke="#1e2226" stroke-width=".8"/>` +
          `<text x="30" y="65" fill="#1e2328" font-size="4.4" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">MAG DRUM</text>`
      ) +
      wrap(
        3,
        "Playback Heads",
        50,
        50,
        9,
        12,
        `<rect x="47" y="46" width="8" height="8" rx="1" fill="#d9b259" stroke="#2a2110" stroke-width=".7"/>` +
          `<rect x="26" y="70" width="8" height="8" rx="1" fill="#d9b259" stroke="#2a2110" stroke-width=".7"/>` +
          `<rect x="7" y="46" width="8" height="8" rx="1" fill="#d9b259" stroke="#2a2110" stroke-width=".7"/>`
      ) +
      wrap(
        4,
        "Turret Mixer",
        74,
        74,
        20,
        16,
        `<rect x="57" y="60" width="35" height="28" rx="3" fill="#5e4028" stroke="#996d46" stroke-width="1"/>` +
          `<g fill="#e6c473"><circle cx="64" cy="68" r="2"/><circle cx="74" cy="68" r="2"/><circle cx="84" cy="68" r="2"/><circle cx="64" cy="79" r="2"/><circle cx="74" cy="79" r="2"/><circle cx="84" cy="79" r="2"/></g>`
      ) +
      tube(84, 24, 6.8, "ECC83", pfx) +
      // glowing EM81 magic eye
      `<circle cx="74" cy="46" r="5.5" fill="#152b1b" stroke="#7d868c" stroke-width=".9"/>` +
      `<circle cx="74" cy="46" r="3.4" fill="#54eb7a" opacity=".88"/>` +
      `<path d="M96 42 C72 42,60 22,52 24 M30 22 C44 10,56 14,64 20 M55 50 C60 66,64 68,68 68" fill="none" stroke="#e0563f" stroke-width="1.3"/>` +
      `<path d="M34 74 C44 82,52 80,62 79" fill="none" stroke="#f0c869" stroke-width="1.2"/>`
    );
  }

  switch (arch.id) {
    case "ff-2transistor":
      // Round phenolic perfboard with oversized metal-can Ge/Si transistors
      return (
        `<circle cx="50" cy="50" r="44" fill="#9c7a49" stroke="#574021" stroke-width="1.5"/>` +
        `<g fill="#d9b259" opacity=".75"><circle cx="24" cy="36" r="1.4"/><circle cx="76" cy="36" r="1.4"/><circle cx="24" cy="64" r="1.4"/><circle cx="76" cy="64" r="1.4"/></g>` +
        `<path d="M92 48 C76 48,70 40,62 40 M36 40 C24 40,20 48,8 48" fill="none" stroke="#f5b84b" stroke-width="1.8"/>` +
        `<path d="M36 52 L62 52 M48 64 L48 80" fill="none" stroke="#3aa861" stroke-width="1.5"/>` +
        wrap(0, "Q1 Transistor", 35, 39, 13, 13, metalCan(35, 39, 10.5, chip.slice(0, 4) || "Q1", "#c2ccd4")) +
        wrap(1, "Q2 Transistor", 64, 39, 13, 13, metalCan(64, 39, 10.5, "Q2", "#c8b38b")) +
        wrap(2, "Feedback Resistor", 50, 62, 16, 8, resistor(38, 62, 24)) +
        wrap(3, "Output Cap", 50, 78, 13, 8, capFilm(39, 73, 22, 9, "#2d83cf")) +
        `<text x="50" y="21" fill="#2c1d0d" font-size="5.8" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${entry.gnd === "pos" ? "+GND" : "-GND"}</text>`
      );

    case "klon-blend":
      return (
        boardBase("#246b42", "#62c48a") +
        `<path d="M94 48 L72 48 M28 48 L6 48 M50 26 L50 74" fill="none" stroke="#f2c45a" stroke-width="1.6"/>` +
        wrap(0, "Charge Pump", 24, 32, 14, 12, dipIC(12, 24, 24, 14, "1044", 4)) +
        wrap(
          1,
          "Dual-Gang Gain",
          54,
          24,
          16,
          11,
          `<circle cx="48" cy="24" r="7" fill="#9da5ab" stroke="#2c3135" stroke-width=".9"/><circle cx="61" cy="24" r="7" fill="#8f979e" stroke="#2c3135" stroke-width=".9"/>`
        ) +
        wrap(2, "Clipping Diodes", 74, 52, 16, 13, diode(62, 46, "#c94635", 16) + diode(62, 57, "#c94635", 16)) +
        wrap(3, "Summing Op-Amp", 36, 64, 18, 13, dipIC(21, 56, 30, 16, chip || "TL072", 4)) +
        capElec(74, 78, 6.5, "#2f7ac7") +
        resistor(14, 78, 16) +
        (meta.isGooped
          ? `<g class="cg-goop" opacity="${xray ? 0.16 : 0.96}">` +
            `<ellipse cx="50" cy="54" rx="37" ry="26" fill="url(#${pfx}gp)" stroke="#050506" stroke-width="1"/>` +
            `<path d="M26 42 Q44 33 66 40" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round"/>` +
            `<text x="50" y="52" fill="#e9dec7" font-size="6.2" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">EPOXY GOOP</text>` +
            `<text x="50" y="61" fill="#bfb092" font-size="4.4" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">${xray ? "X-Ray active" : "Toggle X-Ray to peek"}</text>` +
            `</g>`
          : "")
      );

    case "wah-inductor":
      return (
        `<rect x="4" y="6" width="92" height="88" rx="4" fill="#234f34" stroke="#4da66d" stroke-width="1.2"/>` +
        // white toothed treadle gear rack across top
        `<rect x="14" y="10" width="52" height="10" rx="1.5" fill="#d9dfe3" stroke="#30353a" stroke-width=".8"/>` +
        `<path d="M18 10v10M24 10v10M30 10v10M36 10v10M42 10v10M48 10v10M54 10v10M60 10v10" stroke="#7a8289" stroke-width="1"/>` +
        wrap(
          0,
          "Input Buffer",
          20,
          56,
          12,
          14,
          metalCan(20, 54, 7.5, "Q1", "#c5cdd3") + capFilm(12, 68, 16, 8, "#3a94d1")
        ) +
        wrap(
          1,
          "LC Inductor",
          68,
          54,
          20,
          22,
          `<circle cx="68" cy="54" r="18" fill="#c73928" stroke="#4f120b" stroke-width="1.3"/>` +
            `<circle cx="68" cy="54" r="10.5" fill="#b8843f" stroke="#4c310f" stroke-width=".9"/>` +
            `<circle cx="68" cy="54" r="4.5" fill="#2c241d"/>` +
            `<text x="68" y="81" fill="#ffd88a" font-size="4.8" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">INDUCTOR</text>`
        ) +
        wrap(
          2,
          "100k Sweep Pot",
          40,
          36,
          13,
          13,
          `<circle cx="40" cy="36" r="10.5" fill="#b5bdc4" stroke="#2c3136" stroke-width="1"/>` +
            `<circle cx="40" cy="36" r="4.5" fill="#2a2f33"/>`
        ) +
        wrap(3, "Output Stage", 40, 72, 14, 12, resistor(28, 66, 20) + capElec(42, 80, 5.2, "#2f7ac7"))
      );

    case "spring-tank":
      // Blonde tolex chassis with iron transformer, glowing valves & twin coiled springs
      return (
        `<rect x="2" y="2" width="96" height="96" rx="4" fill="#2a2621" stroke="#c8b48e" stroke-width="1.4"/>` +
        wrap(0, "Drive Valve", 44, 28, 11, 14, tube(44, 26, 7.2, "6K6", pfx)) +
        wrap(
          1,
          "Drive Transformer",
          19,
          27,
          13,
          14,
          `<rect x="8" y="14" width="22" height="24" rx="2" fill="#3a4047" stroke="#858e96" stroke-width="1"/>` +
            `<text x="19" y="28" fill="#d9dfe5" font-size="5" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">XFMR</text>`
        ) +
        wrap(
          2,
          "Spring Tank",
          50,
          72,
          44,
          18,
          `<rect x="7" y="56" width="86" height="32" rx="2.5" fill="#394047" stroke="#9aa3ab" stroke-width="1.1"/>` +
            `<rect x="10" y="61" width="7" height="22" rx="1" fill="#c79543"/>` +
            `<rect x="83" y="61" width="7" height="22" rx="1" fill="#c79543"/>` +
            `<path d="M17 67 Q22 62 27 67 T37 67 T47 67 T57 67 T67 67 T77 67 L83 67" fill="none" stroke="#dbe3e8" stroke-width="1.5"/>` +
            `<path d="M17 77 Q22 72 27 77 T37 77 T47 77 T57 77 T67 77 T77 77 L83 77" fill="none" stroke="#b9c3cb" stroke-width="1.5"/>`
        ) +
        wrap(3, "Recovery Valve", 66, 28, 10, 14, tube(66, 26, 6.8, "12AX7", pfx)) +
        wrap(4, "Mix / Dwell", 85, 28, 9, 14, tube(85, 26, 6.4, "12AT7", pfx)) +
        `<path d="M19 38 L19 56 M82 38 L85 56" fill="none" stroke="#e0563f" stroke-width="1.5"/>`
      );

    case "tape-echo":
      // Dual tape reels + magnetic tape path + record/playback heads
      return (
        `<rect x="2" y="2" width="96" height="96" rx="5" fill="#2c3133" stroke="#6d787d" stroke-width="1.3"/>` +
        `<path d="M18 32 Q50 18 82 32 L82 68 Q50 58 18 68 Z" fill="#17191a" opacity=".7"/>` +
        `<circle cx="25" cy="36" r="18" fill="#1e2022" stroke="#858e96" stroke-width="1.2"/>` +
        `<circle cx="25" cy="36" r="5" fill="#c9cfd4"/>` +
        `<circle cx="75" cy="36" r="18" fill="#1e2022" stroke="#858e96" stroke-width="1.2"/>` +
        `<circle cx="75" cy="36" r="5" fill="#c9cfd4"/>` +
        `<path d="M25 54 C36 62,64 62,75 54" fill="none" stroke="#3b2c22" stroke-width="3.2"/>` +
        wrap(0, "Preamp", 18, 78, 11, 10, capElec(18, 78, 7, "#2f7ac7")) +
        wrap(
          1,
          "Record Head",
          37,
          63,
          9,
          9,
          `<rect x="32" y="57" width="10" height="10" rx="1.5" fill="#d9b259" stroke="#2a2110" stroke-width=".8"/>`
        ) +
        wrap(
          2,
          "Tape Loop",
          50,
          34,
          14,
          10,
          `<rect x="38" y="28" width="24" height="12" rx="2" fill="#463526" stroke="#c7a57a" stroke-width=".8"/><text x="50" y="36" fill="#f3e1c3" font-size="5" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">TAPE</text>`
        ) +
        wrap(
          3,
          "Playback Head",
          63,
          63,
          9,
          9,
          `<rect x="58" y="57" width="10" height="10" rx="1.5" fill="#d9b259" stroke="#2a2110" stroke-width=".8"/>`
        ) +
        wrap(4, "Echo Mixer", 80, 78, 14, 11, dipIC(68, 71, 24, 14, chip || "PRE", 3))
      );

    case "phaser-allpass":
      if (meta.isVibe) {
        // Uni-Vibe style incandescent bulb + 4 radial CdS photocells
        return (
          boardBase("#23543d", "#5db88c") +
          `<circle cx="50" cy="50" r="28" fill="#17191a" stroke="#5b6268" stroke-width="1.2"/>` +
          wrap(0, "Input Buffer", 16, 20, 11, 10, metalCan(16, 20, 6.5, "Q1", "#c5cdd3")) +
          wrap(
            1,
            "Photocell Ring",
            50,
            50,
            24,
            24,
            `<circle cx="50" cy="28" r="6" fill="#c77438" stroke="#f0d9b5" stroke-width=".8"/>` +
              `<circle cx="50" cy="72" r="6" fill="#c77438" stroke="#f0d9b5" stroke-width=".8"/>` +
              `<circle cx="28" cy="50" r="6" fill="#c77438" stroke="#f0d9b5" stroke-width=".8"/>` +
              `<circle cx="72" cy="50" r="6" fill="#c77438" stroke="#f0d9b5" stroke-width=".8"/>`
          ) +
          wrap(
            2,
            "LFO Bulb",
            50,
            50,
            11,
            11,
            `<circle cx="50" cy="50" r="10.5" fill="url(#${pfx}tg)"/>` +
              `<circle cx="50" cy="50" r="6.2" fill="#ffe89c" stroke="#d99a32" stroke-width=".9"/>`
          ) +
          wrap(3, "Feedback", 82, 20, 12, 9, resistor(72, 20, 18)) +
          wrap(4, "Wet / Dry Mix", 50, 86, 18, 8, capFilm(36, 82, 26, 8, "#3a94d1"))
        );
      }
      return (
        boardBase("#1e5b3f", "#4ab885") +
        wrap(0, "Input Buffer", 22, 28, 14, 10, metalCan(22, 28, 7, "FET", "#c5cdd3")) +
        wrap(1, "All-Pass Stages", 50, 50, 26, 15, dipIC(26, 42, 48, 16, chip || "APF×4", 6)) +
        wrap(2, "LFO Oscillator", 78, 28, 14, 11, dipIC(66, 20, 24, 14, "LFO", 4)) +
        wrap(3, "Feedback Path", 25, 76, 15, 9, resistor(14, 76, 20)) +
        wrap(4, "Wet / Dry Mix", 72, 76, 16, 10, capElec(72, 76, 7, "#2f7ac7"))
      );

    case "bbd-delay":
    case "bbd-chorus": {
      const isCh = arch.id === "bbd-chorus";
      return (
        boardBase(isCh ? "#1b4d6e" : "#1e5e3d", isCh ? "#5aaae0" : "#51ba82") +
        wrap(0, isCh ? "Pre-Emphasis" : "Compander", 24, 28, 15, 11, dipIC(12, 20, 24, 14, isCh ? "PRE" : "NE570", 4)) +
        wrap(1, "BBD Chip", 50, 52, 28, 15, dipIC(24, 44, 52, 16, chip || (isCh ? "MN3007" : "MN3005"), 7)) +
        wrap(
          2,
          isCh ? "LFO / Clock" : "Anti-Alias LPF",
          78,
          28,
          14,
          11,
          dipIC(66, 20, 24, 14, isCh ? "LFO" : "LPF", 4)
        ) +
        wrap(
          3,
          "Filter / Clock",
          26,
          78,
          16,
          10,
          capFilm(12, 72, 14, 9, "#e2a238") + capFilm(28, 72, 12, 9, "#3a94d1")
        ) +
        wrap(4, "Wet / Dry Mix", 74, 78, 16, 10, capElec(74, 78, 6.8, "#d95f3c"))
      );
    }

    case "digital-dsp":
      return (
        boardBase("#1b3f5e", "#59a2e0") +
        wrap(0, "Input Buffer", 16, 48, 10, 14, capFilm(10, 42, 11, 12, "#46a35e")) +
        wrap(1, "ADC Converter", 30, 24, 14, 10, dipIC(18, 17, 24, 12, "ADC", 4)) +
        wrap(
          2,
          "DSP Core",
          52,
          50,
          22,
          22,
          `<rect x="34" y="32" width="36" height="36" rx="3" fill="#17191c" stroke="#626b73" stroke-width="1"/>` +
            `<path d="M38 30v-3M44 30v-3M50 30v-3M56 30v-3M62 30v-3M38 70v3M44 70v3M50 70v3M56 70v3M62 70v3M32 38h-3M32 46h-3M32 54h-3M32 62h-3M72 38h3M72 46h3M72 54h3M72 62h3" stroke="#cbd3d9" stroke-width="1.2"/>` +
            `<text x="52" y="49" fill="#9ed8ff" font-size="6.4" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${esc(chip || "DSP")}</text>` +
            `<text x="52" y="57" fill="#6f9ec2" font-size="4" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">24-BIT</text>`
        ) +
        wrap(3, "DAC Converter", 76, 24, 14, 10, dipIC(64, 17, 24, 12, "DAC", 4)) +
        wrap(4, "Mix / Output", 80, 78, 14, 10, capElec(80, 78, 6.2, "#2f7ac7"))
      );

    case "muff-4stage":
    case "muff-opamp": {
      const isOp = arch.id === "muff-opamp";
      return (
        boardBase("#1f5a38", "#48ad6e") +
        wrap(0, "Input Stage", 18, 28, 11, 11, metalCan(18, 28, 7, "Q1", "#c5cdd3")) +
        wrap(1, "Clip Stage 1", 44, 28, 15, 11, diode(33, 24, "#d94f3e", 14) + diode(33, 33, "#d94f3e", 14)) +
        wrap(
          2,
          "Clip Stage 2",
          74,
          28,
          16,
          12,
          isOp ? dipIC(60, 20, 28, 15, chip || "4558", 4) : diode(63, 24, "#d94f3e", 14) + diode(63, 33, "#d94f3e", 14)
        ) +
        wrap(
          3,
          "BMP Tone Stack",
          44,
          68,
          24,
          15,
          capFilm(24, 58, 14, 11, "#3a94d1") + capFilm(42, 58, 14, 11, "#46a35e") + resistor(25, 76, 22)
        ) +
        wrap(4, "Recovery Stage", 78, 68, 12, 13, metalCan(78, 68, 7.5, "Q4", "#c5cdd3"))
      );
    }

    case "rat-hard-clip":
      return (
        boardBase("#1e5b34", "#55ba78") +
        wrap(0, "Op-Amp Gain", 36, 44, 18, 14, dipIC(20, 36, 32, 16, chip || "LM308", 4)) +
        wrap(1, "Hard Clip Diodes", 68, 36, 16, 13, diode(57, 30, "#d94f3e", 15) + diode(57, 41, "#d94f3e", 15)) +
        wrap(2, "Filter Control", 66, 70, 18, 13, capFilm(52, 62, 15, 10, "#e2a238") + resistor(52, 77, 22)) +
        wrap(3, "JFET Output", 24, 72, 13, 12, metalCan(24, 72, 7.5, "JFET", "#c5cdd3")) +
        capElec(20, 20, 5.8, "#2f7ac7")
      );

    case "oct-rectifier":
      return (
        boardBase("#54301f", "#c97e48") +
        wrap(0, "Preamp", 19, 32, 12, 12, metalCan(19, 32, 7, "Q1", "#c5cdd3")) +
        wrap(
          1,
          "Phase Splitter",
          46,
          30,
          16,
          14,
          `<rect x="34" y="19" width="24" height="22" rx="2" fill="#3a4047" stroke="#b5bec4" stroke-width="1"/><text x="46" y="32" fill="#f3d893" font-size="4.8" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">XFMR</text>`
        ) +
        wrap(
          2,
          "Rectifier Bridge",
          76,
          48,
          16,
          18,
          diode(65, 38, "#d94f3e", 14) + diode(65, 48, "#222", 14) + diode(65, 58, "#d94f3e", 14)
        ) +
        wrap(3, "Output Stage", 36, 74, 22, 12, capElec(26, 74, 6.2, "#2f7ac7") + resistor(38, 74, 20))
      );

    case "bb-soft-clip":
    case "ts-soft-clip":
    default: {
      const isBB = arch.id === "bb-soft-clip";
      return (
        boardBase(isBB ? "#1b4e6e" : "#1e6138", isBB ? "#5aaae0" : "#48ad6e") +
        wrap(0, "Clipping Diodes", 72, 30, 16, 13, diode(61, 24, "#e04f3e", 15) + diode(61, 35, "#e04f3e", 15)) +
        wrap(1, "Dual Op-Amp", 44, 48, 20, 14, dipIC(26, 40, 36, 16, chip || (isBB ? "TL072" : "4558D"), 4)) +
        wrap(2, "HP / Bass Cap", 22, 26, 13, 11, capFilm(12, 20, 18, 11, "#46a35e")) +
        wrap(3, "Tone / Recovery", 58, 76, 24, 13, capElec(42, 76, 6.5, "#3a8cd4") + resistor(54, 76, 22)) +
        capFilm(16, 70, 14, 10, "#e2be8a")
      );
    }
  }
}

/* ---------- Full real-life open gutshot SVG ---------- */
export function gutsSVG(p, entry, arch, opts = {}) {
  const { hotId = "", xray = false, large = false, idPrefix = "gt", showTray = false } = opts;
  const m = chassisMeta(p, entry, arch);
  const { d, sock, bx, by, bw, bh, cx, cy, isRound, isWah, isWideTank, hasBattery, screws } = m;
  const pfx = `${idPrefix}${p.id.replace(/[^a-z0-9]/gi, "")}`;
  const mirror = `translate(${n(2 * cx)} 0) scale(-1 1)`;
  const ix = n(bx + 7);
  const iy = n(by + 7);
  const iw = Math.max(16, n(bw - 14));
  const ih = Math.max(16, n(bh - 14));
  const inScaleX = n(Math.max(0.76, (bw - 10) / bw));
  const inScaleY = n(Math.max(0.76, (bh - 10) / bh));
  const inTf = `translate(${n(cx)} ${n(cy)}) scale(${inScaleX} ${inScaleY}) translate(${n(-cx)} ${n(-cy)})`;

  // Compute PCB placement rectangle inside the cavity
  const potCount = Math.min(6, d.tops.filter(t => t.kind === "knob").length);
  const topReserve = potCount && !isWideTank && !isWah ? Math.min(24, ih * 0.2) : 6;
  const botReserve = hasBattery && !isRound ? Math.min(28, ih * 0.23) : isRound ? Math.min(26, ih * 0.24) : 8;
  const pcbX = n(ix + iw * 0.08);
  const pcbY = n(iy + topReserve);
  const pcbW = Math.max(14, n(iw * 0.84));
  const pcbH = Math.max(14, n(ih - topReserve - botReserve));
  const pcbTf = `translate(${pcbX} ${pcbY}) scale(${n(pcbW / 100)} ${n(pcbH / 100)})`;

  // Mirrored jacks (real inside view flips left↔right!)
  const inJack = sock.in ? [sock.in[0], mirrorX(sock.in[1], cx), sock.in[2]] : ["r", bx + bw, cy];
  const outJack = sock.out ? [sock.out[0], mirrorX(sock.out[1], cx), sock.out[2]] : ["l", bx, cy];
  const drawJack = ([side, jx, jy], lbl) => {
    const x = clamp(jx, bx - 4, bx + bw + 4);
    const y = clamp(jy, by + 10, by + bh - 10);
    const w = side === "l" || side === "r" ? 13 : 10;
    const h = side === "l" || side === "r" ? 16 : 11;
    return (
      `<g class="cg-jack">` +
      `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${w}" height="${h}" rx="1.6" fill="#bfc6cc" stroke="#2c3135" stroke-width=".9"/>` +
      `<rect x="${n(x - w * 0.28)}" y="${n(y - h * 0.28)}" width="${n(w * 0.56)}" height="${n(h * 0.56)}" rx="1" fill="#82898f"/>` +
      (large
        ? `<text x="${n(x)}" y="${n(y + h / 2 + 6.5)}" fill="#ffd88a" font-size="4.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${lbl}</text>`
        : "") +
      `</g>`
    );
  };

  // Mirrored pot backs (up to 6 knobs mapped cleanly along upper cavity)
  const pots = d.tops
    .filter(t => t.kind === "knob")
    .slice(0, 6)
    .map(t => {
      const px = clamp(mirrorX(t.x, cx), ix + 9, ix + iw - 9);
      const py = clamp(t.y, iy + 8, iy + topReserve + 3);
      return (
        `<circle cx="${n(px)}" cy="${n(py)}" r="5.6" fill="#9ca4aa" stroke="#2d3135" stroke-width=".8"/>` +
        `<circle cx="${n(px - 1.5)}" cy="${n(py - 1.5)}" r="1.8" fill="#fff" opacity=".32"/>`
      );
    })
    .join("");

  // Flying hookup wires from jacks → PCB → pots + live amber signal path
  const jInX = clamp(inJack[1], bx + 4, bx + bw - 4);
  const jInY = clamp(inJack[2], by + 12, by + bh - 12);
  const jOutX = clamp(outJack[1], bx + 4, bx + bw - 4);
  const jOutY = clamp(outJack[2], by + 12, by + bh - 12);
  const liveWire =
    `<path class="cg-live-halo" d="M${n(jInX)} ${n(jInY)} C${n(cx + 12)} ${n(jInY)},${n(cx + 12)} ${n(pcbY + pcbH * 0.5)},${n(cx)} ${n(pcbY + pcbH * 0.5)} S${n(cx - 12)} ${n(jOutY)},${n(jOutX)} ${n(jOutY)}" fill="none" stroke="#ffb02e" stroke-width="3.6" opacity=".3"/>` +
    `<path class="cg-live" d="M${n(jInX)} ${n(jInY)} C${n(cx + 12)} ${n(jInY)},${n(cx + 12)} ${n(pcbY + pcbH * 0.5)},${n(cx)} ${n(pcbY + pcbH * 0.5)} S${n(cx - 12)} ${n(jOutY)},${n(jOutX)} ${n(jOutY)}" fill="none" stroke="#ffd88a" stroke-width="1.6" stroke-dasharray="4.5 2.5"/>`;

  // 9V battery block (when appropriate)
  const battW = clamp(iw * 0.68, 28, 66);
  const battH = clamp(botReserve - 6, 13, 21);
  const battY = n(iy + ih - battH - 3);
  const battery = hasBattery
    ? `<g>` +
      `<rect x="${n(cx - battW / 2)}" y="${battY}" width="${n(battW)}" height="${n(battH)}" rx="2.6" fill="#232528" stroke="#5d6268" stroke-width=".8"/>` +
      `<rect x="${n(cx - battW / 2)}" y="${battY}" width="${n(battW * 0.32)}" height="${n(battH)}" rx="2.2" fill="#c9882c"/>` +
      `<text x="${n(cx + battW * 0.14)}" y="${n(battY + battH / 2 + 1.8)}" fill="#f2ece0" font-size="${n(clamp(battH * 0.34, 4, 6))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">9V</text>` +
      `<path d="M${n(cx - battW * 0.36)} ${battY} V${n(pcbY + pcbH - 2)}" stroke="#d94f3e" stroke-width="1.3"/>` +
      `<path d="M${n(cx - battW * 0.28)} ${battY} V${n(pcbY + pcbH - 2)}" stroke="#17191c" stroke-width="1.3"/>` +
      `</g>`
    : "";

  // Brass corner standoffs
  const standoffs = m.screws
    .map(s => `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="2.8" fill="#d9b259" stroke="#3a2a10" stroke-width=".8"/>`)
    .join("");

  // Optional magnetic screw tray with removed fasteners for Full-Screen Workbench
  const trayX = n(bx + bw + 32);
  const trayY = n(by + 20);
  const tray =
    showTray && large
      ? `<g>` +
        `<circle cx="${trayX}" cy="${trayY}" r="16" fill="url(#${pfx}tr)" stroke="#889199" stroke-width="1.4"/>` +
        `<circle cx="${trayX}" cy="${trayY}" r="11" fill="none" stroke="rgba(0,0,0,.22)" stroke-width=".8"/>` +
        screws
          .slice(0, 4)
          .map((s, i) => {
            const ox = screws.length === 1 ? 0 : (i % 2 ? 1 : -1) * 4.5;
            const oy = screws.length === 1 ? 0 : (i > 1 ? 1 : -1) * 4.5;
            return fastenerSVG(trayX + ox, trayY + oy, s.kind, 3.3);
          })
          .join("") +
        `<text x="${trayX}" y="${n(trayY + 23)}" fill="#c8d8ce" font-size="4.4" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">MAG TRAY</text>` +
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
    `<defs>` +
    `<radialGradient id="${pfx}tg" cx="50%" cy="50%"><stop offset="0" stop-color="#ffaa3d" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a14" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${pfx}dr" cx="42%" cy="35%"><stop offset="0" stop-color="#f2f5f7"/><stop offset=".6" stop-color="#adb5bd"/><stop offset="1" stop-color="#60676e"/></radialGradient>` +
    `<radialGradient id="${pfx}tr" cx="38%" cy="32%"><stop offset="0" stop-color="#f2f5f7"/><stop offset=".65" stop-color="#b4bcc2"/><stop offset="1" stop-color="#6d757c"/></radialGradient>` +
    `<linearGradient id="${pfx}gp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#35312c"/><stop offset=".45" stop-color="#141312"/><stop offset="1" stop-color="#090808"/></linearGradient>` +
    `<clipPath id="${pfx}cv" transform="${inTf}">${d.body}</clipPath>` +
    `</defs>`;

  const vb =
    large && showTray
      ? `viewBox="${n(bx - 16)} ${n(by - 12)} ${n(bw + 76)} ${n(bh + 28)}" preserveAspectRatio="xMidYMid meet"`
      : "";

  const inner =
    defs +
    `<g transform="${mirror}">` +
    `<g transform="translate(0 4)"><g fill="${d.c}">${d.body}</g><g fill="#000" opacity=".46">${d.body}</g></g>` +
    `<g fill="${d.c}">${d.body}</g>` +
    `<g transform="${inTf}"><g fill="#19221d" stroke="#0b0f0c" stroke-width="1.2">${d.body}</g></g>` +
    `</g>` +
    `<g clip-path="url(#${pfx}cv)">` +
    pots +
    liveWire +
    `<g transform="${pcbTf}">${pcbInterior(p, entry, arch, m, hotId, xray, pfx)}</g>` +
    battery +
    standoffs +
    `</g>` +
    drawJack(outJack, "OUT") +
    drawJack(inJack, "IN") +
    xrayLayer +
    tray;

  return vb
    ? `<svg ${vb} class="cg-svg${xray ? " is-xray" : ""}" aria-label="${esc(p.n)} internal wiring">${inner}</svg>`
    : inner;
}
