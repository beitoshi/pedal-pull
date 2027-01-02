/* Pedal Pull: boutique procedural vector component kit for internal pedal gutshots (sister module to js/draw-kit.js).
   Follows Pedal Pull's exact studio-craft grammar:
   - Directional upper-left bench lighting (0,.3 -> 1,.7) with crisp rim highlights & grounded drop shadows
   - Multi-stop metallic reflections on chrome, steel, brass, copper & tin-lead solder fillets
   - Zero-asset procedural SVG <pattern> textures (raw die-cast aluminum speckle, brushed steel, FR4 weave, amber Bakelite)
   - Realistic 3-layer shaded insulated hookup wires, etched under-mask copper traces & dense supporting parts.
   Every helper is pure string-returning SVG, 100% Node/JSDOM safe. */
import { esc } from "./core.js";

const n = v => (Number.isFinite(v) ? +v.toFixed(2) : 0);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

function grainPath(w, h, seed, count, len = 0, sw = 0.7) {
  const r = rnd(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const x = n(r() * w);
    const y = n(r() * h);
    if (!len) {
      d += `M${x} ${y}h.05`;
    } else {
      const a = r() * Math.PI * 2;
      const q = len * (0.45 + r() * 0.55);
      d += `M${x} ${y}l${n(Math.cos(a) * q)} ${n(Math.sin(a) * q)}`;
    }
  }
  return d;
}

/* ---------- Shared unique-prefixed gradients & procedural patterns ---------- */
export function gutsDefs(pfx) {
  const r = rnd(9021);
  let brushDark = "";
  let brushLite = "";
  for (let i = 0; i < 24; i++) {
    const x = n(r() * 44);
    const y = n(r() * 24);
    const l = n(14 + r() * 34);
    if (i % 2) brushLite += `M${x} ${y}h${l}`;
    else brushDark += `M${x} ${y}h${l}`;
  }
  const aluD = grainPath(28, 26, 41, 78, 0, 0.7);
  const aluL = grainPath(28, 26, 173, 72, 0, 0.65);
  const phD = grainPath(26, 26, 89, 54, 1.3, 0.8);
  const phL = grainPath(26, 26, 211, 40, 1.0, 0.6);

  return (
    `<linearGradient id="${pfx}mt" x1=".1" y1="0" x2=".9" y2="1">` +
    `<stop offset="0" stop-color="#fafbfc"/><stop offset=".28" stop-color="#c6cbd0"/>` +
    `<stop offset=".5" stop-color="#858b92"/><stop offset=".74" stop-color="#dde1e4"/><stop offset="1" stop-color="#6c7279"/>` +
    `</linearGradient>` +
    `<linearGradient id="${pfx}alu" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#9ca2a8"/><stop offset=".38" stop-color="#757b81"/><stop offset=".75" stop-color="#585e64"/><stop offset="1" stop-color="#3f444a"/>` +
    `</linearGradient>` +
    `<linearGradient id="${pfx}brs" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#faecc0"/><stop offset=".35" stop-color="#cfa54e"/><stop offset=".68" stop-color="#8c6724"/><stop offset="1" stop-color="#e3c06c"/>` +
    `</linearGradient>` +
    `<linearGradient id="${pfx}cpr" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#f7c8a2"/><stop offset=".32" stop-color="#cc7940"/><stop offset=".65" stop-color="#7d3d18"/><stop offset="1" stop-color="#d88f56"/>` +
    `</linearGradient>` +
    `<radialGradient id="${pfx}bl" cx=".34" cy=".28" r=".76">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".42" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".42"/>` +
    `</radialGradient>` +
    `<radialGradient id="${pfx}sd" cx=".36" cy=".32" r=".7">` +
    `<stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#d2d7dc"/><stop offset=".75" stop-color="#7d848b"/><stop offset="1" stop-color="#4e5359"/>` +
    `</radialGradient>` +
    `<radialGradient id="${pfx}tg" cx="50%" cy="50%" r="55%">` +
    `<stop offset="0" stop-color="#ffd480" stop-opacity=".95"/><stop offset=".32" stop-color="#ff8e24" stop-opacity=".68"/><stop offset="1" stop-color="#ff6200" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<radialGradient id="${pfx}eg" cx="50%" cy="50%" r="55%">` +
    `<stop offset="0" stop-color="#b8ffca" stop-opacity=".95"/><stop offset=".4" stop-color="#2ad65b" stop-opacity=".72"/><stop offset="1" stop-color="#0e5924" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<linearGradient id="${pfx}gp" x1=".15" y1="0" x2=".85" y2="1">` +
    `<stop offset="0" stop-color="#3c3731"/><stop offset=".28" stop-color="#191716"/><stop offset=".68" stop-color="#0b0a0a"/><stop offset="1" stop-color="#1e1b18"/>` +
    `</linearGradient>` +
    `<radialGradient id="${pfx}dr" cx=".38" cy=".32" r=".72">` +
    `<stop offset="0" stop-color="#f7fafc"/><stop offset=".28" stop-color="#b9c2c9"/><stop offset=".52" stop-color="#eef2f5"/><stop offset=".78" stop-color="#7c858e"/><stop offset="1" stop-color="#4a5057"/>` +
    `</radialGradient>` +
    `<radialGradient id="${pfx}tr" cx=".36" cy=".3" r=".72">` +
    `<stop offset="0" stop-color="#f5f8fa"/><stop offset=".55" stop-color="#bcc4ca"/><stop offset=".85" stop-color="#7b838a"/><stop offset="1" stop-color="#555c62"/>` +
    `</radialGradient>` +
    `<linearGradient id="${pfx}ha" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#ffb154"/><stop offset=".35" stop-color="#dc6f19"/><stop offset=".78" stop-color="#8e3a07"/><stop offset="1" stop-color="#592203"/>` +
    `</linearGradient>` +
    `<linearGradient id="${pfx}hb" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#69b1f0"/><stop offset=".38" stop-color="#2c6eb0"/><stop offset=".82" stop-color="#163e66"/><stop offset="1" stop-color="#0d2640"/>` +
    `</linearGradient>` +
    `<pattern id="${pfx}ca" width="28" height="26" patternUnits="userSpaceOnUse">` +
    `<path d="${aluD}" stroke="#000" stroke-opacity=".22" stroke-width=".9" stroke-linecap="round"/>` +
    `<path d="${aluL}" stroke="#fff" stroke-opacity=".2" stroke-width=".75" stroke-linecap="round"/>` +
    `</pattern>` +
    `<pattern id="${pfx}br" width="60" height="24" patternUnits="userSpaceOnUse">` +
    `<path d="${brushLite}" stroke="#fff" stroke-opacity=".28" stroke-width=".45"/>` +
    `<path d="${brushDark}" stroke="#000" stroke-opacity=".14" stroke-width=".45"/>` +
    `</pattern>` +
    `<pattern id="${pfx}wv" width="6" height="6" patternUnits="userSpaceOnUse">` +
    `<path d="M0 1.5h6M0 4.5h6" stroke="#fff" stroke-opacity=".06" stroke-width=".8"/>` +
    `<path d="M1.5 0v6M4.5 0v6" stroke="#000" stroke-opacity=".09" stroke-width=".8"/>` +
    `</pattern>` +
    `<pattern id="${pfx}ph" width="26" height="26" patternUnits="userSpaceOnUse">` +
    `<path d="${phD}" stroke="#3e250e" stroke-opacity=".28" stroke-width=".9" stroke-linecap="round"/>` +
    `<path d="${phL}" stroke="#ffd79e" stroke-opacity=".18" stroke-width=".7" stroke-linecap="round"/>` +
    `</pattern>`
  );
}

/* ---------- Foundational primitives ---------- */
export function solderPad(x, y, r = 1.65, pfx = "gt") {
  return (
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.24)}" fill="#d4aa54" stroke="#362810" stroke-width=".25" opacity=".78"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}sd)"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.28)}" fill="#26292d" opacity=".68"/>`
  );
}

/* 3-layer realistic insulated hookup wire: offset cast shadow + colored PVC jacket + bright top specular streak */
export function wire(d, col = "#d94f3e", w = 1.8) {
  return (
    `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="${n(w + 0.9)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(.8 1.2)"/>` +
    `<path d="${d}" fill="none" stroke="#181614" stroke-opacity=".55" stroke-width="${n(w + 0.45)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="${n(Math.max(0.45, w * 0.28))}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.25 -.35)"/>`
  );
}

export function resistor(x, y, w = 13, pfx = "gt", o = {}) {
  const bands = o.bands || ["#8c3d19", "#171717", "#cf361d", "#d4a640"];
  const metal = o.metal;
  const body = metal ? "#5998d6" : "#d4a875";
  const rim = metal ? "#1e3e5e" : "#594126";
  const bw = n(w);
  const h = o.h || 4.1;
  const cy = n(y);
  const rx = n(x);
  const lx1 = n(rx - 3.6);
  const lx2 = n(rx + bw + 3.6);
  return (
    `<g class="gk-r">` +
    solderPad(lx1, cy, 1.15, pfx) +
    solderPad(lx2, cy, 1.15, pfx) +
    `<line x1="${lx1}" y1="${cy}" x2="${lx2}" y2="${cy}" stroke="#000" stroke-opacity=".35" stroke-width="1.8" transform="translate(.4 .9)"/>` +
    `<line x1="${lx1}" y1="${cy}" x2="${lx2}" y2="${cy}" stroke="url(#${pfx}mt)" stroke-width="1.15" stroke-linecap="round"/>` +
    `<rect x="${n(rx + 0.5)}" y="${n(cy - h / 2 + 0.9)}" width="${bw}" height="${n(h)}" rx="${n(h * 0.46)}" fill="#000" opacity=".36"/>` +
    `<rect x="${rx}" y="${n(cy - h / 2)}" width="${bw}" height="${n(h)}" rx="${n(h * 0.46)}" fill="${body}" stroke="${rim}" stroke-width=".45"/>` +
    // flared end caps of real dogbone resistor
    `<ellipse cx="${n(rx + 1.5)}" cy="${cy}" rx="1.6" ry="${n(h * 0.53)}" fill="${body}" stroke="${rim}" stroke-width=".32"/>` +
    `<ellipse cx="${n(rx + bw - 1.5)}" cy="${cy}" rx="1.6" ry="${n(h * 0.53)}" fill="${body}" stroke="${rim}" stroke-width=".32"/>` +
    bands
      .map((bc, i) => {
        const bx = n(rx + bw * (0.2 + i * (i === 3 ? 0.21 : 0.16)));
        return `<rect x="${bx}" y="${n(cy - h / 2 + 0.15)}" width="${n(i === 3 ? 1.0 : 1.25)}" height="${n(h - 0.3)}" fill="${bc}"/>`;
      })
      .join("") +
    `<rect x="${n(rx + 1.4)}" y="${n(cy - h / 2 + 0.55)}" width="${n(bw - 2.8)}" height="${n(h * 0.28)}" rx=".8" fill="#fff" opacity=".42"/>` +
    `</g>`
  );
}

export function capFilm(x, y, w = 12, h = 8, o = {}) {
  const kind = o.kind || "green";
  const lbl = o.label || "";
  if (kind === "tropical") {
    // Iconic Mullard "Tropical Fish" striped polyester cap
    const stripes = ["#d93622", "#ebcb38", "#329442", "#2e6ec7"];
    return (
      `<g>` +
      `<rect x="${n(x + 0.6)}" y="${n(y + 1)}" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.32)}" fill="#000" opacity=".4"/>` +
      `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.32)}" fill="#261c17" stroke="#0d0a08" stroke-width=".45"/>` +
      stripes
        .map(
          (sc, i) =>
            `<rect x="${n(x + 0.6)}" y="${n(y + (h * (i + 0.55)) / (stripes.length + 0.2))}" width="${n(w - 1.2)}" height="${n(h * 0.17)}" fill="${sc}"/>`
        )
        .join("") +
      `<rect x="${n(x + 1)}" y="${n(y + 0.7)}" width="${n(w - 2)}" height="${n(h * 0.26)}" rx="1" fill="#fff" opacity=".32"/>` +
      `</g>`
    );
  }
  if (kind === "mustard") {
    return (
      `<g>` +
      `<rect x="${n(x + 0.6)}" y="${n(y + 1)}" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.45)}" fill="#000" opacity=".4"/>` +
      `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.45)}" fill="#deb335" stroke="#5e460d" stroke-width=".45"/>` +
      `<rect x="${n(x + 1.4)}" y="${n(y + 0.8)}" width="${n(w - 2.8)}" height="${n(h * 0.28)}" rx="1" fill="#fff9c4" opacity=".52"/>` +
      (lbl
        ? `<text x="${n(x + w / 2)}" y="${n(y + h * 0.68)}" fill="#3b2b08" font-size="${n(clamp(h * 0.4, 2.5, 3.8))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>`
        : "") +
      `</g>`
    );
  }
  const col = kind === "red" ? "#c93b2e" : kind === "blue" ? "#2f7ac7" : "#3a9c5a";
  const rim = kind === "red" ? "#54130d" : kind === "blue" ? "#123254" : "#163d23";
  const r = kind === "red" ? 1.0 : n(h * 0.34);
  return (
    `<g>` +
    `<rect x="${n(x + 0.7)}" y="${n(y + 1.1)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="#000" opacity=".4"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${col}" stroke="${rim}" stroke-width=".5"/>` +
    `<rect x="${n(x + 1)}" y="${n(y + 0.7)}" width="${n(w - 2)}" height="${n(h * 0.3)}" rx="${n(r * 0.6)}" fill="#fff" opacity=".32"/>` +
    `<rect x="${n(x + 0.6)}" y="${n(y + h * 0.72)}" width="${n(w - 1.2)}" height="${n(h * 0.22)}" rx="${n(r * 0.4)}" fill="#000" opacity=".2"/>` +
    (lbl
      ? `<text x="${n(x + w / 2)}" y="${n(y + h * 0.64)}" fill="#fff" fill-opacity=".86" font-size="${n(clamp(h * 0.36, 2.4, 3.8))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>`
      : "") +
    `</g>`
  );
}

export function capElec(x, y, r = 6.2, pfx = "gt", o = {}) {
  const sleeve = o.sleeve || "#234e8c";
  const rim = o.rim || "#0f223d";
  return (
    `<g>` +
    `<circle cx="${n(x + 1)}" cy="${n(y + 1.4)}" r="${n(r * 1.05)}" fill="#000" opacity=".44"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${sleeve}" stroke="${rim}" stroke-width=".6"/>` +
    `<path d="M${n(x + r * 0.52)} ${n(y - r * 0.82)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r * 0.52)} ${n(y + r * 0.82)}" fill="none" stroke="#dce7f5" stroke-width="${n(Math.max(1.2, r * 0.26))}" opacity=".85"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.78)}" fill="url(#${pfx}mt)" stroke="${rim}" stroke-width=".45"/>` +
    // classic stamped K safety vent score cross
    `<path d="M${n(x - r * 0.5)} ${n(y)}h${n(r)}M${n(x)} ${n(y - r * 0.5)}v${n(r)}" stroke="#424950" stroke-width=".5" opacity=".7"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.78)}" fill="url(#${pfx}bl)" opacity=".55"/>` +
    `</g>`
  );
}

export function diodeGlass(x, y, w = 13, pfx = "gt", o = {}) {
  const col = o.col || "#e85d2c";
  const cy = n(y);
  const rx = n(x);
  const lx1 = n(rx - 3.6);
  const lx2 = n(rx + w + 3.6);
  return (
    `<g>` +
    solderPad(lx1, cy, 1.1, pfx) +
    solderPad(lx2, cy, 1.1, pfx) +
    `<line x1="${lx1}" y1="${cy}" x2="${lx2}" y2="${cy}" stroke="url(#${pfx}mt)" stroke-width="1.05" stroke-linecap="round"/>` +
    `<rect x="${n(rx + 0.4)}" y="${n(cy - 1.6)}" width="${n(w)}" height="4.4" rx="2" fill="#000" opacity=".38"/>` +
    `<rect x="${rx}" y="${n(cy - 2.3)}" width="${n(w)}" height="4.6" rx="2" fill="${col}" fill-opacity=".86" stroke="#361408" stroke-width=".4"/>` +
    // internal copper slug + black cathode band + curved glass highlight
    `<rect x="${n(rx + 2.2)}" y="${n(cy - 1.3)}" width="${n(w * 0.34)}" height="2.6" rx=".6" fill="url(#${pfx}cpr)"/>` +
    `<rect x="${n(rx + w - 3.1)}" y="${n(cy - 2.25)}" width="1.7" height="4.5" fill="#141416"/>` +
    `<rect x="${n(rx + 1.2)}" y="${n(cy - 1.75)}" width="${n(w - 2.4)}" height="1.15" rx=".55" fill="#fff" opacity=".62"/>` +
    `</g>`
  );
}

export function diodeLED(x, y, r = 3.2, col = "#ff3c2e") {
  return (
    `<g>` +
    `<circle cx="${n(x + 0.6)}" cy="${n(y + 0.9)}" r="${n(r * 1.08)}" fill="#000" opacity=".42"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}" stroke="#240906" stroke-width=".45"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.55)}" fill="#ffd4c9" opacity=".35"/>` +
    `<circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.32)}" r="${n(r * 0.28)}" fill="#fff" opacity=".82"/>` +
    `</g>`
  );
}

export function dipIC(x, y, w = 32, h = 15, pfx = "gt", o = {}) {
  const pins = o.pins || 4;
  const lbl = o.label || "IC";
  const gap = w / (pins + 0.7);
  let p = "";
  for (let i = 0; i < pins; i++) {
    const px = n(x + gap * (i + 0.85));
    p += solderPad(px, y - 2.6, 1.05, pfx) + solderPad(px, y + h + 2.6, 1.05, pfx);
    p += `<rect x="${n(px - 1.05)}" y="${n(y - 3.1)}" width="2.1" height="3.5" rx=".3" fill="url(#${pfx}mt)" stroke="#24292e" stroke-width=".2"/>`;
    p += `<rect x="${n(px - 1.05)}" y="${n(y + h - 0.4)}" width="2.1" height="3.5" rx=".3" fill="url(#${pfx}mt)" stroke="#24292e" stroke-width=".2"/>`;
  }
  return (
    `<g>` +
    `<rect x="${n(x + 0.8)}" y="${n(y + 1.5)}" width="${n(w)}" height="${n(h)}" rx="1.6" fill="#000" opacity=".48"/>` +
    p +
    // dark IC socket lip peeking underneath
    `<rect x="${n(x - 1.1)}" y="${n(y - 0.8)}" width="${n(w + 2.2)}" height="${n(h + 1.6)}" rx="1.2" fill="#2a2d32" stroke="#111315" stroke-width=".4"/>` +
    // beveled charcoal epoxy package
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="1.2" fill="#1b1e22" stroke="#0b0c0d" stroke-width=".5"/>` +
    `<path d="M${n(x + 0.9)} ${n(y + h - 1)}V${n(y + 0.9)}H${n(x + w - 1)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".75"/>` +
    // half-moon pin-1 notch + dot
    `<path d="M${n(x)} ${n(y + h / 2 - 2.3)}a2.3 2.3 0 0 1 0 4.6Z" fill="#0e1012" stroke="#3c4249" stroke-width=".35"/>` +
    `<circle cx="${n(x + 4.2)}" cy="${n(y + h - 3.2)}" r="1" fill="#636b73"/>` +
    `<text x="${n(x + w / 2 + 0.8)}" y="${n(y + h / 2 + 1.6)}" fill="#f2ddb0" font-size="${n(clamp(w / Math.max(4, lbl.length * 0.72), 3.2, 5.1))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>` +
    `</g>`
  );
}

export function metalCan(x, y, r = 9.5, pfx = "gt", o = {}) {
  const lbl = o.label || "";
  const body = o.gold ? `url(#${pfx}brs)` : `url(#${pfx}mt)`;
  return (
    `<g>` +
    `<circle cx="${n(x + 1)}" cy="${n(y + 1.4)}" r="${n(r * 1.06)}" fill="#000" opacity=".46"/>` +
    // classic TO-5 / TO-18 45° index tab
    `<rect x="${n(x + r * 0.52)}" y="${n(y + r * 0.52)}" width="${n(r * 0.56)}" height="${n(r * 0.34)}" rx=".5" fill="${body}" stroke="#2c3136" stroke-width=".35" transform="rotate(45 ${n(x + r * 0.6)} ${n(y + r * 0.6)})"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${body}" stroke="#2a2f34" stroke-width=".6"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.82)}" fill="none" stroke="#fff" stroke-opacity=".58" stroke-width=".55"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.82)}" fill="url(#${pfx}bl)" opacity=".45"/>` +
    (lbl
      ? `<text x="${n(x)}" y="${n(y + 1.4)}" fill="#1d2125" font-size="${n(clamp(r * 0.45, 2.8, 4.4))}" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>`
      : "") +
    `</g>`
  );
}

export function trimpot(x, y, r = 4.8, pfx = "gt") {
  return (
    `<g>` +
    `<circle cx="${n(x + 0.6)}" cy="${n(y + 0.9)}" r="${n(r)}" fill="#000" opacity=".4"/>` +
    `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(r * 2)}" height="${n(r * 2)}" rx="1.4" fill="#2f70b8" stroke="#122c4a" stroke-width=".45"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.72)}" fill="#e9edf0" stroke="#485058" stroke-width=".35"/>` +
    `<path d="M${n(x - r * 0.46)} ${n(y)}h${n(r * 0.92)}M${n(x)} ${n(y - r * 0.46)}v${n(r * 0.92)}" stroke="#5e656c" stroke-width=".9"/>` +
    `</g>`
  );
}

export function potBack(x, y, r = 7.2, pfx = "gt", o = {}) {
  const lbl = o.label || "";
  return (
    `<g>` +
    // phenolic lug wafer sticking down with 3 brass eyelets
    `<rect x="${n(x - r * 0.76)}" y="${n(y + r * 0.35)}" width="${n(r * 1.52)}" height="${n(r * 0.85)}" rx="1" fill="#633e1e" stroke="#241509" stroke-width=".45"/>` +
    `<circle cx="${n(x - r * 0.44)}" cy="${n(y + r * 0.96)}" r="1.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".25"/>` +
    `<circle cx="${n(x)}" cy="${n(y + r * 0.96)}" r="1.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".25"/>` +
    `<circle cx="${n(x + r * 0.44)}" cy="${n(y + r * 0.96)}" r="1.2" fill="url(#${pfx}brs)" stroke="#2b1e0a" stroke-width=".25"/>` +
    `<circle cx="${n(x + 0.9)}" cy="${n(y + 1.3)}" r="${n(r * 1.03)}" fill="#000" opacity=".42"/>` +
    // Alpha brushed-steel dust cover with 4 crimping tabs
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}mt)" stroke="#31363b" stroke-width=".55"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}br)" opacity=".65"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.76)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}bl)" opacity=".4"/>` +
    (lbl
      ? `<text x="${n(x)}" y="${n(y + 1.3)}" fill="#252a2f" font-size="${n(clamp(r * 0.38, 2.3, 3.6))}" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>`
      : "") +
    `</g>`
  );
}

export function switch3PDT(x, y, s = 13, pfx = "gt") {
  const lx = n(x - s / 2);
  const ly = n(y - s / 2);
  let lugs = "";
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const px = n(lx + s * (0.22 + col * 0.28));
      const py = n(ly + s * (0.22 + row * 0.28));
      lugs += `<rect x="${n(px - 1.1)}" y="${n(py - 0.65)}" width="2.2" height="1.3" rx=".3" fill="url(#${pfx}mt)" stroke="#17243d" stroke-width=".25"/>`;
    }
  }
  return (
    `<g>` +
    `<rect x="${n(lx + 1)}" y="${n(ly + 1.4)}" width="${n(s)}" height="${n(s)}" rx="1.6" fill="#000" opacity=".46"/>` +
    `<rect x="${lx}" y="${ly}" width="${n(s)}" height="${n(s)}" rx="1.5" fill="#2357a8" stroke="#0d2247" stroke-width=".55"/>` +
    `<path d="M${n(lx + 0.8)} ${n(ly + s - 1)}V${n(ly + 0.8)}H${n(lx + s - 1)}" fill="none" stroke="#85b7ff" stroke-opacity=".5" stroke-width=".65"/>` +
    lugs +
    `</g>`
  );
}

export function jackOpen(x, y, side = "r", pfx = "gt") {
  const flip = side === "l" ? -1 : 1;
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${flip} 1)">` +
    `<rect x="-6.5" y="-8.5" width="13" height="17" rx="1.2" fill="#000" opacity=".38" transform="translate(.6 1)"/>` +
    // threaded brass bushing protruding through enclosure wall
    `<rect x="4" y="-4.5" width="4.5" height="9" rx=".6" fill="url(#${pfx}brs)" stroke="#38290d" stroke-width=".45"/>` +
    // dark phenolic Switchcraft wafer
    `<rect x="-5.5" y="-8" width="10" height="16" rx="1.2" fill="#4f331c" stroke="#1f1208" stroke-width=".5"/>` +
    // curved spring-steel tip arm + brass eyelet lugs
    `<path d="M-2 -6.5V2.5Q-2 5.2 -5.5 6" fill="none" stroke="url(#${pfx}mt)" stroke-width="1.9" stroke-linecap="round"/>` +
    `<circle cx="-3.5" cy="-5.5" r="1.4" fill="url(#${pfx}brs)" stroke="#291c08" stroke-width=".3"/>` +
    `<circle cx="1.8" cy="5.5" r="1.4" fill="url(#${pfx}brs)" stroke="#291c08" stroke-width=".3"/>` +
    `<circle cx="0" cy="0" r="2.2" fill="#17191c" stroke="#7d858c" stroke-width=".45"/>` +
    `</g>`
  );
}

export function battery9V(x, y, w = 44, h = 18, pfx = "gt", o = {}) {
  const pos = o.posGnd;
  const topCol = pos ? "#b83024" : `url(#${pfx}cpr)`;
  const bodyCol = pos ? "#efe1c0" : "#1c1e22";
  const txtCol = pos ? "#42110b" : "#f5ede0";
  return (
    `<g>` +
    `<rect x="${n(x + 1)}" y="${n(y + 1.5)}" width="${n(w)}" height="${n(h)}" rx="2.8" fill="#000" opacity=".48"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2.6" fill="${bodyCol}" stroke="#0d0e10" stroke-width=".6"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w * 0.34)}" height="${n(h)}" rx="2.4" fill="${topCol}"/>` +
    `<rect x="${n(x + 0.8)}" y="${n(y + 0.8)}" width="${n(w - 1.6)}" height="${n(h * 0.34)}" rx="1.6" fill="#fff" opacity=".18"/>` +
    // black vinyl snap-connector cap
    `<rect x="${n(x - 4.2)}" y="${n(y + h * 0.16)}" width="5.2" height="${n(h * 0.68)}" rx="1.2" fill="#18191b" stroke="#080809" stroke-width=".45"/>` +
    `<text x="${n(x + w * 0.67)}" y="${n(y + h * 0.63)}" fill="${txtCol}" font-size="${n(clamp(h * 0.42, 4.4, 7.2))}" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${pos ? "+GND" : "9V"}</text>` +
    `</g>`
  );
}

export function inductor(x, y, r = 17, pfx = "gt", o = {}) {
  const kind = o.kind || "fasel";
  if (kind === "halo") {
    let turns = "";
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      turns += `<line x1="${n(x + Math.cos(a) * r * 0.36)}" y1="${n(y + Math.sin(a) * r * 0.36)}" x2="${n(x + Math.cos(a) * r * 0.94)}" y2="${n(y + Math.sin(a) * r * 0.94)}" stroke="${i % 2 ? "#e09248" : "#9c511d"}" stroke-width="1.35"/>`;
    }
    return (
      `<g>` +
      `<circle cx="${n(x + 1)}" cy="${n(y + 1.5)}" r="${n(r * 1.04)}" fill="#000" opacity=".48"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}cpr)" stroke="#3d1d09" stroke-width=".7"/>` +
      turns +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.34)}" fill="#1c1917" stroke="#664022" stroke-width=".6"/>` +
      `</g>`
    );
  }
  return (
    `<g>` +
    `<circle cx="${n(x + 1.2)}" cy="${n(y + 1.8)}" r="${n(r * 1.05)}" fill="#000" opacity=".5"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#c42b1c" stroke="#470e08" stroke-width=".8"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.78)}" fill="#df4030" stroke="#7d180e" stroke-width=".4"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}bl)" opacity=".7"/>` +
    `<path d="M${n(x - r * 0.56)} ${n(y - r * 0.16)}A${n(r * 0.6)} ${n(r * 0.6)} 0 0 1 ${n(x + r * 0.14)} ${n(y - r * 0.6)}" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.8" stroke-linecap="round"/>` +
    `<text x="${n(x)}" y="${n(y + 1.6)}" fill="#fff2d6" font-size="${n(clamp(r * 0.28, 3.2, 4.8))}" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">FASEL</text>` +
    `</g>`
  );
}

export function vacuumTube(x, y, r = 7.4, pfx = "gt", o = {}) {
  const lbl = o.label || "12AX7";
  return (
    `<g>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.75)}" fill="url(#${pfx}tg)"/>` +
    // dark ceramic 9-pin socket rim
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.18)}" fill="#302821" stroke="#14100d" stroke-width=".55"/>` +
    // glass envelope + internal dark anode plates
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#2b211a" stroke="#b5a695" stroke-width=".75"/>` +
    `<rect x="${n(x - r * 0.48)}" y="${n(y - r * 0.28)}" width="${n(r * 0.96)}" height="${n(r * 0.56)}" rx="1" fill="#171412" stroke="#4f453e" stroke-width=".35"/>` +
    // glowing orange tungsten heater core
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.42)}" fill="#ff9e33" opacity=".95"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.2)}" fill="#fff3c4"/>` +
    // silver chrome getter flash + curved glass specular reflection
    `<path d="M${n(x - r * 0.65)} ${n(y - r * 0.15)}A${n(r * 0.7)} ${n(r * 0.7)} 0 0 1 ${n(x + r * 0.1)} ${n(y - r * 0.7)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.25" stroke-linecap="round"/>` +
    `<text x="${n(x)}" y="${n(y + r + 5.6)}" fill="#f5e1be" font-size="3.9" font-weight="800" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>` +
    `</g>`
  );
}

export function magicEye(x, y, r = 5.4, pfx = "gt") {
  return (
    `<g>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.65)}" fill="url(#${pfx}eg)"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}mt)" stroke="#1b261d" stroke-width=".6"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.72)}" fill="#133d1f"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.56)}" fill="#3cf26d" opacity=".9"/>` +
    `<path d="M${n(x)} ${n(y)}L${n(x - r * 0.36)} ${n(y - r * 0.46)}A${n(r * 0.56)} ${n(r * 0.56)} 0 0 1 ${n(x + r * 0.36)} ${n(y - r * 0.46)}Z" fill="#0d2614" opacity=".82"/>` +
    `<circle cx="${n(x - r * 0.25)}" cy="${n(y - r * 0.25)}" r="${n(r * 0.2)}" fill="#fff" opacity=".75"/>` +
    `</g>`
  );
}

export function springPan(x, y, w = 86, h = 32, pfx = "gt") {
  const coils = (sy, col) => {
    let s = "";
    const x0 = x + 13;
    const x1 = x + w - 13;
    const count = 24;
    const step = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const cx = n(x0 + step * i);
      s +=
        `<ellipse cx="${cx}" cy="${n(sy + 0.9)}" rx="${n(step * 0.52)}" ry="3.4" fill="none" stroke="#000" stroke-opacity=".42" stroke-width="1.2"/>` +
        `<ellipse cx="${cx}" cy="${n(sy)}" rx="${n(step * 0.52)}" ry="3.3" fill="none" stroke="${col}" stroke-width="1.15"/>`;
    }
    return s;
  };
  return (
    `<g>` +
    `<rect x="${n(x + 1)}" y="${n(y + 1.5)}" width="${n(w)}" height="${n(h)}" rx="2.6" fill="#000" opacity=".48"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2.5" fill="url(#${pfx}alu)" stroke="#1f2327" stroke-width=".8"/>` +
    `<rect x="${n(x + 2.2)}" y="${n(y + 2.2)}" width="${n(w - 4.4)}" height="${n(h - 4.4)}" rx="1.6" fill="#232629" stroke="#5c636a" stroke-width=".5"/>` +
    // copper input/output transducer coils
    `<rect x="${n(x + 4)}" y="${n(y + 5)}" width="8.5" height="${n(h - 10)}" rx="1" fill="url(#${pfx}cpr)" stroke="#3d1e0b" stroke-width=".45"/>` +
    `<rect x="${n(x + w - 12.5)}" y="${n(y + 5)}" width="8.5" height="${n(h - 10)}" rx="1" fill="url(#${pfx}cpr)" stroke="#3d1e0b" stroke-width=".45"/>` +
    coils(y + h * 0.34, "#dde4ea") +
    coils(y + h * 0.66, "#bac3cb") +
    // corner rivets
    `<circle cx="${n(x + 3.2)}" cy="${n(y + 3.2)}" r="1.1" fill="url(#${pfx}mt)"/>` +
    `<circle cx="${n(x + w - 3.2)}" cy="${n(y + 3.2)}" r="1.1" fill="url(#${pfx}mt)"/>` +
    `<circle cx="${n(x + 3.2)}" cy="${n(y + h - 3.2)}" r="1.1" fill="url(#${pfx}mt)"/>` +
    `<circle cx="${n(x + w - 3.2)}" cy="${n(y + h - 3.2)}" r="1.1" fill="url(#${pfx}mt)"/>` +
    `</g>`
  );
}

export function magDrum(x, y, r = 22, pfx = "gt") {
  let bolts = "";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bolts += `<circle cx="${n(x + Math.cos(a) * r * 0.44)}" cy="${n(y + Math.sin(a) * r * 0.44)}" r="1.45" fill="url(#${pfx}brs)" stroke="#2e200a" stroke-width=".3"/>`;
  }
  return (
    `<g>` +
    `<circle cx="${n(x + 1.4)}" cy="${n(y + 2)}" r="${n(r * 1.04)}" fill="#000" opacity=".52"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}dr)" stroke="#2d3338" stroke-width=".85"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.86)}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width=".6"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.66)}" fill="none" stroke="#2c3136" stroke-opacity=".35" stroke-width=".5"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.28)}" fill="url(#${pfx}mt)" stroke="#272b30" stroke-width=".6"/>` +
    bolts +
    `</g>`
  );
}

export function epoxyGoop(x, y, rx = 36, ry = 25, pfx = "gt", xray = false) {
  const d =
    `M${n(x - rx * 0.86)} ${n(y - ry * 0.14)}` +
    `C${n(x - rx * 1.02)} ${n(y - ry * 0.88)},${n(x - rx * 0.24)} ${n(y - ry * 1.08)},${n(x + rx * 0.26)} ${n(y - ry * 0.92)}` +
    `C${n(x + rx * 0.88)} ${n(y - ry * 0.78)},${n(x + rx * 1.08)} ${n(y - ry * 0.12)},${n(x + rx * 0.86)} ${n(y + ry * 0.42)}` +
    `C${n(x + rx * 0.68)} ${n(y + ry * 0.98)},${n(x + rx * 0.08)} ${n(y + ry * 1.12)},${n(x - rx * 0.42)} ${n(y + ry * 0.88)}` +
    `C${n(x - rx * 0.84)} ${n(y + ry * 0.68)},${n(x - rx * 0.74)} ${n(y + ry * 0.2)},${n(x - rx * 0.86)} ${n(y - ry * 0.14)}Z`;
  return (
    `<g class="cg-goop" opacity="${xray ? 0.14 : 0.97}">` +
    `<path d="${d}" fill="#000" opacity=".48" transform="translate(1.2 2)"/>` +
    `<path d="${d}" fill="url(#${pfx}gp)" stroke="#050506" stroke-width=".8"/>` +
    // studio softbox glossy reflections on poured resin
    `<path d="M${n(x - rx * 0.56)} ${n(y - ry * 0.36)}Q${n(x - rx * 0.1)} ${n(y - ry * 0.78)} ${n(x + rx * 0.42)} ${n(y - ry * 0.42)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2.5" stroke-linecap="round"/>` +
    `<path d="M${n(x - rx * 0.22)} ${n(y + ry * 0.58)}Q${n(x + rx * 0.28)} ${n(y + ry * 0.72)} ${n(x + rx * 0.62)} ${n(y + ry * 0.34)}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1.3" stroke-linecap="round"/>` +
    `<text x="${n(x)}" y="${n(y - 1)}" fill="#efe2c6" font-size="5.6" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">EPOXY GOOP</text>` +
    `<text x="${n(x)}" y="${n(y + 6.5)}" fill="#b9aa8c" font-size="3.6" font-weight="700" text-anchor="middle" font-family="system-ui,sans-serif">${xray ? "X-Ray active" : "Toggle X-Ray to peek"}</text>` +
    `</g>`
  );
}

export function dspChip(x, y, s = 34, pfx = "gt", lbl = "DSP") {
  let pins = "";
  for (let i = 0; i < 8; i++) {
    const o = n(s * (0.14 + i * 0.102));
    pins +=
      `<rect x="${n(x + o - 0.7)}" y="${n(y - 2.6)}" width="1.4" height="3" fill="url(#${pfx}mt)"/>` +
      `<rect x="${n(x + o - 0.7)}" y="${n(y + s - 0.4)}" width="1.4" height="3" fill="url(#${pfx}mt)"/>` +
      `<rect x="${n(x - 2.6)}" y="${n(y + o - 0.7)}" width="3" height="1.4" fill="url(#${pfx}mt)"/>` +
      `<rect x="${n(x + s - 0.4)}" y="${n(y + o - 0.7)}" width="3" height="1.4" fill="url(#${pfx}mt)"/>`;
  }
  return (
    `<g>` +
    `<rect x="${n(x + 1)}" y="${n(y + 1.4)}" width="${n(s)}" height="${n(s)}" rx="2" fill="#000" opacity=".48"/>` +
    pins +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" rx="1.8" fill="#171a1f" stroke="#08090a" stroke-width=".6"/>` +
    `<path d="M${n(x + 1)} ${n(y + s - 1)}V${n(y + 1)}H${n(x + s - 1)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".75"/>` +
    `<circle cx="${n(x + 4.2)}" cy="${n(y + 4.2)}" r="1.2" fill="#6f7882"/>` +
    `<text x="${n(x + s / 2)}" y="${n(y + s / 2 + 1)}" fill="#9fd9ff" font-size="6.1" font-weight="900" text-anchor="middle" font-family="ui-monospace,monospace">${esc(lbl)}</text>` +
    `<text x="${n(x + s / 2)}" y="${n(y + s / 2 + 7)}" fill="#6d9ec2" font-size="3.4" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">24-BIT</text>` +
    `</g>`
  );
}

export function screwHead(x, y, r = 5.2, kind = "phillips", pfx = "gt") {
  if (kind === "hex") {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      return `${n(x + Math.cos(a) * r * 1.15)},${n(y + Math.sin(a) * r * 1.15)}`;
    }).join(" ");
    return (
      `<g>` +
      `<circle cx="${n(x + 0.6)}" cy="${n(y + 0.9)}" r="${n(r * 1.18)}" fill="#000" opacity=".42"/>` +
      `<polygon points="${pts}" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".75"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.56)}" fill="#899299" stroke="#2a2f34" stroke-width=".55"/>` +
      `<circle cx="${n(x - r * 0.14)}" cy="${n(y - r * 0.14)}" r="${n(r * 0.22)}" fill="#fff" opacity=".45"/>` +
      `</g>`
    );
  }
  if (kind === "thumb") {
    return (
      `<g>` +
      `<circle cx="${n(x + 0.7)}" cy="${n(y + 1)}" r="${n(r * 1.32)}" fill="#000" opacity=".48"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.28)}" fill="#1d1f22" stroke="#08090a" stroke-width=".8"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.95)}" fill="none" stroke="#6f757c" stroke-width=".8" stroke-dasharray="1.8 1.4"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.44)}" fill="url(#${pfx}mt)" stroke="#222528" stroke-width=".5"/>` +
      `</g>`
    );
  }
  if (kind === "latch") {
    return (
      `<g>` +
      `<rect x="${n(x - r * 1.15 + 0.6)}" y="${n(y - r * 0.7 + 0.9)}" width="${n(r * 2.3)}" height="${n(r * 1.4)}" rx="1.6" fill="#000" opacity=".42"/>` +
      `<rect x="${n(x - r * 1.15)}" y="${n(y - r * 0.7)}" width="${n(r * 2.3)}" height="${n(r * 1.4)}" rx="1.5" fill="url(#${pfx}mt)" stroke="#2c3136" stroke-width=".7"/>` +
      `<rect x="${n(x - r * 0.65)}" y="${n(y - r * 0.28)}" width="${n(r * 1.3)}" height="${n(r * 0.56)}" rx=".7" fill="#7c848c" stroke="#2c3136" stroke-width=".45"/>` +
      `</g>`
    );
  }
  const s = n(r * 0.56);
  return (
    `<g>` +
    `<circle cx="${n(x + 0.5)}" cy="${n(y + 0.8)}" r="${n(r * 1.05)}" fill="#000" opacity=".42"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${pfx}mt)" stroke="#2f3439" stroke-width=".7"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.78)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".45"/>` +
    `<path d="M${n(x)} ${n(y - s)}v${n(s * 2)}M${n(x - s)} ${n(y)}h${n(s * 2)}" stroke="#1e2124" stroke-width="1.35" stroke-linecap="round"/>` +
    `</g>`
  );
}

/* FR4 fiberglass PCB or vintage Bakelite perfboard with etched under-mask copper traces & glossy upper-left sheen */
export function pcbSubstrate(x, y, w, h, pfx, o = {}) {
  const col = o.col || "#1b6339";
  const edge = o.edge || "#4cb874";
  const traceCol = o.traceCol || "#36995b";
  const bakelite = o.bakelite;
  const rx = o.rx ?? 4;
  const traces = o.traces || `M10 18H36L46 28H88M12 42H26L34 50H72L82 40M10 74H42L52 64H88M24 12V34M74 12V32M48 64V88`;
  return (
    `<g>` +
    `<rect x="${n(x + 1.2)}" y="${n(y + 1.8)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="#000" opacity=".52"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${col}" stroke="${edge}" stroke-width="1.15"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="url(#${pfx}${bakelite ? "ph" : "wv"})"/>` +
    // subtle etched copper traces under translucent solder mask
    `<path d="${traces}" fill="none" stroke="${traceCol}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity=".58"/>` +
    // silkscreen border line
    `<rect x="${n(x + 2.8)}" y="${n(y + 2.8)}" width="${n(w - 5.6)}" height="${n(h - 5.6)}" rx="${Math.max(1, rx - 1.5)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".6"/>` +
    // glossy upper-left solder mask reflection
    `<path d="M${n(x + 1)} ${n(y + h - rx)}V${n(y + rx)}A${rx} ${rx} 0 0 1 ${n(x + rx)} ${n(y + 1)}H${n(x + w - rx)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9"/>` +
    // 4 plated corner mounting holes
    solderPad(x + 5.5, y + 5.5, 1.9, pfx) +
    solderPad(x + w - 5.5, y + 5.5, 1.9, pfx) +
    solderPad(x + 5.5, y + h - 5.5, 1.9, pfx) +
    solderPad(x + w - 5.5, y + h - 5.5, 1.9, pfx) +
    `</g>`
  );
}

export function driverTool(kind = "phillips", pfx = "gt") {
  const isHex = kind === "hex";
  const handleFill = isHex ? `url(#${pfx}hb)` : `url(#${pfx}ha)`;
  const flute = isHex ? "#cce7ff" : "#ffe6b3";
  return (
    `<g class="cg-tool">` +
    `<rect x="4" y="-1" width="56" height="7" rx="3" fill="#000" opacity=".32"/>` +
    `<path d="M0-1.9L6.5-2.6V2.6L0 1.9Z" fill="${isHex ? "#a8b2bb" : "#5e6770"}" stroke="#1c2024" stroke-width=".6"/>` +
    `<rect x="6.5" y="-1.8" width="24" height="3.6" rx=".7" fill="url(#${pfx}mt)" stroke="#2a3036" stroke-width=".55"/>` +
    `<rect x="30.5" y="-4.4" width="5" height="8.8" rx="1.2" fill="#323538" stroke="#141517" stroke-width=".55"/>` +
    `<rect x="35" y="-7.8" width="27" height="15.6" rx="4.8" fill="${handleFill}" stroke="${isHex ? "#0e2944" : "#4d2004"}" stroke-width=".8"/>` +
    `<path d="M40.5-4.3H57M40.5 0H57M40.5 4.3H57" stroke="${flute}" stroke-opacity=".48" stroke-width="1.25" stroke-linecap="round"/>` +
    `</g>`
  );
}
