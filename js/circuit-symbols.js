/* Pedal Pull: procedural IEEE/IEC SVG schematic renderer on an 8px grid (viewBox 0 0 256 152).
   Draws functional circuit topologies using our own vector symbols — no scanned schematics or PCB traces. */
const esc = s =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const n = v => (Number.isFinite(v) ? +v.toFixed(1) : 0);

function prim(p) {
  switch (p.t) {
    case "w": // wire: [[x,y], [x,y], ...]
      return `<polyline class="ccw" points="${p.pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" ")}"/>`;
    case "dash": // dashed block boundary or link
      return `<rect class="ccdash" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}" rx="4"/>`;
    case "dot": // junction node
      return `<circle class="ccdot" cx="${n(p.x)}" cy="${n(p.y)}" r="2.2"/>`;
    case "gnd":
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<path d="M0 0v5M-7 5h14M-4.5 8.5h9M-2 12h4"/></g>`
      );
    case "vcc":
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<path d="M0 0v-6M-5-6h10"/>` +
        (p.l ? `<text class="ccl" x="0" y="-9" text-anchor="middle">${esc(p.l)}</text>` : "") +
        `</g>`
      );
    case "r": {
      // horizontal or vertical zig-zag resistor centered at (x, y)
      const body = p.v ? "M0-14v4l-4 2 8 3-8 3 8 3-8 3 4 2v4" : "M-14 0h4l2-4 3 8 3-8 3 8 3-8 2 4h4";
      return `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})"><path d="${body}"/></g>`;
    }
    case "pot": {
      const body = p.v
        ? "M0-14v4l-4 2 8 3-8 3 8 3-8 3 4 2v4M10 0H5M7.5-2.5L4.5 0l3 2.5"
        : "M-14 0h4l2-4 3 8 3-8 3 8 3-8 2 4h4M0-11v5M-2.5-8.5L0-5.5l2.5-3";
      return `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})"><path d="${body}"/></g>`;
    }
    case "c": {
      // non-polarized capacitor centered at (x, y)
      const body = p.v ? "M0-10v7M-6-3h12M-6 3h12M0 3v7" : "M-10 0h7M-3-6v12M3-6v12M3 0h7";
      return `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})"><path d="${body}"/></g>`;
    }
    case "d": {
      // diode centered at (x, y); dir: "r" | "l" | "u" | "d"
      const rot = { r: 0, d: 90, l: 180, u: 270 }[p.dir || "r"] || 0;
      const led = p.led ? `<path class="ccled" d="M2-8l4-4M6-8l4-4"/>` : "";
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)}) rotate(${rot})">` +
        `<path d="M-10 0h6M4 0h6M-4-5v10l8-5zM4-5v10"/>${led}</g>`
      );
    }
    case "d2": // anti-parallel clipping diode pair centered at (x, y)
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})${p.v ? " rotate(90)" : ""}">` +
        `<path d="M-13 0h4M9 0h4M-9-6v12M9-6v12M-9-6h18M-9 6h18"/>` +
        `<path class="ccfill" d="M-3-9v6l6-3z"/><path d="M3-9v6"/>` +
        `<path class="ccfill" d="M3 3v6l-6-3z"/><path d="M-3 3v6"/>` +
        (p.led ? `<path class="ccled" d="M-1-12l3-3M2 12l3 3"/>` : "") +
        `</g>`
      );
    case "op": // op-amp triangle centered at (x, y), pointing right
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<path class="ccbox" d="M-16-16L16 0L-16 16z"/>` +
        `<path d="M-12-7h5M-12 7h5M-9.5 4.5v5"/></g>`
      );
    case "bjt": {
      // NPN or PNP transistor centered at (x, y)
      const em = p.pnp ? "M-3 4L6 10M2 5L-2 5L0 9" : "M-3 4L7 11M3 10.5L7 11L6 6.5";
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<circle class="ccbox" cx="0" cy="0" r="11"/>` +
        `<path d="M-12 0h9M-3-6v12M-3-4L7-11v-5M7 11v5"/>` +
        `<path d="${em}"/></g>`
      );
    }
    case "jfet":
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<circle class="ccbox" cx="0" cy="0" r="11"/>` +
        `<path d="M-12 0h8M-4-6v12M-4-4h9v-12M-4 4h9v12M-9-2.5L-5 0l-4 2.5"/></g>`
      );
    case "ind": // inductor coil centered at (x, y)
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})${p.v ? " rotate(90)" : ""}">` +
        `<path d="M-16 0h2a3.5 4 0 0 1 7 0a3.5 4 0 0 1 7 0a3.5 4 0 0 1 7 0a3.5 4 0 0 1 7 0h2"/>` +
        `<path d="M-12-6h24"/></g>`
      );
    case "xfmr": // center-tapped audio transformer centered at (x, y)
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<path d="M-12-16v4a4 4 0 0 1 0 8a4 4 0 0 1 0 8a4 4 0 0 1 0 8v4"/>` +
        `<path d="M-2-14v28M2-14v28"/>` +
        `<path d="M12-16v4a4 4 0 0 0 0 8a4 4 0 0 0 0 8a4 4 0 0 0 0 8v4"/>` +
        `<path d="M12 0h6"/></g>`
      );
    case "tube": // vacuum triode centered at (x, y)
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<circle class="ccbox" cx="0" cy="0" r="13"/>` +
        `<path d="M-6-6h12M0-6v-10M-8 0h3M-1 0h3M6 0h3M-14 0h6M-5 7h10M0 7v9"/></g>`
      );
    case "ic": {
      const w = n(p.w || 46),
        h = n(p.h || 28);
      const lines = String(p.l || "").split("\n");
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<rect class="ccbox" x="${n(-w / 2)}" y="${n(-h / 2)}" width="${w}" height="${h}" rx="3"/>` +
        lines
          .map(
            (ln, i) =>
              `<text class="ccl-ic" x="0" y="${n((i - (lines.length - 1) / 2) * 8 + 2.5)}" text-anchor="middle">${esc(ln)}</text>`
          )
          .join("") +
        `</g>`
      );
    }
    case "port": // IN / OUT terminal circle
      return (
        `<g class="ccs" transform="translate(${n(p.x)},${n(p.y)})">` +
        `<circle class="ccport" cx="0" cy="0" r="3"/>` +
        `<text class="ccl-p" x="${n(p.dx ?? 0)}" y="${n(p.dy ?? -8)}" text-anchor="${p.a || "middle"}">${esc(p.l)}</text></g>`
      );
    case "txt":
      return `<text class="ccl${p.sm ? " sm" : ""}" x="${n(p.x)}" y="${n(p.y)}" text-anchor="${p.a || "middle"}">${esc(p.l)}</text>`;
    default:
      return "";
  }
}

export function renderSchematic(arch, hotId, title) {
  const sc = arch?.schematic;
  if (!sc) return "";
  const [vw, vh] = sc.viewBox || [256, 152];
  const gid = `ccg-${arch.id}`;
  const body = (sc.primitives || []).map(prim).join("");
  const hots = (sc.hotspots || [])
    .map(h => {
      const on = h.id === hotId;
      const hx = n(h.x),
        hy = n(h.y),
        hw = Math.max(32, n(h.w)),
        hh = Math.max(32, n(h.h));
      return (
        `<g class="cchot${on ? " on" : ""}" data-chot="${esc(h.id)}" role="button" tabindex="0" ` +
        `aria-label="${esc(h.title)}" aria-pressed="${on}">` +
        `<rect class="cchot-ring" x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="5"/>` +
        `<rect class="cchot-hit" x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="5"/></g>`
      );
    })
    .join("");
  return (
    `<svg class="ccschem" viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${esc(title || arch.name)} simplified schematic">` +
    `<defs><pattern id="${gid}" width="16" height="16" patternUnits="userSpaceOnUse">` +
    `<path d="M16 0H0V16" fill="none" class="ccgrid"/></pattern></defs>` +
    `<rect width="${vw}" height="${vh}" fill="url(#${gid})"/>` +
    body +
    hots +
    `</svg>`
  );
}
